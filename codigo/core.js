// Núcleo: utilidades, texto enriquecido y render de capas.
// Piezas (ASSETS: nombre -> dirección blob:) y fuentes (FONT_CSS) se cargan desde las carpetas al arrancar (main.js).
// v0.37: la dirección es corta y la imagen está una sola vez en memoria. Con dataURI, cada <img> llevaba dentro la imagen entera
// (cientos de MB de texto al dibujar la lista de piezas) y el programa se quedaba parado.
let ASSETS = {}, ASSET_INFO = {}, FONT_CSS = '', SERVER = false;
// Un mismo código para los tres programas: «Creador de escenarios» (arkham-nodos.html), «Maquetador de cartas» (maquetador.html)
// y «Creador de investigadores» (investigadores.html, v0.59; lo suyo está en investigadores.js)
const MAQ = document.body?.dataset?.prog === 'maquetador', INV = document.body?.dataset?.prog === 'investigadores', LECTOR = document.body?.dataset?.prog === 'lector'; // LECTOR: leer.html, solo para leer (lector.js)
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clone = o => JSON.parse(JSON.stringify(o));
const FONTS = { Arno: "'Arno', 'Crimson Pro'", 'Arno Caption': "'Arno Caption', 'Arno', 'Crimson Pro'", Teutonic: "'Teutonic'", Bolton: "'Bolton'", AHIcons: "'AHIcons'", 'Sans (sistema)': 'system-ui, sans-serif' };
const normName = s => String(s).normalize('NFC').replace(/ñ/gi, 'ny').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
let RID = 0;
// Tamaño de la carta: w,h = lienzo completo (con sangrado); bleed = sangrado en px a 300 ppp
const DEF_SIZE = { w: 739, h: 1049, bleed: 0 };
const sizeOf = c => (c && c.size) || DEF_SIZE;
// Proyecto: grafo de nodos + biblioteca de piezas. Lo rellena main.js
let P = { version: 3, library: {}, nodes: [], links: [], view: { x: 40, y: 40, z: 0.8 } };

