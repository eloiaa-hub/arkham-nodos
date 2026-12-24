// v0.53 · La guía en tamaño carta (63,5 × 88,9 mm). El texto y los colores son los de la guía A4 (P.guia); lo propio de las cartas va aparte:
// P.guia.formato = 'a4' | 'carta' (lo que se ve) · P.guia.carta = { cuerpo (pt), fuera: [ids de secciones que no entran], cab, subtitulo, fondo (pieza; sin poner, el de la A4) }
// En cada sección: s.nuevaC = empieza en otra cara (sin poner: el aviso, cada resolución y los escenarios que ya empiezan página en la A4) · s.textoC = texto en vez de la imagen.
// Al imprimir y exportar, la guía se monta como un cuadernillo con la carta de Portada: su anverso es la primera cara, la guía empieza en el
// reverso y la contraportada es la última cara.
const GUIA_CARTA = { w: 63.5, h: 88.9, margen: 5, sangre: 36 / 300 * 25.4 }; // mm; la sangre es la de las cartas (36 px)
const GUIA_CIELO = 'Guia_fondo_cielo'; // v0.54 · piezas/registro, 1644 × 2244 px con el sangrado incluido
const GUIA_CUERPOS = [6, 6.5, 6.8, 7, 7.5, 8];
const guiaFormato = G => G?.formato === 'carta' ? 'carta' : 'a4';
const guiaEsCarta = () => guiaFormato(P.guia) === 'carta';
const guiaCartaDe = G => ({ cuerpo: 6.8, fuera: [], ...(G.carta || {}) });
const guiaCab = G => guiaCartaDe(G).cab ?? !laPortada(); // con portada no hace falta repetir el título
// La guía con la que se compone: la de siempre o, en tamaño carta, una copia ligera con las mismas secciones que entran
function guiaPara(G, formato, cuerpo) {
  if (formato !== 'carta') return G;
  const c = guiaCartaDe(G), cab = guiaCab(G);
  return { ...G, base: G, carta: c, cuerpo: cuerpo || c.cuerpo, margen: GUIA_CARTA.margen, columnas: 1, cajas: [], fondo: c.fondo && assetByName(c.fondo) ? c.fondo : G.fondo, secciones: G.secciones.filter(s => !c.fuera.includes(s.id)),
    titulo: cab ? G.titulo : '', subtitulo: cab ? c.subtitulo || G.subtitulo : '', subtitulo_en: cab ? c.subtitulo_en || G.subtitulo_en : '' };
}
const guiaVer = () => { const G = guia(); return guiaPara(G, guiaFormato(G)); };
const guiaHoja = G => G.base ? GUIA_CARTA : REG_A4;
const guiaClases = G => (G.lineaTit !== false ? ' glin' : '') + (G.base ? ' gcarta' : '');
// El papel sale por los cuatro lados hasta el sangrado; entero, sin partirlo en marco y centro: a este tamaño se verían las juntas
const guiaFondo = G => G.base ? hojaFondo(G, { ...GUIA_CARTA, entero: true, fondo: `left:${-GUIA_CARTA.sangre}mm;top:${-GUIA_CARTA.sangre}mm;width:${GUIA_CARTA.w + 2 * GUIA_CARTA.sangre}mm;height:${GUIA_CARTA.h + 2 * GUIA_CARTA.sangre}mm;` }) : hojaFondo(G);
const guiaSinSaltos = t => String(t || '').split('\n').filter(l => !GUIA_SALTO.test(l)).join('\n');
function guiaNueva(G, s) {
  if (!G.base) return !!s.nueva; if (s.nuevaC != null) return !!s.nuevaC;
  const L = G.secciones, a = L[L.indexOf(s) - 1];
  if (s.tipo === 'escenario') return !!s.nueva; if (s.tipo === 'aviso') return true;
  if (s.tipo === 'resolucion') return a?.tipo === 'resolucion'; // la primera sigue a su título o al aviso
  return s.tipo === 'texto' && a?.tipo === 'resolucion' && guiaEnRes(G, s);
}
function guiaTablas(L) {
  const out = []; let t = null;
  L.forEach(l => { const m = /^\s*\|(.+)\|\s*$/.exec(l); if (!m) { t = null; return out.push(l); } const f = m[1].split('|').map(c => c.trim()); if (f.every(c => /^:?-{2,}:?$/.test(c))) return; if (!t) out.push(t = []); t.push(f); });
  return out;
}
const guiaMarcaSec = s => (guiaEsCarta() && guiaCartaDe(guia()).fuera.includes(s.id) ? ' <span class="gsmarca">no entra</span>' : '') + (guiaNueva(guiaVer(), s) ? ` <span class="gsmarca" title="Empieza en una ${guiaEsCarta() ? 'cara' : 'página'} nueva">⤓ ${guiaEsCarta() ? 'otra cara' : 'página nueva'}</span>` : '');

