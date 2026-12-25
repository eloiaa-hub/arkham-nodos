#!/usr/bin/env python3
"""
Hace las imágenes de primera-carta.html (ayuda/primera-*.webp) y de primera-carta-en.html (ayuda/en/): sigue los cinco pasos de la guía
en un navegador vacío, con la ilustración ayuda/patron.jpg, y comprueba que cada paso funciona. Se usa como capturas.py:

  python -m http.server 8791          (en otra ventana)
  python herramientas/primera_carta.py http://127.0.0.1:8791/ [ruta de un Chromium ya instalado] [solo un idioma: es | en]
"""
import io, sys, tempfile, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

AYUDA = Path(__file__).resolve().parent.parent / 'ayuda'
WEB, CHROMIUM = sys.argv[1].rstrip('/') + '/', (sys.argv[2] if len(sys.argv) > 2 else None)
DATOS = {
    'es': {'proyecto': 'Mi primer escenario', 'imagen': 'El patrón sin barco', 'titulo': 'El patrón sin barco', 'combate': '3', 'vida': '3', 'evitar': '2', 'rasgos': 'Humanoide. Sectario.',
           'texto': 'Cazador.\n**Obligado** – Después de que El patrón sin barco te ataque: haz una prueba de [voluntad] (2). Si fallas, pierdes 1 acción.', 'victoria': 'Victoria 1.', 'herida': '1', 'horror': '1', 'ilustrador': 'Tu nombre'},
    'en': {'proyecto': 'My first scenario', 'imagen': 'The Stranded Skipper', 'titulo': 'The Stranded Skipper', 'combate': '3', 'vida': '3', 'evitar': '2', 'rasgos': 'Humanoid. Cultist.',
           'texto': 'Hunter.\n**Forced** – After The Stranded Skipper attacks you: Test [voluntad] (2). If you fail, lose 1 action.', 'victoria': 'Victory 1.', 'herida': '1', 'horror': '1', 'ilustrador': 'Your name'}}
# recuadros rojos numerados encima de lo que hay que pulsar
MARCAS = """l => { document.querySelectorAll('.marcaGuia').forEach(e => e.remove()); l.forEach((r, i) => { const m = document.createElement('div'); m.className = 'marcaGuia';
  m.style.cssText = `position:fixed;z-index:99999;pointer-events:none;border:3px solid #d4271b;border-radius:8px;left:${r.x - 4}px;top:${r.y - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;box-sizing:border-box`;
  m.innerHTML = `<b style="position:absolute;right:-13px;${r.y < 20 ? 'bottom' : 'top'}:-13px;width:26px;height:26px;border-radius:50%;background:#d4271b;color:#fff;font:700 16px/26px system-ui,sans-serif;text-align:center">${i + 1}</b>`; document.body.append(m); }); }"""


