// =====================================================================
// Cartas de ejemplo de los tres programas (botón «🃏 Ejemplo»). Las ilustraciones están en piezas/Imagenes/Gannet Point
// =====================================================================
const EJ_IMG = n => 'Gannet - ' + n;
// Escenario: [tipo, datos]. Las claves «n» y «con» son solo para dibujar el mapa de lugares
const EJ_ESCENARIO = [
  ['plan', { titulo: 'Plumas en el viento', perdicion: '4', ilustracion: EJ_IMG('Plumas en el viento'), ambientacion: 'Todo el pueblo mira hacia arriba. Nadie dice por qué.',
    texto: '**Obligado** – Al final de la ronda: cada investigador en un lugar sin pistas recibe 1 de horror.', titulo_b: 'Los pájaros han vuelto', ambientacion_b: 'Al anochecer ya no se ven los tejados: solo plumas.', texto_b: 'Cada investigador busca un enemigo *Ave* en el mazo de Encuentros y en su pila de descartes, y lo roba.' }],
  ['plan', { titulo: 'El cielo se cierra', perdicion: '7', ilustracion: EJ_IMG('El cielo se cierra'), ambientacion: 'Los postigos tiemblan. Afuera, algo prueba la madera.',
    texto: 'Cada enemigo *Ave* obtiene +1 [combate].', titulo_b: 'Una noche muy larga', ambientacion_b: 'La última vela se apaga antes que el faro.', texto_b: 'Cada investigador que siga en juego recibe 1 trauma mental.\n**(→R2)**' }],
  ['acto', { titulo: 'Un funeral en Gannet Point', umbral: '2[porinvestigador]', ilustracion: EJ_IMG('Un funeral en Gannet Point'), ambientacion: 'El ataúd pesa menos de lo que debería.',
    texto: '**Objetivo** – Los investigadores pueden gastar, como grupo, el número de pistas indicado para avanzar.', titulo_b: 'Lo que cuenta el farero', ambientacion_b: 'Un viejo del muelle asegura que las gaviotas entienden lo que dices.', texto_b: 'Pon en juego a Tobias Crane en el Muelle viejo.\n**(→R1)**' }],
  ['lugar', { titulo: 'Iglesia de San Telmo', rasgos: 'Gannet Point.', velo: '3', pistas: '1[porinvestigador]', ilustracion: EJ_IMG('Iglesia de San Telmo - sin revelar'), ilustracion_b: EJ_IMG('Iglesia de San Telmo'),
    ambientacion: 'La campana suena sola cuando cambia el viento.', texto_b: '[accion]: Haz una prueba de [voluntad] (3). Si la superas, cura 1 de horror. (Límite de una vez por partida).' }, 'iglesia', ['meson', 'muelle']],
  ['lugar', { titulo: 'Mesón La Gaviota Tuerta', rasgos: 'Gannet Point.', velo: '2', pistas: '1[porinvestigador]', ilustracion: EJ_IMG('Meson La Gaviota Tuerta - sin revelar'), ilustracion_b: EJ_IMG('Meson La Gaviota Tuerta'),
    ambientacion: 'Es el único sitio con luz en toda la calle.', texto_b: '[accion]: Obtienes 2 recursos. (Límite de una vez por ronda en el grupo).' }, 'meson', ['muelle']],
  ['lugar', { titulo: 'Muelle viejo', rasgos: 'Gannet Point.', velo: '4', pistas: '2', victoria: 'Victoria 1.', ilustracion: EJ_IMG('Muelle viejo - sin revelar'), ilustracion_b: EJ_IMG('Muelle viejo'),
    ambientacion: 'Los barcos llevan una semana sin salir.', texto_b: '**Obligado** – Cuando entres en el Muelle viejo: haz una prueba de [agilidad] (2). Si fallas, recibes 1 de daño.' }, 'muelle', []],
  ['traicion', { titulo: 'Picos en la madera', rasgos: 'Ataque.', copias: '2', ilustracion: EJ_IMG('Picos en la madera'), texto: '**Revelación** – Haz una prueba de [agilidad] (3). Por cada punto por el que falles, elige:\n-- Recibes 1 de daño.\n-- Descartas 1 apoyo que controles.' }, 'aves'],
  ['traicion', { titulo: 'Por la chimenea', rasgos: 'Ataque.', copias: '2', ilustracion: EJ_IMG('Por la chimenea'), texto: '**Revelación** – El enemigo *Ave* más cercano se prepara, se mueve a tu lugar y se enfrenta a ti. Si no hay ninguno en juego, Por la chimenea obtiene Oleada.' }, 'aves'],
  ['enemigo', { titulo: 'Bandada de gaviotas', rasgos: 'Criatura. Ave.', copias: '3', combate: '2', vida: '3', evitar: '2', herida: '1', horror: '0', victoria: ' ', ilustracion: EJ_IMG('Bandada de gaviotas'), texto: 'Cazador.\nObtiene +1 [combate] por cada otro enemigo *Ave* en su lugar.' }, 'aves'],
  ['enemigo', { titulo: 'Cuervos en formación', rasgos: 'Criatura. Ave.', copias: '2', combate: '3', vida: '2', evitar: '4', herida: '1', horror: '1', victoria: ' ', ilustracion: EJ_IMG('Cuervos en formacion'), texto: '**Aparición** – Iglesia de San Telmo.\nAlerta.', ambientacion: 'Se sientan en los bancos, en silencio, como si esperaran el sermón.' }, 'aves'],
  ['enemigo_unico', { titulo: 'La Vieja Gris', subtitulo: 'Lleva años en ese nido', rasgos: 'Criatura. Ave. Élite.', combate: '4', vida: '4[porinvestigador]', evitar: '3', herida: '2', horror: '1', victoria: 'Victoria 1.', ilustracion: EJ_IMG('La Vieja Gris'), texto: 'Indiferente.\n[accion]: **Negociar.** Gasta 1 pista: La Vieja Gris te deja pasar. Añádela a la zona de victoria.' }],
  ['apoyo_historia', { titulo: 'Tobias Crane', subtitulo: 'El último farero', rasgos: 'Aliado. Gannet Point.', salud: '2', cordura: '3', ilustracion: EJ_IMG('Tobias Crane'), texto: 'Obtienes +1 [voluntad].\n[reaccion] Cuando un enemigo *Ave* entre en tu lugar, agota a Tobias Crane: evita automáticamente a ese enemigo.' }],
];
// Investigadores: [tipo, datos, mejoras (solo lo que cambia)]. «suya» = carta propia de la investigadora
const EJ_INVESTIGADORA = { titulo: 'Ruth Pike', subtitulo: 'La pescadora', clase: 'Superviviente', voluntad: '4', intelecto: '2', combate: '3', agilidad: '3', salud: '7', cordura: '7', rasgos: 'Gannet Point.', ilustracion: EJ_IMG('Ruth Pike'), ilustracion_b: EJ_IMG('Ruth Pike'),
  texto: '[reaccion] Después de que falles una prueba de habilidad: obtienes 1 recurso. (Límite de una vez por ronda).\n[antiguo] efecto: +1. Si fallas, roba 1 carta.', ambientacion: '«El mar devuelve lo que no quiere.»',
  texto_b: '**Tamaño del mazo:** 30.\n**Opciones de construcción del mazo:** cartas de Superviviente ([superviviente]) de nivel 0-5 y cartas Neutrales de nivel 0-5.\n**Requisitos de construcción del mazo** (no cuentan para el tamaño del mazo): Silbato del capitán, El chotacabras del alféizar y 1 debilidad básica al azar.',
  historia: 'Ruth remienda redes desde los nueve años. Cuando los pájaros empezaron a posarse en los tejados, fue la única que se atrevió a contarlos cada noche. Siempre había uno más.' };
