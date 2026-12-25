"""Dibujo de las cuatro fichas del caos en color: papel con mancha, estrella de dos cuadrados (uno rayado y otro macizo) y el símbolo grabado, todo en una sola tinta."""
import math, random
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely import affinity
BLANCO = '#f4efe3'
TINTAS = {'Craneo': '#56200f', 'Sectario': '#114a22', 'Tablilla': '#1f3b58', 'Antiguos': '#452a4f'}

def d(g):
    n = lambda v: f'{v:.2f}'
    return ''.join('M' + 'L'.join(f'{n(x)} {n(y)}' for x, y in list(r.coords)[:-1]) + 'Z' for p in getattr(g, 'geoms', [g]) for r in [p.exterior, *p.interiors])
def doble(s): return s + f'<g transform="matrix(-1 0 0 1 100 0)">{s}</g>'   # media figura y su reflejo
def linea(p, w, c): return f'<path d="{p}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'

def estrella(c):
    r = ''.join(f'M{x} 20L{x + 60} 80M{x + 60} 20L{x} 80' for x in [v * 1.55 - 40 for v in range(0, 77)])
    return (f'<clipPath id="cu"><rect x="27" y="27" width="46" height="46"/></clipPath><rect x="27" y="27" width="46" height="46" fill="{BLANCO}" fill-opacity=".75"/>'
            f'<path clip-path="url(#cu)" d="{r}" stroke="{c}" stroke-width=".5"/><rect x="27" y="27" width="46" height="46" fill="none" stroke="{c}" stroke-width="1.7"/>'
            f'<path d="M50 14.5 85.5 50 50 85.5 14.5 50Z" fill="{c}"/><path d="M50 18 82 50 50 82 18 50Z" fill="none" stroke="{BLANCO}" stroke-width="1.5" stroke-opacity=".9"/>')

def craneo(c):
    # media calavera: contorno abierto por el centro, para que no quede una raya en medio
    m = 'M50.3 26.6C40.6 26.4 34.6 32.4 34.8 40.6C34.9 44.6 36.6 47 36.2 50C35.2 53 35.8 56.4 38.8 57.6C41.4 58.6 43.8 58 44 59.8C42 61.2 41.8 63.6 43.2 65.8C44.6 67.6 47.6 68.2 50.3 68.2'
    ojo = 'M38.2 51.2C38.4 47.9 42 46.9 45.8 48.4C47.9 49.6 47.6 53 45.2 54.4C42.2 55.8 38.3 55 38.2 51.2Z'
    s = doble(f'<path d="{m}" fill="{BLANCO}" stroke="{c}" stroke-width="1.6"/>')
    s += doble(f'<path d="{ojo}" fill="{c}"/><path d="M50.2 52.4C48.6 53.8 47.2 57 47.7 58.6C48.6 59.6 49.4 58.6 50.2 58.2Z" fill="{c}"/>'
               + linea('M39 45.4C41.2 44.4 43.8 44.6 45.8 45.6', .7, c) + linea('M36.8 41L38 45M37.2 37.8L38.6 41.6', .6, c)
               + linea('M47.7 61.6L47.5 67.4M45.3 61.4L45 66.4', .8, c) + linea('M40.6 57.4L43 56.4', .6, c))
    s += linea('M50 61.4L50 67.8', .8, c) + linea('M47.4 43.6C49 44.6 51 44.6 52.6 43.6', .6, c) + linea('M55.4 28.4L54 31L55.8 33.2L54.8 35.6', .6, c)
    return s + f'<path d="M45.4 71.4C48 70.2 52 70.2 54.6 71.4C54.4 73.8 52.4 75.2 50 75.2C47.6 75.2 45.6 73.8 45.4 71.4Z" fill="{BLANCO}"/>'

