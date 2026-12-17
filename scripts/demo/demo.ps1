# Builds a demonstration company in its own database (pharma_demo) and starts it for a presentation on this computer.
#   .\scripts\demo\demo.ps1            new demo data, then starts server and website: http://localhost:3000
#   .\scripts\demo\demo.ps1 -Keep      starts with the data of the last time
# Needs PostgreSQL and the password of its user postgres in SPRING_DATASOURCE_PASSWORD. Your other databases are not touched.
# Once before: server\mvnw.cmd -DskipTests package   and, in client:  npm install
param([switch]$Keep, [string]$Psql, [int]$DatabasePort = 5432, [int]$ServerPort = 8095, [int]$SitePort = 3000)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
$password = $env:SPRING_DATASOURCE_PASSWORD
if (-not $password) { throw 'Set SPRING_DATASOURCE_PASSWORD to the password of the PostgreSQL user postgres first.' }
$jar = Get-ChildItem "$root\server\target\backend-*.jar" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $jar) { throw 'Build the server first: cd server; .\mvnw.cmd -DskipTests package' }
if (-not (Test-Path "$root\client\node_modules")) { throw 'Install the website first: cd client; npm install' }
if (-not $Psql) { $Psql = (Get-Command psql -ErrorAction SilentlyContinue).Source }
if (-not $Psql) { $Psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1 -ExpandProperty FullName }
if (-not $Psql) { throw 'psql was not found. Install PostgreSQL, or pass its place with -Psql.' }
$java = if ($env:JAVA_HOME) { "$env:JAVA_HOME\bin\java.exe" } else { 'java' }
foreach ($port in $ServerPort, $SitePort) { if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw "Port $port is in use. Close the other program or choose another port." } }

$work = "$root\dev-data\demo"; New-Item -ItemType Directory -Force "$work\tmp", "$work\uploads" | Out-Null
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:$DatabasePort/pharma_demo"; $env:SPRING_DATASOURCE_USERNAME = 'postgres'
$env:FILE_UPLOAD_DIR = "$work\uploads"; $env:CORS_ALLOWED_ORIGINS = "http://localhost:$SitePort"; $env:PGPASSWORD = $password; $env:PGCLIENTENCODING = 'UTF8'
$connection = '-h', 'localhost', '-p', "$DatabasePort", '-U', 'postgres', '-q', '-v', 'ON_ERROR_STOP=1'
$owner = 'super@demo.test'; $ownerPassword = 'Demo#1234567'
$started = @()
try {
  if (-not $Keep) {
    & $Psql @connection -d postgres -c 'SET client_min_messages = warning' -c 'DROP DATABASE IF EXISTS pharma_demo WITH (FORCE)' -c 'CREATE DATABASE pharma_demo'
    if ($LASTEXITCODE) { throw 'PostgreSQL does not answer, or the password is wrong.' }
    "$owner`nDemo super admin`n$ownerPassword`n$ownerPassword" | & $java "-Djava.io.tmpdir=$work\tmp" -jar $jar.FullName --create-super-admin | Select-Object -Last 1
  }
  $started += Start-Process $java -ArgumentList "`"-Djava.io.tmpdir=$work\tmp`"", '-jar', "`"$($jar.FullName)`"", "--server.port=$ServerPort", '--server.address=127.0.0.1' -PassThru -WindowStyle Hidden -RedirectStandardOutput "$work\server.log"
  $up = $false
  foreach ($i in 1..90) { try { Invoke-WebRequest "http://127.0.0.1:$ServerPort/actuator/health" -UseBasicParsing | Out-Null; $up = $true; break } catch { Start-Sleep 1 } }
  if (-not $up) { throw "The server did not start, see $work\server.log" }
  if (-not $Keep) {
    Write-Host 'Creating the demo company, about a minute...'
    node "$PSScriptRoot\demo-data.mjs" "http://127.0.0.1:$ServerPort" $owner $ownerPassword
    if ($LASTEXITCODE) { throw 'The demo data could not be created.' }
    & $Psql @connection -d pharma_demo -f "$PSScriptRoot\demo-history.sql"
    if ($LASTEXITCODE) { throw 'The history could not be created.' }
  }
  $site = "$root\client\.next\standalone"; $env:BACKEND_URL = "http://127.0.0.1:$ServerPort"; $env:SITE_URL = "http://localhost:$SitePort"
  if (-not $Keep) { # the address of the server becomes part of the build
    Write-Host 'Building the website, about a minute...'
    Push-Location "$root\client"; $env:TEMP = "$work\tmp"; $env:TMP = $env:TEMP; cmd /c "npm run build > `"$work\build.log`" 2>&1"; $code = $LASTEXITCODE; Pop-Location
    if ($code) { throw "The website could not be built, see $work\build.log" }
  }
  Copy-Item "$root\client\public" $site -Recurse -Force; Copy-Item "$root\client\.next\static" "$site\.next" -Recurse -Force
  $env:PORT = "$SitePort"; $env:HOSTNAME = 'localhost'
  Write-Host "`nWebsite: http://localhost:$SitePort   Admin: http://localhost:$SitePort/admin`nSuper admin: $owner / $ownerPassword   Everyone else: see docs/DEMO.md, password Demo#12345`nStop with Ctrl+C.`n"
  node "$site\server.js"
} finally {
  $started | ForEach-Object { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }
}