const EJ_JUGADOR = [
  ['apoyo', { suya: true, titulo: 'Silbato del capitán', subtitulo: 'Todavía suena', unico: 'unico', nivel: '', coste: '2', iconos: 'voluntad agilidad comodin', ranura: 'Accesorio', rasgos: 'Objeto. Reliquia.', ilustracion: EJ_IMG('Silbato del capitan'), texto: 'Solo para el mazo de Ruth Pike.\n[libre] Agota el Silbato del capitán: mueve a tu lugar un enemigo sin enfrentar que esté en un lugar conectado, y obtienes +2 [combate] hasta el final de la ronda.' }],
  ['debilidad_enemigo', { suya: true, titulo: 'El chotacabras del alféizar', rasgos: 'Criatura.', combate: '2', vida: '2', evitar: '4', herida: '0', horror: '1', ilustracion: EJ_IMG('El chotacabras del alfeizar'), texto: '**Presa** – Solo Ruth Pike.\nCazador.\nMientras esté en tu lugar, obtienes –1 [voluntad].' }],
  ['apoyo', { clase: 'Guardián', titulo: 'Farol tapado', coste: '2', iconos: 'intelecto', ranura: 'Mano', rasgos: 'Objeto. Herramienta.', ilustracion: EJ_IMG('Farol tapado'), texto: '[accion] Agota el Farol tapado: **Investigar.** Tu lugar obtiene –1 al velo para esta investigación.' },
    [{ nivel: '2', coste: '1', iconos: 'intelecto comodin', texto: '[accion] Agota el Farol tapado: **Investigar.** Tu lugar obtiene –2 al velo para esta investigación. Si la superas, evita a un enemigo enfrentado a ti.' }]],
  ['apoyo', { clase: 'Rebelde', titulo: 'Pistola de bengalas', coste: '3', iconos: 'agilidad', ranura: 'Mano', rasgos: 'Objeto. Arma.', ilustracion: EJ_IMG('Pistola de bengalas'), texto: 'Usos (2 municiones).\n[accion] Gasta 1 munición: **Luchar.** Obtienes +2 [combate] para este ataque. Si lo superas, evita al enemigo atacado.' }],
  ['evento', { clase: 'Místico', titulo: 'Niebla de la marisma', coste: '1', iconos: 'voluntad agilidad', rasgos: 'Hechizo.', ilustracion: EJ_IMG('Niebla de la marisma'), texto: 'Rápido. Juega esta carta durante tu turno.\nEvita automáticamente a un enemigo que no sea *Élite* en tu lugar y muévete a un lugar conectado.' },
    [{ nivel: '3', coste: '0', texto: 'Rápido. Juega esta carta durante el turno de cualquier investigador.\nEvita automáticamente a cada enemigo que no sea *Élite* en tu lugar. Cada investigador en tu lugar puede moverse a un lugar conectado.' }]],
  ['habilidad', { clase: 'Buscador', titulo: 'Diario del capitán', iconos: 'intelecto voluntad', rasgos: 'Práctica.', ilustracion: EJ_IMG('Diario del capitan Thorne'), texto: 'Si esta prueba de habilidad tiene éxito, mira las 3 primeras cartas de tu mazo. Roba 1 y devuelve las demás en el orden que quieras.' }],
];
// Textos de la guía: introducción, preparación, aviso (el suyo de siempre) y las tres resoluciones
const EJ_GUIA = [
  'En Gannet Point no canta ningún pájaro. Hay cientos: en los tejados, en las barcas, en la verja del cementerio. Miran.\nHabéis venido al funeral del farero. El ataúd está cerrado con clavos nuevos y nadie quiere decir por qué.',
  'Pon en juego los 3 lugares. Cada investigador empieza en el Mesón La Gaviota Tuerta.\nAparta a La Vieja Gris y a Tobias Crane, fuera de juego.',
  '',
  'Las luces del pueblo se apagan una a una. Lee la **Resolución 2**.',
  'Tobias Crane enciende el faro y las aves levantan el vuelo a la vez. Cada investigador obtiene 2 de experiencia.',
  'Por la mañana la plaza está cubierta de plumas y no queda nadie que las barra. Cada investigador sufre 1 trauma mental.',
];
// Va el último, en la guía A4 y en la de tamaño carta: la norma de FFG para creaciones de fans pide decir en qué juego se basa y llevar su aviso
const EJ_AVISO = '# Aviso legal\nEscenario no oficial hecho por fans, sin ánimo de lucro. Basado en *Arkham Horror: El juego de cartas*, ® y © 2026 Fantasy Flight Games. Arkham Horror es una marca registrada de Fantasy Flight Games, que no ha producido, patrocinado ni aprobado este escenario.';
const ejDatos = (d, extra) => { const o = { ilustrador: 'Z-Image-Turbo (IA)', ...d, ...extra }; delete o.suya; return o; };

