@echo off
title STEP-Up
cd /d "%~dp0"
rem API Django : demarree automatiquement si elle est installee (backend\Installer l API.cmd)
if exist "backend\.venv\Scripts\python.exe" (
  start "STEP-Up API" /D "%~dp0backend" /min ".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8000 --noreload
  echo API STEP-Up : http://127.0.0.1:8000
) else (
  echo API non installee : mode local. Pour l activer, lancez "backend\Installer l API.cmd".
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 5173 -Open
pause
