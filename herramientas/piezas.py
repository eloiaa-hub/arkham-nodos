#!/usr/bin/env python3
"""
Hace las piezas sueltas: fichas del caos (con los símbolos de fuentes/SimbolosArkham.ttf), daño, horror, iconos de escenario y de conjunto (TIFF CMYK con transparencia).

  pip install shapely fonttools numpy pillow tifffile imagecodecs playwright
  python herramientas/piezas.py [ruta de un Chromium ya instalado]

El perfil CMYK se toma de uno de los marcos del programa.
"""
import io, sys
from pathlib import Path

import numpy as np, tifffile
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageCms
from playwright.sync_api import sync_playwright
from shapely import affinity
from shapely.geometry import LineString

sys.path.insert(0, str(Path(__file__).parent))
from simbolos import RAIZ, anillo, ajusta, circ, curva, elipse, estrella, gira, une, box  # noqa: E402

PIEZAS = RAIZ / 'piezas'
CREMA, TINTA = '#f2e6c8', '#1d1a17'

def camino(g):
    n = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
    return ''.join('M' + 'L'.join(f'{n(x)} {n(y)}' for x, y in list(r.coords)[:-1]) + 'Z' for p in getattr(g, 'geoms', [g]) for r in [p.exterior, *p.interiors])
def mancha(g, color, extra=''): return f'<path fill="{color}" fill-rule="evenodd" {extra}d="{camino(g)}"/>'
def chica(g, k): return affinity.scale(g, k, k, origin=(50, 50))

def glifo(letra, lado=46):
    """Símbolo de la tipografía, centrado en la caja de 100 × 100, en crema y con el contorno por fuera."""
    f = TTFont(RAIZ / 'fuentes/SimbolosArkham.ttf'); g = f.getGlyphSet(); n = f.getBestCmap()[ord(letra)]
    caja, pen = BoundsPen(g), SVGPathPen(g); g[n].draw(caja); g[n].draw(pen); x0, y0, x1, y1 = caja.bounds; k = lado / max(x1 - x0, y1 - y0)
    return f'<path transform="translate({50 - k * (x0 + x1) / 2:.3f} {50 + k * (y0 + y1) / 2:.3f}) scale({k:.5f} {-k:.5f})" d="{pen.getCommands()}" fill="{CREMA}" stroke="{TINTA}" stroke-width="{3.2 / k:.1f}" stroke-linejoin="round" paint-order="stroke"/>'

def ficha(letra, color):
    """Disco de pergamino con una estrella de ocho puntas y el símbolo encima."""
    return (f'<defs><radialGradient id="g"><stop offset=".55" stop-color="#e6dab6"/><stop offset="1" stop-color="#bfae82"/></radialGradient></defs><circle cx="50" cy="50" r="49" fill="url(#g)"/>'
            + f'<circle cx="50" cy="50" r="48" fill="none" stroke="{TINTA}" stroke-width="2"/>' + mancha(estrella(8, 41, 31), TINTA) + mancha(estrella(8, 38, 28.8), color) + glifo(letra))
def corazon():
    g = une(curva([(50, 34), (62, 24), (78, 28), (86, 44), (80, 64), (64, 82), (48, 96), (32, 82), (20, 64), (14, 44), (22, 28), (38, 24)]), LineString([(44, 34), (42, 6)]).buffer(6), LineString([(56, 34), (60, 12), (74, 8)]).buffer(5))
    venas = une(*[LineString(p).buffer(1.5) for p in (((50, 36), (46, 54), (52, 70), (48, 86)), ((47, 54), (32, 60)), ((51, 68), (66, 60)), ((32, 42), (26, 50)))])
    return ajusta(g), venas
def cerebro():
    g = curva([(8, 52), (12, 32), (28, 18), (50, 12), (72, 17), (89, 32), (94, 50), (86, 64), (72, 68), (66, 82), (54, 86), (50, 74), (32, 74), (16, 68)])
    s = une(*[LineString(curva_abierta(p)).buffer(1.7) for p in (((14, 50), (26, 40), (36, 48), (46, 38)), ((28, 24), (36, 32), (48, 26), (56, 36), (68, 28)), ((74, 24), (72, 38), (84, 44)), ((30, 62), (42, 56), (54, 62), (62, 50), (78, 54)), ((54, 74), (66, 68)), ((20, 60), (28, 54)))])
    return g, s
