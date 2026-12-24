// =====================================================================
// v0.59 · Programa «Creador de investigadores» (investigadores.html, INV en core.js)
// Pestañas: «Cartas por clase» (Apoyo, Evento, Habilidad y Debilidad, con niveles) e «Investigadores» (su carta, sus cartas propias y sus debilidades).
//  - Familia de niveles: la carta básica y sus mejoras (props.mejoraDe). Una mejora solo guarda lo que cambia (datosFamilia, en model.js):
//    un campo «cambia en cada nivel» cuando alguna mejora lo tiene escrito; si no, es «igual en todos los niveles».
//  - Carta propia o debilidad de un investigador: props.deInv = id de su carta. No tiene nivel. Una debilidad sin deInv es básica.
//  - La Referencia está solo por dentro (icono, copyright y primer número): props.sinCarta, no es una carta ni cuenta.
// =====================================================================
const IV = { filtro: '', orden: ['apoyo', 'evento', 'habilidad'], cache: new Map(), scroll: {} };
const IV_NUEVA = { // lo que se escribe en una carta nueva, para que no salgan los textos de ejemplo de la plantilla
  apoyo: { titulo: 'Apoyo nuevo', subtitulo: '', unico: '', rasgos: '', texto: '', iconos: '', ranura: '', ranura2: '', salud: '', cordura: '', coste: '1', ambientacion: '' },
  evento: { titulo: 'Evento nuevo', rasgos: '', texto: '', iconos: '', coste: '1', ambientacion: '' },
  habilidad: { titulo: 'Habilidad nueva', subtitulo: '', unico: '', rasgos: '', texto: '', iconos: '', ambientacion: '' },
  personaje: { titulo: 'Investigador nuevo', subtitulo: '', rasgos: '', texto: '', ambientacion: '', historia: '' },
  debilidad: { titulo: 'Traición nueva', rasgos: '', texto: '', ambientacion: '' },
  debilidad_apoyo: { titulo: 'Apoyo nuevo', subtitulo: '', unico: '', rasgos: '', texto: '', ambientacion: '' },
  debilidad_evento: { titulo: 'Evento nuevo', subtitulo: '', rasgos: '', texto: '', ambientacion: '' },
  debilidad_habilidad: { titulo: 'Habilidad nueva', subtitulo: '', rasgos: '', texto: '', ambientacion: '' },
  debilidad_enemigo: { titulo: 'Enemigo nuevo', rasgos: '', texto: '', ambientacion: '' },
};
const IV_DEB = [['debilidad', 'Traición'], ['debilidad_apoyo', 'Apoyo'], ['debilidad_evento', 'Evento'], ['debilidad_habilidad', 'Habilidad'], ['debilidad_enemigo', 'Enemigo']];
const DEB_BASICA = 'Debilidad básica';
const esDeb = c => DEB_KINDS.includes(c?.kind), esClase = c => !!c && IV.orden.includes(c.kind) && !invDe(c);
const invDe = c => { const i = c?.props.deInv && gnode(c.props.deInv); return i?.kind === 'personaje' ? i : null; };
const investigadoresP = () => P.nodes.filter(n => n.kind === 'personaje');
const nivelDe = c => { const v = invDe(c) ? '' : baseData(c).nivel; return v === '' || v == null ? null : +v; };
const claseDe = c => baseData(c).clase || 'Neutral';

