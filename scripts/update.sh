#!/usr/bin/env bash
# Installs the newest version on this server: backup, download, build, start, check.
set -euo pipefail
cd "$(dirname "$0")/.."

before="$(git rev-parse --short HEAD)"
./scripts/backup.sh
git pull --ff-only
if docker compose up -d --build --remove-orphans --wait; then
  docker image prune -f > /dev/null
  echo "Updated from $before to $(git rev-parse --short HEAD)."
else
  docker compose logs --tail 40 backend frontend >&2
  cat >&2 <<EOF

The new version did not start. To go back:
  git checkout $before && docker compose up -d --build --wait
If the old version does not start either, bring the data back too:
  ./scripts/restore.sh --live
EOF
  exit 1
fi
