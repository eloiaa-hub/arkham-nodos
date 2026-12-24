// v0.50 · Exportar en CMYK: qué cartas, tinta máxima y «solo lo que ha cambiado» desde una exportación anterior.
// P.exportes = últimas exportaciones: { f: fecha, i: idioma, n: cartas, q: qué, d: carpeta, aj: ajustes, c: { 'id-copia': 'contenido.número.imágenes' }, t: { id: título } }
// Cada una guarda el estado de todas las cartas ya exportadas hasta entonces, no solo el de las de esa vez.
const EXPORTES_MAX = 6;

// ---------- Huellas ----------
// La fecha y el tamaño del archivo de una pieza (iniciar.py) o la imagen incluida en el proyecto
function firmaPieza(nombre) {
  if (!nombre) return '';
  const lib = P.library[nombre]; return nombre + ':' + (lib ? huellaTxt(lib.src) : regInfo(nombre)?.firma || '');
}
function piezasDeTexto(t) {
  return [...t.matchAll(/\[(?:(img|col):)?([^\]=]+)\]/gi)].map(m => m[1]?.toLowerCase() === 'col' ? iconoDeColeccion(m[2].trim()) : m[2].trim()).filter(n => n && assetByName(n));
}
// No se comparan las cartas ya dibujadas: cada navegador las dibuja un poco distintas
function huellaCarta(c, ci, firmas) {
  const r = resolveCard(c, ci), S = sizeOf(r), caras = [], piezas = new Set();
  r.faces.forEach((f, i) => {
    const d = faceDataOf(r, i), sin = { ...d, numero: d.numero ? '#' : '', posicion: d.posicion ? '#' : '' };
    caras.push(f.nodes.filter(n => n.visible).map(n => {
      const { id, name, locked, ...x } = n;
      if (n.type === 'image' || n.type === 'icon' && !n.glyph) piezas.add(fill(n.src, d));
      if (n.type === 'text') piezasDeTexto(fill(n.text, d)).forEach(p => piezas.add(p));
      return fill(JSON.stringify(Object.entries(x).sort((a, b) => a[0] < b[0] ? -1 : 1)), sin);
    }));
  });
  const firma = n => { if (!firmas.has(n)) firmas.set(n, firmaPieza(n)); return firmas.get(n); };
  return [huellaTxt(JSON.stringify([S.w, S.h, S.bleed || 0, caras])), huellaTxt([r.data.numero, r.data.posicion].join('|')), huellaTxt([...piezas].filter(Boolean).sort().map(firma).join('|'))].join('.');
}
function huellasCartas(lista) { const firmas = new Map(); return Object.fromEntries(lista.map(([c, ci]) => [`${c.id}-${ci}`, huellaCarta(c, ci, firmas)])); }
// Lo que afecta a todas las cartas a la vez
const ajustesExporte = () => { const A = ajustesControl(); return huellaTxt(JSON.stringify([A.bajar ? A.tinta : 0, $('#scale').value, FUENTES_OF.map(o => [o.familia, !!o.usa_oficial])])); };

