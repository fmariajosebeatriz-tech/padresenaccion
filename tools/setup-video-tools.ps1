$ErrorActionPreference = "Continue"

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$logDir = Join-Path $root "Canal\02_bitacora\tooling"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$logPath = Join-Path $logDir "video_tools_install_$stamp.log"

Start-Transcript -Path $logPath -Force | Out-Null

Write-Host "Instalando herramientas de video recomendadas con winget..."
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
  "Nikse.SubtitleEdit",
  "HandBrake.HandBrake",
  "HandBrake.HandBrake.CLI",
  "OBSProject.OBSStudio",
  "ImageMagick.ImageMagick",
  "KDE.Kdenlive"
)

foreach ($package in $packages) {
  Write-Host ""
  Write-Host "==> $package"
  winget install --id $package -e --accept-source-agreements --accept-package-agreements
  if ($LASTEXITCODE -eq 0) {
    Write-Host "OK: $package"
  } else {
    Write-Host "WARNING: $package termino con codigo $LASTEXITCODE"
  }
}

Write-Host ""
Write-Host "Listo. Cierra y abre PowerShell para refrescar PATH si alguna herramienta no aparece."
Write-Host "Log: $logPath"

Stop-Transcript | Out-Null
