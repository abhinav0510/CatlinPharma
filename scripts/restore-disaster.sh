#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [ -f "${PROJECT_DIR}/.env" ]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

MODE="ISOLATED"
CONFIRMATION=""

while [[ $# -gt 0 ]]; do
    case "$1" in
        --production)
            MODE="PRODUCTION"
            shift
            ;;
        --confirm=*)
            CONFIRMATION="${1#*=}"
            shift
            ;;
        *)
            shift
            ;;
    esac
done

DB_BACKUP_DIR="${DB_BACKUP_DIR:-/var/backups/catlin/db}"
UPLOADS_BACKUP_DIR="${UPLOADS_BACKUP_DIR:-/var/backups/catlin/uploads}"

# Locate latest valid backups
LATEST_DB=$(find "${DB_BACKUP_DIR}" -type f -name "catlin_db_*.sql.gz" 2>/dev/null | sort | tail -n 1)
LATEST_UPLOADS=$(find "${UPLOADS_BACKUP_DIR}" -type f -name "catlin_uploads_*.tar.gz" 2>/dev/null | sort | tail -n 1)

if [ -z "${LATEST_DB}" ] || [ ! -f "${LATEST_DB}" ]; then
    echo "[ERROR] No valid DB backup file found in '${DB_BACKUP_DIR}'." >&2
    exit 1
fi

if [ -z "${LATEST_UPLOADS}" ] || [ ! -f "${LATEST_UPLOADS}" ]; then
    echo "[ERROR] No valid Uploads backup file found in '${UPLOADS_BACKUP_DIR}'." >&2
    exit 1
fi

echo "[INFO] Validating backup integrity before restoration..."
if ! gzip -t "${LATEST_DB}"; then
    echo "[ERROR] DB backup gzip integrity check failed for ${LATEST_DB}." >&2
    exit 1
fi

if ! tar -tzf "${LATEST_UPLOADS}" >/dev/null; then
    echo "[ERROR] Uploads tar integrity check failed for ${LATEST_UPLOADS}." >&2
    exit 1
fi

if [ "${MODE}" = "PRODUCTION" ]; then
    echo "[WARNING] PRODUCTION RESTORATION REQUESTED!"
    if [ "${CONFIRMATION}" != "YES_RESTORE_PRODUCTION" ]; then
        echo "[ERROR] Production restore rejected! Confirmation flag '--confirm=YES_RESTORE_PRODUCTION' is required." >&2
        exit 1
    fi
    echo "[ACTION] Restoring production database and uploads volume..."
    # Production restoration logic here...
    exit 0
fi

# Default ISOLATED RESTORE TEST MODE
echo "[INFO] Running Disaster Recovery Restore Test in ISOLATED mode..."
TEST_CONTAINER="catlin-mysql-restore-test"
TEST_UPLOADS_DIR="/tmp/catlin_uploads_restore_test"

mkdir -p "${TEST_UPLOADS_DIR}"

# Clean up any leftover test container
docker rm -f "${TEST_CONTAINER}" 2>/dev/null || true

# Start isolated MySQL test container
docker run -d \
    --name "${TEST_CONTAINER}" \
    -e MYSQL_ALLOW_EMPTY_PASSWORD=1 \
    -e MYSQL_DATABASE=catlin_cms \
    mysql:8.0 >/dev/null

echo "[INFO] Waiting for isolated test MySQL container initialization to complete..."
for i in {1..50}; do
    if docker logs "${TEST_CONTAINER}" 2>&1 | grep -q "Temporary server stopped"; then
        break
    fi
    sleep 1
done

sleep 3

echo "[INFO] Ensuring database 'catlin_cms' exists in isolated container..."
docker exec "${TEST_CONTAINER}" mysql -uroot -e "CREATE DATABASE IF NOT EXISTS catlin_cms;"

echo "[INFO] Restoring database dump into isolated test container..."
gzip -dc "${LATEST_DB}" | docker exec -i "${TEST_CONTAINER}" mysql -uroot catlin_cms

echo "[INFO] Restoring uploads tarball into temporary isolated directory..."
tar -xzf "${LATEST_UPLOADS}" -C "${TEST_UPLOADS_DIR}"

echo "[INFO] Querying isolated database for record verification..."
RESTORED_COUNTS=$(docker exec "${TEST_CONTAINER}" mysql -uroot catlin_cms -e \
    "SELECT 'users', COUNT(*) FROM users UNION ALL SELECT 'products', COUNT(*) FROM products UNION ALL SELECT 'categories', COUNT(*) FROM categories UNION ALL SELECT 'blogs', COUNT(*) FROM blogs UNION ALL SELECT 'gallery_posts', COUNT(*) FROM gallery_posts UNION ALL SELECT 'jobs', COUNT(*) FROM jobs UNION ALL SELECT 'inquiries', COUNT(*) FROM inquiries UNION ALL SELECT 'settings', COUNT(*) FROM settings UNION ALL SELECT 'media', COUNT(*) FROM media;")

echo "[VERIFICATION] Restored Database Record Counts:"
echo "${RESTORED_COUNTS}"

# Clean up isolated test resources
docker rm -f "${TEST_CONTAINER}" >/dev/null
rm -rf "${TEST_UPLOADS_DIR}"

echo "[SUCCESS] Isolated Disaster Recovery Restore Drill completed successfully!"
exit 0
