@echo off
title STEP-Up - mode simule
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 5173 -Open
pause
