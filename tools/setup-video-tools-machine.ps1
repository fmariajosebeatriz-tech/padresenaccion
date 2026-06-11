$ErrorActionPreference = "Continue"

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$logDir = Join-Path $root "Canal\02_bitacora\tooling"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$logPath = Join-Path $logDir "video_tools_machine_install_$stamp.log"

Start-Transcript -Path $logPath -Force | Out-Null

Write-Host "Instalando herramientas portables con alcance machine..."
Write-Host "Log: $logPath"

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  Write-Host "ERROR: winget no esta disponible en esta maquina."
  Stop-Transcript | Out-Null
  exit 1
}

$packages = @(
  "Gyan.FFmpeg",
  "yt-dlp.yt-dlp",
  "ch.LosslessCut",
  "HandBrake.HandBrake.CLI"
)

foreach ($package in $packages) {
  Write-Host ""
  Write-Host "==> $package --scope machine"
  winget install --id $package -e --scope machine --force --accept-source-agreements --accept-package-agreements
  if ($LASTEXITCODE -eq 0) {
    Write-Host "OK: $package machine"
  } else {
    Write-Host "WARNING: $package machine termino con codigo $LASTEXITCODE"
  }
}

Write-Host ""
Write-Host "Listo. Cierra y abre PowerShell para refrescar PATH si alguna herramienta no aparece."
Write-Host "Log: $logPath"

Stop-Transcript | Out-Null
