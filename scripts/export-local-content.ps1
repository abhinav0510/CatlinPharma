param (
    [switch]$DryRun
)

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

$DbHost = if ($env:SPRING_DATASOURCE_HOST) { $env:SPRING_DATASOURCE_HOST } else { "localhost" }
$DbPort = if ($env:SPRING_DATASOURCE_PORT) { $env:SPRING_DATASOURCE_PORT } else { "3306" }
$DbName = if ($env:SPRING_DATASOURCE_DB) { $env:SPRING_DATASOURCE_DB } else { "catlin_cms_dev" }
$DbUser = if ($env:SPRING_DATASOURCE_USERNAME) { $env:SPRING_DATASOURCE_USERNAME } else { "root" }
$DbPassword = if ($env:SPRING_DATASOURCE_PASSWORD) { $env:SPRING_DATASOURCE_PASSWORD } else { "abhinavsql" }
$UploadDir = if ($env:FILE_UPLOAD_DIR) { $env:FILE_UPLOAD_DIR } else { Join-Path $ProjectDir "dev-data\uploads" }

Write-Host "=========================================================="
Write-Host " CATLIN CONTENT MIGRATION EXPORTER (FAIL-CLOSED VALIDATION)"
if ($DryRun) {
    Write-Host " MODE: DRY-RUN (READ-ONLY AUDIT & REPORTING)" -ForegroundColor Yellow
} else {
    Write-Host " MODE: FULL BUNDLE EXPORT" -ForegroundColor Green
}
Write-Host "=========================================================="

if (-not (Test-Path $UploadDir)) {
    Write-Error "[FAIL-CLOSED] Local upload directory '$UploadDir' does not exist."
    exit 1
}

# Measure Database Table Record Counts
Write-Host "[INFO] Querying database record counts from '$DbName'..."
$env:MYSQL_PWD = $DbPassword

$CountQuery = "USE $DbName; " +
    "SELECT 'users' AS tbl, COUNT(*) AS cnt FROM users UNION ALL " +
    "SELECT 'products', COUNT(*) FROM products UNION ALL " +
    "SELECT 'categories', COUNT(*) FROM categories UNION ALL " +
    "SELECT 'blogs', COUNT(*) FROM blogs UNION ALL " +
    "SELECT 'gallery_posts', COUNT(*) FROM gallery_posts UNION ALL " +
    "SELECT 'jobs', COUNT(*) FROM jobs UNION ALL " +
    "SELECT 'inquiries', COUNT(*) FROM inquiries UNION ALL " +
    "SELECT 'settings', COUNT(*) FROM settings UNION ALL " +
    "SELECT 'media', COUNT(*) FROM media;"

$RawCounts = mysql -h $DbHost -P $DbPort -u $DbUser -N -e "$CountQuery" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Error "[FAIL-CLOSED] Database connection query failed: $RawCounts"
    exit 1
}

$TableCounts = @{}
foreach ($line in ($RawCounts -split "`r?`n")) {
    if ($line -match "^\s*(\w+)\s+(\d+)\s*$") {
        $TableCounts[$matches[1]] = [int]$matches[2]
    }
}

# Collect Media References across all media-containing DB fields
Write-Host "[INFO] Querying media references across entity fields..."

$RefQuery = "USE $DbName; " +
    "SELECT file_url FROM media WHERE file_url IS NOT NULL UNION " +
    "SELECT image_url FROM products WHERE image_url IS NOT NULL UNION " +
    "SELECT image_url FROM blogs WHERE image_url IS NOT NULL UNION " +
    "SELECT image_link FROM blogs WHERE image_link IS NOT NULL UNION " +
    "SELECT image_urls FROM gallery_posts WHERE image_urls IS NOT NULL UNION " +
    "SELECT icon FROM categories WHERE icon IS NOT NULL AND icon LIKE '/uploads/%' UNION " +
    "SELECT setting_value FROM settings WHERE setting_value LIKE '/uploads/%';"

$RawRefs = mysql -h $DbHost -P $DbPort -u $DbUser -N -e "$RefQuery" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Error "[FAIL-CLOSED] Failed to query media references from database: $RawRefs"
    exit 1
}

$ReferencedFiles = [System.Collections.Generic.HashSet[string]]::new()
foreach ($line in ($RawRefs -split "`r?`n")) {
    $item = $line.Trim()
    if ($item -match "/uploads/([^\s,]+)") {
        # Split comma separated lists if present
        $splitItems = $item -split ","
        foreach ($s in $splitItems) {
            $sClean = $s.Trim()
            if ($sClean -match "/uploads/([^/?#\s]+)") {
                [void]$ReferencedFiles.Add($matches[1])
            }
        }
    }
}

# Scan Physical Files in Upload Directory
$PhysicalFiles = Get-ChildItem -Path $UploadDir -File | Where-Object { $_.Name -ne ".gitkeep" }
$PhysicalFileNames = [System.Collections.Generic.HashSet[string]]::new()
$ManifestFilesList = @()

foreach ($file in $PhysicalFiles) {
    [void]$PhysicalFileNames.Add($file.Name)
    $hash = (Get-FileHash -Path $file.FullName -Algorithm SHA256).Hash.ToLower()
    $ManifestFilesList += @{
        filename = $file.Name
        size_bytes = $file.Length
        sha256 = $hash
        referenced_in_db = $ReferencedFiles.Contains($file.Name)
    }
}

# Identify Missing References & Orphan Files
$MissingFiles = @()
foreach ($refFile in $ReferencedFiles) {
    if (-not $PhysicalFileNames.Contains($refFile)) {
        $MissingFiles += $refFile
    }
}

