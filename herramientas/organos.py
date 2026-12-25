"""Dibujo de los iconos de daño (corazón) y horror (cerebro): grabado a una tinta, con contorno grueso, interior claro y manchas macizas que se leen a 3 mm."""
CLARO = '#f4ecd8'

def linea(p, w, c): return f'<path d="{p}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def zona(p, c, w=3.6): return f'<path d="{p}" fill="{CLARO}" stroke="{c}" stroke-width="{w}" stroke-linejoin="round"/>'
def macizo(p, c): return f'<path d="{p}" fill="{c}"/>'

def corazon(c):
    """Corazón abierto, en una caja de 80 × 100."""
    s = zona('M24 34C16 34 9 33 3.5 31.5C1.8 27 1.8 21.5 3 17C11 16.6 20 17.6 27 20.5Z', c)                           # vena de la izquierda
    s += zona('M50 24C58 19.6 67 18 76.4 18.4C78.4 23 78.4 29 76.8 34C70 34 64 36.4 59 41Z', c)                        # arteria de la derecha
    s += zona('M19 32C8 39 3 53 6.4 67C10.6 82 30 90 48 96.4C59 99.8 67.4 96 68.6 86C71.6 73 74.4 59 71 46.6C67.6 36 58 32 46 31.4C36 31 27 29 19 32Z', c)
    s += zona('M30 45C27.4 35 24.4 25 24.6 14.6C23 11.4 22.6 7.6 23.4 4.4C26.4 2.4 30 2.2 32.8 3.4C33.4 5.4 34 6.6 35.2 7.4C36 5.4 36.2 3.8 36.6 2.6C39.6 1.6 42.6 1.8 45 3C45.2 5 45.6 6.4 46.4 7.4C47.6 6.4 48.4 5.4 49.6 4.6C52.8 5.2 55.4 6.8 57 9C56.4 11.6 56.6 13.4 57.4 15.6C60.4 21 59.6 28 56 33C54 36 53 39 52 42.6C50 35 50.4 28.6 45.6 27C40.6 26.6 40 35 40.4 45Z', c, 3.2)  # arco de la aorta
    s += linea('M31 11.6C30.4 21 32 31 35 41', 2.2, c) + linea('M40.6 15.6C47.6 15 52.6 19.4 52 26.4', 2.2, c)
    s += linea('M8.4 24.6C13 24.2 18 25 22.4 26.6', 2, c) + linea('M61 27.6C65.4 25.6 69.4 25 73 25.2', 2, c)
    s += macizo('M18.6 42.4C11.6 49 10.6 60 14 69.4C19.8 65 24.6 57 25.4 48.4C25.6 42.6 22.4 39.6 18.6 42.4Z', c)       # aurícula
    s += macizo('M31 49C38 45.6 46 47.4 52.4 45C58 41.4 64.4 42 66 49C68 58 66.6 68 62.6 78.4C59.6 76 58.2 71.4 55.6 69.6C52.6 73.6 51.8 81.6 47 87.8C43 83 42.6 75 39.4 70.6C35.4 74.4 30 77.6 23 77.6C23.4 69.6 27.4 63.6 33.4 60C30 56.6 29.4 52.6 31 49Z', c)  # ventrículos
    s += linea('M44.4 54.4C46.4 60 46.6 66 45.8 72', 2.3, CLARO) + linea('M58.6 48.4C55.4 52 54.6 57 56 62', 2.3, CLARO) + linea('M42 12.4C42.2 10.4 41.8 8.4 41.4 7', 1.7, c) + linea('M37.6 63.6C34 66 31 68.6 29.6 71.8', 1.9, CLARO) + linea('M19.6 48.6C17.4 53 16.8 57.4 17.4 61.4', 1.8, CLARO)
    return s + linea('M17 74.6C24 80.4 32 83.6 40 86.4', 1.7, c) + linea('M57 88.4C60.4 88.6 62.2 86.4 63 82.6', 1.7, c)