// ---------- mapa solo con los iconos, girado para aprovechar la carta ----------
function guiaMapaCarta(G, s, i, ed) {
  const ls = guiaLugares(s), g = mapaGeo(ls), tit = guiaV(s, 'titulo').trim(), M = 12, id = 'mpc' + (++GU.n), C = GUIA_CARTA;
  const aw = C.h - 9 - (tit ? 5 : 0), ah = C.w - 9 - (G.numeros ? 3 : 0), k = Math.min(aw / (g.w + 2 * M), ah / (g.h + 2 * M)), u = 1 / k; // u = 1 mm de la carta
  const parte = (t, n) => t.split(' ').reduce((a, w) => { const z = a[a.length - 1]; if (z && (z + ' ' + w).length <= n) a[a.length - 1] = z + ' ' + w; else a.push(w); return a; }, []);
  const lugar = c => {
    const B = g.box[c.id], sim = assetByName(resolveCard(c).data.simbolo), t = B.w * .56, f = 1.24 * u, L = parte(cardTitle(c), Math.max(8, Math.round(B.w / f * 1.75)));
    return `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="${B.w * .07}" fill="#fffdf6" stroke="#3c3a36" stroke-width="${.22 * u}"/>${sim ? `<image href="${sim}" x="${B.cx - t / 2}" y="${B.y + B.h * .07}" width="${t}" height="${t}"/>` : ''}` +
      L.map((l, q) => `<text x="${B.cx}" y="${B.y + B.h * .95 - (L.length - 1 - q) * f * 1.02}" text-anchor="middle" font-weight="600" font-size="${f}" fill="#2b2925">${esc(l)}</text>`).join('');
  };
  const flechas = mapaFlechas(g, g.box, .5 * u, .32 * u, '#3c3a36').replace('id="mpa"', `id="${id}"`).replaceAll('url(#mpa)', `url(#${id})`);
  return `<div class="rpage gpag gmhoja${guiaClases(G)} ${hojaClase(G)}" style="${guiaVars(G)}">${guiaFondo(G)}<div class="gmcarta" data-gs="${s.id}" style="width:${C.h}mm;height:${C.w}mm">${tit ? `<div class="gmct"${guiaEstTit(G, s)}>${inline(tit)}</div>` : ''}<svg width="${((g.w + 2 * M) * k).toFixed(2)}mm" height="${((g.h + 2 * M) * k).toFixed(2)}mm" viewBox="${g.x0 - M} ${g.y0 - M} ${g.w + 2 * M} ${g.h + 2 * M}">${flechas}${ls.map(lugar).join('')}</svg></div>${guiaNumHTML(G, i)}</div>`;
}