// ---------- texto enriquecido ----------
const numField = (v, data) => parseFloat(fill(v ?? 0, data)) || 0;
// v0.67 · Dos juegos de marcos: los de Shoggoth (CAP01) y los propios. Cambia lo que se dibuja y se exporta, no las plantillas ni las cartas.
const MARCOS_PAR = { agenda: 'plan_propio', agenda_back: 'plan_propio_b', act: 'acto_propio', act_back: 'acto_propio_b', location_back: 'lugar_propio', location: 'lugar_propio_b', treachery: 'traicion_propio', enemy: 'enemigo_propio', enemy_subtitle: 'enemigo_unico_propio' };
for (const c of ['guardian', 'seeker', 'rogue', 'mystic', 'survivor', 'neutral', 'multi', 'specialist']) Object.assign(MARCOS_PAR, { ['skill_' + c]: 'habilidad_propio_' + c, ['asset_' + c]: 'apoyo_propio_' + c, [`asset_${c}_subtitle`]: `apoyo_propio_${c}_sub`, [c === 'multi' ? 'event_multi_2' : 'event_' + c]: 'evento_propio_' + c }); // v0.71 a v0.73
MARCOS_PAR.event_multi_3 = 'evento_propio_multi_3';
// v0.74 · Debilidades: la de Enemigo tiene dos modelos, con triángulo y con círculo para el icono
Object.assign(MARCOS_PAR, { treachery_weakness: 'debilidad_propio_traicion', enemy_weakness: 'debilidad_propio_enemigo', enemy_weakness_story: 'debilidad_propio_enemigo_historia' });
for (const [a, b] of [['asset', 'apoyo'], ['event', 'evento'], ['skill', 'habilidad']]) Object.assign(MARCOS_PAR, { [a + '_weakness']: 'debilidad_propio_' + b, [a + '_weakness_subtitle']: `debilidad_propio_${b}_sub` });
// v0.75 · Investigador: por clase, normal y paralelo, anverso y reverso
for (const c of ['guardian', 'seeker', 'rogue', 'mystic', 'survivor', 'neutral']) for (const [p, q] of [['', ''], ['parallel_', 'paralelo_']]) Object.assign(MARCOS_PAR, { [`investigator_${p}${c}`]: `investigador_propio_${q}${c}`, [`investigator_back_${p}${c}`]: `investigador_propio_${q}${c}_b` });
// v0.76 · Referencia y Carta de Escenario: el mismo marco con el hueco del icono y sin él (este es también el del reverso de Historia)
Object.assign(MARCOS_PAR, { scenario: 'referencia_propio', scenario_no_circle: 'referencia_propio_sin_icono' });
// v0.78 · Lugar con subtítulo, Carta de Historia (un solo marco propio: los frisos son transparentes y el color va en una capa debajo) y Plan y Acto a carta completa
Object.assign(MARCOS_PAR, { location_back_subtitle: 'lugar_propio_sub', location_subtitle: 'lugar_propio_b_sub', act_agenda_full_front: 'completa_propio', act_agenda_full_back: 'completa_propio_b' });
for (const c of ['neutral', 'guardian', 'seeker', 'rogue', 'mystic', 'survivor', '']) MARCOS_PAR['story_' + c] = 'historia_propio'; // el último es el general: a él se vuelve con los marcos de Shoggoth
// v0.70 · Los marcos propios que cambian de modelo en el Capítulo 2. Los demás tipos usan el mismo en los dos capítulos
const MARCOS_CAP2 = { enemigo_propio: 'enemigo_propio_cap2', enemigo_unico_propio: 'enemigo_unico_propio_cap2' };
for (const m of Object.values(MARCOS_PAR)) if (m.startsWith('habilidad_')) MARCOS_CAP2[m] = m + '_cap2';
const CAP2_INV = Object.fromEntries(Object.entries(MARCOS_CAP2).map(([a, b]) => [b, a]));
const CAP2_TIPOS = ['enemigo', 'enemigo_unico', 'habilidad'];
const MARCOS_INV = Object.fromEntries(Object.entries(MARCOS_PAR).map(([a, b]) => [b, a]).flatMap(([b, a]) => MARCOS_CAP2[b] ? [[b, a], [MARCOS_CAP2[b], a]] : [[b, a]]));
const MARCOS_TIPOS = { plan: 'Plan', acto: 'Acto', lugar: 'Lugar', traicion: 'Traición', enemigo: 'Enemigo', enemigo_unico: 'Enemigo único', habilidad: 'Habilidad', apoyo: 'Apoyo', apoyo_historia: 'Apoyo Historia', evento: 'Evento', debilidad: 'Debilidades', debilidad_apoyo: 'Debilidades', debilidad_evento: 'Debilidades', debilidad_habilidad: 'Debilidades', debilidad_enemigo: 'Debilidades', personaje: 'Investigador', referencia: 'Referencia', carta_historia: 'Carta de Historia', completa: 'Plan y Acto a carta completa', especial: 'Carta de Escenario' }; // tipos que ya tienen marco propio
// 'shoggoth' | 'propios' | '' = lo que diga cada plantilla. En el Maquetador es solo de esa ventana.
// Los marcos de otro juego (agenda, act, treachery…) no vienen con el programa: si no están en piezas/, se usan los propios y no sale el botón
const hayOtrosMarcos = () => ['agenda', 'act', 'location', 'treachery', 'enemy'].some(k => ASSETS[k]);
function juegoMarcos() { if (!hayOtrosMarcos()) return 'propios'; if (MAQ) { try { return localStorage.getItem('arkham.marcosMaq') || ''; } catch (e) { return ''; } } return P.marcos || ''; }
// '1' | '2': el capítulo de los marcos propios. En el Maquetador es solo de esa ventana.
function capituloMarcos() { if (MAQ) { try { return localStorage.getItem('arkham.capituloMaq') || '1'; } catch (e) { return '1'; } } return P.capitulo || '1'; }
function marcoVisto(m) {
  const base = CAP2_INV[m] || m, j = juegoMarcos() || (/^(skill|asset|event|investigator|scenario|story|act_agenda_full)(_|$)|_weakness/.test(base) && P.tipos && !INV ? marcosEnUso(['plan', 'acto', 'enemigo']) : ''), // el marco de Habilidad, Apoyo, Evento e Investigador sale de la clase, no de la plantilla: sin elegir, sigue a los demás (también las Debilidades, v0.74, y los de Referencia, v0.76)
     otro = j === 'propios' ? MARCOS_PAR[base] : j === 'shoggoth' ? MARCOS_INV[base] : '', hay = x => x && (ASSETS[x] || P.library[x]);
  const v = hay(otro) ? otro : base; // si falta la pieza del otro juego, se queda la que hay
  return capituloMarcos() === '2' && hay(MARCOS_CAP2[v]) ? MARCOS_CAP2[v] : v;
}
// En el modelo del Capítulo 2 hay capas que van en otro sitio: lo que se mueve cada una respecto a la plantilla (que no se toca)
const CAP2_CAPAS = {
  enemigo: {
    'Texto': { h: 17.5 }, 'Victoria': { x: 495.9, y: 83.1, w: -413.8 }, 'Icono de conjunto': { x: .6, y: -21 }, 'Tipo de carta': { x: 2.2, y: -22.1 },
    'Herida': { x: 9.8, y: -45.1, stepX: -4, stepY: 14 }, 'Horror': { x: -8.2, y: -45.1, stepX: 2, stepY: 14 },
  },
  habilidad: {
    'Nivel (media luna y puntos)': { x: -8, y: 8 }, 'Tipo de carta': { x: -6, y: -1.7 }, 'Nombre': { x: -10, w: -20, align: 'left' }, 'Subtítulo': { x: -60, w: 100, align: 'left' },
    'Rasgos': { x: -20, y: -2, w: 30 }, 'Texto': { x: -65, y: -2, w: 84 },
  },
};
// v0.75 · En los investigadores paralelos, el nombre y los atributos van sobre fondo oscuro: el texto que siga en el negro de la plantilla se ve en blanco
const PARALELO_BLANCO = ['Nombre', 'Subtítulo', 'Voluntad', 'Intelecto', 'Combate', 'Agilidad'];
function textoParalelo(faces, d) {
  return faces.map((f, i) => !/^investiga(tor(_back)?_parallel|dor_propio_paralelo)_/.test(i ? d.marco_b : d.marco) ? f
    : { ...f, nodes: f.nodes.map(n => n.type === 'text' && PARALELO_BLANCO.includes(n.name) && /^#231f20$/i.test(n.color) ? { ...n, color: '#ffffff' } : n) });
}
function capasCap2(faces, d) {
  const m = marcoVisto(d.marco); faces = textoParalelo(faces, d);
  if (String(m || '').startsWith('apoyo_propio_') && ASSETS.aro_propio) faces = faces.map((f, i) => i || !f.nodes.some(n => n.src === 'no_level') ? f : { ...f, nodes: f.nodes.map(n => n.src === 'no_level' ? { ...n, src: 'aro_propio' } : n) }); // v0.72 · el aro del icono de Apoyo Historia
  if (!CAP2_INV[m]) return faces;
  const mueve = CAP2_CAPAS[m.split('_')[0]] || {}, rotulo = m.startsWith('enemigo') && String(d.victoria ?? '').trim();
  return faces.map((f, i) => i ? f : { ...f, nodes: f.nodes.flatMap(n => {
    if (n.type === 'image' && n.src === '{marco}') return rotulo ? [n, { ...n, id: 'cap2_victoria', name: 'Rótulo de Victoria', src: 'victoria_propio_cap2', locked: true }] : [n];
    const q = mueve[n.name]; return q ? [Object.entries(q).reduce((o, [k, v]) => { o[k] = typeof v === 'number' ? (+o[k] || 0) + v : v; return o; }, { ...n })] : [n];
  }) });
}
// v0.78 · Lugar con subtítulo (campo con_subtitulo): cambia el marco por el que lleva la cartela y añade la capa del texto. Lo hace el programa, así vale con cualquier plantilla de Lugar
const MARCOS_SUB = { location_back: 'location_back_subtitle', location: 'location_subtitle', lugar_propio: 'lugar_propio_sub', lugar_propio_b: 'lugar_propio_b_sub' };
const CAPA_SUB = N('text', 'Subtítulo', 231, 110, 360, 40, { id: 'lugar_sub', text: '{subtitulo}', size: 6.9 * PT, weight: 600, color: INK2, align: 'center', valign: 'baseline', base: 28, autofit: true });
function marcoSub(d, porCara) {
  for (const s of ['', '_b']) if (d['con_subtitulo' + (porCara ? s : '')] === 'Sí') { const m = MARCOS_SUB[marcoVisto(d['marco' + s])]; if (m && (ASSETS[m] || P.library[m])) d['marco' + s] = m; }
}
function capaSub(faces, d, porCara) {
  return faces.map((f, i) => {
    const s = i ? '_b' : '', t = porCara ? s : ''; if (d['con_subtitulo' + t] !== 'Sí' || !/^(location|lugar_propio)/.test(d['marco' + s] || '')) return f;
    if (f.nodes.some(n => n.type === 'text' && /\{subtitulo(_b)?\}/.test(n.text))) return f; // la plantilla ya trae la suya
    const j = f.nodes.findIndex(n => n.name === 'Nombre') + 1 || f.nodes.length;
    return { ...f, nodes: [...f.nodes.slice(0, j), { ...CAPA_SUB, text: `{subtitulo${t}}` }, ...f.nodes.slice(j)] };
  });
}
// v0.71 · Con el marco propio de Habilidad, de Apoyo (v0.72), de Evento (v0.73) o de Debilidad (v0.74), también son propias las piezas sueltas: nivel, cajas de los iconos, coste, salud, cordura y ranuras
function piezasPropias(d) {
  if (!/^(habilidad|apoyo|evento|debilidad)_propio_/.test(marcoVisto(d.marco))) return d;
  const pon = (k, v) => { if (v && ASSETS[v]) d[k] = v; }, nivel = /^skill_(no_level|\d)$/.exec(d.aro_img || '');
  if (nivel) pon('aro_img', 'nivel_propio_' + (nivel[1] === 'no_level' ? 'sin' : nivel[1]));
  for (let i = 1; i <= 5; i++) { const c = /^skill_box_(\w+)$/.exec(d['caja' + i] || ''); if (c) pon('caja' + i, 'caja_propio_' + c[1]); }
  const coste = /^(\w+)_(no_level|\d)$/.exec(d.coste_img || '');
  if (coste) pon('coste_img', `coste_propio_${coste[1]}_${coste[2] === 'no_level' ? 'sin' : coste[2]}`);
  for (const k of ['ranura_img', 'ranura2_img']) if (/^slot_/.test(d[k] || '')) pon(k, 'ranura_propio_' + d[k].slice(5));
  if (d.salud_img === 'health_base') pon('salud_img', 'salud_propio');
  if (d.cordura_img === 'sanity_base') pon('cordura_img', 'cordura_propio');
  return d;
}
// v0.77 · Reversos comunes propios: se eligen aparte de los marcos y solo si el proyecto lo pide, porque un reverso distinto del oficial marca la carta en un mazo mezclado
const TRASERAS_PAR = { encounter: 'reverso_propio_encuentros', player: 'reverso_propio_jugador' };
const hayOtrosReversos = () => !!(ASSETS.encounter || ASSETS.player);
const juegoReversos = () => !hayOtrosReversos() ? 'propios' : !MAQ && P.reversos === 'propios' ? 'propios' : 'oficiales';
const traseraVista = t => { const v = juegoReversos() === 'propios' ? TRASERAS_PAR[t] : ''; return v && (ASSETS[v] || P.library[v]) ? v : t; };
function fill(str, data) {
  return String(str ?? '').replace(/\{([\w]+)\}/g, (_, k) => k === 'marco' || k === 'marco_b' || k === 'marco_h' ? marcoVisto(data[k] ?? '') : k === 'trasera' ? traseraVista(data[k] ?? '') : data[k] ?? '');
}
// v0.88 · Salto de línea dentro del párrafo (Mayús + Intro): se guarda como «↵» al final de la línea. unirLineas junta esas líneas, para que las marcas y el estilo sigan al otro lado; inline pone el salto
const SALTO = '↵', unirLineas = t => String(t ?? '').replace(/↵[ \t]*\n/g, SALTO);
// Dónde empieza el párrafo en el que está la posición i
function inicioParrafo(v, i) { let a = i; do a = v.lastIndexOf('\n', a - 1); while (a > 0 && /↵[ \t]*$/.test(v.slice(0, a))); return a + 1; }
function inline(s) {
  s = esc(s).replace(/[\s↵]+$/, m => m.includes(SALTO) ? '' : m); // un salto al final no deja una línea vacía
  s = s.replace(/\[f=([^\]]+)\](.*?)\[\/f\]/g, (m, f, t) => `<span style="font-family:${FONTS[f] || "'" + f + "'"}">${t}</span>`);
  s = s.replace(/\[c=(#[0-9a-fA-F]{3,6})\](.*?)\[\/c\]/g, '<span style="color:$1">$2</span>');
  s = s.replace(/\[t=([\d.]+)\](.*?)\[\/t\]/g, '<span style="font-size:$1em">$2</span>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  // v0.45 · [img:nombre de pieza] con espacios y tildes · [col:nombre] = icono de esa colección · [col:escenario] = icono del escenario
  s = s.replace(/\[(img|col):([^\]]+)\]/gi, (m, t, k) => { const n = k.trim().replace(/&(amp|lt|gt|quot|#39);/g, (x, y) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[y]), p = t.toLowerCase() === 'col' ? iconoDeColeccion(n) : n, a = assetByName(p); return a ? `<img class="inl${t.toLowerCase() === 'col' ? ' icol' : ''}"${medidasDe(p)} style="width:auto" src="${a}"/>` : m; });
  s = s.replace(/\[([\w:\-]+)\]/g, (m, k) => {
    const key = k.toLowerCase();
    if (key.startsWith('hab:') && HAB_TRAZO[key.slice(4)]) return habSVG(key.slice(4));
    if (key.startsWith('rombo:') && HAB_TRAZO[key.slice(6)]) return habSVG(key.slice(6), true); // v0.65 el mismo rombo, a la altura de la letra y dentro de la frase
    if (GLYPHS[key]) return `<span class="ahi">${GLYPHS[key]}</span>`;
    if (typeof SIMBOLOS_TY !== 'undefined' && SIMBOLOS_TY[key]) return `<span class="simb" style="font-family:'${SIMBOLOS_TY[key].familia}'">${SIMBOLOS_TY[key].ch}</span>`;  // v0.21 símbolos de tus tipografías
    const a = key.startsWith('img:') ? k.slice(4) : k;
    const asset = assetByName(a);
    if (asset) return `<img class="inl" src="${asset}"/>`;
    return m;
  });
  return s.replace(/[ \t]*↵[ \t]*/g, '<br/>');
}
// Rellena un texto línea a línea. «[centro]**{campo}**» en la capa: si el dato tiene varias líneas, todas van centradas y con el mismo estilo
function fillText(str, data) {
  return String(str ?? '').split('\n').map(l => {
    const m = /^\[centro\](\**)\{(\w+)\}\1$/.exec(l); if (!m) return fill(l, data);
    const v = String(data[m[2]] ?? ''); return v.trim() ? unirLineas(v).split('\n').map(x => x.trim() ? `[centro]${m[1]}${x}${m[1]}` : '').join('\n') : null;
  }).filter(l => l !== null).join('\n');
}
// v0.48 el bolo es un trazo dentro del texto: como máscara CSS, Firefox lo guardaba en el PDF como una imagen de 10 × 6 píxeles
const BOLO = PERSONAL.bolo || `<svg class="bolo" viewBox="0 0 860 547" preserveAspectRatio="xMidYMid meet"><path d="M430 30 673 273 430 516 187 273Z"/></svg>`;
function richText(str) {
  return unirLineas(str).split('\n').map(l => {
    if (l.startsWith('[centro]')) return `<p class="centro">${inline(l.slice(8).trim()) || '&#160;'}</p>`; // párrafo centrado
    if (/^>\s*$/.test(l)) return '';                       // ambientación vacía
    if (l.startsWith('>')) return `<p class="flavor">${inline(l.slice(1).trim())}</p>`;
    if (l.startsWith('-- ')) return `<p class="bullet">${BOLO}${inline(l.slice(3))}</p>`;
    return `<p>${inline(l) || '&#160;'}</p>`;
  }).join('');
}
function iconoDeColeccion(n) {
  const c = normName(n), col = P.nodes.find(x => x.kind === 'coleccion' && normName(x.props.nombre || '') === c); if (col) return col.props.icono;
  const r = referencias(); return (r.find(x => normName(cardTitle(x)) === c) || (c === 'escenario' ? r[0] : null))?.props.icono;
}
// v0.53: con sus medidas puestas, la imagen ocupa su sitio aunque aún no se haya cargado (Firefox tarda, y la guía se medía mal)
function medidasDe(name) { const i = P.library?.[name]?.w ? P.library[name] : ASSET_INFO[name]; return i?.w && i.h ? ` width="${i.w}" height="${i.h}"` : ''; }
let USADAS = null; // v0.65: mientras no es null, apunta qué piezas se piden (copia completa, respaldo.js)
function assetByName(name) {
  if (!name) return null;
  if (USADAS) USADAS.add(name);
  if (name.startsWith('data:')) return name;
  if (P.library[name]) return P.library[name].src;
  if (ASSETS[name]) return ASSETS[name];
  const all = { ...ASSETS }; for (const k in P.library) all[k] = P.library[k].src;
  const nn = normName(name); // sin mayúsculas, acentos, espacios ni guiones
  const k = Object.keys(all).find(k => normName(k) === nn);
  return k ? all[k] : null;
}

// v0.64: los símbolos de escenario y de colección se centran por su dibujo, no por el lienzo del SVG (que puede llevar márgenes desiguales)
const TINTAS = new Map(); // dirección de la pieza → { x, y, w, h (0 a 1: caja del dibujo), rel: ancho/alto del lienzo }
function medirTinta(src, im) {
  const nw = im.naturalWidth, nh = im.naturalHeight; if (!nw || !nh) return;
  const k = 512 / Math.max(nw, nh), W = Math.max(1, Math.round(nw * k)), H = Math.max(1, Math.round(nh * k));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, W, H);
  const a = cx.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 >= 0) TINTAS.set(src, { x: x0 / W, y: y0 / H, w: (x1 - x0 + 1) / W, h: (y1 - y0 + 1) / H, rel: nw / nh });
}
// Sitio del lienzo entero, dentro de la capa, para que el dibujo quede centrado y lo más grande posible. null = la colocación de siempre.
function cajaTinta(n, src) {
  if (n.rot || !/^\{icono_(set|escenario)\}$/.test(String(n.src || ''))) return null;
  const t = TINTAS.get(src); if (!t) return null;
  const k = Math.min(n.w / (t.w * t.rel), n.h / t.h), w = t.rel * k, h = k;
  return { x: n.w / 2 - (t.x + t.w / 2) * w, y: n.h / 2 - (t.y + t.h / 2) * h, w, h };
}
// ---------- render de nodos ----------
function gradFill(fill, id) {
  const m = /^(linear|radial):(.+)$/.exec(fill || '');
  if (!m) return { def: '', ref: fill || 'none' };
  const cols = m[2].split(',').map(c => c.trim());
  const stops = cols.map((c, i) => `<stop offset="${cols.length > 1 ? i / (cols.length - 1) : 0}" stop-color="${esc(c)}"/>`).join('');
  const def = m[1] === 'linear'
    ? `<linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>`
    : `<radialGradient id="g${id}" cx="50%" cy="45%" r="75%">${stops}</radialGradient>`;
  return { def, ref: `url(#g${id})` };
}
function shapeSVG(n) {
  const id = n.id + '_' + RID;
  const g = gradFill(n.fill, id);
  let defs = g.def;
  const tex = +n.texture || 0;
  if (tex > 0) {
    defs += `<filter id="t${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="5" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.33  0 0 0 0 0.22  0 0 0 0 0.10  0 0 0 ${(1.6 * tex).toFixed(2)} ${(-0.55 * tex).toFixed(2)}" result="c"/>
      <feComposite in="c" in2="SourceGraphic" operator="in" result="m"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m"/></feMerge></filter>`;
  }
  const st = `fill="${esc(g.ref)}" stroke="${esc(n.stroke || 'none')}" stroke-width="${+n.strokeWidth || 0}" ${tex > 0 ? `filter="url(#t${id})"` : ''}`;
  let body, vb;
  if (n.kind === 'path') {
    vb = `0 0 ${n.vbW || n.w} ${n.vbH || n.h}`;
    body = `<path d="${esc(n.d)}" ${st} fill-rule="${n.evenodd ? 'evenodd' : 'nonzero'}" vector-effect="non-scaling-stroke"/>`;
  } else if (n.kind === 'ellipse') {
    vb = `0 0 ${n.w} ${n.h}`; const sw = (+n.strokeWidth || 0) / 2;
    body = `<ellipse cx="${n.w / 2}" cy="${n.h / 2}" rx="${n.w / 2 - sw}" ry="${n.h / 2 - sw}" ${st}/>`;
  } else {
    vb = `0 0 ${n.w} ${n.h}`; const sw = (+n.strokeWidth || 0) / 2;
    body = `<rect x="${sw}" y="${sw}" width="${Math.max(0, n.w - 2 * sw)}" height="${Math.max(0, n.h - 2 * sw)}" rx="${+n.radius || 0}" ${st}/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n.w}" height="${n.h}" viewBox="${vb}" preserveAspectRatio="none"><defs>${defs}</defs>${body}</svg>`;
}
// v0.24: si el campo n.sube está vacío, la capa ocupa también el sitio de encima (n.subePx), p. ej. un reverso sin título
// v0.53: y al revés: con el campo n.baja relleno, la capa baja n.bajaPx para dejarle sitio encima, p. ej. el rótulo de la portada
const cajaDe = (n, data) => n.baja && String((data || {})[n.baja] ?? '').trim() ? cajaDe({ ...n, baja: '', y: n.y + (+n.bajaPx || 0) }, data) : n.sube && !String((data || {})[n.sube] ?? '').trim() ? { ...n, y: n.y - (+n.subePx || 0), h: n.h + (+n.subePx || 0) } : n;
function nodeHTML(n, data) {
  if (!n.visible) return '';
  n = cajaDe(n, data);
  const style = `left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px;opacity:${n.opacity};` +
    (n.rot ? `transform:rotate(${n.rot}deg);` : '') + (n.locked ? 'pointer-events:none;' : '');
  let inner = '';
  if (n.type === 'shape') inner = shapeSVG(/\{/.test(n.fill || '') ? { ...n, fill: fill(n.fill, data) } : n); // v0.78: el color puede salir de un campo
  else if (n.type === 'text') {
    const t = fillText(n.text, data);
    if (n.subrayado && !t.trim()) return '';
    const jc = { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[n.valign] || 'flex-start';
    const bl = n.valign === 'baseline' ? ` data-base="${+n.base || 0}"` : '';
    const css = `font-family:${FONTS[n.font] || n.font};font-size:${n.size}px;font-weight:${n.weight};font-style:${n.italic ? 'italic' : 'normal'};` +
      `color:${n.color};text-align:${n.align};line-height:${n.lineHeight};letter-spacing:${n.letterSpacing}px;` +
      `${n.uppercase ? 'text-transform:uppercase;' : ''}${n.stroke && +n.strokeWidth ? `-webkit-text-stroke:${+n.strokeWidth}px ${n.stroke};paint-order:stroke fill;` : ''}justify-content:${jc};${n.shadow ? `text-shadow:${n.shadow};` : ''}`;
    const ex = escXde(n); // ancho de letra (escala horizontal), p. ej. 1,1 = 110 %
    const raise = n.glyphTop ? glyphTopRaise(FONTS[n.font] || n.font, +n.glyphScale || 1, n.glyphRaise) : +n.glyphRaise || 0;
    const gcol = (n.glyphColor ? `color: ${n.glyphColor};` : '') + (n.glyphStroke ? `-webkit-text-stroke: ${+n.glyphStrokeWidth || +n.strokeWidth || 4}px ${n.glyphStroke}; paint-order: stroke fill;` : '');
    const gs = +n.glyphScale && +n.glyphScale !== 1 || raise || gcol ? `.card [data-id="${n.id}"] .txt .ahi { font-size: ${+n.glyphScale || 1}em; vertical-align: ${raise}em; ${gcol} }` : '';
    const fl = (n.flavorAlign ? `.card [data-id="${n.id}"] .txt p.flavor { text-align: ${n.flavorAlign}; }` : '') + (+n.flavorSize && +n.flavorSize !== 1 ? `.card [data-id="${n.id}"] .txt p.flavor { font-size: ${+n.flavorSize}em; }` : '') + (n.flavorBar ? `.card [data-id="${n.id}"] .txt p.flavor { border-left: 0.22em double currentColor; padding-left: 0.75em; margin-top: 0; }` : '') + (n.subrayado ? `.card [data-id="${n.id}"] .txt p { width: fit-content; margin: 0 auto; padding-bottom: ${+n.subrayado}px; background: linear-gradient(currentColor, currentColor) 0 100% / 100% 2px no-repeat, linear-gradient(currentColor, currentColor) 0 calc(100% - 6px) / 100% 2px no-repeat; }` : '');
    const ps = `<style>.card [data-id="${n.id}"] .txt p + p { margin-top: ${n.paraSpacing}em; }${gs}${fl}</style>`;
    inner = `<div class="txt${n.vineta === 'rombo' ? ' rombo' : ''}" style="${css}" data-size="${n.size}" data-autofit="${n.autofit ? 1 : 0}"${n.minSize ? ` data-min="${n.minSize}"` : ''}${bl}${ex !== 1 ? ` data-escx="${ex}"` : ''}><div class="in"${ex !== 1 ? ` style="width:${100 / ex}%;transform:scaleX(${ex});transform-origin:0 0"` : ''}>${huecoHTML(n)}${richText(t)}</div></div>${ps}`;
  } else if (n.type === 'image') {
    const src = assetByName(fill(n.src, data));
    if (src) {
      const fit = n.fit === 'stretch' ? 'fill' : n.fit;
      inner = `<div class="imgbox"><img src="${src}" style="object-fit:${fit};object-position:${n.posX}% ${n.posY}%;transform:scale(${n.scale});transform-origin:${n.posX}% ${n.posY}%"/></div>`;
    } else inner = n.hideMissing ? '' : `<div class="imgbox"><div class="ph">${esc(n.name)}</div></div>`;
  } else if (n.type === 'icon') {
    const count = Math.max(0, Math.min(20, parseInt(fill(n.repeat, data)) || 0));
    const src = assetByName(fill(n.src, data));
    let one = '';
    if (n.glyph) one = `<span class="ahi" style="color:${n.color}">${esc(GLYPHS[n.glyph] || n.glyph)}</span>`;
    else if (src && n.tint) one = `<span class="tint" style="background:${n.tint};-webkit-mask:url('${src}') center/contain no-repeat;mask:url('${src}') center/contain no-repeat;width:${Math.min(n.w, n.h)}px"></span>`;
    else if (src) one = `<img src="${src}"/>`;
    const cj = !n.glyph && src && count === 1 ? cajaTinta(n, src) : null;
    if (cj) {
      const en = `position:absolute;left:${cj.x}px;top:${cj.y}px;width:${cj.w}px;height:${cj.h}px;max-width:none;`;
      return `<div class="node" data-id="${n.id}" style="${style}">${n.tint ? `<span class="tint" style="${en}background:${n.tint};-webkit-mask:url('${src}') center/100% 100% no-repeat;mask:url('${src}') center/100% 100% no-repeat"></span>` : `<img src="${src}" style="${en}"/>`}</div>`;
    }
    const parts = [];
    const sx = numField(n.stepX, data), sy = numField(n.stepY, data);
    if (sx || sy) { // cada copia desplazada (paso X, paso Y) desde la primera; la caja de la capa es la del primer icono
      for (let i = 0; i < count; i++) parts.push(`<div class="icons" style="position:absolute;left:${i * sx}px;top:${i * sy}px;width:${n.w}px;height:${n.h}px;justify-content:center;--gs:${Math.min(n.w, n.h)}px">${one}</div>`);
      inner = parts.join('');
    } else {
      for (let i = 0; i < count; i++) parts.push(one);
      const jc = count > 1 ? 'flex-start' : 'center';
      inner = `<div class="icons" style="gap:${n.gap}px;justify-content:${jc};--gs:${Math.min(n.w, n.h)}px">${parts.join('')}</div>`;
    }
  }
  return `<div class="node" data-id="${n.id}" style="${style}">${inner}</div>`;
}
// c = { faces, data }
const faceDataOf = (c, f) => (c.faceData && c.faceData[f]) || c.data;
function cardHTML(c, f = 0) { const fc = c.faces[f] || c.faces[0]; RID++; const d = faceDataOf(c, f); return fc.nodes.map(n => nodeHTML(n, d)).join(''); }


// Escala horizontal del texto: n.escX en % (vacío = 100). El párrafo se compone más estrecho o más ancho y se estira hasta la caja.
const escXde = n => { const v = +n.escX; return v > 0 ? v / 100 : 1; };
// Hueco circular (p. ej. el círculo de perdición/pistas): «cx,cy,r» en px de la carta; el texto lo rodea.
function huecoHTML(n) {
  const v = String(n.hueco || '').split(',').map(Number); if (v.length < 3 || v.some(isNaN)) return '';
  const [cx, cy, r] = v, top = Math.max(0, cy - r - n.y), right = cx > n.x + n.w / 2;
  const w = right ? n.x + n.w - (cx - r) : cx + r - n.x, ccx = right ? r : cx - n.x;
  const side = right ? 'right' : 'left', ex = escXde(n);
  return `<div style="float:${side};width:0;height:${top}px"></div>` +
    `<div style="float:${side};clear:${side};width:${Math.max(0, w) / ex}px;height:${2 * r}px;shape-outside:${ex === 1 ? `circle(${r}px at ${ccx}px ${r}px)` : `ellipse(${r / ex}px ${r}px at ${ccx / ex}px ${r}px)`}"></div>`;
}
// Ajuste automático: reduce el cuerpo de letra hasta que el texto quepa.
function autofit(root) {
  // Línea base: coloca la primera línea base del texto a «base» px del borde superior de la caja
  const setBase = el => {
    const inn = el.firstElementChild; inn.style.marginTop = '0px';
    const p = inn.querySelector('p'); if (!p) return 0;
    let mk = p.querySelector('.blm');
    if (!mk) { mk = document.createElement('span'); mk.className = 'blm'; p.insertBefore(mk, p.firstChild); }
    const m = +el.dataset.base - (mk.offsetTop - el.offsetTop);
    inn.style.marginTop = m + 'px'; return m;
  };
  root.querySelectorAll('.txt').forEach(el => {
    const fit = el.dataset.autofit === '1', hasBase = el.dataset.base != null;
    if (!fit) { if (hasBase) setBase(el); return; }
    let s = +el.dataset.size; const min = el.dataset.min ? +el.dataset.min : s * 0.45;
    const inn = el.firstElementChild, ex = +el.dataset.escx || 1;
    const over = () => {
      if (hasBase) setBase(el);
      // se mide el final del último párrafo (los huecos circulares son flotantes y no cuentan)
      // con línea base: cuenta la línea base de la última línea más el descendente (0,22 em)
      const ps = inn.querySelectorAll('p'), last = ps[ps.length - 1];
      let bottom;
      if (last) {
        let mk = last.querySelector('.blm-end');
        if (!mk) { mk = document.createElement('span'); mk.className = 'blm blm-end'; last.appendChild(mk); }
        bottom = mk.offsetTop - el.offsetTop + 0.22 * s;
      } else bottom = inn.scrollHeight;
      return bottom > el.clientHeight + 1 || inn.scrollWidth * ex > el.clientWidth + 1;
    };
    el.style.fontSize = s + 'px';
    while (s > min && over()) { s = Math.max(min, s - 0.5); el.style.fontSize = s + 'px'; }
    // Si ni al tamaño mínimo cabe, se marca (borde rojo en el editor; no sale en la exportación)
    if (over()) el.dataset.over = '1'; else delete el.dataset.over;
    if (hasBase) setBase(el);
  });
}

// Un SVG usado como imagen no puede leer direcciones blob: para hacer el PNG, las piezas de esa cara se meten dentro.
const INCRUSTADAS = new Map(); // las últimas usadas, para no releer el mismo marco en cada carta
async function incrustaPiezas(html) {
  const re = new RegExp('blob:' + location.origin + '/[0-9a-f-]{36}', 'g'), datos = {};
  for (const u of new Set(html.match(re))) {
    datos[u] = INCRUSTADAS.get(u) || await readURL(await (await fetch(u)).blob());
    INCRUSTADAS.delete(u); INCRUSTADAS.set(u, datos[u]);
  }
  while (INCRUSTADAS.size > 12) INCRUSTADAS.delete(INCRUSTADAS.keys().next().value);
  return html.replace(re, u => datos[u]);
}
// Dibuja una cara (o una lista de capas) en un lienzo con transparencia.
async function faceCanvas(c, f = 0, scale = 1, onlyNodes = null) {
  if (c.faces[f]?.guia && !onlyNodes) return guiaCanvas(c.faces[f].guia, scale);
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-99999px;top:0';
  const cc = onlyNodes ? { faces: [{ nodes: onlyNodes }], data: faceDataOf(c, f), size: c.size } : c;
  const S = sizeOf(c);
  host.innerHTML = `<div class="card" style="width:${S.w}px;height:${S.h}px">${cardHTML(cc, onlyNodes ? 0 : f)}</div>`;
  document.body.appendChild(host);
  await document.fonts.ready;
  autofit(host.firstChild);
  host.querySelectorAll('.node').forEach(e => e.style.pointerEvents = '');
  host.querySelectorAll('[data-over]').forEach(e => delete e.dataset.over);
  const serie = new XMLSerializer().serializeToString(host.firstChild);
  host.remove();
  const xhtml = await incrustaPiezas(serie);
  const W = Math.round(S.w * scale), H = Math.round(S.h * scale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${S.w}" height="${S.h}" transform="scale(${scale})">` +
    `<div xmlns="http://www.w3.org/1999/xhtml"><style>${fuCss(xhtml)}\n${CARD_CSS}</style>${xhtml}</div></foreignObject></svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const img = new Image();
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; });
  await new Promise(r => setTimeout(r, 120));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  cv.getContext('2d').drawImage(img, 0, 0, W, H);
  return cv;
}
async function facePNG(...a) { const cv = await faceCanvas(...a); return new Promise(r => cv.toBlob(r, 'image/png')); }
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function pickFiles(accept, multiple, cb) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple;
  i.onchange = () => cb([...i.files]); i.click();
}
const readURL = f => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
const fieldsIn = nodes => { const keys = new Set(), re = /\{(\w+)\}/g; nodes.forEach(n => ['text', 'src', 'repeat'].forEach(p => { let m; const s = String(n[p] ?? ''); while ((m = re.exec(s))) keys.add(m[1]); })); return [...keys]; };
const imageFieldsIn = nodes => { const keys = new Set(); nodes.forEach(n => { if (n.type === 'image' || n.type === 'icon') { const m = /^\{(\w+)\}$/.exec(String(n.src || '')); if (m) keys.add(m[1]); } }); return [...keys]; };

// ---------- ZIP (sin compresión) para el paquete de impresión ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function makeZip(files) { // files: [{name, data: Uint8Array|string|Blob}]
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const f of files) {
    let d = f.data; if (typeof d === 'string') d = enc.encode(d); else if (d instanceof Blob) d = new Uint8Array(await d.arrayBuffer());
    const nm = enc.encode(f.name), crc = crc32(d);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, d.length, true); lh.setUint32(22, d.length, true); lh.setUint16(26, nm.length, true);
    parts.push(lh.buffer, nm, d);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    central.push(ch.buffer, nm);
    off += 30 + nm.length + d.length;
  }
  const csize = central.reduce((a, b) => a + (b.byteLength ?? b.length), 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, csize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

// Símbolo junto a una cifra (p. ej. [porinvestigador]) alineado por arriba con la cifra (Eloi):
// subida (em del símbolo) = alto de las cifras / escala del símbolo − alto del símbolo, medidos en las fuentes reales.
const GLYPH_TOP_CACHE = {};
function glyphTopRaise(family, scale, fallback) {
  const key = family + '|' + scale; if (key in GLYPH_TOP_CACHE) return GLYPH_TOP_CACHE[key];
  const fam1 = String(family).split(',')[0].trim();
  if (!document.fonts) return +fallback || 0;
  if (!document.fonts.check('100px ' + fam1) || !document.fonts.check('100px AHIcons')) {
    // aún no están cargadas: se cargan y se vuelven a dibujar las cartas
    if (!glyphTopRaise.wait) glyphTopRaise.wait = Promise.all([document.fonts.load('100px ' + fam1), document.fonts.load('100px AHIcons')]).then(() => setTimeout(() => {
      glyphTopRaise.wait = null; try { G.thumbCache.clear(); BD.cache.clear(); refresh(); } catch (e) {}
    }, 50));
    return +fallback || 0;
  }
  const cx = (glyphTopRaise.cv = glyphTopRaise.cv || document.createElement('canvas')).getContext('2d');
  cx.font = '100px ' + family; const d = cx.measureText('0123456789').actualBoundingBoxAscent / 100;
  cx.font = '100px AHIcons'; const g = cx.measureText(GLYPHS.porinvestigador).actualBoundingBoxAscent / 100;
  if (!d || !g) return +fallback || 0;
  return (GLYPH_TOP_CACHE[key] = +(d / scale - g).toFixed(3));
}