// ---------- familias ----------
const basicaO = c => basicaDe(c) || c;
const porNivel = (a, b) => (nivelDe(a) ?? -1) - (nivelDe(b) ?? -1);
const nivelesDe = c => { const b = basicaO(c); return [b, ...P.nodes.filter(n => n.props.mejoraDe === b.id)].sort(porNivel); };
const nivelTxt = v => v == null ? 'sin nivel' : String(v);
// Copia en una mejora todo lo que cambia de «antes» (datos completos) a los de su carta básica
function soloCambios(datos, basica) { const o = {}; for (const k in datos) if (JSON.stringify(datos[k]) !== JSON.stringify(basica[k])) o[k] = datos[k]; return o; }
function nivelMas(c) {
  const fam = nivelesDe(c), b = basicaO(c), ult = fam[fam.length - 1], n = nivelDe(ult); if (n >= 5) return status('El nivel máximo es 5');
  const m = newGNode(b.kind, b.x, b.y, { data: { ...(ult === b ? {} : clone(ult.props.data)), nivel: String(n == null ? 1 : n + 1) }, mejoraDe: b.id });
  if (ult.props.en && ult !== b) { m.props.en = clone(ult.props.en); m.props.enDe = clone(ult.props.enDe || {}); }
  if (fam.length === 1) { // lo que suele cambiar en una mejora ya sale separado
    const d = baseData(b); ['coste', 'iconos', 'texto'].forEach(k => { if (k in tipoNode(b.kind).props.defaults) { m.props.data[k] = b.props.data[k] ??= d[k] ?? ''; if (b.props.en?.[k]) { ponEN(m, k, b.props.en[k]); } } });
  }
  P.nodes.push(m); ivCambio(m.id); status(`Añadido el nivel ${m.props.data.nivel}. Se puede deshacer con Ctrl+Z`);
}
// Quita un nivel. Si es la carta básica, la siguiente ocupa su sitio con todos sus datos
function nivelMenos(c) {
  const fam = nivelesDe(c); if (fam.length < 2) return ivBorrar(c.id);
  if (!c.props.mejoraDe) {
    const [b, ...otras] = [c, ...fam.filter(x => x !== c)], nueva = otras[0], entera = x => ({ ...b.props.data, ...x.props.data }), enB = b.props.en || {}, enDeB = b.props.enDe || {};
    // en los demás idiomas: una mejora con texto propio y sin traducir no hereda la traducción de la básica
    const conEN = x => Object.fromEntries(Object.entries({ ...enB, ...(x.props.en || {}) }).filter(([k]) => x.props.en?.[k] || !(k in x.props.data)));
    const datos = otras.map(entera), ens = otras.map(conEN), N = datos[0];
    for (const o of datos.slice(1)) for (const k in N) if (!(k in o)) o[k] = tipoNode(b.kind).props.defaults[k] ?? '';
    otras.forEach((x, i) => {
      x.props.data = i ? { ...soloCambios(datos[i], N), nivel: datos[i].nivel } : datos[i];
      const en = i ? soloCambios(ens[i], ens[0]) : ens[i]; delete x.props.en; if (Object.keys(en).length) x.props.en = en;
      if (x.props.en) x.props.enDe = Object.fromEntries(Object.keys(en).map(k => [k, x.props.enDe?.[k] ?? enDeB[k] ?? huellaTxt(datos[i][k])])); else delete x.props.enDe;
      if (i) x.props.mejoraDe = nueva.id; else delete x.props.mejoraDe;
      if (!x.props.maq && b.props.maq && !i) x.props.maq = clone(b.props.maq);
      if (!x.props.plantilla && b.props.plantilla && !i) x.props.plantilla = b.props.plantilla;
    });
    const i = P.nodes.indexOf(b); P.nodes = P.nodes.filter(x => x !== nueva); P.nodes.splice(i, 0, nueva); // conserva su sitio en el orden
  }
  removeNode(c.id); const queda = fam.find(x => x !== c); ivCambio(queda.id);
}
const mejorasDe = c => nivelesDe(c).filter(x => x.props.mejoraDe);
const cambiaEnNivel = (c, k) => mejorasDe(c).some(m => k in m.props.data || k in (m.props.en || {}));
function separarCampo(c, k) {
  const b = basicaO(c), v = b.props.data[k] ?? baseData(b)[k] ?? ''; b.props.data[k] = v;
  mejorasDe(c).forEach(m => { if (!(k in m.props.data)) { m.props.data[k] = v; if (b.props.en?.[k]) { ponEN(m, k, b.props.en[k]); } } }); ivCambio();
}
function igualarCampo(c, k) {
  const fam = nivelesDe(c), vs = new Set(fam.map(x => JSON.stringify([baseData(x)[k] ?? '']))), b = basicaO(c);
  if (vs.size > 1 && !confirm(`Todos los niveles quedarán como el nivel más bajo: «${String(baseData(b)[k] ?? '').slice(0, 80) || '(vacío)'}». ¿Seguir?`)) return;
  mejorasDe(c).forEach(m => { delete m.props.data[k]; ponEN(m, k, ''); }); ivCambio();
}

