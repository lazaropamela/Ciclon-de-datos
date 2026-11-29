@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Necesitas Node.js instalado para abrir AmbientIA.
  pause
  exit /b 1
)
node server.js --open
pause
