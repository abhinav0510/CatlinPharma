# PowerShell Media Upload Backup Script
$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

$UploadsVolume = if ($env:UPLOADS_VOLUME) { $env:UPLOADS_VOLUME } else { "catlin_uploads" }
$BackupDir = if ($env:BACKUP_DIR) { $env:BACKUP_DIR } else { Join-Path $ProjectDir "backups\uploads" }
$ManifestFile = if ($env:MANIFEST_FILE) { $env:MANIFEST_FILE } else { Join-Path $ProjectDir "backups\manifest.log" }

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $ManifestFile) | Out-Null

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFilename = "catlin_uploads_${Timestamp}.tar.gz"
$BackupPath = Join-Path $BackupDir $BackupFilename

Write-Host "[INFO] Starting media uploads backup from volume '${UploadsVolume}'..."

# Run temporary container to stream tar.gz from volume
try {
    $DockerProcess = Start-Process -FilePath "docker" -ArgumentList "run --rm -v ${UploadsVolume}:/uploads:ro alpine tar -czf - -C /uploads ." -NoNewWindow -RedirectStandardOutput $BackupPath -PassThru -Wait
    if ($DockerProcess.ExitCode -ne 0 -or -not (Test-Path $BackupPath) -or (Get-Item $BackupPath).Length -eq 0) {
        Write-Error "[ERROR] Failed to archive uploads volume."
        if (Test-Path $BackupPath) { Remove-Item $BackupPath -Force }
        exit 1
    }
} catch {
    Write-Error "[ERROR] Failed during uploads volume backup: $_"
    if (Test-Path $BackupPath) { Remove-Item $BackupPath -Force }
    exit 1
}

# Verify tar archive integrity using docker alpine tar -tzf
try {
    $TestProcess = Start-Process -FilePath "docker" -ArgumentList "run --rm -i alpine tar -tzf -" -NoNewWindow -RedirectStandardInput $BackupPath -RedirectStandardOutput ([System.IO.StreamWriter]::Null) -PassThru -Wait
    if ($TestProcess.ExitCode -ne 0) {
        Write-Error "[ERROR] Uploads tar archive integrity check failed."
        Remove-Item $BackupPath -Force
        exit 1
    }
} catch {
    Write-Error "[ERROR] Exception during uploads tar integrity check: $_"
    Remove-Item $BackupPath -Force
    exit 1 
}

$FileItem = Get-Item $BackupPath
$Bytes = $FileItem.Length
$Hash = (Get-FileHash -Path $BackupPath -Algorithm SHA256).Hash.ToLower()

$ManifestEntry = "$Timestamp | UPLOADS | $BackupFilename | $Bytes bytes | SHA256:$Hash | SUCCESS"
Add-Content -Path $ManifestFile -Value $ManifestEntry

Write-Host "[SUCCESS] Uploads backup completed: $BackupPath"
Write-Host "          Size: $Bytes bytes | SHA256: $Hash"
