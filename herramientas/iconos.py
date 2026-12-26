#!/usr/bin/env python3
"""
Dibuja los iconos de los programas: un medallón de pergamino con una estrella grabada y un símbolo de fuentes/SimbolosArkham.ttf.
El del Montador A4 lleva un dibujo propio: una prensa de imprenta.
Hace app/icono*.png y los .ico.

  python herramientas/iconos.py [ruta de un Chromium ya instalado]        (mismas librerías que piezas.py)
"""
import io, math, sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from piezas import CREMA, RAIZ, TINTA, camino, glifo, mancha  # noqa: E402
from simbolos import box, circ, estrella, linea, redondo, suave, une  # noqa: E402

# archivo PNG, archivo ICO, letra del símbolo («montador» es el dibujo de abajo), color claro y oscuro de la estrella
LISTA = (('icono', 'Arkham-Nodos', 'x', '#3d6b57', '#12291f'), ('icono-investigadores', 'Investigadores', 'h', '#8f3a2e', '#3a100c'),
         ('icono-maquetador', 'Maquetador', 'f', '#4d5a8a', '#171b35'),
         ('icono-montador', 'Montador', 'montador', '#8a4a86', '#2f112e'))


def montador():
    """Prensa de imprenta: marco, husillo con su palanca, platina y mesa."""
    prensa = une(redondo(29, 24, 42, 7, 1.5), redondo(31, 24, 6.5, 50, 1), redondo(63, 24, 6.5, 50, 1), redondo(26, 70, 48, 6, 1.5), redondo(31, 59, 38, 5, 1),
                 box(47, 30, 53, 44), redondo(38, 49, 24, 5.5, 1.2), redondo(43, 43, 14, 7, 1.5), linea(4, (50, 37), (77, 32)), circ(78, 32, 3.6))
    rosca = une(*(box(45.6, y, 54.4, y + 1.2) for y in (33, 36.3, 39.6)))
    return (f'<g transform="translate(5 5) scale(.88)"><path fill="{CREMA}" stroke="{TINTA}" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke" '
            f'fill-rule="evenodd" d="{camino(suave(prensa, .5))}"/>{mancha(rosca, TINTA)}</g>')


def medallon(letra, claro, oscuro):
    rayas = ''.join(f'<path d="M{50 + 31 * math.cos(a):.2f} {50 + 31 * math.sin(a):.2f}L{50 + 45 * math.cos(a):.2f} {50 + 45 * math.sin(a):.2f}"/>'
                    for a in (math.radians(g) for g in range(0, 360, 4)))
    return (f'<defs><radialGradient id="p"><stop offset=".5" stop-color="#efe3c0"/><stop offset=".85" stop-color="#cdb988"/><stop offset="1" stop-color="#94804f"/></radialGradient>'
            f'<radialGradient id="c" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="42"><stop offset=".2" stop-color="{claro}"/><stop offset="1" stop-color="{oscuro}"/></radialGradient></defs>'
            f'<circle cx="50" cy="50" r="49" fill="{TINTA}"/><circle cx="50" cy="50" r="46.5" fill="url(#p)"/>'
            f'<g stroke="{TINTA}" stroke-width=".7" opacity=".45">{rayas}</g><circle cx="50" cy="50" r="44" fill="none" stroke="{TINTA}" stroke-width=".8"/>'
            + mancha(estrella(8, 44, 32.5), TINTA) + mancha(estrella(8, 41.5, 30.6), CREMA) + mancha(estrella(8, 40, 29.6), 'url(#c)')
            + (f'<ellipse cx="50" cy="57" rx="13" ry="12" fill="{TINTA}"/>' if letra == 'h' else '') + (montador() if letra == 'montador' else glifo(letra, 47)))  # la cara del investigador, en sombra


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv) > 1 else None)
        pg = b.new_page(viewport={'width': 512, 'height': 512})
        for png, ico, *dibujo in LISTA:
            pg.set_content(f'<style>*{{margin:0}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100">{medallon(*dibujo)}</svg>')
            im = Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA')
            im.resize((256, 256), Image.LANCZOS).save(RAIZ / 'app' / f'{png}.png')
            im.save(RAIZ / f'{ico}.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
        b.close()


if __name__ == '__main__':
    main()
