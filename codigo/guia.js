// v0.35 · Pestaña «Guía»: guía de campaña A4 (introducción, preparación, resoluciones…) con el papel y las fuentes del Registro.
// Se guarda en P.guia. El texto se coloca solo: se mide en una columna larga y se corta por líneas enteras en columnas y páginas.
const GUIA_TIPOS = { intro: 'Introducción (narración)', texto: 'Texto', preparacion: 'Preparación', aviso: 'Aviso («no sigas leyendo»)', resolucion: 'Resolución (recuadro)', escenario: 'Título de escenario (página nueva)', imagen: 'Imagen', mapa: 'Mapa de lugares (hoja A4)' };
const GUIA_AVISO = '¡ALTO! No sigas leyendo hasta que termine el escenario.';
const GUIA_EN = { 'introducción': 'Introduction', 'preparación': 'Setup', 'sin resolución': 'No resolution', 'interludio': 'Interlude', 'epílogo': 'Epilogue', 'prólogo': 'Prologue', 'mapa de lugares': 'Location map', 'fichas de este escenario': 'Tokens in this scenario', [GUIA_AVISO.toLowerCase()]: 'STOP! Do not read any further until the scenario ends.' };
const GUIA_MM = 96 / 25.4;
const GU = { zoom: 0, abiertas: new Set(), t: null, mapa: null, cache: new Map(), n: 0 };
function guiaSec(tipo, o = {}) {
  const por = { intro: { titulo: 'Introducción' }, preparacion: { titulo: 'Preparación', conjuntos: true }, aviso: { titulo: GUIA_AVISO }, resolucion: { titulo: 'Resolución 1' }, escenario: { titulo: 'Escenario', nueva: true }, imagen: { titulo: '', imagen: '', alto: 70 }, mapa: { titulo: 'Mapa de lugares', cara: 0, giro: false, vista: null } };
  return Object.assign({ id: regId(), tipo, titulo: '', texto: '' }, por[tipo] || {}, o);
}
function guia() {
  if (!P.guia || !Array.isArray(P.guia.secciones)) {
    const R = P.registro || {};
    P.guia = { titulo: 'Guía de campaña', subtitulo: R.campana || '', fuenteTit: R.fuenteTit || 'Teutonic', fuenteTxt: R.fuenteTxt || 'Arno', cuerpo: 10.5, columnas: 2, margen: 20, papel: true, fondo: R.fondo ?? 'Registro_fondo', fondoMarco: R.fondoMarco !== false, numeros: true,
      secciones: [guiaSec('intro'), guiaSec('preparacion'), guiaSec('aviso'), guiaSec('resolucion', { titulo: 'Sin resolución' }), guiaSec('resolucion'), guiaSec('resolucion', { titulo: 'Resolución 2' })] };
  }
  return P.guia;
}
function guiaFijo(v) { const s = String(v || '').trim(), m = /^Resolución\s+(.+)$/i.exec(s), e = /^Escenario\s+((?:[IVXLC]+|\d+)(?![\p{L}\d]).*)$/iu.exec(s); return GUIA_EN[s.toLowerCase()] || (m ? 'Resolution ' + m[1] : e ? 'Scenario ' + e[1] : null); }
// Texto de la guía o de una sección en el idioma que se ve
const guiaV = (o, k) => enIngles() ? o[k + '_en'] || guiaFijo(o[k]) || o[k] || '' : o[k] || '';
const guiaSinTraducir = () => !P.guia ? 0 : [[P.guia, 'titulo'], [P.guia, 'subtitulo'], ...P.guia.secciones.flatMap(s => [[s, 'titulo'], [s, 'texto']])].filter(([o, k]) => /[a-záéíóúñ]{2}/i.test(o[k] || '') && !o[k + '_en'] && !guiaFijo(o[k]) && o[k] !== 'Guía de campaña').length;
GUIA_EN['guía de campaña'] = 'Campaign Guide';

