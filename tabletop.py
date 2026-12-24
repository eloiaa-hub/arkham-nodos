"""Dónde guarda Tabletop Simulator sus objetos («Saved Objects»). Lo usan iniciar.py y exportador.py."""
import os, sys
from pathlib import Path


def carpeta_tts():
    """Carpeta «Saved Objects» de Tabletop Simulator, o None si el juego no está en este ordenador."""
    bases = []
    if sys.platform == 'win32':
        try:  # Documentos puede estar en otro disco o en OneDrive
            import winreg
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders') as k:
                bases.append(Path(os.path.expandvars(winreg.QueryValueEx(k, 'Personal')[0])) / 'My Games' / 'Tabletop Simulator')
        except OSError:
            pass
        bases.append(Path.home() / 'Documents' / 'My Games' / 'Tabletop Simulator')
    elif sys.platform == 'darwin':
        bases.append(Path.home() / 'Library' / 'Tabletop Simulator')
    else:
        bases.append(Path.home() / '.local' / 'share' / 'Tabletop Simulator')
    for b in bases:
        if (b / 'Saves').is_dir():
            return b / 'Saves' / 'Saved Objects'
    return None
