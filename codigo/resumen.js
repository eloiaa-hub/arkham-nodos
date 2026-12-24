// v0.32 · «📊 Resumen»: cuántas cartas hay de cada tipo y las medias de sus valores, para ver si el escenario está equilibrado.
// Todo cuenta las copias. Los valores con [porinvestigador] se multiplican por el número de investigadores elegido.
const RES = { alcance: '', inv: 2 };
const nota1 = (v, d = 1) => v == null ? '—' : String(+v.toFixed(d)).replace('.', ',');
// '3' → 3 · '2[porinvestigador]' → 2 × investigadores · 'X', '-' o vacío → null
function valorNum(v, inv = 1) { const m = /^\s*(\d+)\s*(\[porinvestigador\])?/i.exec(String(v ?? '')); return m ? +m[1] * (m[2] ? inv : 1) : null; }
function medidas(cards, campo, inv) {
  const vs = []; let sin = 0;
  cards.forEach(c => { const v = valorNum(resolveCard(c).data[campo], inv), n = copiasDe(c); if (v == null) sin += n; else for (let i = 0; i < n; i++) vs.push(v); });
  return { media: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null, min: vs.length ? Math.min(...vs) : null, max: vs.length ? Math.max(...vs) : null, total: vs.reduce((a, b) => a + b, 0), n: vs.length, sin };
}
const cuantas = cs => cs.reduce((s, c) => s + copiasDe(c), 0);
// Pruebas de habilidad de un texto: «[voluntad] (3)»
function pruebasDe(c) {
  const out = []; textosDe(c).out.filter(f => f.reglas).forEach(f => { for (const m of f.v.matchAll(/\[(?:rombo:)?(voluntad|intelecto|combate|agilidad)\](?:\*\*|\[\/[cft]\])*\s*\((\d+|X)\)/gi)) out.push({ hab: m[1].toLowerCase(), dif: /^\d/.test(m[2]) ? +m[2] : null }); });
  return out;
}
function resumenDatos(alcance, inv) {
  const cards = alcanceCards(alcance).filter(c => !sinNumero(c)), de = (...ks) => cards.filter(c => ks.includes(c.kind));
  const tipos = Object.keys(CARD_TYPES).map(k => ({ k, cs: de(k) })).filter(t => t.cs.length).map(t => ({ k: t.k, distintas: t.cs.length, total: cuantas(t.cs) }));
  const enem = de('enemigo', 'enemigo_unico'), lug = de('lugar'), trai = de('traicion'), planes = de('plan'), actos = de('acto'), enc = [...enem, ...trai];
  const pruebas = {}; enc.forEach(c => pruebasDe(c).forEach(p => { const x = pruebas[p.hab] ||= { n: 0, difs: [] }, k = copiasDe(c); x.n += k; if (p.dif != null) for (let i = 0; i < k; i++) x.difs.push(p.dif); }));
  const conEjemplo = cards.filter(c => (enem.includes(c) ? ['combate', 'vida', 'evitar'] : lug.includes(c) ? ['velo', 'pistas'] : []).some(k => k in resolveCard(c).data && !(c.props.data[k] ?? '')));
  return { cards, tipos, enem, lug, trai, planes, actos, enc, pruebas, conEjemplo,
    enemigos: ['combate', 'vida', 'evitar', 'herida', 'horror'].map(k => [k, medidas(enem, k, inv)]), lugares: ['velo', 'pistas'].map(k => [k, medidas(lug, k, inv)]),
    pistas: medidas(lug, 'pistas', inv).total, avance: medidas(actos, 'umbral', inv), perdicion: medidas(planes, 'perdicion', inv) };
}
function abrirResumen() {
  const m = modal('Resumen del escenario', '<div id="resucuerpo"></div>'); m.querySelector('.mbox').classList.add('ancha');
  const d = m.querySelector('#resucuerpo'), pinta = () => { d.innerHTML = resumenHTML(); };
  d.onchange = e => { if (e.target.dataset.alc != null) RES.alcance = e.target.value; if (e.target.dataset.inv != null) RES.inv = +e.target.value; pinta(); };
  pinta();
}
function resumenHTML() {
  if (RES.alcance && RES.alcance !== 'esc' && !gnode(RES.alcance)) RES.alcance = '';
  const R = resumenDatos(RES.alcance, RES.inv), tot = cuantas(R.cards), nEnc = cuantas(R.enc), pct = n => nEnc ? ` (${Math.round(n / nEnc * 100)} %)` : '';
  const NOM = { combate: 'Combate', vida: 'Vida', evitar: 'Evitar', herida: 'Daño', horror: 'Horror', velo: 'Velo', pistas: 'Pistas' };
  const tabla = (cab, filas) => `<table><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr>${filas.join('')}</table>`;
  const fila = (cs, cls = '') => `<tr class="${cls}">${cs.map(c => `<td>${c}</td>`).join('')}</tr>`;
  const val = ms => tabla(['', 'Media', 'Mín.', 'Máx.', 'Total'], ms.map(([k, x]) => fila([NOM[k] + (x.sin ? ` <small class="suave">(${x.sin} sin cifra)</small>` : ''), nota1(x.media), nota1(x.min), nota1(x.max), x.total])));
  const avisos = [];
  if (R.actos.length && R.lug.length && R.avance.n && R.pistas < R.avance.total) avisos.push(['aviso', `En los lugares hay ${R.pistas} pistas y los Actos piden ${R.avance.total}, con ${RES.inv} investigador${RES.inv > 1 ? 'es' : ''}. Comprueba que haya otra forma de conseguirlas.`]);
  const hs = Object.entries(R.pruebas), nP = hs.reduce((s, [, x]) => s + x.n, 0), top = hs.sort((a, b) => b[1].n - a[1].n)[0];
  if (nP >= 4 && top[1].n / nP > 0.6) avisos.push(['info', `El ${Math.round(top[1].n / nP * 100)} % de las pruebas del mazo de Encuentros son de ${esc(GLYPH_LBL[top[0]] || top[0])}.`]);
  if (R.conEjemplo.length) avisos.push(['info', `${R.conEjemplo.length} carta(s) tienen alguna cifra de ejemplo de la plantilla, y aquí cuentan como si fueran suyas: ${R.conEjemplo.slice(0, 6).map(c => esc(cardTitle(c))).join(', ')}${R.conEjemplo.length > 6 ? '…' : ''}.`]);
  return `<div class="row revctl">${alcanceSelect(RES.alcance)}<label>Investigadores <select data-inv title="Multiplica los valores con [porinvestigador]">${[1, 2, 3, 4].map(n => `<option ${n === RES.inv ? 'selected' : ''}>${n}</option>`).join('')}</select></label><span class="suave">Todo cuenta las copias.</span></div>
    ${avisos.map(([g, t]) => `<div class="nav rv-${g}">${REV_ICO[g]} ${t}</div>`).join('')}
    <div class="resu">
    <section><h3>Cartas</h3>${R.tipos.length ? tabla(['Tipo', 'Distintas', 'Con copias'], [...R.tipos.map(t => fila([`<i class="dot" style="background:${KINDS[t.k].color}"></i>${esc(KINDS[t.k].label)}`, t.distintas, t.total])), fila(['Total', R.cards.length, tot], 'tot')]) : '<p class="suave">No hay cartas.</p>'}</section>
    ${nEnc ? `<section><h3>Mazo de Encuentros</h3>${tabla(['', 'Cartas'], [fila(['Enemigos', cuantas(R.enem) + pct(cuantas(R.enem))]), fila(['Traiciones', cuantas(R.trai) + pct(cuantas(R.trai))]), fila(['Total', nEnc], 'tot')])}<p class="suave">Cuenta todos los Enemigos y Traiciones, también los que se ponen aparte al preparar.</p></section>` : ''}
    ${R.enem.length ? `<section><h3>Enemigos</h3>${val(R.enemigos)}</section>` : ''}
    ${R.lug.length ? `<section><h3>Lugares</h3>${val(R.lugares)}</section>` : ''}
    ${nP ? `<section><h3>Pruebas de habilidad en Encuentros</h3>${tabla(['', 'Pruebas', 'Dificultad media'], hs.map(([h, x]) => fila([`<span class="ahi" style="font-family:AHIcons">${GLYPHS[h]}</span> ${h[0].toUpperCase() + h.slice(1)}`, x.n, nota1(x.difs.length ? x.difs.reduce((a, b) => a + b, 0) / x.difs.length : null)])))}<p class="suave">Las que están escritas como [voluntad] (3).</p></section>` : ''}
    ${R.planes.length || R.actos.length ? `<section><h3>Ritmo</h3>${tabla(['', 'Total'], [R.planes.length ? fila(['Perdición de todos los Planes', R.perdicion.n ? R.perdicion.total : '—']) : '', R.actos.length ? fila(['Pistas que piden los Actos', R.avance.n ? R.avance.total : '—']) : '', R.lug.length ? fila(['Pistas en los Lugares', R.pistas]) : ''])}${R.perdicion.n ? `<p class="suave">Sin perdición extra, la partida dura como mucho ${R.perdicion.total} rondas.</p>` : ''}</section>` : ''}
    </div>`;
}