def sectario(c):
    s = doble(f'<path d="M50.3 21C44 23.4 40.4 31 37 41C34.4 49.4 27.6 56.8 24.4 64.6C23.6 70.6 34 73.4 43 72L50.3 69Z" fill="{c}"/>')
    s += doble(f'<path d="M50.3 21.6C44.6 24.2 41.2 31.6 38 40.6C35.6 47.6 31.6 53 28.6 58C33.4 56.2 37.4 51.4 39.8 45.6C42.2 39.2 44.4 35 50.3 34.4Z" fill="{BLANCO}"/>'
               + linea('M41.4 39.4L43.4 34.4M39.2 44.6L40.8 40.8M36.2 50.4L38 47.4M45.6 29.4L46.6 27', .65, c)
               + f'<path d="M50.3 52.6L49 51.2C47.4 53.6 44.8 54.2 42 53.2C42 57.6 44.6 60.4 46 63C47.2 65.2 48.8 66.6 50.3 66.6Z" fill="{BLANCO}"/>'
               + linea('M26.6 68.6C34 71 43.4 70 49.6 66.4', 1.2, BLANCO) + linea('M34 60.4L32.8 65.6M39 60.6L38.8 66.8', .55, BLANCO)
               + linea('M48.4 57.4C48.4 58.6 49 59 49.6 59.2', .8, c) + linea('M50 62.6L47.4 62.2', .9, c))
    return s + linea('M49 64.7L51 64.7', .5, c)

def roto(pts, semilla, paso=1.6, k=.42):
    """Contorno de piedra: el polígono con los bordes mellados."""
    a, r = random.Random(semilla), []
    g = Polygon(pts).buffer(-1).buffer(1).exterior; n = int(g.length / paso)
    for i in range(n):
        p = g.interpolate(i / n, normalized=True); r.append((p.x + a.uniform(-k, k), p.y + a.uniform(-k, k)))
    return Polygon(r).buffer(0)

def tablilla(c):
    st = [([(35.6, 38), (40.4, 26.4), (50, 23), (61.6, 25.4), (63, 30.4), (55.4, 47.4)], 1), ([(32, 41.4), (55, 50.4), (57.4, 72), (34, 74)], 2), ([(65, 33), (70.6, 41), (71.4, 57), (60.4, 58.4), (57.4, 49.6)], 3)]
    g = [roto(p, s) for p, s in st]
    sombra = unary_union([Polygon([*q.exterior.coords]).union(affinity.translate(q, t * .55, t)).buffer(.2) for q in g for t in (1.2, 2.4, 3.6, 4.6)]).buffer(1.1)
    s = f'<path d="{d(sombra)}" fill="{c}"/>' + ''.join(f'<path d="{d(q)}" fill="{BLANCO}"/>' for q in g)
    # signos inventados, incisos en cada piedra
    s += linea('M43.6 31.6L49 30.4M46.4 31L46 37.4M46 34.6L49.4 36M52.6 29.4L57 31.8L53.6 35.2M53 39L56 38.2M48.4 40.8L51.8 42.4', 1.25, c)
    s += linea('M36.4 47L40 48.2L37.2 51.4M43.6 49.4L42.6 54M46.6 51.2L51 52.8M48.8 52L47.8 56M36.4 56.8L41.4 56.2M39 56.6L38.6 62.6L43.4 63.4L44 58.8M48.4 59.6L52.8 59L51.6 64L48 65.2M37.4 67L37.8 70M41.4 68.6L46 67.6M50 68.4L54 68.8', 1.25, c)
    s += linea('M63.4 40L66.2 43.4M62.6 46L67.2 46.4M65 46.4L64.6 51M67.8 50L67.4 54M62.4 54.4L64.6 54', 1.15, c)
    return s + linea('M40.6 28.6L42.4 30M60.4 27.4L58.6 28.4M34.4 43.8L35.8 44.6M55 70L53.6 71.2M69.6 41.6L68.4 42.8', .5, c)

