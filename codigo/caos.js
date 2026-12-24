// v0.65 · «☠ Bolsa»: probabilidad exacta de superar cada prueba del escenario con su bolsa del caos.
// P.caos = { bolsas: [{ nombre, lado: 'a' | 'b', f: { ficha: cuántas } }] (solo si se han tocado), val: { a: { craneo: { v, otra } }, b }, arcano, hab, extra, inv }
const CAOS_NUM = [1, 0, -1, -2, -3, -4, -5, -6, -7, -8], CAOS_SIM = ['craneo', 'sectario', 'tablilla', 'antiguo'], CAOS_OTRAS = ['arcano', 'fracaso', 'bendicion', 'maldicion'];
const CAOS_HAB = ['voluntad', 'intelecto', 'combate', 'agilidad'], CAOS_DEF = { arcano: 1, extra: 0, inv: 2, hab: { voluntad: 3, intelecto: 3, combate: 3, agilidad: 3 } };
const signo = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
// Las cuatro del reglamento (La Noche de la Fanática)
const CAOS_OFICIALES = [['Fácil', 'a', [2, 3, 3, 2]], ['Normal', 'a', [1, 2, 3, 2, 1, 1]], ['Difícil', 'b', [0, 3, 2, 2, 2, 1, 1]], ['Experto', 'b', [0, 1, 2, 2, 2, 2, 1, 1, 0, 1]]]
  .map(([nombre, lado, n]) => ({ nombre, lado, f: { ...Object.fromEntries(n.map((x, i) => [CAOS_NUM[i], x]).filter(x => x[1])), craneo: 2, sectario: 1, tablilla: 1, arcano: 1, fracaso: 1 } }));
// Bolsas escritas en la Guía: «**Fácil / Normal:** +1, 0, 0, –1, [craneo], [fracaso].»
function caosDeGuia() {
  const out = [];
  (P.guia?.secciones || []).forEach(s => String(s.texto || '').split('\n').forEach(l => {
    const m = /^([^:]{3,40}):\s*(.+)$/.exec(l.replace(/\*/g, '').replace(/^\s*--\s+/, '').trim()); if (!m) return;
    const f = {}, xs = m[2].replace(/\.\s*$/, '').split(/\s*,\s*/); if (xs.length < 6) return;
    for (const x of xs) { const t = x.trim(), n = /^([+\-–−]?)\s*(\d)$/.exec(t), g = /^\[(\w+)\]$/.exec(t), k = n ? (/[-–−]/.test(n[1]) ? -n[2] : +n[2]) || 0 : g?.[1].toLowerCase(); if (!(n ? CAOS_NUM.includes(k) : [...CAOS_SIM, ...CAOS_OTRAS].includes(k))) return; f[k] = (f[k] || 0) + 1; }
    out.push({ nombre: m[1].trim(), lado: /dif[ií]cil|experto/i.test(m[1]) ? 'b' : 'a', f });
  }));
  return out;
}
const caosPartida = () => { const g = caosDeGuia(); return g.length ? g : clone(CAOS_OFICIALES); };
const caosBolsas = () => P.caos?.bolsas || caosPartida();
const caosAj = k => k === 'hab' ? { ...CAOS_DEF.hab, ...P.caos?.hab } : P.caos?.[k] ?? CAOS_DEF[k];
// Lo que hace un símbolo según la Referencia: { v, otra, x: no es una cifra fija, txt }. Lo escrito a mano en esta ventana manda.
function caosValor(sim, lado) {
  if (sim === 'arcano') return { v: caosAj('arcano') }; if (sim === 'bendicion') return { v: 2, otra: true }; if (sim === 'maldicion') return { v: -2, otra: true };
  const r = referencias()[0], txt = r ? enIdioma('es', () => String(resolveCard(r).data[sim + (lado === 'b' ? '_b' : '')] || '')) : '', plano = txt.replace(/\*/g, '').trim();
  const m = /^([+\-–−]?)\s*(\d+|X)/i.exec(plano), x = !m || /x/i.test(m[2]);
  return { v: x ? m ? -2 : 0 : (/[-–−]/.test(m[1]) ? -m[2] : +m[2]) || 0, otra: /(?:revela|saca|roba)[a-záéíóú]* otra/i.test(plano), x, txt: plano, ...P.caos?.val?.[lado]?.[sim] };
}
// Probabilidad de superar una prueba. Las fichas con «saca otra» se suman y se sigue sacando, sin devolverlas a la bolsa
function caosProb(bolsa, valor, dif, vals) {
  const fijas = [], otras = []; let fallos = 0;
  Object.entries(bolsa.f).forEach(([k, n]) => {
    if (!(n > 0)) return; if (k === 'fracaso') { fallos += n; return; }
    const s = isNaN(k) ? vals?.[k] || caosValor(k, bolsa.lado) : { v: +k }; (s.otra ? otras : fijas).push([s.v, n]);
  });
  const nf = fijas.reduce((s, x) => s + x[1], 0), memo = new Map();
  const p = (q, suma) => { // q = cuántas quedan de cada una de las que hacen sacar otra
    const tot = nf + fallos + q.reduce((a, b) => a + b, 0), clave = q.join() + '|' + suma; if (memo.has(clave)) return memo.get(clave);
    let r = tot ? 0 : Math.max(0, valor + suma) >= dif ? 1 : 0; // bolsa vacía: vale lo que llevabas
    if (tot) { fijas.forEach(([v, n]) => { if (Math.max(0, valor + suma + v) >= dif) r += n / tot; }); q.forEach((n, i) => { if (n) r += n / tot * p(q.map((x, j) => j === i ? x - 1 : x), suma + otras[i][0]); }); }
    memo.set(clave, r); return r;
  };
  return p(otras.map(x => x[1]), 0);
}
// Todas las pruebas: las escritas en los textos, combatir y evitar Enemigos, e investigar Lugares
function caosPruebas(alcance, inv) {
  const out = [], pon = (c, que, hab, dif) => { if (dif != null && !out.some(x => x.c === c && x.que === que && x.hab === hab && x.dif === dif)) out.push({ c, que, hab, dif }); };
  alcanceCards(alcance).filter(c => !c.guia).forEach(c => {
    const d = resolveCard(c).data;
    if (/^enemigo|^debilidad_enemigo/.test(c.kind)) { pon(c, 'Combatir', 'combate', valorNum(d.combate, inv)); pon(c, 'Evitar', 'agilidad', valorNum(d.evitar, inv)); }
    if (c.kind === 'lugar') pon(c, 'Investigar', 'intelecto', valorNum(d.velo, inv));
    enIdioma('es', () => pruebasDe(c)).forEach(p => pon(c, 'Texto', p.hab, p.dif));
  });
  return out;
}

