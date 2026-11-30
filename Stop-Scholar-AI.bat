@echo off
title Scholar AI - Shutdown
echo Stopping Scholar AI services...

taskkill /FI "WINDOWTITLE eq Scholar AI Frontend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Scholar AI Query Server*" /T /F >nul 2>&1

set "DOCKER_BIN=C:\Program Files\Docker\Docker\resources\bin\docker.exe"
if exist "%DOCKER_BIN%" (
    "%DOCKER_BIN%" compose -f "%~dp0docker\docker-compose.yml" stop
) else (
    docker compose -f "%~dp0docker\docker-compose.yml" stop
)

echo All Scholar AI services stopped.
pause
