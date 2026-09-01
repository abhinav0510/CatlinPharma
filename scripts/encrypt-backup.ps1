# PowerShell Backup Encryption Script
$ErrorActionPreference = "Stop"

param (
    [string]$FileToEncrypt
)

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

$EncryptionEnabled = if ($env:BACKUP_ENCRYPTION_ENABLED -eq "true") { $true } else { $false }
$EncryptionKey = $env:BACKUP_ENCRYPTION_KEY

if (-not $FileToEncrypt -or -not (Test-Path $FileToEncrypt)) {
    Write-Error "[ERROR] Target file to encrypt is missing or invalid: $FileToEncrypt"
    exit 1
}

if (-not $EncryptionEnabled) {
    Write-Host "[INFO] Backup encryption is disabled (BACKUP_ENCRYPTION_ENABLED != true). Skipping."
    exit 0
}

if (-not $EncryptionKey) {
    Write-Error "[ERROR] BACKUP_ENCRYPTION_KEY is required when BACKUP_ENCRYPTION_ENABLED=true."
    exit 1
}

$OutputFile = "$FileToEncrypt.enc"
Write-Host "[INFO] Encrypting '$FileToEncrypt' using AES-256-CBC..."

try {
    $Process = Start-Process -FilePath "openssl" -ArgumentList "enc -aes-256-cbc -pbkdf2 -salt -in `"$FileToEncrypt`" -out `"$OutputFile`" -k `"$EncryptionKey`"" -NoNewWindow -PassThru -Wait
    if ($Process.ExitCode -ne 0) {
        Write-Error "[ERROR] OpenSSL encryption failed."
        if (Test-Path $OutputFile) { Remove-Item $OutputFile -Force }
        exit 1
    }
} catch {
    Write-Error "[ERROR] OpenSSL execution error: $_"
    exit 1
}

Write-Host "[SUCCESS] File successfully encrypted to $OutputFile"
