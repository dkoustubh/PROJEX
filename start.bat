@echo off
title PROJEX - Full Stack Startup Control
color 0b

echo ===================================================
echo   PROJEX PROJECT MANAGEMENT - STARTUP SEQUENCE
echo ===================================================
echo.

:: 1. Check for Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed! Please install it first.
    pause
    exit /b
)

:: 2. Start Signaling Server (Audio/Video)
echo [1/4] Launching Signaling Server (Port 5000)...
start /b cmd /c "npm run signal"

:: 3. Start Reminder Service (Daily 17:00 Tracking)
echo [2/4] Launching Tracker Reminder Service...
start /b cmd /c "node scripts/reminder-service.js"

:: 4. Start Next.js Development Server
echo [3/4] Launching Projex Frontend (Port 3000)...
start /b cmd /c "npm run dev"

:: 5. Wait for servers to initialize
echo [4/4] Waiting for services to stabilize...
timeout /t 5 /nobreak >nul

:: 6. Open Browser
echo.
echo [SUCCESS] Services launched. Opening Projex Dashboard...
start http://localhost:3000

echo.
echo ===================================================
echo   System is running in background. 
echo   Close this window to stop services (if needed).
echo ===================================================
pause
