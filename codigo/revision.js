// v0.32 · «⚠ Revisar» con sus hojas: Cartas (revisarCartas, main.js) · Textos de juego · Guía (revguia.js) · Inglés (idioma.js) · Imprenta (tinta y resolución)
const REV = { hoja: 'cartas', imprenta: null, texto: null };
const REV_HOJAS = { cartas: 'Cartas', textos: 'Textos de juego', guia: 'Guía', imprenta: 'Imprenta', ingles: 'Inglés' };
const REV_ICO = { grave: '⛔', aviso: '⚠', info: 'ℹ' };

function revisar(hoja) {
  if (hoja) REV.hoja = hoja;
  const m = modal(INV ? 'Revisión de las cartas' : 'Revisión del escenario', `<div class="revtabs">${Object.entries(REV_HOJAS).filter(([k]) => !INV || k !== 'guia').map(([k, l]) => `<button data-rev="${k}" class="${k === REV.hoja ? 'on' : ''}">${l}</button>`).join('')}</div><div id="revcuerpo"></div>`);
  m.querySelector('.mbox').classList.add('ancha');
  const pinta = async () => {
    m.querySelectorAll('[data-rev]').forEach(b => b.classList.toggle('on', b.dataset.rev === REV.hoja));
    const d = m.querySelector('#revcuerpo');
    if (REV.hoja === 'cartas') d.innerHTML = revisarCartas();
    if (REV.hoja === 'textos') { await cargarTerminos(); d.innerHTML = textosHTML(); }
    if (REV.hoja === 'guia') { await cargarTerminos(); d.innerHTML = guiaRevHTML(); }
    if (REV.hoja === 'ingles') d.innerHTML = inglesHTML();
    if (REV.hoja === 'imprenta') { d.innerHTML = imprentaHTML(); d.querySelectorAll('.card').forEach(autofit); }
  };
  const cuerpo = m.querySelector('.mbody');
  cuerpo.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rev) { REV.hoja = b.dataset.rev; pinta(); }
    accionIngles(b, m, pinta);
    if (b.dataset.medir != null) medirImprenta(m, pinta);
    if (b.dataset.terminos != null) editarTerminos();
    if (b.dataset.corrige != null) { corregirTexto(REV.texto[+b.dataset.corrige]); pinta(); }
    if (b.dataset.gcorr != null) { corregirGuia(REV.guia[+b.dataset.gcorr]); pinta(); }
    if (b.dataset.girs) irAGuia(b.dataset.girs);
    if (b.dataset.conocido != null) guardarTerminos(anadirConocido(TERMINOS.texto, b.dataset.conocido)).then(pinta);
  };
  cuerpo.onchange = e => {
    const k = e.target.dataset.ctl; if (!k) return;
    const v = Math.round(+e.target.value), [min, max] = k === 'tinta' ? [200, 400] : [50, 1200];
    P.control = { ...ajustesControl(), [k]: v >= min && v <= max ? v : CONTROL_DEF[k] }; commit(); REV.imprenta = null; pinta();
  };
  cuerpo.ondblclick = e => { const li = e.target.closest('[data-id]'); if (li && !e.target.closest('button')) { m.style.display = 'none'; openCardEditor(li.dataset.id); } };
  pinta();
}
// Lista de avisos por carta, igual en las tres hojas
function listaAvisos(porCarta) {
  const nb = numbering();
  return `<ul class="revlist">${porCarta.map(({ c, list }) => `<li data-id="${c.id}"><b><i class="dot" style="background:${KINDS[c.kind].color}"></i>nº ${esc((nb[c.id] || {}).numero || '—')} · ${esc(cardTitle(c))}</b> <small>${esc(KINDS[c.kind].label)}</small><ul>${list.map(([g, t]) => `<li class="rv-${g}">${REV_ICO[g]} ${t}</li>`).join('')}</ul></li>`).join('')}</ul>`;
}