def curva_abierta(p, n=8):
    q = [p[0], *p, p[-1]]; r = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        r += [tuple(.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3) for m in (0, 1)) for t in (j / n for j in range(n))]
    return r + [p[-1]]
def organo(f, color):
    g, v = f(); return mancha(g.buffer(2.5), CREMA) + mancha(g, color) + mancha(v, CREMA)
def farol():
    return une(anillo(50, 14, 12, 5), box(34, 26, 66, 33), box(28, 82, 72, 90), box(31, 33, 36, 82), box(64, 33, 69, 82), affinity.translate(chica(curva([(50, 30), (60, 48), (62, 62), (50, 72), (38, 62), (40, 48)]), .9), 0, 6))
def conjunto(): return estrella(4, 48, 18).union(gira(estrella(4, 30, 12), 45)).difference(circ(50, 50, 9))

# archivo: (dibujo, ancho y alto de la caja, lado mayor en píxeles, ppp)
LISTA = {
    'Iconos Referencia/Craneo': (ficha('n', '#6e1f1a'), '0 0 100 100', 342), 'Iconos Referencia/Sectario': (ficha('b', '#1f5a34'), '0 0 100 100', 342),
    'Iconos Referencia/Tablilla': (ficha('v', '#22486b'), '0 0 100 100', 342), 'Iconos Referencia/Antiguos': (ficha('c', '#4b2d63'), '0 0 100 100', 342),
    'Herida': (organo(corazon, '#8f1d1a'), '8 0 84 100', 246), 'horror': (organo(cerebro, '#24428c'), '3 7 96 84', 256),
    'Iconos Escenario/Icono Escenario': (mancha(ajusta(farol()), TINTA), '0 0 100 100', 480), 'Iconos Escenario/escenario': (mancha(ajusta(farol()), TINTA), '0 0 100 100', 480),
    'Iconos Escenario/Icono Conjunto': (mancha(conjunto(), TINTA), '0 0 100 100', 480),
}

def main():
    with tifffile.TiffFile(PIEZAS / 'Marco_Tipo/PROPIOS/Traicion/traicion_propio.tif') as t: icc = bytes(t.pages[0].tags[34675].value)
    tr = ImageCms.buildTransform(ImageCms.createProfile('sRGB'), ImageCms.ImageCmsProfile(io.BytesIO(icc)), 'RGB', 'CMYK', 1, ImageCms.Flags.BLACKPOINTCOMPENSATION)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv) > 1 else None); pg = b.new_page()
        for n, (cuerpo, caja, lado) in LISTA.items():
            w, h = map(float, caja.split()[2:]); k = lado / max(w, h); W, H = round(w * k), round(h * k); dest = PIEZAS / n
            dest.parent.mkdir(parents=True, exist_ok=True); svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="{caja}">{cuerpo}</svg>'
            if n.startswith('Iconos Escenario/'):  # de una tinta: en SVG, para que el programa los pueda teñir
                dest.with_name(dest.name + '.svg').write_text(svg + '\n', encoding='utf-8'); continue
            pg.set_viewport_size({'width': W, 'height': H}); pg.set_content('<style>*{margin:0}svg{display:block}</style>' + svg)
            a = np.asarray(Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA')).copy(); a[a[..., 3] == 0, :3] = 29, 26, 23
            c = np.asarray(ImageCms.applyTransform(Image.fromarray(a[..., :3]), tr))
            tifffile.imwrite(dest.with_name(dest.name + '.tiff'), np.dstack([c, a[..., 3]]), photometric='separated', extrasamples=['unassalpha'], compression='zlib', predictor=True, resolution=(1200, 1200), resolutionunit='inch', iccprofile=icc, metadata=None)
        b.close()
    print(len(LISTA), 'piezas')

if __name__ == '__main__': main()
