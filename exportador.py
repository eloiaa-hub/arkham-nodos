#!/usr/bin/env python3
"""
Arkham-Nodos · Exportador

Abre el ZIP que descarga la página web con «⇩ Exportar CMYK» o «🎲 TTS» y saca de él los TIFF y el PDF en CMYK,
la medición de tinta y el escenario de Tabletop Simulator. Usa el mismo motor que la versión descargable (exportar_cmyk.py).

  python exportador.py                       la ventana
  python exportador.py escenario.zip         la ventana, con ese ZIP ya elegido
  python exportador.py escenario.zip --salida CARPETA [--medir]     sin ventana
"""
import argparse, io, json, os, queue, re, shutil, subprocess, sys, tempfile, threading, time, traceback, zipfile
from contextlib import redirect_stdout
from pathlib import Path

if sys.stdout is None: sys.stdout = io.StringIO()  # el .exe no tiene consola
if sys.stderr is None: sys.stderr = io.StringIO()
for _s in (sys.stdout, sys.stderr):  # en Windows, redirigida a un archivo, la salida no admite «✓»
    if hasattr(_s, 'reconfigure'): _s.reconfigure(encoding='utf-8', errors='replace')

import exportar_cmyk as X  # noqa: E402
from tabletop import carpeta_tts  # noqa: E402

NO_VALE = 'Este archivo no es para el exportador. En la página web, pulsa «⇩ Exportar CMYK» o «🎲 TTS» y elige aquí el ZIP que se descarga.'


