# Single-host character storage

Keep `CHARACTER_STORE=json` (the default) for the existing per-user
`characters-<id>.json` files. `CHARACTER_STORE=sqlite` opts into an indexed
`characters.sqlite` in the same `DATA_DIR` (`./data` on the Compose host).
No client changes are required. Use the current Node 22 API image; the
built-in `node:sqlite` module can emit an experimental warning.

Run **one API process, on one host**, with a local filesystem supporting
locking and hard links. The `(user ID, character ID)` key makes individual
lookups and updates independent of the rest of the user's library. Sync
still lists every row for the signed-in user in insertion order, including
tombstones. A sheet PUT revives its row and preserves current portrait
metadata. An upload checks the live row after receiving the body. Deletion
and clear remove the image and reset its timestamp.

Requests use synchronous storage, and the last completed edit of the same
field wins. This is not multi-writer conflict resolution. Accounts and
passkeys remain in `db.json`, the signing key in `secret`, portraits under
`portraits/`, and challenges and link codes in memory. Multiple replicas are
unsupported. A database transaction cannot atomically include a JPEG or
an account-file change.

## Migrate offline

1. Pause automated restarts, deployments and backup jobs. From the project
   directory run `docker compose build api` and `docker compose stop api`.
   Confirm no other writers are using the data directory. Take a verified
   private backup of the **entire stopped directory** outside the bind mount.
   Allow disk space for both stores, the migration journal and the backup.
2. Check the mount and run:

   ```sh
   docker compose run --rm --no-deps api node migrate-characters.js to-sqlite
   ```

   The command reads the top-level character JSON arrays, preserves IDs,
   timestamps, extra fields, order and tombstones, and checks database
   integrity before publishing the completed file. It refuses malformed
   input, duplicate IDs within a user, an existing database, or zero rows.
   Only for an intentionally empty installation, append `--allow-empty`.
   It does not merge stores, move images or change account data. On failure
   investigate before retrying; never overwrite an existing database.
3. Compare the reported row count with the source, including deleted sheets.
   Set `CHARACTER_STORE=sqlite` persistently in the host's Compose environment
   for future starts and deployments. Run `docker compose up -d --force-recreate api web`.
   Check health, sync, portraits and an edit from a test account before
   resuming normal operation.

SQLite mode refuses a missing or uninitialized database, or an empty one
alongside populated JSON. JSON mode refuses to start if `characters.sqlite`
exists. The original JSON is **not kept in sync**. After verification,
securely archive the originals outside the active directory according to
your retention policy. Account deletion also removes that user's original
JSON if still present. Never use an older image against a migrated directory.

## Roll back or restore

Stop all writers again and preserve a separate copy of the current directory.
If no writes were accepted, restore the complete pre-migration backup into an
empty directory and return to `CHARACTER_STORE=json`. Restoring that backup
after new writes would lose them.

To keep later edits, run this with the current API image while stopped:

```sh
docker compose run --rm --no-deps api node migrate-characters.js export-json
```

The export opens SQLite read-only, checks integrity, and writes only the
current character arrays under `./data/character-export/`. It refuses an
existing destination. If it fails, do not use partial output. Check the
reported count, then assemble a **fresh** data directory with those exported
files at its root and `db.json`, `secret` and `portraits/` from the same
stopped snapshot, preserving permissions. Do not mix in old character JSON,
SQLite files or the export directory itself. Point the bind mount at the
new directory, set `CHARACTER_STORE=json` persistently, recreate both
services and verify before retiring the old copy.

For a SQLite restore, restore the entire stopped snapshot into an empty
directory, including `characters.sqlite` and any SQLite sidecars. Select
`sqlite` without rerunning migration. Rehearse restores on an isolated
copy; confirm account access, live and deleted rows, and image retrieval.
Copying a live database file alone is not a consistent backup.

## Reproduce the measurements

Run `npm ci`, `npm test` and `npm run bench:characters` in `api/` with a
current Node 22. Tests and benchmark use temporary synthetic data only.
The benchmark uses 10 users with 100 sheets each and 2 KiB of notes per
sheet. After 25 warm-ups per operation it times 5,000 single reads, 500
whole-user lists and 500 individual updates sequentially.

One local run (macOS arm64, Node 22.24.0), in operations per second:

- JSON: 4,428 single reads, 4,298 full lists, 1,271 updates.
- SQLite: 130,880 single reads, 3,215 full lists, 2,536 updates.

Individual operations improved here, but full lists were slower. These
are storage calls, not HTTP throughput or a supported player count.
Filesystem caching, durability costs, sheet size and request mix matter.
Measure on the target host before deciding to switch.
