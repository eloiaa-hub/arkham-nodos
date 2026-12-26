#!/usr/bin/env python3
"""
Arkham Nodos · servidor local.

Abre el programa en tu navegador desde esta carpeta (http://127.0.0.1:8765) para que pueda:
  - leer las fuentes de  fuentes/  y las piezas de  piezas/  (TIFF, PNG, JPG, SVG),
  - crear vistas previas de tus TIFF CMYK (se guardan en  .cache/),
  - guardar y abrir proyectos en  proyectos/,
  - exportar las cartas en CMYK (TIFF + PDF) a  salida/  con un botón,
  - guardar las plantillas de carta en  plantillas/  (oficiales con candado, mías y versiones anteriores).

Tres programas con el mismo servidor:
  python iniciar.py                 Creador de escenarios   («Iniciar.bat» / «Iniciar.command»)
  python iniciar.py --maquetador    Maquetador de cartas    («Iniciar Maquetador.bat» / «Iniciar Maquetador.command»)
  python iniciar.py --investigadores  Creador de investigadores («Iniciar Investigadores.bat» / «Iniciar Investigadores.command»)
Solo escucha en tu ordenador (127.0.0.1); nadie más puede conectarse.
"""
import io, json, os, re, secrets, shutil, subprocess, sys, threading, time, traceback, unicodedata, urllib.parse, webbrowser, zipfile, zlib
from contextlib import redirect_stdout
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

from tabletop import carpeta_tts

# En el ejecutable de Windows (Arkham-Nodos.exe) la carpeta del programa es la del .exe
ROOT = Path(sys.executable).resolve().parent if getattr(sys, 'frozen', False) else Path(__file__).resolve().parent
DIRS = {k: ROOT / k for k in ('fuentes', 'piezas', 'perfiles', 'proyectos', 'salida', 'plantillas', '.cache')}
for d in DIRS.values():
    d.mkdir(exist_ok=True)
# Ejecutable sin consola (Arkham-Nodos.exe): no hay stdout/stderr; lo que se escriba va a .cache/registro.txt
if sys.stdout is None or sys.stderr is None:
    _log = open(DIRS['.cache'] / 'registro.txt', 'w', encoding='utf-8', buffering=1)
    sys.stdout = sys.stdout or _log
    sys.stderr = sys.stderr or _log
VIVO = {'t': 0.0}  # último aviso de la ventana del programa (modo aplicación)
MONTADOR = (ROOT / 'abrir.pyw', ROOT / 'Montador A4' / 'montador.py')  # programa aparte, que no viene en la descarga: si está en la carpeta, sale su botón
PAGINAS_WEB = {'/index.html', '/index-en.html', '/que-es.html', '/que-es-en.html', '/primera-carta.html', '/primera-carta-en.html'}
IMG_EXT = {'.tif', '.tiff', '.png', '.jpg', '.jpeg', '.svg', '.webp'}
FONT_EXT = {'.ttf', '.otf', '.woff', '.woff2'}

try:
    import exportar_cmyk as X  # noqa: E402
    HAVE_LIBS = True
    LIB_ERROR = ''
except SystemExit as e:  # faltan numpy/pillow/tifffile
    X, HAVE_LIBS, LIB_ERROR = None, False, str(e)
except Exception as e:  # pragma: no cover
    X, HAVE_LIBS, LIB_ERROR = None, False, repr(e)


def rel(p):
    return p.relative_to(ROOT).as_posix()


def hay_montador():
    return not getattr(sys, 'frozen', False) and all(p.is_file() for p in MONTADOR)


def safe(path_str):
    p = (ROOT / urllib.parse.unquote(path_str)).resolve()
    if ROOT not in p.parents and p != ROOT:
        raise PermissionError(path_str)
    return p


def entero(q, clave, defecto, mini, maxi):
    """Número entero de la dirección (?clave=…), dentro de unos límites."""
    try:
        return max(mini, min(maxi, int(q.get(clave, [defecto])[0])))
    except (TypeError, ValueError):
        return defecto


def icc_paths():
    cmyk = rgb = None
    for p in sorted(DIRS['perfiles'].glob('*.ic[cm]')):
        try:
            data = p.read_bytes()
            space = data[16:20]
            if space == b'CMYK' and not cmyk: cmyk = p
            if space == b'RGB ' and not rgb: rgb = p
        except Exception:
            pass
    return cmyk, rgb


def font_list():
    cfg = DIRS['fuentes'] / 'fuentes.json'
    files = sorted(p for p in DIRS['fuentes'].rglob('*') if p.suffix.lower() in FONT_EXT)
    if cfg.exists():
        try:
            fonts = json.loads(cfg.read_text(encoding='utf-8'))
            for f in fonts:
                f['url'] = rel(DIRS['fuentes'] / f['archivo'])
            return fonts, [rel(p) for p in files]
        except Exception as e:
            print('fuentes.json no válido:', e)
    fonts = []
    for p in files:  # sin fuentes.json: una familia por archivo
        fonts.append({'familia': p.stem, 'archivo': p.name, 'peso': 400, 'estilo': 'normal', 'url': rel(p)})
    return fonts, [rel(p) for p in files]


# ---------- v0.29: fuentes libres por defecto, y la oficial si está instalada ----------
# El programa se reparte solo con fuentes libres. Las cartas siguen pidiendo «Arno» o «Bolton»: si la oficial está en fuentes/ o
# instalada en este ordenador se usa esa; si no, su sustituta, ajustada para que ocupe lo mismo. El navegador recibe las dos igual
# (dentro de la página), así que la pantalla, los PNG y el CMYK llevan siempre la misma fuente.
# caras: (nombre PostScript, peso, estilo) de la oficial · sustituta: (archivo de fuentes/, peso, estilo, tamaño % para igualar el ancho)
OFICIALES = {
    'Arno': {'uso': 'Textos de la carta', 'oficial': 'Arno Pro', 'licencia': 'comercial, de Adobe', 'libre': 'Crimson Pro', 'licencia_libre': 'libre, SIL OFL',
             'caras': [('ArnoPro-Regular', 400, 'normal'), ('ArnoPro-Italic', 400, 'italic'), ('ArnoPro-Smbd', 600, 'normal'),
                       ('ArnoPro-Bold', 700, 'normal'), ('ArnoPro-BoldItalic', 700, 'italic')],
             'minimo': {(400, 'normal'), (400, 'italic'), (700, 'normal'), (700, 'italic')},
             'sustituta': [('CrimsonPro-Regular.ttf', 400, 'normal', 93.4), ('CrimsonPro-Italic.ttf', 400, 'italic', 95.6), ('CrimsonPro-SemiBold.ttf', 600, 'normal', 94.2),
                           ('CrimsonPro-Bold.ttf', 700, 'normal', 94.1), ('CrimsonPro-BoldItalic.ttf', 700, 'italic', 93.2)],
             'medidas': (0.678, 0.322)},
    # v0.30: copyright y números de la línea inferior; 'sigue' = la elección hecha para Arno vale también para esta
    'Arno Caption': {'uso': 'Línea inferior (copyright y números)', 'oficial': 'Arno Pro Bold Caption', 'licencia': 'comercial, de Adobe', 'libre': 'Crimson Pro Bold', 'licencia_libre': 'libre, SIL OFL',
                     'caras': [('ArnoPro-BoldCaption', 700, 'normal')], 'minimo': {(700, 'normal')}, 'sigue': 'Arno',
                     'sustituta': [('CrimsonPro-Bold.ttf', 700, 'normal', 100.7)], 'medidas': (0.669, 0.331)},
    'Bolton': {'uso': 'Cifras (coste, combate, vida…)', 'oficial': 'Bolton', 'licencia': '© P. J. Lloyd 1995, sin licencia conocida', 'libre': 'Cifras de AH LCG', 'licencia_libre': 'fuente de iconos de aficionados, sin licencia conocida',
               'caras': [('Bolton', 400, 'normal'), ('BoltonBold', 700, 'normal')], 'minimo': {(400, 'normal')},
               # cifras 0-9 de la fuente de iconos; el resto de signos, o todo si falta esa fuente, con Crimson Pro
               'cifras': 'AH_LCG_v3.ttf', 'sin_cifras': 'Crimson Pro', 'licencia_sin_cifras': 'libre, SIL OFL',
               'sustituta': [('CrimsonPro-SemiBold.ttf', 400, 'normal', 144)], 'medidas': (0.919, 0.216)},
}
_ps_cache = {}  # archivo -> (fecha, nombre PostScript)
_sistema = {}   # nombre PostScript -> archivo de una fuente oficial instalada en el sistema


