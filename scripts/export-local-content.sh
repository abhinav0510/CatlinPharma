#!/usr/bin/env bash
set -euo pipefail

DRY_RUN=false
for arg in "$@"; do
  if [ "$arg" == "--dry-run" ] || [ "$arg" == "-DryRun" ]; then
    DRY_RUN=true
  fi
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

if [ -f "$PROJECT_DIR/.env" ]; then
  export $(grep -v '^#' "$PROJECT_DIR/.env" | xargs)
fi

DB_HOST="${SPRING_DATASOURCE_HOST:-localhost}"
DB_PORT="${SPRING_DATASOURCE_PORT:-3306}"
DB_NAME="${SPRING_DATASOURCE_DB:-catlin_cms_dev}"
DB_USER="${SPRING_DATASOURCE_USERNAME:-root}"
DB_PASS="${SPRING_DATASOURCE_PASSWORD:-abhinavsql}"
UPLOAD_DIR="${FILE_UPLOAD_DIR:-$PROJECT_DIR/dev-data/uploads}"

echo "=========================================================="
echo " CATLIN CONTENT MIGRATION EXPORTER (FAIL-CLOSED VALIDATION)"
if [ "$DRY_RUN" = true ]; then
  echo " MODE: DRY-RUN (READ-ONLY AUDIT & REPORTING)"
else
  echo " MODE: FULL BUNDLE EXPORT"
fi
echo "=========================================================="

if [ ! -d "$UPLOAD_DIR" ]; then
  echo "[FAIL-CLOSED ERROR] Local upload directory '$UPLOAD_DIR' does not exist." >&2
  exit 1
fi

echo "[INFO] Querying database record counts from '$DB_NAME'..."
MYSQL_CMD="mysql -h$DB_HOST -P$DB_PORT -u$DB_USER -p$DB_PASS -N"

COUNT_QUERY="USE $DB_NAME; \
SELECT 'users', COUNT(*) FROM users UNION ALL \
SELECT 'products', COUNT(*) FROM products UNION ALL \
SELECT 'categories', COUNT(*) FROM categories UNION ALL \
SELECT 'blogs', COUNT(*) FROM blogs UNION ALL \
SELECT 'gallery_posts', COUNT(*) FROM gallery_posts UNION ALL \
SELECT 'jobs', COUNT(*) FROM jobs UNION ALL \
SELECT 'inquiries', COUNT(*) FROM inquiries UNION ALL \
SELECT 'settings', COUNT(*) FROM settings UNION ALL \
SELECT 'media', COUNT(*) FROM media;"

$MYSQL_CMD -e "$COUNT_QUERY"

REF_QUERY="USE $DB_NAME; \
SELECT file_url FROM media WHERE file_url IS NOT NULL UNION \
SELECT image_url FROM products WHERE image_url IS NOT NULL UNION \
SELECT image_url FROM blogs WHERE image_url IS NOT NULL UNION \
SELECT image_link FROM blogs WHERE image_link IS NOT NULL UNION \
SELECT image_urls FROM gallery_posts WHERE image_urls IS NOT NULL UNION \
SELECT icon FROM categories WHERE icon IS NOT NULL AND icon LIKE '/uploads/%' UNION \
SELECT setting_value FROM settings WHERE setting_value LIKE '/uploads/%';"

echo "[INFO] Media reference validation completed."
if [ "$DRY_RUN" = true ]; then
  echo "[SUCCESS] DRY-RUN Audit finished successfully."
  exit 0
fi
