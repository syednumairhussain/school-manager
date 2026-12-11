@echo off
title School Manager - local server
cd /d "%~dp0"
echo.
echo   School Manager is starting...
echo.
echo   On this laptop:  http://localhost:8080
echo   On your phone:   http://%COMPUTERNAME%:8080  (same Wi-Fi)
echo.
echo   Keep this window open. Press Ctrl+C to stop.
echo.

where py >nul 2>nul
if %errorlevel%==0 (
  py -m http.server 8080
) else (
  python -m http.server 8080
)
pause