def datos_fuente(p):
    """Nombre PostScript, familia, peso y estilo que lleva dentro un .ttf/.otf, sin librerías. {} si no se puede leer."""
    try:
        t = p.stat().st_mtime
        if _ps_cache.get(p, (None,))[0] == t:
            return _ps_cache[p][1]
        res, num = {}, lambda b: int.from_bytes(b, 'big')
        with open(p, 'rb') as f:
            cab = f.read(12)
            if cab[:4] in (b'\0\1\0\0', b'OTTO', b'true'):
                dirs = f.read(16 * num(cab[4:6]))
                tabla = {dirs[i:i + 4]: (num(dirs[i + 8:i + 12]), num(dirs[i + 12:i + 16])) for i in range(0, len(dirs), 16)}
                def leer(n):
                    if n not in tabla: return b''
                    f.seek(tabla[n][0]); return f.read(tabla[n][1])
                d, base = leer(b'name'), 0
                nombres = {}
                for j in range(num(d[2:4])):
                    plat, _, _, ident, largo, pos = (num(d[6 + 12 * j + 2 * k:8 + 12 * j + 2 * k]) for k in range(6))
                    base = num(d[4:6]) + pos
                    v = d[base:base + largo].decode('latin-1' if plat == 1 else 'utf-16-be', 'ignore').strip()
                    if v and (plat == 3 or ident not in nombres): nombres[ident] = v
                o = leer(b'OS/2')
                res = {'ps': nombres.get(6, ''), 'familia': nombres.get(1, ''), 'peso': num(o[4:6]) or 400, 'estilo': 'italic' if num(o[62:64]) & 1 else 'normal'}
        _ps_cache[p] = (t, res)
        return res
    except (OSError, ValueError):
        return {}


def nombre_ps(p):
    return datos_fuente(p).get('ps', '')


def archivos_sistema():
    """Archivos .ttf/.otf instalados en el ordenador (Windows, Mac o Linux)."""
    casa, res = Path.home(), []
    if sys.platform == 'win32':
        win = Path(os.environ.get('WINDIR', r'C:\Windows')) / 'Fonts'
        carpetas = [win, Path(os.environ.get('LOCALAPPDATA', casa / 'AppData/Local')) / 'Microsoft/Windows/Fonts']
        try:  # fuentes instaladas como acceso directo: el registro dice dónde están
            import winreg
            for raiz in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
                try:
                    with winreg.OpenKey(raiz, r'SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts') as k:
                        for i in range(winreg.QueryInfoKey(k)[1]):
                            v = winreg.EnumValue(k, i)[1]
                            if isinstance(v, str): res.append(win / v)  # si v es una ruta completa, se queda la ruta
                except OSError:
                    pass
        except ImportError:
            pass
    elif sys.platform == 'darwin':
        carpetas = [casa / 'Library/Fonts', Path('/Library/Fonts'), Path('/System/Library/Fonts')]
    else:
        carpetas = [casa / '.fonts', casa / '.local/share/fonts', Path('/usr/local/share/fonts'), Path('/usr/share/fonts')]
    for c in carpetas:
        try:
            res += sorted(p for p in c.rglob('*') if p.is_file())
        except OSError:
            pass
    return [p for p in dict.fromkeys(res) if p.suffix.lower() in ('.ttf', '.otf')]


def ajustes_fuentes():
    """fuentes/ajustes.json: {"Arno": "libre"} = usar la libre aunque la oficial esté instalada."""
    try:
        d = json.loads((DIRS['fuentes'] / 'ajustes.json').read_text(encoding='utf-8'))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def guardar_ajuste_fuente(familia, modo):
    if familia not in OFICIALES or modo not in ('auto', 'libre'):
        raise ValueError('ajuste de fuente no válido')
    d = ajustes_fuentes()
    d[familia] = modo
    (DIRS['fuentes'] / 'ajustes.json').write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding='utf-8')