def guia(idioma):
    d, salida = DATOS[idioma], AYUDA if idioma == 'es' else AYUDA / idioma
    with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
        nav = p.chromium.launch(executable_path=CHROMIUM)
        g = nav.new_page(viewport={'width': 1360, 'height': 850}, device_scale_factor=2)
        g.set_default_timeout(20000)
        g.on('pageerror', lambda e: sys.exit(f'Error en la página: {e}'))
        caja = lambda k: g.locator('.fgroup .field:visible').filter(has=g.locator('.key', has_text='{' + k + '}')).first
        campo = lambda k: caja(k).locator('input,textarea').first
        selector = lambda: g.locator('.fgroup .field:visible select').first

        def foto(nombre, marcas=(), zona=None):
            g.wait_for_timeout(900)
            g.evaluate(MARCAS, [m.bounding_box() for m in marcas])
            im = Image.open(io.BytesIO(g.screenshot(clip=zona))).convert('RGB')
            g.evaluate(MARCAS, [])
            if im.width > 1900:
                im = im.resize((1900, round(im.height * 1900 / im.width)), Image.LANCZOS)
            im.save(salida / f'primera-{nombre}.webp', quality=84, method=5)
            print(idioma, nombre, im.size)

        # 1. añadir la carta
        g.goto(WEB + 'arkham-nodos.html?' + idioma)
        g.wait_for_function("typeof P !== 'undefined' && P.tipos && Object.keys(ASSETS).length > 200 && !document.querySelector('#carga')?.offsetParent", timeout=60000)
        tab, nueva = g.locator('#gtabs [data-tab=enemigos]'), g.locator('#comps .comp').first
        tab.click()
        nueva.click()
        g.wait_for_timeout(1500)
        foto('1', [tab, nueva, g.locator('.bcard').first], {'x': 0, 'y': 0, 'width': 1360, 'height': 700})
        # 2. escribir
        g.set_viewport_size({'width': 1360, 'height': 1010})
        g.locator('.bcard').first.dblclick()
        for k in ('titulo', 'combate', 'vida', 'evitar', 'rasgos', 'texto', 'victoria', 'herida', 'horror', 'ilustrador'):
            campo(k).fill(d[k])
            campo(k).press('Tab')
        campo('titulo').evaluate('e => e.blur()')
        selector().scroll_into_view_if_needed()
        editor = {'x': 330, 'y': 190, 'width': 1030, 'height': 795}
        foto('2', [caja('titulo'), caja('combate'), caja('texto')], editor)
        # 3. la ilustración
        g.set_viewport_size({'width': 1360, 'height': 850})
        imagen = Path(tmp) / (d['imagen'] + '.jpg')
        imagen.write_bytes((AYUDA / 'patron.jpg').read_bytes())
        with g.expect_file_chooser() as f:
            g.click('#btnLib')
        f.value.set_files(imagen)
        g.wait_for_selector('#modal [data-go]')
        foto('3a', [g.locator('#btnLib'), g.locator('#modal [data-go]')], {'x': 200, 'y': 0, 'width': 1160, 'height': 560})
        g.click('#modal [data-go]')
        g.wait_for_timeout(2500)
        g.set_viewport_size({'width': 1360, 'height': 1010})
        selector().select_option(d['imagen'])
        g.wait_for_timeout(1500)
        foto('3b', [selector()], editor)
        # 4. guardar el archivo
        g.set_viewport_size({'width': 1360, 'height': 850})
        g.fill('#pname', d['proyecto'])
        g.locator('#pname').press('Tab')
        with g.expect_download() as f:
            g.click('#btnRespaldo')
        print(idioma, 'archivo:', f.value.suggested_filename)
        foto('4', [g.locator('#pname'), g.locator('#btnRespaldo')], {'x': 0, 'y': 0, 'width': 1360, 'height': 190})
        # 5. la carta en PNG y la hoja A4
        tab.click()
        g.locator('.bcard').first.click()
        g.wait_for_timeout(1200)
        png = g.locator('#inspector button', has_text='PNG').first
        foto('5', [png, g.locator('#btnPrint')], {'x': 400, 'y': 0, 'width': 960, 'height': 800})
        bajados = []
        g.on('download', bajados.append)
        png.click()
        g.wait_for_timeout(5000)
        for b in bajados:
            print(idioma, 'PNG:', b.suggested_filename)
        im = Image.open(next(b for b in bajados if b.suggested_filename.endswith('-a.png')).path()).convert('RGB')
        im.crop((36, 36, im.width - 36, im.height - 36)).save(salida / 'primera-carta.webp', quality=86, method=5)  # sin la sangre
        g.click('#btnPrint')
        with g.expect_download(timeout=60000) as f:
            g.click('#modal [data-go]')
        print(idioma, 'hoja:', f.value.suggested_filename, [(i.filename, i.file_size // 1024) for i in zipfile.ZipFile(f.value.path()).infolist()])
        nav.close()


with ThreadPoolExecutor(2) as hilos:
    list(hilos.map(guia, [i for i in DATOS if len(sys.argv) < 4 or i == sys.argv[3]]))