// ---------- contenido ----------
// «# » = título pequeño · «> » = narración · «-- » = viñeta; negrita, cursiva e iconos como en las cartas
// «| a | b |» en líneas seguidas = tabla; la primera línea es la cabecera
// v0.54: el bolo de las guías (de Eloi); el rombo de las cartas queda para el segundo nivel, «  -- » con espacios delante
const BOLO_GUIA = PERSONAL.boloGuia || `<svg class="bolo bolog" viewBox="0 0 28 28"><path d="M14 2 26 14 14 26 2 14Z"/></svg>`;
const guiaLinea = l => /^\s+-- /.test(l) ? richText(l.trim()).replace('class="bullet"', 'class="bullet nivel2"') : l.startsWith('-- ') ? richText(l).replace(BOLO, BOLO_GUIA) : richText(l);
const guiaTexto = t => guiaTablas(unirLineas(t || '').split('\n').filter(l => l.trim())).map(l => Array.isArray(l) ? `<table class="gtab">${l.map((f, i) => `<tr>${f.map(c => i ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`).join('')}</tr>`).join('')}</table>` : /^#+\s/.test(l) ? `<h3>${inline(l.replace(/^#+\s*/, ''))}</h3>` : guiaLinea(l)).join('');
// v0.43 · Salto de página delante de un título: s.nueva = true (título del apartado) o una línea «---» en el texto (títulos pequeños «# »)
const GUIA_SALTO = /^\s*-{3,}\s*$/, GUIA_H3 = /^#+\s/;
// Trozos del texto entre saltos: [{ t, nueva }]. Un salto antes de cualquier texto no cuenta: para eso está el del título
function guiaTrozos(txt) {
  const out = []; let cur = [];
  String(txt || '').split('\n').concat('---').forEach(l => { if (!GUIA_SALTO.test(l)) return cur.push(l); const t = cur.join('\n'); cur = []; if (t.trim()) out.push({ t, nueva: out.length > 0 }); });
  return out;
}
// Pone o quita el salto delante del título pequeño número n
function guiaSaltoTexto(txt, n) {
  const L = String(txt || '').split('\n'); let i = -1; do { i = L.findIndex((l, j) => j > i && GUIA_H3.test(l)); } while (n-- > 0 && i >= 0);
  if (i < 0) return txt;
  let j = i - 1; while (j >= 0 && !L[j].trim()) j--;
  if (j >= 0 && GUIA_SALTO.test(L[j])) L.splice(j, 1); else L.splice(i, 0, '---');
  return L.join('\n');
}
const guiaBotonSalto = (s, on, n) => `<button class="gsalto${on ? ' on' : ''}" data-salto="${s.id}"${n == null ? '' : ` data-n="${n}"`} title="${TR(on ? 'Quitar el salto de página' : 'Empezar este título en una página nueva')}">${TR(on ? '✓ Salto de página' : '+ Salto de página')}</button>`;
function guiaPonSalto(id, n) {
  const s = guia().secciones.find(x => x.id === id); if (!s) return;
  if (n == null) { const G = guiaVer(); if (G.base) s.nuevaC = !guiaNueva(G, s); else s.nueva = !s.nueva; } else ['texto', 'texto_en'].forEach(k => { if (s[k]) s[k] = guiaSaltoTexto(s[k], n); });
  commit(); renderGuia(); renderInspector();
}
function guiaConjuntos() {
  const ref = referencias()[0], cs = [...(ref ? [{ n: cardTitle(ref), i: ref.props.icono }] : []), ...P.nodes.filter(n => n.kind === 'coleccion').map(n => ({ n: n.props.nombre || 'Colección', i: n.props.icono }))];
  return cs.length ? `<p>${enIngles() ? 'Gather all cards from the following encounter sets:' : 'Reúne todas las cartas de los siguientes conjuntos de Encuentros:'}</p><div class="gconj">${cs.map(c => `<span>${c.i && assetByName(c.i) ? `<img${medidasDe(c.i)} style="width:auto" src="${assetByName(c.i)}">` : ''}${esc(c.n)}</span>`).join('')}</div>` : '';
}
// Bloques en orden: { h (html), s (sección), nueva (empieza página), pega (no se separa del siguiente), caja }
function guiaBloques(G, botones, secs) {
  const out = [], ed = botones && !G.base; // en las cartas no salen los avisos de «escribe aquí»: lo que se ve es lo que se exporta
  secs.forEach(s => {
    const tit = guiaV(s, 'titulo').trim(), txt = guiaV(s, 'texto'), n0 = out.length, pon = (h, o = {}) => out.push({ h, s, ...o });
    const nueva = guiaNueva(G, s), boton = botones ? guiaBotonSalto(s, nueva) : ''; let nh = 0;
    // en pantalla cada título pequeño lleva su botón, salvo el que va justo debajo del título del apartado
    const trozos = guiaTrozos(G.base ? guiaSinSaltos(txt) : txt).map((x, i) => { let k = 0; const con = i || x.t.split('\n').find(l => l.trim())?.search(GUIA_H3) !== 0; return { nueva: x.nueva, h: guiaTexto(x.t).replace(/<\/h3>/g, m => { const b = ed && (k || con) ? guiaBotonSalto(s, i > 0 && !k, nh) : ''; k++; nh++; return b + m; }) }; });
    const vacio = ed && !txt.trim() ? `<p class="gvacio">${TR('Escribe el texto en el panel de la derecha.')}</p>` : '';
    if (s.tipo === 'imagen' && G.base && guiaV(s, 'textoC').trim()) pon(guiaTexto(guiaV(s, 'textoC')));
    else if (s.tipo === 'imagen') { const img = assetByName(s.imagen); if (img || ed) pon(img ? `<img class="gimg"${medidasDe(s.imagen)} src="${img}" style="${G.base ? '' : 'width:auto;'}height:${Math.min(G.base ? 70 : 999, Math.max(10, +s.alto || 70))}mm${G.base ? ';height:auto;max-height:70mm' : ''}">` : `<p class="gvacio">${TR('Elige la imagen en el panel de la derecha.')}</p>`); }
    else if (s.tipo === 'aviso') { if (tit) pon(`<div class="gaviso"${guiaEstTit(G, s)}>${inline(tit)}${boton}</div>`); }
    else if (s.tipo === 'resolucion') { if (txt.trim() || ed) (trozos.length ? trozos : [{ h: '' }]).forEach((x, i) => pon(`<div class="gcaja"${guiaFondoRes(s)}>${tit && !i ? `<h2${guiaEstTit(G, s)}>${inline(tit)}${boton}</h2>` : ''}${x.h}${vacio}</div>`, { caja: true, nueva: x.nueva })); }
    else {
      const conj = s.tipo === 'preparacion' && s.conjuntos ? guiaConjuntos() : '';
      if (!txt.trim() && !conj && !ed && s.tipo !== 'escenario') return;
      if (tit) pon(`<h2 class="${s.tipo === 'escenario' ? 'gesc' : ''}"${guiaEstTit(G, s)}>${inline(tit)}${boton}</h2>`, { pega: true });
      if (conj) pon(conj);
      if (!trozos.length && vacio && s.tipo !== 'escenario' && !conj) trozos.push({ h: vacio });
      trozos.forEach(x => pon(`<div class="${s.tipo === 'intro' ? 'gnarra' : ''}">${x.h}</div>`, { nueva: x.nueva }));
    }
    if (nueva && out.length > n0) out[n0].nueva = true;
  });
  return out;
}

// ---------- colocación ----------
// v0.45 · aspecto: color de los títulos, número de página en un círculo
// v0.52 · color de cada titular: el suyo (s.colorTit), el de las resoluciones (G.colorRes) o el general (G.colorTit)
const GUIA_RES = '#7a2a1c'; // el marrón del aviso «¡ALTO!»
function guiaEnRes(G, s) { // resoluciones y los textos que van con ellas: desde el aviso hasta el siguiente escenario
  if (s.tipo === 'resolucion') return true; if (s.tipo !== 'texto') return false;
  const L = (G.base || G).secciones; for (let i = L.indexOf(s) - 1; i >= 0; i--) { const t = L[i].tipo; if (t === 'aviso' || t === 'resolucion') return true; if (t === 'escenario' || t === 'intro' || t === 'preparacion') return false; }
  return false;
}
const guiaColTit = (G, s) => s.colorTit || (s.tipo === 'aviso' || guiaEnRes(G, s) ? G.colorRes || GUIA_RES : G.colorTit || GUIA_TIT);
const guiaEstTit = (G, s) => ` style="--gct:${esc(guiaColTit(G, s))}"`;
const guiaCampoColor = s => `<input type="color" data-sk="colorTit" value="${esc(guiaColTit(guia(), s))}" title="Color de este titular">${s.colorTit ? '<button data-sa="sincolor" title="Volver al color de serie">↺</button>' : ''}`;
const GUIA_TIT = '#306661', GUIA_NUM = '#ddd2bf';
const guiaVars = G => `font-family:${regFont(G.fuenteTxt)};--gt:${regFont(G.fuenteTit)};--gc:${+G.cuerpo || 10.5}pt;--gct:${esc(G.colorTit || GUIA_TIT)};`;
const guiaNum = G => { if (G.base) return { pt: 6.5, d: 4.2, b: 2.6 }; const pt = Math.max(8, Math.min(30, +G.numPt || 16)), d = pt * .75; return { pt, d, b: Math.max(4, (+G.margen || 0) - 8) }; };
const guiaPie = G => { if (!G.numeros) return 0; if (G.base) return 3; const n = guiaNum(G); return Math.max(6, n.b + n.d + 2 - (+G.margen || 0)); }; // mm que se reservan para el número
const guiaRGB = c => { const h = /^#?([0-9a-f]{6})$/i.exec(c || ''); return h ? [0, 2, 4].map(i => parseInt(h[1].substr(i, 2), 16)) : [255, 255, 255]; };
const guiaClaro = c => { const [r, g, b] = guiaRGB(c); return r * .299 + g * .587 + b * .114 > 140; };
function guiaNumHTML(G, i) {
  if (!G.numeros) return ''; const n = guiaNum(G), c = G.numColor || GUIA_NUM;
  return `<div class="gnum" style="bottom:${n.b}mm;left:${G.margen}mm;right:${G.margen}mm;font-size:${n.pt}pt;--nd:${n.d}mm"><i></i><b class="${guiaClaro(c) ? 'gneg' : ''}" style="background:${esc(c)};color:${guiaClaro(c) ? '#2b2925' : '#fff'}">${i + 1}</b><i></i></div>`;
}
// Fondo de una resolución: s.fondo = color, s.transp = transparencia en %
const guiaFondoRes = s => s.fondo ? ` style="background:rgba(${guiaRGB(s.fondo).join(',')},${(1 - Math.max(0, Math.min(100, s.transp ?? 60)) / 100).toFixed(2)})"` : '';
// v0.63 · La guía A4 lleva el rótulo de la Portada encima del título y, al final, el logotipo con la asociación y el contacto de la contraportada
const GUIA_ROT_MAX = 200, GUIA_LOGO = 34, GUIA_LOGO_MAX = 90; // ancho máximo del rótulo y alto del logotipo, en mm
const guiaDePortada = () => { const c = laPortada(); return c ? { c, d: resolveCard(c).data } : null; };
// v0.83 · Los textos de la Portada (título y primera línea) que están encima de la tabla del rótulo, ya ajustados. Sus medidas van en cqw (% del ancho del rótulo) para que cambien de tamaño con él.
// v0.86 · En la guía, cada uno se puede escribir, mover y cambiar de tamaño sin tocar la Portada: G.rotuloTxt[k] = { t, t_en (texto), x, y (centro de su caja), s (letra) }, en partes del ancho del rótulo. Sin poner, lo de la Portada.
const GUIA_ROT_TXT = new Map(), GUIA_ROT_CAMPOS = { antetitulo: 'Primera línea del título', titulo: 'Título' };
const guiaRotV = (G, k, d) => { const o = G.rotuloTxt?.[k] || {}; return (enIngles() ? o.t_en : null) ?? o.t ?? String(d[k] ?? ''); };
// Un texto con el tamaño de la Portada: { h (html en px, con su esquina en 0,0), tinta (rectángulo de las letras) }
function guiaRotuloMide(n, d) {
  const clave = JSON.stringify([n, fillText(n.text, d), document.fonts.status]), ya = GUIA_ROT_TXT.get(clave); if (ya) return ya;
  const h = document.createElement('div'); h.style.cssText = 'position:fixed;left:-99999px;top:0';
  h.innerHTML = `<div class="card" style="width:0;height:0;position:absolute;left:0;top:0;overflow:visible">${nodeHTML(n, d)}</div>`;
  document.body.appendChild(h); autofit(h.firstChild); h.querySelectorAll('.txt').forEach(e => { delete e.dataset.over; e.dataset.autofit = 0; e.style.overflow = 'visible'; });
  const o = h.getBoundingClientRect(), L = [], tw = document.createTreeWalker(h.querySelector('.in') || h, NodeFilter.SHOW_TEXT), g = document.createRange(), alto = .42 * parseFloat(h.querySelector('.txt')?.style.fontSize || n.size);
  while (tw.nextNode()) { g.selectNodeContents(tw.currentNode); for (const q of g.getClientRects()) if (q.width) { const y = (q.top + q.bottom) / 2 - o.top; L.push([q.left - o.left, y - alto, q.right - o.left, y + alto]); } }
  const m = (i, f) => f(...L.map(q => q[i])), tinta = L.length ? { x: m(0, Math.min), y: m(1, Math.min), w: m(2, Math.max) - m(0, Math.min), h: m(3, Math.max) - m(1, Math.min) } : { x: 0, y: 0, w: n.w, h: n.h };
  const res = { h: h.firstChild.innerHTML, tinta }; h.remove();
  if (GUIA_ROT_TXT.size > 40) GUIA_ROT_TXT.clear(); GUIA_ROT_TXT.set(clave, res); return res;
}
// T = capas de texto de la Portada; w = ancho del rótulo en ella. Cada texto: { k, t, x, y, s (como en G.rotuloTxt), s0 (letra en la Portada), html, tinta (en partes del ancho) }
function guiaRotuloTextos(G, p, T, x0, y0, w) {
  const vistos = {};
  return T.map(n => {
    const c = /\{titulo\}/.test(n.text) ? 'titulo' : 'antetitulo', num = vistos[c] = (vistos[c] || 0) + 1, k = c + (num > 1 ? num : ''), o = G.rotuloTxt?.[k] || {}, t = guiaRotV(G, k, { ...p.d, [k]: p.d[c] });
    const s0 = n.size / w, s = o.s || s0, f = s / s0, x = o.x ?? (n.x + n.w / 2 - x0) / w, y = o.y ?? (n.y + n.h / 2 - y0) / w, q = { k, c, t, x, y, s, s0, html: '', tinta: null }; if (!t.trim()) return q;
    const m = guiaRotuloMide({ ...n, x: 0, y: 0 }, { ...p.d, [c]: t }), a = x - n.w * f / 2 / w, b = y - n.h * f / 2 / w, cq = v => (v * 100).toFixed(4) + 'cqw';
    q.html = `<div class="card" style="width:0;height:0;position:absolute;left:${cq(a)};top:${cq(b)};overflow:visible">${m.h.replace(/(-?[\d.]+)px/g, (_, v) => cq(v * f / w))}</div>`;
    q.tinta = { x: a + m.tinta.x * f / w, y: b + m.tinta.y * f / w, w: m.tinta.w * f / w, h: m.tinta.h * f / w }; return q;
  });
}
// Las capas del rótulo tal como están colocadas en la Portada: { r (ancho entre alto), html, titulo (el título va en la tabla), textos }
function guiaRotulo(G) {
  const p = !G.base && guiaDePortada(); if (!p) return null;
  const L = templateOf(p.c).props.faces[0].nodes.filter(n => n.type === 'image' && n.visible !== false && /^\{rotulo(_letras)?\}$/.test(n.src)).map(n => ({ n, v: p.d[n.src.slice(1, -1)] })).filter(x => x.v && assetByName(x.v));
  if (!L.length) return null;
  const x0 = Math.min(...L.map(l => l.n.x)), y0 = Math.min(...L.map(l => l.n.y)), w = Math.max(...L.map(l => l.n.x + l.n.w)) - x0, h = Math.max(...L.map(l => l.n.y + l.n.h)) - y0, pc = (v, t) => (v / t * 100).toFixed(3) + '%';
  // en la tabla: los textos cuyo centro cae dentro de ella
  const tabla = L.find(l => l.n.src === '{rotulo}')?.n, T = !tabla ? [] : templateOf(p.c).props.faces[0].nodes.filter(n => n.type === 'text' && n.visible !== false && /\{(ante)?titulo\}/.test(n.text)).map(n => cajaDe(n, p.d))
    .filter(n => { const x = n.x + n.w / 2, y = n.y + n.h / 2; return x > tabla.x && x < tabla.x + tabla.w && y > tabla.y && y < tabla.y + tabla.h; }).map(n => ({ ...n, baja: '', sube: '' })), textos = guiaRotuloTextos(G, p, T, x0, y0, w);
  return { r: w / h, titulo: textos.some(q => q.c === 'titulo' && (q.t.trim() || G.rotuloTxt?.[q.k])), textos, html: L.map(({ n, v }) => `<img src="${assetByName(v)}" style="left:${pc(n.x - x0, w)};top:${pc(n.y - y0, h)};width:${pc(n.w, w)};height:${pc(n.h, h)};object-fit:${n.fit === 'stretch' ? 'fill' : n.fit || 'contain'};object-position:${n.posX ?? 50}% ${n.posY ?? 50}%;opacity:${n.opacity ?? 1}${n.rot ? `;transform:rotate(${n.rot}deg)` : ''}">`).join('') + textos.map(q => q.html).join('') };
}
// v0.82 · Sin tocarlo, el rótulo ocupa todo el ancho del texto; a mano puede entrar en los márgenes
const guiaAnchoTexto = G => guiaHoja(G).w - 2 * (+G.margen || 0), guiaAnchoRot = G => Math.max(30, Math.min(GUIA_ROT_MAX, +G.rotuloMm || guiaAnchoTexto(G))), guiaAltoLogo = G => Math.max(10, Math.min(GUIA_LOGO_MAX, +G.logoMm || GUIA_LOGO));
const guiaSubeRot = G => Math.max(0, (+G.margen || 0) - 12); // el rótulo entra en el margen de arriba para quitar menos sitio al texto
const guiaRotCSS = (w, r) => `width:${w}mm;height:${(w / r).toFixed(2)}mm;margin-left:calc(50% - ${w / 2}mm)`;
// En la pestaña, encima de cada texto va un marco para cogerlo; el de la primera línea queda delante, que suele ser el pequeño
function guiaRotuloDentro(r, ed) {
  const cq = v => (v * 100).toFixed(3) + 'cqw';
  return r.html + (ed ? '<i class="gasa sw"></i><i class="gasa se"></i>' + r.textos.filter(q => q.tinta).sort((a, b) => (a.c === 'antetitulo') - (b.c === 'antetitulo')).map(q => `<div class="grt${GU.rtx === q.k ? ' on' : ''}" data-grt="${q.k}" title="${TR('Arrastra para moverlo, tira del punto para cambiar su tamaño o haz clic para escribir')}" style="left:${cq(q.tinta.x)};top:${cq(q.tinta.y)};width:${cq(q.tinta.w)};height:${cq(q.tinta.h)}"><i class="gasa se"></i></div>`).join('') : '');
}
function guiaRotuloHTML(G, ed) {
  const r = G.rotulo !== false && guiaRotulo(G); if (!r) return '';
  return `<div class="grotulo"${ed ? ` data-grot="${r.r}" title="${TR('Tira de un punto para cambiar el tamaño')}"` : ''} style="${guiaRotCSS(guiaAnchoRot(G), r.r)}">${guiaRotuloDentro(r, ed)}</div>`;
}
// Al salir el rótulo, o al cambiar su tamaño, se mueve el texto de la página 1: las cajas de imagen que estaban debajo de ese texto se recolocan en el hueco que queda, sin tocar las demás.
// G.rotuloPara = ancho para el que están colocadas (0 = sin rótulo). En la v0.63 solo se guardaba G.rotuloCajas, y el rótulo medía 110 mm si no se cambiaba.
function guiaRotuloCajas(G) {
  if (!guiaRotulo(G) || document.fonts.status !== 'loaded') return;
  const w = G.rotulo === false ? 0 : guiaAnchoRot(G), w0 = G.rotuloPara ?? (G.rotuloCajas ? Math.max(30, Math.min(guiaAnchoTexto(G), +G.rotuloMm || 110)) : 0);
  G.rotuloCajas = true; G.rotuloPara = w; if (w === w0) return;
  const L = (G.cajas || []).filter(c => c.pag === 1); if (!L.length) return;
  const [a, b] = [w0, w].map(x => guiaPaginas({ ...G, rotulo: x > 0, rotuloMm: x, cierre: false }, false)[0].cols || []), fin = c => c && c.bl.length ? c.y + c.h / GUIA_MM : 0;
  a.forEach((c, i) => {
    const t0 = fin(c), t1 = fin(b[i]), M = L.filter(k => k.x < c.x + c.w && k.x + k.w > c.x && k.y >= t0 - 1); if (!t0 || !t1 || Math.abs(t1 - t0) < .1 || !M.length) return;
    const y0 = Math.min(...M.map(k => k.y)), y1 = Math.max(...M.map(k => k.y + k.h)), n = t1 + Math.min(2, y0 - t0 > 0 ? y0 - t0 : 2), z = (y1 - n) / (y1 - y0);
    if (t1 > t0 ? y0 >= n || z < .4 : y0 - t0 > 6) return; // al bajar el texto, solo si estorba; al subir, solo si iban pegadas a él
    M.forEach(k => { k.y = +(n + (k.y - y0) * z).toFixed(1); k.h = +(k.h * z).toFixed(1); });
  });
}
// v0.82 · El logotipo y los textos del final pueden ser propios de la guía (G.cierreLogo, G.cierreNombre, G.cierreTexto); sin poner, los de la Portada. '' = nada
const GUIA_CIERRE = { cierreLogo: 'logo', cierreNombre: 'asociacion', cierreTexto: 'contacto' };
const guiaCierreV = (G, k) => (enIngles() && k !== 'cierreLogo' ? G[k + '_en'] : null) ?? G[k] ?? guiaDePortada()?.d[GUIA_CIERRE[k]] ?? '';
const guiaCierrePropio = G => Object.keys(GUIA_CIERRE).some(k => G[k] != null || G[k + '_en'] != null);
function guiaCierre(G, ed) {
  if (G.base || G.cierre === false) return '';
  const img = assetByName(guiaCierreV(G, 'cierreLogo')), a = guiaCierreV(G, 'cierreNombre').trim(), k = guiaCierreV(G, 'cierreTexto').trim(); if (!img && !a && !k) return '';
  return `${img ? `<div class="glogo"><img src="${img}">${ed ? '<i class="gasa ne"></i>' : ''}</div>` : ''}${a || k ? `<div class="gcont">${a ? `<b>${inline(a)}</b>` : ''}${unirLineas(k).split('\n').filter(l => l.trim()).map(l => `<span>${inline(l)}</span>`).join('')}</div>` : ''}`;
}
// Va abajo del todo en la última página, en la primera columna con sitio (sin texto ni cajas de imagen); si no cabe, en una página nueva
function guiaPonCierre(G, pags, ed) {
  const html = guiaCierre(G, ed); if (!html) return pags;
  const HJ = guiaHoja(G), m = +G.margen || 0, cols = +G.columnas === 2 ? 2 : 1, w = (HJ.w - 2 * m - (cols - 1) * 8) / cols, h = guiaAltoLogo(G), y = HJ.h - m - guiaPie(G) - h, i = pags.length - 1, u = pags[i];
  const libre = x => !u.cols.some(c => Math.abs(c.x - x) < 1 && c.y + c.h / GUIA_MM > y - 3) && !(G.cajas || []).some(c => c.pag === i + 1 && c.x < x + w && c.x + c.w > x && c.y < y + h && c.y + c.h > y);
  const x = u.cols && [...Array(cols)].map((_, c) => m + c * (w + 8)).find(libre);
  if (x == null || x === false) pags.push({ cols: [], cab: '', cierre: { html, x: m, y, w: HJ.w - 2 * m, h } }); else u.cierre = { html, x, y, w, h };
  return pags;
}
// v0.41 · El mapa de lugares ocupa su propia hoja: corta el texto en tramos y cada tramo se coloca por separado
function guiaPaginas(G, ed) {
  const pags = [], tramos = [[]];
  G.secciones.forEach(s => { if (s.tipo !== 'mapa') tramos[tramos.length - 1].push(s); else if (!s.oculta && guiaLugares(s).length) tramos.push(s, []); });
  let cab = true;
  tramos.forEach(t => {
    if (!Array.isArray(t)) return pags.push({ mapa: t });
    if (guiaBloques(G, ed, t).length) { pags.push(...guiaTramo(G, ed, t, cab)); cab = false; }
  });
  return guiaPonCierre(G, pags.length ? pags : guiaTramo(G, ed, [], true), ed);
}
function guiaTramo(G, ed, secs, conCab) {
  const HJ = guiaHoja(G), m = +G.margen || 0, cols = +G.columnas === 2 ? 2 : 1, hueco = 8, ancho = (HJ.w - 2 * m - (cols - 1) * hueco) / cols, bl = guiaBloques(G, ed, secs);
  const rot = conCab ? guiaRotuloHTML(G, ed) : '', sube = rot ? guiaSubeRot(G) : 0, cab = !conCab ? '' : `${rot}${G.titulo && !(rot && guiaRotulo(G).titulo) ? `<h1>${inline(guiaV(G, 'titulo'))}</h1>` : ''}${guiaV(G, 'subtitulo') ? `<div class="gsub">${inline(guiaV(G, 'subtitulo'))}</div>` : ''}`;
  const med = document.createElement('div'); med.className = 'gpag gmide' + guiaClases(G); med.style.cssText = guiaVars(G) + `width:${ancho}mm;`;
  med.innerHTML = `<div class="gb gcab" style="width:${HJ.w - 2 * m}mm">${cab}</div>` + bl.map(b => `<div class="gb">${b.h}</div>`).join(''); document.body.appendChild(med);
  const els = [...med.children], alto = el => el.getBoundingClientRect(), hCab = cab ? alto(els[0]).height - sube * GUIA_MM : 0, y0 = alto(els[0]).bottom, cortes = [];
  bl.forEach((b, i) => {
    const el = els[i + 1], r = alto(el); b.y = r.top - y0; b.f = r.bottom - y0;
    const hijos = [...el.querySelectorAll('p, h2, h3, tr')];
    hijos.forEach((p, j) => {
      const q = alto(p), cs = getComputedStyle(p), lh = parseFloat(cs.lineHeight), pt = parseFloat(cs.paddingTop) || 0, n = Math.round((q.height - pt - (parseFloat(cs.paddingBottom) || 0)) / lh);
      if (p.tagName === 'P' && n >= 4) for (let k = 2; k <= n - 2; k++) cortes.push({ y: q.top - y0 + pt + k * lh, b });
      if ((p.tagName === 'P' || p.tagName === 'TR') && j < hijos.length - 1) cortes.push({ y: q.bottom - y0, b });
    });
    if (!b.pega) cortes.push({ y: b.f, b });
  });
  med.remove(); cortes.sort((a, b) => a.y - b.y);
  const total = bl.length ? bl[bl.length - 1].f : 0, pags = []; let y = 0;
  do {
    const pg = { cols: [], cab: pags.length ? '' : cab, sube }, arriba = pags.length ? 0 : hCab, H = (HJ.h - 2 * m - guiaPie(G)) * GUIA_MM - arriba;
    for (let c = 0; c < cols && y < total - 0.5; c++) {
      const salto = bl.find(b => b.nueva && b.y > y + 0.5 && b.y <= y + H), lim = salto ? salto.y : y + H;
      let fin = total <= lim ? total : salto ? salto.y : null;
      if (fin == null) {
        let k = cortes.filter(x => x.y > y + 1 && x.y <= lim + 0.5).pop();
        // un recuadro que cabe entero en otra columna no se parte
        if (k && k.b.caja && k.y < k.b.f - 1 && k.b.y > y + 1 && k.b.f - k.b.y <= H * 0.6) k = cortes.filter(x => x.y > y + 1 && x.y <= k.b.y + 0.5).pop() || k;
        fin = k ? k.y : lim;
      }
      pg.cols.push({ x: m + c * (ancho + hueco), y: m + arriba / GUIA_MM, w: ancho, h: fin - y, bl: bl.filter(b => b.f > y + 0.5 && b.y < fin - 0.5).map(b => ({ h: b.h, id: b.s.id, t: b.y - y })) });
      y = fin; if (salto && Math.abs(fin - salto.y) < 0.5) break;
    }
    pags.push(pg);
  } while (y < total - 0.5 && pags.length < 200);
  return pags;
}
function guiaPagHTML(G, pg, i, ed) {
  if (pg.mapa) return G.base ? guiaMapaCarta(G, pg.mapa, i, ed) : guiaMapaHTML(G, pg.mapa, i, ed);
  return `<div class="rpage gpag${guiaClases(G)} ${hojaClase(G)}" style="${guiaVars(G)}">${guiaFondo(G)}${guiaCajasHTML(G, i, 0)}${pg.cab ? `<div class="gb gcab" style="position:absolute;left:${G.margen}mm;top:${G.margen - (pg.sube || 0)}mm;width:${guiaHoja(G).w - 2 * G.margen}mm">${pg.cab}</div>` : ''}
    ${pg.cols.map(c => `<div class="gcol" style="left:${c.x}mm;top:${c.y}mm;width:${c.w}mm;height:${c.h.toFixed(2)}px">${c.bl.map(b => `<div class="gb" data-gs="${b.id}" style="top:${b.t.toFixed(2)}px">${b.h}</div>`).join('')}</div>`).join('')}
    ${pg.cierre ? `<div class="gcierre"${ed ? ` data-gfin title="${TR('Clic para cambiar el logotipo y el texto')}"` : ''} style="left:${pg.cierre.x}mm;top:${pg.cierre.y.toFixed(2)}mm;width:${pg.cierre.w}mm;height:${pg.cierre.h}mm">${pg.cierre.html}</div>` : ''}${guiaNumHTML(G, i)}${guiaCajasHTML(G, i, 1)}${ed ? guiaCajasMarcos(G, i) : ''}</div>`;
}

// ---------- pestaña ----------
function guiaPortadaPanel(G) {
  const r = guiaRotulo(G), on = G.rotulo !== false, fin = G.cierre !== false, suf = IDIOMA === 'en' ? '_en' : '', logo = guiaCierreV(G, 'cierreLogo');
  const pz = [['', '(sin logotipo)'], ...Object.keys({ ...ASSETS, ...P.library }).sort().map(a => [a, a])]; if (logo && !pz.some(o => o[0] === logo)) pz.push([logo, logo + ' (no está en piezas)']);
  const tam = (k, l, v, min, max) => `<div class="gran gtam"><label>${l}</label><input type="range" data-gtam="${k}" min="${min}" max="${max}" value="${v}"><input type="number" data-gtam="${k}" min="${min}" max="${max}" value="${v}"></div>`;
  return `<label class="rchk"${r ? '' : ' style="opacity:.55" title="Pon un rótulo en la Portada (pestaña Otras) para que salga aquí"'}><input type="checkbox" data-gk="rotulo"${r && on ? ' checked' : ''}${r ? '' : ' disabled'}> Rótulo de la portada</label>
    ${r && on ? tam('rotuloMm', 'Ancho del rótulo (mm)', guiaAnchoRot(G), 30, GUIA_ROT_MAX) + (+G.rotuloMm ? '<div class="row"><button data-gauto>↔ Todo el ancho del texto</button></div>' : '') : ''}
    ${r && on && r.textos.length ? `<div class="grtxs"><div class="hint">Los textos de la tabla: escríbelos aquí y muévelos en la hoja. Solo cambian en la guía A4, la Portada no se toca.</div>
      ${r.textos.map(q => `<div class="field"><label>${GUIA_ROT_CAMPOS[q.c]}</label><input type="text" data-grx="${q.k}" value="${esc(q.t)}" style="width:100%"></div>
      <div class="gran gtam"><label>Tamaño (%)</label><input type="range" data-grs="${q.k}" min="${GUIA_ROT_TAM[0]}" max="${GUIA_ROT_TAM[1]}" value="${Math.round(q.s / q.s0 * 100)}"><input type="number" data-grs="${q.k}" min="${GUIA_ROT_TAM[0]}" max="${GUIA_ROT_TAM[1]}" value="${Math.round(q.s / q.s0 * 100)}"><button data-grc="${q.k}" title="Centrarlo en la tabla, a lo ancho">↔</button></div>`).join('')}
      <div class="row">${G.rotuloTxt ? '<button data-grport>↺ Volver a los de la Portada</button>' : ''}<button data-ga="portada">✎ Abrir la Portada</button></div></div>` : ''}
    <details class="rsecpan" data-si="_fin"${GU.abiertas.has('_fin') ? ' open' : ''}><summary><b>✉ Logotipo y contacto al final</b></summary>
      <label class="rchk"><input type="checkbox" data-gk="cierre"${fin ? ' checked' : ''}> Ponerlos en la última página</label>
      ${fin ? `<div class="field"><label>Logotipo (pieza)</label><select data-gcie="cierreLogo" style="width:100%">${regOpts(pz, logo)}</select></div>
      <div class="row"><button data-glogo>📁 Elegir un logotipo del ordenador…</button></div>
      ${tam('logoMm', 'Alto del logotipo (mm)', guiaAltoLogo(G), 10, GUIA_LOGO_MAX)}
      <div class="field"><label>Nombre (en negrita)</label><input type="text" data-gcie="cierreNombre${suf}" value="${esc(guiaCierreV(G, 'cierreNombre'))}" style="width:100%"></div>
      <div class="field"><label>Texto de contacto (correo, web…)</label><textarea data-linea data-gcie="cierreTexto${suf}" rows="3">${esc(guiaCierreV(G, 'cierreTexto'))}</textarea></div>
      ${guiaCierrePropio(G) && laPortada() ? '<div class="row"><button data-gdeport>↺ Volver a los de la Portada</button></div>' : ''}
      <div class="hint">Lo que cambies aquí es solo para la guía A4: la contraportada no se toca.</div>` : ''}</details>`;
}
// Tamaño del rótulo y del logotipo, a la vez que se mueve el mando; al soltar se vuelve a colocar el texto
function guiaTamVer(k, v) {
  const el = document.querySelector(k === 'rotuloMm' ? '#guia .grotulo' : '#guia .gcierre'); document.querySelectorAll(`#guiapan [data-gtam="${k}"]`).forEach(x => { if (x !== document.activeElement || x.type === 'range') x.value = v; }); if (!el) return;
  if (k === 'rotuloMm') el.style.cssText = guiaRotCSS(v, +el.dataset.grot); else { el.style.top = (parseFloat(el.style.top) + parseFloat(el.style.height) - v).toFixed(2) + 'mm'; el.style.height = v + 'mm'; }
}
const guiaTamPon = (G, k, v) => { G[k] = v; commit(); renderGuia(); renderInspector(); };
const guiaTamLim = (k, v) => Math.round(k === 'rotuloMm' ? Math.max(30, Math.min(GUIA_ROT_MAX, v)) : Math.max(10, Math.min(GUIA_LOGO_MAX, v)));
function guiaAbreFin() { const d = document.querySelector('#guiapan [data-si="_fin"]'); if (d) { d.open = true; GU.abiertas.add('_fin'); d.scrollIntoView({ block: 'nearest' }); } }
function bindPortadaPanel(q, G) {
  q.querySelectorAll('[data-gtam]').forEach(x => { const k = x.dataset.gtam; x.addEventListener('input', () => { if (x.type === 'range') guiaTamVer(k, +x.value); }); x.addEventListener('change', () => guiaTamPon(G, k, guiaTamLim(k, +x.value || 0))); });
  q.querySelectorAll('[data-gcie]').forEach(x => { const k = x.dataset.gcie;
    if (x.tagName === 'SELECT') return x.addEventListener('change', () => { G[k] = x.value; guiaCajaTodo(); });
    x.addEventListener('focus', () => { lastTA = x; }); x.addEventListener('input', () => { G[k] = x.value; clearTimeout(GU.t); GU.t = setTimeout(() => { if (P.guia !== G) return; commit(); if (TAB === 'guia' && MODE === 'graph') renderGuia(); }, 250); }); });
  const clic = (s, f) => { const b = q.querySelector(s); if (b) b.onclick = f; };
  clic('[data-gauto]', () => { delete G.rotuloMm; guiaCajaTodo(); });
  clic('[data-gdeport]', () => { Object.keys(GUIA_CIERRE).forEach(k => { delete G[k]; delete G[k + '_en']; }); guiaCajaTodo(); });
  clic('[data-glogo]', () => pickFiles('image/*', false, async ([f]) => { try { G.cierreLogo = await guiaCargaImagen(f); guiaCajaTodo(); } catch (x) { alert('No se puede leer esa imagen. Usa JPG, PNG, WEBP o SVG; los TIFF van en la carpeta piezas/.'); } }));
}
// v0.86 · Textos de la tabla del rótulo, solo en la guía
const GUIA_ROT_TAM = [30, 300];
const guiaRotTexto = (G, k) => guiaRotulo(G)?.textos.find(q => q.k === k);
// Guarda el cambio con el sitio y el tamaño enteros: a partir de ahí, mover el texto en la Portada ya no lo mueve en la guía
function guiaRotCambia(G, k, v) {
  const q = guiaRotTexto(G, k); if (!q) return; const r4 = x => +x.toFixed(4), n = { x: q.x, y: q.y, s: q.s, ...v }, lim = (x, a, b) => Math.max(a, Math.min(b, x));
  G.rotuloTxt = { ...G.rotuloTxt, [k]: { ...G.rotuloTxt?.[k], x: r4(lim(n.x, 0, 1)), y: r4(lim(n.y, 0, 1 / guiaRotulo(G).r)), s: +lim(n.s, q.s0 * GUIA_ROT_TAM[0] / 100, q.s0 * GUIA_ROT_TAM[1] / 100).toFixed(5) } };
}
function guiaRotPinta(G) { // solo la tabla, mientras se mueve algo
  const el = document.querySelector('#guia .grotulo'), r = el && guiaRotulo(G); if (!r) return; el.innerHTML = guiaRotuloDentro(r, true);
  r.textos.forEach(q => document.querySelectorAll(`#guiapan [data-grs="${q.k}"]`).forEach(x => { if (x !== document.activeElement) x.value = Math.round(q.s / q.s0 * 100); }));
}
function guiaRotElige(k) { if ((GU.rtx || null) === k) return; GU.rtx = k; document.querySelectorAll('#guia .grt').forEach(e => e.classList.toggle('on', e.dataset.grt === k)); }
function bindRotTextosPanel(q, G) {
  q.querySelectorAll('[data-grx]').forEach(x => { const k = x.dataset.grx, c = IDIOMA === 'en' ? 't_en' : 't';
    x.addEventListener('focus', () => { lastTA = x; guiaRotElige(k); });
    x.addEventListener('input', () => { G.rotuloTxt = { ...G.rotuloTxt, [k]: { ...G.rotuloTxt?.[k], [c]: x.value } }; guiaRotPinta(G); clearTimeout(GU.t); GU.t = setTimeout(() => { if (P.guia !== G) return; commit(); if (TAB === 'guia' && MODE === 'graph') renderGuia(); }, 250); }); });
  const tam = x => { const t = guiaRotTexto(G, x.dataset.grs); if (t && +x.value) { guiaRotCambia(G, t.k, { s: t.s0 * x.value / 100 }); guiaRotPinta(G); } };
  q.querySelectorAll('[data-grs]').forEach(x => { x.addEventListener('input', () => { if (x.type === 'range') tam(x); }); x.addEventListener('change', () => { tam(x); guiaCajaTodo(); }); });
  q.querySelectorAll('[data-grc]').forEach(b => { b.onclick = () => { const t = guiaRotTexto(G, b.dataset.grc); if (!t?.tinta) return; guiaRotCambia(G, t.k, { x: t.x + .5 - t.tinta.x - t.tinta.w / 2 }); guiaCajaTodo(); }; });
  const v = q.querySelector('[data-grport]'); if (v) v.onclick = () => { delete G.rotuloTxt; guiaCajaTodo(); };
}
// En la hoja: arrastrar un texto, tirar de su punto o, con un clic, escribirlo en el panel. Flechas: moverlo poco a poco
function bindGuiaRotTextos(host) {
  let ar = null;
  host.addEventListener('pointerdown', e => {
    const m = e.target.closest('.grt'); if (e.target.closest('.rtools')) return; if (!m || e.button) return guiaRotElige(null);
    document.activeElement?.blur?.(); const G = guia(), k = m.dataset.grt, el = m.closest('.grotulo'), q = guiaRotTexto(G, k); if (!q) return; guiaRotElige(k); // tras el blur puede haberse vuelto a pintar
    const p = guiaEnMM(e, el), b = m.getBoundingClientRect(); ar = { G, k, q, p, el, asa: !!e.target.closest('.gasa'), c: guiaEnMM({ clientX: (b.left + b.right) / 2, clientY: (b.top + b.bottom) / 2 }, el), mm: guiaAnchoRot(G), movido: false }; host.setPointerCapture(e.pointerId); e.preventDefault();
  });
  host.addEventListener('pointermove', e => {
    if (!ar) return; const el = document.querySelector('#guia .grotulo'); if (!el) return; const p = guiaEnMM(e, el), dx = p.x - ar.p.x, dy = p.y - ar.p.y, { G, k, q, c } = ar; if (!ar.movido && Math.hypot(dx, dy) < .6) return; ar.movido = true;
    guiaRotCambia(G, k, ar.asa ? { x: q.x, y: q.y, s: q.s * Math.hypot(Math.max(1, p.x - c.x), Math.max(1, p.y - c.y)) / Math.hypot(ar.p.x - c.x, ar.p.y - c.y) } : { x: q.x + dx / ar.mm, y: q.y + dy / ar.mm }); guiaRotPinta(G);
  });
  const suelta = e => {
    const a = ar; ar = null; if (!a || P.guia !== a.G) return; if (a.movido) return guiaCajaTodo(); if (e.type === 'pointercancel') return;
    const x = document.querySelector(`#guiapan [data-grx="${a.k}"]`); if (x) { x.scrollIntoView({ block: 'nearest' }); x.focus(); }
  };
  host.addEventListener('pointerup', suelta); host.addEventListener('pointercancel', suelta);
  document.addEventListener('keydown', e => {
    if (TAB !== 'guia' || MODE !== 'graph' || !GU.rtx || GU.caja || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') return guiaRotElige(null); const G = guia(), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], q = d && !guiaEsCarta() && guiaRotTexto(G, GU.rtx); if (!q) return;
    e.preventDefault(); const f = (e.shiftKey ? 5 : .5) / guiaAnchoRot(G); guiaRotCambia(G, q.k, { x: q.x + d[0] * f, y: q.y + d[1] * f }); guiaRotPinta(G); clearTimeout(GU.tc); GU.tc = setTimeout(() => { if (P.guia === G) guiaCajaTodo(); }, 400);
  });
}
// En la hoja: tirar de los puntos del rótulo y del logotipo
function bindGuiaRotulo(host) {
  let ar = null;
  host.addEventListener('pointerdown', e => {
    const asa = e.target.closest('.gasa'); if (!asa || e.button || asa.closest('.grt')) return;
    const k = asa.closest('.grotulo') ? 'rotuloMm' : 'logoMm', G = guia(); ar = { k, G, el: asa, p: guiaEnMM(e, asa), v0: k === 'rotuloMm' ? guiaAnchoRot(G) : guiaAltoLogo(G), v: null, s: asa.classList.contains('sw') ? -1 : 1 };
    host.setPointerCapture(e.pointerId); e.preventDefault();
  });
  host.addEventListener('pointermove', e => {
    if (!ar) return; const p = guiaEnMM(e, ar.el), d = ar.k === 'rotuloMm' ? (p.x - ar.p.x) * 2 * ar.s : ar.p.y - p.y; if (ar.v == null && Math.abs(d) < 1) return;
    ar.v = guiaTamLim(ar.k, ar.v0 + d); guiaTamVer(ar.k, ar.v);
  });
  const suelta = () => { const a = ar; ar = null; if (a && a.v != null && P.guia === a.G) guiaTamPon(a.G, a.k, a.v); };
  host.addEventListener('pointerup', suelta); host.addEventListener('pointercancel', suelta);
  host.addEventListener('click', e => { if (e.target.closest('[data-gfin]') && !e.target.closest('.gasa')) guiaAbreFin(); });
}
const guiaZoom = () => { if (guiaEsCarta()) return GU.zoomC || 1.5; if (GU.zoom) return GU.zoom; const h = $('#guia'), w = h ? h.clientWidth - 40 : 800; return Math.max(0.3, Math.min(1.6, w / (REG_A4.w * GUIA_MM))); };
function renderGuia() {
  const G = guia(), host = $('#guia'); if (!host) return; if (guiaEsCarta()) return renderGuiaCarta(host); guiaRotuloCajas(G); const pags = guiaPaginas(G, true), st = host.scrollTop;
  host.innerHTML = `<div class="rtools"><button data-gz="-">−</button><span>${Math.round(guiaZoom() * 100)} %</span><button data-gz="+">+</button><button data-gz="0" title="Ajustar al ancho">⤢</button><span class="suave">${pags.length} página${pags.length > 1 ? 's' : ''} · clic en un texto para editarlo. Las secciones sin texto no salen en el PDF.</span></div>
    <div class="rpages" style="zoom:${guiaZoom()}">${pags.map((pg, i) => `<div class="rpagewrap" data-gp="${i}"><div class="rpagelbl">Página ${i + 1}</div>${guiaPagHTML(G, pg, i, true)}</div>`).join('')}</div>`;
  host.scrollTop = st; guiaMapaMarca();
}
function bindGuia() {
  const host = $('#guia'); bindGuiaMapa(host); bindGuiaCajas(host); bindGuiaRotulo(host); bindGuiaRotTextos(host);
  host.addEventListener('click', e => {
    const z = e.target.closest('[data-gz]');
    if (z) { const cur = guiaZoom(); GU[guiaEsCarta() ? 'zoomC' : 'zoom'] = z.dataset.gz === '0' ? 0 : Math.max(0.3, Math.min(3, cur * (z.dataset.gz === '+' ? 1.15 : 1 / 1.15))); return renderGuia(); }
    const sp = e.target.closest('[data-salto]'); if (sp) return guiaPonSalto(sp.dataset.salto, sp.dataset.n == null ? null : +sp.dataset.n);
    const tp = e.target.closest('[data-gtapa]'); if (tp) return irACarta(tp.dataset.gtapa);
    const b = e.target.closest('[data-gs], [data-gm]'); if (!b) return; const sid = b.dataset.gs || b.dataset.gm;
    const d = document.querySelector(`#guiapan [data-si="${sid}"]`); if (!d) return;
    d.open = true; GU.abiertas.add(sid); d.scrollIntoView({ block: 'nearest' }); if (b.dataset.gm) return; (d.querySelector('textarea') || d.querySelector('input'))?.focus();
  });
  window.addEventListener('resize', () => { if (TAB === 'guia' && MODE === 'graph' && !GU.zoom) renderGuia(); });
}
function guiaSecPanel(s, i, n) {
  const en = IDIOMA === 'en', suf = en ? '_en' : '', ref = k => en && s[k] ? `<div class="esref">${esc(s[k])}</div>` : '';
  const pz = [['', '(ninguna)'], ...Object.keys(ASSETS).sort().map(a => [a, a])];
  const cuerpo = s.tipo === 'imagen' ? `<div class="field"><label>Imagen (pieza)</label><select data-sk="imagen" style="width:100%">${regOpts(pz.some(o => o[0] === s.imagen) || !s.imagen ? pz : [...pz, [s.imagen, s.imagen + ' (no está en piezas)']], s.imagen || '')}</select></div><div class="row"><label>Alto (mm) <input type="number" data-sk="alto" value="${esc(s.alto)}" min="10" max="250"></label></div>${guiaEsCarta() ? `<div class="field"><label>En tamaño carta, este texto en vez de la imagen</label>${ref('textoC')}<textarea data-linea data-sk="textoC${suf}" rows="5" placeholder="Vacío = sale la imagen, reducida&#10;Tabla: | una | dos |">${esc(s['textoC' + suf] || '')}</textarea></div>` : ''}`
    : `<div class="field"><label>${s.tipo === 'aviso' ? 'Texto del aviso' : 'Título'}</label>${ref('titulo')}<div class="gtitcol"><input type="text" data-sk="titulo${suf}" value="${esc(s['titulo' + suf] || '')}" placeholder="${en ? esc(guiaFijo(s.titulo) || '') : ''}">${guiaCampoColor(s)}</div></div>` + (s.tipo === 'aviso' ? '' : `<div class="field"><label>Texto</label>${ref('texto')}<textarea data-linea data-sk="texto${suf}" rows="9">${esc(s['texto' + suf] || '')}</textarea></div>`);
  if (s.tipo === 'mapa') return guiaMapaPanel(s, i, n, ref, suf);
  return `<details class="rsecpan" data-si="${s.id}"${GU.abiertas.has(s.id) ? ' open' : ''}><summary><b>${esc(GUIA_TIPOS[s.tipo].replace(/ \(.*/, ''))}</b>${s.titulo && s.tipo !== 'aviso' && s.titulo !== GUIA_TIPOS[s.tipo].replace(/ \(.*/, '') ? ' · ' + esc(s.titulo) : ''}${guiaMarcaSec(s)}</summary>
    <label class="rchk"><input type="checkbox" data-sk="${guiaEsCarta() ? 'nuevaC' : 'nueva'}"${guiaNueva(guiaVer(), s) ? ' checked' : ''}> ${guiaEsCarta() ? 'Empieza en otra cara, delante' : 'Salto de página delante'} ${s.tipo === 'imagen' ? 'de la imagen' : 'del título'}</label>${cuerpo}
    ${s.tipo === 'resolucion' ? `<div class="row"><label class="rchk"><input type="checkbox" data-resf="si"${s.fondo ? ' checked' : ''}> Fondo de color</label>${s.fondo ? `<input type="color" data-resf="fondo" value="${esc(s.fondo)}"><label>Transparencia <input type="range" data-resf="transp" min="0" max="100" step="5" value="${s.transp ?? 60}" title="${s.transp ?? 60} %"></label>` : ''}<button data-sa="restodas" title="Pone este mismo fondo en todas las resoluciones">Igual en todas</button></div>` : ''}
    ${s.tipo === 'preparacion' ? `<label class="rchk"><input type="checkbox" data-sk="conjuntos"${s.conjuntos ? ' checked' : ''}> Poner los conjuntos de Encuentros del escenario, con su icono</label>` : ''}
    ${s.tipo === 'aviso' || s.tipo === 'imagen' ? '' : `<div class="row"><label>Tipo <select data-sk="tipo">${regOpts(Object.entries(GUIA_TIPOS).filter(([k]) => !['aviso', 'imagen', 'mapa'].includes(k)), s.tipo)}</select></label></div>`}
    <div class="row"><button data-sa="up"${i ? '' : ' disabled'}>▲ Subir</button><button data-sa="down"${i < n - 1 ? '' : ' disabled'}>▼ Bajar</button><button data-sa="dup">⧉ Duplicar</button><button data-sa="del" class="danger">✕ Quitar</button></div></details>`;
}
function renderGuiaPanel(p) {
  const pags = document.querySelectorAll('#guia .rpagewrap').length;
  const G = guia(), carta = guiaEsCarta(), en = IDIOMA === 'en', suf = en ? '_en' : '', fonts = Object.keys(FONTS).filter(f => !/^(AHIcons|ArkhamIcons2)$/.test(f)).map(f => [f, f]), piezas = [['', '(ninguna)'], ...Object.keys(ASSETS).sort().map(a => [a, a])];
  const campo = (k, l) => `<div class="field"><label>${l}</label>${en && G[k] ? `<div class="esref">${esc(G[k])}</div>` : ''}<input type="text" data-gk="${k + suf}" value="${esc(G[k + suf] || '')}" placeholder="${en ? esc(guiaFijo(G[k]) || '') : ''}" style="width:100%"></div>`;
  p.innerHTML = `<div id="guiapan"><h3>Guía de campaña</h3>${en ? '<div class="avisoEN">Estás escribiendo la guía en <b>inglés</b>. Las secciones son las mismas en los dos idiomas.</div>' : ''}
    ${guiaFormatoHTML(G)}${carta ? guiaCartaPanel(G) : `<div class="row"><button class="primary" data-ga="pdf" title="Abre la impresión: elige «Guardar como PDF». Tamaño A4, sin márgenes de impresora">🖨 Crear PDF A4</button></div>`}
    ${campo('titulo', 'Título')}${campo('subtitulo', 'Subtítulo (nombre de la campaña o del escenario)')}
    <label class="rchk" title="Crea una hoja con los Lugares y sus flechas, tal como están en la pestaña Lugares"><input type="checkbox" data-mapaon${G.secciones.some(s => s.tipo === 'mapa' && !s.oculta) ? ' checked' : ''}> 🗺 Incluir el mapa de lugares (${carta ? 'solo con los iconos' : 'hoja A4 automática'})</label>
    ${carta ? '' : guiaPortadaPanel(G)}
    <div class="gpal"></div>
    <div class="hint"><b># </b> título pequeño · <b>&gt; </b> narración · <b>-- </b> viñeta · <b>| a | b |</b> tabla · <b>---</b> (sola en una línea) salto de página${carta ? ' de la A4: en las cartas no cuenta' : ''}. El texto pasa solo de página. Para que un título empiece ${carta ? 'cara' : 'página'}, pasa el ratón por él en la hoja y pulsa «+ Salto de página».</div>
    <h3>Secciones</h3><div>${G.secciones.map((s, i) => guiaSecPanel(s, i, G.secciones.length)).join('')}</div>
    <div class="row"><select id="gnueva">${regOpts(Object.entries(GUIA_TIPOS), 'texto')}</select><button data-ga="add">+ Añadir sección</button></div>
    ${carta ? '<h3>Cajas de imagen</h3><div class="hint">Las cajas de imagen solo salen en la guía A4. Siguen guardadas: vuelve a A4 para verlas.</div>' : guiaCajasPanel(G, pags)}
    <h3>Aspecto</h3>
    <div class="row"><label>Títulos <select data-gk="fuenteTit">${regOpts(fonts, G.fuenteTit)}</select></label><label>Texto <select data-gk="fuenteTxt">${regOpts(fonts, G.fuenteTxt)}</select></label></div>
    ${carta ? guiaCartaAspecto(G) : `<div class="row"><label>Letra (pt) <input type="number" data-gk="cuerpo" value="${esc(G.cuerpo)}" min="7" max="16" step="0.5"></label><label>Columnas <select data-gk="columnas">${regOpts([[1, '1'], [2, '2']], G.columnas)}</select></label><label>Margen (mm) <input type="number" data-gk="margen" value="${esc(G.margen)}" min="5" max="40"></label></div>`}
    <div class="row"><label>Color de los títulos <input type="color" data-gk="colorTit" value="${esc(G.colorTit || GUIA_TIT)}"></label><label title="El aviso, las resoluciones y los textos que van con ellas">En las resoluciones <input type="color" data-gk="colorRes" value="${esc(G.colorRes || GUIA_RES)}"></label><label class="rchk"><input type="checkbox" data-gk="lineaTit"${G.lineaTit !== false ? ' checked' : ''}> Línea bajo los títulos</label></div>
    <div class="row"><label class="rchk"><input type="checkbox" data-gk="numeros"${G.numeros ? ' checked' : ''}> Números de página</label><label>Círculo <input type="color" data-gk="numColor" value="${esc(G.numColor || GUIA_NUM)}"></label>${carta ? '' : `<label>Tamaño (pt) <input type="number" data-gk="numPt" value="${guiaNum(G).pt}" min="8" max="30"></label>`}</div>
    ${carta ? '' : `<div class="row"><label class="rchk"><input type="checkbox" data-gk="papel"${G.papel ? ' checked' : ''}> Papel envejecido (sin imagen de fondo)</label><label class="rchk"><input type="checkbox" data-gk="fondoMarco"${G.fondoMarco !== false ? ' checked' : ''}> Fondo con marco</label></div>
    <div class="field"><label>Imagen de fondo (pieza)</label><select data-gk="fondo" style="width:100%">${regOpts(piezas.some(o => o[0] === G.fondo) || !G.fondo ? piezas : [...piezas, [G.fondo, G.fondo + ' (no está en piezas)']], G.fondo)}</select></div>`}</div>`;
  const q = p.firstElementChild; iconPalette(q.querySelector('.gpal')); guiaPaletaCol(q); bindCajasPanel(q, G); if (!carta) { bindPortadaPanel(q, G); bindRotTextosPanel(q, G); }
  const val = el => el.dataset.sk === 'cara' ? +el.value : el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value || 0 : el.value, sec = el => G.secciones.find(s => s.id === el.closest('[data-si]')?.dataset.si);
  const luego = full => { clearTimeout(GU.t); if (full) { commit(); renderGuia(); renderGuiaPanel(p); } else GU.t = setTimeout(() => { if (P.guia !== G) return; commit(); if (TAB === 'guia' && MODE === 'graph') renderGuia(); }, 250); };
  q.querySelectorAll('details[data-si]').forEach(d => d.addEventListener('toggle', () => d.open ? GU.abiertas.add(d.dataset.si) : GU.abiertas.delete(d.dataset.si)));
  q.querySelectorAll('textarea:not([data-gcie]), input[data-sk^=titulo], input[data-gk^=titulo], input[data-gk^=subtitulo]').forEach(ta => { ta.addEventListener('focus', () => { lastTA = ta; }); ta.addEventListener('input', () => { // también cuando inserta un icono la paleta
    const o = ta.dataset.gk ? G : sec(ta), k = ta.dataset.gk || ta.dataset.sk; if (/_en$/.test(k) && !ta.value) delete o[k]; else o[k] = ta.value; luego(false); }); });
  q.addEventListener('change', e => {
    if (e.target.closest('[data-caja]')) return; // cajas de imagen: bindCajasPanel
    if (e.target.dataset.resf != null) { const s = sec(e.target), k = e.target.dataset.resf; if (k === 'si') { if (e.target.checked) { s.fondo = s.fondo || '#306661'; s.transp = s.transp ?? 70; } else delete s.fondo; } else s[k] = k === 'transp' ? +e.target.value : e.target.value; return luego(true); }
    if (guiaCartaCambia(G, e.target)) return luego(true);
    if (e.target.dataset.mapaon != null) { guiaMapaPon(G, e.target.checked); return luego(true); }
    if (e.target.dataset.ml) { const s = sec(e.target), id = e.target.dataset.ml, f = (s.fuera || []).filter(x => x !== id); if (!e.target.checked) f.push(id); if (f.length) s.fuera = f; else delete s.fuera; GU.lugares = s.id; return luego(true); }
    if (e.target.dataset.mz != null) { const s = sec(e.target), v = guiaVista(s); s.vista = { ...v, z: Math.max(.2, Math.min(5, (+e.target.value || 100) / 100)) }; return luego(true); }
    const el = e.target, k = el.dataset.gk || el.dataset.sk; if (!k || /^(titulo|subtitulo|texto)/.test(k)) return;
    const o = el.dataset.gk ? G : sec(el); o[k] = val(el); if (k === 'margen') o[k] = Math.max(5, Math.min(40, o[k])); if (k === 'cuerpo') o[k] = Math.max(7, Math.min(16, o[k])); luego(true);
  });
  q.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const L = G.secciones, s = sec(b), i = L.indexOf(s);
    if (b.dataset.ga === 'pdf') return imprimeGuia();
    if (b.dataset.ga === 'cmyk') return exportGuiaCMYK();
    if (b.dataset.ga === 'portada') return portadaAdd();
    if (b.dataset.gf) { if (guiaFormato(G) === b.dataset.gf) return; G.formato = b.dataset.gf; GU.caja = GU.mapa = null; return luego(true); }
    if (b.dataset.ga === 'add') { const n = guiaSec(q.querySelector('#gnueva').value); GU.abiertas.add(n.id); L.push(n); return luego(true); }
    if (b.dataset.sa === 'restodas') { L.forEach(x => { if (x.tipo !== 'resolucion') return; if (s.fondo) { x.fondo = s.fondo; x.transp = s.transp; } else delete x.fondo; }); return luego(true); }
    if (b.dataset.sa === 'sincolor') { delete s.colorTit; return luego(true); }
    if (b.dataset.sa === 'ajusta') { s.vista = null; return luego(true); }
    if (b.dataset.sa === 'up' && i > 0) { L.splice(i - 1, 0, L.splice(i, 1)[0]); return luego(true); }
    if (b.dataset.sa === 'down') { L.splice(i + 1, 0, L.splice(i, 1)[0]); return luego(true); }
    if (b.dataset.sa === 'dup') { const c = { ...clone(s), id: regId() }; GU.abiertas.add(c.id); L.splice(i + 1, 0, c); return luego(true); }
    if (b.dataset.sa === 'del' && (!s.texto || confirm(`¿Quitar la sección «${s.titulo || GUIA_TIPOS[s.tipo]}» con su texto?`))) { L.splice(i, 1); return luego(true); }
  });
}
// v0.48 · Las cartas del mapa salen muy pequeñas: sus imágenes se reducen a unos 400 ppp de lo que miden en la hoja (si no, el PDF pesa el doble)
async function guiaAligera(html) {
  const t = document.createElement('template'); t.innerHTML = html; const hechas = new Map();
  for (const mapa of t.content.querySelectorAll('.gmapa')) for (const im of mapa.querySelectorAll('.mcard img')) {
    const k = parseFloat(mapa.style.getPropertyValue('--k')) || 1, max = Math.round(Math.max(200, parseFloat(im.closest('.mcard').style.height) * k / 96 * 400 * 1.2)), src = im.getAttribute('src'), clave = max + src;
    if (!hechas.has(clave)) hechas.set(clave, await guiaReduce(src, max));
    im.src = hechas.get(clave);
  }
  return t.innerHTML;
}
async function guiaReduce(src, max) {
  try {
    const im = new Image(); im.src = src; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight, k = max / Math.max(w, h); if (!w || k >= .8) return src;
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, cv.width, cv.height); return cv.toDataURL('image/png');
  } catch (e) { return src; }
}
async function imprimeGuia() {
  if (guiaEsCarta()) return imprimeGuiaCarta();
  const G = guia(); clearTimeout(GU.t); commit(); await document.fonts.ready;
  status('Preparando el PDF de la guía…'); GU.horno = await guiaHorno(G); let h; try { h = guiaPaginas(G, false).map((pg, i) => guiaPagHTML(G, pg, i)).join(''); } finally { GU.horno = null; }
  await imprimeA4(await guiaAligera(h), 'Preparando el PDF de la guía…');
}

// ---------- v0.41 · hoja con el mapa de lugares ----------
// Sale de la pestaña Lugares (posiciones y flechas) cada vez que se pinta, así que siempre está al día.
// s.vista = { z, x, y }: tamaño respecto al que cabe en la hoja y desplazamiento del centro en mm. null = centrado y ajustado.
const MAPA_BORDE = 30; // px del tablero alrededor de las cartas
const guiaVista = s => s.vista || { z: 1, x: 0, y: 0 };
const guiaGrupos = () => P.nodes.filter(n => n.kind === 'lugares');
// s.fuera = ids de los lugares que no salen en este mapa (sin la lista salen todos)
function guiaLugaresTodos(s) { const g = s.grupo && gnode(s.grupo), pos = board('mapa').pos; return P.nodes.filter(n => n.kind === 'lugar' && pos[n.id] && (!g || grupoDe(n) === g)); }
const guiaLugares = s => guiaLugaresTodos(s).filter(n => !(s.fuera || []).includes(n.id));
function guiaMapaPon(G, si) {
  const ms = G.secciones.filter(s => s.tipo === 'mapa');
  if (ms.length) return ms.forEach(s => { if (si) delete s.oculta; else s.oculta = true; });
  if (!si) return;
  const i = G.secciones.findIndex(s => s.tipo === 'aviso' || s.tipo === 'resolucion'), n = guiaSec('mapa');
  G.secciones.splice(i < 0 ? G.secciones.length : i, 0, n); GU.abiertas.add(n.id);
  if (!guiaLugares(n).length) status('Aún no hay lugares: el mapa saldrá en la guía cuando los pongas en la pestaña Lugares.');
}
// Cartas y flechas a tamaño del tablero. En pantalla se reutiliza mientras no cambien las cartas; al imprimir se hace de nuevo (ids propios).
function guiaMapaDentro(s, ls, g, ed) {
  const clave = ed && JSON.stringify([enIngles(), s.cara, s.grupo, s.fuera, { ...P, guia: 0, registro: 0, view: 0, library: Object.keys(P.library || {}) }, Object.values(ASSETS)]), c = ed && GU.cache.get(s.id);
  if (c && c.clave === clave) return c.html;
  const M = MAPA_BORDE, W = g.w + 2 * M, H = g.h + 2 * M, id = 'mpg' + (++GU.n), h = document.createElement('div');
  h.className = 'gmapa'; h.style.cssText = `left:-99999px;top:0;width:${W}px;height:${H}px`;
  h.innerHTML = `<svg class="mflechas" width="${W}" height="${H}" viewBox="${g.x0 - M} ${g.y0 - M} ${W} ${H}">${mapaFlechas(g, g.box, 10, 7, '#3c3a36').replace('id="mpa"', `id="${id}"`).replaceAll('url(#mpa)', `url(#${id})`)}</svg>` +
    ls.map(c => { const B = g.box[c.id], r = resolveCard(c), S = sizeOf(r); return `<div class="mcard" style="left:${B.x - g.x0 + M}px;top:${B.y - g.y0 + M}px;width:${B.w}px;height:${B.h}px"><div class="card" style="width:${S.w}px;height:${S.h}px;transform:scale(${B.w / S.w})">${cardHTML(r, Math.min(+s.cara || 0, r.faces.length - 1))}</div></div>`; }).join('');
  document.body.appendChild(h); h.querySelectorAll('.card').forEach(autofit); h.querySelectorAll('[data-over]').forEach(e => delete e.dataset.over);
  const html = h.innerHTML; h.remove(); if (ed) GU.cache.set(s.id, { clave, html });
  return html;
}
// Medidas del mapa en la hoja: centro (mm), giro y escala de px del tablero a px de pantalla
function guiaMapaCaja(G, s, g) {
  const m = +G.margen || 0, alto = guiaV(s, 'titulo').trim() ? 14 : 0, aw = REG_A4.w - 2 * m, ah = REG_A4.h - 2 * m - alto - guiaPie(G), W = g.w + 2 * MAPA_BORDE, H = g.h + 2 * MAPA_BORDE, v = guiaVista(s);
  return { W, H, cx: m + aw / 2 + v.x, cy: m + alto + ah / 2 + v.y, k: Math.min(aw * GUIA_MM / (s.giro ? H : W), ah * GUIA_MM / (s.giro ? W : H)) * v.z };
}
const guiaMapaCSS = (s, c) => `left:${c.cx.toFixed(3)}mm;top:${c.cy.toFixed(3)}mm;width:${c.W}px;height:${c.H}px;--k:${c.k};transform:translate(-50%,-50%) ${s.giro ? 'rotate(90deg) ' : ''}scale(${c.k})`;
function guiaMapaHTML(G, s, i, ed) {
  const ls = guiaLugares(s), g = mapaGeo(ls), tit = guiaV(s, 'titulo').trim();
  return `<div class="rpage gpag gmhoja${G.lineaTit !== false ? ' glin' : ''} ${hojaClase(G)}" style="${guiaVars(G)}">${hojaFondo(G)}${guiaCajasHTML(G, i, 0)}<div class="gmapa" data-gm="${s.id}" style="${guiaMapaCSS(s, guiaMapaCaja(G, s, g))}">${guiaMapaDentro(s, ls, g, ed)}${ed ? ['nw', 'ne', 'sw', 'se'].map(q => `<i class="gmasa ${q}"></i>`).join('') : ''}</div>
    ${tit ? `<div class="gmtit" style="left:${G.margen}mm;top:${G.margen}mm;width:${REG_A4.w - 2 * G.margen}mm"><h2${guiaEstTit(G, s)}>${inline(tit)}</h2></div>` : ''}${guiaNumHTML(G, i)}${guiaCajasHTML(G, i, 1)}${ed ? guiaCajasMarcos(G, i) : ''}</div>`;
}
function guiaMapaPanel(s, i, n, ref, suf) {
  const gs = guiaGrupos(), v = guiaVista(s), todos = guiaLugaresTodos(s), nl = todos.length, sale = guiaLugares(s).length;
  return `<details class="rsecpan" data-si="${s.id}"${GU.abiertas.has(s.id) ? ' open' : ''}><summary><b>🗺 Mapa de lugares</b>${s.oculta ? ' · no se incluye' : ''}</summary>
    <div class="field"><label>Título</label>${ref('titulo')}<div class="gtitcol"><input type="text" data-sk="titulo${suf}" value="${esc(s['titulo' + suf] || '')}">${guiaCampoColor(s)}</div></div>
    <div class="hint">${nl ? 'Se hace solo con la pestaña <b>Lugares</b>. En la hoja: <b>arrastra</b> para moverlo; tira de una <b>esquina</b> o usa la <b>rueda</b> (con el mapa marcado) para cambiar su tamaño.' : '⚠ No hay lugares en la pestaña <b>Lugares</b>: la hoja saldrá cuando los haya.'}</div>
    <div class="row"><label>Lugares <select data-sk="cara">${regOpts([[0, 'Sin revelar'], [1, 'Revelados']], +s.cara || 0)}</select></label><label>Tamaño (%) <input type="number" data-mz value="${Math.round(v.z * 100)}" min="20" max="500" step="5"></label></div>
    ${gs.length > 1 ? `<div class="row"><label>Grupo <select data-sk="grupo">${regOpts([['', 'Todos los lugares'], ...gs.map((g, j) => [g.id, g.props.nombre || 'Lugares ' + (j + 1)])], s.grupo || '')}</select></label></div>` : ''}
    ${nl ? `<details class="gmlug"${GU.lugares === s.id ? ' open' : ''}><summary>Lugares que salen (${sale} de ${nl})</summary>${todos.map(c => `<label class="rchk"><input type="checkbox" data-ml="${c.id}"${(s.fuera || []).includes(c.id) ? '' : ' checked'}> ${esc(cardTitle(c))}</label>`).join('')}</details>${sale ? '' : '<div class="hint">⚠ No has dejado ningún lugar: la hoja del mapa no sale.</div>'}` : ''}
    <label class="rchk"><input type="checkbox" data-sk="giro"${s.giro ? ' checked' : ''}> Girar el mapa 90° (más grande si es ancho)</label>
    <div class="row"><button data-sa="ajusta">⤢ Centrar y ajustar</button></div>
    <div class="row"><button data-sa="up"${i ? '' : ' disabled'}>▲ Subir</button><button data-sa="down"${i < n - 1 ? '' : ' disabled'}>▼ Bajar</button><button data-sa="dup">⧉ Duplicar</button><button data-sa="del" class="danger">✕ Quitar</button></div></details>`;
}
// punto del ratón en mm de la hoja (vale tanto si el navegador mide la hoja ampliada como sin ampliar)
const guiaEnMM = (e, el) => { const z = guiaZoom(), r = el.closest('.rpage').getBoundingClientRect(), f = REG_A4.w * GUIA_MM * z / r.width, mm = GUIA_MM * z; return { x: (e.clientX - r.left * f) / mm, y: (e.clientY - r.top * f) / mm }; };
const guiaMapaMarca = () => document.querySelectorAll('#guia .gmapa').forEach(el => el.classList.toggle('on', el.dataset.gm === GU.mapa));
function bindGuiaMapa(host) {
  let ar = null, tr = null;
  const secDe = el => guia().secciones.find(s => s.id === el.dataset.gm);
  const pinta = (el, s) => { const on = el.classList.contains('on'); el.style.cssText = guiaMapaCSS(s, guiaMapaCaja(guia(), s, mapaGeo(guiaLugares(s)))); el.classList.toggle('on', on); const z = document.querySelector(`#guiapan [data-si="${s.id}"] [data-mz]`); if (z) z.value = Math.round(guiaVista(s).z * 100); };
  const enMM = guiaEnMM;
  const escala = z => Math.max(.2, Math.min(5, z));
  host.addEventListener('pointerdown', e => {
    if (e.target.closest('.rtools')) return;
    const el = e.target.closest('.gmapa'); GU.mapa = el ? el.dataset.gm : null; guiaMapaMarca(); if (!el || e.button) return;
    const s = secDe(el), p = enMM(e, el), G = guia(), c = guiaMapaCaja(G, s, mapaGeo(guiaLugares(s)));
    ar = { el, s, p, G, v: { ...guiaVista(s) }, c, asa: e.target.closest('.gmasa'), movido: false }; host.setPointerCapture(e.pointerId); e.preventDefault();
  });
  host.addEventListener('pointermove', e => {
    if (!ar) return; const p = enMM(e, ar.el), dx = p.x - ar.p.x, dy = p.y - ar.p.y; if (!ar.movido && Math.hypot(dx, dy) < .6) return; ar.movido = true;
    if (ar.asa) ar.s.vista = { ...ar.v, z: escala(ar.v.z * Math.hypot(p.x - ar.c.cx, p.y - ar.c.cy) / Math.max(1, Math.hypot(ar.p.x - ar.c.cx, ar.p.y - ar.c.cy))) };
    else ar.s.vista = { ...ar.v, x: ar.v.x + dx, y: ar.v.y + dy };
    pinta(ar.el, ar.s);
  });
  const suelta = () => { if (ar && ar.movido && P.guia === ar.G) commit(); ar = null; };
  host.addEventListener('pointerup', suelta); host.addEventListener('pointercancel', suelta);
  host.addEventListener('wheel', e => {
    const el = e.target.closest('.gmapa.on'); if (!el || e.ctrlKey) return; e.preventDefault();
    const s = secDe(el), v = guiaVista(s), G = guia(), c = guiaMapaCaja(G, s, mapaGeo(guiaLugares(s))), p = enMM(e, el), z = escala(v.z * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .0012)), f = z / v.z;
    s.vista = { z, x: v.x + (p.x - c.cx) * (1 - f), y: v.y + (p.y - c.cy) * (1 - f) }; pinta(el, s); // el punto bajo el ratón no se mueve
    clearTimeout(tr); tr = setTimeout(() => { if (P.guia === G) commit(); }, 400);
  }, { passive: false });
}

// ---------- v0.45 · iconos de las colecciones en el texto ----------
function guiaPaletaCol(q) {
  const cs = P.nodes.filter(n => n.kind === 'coleccion' && n.props.nombre && assetByName(n.props.icono)).map(n => [n.props.nombre, n.props.icono]), r = referencias()[0];
  if (r && assetByName(r.props.icono)) cs.unshift(['escenario', r.props.icono]);
  const pal = q.querySelector('.gpal .palette'); if (!pal || !cs.length) return;
  pal.insertAdjacentHTML('afterbegin', cs.map(([n, i]) => `<button title="Icono de ${n === 'escenario' ? 'el escenario' : 'la colección «' + esc(n) + '»'}" data-ins="[col:${esc(n)}]"><img src="${assetByName(i)}" style="height:18px"> ${esc(n)}</button>`).join(''));
}

// ---------- v0.45 · cajas de imagen ----------
// G.cajas = [{ id, img (pieza), pag (1…), x, y, w, h (mm), forma: 'recta' | 'redonda', borde (0-100: difuminado hacia dentro),
//   opac (%), delante, estirar, ex, ey (encuadre, %) }]. Van en su página, detrás del texto salvo «delante».
const guiaCajas = G => G.cajas || [];
const guiaCajaCSS = c => `left:${c.x}mm;top:${c.y}mm;width:${c.w}mm;height:${c.h}mm;`;
function guiaCajaMascara(c) {
  const b = Math.max(0, Math.min(100, +c.borde || 0)); if (c.forma === 'redonda') return b ? `border-radius:50%;-webkit-mask-image:radial-gradient(closest-side,#000 ${100 - b}%,transparent);mask-image:radial-gradient(closest-side,#000 ${100 - b}%,transparent);` : 'border-radius:50%;';
  if (!b) return ''; const d = (Math.min(c.w, c.h) / 2 * b / 100).toFixed(2), g = q => `linear-gradient(to ${q},transparent,#000 ${d}mm,#000 calc(100% - ${d}mm),transparent)`;
  return `-webkit-mask-image:${g('bottom')};mask-image:${g('bottom')};`;
}
// Marco recto: los lados se difuminan en la envoltura y arriba y abajo en la imagen (dos máscaras en un solo elemento no salen bien en el PDF)
function guiaCajaLados(c) {
  const b = Math.max(0, Math.min(100, +c.borde || 0)); if (!b || c.forma === 'redonda') return '';
  const d = (Math.min(c.w, c.h) / 2 * b / 100).toFixed(2), g = `linear-gradient(to right,transparent,#000 ${d}mm,#000 calc(100% - ${d}mm),transparent)`; return `-webkit-mask-image:${g};mask-image:${g};`;
}
function guiaCajasHTML(G, i, delante) {
  return guiaCajas(G).filter(c => c.pag === i + 1 && !!c.delante === !!delante).map(c => { const a = assetByName(c.img), hz = GU.horno?.[c.id]; if (hz) return `<div class="gimgcaja" style="${guiaCajaCSS(c)}opacity:${(c.opac ?? 100) / 100};"><img src="${hz}"></div>`; return `<div class="gimgcaja${a ? '' : ' vacia'}" data-gcaja="${c.id}" style="${guiaCajaCSS(c)}opacity:${(c.opac ?? 100) / 100};">${a ? `<div class="glados" style="${guiaCajaLados(c)}"><img src="${a}" draggable="false" style="object-fit:${c.estirar ? 'fill' : 'cover'};object-position:${c.ex ?? 50}% ${c.ey ?? 50}%;${guiaCajaMascara(c)}"></div>` : ''}</div>`; }).join('');
}
// Para el PDF las imágenes difuminadas se dibujan ya con su transparencia (300 ppp): las máscaras CSS dejan rayas al imprimir
async function guiaHorno(G) {
  const out = {};
  for (const c of guiaCajas(G)) {
    const a = assetByName(c.img), b = Math.max(0, Math.min(100, +c.borde || 0)) / 100; if (!a || !b) continue;
    try {
      const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = a; });
      const cv = document.createElement('canvas'), k = 300 / 25.4, W = cv.width = Math.round(c.w * k), H = cv.height = Math.round(c.h * k), x = cv.getContext('2d'), iw = im.naturalWidth || W, ih = im.naturalHeight || H;
      if (c.estirar) x.drawImage(im, 0, 0, W, H); else { const f = Math.max(W / iw, H / ih); x.drawImage(im, (W - iw * f) * (c.ex ?? 50) / 100, (H - ih * f) * (c.ey ?? 50) / 100, iw * f, ih * f); }
      x.globalCompositeOperation = 'destination-in';
      if (c.forma === 'redonda') { x.setTransform(W / 2, 0, 0, H / 2, W / 2, H / 2); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(1 - b, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); }
      else for (const [L, X, Y] of [[W, 1, 0], [H, 0, 1]]) { const g = x.createLinearGradient(0, 0, X * W, Y * H), d = Math.min(W, H) / 2 * b / L; [[0, 0], [d, 1], [1 - d, 1], [1, 0]].forEach(([p, o]) => g.addColorStop(p, `rgba(0,0,0,${o})`)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      out[c.id] = cv.toDataURL('image/png');
    } catch (e) { /* si no se puede dibujar, sale con la máscara */ }
  }
  return out;
}
const GUIA_ASAS = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const guiaCajasMarcos = (G, i) => guiaCajas(G).filter(c => c.pag === i + 1).map(c => `<div class="gmarco${c.id === GU.caja ? ' on' : ''}${c.forma === 'redonda' ? ' redonda' : ''}${assetByName(c.img) ? '' : ' vacia'}" data-gmarco="${c.id}" style="${guiaCajaCSS(c)}">${GUIA_ASAS.map(a => `<i data-asa="${a}"></i>`).join('')}</div>`).join('');
const guiaCajaMarca = () => document.querySelectorAll('#guia .gmarco').forEach(el => el.classList.toggle('on', el.dataset.gmarco === GU.caja));
function guiaCajaElige(id) {
  GU.caja = id; guiaCajaMarca(); if (!id) return;
  document.querySelectorAll('#guiapan [data-caja]').forEach(d => { d.open = d.dataset.caja === id; if (d.open) d.scrollIntoView({ block: 'nearest' }); });
}
function guiaCajaNueva(G, img) {
  // en la página que más se ve
  const hr = $('#guia').getBoundingClientRect(), z = guiaZoom(); let pag = 1, mas = 0;
  document.querySelectorAll('#guia .rpagewrap').forEach((w, i) => { const r = w.getBoundingClientRect(), f = REG_A4.w * GUIA_MM * z / r.width, v = Math.min(r.bottom * f, hr.bottom) - Math.max(r.top * f, hr.top); if (v > mas) { mas = v; pag = i + 1; } });
  const inf = img && regInfo(img), k = inf ? inf.h / inf.w : 1, w = k > 1 ? 70 / k : 70, h = k > 1 ? 70 : 70 * k;
  const c = { id: regId(), img: img || '', pag, x: Math.round((REG_A4.w - w) / 2), y: Math.round((REG_A4.h - h) / 2), w: Math.round(w), h: Math.round(h), forma: 'recta', borde: 20, opac: 100 };
  (G.cajas = G.cajas || []).push(c); GU.caja = c.id; return c;
}
// Imagen del disco: se guarda dentro del proyecto, reducida a 1800 px para que no pese (las de piezas/ no ocupan en el proyecto)
async function guiaCargaImagen(f) {
  let src = await readURL(f); const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = src; });
  let w = im.naturalWidth || 600, h = im.naturalHeight || 600; const k = Math.min(1, 1800 / Math.max(w, h));
  if (!/svg/.test(f.type) && (k < 1 || f.size > 6e5)) { const cv = document.createElement('canvas'); cv.width = w = Math.round(w * k); cv.height = h = Math.round(h * k); cv.getContext('2d').drawImage(im, 0, 0, w, h); const t = cv.toDataURL('image/webp', .88); if (t.length < src.length) src = t; }
  const base = f.name.replace(/\.[^.]+$/, ''); let n = base, i = 2; while ((P.library[n] || ASSETS[n]) && P.library[n]?.src !== src) n = `${base} ${i++}`;
  P.library[n] = { src, w, h }; return n;
}
// La primera imagen de una caja vacía le da su proporción
function guiaCajaImg(c, n) { const inf = !c.img && n && (P.library[n] || regInfo(n)); c.img = n; if (inf && inf.w && inf.h) c.h = Math.round(Math.min(260, c.w * inf.h / inf.w)); }
const guiaCajaTodo = () => { commit(); renderGuia(); renderInspector(); };
function bindGuiaCajas(host) {
  let ar = null;
  const de = id => guiaCajas(guia()).find(c => c.id === id), r1 = v => Math.round(v * 10) / 10;
  const coloca = c => host.querySelectorAll(`[data-gcaja="${c.id}"], [data-gmarco="${c.id}"]`).forEach(el => { ['left', 'top', 'width', 'height'].forEach((k, i) => { el.style[k] = [c.x, c.y, c.w, c.h][i] + 'mm'; }); const im = el.querySelector('img'); if (im) im.parentElement.style.cssText = guiaCajaLados(c); if (im) im.style.cssText = `object-fit:${c.estirar ? 'fill' : 'cover'};object-position:${c.ex ?? 50}% ${c.ey ?? 50}%;${guiaCajaMascara(c)}`; });
  host.addEventListener('pointerdown', e => {
    if (e.target.closest('.rtools')) return;
    const el = e.target.closest('[data-gcaja], [data-gmarco]') || (e.altKey && document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest?.('[data-gcaja]')).find(Boolean)), id = el && (el.dataset.gcaja || el.dataset.gmarco); if (!el || e.button) { if (GU.caja) guiaCajaElige(null); return; }
    document.activeElement?.blur?.(); guiaCajaElige(id); const c = de(id); if (!c) return;
    ar = { c, G: guia(), el, p: guiaEnMM(e, el), v: { ...c }, asa: e.target.dataset.asa || '', movido: false }; host.setPointerCapture(e.pointerId); e.preventDefault();
  });
  host.addEventListener('pointermove', e => {
    if (!ar) return; const p = guiaEnMM(e, ar.el), dx = p.x - ar.p.x, dy = p.y - ar.p.y, { c, v, asa } = ar; if (!ar.movido && Math.hypot(dx, dy) < .6) return; ar.movido = true;
    if (!asa) { c.x = r1(v.x + dx); c.y = r1(v.y + dy); }
    else {
      const M = 8; let w = v.w, h = v.h;
      if (asa.includes('e')) w = Math.max(M, v.w + dx); if (asa.includes('w')) w = Math.max(M, v.w - dx);
      if (asa.includes('s')) h = Math.max(M, v.h + dy); if (asa.includes('n')) h = Math.max(M, v.h - dy);
      if (e.shiftKey && asa.length === 2) { const k = Math.max(w / v.w, h / v.h); w = v.w * k; h = v.h * k; } // Mayús: sin deformar
      c.w = r1(w); c.h = r1(h); if (asa.includes('w')) c.x = r1(v.x + v.w - w); if (asa.includes('n')) c.y = r1(v.y + v.h - h);
    }
    coloca(c);
  });
  const suelta = e => {
    if (!ar) return; const { c, movido, asa, G } = ar; ar = null; if (!movido || P.guia !== G) return;
    if (!asa) { // al soltarla sobre otra hoja, pasa a esa página
      const w = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest?.('#guia .rpagewrap')).find(Boolean), n = w && +w.dataset.gp + 1;
      if (n && n !== c.pag) { const p = guiaEnMM(e, w.querySelector('.rpage')), q = guiaEnMM(e, host.querySelector(`.rpagewrap[data-gp="${c.pag - 1}"] .rpage`)); c.x = r1(c.x + p.x - q.x); c.y = r1(c.y + p.y - q.y); c.pag = n; }
    }
    guiaCajaTodo();
  };
  host.addEventListener('pointerup', suelta); host.addEventListener('pointercancel', suelta);
  document.addEventListener('keydown', e => { // flechas: mover 1 mm (Mayús, 5) · Supr: quitar
    if (TAB !== 'guia' || MODE !== 'graph' || !GU.caja || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || e.ctrlKey || e.metaKey) return;
    const G = guia(), c = de(GU.caja), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!c) return;
    if (d) { e.preventDefault(); const k = e.shiftKey ? 5 : 1; c.x = r1(c.x + d[0] * k); c.y = r1(c.y + d[1] * k); coloca(c); clearTimeout(GU.tc); GU.tc = setTimeout(() => { if (P.guia === G) guiaCajaTodo(); }, 400); }
    else if (e.key === 'Delete') { e.preventDefault(); G.cajas = G.cajas.filter(x => x !== c); GU.caja = null; guiaCajaTodo(); }
    else if (e.key === 'Escape') guiaCajaElige(null);
  });
  GU.coloca = coloca;
}
function guiaCajasPanel(G, pags) {
  const pz = [['', '(elige una imagen)'], ...Object.keys({ ...ASSETS, ...P.library }).sort().map(a => [a, a])], rango = (c, k, l, v) => `<div class="gran"><label>${l}</label><input type="range" data-ck="${k}" min="0" max="100" value="${v}"><output>${v} %</output></div>`;
  return `<h3>Cajas de imagen</h3><div class="hint">Imágenes sueltas para los huecos de la hoja. <b>Arrastra</b> para mover (también a otra página) y tira de los <b>8 puntos</b> para deformar el marco; con <b>Mayús</b>, las esquinas guardan la proporción. Si queda debajo del texto, cógela con <b>Alt + clic</b> o ábrela en esta lista. Flechas: mover poco a poco · Supr: quitar.</div>
    ${guiaCajas(G).map(c => `<details class="rsecpan" data-caja="${c.id}"${c.id === GU.caja ? ' open' : ''}><summary><b>🖼 Página ${c.pag}</b> · ${esc(c.img || 'sin imagen')}${pags && c.pag > pags ? ' <span class="gsmarca">⚠ la guía solo tiene ' + pags + ' páginas</span>' : ''}</summary>
      <div class="field"><label>Imagen (pieza)</label><select data-ck="img" style="width:100%">${regOpts(!c.img || pz.some(o => o[0] === c.img) ? pz : [...pz, [c.img, c.img + ' (no está en piezas)']], c.img)}</select></div>
      <div class="row"><button data-ca="cargar">📁 Cargar imagen…</button><label>Página <input type="number" data-ck="pag" value="${c.pag}" min="1" max="${Math.max(pags, 1)}"></label></div>
      <div class="row"><label>Marco <select data-ck="forma">${regOpts([['recta', 'Cuadrado / rectangular'], ['redonda', 'Circular / ovalado']], c.forma)}</select></label><button data-ca="igual" title="Mismo ancho que alto">1:1</button></div>
      ${rango(c, 'borde', 'Desenfoque de los bordes', c.borde || 0)}${rango(c, 'opac', 'Opacidad', c.opac ?? 100)}
      ${c.estirar ? '' : rango(c, 'ex', 'Encuadre horizontal', c.ex ?? 50) + rango(c, 'ey', 'Encuadre vertical', c.ey ?? 50)}
      <label class="rchk"><input type="checkbox" data-ck="estirar"${c.estirar ? ' checked' : ''}> Deformar la imagen con el marco (si no, se recorta)</label>
      <label class="rchk"><input type="checkbox" data-ck="delante"${c.delante ? ' checked' : ''}> Delante del texto</label>
      <div class="row"><button data-ca="dup">⧉ Duplicar</button><button data-ca="del" class="danger">✕ Quitar</button></div></details>`).join('')}
    <div class="row"><button data-ca="add">+ Añadir caja de imagen</button></div>`;
}
function bindCajasPanel(q, G) {
  const de = el => guiaCajas(G).find(c => c.id === el.closest('[data-caja]')?.dataset.caja);
  q.querySelectorAll('[data-caja] > summary').forEach(s => s.addEventListener('click', () => { const d = s.parentElement; if (!d.open) { GU.caja = d.dataset.caja; guiaCajaMarca(); document.querySelector(`#guia [data-gmarco="${GU.caja}"]`)?.scrollIntoView({ block: 'nearest' }); } }));
  q.querySelectorAll('[data-caja] input[type=range]').forEach(r => r.addEventListener('input', () => { const c = de(r), k = r.dataset.ck; c[k] = +r.value; r.nextElementSibling.textContent = r.value + ' %'; GU.coloca(c); if (k === 'opac') document.querySelectorAll(`#guia [data-gcaja="${c.id}"]`).forEach(el => { el.style.opacity = c.opac / 100; }); }));
  q.addEventListener('change', e => {
    const el = e.target, k = el.dataset.ck, c = k && de(el); if (!c) return;
    if (k === 'img') guiaCajaImg(c, el.value); else c[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(1, Math.round(+el.value) || 1) : el.type === 'range' ? +el.value : el.value; GU.caja = c.id; guiaCajaTodo();
  });
  q.addEventListener('click', e => {
    const b = e.target.closest('[data-ca]'); if (!b) return; const c = de(b), a = b.dataset.ca;
    if (a === 'add') guiaCajaNueva(G);
    else if (a === 'dup') { const n = { ...clone(c), id: regId(), x: c.x + 6, y: c.y + 6 }; G.cajas.push(n); GU.caja = n.id; }
    else if (a === 'del') { G.cajas = G.cajas.filter(x => x !== c); GU.caja = null; }
    else if (a === 'igual') { c.w = c.h = Math.round((c.w + c.h) / 2); }
    else if (a === 'cargar') return pickFiles('image/*', false, async ([f]) => { try { const n = await guiaCargaImagen(f); guiaCajaImg(c, n); GU.caja = c.id; guiaCajaTodo(); } catch (x) { alert('No se puede leer esa imagen. Usa JPG, PNG, WEBP o SVG; los TIFF van en la carpeta piezas/.'); } });
    guiaCajaTodo();
  });
}
