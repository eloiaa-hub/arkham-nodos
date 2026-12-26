# Arkham-Nodos

Programa para maquetar cartas y escenarios de fans para *Arkham Horror: El juego de cartas*, organizados con nodos.

**Abrir en el navegador:** https://eloiaa-hub.github.io/arkham-nodos/

**In English:** https://eloiaa-hub.github.io/arkham-nodos/index-en.html (the programs, the example cards and the help pages; the Windows exporter is in Spanish).

No hay que instalar nada y tus cartas se guardan en tu navegador. Para tener TIFF y PDF en CMYK o jugar en Tabletop Simulator, descarga el ZIP con «⇩ Exportar CMYK» y ábrelo con el [exportador para Windows](https://github.com/eloiaa-hub/arkham-nodos/releases/latest/download/Arkham-Exportador.exe), que no hay que instalar. La versión descargable es el programa entero, para trabajar sin conexión.

> Programa no oficial hecho por fans, gratuito y sin ánimo de lucro. No tiene relación con Fantasy Flight Games ni está aprobado por ellos. *Arkham Horror: El juego de cartas* y sus marcas son de Fantasy Flight Games.

Son tres programas que comparten plantillas, piezas y fuentes:

- **Creador de escenarios**: las cartas, el mapa de lugares, la numeración, el registro y la guía de campaña.
- **Maquetador de cartas**: el diseño de las plantillas.
- **Creador de investigadores**: cartas de jugador por clase, con sus niveles.

## Cómo se instala

Solo hace falta para la versión descargable.

1. Instala [Python 3.9 o posterior](https://www.python.org/downloads/). En Windows, marca «Add Python to PATH».
2. Descarga el programa con **Code → Download ZIP** y descomprímelo. Ocupa unos 470 MB, casi todo en los marcos, que van en CMYK a 600 ppp.
3. Abre `Instalar-librerias` una sola vez (`.bat` en Windows, `.command` en Mac, `.sh` en Linux).
4. Abre `Iniciar`, `Iniciar Maquetador` o `Iniciar Investigadores`.

El programa se abre en el navegador (mejor Chrome o Edge) y solo funciona en tu ordenador: no envía nada a internet. El resto está en `manual.html`, y cómo se escribe cada icono en el texto, en `guia-simbolos.html`.

### Actualizar

`Actualizar` (`.bat`, `.command` o `.sh`) trae de GitHub la última versión del código, después de preguntar, y guarda antes en `Z-OLD/` los archivos que sustituye. No toca tus proyectos, piezas, plantillas, fuentes ni la carpeta `personal/`, así que los marcos y las plantillas nuevos hay que descargarlos con el ZIP.

## Qué trae y qué no

- **Trae** marcos y reversos de dibujo propio para todos los tipos de carta, los símbolos del juego en los textos y en los marcos, ilustraciones de ejemplo y fuentes libres.
- **No trae** las fuentes del juego. Si tienes Arno Pro o Bolton instaladas en tu ordenador, el programa las usa solo. La licencia de lo que añadas es cosa tuya.
- Los reversos no son iguales que los oficiales: si mezclas tus cartas con las del juego, usa fundas opacas.

## Carpetas

| Ruta | Qué es |
|---|---|
| `piezas/` | Marcos, iconos e imágenes. Aquí pones las tuyas |
| `plantillas/oficiales/` | Las plantillas que trae el programa |
| `fuentes/` | Tipografías y sus licencias |
| `codigo/` | El código de la interfaz. Si lo cambias, ejecuta `python herramientas/construir.py` |
| `personal/` | No viene: la creas tú si quieres tus propios textos de muestra o tu bolo. Nunca se sube a GitHub. Cómo se usa: `codigo/personal.js` |
| `app/` y los tres `.html` | Lo que hace `construir.py`. No lo edites a mano |
| `iniciar.py`, `exportar_cmyk.py`, `ventana.py` | Servidor local, exportación en CMYK y ventana propia |
| `web/` | Lo que lee la página web: los marcos en WEBP y `recursos.json`. Lo hace `python herramientas/web.py`; repítelo si cambias `piezas/`, `fuentes/` o las plantillas |
| `leer.html`, `leer-sw.js` | El lector para el móvil: abre el archivo de un escenario y enseña sus cartas y su guía, también sin conexión |
| `registro/` | Lleva al registro de campaña para el móvil, que está ahora en [su propio repositorio](https://github.com/eloiaa-hub/registro-arkham). Aquí quedan su icono, que usa la portada, y la página que redirige |
| `index.html` | La portada de la página web |
| `que-es.html` | Cómo funciona, con capturas. Las imágenes (`ayuda/`) las hace `python herramientas/capturas.py` |
| `primera-carta.html` | Tu primera carta en 5 pasos, con capturas. Las hace `python herramientas/primera_carta.py`, que sigue esos mismos pasos |
| `guia-simbolos.html` | La guía de símbolos. La hace `python herramientas/guia_simbolos.py` |
| `exportador.py`, `tabletop.py` | El exportador: abre el ZIP de la página web. `.github/workflows/exportador.yml` hace el `.exe` |
| `herramientas/` | Lo que dibuja los símbolos y las piezas sueltas y prepara la web |

`proyectos/` y `salida/` se crean al usar el programa.

## Licencias

- Código, plantillas e iconos propios: [MIT](LICENSE).
- Símbolos del juego: son de Fantasy Flight Games y no entran en ninguna de estas licencias. `fuentes/SimbolosArkham.ttf` lleva los de la tipografía de fans «AH LCG icon font», de i.a.m (2018), que no indica licencia.
- Marcos y reversos (`piezas/Marco_Tipo/PROPIOS`, y los mismos en `web/piezas`): [CC BY-NC 4.0](piezas/Marco_Tipo/PROPIOS/LICENCIA.txt). Se pueden usar y cambiar citando al autor, sin uso comercial.
- Ilustraciones de `piezas/Imagenes/Ejemplo`: hechas con inteligencia artificial ([Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo), Apache 2.0) para [MakeCard](https://github.com/eloiaa-hub/MakeCard), MIT.
- Crimson Pro (con una [modificación](fuentes/CAMBIOS-CrimsonPro.txt)) y Teutonic: [SIL Open Font License 1.1](fuentes/).
- opentype.js: [MIT](app/LICENCIA-opentype.js.txt).
