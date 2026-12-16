#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [ -f "${PROJECT_DIR}/.env" ]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

UPLOADS_VOLUME="${UPLOADS_VOLUME:-${COMPOSE_PROJECT_NAME:-pharma}_uploads}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/pharma/uploads}"
MANIFEST_FILE="${MANIFEST_FILE:-/var/backups/pharma/manifest.log}"

mkdir -p "${BACKUP_DIR}"
mkdir -p "$(dirname "${MANIFEST_FILE}")"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILENAME="pharma_uploads_${TIMESTAMP}.tar.gz"
BACKUP_PATH="${BACKUP_DIR}/${BACKUP_FILENAME}"

echo "[INFO] Starting media uploads backup from Docker volume '${UPLOADS_VOLUME}'..."

# Use a temporary alpine container mounting the volume to safely archive /app/uploads
if ! docker run --rm \
    -v "${UPLOADS_VOLUME}:/uploads:ro" \
    alpine tar -czf - -C /uploads . > "${BACKUP_PATH}"; then
    echo "[ERROR] Uploads volume backup failed." >&2
    rm -f "${BACKUP_PATH}"
    exit 1
fi

if [ ! -s "${BACKUP_PATH}" ]; then
    echo "[ERROR] Generated uploads backup archive is empty: ${BACKUP_PATH}" >&2
    rm -f "${BACKUP_PATH}"
    exit 1
fi

# Verify archive integrity
if ! tar -tzf "${BACKUP_PATH}" >/dev/null; then
    echo "[ERROR] Uploads tar archive integrity check failed for ${BACKUP_PATH}" >&2
    rm -f "${BACKUP_PATH}"
    exit 1
fi

chmod 600 "${BACKUP_PATH}"

FILE_BYTES=$(stat -c%s "${BACKUP_PATH}" 2>/dev/null || stat -f%z "${BACKUP_PATH}")
SHA256_HASH=$(sha256sum "${BACKUP_PATH}" | awk '{print $1}')

MANIFEST_ENTRY="${TIMESTAMP} | UPLOADS | ${BACKUP_FILENAME} | ${FILE_BYTES} bytes | SHA256:${SHA256_HASH} | SUCCESS"
echo "${MANIFEST_ENTRY}" >> "${MANIFEST_FILE}"

echo "[SUCCESS] Uploads backup completed successfully: ${BACKUP_PATH}"
echo "          Size: ${FILE_BYTES} bytes, SHA256: ${SHA256_HASH}"
exit 0