// ---------- Imprenta: tinta total y resolución de las imágenes ----------
const CONTROL_DEF = { tinta: 300, ppp: 250, bajar: true }; // bajar: al exportar, bajar la tinta hasta ese límite
const ajustesControl = () => ({ ...CONTROL_DEF, ...(P.control || {}) });
const huella = () => JSON.stringify(P, (k, v) => k === 'view' || k === 'exportes' || k === 'notas' ? undefined : v); // el proyecto sin lo que solo es desplazarse por el lienzo
const esVector = name => { const f = ASSET_INFO[name]?.archivo; return P.library[name] ? /^data:image\/svg/.test(P.library[name].src) : f ? /\.svg$/i.test(f) : /^data:image\/svg/.test(assetByName(name) || ''); };
async function medirImprenta(m, pinta) {
  const cards = allCards(), A = ajustesControl(), d = m.querySelector('#revavance'), b = m.querySelector('[data-medir]');
  if (!cards.length) return;
  const de = huella();
  b.disabled = true;
  try {
    const zip = await printPackage(cards, { escala: 1, una: true, avance: (i, n) => { d.textContent = `Preparando cartas… ${i} de ${n}`; } });
    d.textContent = 'Midiendo la tinta…';
    const r = await (await fetch(`api/control?tinta=${A.tinta}&ppp=${A.ppp}`, { method: 'POST', body: zip })).json();
    if (!r.ok) throw new Error(r.error || 'sin respuesta');
    REV.imprenta = { ...r, de }; status('Control antes de imprenta terminado');
  } catch (e) { d.textContent = ''; b.disabled = false; status('Error en el control'); d.innerHTML = `<span class="rv-grave">No se pudo medir: ${esc(e.message)}</span>`; return; }
  if (m.style.display !== 'none' && REV.hoja === 'imprenta') pinta();
}
function imprentaHTML() {
  const A = ajustesControl(), R = REV.imprenta;
  const cab = `<p>Mide las cartas antes de exportarlas. No cambia ningún archivo.${A.bajar ? ` Al exportar, la tinta se baja sola hasta el ${A.tinta} %.` : ''}</p><div class="row revctl">
    <label>Tinta máxima <input type="number" data-ctl="tinta" min="200" max="400" step="10" value="${A.tinta}"> %</label>
    <label>Resolución mínima <input type="number" data-ctl="ppp" min="50" max="1200" step="10" value="${A.ppp}"> ppp</label>
    <button class="primary" data-medir ${SERVER && !WEB ? '' : 'disabled'}>${R ? 'Medir otra vez' : 'Medir ahora'}</button><span id="revavance" class="suave"></span></div>
    <p class="suave">Pregunta el límite de tinta a tu imprenta: muchas piden entre 280 y 330 %. ${WEB ? 'Para medir, pulsa <b>⇩ Exportar CMYK</b> y abre el ZIP con el exportador: tiene un botón para medir la tinta.' : SERVER ? '' : 'Para medir, abre el programa con <b>Iniciar</b>.'}</p>`;
  if (!R) return cab;
  const porCarta = new Map(), pon = (id, a) => { const c = gnode(id); if (!c) return; if (!porCarta.has(id)) porCarta.set(id, { c, list: [] }); porCarta.get(id).list.push(a); };
  const malas = R.caras.filter(f => f.tinta.pasa), lado = f => f.cara === 'a' ? 'anverso' : 'reverso';
  R.caras.forEach(f => {
    if (f.tinta.pasa) pon(f.id, [A.bajar ? 'info' : f.tinta.solo_sangrado ? 'aviso' : 'grave', `Tinta: hasta <b>${f.tinta.max} %</b> en el ${lado(f)} (${String(f.tinta.area).replace('.', ',')} % de la cara${f.tinta.solo_sangrado ? ', solo en el sangrado que se corta' : ''})`]);
    f.imagenes.forEach(i => {
      const capa = `«${esc(i.nombre)}»${i.capa && i.capa !== i.nombre ? ` (${esc(i.capa)})` : ''}`;
      if (i.baja) pon(f.id, [i.ppp < R.ppp_min * 0.6 ? 'grave' : 'aviso', `${capa} se imprime a <b>${i.ppp} ppp</b> en el ${lado(f)}`]);
      if (i.sin_tiff) pon(f.id, ['info', `${capa} no es un TIFF: se convierte a CMYK al exportar`]);
      else if (i.color === 'RGB') pon(f.id, ['info', `${capa} está en RGB: se convierte a CMYK al exportar`]);
    });
  });
  const vieja = R.de !== huella() ? '<p class="rv-aviso nav">⚠ Has cambiado el proyecto después de medir. Mide otra vez para ver los datos de ahora.</p>' : '';
  const bajas = R.caras.filter(f => f.imagenes.some(i => i.baja)).length;
  const res = `<p><b>${malas.length}</b> de ${R.caras.length} caras pasan del ${R.limite} % de tinta y <b>${bajas}</b> tienen alguna imagen por debajo de ${R.ppp_min} ppp. Máximo: <b>${Math.max(0, ...R.caras.map(f => f.tinta.max))} %</b>.${R.perfil ? ` Perfil: ${esc(R.perfil)}.` : ''}</p>${malas.length && A.bajar ? `<p>✔ Esas caras se bajan al ${A.tinta} % al exportar. Si prefieres dejarlas como están, desmárcalo en <b>⇩ Exportar CMYK</b>.</p>` : ''}`;
  // Miniaturas con la zona que pasa en rojo; las caras iguales (traseras comunes) se enseñan una sola vez
  const vistas = new Set(), minis = malas.map(f => {
    const c = gnode(f.id), i = f.cara === 'a' ? 0 : 1; if (!c) return '';
    const r = resolveCard(c), S = sizeOf(r), k = 130 / Math.max(S.w, S.h) * (S.w > S.h ? 1.25 : 1.3), clave = f.tinta.mapa + JSON.stringify(f.imagenes);
    if (vistas.has(clave)) return ''; vistas.add(clave);
    return `<figure data-id="${f.id}"><div class="tintaMini" style="width:${Math.round(S.w * k)}px;height:${Math.round(S.h * k)}px"><div class="card" style="width:${S.w}px;height:${S.h}px;transform:scale(${k});transform-origin:0 0">${cardHTML(r, i)}</div><img src="${f.tinta.mapa}" alt=""></div><figcaption>${esc(cardTitle(c))}, ${lado(f)}<br><b>${f.tinta.max} %</b></figcaption></figure>`;
  }).join('');
  return cab + vieja + res + (malas.length ? `<details class="revminis"><summary>Ver dónde (la tinta que sobra, en rojo)</summary><div>${minis}</div></details>` : '') +
    (porCarta.size ? listaAvisos([...porCarta.values()]) : '<p>✔ Ninguna cara pasa del límite y todas las imágenes tienen resolución suficiente.</p>');
}

