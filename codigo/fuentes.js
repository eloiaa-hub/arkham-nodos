// v0.29 Fuentes libres por defecto y la oficial si está instalada (la elección la hace iniciar.py: OFICIALES / fuentes_en_uso).
// Las capas siguen pidiendo «Arno» o «Bolton»; aquí solo cambia qué archivo hay detrás de ese nombre. Todo acaba en FONT_CSS,
// que es también lo que usan los PNG y el paquete CMYK.
let FUENTES_OF = []; // [{ familia, oficial, libre, usa_oficial, instalada, modo… }]

let FUENTES_SUELTAS = []; // familias copiadas en fuentes/ sin apuntar en fuentes.json

const fuSust = f => FUENTES_OF.find(o => o.familia === f && !o.usa_oficial && o.libre);
const fuNombre = f => { const o = fuSust(f); return o ? `${f} → ${o.libre}` : f; };
function fuResumen() {
  const s = FUENTES_OF.filter(o => !o.usa_oficial && o.libre);
  return s.length ? ` · ${s.map(o => `${o.libre} ${INTERFAZ === 'en' ? 'instead of' : 'en lugar de'} ${o.oficial}`).join(', ')}` : '';
}

// Fuentes que lleva dentro cada PNG: las sueltas solo si la carta las usa, para no cargar megas de más en cada render.
const fuCss = xhtml => FONT_CSS.split('\n').filter(l => { const f = FUENTES_SUELTAS.find(s => l.includes(`font-family:'${s}';`)); return !f || xhtml.includes(f); }).join('\n');

// Las cifras de AH_LCG_v3 tienen la forma de las de Bolton, pero más pequeñas y por debajo de la línea base:
// se saca una fuente solo con 0-9 al tamaño, la altura y el espaciado de Bolton.
function cifrasComoBolton(buf, asc, desc) {
  const F = opentype.parse(buf), U = 1000, ALTO = 838, MARGEN = 20;
  const caja = c => F.charToGlyph(c).path.getBoundingBox(), cero = caja('0');
  const k = ALTO / (cero.y2 - cero.y1), dy = -cero.y1 * k;
  const gs = [new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 500, path: new opentype.Path() })];
  for (const c of '0123456789') {
    const g = F.charToGlyph(c); if (!g || !g.index) throw new Error('faltan cifras');
    const b = caja(c), dx = MARGEN - b.x1 * k, p = new opentype.Path();
    p.commands = g.path.commands.map(q => {
      const r = { ...q };
      for (const e of ['x', 'x1', 'x2']) if (e in r) r[e] = Math.round(r[e] * k + dx);
      for (const e of ['y', 'y1', 'y2']) if (e in r) r[e] = Math.round(r[e] * k + dy);
      return r;
    });
    gs.push(new opentype.Glyph({ name: 'cifra' + c, unicode: c.charCodeAt(0), advanceWidth: Math.round((b.x2 - b.x1) * k + 2 * MARGEN), path: p }));
  }
  return new opentype.Font({ familyName: 'Cifras', styleName: 'Regular', unitsPerEm: U, ascender: Math.round(asc * U), descender: -Math.round(desc * U), glyphs: gs }).toArrayBuffer();
}

// v0.31 Maquetador: FU_VER = juego que se está viendo ('oficiales' | 'gratuitas'; '' = lo elegido en «Fuentes»).
// Solo vive en esta ventana: ni ajustes.json, ni el Creador, ni la exportación se enteran.
let FU_VER = '', FU_JUEGOS = {}, FU_ARCHIVOS = {}; // juegos ya montados y archivos ya leídos, para que el cambio sea inmediato

