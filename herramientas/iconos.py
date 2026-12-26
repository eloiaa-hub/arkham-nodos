#!/usr/bin/env python3
"""
Dibuja los iconos de los programas: un medallón de pergamino con una estrella grabada y un símbolo de fuentes/SimbolosArkham.ttf.
El del Montador A4 lleva un dibujo propio, una prensa de imprenta, y el del registro para el móvil, un tintero con su pluma.
Hace app/icono*.png, los .ico y registro/icono*.png.

  python herramientas/iconos.py [ruta de un Chromium ya instalado]        (mismas librerías que piezas.py)
"""
import io, math, sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from piezas import CREMA, RAIZ, TINTA, camino, glifo, mancha  # noqa: E402
from simbolos import box, circ, estrella, linea, pol, redondo, suave, trazo, une  # noqa: E402

# archivo PNG, archivo ICO, letra del símbolo («montador» es el dibujo de abajo), color claro y oscuro de la estrella
LISTA = (('icono', 'Arkham-Nodos', 'x', '#3d6b57', '#12291f'), ('icono-investigadores', 'Investigadores', 'h', '#8f3a2e', '#3a100c'),
         ('icono-maquetador', 'Maquetador', 'f', '#4d5a8a', '#171b35'),
         ('icono-montador', 'Montador', 'montador', '#8a4a86', '#2f112e'))
REGISTRO = ('registro', '#e09a2c', '#7c4206')  # el amarillo anaranjado de los Buscadores


def montador():
    """Prensa de imprenta: marco, husillo con su palanca, platina y mesa."""
    prensa = une(redondo(29, 24, 42, 7, 1.5), redondo(31, 24, 6.5, 50, 1), redondo(63, 24, 6.5, 50, 1), redondo(26, 70, 48, 6, 1.5), redondo(31, 59, 38, 5, 1),
                 box(47, 30, 53, 44), redondo(38, 49, 24, 5.5, 1.2), redondo(43, 43, 14, 7, 1.5), linea(4, (50, 37), (77, 32)), circ(78, 32, 3.6))
    rosca = une(*(box(45.6, y, 54.4, y + 1.2) for y in (33, 36.3, 39.6)))
    return (f'<g transform="translate(5 5) scale(.88)"><path fill="{CREMA}" stroke="{TINTA}" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke" '
            f'fill-rule="evenodd" d="{camino(suave(prensa, .5))}"/>{mancha(rosca, TINTA)}</g>')


def registro():
    """Tintero con su pluma."""
    dibuja = lambda g: f'<path fill="{CREMA}" stroke="{TINTA}" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke" fill-rule="evenodd" d="{camino(g)}"/>'
    pluma = trazo('M50 66C49 54 52 40 60 30C65 24 72 20 79 19C79 28 76 37 70 44C65 50 58 54 54 58L52 66Z').difference(une(pol((71, 43), (64, 43.5), (66.5, 47.5)), pol((77, 33), (70, 34.5), (75, 38))))
    frasco = suave(une(redondo(28, 56, 36, 22, 5), redondo(36, 50, 20, 9, 1.5), redondo(33, 48, 26, 5.5, 2)), .8)
    return (f'<g transform="translate(3 5) scale(.88)">{dibuja(pluma)}{mancha(linea(1.5, (52, 63), (56, 50), (63, 38), (72, 27)), TINTA)}{dibuja(frasco)}'
            f'{mancha(redondo(35, 62, 22, 11, 1.2), TINTA)}{mancha(estrella(4, 5, 1.7, 46, 67.5), CREMA)}</g>')


def medallon(letra, claro, oscuro):
    rayas = ''.join(f'<path d="M{50 + 31 * math.cos(a):.2f} {50 + 31 * math.sin(a):.2f}L{50 + 45 * math.cos(a):.2f} {50 + 45 * math.sin(a):.2f}"/>'
                    for a in (math.radians(g) for g in range(0, 360, 4)))
    return (f'<defs><radialGradient id="p"><stop offset=".5" stop-color="#efe3c0"/><stop offset=".85" stop-color="#cdb988"/><stop offset="1" stop-color="#94804f"/></radialGradient>'
            f'<radialGradient id="c" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="42"><stop offset=".2" stop-color="{claro}"/><stop offset="1" stop-color="{oscuro}"/></radialGradient></defs>'
            f'<circle cx="50" cy="50" r="49" fill="{TINTA}"/><circle cx="50" cy="50" r="46.5" fill="url(#p)"/>'
            f'<g stroke="{TINTA}" stroke-width=".7" opacity=".45">{rayas}</g><circle cx="50" cy="50" r="44" fill="none" stroke="{TINTA}" stroke-width=".8"/>'
            + mancha(estrella(8, 44, 32.5), TINTA) + mancha(estrella(8, 41.5, 30.6), CREMA) + mancha(estrella(8, 40, 29.6), 'url(#c)')
            + (f'<ellipse cx="50" cy="57" rx="13" ry="12" fill="{TINTA}"/>' if letra == 'h' else '') + (montador() if letra == 'montador' else registro() if letra == 'registro' else glifo(letra, 47)))  # la cara del investigador, en sombra


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv) > 1 else None)
        pg = b.new_page(viewport={'width': 512, 'height': 512})

        def pinta(*dibujo):
            pg.set_content(f'<style>*{{margin:0}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100">{medallon(*dibujo)}</svg>')
            return Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA')

        im = pinta(*REGISTRO)
        im.save(RAIZ / 'registro' / 'icono-512.png')
        im.resize((192, 192), Image.LANCZOS).save(RAIZ / 'registro' / 'icono-192.png')
        fondo, chico = Image.new('RGB', (512, 512), '#0c1210'), im.resize((408, 408), Image.LANCZOS)  # Android lo recorta en círculo: el medallón va entero dentro de la zona segura
        fondo.paste(chico, (52, 52), chico)
        fondo.save(RAIZ / 'registro' / 'icono-android.png')
        for png, ico, *dibujo in LISTA:
            im = pinta(*dibujo)
            im.resize((256, 256), Image.LANCZOS).save(RAIZ / 'app' / f'{png}.png')
            im.save(RAIZ / f'{ico}.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
        b.close()


if __name__ == '__main__':
    main()