// ---------- cuadernillo: portada + guía + contraportada ----------
const laPortada = () => P.nodes.find(n => n.kind === 'portada');
const conContra = c => !!c && reversoDe(c) === 'Contraportada';
// Caras en orden: { tapa: carta, f } · { pg, i } · { blanca } (la que sobra queda antes de la contraportada, o al final si no hay)
function guiaCaras(ed, cuerpo) {
  const G = guiaPara(guia(), 'carta', cuerpo), c = laPortada(), L = guiaPaginas(G, ed).filter(p => p.mapa || p.cab || p.cols.length).map((pg, i) => ({ pg, i }));
  const caras = [...(c ? [{ tapa: c, f: 0 }] : []), ...L], fin = conContra(c) ? [{ tapa: c, f: 1 }] : []; if (!L.length) return { G, caras: [], n: 0 };
  if ((caras.length + fin.length) % 2) caras.push({ blanca: true });
  return { G, caras: [...caras, ...fin], n: L.length };
}
const guiaBlanca = G => `<div class="rpage gpag${guiaClases(G)} ${hojaClase(G)}" style="${guiaVars(G)}">${guiaFondo(G)}</div>`;
// La portada, dibujada como una cara de la guía (pantalla e impresión)
function guiaTapaHTML(x) {
  const r = resolveCard(x.tapa), S = sizeOf(r), b = GUIA_CARTA.sangre, h = document.createElement('div'); h.style.cssText = 'position:fixed;left:-99999px;top:0';
  h.innerHTML = `<div class="card" style="width:${S.w}px;height:${S.h}px;position:absolute;left:${-b}mm;top:${-b}mm;transform:scale(${96 / 300});transform-origin:0 0">${cardHTML(r, x.f)}</div>`;
  document.body.appendChild(h); autofit(h.firstChild); h.querySelectorAll('[data-over]').forEach(e => delete e.dataset.over); const html = h.innerHTML; h.remove();
  return `<div class="rpage gcarta gtapa" data-gtapa="${x.tapa.id}">${html}</div>`;
}
const guiaCaraHTML = (G, x, ed) => x.tapa ? guiaTapaHTML(x) : x.blanca ? guiaBlanca(G) : guiaPagHTML(G, x.pg, x.i, ed);
const guiaCuantas = n => `${n / 2} carta${n === 2 ? '' : 's'}`;

function renderGuiaCarta(host) {
  const { G, caras, n } = guiaCaras(true), z = guiaZoom(), st = host.scrollTop;
  const nombre = x => x.tapa ? x.f ? 'Contraportada' : 'Portada' : x.blanca ? 'En blanco' : `Página ${x.i + 1}`;
  const cartas = caras.reduce((a, x, i) => { if (i % 2) a[a.length - 1].push(x); else a.push([x]); return a; }, []);
  host.innerHTML = `<div class="rtools"><button data-gz="-">−</button><span>${Math.round(z * 100)} %</span><button data-gz="+">+</button><button data-gz="0" title="Tamaño normal">⤢</button><span class="suave">${n ? `<b>${guiaCuantas(caras.length)}</b> a doble cara (${n} cara${n === 1 ? '' : 's'} de guía)` : 'No hay ningún apartado con texto'} · clic en un texto para editarlo</span></div>
    <div class="rpages gcartas" style="zoom:${z}">${cartas.map((c, i) => `<div class="gcartapar"><div class="rpagelbl">Carta ${i + 1}</div><div class="gcaras">${c.map((x, k) => `<div class="rpagewrap"${x.pg ? ` data-gp="${x.i}"` : ''}>${guiaCaraHTML(G, x, true)}<div class="rpagelbl">${k ? 'Reverso' : 'Anverso'} · ${nombre(x)}</div></div>`).join('')}</div></div>`).join('')}</div>`;
  host.scrollTop = st;
}

