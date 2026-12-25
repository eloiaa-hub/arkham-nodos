#!/usr/bin/env python3
"""Junta los archivos de codigo/ en app/arkham-nodos.js y hace las páginas de los tres programas. Solo hace falta si cambias algo en codigo/.   python herramientas/construir.py"""
import hashlib, json, re
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
SRC, APP = RAIZ / 'codigo', RAIZ / 'app'
ORDEN = 'personal web interfaz-en muestras-en interfaz templates core model layout graph board tipografias fuentes registro guia guiacarta numeracion investigadores ejemplos revision resumen robar caos respaldo comparar prueba exportar tts revguia notas idioma plantillas lector main'.split()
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
escribe(RAIZ / 'leer.html', (SRC / 'leer.html').read_text(encoding='utf-8'))

# Lo que «Actualizar» trae de GitHub: el código y sus páginas, nunca piezas, fuentes, plantillas ni proyectos
COMUN = ['app/arkham-nodos.js', 'app/arkham-nodos.css', 'app/opentype.min.js', 'app/LICENCIA-opentype.js.txt', 'arkham-nodos.html', 'maquetador.html', 'investigadores.html', 'leer.html', 'manual.html', 'manual-en.html', 'guia-simbolos.html', 'guia-simbolos-en.html',
         'iniciar.py', 'exportar_cmyk.py', 'tabletop.py', 'ventana.py', 'actualizar.py', 'Iniciar.bat', 'Iniciar Maquetador.bat', 'Iniciar Investigadores.bat']
sha = lambda f: hashlib.sha256((RAIZ / f).read_bytes().replace(b'\r\n', b'\n')).hexdigest()  # sin contar el tipo de salto de línea
escribe(APP / 'version.json', json.dumps({'version': re.search(r'class="vers">v([\d.]+)<', html)[1], 'archivos': {f: sha(f) for f in COMUN}}, indent=1) + '\n')
print('Hecho')
