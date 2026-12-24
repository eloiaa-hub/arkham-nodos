#!/usr/bin/env python3
"""
Símbolos alternativos, por si algún día hay que dejar de usar los del juego (fuentes/SimbolosArkham.ttf). Todo es dibujo propio, hecho con formas geométricas: no sale nada de ninguna otra fuente.

  python herramientas/simbolos.py            hace fuentes/SimbolosPropios.ttf y herramientas/simbolos.json (los trazos). Para usarla, cambia el archivo de «AHIcons» en fuentes/fuentes.json
  pip install shapely fonttools

La letra de cada símbolo es la que espera el programa (GLYPHS, en templates.js). Coordenadas en una caja de 100 × 100, con la «y» hacia abajo.
Varias formas vienen de MakeCard (https://github.com/eloiaa-hub/MakeCard, licencia MIT, del mismo autor).
"""
import json, math
from pathlib import Path

from fontTools.pens.recordingPen import RecordingPen
from fontTools.svgLib.path import parse_path
from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union

RAIZ = Path(__file__).resolve().parent.parent

# ---------- formas ----------
def circ(x, y, r): return Point(x, y).buffer(r, 24)
def pol(*p): return Polygon(p)
def une(*g): return unary_union(g)
def anillo(x, y, r, g): return circ(x, y, r).difference(circ(x, y, r - g))
def linea(g, *p, punta=1): return LineString(p).buffer(g / 2, 12, cap_style=punta, join_style=1)
def redondo(x, y, w, h, r): return box(x + r, y + r, x + w - r, y + h - r).buffer(r, 12)
def gira(g, a, c=(50, 50)): return affinity.rotate(g, a, origin=c)
def suave(g, r=2): return g.buffer(-r, 12).buffer(2 * r, 12).buffer(-r, 12)
def espejo(g): return affinity.scale(g, -1, 1, origin=(50, 50))
def elipse(x, y, rx, ry): return affinity.scale(Point(x, y).buffer(1, 24), rx, ry, origin=(x, y))
def polar(x, y, r, a): return x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))
def estrella(n, R, r, x=50, y=50, a0=-90): return Polygon([polar(x, y, R if i % 2 == 0 else r, a0 + 180 * i / n) for i in range(2 * n)])
def arco(x, y, r, a, b, g): return linea(g, *[polar(x, y, r, a + (b - a) * i / 60) for i in range(61)], punta=2)
def curva(p, n=8):
    """Curva cerrada que pasa por los puntos."""
    q, k = [], len(p)
    for i in range(k):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % k], p[(i + 2) % k]
        for j in range(n):
            t = j / n
            q.append(tuple(.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3) for m in (0, 1)))
    return Polygon(q).buffer(0)
def trazo(d, n=12):
    """Forma a partir de un trazado SVG."""
    pen = RecordingPen(); parse_path(d, pen); pts = []
    for op, a in pen.value:
        if op in ('moveTo', 'lineTo'): pts.append(a[0])
        elif op == 'curveTo':
            p0 = pts[-1]
            for i in range(1, n + 1):
                t = i / n; pts.append(tuple((1 - t) ** 3 * p0[m] + 3 * (1 - t) ** 2 * t * a[0][m] + 3 * (1 - t) * t * t * a[1][m] + t ** 3 * a[2][m] for m in (0, 1)))
    return Polygon(pts).buffer(0)
def capas(*g, hueco=1.1):
    """Formas puestas una encima de otra, separadas por una línea en blanco."""
    r = g[0]
    for x in g[1:]: r = r.difference(x.buffer(hueco, 8)).union(x)
    return r
def ajusta(g, alto=92):
    x0, y0, x1, y1 = g.bounds; k = min(alto / (y1 - y0), 100 / (x1 - x0))
    return affinity.translate(affinity.scale(g, k, k, origin=((x0 + x1) / 2, (y0 + y1) / 2)), 50 - (x0 + x1) / 2, 50 - (y0 + y1) / 2)

