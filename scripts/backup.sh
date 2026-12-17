#!/usr/bin/env bash
# Backup of one installation: database and uploaded files, checked, kept by age, copied to another place.
# Every day by cron (as root):  0 2 * * * /opt/pharma/scripts/backup.sh >> /var/log/pharma-backup.log 2>&1
#
# Optional in .env:
#   BACKUP_DIR           where backups are kept (default /var/backups/<COMPOSE_PROJECT_NAME>)
#   BACKUP_PASSWORD      encrypts the files; keep it somewhere else too, without it a backup is worthless
#   OFFSITE_TYPE         rclone, s3 or rsync, with
#   OFFSITE_DESTINATION  e.g. remote:pharma-backups, s3://bucket/pharma, user@host:/backups/pharma
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/lib.sh

stamp="$(date +%Y%m%d-%H%M%S)"
target="$BACKUP_DIR/$stamp"
partial="$BACKUP_DIR/.partial-$stamp"
umask 077
mkdir -p "$partial"
trap 'code=$?; rm -rf "$partial"; [ $code -eq 0 ] || echo "$(date "+%F %T") BACKUP FAILED" >&2' EXIT

in_mysql 'mysqldump -uroot --single-transaction --quick --no-tablespaces --routines --triggers --events --set-gtid-purged=OFF "$MYSQL_DATABASE"' | gzip -6 > "$partial/db.sql.gz"
# mysqldump writes this as the very last line, so a dump that broke off is noticed
gzip -dc "$partial/db.sql.gz" | tail -n 1 | grep -q '^-- Dump completed' || { echo "The database dump is incomplete" >&2; exit 1; }

uploads_tar -czf - . > "$partial/uploads.tar.gz"
tar -tzf "$partial/uploads.tar.gz" > /dev/null

if [ -n "$BACKUP_PASSWORD" ]; then
  for f in db.sql.gz uploads.tar.gz; do
    openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_PASSWORD -in "$partial/$f" -out "$partial/$f.enc"
    rm "$partial/$f"
  done
fi
(cd "$partial" && sha256sum -- *.gz* > SHA256SUMS)
mv "$partial" "$target" # only complete backups get their final name

# Keep: everything of 14 days, then the newest of each week for 8 weeks, then the newest of each month for a year
now=$(date +%s); seen=" "
for dir in $(ls -1r "$BACKUP_DIR" | grep -E '^[0-9]{8}-[0-9]{6}$'); do
  age=$(( (now - $(date -d "${dir:0:8}" +%s)) / 86400 ))
  if   [ $age -le 14 ]; then continue
  elif [ $age -le 56 ]; then key="w$(date -d "${dir:0:8}" +%G%V)"
  elif [ $age -le 365 ]; then key="m${dir:0:6}"
  else key=old; fi
  if [ "$key" = old ] || [[ "$seen" == *" $key "* ]]; then rm -rf "${BACKUP_DIR:?}/$dir"; else seen="$seen$key "; fi
done

# Copies only, never deletes there: a mistake or an attack on this server must not reach the other place
case "$(setting OFFSITE_TYPE)" in
  rclone) rclone copy "$target" "$(setting OFFSITE_DESTINATION)/$stamp"; offsite=1 ;;
  s3)     aws s3 cp --recursive --only-show-errors "$target" "$(setting OFFSITE_DESTINATION)/$stamp"; offsite=1 ;;
  rsync)  rsync -a "$target" "$(setting OFFSITE_DESTINATION)/"; offsite=1 ;;
  ''|none) offsite=0; echo "Note: this backup is only on this server. Set OFFSITE_TYPE in .env." ;;
  *) echo "Unknown OFFSITE_TYPE: use rclone, s3 or rsync" >&2; exit 1 ;;
esac

# The dashboard of the administrators warns when this entry gets old
size=$(du -sk "$target" | cut -f1)
in_mysql "mysql -uroot \"\$MYSQL_DATABASE\" -e \"INSERT INTO backup_log (finished_at, kilobytes, offsite) VALUES (NOW(), $size, $offsite)\"" || echo "Note: not recorded for the dashboard (this version has no backup_log table yet)"
echo "$(date '+%F %T') backup complete: $target ($size KB)"
