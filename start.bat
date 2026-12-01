@echo off
setlocal
title Ludex - Local Game Controller Server
cd /d "%~dp0"

echo.
echo  ==================================================
echo   Ludex - Local Wi-Fi Game Controller
echo  ==================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Node.js 22+ was not found in PATH.
    echo  Download Node.js from https://nodejs.org/ and run start.bat again.
    echo.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo  [1/2] Installing project dependencies...
    call npm ci
    if errorlevel 1 (
        echo.
        echo  [ERROR] Dependency installation failed.
        pause
        exit /b 1
    )
    echo.
)

echo  Starting Ludex server...
echo  Opening Host Console at http://localhost:3000/console
echo  Keep this window open while playing. Press Ctrl+C to stop.
echo.

start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000/console"

if exist ".next\BUILD_ID" (
    call npm start
) else (
    call npm run dev
)

if errorlevel 1 (
    echo.
    echo  [ERROR] Ludex exited with an error.
    pause
    exit /b 1
)

endlocal
