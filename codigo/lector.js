// v0.85 · leer.html: las cartas y la guía de un escenario en el móvil, solo para leer. El archivo es el de «⇩ Descargar» (web) o el de
// «🗄 Copia → Leerlo en el móvil» (PC). Se queda en ese móvil (IndexedDB, clave lectura/<nombre>) y no se envía a ningún sitio.
const LECTOR_URL = 'eloiaa-hub.github.io/arkham-nodos/leer.html';
const LE = { tab: 'cartas', alc: '', cartas: [], i: 0, cara: 0, zoom: false, y: 0, mapa: null, mira: null, urls: [] };

// ---------- crear el archivo (programa del PC) ----------
// Lleva dentro todas las imágenes que usa, como WEBP: en el PC pueden ser marcos o piezas que la web no tiene
const MOVIL_MAX = 1600;
async function imagenMovil(url) {
  const b = await (await fetch(url)).blob(); if (/svg/.test(b.type)) return { src: await readURL(b) };
  const im = await createImageBitmap(b), k = Math.min(1, MOVIL_MAX / Math.max(im.width, im.height)), cv = document.createElement('canvas');
  cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, cv.width, cv.height); im.close();
  const w = await new Promise(ok => cv.toBlob(ok, 'image/webp', .86)); return { src: await readURL(w && w.size < b.size ? w : b), w: cv.width, h: cv.height };
}
async function archivoMovil(avance) {
  closeInPlace?.(true);
  const { exportes, notas, ...o } = clone(paraArchivo(P)), lib = o.library ||= {}; o.nodes.forEach(n => delete n.props.notas); // las notas de partida son de quien lo escribe
  const nom = new Map(Object.entries(ASSET_INFO).map(([k, i]) => [i, k])), enGuia = new Set((o.guia?.secciones || []).map(s => s.imagen));
  const usa = piezasUsadas().filter(i => i.carpeta !== 'registro' || enGuia.has(nom.get(i))); let n = 0; // los papeles de la guía A4 no se ven en el móvil
  for (const i of usa) { avance(++n, usa.length); const k = nom.get(i); if (!lib[k]) lib[k] = await imagenMovil(ASSETS[k]); }
  for (const k in lib) if (/^data:image\/(png|jpeg)/.test(lib[k].src)) lib[k] = { ...lib[k], ...await imagenMovil(lib[k].src) };
  // Tipografías hechas con «Aa Tipos» y sus símbolos, si el proyecto los usa
  const R = await (await fetch('api/recursos', { cache: 'no-store' })).json(), txt = JSON.stringify({ ...o, library: 0 }).toLowerCase(), sim = Object.entries(SIMBOLOS_TY).filter(([k]) => txt.includes(`[${k}]`)), fam = new Set(sim.map(([, s]) => s.familia)), fuentes = [];
  for (const f of (R.fuentes || []).filter(f => /propias\//.test(f.url) || fam.has(f.familia))) if (fam.has(f.familia) || txt.includes(`"${f.familia.toLowerCase()}"`)) fuentes.push({ familia: f.familia, peso: f.peso, estilo: f.estilo, src: await readURL(await (await fetch(f.url)).blob()) });
  o.lectura = { fuentes, simbolos: Object.fromEntries(sim) };
  return new Blob([JSON.stringify(o)], { type: 'application/json' });
}
async function descargaMovil(b) {
  b.disabled = true; const t = b.textContent;
  try {
    const f = await archivoMovil((n, de) => { b.textContent = `Preparando… ${n} de ${de}`; }), nombre = (slug(P.nombre) || 'escenario') + '-movil.arkham.json'; download(f, nombre);
    modal('Archivo para el móvil', `<p>✔ Descargado: <b translate="no">${esc(nombre)}</b> (${mb(f.size)}).</p><ol><li>Pásalo al móvil: por Drive, por correo, por WhatsApp a ti mismo o con el cable.</li><li>En el móvil, abre <b translate="no">${LECTOR_URL}</b></li><li>Pulsa «Abrir un archivo» y elígelo. Se queda guardado en el móvil.</li></ol>`);
  } catch (e) { modal('No se ha podido crear el archivo', `<p>${esc(e.message || e)}</p>`); } finally { b.disabled = false; b.textContent = t; }
}

// ---------- recursos: cada marco se descarga cuando una carta lo pide, no los 20 MB de golpe ----------
async function lectorRecursos() {
  await webConecta();
  const R = await (await fetch('api/recursos', { cache: 'no-store' })).json(); SERVER = !!R.ok; if (!SERVER) throw new Error('recursos');
  await cargarFuentes(R); LE.R = R;
  const enSub = new Set(R.piezas.filter(p => p.carpeta).map(p => p.nombre));
  LE.base = {}; LE.info = {}; R.piezas.filter(p => p.carpeta || !enSub.has(p.nombre)).forEach(p => { LE.base[p.nombre] = p.previa; LE.info[p.nombre] = { archivo: p.archivo, carpeta: p.carpeta || '' }; });
  ASSETS = { ...LE.base }; ASSET_INFO = { ...LE.info };
  await tyCargarSimbolos(); await cargarPlantillas(); await document.fonts.ready;
}
// Las piezas que trae el archivo pasan a ser piezas del programa: así valen sus marcos aunque aquí no estén
async function lectorPiezas() {
  LE.urls.forEach(u => URL.revokeObjectURL(u)); LE.urls = []; ASSETS = { ...LE.base }; ASSET_INFO = { ...LE.info }; TINTAS.clear();
  for (const [k, l] of Object.entries(P.library)) { try { const u = URL.createObjectURL(await (await webFetch(l.src)).blob()); LE.urls.push(u); ASSETS[k] = u; ASSET_INFO[k] = { w: l.w, h: l.h, archivo: 'proyecto/' + k, carpeta: '' }; } catch (e) { console.warn('pieza', k, e); } }
  P.library = {};
  const x = P.lectura; if (!x) return;
  for (const f of x.fuentes || []) try { const ff = new FontFace(f.familia, `url(${f.src})`, { weight: String(f.peso || 400), style: f.estilo || 'normal' }); await ff.load(); document.fonts.add(ff); FONTS[f.familia] ||= `'${f.familia}'`; } catch (e) { console.warn('fuente', f.familia, e); }
  Object.assign(SIMBOLOS_TY, x.simbolos || {});
}
async function lectorTintas() { // los iconos de escenario y de colección se centran por su dibujo (core.js)
  const n = new Set(P.nodes.flatMap(c => [c.props.icono, c.props.data?.icono_set, c.props.data?.icono_escenario]).filter(Boolean));
  await Promise.all([...n].map(async k => { const u = assetByName(k); if (!u) return; const im = new Image(); im.src = u; try { await im.decode(); medirTinta(u, im); } catch (e) {} }));
}

// ---------- abrir ----------
async function lectorAbre(o, guardar) {
  if (o?.prog === 'investigadores') return modal('Es un proyecto de investigadores', '<p>Aquí solo se leen escenarios.</p>');
  if (!Array.isArray(o?.nodes) || !(o.version >= 5)) return modal('No se puede abrir', '<p>Este archivo no es un escenario de Arkham-Nodos. Elige el que has descargado del programa: su nombre termina en <b translate="no">.arkham.json</b></p>');
  const texto = guardar && JSON.stringify(o);
  P = migrateProject(o); P.library ||= {}; migrateV9(); ensureTipos(); board('mapa'); board('historia'); ensureGroups(true); invalidate();
  await lectorPiezas(); await lectorTintas(); invalidate(); GU.cache.clear();
  if (guardar) try { await alm.pon('lectura/' + (P.nombre || guardar), { t: Date.now(), datos: new Blob([texto]) }); } catch (e) { modal('No se ha guardado en este móvil', '<p>No queda sitio. Puedes leerlo ahora, pero la próxima vez tendrás que volver a abrir el archivo.</p>'); }
  Object.assign(LE, { tab: 'cartas', alc: '', y: 0 }); window.history.pushState({ v: 'esc' }, ''); lectorEscenario(); scrollTo(0, 0); lectorSinRed();
}
const lectorEjemplo = async () => { exampleProject(); ejemploEN(); await lectorAbre(clone(P)); };
async function lectorArchivo(f) {
  let o; try { o = JSON.parse(await f.text()); } catch (e) {}
  await lectorAbre(o, f.name.replace(/(-movil)?(\.arkham)?\.json$/i, ''));
}
const lectorEspera = async fn => { status('Abriendo…'); try { await fn(); } catch (e) { console.error(e); modal('No se puede abrir', `<p>${esc(e.message || e)}</p>`); } finally { if ($('#status').textContent === TR('Abriendo…')) status(''); } };

// ---------- sin conexión ----------
async function lectorSinRed() {
  if (!WEB || !navigator.serviceWorker) return; const esta = P;
  try {
    await navigator.serviceWorker.register('leer-sw.js', { scope: './leer.html' });
    if (!navigator.serviceWorker.controller) await new Promise(ok => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }));
    const u = [location.pathname, 'app/arkham-nodos.js', 'app/arkham-nodos.css', 'app/opentype.min.js', 'app/icono.png', 'web/recursos.json', ...LE.R.fuentes_en_uso.map(f => f.url), ...piezasUsadas().map(i => LE.base[Object.keys(ASSET_INFO).find(k => ASSET_INFO[k] === i)]).filter(x => x && !/^(data|blob):/.test(x))];
    let i = 0, mal = 0; const va = async () => { while (i < u.length) { const r = await webFetch(u[i++]).catch(() => null); if (!r?.ok) mal++; else await r.blob(); } };
    await Promise.all([va(), va(), va()]);
    if (P === esta && !mal) status('✔ Listo para leer sin conexión');
  } catch (e) { console.warn('sin conexión', e); }
}