async function montarFuentes(R) {
  let css = '';
  for (const f of R.fuentes_en_uso || R.fuentes) {
    try {
      let b = null, fmt = /\.otf$/i.test(f.archivo) ? 'opentype' : /\.woff2$/i.test(f.archivo) ? 'woff2' : /\.woff$/i.test(f.archivo) ? 'woff' : 'truetype', extra = '';
      if (f.cifras || !FU_ARCHIVOS[f.url]) {
        const r = await fetch(f.url); if (!r.ok) throw new Error('HTTP ' + r.status);
        b = await r.blob(); if (!f.cifras) FU_ARCHIVOS[f.url] = await readURL(b);
      }
      if (f.cifras) { b = new Blob([cifrasComoBolton(await b.arrayBuffer(), f.asc, f.desc)], { type: 'font/otf' }); fmt = 'opentype'; extra = 'unicode-range:U+30-39;'; }
      // size-adjust también multiplica ascent-override y descent-override: se dividen para que la línea quede como con la oficial
      else if (f.ajuste) extra = `size-adjust:${f.ajuste}%;ascent-override:${(f.asc * 1e4 / f.ajuste).toFixed(2)}%;descent-override:${(f.desc * 1e4 / f.ajuste).toFixed(2)}%;line-gap-override:0%;`;
      css += `@font-face{font-family:'${f.familia}';src:url(${f.cifras ? await readURL(b) : FU_ARCHIVOS[f.url]}) format('${fmt}');font-weight:${f.peso || 400};font-style:${f.estilo || 'normal'};${extra}}\n`;
      if (!FONTS[f.familia]) FONTS[f.familia] = `'${f.familia}'`;
    } catch (e) { console.warn('fuente', f, e); }
  }
  return { css, of: R.oficiales || [], sueltas: [...new Set((R.fuentes_en_uso || []).filter(f => f.suelta).map(f => f.familia))] };
}
function ponerFuentes(J) {
  FUENTES_OF = J.of; FUENTES_SUELTAS = J.sueltas;
  FONT_CSS = J.css; $('#fontcss').textContent = J.css;
  Object.keys(GLYPH_TOP_CACHE).forEach(k => delete GLYPH_TOP_CACHE[k]); // medidas de las fuentes anteriores
}

const fuPedir = async ver => {
  const R = await (await fetch('api/fuentes' + (ver ? '?ver=' + ver : ''), { cache: 'no-store' })).json(); if (!R.ok) throw new Error(R.error || '');
  return R;
};
// Lectura nueva de las carpetas: R = respuesta del servidor con lo elegido en «Fuentes». Si se está viendo un juego concreto, se mantiene.
async function cargarFuentes(R) {
  FU_JUEGOS = {}; FU_ARCHIVOS = {};
  if (FU_VER) try { R = await fuPedir(FU_VER); } catch (e) { FU_VER = ''; }
  const J = await montarFuentes(R); if (FU_VER) FU_JUEGOS[FU_VER] = J;
  ponerFuentes(J);
}
async function fuRecargar() {
  await cargarFuentes(await fuPedir(''));
  await fuRepintar();
  status('Fuentes actualizadas' + fuResumen());
}

// ---------- botón «Oficiales / Gratuitas» del Maquetador ----------
// Cuál de los dos juegos se ve ahora ('' = mezcla: una fuente oficial y otra no)
function fuJuego() {
  const con = FUENTES_OF.filter(o => o.instalada);
  if (!con.some(o => o.usa_oficial)) return 'gratuitas';
  return con.every(o => o.usa_oficial) ? 'oficiales' : '';
}
function fuBotones() {
  if (!SERVER || WEB || !FUENTES_OF.length) return '';
  const j = fuJuego(), hay = FUENTES_OF.some(o => o.instalada), faltan = FUENTES_OF.filter(o => !o.instalada && !o.sigue).map(o => o.oficial);
  const b = (id, txt, tit, no) => `<button data-fuver="${id}" class="${j === id ? 'on' : ''}" aria-pressed="${j === id}" title="${esc(tit)}" ${no ? 'disabled' : ''}>${txt}</button>`;
  return `<span class="fuver" role="group" aria-label="Fuentes con las que se ve la plantilla"><span class="suave">Ver con fuentes</span>${
    b('oficiales', 'Oficiales', !hay ? `No tienes instaladas ${faltan.join(' ni ')}` : 'Arno Pro y Bolton' + (faltan.length ? ` (no tienes ${faltan.join(' ni ')}: ahí se ve la gratuita)` : ''), !hay)}${
    b('gratuitas', 'Gratuitas', 'Crimson Pro y las cifras de AH LCG: así lo ve quien no tiene las oficiales')}</span>${
    !hay ? '<span class="suave">Arno Pro y Bolton no están instaladas</span>' : faltan.length ? `<span class="suave">Falta ${esc(faltan.join(' y '))}</span>` : ''}`;
}
let fuCambio = 0;
async function fuVer(ver) {
  const n = ++fuCambio;
  try {
    const J = FU_JUEGOS[ver] || await montarFuentes(await fuPedir(ver));
    if (n !== fuCambio) return; // otro clic posterior
    closeInPlace(true);
    FU_JUEGOS[ver] = J; FU_VER = ver; ponerFuentes(J);
    await fuRepintar();
    status(ver === 'oficiales' ? 'Viendo la plantilla con las fuentes oficiales' : 'Viendo la plantilla con las fuentes gratuitas');
  } catch (e) { modal('No se pudieron cambiar las fuentes', `<p>${esc(e.message)}</p>`); }
}

