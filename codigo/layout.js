// Editor de capas: de una plantilla (Maquetador de cartas) o de una sola carta (Creador de escenarios).
const L = { tplId: null, cardId: null, face: 0, sel: null, zoom: 0.62, tab: 'datos' };
const ltpl = () => gnode(L.tplId);
const lface = () => { const t = ltpl(); if (L.face >= t.props.faces.length) L.face = 0; return t.props.faces[L.face]; };
const lsel = () => lface().nodes.find(n => n.id === L.sel);
function lctx() {
  const t = ltpl(), c = L.cardId && gnode(L.cardId);
  if (c && templateOf(c).id === t.id) return resolveCard(c);
  return tipoCtx(t);
}
// ¿Estamos en el editor de una sola carta?
const cardMode = () => typeof L.tplId === 'string' && L.tplId.startsWith('carta_');

// Editor grande de una carta: copia la maquetación de su tipo a la carta (props.maq); lo que se cambie solo afecta a ella.
// Al salir, si la copia no ha cambiado se quita y la carta sigue usando la de su tipo. Mientras está abierta, esa copia sin cambios
// tampoco se guarda (sinCopia, en main.js): si se guardara, la carta se quedaría con las medidas de hoy al cambiar la plantilla.
const ponCopia = c => { c.props.maq = { faces: clone(facesBase(c)) }; };
function openCardEditor(id, cara = 0) {
  const c = gnode(id); if (!isCard(c)) return;
  if (cardMode() && L.cardId !== id) leaveCardEdit();
  if (!c.props.maq) ponCopia(c);
  syncReversoMaq(c); syncCarasMaq(c);
  L.tplId = 'carta_' + id; L.cardId = id; L.lastCard = id; L.sel = null; L.face = c.props.maq.faces[cara]?.nodes.length ? cara : 0; L.tab = 'datos';
  G.sel = id;
  setMode('layout');
}
function leaveCardEdit() {
  if (!cardMode()) return;
  const c = gnode(L.cardId);
  if (c && c.props.maq && igualCapas(c.props.maq.faces, facesBase(c))) delete c.props.maq;
  L.tplId = null;
}
// Al abrir un proyecto: quita las copias sin cambios que dejaron guardadas las versiones anteriores a la 0.87
function limpiaCopias() { P.nodes.forEach(c => { if (isCard(c) && c.props.maq && igualCapas(c.props.maq.faces, facesBase(c))) delete c.props.maq; }); }

// v0.87 · Pasar de una carta a otra sin salir del editor: ◀ ▶, las flechas ← → (sin una capa elegida) o RePág y AvPág (siempre).
// Abierta desde una pestaña, las cartas de esa pestaña; desde Nodos, Hoja, Revisar o el buscador, todas. En orden de numeración.
function cartasVecinas() {
  const c = cartaL(); if (!c) return null;
  const todas = allCards(), aqui = !INV && BOARD_KINDS[TAB] ? new Set(cardsOfBoard()) : null, solo = !!aqui?.has(c);
  const ls = solo ? todas.filter(x => aqui.has(x)) : todas;
  return { ls, i: ls.indexOf(c), de: solo ? $(`#gtabs [data-tab="${TAB}"]`)?.textContent || '' : 'Todas las cartas' };
}
function renderVecinas() {
  const v = cartasVecinas(); if (!v) return;
  $('#lant').disabled = v.i <= 0; $('#lsig').disabled = v.i >= v.ls.length - 1;
  $('#lnum').innerHTML = `<b>${v.i + 1} / ${v.ls.length}</b><small>${esc(v.de)}</small>`;
}
function pasaCarta(d) {
  const v = cartasVecinas(), sig = v?.ls[v.i + d]; if (!v) return;
  if (!sig) return status(d < 0 ? 'Es la primera carta' : 'Es la última carta');
  closeInPlace(true); document.activeElement?.blur?.(); // lo que se estaba escribiendo se guarda en su carta
  if (layoutKey.t) { clearTimeout(layoutKey.t); layoutKey.t = 0; commit(); }
  openCardEditor(sig.id, sig.kind === cartaL().kind ? L.face : 0); // entre cartas del mismo tipo se sigue viendo la misma cara
}
// Devuelve true si la tecla era para cambiar de carta
function teclaCarta(e) {
  const d = { PageUp: -1, PageDown: 1, ...(isTyping() || lsel() ? {} : { ArrowLeft: -1, ArrowRight: 1 }) }[e.key];
  if (!d || !cardMode() || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
  const r = $('#stage').getBoundingClientRect(); if (!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#stage')) return false; // hay una ventana encima
  e.preventDefault(); pasaCarta(d); return true;
}
function cardLayoutAction(a) {
  const c = gnode(L.cardId); if (!c) return;
  if (a === 'tipo') {
    if (!confirm('¿Quitar todos los ajustes de capas de esta carta y dejarla como su plantilla? Sus textos y datos se mantienen.')) return;
    ponCopia(c);
  }
  L.sel = null; G.thumbCache.clear(); invalidate(); commit(); renderLayout();
}

function renderCardL() {
  const el = $('#card');
  const S = sizeOf(ltpl().props);
  el.style.width = S.w + 'px'; el.style.height = S.h + 'px';
  el.innerHTML = cardHTML(lctx(), L.face);
  autofit(el); renderSelL();
  const g = $('#trimbox'); g.style.display = S.bleed ? 'block' : 'none';
  Object.assign(g.style, { left: S.bleed + 'px', top: S.bleed + 'px', width: S.w - 2 * S.bleed + 'px', height: S.h - 2 * S.bleed + 'px' });
}
function renderSelL() {
  const o = lsel(), b = $('#selbox');
  if (!o || !o.visible) { b.style.display = 'none'; return; }
  const cx = lctx(), n = cx.faces[L.face]?.nodes.find(x => x.id === o.id) || o; // v0.70: donde se ve la capa (en el Capítulo 2, algunas van en otro sitio)
  const cj = n.sube || n.baja ? cajaDe(n, faceDataOf(cx, L.face)) : n;
  Object.assign(b.style, { display: 'block', left: n.x + 'px', top: cj.y + 'px', width: n.w + 'px', height: cj.h + 'px', transform: n.rot ? `rotate(${n.rot}deg)` : '' });
}
function applyZoomL() {
  const z = L.zoom;
  $('#card').style.transform = `scale(${z})`; $('#overlay').style.transform = `scale(${z})`;
  const S = sizeOf(ltpl()?.props); $('#cardwrap').style.width = S.w * z + 'px'; $('#cardwrap').style.height = S.h * z + 'px';
  $('#zoomv').textContent = Math.round(z * 100) + '%';
}
const TYPE_LBL = { text: 'TXT', shape: 'FORMA', image: 'IMG', icon: 'ICONO' };
function renderLayers() {
  const ul = $('#layers'); ul.innerHTML = '';
  [...lface().nodes].reverse().forEach(n => {
    const li = document.createElement('li');
    li.dataset.id = n.id; li.draggable = true;
    li.className = (n.id === L.sel ? 'sel ' : '') + (n.visible ? '' : 'hidden');
    li.innerHTML = `<span class="ty">${TYPE_LBL[n.type]}</span><span class="nm">${esc(n.name)}</span>` +
      `<span class="tg" data-t="vis" title="Mostrar/ocultar">${n.visible ? '👁' : '—'}</span><span class="tg" data-t="lock" title="Bloquear">${n.locked ? '🔒' : '·'}</span>`;
    ul.appendChild(li);
  });
}
// v0.25 · Ancho del panel izquierdo (uno para el tipo y otro para la carta); se recuerda en el navegador
const anchoClave = () => 'arkham.ancho.' + (cardMode() ? 'carta' : 'tipo');
function ponAncho(w) {
  const v = $('#vlayout');
  if (w === undefined) { try { w = +localStorage.getItem(anchoClave()) || 0; } catch (e) { w = 0; } }
  if (!w) { v.style.removeProperty('--izq'); return 0; }
  const max = Math.max(220, (v.clientWidth || innerWidth) - $('#lright').offsetWidth - 260); // deja sitio a la carta
  w = Math.round(Math.max(200, Math.min(max, w))); v.style.setProperty('--izq', w + 'px'); return w;
}
function bindAncho() {
  const h = $('#lancho'); let d = null;
  const guarda = w => { try { if (w) localStorage.setItem(anchoClave(), w); else localStorage.removeItem(anchoClave()); } catch (e) {} };
  h.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); d = { x: e.clientX, w0: $('#left').offsetWidth, w: 0 }; h.setPointerCapture(e.pointerId); h.classList.add('on'); });
  h.addEventListener('pointermove', e => { if (d && (d.w || e.clientX !== d.x)) d.w = ponAncho(d.w0 + e.clientX - d.x); });
  const fin = () => { if (!d) return; if (d.w) guarda(d.w); d = null; h.classList.remove('on'); };
  h.addEventListener('pointerup', fin); h.addEventListener('pointercancel', fin);
  h.addEventListener('dblclick', () => { guarda(0); ponAncho(0); });
  addEventListener('resize', () => { if (MODE === 'layout') ponAncho(); });
}
function renderLayoutHead() {
  const t = ltpl();
  const cm = cardMode();
  $('#ltitle').value = cm ? cardTitle(gnode(L.cardId)) : t.props.name; $('#ltitle').disabled = cm;
  $('#ltitleLbl').textContent = cm ? 'Carta (solo se cambia esta)' : 'Nombre de la plantilla';
  $('#vlayout').classList.toggle('modoCarta', cm); ponAncho();
  markTabs(); renderVecinas();
  $('#faces').innerHTML = t.props.faces.map((f, i) => `<button data-face="${i}" class="${i === L.face ? 'on' : ''}">${esc(f.name)}${f.nodes.length ? '' : ' (vacía)'}</button>`).join('');
}
function renderLayout() { renderLayoutHead(); renderCardL(); renderLayers(); renderPanelL(); renderLibrary($('#library'), true); applyZoomL(); trasCommit(); }