def antiguos(c):
    def tallo(p, r):
        l = LineString(p); return unary_union([l.interpolate(t, normalized=True).buffer(3.3 - 1.5 * t) for t in [i / 24 for i in range(25)]] + [Point(p[-1]).buffer(r)])
    def curva(a, b, e, n=14): return [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * e[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * e[1]) for t in [i / n for i in range(n + 1)]]
    media = unary_union([tallo(curva((46, 42), (41, 33), (39.6, 21.6)), 3.3), tallo(curva((44, 43), (37, 36.4), (27.6, 29)), 3.3)])
    cuerpo = Polygon([(50, 37), (44, 37.4), (40, 41), (37.4, 47), (36.6, 54), (38, 61), (42, 68), (47, 73.6), (50, 77.4)]).buffer(1.2).buffer(-1.2)
    m = unary_union([media, cuerpo]); g = unary_union([m, affinity.scale(m, -1, 1, origin=(50, 0))]).buffer(1).buffer(-1.6).buffer(.6)
    ala = 'M38.4 46.4C33 45.4 26 42.6 19.6 37.4C20.6 42.2 20.4 46 18.4 50.4C21.6 51 24 52.6 24.6 56.4C27 56.6 28.8 59 28.4 64.4C32 60.2 36 57.6 39.6 57Z'
    s = doble(f'<path d="{ala}" fill="{BLANCO}" stroke="{c}" stroke-width="1.7" stroke-linejoin="round"/>' + linea('M37.4 48.6C31 48.4 25 45.4 20.6 39.4M37.4 51C31 51.6 24 51 19.6 50.2M38 54C33.4 55 29 56.4 25.2 56.6', .75, c))
    s += f'<path d="{d(g)}" fill="{BLANCO}" stroke="{c}" stroke-width="1.8" stroke-linejoin="round" paint-order="stroke"/>'
    s += doble(linea('M45.6 73C44.4 68 43.8 62 44.4 55.6', .8, c) + linea('M40.4 63C39.4 59 39.2 55 40 50.6', .7, c) + linea('M43 45.4C45 47 47.4 47.8 50 47.8', .7, c) + linea('M41.2 28.6L43 28.2M42 32.4L44 31.8M33.2 36L34.8 34.4M36.6 38.6L38 37', .55, c))
    return s + linea('M50 74.6C49.4 68 49.6 62 50 57', .8, c)

DIBUJOS = {'Craneo': craneo, 'Sectario': sectario, 'Tablilla': tablilla, 'Antiguos': antiguos}
def ficha(n):
    c = TINTAS[n]; i = list(TINTAS).index(n)
    return (f'<defs><radialGradient id="g"><stop offset=".45" stop-color="#ece6d8"/><stop offset=".74" stop-color="#d6c9ab"/><stop offset="1" stop-color="#ab9668"/></radialGradient>'
            f'<filter id="papel" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="4" seed="{i + 3}"/><feColorMatrix values="0 0 0 0 .32  0 0 0 0 .24  0 0 0 0 .12  1.3 0 0 0 -.52"/><feComposite in2="SourceGraphic" operator="in" result="m"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m"/></feMerge></filter>'
            # tinta: bordes algo irregulares y puntos donde no ha agarrado
            f'<filter id="tinta" x="-.1" y="-.1" width="1.2" height="1.2"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="{i + 11}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale=".55" xChannelSelector="R" yChannelSelector="G" result="s"/>'
            f'<feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="{i + 21}"/><feColorMatrix values="0 0 0 0 .9  0 0 0 0 .86  0 0 0 0 .76  0 9 0 0 -6.2"/><feComposite in2="s" operator="in" result="p"/><feMerge><feMergeNode in="s"/><feMergeNode in="p"/></feMerge></filter></defs>'
            f'<circle cx="50" cy="50" r="49.5" fill="url(#g)" filter="url(#papel)"/><g filter="url(#tinta)" transform="translate(50 50) scale(1.09) translate(-50 -50)">{estrella(c)}{DIBUJOS[n](c)}</g>')
