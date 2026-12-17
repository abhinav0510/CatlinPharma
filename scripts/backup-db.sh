#!/usr/bin/env bash
# Earlier name, still used by existing cron entries. backup.sh saves the database and the files together.
exec "$(dirname "$0")/backup.sh"