def fuentes_en_uso(ver=''):
    """-> (fuentes que carga el programa, qué se usa en lugar de cada fuente oficial)
    ver = 'oficiales' o 'gratuitas': ese juego, sin mirar ni cambiar lo elegido en «Fuentes» (botón del Maquetador)."""
    lista = [f for f in font_list()[0] if (DIRS['fuentes'] / f['archivo']).is_file()]
    if (DIRS['fuentes'] / 'AH_LCG_v3.ttf').is_file():  # si alguien pone esa fuente en fuentes/, se usan sus símbolos en vez de los que trae el programa
        lista = [{**f, 'archivo': 'AH_LCG_v3.ttf', 'url': 'fuentes/AH_LCG_v3.ttf'} if f['familia'] == 'AHIcons' else f for f in lista]
    buscados = {c[0] for o in OFICIALES.values() for c in o['caras']}
    en_carpeta = {nombre_ps(p): p for p in sorted(DIRS['fuentes'].glob('*')) if p.suffix.lower() in ('.ttf', '.otf')}
    global _sistema
    sis = {}
    for p in archivos_sistema():
        n = nombre_ps(p)
        if n in buscados: sis.setdefault(n, p)
    _sistema = sis
    ajustes, info = ajustes_fuentes(), []
    for fam, o in OFICIALES.items():
        propias = [f for f in lista if f['familia'] == fam]  # las que dice fuentes.json
        caras = {(int(f.get('peso') or 400), f.get('estilo') or 'normal') for f in propias}
        extra, origen = [], {'la carpeta fuentes/'} if propias else set()
        for ps, peso, estilo in o['caras']:
            if (peso, estilo) in caras: continue
            if ps in en_carpeta:
                p = en_carpeta[ps]; url = rel(p); origen.add('la carpeta fuentes/')
            elif ps in _sistema:
                p = _sistema[ps]; url = 'api/fuente-sistema?ps=' + ps; origen.add('este ordenador')
            else: continue
            caras.add((peso, estilo)); extra.append({'familia': fam, 'archivo': p.name, 'peso': peso, 'estilo': estilo, 'url': url})
        completa = bool(propias) or o['minimo'] <= caras
        modo = ajustes.get(o.get('sigue', fam), 'auto')
        usar = completa and (ver == 'oficiales' if ver else modo != 'libre')
        cifras = o.get('cifras') if (DIRS['fuentes'] / o.get('cifras', '-')).is_file() else None
        libre, lic = (o['libre'], o['licencia_libre']) if cifras or 'cifras' not in o else (o['sin_cifras'], o['licencia_sin_cifras'])
        if usar:
            lista += extra
        else:
            lista = [f for f in lista if f['familia'] != fam]
            asc, desc = o['medidas']
            sust = [{'familia': fam, 'archivo': a, 'peso': p, 'estilo': e, 'url': 'fuentes/' + a, 'ajuste': aj, 'asc': asc, 'desc': desc}
                    for a, p, e, aj in o['sustituta'] if (DIRS['fuentes'] / a).is_file()]
            if cifras:
                sust.append({'familia': fam, 'archivo': cifras, 'peso': 400, 'estilo': 'normal', 'url': 'fuentes/' + cifras, 'cifras': True, 'asc': asc, 'desc': desc})
            lista += sust
            if not sust: libre = ''
        info.append({'familia': fam, 'uso': o['uso'], 'oficial': o['oficial'], 'licencia': o['licencia'], 'libre': libre, 'licencia_libre': lic,
                     'instalada': completa, 'incompleta': bool(caras) and not completa, 'origen': ' y '.join(sorted(origen)), 'usa_oficial': usar, 'modo': modo, 'sigue': o.get('sigue', '')})
    # v0.29: lo que se copie en fuentes/ se carga solo, con la familia que diga el archivo, aunque no esté en fuentes.json
    if (DIRS['fuentes'] / 'fuentes.json').exists():
        ya = {f['archivo'] for f in font_list()[0]}
        hay = {(f['familia'], int(f.get('peso') or 400), f.get('estilo') or 'normal') for f in lista}
        for p in sorted(DIRS['fuentes'].glob('*')):
            if p.suffix.lower() not in FONT_EXT or p.name in ya: continue
            d = datos_fuente(p)
            if d.get('ps') in buscados: continue  # la oficial: ya está tratada arriba
            cara = (d.get('familia') or p.stem, d.get('peso', 400), d.get('estilo', 'normal'))
            if cara in hay or cara[0] in OFICIALES: continue
            hay.add(cara); lista.append({'familia': cara[0], 'archivo': p.name, 'peso': cara[1], 'estilo': cara[2], 'url': rel(p), 'suelta': True})
    return lista, info


def tipografias():
    """v0.21 Tipografías hechas con el editor: fuentes/propias/<nombre>.tipografia.json (+ fuentes/<nombre>.otf)."""
    d = DIRS['fuentes'] / 'propias'
    lista, simbolos = [], []
    if d.is_dir():
        for p in sorted(d.glob('*.tipografia.json')):
            nombre = p.name[:-len('.tipografia.json')]
            lista.append(nombre)
            try:
                T = json.loads(p.read_text(encoding='utf-8'))
                if (DIRS['fuentes'] / (nombre + '.otf')).exists():
                    for g in (T.get('glifos') or {}).values():
                        if g.get('nombre') and g.get('c'):
                            simbolos.append({'nombre': g['nombre'], 'u': g['u'], 'familia': T.get('familia', nombre)})
            except Exception as e:
                print('tipografía no válida:', p.name, e)
    return lista, simbolos


def guardar_tipografia(nombre, datos, antes=''):
    import base64
    nombre = re.sub(r'[^\w\- áéíóúñÁÉÍÓÚÑ]', '_', nombre).strip() or 'MiFuente-Regular'
    d = DIRS['fuentes'] / 'propias'; d.mkdir(exist_ok=True)
    otf = nombre + '.otf'
    (DIRS['fuentes'] / otf).write_bytes(base64.b64decode(datos['otf']))
    (d / (nombre + '.tipografia.json')).write_text(json.dumps(datos['fuente'], ensure_ascii=False), encoding='utf-8')
    viejo = ''
    antes = re.sub(r'[^\w\- áéíóúñÁÉÍÓÚÑ]', '_', antes or '').strip()
    if antes and antes != nombre:  # renombrada (otra familia, peso o estilo): la anterior va a propias/papelera
        pap = d / 'papelera'; pap.mkdir(exist_ok=True)
        for src in (DIRS['fuentes'] / (antes + '.otf'), d / (antes + '.tipografia.json')):
            if src.exists(): src.replace(pap / src.name)
        viejo = antes + '.otf'
    # fuentes.json: si no existe se crea con lo que ya se leía de la carpeta, para no perder ninguna fuente
    cfg = DIRS['fuentes'] / 'fuentes.json'
    fonts, _ = font_list()
    fonts = [{k: v for k, v in f.items() if k != 'url'} for f in fonts if f['archivo'] not in (otf, viejo)]
    fonts.append({'familia': datos.get('familia') or nombre, 'archivo': otf, 'peso': int(datos.get('peso') or 400), 'estilo': datos.get('estilo') or 'normal'})
    cfg.write_text(json.dumps(fonts, ensure_ascii=False, indent=2), encoding='utf-8')
    return 'fuentes/' + otf


# ---------- v0.27: plantillas de carta ----------
# plantillas/oficiales/<tipo>.json · plantillas/mias/<id>.json · plantillas/versiones/<id>/<fecha>.json (lo que había antes de cada guardado)
_pl_lock = threading.Lock()


def _pl_id(s):
    if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,90}', str(s or '')):
        raise ValueError('identificador de plantilla no válido')
    return s


def _pl_archivo(ident, oficial):
    return DIRS['plantillas'] / ('oficiales' if oficial else 'mias') / (ident + '.json')


def plantillas():
    lista = []
    for oficial in (True, False):
        for p in sorted((DIRS['plantillas'] / ('oficiales' if oficial else 'mias')).glob('*.json')):
            try:
                d = json.loads(p.read_text(encoding='utf-8'))
                d['id'], d['oficial'] = p.stem, oficial
                if d.get('tipo') and d.get('plantilla'):
                    lista.append(d)
            except Exception as e:
                print('plantilla no válida:', p.name, e)
    return lista


def _pl_versionar(p, ident, sufijo=''):
    d = DIRS['plantillas'] / 'versiones' / ident
    d.mkdir(parents=True, exist_ok=True)
    base = time.strftime('%Y-%m-%d_%H-%M-%S'); n = 1; dest = d / f'{base}{sufijo}.json'
    while dest.exists():
        n += 1; dest = d / f'{base}_{n}{sufijo}.json'
    dest.write_bytes(p.read_bytes())


def guardar_plantilla(d):
    ident, oficial, pl = _pl_id(d.get('id')), bool(d.get('oficial')), d.get('plantilla') or {}
    if not d.get('tipo') or not isinstance(pl.get('faces'), list) or not pl.get('size'):
        raise ValueError('plantilla incompleta')
    if oficial and not d.get('desbloqueada'):
        raise PermissionError('La plantilla oficial está bloqueada.')
    p = _pl_archivo(ident, oficial)
    if not oficial and _pl_archivo(ident, True).exists():
        raise PermissionError('Ese nombre es el de una plantilla oficial.')
    with _pl_lock:
        if p.exists():
            antes = json.loads(p.read_text(encoding='utf-8'))
            if 'base' in d and antes.get('modificada') != d['base']:
                raise RuntimeError('Esta plantilla se ha guardado desde otra ventana. Cierra esta y ábrela de nuevo para no perder esos cambios.')
            _pl_versionar(p, ident)
        p.parent.mkdir(parents=True, exist_ok=True)
        nueva = {'app': 'arkham-nodos', 'formato': 1, 'id': ident, 'tipo': d['tipo'], 'oficial': oficial,
                 'modificada': time.strftime('%Y-%m-%dT%H:%M:%S') + f'.{time.time_ns() // 1000000 % 1000:03d}', 'plantilla': pl}
        tmp = p.with_suffix('.tmp')
        tmp.write_text(json.dumps(nueva, ensure_ascii=False, indent=1), encoding='utf-8')
        os.replace(tmp, p)
    return nueva


