# PowerShell Backup Health Check Script
$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

$DbBackupDir = if ($env:DB_BACKUP_DIR) { $env:DB_BACKUP_DIR } else { Join-Path $ProjectDir "backups\db" }
$UploadsBackupDir = if ($env:UPLOADS_BACKUP_DIR) { $env:UPLOADS_BACKUP_DIR } else { Join-Path $ProjectDir "backups\uploads" }
$ManifestFile = if ($env:MANIFEST_FILE) { $env:MANIFEST_FILE } else { Join-Path $ProjectDir "backups\manifest.log" }
$MaxAgeHours = if ($env:BACKUP_MAX_AGE_HOURS) { [int]$env:BACKUP_MAX_AGE_HOURS } else { 26 }

Write-Host "[INFO] Running backup health check (Max Allowed Age: $MaxAgeHours hours)..."

# 1. DB Backup Check
if (-not (Test-Path $DbBackupDir)) {
    Write-Error "[HEALTH CHECK FAILED] DB backup directory '$DbBackupDir' does not exist."
    exit 1
}

$LatestDb = Get-ChildItem -Path $DbBackupDir -File | Where-Object { $_.Name -like "catlin_db_*.sql.gz" } | Sort-Object LastWriteTime | Select-Object -Last 1
if (-not $LatestDb) {
    Write-Error "[HEALTH CHECK FAILED] No DB backup files found in '$DbBackupDir'."
    exit 1
}

$DbAgeHours = ([DateTime]::Now - $LatestDb.LastWriteTime).TotalHours
if ($DbAgeHours -gt $MaxAgeHours) {
    Write-Error "[HEALTH CHECK FAILED] Latest DB backup '$($LatestDb.FullName)' is $($DbAgeHours.ToString('F1'))h old (Max: ${MaxAgeHours}h)."
    exit 1
}

# Check Gzip integrity
try {
    $FsTest = [System.IO.File]::OpenRead($LatestDb.FullName)
    $GzTest = New-Object System.IO.Compression.GZipStream($FsTest, [System.IO.Compression.CompressionMode]::Decompress)
    $Buffer = New-Object byte[] 4096
    while ($GzTest.Read($Buffer, 0, $Buffer.Length) -gt 0) {}
    $GzTest.Close()
    $FsTest.Close()
} catch {
    Write-Error "[HEALTH CHECK FAILED] Latest DB backup '$($LatestDb.FullName)' failed Gzip integrity check."
    exit 1
}

# 2. Uploads Backup Check
if (-not (Test-Path $UploadsBackupDir)) {
    Write-Error "[HEALTH CHECK FAILED] Uploads backup directory '$UploadsBackupDir' does not exist."
    exit 1
}

$LatestUploads = Get-ChildItem -Path $UploadsBackupDir -File | Where-Object { $_.Name -like "catlin_uploads_*.tar.gz" } | Sort-Object LastWriteTime | Select-Object -Last 1
if (-not $LatestUploads) {
    Write-Error "[HEALTH CHECK FAILED] No Uploads backup files found in '$UploadsBackupDir'."
    exit 1
}

$UploadsAgeHours = ([DateTime]::Now - $LatestUploads.LastWriteTime).TotalHours
if ($UploadsAgeHours -gt $MaxAgeHours) {
    Write-Error "[HEALTH CHECK FAILED] Latest Uploads backup '$($LatestUploads.FullName)' is $($UploadsAgeHours.ToString('F1'))h old (Max: ${MaxAgeHours}h)."
    exit 1
}

# Check Tar integrity
try {
    $TestProcess = Start-Process -FilePath "docker" -ArgumentList "run --rm -i alpine tar -tzf -" -NoNewWindow -RedirectStandardInput $LatestUploads.FullName -RedirectStandardOutput ([System.IO.StreamWriter]::Null) -PassThru -Wait
    if ($TestProcess.ExitCode -ne 0) {
        Write-Error "[HEALTH CHECK FAILED] Latest Uploads backup '$($LatestUploads.FullName)' failed Tar integrity check."
        exit 1
    }
} catch {
    Write-Error "[HEALTH CHECK FAILED] Exception during Uploads tar integrity check."
    exit 1
}

# 3. Manifest Check
if (-not (Test-Path $ManifestFile)) {
    Write-Error "[HEALTH CHECK FAILED] Manifest file '$ManifestFile' is missing."
    exit 1
}

Write-Host "[HEALTH CHECK PASSED] All backups are healthy, fresh, and verified."
Write-Host "                       Latest DB: $($LatestDb.Name) ($($DbAgeHours.ToString('F1'))h old)"
Write-Host "                       Latest Uploads: $($LatestUploads.Name) ($($UploadsAgeHours.ToString('F1'))h old)"
