@echo off
title STEP-Up - demo mobile
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 5173 -Open -Page presentation-mobile.html
pause