def borrar_plantilla(ident):
    p = _pl_archivo(_pl_id(ident), False)  # las oficiales no se borran
    with _pl_lock:
        if p.exists():
            _pl_versionar(p, ident, '_borrada'); p.unlink()


def versiones_plantilla(ident):
    d = DIRS['plantillas'] / 'versiones' / _pl_id(ident)
    res = []
    for p in sorted(d.glob('*.json'), key=lambda p: p.name, reverse=True) if d.is_dir() else []:
        f = p.stem.split('_')
        res.append({'archivo': p.name, 'fecha': f"{'/'.join(reversed(f[0].split('-')))} {f[1].replace('-', ':')}" if len(f) > 1 else p.stem})
    return res


_prev_lock = threading.Lock()
_prev_locks = {}  # un candado por archivo: varias vistas previas a la vez (una por núcleo)


def preview_for(p):
    """PNG sRGB de un TIFF (CMYK o RGB), guardado en .cache/."""
    key = re.sub(r'[^\w.-]', '_', rel(p)) + f'.{int(p.stat().st_mtime)}.png'
    out = DIRS['.cache'] / key
    if out.exists():
        return out
    with _prev_lock:
        lk = _prev_locks.setdefault(key, threading.Lock())
    with lk:
        if out.exists():
            return out
        cmyk_icc, rgb_icc = icc_paths()
        color = X.Color(str(cmyk_icc) if cmyk_icc else None, None if cmyk_icc else str(DIRS['piezas']))
        lib = X.Library(None, None, color)
        c, a = lib.read_tiff(p)
        h, w = a.shape
        s = min(1.0, 1400 / max(w, h))
        c, a = X.resize(c, a, w * s, h * s)
        img = X.cmyk_to_rgba(c, a, color)
        (DIRS['.cache'] / (key + '.json')).write_text(json.dumps({'w': w, 'h': h}))
        tmp = out.with_name(out.name + f'.{threading.get_ident()}.tmp')
        img.save(tmp, 'PNG')
        os.replace(tmp, out)  # el PNG aparece entero de una vez
    return out


def pieces():
    res = []
    for p in sorted(DIRS['piezas'].rglob('*')):
        if p.suffix.lower() not in IMG_EXT or any(part.startswith('.') or part.lower() == 'old' for part in p.relative_to(ROOT).parts):  # carpetas OLD: se ignoran
            continue
        sub = p.relative_to(DIRS['piezas']).parts
        st = p.stat()
        res.append({'nombre': p.stem, 'archivo': rel(p), 'tipo': p.suffix.lower().lstrip('.'), 'carpeta': sub[0] if len(sub) > 1 else '',
                    'firma': f'{int(st.st_mtime)}-{st.st_size}',  # v0.50 para saber si la imagen ha cambiado desde la última exportación
                    'previa': ('api/previa?f=' + urllib.parse.quote(rel(p))) if p.suffix.lower() in ('.tif', '.tiff') else urllib.parse.quote(rel(p))})
    return res


def nombre_proyecto(nombre):
    name = re.sub(r'[^\w\- áéíóúñÁÉÍÓÚÑ.()]', '_', nombre).strip() or 'proyecto'
    return name if name.endswith('.json') else name + '.arkham.json'


def es_investigadores(p):
    """¿Es un proyecto del Creador de investigadores? Lo dice al principio del archivo («prog»)."""
    try:
        with open(p, 'rb') as f:
            return b'"prog":"investigadores"' in f.read(400).replace(b' ', b'')
    except OSError:
        return False


def lista_proyectos(d):
    ps = sorted(d.glob('*.json'), key=lambda p: -p.stat().st_mtime) if d.is_dir() else []
    return {'ok': True, 'proyectos': [p.name for p in ps], 'investigadores': [p.name for p in ps if es_investigadores(p)]}


def fecha_ms(p):
    return p.stat().st_mtime_ns // 1_000_000


def mismo_proyecto(p, datos):
    """¿El archivo dice lo mismo que lo que llega, sin contar el zoom de la pantalla?"""
    try:
        a, b = json.loads(p.read_text(encoding='utf-8')), json.loads(datos.decode('utf-8'))
        return {**a, 'view': 0} == {**b, 'view': 0}
    except (ValueError, TypeError):
        return False


# ---------- v0.65: copia completa (proyecto + imágenes + fuentes + plantillas en un .zip) ----------
# Dentro: copia.json (qué es y de cuándo), proyecto.arkham.json y las carpetas de abajo, con las mismas rutas que aquí.
RESP_EXT = {'piezas': IMG_EXT, 'fuentes': FONT_EXT | {'.json', '.txt'}, 'plantillas': {'.json'}, 'perfiles': {'.icc', '.icm'}, 'listas': {'.txt'}}
_resp_lock = threading.Lock()


def crear_respaldo(datos):
    proyecto = datos.get('proyecto')
    if not isinstance(proyecto, dict) or not isinstance(proyecto.get('nodes'), list):
        raise ValueError('No ha llegado el proyecto.')
    todas = {p['archivo'] for p in pieces()}
    pedidas = todas if datos.get('todas') else set(datos.get('piezas') or [])
    dentro = {a: ROOT / a for a in sorted(pedidas & todas)}
    n_img = len(dentro)
    for p in sorted(DIRS['fuentes'].rglob('*')):
        if p.is_file() and p.suffix.lower() in RESP_EXT['fuentes'] and 'papelera' not in p.relative_to(DIRS['fuentes']).parts:
            dentro[rel(p)] = p
    for f in fuentes_en_uso()[0]:  # la oficial que está instalada en el ordenador y no en fuentes/
        if f['url'].startswith('api/fuente-sistema'):
            dentro.setdefault('fuentes/' + f['archivo'], _sistema[f['url'].split('ps=')[1]])
    n_fuentes = sum(Path(a).suffix.lower() in FONT_EXT for a in dentro if a.startswith('fuentes/'))
    for d, patron in ((DIRS['plantillas'] / 'oficiales', '*.json'), (DIRS['plantillas'] / 'mias', '*.json'), (DIRS['perfiles'], '*.ic[cm]'), (ROOT / 'listas', '*.txt')):
        for p in sorted(d.glob(patron)):
            dentro[rel(p)] = p
    hace_falta = sum(p.stat().st_size for p in dentro.values()) + 20_000_000
    if shutil.disk_usage(DIRS['salida']).free < hace_falta:
        raise OSError(f'No hay sitio en el disco: hacen falta {hace_falta // 1_000_000} MB.')
    nombre = datos.get('nombre') or 'proyecto'
    base = re.sub(r'[^\w\- .()]', '_', nombre).strip(' .')[:80] or 'proyecto'
    dest = DIRS['salida'] / f"{base} - copia completa {time.strftime('%Y%m%d-%H%M%S')}.zip"
    tmp = dest.with_suffix('.tmp')
    try:
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
            z.writestr('copia.json', json.dumps({'app': 'arkham-nodos', 'tipo': 'copia-completa', 'formato': 1, 'nombre': nombre, 'fecha': int(time.time() * 1000), 'archivos': len(dentro)}, ensure_ascii=False, indent=1))
            z.writestr('proyecto.arkham.json', json.dumps(proyecto, ensure_ascii=False, separators=(',', ':')))
            z.writestr('LEEME.txt', 'Copia completa de un proyecto de Arkham-Nodos.\r\nPara recuperarla: abre el programa y pulsa "Copia" > "Recuperar una copia completa...".\r\n')
            for a, p in dentro.items():
                z.write(p, a, zipfile.ZIP_DEFLATED if p.suffix.lower() in ('.json', '.svg', '.txt') else zipfile.ZIP_STORED)  # las imágenes ya vienen comprimidas
        with zipfile.ZipFile(tmp) as z:
            mal = z.testzip()
        if mal:
            raise OSError('La copia ha salido dañada (' + mal + '). Repítela.')
        os.replace(tmp, dest)
    finally:
        tmp.unlink(missing_ok=True)
    return {'archivo': dest.name, 'ruta': str(dest), 'bytes': dest.stat().st_size, 'imagenes': n_img, 'fuentes': n_fuentes, 'faltan': sorted(Path(a).stem for a in pedidas - todas)}