# ---------- habilidades ----------
def cabeza():
    c = curva([(50, 6), (68, 9), (82, 22), (86, 40), (80, 57), (74, 68), (77, 82), (82, 95), (60, 96), (38, 95), (39, 84), (30, 83), (23, 78), (23, 70), (18, 65), (21, 60), (12, 55), (19, 42), (18, 30), (24, 16), (36, 8)])
    return c.difference(une(circ(54, 36, 15).difference(circ(54, 36, 9)), circ(54, 36, 4)))  # el pensamiento: un anillo con su centro
def libro():
    izq = pol((8, 20), (30, 16), (47, 25), (47, 86), (30, 77), (8, 80))
    return une(izq, espejo(izq)).difference(une(linea(4, (17, 36), (38, 38)), linea(4, (17, 52), (38, 54)), linea(4, (62, 38), (83, 36)), linea(4, (62, 54), (83, 52))))
def puno():  # cuatro dedos, pulgar cruzado y puño de la manga
    dedos = [redondo(u, v, 8.6, h, 4) for u, v, h in ((-16.5, -14, 15.5), (-8.3, -18, 18), (0, -18.6, 18), (8.4, -15, 15.5))]
    return gira(capas(trazo('M-9,9 L-7.5,17 L9,17 L11,8Z'), trazo('M-10.5,16 H11.5 L12,24.5 H-10.5Z'), trazo('M-16,-6 C-17,3 -14,9 -8,12 H9 C15,9 17,3 16,-8 L8,-13 H-10Z'), *dedos,
                      trazo('M-15.5,1.5 C-13,-3.5 -5,-3 3,-1.2 C8,0 8.6,5.4 4,6.4 C-1,7.2 -5,6.4 -8,9.4 C-13,10 -16,6 -15.5,1.5Z')), -9, (0, 0))
def bota():  # bota con un ala de tres plumas
    g = capas(trazo('M6,2 C9,-9 14,-17 13,-26 C18,-19 19,-9 16,1 C15,6 11,9 7,9Z'), trazo('M4,3 C5,-6 9,-13 7,-22 C12.5,-15 13.5,-6 11,2 C10,6 7,8 4,8Z'),
              trazo('M-6,-13 C-3,-10 2,-10 5,-12 C4,-3 6,5 9,12 C11,17 9,20 6,20 L2,20 L1,17 C-4,20 -12,21 -20,20.5 C-22,17 -19,13 -14,12 C-8,10 -5,4 -6,-13Z'))
    return gira(g.difference(LineString([(-7, -7.2), (0, -5), (6, -6.6)]).buffer(.7)), -6, (0, 0))
def pregunta(): return une(linea(17, *[polar(50, 32, 22, a) for a in range(-190, 50, 4)], (54, 57), (50, 63), (50, 70), punta=2), circ(50, 90, 10))
# ---------- acciones y varios ----------
def flecha(): return une(pol((44, 14), (96, 50), (44, 86)), pol((4, 30), (52, 34), (52, 66), (4, 70), (18, 50)))
def vuelta(): return une(arco(50, 53, 32, -40, 215, 13), pol((58, 8), (94, 30), (56, 47)))
def rayo(): return pol((58, 2), (18, 56), (44, 56), (36, 98), (82, 38), (54, 38))
def persona(): return une(circ(50, 26, 19), redondo(16, 52, 68, 62, 30).intersection(box(0, 0, 100, 94)))
def debilidad(): return anillo(50, 50, 46, 10).union(gira(une(box(45, 8, 55, 92), box(24, 45, 76, 55)), 45))
def fracaso(): return une(linea(19, (18, 18), (82, 82), punta=2), linea(19, (82, 18), (18, 82), punta=2))
def signo(): return estrella(5, 52, 23, 50, 54).difference(une(circ(50, 54, 13).difference(circ(50, 54, 6))))
def sol(): return une(circ(50, 50, 21), *[gira(pol((43, 22), (50, 2), (57, 22)), i * 45) for i in range(8)])
def remolino():
    h = circ(50, 26, 24).difference(circ(60, 32, 22)); return une(circ(50, 50, 8), *[gira(h, i * 120) for i in range(3)])
