#!/usr/bin/env python3
"""
Trae de GitHub la última versión del código del programa. Solo cambia los archivos de la lista app/version.json: no toca tus proyectos,
piezas, plantillas, fuentes ni la carpeta personal/. Antes guarda en Z-OLD/ los archivos que va a sustituir.

  python actualizar.py            pregunta antes de cambiar nada
  python actualizar.py --si       sin preguntar
"""
import hashlib, json, shutil, sys, time, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
ORIGEN = 'https://raw.githubusercontent.com/eloiaa-hub/arkham-nodos/main/'


def baja(ruta):
    with urllib.request.urlopen(ORIGEN + urllib.request.quote(ruta), timeout=60) as r:
        return r.read()


def sha(datos):
    return hashlib.sha256(datos.replace(b'\r\n', b'\n')).hexdigest()


def main():
    try:
        aqui = json.loads((RAIZ / 'app' / 'version.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        aqui = {'version': '?'}
    try:
        lista = baja('app/version.json')
        nueva = json.loads(lista)
        cambian = []
        for ruta, suma in nueva['archivos'].items():
            f = (RAIZ / ruta).resolve()
            if RAIZ not in f.parents:
                raise ValueError(f'Ruta no válida: {ruta}')
            if not f.is_file() or sha(f.read_bytes()) != suma:
                cambian.append((ruta, f, suma))
        if not cambian:
            return print(f"Ya tienes la última versión ({nueva['version']}).")
        print(f"Versión instalada: {aqui['version']}. En GitHub: {nueva['version']}. Archivos que cambian:")
        print(''.join(f'  {ruta}\n' for ruta, _, _ in cambian))
        if '--si' not in sys.argv and input('¿Actualizar? Cierra antes el programa. (s/n) ').strip().lower() not in ('s', 'si', 'sí', 'y'):
            return print('No se ha cambiado nada.')
        # Primero se baja y se comprueba todo; solo después se cambia algo
        datos = []
        for ruta, f, suma in cambian:
            d = baja(ruta)
            if sha(d) != suma:
                raise ValueError(f'{ruta} no ha llegado bien o GitHub aún lo está publicando. Prueba dentro de unos minutos.')
            datos.append((ruta, f, d))
    except (OSError, ValueError, KeyError) as e:
        raise SystemExit(f'No se ha podido actualizar y no se ha cambiado nada: {e}')
    copia = RAIZ / 'Z-OLD' / f"copia-v{aqui['version'].replace('?', 'anterior')}-{time.strftime('%Y%m%d-%H%M%S')}"
    for ruta, f, _ in datos + [('app/version.json', RAIZ / 'app' / 'version.json', None)]:
        if f.is_file():
            (copia / ruta).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, copia / ruta)
    try:
        for ruta, f, d in datos + [('app/version.json', RAIZ / 'app' / 'version.json', lista)]:
            if f.suffix == '.bat':  # Windows los necesita con sus saltos de línea
                d = d.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')
            f.parent.mkdir(parents=True, exist_ok=True)
            tmp = f.with_name(f.name + '.tmp')
            tmp.write_bytes(d)
            tmp.replace(f)
    except OSError as e:
        raise SystemExit(f'Se ha quedado a medias ({e}). Cierra el programa y vuelve a abrir Actualizar. Los archivos de antes están en {copia}')
    print(f"Actualizado a la versión {nueva['version']}. Los archivos de antes están en {copia.relative_to(RAIZ)}")


if __name__ == '__main__':
    main()
