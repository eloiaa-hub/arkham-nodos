#!/usr/bin/env python3
"""Junta los archivos de codigo/ en app/arkham-nodos.js y hace las páginas de los tres programas. Solo hace falta si cambias algo en codigo/.   python herramientas/construir.py"""
import json
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
SRC, APP = RAIZ / 'codigo', RAIZ / 'app'
ORDEN = 'web interfaz-en muestras-en interfaz templates core model layout graph board tipografias fuentes registro guia guiacarta numeracion investigadores ejemplos revision resumen robar caos respaldo comparar prueba exportar tts revguia notas idioma plantillas main'.split()
css = (SRC / 'app.css').read_text(encoding='utf-8')
carta = css[css.index('/* ---------- Render de la carta'):css.index('@media print')]
APP.mkdir(exist_ok=True)
escribe = lambda p, t: p.write_text(t, encoding='utf-8', newline='\n')
escribe(APP / 'arkham-nodos.js', 'const CARD_CSS=' + json.dumps(carta) + ';\n' + '\n'.join((SRC / f'{n}.js').read_text(encoding='utf-8') for n in ORDEN))
escribe(APP / 'arkham-nodos.css', css)
html, titulo = (SRC / 'index.html').read_text(encoding='utf-8'), 'Arkham-Nodos · Creador de escenarios</title>'
escribe(RAIZ / 'arkham-nodos.html', html)
for prog, nombre in (('maquetador', 'Maquetador de cartas'), ('investigadores', 'Creador de investigadores')):
    escribe(RAIZ / f'{prog}.html', html.replace('data-prog="creador"', f'data-prog="{prog}"').replace(titulo, f'Arkham-Nodos · {nombre}</title>').replace('app/icono.png', f'app/icono-{prog}.png'))
print('Hecho')
