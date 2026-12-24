#!/bin/bash
cd "$(dirname "$0")" || exit 1
PY=python3
[ -x .venv/bin/python ] && PY=.venv/bin/python
"$PY" iniciar.py --investigadores || read -r -p "No se ha podido abrir. Comprueba que tienes Python 3.9 o posterior. Intro para cerrar."