def cerebro(c):
    """Cerebro cortado por la mitad, de perfil, en una caja de 100 × 81."""
    s = zona('M4.6 45C-.4 27 13 9.6 34 4.4C57 -1 83 5.6 93 24.6C100 39 97.6 55.6 86.6 64.6C79 70.4 70 70.6 64.8 70.4C64.6 73.6 64.4 76 63.6 78.6L52 78.6C50.8 72.6 47.4 67.4 40 64.4C33 61.4 30.6 56.4 23 55.4C13 55 6.6 52.4 4.6 45Z', c, 3.4)
    # corteza maciza, con los surcos en claro: retorcidos y con ramas, para que no parezcan los radios de una rueda
    s += macizo('M10 43.4C6.6 29 18 14.6 36 10.2C57 5.4 78.6 11 87.4 27C92 36.6 91.6 46 87 52.6C82 48.4 76 47 70.6 47.4C70.4 37 62.4 29.6 49.4 29.4C37 29.2 28 35 26.8 43.4C26.6 46.6 28 48.8 30 50.2C22 51 12 51 10 43.4Z', c)
    for p in ('M10 34C14 31 17.6 33.6 16.4 37.4C15.6 41 19.4 42.4 23 40.4', 'M17 21.6C21.4 19.6 25.4 23 22.6 26.4C20.6 29.4 24.4 32.6 28 30.6', 'M28.4 12.4C27.4 17.4 33 17 33.6 20.6C34 23 31.6 24.4 32.4 27.6',
              'M38 15.6C42.4 14.4 45.4 17 43.4 20.4C42 23 38.6 22.4 38.6 25.6', 'M48.4 8.6C52 11.6 48.6 15 51.4 17.6C54.4 20 51 23.4 52.4 26.6', 'M51.4 17.6C55 17.6 57.4 15.6 58.4 13',
              'M66.6 10.6C62.4 13.6 66.6 17 64 20C61.4 22.6 58.6 21.6 58.8 25.4', 'M64 20C68 21.4 70.4 19.4 72.4 17', 'M81 18.6C76.4 19.6 79 24 75.4 25.4C71.4 26.6 71.4 30 67 30.6', 'M75.4 25.4C78 28.6 82 26.4 84.6 28',
              'M91 35.4C86.4 32.4 84.4 37 80.6 35.4C77 33.8 74.4 36 72 38.6', 'M80.6 35.4C80.4 39.6 84.4 40 83.4 44C82.6 46 79.6 45.4 77.6 43.4', 'M12 46C15.4 43.6 18 47 22.4 45.4'):
        s += linea(p, 2.1, CLARO)
    s += linea('M33 46.6C31.6 38.6 39 34.2 49.4 34.4C60 34.6 66 39.6 65.8 47', 3.4, c)                                  # cuerpo calloso
    s += macizo('M39.4 47.6C40.6 41.6 47 39.4 53 40.8C58.6 42.4 60.4 47 58.4 51.6C61 58 60.6 66 60 74.6L55.8 74.6C55 67 51.4 61.4 45.6 58.6C40.6 56 38.6 52.4 39.4 47.6Z', c)  # tálamo y tronco
    s += linea('M44.6 48.6C47 45.6 51 45.4 53.6 47.4', 2, CLARO) + linea('M49.4 54.6C53.6 57 56 61.4 57 66.4', 2, CLARO)
    s += macizo('M65.6 53.6C72 49.8 80.6 51.4 84.6 56.6C82.6 62.4 74.6 66 65.6 65.2C63.6 61.6 63.6 56.8 65.6 53.6Z', c)   # cerebelo
    return s + linea('M66.4 59.4C71 59.4 76 58.4 80.4 56.6', 1.7, CLARO) + linea('M68.4 55.4C71 55 73.6 54.6 76 54.4', 1.4, CLARO) + linea('M68 63C71 62.8 74 62.2 76.6 61.2', 1.4, CLARO)

def organo(dibujo, color):
    # el filtro deja el borde de la tinta algo irregular, como en las fichas del caos
    # y lo claro se recorta: se ve el papel de la carta, como en un sello
    d = dibujo('#fff').replace(CLARO, '#000')
    return ('<defs><filter id="tinta" x="-.1" y="-.1" width="1.2" height="1.2"><feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="2" seed="7"/>'
            f'<feDisplacementMap in="SourceGraphic" scale=".7" xChannelSelector="R" yChannelSelector="G"/></filter><mask id="m" maskUnits="userSpaceOnUse" x="-5" y="-5" width="110" height="110">{d}</mask></defs>'
            f'<g filter="url(#tinta)"><rect x="-5" y="-5" width="110" height="110" fill="{color}" mask="url(#m)"/></g>')
