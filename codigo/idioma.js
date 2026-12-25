// v0.34 · Escenario en dos idiomas. Una sola maquetación: cada carta guarda sus textos en inglés en props.en y todo lo demás es común.
// IDIOMA es el de los textos que se ven y se escriben en este momento. Va con el del programa (INTERFAZ, en interfaz.js) desde la v0.58;
// en el Maquetador las plantillas solo tienen textos en español y cambia solo el programa.
let IDIOMA = MAQ ? 'es' : INTERFAZ;
const IDIOMAS = { es: 'Español', en: 'Inglés' };
const TRADUCIBLES = new Set(['titulo', 'subtitulo', 'rasgos', 'texto', 'ambientacion', 'historia', 'victoria', 'tipo', 'subtipo', 'etiqueta', 'dificultad', 'craneo', 'sectario', 'tablilla', 'antiguo', 'encabezado', 'nota', 'antetitulo', 'investigadores', 'autor', 'legal', 'asociacion']);
// Los campos que añade el usuario («+ Campo») también se traducen, salvo si son una pieza
const traducible = (k, card) => TRADUCIBLES.has(sinB(k)) || !FIELD_LBL[k] && !FIELD_OPTS[k] && !AUTO_FIELDS.includes(k) && !/^(_|ficha\d)|_img(_b)?$/.test(k) && !!card && !assetByName(String(card.props.data[k] || ''));
// Textos fijos de las cartas: se traducen solos si no se escribe otra cosa
const FIJOS_EN = { 'traición': 'Treachery', 'enemigo': 'Enemy', 'lugar': 'Location', 'apoyo': 'Asset', 'evento': 'Event', 'habilidad': 'Skill', 'debilidad': 'Weakness', 'debilidad básica': 'Basic Weakness', 'plan': 'Agenda', 'acto': 'Act', 'investigador': 'Investigator', 'historia': 'Story', 'fácil / normal': 'Easy / Standard', 'difícil / experto': 'Hard / Expert' };
const CLASES_EN = { 'Guardián': 'Guardian', 'Buscador': 'Seeker', 'Rebelde': 'Rogue', 'Místico': 'Mystic', 'Superviviente': 'Survivor' };
const AVISO_EN = 'STOP! Do not read any further until the scenario ends.';
const PORTADA_EN = { 'Escenario para 1 a 4 investigadores': 'Scenario for 1 to 4 investigators', '¡Gracias por jugar!': 'Thank you for playing!', [TEMPLATES.portada_c1.data.legal]: 'Unofficial fan-made material. Arkham Horror: The Card Game and all its rights belong to Fantasy Flight Games, which has not produced or endorsed this scenario.' };
// Reglas del mazo que se escriben solas en un investigador nuevo (nuevoInv)
function mazoEN(s) {
  const m = /^\*\*Tamaño del mazo:\*\* 30\.\n\*\*Opciones de construcción del mazo:\*\* (?:cartas de (\S+) \((\[\w+\])\) de nivel 0-5, )?cartas Neutrales de nivel 0-5\.\n\*\*Requisitos de construcción del mazo\*\* \(no cuentan para el tamaño del mazo\): sus cartas propias, su debilidad y 1 debilidad básica al azar\.$/.exec(s);
  return m && `**Deck Size:** 30.\n**Deckbuilding Options:** ${m[1] ? `${CLASES_EN[m[1]] || m[1]} cards (${m[2]}) level 0-5, ` : ''}Neutral cards level 0-5.\n**Deckbuilding Requirements** (do not count toward deck size): their signature cards, their weakness, and 1 random basic weakness.`;
}
function fijoEN(k, v) {
  const b = sinB(k), s = String(v ?? '').trim();
  const fijo = PORTADA_EN[s] || MUESTRA_EN[s] || mazoEN(s); if (fijo) return fijo; // textos de muestra (muestras-en.js)
  if (b === 'victoria') { const m = /^Victoria\s+(.+)$/i.exec(s); return m ? 'Victory ' + m[1] : null; }
  if (!['tipo', 'subtipo', 'etiqueta', 'dificultad'].includes(b)) return null;
  const e = FIJOS_EN[s.toLowerCase()]; return e ? (s.length > 1 && s === s.toUpperCase() ? e.toUpperCase() : e) : null;
}
// Datos propios de la carta en el idioma que se ve: lo que no está traducido sale en español
function propiosDe(card) {
  const d = card.props.data; if (IDIOMA !== 'en' || !card.props.en) return d;
  const o = { ...d }; for (const [k, v] of Object.entries(card.props.en)) if (v !== '' && v != null) o[k] = v; return o;
}
function traduceFijos(card, d) {
  if (enIngles()) for (const k in d) if (!card.props.en?.[k]) { const e = fijoEN(k, d[k]); if (e) d[k] = e; }
  return d;
}
// Hace algo en un idioma y vuelve al que estaba
function enIdioma(i, fn) { const a = IDIOMA; IDIOMA = i; try { return fn(); } finally { IDIOMA = a; } }
function setIdioma(i) {
  if (!IDIOMAS[i] || i === INTERFAZ) return;
  if (typeof closeInPlace === 'function') closeInPlace(true); document.activeElement?.blur?.();
  setInterfaz(i); pintaIdioma();
  if (MAQ) { refresh(); barraMaq(); return status(i === 'en' ? 'Programa en inglés' : 'Programa en español'); }
  IDIOMA = i; G.thumbCache.clear(); BD.cache.clear(); invalidate();
  if (MODE === 'layout') renderLayout(); else { renderMain(); renderInspector(); }
  status(i === 'en' ? 'Programa y textos en inglés: lo que escribas ahora se guarda como traducción' : 'Programa y textos en español');
}
const pintaIdioma = () => { document.body.dataset.idioma = INTERFAZ; $('#aInicio')?.setAttribute('href', pagina('index.html')); document.querySelectorAll('#idioma [data-i]').forEach(b => b.classList.toggle('on', b.dataset.i === INTERFAZ)); };
const hayIngles = () => P.nodes.some(n => n.props.en && Object.keys(n.props.en).length) || !!P.guia && [P.guia, ...P.guia.secciones].some(o => Object.keys(o).some(k => k.endsWith('_en') && o[k] && o[k] !== AVISO_EN)); // el aviso «¡ALTO!» ya nace con su texto en inglés
// Un proyecto sin nada traducido se ve y sale entero en español, aunque el programa esté en inglés: «Treachery» sobre un texto en español no sirve
// (los textos de muestra y los de una carta recién creada no cuentan: un proyecto que se empieza en inglés sale en inglés)
const conLetras = v => /[a-záéíóúñü]{2}/i.test(String(v ?? '').replace(/\[[^\]]*\]/g, ''));
const hayEspanol = () => P.nodes.some(n => isCard(n) && Object.entries(n.props.data).some(([k, v]) => TRADUCIBLES.has(sinB(k)) && conLetras(v) && !fijoEN(k, v))) || !!P.guia && [P.guia, ...P.guia.secciones].some(o => ['titulo', 'subtitulo', 'texto'].some(k => conLetras(o[k]) && !o[k + '_en'] && !guiaFijo(o[k]) && !fijoEN(k, o[k])));
const enIngles = () => IDIOMA === 'en' && (hayIngles() || !hayEspanol());
// Huella del texto en español que se tradujo, para avisar si luego cambia
const huellaTxt = s => { let h = 5381; for (const ch of String(s ?? '')) h = (h * 33 ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
function ponEN(card, k, v) {
  const p = card.props;
  if (v === '' || v == null) { if (p.en) { delete p.en[k]; if (!Object.keys(p.en).length) delete p.en; } if (p.enDe) { delete p.enDe[k]; if (!Object.keys(p.enDe).length) delete p.enDe; } return; }
  (p.en ||= {})[k] = v; (p.enDe ||= {})[k] = huellaTxt(p.data[k]);
}
// Textos escritos en español y cómo va su traducción: [{ c, k, es, en, est: 'ok' | 'falta' | 'cambio' }]
function traducciones() {
  return enIdioma('es', () => allCards().flatMap(c => textosDe(c).out.filter(f => traducible(f.k, c) && !fijoEN(f.k, f.v) && /[a-záéíóúñü]{2}/i.test(f.v.replace(/\[[^\]]*\]/g, ''))).map(f => {
    const en = c.props.en?.[f.k] || ''; return { c, k: f.k, es: f.v, en, est: !en ? 'falta' : c.props.enDe?.[f.k] && c.props.enDe[f.k] !== huellaTxt(f.v) ? 'cambio' : 'ok' };
  })));
}
function inglesHTML() {
  const T = REV.ingles = traducciones(), malas = T.filter(t => t.est !== 'ok'), ok = T.length - malas.length, porCarta = [], corto = s => esc(s.length > 150 ? s.slice(0, 150).replace(/\s+\S*$/, '') + '…' : s);
  allCards().forEach(c => { const list = T.map((t, j) => [t, j]).filter(([t]) => t.c === c && t.est !== 'ok').map(([t, j]) => ['aviso', `${esc(FIELD_LBL[t.k] || t.k)}: ${t.est === 'falta' ? 'sin traducir' : 'has cambiado el texto en español después de traducirlo'} <small>${corto(t.es)}</small> <button data-igual="${j}" title="${t.est === 'falta' ? 'Para nombres que no cambian: en inglés sale el mismo texto' : 'La traducción que hay sirve'}">${t.est === 'falta' ? 'Igual en inglés' : 'Sigue bien'}</button>`]); if (list.length) porCarta.push({ c, list }); });
  return `<p>La maquetación es la misma en los dos idiomas. Pulsa <b>EN</b> arriba para ver y escribir los textos en inglés, o tradúcelos en Excel. «Traición», «Lugar», «Victoria 1.» y otros textos fijos se traducen solos.</p>
    <div class="row"><button data-idi="${IDIOMA === 'en' ? 'es' : 'en'}">Ver las cartas en ${IDIOMA === 'en' ? 'español' : 'inglés'}</button><button data-extrad title="Tus textos con una columna _en al lado de cada uno. Rellénala y vuelve a cargar el archivo con «Importar»">⇩ Excel para traducir</button><button data-imtrad>⇪ Importar el Excel traducido</button></div>
    ${guiaSinTraducir() ? `<p class="rv-aviso nav">⚠ La Guía tiene ${guiaSinTraducir()} texto(s) sin traducir. Pulsa EN y escríbelos en su pestaña.</p>` : ''}${T.length ? `<p><b>${ok}</b> de ${T.length} textos traducidos.${malas.length ? ' Los que faltan salen en español. Doble clic en una carta para abrirla.' : ' ✔ No falta ninguno.'}</p>${listaAvisos(porCarta)}` : '<p>Aún no has escrito textos en las cartas.</p>'}`;
}
function accionIngles(b, m, pinta) {
  if (b.dataset.idi) { m.style.display = 'none'; setIdioma(b.dataset.idi); }
  if (b.dataset.extrad != null) exportExcel(true);
  if (b.dataset.imtrad != null) importCartas();
  if (b.dataset.igual != null) { const t = REV.ingles[+b.dataset.igual]; ponEN(t.c, t.k, t.en || t.es); G.thumbCache.clear(); BD.cache.clear(); invalidate(); commit(); renderMain(); renderInspector(); pinta(); }
}
function bindIdioma() { const el = $('#idioma'); if (el && MAQ) $('#btnTheme').before(el); if (el) el.onclick = e => { const b = e.target.closest('[data-i]'); if (b) setIdioma(b.dataset.i); }; pintaIdioma(); }