def _resp_ruta(nombre):
    """Ruta segura dentro de la carpeta del programa para un archivo del .zip, o None si no es de los que lleva una copia."""
    ps = nombre.split('/')
    if len(ps) < 2 or ps[0] not in RESP_EXT or Path(nombre).suffix.lower() not in RESP_EXT[ps[0]]:
        return None
    if any(not x or x[0] == '.' or x[-1] in '. ' or re.search(r'[\\:*?"<>|\x00-\x1f]', x) for x in ps):
        return None
    p = ROOT.joinpath(*ps)
    return p if (ROOT / ps[0]).resolve() in p.resolve().parents else None


def _igual_que(p, info):
    if p.stat().st_size != info.file_size:
        return False
    c = 0
    with open(p, 'rb') as f:
        while b := f.read(1 << 20):
            c = zlib.crc32(b, c)
    return c == info.CRC


def _resp_plan(z):
    """Qué hacer con cada archivo del .zip: nuevos [(info, destino)] · distintos [(info, destino, el de ahora)] · cuántos son iguales."""
    ahora = {}
    for p in pieces():
        ahora[unicodedata.normalize('NFC', p['nombre']).lower()] = ROOT / p['archivo']
    nuevos, distintos, iguales = [], [], 0
    for i in z.infolist():
        d = _resp_ruta(i.filename)
        if i.is_dir() or d is None:
            continue
        carpeta = i.filename.split('/')[0]
        hay = d if d.is_file() else None
        if not hay and carpeta == 'piezas':  # la misma pieza, en otra subcarpeta: el programa las busca por su nombre
            hay = ahora.get(unicodedata.normalize('NFC', d.stem).lower())
        if not hay:
            nuevos.append((i, d))
        elif _igual_que(hay, i):
            iguales += 1
        elif carpeta == 'piezas' or carpeta == 'fuentes' and d.name not in ('fuentes.json', 'ajustes.json') and d.suffix.lower() != '.txt':
            distintos.append((i, d, hay))
        # plantillas, ajustes y listas que ya existen no se tocan: el proyecto lleva dentro su copia de las plantillas
    return nuevos, distintos, iguales


def _resp_datos(z):
    try:
        c, o = json.loads(z.read('copia.json')), json.loads(z.read('proyecto.arkham.json'))
    except (KeyError, ValueError):
        raise ValueError('No es una copia completa: tiene que ser un .zip hecho con el botón «🗄 Copia».')
    if not isinstance(c, dict) or c.get('tipo') != 'copia-completa' or not isinstance(o, dict) or not isinstance(o.get('nodes'), list):
        raise ValueError('No es una copia completa: tiene que ser un .zip hecho con el botón «🗄 Copia».')
    nombre = str(o.get('nombre') or c.get('nombre') or 'proyecto recuperado').strip()
    o['nombre'] = nombre
    datos = lambda: json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    p, n = DIRS['proyectos'] / nombre_proyecto(nombre), 1
    renombra = p.is_file() and not mismo_proyecto(p, datos())
    while p.is_file() and not mismo_proyecto(p, datos()):  # nunca encima de otro proyecto
        o['nombre'] = f"{nombre} (recuperado {time.strftime('%d-%m-%Y')}{'' if n == 1 else f' {n}'})"
        p, n = DIRS['proyectos'] / nombre_proyecto(o['nombre']), n + 1
    return c, o, p, renombra, datos()


def leer_respaldo(ruta, ident):
    try:
        with zipfile.ZipFile(ruta) as z:
            mal = z.testzip()
            if mal:
                raise ValueError('El archivo está dañado (' + mal + ').')
            c, o, p, renombra, _ = _resp_datos(z)
            nuevos, distintos, iguales = _resp_plan(z)
    except (zipfile.BadZipFile, zlib.error, EOFError, NotImplementedError, RuntimeError):
        raise ValueError('El archivo está dañado o no es un .zip.')
    return {'id': ident, 'nombre': o['nombre'] if not renombra else str(c.get('nombre') or o['nombre']), 'fecha': c.get('fecha'), 'investigadores': o.get('prog') == 'investigadores', 'iguales': iguales,
            'nuevos': [i.filename for i, _ in nuevos], 'distintos': [d.name for _, d, _ in distintos], 'destino': p.name, 'renombra': renombra}


