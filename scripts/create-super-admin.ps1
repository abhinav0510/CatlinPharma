# Creates a super admin, or turns an existing account into one and sets a new password.
#   .\scripts\create-super-admin.ps1            this computer (asks for the PostgreSQL password if it is not set)
#   .\scripts\create-super-admin.ps1 -Docker    the running Docker installation
param([switch]$Docker)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

if ($Docker) {
    Push-Location $root
    try { docker compose exec backend java -jar app.jar --create-super-admin } finally { Pop-Location }
    exit $LASTEXITCODE
}

$jar = Get-ChildItem "$root\server\target\backend-*.jar" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $jar) {
    Write-Host 'The server is not built yet. Run this first:  cd server; .\mvnw.cmd -DskipTests package' -ForegroundColor Red
    exit 1
}
$java = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin\java.exe' } else { 'java' }

$asked = -not $env:SPRING_DATASOURCE_PASSWORD
if ($asked) {
    $secret = Read-Host 'Password of the PostgreSQL user postgres' -AsSecureString
    $env:SPRING_DATASOURCE_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
}
Push-Location "$root\server"
try { & $java -jar $jar.FullName --create-super-admin }
finally {
    Pop-Location
    if ($asked) { Remove-Item Env:SPRING_DATASOURCE_PASSWORD }
}
exit $LASTEXITCODE
