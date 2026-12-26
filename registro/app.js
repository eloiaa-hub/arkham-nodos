// Registro de campaña para el móvil: campañas, escenarios, investigadores, bolsa del caos y notas dictadas.
// Todo se guarda en este navegador (localStorage, clave arkham.registro) y no se envía a ningún sitio.
const CLAVE = 'arkham.registro', $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const lee = (k, si) => { try { return JSON.parse(localStorage.getItem(k)) || si; } catch { return si; } };
let D = lee(CLAVE, null) || { v: 1, campanas: [] };
let ICONOS = lee(CLAVE + '.iconos', {}); // iconos de los escenarios: archivo aparte que carga cada persona
const V = { para: 'camp', edita: '', busca: null, borrador: '' };

function guarda() {
  const c = actual(); if (c) c.tocada = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(D)); return true; } catch { aviso('No se ha podido guardar: el móvil no deja más sitio. Guarda una copia.'); return false; }
}
window.addEventListener('storage', e => { if (e.key === CLAVE && e.newValue) { D = JSON.parse(e.newValue); ponAlDia(); pinta(); } });

// ---------- piezas ----------
const TRAZO = {
  mic: '<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5"/>', mas: '<circle cx="12" cy="5" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="12" cy="19" r=".8"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7"/>', tacha: '<path d="M4 12h16M8 7.5c.6-1.7 2-2.5 4-2.500s3.6 1 4 2.500M8 16.500c.5 1.7 2 2.5 4 2.500s3.8-1 4-3"/>', lupa: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
  notas: '<path d="M5 3.500h11l3 3v14H5zM8.5 9.500h7M8.5 13h7M8.5 16.500h4"/>', esc: '<path d="M4 5.500l5.5-2 5 2 5.5-2v15l-5.5 2-5-2-5.5 2zM9.5 3.500v15M14.5 5.500v15"/>', inv: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.500c.5-4.5 3.5-6.5 7.5-6.500s7 2 7.5 6.5"/>', bolsa: '<path d="M8.5 8C4 12 4 20.5 8 20.500h8c4 0 4-8.5-.5-12.500zM8.5 8h7M9 8L7 3.500h10L15 8"/>',
  borra: '<path d="M5 7h14M9.5 7V4.500h5V7M7 7l1 13h8l1-13"/>',
};
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${TRAZO[n]}</svg>`;
const boton = (a, n, t, x = '') => `<button class="ico" data-a="${a}" aria-label="${t}" title="${t}" ${x}>${ico(n)}</button>`;
const FICHAS = [['+1'], ['0'], ['−1'], ['−2'], ['−3'], ['−4'], ['−5'], ['−6'], ['−7'], ['−8'], ['Cráneo', 'n'], ['Sectario', 'b'], ['Tablilla', 'v'], ['Primigenio', 'c'], ['Fallo automático', 'z'], ['Símbolo arcano', 'x'], ['Bendición', 'l'], ['Maldición', 'm'], ['Escarcha'], ['Sangre']];
const GOTA = '<svg class="gota" viewBox="0 0 50 50" aria-hidden="true"><path d="M21.2 6.4L23.5 12.3L21 15.1L19.6 17.8L18.9 20.5L19.3 23.4L20.6 26.3L22.8 29.1L25.3 31.1L29 32.8L28.9 33.3L27 37.1L26.7 37.2L24.9 37L23.5 40.7L21.6 41.2L21.3 40.9L20.2 36.5L18.4 36L16.8 37.1L16.4 37.1L14.9 33.5L12.8 33.1L12.5 32.9L11.2 28.9L12 25.7L10.5 27.4L9.4 29.2L8.2 31.5L7.6 33.2L7.4 34.7L7.5 36.3L7.9 37.9L8.4 39.3L9.5 40.9L10.7 42.2L12 43.2L13.5 43.9L15.1 44.5L17.2 44.9L18.9 44.9L20.8 44.7L23 44.1L24.7 43.4L26.6 42.3L28.2 41L29.8 39.3L30.9 37.5L31.9 35.3L32.2 33.6L35.8 33.9L35.7 34.3L35.1 36.8L33.6 40L31.3 42.9L29 45L26.2 46.6L22.8 47.9L19.1 48.5L16 48.3L13.3 47.7L10.8 46.6L8.7 45.1L6.8 43.1L5.3 40.9L4.5 38.9L3.9 36.3L3.9 33.6L4.8 30.5L6.8 26.5L8.4 24.4L17.7 13.4L19.3 10.8zM36.9 1.5L40.4 8.7L43.8 13.9L44.9 16.2L46 19.6L46.1 21.2L46 22.7L45.3 25.2L44.4 27L43.2 28.5L41.3 30L39.2 31.1L37.4 31.7L34.9 31.9L32.5 31.7L29.9 31L27.9 30.2L26.1 29.2L24.2 27.7L22.7 25.9L21.6 23.8L21 21.9L21 20L21.9 17.6L24 14.7L30.2 9.1zM39.4 17.7L37.5 22L35.6 22.8L34.7 26.2L33.3 26.8L32.8 26.6L31.5 23.1L30.1 22.8L28.9 24.1L28.5 24.1L27.4 21.5L25.8 21.1L24.5 19.5L24.1 20.6L24.3 22L25 23.6L26.2 25.2L27.6 26.4L29.2 27.3L31.3 28.1L33.7 28.6L35.9 28.7L37.6 28.3L39.6 27.4L41.3 25.9L42.3 24.3L42.9 22.2L43 20.6L42.5 18.7L41.4 16.1L39.9 13.7z"/></svg>'; // ficha del capítulo 2, dibujo propio
const CLASES = { guardian: ['Guardián', 'q', '#485870'], buscador: ['Buscador', 'e', '#a3682e'], rebelde: ['Rebelde', 't', '#3e6648'], mistico: ['Místico', 'w', '#7a405a'], superviviente: ['Superviviente', 'r', '#9e3c36'], neutral: ['Neutral', 'h', '#6d6460'] }; // nombre, letra de SimbolosArkham.ttf y color
const ESTADOS = ['En juego', 'Muerto', 'Loco', 'Retirado'], DIFICULTAD = ['Fácil', 'Normal', 'Difícil', 'Experto'];

const ruta = () => location.hash.replace(/^#\/?/, '').split('/');
const actual = () => D.campanas.find(c => c.id === ruta()[0]);
const escActual = c => c.escenarios.find(e => e.id === c.ahora) || c.escenarios.find(e => !e.hecho && !e.int) || null;
const nombreCorto = e => e.nombre.replace(/^((Interludio )?[IVX\d]+(-[AB])?): /, '');
const clave = t => nombreCorto({ nombre: t }).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const icono = e => { const u = ICONOS[clave(e.nombre)]; return u ? `<img class="simbolo" src="${esc(u)}" alt="">` : ''; };
const deLinea = l => ({ id: nuevoId(), nombre: l.replace(/^~/, ''), int: l[0] === '~' });
const notasDe = (c, id) => c.notas.filter(n => (n.esc || '') === id);
const investigador = nombre => ({ id: nuevoId(), nombre, clase: '', jugador: '', xp: 0, mov: [], fisico: 0, mental: 0, estado: 0, mazo: '', historia: '' });

// ---------- experiencia ----------
// Cada investigador lleva sus movimientos: mov = [{id, tipo, esc, n, txt}], con n en negativo si se gasta o se pierde. xp es siempre su suma.
// tipo: 'esc' (repartida en un escenario), 'gasto', 'extra' o 'previa' (la que ya había antes de tener historial).
const suma = l => l.reduce((a, m) => a + m.n, 0), signo = n => n < 0 ? `−${-n}` : `+${n}`, saldo = n => n < 0 ? `−${-n}` : `${n}`;
const cuentas = l => { const g = -suma(l.filter(m => m.tipo === 'gasto')); return { gastada: g, ganada: suma(l) + g }; };
const cuadra = i => { i.xp = suma(i.mov); };
function conMov(i) { i.mov ||= []; const d = (i.xp || 0) - suma(i.mov); if (d) i.mov.push({ id: nuevoId(), tipo: 'previa', esc: '', n: d, txt: '' }); return i; } // campañas y copias de antes del historial
function ponAlDia() { D.campanas.forEach(c => c.investigadores.forEach(conMov)); }
ponAlDia();
const queEs = m => m.txt || { esc: 'Experiencia del escenario', gasto: 'Gasto', extra: m.n < 0 ? 'Perdida' : 'Extra', previa: 'Apuntada antes del historial' }[m.tipo];
function historial(c, i) { // por escenarios, en su orden, con lo que queda después de cada uno
  let queda = 0; return [{ id: '', nombre: 'Sin escenario' }, ...c.escenarios].map(e => ({ e, l: i.mov.filter(m => m.esc === e.id) })).filter(g => g.l.length).map(g => ({ ...g, ...cuentas(g.l), queda: queda += suma(g.l) }));
}
const ultimoJugado = c => c.escenarios.findLast(e => e.hecho || e.sumada)?.id || '';

let relojAviso;
function aviso(t, deshacer) {
  const a = $('#aviso'); clearTimeout(relojAviso); (dlg.open ? dlg : document.body).append(a); /* con una ventana abierta, encima de ella */ a.textContent = t; a.hidden = false;
  if (deshacer) { const b = document.createElement('button'); b.textContent = 'Deshacer'; b.onclick = () => { a.hidden = true; deshacer(); }; a.append(b); }
  relojAviso = setTimeout(() => a.hidden = true, deshacer ? 8000 : 4500);
}
function quita(t, f) { const antes = JSON.stringify(D); f(); guarda(); pinta(); aviso(t, () => { D = JSON.parse(antes); guarda(); pinta(); }); } // lo que se borra se puede recuperar

// ---------- pantallas ----------
function pinta() {
  const [id, tab = 'notas', sub, mas] = ruta(), c = actual(); if (id && !c) { location.replace('#/'); return; }
  const m = $('main'), y = m?.dataset.r === location.hash ? m.scrollTop : 0;
  const p = !c ? inicio() : sub && tab === 'esc' ? (mas === 'antes' ? antes : escenario)(c, sub) : { notas, esc: escenarios, inv: investigadores, bolsa }[tab]?.(c) || notas(c);
  const nav = c ? `<nav>${[['notas', 'Notas'], ['esc', 'Escenarios'], ['inv', 'Investigadores'], ['bolsa', 'Bolsa']].map(([k, t]) => `<a href="#/${c.id}/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${ico(k)}${t}</a>`).join('')}</nav>` : '';
  app.innerHTML = `<header>${c ? `<a class="ico" href="${mas ? `#/${c.id}/esc/${sub}` : sub ? `#/${c.id}/esc` : '#/'}" aria-label="Volver" style="color:inherit">${ico('atras')}</a>` : ''}<h1>${esc(c ? c.nombre : 'Registro de campaña')}</h1>${c && tab === 'notas' ? boton('busca', 'lupa', 'Buscar en las notas') : ''}${boton(c ? 'menu' : 'menuInicio', 'mas', 'Más opciones')}</header>
    <main class="${c ? 'papel' : ''}" data-r="${esc(location.hash)}">${p}</main>${c && tab === 'notas' && V.busca == null ? redactor(c) : ''}${nav}`;
  $('main').scrollTop = y; document.title = c ? c.nombre : 'Registro de campaña';
}
function inicio() {
  const l = [...D.campanas].sort((a, b) => b.tocada - a.tocada);
  return `<img class="sello" src="icono-192.png" alt="">${l.map(c => { const e = escActual(c), n = c.escenarios.filter(x => !x.int); return `<a class="camp" href="#/${c.id}"><h2>${esc(c.nombre)}</h2><span>${n.filter(x => x.hecho).length} de ${n.length} escenarios${e ? ` · ahora: ${esc(nombreCorto(e))}` : ''}${c.sinCopia ? '<br>Falta guardar una copia' : ''}</span></a>`; }).join('') || '<h2 style="font-size:2.2rem;margin:12px 0 10px;color:#f3e8cb">Lo que pasó, dicho en voz alta</h2><p>Elige tu campaña y dicta las notas durante la partida. Se guardan en este móvil y también funciona sin internet.</p>'}
    <button class="prim" data-a="nueva" style="width:100%;min-height:56px;margin-top:6px">Nueva campaña</button>
    <div class="fila pie">${instalar ? '<button data-a="instala">Instalar en el móvil</button>' : ''}<button data-a="abre">Abrir una copia</button></div>
    <p class="suave" style="margin-top:18px">Proyecto de aficionados, gratuito, sin relación con Fantasy Flight Games ni Asmodee.</p>`;
}
const filaNota = n => V.edita === n.id
  ? `<li><textarea class="edita" id="edita" data-n="${n.id}" rows="1" enterkeyhint="done" aria-label="Corregir la nota">${esc(n.texto)}</textarea>${boton('mueveNota', n.esc ? 'notas' : 'esc', n.esc ? 'Pasar a toda la campaña' : 'Pasar a este escenario', `data-n="${n.id}"`)}${boton('borraNota', 'borra', 'Borrar la nota', `data-n="${n.id}"`)}${boton('finEdita', 'ok', 'Listo')}</li>`
  : `<li class="${n.tachada ? 'tach' : ''}"><button class="txt" data-a="edita" data-n="${n.id}">${esc(n.texto)}</button>${boton('tacha', 'tacha', n.tachada ? 'Quitar el tachado' : 'Tachar', `data-n="${n.id}" aria-pressed="${!!n.tachada}"`)}</li>`;
const listaNotas = l => `<ul class="notas">${l.map(filaNota).join('')}</ul>`;
function notas(c) {
  if (V.busca != null) return `<label>Buscar en las notas<input id="busca" type="search" value="${esc(V.busca)}" enterkeyhint="search"></label><div id="hallado">${hallado(c)}</div>`;
  const a = escActual(c), grupos = c.escenarios.filter(e => notasDe(c, e.id).length || e === a), camp = notasDe(c, '');
  return `<h3>Toda la campaña</h3>${camp.length ? listaNotas(camp) : '<p class="suave">Aquí queda lo que hay que recordar hasta el final, como «Los investigadores quemaron la casa».</p>'}
    ${grupos.reverse().map(e => `<details data-e="${e.id}"${e === a || V['ab' + e.id] || notasDe(c, e.id).some(n => n.id === V.edita) ? ' open' : ''}><summary><h3>${esc(nombreCorto(e))}</h3></summary>${notasDe(c, e.id).length ? listaNotas(notasDe(c, e.id)) : '<p class="suave">Sin notas de este escenario.</p>'}</details>`).join('')}`;
}
function hallado(c) {
  const q = clave(V.busca || ''), l = c.notas.filter(n => clave(n.texto).includes(q)); if (!q) return '';
  return l.length ? `<ul class="notas">${l.map(n => { const e = c.escenarios.find(x => x.id === n.esc); return `<li class="${n.tachada ? 'tach' : ''}"><div class="txt">${esc(n.texto)}<br><span class="suave">${esc(e ? nombreCorto(e) : 'Toda la campaña')}</span></div></li>`; }).join('')}</ul>` : '<p>Ninguna nota lo dice.</p>';
}
const todosNombres = c => [...new Set([...c.investigadores.map(i => i.nombre), ...c.nombres].filter(Boolean))];
function redactor(c) {
  const a = escActual(c); if (!a) V.para = 'camp';
  return `<div class="comp"><div class="para" role="group" aria-label="Para qué es la nota"><button data-a="para" data-p="camp" class="${V.para === 'camp' ? 'on' : ''}" aria-pressed="${V.para === 'camp'}">Toda la campaña</button>${a ? `<button data-a="para" data-p="esc" class="${V.para === 'esc' ? 'on' : ''}" aria-pressed="${V.para === 'esc'}">Solo ${esc(nombreCorto(a))}</button>` : ''}</div>
    <div class="chips" aria-label="Nombres para poner con un toque">${todosNombres(c).map(n => `<button data-nombre="${esc(n)}">${esc(n)}</button>`).join('')}<button data-a="nombres">+ Nombre</button></div>
    <div class="escribe"><textarea id="nota" rows="1" enterkeyhint="done" autocapitalize="sentences" placeholder="Nueva nota" aria-label="Nueva nota">${esc(V.borrador)}</textarea>${boton('mic', 'mic', 'Dictar').replace('class="ico"', `class="ico mic${oye ? ' on' : ''}${permiso === 'denied' ? ' no' : ''}"`)}${boton('anota', 'ok', 'Guardar la nota').replace('class="ico"', 'class="ico prim mic"')}</div></div>`;
}
function escenarios(c) {
  const a = escActual(c), of = CAMPANAS.find(x => x.n === c.oficial);
  return `${of?.libre ? '<p class="suave">En esta campaña el orden lo elegís vosotros: abre el que vayáis a jugar y pulsa «Jugar ahora».</p>' : ''}<ul class="esc">${c.escenarios.map(e => `<li class="${e.int ? 'int ' : ''}${e.hecho ? 'hecho ' : ''}${e === a ? 'ahora' : ''}"><button class="marca" data-a="hecho" data-e="${e.id}" aria-pressed="${!!e.hecho}" aria-label="Terminado: ${esc(e.nombre)}">${e.hecho ? '✕' : ''}</button>${icono(e)}<a href="#/${c.id}/esc/${e.id}"><b>${esc(e.nombre)}</b>${e === a ? '<small>Jugando ahora</small>' : ''}${e.resultado || e.xp ? `<small>${esc([e.resultado, e.xp ? `${e.xp} de experiencia` : ''].filter(Boolean).join(' · '))}</small>` : ''}</a></li>`).join('')}</ul>
    <button data-a="masEsc" style="margin-top:16px;width:100%">Añadir un escenario</button>`;
}
const paso = (o, k, id, v, t) => `<div class="pasos"><span>${t}</span><span class="paso"><button data-a="${o}" data-k="${k}" data-i="${id}" data-d="-1" aria-label="Quitar 1 de ${t}">−</button><b>${v}</b><button data-a="${o}" data-k="${k}" data-i="${id}" data-d="1" aria-label="Sumar 1 a ${t}">+</button></span></div>`;
function escenario(c, id) {
  const e = c.escenarios.find(x => x.id === id), i = c.escenarios.indexOf(e); if (!e) return '<p>Este escenario ya no está.</p>';
  const vivos = c.investigadores.filter(x => !x.estado), falta = (e.xp || 0) - (e.sumada || 0), act = escActual(c) === e, l = notasDe(c, e.id);
  return `${act ? '<p class="suave">Jugando ahora</p>' : ''}<label>Nombre<input data-c="esc.nombre" data-i="${e.id}" value="${esc(e.nombre)}"></label>
    <div class="fila" style="margin-bottom:14px"><button data-a="ahora" data-e="${e.id}" class="prim">${act ? 'Antes de empezar' : 'Jugar ahora'}</button><button data-a="hecho" data-e="${e.id}">${e.hecho ? 'Marcar como pendiente' : 'Marcar como terminado'}</button></div>
    <label>Resultado<textarea data-c="esc.resultado" data-i="${e.id}" rows="1" placeholder="Resolución 1">${esc(e.resultado)}</textarea></label>
    ${paso('xpEsc', 'xp', e.id, e.xp || 0, 'Experiencia ganada')}
    <p style="margin-top:10px">${!vivos.length ? '<span class="suave">Añade a los investigadores para repartirla.</span>' : falta ? `<button class="prim" data-a="reparte" data-e="${e.id}">${falta > 0 ? 'Sumar' : 'Restar'} ${Math.abs(falta)} a cada investigador</button>` : e.xp ? '<span class="suave">Ya está sumada a cada investigador.</span>' : ''}</p>
    <h3 style="margin-top:22px">Notas de este escenario</h3>${l.length ? listaNotas(l) : '<p class="suave">Todavía no hay. Se dictan en «Notas».</p>'}
    <div class="fila"><button data-a="sube" data-e="${e.id}" data-d="-1"${i ? '' : ' disabled'}>Subir</button><button data-a="sube" data-e="${e.id}" data-d="1"${i < c.escenarios.length - 1 ? '' : ' disabled'}>Bajar</button><button data-a="borraEsc" data-e="${e.id}">Borrar</button></div>`;
}
function antes(c, id) { // lo que hay que repasar antes de jugar, en una pantalla
  const e = c.escenarios.find(x => x.id === id); if (!e) return '<p>Este escenario ya no está.</p>';
  const vivos = c.investigadores.filter(i => !i.estado), viva = n => !n.tachada, l = l => `<ul class="repaso">${l.map(n => `<li>${esc(n.texto)}</li>`).join('')}</ul>`;
  const camp = notasDe(c, '').filter(viva), suyas = notasDe(c, e.id).filter(viva), fichas = FICHAS.filter(f => c.bolsa[f[0]]), ult = c.escenarios.slice(0, c.escenarios.indexOf(e)).findLast(x => x.hecho && x.resultado);
  const faltan = c.escenarios.filter(x => x.hecho && (x.xp || 0) !== (x.sumada || 0)), trauma = i => [i.fisico ? `${i.fisico} físico${i.fisico > 1 ? 's' : ''}` : '', i.mental ? `${i.mental} mental${i.mental > 1 ? 'es' : ''}` : ''].filter(Boolean).join(' y ');
  return `<p class="suave" style="margin:0">Antes de empezar</p><h2 class="tit">${icono(e)}${esc(nombreCorto(e))}</h2>
    ${ult ? `<p><b>${esc(nombreCorto(ult))}:</b> ${esc(ult.resultado)}</p>` : ''}
    <h3>Para recordar</h3>${camp.length ? l(camp) : '<p class="suave">No hay notas de campaña sin tachar.</p>'}${suyas.length ? `<h3>Notas de este escenario</h3>${l(suyas)}` : ''}
    <h3>Investigadores</h3>${vivos.length ? `<ul class="repaso inv2">${vivos.map(i => `<li${CLASES[i.clase] ? ` style="--clase:${CLASES[i.clase][2]}"` : ''}><b>${CLASES[i.clase] ? `<i>${CLASES[i.clase][1]}</i> ` : ''}${esc(i.nombre)}${c.jefe === i.id ? ' ★' : ''}</b><span>${trauma(i) ? `Trauma: ${trauma(i)}` : 'Sin traumas'} · ${saldo(i.xp)} de experiencia sin gastar</span>${i.historia ? `<span>${esc(i.historia)}</span>` : ''}</li>`).join('')}</ul>` : '<p class="suave">Todavía no hay investigadores.</p>'}
    ${vivos.length ? faltan.map(x => `<p class="falta">Falta sumar la experiencia de <a href="#/${c.id}/esc/${x.id}">${esc(nombreCorto(x))}</a>.</p>`).join('') : ''}
    <h3>Bolsa del caos</h3>${fichas.length ? `<div class="mini">${fichas.map(f => `<span title="${f[0]}">${disco(f)}× ${c.bolsa[f[0]]}</span>`).join('')}</div>` : '<p class="suave">Está vacía.</p>'}
    <button class="prim" data-a="empieza" data-e="${e.id}" style="width:100%;min-height:56px;margin-top:18px">Empezar</button>`;
}
function experiencia(c, i) {
  const t = cuentas(i.mov), h = historial(c, i);
  return `<div class="pasos"><span>Experiencia sin gastar<br><small class="suave">Ganada ${saldo(t.ganada)} · Gastada ${saldo(t.gastada)}</small></span><b class="xp">${saldo(i.xp)}</b></div>
    <div class="fila xpb"><button data-a="gasto" data-i="${i.id}">Apuntar un gasto</button><button data-a="extra" data-i="${i.id}">Extra o pérdida</button></div>
    ${h.length ? `<details class="hist" data-e="h${i.id}"${V['abh' + i.id] ? ' open' : ''}><summary><h3>Historial</h3></summary>${h.map(g => `<h4>${esc(nombreCorto(g.e))}</h4><ul>${g.l.map(m => `<li><button data-a="movim" data-i="${i.id}" data-m="${m.id}"><span>${esc(queEs(m))}</span><b>${signo(m.n)}</b></button></li>`).join('')}</ul><p class="suave">Quedan ${saldo(g.queda)}</p>`).join('')}</details>` : ''}`;
}
function investigadores(c) {
  return `${c.investigadores.map(i => `<section class="inv${i.estado ? ' fuera' : ''}"${CLASES[i.clase] ? ` style="--clase:${CLASES[i.clase][2]}"` : ''}>
    ${CLASES[i.clase] || c.jefe === i.id ? `<div class="banda">${CLASES[i.clase] ? `<i>${CLASES[i.clase][1]}</i>${CLASES[i.clase][0]}` : ''}${c.jefe === i.id ? '<b>★ Investigador jefe</b>' : ''}</div>` : ''}<label>Investigador<input data-c="inv.nombre" data-i="${i.id}" value="${esc(i.nombre)}" autocapitalize="words"></label>
    <div class="clases" role="group" aria-label="Clase">${Object.entries(CLASES).map(([k, [t, g, col]]) => `<button data-a="clase" data-k="${k}" data-i="${i.id}" style="--clase:${col}" aria-pressed="${i.clase === k}" aria-label="${t}" title="${t}"><i>${g}</i></button>`).join('')}</div>
    ${i.estado ? '' : `<button data-a="jefe" data-i="${i.id}" aria-pressed="${c.jefe === i.id}" style="width:100%;margin-bottom:12px">${c.jefe === i.id ? 'Quitar como investigador jefe' : 'Hacer investigador jefe'}</button>`}
    <div class="fila" style="flex-wrap:nowrap"><label style="flex:1">Jugador<input data-c="inv.jugador" data-i="${i.id}" value="${esc(i.jugador)}" autocapitalize="words"></label><label style="flex:1">Estado<select data-c="inv.estado" data-i="${i.id}">${ESTADOS.map((t, k) => `<option value="${k}"${k === i.estado ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
    ${experiencia(c, i)}${paso('inv', 'fisico', i.id, i.fisico, 'Trauma físico')}${paso('inv', 'mental', i.id, i.mental, 'Trauma mental')}
    <label style="margin-top:12px">Apoyos y debilidades de historia<textarea data-c="inv.historia" data-i="${i.id}" rows="1">${esc(i.historia)}</textarea></label>
    <label>Mazo<textarea data-c="inv.mazo" data-i="${i.id}" rows="1" placeholder="Enlace o cartas mejoradas">${esc(i.mazo)}</textarea></label>
    <button data-a="borraInv" data-i="${i.id}">Borrar</button></section>`).join('') || '<p>Añade a quien juega: su experiencia, sus traumas y su mazo.</p>'}
    <button class="prim" data-a="masInv" style="width:100%">Añadir un investigador</button>`;
}
const disco = ([t, g]) => `<span class="disco">${g ? `<i>${g}</i>` : t === 'Escarcha' ? '❄' : t === 'Sangre' ? GOTA : t}</span>`;
function bolsa(c) {
  const n = Object.values(c.bolsa).reduce((a, b) => a + b, 0);
  return `<p>${n ? `La bolsa tiene <b>${n}</b> ficha${n === 1 ? '' : 's'}.` : 'Pon las fichas con las que empieza la campaña según su guía.'}</p><div class="bolsa">${FICHAS.map(f => `<div class="ficha${c.bolsa[f[0]] ? '' : ' cero'}">${disco(f)}${f[1] || f[0] === 'Escarcha' || f[0] === 'Sangre' ? `<span class="suave">${f[0]}</span>` : ''}<span class="paso"><button data-a="ficha" data-k="${f[0]}" data-d="-1" aria-label="Quitar una ficha ${f[0]}">−</button><b>${c.bolsa[f[0]] || 0}</b><button data-a="ficha" data-k="${f[0]}" data-d="1" aria-label="Añadir una ficha ${f[0]}">+</button></span></div>`).join('')}</div>`;
}

// ---------- ventanas ----------
const dlg = $('#dlg');
function ventana(html, alCerrar) { document.body.append($('#aviso')); dlg.innerHTML = html; dlg.onclose = null; if (!dlg.open) dlg.showModal(); if (!dlg.querySelector('form')) document.activeElement?.blur(); /* sin abrir el teclado */ dlg.onclose = alCerrar || null; }
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function nuevaCampana() {
  ventana(`<h2>Nueva campaña</h2><div class="lista">${CAMPANAS.map((c, i) => `${c.cap !== CAMPANAS[i - 1]?.cap || !i ? `<h3>Capítulo ${c.cap || 1}</h3>` : ''}<button data-a="crea" data-k="${i}">${esc(c.n)}</button>`).join('')}<h3>Otras</h3><button data-a="crea" data-k="s">Un escenario suelto</button><button data-a="crea" data-k="p" class="prim">Una campaña propia</button></div><div class="fila"><button data-a="cierra">Cancelar</button></div>`);
}
function crea(nombre, lineas, oficial = '') {
  const c = { id: nuevoId(), nombre, oficial, dificultad: 1, tocada: Date.now(), ahora: '', jefe: '', escenarios: lineas.map(deLinea), investigadores: [], notas: [], bolsa: {}, nombres: [...NOMBRES] };
  D.campanas.push(c); guarda(); dlg.close(); location.hash = `#/${c.id}/inv`; navigator.storage?.persist?.();
}
function propia() {
  ventana(`<form method="dialog" id="fpropia"><h2>Campaña propia</h2><label>Nombre<input id="pnom" required autocapitalize="sentences"></label><label>Escenarios, uno en cada línea<textarea id="pesc" rows="6" style="min-height:9em">Escenario I\nEscenario II\nEscenario III\nEscenario IV\nEscenario V\nEscenario VI\nEscenario VII\nEscenario VIII</textarea></label><div class="fila"><button type="button" data-a="cierra">Cancelar</button><button class="prim">Crear</button></div></form>`);
  $('#fpropia').onsubmit = e => { e.preventDefault(); const n = $('#pnom').value.trim(); if (n) crea(n, $('#pesc').value.split('\n').map(l => l.trim()).filter(Boolean)); };
}
function pide(titulo, etiqueta, f) {
  ventana(`<form method="dialog" id="fp"><h2>${titulo}</h2><label>${etiqueta}<input id="pval" required autocapitalize="words" autocomplete="off"></label><div class="fila"><button type="button" data-a="cierra">Cancelar</button><button class="prim">Añadir</button></div></form>`);
  $('#fp').onsubmit = e => { e.preventDefault(); const v = $('#pval').value.trim(); if (v) { dlg.close(); f(v); } };
}
// Apuntar o corregir un movimiento de experiencia
function movimiento(c, i, tipo, m) {
  const gasto = tipo === 'gasto', extra = tipo === 'extra', e = m ? m.esc : extra ? escActual(c)?.id || ultimoJugado(c) : ultimoJugado(c), resta = m && m.n < 0;
  ventana(`<form method="dialog" id="fmov"><h2>${m ? 'Corregir' : gasto ? 'Apuntar un gasto' : 'Extra o pérdida'}</h2><p class="suave">${esc(i.nombre)} · sin gastar: ${saldo(i.xp)}</p>
    ${gasto ? '' : `<label>Qué ha pasado<select id="msig"><option value="1">Gana experiencia</option><option value="-1"${resta ? ' selected' : ''}>Pierde experiencia</option></select></label>`}
    <label for="mpto">Puntos</label><div class="fila mpto"><button type="button" data-a="punto" data-d="-1" aria-label="Un punto menos">−</button><input id="mpto" type="number" inputmode="numeric" min="1" max="999" step="1" required value="${m ? Math.abs(m.n) : 1}"><button type="button" data-a="punto" data-d="1" aria-label="Un punto más">+</button></div>
    ${tipo === 'esc' ? '' : `<label for="mtxt">${gasto ? 'En qué carta (si quieres)' : 'Por qué (si quieres)'}</label><div class="fila mtxt"><input id="mtxt" value="${esc(m?.txt)}" autocapitalize="sentences" autocomplete="off">${boton('mic', 'mic', 'Dictar', 'type="button" data-k="mtxt"').replace('class="ico"', 'class="ico mic"')}</div>
    <label>Escenario<select id="mesc"><option value="">Ninguno en concreto</option>${c.escenarios.map(x => `<option value="${x.id}"${x.id === e ? ' selected' : ''}>${esc(nombreCorto(x))}</option>`).join('')}</select></label>`}
    <div class="fila"><button type="button" data-a="cierra">Cancelar</button>${m ? `<button type="button" data-a="borraMov" data-i="${i.id}" data-m="${m.id}">Borrar</button>` : ''}<button class="prim">Guardar</button></div></form>`, () => oye?.stop());
  if (!m) document.activeElement?.blur();
  $('#fmov').onsubmit = ev => {
    ev.preventDefault(); const n = num($('#mpto').value) * (gasto ? -1 : +$('#msig').value), o = m || { id: nuevoId(), tipo, esc: '', txt: '' };
    o.n = n; if (tipo !== 'esc') { o.txt = $('#mtxt').value.trim(); o.esc = $('#mesc').value; } if (!m) i.mov.push(o);
    cuadra(i); guarda(); dlg.close(); pinta(); aviso(i.xp < 0 ? `A ${i.nombre} le faltan ${-i.xp}: mira si queda experiencia de algún escenario por sumar.` : `A ${i.nombre} le quedan ${i.xp}.`);
  };
}
const NUMEROS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
function ponDictado(id, t) { // «Tres puntos en Machete» rellena los puntos y la carta
  const q = $('#' + id); if (!q) return; const r = id === 'mtxt' && t.match(/^(?:(?:he )?gast\S+ )?(\d{1,3}|[a-záéíóú]+)(?: puntos?)?(?: de experiencia)? (?:en|por|para) (.+)$/i), p = r && r[1].toLowerCase().replace(/^un[oa]$/, 'un'), n = r && (+p || NUMEROS.indexOf(p));
  if (n > 0) { $('#mpto').value = n; t = r[2].charAt(0).toUpperCase() + r[2].slice(1); } q.value = t;
}
function menu(c) {
  ventana(`<h2>${esc(c.nombre)}</h2><label>Nombre<input data-c="camp.nombre" value="${esc(c.nombre)}"></label><label>Dificultad<select data-c="camp.dificultad">${DIFICULTAD.map((t, k) => `<option value="${k}"${k === c.dificultad ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <div class="lista"><button class="prim" data-a="pdf">PDF o imprimir en A4</button><button data-a="pdfBlanco">Hoja en blanco para escribir a mano</button>${botonesCopia(c)}<button data-a="borraCamp">Borrar la campaña</button></div><div class="fila"><button data-a="cierra">Cerrar</button></div>`, pinta);
}
function nombres(c) {
  ventana(`<h2>Nombres con un toque</h2><p class="suave">Uno en cada línea. Los investigadores salen solos.</p><textarea id="lnom" rows="8" style="min-height:10em" aria-label="Nombres" autocapitalize="words">${esc(c.nombres.join('\n'))}</textarea><div class="fila"><button class="prim" data-a="cierra">Listo</button></div>`, () => { c.nombres = [...new Set($('#lnom').value.split('\n').map(x => x.trim()).filter(Boolean))]; guarda(); pinta(); });
}

// ---------- dictado ----------
// El botón usa el reconocimiento de voz del navegador, que suele necesitar conexión. Sin ella se dicta con el micrófono del teclado.
const Voz = window.SpeechRecognition || window.webkitSpeechRecognition; let oye = null;
const esAndroid = /Android/.test(navigator.userAgent), esIOS = /iPhone|iPad/.test(navigator.userAgent), esWindows = /Windows/.test(navigator.userAgent);
const TECLADO = esWindows ? 'pulsa la tecla Windows + H y habla' : esAndroid || esIOS ? 'toca el micrófono del teclado y habla' : 'usa el dictado del teclado';
let permiso = 'prompt'; // granted, denied o prompt
async function miraPermiso() {
  try { const q = await navigator.permissions.query({ name: 'microphone' }), pon = () => { permiso = q.state; $('.mic[data-a=mic]')?.classList.toggle('no', permiso === 'denied'); }; q.onchange = pon; pon(); } catch { /* el navegador no deja preguntarlo: se sabrá al dictar */ }
}
// Pide el micrófono (el navegador enseña su aviso si hace falta) y lo suelta enseguida. Devuelve '' si se puede usar, o qué pasa.
async function pideMicro() {
  if (!navigator.mediaDevices?.getUserMedia) return 'no hay';
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); permiso = 'granted'; $('.mic')?.classList.remove('no'); return ''; }
  catch (e) {
    await miraPermiso();
    return e.name === 'NotFoundError' ? 'no hay' : e.name !== 'NotAllowedError' ? 'ocupado' : /system/i.test(e.message) || permiso === 'granted' ? 'sistema' : permiso === 'denied' ? 'sitio' : 'cerrado';
  }
}
const PASOS_SITIO = esAndroid ? ['Abre Chrome, toca ⋮ y «Configuración».', 'Toca «Configuración de sitios» y «Micrófono».', `Busca <b>${esc(location.hostname)}</b> en los bloqueados, tócalo y elige «Permitir».`]
  : esIOS ? ['Abre los Ajustes del iPhone y busca Safari.', 'Entra en «Micrófono» y elige «Permitir».'] : ['Pulsa el icono que hay a la izquierda de la dirección, arriba.', 'Activa «Micrófono».', 'Recarga la página.'];
const PASOS_SISTEMA = esAndroid ? ['Abre los Ajustes de Android y entra en «Aplicaciones» y «Chrome».', 'Toca «Permisos», «Micrófono» y «Permitir solo mientras se usa la aplicación».', 'Mira también que el acceso al micrófono no esté apagado en los ajustes rápidos, al bajar la barra de arriba.']
  : esWindows ? ['Abre la Configuración de Windows y entra en «Privacidad y seguridad» y «Micrófono».', 'Activa «Acceso al micrófono» y el permiso de las aplicaciones de escritorio.', 'Cierra el navegador y vuelve a abrirlo.'] : ['Abre los ajustes del sistema y busca los permisos del micrófono.', 'Da permiso al navegador.'];
function ayudaMicro(que) {
  const lista = l => `<ol>${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const [t, h] = { sitio: ['El micrófono está bloqueado', `<p>El navegador tiene guardado que esta página no puede usarlo, y por eso ya no lo pregunta. Para cambiarlo:</p>${lista(PASOS_SITIO)}<p>Si sigue igual, puede que lo bloquee el sistema:</p>${lista(PASOS_SISTEMA)}`],
    sistema: ['El sistema bloquea el micrófono', `<p>Esta página tiene permiso, pero el navegador no.</p>${lista(PASOS_SISTEMA)}`],
    cerrado: ['Falta tu permiso', '<p>El permiso no se ha llegado a dar. Pulsa «Comprobar otra vez» y elige «Permitir» en el aviso del navegador.</p>'],
    'no hay': ['No encuentro ningún micrófono', '<p>Conecta uno, o unos auriculares que lo lleven, y pulsa «Comprobar otra vez».</p>'],
    ocupado: ['El micrófono no responde', '<p>Puede que lo esté usando otra aplicación, como una llamada. Ciérrala y pulsa «Comprobar otra vez».</p>'] }[que];
  ventana(`<h2>${t}</h2>${h}<p class="suave">Mientras tanto puedes dictar sin este permiso: toca el hueco de la nota y ${TECLADO}.</p><div class="fila"><button data-a="cierra">Cerrar</button><button class="prim" data-a="compruebaMicro">Comprobar otra vez</button></div>`);
}
async function compruebaMicro() {
  const q = await pideMicro(); if (q) { ayudaMicro(q); return; }
  if (dlg.open) dlg.close(); aviso(Voz ? 'Micrófono listo. Ya puedes dictar.' : `El micrófono funciona, pero este navegador no sabe dictar: ${TECLADO}.`);
}
// La primera vez que se abre: se explica para qué es y se pide
async function bienvenidaMicro() {
  await miraPermiso(); if (!Voz || permiso !== 'prompt' || localStorage.getItem(CLAVE + '.mic') || dlg.open) return;
  localStorage.setItem(CLAVE + '.mic', '1');
  ventana('<h2>¿Quieres dictar las notas?</h2><p>Para eso hace falta el micrófono. Ahora el navegador te pedirá permiso: elige «Permitir». Solo escucha cuando tú tocas el botón de dictar.</p><div class="fila"><button data-a="cierra">Ahora no</button><button class="prim" data-a="compruebaMicro">Permitir el micrófono</button></div>');
}
let pidiendo = false;
async function dicta({ k = 'nota' } = {}) { // k: dónde va lo dictado
  const suelta = k !== 'nota';
  if (oye) { oye.stop(); return; } if (pidiendo) return;
  const teclado = m => { aviso(m); $('#' + k)?.focus(); }, conTeclado = `${TECLADO}.`;
  const falla = q => suelta ? teclado(`No puedo usar el micrófono: ${conTeclado}`) : ayudaMicro(q); // sin cerrar la ventana a medio rellenar
  if (!Voz) { teclado(`Este navegador no sabe dictar: ${conTeclado}`); return; }
  if (!navigator.onLine) { teclado(`Sin conexión: ${conTeclado}`); return; }
  if (permiso !== 'granted') { pidiendo = true; const q = await pideMicro(); pidiendo = false; if (q) { falla(q); return; } }
  const t = $('#' + k); if (!t) return;
  const base = t.value.trim(), r = oye = new Voz(); r.lang = 'es-ES'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  r.onresult = e => { let s = ''; for (const x of e.results) s += x[0].transcript; s = s.trim(); if (!base) s = s.charAt(0).toUpperCase() + s.slice(1); s = (base ? base + ' ' : '') + s; if (suelta) { ponDictado(k, s); return; } V.borrador = s; const q = $('#nota'); if (q) q.value = s; };
  r.onerror = async e => {
    if (e.error === 'not-allowed' || e.error === 'audio-capture') { const q = await pideMicro(); if (q) falla(q); else teclado(`El micrófono funciona, pero el navegador no deja dictar aquí: ${conTeclado}`); }
    else if (e.error === 'service-not-allowed') teclado(`El navegador no deja dictar aquí: ${conTeclado}`);
    else if (e.error === 'network' || e.error === 'language-not-supported') teclado(`El dictado no responde: ${conTeclado}`);
    else if (e.error === 'no-speech') aviso('No he oído nada. Prueba otra vez.');
  };
  r.onend = () => { oye = null; $('.mic')?.classList.remove('on'); };
  try { r.start(); $('.mic').classList.add('on'); } catch { oye = null; teclado(`El dictado no arranca: ${conTeclado}`); }
}
function anota() {
  const c = actual(), t = $('#nota'), x = t.value.replace(/\s+/g, ' ').trim(); if (!x) { t.focus(); return; }
  if (oye) { oye.onresult = null; oye.stop(); }
  const a = escActual(c), con = document.activeElement === t; c.notas.push({ id: nuevoId(), texto: x, esc: V.para === 'esc' && a ? a.id : '', t: Date.now() });
  V.borrador = ''; V.edita = ''; if (V.para === 'esc' && a) V['ab' + a.id] = 1; if (!guarda()) return;
  pinta(); if (con) $('#nota').focus(); const u = document.querySelector(`[data-n="${c.notas.at(-1).id}"]`); u?.scrollIntoView({ block: 'nearest' });
}
function ponNombre(n) {
  const t = document.activeElement?.id === 'edita' ? $('#edita') : $('#nota'), a = t.selectionStart, b = t.selectionEnd, antes = t.value.slice(0, a), tras = t.value.slice(b);
  const s = (antes && !/[\s«(¿¡]$/.test(antes) ? ' ' : '') + n + (tras && !/^[\s.,;:»)?!]/.test(tras) ? ' ' : ''); t.setRangeText(s, a, b, 'end'); t.dispatchEvent(new Event('input', { bubbles: true }));
}
// Al tocar un nombre no se pierde la selección ni se cierra el teclado
app.addEventListener('pointerdown', e => { if (e.target.closest('[data-nombre]')) e.preventDefault(); });
app.addEventListener('mousedown', e => { if (e.target.closest('[data-nombre], [data-a=anota]')) e.preventDefault(); });

// ---------- copias ----------
async function baja(o, nombre) {
  const f = new File([JSON.stringify(o)], nombre, { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); if (dlg.open) dlg.close(); aviso(`Copia guardada en las descargas: ${nombre}`);
}
// Copia de una campaña: se manda con el menú de compartir del móvil (Drive, WhatsApp…) o se baja.
// Va en un .txt porque los navegadores no dejan compartir archivos .json; «Abrir una copia» lee los dos.
const nombreCopia = c => `registro-${clave(c.nombre).replace(/ /g, '-') || 'campana'}-${hoy()}`;
const archivoCopia = c => new File([JSON.stringify({ registro: 1, campanas: [c] })], `${nombreCopia(c)}.txt`, { type: 'text/plain' });
const puedeEnviar = c => { try { return !!navigator.canShare?.({ files: [archivoCopia(c)] }); } catch { return false; } };
const botonesCopia = c => { const p = puedeEnviar(c); return `${p ? '<button data-a="envia">Enviar una copia a Drive, WhatsApp…</button>' : ''}<button data-a="copia">Guardar una copia en este ${esAndroid || esIOS ? 'móvil' : 'equipo'}</button>`; };
function copiada(c) { delete c.sinCopia; guarda(); if (dlg.open) dlg.close(); pinta(); }
async function envia(c) {
  try { await navigator.share({ files: [archivoCopia(c)], title: `Registro: ${c.nombre}` }); copiada(c); aviso('Copia enviada.'); }
  catch (e) { if (e.name !== 'AbortError') aviso('No se ha podido enviar. Guárdala en el móvil.'); } // si se cierra el menú de compartir, la ventana sigue abierta
}
function pideCopia(c, e) {
  ventana(`<h2>${esc(nombreCorto(e))}, terminado</h2><p>Guarda una copia de la campaña. Si cambias de móvil o borras los datos del navegador, es la única forma de recuperarla.</p><div class="lista">${botonesCopia(c).replace('<button', '<button class="prim"')}</div><div class="fila"><button data-a="cierra">Ahora no</button></div>`);
}
async function elige() { // un campo de archivo sin tipo pide cámara y micrófono en Android
  if (window.showOpenFilePicker) { try { return await (await showOpenFilePicker())[0].getFile(); } catch (e) { if (e.name === 'AbortError') return null; } }
  return new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.txt,application/json,text/plain'; i.onchange = () => ok(i.files[0]); i.click(); });
}
const txt = v => typeof v === 'string' ? v : '', num = v => Math.max(0, Math.min(999, Math.round(+v) || 0)), ent = v => Math.max(-999, Math.min(999, Math.round(+v) || 0)), lista = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
function sana(c) { // lo que viene de un archivo se copia campo a campo, con identificadores nuevos
  const m = new Map(), escenarios = lista(c.escenarios).map(e => { const id = nuevoId(); m.set(e.id, id); return { id, nombre: txt(e.nombre) || 'Escenario', int: !!e.int, hecho: !!e.hecho, resultado: txt(e.resultado), xp: num(e.xp), sumada: num(e.sumada) }; });
  const investigadores = lista(c.investigadores).map(i => { const id = nuevoId(); m.set(i.id, id); return conMov({ id, nombre: txt(i.nombre), clase: Object.hasOwn(CLASES, i.clase) ? i.clase : '', jugador: txt(i.jugador), xp: ent(i.xp), mov: lista(i.mov).map(x => ({ id: nuevoId(), tipo: ['esc', 'gasto', 'extra'].includes(x.tipo) ? x.tipo : 'previa', esc: m.get(x.esc) || '', n: ent(x.n), txt: txt(x.txt) })).filter(x => x.n), fisico: num(i.fisico), mental: num(i.mental), estado: Math.min(3, num(i.estado)), mazo: txt(i.mazo), historia: txt(i.historia) }); });
  return { id: nuevoId(), nombre: txt(c.nombre) || 'Campaña', oficial: txt(c.oficial), dificultad: Math.min(3, num(c.dificultad)), tocada: Date.now(), ahora: m.get(c.ahora) || '', escenarios,
    investigadores, jefe: m.get(c.jefe) || '',
    notas: lista(c.notas).map(n => ({ id: nuevoId(), texto: txt(n.texto), esc: m.get(n.esc) || '', tachada: !!n.tachada, t: +n.t || Date.now() })), bolsa: Object.fromEntries(FICHAS.map(([k]) => [k, num(c.bolsa?.[k])]).filter(x => x[1])), nombres: (Array.isArray(c.nombres) ? c.nombres : NOMBRES).filter(x => typeof x === 'string') };
}
async function abre() {
  const f = await elige(); if (!f) return; let o; try { o = JSON.parse(await f.text()); } catch { o = null; }
  if (o?.iconos && typeof o.iconos === 'object') {
    const l = Object.entries(o.iconos).filter(([, u]) => /^data:image\/(png|webp|svg\+xml);/.test(u)); ICONOS = Object.fromEntries(l.map(([k, u]) => [clave(k), u]));
    try { localStorage.setItem(CLAVE + '.iconos', JSON.stringify(ICONOS)); aviso(`${l.length} iconos de escenario puestos.`); } catch { aviso('El archivo de iconos no cabe en este móvil.'); } pinta(); return;
  }
  const l = lista(o?.campanas); if (!l.length) { aviso('Ese archivo no es una copia del registro.'); return; }
  D.campanas.push(...l.map(sana)); guarda(); pinta(); aviso(l.length === 1 ? 'Campaña añadida.' : `${l.length} campañas añadidas.`);
}
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------- hoja A4 ----------
function hoja(c, blanco) {
  const inv = [...c.investigadores]; while (inv.length < 4) inv.push(null);
  const vacias = n => '<div class="l"></div>'.repeat(n), linea = n => `<div class="l${n.tachada ? ' t' : ''}">${esc(n.texto)}</div>`, grupos = [];
  for (let i = 0; i < inv.length; i += 4) grupos.push(inv.slice(i, i + 4)); if (grupos.at(-1)) while (grupos.at(-1).length < 4) grupos.at(-1).push(null);
  const fila = (g, t, f, alto) => `<tr class="${alto ? 'alto' : ''}">${g.map(i => `<td><small>${t}</small>${i ? esc(f(i)) : ''}</td>`).join('')}</tr>`;
  const tabla = g => `<table class="invs">${fila(g, 'Jugador', i => i.jugador)}${fila(g, 'Investigador', i => i.nombre + (i.estado ? ` (${ESTADOS[i.estado].toLowerCase()})` : '') + (c.jefe === i.id ? '\n★ Investigador jefe' : ''))}<tr>${g.map(i => `<td><small>Clase</small>${i && CLASES[i.clase] ? `<span class="cl" style="background:${CLASES[i.clase][2]}">${CLASES[i.clase][1]}</span> ${CLASES[i.clase][0]}` : ''}</td>`).join('')}</tr>${fila(g, 'Experiencia', i => { const t = cuentas(i.mov); return `Ganada: ${saldo(t.ganada)}   Gastada: ${saldo(t.gastada)}\nSin gastar: ${saldo(i.xp)}`; })}${fila(g, 'Traumas', i => `Físicos: ${i.fisico}   Mentales: ${i.mental}`)}${fila(g, 'Apoyos y debilidades de historia', i => i.historia, 1)}${fila(g, 'Mazo', i => i.mazo, 1)}</table>`;
  const px = g => { // experiencia por escenarios, una columna por investigador
    const hs = g.map(i => i ? historial(c, i) : []), es = [{ id: '', nombre: 'Sin escenario' }, ...c.escenarios].filter(e => hs.some(h => h.some(x => x.e.id === e.id))); if (!es.length) return '';
    return `<table class="invs px"><tr><td></td>${g.map(i => `<td><b>${i ? esc(i.nombre) : ''}</b></td>`).join('')}</tr>${es.map(e => `<tr><td>${esc(nombreCorto(e))}</td>${hs.map(h => { const x = h.find(y => y.e.id === e.id); return `<td>${x ? `${x.l.map(m => `${signo(m.n)}${m.txt ? ` ${esc(m.txt)}` : ''}`).join('<br>')}<small>Quedan ${saldo(x.queda)}</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</table>`;
  };
  const xps = grupos.map(px).join('');
  const camp = notasDe(c, ''), con = c.escenarios.filter(e => notasDe(c, e.id).length), fichas = FICHAS.filter(f => blanco || c.bolsa[f[0]]);
  const h = $('#hoja'); h.className = blanco ? 'blanco' : '';
  h.innerHTML = `<div class="marco"></div><table><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td><h1>Registro de campaña</h1><p class="sub">${esc(c.nombre)}${blanco ? '' : ` · ${DIFICULTAD[c.dificultad]}`}</p>
    <h2>Investigadores</h2>${grupos.map(tabla).join('')}
    <div class="dos"><h2 style="margin-top:0">Escenarios</h2>${c.escenarios.map(e => `<div class="l"><span class="c">${e.hecho ? '×' : ''}</span>${e.int ? `<i>${esc(e.nombre)}</i>` : esc(e.nombre)}${e.resultado || e.xp ? `<small>${esc([e.resultado, e.xp ? `${e.xp} de experiencia` : ''].filter(Boolean).join(' · '))}</small>` : ''}</div>`).join('')}
    <h2 class="nc">Notas de campaña</h2>${camp.map(linea).join('')}${vacias(blanco ? Math.max(13, c.escenarios.length) : 3)}${con.length ? `<h2>Notas de cada escenario</h2>${con.map(e => `<h3>${esc(nombreCorto(e))}</h3>${notasDe(c, e.id).map(linea).join('')}`).join('')}` : ''}</div>
    ${fichas.length ? `<h2>Bolsa del caos</h2><div class="fichas">${fichas.map(([t, g]) => `<span>${g ? `<i>${g}</i>` : t === 'Sangre' ? GOTA + ' Sangre' : t} ${blanco ? '____' : `× ${c.bolsa[t]}`}</span>`).join('')}</div>` : ''}${xps ? `<h2>Experiencia por escenarios</h2>${xps}` : ''}</td></tr></tbody></table>`;
  dlg.onclose = null; dlg.close(); const tit = document.title; document.title = `Registro - ${c.nombre}`;
  document.fonts.ready.then(() => Promise.all(['16px Teutonic', '16px Crimson', 'bold 16px Crimson', 'italic 16px Crimson', '16px Simbolos'].map(f => document.fonts.load(f)))).catch(() => {}).then(() => { window.print(); pinta(); document.title = tit; });
}

// ---------- órdenes ----------
const HAZ = {
  nueva: nuevaCampana, cierra: () => dlg.close(), abre: () => { if (dlg.open) dlg.close(); abre(); }, mic: dicta, compruebaMicro, anota,
  crea: d => { if (d.k === 'p') propia(); else if (d.k === 's') ventana(`<h2>Un escenario suelto</h2><div class="lista">${SUELTOS.map(n => `<button data-a="suelto" data-k="${esc(n)}">${esc(n)}</button>`).join('')}</div><div class="fila"><button data-a="cierra">Cancelar</button></div>`); else { const c = CAMPANAS[d.k]; crea(c.n, c.e.split('|'), c.n); } },
  suelto: d => crea(d.k, [d.k], d.k),
  menuInicio: () => ventana(`<h2>Registro de campaña</h2><div class="lista"><button data-a="copiaTodo"${D.campanas.length ? '' : ' disabled'}>Guardar una copia de todo</button><button data-a="abre">Abrir una copia o los iconos</button><button data-a="compruebaMicro">Comprobar el micrófono</button></div><p class="suave">Todo está solo en este móvil. Si borras los datos del navegador, se pierde: guarda una copia de vez en cuando.</p><div class="fila"><button data-a="cierra">Cerrar</button></div>`),
  menu: (d, c) => menu(c), nombres: (d, c) => nombres(c),
  copiaTodo: () => { dlg.close(); baja({ registro: 1, campanas: D.campanas }, `registro-campanas-${hoy()}.json`); D.campanas.forEach(c => delete c.sinCopia); guarda(); pinta(); },
  copia: (d, c) => { baja({ registro: 1, campanas: [c] }, `${nombreCopia(c)}.json`); copiada(c); }, envia: (d, c) => envia(c),
  pdf: (d, c) => hoja(c), pdfBlanco: (d, c) => hoja({ ...c, investigadores: [], notas: [], bolsa: {}, escenarios: c.escenarios.map(e => ({ ...e, hecho: false, resultado: '', xp: 0 })) }, true),
  borraCamp: (d, c) => { dlg.onclose = null; dlg.close(); quita(`«${c.nombre}» borrada.`, () => { D.campanas = D.campanas.filter(x => x !== c); history.replaceState(null, '', '#/'); }); },
  instala: async () => { const i = instalar; instalar = null; await i.prompt(); pinta(); },
  busca: () => { V.busca = V.busca == null ? '' : null; pinta(); $('#busca')?.focus(); },
  para: d => { V.para = d.p; const t = $('#nota'), con = document.activeElement === t; pinta(); if (con) $('#nota').focus(); },
  edita: d => { V.edita = d.n; pinta(); const t = $('#edita'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); },
  finEdita: () => { V.edita = ''; pinta(); },
  tacha: (d, c) => { const n = c.notas.find(x => x.id === d.n); n.tachada = !n.tachada; guarda(); pinta(); },
  borraNota: (d, c) => { V.edita = ''; quita('Nota borrada.', () => c.notas = c.notas.filter(n => n.id !== d.n)); },
  mueveNota: (d, c) => { const n = c.notas.find(x => x.id === d.n), a = escActual(c); if (!n.esc && !a) { aviso('No hay ningún escenario en juego.'); return; } n.esc = n.esc ? '' : a.id; V.edita = ''; guarda(); pinta(); aviso(n.esc ? `Pasada a ${nombreCorto(a)}.` : 'Pasada a toda la campaña.'); },
  hecho: (d, c) => { const e = c.escenarios.find(x => x.id === d.e); e.hecho = !e.hecho; if (e.hecho && c.ahora === e.id) c.ahora = ''; if (e.hecho && !e.int) c.sinCopia = true; guarda(); pinta(); if (e.hecho && !e.int) pideCopia(c, e); },
  ahora: (d, c) => { const e = c.escenarios.find(x => x.id === d.e); c.ahora = e.id; e.hecho = false; guarda(); location.hash = `#/${c.id}/esc/${e.id}/antes`; },
  empieza: (d, c) => { const e = c.escenarios.find(x => x.id === d.e); c.ahora = e.id; e.hecho = false; V.para = 'esc'; guarda(); location.hash = `#/${c.id}/notas`; },
  sube: (d, c) => { const l = c.escenarios, i = l.findIndex(x => x.id === d.e); l.splice(i + +d.d, 0, ...l.splice(i, 1)); guarda(); pinta(); },
  masEsc: (d, c) => pide('Añadir un escenario', 'Nombre', v => { c.escenarios.push(deLinea(v)); guarda(); pinta(); }),
  borraEsc: (d, c) => { const e = c.escenarios.find(x => x.id === d.e); quita(`«${nombreCorto(e)}» borrado con sus notas.`, () => { c.escenarios = c.escenarios.filter(x => x !== e); c.notas = c.notas.filter(n => n.esc !== e.id); c.investigadores.forEach(i => i.mov.forEach(m => { if (m.esc === e.id) { m.esc = ''; if (m.tipo === 'esc') { m.tipo = 'extra'; m.txt = nombreCorto(e); } } })); /* la experiencia se queda */ history.replaceState(null, '', `#/${c.id}/esc`); }); },
  xpEsc: (d, c) => { const e = c.escenarios.find(x => x.id === d.i); e.xp = num((e.xp || 0) + +d.d); guarda(); pinta(); },
  reparte: (d, c) => { const e = c.escenarios.find(x => x.id === d.e), k = (e.xp || 0) - (e.sumada || 0); c.investigadores.filter(i => !i.estado).forEach(i => { const m = i.mov.find(x => x.tipo === 'esc' && x.esc === e.id); if (m) m.n += k; else i.mov.push({ id: nuevoId(), tipo: 'esc', esc: e.id, n: k, txt: '' }); i.mov = i.mov.filter(x => x.n); cuadra(i); }); e.sumada = e.xp; guarda(); pinta(); aviso('Experiencia repartida.'); },
  inv: (d, c) => { const i = c.investigadores.find(x => x.id === d.i); i[d.k] = num(i[d.k] + +d.d); guarda(); pinta(); },
  gasto: (d, c) => movimiento(c, c.investigadores.find(x => x.id === d.i), 'gasto'), extra: (d, c) => movimiento(c, c.investigadores.find(x => x.id === d.i), 'extra'),
  movim: (d, c) => { const i = c.investigadores.find(x => x.id === d.i), m = i.mov.find(x => x.id === d.m); movimiento(c, i, m.tipo, m); },
  punto: d => { const t = $('#mpto'); t.value = Math.max(1, num(+t.value + +d.d)); },
  borraMov: (d, c) => { dlg.close(); const i = c.investigadores.find(x => x.id === d.i); quita('Movimiento borrado.', () => { i.mov = i.mov.filter(x => x.id !== d.m); cuadra(i); }); },
  clase: (d, c) => { const i = c.investigadores.find(x => x.id === d.i); i.clase = i.clase === d.k ? '' : d.k; guarda(); pinta(); },
  jefe: (d, c) => { c.jefe = c.jefe === d.i ? '' : d.i; guarda(); pinta(); },
  masInv: (d, c) => pide('Añadir un investigador', 'Nombre', v => { c.investigadores.push(investigador(v)); guarda(); pinta(); }),
  borraInv: (d, c) => { const i = c.investigadores.find(x => x.id === d.i); quita(`${i.nombre} ya no está.`, () => { c.investigadores = c.investigadores.filter(x => x !== i); if (c.jefe === i.id) c.jefe = ''; }); },
  ficha: (d, c) => { c.bolsa[d.k] = num((c.bolsa[d.k] || 0) + +d.d); if (!c.bolsa[d.k]) delete c.bolsa[d.k]; guarda(); pinta(); },
};
document.addEventListener('click', e => {
  const n = e.target.closest('[data-nombre]'); if (n) { ponNombre(n.dataset.nombre); return; }
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const k = [b.dataset.a, b.dataset.k, b.dataset.i, b.dataset.d]; HAZ[k[0]](b.dataset, actual());
  if (k[3]) [...document.querySelectorAll('[data-a]')].find(x => x.dataset.a === k[0] && x.dataset.k === k[1] && x.dataset.i === k[2] && x.dataset.d === k[3])?.focus({ preventScroll: true }); // el botón de sumar sigue bajo el dedo y con el foco
});
document.addEventListener('input', e => {
  const t = e.target, c = actual();
  if (t.id === 'nota') V.borrador = t.value; else if (t.id === 'busca') { V.busca = t.value; $('#hallado').innerHTML = hallado(c); }
  else if (t.id === 'edita') { const v = t.value.replace(/\s*\n\s*/g, ' ').trim(); if (v) { c.notas.find(n => n.id === t.dataset.n).texto = v; guarda(); } }
  else if (t.dataset.c) { const [q, k] = t.dataset.c.split('.'), o = q === 'camp' ? c : (q === 'esc' ? c.escenarios : c.investigadores).find(x => x.id === t.dataset.i); if (k === 'nombre' && !t.value.trim()) return; o[k] = t.tagName === 'SELECT' ? +t.value : t.value; guarda(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { if (e.target.id === 'nota') { e.preventDefault(); anota(); } else if (e.target.id === 'edita') { e.preventDefault(); HAZ.finEdita(); } } });
document.addEventListener('change', e => { if (e.target.dataset.c !== 'inv.estado') return; const c = actual(); if (+e.target.value && c.jefe === e.target.dataset.i) { c.jefe = ''; guarda(); aviso('Era el investigador jefe: elige a otro.'); } pinta(); });
document.addEventListener('toggle', e => { if (e.target.dataset?.e) V['ab' + e.target.dataset.e] = e.target.open; }, true);
window.addEventListener('hashchange', () => { if (oye) oye.stop(); if (dlg.open) { dlg.onclose = null; dlg.close(); } V.busca = null; V.edita = ''; pinta(); });

let instalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (!actual()) pinta(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
pinta();
bienvenidaMicro();
