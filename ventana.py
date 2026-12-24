#!/usr/bin/env python3
"""
Arkham Nodos en su propia ventana (PySide6 / Qt WebEngine).

  python ventana.py                 Creador de escenarios   («Abrir en ventana.bat»)
  python ventana.py --maquetador    Maquetador de cartas    («Maquetador en ventana.bat»)
  python ventana.py --investigadores  Creador de investigadores («Investigadores en ventana.bat»)

Es lo mismo que iniciar.py (mismo servidor local y mismo exportador CMYK), pero dentro de una
ventana de programa: sin navegador, sin barra de direcciones y sin consola.
Al cerrar la ventana se cierra todo.

Necesita PySide6:  python -m pip install PySide6
Uso: doble clic en «Abrir en ventana.bat» (Windows) / «Abrir en ventana.command» (Mac), o:  python ventana.py
"""
import os, re, sys, threading, time
from http.server import ThreadingHTTPServer
from pathlib import Path

try:
    from PySide6.QtCore import QUrl, QTimer, QMarginsF, QSizeF
    from PySide6.QtGui import QIcon, QDesktopServices, QPageLayout, QPageSize
    from PySide6.QtWidgets import QApplication, QMainWindow, QFileDialog, QMessageBox, QPushButton
    from PySide6.QtWebEngineWidgets import QWebEngineView
    from PySide6.QtWebEngineCore import QWebEngineProfile, QWebEnginePage, QWebEngineScript, QWebEngineSettings
except ImportError:
    print('Falta PySide6. Instálalo con:  python -m pip install PySide6')
    sys.exit(1)

import iniciar  # el servidor de siempre (carpetas, vistas previas TIFF, proyectos, exportador CMYK)

ROOT = iniciar.ROOT
# programa: título, icono (.ico en Windows, .png en los demás), página, memoria y puerto
PROGRAMA, ICO, PNG, PAGINA, MEMORIA, MAS_PUERTO = (
    ('Maquetador de cartas', 'Maquetador.ico', 'icono-maquetador.png', 'maquetador.html', 'maquetador', 30) if '--maquetador' in sys.argv else
    ('Creador de investigadores', 'Investigadores.ico', 'icono-investigadores.png', 'investigadores.html', 'investigadores', 60) if '--investigadores' in sys.argv else
    ('Creador de escenarios', 'Arkham-Nodos.ico', 'icono.png', '', '', 0))
# cada programa tiene su puerto, su memoria y su icono: se pueden abrir todos a la vez
PUERTO = int(os.environ.get('ARKHAM_PUERTO_VENTANA', '8775')) + MAS_PUERTO  # fijo: la memoria de la ventana va ligada al puerto


def arrancar_servidor():
    for p in range(PUERTO, PUERTO + 20):
        try:
            srv = ThreadingHTTPServer(('127.0.0.1', p), iniciar.H)
            break
        except OSError:
            continue
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/'


def layout_desde_css(css):
    """Tamaño de página a partir del @page que pone el programa antes de imprimir."""
    mm = lambda v: float(v)
    marg = re.search(r'margin:\s*([\d.]+)mm', css)
    m = mm(marg.group(1)) if marg else 0.0
    s = re.search(r'size:\s*([\d.]+)mm\s+([\d.]+)mm', css)
    if s:
        w, h = mm(s.group(1)), mm(s.group(2))
        return QPageLayout(QPageSize(QSizeF(w, h), QPageSize.Millimeter, 'carta', QPageSize.ExactMatch),
                           QPageLayout.Portrait, QMarginsF(m, m, m, m), QPageLayout.Millimeter)
    ori = QPageLayout.Landscape if 'landscape' in css else QPageLayout.Portrait
    return QPageLayout(QPageSize(QPageSize.A4), ori, QMarginsF(m, m, m, m), QPageLayout.Millimeter)


class Extra(QWebEngineView):
    """Ventana abierta desde el programa. Si es el Maquetador y hay cambios sin guardar, pregunta al cerrar."""
    cerrando = False

    def closeEvent(self, ev):
        if self.cerrando or not self.page():
            return ev.accept()
        ev.ignore()
        si_se_puede_cerrar(self, self.page(), self._cerrar)

    def _cerrar(self):
        self.cerrando = True; self.close()


def si_se_puede_cerrar(ventana, pagina, cerrar):
    def con(sin_guardar):
        if sin_guardar and QMessageBox.question(ventana, 'Cambios sin guardar', 'Hay plantillas con cambios sin guardar. ¿Cerrar y perderlos?',
                                                QMessageBox.Yes | QMessageBox.No, QMessageBox.No) != QMessageBox.Yes:
            return
        cerrar()
    pagina.runJavaScript('!!(window.arkhamSinGuardar && window.arkhamSinGuardar())', 0, con)


class Pagina(QWebEnginePage):
    def __init__(self, perfil, ventana):
        super().__init__(perfil, ventana)
        self.ventana = ventana

    def createWindow(self, tipo):  # window.open (el manual, el otro programa): en otra ventana
        v = Extra(); v.titleChanged.connect(v.setWindowTitle); v.setWindowTitle('Arkham-Nodos'); v.resize(1000, 800)
        v.setPage(QWebEnginePage(self.profile(), v)); v.show()
        self.ventana.extra.append(v)
        return v.page()


