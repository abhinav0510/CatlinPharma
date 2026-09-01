#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [ -f "${PROJECT_DIR}/.env" ]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

LOCAL_BACKUP_DIR="${LOCAL_BACKUP_DIR:-/var/backups/catlin}"
OFFSITE_TYPE="${OFFSITE_TYPE:-none}"
OFFSITE_DESTINATION="${OFFSITE_DESTINATION:-}"

echo "[INFO] Checking offsite backup synchronization configuration..."

if [ "${OFFSITE_TYPE}" = "none" ] || [ -z "${OFFSITE_DESTINATION}" ]; then
    echo "[WARNING] Offsite backup is NOT configured." >&2
    echo "          Please set OFFSITE_TYPE (s3|rclone|rsync) and OFFSITE_DESTINATION in environment or .env." >&2
    echo "          Local backups in '${LOCAL_BACKUP_DIR}' remain completely intact." >&2
    exit 1
fi

case "${OFFSITE_TYPE}" in
    s3)
        echo "[INFO] Syncing local backups to AWS S3 / S3-Compatible destination: ${OFFSITE_DESTINATION}..."
        if ! aws s3 sync "${LOCAL_BACKUP_DIR}" "${OFFSITE_DESTINATION}"; then
            echo "[ERROR] S3 sync failed." >&2
            exit 1
        fi
        ;;
    rclone)
        echo "[INFO] Syncing local backups via rclone to destination: ${OFFSITE_DESTINATION}..."
        if ! rclone sync "${LOCAL_BACKUP_DIR}" "${OFFSITE_DESTINATION}"; then
            echo "[ERROR] rclone sync failed." >&2
            exit 1
        fi
        ;;
    rsync)
        echo "[INFO] Syncing local backups via rsync to remote destination: ${OFFSITE_DESTINATION}..."
        if ! rsync -avz "${LOCAL_BACKUP_DIR}/" "${OFFSITE_DESTINATION}/"; then
            echo "[ERROR] rsync sync failed." >&2
            exit 1
        fi
        ;;
    *)
        echo "[ERROR] Unsupported OFFSITE_TYPE '${OFFSITE_TYPE}'. Supported values: s3, rclone, rsync." >&2
        exit 1
        ;;
esac

echo "[SUCCESS] Offsite synchronization completed successfully to '${OFFSITE_DESTINATION}'."
exit 0