async function fuRepintar() {
  await Promise.all([...document.fonts].map(f => f.load().catch(() => {})));
  G.thumbCache.clear(); BD.cache.clear(); refresh();
}

async function abrirFuentes() {
  if (!SERVER) return modal('Fuentes', '<p>Abre el programa con <b>Iniciar</b> para ver qué fuentes se están usando.</p>');
  try { await fuRecargar(); } catch (e) { return modal('Fuentes', `<p>No se pudieron leer las fuentes: ${esc(e.message)}</p>`); }
  const estado = o => o.usa_oficial ? `<b>${esc(o.oficial)}</b>, la oficial, de ${esc(o.origen)}`
    : !o.libre ? '⚠ Ninguna: faltan sus archivos en <code>fuentes/</code>'
    : `<b>${esc(o.libre)}</b>` + (o.instalada ? (FU_VER ? '' : ' (tienes la oficial, pero has elegido la que trae el programa)') : o.incompleta ? `. Tienes ${esc(o.oficial)}, pero le faltan caras (Regular, Italic, Bold y Bold Italic)` : '');
  const m = modal('Fuentes de las cartas', `<p>${WEB ? 'La página web usa las fuentes libres que trae. La versión descargable puede usar las oficiales si las tienes instaladas.</p>' : 'El programa usa la fuente libre que trae. Si tienes la oficial instalada en este ordenador, o en la carpeta <b>fuentes/</b>, usa la oficial.</p>'}${FU_VER ? `<p>Ahora estás viendo las <b>${FU_VER}</b> por el botón del Maquetador. Eso no cambia lo elegido aquí, que es lo que usan el Creador y la exportación.</p>` : ''}
    <table class="fuTabla"><tr><th>Para qué</th><th>Oficial</th><th>La que trae el programa</th><th>En uso ahora</th><th></th></tr>
    ${FUENTES_OF.map(o => `<tr><td>${esc(o.uso)}</td><td>${esc(o.oficial)}<br><span class="suave">${esc(o.licencia)}</span></td><td>${esc(o.libre || '—')}<br><span class="suave">${esc(o.licencia_libre)}</span></td><td>${estado(o)}</td>
      <td>${o.sigue || WEB ? `<span class="suave">${o.sigue ? 'Como los textos' : ''}</span>` : `<select data-fu="${esc(o.familia)}"><option value="auto">La oficial si la tengo</option><option value="libre"${o.modo === 'libre' ? ' selected' : ''}>Siempre la que trae</option></select>`}</td></tr>`).join('')}
    <tr><td>Títulos</td><td>Teutonic<br><span class="suave">libre, OFL/GPL</span></td><td>La misma</td><td><b>Teutonic</b></td><td></td></tr></table>
    <p class="suave">Las fuentes oficiales no vienen con el programa. Tener una licencia que permita usarlas es responsabilidad de quien las instala. Pantalla, PNG y CMYK usan siempre la misma fuente. Al cambiar de fuente, pasa <b>⚠ Revisar</b> por si algún texto ya no cabe. <a href="manual.html#fuentes-libres" target="_blank">Más en el manual</a></p>`);
  m.querySelectorAll('[data-fu]').forEach(s => s.onchange = async () => {
    try {
      const r = await (await fetch('api/fuente-modo', { method: 'POST', body: JSON.stringify({ familia: s.dataset.fu, modo: s.value }) })).json();
      if (!r.ok) throw new Error(r.error || '');
      FU_VER = ''; abrirFuentes(); // se ve lo que se acaba de elegir
    } catch (e) { modal('No se pudo cambiar la fuente', `<p>${esc(e.message)}</p>`); }
  });
}