# ---------- fichas del caos ----------
def craneo():
    c = une(suave(une(elipse(50, 38, 38, 34), redondo(30, 52, 40, 30, 6)), 3), redondo(33, 74, 34, 22, 5))
    return c.difference(une(elipse(34, 45, 10, 11), elipse(66, 45, 10, 11), pol((50, 57), (56, 69), (44, 69)), *[box(x - 1.4, 80, x + 1.4, 100) for x in (41.5, 50, 58.5)]))
def sectario():
    capa = curva([(50, 3), (63, 14), (72, 32), (78, 54), (92, 82), (90, 97), (50, 95), (10, 97), (8, 82), (22, 54), (28, 32), (37, 14)])
    return une(capa.difference(curva([(50, 24), (62, 36), (62, 54), (50, 68), (38, 54), (38, 36)])), circ(44.5, 47, 3), circ(55.5, 47, 3)).difference(linea(3, (50, 74), (50, 100)))
def tablilla():
    t = pol((16, 10), (58, 4), (66, 14), (86, 12), (84, 72), (72, 80), (74, 94), (14, 92))
    return t.difference(une(linea(5, (28, 28), (52, 25)), linea(5, (28, 44), (72, 40)), linea(5, (28, 60), (46, 59)), linea(5, (58, 58), (72, 57)), linea(5, (28, 76), (60, 75))))
def antiguo():  # un cuerpo con cinco brazos que se enroscan
    b = une(linea(10, (50, 50), (50, 24), punta=2), arco(39, 24, 11, 0, -200, 8)); return une(circ(50, 50, 17), *[gira(b, i * 72) for i in range(5)]).difference(circ(50, 50, 7))
# ---------- clases ----------
def guardian():
    m = [(50, 4), (66, 12), (90, 10), (92, 48), (76, 78), (50, 98)]; e = Polygon(m + [(100 - x, y) for x, y in m[::-1]]).buffer(0)
    return e.difference(e.buffer(-6).difference(e.buffer(-10))).difference(estrella(5, 25, 10.5, 50, 50))
def buscador():
    g = circ(46, 38, 30).difference(gira(une(anillo(46, 38, 15, 3), box(10, 36.4, 82, 39.6)).intersection(circ(46, 38, 31)), 24, (46, 38)))
    return une(g, arco(46, 38, 39, -60, 110, 6), box(41, 74, 51, 88), redondo(22, 86, 48, 10, 4))
def rebelde():
    r = pol((50, 2), (92, 38), (50, 98), (8, 38)); a = [(64, 40), (68, 33), (50, 19), (32, 33), (50, 58), (56, 50)]; b = [(36, 48), (28, 53), (50, 82), (72, 53), (50, 37), (45, 41)]
    return r.difference(une(LineString(a).buffer(3.2, join_style=2, cap_style=2), LineString(b).buffer(3.2, join_style=2, cap_style=2)))
def mistico():
    ojo = circ(50, 84, 34).intersection(circ(50, 38, 34)); t = pol((50, 6), (98, 92), (2, 92))
    return t.difference(ojo).union(circ(50, 61, 8.5))
def superviviente():
    ala = [(0, -9), (4, -9), (11, -14), (21, -20), (35, -24), (31, -17), (28, -17), (27, -11), (23, -12), (21, -6), (17, -8), (14, -2), (10, -3), (6, 4), (5, 9), (9, 19), (4, 17), (0, 21)]
    return une(Polygon(ala + [(-u, v) for u, v in ala[::-1]]).buffer(0), pol((-4, -7), (-3.6, -14), (0, -17.5), (4, -16), (9, -13.5), (4, -12), (4, -7)))

