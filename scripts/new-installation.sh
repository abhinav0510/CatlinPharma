#!/usr/bin/env bash
# Prepares the .env file for one customer: asks for the domain and generates every secret.
# Usage (on the customer's server, inside the project folder): ./scripts/new-installation.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -e .env ]; then
  echo "There is already an .env file. Its passwords belong to the existing database, so it is not replaced." >&2
  exit 1
fi

read -r -p "Domain without www, e.g. xyzpharma.com: " domain
if ! [[ "$domain" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]]; then
  echo "That is not a domain name (small letters, no https://)." >&2
  exit 1
fi

secret() { openssl rand -hex "$1"; }
umask 077
sed -e "s|^DOMAIN=.*|DOMAIN=${domain}|" \
    -e "s|^DB_PASSWORD=.*|DB_PASSWORD=$(secret 20)|" \
    -e "s|^DB_ROOT_PASSWORD=.*|DB_ROOT_PASSWORD=$(secret 20)|" \
    -e "s|^BACKUP_PASSWORD=.*|BACKUP_PASSWORD=$(secret 20)|" \
    -e "s|^JWT_SECRET=.*|JWT_SECRET=$(secret 48)|" \
    .env.example > .env

cat <<EOF

.env is ready for ${domain}. Keep a copy in a safe place: without it neither the database nor the encrypted backups can be opened.
Next:
  1. Point the DNS records of ${domain} and www.${domain} to this server.
  2. docker compose up -d --build --wait
  3. ./scripts/create-super-admin.sh
  4. Open https://${domain}/admin
  5. Set OFFSITE_TYPE in .env, add scripts/backup.sh to cron and try ./scripts/restore.sh --test (README, "Backup")
EOF
