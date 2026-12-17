# Shared by backup.sh, restore.sh and update.sh. The current folder is the project folder.
[ -f .env ] || { echo "There is no .env file in $(pwd)" >&2; exit 1; }

# Reads one value. The file is not executed: passwords may contain any character.
setting() { sed -n "s/^$1=//p" .env | tail -n 1 | tr -d '\r' | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"; }

PROJECT="$(setting COMPOSE_PROJECT_NAME)"
BACKUP_DIR="${BACKUP_DIR:-$(setting BACKUP_DIR)}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/${PROJECT:?COMPOSE_PROJECT_NAME is missing in .env}}"
export BACKUP_PASSWORD="${BACKUP_PASSWORD:-$(setting BACKUP_PASSWORD)}"

# A command inside the database container, as its administrator; the password stays inside
in_mysql() { docker compose exec -T mysql sh -c "export MYSQL_PWD=\"\$MYSQL_ROOT_PASSWORD\"; $1"; }
# tar on the uploaded files, whether the application is running or not
uploads_tar() { docker compose run --rm -T --no-deps --entrypoint tar backend -C /app/uploads "$@"; }
