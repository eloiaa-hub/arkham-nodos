// v0.50 · «🎲 TTS»: el escenario listo para Tabletop Simulator. Escribe en salida/tts-fecha-nombre/ las láminas de cartas (JPG),
// el objeto guardado (.json) y su miniatura; si el juego está instalado, iniciar.py lo copia además a sus «Saved Objects».
const TTS = { alcance: '', max: 4096, w: 750, h: 1050 }; // px por carta ya cortada y lado máximo de una lámina
const TTS_GRUPOS = [ // [clave, nombre, tipos]; las cartas de «sueltas» se extienden en la mesa una a una
  ['ref', 'Referencia', ['referencia'], 1], ['plan', 'Planes', ['plan'], 1], ['acto', 'Actos', ['acto'], 1], ['lugar', 'Lugares', ['lugar'], 1],
  ['enc', 'Mazo de Encuentros', MAZO_KINDS], ['aparte', 'Encuentros aparte', []], ['apoyo', 'Apoyos Historia', ['apoyo_historia']],
  ['deb', 'Debilidades', DEB_KINDS], ['inv', 'Investigador', INV_KINDS], ['otras', 'Otras', ['especial', 'carta_historia', 'completa', 'portada']]
];

function abrirTTS() {
  if (!allCards().length) return modal('Tabletop Simulator', '<p>Aún no hay cartas.</p>');
  if (!SERVER) return modal('Tabletop Simulator', '<p>Para crear el escenario hay que abrir el programa con <b>Iniciar</b>.</p>');
  const m = modal('Probar en Tabletop Simulator', `<p>Crea el escenario con todas sus copias y sus traseras: el mazo de Encuentros boca abajo, y los Planes, Actos y Lugares extendidos en la mesa. Cada colección va en su propia zona.</p>
    <div class="row">${alcanceSelect(TTS.alcance)}<button class="primary" data-go>🎲 Crear</button></div>
    <p class="suave">Las cartas que has quitado del mazo en 🎴 Robar salen en un montón aparte.${enIngles() ? ' Los textos salen en inglés.' : ''}</p>`);
  m.querySelector('[data-alc]').onchange = e => TTS.alcance = e.target.value;
  m.querySelector('[data-go]').onclick = crearTTS;
}

// Zonas: lo que no es de ninguna colección y, después, cada colección. Cada una, con sus grupos en orden.
function gruposTTS(cards) {
  const ap = robarAparte(), zonas = new Map();
  for (const c of cards) {
    const col = colOf(c), z = col?.id || ''; if (!zonas.has(z)) zonas.set(z, { nombre: col ? col.props.nombre || 'Colección' : '', base: !col, g: new Map() });
    let k = TTS_GRUPOS.find(g => g[2].includes(c.kind))?.[0] || 'otras'; if (k === 'enc' && !col && ap.has(c.id)) k = 'aparte';
    const g = zonas.get(z).g; if (!g.has(k)) g.set(k, []); g.get(k).push(c);
  }
  return [...zonas.values()].sort((a, b) => b.base - a.base).map(z => ({ ...z, grupos: TTS_GRUPOS.filter(g => z.g.has(g[0])).map(([k, nombre, , sueltas]) => ({ k, nombre: k === 'enc' && !z.base ? 'Enemigos y Traiciones' : nombre, sueltas: !!sueltas && z.base, cards: z.g.get(k) })) }));
}
// Láminas: las cartas con la misma orientación y la misma trasera van juntas; las que llevan texto detrás tienen su lámina de reversos
function laminasTTS(cards) {
  const juegos = new Map();
  for (const c of cards) {
    const r = resolveCard(c), S = sizeOf(r), ap = S.w > S.h, d = faceDataOf(r, 1), hay = capasVisibles(r, 1);
    const tras = tieneTexto(r, 1) ? 'texto' : JSON.stringify(hay.map(({ id, name, locked, ...n }) => fill(JSON.stringify(n), d)));
    const k = (ap ? 'h' : 'v') + tras; if (!juegos.has(k)) juegos.set(k, { ap, texto: tras === 'texto', cards: [] }); juegos.get(k).cards.push(c);
  }
  const L = [];
  for (const j of juegos.values()) {
    const w = j.ap ? TTS.h : TTS.w, h = j.ap ? TTS.w : TTS.h, C = Math.floor(TTS.max / w), F = Math.floor(TTS.max / h);
    for (let i = 0; i < j.cards.length; i += C * F) { const cs = j.cards.slice(i, i + C * F), cols = Math.max(2, Math.min(C, Math.ceil(cs.length / 2))); L.push({ ...j, cards: cs, w, h, cols, filas: Math.max(2, Math.ceil(cs.length / cols)) }); }
  }
  return L;
}
const caraTTS = async (cx, c, f, x, y, w, h) => { // una cara recortada por la línea de corte
  const r = resolveCard(c), S = sizeOf(r), b = S.bleed || 0, k = w / (S.w - 2 * b); if (!capasVisibles(r, f).length) return;
  const cv = await faceCanvas(r, f, k); cx.drawImage(cv, b * k, b * k, (S.w - 2 * b) * k, (S.h - 2 * b) * k, x, y, w, h);
};
const lienzoTTS = (w, h) => { const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), cx = cv.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, w, h); return [cv, cx]; };

