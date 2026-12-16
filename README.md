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
| `server/` | REST API (Java 17, Spring Boot, MySQL, Flyway) |
| `Caddyfile` | Public entrance in production, with automatic HTTPS |
| `scripts/` | Backup, restore and content export; `scripts/qa` holds the API checks |
| `docs/` | [What is built and what is not](docs/IMPLEMENTATION-REPORT.md), guide for a new customer, earlier quality report; `docs/archive` holds older notes |
| `dev-data/` | Local database and uploads (not in git) |

## Run locally

Needs JDK 17 or newer, Node 20 or newer, and MySQL 8 on port 3306. Use three PowerShell windows, all starting in the project folder.

```powershell
# 1. Database (only if you use the portable copy in dev-data)
cd dev-data\mysql; .\server\bin\mysqld.exe --defaults-file=my.ini --console

# 2. Server: http://localhost:8080
cd server
$env:JAVA_HOME = "C:\Program Files\Java\jdk-24"
$env:SPRING_DATASOURCE_PASSWORD = "<your MySQL root password>"
.\mvnw.cmd spring-boot:run

# 3. Client: http://localhost:3000  (admin panel: /admin)
cd client
npm install
npm run dev
```

The tables are created on the first start. Create your account in a fourth window:

```powershell
cd server; .\mvnw.cmd -DskipTests package; cd ..     # once
.\scripts\create-super-admin.ps1
```

## Test

```powershell
cd server; .\mvnw.cmd test          # needs MySQL and SPRING_DATASOURCE_PASSWORD
cd client; npx eslint --quiet src; npm run build
# These write test data: each needs its own empty scratch database with one super admin
node scripts/qa/api-check.mjs http://localhost:8080 <super admin e-mail> <password>
node scripts/qa/crm-check.mjs http://localhost:8080 <super admin e-mail> <password>
```

## Deploy

On a Linux server with Docker, ports 80 and 443 open, one server per customer:

1. Point the DNS records of the domain and its `www` address to the server.
2. `./scripts/new-installation.sh` asks for the domain and writes `.env` with random passwords. Keep a copy of that file.
3. `docker compose up -d --build`. The HTTPS certificate is fetched on the first start and renewed automatically.
4. `./scripts/create-super-admin.sh`
5. Sign in at `/admin` and work through "Before you go live" on the dashboard.
6. Daily backups: add these lines with `crontab -e` (as root, with your own path), and copy `/var/backups/pharma` to another machine. Test a restore with `scripts/restore-disaster.sh` before the customer starts.

```
0 2 * * * /opt/pharma/scripts/backup-db.sh
15 2 * * * /opt/pharma/scripts/backup-uploads.sh
```

Every push to `main` is tested. It is deployed only when the GitHub repository has the variable `DEPLOY_PATH` (for example `/opt/pharma`) and the secrets `VPS_HOST`, `VPS_USERNAME` and `VPS_SSH_KEY`.

### Updating the existing Catlin server

Before updating, back up the database and uploads, then add to its `.env`: `COMPOSE_PROJECT_NAME=catlin`, `DOMAIN=catlinpharmaceuticals.com`, `DB_NAME` and `DB_USER` with their present values (`catlin_cms` and `catlin_user` unless changed). Without them it starts with an empty database; the old data stays in the old volume. Upload the logo and home page picture (`docs/archive/catlin-assets`) in the Media Library and select them in Settings.

E-mail alerts for new inquiries need the `SMTP_*` values. Inquiries are saved in the admin panel with or without them.
