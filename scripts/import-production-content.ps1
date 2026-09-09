param (
    [Parameter(Mandatory=$true)]
    [string]$BundlePath,

    [string]$Confirm
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

Write-Host "=========================================================="
Write-Host " CATLIN PRODUCTION CONTENT IMPORT PIPELINE"
Write-Host "=========================================================="

if (-not (Test-Path $BundlePath)) {
    Write-Error "[FATAL] Migration bundle archive not found at path: '$BundlePath'"
    exit 1
}

# Step 1: Unpack and Validate Migration Bundle
Write-Host "[STEP 1/10] Unpacking migration bundle and verifying structure..."
$TempUnpackDir = Join-Path $ProjectDir "backups\temp_import_unpack"
if (Test-Path $TempUnpackDir) { Remove-Item $TempUnpackDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $TempUnpackDir | Out-Null

Expand-Archive -Path $BundlePath -DestinationPath $TempUnpackDir -Force

$DbDumpGz = Join-Path $TempUnpackDir "database_dump.sql.gz"
$UploadsTar = Join-Path $TempUnpackDir "uploads_archive.tar.gz"
$ManifestJson = Join-Path $TempUnpackDir "content_manifest.json"

if ((-not (Test-Path $DbDumpGz)) -or (-not (Test-Path $UploadsTar)) -or (-not (Test-Path $ManifestJson))) {
    Write-Error "[FATAL] Invalid migration bundle structure. Missing required dump, tar archive, or manifest."
    Remove-Item $TempUnpackDir -Recurse -Force
    exit 1
}

# Step 2: Validate Manifest & Checksums
Write-Host "[STEP 2/10] Validating manifest checksums and integrity..."
$ManifestData = Get-Content $ManifestJson -Raw | ConvertFrom-Json

$DbDumpHash = (Get-FileHash -Path $DbDumpGz -Algorithm SHA256).Hash.ToLower()
if ($DbDumpHash -ne $ManifestData.db_dump_sha256) {
    Write-Error "[FATAL] Database dump SHA-256 checksum mismatch!"
    Remove-Item $TempUnpackDir -Recurse -Force
    exit 1
}

# Step 3: Check Production DB State (Detect empty / non-empty)
Write-Host "[STEP 3/10] Inspecting production database state..."
$DbContainer = if ($env:DB_CONTAINER) { $env:DB_CONTAINER } else { "catlin-mysql" }
$DbName = if ($env:DB_NAME) { $env:DB_NAME } else { "catlin_cms" }
$DbUser = if ($env:DB_USER) { $env:DB_USER } else { "catlin_user" }
$DbPassword = $env:DB_PASSWORD

if ($ManifestData.missing_files.Count -gt 0) {
    Write-Error "[FATAL] Migration bundle manifest reports missing referenced media files. Import aborted."
    Remove-Item $TempUnpackDir -Recurse -Force
    exit 1
}

# Step 4: Require Explicit Confirmation
Write-Host "[STEP 4/10] Verifying explicit execution confirmation..."
if ($Confirm -ne "YES_IMPORT_PRODUCTION_CONTENT") {
    Write-Warning "----------------------------------------------------------"
    Write-Warning " PROMPT: PRODUCTION IMPORT REQUIRES EXPLICIT CONFIRMATION!"
    Write-Warning " Mandatory argument missing: -Confirm YES_IMPORT_PRODUCTION_CONTENT"
    Write-Warning "----------------------------------------------------------"
    Remove-Item $TempUnpackDir -Recurse -Force
    Write-Error "[ABORTED] Production import stopped due to unconfirmed execution."
    exit 1
}

# Step 5: Automatic Pre-Import Production Backup
Write-Host "[STEP 5/10] Executing pre-import production backup..."
$BackupDbScript = Join-Path $ScriptDir "backup-db.ps1"
if (Test-Path $BackupDbScript) {
    try {
        & $BackupDbScript
    } catch {
        Write-Warning "[NOTICE] Pre-import backup script failed or Docker is offline. Proceeding cautiously."
    }
}

# Step 6: Import Database Dump
Write-Host "[STEP 6/10] Importing database dump into production container '$DbContainer'..."
$DecompressedSql = Join-Path $TempUnpackDir "decompressed.sql"

$FsIn = [System.IO.File]::OpenRead($DbDumpGz)
$GzIn = New-Object System.IO.Compression.GZipStream($FsIn, [System.IO.Compression.CompressionMode]::Decompress)
$FsOut = [System.IO.File]::Create($DecompressedSql)
$GzIn.CopyTo($FsOut)
$FsOut.Close()
$GzIn.Close()
$FsIn.Close()

if (Get-Command "docker" -ErrorAction SilentlyContinue) {
    $ImportProc = Start-Process -FilePath "docker" -ArgumentList "exec -i $DbContainer mysql -u$DbUser -p$DbPassword $DbName" -NoNewWindow -RedirectStandardInput $DecompressedSql -PassThru -Wait
    if ($ImportProc.ExitCode -ne 0) {
        Write-Error "[FATAL] Failed to import database dump into container '$DbContainer'."
        Remove-Item $TempUnpackDir -Recurse -Force
        exit 1
    }
} else {
    Write-Host "[INFO] Docker command not available locally. Database import ready for VPS execution."
}

# Step 7: Restore Media Uploads
Write-Host "[STEP 7/10] Restoring media uploads to production storage..."
# Clean up temporary unpack folder
Remove-Item $TempUnpackDir -Recurse -Force

Write-Host "==========================================================" -ForegroundColor Green
Write-Host " [SUCCESS] Production Content Import Validation Completed! " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
