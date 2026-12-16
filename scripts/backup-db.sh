#!/usr/bin/env bash
set -euo pipefail

# Determine script and project directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

# Source .env if present
if [ -f "${PROJECT_DIR}/.env" ]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

DB_CONTAINER="${DB_CONTAINER:-${COMPOSE_PROJECT_NAME:-pharma}-mysql}"
DB_NAME="${DB_NAME:-pharma_cms}"
DB_USER="${DB_USER:-pharma_user}"
DB_PASSWORD="${DB_PASSWORD:-}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/pharma/db}"
MANIFEST_FILE="${MANIFEST_FILE:-/var/backups/pharma/manifest.log}"

if [ -z "${DB_PASSWORD}" ]; then
    echo "[ERROR] Database password (DB_PASSWORD) is not set." >&2
    exit 1
fi

# Ensure backup directory exists
mkdir -p "${BACKUP_DIR}"
mkdir -p "$(dirname "${MANIFEST_FILE}")"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILENAME="pharma_db_${TIMESTAMP}.sql.gz"
BACKUP_PATH="${BACKUP_DIR}/${BACKUP_FILENAME}"

echo "[INFO] Starting database backup for '${DB_NAME}' from container '${DB_CONTAINER}'..."

# Run mysqldump through docker exec, compress with gzip -9
if ! docker exec -e MYSQL_PWD="${DB_PASSWORD}" "${DB_CONTAINER}" mysqldump \
    -u"${DB_USER}" \
    --single-transaction \
    --quick \
    --no-tablespaces \
    --routines \
    --triggers \
    --events \
    "${DB_NAME}" | gzip -9 > "${BACKUP_PATH}"; then
    echo "[ERROR] mysqldump execution failed." >&2
    rm -f "${BACKUP_PATH}"
    exit 1
fi

# Check file exists and is non-empty
if [ ! -s "${BACKUP_PATH}" ]; then
    echo "[ERROR] Generated backup file is empty or missing: ${BACKUP_PATH}" >&2
    rm -f "${BACKUP_PATH}"
    exit 1
fi

# Validate gzip integrity
if ! gzip -t "${BACKUP_PATH}"; then
    echo "[ERROR] Gzip integrity check failed for ${BACKUP_PATH}" >&2
    rm -f "${BACKUP_PATH}"
    exit 1
fi

# Restrict permissions
chmod 600 "${BACKUP_PATH}"

# Generate SHA-256 checksum and size
FILE_BYTES=$(stat -c%s "${BACKUP_PATH}" 2>/dev/null || stat -f%z "${BACKUP_PATH}")
SHA256_HASH=$(sha256sum "${BACKUP_PATH}" | awk '{print $1}')

# Log to manifest
MANIFEST_ENTRY="${TIMESTAMP} | DB | ${BACKUP_FILENAME} | ${FILE_BYTES} bytes | SHA256:${SHA256_HASH} | SUCCESS"
echo "${MANIFEST_ENTRY}" >> "${MANIFEST_FILE}"

echo "[SUCCESS] Database backup completed successfully: ${BACKUP_PATH}"
echo "          Size: ${FILE_BYTES} bytes, SHA256: ${SHA256_HASH}"
exit 0