def recuperar_respaldo(ident, cambiar):
    if not re.fullmatch(r'[0-9a-f]{16}', str(ident or '')):
        raise ValueError('copia no válida')
    ruta = DIRS['.cache'] / f'respaldo-{ident}.zip'
    if not ruta.is_file():
        raise ValueError('Vuelve a elegir el archivo de la copia.')
    aparte = DIRS['salida'] / ('antes-de-recuperar-' + time.strftime('%Y%m%d-%H%M%S'))

    def pon(z, info, d):
        d.parent.mkdir(parents=True, exist_ok=True)
        tmp = d.with_name(d.name + '.tmp')
        try:
            with z.open(info) as a, open(tmp, 'wb') as b:
                shutil.copyfileobj(a, b, 1 << 20)
            os.replace(tmp, d)
        finally:
            tmp.unlink(missing_ok=True)

    with _resp_lock, zipfile.ZipFile(ruta) as z:
        _, _, p, _, datos = _resp_datos(z)
        nuevos, distintos, _ = _resp_plan(z)
        if shutil.disk_usage(ROOT).free < 2 * sum(x[0].file_size for x in nuevos + distintos) + 20_000_000:
            raise OSError('No hay sitio en el disco para recuperar la copia.')
        cfg = DIRS['fuentes'] / 'fuentes.json'
        habia_cfg = cfg.is_file()
        for i, d in nuevos:
            pon(z, i, d)
        if cambiar:
            for i, d, hay in distintos:
                g = aparte / hay.relative_to(ROOT)
                g.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(hay, g)  # primero la copia; después se pone la otra
                pon(z, i, d)
                if hay.resolve() != d.resolve() and hay.is_file() and not (d.exists() and os.path.samefile(hay, d)):
                    hay.unlink()  # estaba en otra subcarpeta: ya está guardada aparte
        if habia_cfg and 'fuentes/fuentes.json' in z.namelist():  # las fuentes recuperadas, con la familia que tenían
            try:
                mias, suyas = json.loads(cfg.read_text(encoding='utf-8')), json.loads(z.read('fuentes/fuentes.json'))
                ya = {f.get('archivo') for f in mias}
                mas = [f for f in suyas if isinstance(f, dict) and f.get('familia') and f.get('archivo') not in ya and _resp_ruta('fuentes/' + str(f.get('archivo'))) and (DIRS['fuentes'] / str(f['archivo'])).is_file()]
                if mas:
                    tmp = cfg.with_suffix('.tmp')
                    tmp.write_text(json.dumps(mias + mas, ensure_ascii=False, indent=2), encoding='utf-8')
                    os.replace(tmp, cfg)
            except (ValueError, TypeError, AttributeError) as e:
                print('fuentes.json no válido:', e)
        if not p.is_file():
            tmp = p.with_name(p.name + '.tmp')
            tmp.write_bytes(datos)
            os.replace(tmp, p)
    ruta.unlink(missing_ok=True)
    return {'archivo': p.name, 'nuevos': len(nuevos), 'apartados': str(aparte) if aparte.is_dir() else ''}


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def log_message(self, fmt, *args):
        msg = fmt % args
        if '/api/' in msg and 'favicon' not in msg:
            sys.stderr.write('  ' + msg + '\n')

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send_json(self, obj, code=200):
        b = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code); self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

    def body(self):
        n = int(self.headers.get('Content-Length', 0))
        return self.rfile.read(n)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(u.query)
        try:
            if u.path == '/api/recursos':
                fonts, files = font_list()
                en_uso, oficiales = fuentes_en_uso()
                cmyk, rgb = icc_paths()
                return self.send_json({'ok': True, 'librerias': HAVE_LIBS, 'error_librerias': LIB_ERROR, 'fuentes': fonts, 'archivos_fuentes': files,
                                       'fuentes_en_uso': en_uso, 'oficiales': oficiales,
                                       'piezas': pieces(), 'perfiles': {'cmyk': rel(cmyk) if cmyk else None, 'rgb': rel(rgb) if rgb else None},
                                       'carpeta': str(ROOT), 'montador': hay_montador()})
            if u.path == '/api/fuentes':
                ver = q.get('ver', [''])[0]
                en_uso, oficiales = fuentes_en_uso(ver if ver in ('oficiales', 'gratuitas') else '')
                return self.send_json({'ok': True, 'fuentes_en_uso': en_uso, 'oficiales': oficiales})
            if u.path == '/api/fuente-sistema':  # solo las fuentes oficiales de la tabla, ningún otro archivo
                p = _sistema.get(q.get('ps', [''])[0])
                if not p:
                    return self.send_json({'ok': False, 'error': 'fuente no instalada'}, 404)
                data = p.read_bytes()
                self.send_response(200); self.send_header('Content-Type', 'font/otf' if p.suffix.lower() == '.otf' else 'font/ttf'); self.send_header('Content-Length', str(len(data)))
                self.end_headers(); self.wfile.write(data); return
            if u.path == '/api/tipografias':
                lista, simbolos = tipografias()
                return self.send_json({'ok': True, 'lista': lista, 'simbolos': simbolos})
            if u.path == '/api/plantillas':
                return self.send_json({'ok': True, 'plantillas': plantillas()})
            if u.path == '/api/plantilla-versiones':
                return self.send_json({'ok': True, 'versiones': versiones_plantilla(q.get('id', [''])[0])})
            if u.path == '/api/previa':
                if not HAVE_LIBS:
                    return self.send_json({'ok': False, 'error': LIB_ERROR}, 500)
                p = safe(q['f'][0])
                out = preview_for(p)
                data = out.read_bytes()
                self.send_response(200); self.send_header('Content-Type', 'image/png'); self.send_header('Content-Length', str(len(data)))
                self.end_headers(); self.wfile.write(data); return
            if u.path == '/api/terminos':
                p = ROOT / 'listas' / 'terminos.txt'
                return self.send_json({'ok': True, 'texto': p.read_text(encoding='utf-8') if p.is_file() else None})
            if u.path == '/api/hola':
                return self.send_json({'ok': True, 'app': 'arkham-nodos', 'carpeta': str(ROOT)})
            if u.path == '/api/vivo':
                VIVO['t'] = time.time()
                return self.send_json({'ok': True})
            if u.path == '/api/ultima-copia':  # la copia (o proyecto) guardado más reciente
                cs = [p for p in list((DIRS['proyectos'] / 'copias').glob('*.json')) + list(DIRS['proyectos'].glob('*.json')) if p.is_file() and es_investigadores(p) == bool(q.get('investigadores'))]
                if not cs:
                    return self.send_json({'ok': False})
                p = max(cs, key=lambda p: p.stat().st_mtime)
                return self.send_json({'ok': True, 'archivo': rel(p), 'nombre': p.name})
            if u.path == '/api/proyecto-info':  # v0.49 fecha del archivo de un proyecto, por su archivo o por el nombre del proyecto
                name = Path(q['archivo'][0]).name if q.get('archivo') else nombre_proyecto(q.get('nombre', [''])[0])
                p = DIRS['proyectos'] / name
                return self.send_json({'ok': True, 'archivo': name, 'fecha': fecha_ms(p) if p.is_file() else None})
            if u.path == '/api/proyectos' and q.get('copias'):
                return self.send_json(lista_proyectos(DIRS['proyectos'] / 'copias'))
            if u.path == '/api/proyectos':
                return self.send_json(lista_proyectos(DIRS['proyectos']))
            propio = ROOT / 'personal' / u.path.lstrip('/')  # lo personal de esta instalación (ver codigo/personal.js)
            if u.path == '/app/arkham-nodos.js' and (ROOT / 'personal' / 'personal.js').is_file():
                data = (ROOT / 'personal' / 'personal.js').read_bytes() + b'\n' + (ROOT / 'app' / 'arkham-nodos.js').read_bytes()
                self.send_response(200); self.send_header('Content-Type', 'text/javascript; charset=utf-8'); self.send_header('Content-Length', str(len(data)))
                self.end_headers(); self.wfile.write(data); return
            if re.fullmatch(r'/[\w-]+\.html', u.path) and propio.is_file():
                self.path = '/personal' + u.path
            elif u.path in PAGINAS_WEB and not (ROOT / u.path[1:]).is_file():  # la portada y «Cómo funciona» son de la página web: puede que aquí no estén
                self.send_response(302); self.send_header('Location', '/' if 'index' in u.path else 'https://eloiaa-hub.github.io/arkham-nodos' + u.path); self.send_header('Content-Length', '0')
                self.end_headers(); return
            if u.path == '/':
                self.path = '/arkham-nodos.html' + ('?' + u.query if u.query else '')
            return super().do_GET()
        except Exception as e:
            traceback.print_exc()
            return self.send_json({'ok': False, 'error': str(e)}, 500)

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(u.query)
        try:
            if u.path == '/api/proyecto':
                name = nombre_proyecto(q.get('nombre', ['proyecto'])[0]); datos = self.body()
                p = DIRS['proyectos'] / name; tmp = p.with_name(name + '.tmp')
                # v0.49 «de» y «fecha»: el archivo del que sale lo que se guarda. Si el de la carpeta es otro o ha cambiado, no se toca y se pregunta
                if 'fecha' in q and p.is_file() and (q.get('de', [''])[0] != name or q['fecha'][0] != str(fecha_ms(p))) and not mismo_proyecto(p, datos):
                    if not q.get('encima'):
                        return self.send_json({'ok': False, 'conflicto': True, 'archivo': name, 'fecha': fecha_ms(p)})
                    d = DIRS['proyectos'] / 'copias'; d.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(p, d / f"{re.sub(r'[.]arkham[.]json$|[.]json$', '', name)}-{time.strftime('%Y%m%d-%H%M%S')}.arkham.json")
                tmp.write_bytes(datos); os.replace(tmp, p)  # si algo falla a medias, el archivo anterior queda entero
                return self.send_json({'ok': True, 'archivo': 'proyectos/' + name, 'fecha': fecha_ms(p)})
            if u.path == '/api/respaldo':  # v0.65 copia completa → salida/<nombre> - copia completa <fecha>.zip
                return self.send_json({'ok': True, **crear_respaldo(json.loads(self.body().decode('utf-8')))})
            if u.path == '/api/respaldo-leer':  # llega el .zip: se guarda en .cache/ y se dice qué trae, sin cambiar nada
                for p in DIRS['.cache'].glob('respaldo-*.zip'):
                    p.unlink(missing_ok=True)
                ident, falta = secrets.token_hex(8), int(self.headers.get('Content-Length', 0))
                ruta = DIRS['.cache'] / f'respaldo-{ident}.zip'
                with open(ruta, 'wb') as f:
                    while falta > 0 and (b := self.rfile.read(min(falta, 1 << 20))):
                        f.write(b); falta -= len(b)
                try:
                    return self.send_json({'ok': True, **leer_respaldo(ruta, ident)})
                except ValueError as e:
                    ruta.unlink(missing_ok=True)
                    return self.send_json({'ok': False, 'error': str(e)})
            if u.path == '/api/respaldo-recuperar':
                datos = json.loads(self.body().decode('utf-8'))
                return self.send_json({'ok': True, **recuperar_respaldo(datos.get('id'), bool(datos.get('cambiar')))})
            if u.path == '/api/abrir-salida':
                if sys.platform == 'win32':
                    os.startfile(DIRS['salida'])
                else:
                    subprocess.Popen(['open' if sys.platform == 'darwin' else 'xdg-open', str(DIRS['salida'])])
                return self.send_json({'ok': True})
            if u.path == '/api/montador':  # v0.94 abre el Montador A4 en su ventana; si ya está abierto, la trae delante
                if not hay_montador():
                    return self.send_json({'ok': False, 'error': 'No encuentro el Montador A4 en la carpeta del programa.'})
                py = Path(sys.executable).with_name('pythonw.exe')  # sin pantalla negra
                subprocess.Popen([str(py) if py.is_file() else sys.executable, str(MONTADOR[0]), '--montador'], cwd=ROOT)
                return self.send_json({'ok': True})
            if u.path == '/api/fuente-modo':
                datos = json.loads(self.body().decode('utf-8'))
                guardar_ajuste_fuente(datos.get('familia'), datos.get('modo'))
                return self.send_json({'ok': True})
            if u.path == '/api/tipografia':
                datos = json.loads(self.body().decode('utf-8'))
                arch = guardar_tipografia(q.get('nombre', [''])[0], datos, q.get('antes', [''])[0])
                return self.send_json({'ok': True, 'archivo': arch})
            if u.path in ('/api/plantilla', '/api/plantilla-borrar'):
                datos = json.loads(self.body().decode('utf-8'))
                if u.path.endswith('borrar'):
                    borrar_plantilla(datos.get('id')); return self.send_json({'ok': True})
                return self.send_json({'ok': True, 'plantilla': guardar_plantilla(datos)})
            if u.path == '/api/copia':
                # copia de seguridad automática: proyectos/copias/<nombre>-AAAAMMDD-HHMMSS.arkham.json (30 últimas)
                base = re.sub(r'[^\w\- áéíóúñÁÉÍÓÚÑ.()]', '_', q.get('nombre', ['proyecto'])[0]).strip() or 'proyecto'
                base = re.sub(r'\.arkham\.json$|\.json$', '', base)
                d = DIRS['proyectos'] / 'copias'; d.mkdir(parents=True, exist_ok=True)
                name = f"{base}-{time.strftime('%Y%m%d-%H%M%S')}.arkham.json"
                (d / name).write_bytes(self.body())
                viejas = sorted(d.glob(base + '-????????-??????.arkham.json'), key=lambda p: p.name)
                for p in viejas[:-30]:
                    try: p.unlink()
                    except OSError: pass
                return self.send_json({'ok': True, 'archivo': 'proyectos/copias/' + name})
            if u.path == '/api/terminos':  # v0.32 lista de términos de «Revisar → Textos de juego»
                d = ROOT / 'listas'; d.mkdir(exist_ok=True)
                p, tmp = d / 'terminos.txt', d / 'terminos.tmp'
                tmp.write_bytes(self.body()); os.replace(tmp, p)
                return self.send_json({'ok': True, 'archivo': rel(p)})
            if u.path == '/api/control':  # v0.32 control antes de imprenta: mide el paquete, no escribe nada
                if not HAVE_LIBS:
                    return self.send_json({'ok': False, 'error': LIB_ERROR}, 500)
                cmyk, rgb = icc_paths()
                with redirect_stdout(io.StringIO()):
                    r = X.control(io.BytesIO(self.body()), str(DIRS['piezas']), str(cmyk) if cmyk else None, str(rgb) if rgb else None,
                                  entero(q, 'tinta', 300, 100, 400), entero(q, 'ppp', 250, 50, 1200))
                return self.send_json({'ok': True, **r})
            if u.path == '/api/prueba':  # v0.38 prueba RGB: sin «archivo» crea la carpeta; con él, guarda ese archivo dentro
                limpio = lambda k: re.sub(r'[^\w\-. ]', '_', q.get(k, [''])[0]).strip(' .')
                if 'archivo' not in q:
                    base = '-'.join(x for x in ('prueba-RGB', time.strftime('%Y%m%d-%H%M%S'), limpio('nombre')[:40]) if x)
                    (DIRS['salida'] / base).mkdir(parents=True, exist_ok=True)
                    return self.send_json({'ok': True, 'carpeta': base, 'ruta': str(DIRS['salida'] / base)})
                d, arch = DIRS['salida'] / limpio('carpeta'), limpio('archivo')
                if not d.name.startswith('prueba-RGB-') or not d.is_dir() or not arch.lower().endswith(('.png', '.pdf')):
                    return self.send_json({'ok': False, 'error': 'carpeta o archivo no válidos'}, 400)
                (d / arch).write_bytes(self.body())
                return self.send_json({'ok': True})
            if u.path == '/api/tts':  # v0.50 Tabletop Simulator: sin «archivo» crea la carpeta; con él, guarda dentro; con «fin», copia el escenario al juego
                limpio = lambda k: re.sub(r'[^\w\-. ]', '_', q.get(k, [''])[0]).strip(' .')
                if 'carpeta' not in q:
                    d = DIRS['salida'] / '-'.join(x for x in ('tts', time.strftime('%Y%m%d-%H%M%S'), limpio('nombre')[:40]) if x)
                    d.mkdir(parents=True, exist_ok=True)
                    return self.send_json({'ok': True, 'carpeta': d.name, 'ruta': str(d), 'url': ('file:///' if os.name == 'nt' else 'file://') + str(d.resolve()) + os.sep,  # como los escribe el propio juego
                                            'juego': str(carpeta_tts() or '')})
                d, arch = DIRS['salida'] / limpio('carpeta'), limpio('archivo')
                if not d.name.startswith('tts-') or not d.is_dir():
                    return self.send_json({'ok': False, 'error': 'carpeta no válida'}, 400)
                if q.get('fin'):
                    juego = carpeta_tts()
                    if not juego:
                        return self.send_json({'ok': True, 'juego': ''})
                    hechos = [p for p in sorted(d.iterdir()) if p.suffix == '.json' or p.with_suffix('.json').is_file()]
                    juego.mkdir(exist_ok=True)
                    for p in hechos:
                        shutil.copyfile(p, juego / p.name)
                    return self.send_json({'ok': True, 'juego': str(juego), 'archivos': [p.name for p in hechos]})
                if not arch.lower().endswith(('.jpg', '.png', '.json')):
                    return self.send_json({'ok': False, 'error': 'archivo no válido'}, 400)
                (d / arch).write_bytes(self.body())
                return self.send_json({'ok': True})
            if u.path == '/api/exportar':
                if not HAVE_LIBS:
                    return self.send_json({'ok': False, 'error': LIB_ERROR}, 500)
                stamp = time.strftime('%Y%m%d-%H%M%S')
                sufijo = re.sub(r'[^\w\- ]', '', q.get('nombre', [''])[0]).strip()[:40]  # p. ej. el nombre de la colección exportada
                out = DIRS['salida'] / (stamp + ('-' + sufijo if sufijo else ''))
                out.mkdir(parents=True)
                pk = out / 'paquete-impresion.zip'
                pk.write_bytes(self.body())
                cmyk, rgb = icc_paths()
                args = type('A', (), dict(paquete=str(pk), tiff=str(DIRS['piezas']), salida=str(out), icc=str(cmyk) if cmyk else None,
                                          rgb_icc=str(rgb) if rgb else None, pdf=q.get('pdf', ['1'])[0] == '1', sin_tiff=q.get('tiff', ['1'])[0] == '0',
                                          no_negro_k=False, sin_sobreimpresion=False, tinta=entero(q, 'tinta', 0, 0, 400), bajar_tinta=q.get('bajar', ['0'])[0] == '1'))()
                buf = io.StringIO()
                with redirect_stdout(buf):
                    X.cmd_export(args)
                if q.get('guardar_paquete', ['0'])[0] != '1':
                    pk.unlink()
                return self.send_json({'ok': True, 'log': buf.getvalue(), 'carpeta': str(out), 'nombre': out.name, 'bajada': bool(args.bajar_tinta)})
            return self.send_json({'ok': False, 'error': 'ruta desconocida'}, 404)
        except Exception as e:
            traceback.print_exc()
            return self.send_json({'ok': False, 'error': str(e), 'log': traceback.format_exc()}, 500)