const EXP_QUE = { nueva: 'nueva', contenido: 'texto o diseño', imagen: 'imagen', numero: 'solo el número' };
function cambiosDesde(rec, lista) { // → [[carta, copia, qué ha cambiado]]
  const ahora = huellasCartas(lista);
  return lista.map(([c, ci]) => {
    const a = (rec.c[`${c.id}-${ci}`] || '').split('.'), b = ahora[`${c.id}-${ci}`].split('.');
    return [c, ci, !a[0] ? 'nueva' : a[0] !== b[0] ? 'contenido' : a[2] !== b[2] ? 'imagen' : a[1] !== b[1] ? 'numero' : ''];
  }).filter(x => x[2]);
}
const exportesDe = i => (P.exportes || []).filter(e => e.i === i).reverse(); // la más reciente primero
function sobranDesde(rec) { // cartas que se exportaron y ya no están: { título: copias }
  const hay = new Set(copyList(allCards()).map(([c, i]) => `${c.id}-${i}`)), r = {};
  Object.keys(rec.c).filter(k => !hay.has(k)).forEach(k => { const id = k.replace(/-\d+$/, ''), t = gnode(id) ? cardTitle(gnode(id)) : rec.t?.[id] || id; r[t] = (r[t] || 0) + 1; });
  return r;
}
// base = la exportación con la que se comparó; así, lo que se dejó sin exportar sigue saliendo como cambiado
function apuntaExporte({ i, lista, alc, carpeta, base, huellas, guia }) {
  const hay = new Set(copyList(allCards()).map(([c, n]) => `${c.id}-${n}`)), c = Object.fromEntries(Object.entries({ ...(base || exportesDe(i)[0])?.c, ...huellas }).filter(([k]) => hay.has(k)));
  const col = alc && alc !== 'esc' && gnode(alc);
  P.exportes = [...(P.exportes || []), { f: Date.now(), i, n: lista.length, q: col ? col.props.nombre || 'Colección' : alc === 'esc' ? 'Solo escenario' : '', d: carpeta, aj: ajustesExporte(), g: guia || (base || exportesDe(i)[0])?.g, c, t: Object.fromEntries(allCards().map(x => [x.id, cardTitle(x)])) }].slice(-EXPORTES_MAX);
  lastSnap = snapshot(); save(); // no es un paso de Deshacer
}
const fechaExporte = f => new Date(f).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// ---------- Ventana ----------
function exportCMYK(alc) {
  if (!allCards().length) return modal('Exportar en CMYK', '<p>Aún no hay cartas.</p>');
  const fija = typeof alc === 'string', bi = hayIngles(), A = ajustesControl(), hayCol = P.nodes.some(n => n.kind === 'coleccion');
  const m = modal(fija && gnode(alc) ? `Exportar en CMYK «${gnode(alc).props.nombre || 'Colección'}»` : 'Exportar en CMYK', `<div class="expo">
    ${!fija && hayCol || bi ? `<div class="row">${fija || !hayCol ? '' : alcanceSelect('')}${bi ? `<select data-idi title="Idioma de los textos"><option value="es">En español</option><option value="en" ${IDIOMA === 'en' ? 'selected' : ''}>En inglés</option><option value="es,en">En los dos (dos carpetas)</option></select>` : ''}</div>` : ''}
    ${bi ? '<p class="suave" data-faltan></p>' : ''}
    <label class="prop"><input type="checkbox" data-bajar ${A.bajar ? 'checked' : ''}><span><b>Bajar la tinta a <input type="number" data-tinta min="200" max="400" step="10" value="${A.tinta}"> % como máximo</b><small>Pregunta el límite a tu imprenta: muchas piden entre 280 y 330 %. Solo cambia los archivos exportados; tus imágenes no se tocan.</small></span></label>
    <label class="prop" data-lsolo><input type="checkbox" data-solo><span><b>Exportar solo lo que ha cambiado</b><small data-desde></small></span></label>
    ${hayGuiaCarta() && (!fija || alc === 'esc') ? '<label class="prop" data-lguia><input type="checkbox" data-guia><span><b>La guía en tamaño carta, delante</b><small></small></span></label>' : ''}
    ${WEB ? '<label class="prop"><input type="checkbox" data-tts><span><b>Añadir el escenario para Tabletop Simulator</b><small>El exportador lo deja listo en el juego, si lo tienes instalado.</small></span></label>' : ''}
    <div data-lista></div>
    <div class="row"><button class="primary" data-go></button></div></div>`);
  if (bi) { const n = traducciones().filter(t => t.est !== 'ok').length; if (n) m.querySelector('[data-faltan]').textContent = `Hay ${n} texto(s) sin traducir o con el español cambiado: los que faltan saldrían en español. Míralos en ⚠ Revisar → Inglés.`; }
  const q = s => m.querySelector(s), idis = () => (q('[data-idi]')?.value || 'es').split(','), sel = () => fija ? alc : q('[data-alc]')?.value || '';
  const E = { num: true, base: {}, guia: null, hg: {} }; // base: exportación elegida por idioma
  const baseDe = i => exportesDe(i).find(e => e.f === E.base[i]) || exportesDe(i)[0];
  const listaDe = i => { // copias que se exportan en ese idioma
    const todas = copyList(alcanceCards(sel())), b = baseDe(i); if (!q('[data-solo]').checked || !b) return todas;
    return enIdiomaLimpio(i, () => cambiosDesde(b, todas)).filter(x => E.num || x[2] !== 'numero');
  };
  const pinta = () => {
    const is = idis(), hay = is.every(i => baseDe(i)), solo = q('[data-solo]');
    solo.disabled = !hay; if (!hay) solo.checked = false; q('[data-lsolo]').classList.toggle('apagada', !hay);
    q('[data-desde]').innerHTML = !hay ? 'Disponible después de la primera exportación con esta versión.' : is.length > 1 ? 'Se compara con la última exportación en cada idioma.' : `Desde la del <select data-base>${exportesDe(is[0]).map(e => `<option value="${e.f}" ${e === baseDe(is[0]) ? 'selected' : ''}>${esc(fechaExporte(e.f))} (${e.q ? esc(e.q) + ', ' : ''}${e.n} carta${e.n === 1 ? '' : 's'})</option>`).join('')}</select>`;
    let n = 0, html = ''; const cg = q('[data-guia]');
    if (cg) { // de serie: si la guía está en tamaño carta y, con «solo lo que ha cambiado», si ha cambiado
      const hg = i => E.hg[i] ||= enIdiomaLimpio(i, huellaGuia), igual = solo.checked && is.every(i => baseDe(i)?.g === hg(i)), todo = !sel() || sel() === 'esc', cs = todo ? guiaCartas() : [];
      q('[data-lguia]').style.display = todo ? '' : 'none'; cg.checked = todo && (E.guia ?? (guiaEsCarta() && !igual));
      q('[data-lguia] small').textContent = `${cs.length} carta${cs.length === 1 ? '' : 's'}: ${[laPortada() ? 'portada' : '', 'guía', conContra(laPortada()) ? 'contraportada' : ''].filter(Boolean).join(', ')}. Sin número, antes de las cartas del escenario.${igual ? ' No ha cambiado desde esa exportación.' : ''}`; E.ng = cg.checked ? cs.length : 0;
    }
    for (const i of is) {
      const L = listaDe(i).filter(([c]) => !E.ng || c !== laPortada()); n += L.length; if (!solo.checked) continue;
      const b = baseDe(i), todos = enIdiomaLimpio(i, () => cambiosDesde(b, copyList(alcanceCards(sel())))), porCarta = new Map(), nb = numbering();
      todos.forEach(([c, ci, k]) => { if (!porCarta.has(c)) porCarta.set(c, { n: 0, k: new Set() }); const x = porCarta.get(c); x.n++; x.k.add(k); });
      const num = todos.filter(x => x[2] === 'numero').length, sob = Object.entries(sobranDesde(b));
      html += (is.length > 1 ? `<h4>${IDIOMAS[i]}</h4>` : '') + (b.aj !== ajustesExporte() ? '<p class="rv-aviso nav">⚠ Aquella vez se exportó con otra tinta, resolución o fuentes. Las cartas nuevas pueden notarse algo distintas de las que ya tienes.</p>' : '') +
        (todos.length ? `<ul class="expolista">${[...porCarta].map(([c, x]) => `<li class="${!E.num && x.k.size === 1 && x.k.has('numero') ? 'fuera' : ''}"><i class="dot" style="background:${KINDS[c.kind].color}"></i>nº ${esc((nb[c.id] || {}).rango || '—')} · <b>${esc(cardTitle(c))}</b>${x.n > 1 ? ` <small>${x.n} copias</small>` : ''} <span class="suave">${[...x.k].map(k => EXP_QUE[k]).join(', ')}</span></li>`).join('')}</ul>` : '<p>✔ No ha cambiado ninguna carta desde esa exportación.</p>') +
        (num ? `<label><input type="checkbox" data-num ${E.num ? 'checked' : ''}> Incluir las ${num} que solo cambian de número</label>` : '') +
        (sob.length ? `<p class="suave">Ya no están en el proyecto, retira las que tengas impresas: ${sob.map(([t, k]) => esc(t) + (k > 1 ? ` (${k} copias)` : '')).join(', ')}.</p>` : '');
    }
    q('[data-lista]').innerHTML = html;
    const g = (E.ng || 0) * is.length; q('[data-go]').textContent = `⇩ Exportar ${n} carta${n === 1 ? '' : 's'}${g ? ` y ${g} de la guía` : ''}`; q('[data-go]').disabled = !n && !g;
  };
  q('.expo').onchange = e => {
    const t = e.target, d = t.dataset;
    if (d.base != null) E.base[idis()[0]] = +t.value;
    if (d.num != null) E.num = t.checked;
    if (d.guia != null) E.guia = t.checked;
    if (d.bajar != null || d.tinta != null) { const v = Math.round(+q('[data-tinta]').value) || 0, tinta = v >= 200 && v <= 400 ? v : CONTROL_DEF.tinta; q('[data-tinta]').value = tinta; if (tinta !== ajustesControl().tinta) REV.imprenta = null; P.control = { ...ajustesControl(), tinta, bajar: q('[data-bajar]').checked }; commit(); }
    pinta();
  };
  q('[data-go]').onclick = () => {
    const is = idis(), solo = q('[data-solo]').checked, trabajos = is.map(i => ({ i, lista: listaDe(i), base: solo ? baseDe(i) : null, guia: !!q('[data-guia]')?.checked })).filter(t => t.lista.length || t.guia);
    m.style.display = 'none'; exportCMYKde(sel(), trabajos, solo, !!q('[data-tts]')?.checked);
  };
  pinta();
}
// Como enIdioma, pero sin dejar números ni orden calculados en el otro idioma
const enIdiomaLimpio = (i, fn) => { if (i === IDIOMA) return fn(); invalidate(); try { return enIdioma(i, fn); } finally { invalidate(); } };

