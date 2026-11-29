@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Para abrir AmbientIA necesitas Node.js disponible en esta computadora.
  pause
  exit /b 1
)
node.exe server.js --open
if errorlevel 1 pause
