@echo off
title STEP-Up - demo mobile
cd /d "%~dp0frontend"
if not exist node_modules call npm install
start "" http://localhost:5173/presentation-mobile.html
node node_modulesiteinite.js --port 5173 --strictPort
pause
