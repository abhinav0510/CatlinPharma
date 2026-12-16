#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

TARGET_DIR="${1:-/var/backups/pharma/db}"
DRY_RUN="${DRY_RUN:-false}"

if [ "${1:-}" = "--dry-run" ] || [ "${2:-}" = "--dry-run" ]; then
    DRY_RUN="true"
fi

if [ ! -d "${TARGET_DIR}" ]; then
    echo "[INFO] Target directory '${TARGET_DIR}' does not exist. Nothing to prune."
    exit 0
fi

echo "[INFO] Pruning retention in '${TARGET_DIR}' (Dry Run: ${DRY_RUN})..."

# Find all matching backup files sorted chronologically (newest last)
mapfile -t BACKUP_FILES < <(find "${TARGET_DIR}" -type f \( -name "pharma_*.sql.gz" -o -name "pharma_*.tar.gz" \) | sort)

TOTAL_FILES=${#BACKUP_FILES[@]}

if [ "${TOTAL_FILES}" -le 1 ]; then
    echo "[INFO] Only ${TOTAL_FILES} backup file(s) present. Preserving all backups."
    exit 0
fi

# The newest file is strictly protected
NEWEST_FILE="${BACKUP_FILES[$((TOTAL_FILES - 1))]}"
echo "[INFO] Newest file (PROTECTED): ${NEWEST_FILE}"

NOW=$(date +%s)
DAILY_LIMIT=$((14 * 86400))    # 14 Days
WEEKLY_LIMIT=$((56 * 86400))   # 8 Weeks (56 Days)
MONTHLY_LIMIT=$((365 * 86400)) # 12 Months (365 Days)

DELETED_COUNT=0
KEPT_COUNT=0

for FILE in "${BACKUP_FILES[@]}"; do
    if [ "${FILE}" = "${NEWEST_FILE}" ]; then
        KEPT_COUNT=$((KEPT_COUNT + 1))
        continue
    fi

    # Determine file modification age in seconds
    FILE_MTIME=$(stat -c%Y "${FILE}" 2>/dev/null || stat -f%m "${FILE}")
    AGE_SECONDS=$((NOW - FILE_MTIME))

    # Keep files younger than 14 days
    if [ "${AGE_SECONDS}" -lt "${DAILY_LIMIT}" ]; then
        KEPT_COUNT=$((KEPT_COUNT + 1))
        continue
    fi

    # If older than monthly limit (1 year), mark for deletion
    if [ "${AGE_SECONDS}" -gt "${MONTHLY_LIMIT}" ]; then
        if [ "${DRY_RUN}" = "true" ]; then
            echo "[DRY-RUN] Would delete expired backup: ${FILE}"
        else
            echo "[ACTION] Deleting expired backup: ${FILE}"
            rm -f "${FILE}"
        fi
        DELETED_COUNT=$((DELETED_COUNT + 1))
    else
        # Retain weekly/monthly snapshots
        KEPT_COUNT=$((KEPT_COUNT + 1))
    fi
done

echo "[SUMMARY] Retention Pruning Complete. Kept: ${KEPT_COUNT}, Pruned: ${DELETED_COUNT}"
exit 0