// El ejemplo va en los dos idiomas: las traducciones están en EJEMPLO_EN (muestras-en.js). El nombre del proyecto y el de la colección, en el del programa
const ejEN = s => EJEMPLO_EN[s] || MUESTRA_EN[s];
function ejemploEN() {
  P.nodes.forEach(n => {
    if (n.kind === 'coleccion') { if (INTERFAZ === 'en') n.props.nombre = ejEN(n.props.nombre) || n.props.nombre; return; }
    if (isCard(n)) for (const [k, v] of Object.entries(n.props.data)) if (TRADUCIBLES.has(sinB(k)) && EJEMPLO_EN[v]) ponEN(n, k, EJEMPLO_EN[v]);
  });
  if (P.guia) [P.guia, ...P.guia.secciones].forEach(o => { for (const k of ['titulo', 'texto']) if (EJEMPLO_EN[o[k]]) o[k + '_en'] = EJEMPLO_EN[o[k]]; });
  if (INTERFAZ === 'en') P.nombre = ejEN(P.nombre) || P.nombre;
}
function exampleProject() {
  P = { version: 9, cap01: 1, library: {}, nodes: [], links: [], view: { x: 30, y: 140, z: 0.55 }, tipos: {}, mapa: { pos: {}, edges: [] }, historia: { pos: {}, edges: [] } };
  P.nombre = 'Ejemplo Gannet Point'; ensureTipos();
  const add = (k, x, y, data = {}, extra = {}) => { const n = newGNode(k, x, y, CARD_TYPES[k] ? { data, ...extra } : data); P.nodes.push(n); return n; };
  const ref = add('referencia', 40, 120, { titulo: 'La luz de Gannet Point' }, { copyright: '© 2026 Fan-made', inicio: 1, cifras: 0, icono: 'Icono Gannet Faro' });
  ensureGroups(true);
  const col = add('coleccion', groupNode('historia').x + 700, groupNode('historia').y + 60, { nombre: 'Aves de la costa', icono: 'Icono Conjunto' });
  addLink(col.id, ref.id, 'colecciones');
  const lugares = {}, planes = [];
  for (const [kind, d, a] of EJ_ESCENARIO) {
    const n = add(kind, 0, 0, ejDatos(d)); if (a === 'aves') setCardColeccion(n, col.id);
    if (kind === 'lugar') lugares[a] = n; if (kind === 'plan') planes.push(n);
  }
  board('historia').edges.push({ id: uid(), from: planes[0].id, to: planes[1].id });
  const m = board('mapa'); m.pos[lugares.iglesia.id] = { x: 300, y: 40 }; m.pos[lugares.meson.id] = { x: 60, y: 480 }; m.pos[lugares.muelle.id] = { x: 540, y: 480 };
  for (const [kind, , a, con] of EJ_ESCENARIO) if (kind === 'lugar') con.forEach(b => m.edges.push({ id: uid(), from: lugares[a].id, to: lugares[b].id, both: true }));
  P.guia = null; const G = guia(); G.titulo = 'La luz de Gannet Point'; G.cuerpo = 10;
  G.secciones.forEach((s, i) => { s.texto = EJ_GUIA[i]; }); G.secciones.push(Object.assign(guiaSec('texto', { texto: EJ_AVISO }), { nuevaC: false }));
  P.view = { x: 25, y: 60 - Math.min(...P.nodes.map(n => n.y)) * 0.7, z: 0.7 };
  ensureSimbolos(); invalidate();
}
function exampleInv() {
  proyectoInv(); P.nombre = 'Ejemplo Ruth Pike'; referencias()[0].props.icono = 'Icono Gannet Faro';
  const add = (kind, data, props = {}) => { const n = newGNode(kind, 0, 0, { data, ...props }); P.nodes.push(n); return n; };
  const inv = add('personaje', ejDatos(EJ_INVESTIGADORA));
  for (const [kind, d, mejoras = []] of EJ_JUGADOR) {
    const c = add(kind, ejDatos(d, d.suya ? {} : { nivel: '0' }), d.suya ? { deInv: inv.id } : {});
    mejoras.forEach(x => add(kind, { ...x }, { mejoraDe: c.id }));
  }
  invalidate();
}
// Carga el ejemplo. Lo que hubiera abierto se guarda antes en las copias de seguridad; si no se puede guardar, no se toca nada
async function cargaEjemplo() {
  const hay = P.nodes.some(n => CARD_TYPES[n.kind] && n.kind !== 'referencia') || Object.keys(P.library || {}).length;
  if (hay) {
    if (!confirm(SERVER ? '¿Abrir el proyecto de ejemplo? El que tienes ahora se guarda antes: lo encuentras en Abrir → Copias de seguridad.' : '¿Cargar el proyecto de ejemplo? Se sustituye el actual.')) return;
    if (SERVER) { await backup(true); if (snapshot() !== lastBackup) return alert('No se ha podido guardar una copia de tu proyecto, así que no se ha cambiado nada. Guárdalo y vuelve a probar.'); }
  }
  leaveCardEdit(); INV ? exampleInv() : exampleProject(); ejemploEN();
  if (!WEB) try { const j = localStorage.getItem('arkham.marcos'), c = localStorage.getItem('arkham.capitulo'); if (j) P.marcos = j; if (c) P.capitulo = c; } catch (e) {} // los marcos con los que trabajas
  P.abierto = idAbierto(); L.lastCard = null; G.sel = null; G.thumbCache.clear(); BD.cache.clear(); commit();
  copiaHecha(); // el ejemplo sin tocar no hace falta descargarlo
  $('#pname').value = P.nombre; anchoNombre(); setTab(INV ? 'invest' : 'nodos'); pintaMarcos(); status('Proyecto de ejemplo abierto. Cambia lo que quieras: es solo tuyo');
}

