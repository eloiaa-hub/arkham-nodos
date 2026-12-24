@echo off
rem Abre el Creador de investigadores en su propia ventana (PySide6). La primera vez instala PySide6.
cd /d "%~dp0"
set PY=python
where py >nul 2>nul && set PY=py
%PY% -c "import PySide6" >nul 2>nul
if errorlevel 1 (
  echo Instalando PySide6 ^(solo la primera vez, puede tardar unos minutos^)...
  %PY% -m pip install PySide6 numpy pillow tifffile
  if errorlevel 1 ( echo No se pudo instalar PySide6. & pause & exit /b 1 )
)
start "" %PY%w ventana.py --investigadores