// ---------- panel derecho ----------
function renderPanelL() {
  const cm = cardMode(), lp = $('#lprops');
  if (cm) { lp.innerHTML = ''; renderPropsL(lp); }
  $$('#lright .tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === L.tab));
  const p = $('#lpanel'); p.innerHTML = '';
  if (L.tab === 'datos' || cm) {
    const c = L.cardId && gnode(L.cardId);
    p.insertAdjacentHTML('beforeend', cardMode() ? `<div class="hint">Datos de la carta «${esc(cardTitle(c))}». Las capas que cambies aquí <b>solo afectan a esta carta</b>.</div>`
      : `<div class="hint">Textos de ejemplo de la plantilla: son los que se ven aquí y los que trae una carta nueva hasta que escribes los suyos.</div>`);
    fieldsEditor(p, c || ltpl(), () => { renderCardL(); });
  } else renderPropsL(p);
  trasCommit();
}

// Subcarpetas de piezas/ y qué campos eligen de cada una
const PIEZA_CARPETAS = { imagenes: 'Imagenes', marco: 'Marco_Tipo', lugares: 'ICONOS Lugares', escenario: 'Iconos Escenario', referencia: 'Iconos Referencia' };
function folderFor(k) {
  if (/^(ilustracion|imagen|logo|rotulo)/.test(k)) return PIEZA_CARPETAS.imagenes;
  if (/^(marco|trasera)/.test(k)) return PIEZA_CARPETAS.marco;
  if (/^(simbolo|con\d)/.test(k)) return PIEZA_CARPETAS.lugares;
  if (/^ficha\d/.test(k)) return PIEZA_CARPETAS.referencia; // fichas del caos de la Referencia
  if (/^icono/.test(k)) return PIEZA_CARPETAS.escenario;
  return '';
}
const carpetaDe = k => ASSET_INFO[k]?.carpeta || '';
// v0.23: piezas que se pueden elegir en un campo (null = todas). Ilustraciones: solo piezas/Imagenes; marcos: solo los de CAP01 de ese tipo de carta
const MARCO_RE = { traicion: /^treachery$/, enemigo: /^enemy(_subtitle)?$/, enemigo_unico: /^enemy(_subtitle)?$/, lugar: /^location/, apoyo_historia: /^asset_(?!weakness)/, completa: /^act_agenda_full/, carta_historia: /^story_/, plan: /^(agenda|act_agenda)/, acto: /^act/,
  referencia: /^scenario/, apoyo: /^asset_(?!weakness)/, evento: /^event_(?!weakness)/, habilidad: /^skill_(guardian|seeker|rogue|mystic|survivor|neutral|multi|specialist)$/, personaje: /^investigator/,
  debilidad: /^(asset|event|skill|treachery|enemy)_weakness/ };
function piezasPara(k, kind) {
  const all = Object.keys(ASSETS), arch = n => (ASSET_INFO[n]?.archivo || '').replace(/\\/g, '/');
  if (/^(ilustracion|imagen)/.test(k)) return all.filter(n => /^piezas\/Imagenes\//i.test(arch(n)));
  if (k === 'trasera') return all.filter(n => /\/CAP01\/[^/]+$|\/PROPIOS\/Reversos\//i.test(arch(n))); // v0.77: también los reversos propios, para una carta suelta
  if (/^marco/.test(k) && kind) {
    const re = kind === 'personaje' ? (k === 'marco_b' ? /^investigator_back/ : /^investigator_(?!back)/) : MARCO_RE[/^debilidad/.test(kind) ? 'debilidad' : kind]; if (!re) return null;
    const propio = n => /\/Marco_Tipo\/PROPIOS\//i.test(arch(n)) && n.startsWith((/^debilidad/.test(kind) ? 'debilidad' : kind === 'personaje' ? 'investigador' : kind.replace('_historia', '')) + '_propio') && !CAP2_INV[n] && (kind === 'referencia' || /_b$/.test(n) === (k === 'marco_b')); // v0.66: marcos propios, plan_propio y plan_propio_b (reverso); los de Referencia valen para las dos caras
    return all.filter(n => propio(n) || (re.test(n) && /\/CAP01\//i.test(arch(n)) && !/\/Iconos\//i.test(arch(n))));
  }
  return null;
}
function assetOptionsSolo(cur, lista, withNone = true) {
  const ks = [...lista].sort(); if (cur && !ks.includes(cur)) ks.unshift(cur);
  return (withNone ? `<option value="">(ninguno)</option>` : '') + ks.map(k => `<option ${k === cur ? 'selected' : ''}>${esc(k)}</option>`).join('');
}
function assetOptions(cur, withNone = true, folder = '', field = '', kind = '') {
  const solo = field && piezasPara(field, kind); if (solo) return assetOptionsSolo(cur, solo, withNone);
  const opt = k => `<option ${k === cur ? 'selected' : ''}>${esc(k)}</option>`;
  const lib = Object.keys(P.library), all = Object.keys(ASSETS).sort();
  const mine = folder ? all.filter(k => normName(carpetaDe(k)) === normName(folder)) : [];
  const rest = all.filter(k => !mine.includes(k));
  if (mine.length && cur && !mine.includes(cur) && rest.includes(cur)) mine.push(cur); // la elegida siempre visible arriba
  return (withNone ? `<option value="">(ninguno)</option>` : '') +
    (mine.length ? `<optgroup label="${esc(folder)}">${mine.map(opt).join('')}</optgroup>` : '') +
    (lib.length ? `<optgroup label="Tus piezas">${lib.map(opt).join('')}</optgroup>` : '') +
    `<optgroup label="${mine.length ? 'Otras piezas' : 'Carpeta piezas/'}">${rest.filter(k => !mine.includes(k)).map(opt).join('')}</optgroup>`;
}

let lastTA = null;
// Tira de símbolos de la fuente AH LCG: aparece debajo del campo de texto que tiene el foco; clic = inserta [nombre]
// Campos de cifra (Eloi): junto al número solo puede ir [porinvestigador]
const STAT_FIELDS = ['perdicion', 'umbral', 'pistas', 'combate', 'vida', 'evitar'];
function glyphStripHTML(campo) {
  if (campo && STAT_FIELDS.includes(sinB(campo))) return `<button type="button" data-ins="[porinvestigador]" title="Inserta [porinvestigador]"><span class="ahi" style="font-family:AHIcons">${GLYPHS.porinvestigador}</span><small>${esc(GLYPH_LBL.porinvestigador || 'por investigador')}</small></button>`;
  return (!campo || LONG_FIELD(campo) ? `<button type="button" data-ins="↵&#10;" title="Pasa a la línea siguiente sin empezar otro párrafo (Mayús + Intro)"><span>↵</span><small>salto de línea</small></button>` : '') +
    Object.entries(GLYPHS).map(([k, g]) => `<button type="button" data-ins="[${k}]" title="Inserta [${k}]"><span class="ahi" style="font-family:AHIcons">${g}</span><small>${esc(GLYPH_LBL[k] || k)}</small></button>`).join('') +
    Object.keys(HAB_TRAZO).map(k => `<button type="button" data-ins="[rombo:${k}]" title="Rombo de color dentro de la frase: inserta [rombo:${k}]"><span class="habtira">${habSVG(k, true)}</span><small>${esc(GLYPH_LBL[k] || k)}</small></button>`).join('') +
    Object.entries(typeof SIMBOLOS_TY !== 'undefined' ? SIMBOLOS_TY : {}).map(([k, v]) => `<button type="button" data-ins="[${k}]" title="Inserta [${k}] (tu tipografía ${esc(v.familia)})"><span style="font-family:'${esc(v.familia)}'">${v.ch}</span><small>${esc(k)}</small></button>`).join('') +
    ['Craneo', 'Sectario', 'Tablilla', 'Antiguos'].filter(k => typeof assetByName === 'function' && assetByName(k)).map(k => `<button type="button" data-ins="[img:${k}]" title="Inserta [img:${k}]"><img src="${assetByName(k)}"/><small>${esc(k.toLowerCase())}</small></button>`).join('');
}
// v0.88 · Mayús + Intro en un texto de carta o de la guía: «↵» y línea nueva, sin salir del párrafo. Al borrar, los dos se van juntos
document.addEventListener('keydown', e => {
  const ta = e.target; if (!ta.matches?.('textarea[data-linea]') || e.isComposing) return;
  const s = ta.selectionStart, v = ta.value;
  if (e.key === 'Enter' && e.shiftKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!document.execCommand('insertText', false, SALTO + '\n')) insertAtCursor(ta, SALTO + '\n'); } // así se puede deshacer con Ctrl + Z
  else if (s !== ta.selectionEnd) return;
  else if (e.key === 'Backspace' && v.slice(s - 2, s) === SALTO + '\n') ta.setSelectionRange(s - 2, s);
  else if (e.key === 'Delete' && v.slice(s, s + 2) === SALTO + '\n') ta.setSelectionRange(s, s + 2);
}, true);
function insertAtCursor(ta, ins) {
  const s = ta.selectionStart ?? ta.value.length;
  ta.value = ta.value.slice(0, s) + ins + ta.value.slice(ta.selectionEnd ?? s);
  ta.selectionStart = ta.selectionEnd = s + ins.length; ta.dispatchEvent(new Event('input')); ta.focus();
}
function wireGlyphStrip(strip, getTA) {
  strip.addEventListener('mousedown', e => e.preventDefault()); // el campo no pierde el foco
  strip.addEventListener('click', e => { const b = e.target.closest('button[data-ins]'), ta = getTA(); if (b && ta) insertAtCursor(ta, b.dataset.ins); });
}
let GSTRIP = null, GSTRIP_TA = null;
function showGlyphStrip(inp, campo) {
  if (!GSTRIP) {
    GSTRIP = document.createElement('div'); GSTRIP.id = 'glyphfloat'; GSTRIP.className = 'glyphstrip'; document.body.appendChild(GSTRIP);
    wireGlyphStrip(GSTRIP, () => GSTRIP_TA);
  }
  GSTRIP.innerHTML = `<div class="gshead">${STAT_FIELDS.includes(sinB(campo)) ? 'Junto a la cifra solo va este símbolo' : 'Símbolos AH LCG'} · clic para insertar</div>` + glyphStripHTML(campo);
  GSTRIP_TA = inp; GSTRIP.style.display = 'flex';
  const r = inp.getBoundingClientRect(), W = Math.min(420, window.innerWidth - 16);
  GSTRIP.style.width = W + 'px';
  GSTRIP.style.left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8)) + 'px';
  const h = GSTRIP.offsetHeight;
  GSTRIP.style.top = (r.bottom + 4 + h < window.innerHeight ? r.bottom + 4 : Math.max(8, r.top - h - 4)) + 'px';
}
const NO_GLYPH_FIELDS = ['copias', 'ilustrador', 'copyright', 'numero', 'posicion', 'orden'];
function closeGlyphStrip() { if (GSTRIP) { GSTRIP.style.display = 'none'; GSTRIP_TA = null; } }
// Si el panel se vuelve a dibujar, el campo desaparece sin perder el foco «oficialmente»: cerrar la tira igualmente
document.addEventListener('pointerdown', e => { if (GSTRIP_TA && !e.target.closest('#glyphfloat') && e.target !== GSTRIP_TA) closeGlyphStrip(); }, true);
document.addEventListener('focusin', e => { if (GSTRIP_TA && e.target !== GSTRIP_TA && !e.target.closest('#glyphfloat')) closeGlyphStrip(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && GSTRIP_TA) closeGlyphStrip(); }, true);
setInterval(() => { if (GSTRIP_TA && !GSTRIP_TA.isConnected) closeGlyphStrip(); }, 250);
function hideGlyphStrip(inp) { setTimeout(() => { if (GSTRIP && GSTRIP_TA === inp && document.activeElement !== inp) { GSTRIP.style.display = 'none'; GSTRIP_TA = null; } }, 0); }
function iconPalette(p) {
  p.insertAdjacentHTML('beforeend', `<details class="pal"><summary>Iconos y formato (clic para insertar)</summary><div class="hint">**negrita**, *cursiva*, iconos [voluntad], otra fuente [f=Teutonic]texto[/f], color [c=#7a2a1c]…[/c], tamaño [t=1.2]…[/t]. Línea que empieza por &gt; = ambientación. Mayús + Intro = línea nueva en el mismo párrafo.</div><div class="palette"></div></details>`);
  const pal = p.lastElementChild.querySelector('.palette');
  Object.entries(GLYPHS).forEach(([k, g]) => pal.insertAdjacentHTML('beforeend', `<button title="[${k}]" data-ins="[${k}]"><span class="ahi" style="font-family:AHIcons">${g}</span></button>`));
  Object.entries(typeof SIMBOLOS_TY !== 'undefined' ? SIMBOLOS_TY : {}).forEach(([k, v]) => pal.insertAdjacentHTML('beforeend', `<button title="[${k}]" data-ins="[${k}]"><span style="font-family:'${esc(v.familia)}'">${v.ch}</span></button>`));
  ['Craneo', 'Sectario', 'Tablilla', 'Antiguos', 'Herida', 'horror'].filter(assetByName).forEach(k => pal.insertAdjacentHTML('beforeend', `<button title="[img:${k}]" data-ins="[img:${k}]"><img src="${assetByName(k)}" style="height:16px"/></button>`));
  pal.addEventListener('mousedown', e => e.preventDefault());
  pal.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !lastTA) return;
    const ta = lastTA, s = ta.selectionStart, ins = b.dataset.ins;
    ta.value = ta.value.slice(0, s) + ins + ta.value.slice(ta.selectionEnd);
    ta.selectionStart = ta.selectionEnd = s + ins.length; ta.dispatchEvent(new Event('input')); ta.dispatchEvent(new Event('change')); ta.focus();
  });
}

