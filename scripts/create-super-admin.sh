#!/usr/bin/env bash
# Creates a super admin, or turns an existing account into one and sets a new password.
#   ./scripts/create-super-admin.sh            the running Docker installation
#   ./scripts/create-super-admin.sh --local    a server built on this computer (needs SPRING_DATASOURCE_PASSWORD)
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "${1:-}" == "--local" ]]; then
  cd server
  exec java -jar target/backend-*.jar --create-super-admin
fi
tty=(); [ -t 0 ] || tty=(-T) # input from a pipe
exec docker compose exec "${tty[@]}" backend java -jar app.jar --create-super-admin
