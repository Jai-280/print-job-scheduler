@echo off
echo Checking Python installation...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Python is not installed or not in PATH.
    echo.
    echo Please install Python from https://www.python.org/downloads/
    echo Make sure to check "Add Python to PATH" during installation.
    echo.
    pause
    exit /b 1
)

echo Python found!
echo.
echo Installing dependencies...
python -m pip install Flask Werkzeug --quiet

echo.
echo Starting Car Parking Management System...
echo.
echo The server will start at http://localhost:5000
echo Press Ctrl+C to stop the server
echo.
python parking_app.py