// v0.27.1: en el editor de capas solo está desplegada la cara que se ve; al cambiar de cara se cambian solas.
// Lo que se abra o cierre a mano se respeta hasta cambiar de cara o de carta.
const PLEGADO = { clave: '', mano: {} };
function caraAbierta(i) {
  if (MODE !== 'layout') return true;
  const k = L.tplId + '/' + L.face; if (PLEGADO.clave !== k) { PLEGADO.clave = k; PLEGADO.mano = {}; }
  return PLEGADO.mano[i] ?? (i > 1 || i === L.face);
}

// Editor de campos de una carta (o de los valores por defecto de su tipo), separados por cara.
// opt (v0.59, investigadores.js): { claves } = solo dice qué campos hay · { keys, prep } = solo esos campos, sin nada alrededor
function fieldsEditor(p, target, onLive, opt) {
  const isC = isCard(target);
  const tpl = isC ? templateOf(target) : target;
  const store = isC ? target.props.data : target.props.defaults;
  const res = isC ? resolveCard(target) : tipoCtx(tpl);
  const resolved = res.data;
  const faces = isC ? res.faces : tpl.props.faces;
  const imgKeys = imageFieldsIn(faces.flatMap(f => f.nodes));
  const ICONK = ['icono_escenario', 'icono_set'].filter(k => imgKeys.includes(k));
  const kindE = isC ? target.kind : tpl.tipo;
  // v0.23: el marco (pieza con hueco) solo se cambia en la pestaña Investigador; el reverso (trasera) en todas las cartas que lo usan
  const hidden = new Set([...AUTO_FIELDS, ...ICONK, ...(imgKeys.includes('trasera') ? [] : ['trasera']), ...(INV_KINDS.includes(kindE) ? [] : kindE === 'apoyo_historia' ? ['marco_b'] : ['marco', 'marco_b']), 'marco_h', 'reverso']);
  if (kindE === 'completa') { hidden.add('etiqueta'); }
  for (const s of ['', '_b']) { if (resolved['con_subtitulo' + s] !== 'Sí' && (kindE === 'lugar' || isC && target.kind === 'especial' && CARAS[caraDe(target, s ? 'b' : 'a')]?.kind === 'lugar')) hidden.add('subtitulo' + s); if (resolved['color_historia' + s] !== 'Otro color') hidden.add('color_otro' + s); } // v0.78: solo si hacen falta
  if (INV) { hidden.add('nivel_b'); if (isC && target.props.deInv) hidden.add('nivel'); if (isC && target.props.mejoraDe) IV_JUNTOS.forEach(k => hidden.add(k)); } // lo que es de toda la familia se cambia en su carta básica
  const seen = new Set();
  const esp = isC && target.kind === 'especial'; // «Otras»: anverso y reverso a elegir
  if (esp) { ['cara_a', 'cara_b', ...[...INV_AUTO, 'marco'].map(k => k + '_b')].forEach(k => hidden.add(k)); for (let i = 1; i <= MAX_CON; i++) hidden.delete('con' + i); }
  const groups = faces.map((f, i) => {
    const ks = fieldsIn(f.nodes).filter(k => !seen.has(k) && !hidden.has(k)); ks.forEach(k => seen.add(k));
    return { name: i === 0 ? f.name : f.name, keys: ks };
  });
  if (groups[1] && (kindE === 'portada' || (isC ? usaTrasera(tipoDe(target)) : conReversos(kindE)))) groups[1].keys.unshift('reverso'); // Trasera o Historia; en un Apoyo Historia, cualquiera de REVERSOS
  if (esp) ['a', 'b'].forEach((s, i) => { const oc = camposOcultos(caraDe(target, s)).map(k => campoCara(k, s)).filter(k => !hidden.has(k) && !seen.has(k)); oc.forEach(k => seen.add(k)); groups[i].keys.unshift('cara_' + s, ...oc); });
  else { const oc = camposInv(kindE).filter(k => !seen.has(k) && !hidden.has(k)); oc.forEach(k => seen.add(k)); if (groups[0]) groups[0].keys.unshift(...oc); if (kindE === 'carta_historia' && groups[1]) groups[1].keys.unshift('color_historia_b', ...(hidden.has('color_otro_b') ? [] : ['color_otro_b'])); if (kindE === 'lugar' || kindE === 'carta_historia') ['con_subtitulo', 'color_historia_b', 'color_otro_b'].forEach(k => seen.add(k)); } // cartas de investigador: clase, nivel, iconos, ranuras…
  const extra = esp ? [] : Object.keys(store).filter(k => !seen.has(k) && !hidden.has(k));
  groups.push({ name: 'Otros', keys: [...extra, ...(isC && !seen.has('copias') && !extra.includes('copias') ? ['copias'] : [])] });
  if (ICONK.length) groups.push({ name: 'Iconos de escenario y colección', keys: ICONK });
  if (opt?.claves) return groups;
  if (!opt && isC && IDIOMA === 'en') p.insertAdjacentHTML('beforeend', '<div class="avisoEN">Estás escribiendo los textos en <b>inglés</b>. Imágenes, números y capas son los mismos en los dos idiomas.</div>');
  if (!opt) iconPalette(p);
  const field = k => {
    const d = document.createElement('div'); d.className = 'field';
    const enIng = isC && IDIOMA === 'en' && traducible(k, target), guarda = v => { if (enIng) ponEN(target, k, v); else store[k] = v; };
    const own = (enIng ? target.props.en?.[k] : store[k]) ?? '', val = k === 'reverso' ? (isC ? reversoDe(target) : resolved[k] || opcReverso(kindE)[0]) : /^con_subtitulo/.test(k) ? resolved[k] || 'No' : resolved[k] || (resolved[k] ?? '');
    const org = isC ? originOf(target, k) : '';
    const tag = enIng ? (own ? '' : `<span class="org">${store[k] ? (fijoEN(k, store[k]) ? 'traducido solo' : 'sin traducir') : 'por defecto'}</span>`) : isC && org !== 'propio' ? `<span class="org">${org}</span>` : '';
    if (INV && k === 'iconos') { ivIconos(d, `Iconos de habilidad ${tag}`, val, v => { store[k] = v; invalidate(); onLive(); commit(); refreshAfterData(); }); return d; }
    if (imgKeys.includes(k)) {
      const autoM = (k === 'marco' || k === 'marco_b') && CARD_TYPES[isC ? target.kind : tpl.tipo]?.[k];
      if (autoM) { d.innerHTML = `<label>${esc(FIELD_LBL[k] || k)} ${tag}</label><div class="row"><select><option value="" ${own ? '' : 'selected'}>— según la clase (${esc(val)}) —</option>${assetOptions(String(own), false, folderFor(k), k, isC ? target.kind : tpl.tipo)}</select>${val ? `<img class="thumb" src="${assetByName(val) || ''}"/>` : ''}</div>`;
        d.querySelector('select').onchange = e => { if (e.target.value === '') delete store[k]; else store[k] = e.target.value; invalidate(); commit(); onLive(); refreshAfterData(true); };
        return d; }
      d.innerHTML = `<label>${esc(FIELD_LBL[k] || k)} ${tag}</label><div class="row"><select>${isC && ICONK.includes(k) ? `<option value="" ${own ? '' : 'selected'}>— el de la ${k === 'icono_set' ? 'Colección' : 'Referencia'} —</option>` : ''}${isC && ICONK.includes(k) ? assetOptions(String(own), false, folderFor(k), k, isC ? target.kind : tpl.tipo) : (k === 'trasera' ? `<option value="" ${own ? '' : 'selected'}>— por defecto (${esc(CARD_TYPES[kindE]?.trasera || '')}) —</option>` + assetOptions(String(own), false, folderFor(k), k, kindE) : assetOptions(String(val), true, folderFor(k), k, kindE))}</select>` +
        `${val ? `<img class="thumb" src="${assetByName(val) || ''}"/>` : ''}</div>`;
      d.querySelector('select').onchange = e => { if (e.target.value === '') delete store[k]; else store[k] = e.target.value; if (k === 'trasera' && conReversos(kindE)) delete store.reverso; invalidate(); commit(); onLive(); refreshAfterData(true); };
      if (isC && (kindE === 'portada' && k !== 'trasera' || INV && /^ilustracion/.test(k))) { // v0.53: elegir la imagen del ordenador; se guarda dentro del proyecto
        d.insertAdjacentHTML('beforeend', `<button data-imgpc>📁 ${own ? 'Cambiar por otra' : 'Elegir una imagen'} del ordenador…</button>`);
        d.querySelector('[data-imgpc]').onclick = () => pickFiles('image/*', false, async ([f]) => { try { store[k] = await guiaCargaImagen(f); invalidate(); commit(); onLive(); refreshAfterData(true); } catch (x) { alert('No se puede leer esa imagen. Usa JPG, PNG, WEBP o SVG; los TIFF van en la carpeta piezas/.'); } });
      }
    } else if (/^color_otro/.test(k)) { // v0.78: un color cualquiera para los frisos de la Carta de Historia
      const v = resolved['color_friso' + k.slice(10)] || '#585e3a';
      d.innerHTML = `<label>${esc(FIELD_LBL[k])}</label><input type="color" value="${esc(v)}" style="width:100%;height:34px"/>`;
      const c = d.querySelector('input'); c.addEventListener('input', () => { store[k] = c.value; invalidate(); onLive(); }); c.addEventListener('change', () => { store[k] = c.value; invalidate(); commit(); onLive(); refreshAfterData(true); });
    } else if (FIELD_OPTS[k]) { // v0.23: campos de lista (clase, nivel, ranura…)
      const lista = k === 'reverso' ? opcReverso(kindE) : FIELD_OPTS[k], opts = lista.includes(String(val)) ? lista : [String(val), ...lista];
      d.innerHTML = `<label>${esc(FIELD_LBL[k] || k)} <span class="key">{${k}}</span> ${tag}</label><select style="width:100%">${opts.map(o => `<option value="${esc(o)}" ${String(o) === String(val) ? 'selected' : ''}>${o === '' ? '(ninguno)' : esc(o === 'unico' ? 'Sí (único)' : o)}</option>`).join('')}</select>${k === 'reverso' && conReversos(kindE) ? `<div class="hint">${esc(REVERSOS[val]?.txt || '')}</div>${isC ? '' : '<div class="row"><button data-reversos>▤ Ver los cinco reversos</button></div>'}` : ''}`;
      { const b = d.querySelector('[data-reversos]'); if (b) b.onclick = () => verReversos(target); }
      d.querySelector('select').onchange = e => { if (k === 'reverso') ponReverso(store, e.target.value, kindE); else store[k] = e.target.value; if (/^(reverso|cara_[ab])$/.test(k)) { syncReversoMaq(target); syncCarasMaq(target); L.sel = null; if (typeof renderLayout === 'function' && MODE === 'layout') renderLayout(); } invalidate(); commit(); onLive(); refreshAfterData(true); };
    } else {
      const long = String(val).length > 40 || /^(texto|ambientacion)/.test(k) || /^(craneo|sectario|tablilla|antiguo)/.test(k);
      d.innerHTML = `<label>${esc(FIELD_LBL[k] || k)} <span class="key">{${k}}</span> ${tag}</label>` +
        (enIng && store[k] ? `<div class="esref">${esc(store[k])}</div>` : '') + (long ? `<textarea data-linea rows="${/^texto/.test(k) ? 7 : 3}"></textarea>` : `<input type="text" style="width:100%"/>`);
      const inp = d.querySelector('input,textarea'); inp.value = own; inp.placeholder = own ? '' : String(val);
      inp.addEventListener('focus', () => { lastTA = inp; if (!NO_GLYPH_FIELDS.includes(k)) showGlyphStrip(inp, k); });
      inp.addEventListener('blur', () => hideGlyphStrip(inp));
      inp.addEventListener('input', () => { guarda(inp.value); invalidate(); onLive(); });
      inp.addEventListener('change', () => { if (!enIng && store[k] === '' && !vaciable(k, kindE)) delete store[k]; commit(); refreshAfterData(); });
    }
    return d;
  };
  if (opt) return opt.keys.forEach(k => { const d = field(k); opt.prep?.(d, k); p.appendChild(d); });
  groups.forEach((g, i) => {
    if (!g.keys.length) return;
    const det = document.createElement('details'); det.open = caraAbierta(i); det.className = 'fgroup';
    det.innerHTML = `<summary>${esc(g.name)}</summary>`;
    det.firstChild.addEventListener('click', () => { if (MODE === 'layout') PLEGADO.mano[i] = !det.open; });
    g.keys.forEach(k => det.appendChild(field(k)));
    p.appendChild(det);
  });
  if (isC) {
    const auto = [];
    if (res.data.numero) auto.push(`nº <b>${esc(res.faceData[0].numero)}${esc(res.faceData[0].cara)}</b>${res.faceData[1].cara ? ' / ' + esc(res.faceData[1].numero + res.faceData[1].cara) : ''}`);
    if (res.data.posicion) { const ps = ((NUMCACHE || numbering())[target.id] || {}).posiciones || []; auto.push(ps.length > 1 && !target.props.data.posicion ? `${ps.length} copias: <b>${ps.map((p, i) => 'nº ' + esc(((NUMCACHE || numbering())[target.id].numeros || [])[i] || '') + ' ' + esc(p)).join(' · ')}</b> (aquí ves la 1ª; en Hoja y al exportar sale cada una)` : `colección <b>${esc(res.data.posicion)}</b>`); }
    if (res.data.orden && CARD_TYPES[target.kind].historia) auto.push(`${esc(res.data.etiqueta || '')} <b>${esc(res.data.orden)}</b>`);
    if (target.kind === 'lugar') { const cs = conexionesDe(target.id); auto.push(`conexiones: <b>${cs.length ? cs.map(c => esc(cardTitle(c))).join(', ') : 'ninguna'}</b>${cs.length > MAX_CON ? ` (solo caben ${MAX_CON})` : ''}`); }
    if (auto.length) { const a = document.createElement('div'); a.className = 'auto'; a.innerHTML = `Automático: ${auto.join(' · ')}`; p.insertBefore(a, p.querySelector('details.fgroup') || p.querySelector('details.pal')?.nextSibling || null); }
  }
  const add = document.createElement('div'); add.className = 'row';
  add.innerHTML = `<input type="text" placeholder="nuevo_campo" style="flex:1"/><button>+ Campo</button>`;
  add.querySelector('button').onclick = () => { const k = add.querySelector('input').value.trim().replace(/\W/g, '_'); if (k) { store[k] = store[k] ?? ' '; commit(); refreshAfterData(true); } };
  p.appendChild(add);
  if (isC) p.insertAdjacentHTML('beforeend', '<div class="hint">Gris = valor heredado (de su plantilla, colección o referencia). Escribe para sustituirlo solo en esta carta; bórralo para volver a heredarlo.</div>');
}
function refreshAfterData(full) {
  if (MODE === 'graph') { renderMain(); if (full) renderInspector(); }
  else { renderLayoutHead(); if (full) renderPanelL(); }
}

