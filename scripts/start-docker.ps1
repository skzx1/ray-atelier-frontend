param([switch]$Demo)
$ErrorActionPreference = 'Stop'
& docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Open Docker Desktop from the Windows Start menu and wait for the Linux Engine, then run this script again.' }
$projectRoot = Split-Path -Parent $PSScriptRoot
$dockerEnvPath = Join-Path $projectRoot '.env.docker'
if (-not (Test-Path -LiteralPath $dockerEnvPath)) {
    $randomPasswordBytes = New-Object byte[] 32
    $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $randomGenerator.GetBytes($randomPasswordBytes) } finally { $randomGenerator.Dispose() }
    $databasePassword = ([System.BitConverter]::ToString($randomPasswordBytes)).Replace('-', '').ToLowerInvariant()
    [System.IO.File]::WriteAllText($dockerEnvPath, "POSTGRES_PASSWORD=$databasePassword`nFRONTEND_PORT=3100`n")
    Write-Host 'Created private .env.docker with a random database password.'
}
$composeArguments = @('compose', '--env-file', $dockerEnvPath, '-f', (Join-Path $projectRoot 'compose.yaml'))
& docker @composeArguments config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Compose configuration is invalid.' }
& docker @composeArguments up -d --build --wait --wait-timeout 180
if ($LASTEXITCODE -ne 0) { throw 'Docker startup failed. Check docker compose logs.' }
if ($Demo) {
    & docker @composeArguments --profile tools run --rm tools npm run db:demo
    if ($LASTEXITCODE -ne 0) { throw 'Demo setup failed; existing data was preserved.' }
}
Write-Host 'Docker is ready. Open http://127.0.0.1:3100 (or FRONTEND_PORT from .env.docker).'
