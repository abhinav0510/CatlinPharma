# Pharma business platform

CRM, field force, sales, factory records and website for one pharmaceutical company: manufacturer, marketing or PCD company, distributor or wholesaler. Modules that a customer does not need are switched off. Sold as a separate copy to each customer; see [docs/NEW-CUSTOMER.md](docs/NEW-CUSTOMER.md).

- **Website:** products, dealer directory, news, gallery, jobs, inquiries, side-effect reports
- **Factory:** material lots with quarantine and quality approval, production batches with materials and yield, release by a second person, recall by batch or material lot
- **CRM and field force:** doctors, trade customers, territories, leads, tour plans, visits with location, day reports, RCPA, leave and expenses, samples and promotional material under UCPMP 2024
- **Distribution:** quotations, orders with approval, schemes, stockists with primary and secondary sales, several warehouses
- **Analytics, import, webhooks**
- **Sales:** stock by batch and expiry, GST invoices with retailer and stockist prices and free packs, returns, payments, credit limits, customers, reports, prescription register, staff roles, activity log

| Folder | Contents |
|---|---|
| `client/` | Website and admin panel (Next.js, React, Tailwind) |
| `server/` | REST API (Java 17, Spring Boot, PostgreSQL, Flyway) |
| `Caddyfile` | Public entrance in production, with automatic HTTPS |
| `scripts/` | Installation, backup, restore, update; `scripts/demo` a made-up company for presentations; `scripts/qa` the checks |
| `design/` | The 3D objects of the website as a Blender script |
| `docs/` | [What is built and what is not](docs/IMPLEMENTATION-REPORT.md), guide for a new customer, earlier quality report; `docs/archive` holds older notes |
| `dev-data/` | Local database and uploads (not in git) |

## Run locally

Needs JDK 17 or newer, Node 22 or newer (24 in production), and PostgreSQL 15 or newer with an empty database `pharma_dev` (`createdb -U postgres pharma_dev`). Use two PowerShell windows, both starting in the project folder.

```powershell
# 1. Server: http://localhost:8080
cd server
$env:JAVA_HOME = "C:\Program Files\Java\jdk-24"
$env:SPRING_DATASOURCE_PASSWORD = "<password of the PostgreSQL user postgres>"
# another port or name: $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:5433/pharma_dev"
.\mvnw.cmd spring-boot:run

# 2. Client: http://localhost:3000  (admin panel: /admin)
cd client
npm install
npm run dev
```

The tables are created on the first start. Create your account in a third window:

```powershell
cd server; .\mvnw.cmd -DskipTests package; cd ..     # once
.\scripts\create-super-admin.ps1
```

## Show it to a customer

`.\scripts\demo\demo.ps1` builds a made-up company with three months of data in its own database and starts it. See [docs/DEMO.md](docs/DEMO.md).

## Test

```powershell
cd server; .\mvnw.cmd test          # needs PostgreSQL and SPRING_DATASOURCE_PASSWORD
cd client; npx eslint --quiet src; npm run build
# These write test data: each needs its own empty scratch database with one super admin
node scripts/qa/api-check.mjs http://localhost:8080 <super admin e-mail> <password>
node scripts/qa/crm-check.mjs http://localhost:8080 <super admin e-mail> <password>
# Speed with 100,000 invoices and 300,000 visits: load scripts/qa/load-data.sql into a scratch database first
node scripts/qa/load-check.mjs http://localhost:8080 <super admin e-mail> <password>
```

## Deploy

Two ways: one server with Docker, described here, which keeps everything together and suits customers; or [Supabase, Render and Vercel](docs/SUPABASE.md).

On a Linux server with 4 GB of memory or more, Docker, ports 80 and 443 open, one server per customer:

1. Point the DNS records of the domain and its `www` address to the server.
2. `./scripts/new-installation.sh` asks for the domain and writes `.env` with random passwords. Keep a copy of that file outside the server.
3. `docker compose up -d --build --wait`. The HTTPS certificate is fetched on the first start and renewed automatically.
4. `./scripts/create-super-admin.sh`
5. Sign in at `/admin` and work through "Before you go live" on the dashboard.
6. Set up the backup, see below.

### Backup

One script saves the database and the uploaded files together, checks them, encrypts them, removes old ones (14 days, then one per week, then one per month) and copies them to another place. Set `OFFSITE_TYPE` and `OFFSITE_DESTINATION` in `.env` for that copy: a backup on the same server is lost together with the server. Then, with `crontab -e` as root:

```
0 2 * * * /opt/pharma/scripts/backup.sh >> /var/log/pharma-backup.log 2>&1
```

| Command | What it does |
|---|---|
| `./scripts/restore.sh --test` | Loads the newest backup next to the live data and compares the numbers of records. Do this before the customer starts and then every month |
| `./scripts/restore.sh --live` | Replaces the live data by a backup, after saving the present state |
| `./scripts/restore.sh --list` | Shows the backups |
| `./scripts/update.sh` | Backup, newest version, start, check; says how to go back when it does not start |

Administrators see a warning on the dashboard when the last backup is older than two days. `.env` holds `BACKUP_PASSWORD`: without it nobody can open the backups.

Every push to `main` is tested. It is deployed only when the GitHub repository has the variable `DEPLOY_PATH` (for example `/opt/pharma`) and the secrets `VPS_HOST`, `VPS_USERNAME` and `VPS_SSH_KEY`.

### Updating the existing Catlin server

That server holds its data in **MySQL**. This version uses PostgreSQL, so the data must be taken over. A plain `git pull` starts with an empty database; the old one stays untouched in its volume.

1. Copy the MySQL database (`mysqldump`) and the uploads to another computer.
2. Start the last MySQL version (commit `4bba3a6`) once, so that the tables are up to date, then stop the website: nothing may change from now on.
3. Put `COMPOSE_PROJECT_NAME=catlin` and `DOMAIN=catlinpharmaceuticals.com` into its `.env` and start this version once, so that it creates its tables.
4. Follow the first lines of `scripts/mysql-to-postgres.mjs`. The copy is refused unless every row arrives.

Try this with a copy on another computer first. Upload the logo and home page picture (`docs/archive/catlin-assets`) in the Media Library and select them in Settings.

E-mail alerts for new inquiries need the `SMTP_*` values. Inquiries are saved in the admin panel with or without them.
