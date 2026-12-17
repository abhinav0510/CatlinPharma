#!/usr/bin/env bash
# Installs the product with Docker the way a customer does, then proves that a backup brings lost data back.
# Only on an empty test machine (the GitHub workflow runs it): it writes .env and restores over the database.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ ! -e .env ] || { echo "There is an .env file here. This check is only for an empty test machine." >&2; exit 1; }

echo pharma-check.test | ./scripts/new-installation.sh
export BACKUP_DIR="$PWD/dev-data/install-check"
trap 'code=$?; [ $code -eq 0 ] || docker compose logs --tail 60; docker compose down -v; exit $code' EXIT
# Caddy stays out: a certificate needs a real domain
docker compose up -d --build --wait database backend frontend
docker compose run --rm --no-deps -T caddy caddy validate --config /etc/caddy/Caddyfile

email=owner@pharma-check.test; password='Check#Secret1234'; site=http://127.0.0.1:3000
printf '%s\n' "$email" Owner "$password" "$password" | ./scripts/create-super-admin.sh
login() { curl -fsS "$site/api/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$email\",\"password\":\"$password\"}" | sed 's/.*"accessToken":"\([^"]*\)".*/\1/'; }
token="$(login)"
save() { curl -fsS "$site/api/settings" -H "Authorization: Bearer $token" -H 'Content-Type: application/json' -d "{\"site_name\":\"$1\"}" > /dev/null; }
must_have() { curl -fsS "$site/api/settings" | grep -q "$1" || { echo "FAIL: expected $1" >&2; exit 1; }; }

save 'Before the accident'
curl -fsS "$site/" | grep -q 'Before the accident'
docker compose exec -T backend sh -c 'echo picture > /app/uploads/check.txt; ps -o user= -p 1 2>/dev/null || stat -c %U /proc/1'
./scripts/backup.sh
./scripts/restore.sh --test
save 'After the accident'; must_have 'After the accident'
docker compose exec -T backend rm /app/uploads/check.txt
first="$(./scripts/restore.sh --list | head -n 1)"
sleep 1
sed -i 's/up -d --wait$/up -d --wait database backend frontend/' scripts/restore.sh # again without Caddy
echo pharma-check.test | ./scripts/restore.sh --live "$first"
must_have 'Before the accident'
[ "$(docker compose exec -T backend cat /app/uploads/check.txt)" = picture ]
echo "INSTALLATION, BACKUP AND RESTORE WORK"
