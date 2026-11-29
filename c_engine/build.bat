@echo off
echo =================================================================
echo   Building Pure C Smart Parking Backend with MinGW GCC...
echo =================================================================
gcc -Wall -Wextra -O2 main.c parking.c billing.c reports.c db.c http_server.c -o parking_backend.exe -lws2_32
if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] parking_backend.exe compiled successfully!
    echo.
) else (
    echo.
    echo [ERROR] Compilation failed with error code %ERRORLEVEL%
    echo.
)