// ---------- pantallas ----------
async function lectorInicio() {
  const L = (await alm.todo('lectura/')).sort((a, b) => b[1].t - a[1].t); let ab = null; // lo que está abierto en el Creador de este mismo navegador
  if (WEB) ab = await webLeeActual(); else try { ab = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  if (!ab?.nodes?.some(n => isCard(n) && n.kind !== 'referencia')) ab = null;
  $('#lector').innerHTML = `<div id="linicio"><nav>${WEB ? `<a href="${pagina('index.html')}">← Inicio</a>` : '<span></span>'}<button data-idi translate="no">${INTERFAZ === 'en' ? 'Español' : 'English'}</button></nav>
    <h1>Leer un escenario</h1><p>Las cartas y la guía en el móvil, para tenerlas a mano durante la partida.</p>
    <button class="lprim" data-abrir>Abrir un archivo</button>
    ${L.length ? `<h2>Guardados aquí</h2>${L.map(([n]) => `<div class="lguardado" translate="no"><button data-l="${esc(n)}">${esc(n)}</button><button data-q="${esc(n)}" aria-label="${esc(TR('Quitar'))} ${esc(n)}">✕</button></div>`).join('')}` : ''}
    ${ab ? `<h2>Abierto en el Creador de escenarios</h2><div class="lguardado"><button data-ab translate="no">${esc(ab.nombre || TR('Sin nombre'))}</button></div>` : ''}
    <h2>Cómo pasar tu escenario al móvil</h2>
    <ol><li>En el ordenador, abre el escenario y pulsa <b>⇩ Descargar</b>. En el programa instalado, <b>🗄 Copia</b> y «Crear el archivo para el móvil».</li><li>Pásalo al móvil: por Drive, por correo, por WhatsApp a ti mismo o con el cable.</li><li>Pulsa aquí «Abrir un archivo» y elígelo.</li></ol>
    <p class="lsuave">El archivo se queda en este móvil: no se envía a ningún sitio. Si lo cambias en el ordenador, vuelve a pasarlo.</p>
    <button data-ej>Probar con el ejemplo</button></div>`;
  LE.ab = ab;
}
const lectorGrupo = c => c.kind === 'referencia' ? 'Escenario' : KINDS[grupoKind(c)]?.label || 'Otras';
const LE_ORDEN = ['Escenario', ...['historia', 'lugares', 'traiciones', 'enemigos', 'apoyos', 'especiales', 'otros', 'investigadores'].map(k => KINDS[k].label)];
const lectorHayGuia = () => !!P.guia?.secciones?.some(s => String(s.texto || '').trim());
function lectorEscenario() {
  const guia = lectorHayGuia(); if (!guia) LE.tab = 'cartas';
  $('#lector').innerHTML = `<header class="lbarra"><div class="lfila"><button data-atras aria-label="Volver">←</button><b translate="no">${esc(P.nombre || cardTitle(referencias()[0] || P.nodes.find(isCard)))}</b>${hayIngles() ? `<button data-idi translate="no">${IDIOMA === 'en' ? 'ES' : 'EN'}</button>` : ''}</div>
    ${guia ? `<div class="ltabs" role="tablist"><button role="tab" data-t="cartas">Cartas</button><button role="tab" data-t="guia">Guía</button></div>` : ''}</header><div id="lcartas"></div><div id="lguia"></div>`;
  lectorCartas(); if (guia) lectorGuia(); lectorTab(LE.tab);
}
function lectorTab(t) { LE.tab = t; $$('.ltabs [data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', b.dataset.t === t); }); $('#lcartas').hidden = t !== 'cartas'; $('#lguia').hidden = t !== 'guia'; if (t === 'guia') lectorMapas(); }