LETRA = {  # letra que usa el programa: (nombre, dibujo)
    'a': ('voluntad', cabeza()), 'f': ('intelecto', libro()), 'd': ('combate', puno()), 's': ('agilidad', bota()), 'g': ('comodin', pregunta()), 'h': ('porinvestigador', persona()),
    'i': ('accion', flecha()), 'y': ('reaccion', vuelta()), 'u': ('libre', rayo()), 'k': ('unico', estrella(5, 50, 20, 50, 54)), 'j': ('debilidad', debilidad()), 'z': ('fracaso', fracaso()), 'x': ('arcano', signo()),
    'l': ('bendicion', sol()), 'm': ('maldicion', remolino()), 'n': ('craneo', craneo()), 'b': ('sectario', sectario()), 'v': ('tablilla', tablilla()), 'c': ('antiguo', antiguo()),
    'q': ('guardian', guardian()), 'e': ('buscador', buscador()), 't': ('rebelde', rebelde()), 'w': ('mistico', mistico()), 'r': ('superviviente', superviviente()),
}
ICONO = {c: (n, ajusta(g)) for c, (n, g) in LETRA.items()}
ALTO, UPM, BASE = 7.6, 1000, 60  # 100 de la caja = 760 unidades; bajan un poco de la línea base

def anillos(g):
    """Contornos en unidades de la fuente («y» hacia arriba): exterior en el sentido del reloj y huecos al revés."""
    g = g.simplify(.08); x0 = g.bounds[0]
    for p in g.geoms if isinstance(g, MultiPolygon) else [g]:
        for r, hueco in [(p.exterior, False)] + [(h, True) for h in p.interiors]:
            q = [(round((x - x0) * ALTO + 30), round(100 * ALTO - y * ALTO - BASE)) for x, y in list(r.coords)[:-1]]
            if (sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) > 0) != hueco: q = q[::-1]
            yield q

def fuente(ruta):
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    nombres, glifos, medidas, cmap = ['.notdef', 'space'], {}, {'.notdef': (500, 0), 'space': (300, 0)}, {32: 'space'}
    for n in nombres: glifos[n] = TTGlyphPen(None).glyph()
    for c, (n, g) in ICONO.items():
        pen = TTGlyphPen(None)
        for q in anillos(g):
            pen.moveTo(q[0]); [pen.lineTo(p) for p in q[1:]]; pen.closePath()
        x0, _, x1, _ = g.bounds; nombres.append(n); glifos[n] = pen.glyph(); medidas[n] = (round((x1 - x0) * ALTO + 60), 30); cmap[ord(c)] = n
    fb = FontBuilder(UPM, isTTF=True); fb.setupGlyphOrder(nombres); fb.setupCharacterMap(cmap); fb.setupGlyf(glifos)
    fb.setupHorizontalMetrics(medidas); fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({'familyName': 'Simbolos Propios', 'styleName': 'Regular', 'copyright': 'Dibujos propios de Arkham-Nodos. Licencia MIT.', 'licenseDescription': 'MIT', 'psName': 'SimbolosPropios-Regular', 'fullName': 'Simbolos Propios Regular', 'version': 'Version 1.0', 'uniqueFontIdentifier': 'SimbolosPropios-1.0'})
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200); fb.setupPost()
    fb.font['head'].created = fb.font['head'].modified = 3849984000; fb.font.recalcTimestamp = False  # fecha fija: el archivo solo cambia si cambian los dibujos
    ruta.parent.mkdir(parents=True, exist_ok=True); fb.save(ruta)

def trazos():
    """nombre -> [caja, trazado], en unidades de la fuente."""
    r = {}
    for n, g in ICONO.values():
        qs = list(anillos(g)); xs, ys = [p[0] for q in qs for p in q], [p[1] for q in qs for p in q]
        r[n] = [[min(xs), min(ys), max(xs), max(ys)], ''.join('M' + 'L'.join(f'{x} {y}' for x, y in q) + 'Z' for q in qs)]
    return r

if __name__ == '__main__':
    fuente(RAIZ / 'fuentes' / 'SimbolosPropios.ttf')
    (RAIZ / 'herramientas' / 'simbolos.json').write_text(json.dumps(trazos()), encoding='utf-8')
    print(len(ICONO), 'símbolos')
