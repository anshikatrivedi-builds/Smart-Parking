@echo off
title Smart Parking Management System - ParkOptima
echo =====================================================================
echo          PARKOPTIMA - SMART PARKING MANAGEMENT SYSTEM
echo     Greedy Slot Allocation O(N) ^| Pure C Engine ^| React + Vite
echo =====================================================================
echo.

cd frontend
if not exist node_modules (
    echo [INFO] Installing frontend dependencies with npm...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install npm dependencies. Please ensure Node.js is installed.
        pause
        exit /b %ERRORLEVEL%
    )
)

echo [INFO] Starting Vite development server on http://localhost:5173 ...
start http://localhost:5173
call npm run dev
pause
