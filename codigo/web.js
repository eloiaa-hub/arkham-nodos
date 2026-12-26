// El mismo programa funciona de dos maneras:
//  - Descargado y abierto con Iniciar: iniciar.py lee y guarda en las carpetas del ordenador (peticiones api/…).
//  - En la página web: no hay servidor. Esas mismas peticiones se contestan aquí, con web/recursos.json (lo que trae el programa)
//    y con IndexedDB (lo que hace cada persona, que se queda en su navegador).
let WEB = false, RECURSOS = null;
const WEB_REPO = 'https://github.com/eloiaa-hub/arkham-nodos', webFetch = window.fetch.bind(window);

// ---------- almacén del navegador: clave → valor ----------
const alm = (() => {
  let db;
  const abre = () => db ||= new Promise((ok, ko) => { const r = indexedDB.open('arkham-nodos', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; ko(r.error); }; });
  const usa = async (modo, f) => { const t = (await abre()).transaction('kv', modo), q = f(t.objectStore('kv')); return new Promise((ok, ko) => { t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error || new Error('No queda sitio en el navegador')); }); };
  const rango = pre => IDBKeyRange.bound(pre, pre + '\uffff');
  return {
    lee: k => usa('readonly', s => s.get(k)), pon: (k, v) => usa('readwrite', s => s.put(v, k)), quita: k => usa('readwrite', s => s.delete(k)),
    claves: pre => usa('readonly', s => s.getAllKeys(rango(pre))),
    async todo(pre) { const ks = await this.claves(pre), vs = await usa('readonly', s => s.getAll(rango(pre))); return ks.map((k, i) => [k.slice(pre.length), vs[i]]); },
  };
})();

// ---------- respuestas ----------
const webJSON = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const webFecha = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return { a: `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`, l: `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` }; };
const webTexto = async b => typeof b === 'string' ? b : b instanceof Blob ? b.text() : String(b ?? '');
const webProyecto = json => { let inv = false; try { inv = JSON.parse(json).prog === 'investigadores'; } catch (e) {} return { t: Date.now(), inv, json }; };
async function webCopia(base, json) { // se conservan las 10 últimas de cada proyecto
  const n = `${base}-${webFecha().a}`; await alm.pon('copia/' + n, webProyecto(json));
  const viejas = (await alm.claves(`copia/${base}-`)).filter(k => k.length === ('copia/' + n).length && /-\d{8}-\d{6}$/.test(k)).sort(); for (const k of viejas.slice(0, -10)) await alm.quita(k);
  return n;
}
async function webVersion(p) { const f = webFecha(); await alm.pon(`version/${p.id}/${f.a}`, { ...p, fecha: f.l }); }

