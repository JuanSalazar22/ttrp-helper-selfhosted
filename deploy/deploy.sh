#!/usr/bin/env bash
# Automated deploy: pulls the latest main and rebuilds the app's Docker
# containers, without ever touching ./data (accounts, passkeys, characters,
# portraits) or .env — both are gitignored, and ./data is a bind mount that
# lives outside the image, so a checkout + rebuild never rewrites either.
#
# Triggered by .github/workflows/deploy.yml over SSH, using a dedicated
# deploy-only key whose authorized_keys entry force-runs ONLY this script
# (see docs/SELF_HOSTING.md's "Automated deploys" section). Safe to also run
# by hand on the box: `./deploy/deploy.sh`.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_FILE="$REPO_DIR/deploy/deploy.log"
BACKUP_DIR="${TTRP_BACKUP_DIR:-$HOME/backups}"
KEEP_BACKUPS="${TTRP_BACKUP_KEEP:-10}"

log() { echo "$(date -Is) $*" | tee -a "$LOG_FILE"; }

# Serialize with scheduled snapshots as well as other deploys.
exec 200<"$REPO_DIR"
if ! flock -w 300 200; then
  log "could not acquire checkout lock for deploy"
  exit 1
fi

cd "$REPO_DIR"
log "=== deploy check ==="

BEFORE="$(git rev-parse HEAD)"
git fetch origin main --quiet
AFTER="$(git rev-parse origin/main)"

if [ "$BEFORE" = "$AFTER" ]; then
  log "already up to date at $BEFORE — nothing to do"
  exit 0
fi

# Keep the legacy archive location and format unless encryption was requested.
# Even an empty or invalid configured key must never fall back to plaintext.
if [[ ${TTRP_BACKUP_KEY_FILE+x} ]]; then
  snapshot=(create --key-file "$TTRP_BACKUP_KEY_FILE")
else
  snapshot=(legacy)
  mkdir -p -m 700 "$BACKUP_DIR"
fi
if ! python3 deploy/backup.py "${snapshot[@]}" --directory "$BACKUP_DIR" \
    --keep "$KEEP_BACKUPS" --stop-api --lock-fd 200 2>&1 | tee -a "$LOG_FILE"; then
  log "pre-deploy snapshot failed; aborting update (see docs/BACKUPS.md)"
  exit 1
fi

log "updating $BEFORE -> $AFTER"
git checkout main --quiet
git merge --ff-only origin/main --quiet

{
  docker compose up -d --build
  docker image prune -f
} >>"$LOG_FILE" 2>&1

log "=== deploy done — now at $(git rev-parse HEAD) ==="
