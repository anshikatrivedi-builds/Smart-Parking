@echo off
title ParkOptima - Complete System Launcher
echo =====================================================================
echo         PARKOPTIMA - SMART PARKING MANAGEMENT SYSTEM
echo             Launching Native C Backend + Web UI
echo =====================================================================
echo.

rem 1. Start C Backend in a separate window if available
if exist "c_engine\parking_backend.exe" (
    echo [1/2] Starting Native C HTTP Server in background (Port 8000)...
    start "ParkOptima C Engine" /min cmd /c "cd c_engine && parking_backend.exe"
    timeout /t 2 >nul
) else (
    echo [INFO] Native C executable not found. Running web app with In-Browser C engine.
)

rem 2. Start Frontend Dev Server
echo [2/2] Starting React Vite Dashboard (Port 5173)...
cd frontend
if not exist node_modules (
    echo [INFO] Installing npm packages...
    call npm install
)

start http://localhost:5173
call npm run dev
pause
