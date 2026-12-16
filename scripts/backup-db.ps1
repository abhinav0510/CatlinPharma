# PowerShell Database Backup Script
$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

# Load .env if present
$EnvFile = Join-Path $ProjectDir ".env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match "^\s*([^#=]+)\s*=\s*(.*)\s*$") {
            $name = $matches[1].Trim()
            $val = $matches[2].Trim()
            [Environment]::SetEnvironmentVariable($name, $val, "Process")
        }
    }
}

$DbContainer = if ($env:DB_CONTAINER) { $env:DB_CONTAINER } else { "pharma-mysql" }
$DbName = if ($env:DB_NAME) { $env:DB_NAME } else { "pharma_cms" }
$DbUser = if ($env:DB_USER) { $env:DB_USER } else { "pharma_user" }
$DbPassword = $env:DB_PASSWORD
$BackupDir = if ($env:BACKUP_DIR) { $env:BACKUP_DIR } else { Join-Path $ProjectDir "backups\db" }
$ManifestFile = if ($env:MANIFEST_FILE) { $env:MANIFEST_FILE } else { Join-Path $ProjectDir "backups\manifest.log" }

if (-not $DbPassword) {
    Write-Error "[ERROR] Database password (DB_PASSWORD) is not set."
    exit 1
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $ManifestFile) | Out-Null

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFilename = "pharma_db_${Timestamp}.sql.gz"
$BackupPath = Join-Path $BackupDir $BackupFilename

Write-Host "[INFO] Starting database backup for '${DbName}' from container '${DbContainer}'..."

# Run mysqldump inside container and pipe to gzip or output file
$TempSqlPath = Join-Path $BackupDir "temp_${Timestamp}.sql"
try {
    $DumpProcess = Start-Process -FilePath "docker" -ArgumentList "exec -e MYSQL_PWD=$DbPassword $DbContainer mysqldump -u$DbUser --single-transaction --quick --no-tablespaces --routines --triggers --events $DbName" -NoNewWindow -RedirectStandardOutput $TempSqlPath -PassThru -Wait
    if ($DumpProcess.ExitCode -ne 0 -or -not (Test-Path $TempSqlPath) -or (Get-Item $TempSqlPath).Length -eq 0) {
        Write-Error "[ERROR] mysqldump execution failed or returned empty file."
        if (Test-Path $TempSqlPath) { Remove-Item $TempSqlPath -Force }
        exit 1
    }

    # Compress SQL file to gzip using .NET GZipStream
    $SqlBytes = [System.IO.File]::ReadAllBytes($TempSqlPath)
    $Fs = [System.IO.File]::Create($BackupPath)
    $Gz = New-Object System.IO.Compression.GZipStream($Fs, [System.IO.Compression.CompressionLevel]::Optimal)
    $Gz.Write($SqlBytes, 0, $SqlBytes.Length)
    $Gz.Close()
    $Fs.Close()
    Remove-Item $TempSqlPath -Force
} catch {
    Write-Error "[ERROR] Failed during database dump compression: $_"
    if (Test-Path $TempSqlPath) { Remove-Item $TempSqlPath -Force }
    if (Test-Path $BackupPath) { Remove-Item $BackupPath -Force }
    exit 1
}

# Verify compressed file exists and is non-empty
$FileItem = Get-Item $BackupPath
if ($FileItem.Length -eq 0) {
    Write-Error "[ERROR] Generated backup archive is zero bytes."
    Remove-Item $BackupPath -Force
    exit 1
}

# Verify Gzip integrity by testing stream read
try {
    $FsTest = [System.IO.File]::OpenRead($BackupPath)
    $GzTest = New-Object System.IO.Compression.GZipStream($FsTest, [System.IO.Compression.CompressionMode]::Decompress)
    $Buffer = New-Object byte[] 4096
    while ($GzTest.Read($Buffer, 0, $Buffer.Length) -gt 0) {}
    $GzTest.Close()
    $FsTest.Close()
} catch {
    Write-Error "[ERROR] Gzip archive integrity check failed: $_"
    Remove-Item $BackupPath -Force
    exit 1
}

# Calculate SHA256 checksum
$Hash = (Get-FileHash -Path $BackupPath -Algorithm SHA256).Hash.ToLower()
$Bytes = $FileItem.Length

$ManifestEntry = "$Timestamp | DB | $BackupFilename | $Bytes bytes | SHA256:$Hash | SUCCESS"
Add-Content -Path $ManifestFile -Value $ManifestEntry

Write-Host "[SUCCESS] Database backup completed: $BackupPath"
Write-Host "          Size: $Bytes bytes | SHA256: $Hash"