class Ventana(QMainWindow):
    def __init__(self, url):
        super().__init__()
        self.extra, self.cerrando = [], False
        self.setWindowTitle(PROGRAMA)
        ico = ROOT / (ICO if sys.platform == 'win32' else 'app/' + PNG)
        if ico.exists():
            self.setWindowIcon(QIcon(str(ico)))
        # memoria propia (proyecto abierto, preferencias) dentro de la carpeta: viaja con ella
        perfil = QWebEngineProfile('arkham-' + (MEMORIA or 'nodos'), self)
        datos = ROOT / '.cache' / ('qt-' + MEMORIA if MEMORIA else 'qt')
        perfil.setPersistentStoragePath(str(datos / 'datos'))
        perfil.setCachePath(str(datos / 'cache'))
        perfil.downloadRequested.connect(self.descarga)
        s = QWebEngineScript(); s.setName('qt'); s.setSourceCode('window.QT_VENTANA = true;')
        s.setInjectionPoint(QWebEngineScript.DocumentCreation); s.setWorldId(QWebEngineScript.MainWorld)
        perfil.scripts().insert(s)
        self.vista = QWebEngineView(self)
        self.pagina = Pagina(perfil, self)
        self.pagina.settings().setAttribute(QWebEngineSettings.LocalStorageEnabled, True)
        self.pagina.printRequested.connect(self.imprimir)
        self.pagina.pdfPrintingFinished.connect(self.pdf_hecho)
        self.vista.setPage(self.pagina)
        self.setCentralWidget(self.vista)
        b = QPushButton('📂 Carpeta salida'); b.setFlat(True); b.clicked.connect(lambda: self.abrir(ROOT / 'salida'))
        self.statusBar().addPermanentWidget(b)
        self.statusBar().showMessage(f'Carpeta: {ROOT}', 6000)
        self.vista.load(QUrl(url + PAGINA + '?app=1'))

    def abrir(self, p):
        p = Path(p); p.mkdir(parents=True, exist_ok=True)
        QDesktopServices.openUrl(QUrl.fromLocalFile(str(p)))

    # Descargas (PNG, Excel, plantillas…): directas a salida/, sin preguntar
    def descarga(self, req):
        d = ROOT / 'salida'; d.mkdir(exist_ok=True)
        nombre = req.suggestedFileName() or 'descarga'
        base, ext = os.path.splitext(nombre); n = 1
        while (d / nombre).exists():
            n += 1; nombre = f'{base} ({n}){ext}'
        req.setDownloadDirectory(str(d)); req.setDownloadFileName(nombre); req.accept()
        req.isFinishedChanged.connect(lambda: self.statusBar().showMessage(f'Guardado: salida/{nombre}', 8000))

    # window.print(): se guarda como PDF (con el tamaño de página que pide el programa)
    def imprimir(self):
        def con_css(css):
            ruta, _ = QFileDialog.getSaveFileName(self, 'Guardar como PDF', str(ROOT / 'salida' / time.strftime('prueba-%Y%m%d-%H%M%S.pdf')), 'PDF (*.pdf)')
            if not ruta:
                return
            if not ruta.lower().endswith('.pdf'):
                ruta += '.pdf'
            self.ultimo_pdf = ruta
            self.statusBar().showMessage('Creando el PDF…')
            self.pagina.printToPdf(ruta, layout_desde_css(css or ''))
        self.pagina.runJavaScript("document.getElementById('pagesize') ? document.getElementById('pagesize').textContent : ''", 0, con_css)

    def pdf_hecho(self, ruta, ok):
        if ok:
            self.statusBar().showMessage(f'PDF guardado: {ruta}', 10000)
            QDesktopServices.openUrl(QUrl.fromLocalFile(ruta))
        else:
            QMessageBox.warning(self, 'PDF', 'No se pudo crear el PDF.')

    # al cerrar: última copia de seguridad y fuera
    def closeEvent(self, ev):
        if self.cerrando:
            for v in self.extra:
                v.close()
            return ev.accept()
        ev.ignore()
        si_se_puede_cerrar(self, self.pagina, self._cerrar)

    def _cerrar(self):
        self.cerrando = True
        self.pagina.runJavaScript("typeof backup === 'function' && backup(true)")
        QTimer.singleShot(1200, self.close)


def main():
    if sys.platform == 'win32':  # icono propio en la barra de tareas
        try:
            import ctypes; ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID('ArkhamNodos.' + (MEMORIA.capitalize() or 'Ventana'))
        except Exception:
            pass
    srv, url = arrancar_servidor()
    app = QApplication(sys.argv)
    app.setApplicationName(PROGRAMA)
    w = Ventana(url); w.showMaximized()
    r = app.exec()
    srv.shutdown()
    sys.exit(r)


if __name__ == '__main__':
    main()