async function crearTTS() {
  const cards = alcanceCards(TTS.alcance); if (!cards.length) return modal('Tabletop Simulator', '<p>No hay cartas en esa selección.</p>');
  const m = modal('Creando el escenario…', '<p data-av>Preparando…</p>'); m.querySelector('[data-close]').style.display = 'none'; m.onclick = null;
  const avance = t => { m.querySelector('[data-av]').textContent = t; status(t); };
  const enviar = WEB ? null : async (q, body = '') => { const r = await (await fetch('api/tts?' + new URLSearchParams(q), { method: 'POST', body })).json(); if (!r.ok) throw new Error(r.error === 'ruta desconocida' ? 'El programa que está abierto es el de antes. Ciérralo y vuelve a abrirlo con Iniciar.' : r.error); return r; };
  try {
    if (WEB) return await webExportaTTS(cards, avance);
    const { dest, base, fin } = await dibujaTTS(TTS.alcance, cards, enviar, avance), total = cards.reduce((s, c) => s + copiasDe(c), 0);
    status('Escenario de Tabletop Simulator creado');
    modal('Escenario de Tabletop Simulator creado', `<p>${total} cartas en:<br><b>${esc(dest.ruta)}</b></p>
      ${fin.juego ? '<p>✔ Ya está en el juego. Crea una partida y ábrelo en <b>Objects → Saved Objects</b>.</p>' : `<p>No he encontrado Tabletop Simulator en este ordenador. Copia <b>${esc(base)}.json</b> y <b>${esc(base)}.png</b> a la carpeta <b>Documentos\\My Games\\Tabletop Simulator\\Saves\\Saved Objects</b> y ábrelo en el juego desde <b>Objects → Saved Objects</b>.</p>`}
      <p class="suave">Las imágenes se leen de esa carpeta: no la muevas ni la borres. Para jugar con otras personas, súbelas antes desde el juego: <b>Upload → Cloud Manager</b>, la flecha de subir todo, y guarda otra vez el objeto. Si no, los demás verán las cartas en blanco.</p>`);
  } catch (e) { console.error(e); status('Error al crear el escenario'); modal('Error al crear el escenario', `<p>${esc(e.message || 'No se pudo dibujar una carta.')}</p>`); }
}

// Dibuja las láminas y las manda, una a una, con enviar(): al servidor o, en la web, al ZIP para el exportador
async function dibujaTTS(alcance, cards, enviar, avance) {
  const col = alcance && alcance !== 'esc' && gnode(alcance), nombre = [slug(P.nombre) || 'escenario', col ? slug(col.props.nombre) : '', enIngles() ? 'EN' : ''].filter(Boolean).join('-');
  const dest = await enviar({ nombre }), subir = async (archivo, cv, tipo = 'image/jpeg') => { await enviar({ carpeta: dest.carpeta, archivo }, await lienzoBlob(cv, tipo, .92)); return dest.url + archivo; };
  const L = laminasTTS(cards), donde = new Map(), mazos = {}, traseras = new Map(); let hecho = 0;
  for (const [i, l] of L.entries()) {
    const n = i + 1, num = String(n).padStart(2, '0'), [cv, cx] = lienzoTTS(l.cols * l.w, l.filas * l.h), [cb, bx] = l.texto ? lienzoTTS(cv.width, cv.height) : [];
    for (const [j, c] of l.cards.entries()) {
      avance(`Dibujando la carta ${++hecho} de ${cards.length}…`);
      const x = j % l.cols * l.w, y = Math.floor(j / l.cols) * l.h; await caraTTS(cx, c, 0, x, y, l.w, l.h); if (cb) await caraTTS(bx, c, 1, x, y, l.w, l.h);
      donde.set(c.id, { mazo: n, id: n * 100 + j, ap: l.ap });
    }
    let detras;
    if (cb) detras = await subir(`lamina-${num}-reversos.jpg`, cb);
    else { // la trasera común se guarda una sola vez aunque haya varias láminas
      const r = resolveCard(l.cards[0]), d = faceDataOf(r, 1), k = l.ap + JSON.stringify(capasVisibles(r, 1).map(q => [q.x, q.y, q.w, q.h, fill(q.src, d)]));
      if (!traseras.has(k)) { const [ct, tx] = lienzoTTS(l.w, l.h); await caraTTS(tx, l.cards[0], 1, 0, 0, l.w, l.h); traseras.set(k, await subir(`trasera-${traseras.size + 1}.jpg`, ct)); }
      detras = traseras.get(k);
    }
    mazos[n] = { FaceURL: await subir(`lamina-${num}.jpg`, cv), BackURL: detras, NumWidth: l.cols, NumHeight: l.filas, BackIsHidden: true, UniqueBack: l.texto, Type: 0 };
  }
  avance('Guardando…');
  const obj = objetosTTS(gruposTTS(cards), donde, mazos), base = `${nombre}-${dest.carpeta.match(/\d{8}-\d{4}/)?.[0] || ''}`;
  const [mini, mx] = lienzoTTS(256, 256); await caraTTS(mx, cards[0], 0, 37, 0, 183, 256);
  await enviar({ carpeta: dest.carpeta, archivo: base + '.png' }, await lienzoBlob(mini, 'image/png'));
  await enviar({ carpeta: dest.carpeta, archivo: base + '.json' }, JSON.stringify(obj, null, 1));
  return { dest, base, fin: await enviar({ carpeta: dest.carpeta, fin: 1 }) };
}