const WEB_GET = {
  async recursos() {
    const mias = (await alm.todo('pieza/')).map(([n, p]) => ({ nombre: n, archivo: `piezas/${p.carpeta}/${n}`, carpeta: p.carpeta, previa: p.src, propia: true })), suyas = new Set(mias.map(p => p.nombre));
    const tys = (await alm.todo('tipografia/')).map(([n, t]) => ({ familia: t.familia, archivo: n + '.otf', url: `fuentes/propias/${n}.otf`, peso: t.peso, estilo: t.estilo })), nuevas = new Set(tys.map(t => t.archivo));
    const con = l => [...l.filter(f => !nuevas.has(f.archivo)), ...tys];
    return { ok: true, librerias: true, fuentes: con(RECURSOS.fuentes), fuentes_en_uso: con(RECURSOS.fuentes_en_uso), oficiales: RECURSOS.oficiales, piezas: [...RECURSOS.piezas.filter(p => !suyas.has(p.nombre)), ...mias] };
  },
  fuentes: () => WEB_GET.recursos(),
  async plantillas() {
    const tocadas = Object.fromEntries(await alm.todo('plantilla/'));
    return { ok: true, plantillas: [...RECURSOS.plantillas.map(p => tocadas[p.id] || p), ...Object.values(tocadas).filter(p => !p.oficial)] };
  },
  'plantilla-versiones': async q => ({ ok: true, versiones: (await alm.todo(`version/${q.get('id')}/`)).reverse().map(([a, v]) => ({ archivo: a, fecha: v.fecha })) }),
  async tipografias() {
    const ts = await alm.todo('tipografia/'), nuevas = new Set(ts.map(([, t]) => t.familia));
    return { ok: true, lista: [...new Set([...RECURSOS.tipografias.lista, ...ts.map(([n]) => n)])], simbolos: [...RECURSOS.tipografias.simbolos.filter(s => !nuevas.has(s.familia)), ...ts.flatMap(([, t]) => Object.values(t.fuente.glifos || {}).filter(g => g.nombre && g.c).map(g => ({ nombre: g.nombre, u: g.u, familia: t.familia })))] };
  },
  terminos: async () => ({ ok: true, texto: await alm.lee('terminos') ?? null }),
  async proyectos(q) { const l = (await alm.todo(q.get('copias') ? 'copia/' : 'proyecto/')).sort((a, b) => b[1].t - a[1].t); return { ok: true, proyectos: l.map(([n]) => n), investigadores: l.filter(([, p]) => p.inv).map(([n]) => n) }; },
};
const WEB_POST = {
  async proyecto(q, b) { // si ya había uno con ese nombre, el de antes pasa a las copias
    const n = (q.get('nombre') || 'proyecto').trim(), s = await webTexto(b), antes = await alm.lee('proyecto/' + n);
    if (antes && antes.json !== s) await webCopia(n, antes.json);
    await alm.pon('proyecto/' + n, webProyecto(s)); return { ok: true, archivo: 'este navegador' };
  },
  copia: async (q, b) => ({ ok: true, archivo: await webCopia(q.get('nombre') || 'proyecto', await webTexto(b)) }),
  async terminos(q, b) { await alm.pon('terminos', await webTexto(b)); return { ok: true }; },
  async plantilla(q, b) {
    const d = JSON.parse(await webTexto(b)), k = 'plantilla/' + d.id, base = RECURSOS.plantillas.find(p => p.id === d.id), antes = await alm.lee(k) || base;
    if (base && !d.oficial) return { ok: false, error: 'Ese nombre es el de una plantilla oficial.' };
    if (d.oficial && !d.desbloqueada) return { ok: false, error: 'La plantilla oficial está bloqueada.' };
    if (antes && 'base' in d && (antes.modificada ?? null) !== d.base) return { ok: false, error: 'Esta plantilla se ha guardado desde otra ventana. Cierra esta y ábrela de nuevo para no perder esos cambios.' };
    if (antes) await webVersion(antes);
    const nueva = { app: 'arkham-nodos', formato: 1, id: d.id, tipo: d.tipo, oficial: !!d.oficial, modificada: new Date().toISOString(), plantilla: d.plantilla };
    await alm.pon(k, nueva); return { ok: true, plantilla: nueva };
  },
  async 'plantilla-borrar'(q, b) { const { id } = JSON.parse(await webTexto(b)), p = await alm.lee('plantilla/' + id); if (p) { await webVersion(p); await alm.quita('plantilla/' + id); } return { ok: true }; },
  async tipografia(q, b) { const d = JSON.parse(await webTexto(b)), n = q.get('nombre'), antes = q.get('antes'); await alm.pon('tipografia/' + n, d); if (antes && antes !== n) await alm.quita('tipografia/' + antes); return { ok: true, archivo: 'este navegador' }; },
};
async function webPide(url, op = {}) {
  if (!WEB || typeof url !== 'string' || /^(data|blob|https?):/.test(url)) return webFetch(url, op);
  const [ruta, qs = ''] = url.split('?'), q = new URLSearchParams(qs), partes = ruta.split('/').map(decodeURIComponent);
  try {
    if (partes[0] === 'api') { const f = (op.method === 'POST' ? WEB_POST : WEB_GET)[partes[1]]; return f ? webJSON(await f(q, op.body)) : webJSON({ ok: false, error: 'Esto necesita la versión descargable.' }, 404); }
    if (partes[0] === 'proyectos') { const p = await alm.lee(partes[1] === 'copias' ? 'copia/' + partes.slice(2).join('/') : 'proyecto/' + partes.slice(1).join('/')); return p ? new Response(p.json) : webJSON({ ok: false }, 404); }
    if (ruta.startsWith('plantillas/versiones/')) return webJSON(await alm.lee(`version/${partes[2]}/${partes[3]}`));
    if (ruta.startsWith('fuentes/propias/')) {
      const t = await alm.lee('tipografia/' + partes[2].replace(/\.tipografia\.json$|\.otf$/, ''));
      if (t) return /\.otf$/.test(partes[2]) ? new Response(Uint8Array.from(atob(t.otf), c => c.charCodeAt(0))) : webJSON(t.fuente);
    }
  } catch (e) { return webJSON({ ok: false, error: e.message || String(e) }, 500); }
  return webFetch(url, op.cache === 'no-store' ? { ...op, cache: 'default' } : op); // lo que trae la página se vuelve a pedir solo si ha cambiado
}
window.fetch = webPide;

