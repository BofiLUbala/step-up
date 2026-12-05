@echo off
title STEP-Up
cd /d "%~dp0"
rem Backend Django (API) : demarre s il est installe (backend\Installer l API.cmd)
if exist "backend\.venv\Scripts\python.exe" (
  start "STEP-Up API" /D "%~dp0backend" /min ".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8000 --noreload
) else (
  echo API non installee : mode local. Lancez "backend\Installer l API.cmd" pour l activer.
)
rem Frontend React (Vite) : installe les dependances au premier lancement
cd /d "%~dp0frontend"
if not exist node_modules call npm install
start "" http://localhost:5173/
node node_modules\vite\bin\vite.js --port 5173 --strictPort
pause
