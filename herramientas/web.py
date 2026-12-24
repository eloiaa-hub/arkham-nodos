#!/usr/bin/env python3
"""
Hace la carpeta web/, que es lo que lee el programa cuando se usa desde la página web: los marcos y piezas TIFF pasados a WEBP en sRGB,
y web/recursos.json con la lista de piezas, las fuentes y las plantillas oficiales.
Hay que repetirlo cada vez que se cambie algo en piezas/, fuentes/ o plantillas/oficiales/. Necesita las librerías de requirements.txt.

  python herramientas/web.py
"""
import contextlib, hashlib, io, json, sys, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
import iniciar  # noqa: E402
from PIL import Image  # noqa: E402


def main():
    destino = RAIZ / 'web' / 'piezas'
    destino.mkdir(parents=True, exist_ok=True)
    piezas = iniciar.pieces()
    nombres = [p['nombre'] for p in piezas]
    repes = {n for n in nombres if nombres.count(n) > 1}
    if repes:
        raise SystemExit('Hay piezas con el mismo nombre: ' + ', '.join(sorted(repes)))

    def pasa(p):
        orig = RAIZ / p['archivo']
        p['firma'] = f'{hashlib.sha1(orig.read_bytes()).hexdigest()[:10]}-{orig.stat().st_size}'
        if p['tipo'] in ('tif', 'tiff'):
            f = destino / (p['nombre'] + '.webp')
            with Image.open(iniciar.preview_for(orig)) as im:
                im.save(f, 'WEBP', quality=90, alpha_quality=95, method=4)
            p['previa'] = 'web/piezas/' + urllib.parse.quote(f.name)
            return f.name
    with contextlib.redirect_stdout(io.StringIO()), ThreadPoolExecutor(4) as e:  # el aviso del perfil sale una vez por pieza
        hechas = set(filter(None, e.map(pasa, piezas)))
    for f in destino.glob('*.webp'):  # las de piezas que ya no están
        if f.name not in hechas:
            f.unlink()
    en_uso, oficiales = iniciar.fuentes_en_uso('gratuitas')
    if any(f['url'].startswith('api/') for f in en_uso):
        raise SystemExit('Hay fuentes de este ordenador en la lista: no se pueden publicar.')
    for o in oficiales:  # la web no mira las fuentes instaladas
        o.update(instalada=False, incompleta=False, origen='', usa_oficial=False, modo='auto')
    lista, simbolos = iniciar.tipografias()
    datos = {'piezas': piezas, 'fuentes': iniciar.font_list()[0], 'fuentes_en_uso': en_uso, 'oficiales': oficiales,
             'tipografias': {'lista': lista, 'simbolos': simbolos}, 'plantillas': [p for p in iniciar.plantillas() if p['oficial']]}
    (RAIZ / 'web' / 'recursos.json').write_text(json.dumps(datos, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f"web/: {len(piezas)} piezas ({len(hechas)} pasadas a WEBP, {sum((destino / n).stat().st_size for n in hechas) / 1e6:.0f} MB), {len(en_uso)} fuentes y {len(datos['plantillas'])} plantillas")


if __name__ == '__main__':
    main()
