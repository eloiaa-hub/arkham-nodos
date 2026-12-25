#!/usr/bin/env python3
"""
Hace las piezas sueltas: fichas del caos (dibujadas en fichas.py), daño y horror (en organos.py), iconos de escenario y de conjunto (TIFF CMYK con transparencia).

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

sys.path.insert(0, str(Path(__file__).parent))
from fichas import ficha  # noqa: E402
from organos import cerebro, corazon, organo  # noqa: E402
from simbolos import RAIZ, anillo, ajusta, circ, curva, estrella, gira, une, box  # noqa: E402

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

def farol():
    return une(anillo(50, 14, 12, 5), box(34, 26, 66, 33), box(28, 82, 72, 90), box(31, 33, 36, 82), box(64, 33, 69, 82), affinity.translate(chica(curva([(50, 30), (60, 48), (62, 62), (50, 72), (38, 62), (40, 48)]), .9), 0, 6))
def conjunto(): return estrella(4, 48, 18).union(gira(estrella(4, 30, 12), 45)).difference(circ(50, 50, 9))

# archivo: (dibujo, ancho y alto de la caja, lado mayor en píxeles, ppp)
LISTA = {
    **{f'Iconos Referencia/{n}': (ficha(n), '0 0 100 100', 342) for n in ('Craneo', 'Sectario', 'Tablilla', 'Antiguos')},
    'Herida': (organo(corazon, '#752c28'), '0 0 80 100', 246), 'horror': (organo(cerebro, '#2a426c'), '0 0 100 81', 256),
    'Iconos Escenario/Icono Escenario': (mancha(ajusta(farol()), TINTA), '0 0 100 100', 480), 'Iconos Escenario/escenario': (mancha(ajusta(farol()), TINTA), '0 0 100 100', 480),
    'Iconos Escenario/Icono Conjunto': (mancha(conjunto(), TINTA), '0 0 100 100', 480),
}

def main():
    with tifffile.TiffFile(PIEZAS / 'Marco_Tipo/PROPIOS/Traicion/traicion_propio.tif') as t: icc = bytes(t.pages[0].tags[34675].value)
    tr = ImageCms.buildTransform(ImageCms.createProfile('sRGB'), ImageCms.ImageCmsProfile(io.BytesIO(icc)), 'RGB', 'CMYK', 1, ImageCms.Flags.BLACKPOINTCOMPENSATION)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv) > 1 else None); pg = b.new_page(device_scale_factor=4)  # se dibuja a cuatro veces y se reduce
        for n, (cuerpo, caja, lado) in LISTA.items():
            w, h = map(float, caja.split()[2:]); k = lado / max(w, h); W, H = round(w * k), round(h * k); dest = PIEZAS / n
            dest.parent.mkdir(parents=True, exist_ok=True); svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="{caja}">{cuerpo}</svg>'
            if n.startswith('Iconos Escenario/'):  # de una tinta: en SVG, para que el programa los pueda teñir
                dest.with_name(dest.name + '.svg').write_text(svg + '\n', encoding='utf-8'); continue
            pg.set_viewport_size({'width': W, 'height': H}); pg.set_content('<style>*{margin:0}svg{display:block}</style>' + svg)
            a = np.asarray(Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA').resize((W, H), Image.LANCZOS)).copy(); a[a[..., 3] == 0, :3] = 29, 26, 23
            c = np.asarray(ImageCms.applyTransform(Image.fromarray(a[..., :3]), tr))
            tifffile.imwrite(dest.with_name(dest.name + '.tiff'), np.dstack([c, a[..., 3]]), photometric='separated', extrasamples=['unassalpha'], compression='zlib', predictor=True, resolution=(1200, 1200), resolutionunit='inch', iccprofile=icc, metadata=None)
        b.close()
    print(len(LISTA), 'piezas')

if __name__ == '__main__': main()
