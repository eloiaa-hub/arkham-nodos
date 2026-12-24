@echo off
rem Crea Arkham-Nodos.exe en esta carpeta (servidor + exportador CMYK, sin necesidad de Python para usarlo).
rem Solo hace falta Python en el ordenador donde se CREA el .exe.
cd /d "%~dp0"
set PY=python
where py >nul 2>nul && set PY=py
echo Instalando PyInstaller y las librerias del exportador CMYK...
%PY% -m pip install --upgrade pyinstaller numpy pillow tifffile
if errorlevel 1 goto error
echo Creando Arkham-Nodos.exe ...
%PY% -m PyInstaller --noconfirm --clean --onefile --noconsole --icon "%~dp0Arkham-Nodos.ico" --name Arkham-Nodos --distpath . --workpath .crear_exe --specpath .crear_exe --hidden-import exportar_cmyk --exclude-module imagecodecs --exclude-module tkinter --exclude-module matplotlib iniciar.py
if errorlevel 1 goto error
rmdir /s /q .crear_exe
echo.
echo Listo: Arkham-Nodos.exe esta en esta carpeta. Doble clic para abrir el maquetador.
pause
exit /b 0
:error
echo.
echo Ha habido un error al crear el ejecutable.
pause
exit /b 1
