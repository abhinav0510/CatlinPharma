# Hosting with Supabase, Render and Vercel

| Part | Where | Folder |
|---|---|---|
| Database (PostgreSQL) | Supabase | created by the server at its first start |
| Server (Java) | Render | `server` |
| Website and admin panel | Vercel | `client` |

`.env.example` is for the other way, one server with Docker. It is not read here.

## 1. Supabase

1. Create a project. Choose the region that is nearest to your users, and **the same region for Render later**: every click asks the database several times.
2. Set a database password of letters and digits only, and write it down.
3. Press **Connect** and choose **Session pooler**. You need from it:
   - the host, like `aws-0-ap-south-1.pooler.supabase.com`
   - the user, like `postgres.abcdefghijkl`
   - the port **5432**

| Connection | Use it? |
|---|---|
| Session pooler, port 5432 | **Yes** |
| Direct connection, `db.....supabase.co` | No: it needs IPv6, or a paid extra of Supabase |
| Transaction pooler, port 6543 | No: the server would fail at random |

Do not create tables by hand. The server creates them in the schema `pharma`. Leave this schema out of **Settings > API > Exposed schemas**: the data would otherwise be reachable without the server and its permissions.

## 2. Render

New > Web Service > this repository.

| Field | Value |
|---|---|
| Language | Docker |
| Root Directory | `server` |
| Health Check Path | `/actuator/health` |

Environment variables:

| Key | Value |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<host>:5432/postgres?sslmode=require` |
| `SPRING_DATASOURCE_USERNAME` | `postgres.<project>` |
| `SPRING_DATASOURCE_PASSWORD` | the database password |
| `JWT_SECRET` | output of `openssl rand -hex 48` |
| `CORS_ALLOWED_ORIGINS` | `https://<project>.vercel.app`, several separated by commas |
| `JAVA_TOOL_OPTIONS` | `-Xmx256m` with 512 MB of memory, `-Xmx1g` with 2 GB |
| `TZ` | `Asia/Kolkata` |

The address begins with `jdbc:postgresql://` and contains neither user nor password. No quotes around the values.

Uploaded pictures need a disk with the mount path `/app/uploads`. Without one, as on the free plan, they are gone after every restart. Documents of customers and doctors are in the database and stay.

## 3. Vercel

Import the repository with **Root Directory** `client`. Environment variables:

| Key | Value |
|---|---|
| `BACKEND_URL` | `https://<service>.onrender.com` |
| `SITE_URL` | `https://<project>.vercel.app` |

`BACKEND_URL` becomes part of the build: after a change, deploy again.

## 4. Super admin

In PowerShell, in the project folder, after `cd server; .\mvnw.cmd -DskipTests package; cd ..`:

```powershell
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://<host>:5432/postgres?sslmode=require"
$env:SPRING_DATASOURCE_USERNAME = "postgres.<project>"
$env:SPRING_DATASOURCE_PASSWORD = "<database password>"
java -jar server\target\backend-0.0.1-SNAPSHOT.jar --create-super-admin
```

## 5. Backup

Do not rely on the host alone. This saves everything except the uploaded pictures into one file:

```powershell
$env:PGPASSWORD = "<database password>"
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" "host=<host> port=5432 user=postgres.<project> dbname=postgres sslmode=require" -n pharma --no-owner -f backup.sql
```

## When it does not start

| In the log of Render | Reason |
|---|---|
| `claims to not accept jdbcUrl, ${SPRING_DATASOURCE_URL}` | The variable is missing |
| `UnknownHostException` or `Network is unreachable` | Direct connection instead of the session pooler |
| `password authentication failed` or `Tenant or user not found` | Wrong password, or the user without `.<project>`, or the host of another region |
| `prepared statement ... does not exist` | Port 6543 instead of 5432 |
| `max clients reached` | Too many connections: set `DB_POOL_SIZE` to 4 |
| `JWT_SECRET is too short` | Use the output of `openssl rand -hex 48` |
| Sign-in answers 403 in the browser | The address of the website is missing in `CORS_ALLOWED_ORIGINS` |

Free plans: Supabase pauses a project after about a week without use and allows 500 MB; Render sleeps after 15 minutes. Good for showing, not for a customer's records.
