#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [ -f "${PROJECT_DIR}/.env" ]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

FILE_TO_ENCRYPT="${1:-}"
BACKUP_ENCRYPTION_ENABLED="${BACKUP_ENCRYPTION_ENABLED:-false}"
BACKUP_ENCRYPTION_KEY="${BACKUP_ENCRYPTION_KEY:-}"

if [ -z "${FILE_TO_ENCRYPT}" ] || [ ! -f "${FILE_TO_ENCRYPT}" ]; then
    echo "[ERROR] File to encrypt is missing or does not exist: '${FILE_TO_ENCRYPT}'" >&2
    exit 1
fi

if [ "${BACKUP_ENCRYPTION_ENABLED}" != "true" ]; then
    echo "[INFO] Backup encryption is disabled (BACKUP_ENCRYPTION_ENABLED!=true). Skipping encryption."
    exit 0
fi

if [ -z "${BACKUP_ENCRYPTION_KEY}" ]; then
    echo "[ERROR] BACKUP_ENCRYPTION_KEY is required when BACKUP_ENCRYPTION_ENABLED=true." >&2
    exit 1
fi

OUTPUT_FILE="${FILE_TO_ENCRYPT}.enc"
echo "[INFO] Encrypting '${FILE_TO_ENCRYPT}' using AES-256-CBC..."

if ! openssl enc -aes-256-cbc -pbkdf2 -salt -in "${FILE_TO_ENCRYPT}" -out "${OUTPUT_FILE}" -k "${BACKUP_ENCRYPTION_KEY}"; then
    echo "[ERROR] OpenSSL encryption failed." >&2
    rm -f "${OUTPUT_FILE}"
    exit 1
fi

chmod 600 "${OUTPUT_FILE}"
echo "[SUCCESS] Backup encrypted to '${OUTPUT_FILE}'"
exit 0