// ---------- orden y numeración ----------
// Investigadores (cada uno con sus cartas propias y sus debilidades), cartas de clase y, al final, debilidades básicas.
// Mejoras (nivel 1 o más): todas detrás de las de nivel 0 o, con r.props.mejoras = 'juntas', cada una detrás de su carta básica.
const propiasDe = i => P.nodes.filter(n => n.props.deInv === i.id && !esDeb(n)).sort((a, b) => IV.orden.indexOf(a.kind) - IV.orden.indexOf(b.kind));
const debilidadesDe = i => P.nodes.filter(n => n.props.deInv === i.id && esDeb(n));
const debBasicas = () => P.nodes.filter(n => esDeb(n) && !invDe(n));
const familias = (clase, kind) => P.nodes.filter(n => esClase(n) && !basicaDe(n) && (!clase || claseDe(n) === clase) && (!kind || n.kind === kind)).sort((a, b) => IV.orden.indexOf(a.kind) - IV.orden.indexOf(b.kind));
function ordenInv(r) {
  const cl = Object.keys(CLASES).flatMap(c => familias(c)).flatMap(nivelesDe), mej = c => (nivelDe(c) || 0) > 0;
  const cs = [...investigadoresP().flatMap(i => [i, ...propiasDe(i), ...debilidadesDe(i)]), ...(r.props.mejoras === 'juntas' ? cl : [...cl.filter(c => !mej(c)), ...cl.filter(mej)]), ...debBasicas()];
  return [...new Set([...cs, ...P.nodes.filter(n => isCard(n) && n.kind !== 'referencia')])];
}
// Un número por carta: las copias llevan todas el mismo, como en las cartas de jugador de FFG
function planInv(r, num, pad) {
  const cards = ordenInv(r), nums = {}, ini = num;
  cards.forEach(c => { const k = copiasDe(c), n = String(num++).padStart(pad, '0'); nums[c.id] = { numero: n, numeros: Array(k).fill(n), rango: n, posicion: '', posiciones: Array(k).fill(''), escenarioId: r.id }; });
  const t = { b: r, cards, k: cards.length, ini, fin: num - 1, fijo: false };
  return { tramos: [t], nums, pisan: [], huecos: [], min: ini, max: num - 1 };
}
function proyectoInv(lib) {
  P = { prog: 'investigadores', version: 9, cap01: 1, library: lib || {}, nodes: [], links: [], view: { x: 40, y: 150, z: 0.75 }, tipos: {}, mapa: { pos: {}, edges: [] }, historia: { pos: {}, edges: [] } };
  ensureTipos(); const r = newGNode('referencia', 40, 120, { data: { titulo: '' }, sinCarta: true }); P.nodes.push(r);
  ensureGroups(true); invalidate();
}
// ¿Este archivo es del otro programa? Lo dice y no lo abre
function deOtroPrograma(o) {
  const suyo = o.prog === 'investigadores'; if (suyo === INV) return false;
  const m = modal(suyo ? 'Es un proyecto de investigadores' : 'Es un proyecto de escenario', `<p>Este archivo se abre con el <b>${suyo ? 'Creador de investigadores' : 'Creador de escenarios'}</b>. No se ha cambiado nada.</p><div class="row"><button class="primary" data-otro>Abrir ese programa ↗</button></div>`);
  m.querySelector('[data-otro]').onclick = () => { m.style.display = 'none'; window.open(suyo ? 'investigadores.html' : '/', suyo ? 'arkham-investigadores' : 'arkham-creador'); };
  return true;
}