function renderPropsL(p) {
  const n = lsel();
  if (!n) { p.innerHTML = `<div class="hint">Selecciona una capa en la carta o en la lista${cardMode() ? ' de arriba' : ' de la izquierda'}.</div>`; return; }
  if (cardMode()) p.insertAdjacentHTML('beforeend', `<h3>Capa: ${esc(n.name)}</h3><div class="row" id="resetCapa" style="display:none"><button title="Deja solo esta capa como en la plantilla">↺ Resetear esta capa a la plantilla</button></div>`);
  { const b = p.querySelector('#resetCapa button'); if (b) b.onclick = resetCapa; }
  const rows = [];
  const R = (label, key, kind = 'text', opts) => rows.push({ label, key, kind, opts });
  R('Nombre', 'name');
  R('X', 'x', 'number'); R('Y', 'y', 'number'); R('Ancho', 'w', 'number'); R('Alto', 'h', 'number');
  R('Rotación', 'rot', 'number'); R('Opacidad', 'opacity', 'range', [0, 1, 0.05]);
  if (n.type === 'text') {
    R('Texto', 'text', 'textarea');
    R('Fuente', 'font', 'select', Object.keys(FONTS));
    R('Grosor', 'weight', 'select', [400, 600, 700]);
    R('Cursiva', 'italic', 'check'); R('Tamaño (px)', 'size', 'number'); R('Color', 'color', 'color');
    R('Alineación', 'align', 'select', ['left', 'center', 'right', 'justify']);
    R('Vertical', 'valign', 'select', ['top', 'middle', 'bottom', 'baseline']);
    if (n.valign === 'baseline') R('Línea base (px desde arriba)', 'base', 'number');
    R('Tamaño en pt', 'size', 'pt');
    R('Ancho de letra (%)', 'escX', 'number'); R('Interlineado', 'lineHeight', 'number'); R('Espaciado', 'letterSpacing', 'number'); R('Entre párrafos', 'paraSpacing', 'number');
    R('Ambientación alineada', 'flavorAlign', 'select', ['', 'left', 'center', 'right', 'justify']); R('Ambientación: tamaño (1 = igual que el texto)', 'flavorSize', 'number'); R('Ambientación con barra', 'flavorBar', 'check'); R('Símbolos: escala', 'glyphScale', 'number'); R('Símbolos: subir (em)', 'glyphRaise', 'number'); R('Símbolos: arriba con la cifra', 'glyphTop', 'check'); R('Símbolos: color', 'glyphColor', 'color'); R('Símbolos: filete', 'glyphStroke', 'color');
    R('Mayúsculas', 'uppercase', 'check'); R('Autoajuste', 'autofit', 'check'); R('Tamaño mínimo autoajuste (px)', 'minSize', 'number'); R('Hueco circular (cx,cy,r)', 'hueco'); R('Sombra CSS', 'shadow'); R('Contorno (color)', 'stroke', 'color'); R('Grosor contorno (px)', 'strokeWidth', 'number');
    R('Tinta CMYK', 'cmyk', 'cmyk');
  } else if (n.type === 'shape') {
    R('Forma', 'kind', 'select', ['rect', 'ellipse', 'path']);
    if (n.kind === 'path') { R('Trazado SVG', 'd', 'textarea'); R('Caja ancho', 'vbW', 'number'); R('Caja alto', 'vbH', 'number'); R('Par-impar', 'evenodd', 'check'); }
    if (n.kind === 'rect') R('Radio', 'radius', 'number');
    R('Relleno', 'fill'); R('Borde', 'stroke'); R('Grosor borde', 'strokeWidth', 'number'); R('Textura', 'texture', 'range', [0, 1, 0.05]);
    R('Tinta CMYK', 'cmyk', 'cmyk');
  } else if (n.type === 'image') {
    R('Imagen', 'src', 'asset'); R('Encaje', 'fit', 'select', ['cover', 'contain', 'stretch']);
    R('Posición X %', 'posX', 'range', [0, 100, 1]); R('Posición Y %', 'posY', 'range', [0, 100, 1]); R('Escala', 'scale', 'range', [0.5, 3, 0.01]);
  } else if (n.type === 'icon') {
    R('Imagen', 'src', 'asset'); R('Glifo', 'glyph', 'select', ['', ...Object.keys(GLYPHS)]); R('Color glifo', 'color', 'color');
    R('Colorear (p. ej. #ffffff)', 'tint'); R('Repetir (nº o {campo})', 'repeat'); R('Separación (en fila)', 'gap', 'number'); R('Paso X de cada copia', 'stepX'); R('Paso Y de cada copia', 'stepY');
    if (n.glyph || n.tint) R('Tinta CMYK', 'cmyk', 'cmyk');
  }
  const g = document.createElement('div'); g.className = 'prop';
  rows.forEach(r => {
    const v = n[r.key] ?? '';
    let html;
    if (r.kind === 'textarea') html = `<textarea${r.key === 'text' ? ' data-linea' : ''} rows="${r.key === 'd' ? 4 : 5}"></textarea>`;
    else if (r.kind === 'select') html = `<select>${r.opts.map(o => `<option ${String(o) === String(v) ? 'selected' : ''} value="${esc(o)}">${r.key === 'font' ? esc(fuNombre(o)) : o}</option>`).join('')}</select>`;
    else if (r.kind === 'check') html = `<input type="checkbox" ${v ? 'checked' : ''}/>`;
    else if (r.kind === 'range') html = `<input type="range" min="${r.opts[0]}" max="${r.opts[1]}" step="${r.opts[2]}"/>`;
    else if (r.kind === 'color') html = `<div class="row" style="margin:0"><input type="color"/><input type="text" style="flex:1"/></div>`;
    else if (r.kind === 'asset') html = `<div class="row" style="margin:0"><input type="text" style="flex:1" placeholder="{campo} o pieza"/><select style="width:90px">${assetOptions('')}</select></div>`;
    else if (r.kind === 'pt') html = `<input type="number" step="0.05"/> <span class="hint">pt (1 pt = 4,1667 px a 300 ppp)</span>`;
    else if (r.kind === 'cmyk') html = `<input type="text" placeholder="auto (negro → 0,0,0,100)"/><div class="hint" style="margin:2px 0 0">C,M,Y,K en %. Vacío = automático. Si lo pones, esta capa se imprime como tinta plana.</div>`;
    else html = `<input type="${r.kind === 'number' ? 'number' : 'text'}" ${r.kind === 'number' ? 'step="any"' : ''}/>`;
    g.insertAdjacentHTML('beforeend', `<label>${r.label}</label><div>${html}</div>`);
    const box = g.lastElementChild;
    const set = (val, live) => { n[r.key] = val; renderCardL(); if (r.key === 'name') renderLayers(); if (!live) { commit(); if (['kind', 'glyph', 'valign', 'tint'].includes(r.key)) renderPanelL(); if (r.key === 'src') renderLayoutHead(); } };
    if (r.kind === 'check') box.querySelector('input').onchange = e => set(e.target.checked);
    else if (r.kind === 'select') box.querySelector('select').onchange = e => set(isNaN(+e.target.value) || e.target.value === '' ? e.target.value : +e.target.value);
    else if (r.kind === 'color') {
      const [c, t] = box.querySelectorAll('input'); t.value = v; if (/^#[0-9a-f]{6}$/i.test(v)) c.value = v;
      c.oninput = () => { t.value = c.value; set(c.value, true); }; c.onchange = () => set(c.value);
      t.onchange = () => set(t.value);
    } else if (r.kind === 'asset') {
      const t = box.querySelector('input'), s = box.querySelector('select');
      t.value = v; t.onchange = () => set(t.value); s.onchange = () => { if (s.value) { t.value = s.value; set(s.value); } };
    } else if (r.kind === 'pt') {
      const el = box.querySelector('input'); el.value = +(n.size * 72 / 300).toFixed(2);
      el.onchange = () => { n.size = +(+el.value * 300 / 72).toFixed(3); renderCardL(); commit(); renderPanelL(); };
    } else {
      const el = box.querySelector('input,textarea'); el.value = v;
      const conv = x => r.kind === 'number' || r.kind === 'range' ? +x : x;
      el.oninput = () => set(conv(el.value), true); el.onchange = () => set(conv(el.value));
    }
  });
  p.appendChild(g);
}

// ---------- acciones sobre capas ----------
function addLayer(type) {
  const defs = {
    text: () => N('text', 'Texto', 80, 400, 580, 80, { text: 'Escribe aquí o usa {titulo}' }),
    shape: () => N('shape', 'Forma', 270, 420, 200, 120, { fill: '#7a2a1c', stroke: '#1d1a17', strokeWidth: 4, radius: 8 }),
    image: () => N('image', 'Imagen', 120, 200, 500, 400, { src: '' }),
    icon: () => N('icon', 'Icono', 330, 480, 80, 80, { src: 'Estrella' }),
  };
  const n = defs[type]();
  lface().nodes.push(n); L.sel = n.id; L.tab = 'props'; commit(); renderLayout();
}
function delLayer() { const f = lface(); if (!L.sel) return; f.nodes = f.nodes.filter(n => n.id !== L.sel); L.sel = null; commit(); renderLayout(); }
function dupLayer() { const n = lsel(); if (!n) return; const m = clone(n); m.id = uid(); m.name += ' copia'; m.x += 15; m.y += 15; const f = lface(); f.nodes.splice(f.nodes.indexOf(n) + 1, 0, m); L.sel = m.id; commit(); renderLayout(); }
function moveLayer(d) { const f = lface(), n = lsel(); if (!n) return; const i = f.nodes.indexOf(n), j = i + d; if (j < 0 || j >= f.nodes.length) return; f.nodes.splice(i, 1); f.nodes.splice(j, 0, n); commit(); renderLayout(); }
function selectL(id, tab) {
  L.sel = id; renderSelL(); renderLayers();
  if (cardMode()) { const lp = $('#lprops'); lp.innerHTML = ''; renderPropsL(lp); trasCommit(); return; } // en una carta: la capa a la izquierda, los datos no se tocan
  if (tab) L.tab = tab; renderPanelL();
}

function bindLayout() {
  $('#ltitle').onchange = e => { if (cardMode()) return; ltpl().props.name = e.target.value; commit(); };
  $('#faces').onclick = e => { const b = e.target.closest('[data-face]'); if (!b) return; L.face = +b.dataset.face; L.sel = null; renderLayout(); };
  $('#btnCopyFace').onclick = () => {
    const t = ltpl(), other = t.props.faces[1 - L.face];
    if (other.nodes.length && !confirm(`¿Sustituir el ${other.name.toLowerCase()} por una copia de esta cara?`)) return;
    other.nodes = clone(lface().nodes).map(n => (n.id = uid(), n)); commit(); renderLayout();
  };
  $('#btnBackImg').onclick = () => {
    if (lface().nodes.length && !confirm('¿Sustituir las capas de esta cara por una sola imagen de trasera (campo {trasera})?')) return;
    const S = sizeOf(ltpl().props); lface().nodes = [N('image', 'Trasera', 0, 0, S.w, S.h, { src: '{trasera}', fit: 'stretch', locked: true })];
    const c = cartaL(), def = ltpl().props.defaults; // en una carta la plantilla no se toca
    if (!def.trasera) { const d = c ? c.props.data : def; d.trasera = d.trasera || 'encounter'; }
    commit(); renderLayout();
  };
  $('#lant').onclick = () => pasaCarta(-1); $('#lsig').onclick = () => pasaCarta(1);
  $('#zin').onclick = () => { L.zoom = Math.min(2, L.zoom + 0.1); applyZoomL(); };
  $('#zout').onclick = () => { L.zoom = Math.max(0.2, L.zoom - 0.1); applyZoomL(); };
  $$('[data-add]').forEach(b => b.onclick = () => addLayer(b.dataset.add));
  $('#btnDel').onclick = delLayer; $('#btnDup').onclick = dupLayer;
  $('#btnUp').onclick = () => moveLayer(1); $('#btnDown').onclick = () => moveLayer(-1);
  $$('#lright .tabs button').forEach(b => b.onclick = () => { L.tab = b.dataset.tab; renderPanelL(); });

  const ul = $('#layers');
  ul.onclick = e => {
    const li = e.target.closest('li'); if (!li) return;
    const n = lface().nodes.find(x => x.id === li.dataset.id);
    const t = e.target.dataset.t; if (t && bloqueada()) return avisaBloqueo();
    if (t === 'vis') { n.visible = !n.visible; commit(); renderCardL(); renderLayers(); return; }
    if (t === 'lock') { n.locked = !n.locked; commit(); renderCardL(); renderLayers(); return; }
    selectL(n.id, 'props');
  };
  let dragId = null;
  ul.ondragstart = e => { dragId = e.target.closest('li')?.dataset.id; };
  ul.ondragover = e => { e.preventDefault(); ul.querySelectorAll('.drop').forEach(x => x.classList.remove('drop')); e.target.closest('li')?.classList.add('drop'); };
  ul.ondrop = e => {
    e.preventDefault(); const to = e.target.closest('li')?.dataset.id; if (!dragId || !to || to === dragId) return;
    const f = lface(), n = f.nodes.find(x => x.id === dragId);
    f.nodes.splice(f.nodes.indexOf(n), 1);
    f.nodes.splice(f.nodes.findIndex(x => x.id === to) + 1, 0, n);
    commit(); renderLayout();
  };

  $('#card').addEventListener('dblclick', e => {
    const ids = document.elementsFromPoint(e.clientX, e.clientY).map(el => el.closest('.node')?.dataset.id).filter(Boolean);
    const n = ids.map(id => lface().nodes.find(x => x.id === id)).find(x => x && x.type === 'text' && x.visible);
    if (n && bloqueada()) { avisaBloqueo(); return; }
    if (n) { e.preventDefault(); L.sel = n.id; renderSelL(); renderLayers(); editTextInPlace(n); }
  });
  let drag = null;
  $('#card').addEventListener('mousedown', e => {
    const el = e.target.closest('.node'); if (!el) { selectL(null); return; }
    const n = lface().nodes.find(x => x.id === el.dataset.id); if (!n || n.locked) return;
    selectL(n.id, 'props');
    if (bloqueada()) { avisaBloqueo(); return; }
    drag = { n, mode: 'move', sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, ow: n.w, oh: n.h };
    e.preventDefault();
  });
  $('#selbox .h').addEventListener('mousedown', e => {
    const n = lsel(); if (!n || bloqueada()) return;
    drag = { n, mode: 'size', sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, ow: n.w, oh: n.h }; e.preventDefault(); e.stopPropagation();
  });
  window.addEventListener('mousemove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag.sx) / L.zoom, dy = (e.clientY - drag.sy) / L.zoom, n = drag.n;
    if (drag.mode === 'move') { n.x = Math.round(drag.ox + dx); n.y = Math.round(drag.oy + dy); }
    else { n.w = Math.max(4, Math.round(drag.ow + dx)); n.h = Math.max(4, Math.round(drag.oh + dy)); if (e.shiftKey) n.h = Math.round(n.w * drag.oh / drag.ow); }
    drag.moved = true; renderCardL();
  });
  window.addEventListener('mouseup', () => { if (drag?.moved) { commit(); renderPanelL(); } drag = null; });
}
// ---------- editar un texto con doble clic sobre la carta ----------
// Si la capa muestra un solo campo ({titulo}, {texto}…) se edita el dato de la carta; si no, el texto de la capa.
const LONG_FIELD = k => /^(texto|ambientacion|craneo|sectario|tablilla|antiguo)/.test(k);
function editTextInPlace(n) {
  closeInPlace(true);
  const c = L.cardId && gnode(L.cardId), isC = !!c && templateOf(c).id === ltpl().id;
  const keys = fieldsIn([n]), editable = keys.filter(k => !AUTO_FIELDS.includes(k));
  let get, set, label, multi, campo, antes;
  if (editable.length === 1) { // también con datos automáticos al lado, como la estrella del nombre
    const k = editable[0], store = isC ? c.props.data : ltpl().props.defaults;
    const resolved = lctx(); const fd = faceDataOf(resolved, L.face);
    const enIng = isC && IDIOMA === 'en' && traducible(k, c);
    get = () => (enIng ? c.props.en?.[k] : store[k]) ?? fd[k] ?? ''; set = v => { if (enIng) ponEN(c, k, v); else if (v === '' && isC) delete store[k]; else store[k] = v; };
    if (enIng) antes = c.props.en?.[k] || ''; // Esc: vuelve a lo que había, también si no estaba traducido
    label = `${FIELD_LBL[k] || k} {${k}}${enIng ? ' · en inglés' : ''}${isC ? '' : ' · texto de ejemplo de la plantilla'}`; multi = LONG_FIELD(k); campo = k;
  } else if (keys.length && !editable.length) { status('Este texto es automático (numeración, colección…): no se escribe a mano.'); return; }
  else { get = () => n.text; set = v => { n.text = v; }; label = `Texto de la capa «${n.name}»${isC ? ' (solo esta carta)' : ''}`; multi = true; }
  const orig = get();
  const box = document.createElement('div'); box.id = 'inplace';
  const h = Math.max(n.h, multi ? 260 : 90);
  const S = sizeOf(ltpl().props), W = Math.max(n.w, 360), below = n.y + n.h + 12, above = n.y - h - 70; // debajo (o encima) de la caja: el texto se ve cambiar en la carta
  Object.assign(box.style, { left: Math.max(0, Math.min(n.x, S.w - W - 20)) + 'px', top: (below + h + 70 <= S.h || above < 0 ? below : above) + 'px', width: W + 'px' });
  box.innerHTML = `<div class="iplbl">${esc(label)} · ${multi ? 'Ctrl+Intro' : 'Intro'}: aceptar${multi ? ' · Mayús+Intro: salto de línea' : ''} · Esc: cancelar</div><textarea${multi ? ' data-linea' : ''} spellcheck="true"></textarea><div class="glyphstrip inbox">${glyphStripHTML(campo)}</div>`;
  const ta = box.querySelector('textarea'); ta.value = orig;
  wireGlyphStrip(box.querySelector('.glyphstrip'), () => ta); box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('dblclick', e => e.stopPropagation());
  Object.assign(ta.style, { height: h + 'px', fontSize: Math.max(28, Math.min(48, (n.size || 36))) + 'px' });
  $('#overlay').appendChild(box);
  ta.focus(); ta.select(); lastTA = ta;
  const live = () => { set(ta.value); invalidate(); renderCardL(); };
  ta.addEventListener('input', live);
  ta.addEventListener('keydown', e => {
    e.stopPropagation(); if (teclaCarta(e)) return;
    if (e.key === 'Escape') { e.preventDefault(); set(antes === undefined ? orig : antes); invalidate(); closeInPlace(false); renderCardL(); }
    else if (e.key === 'Enter' && (!multi || e.ctrlKey || e.metaKey)) { e.preventDefault(); closeInPlace(true); }
  });
  ta.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== ta) closeInPlace(true); }, 0));
  closeInPlace.cur = { box, changed: () => get() !== orig };
}
function closeInPlace(ok) {
  const cur = closeInPlace.cur; if (!cur) return;
  closeInPlace.cur = null; cur.box.remove();
  if (ok && cur.changed()) { commit(); G.thumbCache.clear(); renderLayoutHead(); renderCardL(); renderPanelL(); }
}

function layoutKey(e) {
  if (isTyping()) return;
  if (bloqueada()) { if (lsel() && /^(Arrow|Delete|Backspace)/.test(e.key)) avisaBloqueo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); dupLayer(); return; }
  const n = lsel(); if (!n) return;
  if (e.key === 'Escape') return selectL(null); // sin capa elegida, ← → vuelven a cambiar de carta
  const st = e.shiftKey ? 10 : 1;
  const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (mv) { e.preventDefault(); n.x += mv[0]; n.y += mv[1]; renderCardL(); clearTimeout(layoutKey.t); layoutKey.t = setTimeout(() => { layoutKey.t = 0; commit(); renderPanelL(); }, 400); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delLayer(); }
}