class Paquete:
    def __init__(self, ruta):
        self.ruta = Path(ruta)
        try:
            with zipfile.ZipFile(self.ruta) as z:
                nombres = z.namelist()
                self.datos = json.loads(z.read('exportar.json'))
                self.caras = sum(len(c['faces']) for c in json.loads(z.read('manifest.json'))['cards']) if 'manifest.json' in nombres else 0
        except (KeyError, ValueError, zipfile.BadZipFile):
            raise ValueError(NO_VALE)
        if self.datos.get('app') != 'arkham-nodos':
            raise ValueError(NO_VALE)
        if self.datos.get('formato', 0) > 1:
            raise ValueError('Este ZIP es de una versión más nueva. Descarga otra vez el exportador desde la página web.')
        self.nombre = self.datos.get('nombre') or self.ruta.stem
        self.tts = any(n.startswith('tts/') and n.endswith('.json') for n in nombres)
        self.tinta = int(self.datos.get('tinta') or 300)

    def _con_piezas(self, hacer):
        """Saca los TIFF a una carpeta temporal, que se borra al acabar."""
        with tempfile.TemporaryDirectory(prefix='arkham-', ignore_cleanup_errors=True) as tmp:
            with zipfile.ZipFile(self.ruta) as z:
                for n in z.namelist():
                    if n.startswith('piezas/') and not n.endswith('/'): z.extract(n, tmp)
            return hacer(str(Path(tmp) / 'piezas'))

    def cmyk(self, salida, tiff=True, pdf=True, tinta=300, bajar=True):
        args = argparse.Namespace(paquete=str(self.ruta), salida=str(salida), icc=None, rgb_icc=None, pdf=pdf, sin_tiff=not tiff,
                                  no_negro_k=False, sin_sobreimpresion=False, tinta=tinta, bajar_tinta=bajar)

        def hacer(piezas):
            args.tiff = piezas
            X.cmd_export(args)
        self._con_piezas(hacer)

    def medir(self, tinta=300, ppp=250):
        r = self._con_piezas(lambda piezas: X.control(str(self.ruta), piezas, limite=tinta, ppp_min=ppp))
        malas = [c for c in r['caras'] if c['tinta']['pasa']]
        print(f"\nTinta: {len(malas)} de {len(r['caras'])} caras pasan del {tinta} %.")
        with zipfile.ZipFile(self.ruta) as z:
            archivo = {c['id']: c['file'] for c in json.loads(z.read('manifest.json'))['cards']}
        for c in malas:
            print(f"   - {archivo[c['id']]}-{c['cara']}: hasta {c['tinta']['max']} %" + (' (solo en el sangrado, que se corta)' if c['tinta']['solo_sangrado'] else ''))
        bajas = {i['nombre']: i['ppp'] for c in r['caras'] for i in c['imagenes'] if i.get('baja')}
        if bajas:
            print(f'\nImágenes con menos de {ppp} ppp, que pueden verse borrosas al imprimir:')
            for n, p in sorted(bajas.items()): print(f'   - {n}: {p} ppp')
        else:
            print(f'\nTodas las imágenes tienen al menos {ppp} ppp.')

    def tabletop(self, salida):
        """Deja las láminas en salida/ y el escenario en el juego. Devuelve la carpeta del juego, o '' si no está instalado."""
        d = (Path(salida) / 'Tabletop Simulator').resolve()
        d.mkdir(parents=True, exist_ok=True)
        url = json.dumps(('file:///' if os.name == 'nt' else 'file://') + str(d) + os.sep, ensure_ascii=False)[1:-1]  # como los escribe el propio juego
        objetos = []
        with zipfile.ZipFile(self.ruta) as z:
            for n in z.namelist():
                nombre = Path(n).name
                if not n.startswith('tts/') or not nombre: continue
                b = z.read(n)
                if nombre.endswith('.json'):
                    b = b.decode('utf-8').replace('@@CARPETA@@', url).encode('utf-8')
                    objetos.append(nombre)
                (d / nombre).write_bytes(b)
        juego = carpeta_tts()
        if juego:
            juego.mkdir(exist_ok=True)
            for n in objetos:
                for f in (d / n, (d / n).with_suffix('.png')):
                    if f.is_file(): shutil.copyfile(f, juego / f.name)
            print('\n✓ Tabletop Simulator: ya está en el juego, en Objects → Saved Objects.')
        else:
            print(f'\n✓ Tabletop Simulator: escenario en {d}\n  No he encontrado el juego en este ordenador. Copia {", ".join(objetos)} y su .png a la carpeta Documentos\\My Games\\Tabletop Simulator\\Saves\\Saved Objects')
        print('  Las láminas se leen de esa carpeta: no la muevas ni la borres. Para jugar con otras personas, súbelas antes desde el juego con Upload → Cloud Manager y guarda otra vez el objeto.')
        return str(juego or '')

    def carpeta(self, donde=None):
        limpio = re.sub(r'[^\w\- ]', '_', self.nombre).strip() or 'escenario'
        return Path(donde or self.ruta.parent) / f"{limpio} {time.strftime('%Y-%m-%d %H.%M.%S')}"


# ---------------------------------------------------------------- ventana
class Cola(io.TextIOBase):
    """Lo que escribe el motor, línea a línea, para enseñarlo en la ventana."""
    def __init__(self, q): self.q = q

    def write(self, s):
        self.q.put(('txt', s))
        return len(s)