// ---------- panel ----------
const guiaFormatoHTML = G => `<div class="gformato" title="El texto es el mismo. Las imágenes, el mapa y los saltos de la A4 se conservan">${[['a4', 'Guía A4'], ['carta', 'Tamaño carta']].map(([k, l]) => `<button data-gf="${k}" class="${guiaFormato(G) === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
// Cuántas cartas ocupa con cada letra (se guarda mientras no cambie nada)
function guiaCuentas(G) {
  const clave = JSON.stringify([enIngles(), G.secciones, G.carta, G.fuenteTit, G.fuenteTxt, G.lineaTit, G.numeros, G.titulo, G.subtitulo, conContra(laPortada()), !!laPortada(), P.nodes.filter(n => n.kind === 'lugar').length]);
  if (GU.cuentas?.clave !== clave) GU.cuentas = { clave, L: [...new Set([...GUIA_CUERPOS, guiaCartaDe(G).cuerpo])].sort((a, b) => a - b).map(pt => { const { caras, n } = guiaCaras(false, pt); return { pt, n, total: caras.length, blanca: caras.some(x => x.blanca) }; }) };
  return GU.cuentas.L;
}
function guiaCartaPanel(G) {
  const c = guiaCartaDe(G), por = laPortada(), L = guiaCuentas(G), yo = L.find(x => x.pt === c.cuerpo), dec = v => String(v).replace('.', ','), vac = s => !(s.texto || '').trim() && !(s.tipo === 'preparacion' && s.conjuntos) && !['aviso', 'escenario', 'imagen', 'mapa'].includes(s.tipo);
  return `<div class="row"><button class="primary" data-ga="cmyk" title="Caras sueltas y PDF para la imprenta, con sangrado, en la carpeta salida/">⇩ Exportar en CMYK</button><button data-ga="pdf" title="Abre la impresión: elige «Guardar como PDF». Páginas de 63,5 × 88,9 mm, sin sangrado: para leerla o enseñarla">🖨 PDF para leer</button></div>
    <div class="gcuenta"><b>${yo.n ? guiaCuantas(yo.total) : '0 cartas'}</b> a doble cara: ${[por ? 'portada' : '', `${yo.n} cara${yo.n === 1 ? '' : 's'} de guía`, yo.blanca ? '1 en blanco' : '', conContra(por) ? 'contraportada' : ''].filter(Boolean).join(', ')}.
      <table><tr><th>Letra (pt)</th>${L.map(x => `<td class="${x.pt === c.cuerpo ? 'on' : ''}"><button data-gcuerpo="${x.pt}" title="Usar esta letra">${dec(x.pt)}</button></td>`).join('')}</tr><tr><th>Cartas</th>${L.map(x => `<td class="${x.pt === c.cuerpo ? 'on' : ''}">${x.total / 2}</td>`).join('')}</tr></table></div>
    ${por ? `<div class="hint">Empieza con la <b>Portada</b> de la pestaña Otras; la guía sigue en su reverso${conContra(por) ? ' y la contraportada es la última cara' : ''}.</div>` : `<div class="row"><button data-ga="portada">▣ Añadir portada y contraportada</button></div>`}
    <details class="gmlug"${GU.entran ? ' open' : ''}><summary>Apartados que entran (${G.secciones.filter(s => !c.fuera.includes(s.id)).length} de ${G.secciones.length})</summary>
      <div class="row"><button data-gtodos="1">Todos</button><button data-gtodos="0">Ninguno</button></div>
      ${G.secciones.map(s => `<label class="rchk"><input type="checkbox" data-gentra="${s.id}"${c.fuera.includes(s.id) ? '' : ' checked'}> ${esc(s.titulo || GUIA_TIPOS[s.tipo].replace(/ \(.*/, ''))}${s.oculta ? ' <span class="suave">(mapa sin incluir)</span>' : vac(s) ? ' <span class="suave">(sin texto)</span>' : ''}</label>`).join('')}</details>`;
}
function guiaCartaAspecto(G) {
  const c = guiaCartaDe(G), k = 'subtitulo' + (IDIOMA === 'en' ? '_en' : '');
  return `<div class="row"><label>Letra (pt) <input type="number" data-gc="cuerpo" value="${esc(c.cuerpo)}" min="5.5" max="10" step="0.1"></label><span class="suave">La letra de la A4 no cambia</span></div>
    <div class="field"><label>Fondo de las cartas</label><select data-gc="fondo" style="width:100%">${regOpts([['', 'El mismo papel de la guía A4'], ...(assetByName(GUIA_CIELO) ? [[GUIA_CIELO, 'Cielo estrellado y pergamino']] : []), ...Object.keys(ASSETS).filter(a => a !== GUIA_CIELO).sort().map(a => [a, a])], c.fondo || '')}</select></div>
    <label class="rchk"><input type="checkbox" data-gc="cab"${guiaCab(G) ? ' checked' : ''}> Título de la guía en su primera cara</label>
    ${guiaCab(G) ? `<div class="field"><label>Subtítulo en las cartas</label><input type="text" data-gc="${k}" value="${esc(c[k] || '')}" placeholder="${esc(guiaV(G, 'subtitulo'))}" style="width:100%"></div>` : ''}`;
}
// Cambios de los campos propios de las cartas; true = era uno de ellos
function guiaCartaCambia(G, el) {
  const d = el.dataset, c = G.carta || (guiaEsCarta() ? {} : null); if (!c || d.gc == null && d.gentra == null) return false; G.carta = c;
  if (d.gentra) { GU.entran = true; const f = (c.fuera || []).filter(x => x !== d.gentra); if (!el.checked) f.push(d.gentra); if (f.length) c.fuera = f; else delete c.fuera; }
  else if (d.gc === 'cuerpo') c.cuerpo = Math.max(5.5, Math.min(10, Math.round((+el.value || 6.8) * 10) / 10));
  else if (d.gc === 'cab') c.cab = el.checked;
  else if (el.value.trim()) c[d.gc] = el.value; else delete c[d.gc];
  return true;
}
document.addEventListener('click', e => { // botones del panel que cambian varias cosas a la vez
  const b = e.target.closest?.('#guiapan [data-gcuerpo], #guiapan [data-gtodos]'); if (!b) return;
  const G = guia(), c = G.carta = G.carta || {};
  if (b.dataset.gcuerpo) c.cuerpo = +b.dataset.gcuerpo;
  else { GU.entran = true; if (b.dataset.gtodos === '1') delete c.fuera; else c.fuera = G.secciones.map(s => s.id); }
  commit(); renderGuia(); renderInspector();
});

// ---------- PDF para leer ----------
async function imprimeGuiaCarta() {
  clearTimeout(GU.t); commit(); await document.fonts.ready;
  const { G, caras, n } = guiaCaras(false); if (!n) return modal('Guía en tamaño carta', '<p>No hay ningún apartado con texto. Márcalos en «Apartados que entran».</p>');
  await imprimeA4(caras.map(x => guiaCaraHTML(G, x)).join(''), 'Preparando el PDF de la guía…', GUIA_CARTA);
}

// ---------- como cartas: pruebas en RGB y exportación en CMYK ----------
// Cada carta del cuadernillo es una carta de mentira { kind: 'guia', guia: [cara, cara] } que resolveCard, fileBase y copiasDe entienden
function guiaCartas() {
  const { G, caras, n } = guiaCaras(false), out = []; if (!n) return out;
  const de = x => x.tapa ? { tapa: x.tapa, f: x.f } : { html: guiaCaraHTML(G, x), titulo: x.blanca ? 'En blanco' : `Página ${x.i + 1}` };
  for (let i = 0; i < caras.length; i += 2) out.push({ id: `guia-${i / 2 + 1}`, kind: 'guia', guia: [de(caras[i]), de(caras[i + 1])], num: i / 2 + 1, props: { data: {} } });
  return out;
}
function resuelveGuia(c) {
  const caras = c.guia.map(x => { if (!x.tapa) return { face: { name: x.titulo, guia: x.html, nodes: [{ id: 'g', type: 'guia', name: 'Guía', visible: true }] }, data: {} }; const r = resolveCard(x.tapa); return { face: r.faces[x.f], data: faceDataOf(r, x.f) }; });
  return { faces: caras.map(x => x.face), data: { titulo: `Guía ${c.num}` }, faceData: caras.map(x => x.data), size: { ...C1V } };
}
// Cartas de una exportación con el cuadernillo delante (la Portada ya va dentro)
const conGuia = lista => [...guiaCartas().map(c => [c, 0]), ...lista.filter(([c]) => c !== laPortada())];
const hayGuiaCarta = () => !!P.guia && guiaCartas().length > 0;
const huellaGuia = () => { const c = laPortada(), f = new Map(); return huellaTxt(JSON.stringify([guiaPara(guia(), 'carta'), enIngles() ? 'en' : 'es', c ? huellaCarta(c, 0, f) : '', P.nodes.filter(n => n.kind === 'lugar').map(n => [n.id, board('mapa').pos[n.id], cardTitle(n), n.props.data.simbolo]), board('mapa').edges], (k, v) => k === 'base' ? undefined : v)); };

// Dibuja una cara de la guía a 300 ppp × escala, con su sangrado. que: 'todo' | 'fondo' | 'color' (lo que no es texto negro) | 'negro' (solo el texto negro)
const GUIA_QUE = {
  todo: '', fondo: '.gpag > *:not(.rfondo) { display: none !important; }',
  color: '.rfondo { display: none !important; } .rpage { background: none !important; } .gpag, .gpag .gnum b.gneg { color: transparent !important; } .gmcarta text { fill: transparent !important; }',
  negro: '.rfondo, .gpag img, .gpag .bolog, .gmcarta svg > *:not(text), .gpag .gaviso, .gpag .gmct { visibility: hidden !important; } .gpag, .gpag * { background: none !important; border-color: transparent !important; box-shadow: none !important; outline: 0 !important; } .gpag { color: #000 !important; } .gpag h1, .gpag h2, .gpag .gnum b:not(.gneg), .gpag [style*="color:#"]:not(.gb, .gneg, h2, h3) { color: transparent !important; } .gpag .gnum b.gneg { color: #000 !important; } .gpag .gnum i, .gpag h2::after, .gpag .gcab::after { visibility: hidden !important; } .gmcarta text { fill: #000 !important; }'
};
let GUIA_CSS = null;
const guiaCSS = () => GUIA_CSS ||= [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }).filter(r => r.selectorText && /\*|\.(gpag|gcarta|gm|gb|gcol|gtab|gnum|gc|gs|gn|ga|gi|rpage|rfondo|bolo|inl|ahi|simb|flavor|bullet|centro)/.test(r.selectorText) && !/^#(guia|guiapan|registro|modal)/.test(r.selectorText)).map(r => r.cssText).join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;');
async function guiaCanvas(html, escala = 1, que = 'todo') {
  const b = GUIA_CARTA.sangre, W0 = GUIA_CARTA.w + 2 * b, H0 = GUIA_CARTA.h + 2 * b, k = 300 / 96 * escala, W = Math.round(822 * escala), H = Math.round(1122 * escala), t = document.createElement('div');
  t.innerHTML = html; const pag = t.firstElementChild; if (que !== 'todo') pag.classList.remove(...(que === 'fondo' ? [] : ['papel', 'blanco']));
  const papel = que === 'todo' || que === 'fondo' ? ['papel', 'blanco'].find(c => pag.classList.contains(c)) || '' : '';
  if (que === 'color' || que === 'negro') pag.querySelector('.rfondo')?.remove(); if (que === 'fondo') [...pag.children].forEach(e => { if (!e.classList.contains('rfondo')) e.remove(); });
  pag.querySelectorAll('.gsalto').forEach(e => e.remove()); pag.style.cssText += `;position:absolute;left:${b}mm;top:${b}mm;overflow:visible;contain:none;box-shadow:none;background:none`;
  await document.fonts.ready;
  const xhtml = await incrustaPiezas(new XMLSerializer().serializeToString(pag));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${Math.ceil(W0 * GUIA_MM)}" height="${Math.ceil(H0 * GUIA_MM)}" transform="scale(${k})"><div xmlns="http://www.w3.org/1999/xhtml" class="${papel ? 'rpage ' + papel : ''}" style="position:relative;overflow:hidden;width:${W0}mm;height:${H0}mm"><style>${fuCss(xhtml)}\n${guiaCSS()}\n${GUIA_QUE[que]}</style>${xhtml}</div></foreignObject></svg>`;
  const img = new Image(); await new Promise((ok, ko) => { img.onload = ok; img.onerror = () => ko(new Error('No se pudo dibujar una cara de la guía.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  await new Promise(r => setTimeout(r, 120));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(img, 0, 0, W, H); return cv;
}
// Capas para la imprenta: papel (una vez para todas), color y el texto negro solo con tinta negra
async function guiaCapas(html, escala, base, files, papel) {
  const png = async que => new Promise(r => guiaCanvas(html, escala, que).then(cv => cv.toBlob(r, 'image/png')));
  if (!papel.hecho) { papel.hecho = 'capas/guia-papel.png'; files.push({ name: papel.hecho, data: await png('fondo') }); }
  const capas = [{ type: 'rgb', file: papel.hecho, nodes: ['Papel'] }];
  for (const [que, o] of [['color', { type: 'rgb', nodes: ['Color'] }], ['negro', { type: 'mask', hex: '#000000', nodes: ['Texto'] }]]) { const name = `capas/${base}-${que}.png`; files.push({ name, data: await png(que) }); capas.push({ ...o, file: name }); }
  return capas;
}
async function exportGuiaCMYK() {
  if (!hayGuiaCarta()) return modal('Guía en tamaño carta', '<p>No hay ningún apartado con texto. Márcalos en «Apartados que entran».</p>');
  clearTimeout(GU.t); commit(); return exportCMYKde('', [{ i: enIngles() ? 'en' : 'es', lista: [], guia: true, base: null }], false);
}