async function exportCMYKde(alc, trabajos, solo, tts) {
  if (WEB) return webExporta(alc, trabajos, solo, tts);
  const col = alc && alc !== 'esc' && gnode(alc), antes = IDIOMA, hechos = [], A = ajustesControl(), varios = trabajos.length > 1;
  try {
    for (const { i, lista, base, guia } of trabajos) {
      IDIOMA = i; invalidate();
      const huellas = huellasCartas(lista), total = guia ? conGuia(lista) : lista, hg = guia ? huellaGuia() : '', zip = await printPackage(null, { lista: total }), ing = i === 'en' ? 'EN' : '';
      if (!SERVER) { download(zip, `paquete-impresion${ing ? '-EN' : ''}.zip`); continue; }
      status(`Exportando en CMYK${varios ? ' · ' + IDIOMAS[i].toLowerCase() : ''}…`);
      const nombre = [col ? col.props.nombre || 'coleccion' : guia && !lista.length ? 'guia-carta' : alc === 'esc' || ing ? 'escenario' : '', solo ? 'cambios' : '', ing].filter(Boolean).join('-');
      const r = await (await fetch('api/exportar?' + new URLSearchParams({ pdf: 1, ...(nombre ? { nombre } : {}), tinta: A.tinta, bajar: A.bajar ? 1 : 0 }), { method: 'POST', body: zip })).json();
      hechos.push({ i, lista: total, ...r }); if (r.ok && lista.length) apuntaExporte({ i, lista, alc, carpeta: r.nombre || '', base, huellas, guia: hg });
    }
    if (!SERVER) return modal('Paquete descargado', `<p>Sin el servidor local no puedo exportar directamente. Ejecuta:</p><pre>python exportar_cmyk.py paquete-impresion.zip --tiff piezas --salida salida --pdf --tinta ${A.tinta}${A.bajar ? ' --bajar-tinta' : ''}</pre><p>o abre el programa con <b>Iniciar</b>.</p>`);
    const bien = hechos.every(r => r.ok), vieja = A.bajar && hechos.some(r => r.ok && !r.bajada); status(bien ? 'Exportación CMYK terminada' : 'Error al exportar');
    modal(bien ? 'Exportación CMYK terminada' : 'Error al exportar', (vieja ? '<p class="rv-grave nav">⛔ La tinta no se ha bajado: el programa que está abierto es el de antes. Ciérralo, vuelve a abrirlo con <b>Iniciar</b> y exporta otra vez.</p>' : '') +
      hechos.map(r => `${r.ok ? `<p>${varios ? IDIOMAS[r.i] + ': ' : ''}${r.lista.length} carta${r.lista.length === 1 ? '' : 's'} en:<br><b>${esc(r.carpeta)}</b></p>` : `<p>${esc(r.error)}</p>`}<pre>${esc(r.log || '')}</pre>`).join('') +
      (bien ? `<p class="suave">Tipografías: las mismas que ves en pantalla${fuResumen()}. Guarda el proyecto para que recuerde esta exportación también en otro navegador.</p>` : ''));
  } catch (e) { console.error(e); status('Error al exportar'); modal('Error al exportar', esc(e.message)); }
  finally { IDIOMA = antes; invalidate(); }
}