def ventana(ruta=None):
    import tkinter as tk
    from tkinter import filedialog, messagebox, ttk
    if os.name == 'nt':
        try:
            import ctypes
            ctypes.windll.shcore.SetProcessDpiAwareness(1)  # que el texto no salga borroso
        except Exception:
            pass
    v = tk.Tk()
    v.title('Arkham-Nodos · Exportador')
    try:
        v.iconbitmap(str(Path(getattr(sys, '_MEIPASS', Path(__file__).parent)) / 'Arkham-Nodos.ico'))
    except Exception:
        pass
    f = ttk.Frame(v, padding=16)
    f.grid(sticky='nsew')
    v.columnconfigure(0, weight=1); v.rowconfigure(0, weight=1); f.columnconfigure(1, weight=1); f.rowconfigure(7, weight=1)
    est, q = {'p': None, 'salida': None, 'ocupado': False}, queue.Queue()
    t_zip, t_donde = tk.StringVar(value='Elige el ZIP que has descargado de la página web.'), tk.StringVar(value='Junto al ZIP')
    tiff, pdf, bajar, tts, tinta = tk.BooleanVar(value=True), tk.BooleanVar(value=True), tk.BooleanVar(value=True), tk.BooleanVar(), tk.StringVar(value='300')

    b_zip = ttk.Button(f, text='Elegir ZIP…', command=lambda: elegir())
    b_zip.grid(row=0, column=0, sticky='w')
    ttk.Label(f, textvariable=t_zip, wraplength=520).grid(row=0, column=1, sticky='w', padx=10)
    b_donde = ttk.Button(f, text='Guardar en…', command=lambda: destino())
    b_donde.grid(row=1, column=0, sticky='w', pady=(8, 0))
    ttk.Label(f, textvariable=t_donde, wraplength=520).grid(row=1, column=1, sticky='w', padx=10, pady=(8, 0))
    ops = ttk.Frame(f)
    ops.grid(row=2, column=0, columnspan=2, sticky='w', pady=12)
    c_tiff = ttk.Checkbutton(ops, text='TIFF en CMYK, uno por cara', variable=tiff)
    c_pdf = ttk.Checkbutton(ops, text='PDF en CMYK con todas las caras', variable=pdf)
    fila = ttk.Frame(ops)
    c_bajar = ttk.Checkbutton(fila, text='Bajar la tinta a', variable=bajar)
    e_tinta = ttk.Spinbox(fila, from_=200, to=400, increment=10, width=5, textvariable=tinta)
    c_bajar.pack(side='left'); e_tinta.pack(side='left', padx=4); ttk.Label(fila, text='% como máximo (pregunta el límite a tu imprenta)').pack(side='left')
    c_tts = ttk.Checkbutton(ops, text='Escenario para Tabletop Simulator', variable=tts)
    for i, w in enumerate((c_tiff, c_pdf, fila, c_tts)): w.grid(row=i, column=0, sticky='w', pady=1)
    bot = ttk.Frame(f)
    bot.grid(row=5, column=0, columnspan=2, sticky='w')
    b_exp = ttk.Button(bot, text='Exportar', command=lambda: lanzar(exportar))
    b_med = ttk.Button(bot, text='Medir la tinta', command=lambda: lanzar(medir))
    b_abre = ttk.Button(bot, text='Abrir la carpeta', command=lambda: abrir(est['salida']))
    for w in (b_exp, b_med, b_abre): w.pack(side='left', padx=(0, 8))
    barra = ttk.Progressbar(f, maximum=1)
    barra.grid(row=6, column=0, columnspan=2, sticky='ew', pady=10)
    caja = ttk.Frame(f)
    caja.grid(row=7, column=0, columnspan=2, sticky='nsew')
    caja.columnconfigure(0, weight=1); caja.rowconfigure(0, weight=1)
    log = tk.Text(caja, height=15, width=92, wrap='word', state='disabled', relief='solid', borderwidth=1, padx=8, pady=6)
    log.grid(row=0, column=0, sticky='nsew')
    sb = ttk.Scrollbar(caja, command=log.yview)
    sb.grid(row=0, column=1, sticky='ns')
    log['yscrollcommand'] = sb.set

    def pinta():
        p, libre = est['p'], not est['ocupado']
        on = lambda w, si: w.state(['!disabled' if si else 'disabled'])
        cmyk = bool(p and p.caras and libre)
        for w in (c_tiff, c_pdf, c_bajar, e_tinta, b_med): on(w, cmyk)
        on(c_tts, bool(p and p.tts and libre)); on(b_exp, bool(p and libre)); on(b_abre, bool(est['salida'] and libre)); on(b_zip, libre); on(b_donde, libre)

    def escribe(s):
        log['state'] = 'normal'; log.insert('end', s); log.see('end'); log['state'] = 'disabled'

    def cargar(r):
        try:
            p = Paquete(r)
        except (ValueError, OSError) as e:
            return messagebox.showerror('No se puede abrir', str(e))
        est.update(p=p, salida=None)
        que = [f'{p.caras} caras en CMYK'] if p.caras else []
        t_zip.set(f"{p.nombre}: {' y '.join(que + (['escenario de Tabletop Simulator'] if p.tts else []))}")
        tts.set(p.tts); tiff.set(bool(p.caras)); pdf.set(bool(p.caras)); tinta.set(str(p.tinta)); bajar.set(bool(p.datos.get('bajar', True)))
        pinta()

    def elegir():
        r = filedialog.askopenfilename(title='ZIP de la página web', filetypes=[('ZIP', '*.zip')], initialdir=str(Path.home() / 'Downloads'))
        if r: cargar(r)

    def destino():
        r = filedialog.askdirectory(title='Dónde guardar')
        if r: est['donde'] = r; t_donde.set(r)

    def limite():
        try:
            n = int(tinta.get())
        except ValueError:
            n = 0
        if not 200 <= n <= 400:
            messagebox.showerror('Tinta', 'La tinta máxima tiene que estar entre 200 y 400 %.')
            return None
        return n

    def lanzar(que):
        n = limite()
        if n is None: return
        tarea = que(n)
        if not tarea: return
        est['ocupado'] = True; est['hechas'] = 0; barra['value'] = 0; pinta()
        log['state'] = 'normal'; log.delete('1.0', 'end'); log['state'] = 'disabled'

        def corre():
            try:
                with redirect_stdout(Cola(q)): tarea()
                q.put(('fin', None))
            except BaseException as e:
                traceback.print_exc()
                q.put(('fin', str(e) or type(e).__name__))
        threading.Thread(target=corre, daemon=True).start()

    def exportar(n):
        p, a, b, c, d = est['p'], tiff.get(), pdf.get(), bajar.get(), tts.get()
        if not (a or b or d):
            messagebox.showinfo('Exportar', 'Marca al menos una opción.')
            return None
        out = p.carpeta(est.get('donde')); est['salida'] = out

        def tarea():
            out.mkdir(parents=True)
            if a or b: p.cmyk(out, a, b, n, c)
            if d: p.tabletop(out)
        return tarea

    def medir(n):
        p = est['p']

        def tarea():
            print('Midiendo la tinta de las cartas…'); p.medir(n)
        return tarea

    def abrir(d):
        if os.name == 'nt': os.startfile(d)
        else: subprocess.Popen(['open' if sys.platform == 'darwin' else 'xdg-open', str(d)])

    def mira():
        try:
            while True:
                k, x = q.get_nowait()
                if k == 'txt':
                    escribe(x); est['hechas'] += x.count('✓'); barra['value'] = min(.97, est['hechas'] / max(1, est['p'].caras + 1))
                else:
                    est['ocupado'] = False; barra['value'] = 0 if x else 1
                    if x:
                        escribe(f'\n⚠ No se ha podido terminar: {x}\n')
                        messagebox.showerror('No se ha podido terminar', x)
                    pinta()
        except queue.Empty:
            pass
        v.after(100, mira)

    pinta()
    mira()
    v.update_idletasks()
    v.minsize(v.winfo_reqwidth(), v.winfo_reqheight())
    if ruta: cargar(ruta)
    return v


def main():
    ap = argparse.ArgumentParser(description='Exporta en CMYK y a Tabletop Simulator el ZIP de la página web de Arkham-Nodos.')
    ap.add_argument('zip', nargs='?')
    ap.add_argument('--salida', help='carpeta donde guardar; con ella no se abre la ventana')
    ap.add_argument('--medir', action='store_true', help='solo medir la tinta')
    a = ap.parse_args()
    if not a.salida and not a.medir:
        return ventana(a.zip).mainloop()
    if not a.zip: ap.error('falta el ZIP')
    p = Paquete(a.zip)
    if a.medir: return p.medir(p.tinta)
    if p.caras: p.cmyk(a.salida, tinta=p.tinta, bajar=bool(p.datos.get('bajar', True)))
    if p.tts: p.tabletop(a.salida)


if __name__ == '__main__':
    main()
