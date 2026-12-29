@echo off
rem NEXORA LIFE - inicia o servidor local no Windows
cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 (
  py run.py
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    python run.py
  ) else (
    echo Python nao encontrado.
    echo Instale em https://www.python.org/downloads e marque "Add Python to PATH".
    pause
    exit /b 1
  )
)

pause
