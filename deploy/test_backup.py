"""Run with python3 -B deploy/test_backup.py. No Docker or live project files."""

import fcntl
import os
import subprocess
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import backup


class Snapshots(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        base = Path(tmp.name).resolve()
        self.root = base / "fixture"
        self.store = base / "backup copies"
        self.store.mkdir(mode=0o700)
        self.key = base / "backup.key"
        self.key.write_text("fe" * 32 + "\n")
        self.key.chmod(0o600)
        self.target = base / "drill"
        self.files = {
            "data/db.json": b'{"users":[{"id":"synthetic"}]}',
            "data/secret": b"synthetic signing key",
            "data/characters-abc.json": b'[{"name":"test"}]',
            "data/portraits/abc/123.jpg": b"\x00\xff\xaa",
            "data/characters.sqlite": b"example sqlite payload",
            "data/characters.sqlite-wal": b"example sidecar",
            "host.conf": b"RP_ID=example.invalid",
            "docker-compose.yml": b"services: {}",
        }
        for name, data in self.files.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        self.state = "exited"
        self.events = []
        for mock in (
            patch.object(backup, "ROOT", self.root),
            patch.object(backup, "CONFIG", "host.conf"),
            patch.object(backup, "compose", self.compose),
            patch.dict(os.environ, {"HOME": str(base), "GNUPGHOME": str(base / "gpg")}),
        ):
            mock.start()
            self.addCleanup(mock.stop)

    def compose(self, command, *args):
        if command == "ps":
            return self.state
        self.events.append(command)
        self.state = {"stop": "exited", "start": "running"}[command]

    def create(self, *options):
        return backup.main(["create", "--directory", str(self.store),
                            "--key-file", str(self.key), *options])

    def restore(self, archive):
        backup.main(["restore", str(archive), str(self.target), "--key-file", str(self.key)])

    def test_encrypted_round_trip(self):
        self.create()
        archive, = self.store.iterdir()
        self.assertTrue(archive.name.endswith(".tar.gz.gpg"))
        self.assertEqual(archive.stat().st_mode & 0o777, 0o600)
        self.assertNotIn(b"synthetic", archive.read_bytes())
        self.restore(archive)
        self.assertEqual(self.target.stat().st_mode & 0o777, 0o700)
        self.assertEqual({str(p.relative_to(self.target)): p.read_bytes()
                          for p in self.target.rglob("*") if p.is_file()}, self.files)
        self.assertEqual(self.events, [])

    def test_restore_refuses_even_empty_existing_directory(self):
        self.create()
        self.target.mkdir()
        with self.assertRaises(FileExistsError):
            self.restore(next(self.store.iterdir()))
        self.assertEqual(list(self.target.iterdir()), [])

    def test_bad_key_and_truncation_leave_no_restore(self):
        self.create()
        archive, = self.store.iterdir()
        key = self.key.read_bytes()
        self.key.write_text("ab" * 32)
        with self.assertRaises(subprocess.CalledProcessError):
            self.restore(archive)
        self.assertFalse(self.target.exists())
        self.key.write_bytes(key)
        archive.write_bytes(archive.read_bytes()[:-12])
        with self.assertRaises(subprocess.CalledProcessError):
            self.restore(archive)
        self.assertFalse(self.target.exists())

    def test_retention_only_after_success_and_only_own_snapshots(self):
        self.create()
        first, = self.store.iterdir()
        other = self.store / "unrelated.tar.gz.gpg"
        other.touch()
        bad = self.root / "data" / "link"
        bad.symlink_to(self.key)
        self.state = "running"
        with self.assertRaises(ValueError):
            self.create("--stop-api", "--keep", "1")
        self.assertEqual(self.events, ["stop", "start"])
        self.assertEqual(set(self.store.iterdir()), {first, other})
        bad.unlink()
        self.create("--stop-api", "--keep", "1")
        self.assertTrue(other.exists())
        self.assertFalse(first.exists())
        self.assertEqual(len(list(self.store.iterdir())), 2)
        self.assertEqual(self.events, ["stop", "start", "stop", "start"])

    def test_stopped_service_required_and_preserved(self):
        for state in ("running", "", "restarting", "exited\nrunning"):
            self.state = state
            with self.assertRaises(RuntimeError):
                self.create()
        self.assertEqual(list(self.store.iterdir()), [])
        self.state = "exited"
        self.create("--stop-api")
        self.assertEqual(self.events, [])

    def test_recheck_after_stop_and_restart_on_failure(self):
        self.state = "running"

        def ineffective_stop(command, *args):
            if command != "ps":
                self.events.append(command)
            return "running"

        with patch.object(backup, "compose", ineffective_stop):
            with self.assertRaises(RuntimeError):
                self.create("--stop-api")
        self.assertEqual(self.events, ["stop", "start"])
        self.assertEqual(list(self.store.iterdir()), [])

    def test_failed_decryption_check_does_not_rotate(self):
        self.create()
        original, = self.store.iterdir()
        self.state = "running"
        failure = subprocess.CalledProcessError(1, ["gpg", "--decrypt"])
        with patch.object(subprocess, "run", side_effect=failure):
            with self.assertRaises(subprocess.CalledProcessError):
                self.create("--stop-api", "--keep", "1")
        self.assertEqual(self.events, ["stop", "start"])
        self.assertEqual(list(self.store.iterdir()), [original])

    def test_scheduled_run_respects_deploy_lock(self):
        fd = os.open(self.root, os.O_RDONLY)
        self.addCleanup(os.close, fd)
        fcntl.flock(fd, fcntl.LOCK_EX)
        self.state = "running"
        with self.assertRaises(BlockingIOError):
            self.create("--stop-api")
        self.assertEqual(self.events, [])
        self.create("--stop-api", "--lock-fd", str(fd))
        self.assertEqual(self.events, ["stop", "start"])

    def test_refuse_shared_storage(self):
        self.store.chmod(0o777)
        with self.assertRaises(ValueError):
            self.create()
        self.assertEqual(list(self.store.iterdir()), [])

    def test_incomplete_restore_is_removed(self):
        # Simulate a decrypted but incomplete archive, isolated from real GPG.
        def decrypt(*args, stdout, **kwargs):
            with tarfile.open(fileobj=stdout, mode="w:gz") as tar:
                tar.add(self.root / "host.conf", arcname="host.conf")

        archive = self.store / "incomplete"
        archive.touch()
        with patch.object(subprocess, "run", decrypt):
            with self.assertRaises(ValueError):
                self.restore(archive)
        self.assertFalse(self.target.exists())

    def test_reject_unsafe_inputs(self):
        with self.assertRaises(ValueError):
            self.create("--keep", "0")
        self.key.chmod(0o644)
        with self.assertRaises(ValueError):
            self.create()
        self.key.chmod(0o600)
        self.key = self.key.rename(self.store / "backup.key")
        with self.assertRaises(ValueError):
            self.create()
        self.key = self.key.rename(self.root / "data" / "backup.key")
        with self.assertRaises(ValueError):
            self.create()
        self.assertEqual(list(self.store.iterdir()), [])

    def test_missing_accounts_cannot_replace_good_snapshot(self):
        self.create()
        good, = self.store.iterdir()
        (self.root / "data" / "db.json").unlink()
        with self.assertRaises(ValueError):
            self.create("--keep", "1")
        self.assertEqual(list(self.store.iterdir()), [good])

    def test_legacy_format_and_config_failure(self):
        args = ["legacy", "--directory", str(self.store), "--keep", "1"]
        backup.main(args)
        archive, = self.store.iterdir()
        self.assertTrue(archive.name.endswith(".tar.gz"))
        with tarfile.open(archive) as tar:
            self.assertEqual(tar.extractfile("host.conf").read(), self.files["host.conf"])
        (self.root / "host.conf").unlink()
        with self.assertRaises(ValueError):
            backup.main(args)
        self.assertEqual(list(self.store.iterdir()), [archive])


if __name__ == "__main__":
    unittest.main()