// Una cara de una carta con el ancho pedido. El texto se ajusta otra vez si llega tarde un icono de los que van entre las palabras
function lectorCara(caja, c, f, w) {
  const r = resolveCard(c), S = sizeOf(r), b = S.bleed || 0, k = w / (S.w - 2 * b); caja.style.width = w + 'px'; caja.style.height = Math.round((S.h - 2 * b) * k) + 'px'; // sin el sangrado: como la carta ya cortada
  caja.innerHTML = `<div class="card" style="width:${S.w}px;height:${S.h}px;left:${-b * k}px;top:${-b * k}px;transform:scale(${k})">${cardHTML(r, f)}</div>`;
  const card = caja.firstChild; autofit(card); const tarde = [...card.querySelectorAll('.txt img')].filter(i => !i.complete);
  if (tarde.length) Promise.all(tarde.map(i => i.decode().catch(() => {}))).then(() => card.isConnected && autofit(card));
}
function lectorCartas() {
  const g = new Map(LE_ORDEN.map(l => [l, []])); alcanceCards(LE.alc).forEach(c => { const l = lectorGrupo(c); if (!g.has(l)) g.set(l, []); g.get(l).push(c); });
  LE.cartas = [...g.values()].flat(); let i = 0;
  $('#lcartas').innerHTML = `${P.nodes.some(n => n.kind === 'coleccion') ? alcanceSelect(LE.alc) : ''}${[...g].filter(([, l]) => l.length).map(([t, l]) => `<h2>${esc(t)}</h2><div class="lrejilla">${l.map(c => { const S = sizeOf(tipoDe(c).props); return `<button class="lcarta" data-i="${i++}"><div class="lcaja" style="width:100%;aspect-ratio:${S.w - 2 * (S.bleed || 0)}/${S.h - 2 * (S.bleed || 0)}"></div><span translate="no">${esc(cardTitle(c))}</span></button>`; }).join('')}</div>`).join('') || '<p>Aún no hay cartas.</p>'}`;
  // solo se dibujan las que están cerca de la pantalla: con cien cartas, un móvil no puede con todas a la vez
  LE.mira?.disconnect(); LE.mira = new IntersectionObserver(es => es.forEach(e => {
    const caja = e.target.firstChild; if (!e.isIntersecting) { caja.textContent = ''; return; }
    if (!caja.firstChild) lectorCara(caja, LE.cartas[e.target.dataset.i], 0, caja.clientWidth);
  }), { rootMargin: '600px 0px' });
  $$('.lcarta').forEach(b => LE.mira.observe(b));
}