// ---------- crear, duplicar, borrar y elegir ----------
function ivCambio(sel) { if (sel !== undefined) G.sel = sel; invalidate(); G.thumbCache.clear(); commit(); renderMain(); renderInspector(); }
function ivNueva(kind, extra = {}, props = {}) {
  const n = newGNode(kind, 0, 0, { data: { ...clone(IV_NUEVA[kind]), ...extra }, ...props }); P.nodes.push(n); ivCambio(n.id); ivVer(n.id); return n;
}
const nuevaDeClase = (kind, clase) => { if (IV.filtro && IV.filtro !== kind) IV.filtro = ''; ivNueva(kind, { clase, nivel: '0' }); };
const nuevaDeb = (kind, inv) => ivNueva(kind, inv ? {} : { subtipo: DEB_BASICA }, inv ? { deInv: inv } : {});
const nuevoInv = clase => { const s = quitaAcentos(clase); ivNueva('personaje', { clase, texto_b: `**Tamaño del mazo:** 30.\n**Opciones de construcción del mazo:** ${clase === 'Neutral' ? '' : `cartas de ${clase} ([${s}]) de nivel 0-5, `}cartas Neutrales de nivel 0-5.\n**Requisitos de construcción del mazo** (no cuentan para el tamaño del mazo): sus cartas propias, su debilidad y 1 debilidad básica al azar.` }); };
function ivDuplicar(id) {
  const c = gnode(id); if (!c || c.kind === 'referencia') return; const mapa = {}, copia = x => { const m = clone(x); m.id = mapa[x.id] = uid(); delete m.props.notas; return m; };
  const cs = c.kind === 'personaje' ? [c, ...propiasDe(c), ...debilidadesDe(c)] : esClase(c) ? nivelesDe(c) : [c], jefe = c.kind === 'personaje' ? c : basicaO(c);
  const ns = cs.map(copia); ns.forEach(n => { if (mapa[n.props.mejoraDe]) n.props.mejoraDe = mapa[n.props.mejoraDe]; if (mapa[n.props.deInv]) n.props.deInv = mapa[n.props.deInv]; });
  const j = ns[cs.indexOf(jefe)]; j.props.data.titulo = cardTitle(jefe) + ' (copia)'; P.nodes.push(...ns); ivCambio(j.id); ivVer(j.id);
}
function ivBorrar(id) {
  const c = gnode(id); if (!c || !isCard(c) || c.kind === 'referencia') return;
  const cs = c.kind === 'personaje' ? [c, ...propiasDe(c), ...debilidadesDe(c)] : esClase(c) ? nivelesDe(c) : [c];
  if (cs.length > 1 && !confirm(c.kind === 'personaje' ? `¿Borrar «${cardTitle(c)}» con sus ${cs.length - 1} cartas propias y debilidades?` : `¿Borrar «${cardTitle(c)}» con sus ${cs.length} niveles?`)) return;
  cs.forEach(x => removeNode(x.id)); ivCambio(null); status(`${cs.length === 1 ? 'Carta borrada' : cs.length + ' cartas borradas'} (Ctrl+Z para deshacer)`);
}
// Mueve una familia, o una carta de un investigador, dentro de su lista (la clase y el tipo no cambian)
function ivMover(c, d) {
  const b = basicaO(c), ls = b.kind === 'personaje' ? investigadoresP() : esDeb(b) ? (invDe(b) ? debilidadesDe(invDe(b)) : debBasicas()) : invDe(b) ? propiasDe(invDe(b)).filter(x => x.kind === b.kind) : familias(claseDe(b), b.kind);
  const o = ls[ls.indexOf(b) + d]; if (!o) return status(d < 0 ? 'Ya es la primera' : 'Ya es la última');
  const i = P.nodes.indexOf(b), j = P.nodes.indexOf(o); P.nodes[i] = o; P.nodes[j] = b; ivCambio();
}
function ivElegir(id) { if (G.sel === id) return; G.sel = id; $$('#inv [data-c]').forEach(e => e.classList.toggle('sel', !!id && e.dataset.c === basicaO(gnode(id)).id)); renderInspector(); $('#inspector').scrollTop = 0; }
function ivVer(id) { const c = gnode(id); $(`#inv [data-c="${basicaO(c).id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
// Desde el buscador y «Revisar»
function ivIr(id) {
  const c = gnode(id); if (!c) return; IV.filtro = ''; G.sel = id; setTab(c.kind === 'personaje' || invDe(c) ? 'invest' : 'clases'); ivVer(id);
}
function invKey(e) {
  if (e.key === 'Escape') return ivElegir(null);
  if (!G.sel || !gnode(G.sel)) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const c = gnode(G.sel); return c.props.mejoraDe ? nivelMenos(c) : ivBorrar(c.id); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); ivDuplicar(G.sel); }
}

// ---------- miniaturas ----------
// zona: una misma carta puede salir a la vez en la pantalla y en el panel
function ivMini(c, w, f = 0, zona = '') {
  const r = resolveCard(c), S = sizeOf(r), k = w / S.w, ck = [zona, c.id, f].join(), key = JSON.stringify([w, r.faces[f], faceDataOf(r, f)]) + Object.keys(ASSETS).length;
  let el = IV.cache.get(ck); if (el?.dataset.key === key) return el;
  el = document.createElement('div'); el.className = 'ivmini'; el.dataset.key = key; el.style.cssText = `width:${w}px;height:${Math.round(S.h * k)}px`;
  el.innerHTML = `<div class="card" style="width:${S.w}px;height:${S.h}px;transform:scale(${k})">${cardHTML(r, f)}</div>`; el._fresh = true; IV.cache.set(ck, el); return el;
}
function ivPon(host) { // cada <i data-mini="id" data-w data-f> se cambia por su miniatura
  host.querySelectorAll('i[data-mini]').forEach(i => { const el = ivMini(gnode(i.dataset.mini), +i.dataset.w, +(i.dataset.f || 0), i.dataset.z || ''); i.replaceWith(el); if (el._fresh) { autofit(el.firstChild); el._fresh = false; } });
}
const iconoClase = c => { const ic = assetByName('class_symbol_' + CLASES[c]); return ic ? `<img src="${ic}" alt="">` : ''; };
const cuantasIv = n => `${n} carta${n === 1 ? '' : 's'}`;

// ---------- pantalla ----------
function renderInv() {
  const box = $('#inv'); if (!box) return;
  const antes = box.querySelector('.ivcuerpo'); if (antes && IV.de) IV.scroll[IV.de] = [antes.scrollLeft, antes.scrollTop];
  const vivas = new Set(P.nodes.map(n => n.id)); for (const k of IV.cache.keys()) if (!vivas.has(k.split(',')[1])) IV.cache.delete(k);
  const nb = numbering(); box.innerHTML = TAB === 'invest' ? ivInvestigadoresHTML(nb) : ivClasesHTML(nb); ivPon(box); IV.de = TAB;
  const c = box.querySelector('.ivcuerpo'), s = IV.scroll[TAB]; if (c && s) { c.scrollLeft = s[0]; c.scrollTop = s[1]; }
}
const ivSel = c => G.sel && gnode(G.sel) && basicaO(gnode(G.sel)) === c ? ' sel' : '';
function ivCartaHTML(c, nb, w = 128) { // una carta suelta, sin niveles
  return `<div class="ivfam${ivSel(c)}" data-c="${c.id}"><div class="ivpila"><i data-mini="${c.id}" data-w="${w}"></i></div><b translate="no">${esc(cardTitle(c))}</b><small>nº ${esc(nb[c.id]?.numero || '—')} · ${esc(KINDS[c.kind].label.replace(/^Debilidad \((.+)\)$/, '$1').replace(/^Debilidad$/, 'Traición').replace(/^./, x => x.toUpperCase()))}</small></div>`;
}
function ivFamHTML(b, nb) {
  const fam = nivelesDe(b), sep = 13;
  return `<div class="ivfam${ivSel(b)}" data-c="${b.id}"><div class="ivpila" style="padding:0 ${sep * (fam.length - 1)}px ${sep * (fam.length - 1)}px 0">${fam.map((c, i) => `<span style="z-index:${9 - i};${i ? `position:absolute;left:${sep * i}px;top:${sep * i}px` : 'position:relative;display:block'}"><i data-mini="${c.id}" data-w="128"></i></span>`).join('')}</div>
    <b translate="no">${esc(cardTitle(b))}</b><small>${fam.map(c => `<span class="ivniv" title="nº ${esc(nb[c.id]?.numero || '—')}">${nivelTxt(nivelDe(c))}</span>`).join(' → ')}</small></div>`;
}
function ivClasesHTML(nb) {
  const f = IV.filtro, F = [['', 'Todas'], ['apoyo', 'Apoyo'], ['evento', 'Evento'], ['habilidad', 'Habilidad'], ['deb', 'Debilidad']];
  const n = k => k === 'deb' ? P.nodes.filter(esDeb).length : P.nodes.filter(c => k ? c.kind === k && esClase(c) : esClase(c) || esDeb(c)).length;
  const clases = Object.keys(CLASES).filter(c => INV_CLASES.includes(c) || familias(c).length), orden = ['Guardián', 'Buscador', 'Rebelde', 'Místico', 'Superviviente', 'Neutral', 'Multiclase', 'Especialista'];
  const cols = f === 'deb' ? '' : `<div class="ivcols">${clases.sort((a, b) => orden.indexOf(a) - orden.indexOf(b)).map(c => { const fs = familias(c, f), t = fs.reduce((s, x) => s + nivelesDe(x).length, 0);
    return `<section class="ivcol cl-${CLASES[c]}"><header>${iconoClase(c)}<b>${c}</b><small>${t || ''}</small></header>
      <div class="ivmas">${(f ? [f] : IV.orden).map(k => `<button data-nueva="${k}" data-clase="${c}" title="Carta nueva de ${KINDS[k].label}, de nivel 0">+ ${KINDS[k].label}</button>`).join('')}</div>
      ${fs.map(x => ivFamHTML(x, nb)).join('')}</section>`; }).join('')}</div>`;
  const conDeb = investigadoresP().filter(i => debilidadesDe(i).length), bas = debBasicas();
  const debs = `<section class="ivdebs"><h3>Debilidades básicas</h3><div class="ivmas">${IV_DEB.map(([k, l]) => `<button data-nuevad="${k}">+ ${l}</button>`).join('')}</div>
    ${bas.length ? `<div class="ivfila">${bas.map(c => ivCartaHTML(c, nb)).join('')}</div>` : '<p class="suave">Aún no hay ninguna. No tienen clase ni nivel, y le pueden tocar a cualquier investigador.</p>'}
    ${conDeb.map(i => `<h3>Debilidades de <span translate="no">${esc(cardTitle(i))}</span></h3><div class="ivfila">${debilidadesDe(i).map(c => ivCartaHTML(c, nb)).join('')}</div>`).join('')}</section>`;
  return `<div class="ivfiltros">${F.map(([k, l]) => `<button data-filtro="${k}" class="${f === k ? 'on' : ''}">${l} <small>${n(k)}</small></button>`).join('')}</div><div class="ivcuerpo">${f === 'deb' ? debs : cols + (f ? '' : debs)}</div>`;
}
function ivInvestigadoresHTML(nb) {
  const is = investigadoresP();
  return `<div class="ivfiltros"><span>Investigador nuevo:</span>${['Guardián', 'Buscador', 'Rebelde', 'Místico', 'Superviviente', 'Neutral'].map(c => `<button data-nuevoinv="${c}">${iconoClase(c)}${c}</button>`).join('')}</div>
    <div class="ivcuerpo">${is.length ? is.map(i => { const ps = propiasDe(i), ds = debilidadesDe(i);
      return `<section class="ivinv cl-${CLASES[claseDe(i)] || 'neutral'}"><header>${iconoClase(claseDe(i))}<b translate="no">${esc(cardTitle(i))}</b><small>${cuantasIv(1 + ps.length + ds.length)}</small></header>
      <div class="ivinvg"><div class="ivfam ivper${ivSel(i)}" data-c="${i.id}"><i data-mini="${i.id}" data-w="300"></i><i data-mini="${i.id}" data-w="300" data-f="1"></i><small>nº ${esc(nb[i.id]?.numero || '—')} · anverso y reverso</small></div>
      <div class="ivsuyas"><h4>Sus cartas propias <small>sin nivel</small></h4><div class="ivfila">${ps.map(c => ivCartaHTML(c, nb)).join('')}<div class="ivmas">${IV.orden.map(k => `<button data-nuevap="${k}" data-inv="${i.id}">+ ${KINDS[k].label}</button>`).join('')}</div></div>
      <h4>Sus debilidades</h4><div class="ivfila">${ds.map(c => ivCartaHTML(c, nb)).join('')}<div class="ivmas">${IV_DEB.map(([k, l]) => `<button data-nuevad="${k}" data-inv="${i.id}">+ ${l}</button>`).join('')}</div></div></div></div></section>`; }).join('')
    : '<p class="ivvacio">Aún no hay investigadores. Elige una clase arriba para crear el primero: su carta, sus cartas propias y sus debilidades van juntas.</p>'}</div>`;
}
function bindInv() {
  $('#btnInv').onclick = () => window.open('investigadores.html', 'arkham-investigadores');
  if (!INV) return;
  $('#inv').onclick = e => {
    const b = e.target.closest('button'), d = b?.dataset;
    if (d) {
      if (d.filtro != null) { IV.filtro = d.filtro; IV.scroll = {}; IV.de = null; return renderInv(); }
      if (d.nueva) return nuevaDeClase(d.nueva, d.clase);
      if (d.nuevad) return nuevaDeb(d.nuevad, d.inv);
      if (d.nuevap) return ivNueva(d.nuevap, {}, { deInv: d.inv });
      if (d.nuevoinv) return nuevoInv(d.nuevoinv);
    }
    const c = e.target.closest('[data-c]'); ivElegir(c ? c.dataset.c : null);
  };
  $('#inv').ondblclick = e => { const c = e.target.closest('[data-c]'); if (c) openCardEditor(c.dataset.c); };
}

// ---------- panel derecho ----------
// Sin nada elegido: datos comunes, numeración y lista de cartas
function ivPanelProyecto(p) {
  const r = referencias()[0], nb = numbering(), cs = ordenInv(r), j = r.props.mejoras === 'juntas';
  const row = html => { p.insertAdjacentHTML('beforeend', html); return p.lastElementChild; };
  row(`<h3>Todas las cartas</h3><div class="hint">Clic en una carta: sus datos y sus niveles aquí. Doble clic: abrirla en grande.</div>`);
  const d = row(`<div><div class="field"><label>Icono de la colección (abajo, junto al número)</label><div class="row"><select data-ico>${assetOptions(r.props.icono || '', true, folderFor('icono_escenario'))}</select>${r.props.icono ? `<img class="thumb" src="${assetByName(r.props.icono) || ''}"/>` : ''}</div></div>
    <div class="field"><label>Copyright</label><input data-cop type="text" style="width:100%"></div>
    <h3>Numeración</h3><div class="field"><label>Primer número <input data-ini type="number" min="1" value="${esc(r.props.inicio ?? 1)}"></label></div>
    <div class="ivelige"><button data-mej="final" class="${j ? '' : 'on'}">Mejoras al final</button><button data-mej="juntas" class="${j ? 'on' : ''}">Cada mejora detrás de su carta básica</button></div>
    <div class="hint">Primero cada investigador con sus cartas, después las cartas por clase y al final las debilidades básicas. Las copias de una carta llevan el mismo número.</div>
    <ol class="order ivlista">${cs.map(c => `<li data-ir="${c.id}"><span><i class="dot" style="background:${KINDS[c.kind].color}"></i><span translate="no">${esc(cardTitle(c))}</span>${nivelDe(c) != null && esClase(c) ? ` <em>nivel ${nivelDe(c)}</em>` : ''}</span><small>nº ${esc(nb[c.id]?.numero || '')}${copiasDe(c) > 1 ? ' · ×' + copiasDe(c) : ''}</small></li>`).join('')}</ol></div>`);
  d.querySelector('[data-cop]').value = r.props.copyright || '';
  d.onchange = e => { const t = e.target.dataset; if (t.ico != null) r.props.icono = e.target.value; if (t.cop != null) r.props.copyright = e.target.value; if (t.ini != null) r.props.inicio = Math.max(1, parseInt(e.target.value) || 1); ivCambio(); };
  d.onclick = e => { const m = e.target.closest('[data-mej]'), i = e.target.closest('[data-ir]'); if (m) { r.props.mejoras = m.dataset.mej; ivCambio(); } if (i) ivIr(i.dataset.ir); };
}
// Una familia: sus niveles uno al lado de otro, lo que es igual en todos y lo que cambia
const IV_JUNTOS = new Set(['clase', 'marco', 'trasera', 'copias']); // siempre iguales en toda la familia
function ivPanelFamilia(p, c) {
  const b = basicaO(c), fam = nivelesDe(b), varios = fam.length > 1, w = fam.length === 1 ? 250 : fam.length === 2 ? 190 : 126;
  p.insertAdjacentHTML('beforeend', `<h3 style="color:${KINDS[b.kind].color}">${KINDS[b.kind].label}</h3><div class="ivniveles"></div>
    <div class="row"><button data-a="mas" class="primary" ${(nivelDe(fam[fam.length - 1]) ?? 0) >= 5 ? 'disabled' : ''} title="Copia el último nivel; después cambias solo lo que sea distinto">+ Añadir nivel</button><button data-a="dup" title="Crea otra carta igual, con todos sus niveles (Ctrl+D)">⧉ Duplicar</button><button data-a="png">PNG</button><button data-a="ant" title="Antes en su clase">▲</button><button data-a="sig" title="Después en su clase">▼</button></div>`);
  const tira = p.querySelector('.ivniveles');
  const pinta = () => {
    tira.innerHTML = fam.map(x => `<div class="ivnivel${varios && x === c ? ' sel' : ''}" data-n="${x.id}"><i data-mini="${x.id}" data-w="${w}" data-z="p"></i>
      <div class="ivpie"><label>Nivel <select data-nivel="${x.id}">${['', '0', '1', '2', '3', '4', '5'].map(v => `<option value="${v}" ${v === (nivelDe(x) == null ? '' : String(nivelDe(x))) ? 'selected' : ''}>${v === '' ? '–' : v}</option>`).join('')}</select></label>
      <button data-ed="${x.id}" title="Abrir en grande y mover textos solo de esta carta">✎</button>${varios ? `<button data-quita="${x.id}" class="danger" title="Quitar este nivel">✕</button>` : ''}</div></div>`).join(''); ivPon(tira);
  };
  pinta();
  const rep = nivelRepetido(fam); if (rep != null) p.insertAdjacentHTML('beforeend', `<div class="nav rv-aviso">⚠ Hay dos cartas de nivel ${rep} en esta familia</div>`);
  p.onchange = e => { const id = e.target.dataset?.nivel; if (!id) return; gnode(id).props.data.nivel = e.target.value; ivCambio(); };
  p.onclick = async e => {
    const q = e.target.closest('button'), d = q?.dataset || {};
    if (d.a === 'mas') return nivelMas(b); if (d.a === 'dup') return ivDuplicar(b.id); if (d.a === 'ant') return ivMover(b, -1); if (d.a === 'sig') return ivMover(b, 1);
    if (d.a === 'png') { for (const x of fam) download(await facePNG(resolveCard(x), 0, +$('#scale').value), fileBase(x) + '.png'); return; }
    if (d.a === 'del') return ivBorrar(b.id);
    if (d.ed) return openCardEditor(d.ed); if (d.quita) return nivelMenos(gnode(d.quita));
    if (d.sep) return separarCampo(b, d.sep); if (d.ig) return igualarCampo(b, d.ig);
    if (d.r0) { const x = gnode(d.r0); if (confirm('¿Quitar todos los ajustes de capas de esta carta y dejarla como su plantilla? Sus textos y datos se mantienen.')) { delete x.props.maq; ivCambio(); } }
  };
  tira.ondblclick = e => { const n = e.target.closest('[data-n]'); if (n && !e.target.closest('.ivpie')) openCardEditor(n.dataset.n); };
  fam.filter(x => x.props.maq).forEach(x => p.insertAdjacentHTML('beforeend', `<div class="auto">Nivel ${nivelTxt(nivelDe(x))}: esta carta tiene <b>ajustes propios</b> de capas. <button data-r0="${x.id}">↺ Resetear a la plantilla</button></div>`));
  plantillaPanel(b, html => { p.insertAdjacentHTML('beforeend', html); return p.lastElementChild; });
  if (IDIOMA === 'en') p.insertAdjacentHTML('beforeend', '<div class="avisoEN">Estás escribiendo los textos en <b>inglés</b>. Imágenes, números y capas son los mismos en los dos idiomas.</div>');
  iconPalette(p);
  const claves = ivOrden([...new Set(fieldsEditor(p, b, pinta, { claves: true }).flatMap(g => g.keys))].filter(k => k !== 'nivel'));
  const cambian = varios ? claves.filter(k => !IV_JUNTOS.has(k) && cambiaEnNivel(b, k)) : [], iguales = claves.filter(k => !cambian.includes(k));
  if (cambian.length) {
    const d = document.createElement('div'); d.className = 'ivbloque cambia'; d.innerHTML = '<h4>Cambia en cada nivel</h4>'; p.appendChild(d);
    cambian.forEach(k => {
      const g = document.createElement('div'); g.className = 'ivcampo'; g.innerHTML = `<div class="ivcab"><b>${esc(ivNombre(k))}</b><button data-ig="${k}">Igualar en todos</button></div>`; d.appendChild(g);
      fam.forEach(x => fieldsEditor(g, x, pinta, { keys: [k], prep: el => { el.querySelector('label').innerHTML = `Nivel ${nivelTxt(nivelDe(x))}`; el.classList.add('ivuno'); } }));
    });
  }
  const s = document.createElement('div'); s.className = 'ivbloque'; s.innerHTML = varios ? '<h4>Igual en todos los niveles</h4>' : ''; p.appendChild(s);
  fieldsEditor(s, b, pinta, { keys: iguales, prep: (el, k) => { const l = el.querySelector('label'); l.querySelector('.key')?.remove(); l.firstChild.nodeValue = ivNombre(k) + ' '; if (varios && !IV_JUNTOS.has(k)) l.insertAdjacentHTML('beforeend', `<button data-sep="${k}" title="Escribir un valor distinto en cada nivel">Separar</button>`); } });
  p.insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:14px"><button class="danger" data-a="del">Borrar ${varios ? `la carta y sus ${fam.length} niveles` : 'carta'}</button></div>`);
}
const nivelRepetido = fam => { const v = fam.map(nivelDe).filter(x => x != null); return v.find((x, i) => v.indexOf(x) !== i) ?? null; };
const IV_ORDEN = ['titulo', 'subtitulo', 'unico', 'clase', 'coste', 'iconos', 'ranura', 'ranura2', 'salud', 'cordura', 'rasgos', 'texto', 'ambientacion', 'ilustracion', 'ilustrador', 'copias'];
const ivOrden = ks => [...IV_ORDEN.filter(k => ks.includes(k)), ...ks.filter(k => !IV_ORDEN.includes(k))];
const ivNombre = k => k === 'iconos' ? 'Iconos de habilidad' : k === 'subtitulo' ? 'Subtítulo' : k === 'unico' ? 'Único (★)' : FIELD_LBL[k] || k;
// Selector de iconos de habilidad (hasta 5): clic para añadir, clic en uno puesto para quitarlo
function ivIconos(d, etiqueta, val, pon) {
  let hs = quitaAcentos(val).split(/[\s,;]+/).filter(h => HAB_COLOR[h]).slice(0, 5);
  const N = { voluntad: 'Voluntad', intelecto: 'Intelecto', combate: 'Combate', agilidad: 'Agilidad', comodin: 'Comodín' }, g = h => `<span class="ivg">${habSVG(h)}</span>`;
  const pinta = () => { d.innerHTML = `<label>${etiqueta}</label><div class="ivicos"><div class="puestos">${hs.map((h, i) => `<button data-q="${i}" title="Quitar ${N[h]}">${g(h)}</button>`).join('') || '<small class="suave">Sin iconos</small>'}</div><div class="poner">${Object.keys(HAB_COLOR).map(h => `<button data-h="${h}" title="Añadir ${N[h]}" ${hs.length > 4 ? 'disabled' : ''}>+${g(h)}</button>`).join('')}</div></div>`; };
  pinta();
  d.addEventListener('click', e => { const b = e.target.closest('.ivicos button'); if (!b) return; e.stopPropagation(); if (b.dataset.q != null) hs.splice(+b.dataset.q, 1); else hs.push(b.dataset.h); const l = d.querySelector('label').innerHTML; pinta(); d.querySelector('label').innerHTML = l; pon(hs.join(' ')); });
}
// De quién es una carta propia o una debilidad (en el panel normal de una carta)
function ivDuenoPanel(n, row) {
  if (n.kind === 'personaje') { row(`<div class="row"><button data-a="ant" title="Antes en la lista">▲</button><button data-a="sig" title="Después en la lista">▼</button></div>`).onclick = e => { const a = e.target.dataset.a; if (a) ivMover(n, a === 'ant' ? -1 : 1); }; return; }
  const deb = esDeb(n), cur = invDe(n)?.id || '';
  const d = row(`<div class="field"><label>De quién es</label><div class="row"><select style="flex:1"><option value="">${deb ? 'Básica: para cualquier investigador' : 'De nadie: carta de clase, con niveles'}</option>${investigadoresP().map(i => `<option value="${i.id}" ${i.id === cur ? 'selected' : ''} translate="no">${esc(cardTitle(i))}</option>`).join('')}</select><button data-a="ant" title="Antes en la lista">▲</button><button data-a="sig" title="Después en la lista">▼</button></div></div>`);
  d.onclick = e => { const a = e.target.dataset.a; if (a) ivMover(n, a === 'ant' ? -1 : 1); };
  d.querySelector('select').onchange = e => {
    const v = e.target.value, D = n.props.data;
    if (!deb && !v) { D.clase ||= claseDe(n); D.nivel = '0'; }
    if (v) n.props.deInv = v; else delete n.props.deInv;
    if (deb) { if (!v && (D.subtipo ?? 'Debilidad') === 'Debilidad') D.subtipo = DEB_BASICA; else if (v && D.subtipo === DEB_BASICA) delete D.subtipo; }
    invalidate(); commit(); ivIr(n.id);
  };
}
function ivCinta() {
  if (MODE === 'layout' && cardMode()) return null;
  return `<span class="pistaCinta">${TAB === 'invest' ? 'Cada investigador, con su carta, sus cartas propias y sus debilidades · clic: datos · doble clic: abrir en grande' : 'Cada carta con sus niveles · clic: datos y niveles · doble clic: abrir en grande · Supr: borrar · Ctrl+D: duplicar'}</span>`;
}
