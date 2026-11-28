@echo off
setlocal
cd /d "%~dp0"

call npm start
set "APP_EXIT_CODE=%ERRORLEVEL%"

if not "%APP_EXIT_CODE%"=="0" (
  echo.
  echo Startup failed. Ensure the app ports 8080 and 5173 are available.
  pause
)

exit /b %APP_EXIT_CODE%