// ¿Hay servidor propio? Solo se pregunta en este ordenador; en cualquier otra dirección es la página web
async function webConecta() {
  if (WEB || RECURSOS || location.protocol === 'file:') return;
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) try { const h = await (await webFetch('api/hola', { cache: 'no-store' })).json(); if (h.app === 'arkham-nodos') return; } catch (e) {}
  const r = await webFetch('web/recursos.json', { cache: 'no-cache' }); if (!r.ok) return;
  RECURSOS = await r.json(); WEB = true; document.body.classList.add('web'); navigator.storage?.persist?.(); if (LECTOR) return;
  const pon = (id, texto, titulo) => { const b = $(id); if (texto) b.textContent = texto; b.title = titulo; };
  pon('#btnSave', '', 'Guardar el proyecto en este navegador'); pon('#btnRespaldo', '⇩ Descargar', 'Descarga el proyecto con sus imágenes en un archivo, para guardarlo o abrirlo en otro ordenador');
  pon('#btnLib', '', 'Añadir imágenes tuyas: se guardan en este navegador'); pon('#btnPack', '', 'Descarga un ZIP con las cartas y los marcos en CMYK para abrirlo con el exportador del PC');
}
const guardadoEn = carpeta => WEB ? 'este navegador' : `la carpeta ${carpeta}/`;

// ---------- lo que está abierto: en la web va a IndexedDB, porque con imágenes no cabe en localStorage ----------
const webGuardaActual = json => alm.pon('actual/' + STORE, json);
const webLeeActual = async () => { try { return JSON.parse(await alm.lee('actual/' + STORE) || 'null'); } catch (e) { return null; } };

