@echo off
title ParkOptima - Pure C Engine Backend Server
echo =====================================================================
echo       PARKOPTIMA - PURE C HTTP SERVER (WINSOCK2 ISO C99)
echo =====================================================================
echo.

cd c_engine

rem Check if GCC is installed
where gcc >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] GCC compiler not detected on PATH.
    echo If parking_backend.exe exists, we will run the pre-compiled binary.
) else (
    echo [INFO] Compiling C engine with GCC...
    gcc -Wall -Wextra -O2 main.c parking.c billing.c reports.c db.c http_server.c -o parking_backend.exe -lws2_32
    if %ERRORLEVEL% EQU 0 (
        echo [SUCCESS] parking_backend.exe compiled successfully!
    ) else (
        echo [WARNING] Compilation failed, attempting to run existing binary...
    )
)

if exist parking_backend.exe (
    echo.
    echo [INFO] Launching C Backend Server on http://localhost:8000 ...
    echo Press Ctrl+C to stop the C backend server.
    echo.
    parking_backend.exe
) else (
    echo [ERROR] parking_backend.exe not found and could not be compiled.
    echo Note: The frontend web dashboard will automatically run using the
    echo In-Browser C-Algorithmic Engine (WASM/LocalStorage mode)!
)

pause
