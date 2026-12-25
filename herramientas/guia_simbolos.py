#!/usr/bin/env python3
"""
Hace guia-simbolos.html y guia-simbolos-en.html, la página de ayuda con todos los símbolos y formatos del texto, a partir de sus dos plantillas (guia_simbolos*.plantilla.html) y del código del programa.
Hay que repetirlo, después de web.py, si cambian los símbolos, las fuentes o cómo se escribe el texto de las cartas (codigo/core.js).

  python herramientas/guia_simbolos.py
"""
import json, urllib.parse
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FORMATO = {'.ttf': 'truetype', '.otf': 'opentype'}
ICONOS = ['Circulo', 'Cuadrado', 'Triangulo', 'Rombo', 'Cruz', 'T', 'Tilde', 'Luna', 'Igual', 'Corazon', 'Picas', 'Coma', 'Estrella', 'Reloj Arena', 'Trilobites',
          'Craneo', 'Sectario', 'Tablilla', 'Antiguos', 'Herida', 'horror', 'traicion_propio', 'Icono Conjunto',
          *('class_symbol_' + c for c in ('guardian', 'seeker', 'rogue', 'mystic', 'survivor'))]


def lee(f):
    return (RAIZ / f).read_text(encoding='utf-8')


def trozo(f, ini, fin):
    t = lee('codigo/' + f)
    a = t.index('\n' + ini) + 1
    return t[a:t.index(fin, a) + len(fin)]


def fuente(f):
    """La misma regla @font-face que hace el programa, con el archivo de fuentes/."""
    r = f"@font-face{{font-family:'{f['familia']}';src:url('{f['url']}') format('{FORMATO[Path(f['url']).suffix]}');font-weight:{f['peso']};font-style:{f['estilo']};"
    if f.get('ajuste'):
        k = f['ajuste'] / 100
        r += f"size-adjust:{f['ajuste']}%;ascent-override:{f['asc'] / k * 100:.2f}%;descent-override:{f['desc'] / k * 100:.2f}%;line-gap-override:0%;"
    return r + '}'


def main():
    rec = json.loads(lee('web/recursos.json'))
    piezas = {p['nombre']: p.get('previa') or urllib.parse.quote(p['archivo']) for p in rec['piezas']}
    simbolos = {s['nombre']: {'ch': chr(s['u']), 'familia': s['familia']} for s in rec['tipografias']['simbolos']}
    carta = json.loads(lee('plantillas/oficiales/traicion.json'))['plantilla']
    carta['faces'] = carta['faces'][:1]
    carta['faces'][0]['nodes'] = [n for n in carta['faces'][0]['nodes'] if n['name'] not in ('Imagen de fondo', 'Autor', 'Icono de escenario')]
    css = lee('codigo/app.css')
    plantillas = lee('codigo/templates.js')  # hasta PT, e INK2: GLYPHS y lo que core.js necesita para arrancar
    codigo = '\n'.join([plantillas[:plantillas.index('\n', plantillas.index('\nconst PT = ') + 1)], trozo('templates.js', 'const INK2 =', '\n'), lee('codigo/personal.js'), lee('codigo/core.js'), trozo('model.js', 'const HAB_COLOR', '\n'),
                        trozo('model.js', 'const HAB_TRAZO = {', '\n};'), trozo('model.js', 'function habSVG', '\n}'),
                        f'ASSETS={json.dumps({n: piezas[n] for n in ICONOS}, ensure_ascii=False)};'])
    datos = f"const CARTA={json.dumps(carta, ensure_ascii=False)};\nconst SIMBOLOS_TY={json.dumps(simbolos)};\nconst referencias=()=>[],cardTitle=()=>'';"
    partes = {'/*FUENTES*/': '\n'.join(fuente(f) for f in rec['fuentes_en_uso'] if not f.get('suelta')),
              '/*CARD_CSS*/': css[css.index('/* ---------- Render de la carta'):css.index('/* v0.12 selector visual')],
              '/*DATOS*/': datos, '/*CODIGO*/': codigo.replace('</script', '<\\/script')}
    for i in ('', '-en'):  # español e inglés
        h = lee(f'herramientas/guia_simbolos{i}.plantilla.html')
        for k, v in partes.items():
            assert h.count(k) == 1, k
            h = h.replace(k, v)
        (RAIZ / f'guia-simbolos{i}.html').write_text(h, encoding='utf-8', newline='\n')
        print(f'guia-simbolos{i}.html:', len(h) // 1024, 'KB')


if __name__ == '__main__':
    main()
