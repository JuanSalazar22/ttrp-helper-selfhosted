# Private host backups

Scheduling is opt-in. Nothing is uploaded. `deploy/backup.py create` encrypts the
entire `data/` bind mount, `.env` and `docker-compose.yml`. That includes
`db.json` (accounts and passkeys), the signing `secret`, per-user character JSON,
portraits, and `characters.sqlite` and its sidecars when present. Keep the
matching application revision separately. Custom mounts, proxy configuration,
TLS keys and **unsynced device-only characters** are not covered. Export those
characters from each device separately.

## One-time setup

Use a single Linux Compose host, Python 3.9+, Docker Compose v2 and GnuPG
2.2.7+ (`gpg` with `--no-symkey-cache`). Run as a trusted operator with
Compose access and read access to **all** source files. In particular,
`data/secret` may be root-only; arrange narrow host read access rather than
making secrets public. Use an initialized instance with `data/db.json`,
`data/secret` and `.env` present. Don't run migrations or other writers during
the backup. Use the same Compose project and environment as the running stack.

Examples assume `/srv/ttrp` is the checkout and `/srv/ttrp-snapshots` a
dedicated operator-owned directory outside it, on a local filesystem supporting
hard links and directory sync. Provision it first, preferably on a separate
disk. Use a different directory per installation. Ensure any separate disk is
mounted before running the job.

```sh
chmod 700 /srv/ttrp-snapshots
mkdir -p -m 700 "$HOME/.config/ttrp"
(umask 077; set -C; python3 -c 'import secrets; print(secrets.token_hex(32))' > "$HOME/.config/ttrp/backup.key")
```

Generate the key **once**. Store a second copy offline, separately from the
archives. Never put it in the checkout, `.env`, the snapshot directory or the
command line. The file must be private (0600), with one 64-hex-character line.
Losing it loses access to the snapshots. Keep old keys until their archives
expire. Encryption protects the stored copies, not a compromised host that can
read both the data and the key.

## Run and schedule

Run once during a maintenance window and complete the restore drill below
before scheduling. Expect **API downtime** while reading and encrypting data.

```sh
cd /srv/ttrp
python3 deploy/backup.py create --stop-api --keep 14 \
  --directory /srv/ttrp-snapshots --key-file "$HOME/.config/ttrp/backup.key"
```

`--stop-api` stops a running `api`, checks that exactly one Compose API
container is stopped (`exited`) before and after archiving, and attempts to
start it again even on failure. An already stopped API stays stopped. Without
the flag, stop it yourself with `docker compose stop api` first and restart it
afterward. Missing containers, ambiguous states and concurrent jobs fail
closed. Don't use `docker compose down`, which removes the container.

Example operator crontab (`crontab -e`), daily at 03:15 host time. Set a
working mail destination or send job output and exit status to your monitor.
Only install this after checking the paths and command in the cron user's
environment.

```cron
PATH=/usr/local/bin:/usr/bin:/bin
MAILTO=operator@example.org
15 3 * * * cd /srv/ttrp && python3 deploy/backup.py create --stop-api --keep 14 --directory /srv/ttrp-snapshots --key-file "$HOME/.config/ttrp/backup.key"
```

Monitor both nonzero exits and the age of the last good snapshot. If interrupted
by a host crash, forced kill or failed restart, check `docker compose ps -a api`
and `docker compose logs api`; use `docker compose start api` if it should be
running. Check application availability too. No script can guarantee restart
after a hard kill.

The job streams gzip-compressed tar into GPG (AES-256), syncs the private
temporary file and verifies decryption before publishing `ttrp-data-<UTC
timestamp>.tar.gz.gpg`. Only then does it prune older matching archives to
`--keep` (default 10, minimum 1). Failed reads, encryption, restart or
verification never trigger rotation. A cleanup failure is reported even if
the new snapshot is already saved. Leave room for one extra snapshot. Copy
verified encrypted snapshots to separate host-controlled offline storage if
you need protection from loss of the host.

## Restore drill

Use a trusted archive and a **new, nonexistent path** outside the checkout on
a private disk. Allow room for both a temporary decrypted archive and the
extracted files. No Docker access or running service is needed. Replace the
example filename with the one printed by `create`.

```sh
python3 /srv/ttrp/deploy/backup.py restore \
  /srv/ttrp-snapshots/ttrp-data-20261217-031500-123456.tar.gz.gpg \
  "$HOME/ttrp-drill-1" --key-file "$HOME/.config/ttrp/backup.key"
```

The command refuses even an empty existing directory, verifies decryption
before extraction and never replaces live files. Check the restored account
and character counts, a known portrait, signing secret and configuration. For
SQLite, check the restored database together with any sidecars and verify the
configured storage mode. Repeat periodically and after key or storage changes.
The restored files are **plaintext**; remove the drill copy securely afterward.

For disaster recovery, keep the API stopped, preserve the old tree separately
and use a clean matching checkout. Review the restored Compose configuration
and `.env`, including `RP_ID` and `ORIGIN`, before using them. Restore `data/`
as a unit and set ownership for the API user; extracted files belong to the
operator. Verify login, sync and portraits before reopening access.

## Existing automated deploys

`deploy/deploy.sh` still defaults to **unencrypted** `~/backups/ttrp-data-*.tar.gz`
and ten copies, with a warning. Both modes now need Python, stop the API for
the snapshot and abort the update on backup errors instead of silently skipping
unreadable files. Check permissions on `data/secret` before the next deploy.
The deploy and scheduled job share a checkout lock.

To encrypt pre-deploy backups too, set these in the host deploy process
environment (e.g. a trusted wrapper for the forced SSH command), **not** the
application `.env`:

```sh
export TTRP_BACKUP_KEY_FILE="$HOME/.config/ttrp/backup.key"
export TTRP_BACKUP_DIR=/srv/ttrp-snapshots
export TTRP_BACKUP_KEEP=14
```

A set but invalid key fails the deploy without falling back to plaintext.
Scheduled and deploy snapshots in the same directory share the retention count
for their format. Old plaintext archives are neither converted nor pruned by
encrypted jobs; protect them and retire them separately after a successful
restore drill.

Run `python3 -B deploy/test_backup.py` for the synthetic test suite. It uses
temporary files, real GPG and simulated Compose state, not your installation.
