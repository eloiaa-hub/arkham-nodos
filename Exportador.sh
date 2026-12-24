#!/bin/bash
cd "$(dirname "$0")" || exit 1
PY=python3
[ -x .venv/bin/python ] && PY=.venv/bin/python
"$PY" exportador.py "$@" || read -r -p "No se ha podido abrir. Abre antes Instalar-librerias. En Linux hace falta también el paquete python3-tk. Intro para cerrar."
