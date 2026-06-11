$ErrorActionPreference = "Continue"

$machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
$env:Path = @($machinePath, $userPath) -join ";"

$commands = @(
  "node",
  "npm",
  "git",
  "ffmpeg",
  "ffprobe",
  "yt-dlp",
  "magick",
  "handbrakecli"
)

foreach ($command in $commands) {
  $found = Get-Command $command -ErrorAction SilentlyContinue
  if ($found) {
    Write-Host ("FOUND   {0,-12} {1}" -f $command, $found.Source)
  } else {
    Write-Host ("MISSING {0}" -f $command)
  }
}

Write-Host ""
Write-Host "Nota: el proyecto ya trae ffmpeg-static y ffprobe-static para los scripts Node."
Write-Host "Las herramientas globales sirven para edicion manual, terminal y apps externas."
