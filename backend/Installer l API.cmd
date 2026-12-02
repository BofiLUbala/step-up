@echo off
title STEP-Up - installation de l API
cd /d "%~dp0"
rem Installation en un clic : environnement Python, dependances figees, base et comptes de demonstration.
where uv >/dev/null 2>nul
if %errorlevel%==0 (
  uv venv .venv || goto :err
  uv pip install --python .venv\Scripts\python.exe -r requirements.lock || goto :err
) else (
  python -m venv .venv || goto :err
  .venv\Scripts\python.exe -m pip install -r requirements.lock || goto :err
)
.venv\Scripts\python.exe manage.py migrate || goto :err
.venv\Scripts\python.exe manage.py seed_demo || goto :err
echo.
echo Installation terminee. Lancez maintenant "Lancer STEP-Up.cmd" a la racine.
pause
exit /b 0
:err
echo.
echo Echec de l installation : verifiez que Python 3.12 ou plus est installe.
pause
exit /b 1