$OrphanFiles = @()
foreach ($file in $PhysicalFiles) {
    if (-not $ReferencedFiles.Contains($file.Name)) {
        $OrphanFiles += $file.Name
    }
}

Write-Host "----------------------------------------------------------"
Write-Host " DATABASE & MEDIA VALIDATION SUMMARY"
Write-Host "----------------------------------------------------------"
foreach ($tbl in $TableCounts.Keys) {
    Write-Host "  Table '$tbl': $($TableCounts[$tbl]) rows"
}
Write-Host "  Total DB Media References Identified : $($ReferencedFiles.Count)"
Write-Host "  Total Physical Upload Files          : $($PhysicalFiles.Count)"
Write-Host "  Valid Matching Files                 : $($ReferencedFiles.Count - $MissingFiles.Count)"
Write-Host "  Missing Referenced Files             : $($MissingFiles.Count)" -ForegroundColor $(if ($MissingFiles.Count -gt 0) { "Red" } else { "Green" })
Write-Host "  Orphan Upload Files                  : $($OrphanFiles.Count)" -ForegroundColor $(if ($OrphanFiles.Count -gt 0) { "Yellow" } else { "Green" })

if ($MissingFiles.Count -gt 0) {
    Write-Host ""
    Write-Host "[FAIL-CLOSED ERROR] The following media files are referenced in the database but MISSING on disk:" -ForegroundColor Red
    foreach ($m in $MissingFiles) {
        Write-Host "  - /uploads/$m" -ForegroundColor Red
    }
}

if ($OrphanFiles.Count -gt 0) {
    Write-Host ""
    Write-Host "[NOTICE] The following upload files exist on disk but are not referenced in the database:" -ForegroundColor Yellow
    foreach ($o in $OrphanFiles) {
        Write-Host "  - /uploads/$o" -ForegroundColor Yellow
    }
}

if ($MissingFiles.Count -gt 0) {
    Write-Host ""
    Write-Error "[FAIL-CLOSED ABORT] Export refused! All database media references must correspond to existing physical upload files."
    exit 1
}

if ($DryRun) {
    Write-Host ""
    Write-Host "[SUCCESS] DRY-RUN Audit completed. Zero missing referenced files found. Export is READY." -ForegroundColor Green
    exit 0
}

# Perform Actual Content Migration Packaging
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$MigrationDir = Join-Path $ProjectDir "backups\content_migrations\migration_${Timestamp}"
New-Item -ItemType Directory -Force -Path $MigrationDir | Out-Null

$DumpSqlFile = Join-Path $MigrationDir "database_dump.sql"
$DumpGzFile = Join-Path $MigrationDir "database_dump.sql.gz"
$UploadsTarFile = Join-Path $MigrationDir "uploads_archive.tar.gz"
$ManifestJsonFile = Join-Path $MigrationDir "content_manifest.json"
$BundleZipFile = Join-Path (Split-Path -Parent $MigrationDir) "catlin_content_migration_${Timestamp}.zip"

Write-Host ""
Write-Host "[INFO] Generating database dump for '$DbName'..."
& cmd /c "mysqldump -h $DbHost -P $DbPort -u $DbUser --default-character-set=utf8mb4 --single-transaction --quick --routines --triggers $DbName > `"$DumpSqlFile`""

# Compress SQL dump
$SqlBytes = [System.IO.File]::ReadAllBytes($DumpSqlFile)
$Fs = [System.IO.File]::Create($DumpGzFile)
$Gz = New-Object System.IO.Compression.GZipStream($Fs, [System.IO.Compression.CompressionLevel]::Optimal)
$Gz.Write($SqlBytes, 0, $SqlBytes.Length)
$Gz.Close()
$Fs.Close()
Remove-Item $DumpSqlFile -Force

# Create Uploads Tar Archive
Write-Host "[INFO] Archiving upload files from '$UploadDir'..."
$UploadFilesToArchive = Get-ChildItem -Path $UploadDir -File
if ($UploadFilesToArchive.Count -gt 0) {
    tar -czf $UploadsTarFile -C $UploadDir .
} else {
    New-Item -ItemType File -Force -Path $UploadsTarFile | Out-Null
}

# Create Manifest Object
$ManifestObj = @{
    timestamp = $Timestamp
    database_name = $DbName
    table_counts = $TableCounts
    media_summary = @{
        db_references_count = $ReferencedFiles.Count
        physical_files_count = $PhysicalFiles.Count
        missing_referenced_count = $MissingFiles.Count
        orphan_files_count = $OrphanFiles.Count
    }
    missing_files = $MissingFiles
    orphan_files = $OrphanFiles
    files = $ManifestFilesList
    db_dump_sha256 = (Get-FileHash -Path $DumpGzFile -Algorithm SHA256).Hash.ToLower()
    uploads_tar_sha256 = (Get-FileHash -Path $UploadsTarFile -Algorithm SHA256).Hash.ToLower()
}

$ManifestObj | ConvertTo-Json -Depth 5 | Set-Content -Path $ManifestJsonFile -Encoding UTF8

# Compress migration folder into ZIP
Write-Host "[INFO] Creating final migration archive package: $BundleZipFile..."
Compress-Archive -Path "$MigrationDir\*" -DestinationPath $BundleZipFile -Force
Remove-Item $MigrationDir -Recurse -Force

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " [SUCCESS] Content Migration Package Created Successfully! " -ForegroundColor Green
Write-Host " Package Path : $BundleZipFile" -ForegroundColor Green
Write-Host " Size         : $((Get-Item $BundleZipFile).Length) bytes" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
