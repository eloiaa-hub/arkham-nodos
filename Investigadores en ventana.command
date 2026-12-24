#!/bin/bash
cd "$(dirname "$0")"
python3 -c "import PySide6" 2>/dev/null || { echo "Instalando PySide6 (solo la primera vez)..."; python3 -m pip install --user PySide6 numpy pillow tifffile || { read -p "No se pudo instalar PySide6. Intro para cerrar"; exit 1; }; }
nohup python3 ventana.py --investigadores >/dev/null 2>&1 &
