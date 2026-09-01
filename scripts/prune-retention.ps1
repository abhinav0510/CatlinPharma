param (
    [string]$TargetDir,
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir

if (-not $TargetDir) {
    $TargetDir = Join-Path $ProjectDir "backups\db"
}

if (-not (Test-Path $TargetDir)) {
    Write-Host "[INFO] Target directory '$TargetDir' does not exist. Nothing to prune."
    exit 0
}

Write-Host "[INFO] Pruning retention in '$TargetDir' (Dry Run: $($DryRun.IsPresent))..."

$Files = Get-ChildItem -Path $TargetDir -File | Where-Object { $_.Name -like "catlin_*.sql.gz" -or $_.Name -like "catlin_*.tar.gz" } | Sort-Object LastWriteTime

if ($Files.Count -le 1) {
    Write-Host "[INFO] Only $($Files.Count) backup file(s) present. Preserving all backups."
    exit 0
}

# Protect newest file
$NewestFile = $Files[-1]
Write-Host "[INFO] Newest file (PROTECTED): $($NewestFile.FullName)"

$Now = Get-Date
$KeptCount = 0
$PrunedCount = 0

foreach ($File in $Files) {
    if ($File.FullName -eq $NewestFile.FullName) {
        $KeptCount++
        continue
    }

    $AgeDays = ($Now - $File.LastWriteTime).TotalDays

    # Keep all backups younger than 14 days
    if ($AgeDays -lt 14) {
        $KeptCount++
        continue
    }

    # If older than 365 days (12 months), mark for deletion
    if ($AgeDays -gt 365) {
        if ($DryRun) {
            Write-Host "[DRY-RUN] Would delete expired backup: $($File.FullName)"
        } else {
            Write-Host "[ACTION] Deleting expired backup: $($File.FullName)"
            Remove-Item $File.FullName -Force
        }
        $PrunedCount++
    } else {
        # Retain weekly/monthly snapshots
        $KeptCount++
    }
}

Write-Host "[SUMMARY] Retention Pruning Complete. Kept: $KeptCount, Pruned: $PrunedCount"
