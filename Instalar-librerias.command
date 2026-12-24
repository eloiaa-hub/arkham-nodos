#!/bin/bash
# Solo hay que hacerlo una vez.
cd "$(dirname "$0")" || exit 1
python3 -m venv .venv && .venv/bin/python -m pip install -r requirements.txt && echo "Listo. Ya puedes abrir Iniciar." || echo "No se han podido instalar las librerías."
read -r -p "Intro para cerrar."
