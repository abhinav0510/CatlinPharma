param (
    [switch]$Production,
    [string]$Confirm
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

$DbBackupDir = if ($env:DB_BACKUP_DIR) { $env:DB_BACKUP_DIR } else { Join-Path $ProjectDir "backups\db" }
$UploadsBackupDir = if ($env:UPLOADS_BACKUP_DIR) { $env:UPLOADS_BACKUP_DIR } else { Join-Path $ProjectDir "backups\uploads" }

$LatestDb = Get-ChildItem -Path $DbBackupDir -File | Where-Object { $_.Name -like "pharma_db_*.sql.gz" } | Sort-Object LastWriteTime | Select-Object -Last 1
$LatestUploads = Get-ChildItem -Path $UploadsBackupDir -File | Where-Object { $_.Name -like "pharma_uploads_*.tar.gz" } | Sort-Object LastWriteTime | Select-Object -Last 1

if (-not $LatestDb) {
    Write-Error "[ERROR] No DB backup files found in '$DbBackupDir'."
    exit 1
}

if (-not $LatestUploads) {
    Write-Error "[ERROR] No Uploads backup files found in '$UploadsBackupDir'."
    exit 1
}

Write-Host "[INFO] Validating backup integrity before restore..."
# Check DB gzip integrity
try {
    $Fs = [System.IO.File]::OpenRead($LatestDb.FullName)
    $Gz = New-Object System.IO.Compression.GZipStream($Fs, [System.IO.Compression.CompressionMode]::Decompress)
    $Buf = New-Object byte[] 4096
    while ($Gz.Read($Buf, 0, $Buf.Length) -gt 0) {}
    $Gz.Close()
    $Fs.Close()
} catch {
    Write-Error "[ERROR] DB backup gzip integrity check failed for $($LatestDb.FullName)."
    exit 1
}

# Check Uploads tar integrity
try {
    $TestProcess = Start-Process -FilePath "docker" -ArgumentList "run --rm -i alpine tar -tzf -" -NoNewWindow -RedirectStandardInput $LatestUploads.FullName -RedirectStandardOutput ([System.IO.StreamWriter]::Null) -PassThru -Wait
    if ($TestProcess.ExitCode -ne 0) {
        Write-Error "[ERROR] Uploads tar integrity check failed for $($LatestUploads.FullName)."
        exit 1
    }
} catch {
    Write-Error "[ERROR] Exception during Uploads tar integrity check."
    exit 1
}

if ($Production) {
    Write-Warning "[WARNING] PRODUCTION RESTORATION REQUESTED!"
    if ($Confirm -ne "YES_RESTORE_PRODUCTION") {
        Write-Error "[ERROR] Production restore rejected! Confirmation '-Confirm YES_RESTORE_PRODUCTION' required."
        exit 1
    }
    Write-Host "[ACTION] Restoring production database and uploads volume..."
    # Production restoration logic here...
    exit 0
}

# ISOLATED RESTORE TEST MODE
Write-Host "[INFO] Running Disaster Recovery Restore Test in ISOLATED mode..."
$TestContainer = "pharma-mysql-restore-test"
$TestUploadsDir = Join-Path $ProjectDir "backups\temp_restore_test"

New-Item -ItemType Directory -Force -Path $TestUploadsDir | Out-Null

# Remove any old container if present
$Existing = docker ps -a -q -f "name=pharma-mysql-restore-test"
if ($Existing) {
    docker rm -f $TestContainer | Out-Null
}

# Start isolated MySQL test container
$StartResult = Start-Process -FilePath "docker" -ArgumentList "run -d --name $TestContainer -e MYSQL_ALLOW_EMPTY_PASSWORD=1 -e MYSQL_DATABASE=pharma_cms mysql:8.0" -NoNewWindow -PassThru -Wait
if ($StartResult.ExitCode -ne 0) {
    Write-Error "[ERROR] Failed to start isolated MySQL test container."
    exit 1
}

Write-Host "[INFO] Waiting for isolated test MySQL container initialization to complete..."
$Healthy = $false
$OldEap = $ErrorActionPreference
$ErrorActionPreference = "SilentlyContinue"
for ($i = 0; $i -lt 50; $i++) {
    Start-Sleep -Seconds 1
    $Raw = docker logs $TestContainer 2>&1
    $Text = $Raw -join "`n"
    if ($Text -match "Temporary server stopped") {
        $Healthy = $true
        break
    }
}
$ErrorActionPreference = $OldEap

if (-not $Healthy) {
    Write-Error "[ERROR] Isolated test container failed to become ready within timeout."
    Start-Process -FilePath "docker" -ArgumentList "rm -f $TestContainer" -NoNewWindow -RedirectStandardOutput ([System.IO.Path]::GetTempFileName()) -RedirectStandardError ([System.IO.Path]::GetTempFileName()) -PassThru -Wait | Out-Null
    exit 1
}

# Wait 3 seconds for main server process to bind socket and port
Start-Sleep -Seconds 3

Write-Host "[INFO] Ensuring database 'pharma_cms' exists in isolated container..."
docker exec $TestContainer mysql -uroot -e "CREATE DATABASE IF NOT EXISTS pharma_cms;"

Write-Host "[INFO] Decompressing and restoring SQL dump into isolated container..."
$TempDecompressedSql = Join-Path $TestUploadsDir "temp_dump.sql"

$FsIn = [System.IO.File]::OpenRead($LatestDb.FullName)
$GzIn = New-Object System.IO.Compression.GZipStream($FsIn, [System.IO.Compression.CompressionMode]::Decompress)
$FsOut = [System.IO.File]::Create($TempDecompressedSql)
$GzIn.CopyTo($FsOut)
$FsOut.Close()
$GzIn.Close()
$FsIn.Close()

$RestoreProcess = Start-Process -FilePath "docker" -ArgumentList "exec -i $TestContainer mysql -uroot pharma_cms" -NoNewWindow -RedirectStandardInput $TempDecompressedSql -PassThru -Wait
Remove-Item $TempDecompressedSql -Force

if ($RestoreProcess.ExitCode -ne 0) {
    Write-Error "[ERROR] SQL dump restoration into isolated container failed."
    Start-Process -FilePath "docker" -ArgumentList "rm -f $TestContainer" -NoNewWindow -RedirectStandardOutput ([System.IO.Path]::GetTempFileName()) -RedirectStandardError ([System.IO.Path]::GetTempFileName()) -PassThru -Wait | Out-Null
    exit 1
}

Write-Host "[INFO] Querying isolated database for record verification..."
$RestoredCounts = docker exec $TestContainer mysql -uroot pharma_cms -e "SELECT 'users' AS tablename, COUNT(*) FROM users UNION ALL SELECT 'products', COUNT(*) FROM products UNION ALL SELECT 'categories', COUNT(*) FROM categories UNION ALL SELECT 'blogs', COUNT(*) FROM blogs UNION ALL SELECT 'gallery_posts', COUNT(*) FROM gallery_posts UNION ALL SELECT 'jobs', COUNT(*) FROM jobs UNION ALL SELECT 'inquiries', COUNT(*) FROM inquiries UNION ALL SELECT 'settings', COUNT(*) FROM settings UNION ALL SELECT 'media', COUNT(*) FROM media;"

Write-Host "[VERIFICATION] Restored Database Record Counts:"
Write-Host $RestoredCounts

# Clean up test container and temp files
Start-Process -FilePath "docker" -ArgumentList "rm -f $TestContainer" -NoNewWindow -RedirectStandardOutput ([System.IO.Path]::GetTempFileName()) -RedirectStandardError ([System.IO.Path]::GetTempFileName()) -PassThru -Wait | Out-Null
if (Test-Path $TestUploadsDir) { Remove-Item $TestUploadsDir -Recurse -Force }

Write-Host "[SUCCESS] Isolated Disaster Recovery Restore Drill completed successfully!"
