@echo off
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "BMW M4 CS Dashboard" http://localhost:5500
  python -m http.server 5500
) else (
  echo Python is required. Open this folder in VS Code and use Live Server.
  pause
)