// ---------- Maquetador: ver la plantilla con otras cartas, sin cambiar la plantilla ----------
const EJ_MAQ = {}; // id de la plantilla -> qué carta se ve ('' = los textos de la plantilla)
const EJ_LARGO = '**Revelación** – Haz una prueba de [voluntad] (4). Por cada punto por el que falles, elige entre recibir 1 de daño, recibir 1 de horror o descartar 1 carta de tu mano.\n[accion] [accion]: Haz una prueba de [intelecto] (3) o de [combate] (3). Si la superas, descarta esta carta y obtienes 1 pista de tu lugar.\n**Obligado** – Al final de la ronda: si hay algún enemigo *Élite* en un lugar conectado, coloca 1 de perdición en el Plan actual.';
function ejemplosDe(tipo) {
  const l = [...EJ_ESCENARIO, ['personaje', EJ_INVESTIGADORA], ...EJ_JUGADOR.flatMap(([k, d, mej = []]) => [[k, d], ...mej.map(x => [k, { ...d, ...x }])])].filter(([k]) => k === tipo)
    .map(([, d]) => ({ nombre: d.titulo + (d.nivel > 0 ? ` (nivel ${d.nivel})` : ''), datos: ejDatos(d) }));
  if (INTERFAZ === 'en') l.forEach(e => { e.nombre = e.nombre.replace(/^(.*?)(?: \(nivel (\d)\))?$/, (_, n, v) => (ejEN(n) || n) + (v ? ` (level ${v})` : '')); });
  const t = P.tipos[plActual()]?.props.defaults || {};
  if (tipo !== 'portada' && 'texto' in t) l.push({ nombre: 'Prueba con textos largos', datos: { titulo: 'El extraño caso del farero de Gannet Point', texto: EJ_LARGO, ...('texto_b' in t ? { titulo_b: 'El extraño caso del farero de Gannet Point', texto_b: EJ_LARGO } : {}) } });
  return l;
}
// Con el programa en inglés, el Maquetador enseña en inglés los textos de muestra y los del ejemplo. Lo que has escrito tú no cambia
function muestraMaq(d) { if (MAQ && INTERFAZ === 'en') for (const k in d) d[k] = EJEMPLO_EN[d[k]] || fijoEN(k, d[k]) || d[k]; return d; }
const ejemploMaq = t => MAQ && L.tplId === t.id && EJ_MAQ[plActual()] != null ? ejemplosDe(t.tipo)[EJ_MAQ[plActual()]]?.datos : null;
function ejemplosMaqHTML(t) {
  const l = ejemplosDe(t.tipo), v = EJ_MAQ[plActual()]; if (!l.length) return '';
  return `<label class="ejmaq" title="Solo cambia lo que ves: sirve para probar la plantilla con cartas de verdad. No se guarda en la plantilla">🃏 Ver con <select data-ejmaq><option value="">Textos de la plantilla</option>${l.map((e, i) => `<option value="${i}"${v === i ? ' selected' : ''}>${esc(e.nombre)}</option>`).join('')}</select></label>`;
}
function ponEjemploMaq(v) { const id = plActual(); closeInPlace(true); if (v === '') delete EJ_MAQ[id]; else EJ_MAQ[id] = +v; refresh(); barraMaq(); }
