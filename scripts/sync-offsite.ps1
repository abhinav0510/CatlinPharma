param (
    [string]$OffsiteType,
    [string]$OffsiteDestination
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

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

$LocalBackupDir = if ($env:LOCAL_BACKUP_DIR) { $env:LOCAL_BACKUP_DIR } else { Join-Path $ProjectDir "backups" }
$Type = if ($OffsiteType) { $OffsiteType } elseif ($env:OFFSITE_TYPE) { $env:OFFSITE_TYPE } else { "none" }
$Dest = if ($OffsiteDestination) { $OffsiteDestination } elseif ($env:OFFSITE_DESTINATION) { $env:OFFSITE_DESTINATION } else { "" }

Write-Host "[INFO] Checking offsite backup synchronization configuration..."

if ($Type -eq "none" -or -not $Dest) {
    Write-Warning "[WARNING] Offsite backup is NOT configured."
    Write-Warning "          Please set OFFSITE_TYPE (s3|rclone|rsync) and OFFSITE_DESTINATION in environment or .env."
    Write-Warning "          Local backups in '$LocalBackupDir' remain completely intact."
    exit 1
}

switch ($Type.ToLower()) {
    "s3" {
        Write-Host "[INFO] Syncing local backups to S3 destination: $Dest..."
        aws s3 sync "$LocalBackupDir" "$Dest"
    }
    "rclone" {
        Write-Host "[INFO] Syncing local backups via rclone to destination: $Dest..."
        rclone sync "$LocalBackupDir" "$Dest"
    }
    "rsync" {
        Write-Host "[INFO] Syncing local backups via rsync to destination: $Dest..."
        rsync -avz "$LocalBackupDir/" "$Dest/"
    }
    default {
        Write-Error "[ERROR] Unsupported OFFSITE_TYPE '$Type'. Supported options: s3, rclone, rsync."
        exit 1
    }
}

Write-Host "[SUCCESS] Offsite backup synchronization completed to '$Dest'."
