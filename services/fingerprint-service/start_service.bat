@echo off
echo ========================================
echo Fingerprint Capture Service
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.10 or higher from https://www.python.org/downloads/
    pause
    exit /b 1
)

echo Starting Fingerprint Service...
echo Service URL: http://localhost:8001
echo Test Page: http://localhost:8001/test
echo.
echo Press Ctrl+C to stop the service
echo.

REM Start the service
python fingerprint_service.py

pause
