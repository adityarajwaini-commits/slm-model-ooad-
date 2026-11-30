# Scholar AI - Query Server Startup Script
$ErrorActionPreference = "SilentlyContinue"

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "Starting Scholar AI Query Server (Port 5006)..." -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir
Set-Location $projectRoot

# Check if port 5006 is bound
$conn = Get-NetTCPConnection -LocalPort 5006 -State Listen -ErrorAction SilentlyContinue
if ($conn) {
    Write-Host "Releasing port 5006 (PID: $($conn.OwningProcess))..." -ForegroundColor Yellow
    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

# Run query_server.py
python "$projectRoot\src\query_server.py"