const CA = { bolsa: 0, alcance: '', orden: 'prob' };
function abrirCaos() {
  const m = modal('Bolsa del caos', '<div class="caos"></div>'), d = m.querySelector('.caos'); m.querySelector('.mbox').classList.add('plancha');
  const pinta = () => { const y = d.querySelector('.cpruebas')?.scrollTop || 0, s = m.querySelector('.mbox').scrollTop; d.innerHTML = caosHTML(); d.querySelector('.cpruebas').scrollTop = y; m.querySelector('.mbox').scrollTop = s; };
  const cambia = fn => { fn(P.caos ||= {}); commit(); pinta(); };
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const t = b.dataset;
    if (t.bolsa) { CA.bolsa = +t.bolsa; pinta(); }
    if (t.mas) cambia(C => { C.bolsas ||= clone(caosBolsas()); const f = C.bolsas[CA.bolsa].f, n = Math.max(0, (f[t.ficha] || 0) + +t.mas); if (n) f[t.ficha] = n; else delete f[t.ficha]; });
    if (t.partida != null) cambia(C => { delete C.bolsas; });
    if (t.ref != null) cambia(C => { delete C.val; });
    if (t.carta) { m.style.display = 'none'; openCardEditor(t.carta); }
  };
  d.onchange = e => {
    const t = e.target, k = t.dataset, n = Math.max(-20, Math.min(20, Math.round(+t.value) || 0));
    if (k.alc != null) { CA.alcance = t.value; pinta(); }
    if (k.orden != null) { CA.orden = t.value; pinta(); }
    if (k.inv != null) cambia(C => { C.inv = +t.value; });
    if (k.hab) cambia(C => { C.hab = { ...C.hab, [k.hab]: Math.max(0, n) }; });
    if (k.extra != null) cambia(C => { C.extra = n; });
    if (k.arcano != null) cambia(C => { C.arcano = n; });
    if (k.val || k.otra) { const lado = caosBolsas()[CA.bolsa].lado, s = k.val || k.otra; cambia(C => { const L = (C.val ||= {})[lado] ||= {}; L[s] = { ...L[s], ...(k.val ? { v: n } : { otra: t.checked }) }; }); }
  };
  pinta();
}
function caosHTML() {
  const B = caosBolsas(); if (!B[CA.bolsa]) CA.bolsa = 0; if (CA.alcance && CA.alcance !== 'esc' && !gnode(CA.alcance)) CA.alcance = '';
  const b = B[CA.bolsa], hab = caosAj('hab'), extra = caosAj('extra'), inv = caosAj('inv'), total = Object.values(b.f).reduce((s, n) => s + n, 0), glifo = k => `<span class="ahi">${GLYPHS[k]}</span>`;
  const V = Object.fromEntries(['a', 'b'].map(l => [l, Object.fromEntries([...CAOS_SIM, 'arcano', 'bendicion', 'maldicion'].map(s => [s, caosValor(s, l)]))]));
  const memo = new Map(), prob = (x, val, dif) => { const k = B.indexOf(x) + '|' + val + '|' + dif; if (!memo.has(k)) memo.set(k, caosProb(x, val, dif, V[x.lado])); return memo.get(k); };
  const celda = p => `<td class="cprob"><i style="width:${p * 100}%"></i><span>${Math.round(p * 100)} %</span></td>`;
  const ficha = k => { const n = b.f[k] || 0; return `<div class="cficha ${n ? '' : 'cero'}" title="${esc(isNaN(k) ? GLYPH_LBL[k] || k : signo(+k))}"><button data-ficha="${k}" data-mas="-1" aria-label="Quitar una">−</button><b>${isNaN(k) ? glifo(k) : signo(+k)}</b><span>×${n}</span><button data-ficha="${k}" data-mas="1" aria-label="Añadir una">+</button></div>`; };
  const pruebas = caosPruebas(CA.alcance, inv).map(p => ({ ...p, val: hab[p.hab] + extra })).map(p => ({ ...p, p: prob(b, p.val, p.dif) }));
  if (CA.orden === 'prob') pruebas.sort((x, y) => x.p - y.p); if (CA.orden === 'hab') pruebas.sort((x, y) => CAOS_HAB.indexOf(x.hab) - CAOS_HAB.indexOf(y.hab) || y.dif - x.dif);
  const cab = B.map(x => `<th>${esc(x.nombre)}</th>`).join(''), num = (at, v) => `<input type="number" ${at} value="${v}">`, guia = caosDeGuia().length;
  return `<div><div class="row">${B.map((x, i) => `<button data-bolsa="${i}" class="${i === CA.bolsa ? 'on' : ''}">${esc(x.nombre)}</button>`).join('')}</div>
    <p class="suave">${P.caos?.bolsas ? 'Bolsa cambiada aquí. La Guía no se toca.' : guia ? 'Es la bolsa escrita en tu Guía.' : 'Es la bolsa del reglamento: tu Guía no lleva ninguna.'} ${total} fichas.</p>
    <div class="cfichas">${[...CAOS_NUM, ...CAOS_SIM, ...CAOS_OTRAS].map(ficha).join('')}</div>
    ${P.caos?.bolsas ? `<div class="row" style="margin-top:6px"><button data-partida>${guia ? '↺ Volver a la de la Guía' : '↺ Volver a la del reglamento'}</button></div>` : ''}
    <h4>Cuánto vale cada símbolo</h4>
    ${CAOS_SIM.map(s => { const v = V[b.lado][s]; return `<div class="cval">${glifo(s)}${num(`data-val="${s}"`, v.v)}<span><label><input type="checkbox" data-otra="${s}" ${v.otra ? 'checked' : ''}> saca otra</label>${v.x ? '<small> · ⚠ No es fijo: pon tu cálculo</small>' : ''}<br><small translate="no">${esc((v.txt || '').slice(0, 90))}</small></span></div>`; }).join('')}
    <div class="cval">${glifo('arcano')}${num('data-arcano', caosAj('arcano'))}<small>Depende del investigador</small></div>
    <p class="suave">Salen de la Referencia, del lado de esta dificultad. ${P.caos?.val ? '<button data-ref>↺ Volver a la Referencia</button>' : ''}</p></div>
    <div><h4>Investigador</h4><div class="chab">${CAOS_HAB.map(h => `<label title="${esc(GLYPH_LBL[h] || h)}">${glifo(h)} ${num(`data-hab="${h}" min="0"`, hab[h])}</label>`).join('')}<label title="Iconos y cartas que se suman a cada prueba">Suma ${num('data-extra', extra)}</label><label>Investigadores <select data-inv>${[1, 2, 3, 4].map(n => `<option ${n === inv ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <h4>Pruebas del escenario</h4><div class="row">${alcanceSelect(CA.alcance)}<select data-orden title="Orden de la lista">${[['prob', 'Las más difíciles primero'], ['hab', 'Por habilidad'], ['carta', 'Por número de carta']].map(([k, t]) => `<option value="${k}" ${k === CA.orden ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="suave">${pruebas.length} pruebas</span></div>
    <div class="cpruebas">${pruebas.length ? `<table><tr><th>Carta</th><th>Prueba de habilidad</th><th>Dificultad</th>${cab}</tr>${pruebas.map(p => `<tr><td><button data-carta="${p.c.id}" title="Abrir la carta" translate="no">${esc(cardTitle(p.c))}</button></td><td>${glifo(p.hab)} <span>${p.que}</span></td><td>${p.dif}</td>${B.map(x => celda(prob(x, p.val, p.dif))).join('')}</tr>`).join('')}</table>` : '<p class="suave">No hay pruebas aquí. Se leen las escritas como [voluntad] (3), el combate y evitar de los Enemigos y el velo de los Lugares.</p>'}</div>
    <h4>Según lo que superes la dificultad</h4><table><tr><th>Tu valor menos la dificultad</th>${cab}</tr>${[-2, -1, 0, 1, 2, 3, 4, 5].map(k => `<tr><td>${signo(k)}</td>${B.map(x => celda(prob(x, 20 + k, 20))).join('')}</tr>`).join('')}</table>
    <p class="suave">Cálculo exacto, no una simulación. Cuenta el número de la ficha; los efectos de «Si fallas…» no entran.</p></div>`;
}
const bindCaos = () => { $('#btnCaos').onclick = abrirCaos; };