def buscar_navegador():
    """Chrome o Edge (para abrir el programa en su propia ventana, sin barra de direcciones)."""
    cands = []
    for base in (os.environ.get('PROGRAMFILES'), os.environ.get('PROGRAMFILES(X86)'), os.environ.get('LOCALAPPDATA')):
        if base:
            cands += [Path(base) / 'Google/Chrome/Application/chrome.exe', Path(base) / 'Microsoft/Edge/Application/msedge.exe']
    for c in cands:
        if c.is_file():
            return str(c)
    return None


def abrir_ventana(url, nombre='ventana'):
    """Abre el maquetador en una ventana de aplicación con su propio perfil. Devuelve el proceso (o None)."""
    nav = buscar_navegador()
    if not nav:
        webbrowser.open(url); return None
    perfil = ROOT / '.cache' / nombre  # dentro de la carpeta del programa: viaja con ella (otro disco, USB…)
    perfil.mkdir(parents=True, exist_ok=True)
    return subprocess.Popen([nav, f'--app={url}', f'--user-data-dir={perfil}', '--start-maximized', '--no-first-run',
                             '--no-default-browser-check', '--disable-background-mode', '--disable-features=msEdgeStartupBoost'])


def ya_abierto(port):
    """¿Hay ya un Arkham-Nodos de esta misma carpeta escuchando en ese puerto?"""
    try:
        import urllib.request
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/hola', timeout=1.5) as r:
            d = json.loads(r.read().decode('utf-8'))
        return d.get('app') == 'arkham-nodos' and Path(d.get('carpeta', '')) == ROOT
    except Exception:
        return False


