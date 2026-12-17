"""Offline snapshots of a single Compose installation. See docs/BACKUPS.md."""

import argparse
import fcntl
import os
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ".env"


def compose(*args):
    return subprocess.run(
        ["docker", "compose", *args, "api"], cwd=ROOT, check=True,
        stdout=subprocess.PIPE, text=True,
    ).stdout.strip()


def api_state():
    return compose("ps", "--all", "--format", "{{.State}}")


@contextmanager
def offline(stop_api):
    state = api_state()
    restart = state == "running" and stop_api
    if state != "exited" and not restart:
        raise RuntimeError(f"expected one stopped Compose api, got {state!r}")
    try:
        if restart:
            compose("stop")
            if api_state() != "exited":
                raise RuntimeError("api did not stop")
        yield
        if api_state() != "exited":
            raise RuntimeError("api no longer stopped; discarding snapshot")
    finally:
        if restart:
            compose("start")
            if api_state() != "running":
                raise RuntimeError("api failed to restart; check docker compose logs api")


def gpg_command(key, directory, home):
    key = key.resolve(strict=True)
    if key.is_relative_to(ROOT) or key.is_relative_to(directory):
        raise ValueError("keep the backup key outside the checkout and snapshot directory")
    if not key.is_file() or key.stat().st_mode & 0o077 or key.stat().st_nlink != 1:
        raise ValueError("expected a private, unshared key file (mode 0600)")
    if not re.fullmatch(rb"[0-9a-fA-F]{64}\n?", key.read_bytes()):
        raise ValueError("key file must contain 32 random bytes encoded as hex")
    return [
        "gpg", "--no-options", "--homedir", home, "--batch", "--quiet",
        "--no-symkey-cache", "--pinentry-mode", "loopback", "--passphrase-file", str(key),
    ]


def regular_member(member):
    if not (member.isfile() or member.isdir()):
        raise ValueError(f"links and special files are unsupported: {member.name}")
    return member


def require_snapshot_files(root):
    for name in ("data/secret", "data/db.json", CONFIG, "docker-compose.yml"):
        if not (root / name).is_file():
            raise ValueError(f"missing required file: {name}")


def write_archive(stream):
    require_snapshot_files(ROOT)
    with tarfile.open(fileobj=stream, mode="w|gz") as tar:
        for name in ("data", CONFIG, "docker-compose.yml"):
            tar.add(ROOT / name, arcname=name, filter=regular_member)


def encrypt(output, gpg):
    command = [*gpg, "--compress-algo", "none", "--cipher-algo", "AES256", "--symmetric"]
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=output) as process:
        with process.stdin:
            write_archive(process.stdin)
        if process.wait():
            raise subprocess.CalledProcessError(process.returncode, command)


def publish(directory, temp, keep, encrypted):
    suffix = ".tar.gz.gpg" if encrypted else ".tar.gz"
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S-%f")
    final = directory / f"ttrp-data-{stamp}{suffix}"
    os.link(temp, final)  # Atomic publication; never overwrite on collision.
    directory_fd = os.open(directory, os.O_RDONLY)
    try:
        os.fsync(directory_fd)
    finally:
        os.close(directory_fd)
    pattern = re.compile(r"ttrp-data-\d{8}-\d{6}(?:-\d{6})?" + re.escape(suffix))
    old = sorted(p for p in directory.iterdir()
                 if p != final and pattern.fullmatch(p.name) and not p.is_symlink() and p.is_file())
    for expired in old[:max(0, len(old) - keep + 1)]:
        expired.unlink()
    print(f"Snapshot saved: {final}")


def create(args, home):
    directory = args.directory.resolve(strict=True)
    if args.keep < 1:
        raise ValueError("--keep must be positive")
    if not directory.is_dir() or directory.is_relative_to(ROOT):
        raise ValueError("use an existing snapshot directory outside the checkout")
    storage = directory.stat()
    if storage.st_uid != os.geteuid() or storage.st_mode & 0o022:
        raise ValueError("use a directory owned by the operator, not writable by others")
    encrypted = args.command == "create"
    if encrypted:
        gpg = gpg_command(args.key_file, directory, home)
    else:
        print("WARNING: legacy pre-deploy backup is NOT encrypted", file=sys.stderr)

    # deploy.sh passes its already-locked checkout descriptor across exec.
    fd = os.dup(args.lock_fd) if args.lock_fd is not None else os.open(ROOT, os.O_RDONLY)
    try:
        if not os.path.samestat(os.fstat(fd), ROOT.stat()):
            raise ValueError("invalid checkout lock")
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        with tempfile.NamedTemporaryFile(dir=directory, prefix=".partial-") as temp:
            with offline(args.stop_api):
                if encrypted:
                    encrypt(temp, gpg)
                else:
                    write_archive(temp)
                temp.flush()
                os.fsync(temp.fileno())
            if encrypted:
                subprocess.run([*gpg, "--decrypt", temp.name], check=True, stdout=subprocess.DEVNULL)
            publish(directory, temp.name, args.keep, encrypted)
    finally:
        os.close(fd)


def restore(args, home):
    archive = args.archive.resolve(strict=True)
    target = args.destination
    if target.resolve().is_relative_to(ROOT):
        raise ValueError("restore outside the checkout")
    gpg = gpg_command(args.key_file, archive.parent, home)
    target.mkdir(mode=0o700)  # Exclusive, including against empty directories and symlinks.
    try:
        # Verify the entire message before interpreting any of the plaintext.
        with tempfile.TemporaryFile(dir=target) as plain:
            subprocess.run([*gpg, "--decrypt", archive], check=True, stdout=plain)
            plain.seek(0)
            with tarfile.open(fileobj=plain, mode="r:gz") as tar:
                for member in tar:
                    regular_member(member)
                    name = Path(member.name)
                    if ".." in name.parts or not name.parts or name.is_absolute():
                        raise ValueError(f"unsafe archive path: {name}")
                    if name.parts[0] != "data" and member.name not in (CONFIG, "docker-compose.yml"):
                        raise ValueError(f"unexpected archive entry: {name}")
                    path = target / name
                    if member.isdir():
                        path.mkdir()
                    else:
                        with tar.extractfile(member) as source, path.open("xb") as output:
                            shutil.copyfileobj(source, output)
        require_snapshot_files(target)
    except BaseException:
        shutil.rmtree(target)
        raise
    print(f"Restored to: {target}")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("create", "legacy"):
        sub = commands.add_parser(name)
        sub.add_argument("--directory", required=True, type=Path)
        sub.add_argument("--keep", type=int, default=10)
        sub.add_argument("--stop-api", action="store_true", help="stop and resume a running api")
        sub.add_argument("--lock-fd", type=int, help=argparse.SUPPRESS)
        if name == "create":
            sub.add_argument("--key-file", required=True, type=Path)
    sub = commands.add_parser("restore")
    sub.add_argument("archive", type=Path)
    sub.add_argument("destination", type=Path)
    sub.add_argument("--key-file", required=True, type=Path)
    args = parser.parse_args(argv)
    previous = os.umask(0o077)
    try:
        with tempfile.TemporaryDirectory() as home:
            if args.command == "restore":
                restore(args, home)
            else:
                create(args, home)
    finally:
        os.umask(previous)


def interrupted(signum, frame):
    raise SystemExit(128 + signum)


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, interrupted)
    signal.signal(signal.SIGHUP, interrupted)
    try:
        main()
    except (ValueError, OSError, RuntimeError, subprocess.CalledProcessError, tarfile.TarError) as error:
        sys.exit(f"Snapshot operation failed: {error}")