// ---------- El objeto guardado ----------
function objetosTTS(zonas, donde, mazos) {
  const nb = numbering(), objs = [];
  const obj = (Name, x, z, dorso, extra) => ({ Name, Transform: { posX: +x.toFixed(2), posY: 1.5, posZ: +z.toFixed(2), rotX: 0, rotY: 180, rotZ: dorso ? 180 : 0, scaleX: 1, scaleY: 1, scaleZ: 1 }, Nickname: '', Description: '', GMNotes: '',
    ColorDiffuse: { r: 0.713235259, g: 0.713235259, b: 0.713235259 }, Locked: false, Grid: true, Snap: true, IgnoreFoW: false, Autoraise: true, Sticky: true, Tooltip: true, GridProjection: false, HideWhenFaceDown: true, Hands: true, SidewaysCard: false, XmlUI: '', LuaScript: '', LuaScriptState: '', ...extra });
  const carta = (c, Name, x, z, dorso) => { const d = donde.get(c.id), r = resolveCard(c); return obj(Name, x, z, dorso, { Nickname: cardTitle(c), Description: [`nº ${(nb[c.id] || {}).rango || r.data.numero || '—'}`, KINDS[c.kind].label, r.data.rasgos].filter(Boolean).join(' · '), CardID: d.id, CustomDeck: { [d.mazo]: mazos[d.mazo] } }); };
  let z = 0;
  for (const zona of zonas) {
    let x = 0; const salta = () => { x = 0; z -= 4; };
    const sueltas = zona.grupos.filter(g => g.sueltas), montones = zona.grupos.filter(g => !g.sueltas);
    sueltas.forEach((g, i) => {
      if (i && (g.k === 'lugar' || x > 14)) salta();
      copyList(g.cards).forEach(([c]) => { const an = donde.get(c.id).ap ? 4.8 : 2.6; if (x + an > 27) salta(); objs.push(carta(c, 'CardCustom', x + an / 2, z, false)); x += an; });
      x += 1;
    });
    if (sueltas.length && montones.length) salta();
    for (const g of montones) {
      const L = copyList(g.cards).map(q => q[0]), dorso = g.k === 'enc' && zona.base, an = L.some(c => donde.get(c.id).ap) ? 4.8 : 2.9, titulo = zona.nombre ? `${zona.nombre} · ${g.nombre}` : g.nombre;
      if (x + an > 27) salta();
      if (L.length === 1) objs.push(carta(L[0], 'CardCustom', x + an / 2, z, dorso));
      else objs.push(obj('DeckCustom', x + an / 2, z, dorso, { Nickname: titulo, Description: `${L.length} cartas`, DeckIDs: L.map(c => donde.get(c.id).id), CustomDeck: Object.fromEntries([...new Set(L.map(c => donde.get(c.id).mazo))].map(n => [n, mazos[n]])), ContainedObjects: L.map(c => carta(c, 'Card', 0, 0, dorso)) }));
      x += an;
    }
    z -= 5;
  }
  objs.forEach((o, i) => { o.Transform.posX = +(o.Transform.posX - 13).toFixed(2); o.Transform.posZ = +(o.Transform.posZ - z / 2).toFixed(2); o.GUID = (0x100000 + i).toString(16); }); // centrado
  return { SaveName: P.nombre || 'Escenario', GameMode: '', Date: '', Table: '', Sky: '', Note: '', Rules: '', LuaScript: '', LuaScriptState: '', XmlUI: '', ObjectStates: objs };
}