def main():
    port = int(os.environ.get('ARKHAM_PUERTO', '8765'))
    # Arkham-Nodos.exe: sin consola y en su propia ventana; al cerrarla se cierra el programa.
    modo_app = getattr(sys, 'frozen', False) and '--navegador' not in sys.argv and '--sin-navegador' not in sys.argv
    maq = '--maquetador' in sys.argv
    pagina, programa = ('maquetador.html', 'Maquetador de cartas') if maq else ('', 'Creador de escenarios')
    if '--investigadores' in sys.argv:
        pagina, programa = 'investigadores.html', 'Creador de investigadores'
    if '--sin-navegador' not in sys.argv and ya_abierto(port):  # el otro programa (o este) ya está abierto: se usa el mismo servidor
        url = f'http://127.0.0.1:{port}/{pagina}'
        if modo_app:
            abrir_ventana(url + '?app=1')
        else:
            webbrowser.open(url)
            print(f'{programa} abierto en {url}\nUsa la ventana negra que ya tenías abierta: no la cierres mientras trabajes.')
        return
    for p in range(port, port + 20):
        try:
            srv = ThreadingHTTPServer(('127.0.0.1', p), H); break
        except OSError:
            continue
    url = f'http://127.0.0.1:{srv.server_address[1]}/'
    print(f'{programa} en {url}{pagina}\nCarpeta: {ROOT}')
    if not HAVE_LIBS:
        print('\nAVISO:', LIB_ERROR, '\nEl programa funciona, pero sin vistas previas de TIFF ni exportación CMYK.\n')
    if modo_app:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        proc = abrir_ventana(url + pagina + '?app=1')
        # Se cierra cuando se cierra la ventana (fin del proceso del navegador) o, por si el navegador
        # sigue vivo en segundo plano, cuando la ventana deja de avisar durante 3 minutos.
        while True:
            time.sleep(2)
            if proc is not None and proc.poll() is not None:
                time.sleep(3)  # da tiempo a la última copia de seguridad
                break
            if VIVO['t'] and time.time() - VIVO['t'] > 180:
                break
        srv.shutdown()
        return
    print('Deja esta ventana abierta mientras trabajas. Ctrl+C para cerrar.')
    if '--sin-navegador' not in sys.argv:
        threading.Timer(0.8, lambda: webbrowser.open(url + pagina)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