// ---------- piezas propias ----------
async function webSubirPiezas(files) {
  const m = modal('Añadir piezas', `<p>Se guardan en este navegador y puedes usarlas en todos tus proyectos.</p><div class="row"><label>Carpeta <select data-c>${Object.values(PIEZA_CARPETAS).map(c => `<option>${c}</option>`).join('')}</select></label><button class="primary" data-go>Guardar</button></div><p class="suave">«Imagenes» es para las ilustraciones y «Iconos Escenario» para el icono del escenario.</p>`);
  m.querySelector('[data-go]').onclick = async () => {
    const carpeta = m.querySelector('[data-c]').value, mal = [];
    for (const f of files) {
      if (!/^image\//.test(f.type) || /\.tiff?$/i.test(f.name)) { mal.push(f.name); continue; }
      const n = f.name.replace(/\.[^.]+$/, ''); if (RECURSOS.piezas.some(p => p.nombre === n)) { mal.push(f.name); continue; }
      try { await alm.pon('pieza/' + n, { carpeta, src: await readURL(f) }); } catch (e) { mal.push(f.name); }
    }
    m.style.display = 'none'; await loadResources(); G.thumbCache.clear(); refresh();
    if (mal.length) modal('No se han añadido todas', `<p translate="no">${esc(mal.join(', '))}</p><p>Usa PNG, JPG, WEBP o SVG, con un nombre distinto del de las piezas que trae el programa.</p>`);
  };
}
async function webQuitarPieza(n) { await alm.quita('pieza/' + n); await loadResources(); G.thumbCache.clear(); refresh(); }

// ---------- el proyecto en un archivo, con las imágenes propias que usa dentro ----------
async function webDescargar() {
  closeInPlace?.(true);
  const o = JSON.parse(JSON.stringify(paraArchivo(P))); o.library ||= {};
  for (const i of piezasUsadas().filter(i => i.propia)) { const k = Object.keys(ASSET_INFO).find(k => ASSET_INFO[k] === i); o.library[k] ||= { src: await readURL(await (await fetch(ASSETS[k])).blob()), w: i.w, h: i.h }; }
  const nombre = (slug(P.nombre) || 'proyecto') + '.arkham.json'; download(new Blob([JSON.stringify(o)], { type: 'application/json' }), nombre); copiaHecha(); status('Proyecto descargado');
  if (!INV) avisoGuardado('Proyecto descargado', nombre, `<p>📱 Este archivo también se puede leer en el móvil. <a href="leer.html" target="_blank">Cómo se hace</a></p>`, 12000);
}

// ---------- recordatorio: el trabajo solo está en este navegador hasta que se descarga ----------
// { huella: lo último descargado, desde: primer cambio sin descargar, luego: no avisar hasta }
const COPIA = { get clave() { return 'arkham.copia' + (INV ? '.inv' : ''); }, espera: 30 * 60e3, pausa: 24 * 3600e3 };
const copiaLee = () => { try { return JSON.parse(localStorage.getItem(COPIA.clave)) || {}; } catch (e) { return {}; } };
const copiaPon = o => { try { localStorage.setItem(COPIA.clave, JSON.stringify(o)); } catch (e) {} };
const copiaHuella = () => { const { view, abierto, exportes, ...o } = P; return huellaTxt(JSON.stringify(o)); };
function copiaHecha() { if (!WEB) return; copiaPon({ huella: copiaHuella() }); $('#avisoCopia')?.remove(); }
function miraCopia() {
  if (!WEB || MAQ || LECTOR || document.hidden) return;
  const c = copiaLee(), h = copiaHuella(), hay = P.nodes.some(n => CARD_TYPES[n.kind] && n.kind !== 'referencia');
  if (!hay || c.huella === h) { if (c.desde) copiaPon({ huella: c.huella }); $('#avisoCopia')?.remove(); return; }
  if (!c.desde) return copiaPon({ ...c, desde: Date.now() });
  if (Date.now() - c.desde < COPIA.espera || Date.now() < (c.luego || 0) || $('#avisoCopia') || $('#modal').style.display === 'flex') return;
  const d = document.createElement('div'); d.id = 'avisoCopia'; d.setAttribute('role', 'status');
  d.innerHTML = '<div><b>Guarda una copia de tu trabajo</b><p>Tus últimos cambios solo están en este navegador. Si se borran sus datos, se pierden.</p></div><button class="primario" data-si>⇩ Descargar ahora</button><button data-no>Mañana</button>';
  d.onclick = e => { if (e.target.dataset.si != null) webDescargar(); else if (e.target.dataset.no != null) { copiaPon({ ...copiaLee(), luego: Date.now() + COPIA.pausa }); d.remove(); } };
  document.body.append(d);
}
setInterval(miraCopia, 60e3);

// ---------- el ZIP para el exportador del PC (exportador.py): el paquete de impresión, los TIFF que usa y, si se pide, las láminas de Tabletop Simulator ----------
const WEB_EXPORTADOR = WEB_REPO + '/releases/latest/download/Arkham-Exportador.exe';
const webNombre = (...x) => [slug(P.nombre) || 'escenario', ...x].filter(Boolean).join('-');
const webDatos = mas => ({ name: 'exportar.json', data: JSON.stringify({ app: 'arkham-nodos', formato: 1, nombre: P.nombre || '', fecha: Date.now(), ...mas }) });
async function webTiffs(nombres, avance) {
  const l = RECURSOS.piezas.filter(p => /^tiff?$/.test(p.tipo) && (nombres.includes(p.nombre) || p.nombre === 'Herida')), res = []; // Herida lleva dentro el perfil CMYK: va siempre
  for (const p of l) {
    avance(`Descargando los marcos en CMYK… ${res.length + 1} de ${l.length}`);
    const r = await webFetch(p.archivo.split('/').map(encodeURIComponent).join('/')); if (!r.ok) throw new Error(`No se ha podido descargar «${p.nombre}». Comprueba la conexión y repítelo.`);
    res.push({ name: p.archivo, data: await r.blob() });
  }
  return res;
}
async function webTTS(alcance, cards, avance) { // @@CARPETA@@ lo cambia el exportador por la carpeta donde deja las láminas
  const files = [];
  await dibujaTTS(alcance, cards, async (q, body) => { if (q.archivo) files.push({ name: 'tts/' + q.archivo, data: body }); return { ok: true, carpeta: 'tts-' + webFecha().a, url: '@@CARPETA@@' }; }, avance);
  return files;
}
async function webExportaTTS(cards, avance) {
  const files = await webTTS(TTS.alcance, cards, avance); avance('Guardando…');
  const nombre = webNombre('tabletop', enIngles() ? 'EN' : '') + '.zip'; download(await makeZip([webDatos({ cmyk: false, tts: true }), ...files]), nombre); webListo([nombre]);
}
async function webExporta(alc, trabajos, solo, tts) {
  const m = modal('Preparando el ZIP…', '<p data-av>Preparando…</p>'); m.querySelector('[data-close]').style.display = 'none'; m.onclick = null;
  const avance = t => { const e = m.querySelector('[data-av]'); if (e) e.textContent = t; status(t); };
  const col = alc && alc !== 'esc' && gnode(alc), antes = IDIOMA, A = ajustesControl(), hechos = [];
  try {
    for (const { i, lista, base, guia } of trabajos) {
      IDIOMA = i; invalidate();
      const huellas = huellasCartas(lista), hg = guia ? huellaGuia() : '', total = guia ? conGuia(lista) : lista;
      const zip = await printPackage(null, { lista: total, avance: (n, de) => avance(`Dibujando la carta ${n} de ${de}…`), extra: async usadas => [
        webDatos({ cmyk: true, tts: !!tts, idioma: i, tinta: A.tinta, bajar: A.bajar }), ...await webTiffs(usadas, avance), ...(tts ? await webTTS(alc, alcanceCards(alc), avance) : [])] });
      const nombre = webNombre(col ? slug(col.props.nombre) : '', solo ? 'cambios' : '', i === 'en' ? 'EN' : '') + '.zip'; download(zip, nombre); hechos.push(nombre);
      if (lista.length) apuntaExporte({ i, lista, alc, carpeta: nombre, base, huellas, guia: hg });
    }
    webListo(hechos);
  } catch (e) { console.error(e); status('Error al exportar'); modal('Error al exportar', `<p>${esc(e.message)}</p>`); }
  finally { IDIOMA = antes; invalidate(); }
}
function webListo(nombres) {
  status('ZIP descargado');
  modal('ZIP descargado', `<p>Está en tu carpeta de descargas: <b translate="no">${esc(nombres.join(', '))}</b></p>
    <ol><li><a href="${WEB_EXPORTADOR}">Descarga el exportador</a>, solo la primera vez. Es para Windows y no hay que instalar nada.</li><li>Ábrelo y elige el ZIP.</li><li>Pulsa <b>Exportar</b>.</li></ol>
    <p class="suave">En Mac o Linux, usa <b>Exportador</b> de la <a href="${WEB_REPO}#cómo-se-instala" target="_blank">versión descargable</a>.</p>`);
}
