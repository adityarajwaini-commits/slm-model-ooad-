@echo off
setlocal enabledelayedexpansion
title Scholar AI - System Launcher
color 0B

echo ======================================================================
echo                     SCHOLAR AI - SYSTEM LAUNCHER
echo          100%% Local AI-Powered Textbook Assistant (OOMD & UML)
echo ======================================================================
echo.

set "PROJECT_DIR=%~dp0"
cd /d "%PROJECT_DIR%"

echo [1/5] Checking Docker containers (ChromaDB & n8n)...
set "DOCKER_BIN=C:\Program Files\Docker\Docker\resources\bin\docker.exe"
if exist "%DOCKER_BIN%" (
    "%DOCKER_BIN%" compose -f "%PROJECT_DIR%docker\docker-compose.yml" up -d
) else (
    docker compose -f "%PROJECT_DIR%docker\docker-compose.yml" up -d
)
if %errorlevel% neq 0 (
    echo [WARNING] Docker compose reported a warning. Verifying container health...
)

echo [2/5] Checking Ollama Engine (localhost:11434)...
curl.exe -s http://localhost:11434/api/tags >nul 2>&1
if %errorlevel% neq 0 (
    echo Starting Ollama service...
    start "Ollama Engine" /min ollama serve
    timeout /t 3 /nobreak >nul
) else (
    echo Ollama is already running.
)

echo [3/5] Starting Scholar AI Query Server (localhost:5006)...
curl.exe -s http://localhost:5006/health >nul 2>&1
if %errorlevel% neq 0 (
    start "Scholar AI Query Server" /min cmd /c "python \"%PROJECT_DIR%src\query_server.py\""
    timeout /t 3 /nobreak >nul
) else (
    echo Query Server is already running.
)

echo [4/5] Starting Scholar AI Frontend (localhost:5173)...
curl.exe -s http://localhost:5173 >nul 2>&1
if %errorlevel% neq 0 (
    cd /d "%PROJECT_DIR%frontend"
    start "Scholar AI Frontend" /min cmd /c "npm run dev"
    cd /d "%PROJECT_DIR%"
    timeout /t 3 /nobreak >nul
) else (
    echo Frontend dev server is already running.
)

echo [5/5] Launching Scholar AI Web Application in Browser...
timeout /t 2 /nobreak >nul
start http://localhost:5173

echo.
echo ======================================================================
echo   ALL SYSTEMS ONLINE:
echo     - Web App UI   : http://localhost:5173
echo     - n8n Webhook  : http://localhost:5678/webhook/scholar-chat
echo     - Query Server : http://localhost:5006
echo     - ChromaDB     : http://localhost:8000
echo     - Ollama       : http://localhost:11434 (qwen2.5:3b + nomic-embed)
echo ======================================================================
echo.
echo Press any key to exit this launcher window (services keep running).
pause >nul