// ---------- guía: los mismos bloques que en la hoja, seguidos y con letra de leer en el móvil ----------
function lectorGuia() {
  const G = { ...guia(), cuerpo: 13, cajas: [], numeros: false }, L = G.secciones.filter(s => !s.oculta), tit = s => guiaV(s, 'titulo').trim(), ind = [];
  const cuerpo = L.map(s => {
    if (s.tipo === 'mapa') { if (!guiaLugares(s).length) return ''; ind.push(s); return `<section id="ls-${s.id}">${tit(s) ? `<h2>${inline(tit(s))}</h2>` : ''}<button class="lmapa" data-mapa="${s.id}" aria-label="${esc(TR('Ampliar el mapa'))}"></button></section>`; }
    const h = guiaBloques(G, false, [s]).map(b => `<div class="gb">${b.h}</div>`).join(''); if (!h) return '';
    if (tit(s) && s.tipo !== 'aviso') ind.push(s);
    // las resoluciones van cerradas, para no leerlas sin querer
    return `<section id="ls-${s.id}">${guiaEnRes(G, s) ? `<details${tit(s) ? ' class="ltit"' : ''}><summary>${tit(s) ? inline(tit(s)) : TR('Más texto')} · ${TR('toca para leer')}</summary>${h}</details>` : h}</section>`;
  }).join('');
  $('#lguia').innerHTML = `${ind.length > 1 ? `<select data-ir aria-label="Ir a un apartado"><option value="">Ir a…</option>${ind.map(s => `<option value="${s.id}" translate="no">${esc(tit(s) || TR('Mapa de lugares'))}</option>`).join('')}</select>` : ''}<div class="gpag${G.lineaTit !== false ? ' glin' : ''}" style="${guiaVars(G)}"><div class="gcab">${G.titulo ? `<h1>${inline(guiaV(G, 'titulo'))}</h1>` : ''}${guiaV(G, 'subtitulo') ? `<div class="gsub">${inline(guiaV(G, 'subtitulo'))}</div>` : ''}</div>${cuerpo}</div>`;
}
function lectorMapaEn(caja, s, w) { // w = ancho en pantalla
  const ls = guiaLugares(s), g = mapaGeo(ls), W = g.w + 2 * MAPA_BORDE, H = g.h + 2 * MAPA_BORDE, k = w / W;
  caja.style.width = w + 'px'; caja.style.height = H * k + 'px'; caja.innerHTML = `<div class="gmapa" style="width:${W}px;height:${H}px;transform:scale(${k})">${guiaMapaDentro(s, ls, g, true)}</div>`;
}
const lectorSec = id => P.guia.secciones.find(s => s.id === id);
const lectorMapas = () => $$('.lmapa').forEach(b => { b.style.width = ''; lectorMapaEn(b, lectorSec(b.dataset.mapa), b.clientWidth); });

