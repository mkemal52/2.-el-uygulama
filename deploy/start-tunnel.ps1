# Ogrencidenn - Ucretsiz Cloudflare Quick Tunnel Baslatma Betigi
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host '1) Web arayuzu derleniyor...' -ForegroundColor Cyan
npm --prefix Web run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host '2) Web/dist -> Api/wwwroot kopyalaniyor...' -ForegroundColor Cyan
$target = Join-Path $root 'Api\wwwroot'
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
New-Item -ItemType Directory -Path $target | Out-Null
Copy-Item -Recurse -Force (Join-Path $root 'Web\dist\*') $target

Write-Host '3) Yerel API (http://localhost:5080/health) kontrol ediliyor...' -ForegroundColor Cyan
try {
  $health = Invoke-WebRequest -Uri 'http://localhost:5080/health' -UseBasicParsing -TimeoutSec 3
  if ($health.StatusCode -ne 200) { throw "Health kodu: $($health.StatusCode)" }
} catch {
  Write-Host 'API calismiyor. Once ayri bir terminalde su komutu calistirin:' -ForegroundColor Yellow
  Write-Host '  dotnet run --project "Api\MakuPazar.Api.csproj" --urls http://localhost:5080' -ForegroundColor White
  exit 1
}

$cf = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $cf) {
  $candidates = @(
    'C:\Program Files (x86)\cloudflared\cloudflared.exe',
    'C:\Program Files\cloudflared\cloudflared.exe',
    (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\cloudflared.exe')
  )
  $cf = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
}

if (-not $cf) {
  Write-Host 'cloudflared bulunamadi. Kurmak icin:' -ForegroundColor Red
  Write-Host '  winget install --id Cloudflare.cloudflared -e' -ForegroundColor White
  exit 1
}

Write-Host '4) Cloudflare HTTPS tuneli baslatiliyor...' -ForegroundColor Green
& $cf tunnel --url http://localhost:5080 --no-autoupdate
