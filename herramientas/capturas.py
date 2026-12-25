#!/usr/bin/env python3
"""
Hace las imágenes de que-es.html (carpeta ayuda/) y de que-es-en.html (ayuda/en/): capturas de los tres programas con el ejemplo cargado y algunas cartas sueltas.
Usa la versión web, así que hay que servir la carpeta antes:  python -m http.server 8791

  python herramientas/capturas.py http://127.0.0.1:8791/ [ruta de un Chromium ya instalado] [solo un idioma: es | en]        (mismas librerías que piezas.py)
"""
import base64, io, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

SALIDA = Path(__file__).resolve().parent.parent / 'ayuda'
WEB, CHROMIUM = sys.argv[1].rstrip('/') + '/', (sys.argv[2] if len(sys.argv) > 2 else None)
ANCHO, ALTO = 1360, 850
# cartas sueltas: nombre del archivo -> (título, cara)
CARTAS = {'arkham-nodos.html': {'carta-picos': ('Picos en la madera', 0), 'carta-iglesia': ('Iglesia de San Telmo', 1), 'carta-vieja-gris': ('La Vieja Gris', 0), 'carta-tobias': ('Tobias Crane', 0)},
          'investigadores.html': {'carta-ruth': ('Ruth Pike', 0), 'carta-silbato': ('Silbato del capitán', 0)}}


def guarda(png, idioma, nombre, ancho=None):
    im = Image.open(io.BytesIO(png)).convert('RGB')
    if ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save((SALIDA if idioma == 'es' else SALIDA / idioma) / f'{nombre}.webp', quality=84, method=5)


def programa(que):
    html, idioma = que
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path=CHROMIUM)
        g = nav.new_page(viewport={'width': ANCHO, 'height': ALTO}, device_scale_factor=2)
        maq = html == 'maquetador.html'
        g.goto(WEB + html + ('?' if maq else '?ejemplo&') + idioma)
        g.wait_for_function("typeof P !== 'undefined' && P.tipos && Object.keys(ASSETS).length > 200" + ('' if maq else ' && allCards().length > 5'), timeout=60000)
        g.wait_for_timeout(2500)

        def foto(nombre, js=''):
            if js:
                g.evaluate('() => {' + js + '}')
            g.wait_for_timeout(1200)
            guarda(g.screenshot(), idioma, nombre, 1900)
        if html == 'arkham-nodos.html':
            foto('nodos')
            foto('plan-y-acto', "document.querySelector('#gtabs [data-tab=historia]').click()")
            foto('lugares', "document.querySelector('#gtabs [data-tab=mapa]').click()")
            foto('guia', "document.querySelector('#gtabs [data-tab=guia]').click()")
            foto('carta', "openCardEditor(allCards().find(c => c.props.data.titulo === 'Bandada de gaviotas').id)")
        elif maq:
            g.evaluate("abrirPlantilla('enemigo_unico')")
            g.select_option('[data-ejmaq]', '0')
            foto('maquetador')
            g.select_option('[data-ejmaq]', label='Prueba con textos largos' if idioma == 'es' else 'Long text test')
            foto('maquetador-largo')
        else:
            foto('investigadora')
            foto('clases', "document.querySelector('#gtabs [data-tab=clases]').click()")
        for nombre, (titulo, cara) in CARTAS.get(html, {}).items():
            png = g.evaluate("""async ([t, f]) => { const b = await facePNG(resolveCard(allCards().find(c => c.props.data.titulo === t)), f, 1);
                return new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result.split(',')[1]); x.readAsDataURL(b); }); }""", [titulo, cara])
            # sin la sangre de imprenta: 36 px por lado en el archivo de 822 × 1122
            im = Image.open(io.BytesIO(base64.b64decode(png)))
            im = im.crop((36, 36, im.width - 36, im.height - 36))
            b = io.BytesIO()
            im.save(b, 'PNG')
            guarda(b.getvalue(), idioma, nombre)
        nav.close()


IDIOMAS = ('es', 'en')
(SALIDA / 'en').mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(3) as hilos:
    list(hilos.map(programa, [(h, i) for i in IDIOMAS if len(sys.argv) < 4 or i == sys.argv[3] for h in ('arkham-nodos.html', 'investigadores.html', 'maquetador.html')]))
print(f'{len(list(SALIDA.rglob("*.webp")))} imágenes, {sum(f.stat().st_size for f in SALIDA.rglob("*.webp")) // 1024} KB')