// ---------- una carta (o el mapa) a toda la pantalla ----------
function lectorVer(o) { Object.assign(LE, { cara: 0, zoom: false, mapa: null, y: scrollY, ...o }); if (window.history.state?.v !== 'visor') window.history.pushState({ v: 'visor' }, ''); lectorVisor(); }
// Pantalla completa (LE.full, o el móvil tumbado): solo la carta y un menú de iconos, abajo con la carta de pie y en columna a la derecha con la carta tumbada. Lo que es más ancho que alto se dibuja girado si el móvil
// está de pie: así vale con el giro automático apagado y en iPhone, donde la página no puede girar la pantalla.
const LE_ICO = { full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', sale: 'M6 6 18 18M18 6 6 18', gira: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5', ant: 'M15 5 8 12l7 7', sig: 'M9 5l7 7-7 7' };
const lectorIco = (k, t, d, no) => `<button class="lico" ${d} aria-label="${t}" title="${t}"${no ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${LE_ICO[k]}"/></svg></button>`;
const lectorTumbado = () => innerWidth > innerHeight && innerHeight < 520;
function lectorVisor() {
  const v = $('#lvisor'), c = LE.cartas[LE.i], s = LE.mapa && lectorSec(LE.mapa), r = !s && resolveCard(c), caras = r ? r.faces.filter(f => f.nodes.length).length : 0; v.hidden = false; document.body.style.overflow = 'hidden';
  let W, H; if (r) { const S = sizeOf(r), b = 2 * (S.bleed || 0); W = S.w - b; H = S.h - b; } else { const g = mapaGeo(guiaLugares(s)); W = g.w + 2 * MAPA_BORDE; H = g.h + 2 * MAPA_BORDE; }
  const lleno = LE.full || lectorTumbado(), no = { ant: LE.i <= 0, sig: LE.i >= LE.cartas.length - 1, gira: caras < 2 }, otra = LE.cara ? 'Ver el anverso' : 'Ver el reverso';
  LE.gir = lleno && W > H && innerHeight > innerWidth; v.classList.toggle('lleno', lleno); v.classList.toggle('girado', LE.gir); v.classList.toggle('ancho', lleno && (LE.gir || innerWidth > innerHeight));
  v.innerHTML = lleno ? `<div class="lgiro"><div id="lzoom"><div class="${r ? 'lcaja' : ''}"></div></div><nav class="lmenu">${lectorIco('sale', LE.full ? 'Salir de pantalla completa' : 'Volver', LE.full ? 'data-full' : 'data-atras')}${LE.full || !v.requestFullscreen ? '' : lectorIco('full', 'Pantalla completa', 'data-full')}${r ? lectorIco('gira', otra, 'data-gira', no.gira) + lectorIco('ant', 'Carta anterior', 'data-va="-1"', no.ant) + lectorIco('sig', 'Carta siguiente', 'data-va="1"', no.sig) : ''}</nav></div>`
    : `<div class="lfila"><button data-atras aria-label="Volver">←</button><b translate="no">${esc(r ? cardTitle(c) : guiaV(s, 'titulo'))}</b>${lectorIco('full', 'Pantalla completa', 'data-full')}<button data-zoom aria-pressed="${LE.zoom}">${LE.zoom ? 'Reducir' : 'Ampliar'}</button></div><div id="lzoom"><div class="${r ? 'lcaja' : ''}"></div></div>
    ${r ? `<footer><button data-va="-1" aria-label="Carta anterior"${no.ant ? ' disabled' : ''}>←</button><button data-gira class="lprim"${no.gira ? ' disabled' : ''}>${otra}</button><button data-va="1" aria-label="Carta siguiente"${no.sig ? ' disabled' : ''}>→</button></footer>` : ''}`;
  const z = $('#lzoom'), caja = z.firstChild, m = lleno ? 0 : 10, w = Math.floor(Math.min(z.clientWidth - m, (z.clientHeight - m) * W / H) * (!LE.zoom ? 1 : r ? 2 : 2.6));
  if (r) lectorCara(caja, c, LE.cara, w); else lectorMapaEn(caja, s, w);
}
function lectorZoom(x = .5, y = .3) { LE.zoom = !LE.zoom; lectorVisor(); const z = $('#lzoom'); if (LE.zoom) z.scrollTo(x * z.scrollWidth - z.clientWidth / 2, y * z.scrollHeight - z.clientHeight / 2); }
const lectorVa = d => { const i = LE.i + d; if (LE.mapa || i < 0 || i >= LE.cartas.length) return; Object.assign(LE, { i, cara: 0, zoom: false }); lectorVisor(); };
function lectorFull(si) { // además se quitan las barras del navegador, donde se puede (en iPhone, no)
  LE.full = si; LE.zoom = false; if (!$('#lvisor').hidden) lectorVisor();
  try { if (si) $('#lvisor').requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
}
function lectorCierra() { const v = $('#lvisor'); v.hidden = true; v.innerHTML = ''; document.body.style.overflow = ''; if (LE.full) lectorFull(false); }

// Elegir el archivo. Con un campo de archivo sin tipo, Chrome para Android ofrece también cámara y grabadora, y pide sus permisos. Este otro selector abre el explorador
// de archivos, en Descargas. Donde no lo hay, «octet-stream» quiere decir «cualquier archivo» y no enseña la cámara; con varios tipos, un Chrome antiguo volvería a enseñarla.
async function lectorElige() {
  if (window.showOpenFilePicker) try { const [h] = await window.showOpenFilePicker({ id: 'escenario', startIn: 'downloads' }); return await h.getFile(); } catch (e) { if (e.name === 'AbortError') return null; console.warn('selector', e); }
  const and = /Android/.test(navigator.userAgent), tipo = !and ? '.json,application/json' : /Firefox/.test(navigator.userAgent) ? 'application/json,application/octet-stream,text/plain' : 'application/octet-stream';
  return new Promise(ok => pickFiles(tipo, false, ([f]) => ok(f)));
}

async function initLector() {
  try { await lectorRecursos(); } catch (e) { console.error(e); $('#banner').textContent = 'No se ha podido cargar. Comprueba la conexión y vuelve a abrir la página.'; $('#banner').style.display = 'block'; return; }
  window.history.replaceState({ v: 'inicio' }, ''); await lectorInicio();
  // el botón Atrás del móvil: de la carta a la lista y de la lista al inicio
  window.addEventListener('popstate', e => { const v = e.state?.v; if (v === 'visor') return $('#lvisor').hidden && LE.cartas.length ? lectorVisor() : 0; if (!$('#lvisor').hidden) return lectorCierra(); if (v === 'inicio') { status(''); LE.mira?.disconnect(); lectorInicio(); } else if (v === 'esc' && LE.cartas.length) lectorEscenario(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (e.target.closest('#modal')) return;
    if (!b) { const c = e.target.closest('#lzoom > div'); if (c) { const q = c.getBoundingClientRect(), x = (e.clientX - q.left) / q.width, y = (e.clientY - q.top) / q.height; LE.gir ? lectorZoom(y, 1 - x) : lectorZoom(x, y); } return; }
    if (d.abrir != null) lectorElige().then(f => f && lectorEspera(() => lectorArchivo(f)));
    else if (d.l != null) lectorEspera(async () => lectorAbre(JSON.parse(await (await alm.lee('lectura/' + d.l)).datos.text())));
    else if (d.q != null) { if (confirm(`¿Quitar «${d.q}» de este móvil? El archivo original no se borra.`)) alm.quita('lectura/' + d.q).then(lectorInicio); }
    else if (d.ab != null) lectorEspera(() => lectorAbre(clone(LE.ab)));
    else if (d.ej != null) lectorEspera(lectorEjemplo);
    else if (d.idi != null) { const i = IDIOMA === 'en' ? 'es' : 'en'; setInterfaz(i); IDIOMA = i; invalidate(); GU.cache.clear(); $('.lbarra') ? lectorEscenario() : lectorInicio(); }
    else if (d.atras != null) window.history.back();
    else if (d.t) { lectorTab(d.t); scrollTo(0, 0); }
    else if (d.i != null) lectorVer({ i: +d.i });
    else if (d.mapa) lectorVer({ mapa: d.mapa });
    else if (d.va) lectorVa(+d.va);
    else if (d.gira != null) { LE.cara = 1 - LE.cara; LE.zoom = false; lectorVisor(); }
    else if (d.zoom != null) lectorZoom();
    else if (d.full != null) lectorFull(!LE.full);
  });
  document.addEventListener('change', e => {
    if (e.target.dataset.alc != null) { LE.alc = e.target.value; lectorCartas(); }
    if (e.target.dataset.ir != null && e.target.value) { const s = $('#ls-' + e.target.value), x = s.querySelector('details'); if (x) x.open = true; s.scrollIntoView(); e.target.value = ''; }
  });
  // pasar de carta con el dedo, salvo si está ampliada (ahí el dedo la mueve) o se usan dos
  let t0 = null; const v = $('#lvisor');
  v.addEventListener('touchstart', e => { t0 = e.touches.length === 1 && !LE.zoom && (visualViewport?.scale || 1) < 1.05 ? e.touches[0] : null; }, { passive: true });
  v.addEventListener('touchend', e => { if (!t0) return; const t = e.changedTouches[0], dx = t.clientX - t0.clientX, dy = t.clientY - t0.clientY, [x, y] = LE.gir ? [dy, -dx] : [dx, dy]; t0 = null; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) lectorVa(x < 0 ? 1 : -1); });
  let an = innerWidth; window.addEventListener('resize', () => { // al girar el móvil o al entrar y salir de pantalla completa
    const ancho = innerWidth !== an; an = innerWidth; if (!v.hidden && (ancho || !LE.zoom)) lectorVisor();
    if (ancho && $('.lbarra')) { lectorCartas(); if (LE.tab === 'guia') lectorMapas(); }
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && LE.full) lectorFull(false); }); // se ha salido con el gesto del móvil
}
