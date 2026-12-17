#!/usr/bin/env bash
# Brings a backup back.
#   ./scripts/restore.sh --list            the backups on this server
#   ./scripts/restore.sh --test [name]     loads the backup next to the live data, compares and removes it again (do this every month)
#   ./scripts/restore.sh --live [name]     REPLACES the live database and files. A backup of the present state is made first.
# Without a name the newest backup is used. --live on a new server: install first (README), copy the backup to BACKUP_DIR, then run it.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh

mode="${1:-}"; name="${2:-}"; skip="${3:-}"
all() { ls -1 "$BACKUP_DIR" 2>/dev/null | grep -E '^[0-9]{8}-[0-9]{6}$' || true; }
case "$mode" in
  --list) all; exit 0 ;;
  --test|--live) ;;
  *) sed -n '2,6p' "$0" | cut -c3-; exit 1 ;;
esac
name="${name:-$(all | tail -n 1)}"
from="$BACKUP_DIR/$name"
[ -n "$name" ] && [ -d "$from" ] || { echo "No such backup: $from" >&2; exit 1; }

(cd "$from" && sha256sum --quiet -c SHA256SUMS) || { echo "The backup $name is damaged" >&2; exit 1; }
open_file() { # decrypts when necessary
  if [ -f "$from/$1.enc" ]; then
    [ -n "$BACKUP_PASSWORD" ] || { echo "This backup is encrypted: BACKUP_PASSWORD is missing" >&2; return 1; }
    openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSWORD -in "$from/$1.enc"
  else cat "$from/$1"; fi
}
open_file db.sql.gz | gzip -t
open_file uploads.tar.gz | tar -tzf - > /dev/null

count='for t in users customers doctors products stock_batches invoices payments sales_orders visits inquiries media; do printf "%-15s %s\n" $t $(psql -U "$POSTGRES_USER" -d "$DB" -tA -c "SELECT COUNT(*) FROM pharma.$t" 2>/dev/null || echo "not in this version"); done'
load() { open_file db.sql.gz | gzip -dc | in_db "psql -q -v ON_ERROR_STOP=1 -U \"\$POSTGRES_USER\" -d \"$1\" > /dev/null"; }

if [ "$mode" = --test ]; then
  trap 'in_db "psql -q -U \"\$POSTGRES_USER\" -d postgres -c \"DROP DATABASE IF EXISTS restore_test\""' EXIT
  in_db 'psql -q -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE IF EXISTS restore_test" -c "CREATE DATABASE restore_test"'
  load restore_test
  echo "Records in the backup $name:"; in_db "DB=restore_test; $count"
  echo; echo "Records now:";              in_db "DB=\$POSTGRES_DB; $count"
  echo; echo "Uploaded files in the backup: $(open_file uploads.tar.gz | tar -tzf - | grep -vc '/$' || true)"
  echo "TEST RESTORE WORKED. The live data was not touched."
  exit 0
fi

domain="$(setting DOMAIN)"
echo "This replaces ALL present data of $domain by the backup $name."
read -r -p "Type the domain to continue: " typed
[ "$typed" = "$domain" ] || { echo "Cancelled, nothing was changed." >&2; exit 1; }

if [ "$skip" = --no-backup ]; then echo "The present state is not saved."
else echo "Saving the present state first..."; ./scripts/backup.sh || { echo "That failed, so nothing was replaced. To go on without it: ./scripts/restore.sh --live $name --no-backup" >&2; exit 1; }; fi

docker compose stop frontend backend
in_db 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\" WITH (FORCE)" -c "CREATE DATABASE \"$POSTGRES_DB\""'
load '$POSTGRES_DB'
docker compose run --rm -T --no-deps --entrypoint find backend /app/uploads -mindepth 1 -delete
open_file uploads.tar.gz | uploads_tar -xzf -
docker compose up -d --wait
echo "Restored from $name. Check the website and the newest invoice."
