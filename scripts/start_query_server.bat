@echo off
echo ===================================================
echo Starting Scholar AI Local RAG Query Server (Port 5006)
echo ===================================================

cd /d "%~dp0\.."

:: Check if port 5006 is already occupied and terminate it if needed
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5006 ^| findstr LISTENING') do (
    echo Freeing port 5006 (PID: %%a)...
    taskkill /F /PID %%a >nul 2>&1
)

python src\query_server.py
pause