// ---------- Textos de juego: lista de términos ----------
// listas/terminos.txt, una línea por término: «Forma correcta = forma incorrecta, otra». Las líneas que empiezan por # son títulos.
const CONOCIDOS_TIT = '# Nombres conocidos (cartas de otros conjuntos, personajes, sitios…)';
const TERMINOS_INICIALES = `# Según el Grimorio de Arkham (2026) y la Referencia de reglas (2016), en español
# Palabras clave
Alerta = alert
Cazador = hunter
Condenado = doomed
Descomunal = massive, masivo
Errante = patrol
Escurridizo = elusive, esquivo, elusivo
Excepcional = exceptional
Indiferente = aloof
Inicial = starting
Investigado = researched
Miríada = myriad
Oculto = hidden
Oleada = surge
Peligro = peril
Permanente = permanent
Presa = prey
Rápido = fast
Recompensa = reward
Represalia = retaliate
Sello = seal
Usos = uses
Victoria = victory

# Encabezados y capacidades
Aparición = spawn
Embrujado = haunted
Exiliar = exile
Límite
Objetivo = objective
Obligado = forced, forzado
Revelación = revelation
desistir = resign
negociar = parley

# Tipos de carta
Apoyo = asset
Debilidad = weakness
Encuentro = encounter
Enemigo = enemy
Evento = event
Lugar = location, localización
Traición = treachery

# Juego
Caos
Élite = elite
Mantenimiento
Mitos = mythos
acción = action
cordura = sanity
daño = damage
horror
investigador = investigator
perdición = doom
pista = clue
recurso = resource
salud = health
trauma
velo = shroud

# Expresiones
ataque de oportunidad = attack of opportunity
bolsa de caos = chaos bag, bolsa del caos
carta de Acto = act card
carta de Encuentro = encounter card
carta de Habilidad = skill card
carta de Historia = story card
carta de Plan = agenda card, carta de agenda
conjunto de encuentros = encounter set
fase de Enemigos = enemy phase
fase de Investigación = investigation phase
fase de Mantenimiento = upkeep phase
fase de Mitos = mythos phase
ficha de Caos = chaos token, ficha del caos
fichas de Caos = chaos tokens, fichas del caos
investigador jefe = lead investigator, investigador principal, investigador líder
mazo de Acto = act deck
mazo de Encuentros = encounter deck, mazo de encuentro
mazo de Investigador = investigator deck
mazo de Plan = agenda deck, mazo de agenda
pila de descartes = discard pile
prueba de habilidad = skill test
registro de campaña = campaign log
zona de amenaza = threat area
zona de victoria = victory display

# No sale en ninguno de los dos documentos
Enjambre = swarming

${CONOCIDOS_TIT}
`;
let TERMINOS = { texto: null, lista: [] };
function leerTerminos(txt) {
  return String(txt || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'))
    .map(l => { const [t, alt = ''] = l.split('='); return { t: t.trim(), alt: alt.split(',').map(a => a.trim()).filter(Boolean) }; }).filter(x => x.t);
}
async function cargarTerminos() {
  let t = null;
  if (SERVER) try { t = (await (await fetch('api/terminos', { cache: 'no-store' })).json()).texto; } catch (e) {}
  else try { t = localStorage.getItem('arkham.terminos'); } catch (e) {}
  TERMINOS = { texto: t ?? TERMINOS_INICIALES, propia: t != null, lista: leerTerminos(t ?? TERMINOS_INICIALES) };
}
async function guardarTerminos(t) {
  if (SERVER) { const r = await (await fetch('api/terminos', { method: 'POST', body: t })).json(); if (!r.ok) return modal('No se pudo guardar la lista', `<p>${esc(r.error || '')}</p>`); }
  else try { localStorage.setItem('arkham.terminos', t); } catch (e) {}
  TERMINOS = { texto: t, propia: true, lista: leerTerminos(t) };
  status('Lista de términos guardada' + (WEB ? ' en este navegador' : SERVER ? ' en listas/terminos.txt' : ''));
}
const anadirConocido = (txt, nombre) => { const t = txt.includes(CONOCIDOS_TIT) ? txt : txt.replace(/\s*$/, '\n\n') + CONOCIDOS_TIT + '\n'; return t.replace(CONOCIDOS_TIT, () => CONOCIDOS_TIT + '\n' + nombre); };
async function editarTerminos() {
  await cargarTerminos();
  const m = modal('Tu lista de términos', `<p>Un término por línea, escrito como lo quieres en las cartas. Detrás de «=» puedes poner formas incorrectas, separadas por comas: <code>Cazador = hunter, cazadora</code>. Las líneas que empiezan por # son títulos.</p>
    <textarea id="termtxt" rows="20" spellcheck="false">${esc(TERMINOS.texto)}</textarea>
    <div class="row"><button class="primary" data-g>Guardar y revisar</button><button data-i title="Cambia el texto por la lista que trae el programa; no se guarda hasta que pulses Guardar">Lista inicial</button><span class="suave">${WEB ? 'Se guarda en este navegador y vale para todos tus proyectos.' : SERVER ? 'Se guarda en listas/terminos.txt y vale para todos tus proyectos.' : 'Se guarda en este navegador.'}</span></div>`);
  m.querySelector('.mbody').onclick = async e => {
    if (e.target.dataset.i != null) m.querySelector('#termtxt').value = TERMINOS_INICIALES;
    if (e.target.dataset.g != null) { await guardarTerminos(m.querySelector('#termtxt').value); revisar('textos'); }
  };
}

// ---------- Textos de juego: comprobaciones ----------
// Letra a letra, sin acentos ni mayúsculas y con la misma longitud, para poder volver a la posición del texto original
const llano = s => [...String(s)].map(ch => { if (/[’‘´`]/.test(ch)) return "'"; if (/[–—−‑]/.test(ch)) return '-'; if (/ñ/i.test(ch)) return 'ñ'; const b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return b.length === ch.length ? b : ch; }).join('');
const LETRA = 'a-z0-9ñ';
const reLlano = t => new RegExp(`(?<![${LETRA}\\[:])${llano(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?:es|s)?(?![${LETRA}\\]])`, 'g');
function distancia(a, b) { // Levenshtein
  let f = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(g[j - 1] + 1, f[j] + 1, f[j - 1] + (a[i - 1] !== b[j - 1])); f = g; }
  return f[b.length];
}
// ¿La posición i empieza una frase? (ahí la mayúscula no dice nada). Se salta la negrita, la cursiva y las etiquetas.
const empiezaFrase = (s, i) => { const antes = unirLineas(s.slice(0, i)), a = antes.replace(/\[\/?(?:[cft]=?[^\]]*|centro)\]/g, '').replace(/[*\s↵]+$/, ''); return !a || /[.:;!?…–—•"“«(\]>\n-]$/.test(a) || /\n[*\s>-]*$/.test(antes); };
const CAMPOS_REGLAS = /^(texto|encabezado|nota|craneo|sectario|tablilla|antiguo|dificultad|ficha\d_?t)/;
// Textos escritos por el usuario en una carta: [{ k, v, reglas }]. Los de ejemplo de la plantilla van aparte.
function textosDe(c) {
  const r = resolveCard(c), own = c.props.data || {}, ks = fieldsIn(r.faces.flatMap(f => f.nodes.filter(n => n.type === 'text' && n.visible))).filter(k => !AUTO_FIELDS.includes(k) && !['ilustrador', 'copias'].includes(k));
  const out = [], ejemplo = [];
  ks.forEach(k => { const v = own[k]; if (typeof v === 'string' && v.trim()) { if (/[a-záéíóúñ]{2}/i.test(v)) out.push({ k, v, reglas: CAMPOS_REGLAS.test(k) }); } else if (/^(texto|ambientacion)/.test(k) && String(r.data[k] || '').trim()) ejemplo.push(k); });
  return { out, ejemplo };
}
const lineaAmbientacion = (v, i) => /^\s*>/.test(v.slice(inicioParrafo(v, i), i + 1));
const marca = s => `<mark>${esc(s)}</mark>`;
function contexto(v, i, n) {
  const a = Math.max(0, i - 24), b = Math.min(v.length, i + n + 24);
  return `<small>${a ? '…' : ''}${esc(v.slice(a, i).replace(/\n/g, ' '))}${marca(v.slice(i, i + n))}${esc(v.slice(i + n, b).replace(/\n/g, ' '))}${b < v.length ? '…' : ''}</small>`;
}
// «la localización» → «Lugar» no se puede cambiar sin tocar el artículo: entonces se avisa y no se ofrece «Corregir»
const concuerda = (v, i, t) => { const d = /(?:^|[^a-zñ])(el|los|un|unos|del|al|este|estos|ese|esos|otro|otros|la|las|una|unas|esta|estas|esa|esas|otra|otras)[\s*]+$/.exec(llano(v.slice(0, i))); return !d || /a|una/.test(d[1].replace(/^al$/, '')) === /(?:a|ion|dad|ud)$/.test(llano(t).split(' ')[0]); };
function revisarTextos() {
  const cards = allCards(), T = cards.map(c => ({ c, ...textosDe(c) })), av = [];
  // av: { c, g, t (html), k, i, n, sub, conocido }
  const pon = (c, g, t, o = {}) => av.push({ c, g, t, ...o });
  const cada = fn => T.forEach(x => x.out.forEach(f => fn(x.c, f)));
  // 1. Términos de la lista
  // «conjunto de encuentros» va en minúscula y «carta de Encuentro» en mayúscula: dentro de una expresión manda la expresión, no la palabra suelta
  const EXPRES = TERMINOS.lista.filter(x => /\s/.test(x.t)).map(x => new RegExp(llano(x.t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '(?:es|s)?\\s+') + '(?:es|s)?', 'g'));
  const NO_LUGAR = /en (?:su )?lugar(?: de(?![a-zñ])|[,.:;)]|$)|t(?:en|ien|uv)[a-zñ]* lugar|d(?:a|an|ar|e|en) lugar a(?![a-zñ])/g; // «en lugar de», «tiene lugar»: no es la carta
  const enExpresion = (v, i, n, palabra) => { const L = llano(v); return [...EXPRES, ...(palabra === 'lugar' ? [NO_LUGAR] : [])].some(re => [...L.matchAll(re)].some(m => m[0].length > n && m.index <= i && m.index + m[0].length >= i + n)); };
  TERMINOS.lista.forEach(term => {
    const usos = [];
    [term.t, ...term.alt].forEach((forma, fi) => {
      const re = reLlano(forma);
      cada((c, f) => {
        const L = llano(f.v); let m; re.lastIndex = 0;
        while ((m = re.exec(L))) {
          const i = m.index, n = m[0].length, esc_ = f.v.slice(i, i + n), cola = esc_.slice(forma.length); let base = esc_.slice(0, forma.length);
          if (cola === 'es') base = base[0] + forma.slice(1); // acción → acciones: el plural pierde el acento
          if (fi && llano(forma) === llano(term.t) && base !== forma) continue; // forma incorrecta que solo cambia en un acento o en una mayúscula
          usos.push({ c, f, i, n, esc_, base, mala: fi > 0, forma, cola });
        }
      });
    });
    const sinCaja = s => s.toLowerCase().normalize('NFC');
    const deReglas = usos.filter(u => !u.mala && u.f.reglas && !lineaAmbientacion(u.f.v, u.i) && !empiezaFrase(u.f.v, u.i) && !enExpresion(u.f.v, u.i, u.n, llano(term.t)));
    const dosCajas = deReglas.some(u => u.base === term.t) && deReglas.some(u => u.base !== term.t);
    usos.forEach(u => {
      const o = { k: u.f.k, i: u.i, n: u.n, sub: u.esc_[0] === u.base[0] ? term.t[0] + u.esc_.slice(1) : u.esc_ };
      if (u.mala) { if (!usos.some(v => v !== u && !v.mala && v.f === u.f && v.i <= u.i && v.i + v.n >= u.i + u.n)) pon(u.c, 'aviso', `«${esc(u.esc_)}»: en tu lista es «${esc(term.t)}»`, { ...o, sub: concuerda(u.f.v, u.i, term.t) ? (/^[a-zñ]/.test(term.t) && /^[A-ZÑ]/.test(u.esc_) ? term.t[0].toUpperCase() + term.t.slice(1) : term.t) + (u.cola && !/\s|s$/.test(term.t) ? /[aeiouáéó]$/.test(term.t) ? 's' : 'es' : '') : undefined }); }
      else if (sinCaja(u.base) !== sinCaja(term.t)) pon(u.c, 'aviso', `«${esc(u.esc_)}» está escrito de otra manera en tu lista: «${esc(term.t)}»`, { ...o, sub: (u.base[0] === u.base[0].toUpperCase() ? term.t[0].toUpperCase() : term.t[0]) + term.t.slice(1) + u.cola });
      else if (dosCajas && deReglas.includes(u) && u.base !== term.t) pon(u.c, 'info', `«${esc(u.esc_)}» y «${esc(term.t)}» en el mismo escenario: unas veces con mayúscula y otras no`, o);
    });
  });
  // 2. Iconos y etiquetas
  const HAB = 'voluntad|intelecto|combate|agilidad', FICHA = { calavera: 'craneo', craneo: 'craneo', sectario: 'sectario', tablilla: 'tablilla', antiguo: 'antiguo', 'fracaso automatico': 'fracaso' };
  const FORMATO = /^(centro|\/?[cft]|[cft]=.*)$/;
  cada((c, f) => {
    const L = llano(f.v); let m;
    for (m of f.v.matchAll(/\[([^\]\n]+)\]/g)) {
      const k = m[1].toLowerCase(), o = { k: f.k, i: m.index, n: m[0].length };
      if (FORMATO.test(k) || GLYPHS[k] || SIMBOLOS_TY[k] || /^(hab|rombo):/.test(k) && HAB_TRAZO[k.replace(/^\w+:/, '')] || /^[\w:-]+$/.test(m[1]) && assetByName(k.startsWith('img:') ? m[1].slice(4) : m[1])) continue;
      const cerca = [...Object.keys(GLYPHS), ...Object.keys(SIMBOLOS_TY)].filter(g => distancia(llano(k), g) <= (g.length > 5 ? 2 : 1)).sort((a, b) => distancia(llano(k), a) - distancia(llano(k), b))[0];
      pon(c, 'grave', `No hay ningún icono «${esc(m[0])}»${cerca ? `: ¿es [${cerca}]?` : ''}`, cerca ? { ...o, sub: `[${cerca}]` } : o);
    }
    if (unirLineas(f.v).split('\n').some(l => (l.match(/\*\*/g) || []).length % 2)) pon(c, 'aviso', `Falta cerrar una negrita (**) en «${esc((FIELD_LBL[f.k] || f.k).toLowerCase())}»`, {});
    ['c', 'f', 't'].forEach(e => { const a = (f.v.match(new RegExp(`\\[${e}=`, 'g')) || []).length, z = (f.v.match(new RegExp(`\\[/${e}\\]`, 'g')) || []).length; if (a !== z) pon(c, 'aviso', `La etiqueta [${e}=…] no está cerrada con [/${e}] en «${esc((FIELD_LBL[f.k] || f.k).toLowerCase())}»`, {}); });
    if (!f.reglas) return;
    const icono = (re, que) => { for (m of L.matchAll(re)) { if (lineaAmbientacion(f.v, m.index)) continue; const i = m.index + m[0].length - m[1].length, s = que(m[1]); pon(c, 'aviso', `Falta el icono [${s}]`, { k: f.k, i, n: m[1].length, sub: `[${s}]` }); } };
    const enem = /enemigo/.test(c.kind) ? HAB.replace('|combate', '') : HAB; // «+1 de combate» de un enemigo es su valor, no la habilidad
    icono(new RegExp(`prueba de (?:habilidad de )?(${HAB})(?![${LETRA}])`, 'g'), k => k);
    icono(new RegExp(`[+-] ?\\d+ (?:de |a |a su |a tu )?(${enem})(?![${LETRA}])`, 'g'), k => k);
    icono(new RegExp(`(?<![${LETRA}\\[])(${HAB})(?= \\(\\d)`, 'g'), k => k);
    icono(/(?:^|\n)[*\s]*(accion|reaccion)(?=[*]*\s*:)/g, k => k);
    icono(/(?:simbolo|ficha|fichas) (?:de (?:la |el )?|del )?(calavera|craneo|sectario|tablilla|antiguo|fracaso automatico)(?![a-zñ])/g, k => FICHA[k]);
    for (m of L.matchAll(/\d+ [a-zñ ]{0,24}?por investigador(?![a-zñ])/g)) if (!lineaAmbientacion(f.v, m.index)) pon(c, 'info', '«por investigador» en letra: las cartas usan el icono [porinvestigador] junto a la cifra', { k: f.k, i: m.index, n: m[0].length });
  });
  // el mismo icono puede salir por dos reglas
  const clave = a => [a.c.id, a.k, a.i, a.n, a.sub].join('|'), ya = new Set();
  for (let j = av.length - 1; j >= 0; j--) if (av[j].i != null && av[j].t.startsWith('Falta el icono')) { const q = clave(av[j]); if (ya.has(q)) av.splice(j, 1); else ya.add(q); }
  // 3. Nombres: cartas que se mencionan y no existen, y nombres propios escritos de dos maneras
  const titulos = new Map(), propios = new Set();
  const sumaPal = s => String(s || '').split(/[^\p{L}\d'’-]+/u).forEach(w => { if (w) propios.add(llano(w)); });
  cards.forEach(c => { const r = resolveCard(c); ['titulo', 'titulo_b', 'subtitulo', 'subtitulo_b'].forEach(k => { const v = r.data[k]; if (v && (k !== 'subtitulo' || c.props.data[k])) titulos.set(llano(v).trim(), { v, c }); }); ['rasgos', 'rasgos_b'].forEach(k => sumaPal(r.data[k])); });
  P.nodes.filter(n => n.kind === 'coleccion').forEach(n => titulos.set(llano(n.props.nombre), { v: n.props.nombre }));
  if (P.nombre) titulos.set(llano(P.nombre), { v: P.nombre });
  TERMINOS.lista.forEach(x => { if (/\s/.test(x.t)) { if (/^[A-ZÁÉÍÓÚÑ]/.test(x.t)) titulos.set(llano(x.t), { v: x.t }); else sumaPal(x.t); } else { propios.add(llano(x.t)); [...x.alt].forEach(a => propios.add(llano(a))); } });
  const orden = [...titulos.keys()].filter(Boolean).sort((a, b) => b.length - a.length);
  const conocida = w => { const l = llano(w); return propios.has(l) || propios.has(l.replace(/s$/, '')) || propios.has(l.replace(/es$/, '')); };
  const formas = {}; // palabra sin acentos → { forma: [usos] }
  cada((c, f) => {
    if (/^(titulo|subtitulo|rasgos|tipo|subtipo|etiqueta)/.test(f.k)) return;
    const L = llano(f.v); let fin = 0, finNombre = 0;
    for (const m of f.v.matchAll(/[A-ZÁÉÍÓÚÑÜ][\p{L}\d'’-]+/gu)) {
      const i = m.index, w = m[0], etq = /\[[^\]]*$/.test(f.v.slice(0, i)); if (i < fin || etq || i && /[\p{L}\d]/u.test(f.v[i - 1])) continue;
      const inicio = empiezaFrase(f.v, i), exacto = orden.find(t => L.startsWith(t, i) && !new RegExp(`[${LETRA}]`).test(L[i + t.length] || ''));
      if (exacto) { fin = i + exacto.length; const dice = f.v.slice(i, fin), bien = titulos.get(exacto).v; if (dice !== bien && dice.toLowerCase().replace(/[‘´`']/g, '’') !== bien.toLowerCase().replace(/[‘´`']/g, '’')) pon(c, 'aviso', `«${esc(dice)}»: el título de la carta es «${esc(bien)}»`, { k: f.k, i, n: dice.length, sub: bien }); continue; }
      const pals = [...L.slice(i).matchAll(new RegExp(`[${LETRA}'-]+`, 'g'))];
      const casi = orden.find(t => { const nt = t.split(/\s+/).length, p = pals[nt - 1]; if (!p || t.length < 6 || inicio && nt < 2) return false; const tr = L.slice(i, i + p.index + p[0].length); return tr[0] === t[0] && !/[.:;\n]/.test(tr) && distancia(tr, t) <= Math.max(1, Math.floor(t.length * 0.15)); });
      if (casi && !conocida(w)) { const p = pals[casi.split(/\s+/).length - 1], n = p.index + p[0].length; fin = i + n; pon(c, 'aviso', `«${esc(f.v.slice(i, i + n))}» no existe: ¿es la carta «${esc(titulos.get(casi).v)}»?`, { k: f.k, i, n, sub: titulos.get(casi).v }); continue; }
      if (inicio) continue;
      if (w.length > 3) ((formas[llano(w).replace(/[^a-z0-9ñ]/g, '')] ||= {})[w.replace(/['‘´`]/g, '’')] ||= []).push({ c, f, i, w });
      if (i < finNombre || conocida(w) || lineaAmbientacion(f.v, i) || !f.reglas || /^[A-ZÁÉÍÓÚÑ\d-]+$/.test(w)) continue;
      // el nombre sigue mientras haya palabras con mayúscula, solas o detrás de «de», «la»…
      const mas = /^[A-ZÁÉÍÓÚÑÜ][\p{L}\d'’-]*(?:\s+(?:(?:de|del|la|las|el|los)\s+){0,2}[A-ZÁÉÍÓÚÑÜ][\p{L}\d'’-]*)*/u.exec(f.v.slice(i))[0]; finNombre = i + mas.length;
      pon(c, 'info', `«${esc(mas)}»: ninguna carta del escenario se llama así`, { k: f.k, i, n: mas.length, conocido: mas });
    }
  });
  Object.values(formas).forEach(fs => { const fm = Object.entries(fs); if (fm.length < 2) return; fm.sort((a, b) => b[1].length - a[1].length); fm.slice(1).forEach(([w, us]) => us.forEach(u => pon(u.c, 'aviso', `«${esc(u.w)}» y «${esc(fm[0][0])}»: el mismo nombre escrito de dos maneras`, { k: u.f.k, i: u.i, n: u.w.length, sub: fm[0][0] }))); });
  // nombres que se diferencian en una letra (Cthulu y Cthulhu): se propone el que más se usa y, si empatan, el más largo
  const nom = Object.entries(formas).filter(([k]) => k.length > 5 && !conocida(k)).map(([k, fs]) => ({ k, us: Object.values(fs).flat(), w: Object.entries(fs).sort((a, b) => b[1].length - a[1].length)[0][0] })).sort((a, b) => b.us.length - a.us.length || b.k.length - a.k.length);
  nom.forEach((b, j) => { const a = nom.slice(0, j).find(a => a.k[0] === b.k[0] && a.k + 's' !== b.k && b.k + 's' !== a.k && distancia(a.k, b.k) === 1); if (a) b.us.forEach(u => pon(u.c, 'aviso', `«${esc(u.w)}» y «${esc(a.w)}» se parecen mucho: ¿es el mismo nombre?`, { k: u.f.k, i: u.i, n: u.w.length, sub: a.w })); });
  // 4. Textos de ejemplo de la plantilla que se imprimirían tal cual
  T.forEach(x => { if (x.ejemplo.length) pon(x.c, 'info', x.ejemplo.map(k => esc((FIELD_LBL[k] || k).toLowerCase())).join(', '), { ejemplo: true }); });
  return av;
}
function textosHTML() {
  const av = REV.texto = enIdioma('es', revisarTextos), porCarta = [], ej = av.filter(a => a.ejemplo).map(a => ({ c: a.c, list: [['info', a.t]] }));
  allCards().forEach(c => { const list = av.map((a, j) => [a, j]).filter(([a]) => a.c === c && !a.ejemplo).sort(([a], [b]) => 'gai'.indexOf(a.g[0]) - 'gai'.indexOf(b.g[0])).map(([a, j]) => {
    const v = a.k && c.props.data[a.k];
    return [a.g, a.t + (a.i != null && v ? ` ${contexto(v, a.i, a.n)}` : '') + (a.sub ? ` <button data-corrige="${j}" title="Cambia solo este texto por «${esc(a.sub)}». Se puede deshacer con Ctrl+Z">Corregir</button>` : '') + (a.conocido ? ` <button data-conocido="${esc(a.conocido)}" title="Lo apunta en «Nombres conocidos» y no vuelve a avisar">Está bien</button>` : '')];
  }); if (list.length) porCarta.push({ c, list }); });
  const nI = av.filter(a => a.g === 'info' && !a.ejemplo).length, n = av.length - ej.length - nI;
  return `<div class="row"><button data-terminos>✎ Tu lista de términos (${TERMINOS.lista.length})</button><span class="suave">${TERMINOS.propia ? (WEB ? 'Guardada en este navegador.' : 'listas/terminos.txt') : 'Es la lista inicial del programa: revísala y guárdala.'}</span></div>` +
    (IDIOMA === 'en' ? '<p class="suave">Esta hoja revisa siempre los textos en español.</p>' : '') + (porCarta.length ? `<p><b>${n}</b> aviso(s) y <b>${nI}</b> nota(s) en ${porCarta.length} de ${allCards().length} cartas. Doble clic en una carta para abrirla.</p>${listaAvisos(porCarta)}` : `<p>✔ Los textos usan los términos de tu lista, no falta ningún icono y todas las cartas que se mencionan existen.</p>`) +
    (ej.length ? `<details class="revminis"><summary>${ej.length} carta(s) con algún texto de ejemplo de la plantilla, que se imprimiría tal cual</summary>${listaAvisos(ej)}</details>` : '');
}
function corregirTexto(a) {
  const d = a?.c.props.data; if (!d || typeof d[a.k] !== 'string' || a.i + a.n > d[a.k].length) return;
  d[a.k] = d[a.k].slice(0, a.i) + a.sub + d[a.k].slice(a.i + a.n);
  G.thumbCache.delete(a.c.id); BD.cache.clear(); invalidate(); commit(); renderMain(); renderInspector();
}
