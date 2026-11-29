@echo off
title Smart Parking Management System (100%% Pure C Engine)
echo =================================================================
echo   SMART PARKING MANAGEMENT WITH SLOT OPTIMIZATION (100%% PURE C)
echo   BTech CS / AIML Project Demonstration
echo =================================================================
echo.
cd /d "%~dp0c_engine"
if not exist "parking_backend.exe" (
    echo [INFO] Compiling pure C backend with MinGW GCC...
    gcc -Wall -Wextra -O2 main.c parking.c billing.c reports.c db.c http_server.c -o parking_backend.exe -lws2_32
)
echo.
echo Starting 100%% Pure C Backend & HTTP Server on http://localhost:8000 ...
start http://localhost:8000
parking_backend.exe
pause
