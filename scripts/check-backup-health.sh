#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [ -f "${PROJECT_DIR}/.env" ]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

DB_BACKUP_DIR="${DB_BACKUP_DIR:-/var/backups/pharma/db}"
UPLOADS_BACKUP_DIR="${UPLOADS_BACKUP_DIR:-/var/backups/pharma/uploads}"
MANIFEST_FILE="${MANIFEST_FILE:-/var/backups/pharma/manifest.log}"
MAX_AGE_HOURS="${BACKUP_MAX_AGE_HOURS:-26}"

echo "[INFO] Running backup health check (Max Allowed Age: ${MAX_AGE_HOURS} hours)..."

# 1. Check DB backup directory and latest backup
if [ ! -d "${DB_BACKUP_DIR}" ]; then
    echo "[HEALTH CHECK FAILED] DB backup directory '${DB_BACKUP_DIR}' does not exist." >&2
    exit 1
fi

LATEST_DB=$(find "${DB_BACKUP_DIR}" -type f -name "pharma_db_*.sql.gz" | sort | tail -n 1)
if [ -z "${LATEST_DB}" ]; then
    echo "[HEALTH CHECK FAILED] No DB backup file found in '${DB_BACKUP_DIR}'." >&2
    exit 1
fi

# 2. Check DB backup age
NOW=$(date +%s)
DB_MTIME=$(stat -c%Y "${LATEST_DB}" 2>/dev/null || stat -f%m "${LATEST_DB}")
DB_AGE_HOURS=$(( (NOW - DB_MTIME) / 3600 ))

if [ "${DB_AGE_HOURS}" -gt "${MAX_AGE_HOURS}" ]; then
    echo "[HEALTH CHECK FAILED] Latest DB backup '${LATEST_DB}' is ${DB_AGE_HOURS}h old (Max: ${MAX_AGE_HOURS}h)." >&2
    exit 1
fi

# 3. Check DB gzip integrity
if ! gzip -t "${LATEST_DB}"; then
    echo "[HEALTH CHECK FAILED] Latest DB backup '${LATEST_DB}' failed Gzip integrity check." >&2
    exit 1
fi

# 4. Check Uploads backup directory and latest backup
if [ ! -d "${UPLOADS_BACKUP_DIR}" ]; then
    echo "[HEALTH CHECK FAILED] Uploads backup directory '${UPLOADS_BACKUP_DIR}' does not exist." >&2
    exit 1
fi

LATEST_UPLOADS=$(find "${UPLOADS_BACKUP_DIR}" -type f -name "pharma_uploads_*.tar.gz" | sort | tail -n 1)
if [ -z "${LATEST_UPLOADS}" ]; then
    echo "[HEALTH CHECK FAILED] No Uploads backup file found in '${UPLOADS_BACKUP_DIR}'." >&2
    exit 1
fi

UPLOADS_MTIME=$(stat -c%Y "${LATEST_UPLOADS}" 2>/dev/null || stat -f%m "${LATEST_UPLOADS}")
UPLOADS_AGE_HOURS=$(( (NOW - UPLOADS_MTIME) / 3600 ))

if [ "${UPLOADS_AGE_HOURS}" -gt "${MAX_AGE_HOURS}" ]; then
    echo "[HEALTH CHECK FAILED] Latest Uploads backup '${LATEST_UPLOADS}' is ${UPLOADS_AGE_HOURS}h old (Max: ${MAX_AGE_HOURS}h)." >&2
    exit 1
fi

if ! tar -tzf "${LATEST_UPLOADS}" >/dev/null; then
    echo "[HEALTH CHECK FAILED] Latest Uploads backup '${LATEST_UPLOADS}' failed Tar integrity check." >&2
    exit 1
fi

# 5. Check manifest file
if [ ! -f "${MANIFEST_FILE}" ]; then
    echo "[HEALTH CHECK FAILED] Backup manifest log '${MANIFEST_FILE}' is missing." >&2
    exit 1
fi

echo "[HEALTH CHECK PASSED] All backups are healthy, verified, and fresh."
echo "                       Latest DB: ${LATEST_DB} (${DB_AGE_HOURS}h old)"
echo "                       Latest Uploads: ${LATEST_UPLOADS} (${UPLOADS_AGE_HOURS}h old)"
exit 0
