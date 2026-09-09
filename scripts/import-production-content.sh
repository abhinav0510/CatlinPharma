#!/usr/bin/env bash
set -euo pipefail

BUNDLE_PATH=""
CONFIRM=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --bundle|-BundlePath)
      BUNDLE_PATH="$2"
      shift 2
      ;;
    --confirm|-Confirm)
      CONFIRM="$2"
      shift 2
      ;;
    *)
      shift
      ;;
  esac
done

if [ -z "$BUNDLE_PATH" ]; then
  echo "[FATAL] Usage: $0 --bundle <bundle.zip> --confirm YES_IMPORT_PRODUCTION_CONTENT" >&2
  exit 1
fi

if [ "$CONFIRM" != "YES_IMPORT_PRODUCTION_CONTENT" ]; then
  echo "[FATAL] Explicit confirmation --confirm YES_IMPORT_PRODUCTION_CONTENT is required." >&2
  exit 1
fi

echo "[INFO] Production import script ready."
