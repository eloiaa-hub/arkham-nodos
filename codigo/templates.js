// Plantillas de carta. Cada plantilla es una lista de NODOS (de abajo arriba).
// Coordenadas en píxeles a 300 ppp sobre una carta de 739 x 1049 (62,6 x 88,8 mm).
// Los textos pueden usar {campo} para enlazar con los "Datos" de la carta.
// Marcos: diseños vectoriales propios y sencillos (fan-made), no copiados de cartas oficiales.

const CARD_W = 739, CARD_H = 1049;

let _nid = 1;
function uid() { return 'n' + Date.now().toString(36) + (_nid++).toString(36); }

function N(type, name, x, y, w, h, props = {}) {
  const base = { id: uid(), type, name, x, y, w, h, rot: 0, opacity: 1, visible: true, locked: false };
  const defaults = {
    text: { text: '', font: 'Arno', weight: 400, italic: false, size: 28, color: '#1d1a17', align: 'left', valign: 'top',
            lineHeight: 1.15, letterSpacing: 0, uppercase: false, autofit: false, paraSpacing: 0.35, shadow: '' },
    shape: { kind: 'rect', d: '', vbW: w, vbH: h, fill: '#e8dcc2', stroke: 'none', strokeWidth: 0, radius: 0, texture: 0, evenodd: false },
    image: { src: '', fit: 'cover', posX: 50, posY: 50, scale: 1 },
    icon: { src: '', glyph: '', color: '#1d1a17', repeat: '1', gap: 4 },
  }[type];
  return Object.assign(base, defaults, props);
}

const INK = '#1d1a17';
const PARCH = '#e9dcc4';

function footer(pal, y = 1003) {
  return [
    N('shape', 'Pie (fondo)', 0, y, CARD_W, CARD_H - y, { fill: pal.frame, locked: true }),
    N('text', 'Ilustrador', 34, y + 6, 260, 36, { text: 'Ilus. {ilustrador}', size: 17, weight: 700, color: pal.foot, valign: 'middle' }),
    N('text', 'Copyright', 250, y + 6, 240, 36, { text: '{copyright}', size: 17, weight: 700, color: pal.foot, align: 'center', valign: 'middle' }),
    N('text', 'Conjunto / nº', 450, y + 6, 255, 36, { text: '{posicion}   {numero}', size: 17, weight: 700, color: pal.foot, align: 'right', valign: 'middle' }),
  ];
}

function frameBorder(pal, inset = 22) {
  // Marco exterior: rectángulo menos rectángulo interior (evenodd)
  const i = inset, W = CARD_W, H = CARD_H;
  return N('shape', 'Marco exterior', 0, 0, W, H, {
    kind: 'path', evenodd: true, vbW: W, vbH: H, fill: pal.frame, locked: true,
    d: `M0,0 H${W} V${H} H0 Z M${i},${i} V${H - i} H${W - i} V${i} Z`,
  });
}

function setIcon(x, y, size, pal) {
  return [
    N('shape', 'Círculo del set', x, y, size, size, { kind: 'ellipse', fill: PARCH, stroke: pal.frame, strokeWidth: 5, texture: 0.4 }),
    N('icon', 'Icono del set', x + size * 0.2, y + size * 0.2, size * 0.6, size * 0.6, { src: '{icono_set}' }),
  ];
}

function treachery(pal, weakness) {
  const nodes = [
    N('image', 'Ilustración', 0, 0, CARD_W, 640, { src: '{ilustracion}' }),
    N('shape', 'Marco del arte', 0, 0, CARD_W, 640, {
      kind: 'path', evenodd: true, fill: pal.frame, locked: true, vbW: CARD_W, vbH: 640,
      d: 'M0,0 H739 V640 H0 Z M26,26 V600 H713 V26 Z',
    }),
    N('shape', 'Ornamento esquinas', 0, 0, CARD_W, 200, {
      kind: 'path', fill: pal.frame, locked: true, vbW: CARD_W, vbH: 200,
      d: 'M26,26 H140 C90,40 50,80 26,150 Z M713,26 H599 C649,40 689,80 713,150 Z',
    }),
    N('shape', 'Pergamino', 0, 560, CARD_W, 489, {
      kind: 'path', fill: `radial:${pal.parch},${pal.parchEdge}`, stroke: pal.frame, strokeWidth: 6, texture: 0.55, locked: true,
      vbW: CARD_W, vbH: 489, d: 'M-5,60 C170,60 220,8 369.5,8 C519,8 569,60 744,60 V495 H-5 Z',
    }),
    ...setIcon(324, 472, 92, pal),
    N('shape', 'Pastilla de tipo', 259, 560, 221, 40, { fill: pal.pill, stroke: pal.frame, strokeWidth: 4, radius: 20 }),
    N('text', 'Tipo', 259, 560, 221, 40, { text: '{tipo}', size: 23, weight: 700, uppercase: true, letterSpacing: 4, align: 'center', valign: 'middle' }),
    N('shape', 'Cinta del título', 70, 612, 599, 74, {
      kind: 'path', fill: pal.pill, stroke: pal.frame, strokeWidth: 4, texture: 0.3, vbW: 599, vbH: 74,
      d: 'M2,8 L40,2 H559 L597,8 L572,37 L597,66 L559,72 H40 L2,66 L27,37 Z',
    }),
    N('text', 'Título', 100, 612, 539, 74, { text: '{titulo}', font: 'Teutonic', size: 52, align: 'center', valign: 'middle', autofit: true }),
  ];
  let ty = 692;
  if (weakness) {
    nodes.push(
      N('shape', 'Pastilla debilidad', 249, 690, 241, 34, { fill: pal.frame, radius: 4 }),
      N('text', 'Subtipo', 249, 690, 241, 34, { text: '{subtipo}', size: 20, weight: 700, uppercase: true, letterSpacing: 3, align: 'center', valign: 'middle', color: pal.pill }),
    );
    ty = 728;
  }
  nodes.push(
    N('text', 'Rasgos', 60, ty, 619, 36, { text: '{rasgos}', size: 27, weight: 700, italic: true, align: 'center', valign: 'middle' }),
    N('text', 'Texto de reglas', 56, ty + 40, 627, 990 - ty - 40, { text: '{texto}\n>{ambientacion}', size: 29, autofit: true }),
    ...footer(pal),
  );
  return nodes;
}

function enemy(pal) {
  const shield = 'M0,0 H130 L120,70 L65,104 L10,70 Z';
  return [
    N('image', 'Ilustración', 0, 540, CARD_W, 509, { src: '{ilustracion}' }),
    N('shape', 'Pergamino', 0, 0, CARD_W, 640, {
      kind: 'path', fill: `radial:${pal.parch},${pal.parchEdge}`, stroke: pal.frame, strokeWidth: 6, texture: 0.55, locked: true,
      vbW: CARD_W, vbH: 640, d: 'M-5,-5 H744 V560 C580,560 520,632 369.5,632 C219,632 159,560 -5,560 Z',
    }),
    frameBorder(pal, 18),
    N('shape', 'Barra del título', 18, 18, 703, 62, { fill: pal.frame }),
    N('text', 'Título', 80, 18, 579, 62, { text: '{titulo}', font: 'Teutonic', size: 50, align: 'center', valign: 'middle', color: pal.pill, autofit: true }),
    N('shape', 'Escudo combate', 165, 88, 130, 104, { kind: 'path', d: shield, vbW: 130, vbH: 104, fill: '#7a2a1c', stroke: pal.frame, strokeWidth: 4, texture: 0.4 }),
    N('shape', 'Escudo vida', 304, 82, 131, 120, { kind: 'path', d: 'M0,0 H131 L65.5,120 Z', vbW: 131, vbH: 120, fill: '#2d2622', stroke: pal.frame, strokeWidth: 4, texture: 0.3 }),
    N('shape', 'Escudo evitar', 444, 88, 130, 104, { kind: 'path', d: shield, vbW: 130, vbH: 104, fill: '#2f5a33', stroke: pal.frame, strokeWidth: 4, texture: 0.4 }),
    N('text', 'Combate', 165, 88, 130, 80, { text: '{combate}', font: 'Bolton', size: 64, color: PARCH, align: 'center', valign: 'middle' }),
    N('text', 'Vida', 304, 82, 131, 76, { text: '{vida}', font: 'Bolton', size: 64, color: PARCH, align: 'center', valign: 'middle' }),
    N('text', 'Evitar', 444, 88, 130, 80, { text: '{evitar}', font: 'Bolton', size: 64, color: PARCH, align: 'center', valign: 'middle' }),
    N('icon', 'Icono combate', 118, 112, 44, 44, { glyph: 'd', color: '#7a2a1c' }),
    N('icon', 'Icono evitar', 578, 112, 44, 44, { glyph: 's', color: '#2f5a33' }),
    N('text', 'Rasgos', 60, 206, 619, 36, { text: '{rasgos}', size: 27, weight: 700, italic: true, align: 'center', valign: 'middle' }),
    N('text', 'Texto de reglas', 66, 246, 607, 222, { text: '{texto}\n>{ambientacion}', size: 29, autofit: true }),
    N('text', 'Victoria', 60, 470, 619, 40, { text: '{victoria}', size: 29, weight: 700, align: 'center', valign: 'middle' }),
    N('icon', 'Herida', 200, 540, 40, 50, { src: 'Herida', repeat: '{herida}', gap: 4 }),
    N('icon', 'Horror', 430, 545, 52, 42, { src: 'horror', repeat: '{horror}', gap: 4 }),
    ...setIcon(324, 512, 92, pal),
    N('shape', 'Pastilla de tipo', 284, 600, 171, 38, { fill: pal.pill, stroke: pal.frame, strokeWidth: 4, radius: 19 }),
    N('text', 'Tipo', 284, 600, 171, 38, { text: '{tipo}', size: 22, weight: 700, uppercase: true, letterSpacing: 4, align: 'center', valign: 'middle' }),
    ...footer(pal),
  ];
}

function scenario(pal) {
  const rows = [['Craneo', 'craneo'], ['Sectario', 'sectario'], ['Tablilla', 'tablilla'], ['Antiguos', 'antiguo']];
  const nodes = [
    N('shape', 'Pergamino', 0, 0, CARD_W, CARD_H, { fill: `radial:${pal.parch},${pal.parchEdge}`, texture: 0.6, locked: true }),
    frameBorder(pal, 24),
    N('shape', 'Banda superior', 0, 0, CARD_W, 70, {
      kind: 'path', fill: pal.frame, locked: true, vbW: CARD_W, vbH: 70,
      d: 'M0,0 H739 V60 C600,60 560,40 369.5,40 C179,40 139,60 0,60 Z',
    }),
    ...setIcon(329, 92, 82, pal),
    N('text', 'Título', 70, 182, 599, 72, { text: '{titulo}', font: 'Teutonic', size: 58, align: 'center', valign: 'middle', autofit: true }),
    N('shape', 'Subrayado', 200, 256, 339, 4, { fill: pal.frame }),
    N('text', 'Dificultad', 70, 266, 599, 36, { text: '{dificultad}', size: 23, weight: 700, uppercase: true, letterSpacing: 2, align: 'center', valign: 'middle' }),
  ];
  rows.forEach(([png, key], i) => {
    const y = 330 + i * 158;
    nodes.push(
      N('icon', 'Ficha ' + key, 84, y, 96, 96, { src: png }),
      N('text', 'Texto ' + key, 200, y - 6, 470, 140, { text: '{' + key + '}', size: 29, valign: 'middle', autofit: true }),
    );
  });
  nodes.push(...footer(pal, 990));
  return nodes;
}

function scenarioBack(pal) {
  return scenario(pal).filter(x => x.name !== 'Ilustrador').map(n => {
    if (n.type === 'text' && /\{(dificultad|craneo|sectario|tablilla|antiguo)\}/.test(n.text)) n.text = n.text.replace(/\{(\w+)\}/, '{$1_b}');
    return n;
  });
}

// Estructura de tus cartas: ambientación al fondo, tu marco con hueco transparente encima, textos e iconos fijos.
function ownFrame(pal) {
  return [
    N('image', 'Imagen de ambientación', 0, 0, CARD_W, 640, { src: '{ilustracion}' }),
    N('image', 'Marco (pieza con hueco)', 0, 0, CARD_W, CARD_H, { src: '{marco}', fit: 'stretch', locked: true }),
    N('text', 'Nombre', 100, 612, 539, 74, { text: '{titulo}', font: 'Teutonic', size: 52, align: 'center', valign: 'middle', autofit: true }),
    N('text', 'Tipo', 259, 560, 221, 40, { text: '{tipo}', size: 23, weight: 700, uppercase: true, letterSpacing: 4, align: 'center', valign: 'middle' }),
    N('text', 'Rasgos', 60, 692, 619, 36, { text: '{rasgos}', size: 27, weight: 700, italic: true, align: 'center', valign: 'middle' }),
    N('text', 'Texto de reglas', 56, 732, 627, 258, { text: '{texto}\n>{ambientacion}', size: 29, autofit: true }),
    N('icon', 'Icono del set', 342, 490, 56, 56, { src: '{icono_set}' }),
    N('icon', 'Herida', 60, 940, 40, 50, { src: 'Herida', repeat: '{herida}', gap: 4 }),
    N('icon', 'Horror', 630, 945, 52, 42, { src: 'horror', repeat: '{horror}', gap: 4 }),
    N('text', 'Ilustrador', 34, 1009, 260, 36, { text: 'Ilus. {ilustrador}', size: 17, weight: 700, color: pal.foot, valign: 'middle' }),
    N('text', 'Copyright', 250, 1009, 240, 36, { text: '{copyright}', size: 17, weight: 700, color: pal.foot, align: 'center', valign: 'middle' }),
    N('text', 'Numeración', 450, 1009, 255, 36, { text: '{posicion}   {numero}', size: 17, weight: 700, color: pal.foot, align: 'right', valign: 'middle' }),
  ];
}

function back(src) {
  return [N('image', 'Trasera', 0, 0, CARD_W, CARD_H, { src, locked: true })];
}

const PALETTES = {
  encuentro: { frame: '#2b241e', parch: '#efe3cb', parchEdge: '#cdb48a', pill: '#f1e7d2', foot: '#e9dcc4' },
  debilidad: { frame: '#161616', parch: '#f1eeea', parchEdge: '#bdb7ae', pill: '#f4f1ec', foot: '#ececec' },
};

const TEMPLATES = {
  traicion: {
    label: 'Traición (encuentro)',
    data: {
      titulo: 'Niebla en la escalera', tipo: 'Traición', rasgos: 'Presagio.',
      texto: '**Revelación** – Pon Niebla en la escalera en juego en tu zona de amenaza.\nNo puedes moverte más de una vez por ronda.\n[accion]: Haz una prueba de [intelecto] (2). Si la superas, descarta Niebla en la escalera.',
      ilustracion: '', icono_set: 'escenario', ambientacion: '', grupo: 'Mi escenario', copias: '1', ilustrador: 'Tu nombre', copyright: '© 2026 Fan-made', posicion: '1/2', numero: '001',
    },
    build: () => treachery(PALETTES.encuentro, false),
    back: () => back('Trasera-Encuentros'),
  },
  debilidad: {
    label: 'Debilidad (traición)',
    data: {
      titulo: 'Página arrancada', tipo: 'Traición', subtipo: 'Debilidad', rasgos: 'Tarea.',
      texto: '**Revelación** – Pon Página arrancada en juego en tu zona de amenaza, y agota 1 de tus apoyos.\n[accion] [accion]: Descarta Página arrancada.',
      ilustracion: '', icono_set: 'escenario', ambientacion: '', grupo: 'Mi escenario', copias: '1', ilustrador: 'Tu nombre', copyright: '© 2026 Fan-made', posicion: '', numero: '002',
    },
    build: () => treachery(PALETTES.debilidad, true),
    back: () => back('Trasera-Jugador'),
  },
  enemigo: {
    label: 'Enemigo',
    data: {
      titulo: 'Criatura alada', tipo: 'Enemigo', rasgos: 'Monstruo. Niebla.', combate: '3', vida: '4', evitar: '3', herida: '1', horror: '2',
      texto: 'Cazador.\n**Obligado** – Cuando Criatura alada entre en un lugar con pistas: pon 1 de esas pistas en la reserva.',
      victoria: 'Victoria 1.', ilustracion: '', icono_set: 'escenario', ambientacion: '', grupo: 'Mi escenario', copias: '1', ilustrador: 'Tu nombre', copyright: '© 2026 Fan-made', posicion: '2/4', numero: '003',
    },
    build: () => enemy(PALETTES.encuentro),
    back: () => back('Trasera-Encuentros'),
  },
  escenario: {
    label: 'Referencia de escenario',
    data: {
      titulo: 'Mi escenario', dificultad: 'Fácil / Normal', icono_set: 'escenario',
      craneo: '–X. X es el número de lugares sin revelar.',
      sectario: '–2. Si estás enfrentado a un enemigo *Sectario*, revela una ficha del caos adicional.',
      tablilla: '–3. Prepara cada enemigo *Sectario* enfrentado a ti.',
      antiguo: '–4. Si fallas, tu investigador recibe 1 de daño.',
      dificultad_b: 'Difícil / Experto',
      craneo_b: '–X. X es el número de lugares sin revelar, más 1.',
      sectario_b: '–3. Si estás enfrentado a un enemigo *Sectario*, revela dos fichas del caos adicionales.',
      tablilla_b: '–4. Prepara cada enemigo *Sectario* y enfréntalo a ti.',
      antiguo_b: '–5. Si fallas, recibes 1 de daño y 1 de horror.',
      copyright: '© 2026 Fan-made', posicion: '1/5', numero: '004', ilustrador: '', grupo: 'Referencia', copias: '1',
    },
    build: () => {
      const n = scenario(PALETTES.encuentro);
      return n.filter(x => x.name !== 'Ilustrador');
    },
    back: () => scenarioBack(PALETTES.encuentro),
  },
  trasera_jugador: { label: 'Trasera de jugador', data: {}, build: () => back('Trasera-Jugador') },
  trasera_encuentro: { label: 'Trasera de encuentro', data: {}, build: () => back('Trasera-Encuentros') },
  marco_propio: {
    label: 'Con mi marco (piezas propias)',
    data: {
      titulo: 'Nombre de la carta', tipo: 'Traición', rasgos: 'Rasgo.', texto: '**Revelación** – Texto de la carta con [voluntad] iconos.', ambientacion: 'Texto de ambientación en cursiva.',
      ilustracion: '', marco: 'Marco-ejemplo', icono_set: 'escenario', herida: '0', horror: '0', grupo: 'Mi escenario', copias: '1',
      ilustrador: 'Tu nombre', copyright: '© 2026 Fan-made', posicion: '1/1', numero: '1',
    },
    build: () => ownFrame(PALETTES.encuentro),
    back: () => back('Trasera-Encuentros'),
  },
  vacia: { label: 'Vacía', data: { titulo: 'Nueva carta' }, build: () => [N('shape', 'Fondo', 0, 0, CARD_W, CARD_H, { fill: PARCH, texture: 0.5 })] },
};

// Iconos de la fuente AH_LCG_v3 (según el mapa de símbolos subido). Uso en el texto: [voluntad]
const GLYPH_PT = 9, GLYPH_RAISE = 0.75; // [porinvestigador] junto a las cifras: 9 pt y alto, con su parte de arriba a la altura de la cifra (Eloi, como las cartas oficiales)
const GLYPH_LBL = { porinvestigador: 'por investigador', comodin: 'comodín', accion: 'acción', reaccion: 'reacción', craneo: 'cráneo', guardian: 'guardián', mistico: 'místico', antiguo: 'antiguo', bendicion: 'bendición', maldicion: 'maldición' };
const GLYPHS = {
  voluntad: 'a', sectario: 'b', antiguo: 'c', combate: 'd', buscador: 'e', intelecto: 'f', comodin: 'g',
  porinvestigador: 'h', accion: 'i', debilidad: 'j', unico: 'k', craneo: 'n', guardian: 'q', superviviente: 'r',
  agilidad: 's', rebelde: 't', libre: 'u', tablilla: 'v', mistico: 'w', arcano: 'x', reaccion: 'y', fracaso: 'z', bendicion: 'l', maldicion: 'm',
};

// ---- TRAICIÓN según las especificaciones de Eloi (lienzo 813x1124 con 37 px ≈ 3,1 mm de sangrado) ----
const PT = 300 / 72; // 1 pt en px a 300 ppp
function traicionEloi() {
  const B = 37; // sangrado
  const white = '#ffffff';
  const foot = (name, text, x, w, align, weight) => N('text', name, x, 1048, w, 30, { text, size: 4.45 * PT, weight, color: white, align, valign: 'baseline', base: 20.2 });
  return [
    N('image', 'Imagen de fondo', 0, 0, 813, 1124, { src: '{ilustracion}', fit: 'cover' }), // imágenes de fondo a 813x1124 (con sangrado)
    N('image', 'Marco (Traicion_base)', 0, 0, 813, 1124, { src: '{marco}', fit: 'stretch', locked: true }),
    N('icon', 'Icono de conjunto', 381, 540, 58, 56, { src: '{icono_set}' }),
    N('text', 'Tipo de carta', 256, 590.4, 300, 44, { text: '{tipo}', size: 6 * PT, uppercase: true, letterSpacing: 1.5, align: 'center', valign: 'baseline', base: 35 }),
    N('text', 'Nombre', 106, 635.7, 600, 70, { text: '{titulo}', font: 'Teutonic', size: 12 * PT, align: 'center', valign: 'baseline', base: 55, autofit: true }),
    N('text', 'Rasgo', 106, 701.1, 600, 44, { text: '{rasgos}', size: 7.5 * PT, weight: 700, italic: true, align: 'center', valign: 'baseline', base: 35 }),
    N('text', 'Texto', 93, 740, 634, 290, { text: '{texto}\n>{ambientacion}', size: 8.5 * PT, lineHeight: 1.0, paraSpacing: 0.254, valign: 'baseline', base: 34.8, autofit: true }),
    foot('Autor', 'Illus. {ilustrador}', 71, 300, 'left', 600),
    foot('Copyright', '{copyright}', 256, 300, 'center', 700),
    foot('Nº en el conjunto', '{posicion}', 566, 100, 'center', 700),
    N('icon', 'Icono de escenario', 672, 1054, 26, 26, { src: '{icono_escenario}', tint: white }),
    foot('Nº único', '{numero}{cara}', 702, 90, 'left', 700),
  ];
}
TEMPLATES.traicion_eloi = {
  label: 'TRAICIÓN',
  size: { w: 813, h: 1124, bleed: 37 },
  data: {
    tipo: 'Traición', titulo: 'Niebla en la escalera', rasgos: 'Presagio.',
    texto: '**Revelación** – Pon Niebla en la escalera en juego en tu zona de amenaza.\nNo puedes moverte más de una vez por ronda.\n[accion]: Haz una prueba de [intelecto] (2). Si la superas, descarta Niebla en la escalera.',
    ambientacion: '', ilustracion: '', marco: 'Traicion_base', icono_set: 'Icono Conjunto', icono_escenario: 'Icono Escenario',
    ilustrador: 'Nombre del ilustrador', copyright: '© 2026 Fan-made', posicion: '1/1', numero: '1', copias: '1',
  },
  build: traicionEloi,
  back: () => [N('image', 'Trasera', 0, 0, 813, 1124, { src: '{trasera}', fit: 'stretch', locked: true })],
};

// ---- ENEMIGO y ENEMIGO ÚNICO según las piezas y PDF de Eloi (lienzo 812x1122 con 37 px de sangrado) ----
// Medidas tomadas de ENEMIGO NORMAL.pdf y UNICO EJEMPLO.pdf (posiciones del PDF + sangrado).
// Herida y horror: capas de icono que se repiten {herida} / {horror} veces. La caja de la capa es la del PRIMER icono;
// cada copia se desplaza «Paso X / Paso Y» (siguen la curva del marco: hacia fuera y un poco hacia arriba).
function enemigoEloi(unico) {
  const ink = '#231f20', white = '#ffffff';
  const foot = (name, text, x, w, align, weight) => N('text', name, x, 1048, w, 30, { text, size: 4.45 * PT, weight, color: white, align, valign: 'baseline', base: 19.6 });
  const stat = (name, field, cx, size, base) => N('text', name, cx - 70, 130, 140, 90, { text: `{${field}}`, font: 'Bolton', size: size * PT, color: '#f5ebdb', stroke: ink, strokeWidth: 4.2, align: 'center', valign: 'baseline', base: base - 130, glyphScale: +(9 / size).toFixed(3), glyphRaise: GLYPH_RAISE, glyphTop: true });
  const top = unico ? [
    N('text', 'Nombre', 104, 34, 600, 80, { text: '[unico]{titulo}', font: 'Teutonic', size: 10.83 * PT, color: ink, glyphScale: 0.8, align: 'center', valign: 'baseline', base: 57.8, autofit: true }),
    N('text', 'Subtítulo', 105, 100, 600, 44, { text: '{subtitulo}', size: 6.9 * PT, weight: 600, color: ink, align: 'center', valign: 'baseline', base: 30.6, autofit: true }),
  ] : [
    N('text', 'Nombre', 104, 30, 600, 80, { text: '{titulo}', font: 'Teutonic', size: 12.6 * PT, color: ink, align: 'center', valign: 'baseline', base: 57.4, autofit: true }),
  ];
  return [
    N('image', 'Imagen de fondo', 0, 0, 812, 1122, { src: '{ilustracion}', fit: 'cover' }),
    N('shape', 'Sombra del pie', 0, 1010, 812, 112, { fill: 'linear:#00000000,#0000008c', locked: true }),
    N('image', unico ? 'Marco (E_Unico)' : 'Marco (Enemigo_General)', 0, 0, 812, 1122, { src: '{marco}', fit: 'stretch', locked: true }),
    ...top,
    stat('Combate', 'combate', 270, 11, 192.1),
    stat('Vida', 'vida', 408, 13, 194.8),
    stat('Evitar', 'evitar', 547, 11, 192.1),
    N('text', 'Rasgo', 105, 230, 600, 44, { text: '{rasgos}', size: 7.5 * PT, weight: 700, italic: true, color: ink, align: 'center', valign: 'baseline', base: 35.5 }),
    N('text', 'Texto', 72, 270, 668, 248, { text: '{texto}\n>{ambientacion}', size: 8.5 * PT, color: ink, lineHeight: 1.0, paraSpacing: 0.254, valign: 'baseline', base: 34.2, autofit: true }),
    N('text', 'Victoria', 104, 520, 600, 50, { text: '{victoria}', size: 8.5 * PT, weight: 700, color: ink, align: 'center', valign: 'baseline', base: 37.3 }),
    N('icon', 'Icono de conjunto', 376, 577, 58, 56, { src: '{icono_set}' }),
    N('icon', 'Herida', 297, 603, 33, 41, { src: 'Herida', repeat: '{herida}', stepX: -43, stepY: -14 }),
    N('icon', 'Horror', 478, 607, 42, 34, { src: 'horror', repeat: '{horror}', stepX: 46, stepY: -14 }),
    N('text', 'Tipo de carta', 334, 630, 140, 44, { text: '{tipo}', size: 6 * PT, weight: 700, uppercase: true, letterSpacing: 0.5, color: ink, autofit: true, align: 'center', valign: 'baseline', base: 35.3 }),
    foot('Autor', 'Illus. {ilustrador}', 70, 300, 'left', 600),
    foot('Copyright', '{copyright}', 255, 300, 'center', 700),
    foot('Nº en el conjunto', '{posicion}', 565, 100, 'center', 700),
    N('icon', 'Icono de escenario', 671, 1054, 26, 26, { src: '{icono_escenario}', tint: white }),
    foot('Nº único', '{numero}{cara}', 701, 90, 'left', 700),
  ];
}
const ENEMIGO_DATA = {
  tipo: 'Enemigo', combate: '3', vida: '4', evitar: '3', herida: '1', horror: '2', victoria: 'Victoria 1.',
  ambientacion: '', ilustracion: '', icono_set: 'Icono Conjunto', icono_escenario: 'Icono Escenario',
  ilustrador: 'Nombre del ilustrador', copyright: '© 2026 Fan-made', posicion: '1/1', numero: '1', copias: '1',
};
TEMPLATES.enemigo_eloi = {
  label: 'ENEMIGO',
  size: { w: 812, h: 1122, bleed: 37 },
  data: { ...ENEMIGO_DATA, titulo: 'Centinela de la bruma', rasgos: 'Monstruo. Niebla.', marco: 'Enemigo_General',
    texto: 'Cazador.\n**Obligado** – Cuando Centinela de la bruma entre en un lugar con pistas: pon 1 de esas pistas en la reserva.' },
  build: () => enemigoEloi(false),
  back: () => [N('image', 'Trasera', 0, 0, 812, 1122, { src: '{trasera}', fit: 'stretch', locked: true })],
};
TEMPLATES.enemigo_unico_eloi = {
  label: 'ENEMIGO ÚNICO',
  size: { w: 812, h: 1122, bleed: 37 },
  data: { ...ENEMIGO_DATA, titulo: 'El Farero Mudo', subtitulo: 'Guardián de la costa', rasgos: 'Monstruo. Élite.', combate: '4', vida: '6[porinvestigador]', evitar: '5', herida: '2', horror: '2', victoria: 'Victoria 2.', marco: 'E_Unico',
    texto: 'Alerta.\n**Obligado** – Al final de la ronda: apaga 1 lugar conectado con El Farero Mudo (dale la vuelta a su cara sin revelar).' },
  build: () => enemigoEloi(true),
  back: () => [N('image', 'Trasera', 0, 0, 812, 1122, { src: '{trasera}', fit: 'stretch', locked: true })],
};

// ======================================================================================
// v0.6 · Tipos nuevos (REFERENCIA, PLAN, ACTO, LUGAR, DEBILIDAD) medidos de los PDF de Eloi.
// Sin marcos propios todavía: llevan un fondo provisional sencillo (fan-made) y una capa
// «Marco» que usa la pieza {marco} cuando exista (si no existe, no se dibuja).
// ======================================================================================
const INK2 = '#231f20', CREAM = '#f5ebdb', WHITE = '#ffffff';
const tx = (name, text, x, y, w, h, base, o = {}) => N('text', name, x, y, w, h, Object.assign({ text, size: 8.5 * PT, color: INK2, valign: 'baseline', base }, o));
const footP = (name, text, x, w, align, weight, y = 1048, base = 19.6) => N('text', name, x, y, w, 30, { text, size: 4.45 * PT, weight, color: WHITE, align, valign: 'baseline', base });
const statN = (name, text, cx, cy, size, base, ink = true) => N('text', name, cx - 70, cy, 140, 110, { text, font: 'Bolton', size: size * PT, color: ink ? CREAM : INK2, stroke: ink ? INK2 : '', strokeWidth: ink ? 4.2 : 0, align: 'center', valign: 'baseline', base, glyphScale: +(9 / size).toFixed(3), glyphRaise: GLYPH_RAISE, glyphTop: true });
const marcoN = (src = '{marco}', w = 812, h = 1122) => N('image', 'Marco', 0, 0, w, h, { src, fit: 'stretch', locked: true, hideMissing: true });
const pieOscuro = (w = 812, h = 1122) => N('shape', 'Sombra del pie', 0, h - 112, w, 112, { fill: 'linear:#00000000,#000000b0', locked: true });
// pie estándar de carta vertical (812x1122): ilustrador · © · 1/4 · icono de escenario · nº
function pieV(conAutor = true, conNumero = true) {
  return [
    ...(conAutor ? [footP('Autor', 'Illus. {ilustrador}', 70, 300, 'left', 600)] : []),
    footP('Copyright', '{copyright}', conAutor ? 255 : 83, 300, conAutor ? 'center' : 'left', 700),
    ...(conNumero ? [
      footP('Nº en la colección', '{posicion}', 565, 100, 'center', 700),
      N('icon', 'Icono de escenario', 671, 1054, 26, 26, { src: '{icono_escenario}', tint: WHITE }),
      footP('Nº único', '{numero}{cara}', 701, 90, 'left', 700)] : []),
  ];
}
const pergamino = (name, x, y, w, h, o = {}) => N('shape', name, x, y, w, h, Object.assign({ fill: '#e9dcc4', stroke: '#5a4630', strokeWidth: 4, radius: 18, texture: 0.5, locked: true }, o));

// ---------- REFERENCIA (marco REFERENCIA_base de Eloi, 812x1120) ----------
function referenciaCara(b) {
  const s = b ? '_b' : '';
  const rows = [0, 1, 2, 3].flatMap(i => {
    const cy = 400 + i * 152;
    return [
      N('icon', `Ficha ${i + 1}`, 133, cy - 42, 84, 84, { src: `{ficha${i + 1}}` }),
      tx(`Texto ficha ${i + 1}`, `{${['craneo', 'sectario', 'tablilla', 'antiguo'][i]}${s}}`, 228, cy - 75, 470, 150, 0, { valign: 'middle', lineHeight: 1.0, autofit: true }),
    ];
  });
  return [
    marcoN(b ? '{marco_b}' : '{marco}'),
    N('icon', 'Icono de escenario (grande)', 371, 152, 70, 70, { src: '{icono_escenario}', tint: INK2 }),
    tx('Nombre del escenario', '{titulo}', 106, 200, 600, 90, 68, { font: 'Teutonic', size: 14.68 * PT, align: 'center', autofit: true }),
    tx('Dificultad', `{dificultad${s}}`, 156, 280, 500, 44, 34, { size: 6 * PT, weight: 700, uppercase: true, align: 'center' }),
    ...rows,
    ...pieV(false, true),
  ];
}
TEMPLATES.referencia_eloi = {
  label: 'REFERENCIA', size: { w: 812, h: 1122, bleed: 37 }, faceNames: ['Fácil / Normal', 'Difícil / Experto'],
  data: {
    titulo: 'Mi escenario', dificultad: 'Fácil / Normal', dificultad_b: 'Difícil / Experto', marco: 'REFERENCIA_base', marco_b: 'REFERENCIA_base',
    ficha1: 'Craneo', ficha2: 'Sectario', ficha3: 'Tablilla', ficha4: 'Antiguos',
    craneo: '–X. X es el número de lugares sin revelar.', sectario: '–2. Si fallas, pon 1 de tus pistas en tu lugar.',
    tablilla: '–3. Si fallas, pierdes 1 recurso.', antiguo: '–4. Si fallas, recibe 1 de daño.',
    craneo_b: '–X. X es el número de lugares sin revelar, más 1.', sectario_b: '–3. Si fallas, pon 1 de tus pistas en tu lugar.',
    tablilla_b: '–4. Si fallas, pierdes 2 recursos.', antiguo_b: '–5. Si fallas, recibe 1 de daño y 1 de horror.',
    copyright: '© 2026 Fan-made', posicion: '', numero: '1', copias: '1', icono_escenario: 'Icono Escenario',
  },
  build: () => referenciaCara(false), back: () => referenciaCara(true),
};

// ---------- PLAN y ACTO (horizontales; marcos Plan_Base / Acto_Base 1124x814) ----------
// Anverso: libro abierto con el arte detrás (Plan: libro a la derecha; Acto: a la izquierda).
// Reverso (Plan_B_Base / Acto_B_Base): columna izquierda con icono de colección, etiqueta y título en vertical; texto largo a la derecha.
function historiaAnverso(acto) {
  // Posiciones de la guía de Eloi para el Acto (guia acto.tiff); el Plan es su espejo (libro a la derecha).
  const W = 1122, X = (x, w) => acto ? x : W - x - w;
  const cx = acto ? 562 : 553; // círculo de pistas (Acto) o de perdición (Plan) del marco
  const pie = acto ? [
    footP('Autor', 'Illus. {ilustrador}', 73, 260, 'left', 600, 737, 19),
    footP('Copyright', '{copyright}', 300, 200, 'center', 700, 737, 19),
    footP('Nº en la colección', '{posicion}', 468, 100, 'center', 700, 737, 19),
    N('icon', 'Icono de escenario', 577, 741, 24, 24, { src: '{icono_escenario}', tint: WHITE }),
    footP('Nº único', '{numero}{cara}', 611, 80, 'left', 700, 737, 19),
  ] : [
    footP('Autor', 'Illus. {ilustrador}', 470, 235, 'left', 600, 737, 19),
    footP('Copyright', '{copyright}', 708, 200, 'center', 700, 737, 19),
    footP('Nº en la colección', '{posicion}', 877, 100, 'center', 700, 737, 19),
    N('icon', 'Icono de escenario', 976, 741, 24, 24, { src: '{icono_escenario}', tint: WHITE }),
    footP('Nº único', '{numero}{cara}', 1029, 60, 'left', 700, 737, 19),
  ];
  return [
    N('image', 'Ilustración', 0, 0, 1122, 812, { src: '{ilustracion}', fit: 'cover' }),
    marcoN('{marco}', 1122, 812),
    tx('Plan/Acto y nº', '{etiqueta} {orden}{cara}', X(212, 200), 55, 200, 40, 30, { size: 7 * PT, weight: 600, align: 'center' }),
    N('icon', 'Icono de colección', X(284, 56), 96, 56, 56, { src: '{icono_set}' }),
    tx('Título', '{titulo}', X(62, 500), 145, 500, 75, acto ? 60 : 64, { font: 'Teutonic', size: 12 * PT, align: 'center', autofit: true }),
    // Plan y Acto: 8,5 pt; si el texto no cabe baja hasta 7 pt como mínimo (Eloi).
    acto ? tx('Texto', '>{ambientacion}\n{texto}', 68, 225, 522, 475, 34, { size: 8.5 * PT, minSize: 7 * PT, hueco: `${cx},662,60`, lineHeight: 0.995, paraSpacing: 0.3, autofit: true, flavorAlign: 'left' })
         : tx('Texto', '>{ambientacion}\n{texto}', 549, 225, 512, 475, 44, { size: 8.5 * PT, minSize: 7 * PT, hueco: `${cx},662,60`, lineHeight: 1.017, paraSpacing: 0.3, autofit: true, flavorAlign: 'left' }),
    statN(acto ? 'Pistas para avanzar' : 'Perdición', acto ? '{umbral}' : '{perdicion}', cx, 610, 14, 83),
    ...pie,
  ];
}
function historiaReverso() {
  return [
    marcoN('{marco_b}', 1122, 812),
    N('icon', 'Icono de colección', 105, 148, 62, 60, { src: '{icono_set}' }),
    tx('Plan/Acto', '{etiqueta}', 88, 80, 98, 30, 23, { size: 4.92 * PT, weight: 700, uppercase: true, align: 'center', autofit: true }),
    tx('Nº de Plan/Acto', '{orden}{cara}', 88, 97, 98, 30, 21, { size: 4.92 * PT, weight: 700, align: 'center' }),
    Object.assign(tx('Título (vertical)', '{titulo_b}', -103, 448, 480, 64, 47, { font: 'Teutonic', size: 13 * PT, align: 'center', autofit: true }), { rot: -90 }),
    tx('Texto', '>{ambientacion_b}\n{texto_b}', 259, 100, 732, 615, 34, { size: 8.5 * PT, minSize: 7 * PT, lineHeight: 1.03, paraSpacing: 0.1, autofit: true, flavorAlign: 'left', flavorBar: true }),
  ];
}
const HIST_DATA = {
  copyright: '© 2026 Fan-made', posicion: '', numero: '1', copias: '1', icono_escenario: 'Icono Escenario', icono_set: 'Icono Conjunto', ilustrador: 'Nombre del ilustrador',
  ilustracion: '',
};
TEMPLATES.plan_eloi = {
  label: 'PLAN', size: { w: 1122, h: 812, bleed: 37 },
  data: { ...HIST_DATA, etiqueta: 'Plan', titulo: 'Sube la marea', titulo_b: 'El agua llega al faro', perdicion: '6',
    ambientacion: 'La marea ha cubierto el camino de vuelta y la luz del faro sigue apagada.',
    texto: '**Obligado** – Al final de la ronda: cada investigador en un lugar sin pistas recibe 1 de daño.\n[accion]: **Desistir.** Vuelves al pueblo por el camino alto.',
    ambientacion_b: 'El agua entra por debajo de la puerta. Arriba, alguien arrastra una silla.',
    texto_b: 'Cada investigador recibe 1 de horror.\n**(→R1)**', marco: 'Plan_Base', marco_b: 'Plan_B_Base' },
  build: () => historiaAnverso(false), back: historiaReverso,
};
TEMPLATES.acto_eloi = {
  label: 'ACTO', size: { w: 1122, h: 812, bleed: 37 },
  data: { ...HIST_DATA, etiqueta: 'Acto', titulo: 'La casa del farero', titulo_b: 'El cuaderno', umbral: '2[porinvestigador]',
    ambientacion: 'La puerta está abierta y la cena, todavía caliente.',
    texto: 'Objetivo – Si los investigadores tienen, entre todos, el número de pistas indicado, pueden gastarlas como grupo para avanzar.',
    ambientacion_b: 'La última página del cuaderno lleva la fecha de mañana.', texto_b: 'Pon en juego el lugar Muelles.\nAvanza al Acto 2a.', marco: 'Acto_Base', marco_b: 'Acto_B_Base' },
  build: () => historiaAnverso(true), back: historiaReverso,
};

// ---------- LUGAR (marcos Lugar_Frente = sin revelar, Lugar_Trasera = revelado; 812x1122) ----------
const CON_POS = [[197, 1003], [282, 988], [364, 980], [447, 980], [530, 988], [612, 1003]];
function lugarCara(revelado) {
  const s = revelado ? '_b' : '';
  return [
    N('image', 'Ilustración', 0, 0, 812, 1122, { src: `{ilustracion${s}}`, fit: 'cover' }),
    marcoN(`{marco${s}}`),
    N('icon', 'Símbolo del lugar', 55, 30, 62, 62, { src: '{simbolo}' }),
    tx('Nombre', '{titulo}', 126, 22, 560, 80, 61, { font: 'Teutonic', size: 12.59 * PT, align: 'center', autofit: true, color: INK2 }),
    N('icon', 'Icono de colección', 377, 520, 58, 56, { src: '{icono_set}' }),
    tx('Tipo de carta', '{tipo}', 334, 576, 140, 44, 35, { size: 6 * PT, weight: 700, uppercase: true, letterSpacing: 0.5, align: 'center', autofit: true }),
    tx('Rasgos', `{rasgos}`, 105, 624, 600, 44, 35, { size: 7.5 * PT, weight: 700, italic: true, align: 'center' }),
    ...(revelado ? [statN('Velo', '{velo}', 100, 540, 14, 81), Object.assign(statN('Pistas', '{pistas}', 707, 540, 14, 81), { color: INK2, stroke: WHITE, glyphColor: INK2, glyphStroke: WHITE })] : []),
    tx('Texto', `{texto${s}}\n>{ambientacion${s}}`, 72, 662, 668, revelado ? 230 : 280, 35, { lineHeight: 1.0, paraSpacing: 0.254, autofit: true }),
    ...(revelado ? [tx('Victoria', '{victoria}', 440, 885, 300, 50, 37, { weight: 700, align: 'right' })] : []),
    ...CON_POS.map(([cx, cy], i) => N('icon', `Conexión ${i + 1}`, cx - 33, cy - 33, 66, 66, { src: `{con${i + 1}}` })),
    ...pieV(true, revelado),
  ];
}
TEMPLATES.lugar_eloi = {
  label: 'LUGAR', size: { w: 812, h: 1122, bleed: 37 }, faceNames: ['Sin revelar', 'Revelado'],
  data: {
    tipo: 'Lugar', titulo: 'Casa del farero', rasgos: 'Costa.', velo: '2', pistas: '1[porinvestigador]', victoria: '',
    texto: '', ambientacion: 'Huele a sal y a aceite de lámpara. Nadie ha dormido aquí esta noche.',
    texto_b: '[accion]: Muévete a un lugar conectado.', ambientacion_b: '',
    ilustracion: '', ilustracion_b: '', marco: 'Lugar_Frente', marco_b: 'Lugar_Trasera',
    icono_set: 'Icono Conjunto', icono_escenario: 'Icono Escenario', ilustrador: 'Nombre del ilustrador', copyright: '© 2026 Fan-made', posicion: '', numero: '1', copias: '1',
  },
  build: () => lugarCara(false), back: () => lugarCara(true),
};

// ---------- DEBILIDAD (carta de jugador) ----------
function debilidadEloi() {
  // Marco DEBILIDAD de Eloi (748x1058, aún sin sangrado completo): centrado en el lienzo de 812x1122; fondo blanco.
  const MX = 32, MY = 32, M = (x, y) => [x + MX, y + MY];
  return [
    N('shape', 'Fondo blanco', 0, 0, 812, 1122, { fill: '#ffffff', locked: true }),
    N('image', 'Ilustración', MX, MY, 748, 1058, { src: '{ilustracion}', fit: 'cover' }),
    N('image', 'Marco', MX, MY, 748, 1058, { src: '{marco}', fit: 'stretch', locked: true, hideMissing: true }),
    tx('Tipo de carta', '{tipo}', ...M(265, 558), 220, 40, 31, { size: 6 * PT, weight: 700, uppercase: true, letterSpacing: 0.5, align: 'center', color: INK2 }),
    tx('Nombre', '{titulo}', ...M(62, 610), 624, 60, 44, { font: 'Teutonic', size: 11 * PT, align: 'center', autofit: true, color: INK2 }),
    tx('Subtipo', '{subtipo}', ...M(170, 672), 410, 34, 24, { size: 6 * PT, weight: 700, uppercase: true, letterSpacing: 0.5, align: 'center', color: INK2 }),
    tx('Rasgos', '{rasgos}', ...M(70, 712), 608, 40, 30, { size: 7.5 * PT, weight: 700, italic: true, align: 'center', color: INK2 }),
    tx('Texto', '{texto}\n>{ambientacion}', ...M(62, 748), 624, 245, 34, { size: 8.5 * PT, minSize: 7 * PT, lineHeight: 1.0, paraSpacing: 0.254, autofit: true, color: INK2 }),
    ...pieV(true, true),
  ];
}
TEMPLATES.debilidad_eloi = {
  label: 'DEBILIDAD', size: { w: 812, h: 1122, bleed: 37 },
  data: {
    tipo: 'Traición', subtipo: 'Debilidad', titulo: 'Página arrancada', rasgos: 'Tarea.',
    texto: 'Avanzada.\n**Revelación** – Pon Página arrancada en juego en tu zona de amenaza, y agota 1 de tus apoyos.\n[accion] [accion]: Descarta Página arrancada.',
    ambientacion: '', ilustracion: '', marco: 'DEBILIDAD', icono_escenario: 'escenario',
    ilustrador: 'Nombre del ilustrador', copyright: '© 2026 Fan-made', posicion: '', numero: '1', copias: '1',
  },
  build: debilidadEloi,
  back: () => [N('image', 'Trasera', 0, 0, 812, 1122, { src: '{trasera}', fit: 'stretch', locked: true })],
};

// ======================================================================================
// v0.23 · Plantillas CAP01 (las de Shoggoth pasadas a CMYK, en piezas/Marco_Tipo/CAP01).
// Lienzo 822x1122 = carta de 750x1050 (63,5 x 88,9 mm) + 36 px (3 mm) de sangrado; horizontales 1122x822.
// Las cartas de escenario reaprovechan la maquetación anterior recolocada al nuevo tamaño (remapC1).
// ======================================================================================
const C1V = { w: 822, h: 1122, bleed: 36 }, C1H = { w: 1122, h: 822, bleed: 36 };
// Recoloca capas de un lienzo con sangrado «de» a otro «a» (escala la parte útil de la carta)
function remapC1(nodes, de, a) {
  const fx = (a.w - 2 * a.bleed) / (de.w - 2 * de.bleed), fy = (a.h - 2 * a.bleed) / (de.h - 2 * de.bleed);
  const X = x => +(a.bleed + (x - de.bleed) * fx).toFixed(1), Y = y => +(a.bleed + (y - de.bleed) * fy).toFixed(1);
  return nodes.map(n => {
    const full = n.x <= 0 && n.y <= 0 && n.w >= de.w - 1 && n.h >= de.h - 1; // capas a sangre (fondo, marco, trasera)
    if (full) return Object.assign(n, { x: 0, y: 0, w: a.w, h: a.h });
    const o = Object.assign(n, { x: X(n.x), y: Y(n.y), w: +(n.w * fx).toFixed(1), h: +(n.h * fy).toFixed(1) });
    if (n.hueco) { const [cx, cy, r] = String(n.hueco).split(',').map(Number); o.hueco = `${Math.round(X(cx))},${Math.round(Y(cy))},${r}`; }
    if (n.type === 'shape' && n.y + n.h >= de.h - 1) o.h = a.h - o.y; // sombras de pie hasta el borde
    return o;
  });
}
const OLD_V = { w: 812, h: 1122, bleed: 37 }, OLD_T = { w: 813, h: 1124, bleed: 37 }, OLD_H = { w: 1122, h: 812, bleed: 37 };
const backC1 = (S = C1V) => () => [N('image', 'Trasera', 0, 0, S.w, S.h, { src: '{trasera}', fit: 'stretch', locked: true })];
// Marcos CAP01 de cada tipo de escenario
TEMPLATES.traicion_c1 = { ...TEMPLATES.traicion_eloi, label: 'TRAICIÓN', size: { ...C1V },
  data: { ...TEMPLATES.traicion_eloi.data, marco: 'treachery' }, build: () => remapC1(traicionEloi(), OLD_T, C1V), back: backC1() };
TEMPLATES.enemigo_c1 = { ...TEMPLATES.enemigo_eloi, size: { ...C1V }, data: { ...TEMPLATES.enemigo_eloi.data, marco: 'enemy' }, build: () => remapC1(enemigoEloi(false), OLD_V, C1V), back: backC1() };
TEMPLATES.enemigo_unico_c1 = { ...TEMPLATES.enemigo_unico_eloi, size: { ...C1V }, data: { ...TEMPLATES.enemigo_unico_eloi.data, marco: 'enemy_subtitle' }, build: () => remapC1(enemigoEloi(true), OLD_V, C1V), back: backC1() };
TEMPLATES.referencia_c1 = { ...TEMPLATES.referencia_eloi, size: { ...C1V }, data: { ...TEMPLATES.referencia_eloi.data, marco: 'scenario', marco_b: 'scenario' },
  build: () => remapC1(referenciaCara(false), OLD_V, C1V), back: () => remapC1(referenciaCara(true), OLD_V, C1V) };
TEMPLATES.lugar_c1 = { ...TEMPLATES.lugar_eloi, size: { ...C1V }, data: { ...TEMPLATES.lugar_eloi.data, marco: 'location_back', marco_b: 'location' },
  build: () => remapC1(lugarCara(false), OLD_V, C1V), back: () => remapC1(lugarCara(true), OLD_V, C1V) };
TEMPLATES.acto_c1 = { ...TEMPLATES.acto_eloi, size: { ...C1H }, data: { ...TEMPLATES.acto_eloi.data, marco: 'act', marco_b: 'act_back' },
  build: () => remapC1(historiaAnverso(true), OLD_H, C1H), back: () => remapC1(historiaReverso(), OLD_H, C1H) };
TEMPLATES.plan_c1 = { ...TEMPLATES.plan_eloi, size: { ...C1H }, data: { ...TEMPLATES.plan_eloi.data, marco: 'agenda', marco_b: 'agenda_back' },
  build: () => remapC1(historiaAnverso(false), OLD_H, C1H), back: () => remapC1(historiaReverso(), OLD_H, C1H) };

// ---------- Pie de las cartas CAP01 (blanco, como en el anverso de escenario) ----------
const footC1 = (name, text, x, w, align, weight, y = 1049, base = 19.6, color = WHITE) => N('text', name, x, y, w, 30, { text, size: 4.45 * PT, weight, color, align, valign: 'baseline', base });
function pieC1(conAutor = true, conNumero = true, y = 1049, color = WHITE) {
  return [
    ...(conAutor ? [footC1('Autor', 'Illus. {ilustrador}', 66, 300, 'left', 600, y, 19.6, color)] : []),
    footC1('Copyright', '{copyright}', 261, 300, 'center', 700, y, 19.6, color),
    ...(conNumero ? [
      footC1('Nº en la colección', '{posicion}', 586, 100, 'center', 700, y, 19.6, color),
      N('icon', 'Icono de escenario', 695.5, y + 2.1, 25, 25, { src: '{icono_escenario}', tint: color }),
      footC1('Nº único', '{numero}{cara}', 727, 80, 'left', 700, y, 19.6, color)] : []),
  ];
}

// ======================================================================================
// v0.23 · Cartas de INVESTIGADOR (Apoyo, Evento, Habilidad, Personaje) y DEBILIDADES de todos los tipos.
// Medidas tomadas de cartas oficiales escaneadas (750x1050) + 36 px de sangrado.
// El marco, el círculo de coste y las cajas de iconos salen solos de {clase} y {nivel} (ver CLASES en model.js).
// ======================================================================================
const STAT_C1 = (name, text, cx, y, size, base, o = {}) => N('text', name, cx - 70, y, 140, 100, Object.assign({ text, font: 'Bolton', size: size * PT, color: '#ffffff', stroke: INK2, strokeWidth: 4.2, align: 'center', valign: 'baseline', base }, o));
// Cajas de iconos de habilidad a la izquierda (hasta 5): {caja1..5} = pieza de la caja, {hab1..5} = símbolo
function cajasHab(y0, paso = 80, max = 5) {
  return Array.from({ length: max }, (_, i) => [
    N('image', `Caja de icono ${i + 1}`, 0, y0 + i * paso, 136, 79, { src: `{caja${i + 1}}`, fit: 'stretch', hideMissing: true }),
    N('text', `Icono de habilidad ${i + 1}`, 52, y0 + i * paso, 62, 79, { text: `{hab${i + 1}}`, size: 11 * PT, color: INK2, align: 'center', valign: 'middle', lineHeight: 1 }),
  ]).flat();
}
// Círculo de coste (pieza {coste_img}: clase y nivel) + cifra
const costeC1 = (cy = 80) => [
  N('image', 'Círculo de coste', 46, cy - 62, 124, 124, { src: '{coste_img}', fit: 'stretch', hideMissing: true }),
  STAT_C1('Coste', '{coste}', 107.5, cy - 65, 14, 74),
];
const ranurasC1 = () => [
  N('image', 'Ranura', 657, 952, 109, 109, { src: '{ranura_img}', fit: 'stretch', hideMissing: true }),
  N('image', 'Ranura 2', 552, 952, 109, 109, { src: '{ranura2_img}', fit: 'stretch', hideMissing: true }),
];
const saludCordura = (hx, sx, y) => [
  N('image', 'Salud (corazón)', hx - 35, y, 70, 85, { src: '{salud_img}', fit: 'stretch', hideMissing: true }),
  STAT_C1('Salud', '{salud}', hx - 1.5, y - 5, 12, 70, { color: '#ffffff', stroke: '#9b1d1a' }),
  N('image', 'Cordura (cerebro)', sx - 47, y + 3, 94, 80, { src: '{cordura_img}', fit: 'stretch', hideMissing: true }),
  STAT_C1('Cordura', '{cordura}', sx - 2.5, y - 5, 12, 70, { color: '#ffffff', stroke: '#1d3f86' }),
];
const textoJ = (x, y, w, h, base = 34.8, o = {}) => tx('Texto', '{texto}\n>{ambientacion}', x, y, w, h, base, Object.assign({ size: 8.5 * PT, minSize: 7 * PT, lineHeight: 1.0, paraSpacing: 0.254, autofit: true }, o));
const rasgosJ = (y, x = 106, w = 610) => tx('Rasgos', '{rasgos}', x, y, w, 44, 35, { size: 7.5 * PT, weight: 700, italic: true, align: 'center' });
const tipoJ = (cx, y, base = 32) => tx('Tipo de carta', '{tipo}', cx - 56, y, 112, 40, base, { size: 6 * PT, weight: 700, uppercase: true, letterSpacing: 0, align: 'center', autofit: true });
const subtipoJ = (y, base = 30) => tx('Subtipo', '{subtipo}', 261, y, 300, 40, base, { size: 6 * PT, weight: 700, uppercase: true, letterSpacing: 0.5, align: 'center' });

// ---------- APOYO (y debilidad de apoyo) ----------
function apoyoC1(deb) {
  return [
    N('image', 'Ilustración', 0, 0, 822, 760, { src: '{ilustracion}', fit: 'cover' }),
    N('image', 'Marco', 0, 0, 822, 1122, { src: '{marco}', fit: 'stretch', locked: true, hideMissing: true }),
    ...costeC1(78),
    tipoJ(104, 152),
    tx('Nombre', '{estrella}{titulo}', 166, 30, 500, 80, 64, { font: 'Teutonic', size: 12 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
    tx('Subtítulo', '{subtitulo}', 216, 108, 400, 40, 29, { size: 6.9 * PT, weight: 600, align: 'center', autofit: true }),
    ...cajasHab(192),
    ...(deb ? [subtipoJ(624)] : []),
    rasgosJ(deb ? 664 : 650),
    textoJ(76, deb ? 704 : 690, 670, deb ? 240 : 255),
    ...saludCordura(364, 472, 964),
    ...ranurasC1(),
    ...pieC1(),
  ];
}
// ---------- v0.42 · APOYO HISTORIA: como el Apoyo, con el icono de la colección arriba a la derecha y la salud y la cordura en el centro ----------
// Medidas de «Agentes del gobierno» (carta oficial en PDF)
function apoyoHistoriaC1() {
  const ns = apoyoC1(false).filter(n => !/^(Salud|Cordura)/.test(n.name)), i = ns.findIndex(n => n.name === 'Nombre');
  ns.splice(i, 0,
    N('shape', 'Fondo del icono', 686, 51, 82, 82, { kind: 'ellipse', fill: '#f1f0ec' }),
    N('image', 'Círculo del icono', 677, 42, 104, 104, { src: 'no_level', fit: 'stretch', hideMissing: true }),
    N('icon', 'Icono de la colección', 705, 59.5, 46, 46, { src: '{icono_set}', tint: INK2 }));
  ns.splice(ns.findIndex(n => n.name === 'Ranura'), 0, ...saludCordura(361, 469, 964));
  return ns;
}
// ---------- EVENTO (y debilidad de evento) ----------
function eventoC1(deb) {
  return [
    N('image', 'Ilustración', 0, 0, 822, 700, { src: '{ilustracion}', fit: 'cover' }),
    N('image', 'Marco', 0, 0, 822, 1122, { src: '{marco}', fit: 'stretch', locked: true, hideMissing: true }),
    ...costeC1(88),
    tipoJ(116, 150),
    ...cajasHab(208),
    tx('Nombre', '{estrella}{titulo}', 136, 640, 550, 70, 50, { font: 'Teutonic', size: 12 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
    ...(deb ? [subtipoJ(694)] : []),
    rasgosJ(deb ? 726 : 698),
    textoJ(86, deb ? 766 : 738, 650, deb ? 250 : 280),
    ...pieC1(),
  ];
}
// ---------- HABILIDAD (y debilidad de habilidad) ----------
function habilidadC1(deb) {
  return [
    N('image', 'Ilustración', 0, 0, 822, 760, { src: '{ilustracion}', fit: 'cover' }),
    N('image', 'Marco', 0, 0, 822, 1122, { src: '{marco}', fit: 'stretch', locked: true, hideMissing: true }),
    N('image', 'Nivel (media luna y puntos)', 50, 33, 124, 124, { src: '{aro_img}', fit: 'stretch', hideMissing: true }),
    tipoJ(110, 154),
    tx('Nombre', '{estrella}{titulo}', 186, 34, 520, 80, 60, { font: 'Teutonic', size: 12 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
    tx('Subtítulo', '{subtitulo}', 236, 110, 400, 40, 29, { size: 6.9 * PT, weight: 600, align: 'center', autofit: true }),
    ...cajasHab(198),
    ...(deb ? [subtipoJ(740)] : []),
    rasgosJ(deb ? 778 : 728, 131, 570),
    textoJ(131, deb ? 818 : 768, 570, deb ? 210 : 260),
    ...pieC1(),
  ];
}
// ---------- DEBILIDAD de traición (treachery_weakness) ----------
function debilidadTraicionC1() {
  return [
    N('image', 'Ilustración', 0, 0, 822, 680, { src: '{ilustracion}', fit: 'cover' }),
    N('image', 'Marco', 0, 0, 822, 1122, { src: '{marco}', fit: 'stretch', locked: true, hideMissing: true }),
    tx('Tipo de carta', '{tipo}', 311, 600, 200, 40, 30, { size: 6 * PT, weight: 700, uppercase: true, letterSpacing: 0.5, align: 'center', autofit: true }),
    tx('Nombre', '{estrella}{titulo}', 136, 626, 550, 70, 52, { font: 'Teutonic', size: 12 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
    subtipoJ(700),
    rasgosJ(732),
    textoJ(80, 770, 662, 262),
    ...pieC1(),
  ];
}
// ---------- DEBILIDAD de enemigo (enemy_weakness): la del Enemigo recolocada + subtipo ----------
function debilidadEnemigoC1() {
  const n = remapC1(enemigoEloi(false), OLD_V, C1V);
  const i = n.findIndex(x => x.name === 'Rasgo');
  n.splice(i, 0, subtipoJ(98, 30));
  return n;
}
// ---------- PERSONAJE (carta de investigador, horizontal: anverso y reverso) ----------
function personajeAnverso() {
  const stat = (name, field, cx) => STAT_C1(name, `{${field}}`, cx, 60, 12, 56, { color: INK2, stroke: '', strokeWidth: 0 });
  return [
    N('image', 'Marco', 0, 0, 1122, 822, { src: '{marco}', fit: 'stretch', locked: true, hideMissing: true }),
    N('image', 'Ilustración', 0, 150, 640, 672, { src: '{ilustracion}', fit: 'cover', opacity: 1 }),
    tx('Nombre', '{estrella}{titulo}', 146, 30, 420, 80, 62, { font: 'Teutonic', size: 12 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
    tx('Subtítulo', '{subtitulo}', 186, 106, 340, 40, 30, { size: 6.9 * PT, weight: 600, align: 'center', autofit: true }),
    stat('Voluntad', 'voluntad', 636), stat('Intelecto', 'intelecto', 754), stat('Combate', 'combate', 874), stat('Agilidad', 'agilidad', 991),
    rasgosJ(180, 646, 380),
    textoJ(646, 220, 386, 400, 34.8, { flavorAlign: 'center' }),
    STAT_C1('Salud', '{salud}', 796, 640, 13, 70, { color: '#b3201c', stroke: '#ffffff' }),
    STAT_C1('Cordura', '{cordura}', 891, 640, 13, 70, { color: '#1d3f86', stroke: '#ffffff' }),
    footC1('Autor', 'Illus. {ilustrador}', 611, 220, 'left', 600, 748),
    footC1('Copyright', '{copyright}', 826, 180, 'center', 700, 748),
    N('icon', 'Icono de escenario', 1000.5, 750.1, 25, 25, { src: '{icono_escenario}', tint: WHITE }),
    footC1('Nº único', '{numero}{cara}', 1032, 60, 'left', 700, 748),
  ];
}
function personajeReverso() {
  return [
    N('image', 'Retrato', 40, 46, 370, 400, { src: '{ilustracion_b}', fit: 'cover' }),
    N('image', 'Marco', 0, 0, 1122, 822, { src: '{marco_b}', fit: 'stretch', locked: true, hideMissing: true }),
    tx('Nombre', '{estrella}{titulo}', 546, 34, 480, 80, 58, { font: 'Teutonic', size: 12 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
    tx('Subtítulo', '{subtitulo}', 606, 106, 360, 40, 30, { size: 6.9 * PT, weight: 600, align: 'center', autofit: true }),
    tx('Texto del reverso', '{texto_b}', 420, 182, 616, 270, 34.8, { size: 8.5 * PT, minSize: 7 * PT, lineHeight: 1.0, paraSpacing: 0.254, autofit: true }),
    tx('Historia', '>{historia}', 270, 466, 766, 290, 34.8, {  size: 8 * PT, minSize: 6.5 * PT, lineHeight: 1.0, paraSpacing: 0.2, autofit: true, flavorAlign: 'left' }),
  ];
}

const INV_DATA = { ilustracion: '', ilustrador: 'Nombre del ilustrador', copyright: '© 2026 Fan-made', posicion: '', numero: '1', copias: '1', icono_escenario: 'Icono Escenario', unico: '' };
TEMPLATES.apoyo_c1 = { label: 'APOYO', size: { ...C1V }, build: () => apoyoC1(false), back: backC1(),
  data: { ...INV_DATA, tipo: 'Apoyo', titulo: 'Lámpara de aceite', subtitulo: '', clase: 'Guardián', nivel: '0', coste: '3', iconos: 'combate', ranura: 'Mano', ranura2: '', salud: '', cordura: '', rasgos: 'Objeto. Herramienta.',
    texto: 'Usos (3 aceite).\n[accion] Gasta 1 aceite: **Investigar.** Obtienes +2 [intelecto] para esta prueba.', ambientacion: '' } };
TEMPLATES.apoyo_historia_c1 = { label: 'APOYO HISTORIA', size: { ...C1V }, build: apoyoHistoriaC1, back: backC1(),
  data: { ...INV_DATA, icono_set: 'Icono Conjunto', unico: 'unico', tipo: 'Apoyo', titulo: 'Nombre del apoyo', subtitulo: 'Quién es o de dónde sale', clase: 'Neutral', nivel: '', coste: '–', iconos: '', ranura: '', ranura2: '', salud: '2', cordura: '2', rasgos: 'Aliado.',
    texto: 'Si nadie lo controla, los investigadores en su Lugar obtienen: «[accion]: **Negociar.** Haz una prueba de [voluntad] (3). Si la superas, toma el control de esta carta».\n[reaccion] Escribe aquí cómo ayuda a los investigadores.', ambientacion: '', reverso: 'Trasera de escenario' } };
TEMPLATES.evento_c1 = { label: 'EVENTO', size: { ...C1V }, build: () => eventoC1(false), back: backC1(),
  data: { ...INV_DATA, tipo: 'Evento', titulo: 'Buena estrella', clase: 'Rebelde', nivel: '0', coste: '2', iconos: 'comodin', rasgos: 'Fortuna.',
    texto: 'Rápido. Juega esta carta durante tu turno.\nRoba 1 carta y obtienes 1 recurso.', ambientacion: '' } };
TEMPLATES.habilidad_c1 = { label: 'HABILIDAD', size: { ...C1V }, build: () => habilidadC1(false), back: backC1(),
  data: { ...INV_DATA, tipo: 'Habilidad', titulo: 'Notas al margen', subtitulo: '', clase: 'Buscador', nivel: '0', iconos: 'intelecto intelecto', rasgos: 'Práctica.',
    texto: 'Si esta prueba de habilidad tiene éxito, mira las 2 primeras cartas de tu mazo.', ambientacion: '' } };
TEMPLATES.personaje_c1 = { label: 'INVESTIGADOR', size: { ...C1H }, faceNames: ['Anverso', 'Reverso'], build: personajeAnverso, back: personajeReverso,
  data: { ...INV_DATA, unico: 'unico', titulo: 'Nombre del investigador', subtitulo: 'El oficio', clase: 'Superviviente', variante: 'Normal', voluntad: '4', intelecto: '2', combate: '2', agilidad: '3', salud: '6', cordura: '5',
    rasgos: 'Marinero.', texto: '[reaccion] Escribe aquí lo que sabe hacer. (Límite de una vez por ronda.)\n[antiguo] efecto: +1.',
    ambientacion: '«Mientras quede aceite, queda noche.»', ilustracion_b: '',
    texto_b: '**Tamaño del mazo:** 30.\n**Opciones de construcción del mazo:** cartas de Superviviente ([superviviente]) de nivel 0-5, cartas Neutrales de nivel 0-5 y hasta cinco cartas de nivel 0 de cualquier otra clase.\n**Requisitos de construcción del mazo** (no cuentan para el tamaño del mazo): tu carta propia, tu debilidad y 1 debilidad básica al azar.',
    historia: 'Escribe aquí la historia del investigador. Este texto ocupa todo el ancho de la parte inferior del reverso.' } };
const DEB_DATA = { ...INV_DATA, subtipo: 'Debilidad', ilustracion: '' };
TEMPLATES.debilidad_c1 = { label: 'DEBILIDAD (traición)', size: { ...C1V }, build: debilidadTraicionC1, back: backC1(),
  data: { ...DEB_DATA, tipo: 'Traición', titulo: 'Página arrancada', rasgos: 'Tarea.', marco: 'treachery_weakness', icono_escenario: 'escenario',
    texto: '**Revelación** – Pon Página arrancada en juego en tu zona de amenaza, y agota 1 de tus apoyos.\n[accion] [accion]: Descarta Página arrancada.', ambientacion: '' } };
TEMPLATES.debilidad_apoyo_c1 = { label: 'DEBILIDAD (apoyo)', size: { ...C1V }, build: () => apoyoC1(true), back: backC1(),
  data: { ...DEB_DATA, tipo: 'Apoyo', titulo: 'La caja que susurra', subtitulo: '', unico: '', coste: '', iconos: '', ranura: '', ranura2: '', salud: '', cordura: '', rasgos: 'Objeto. Reliquia.',
    texto: '**Obligado** – Al principio de tu turno: gasta 1 recurso o recibe 1 de horror.\n[accion] [accion]: Descarta La caja que susurra.', ambientacion: '' } };
TEMPLATES.debilidad_evento_c1 = { label: 'DEBILIDAD (evento)', size: { ...C1V }, build: () => eventoC1(true), back: backC1(),
  data: { ...DEB_DATA, tipo: 'Evento', titulo: 'Un mal paso', coste: '1', iconos: '', rasgos: 'Locura.', texto: '**Revelación** – Pierdes 1 acción y 1 recurso.', ambientacion: '' } };
TEMPLATES.debilidad_habilidad_c1 = { label: 'DEBILIDAD (habilidad)', size: { ...C1V }, build: () => habilidadC1(true), back: backC1(),
  data: { ...DEB_DATA, tipo: 'Habilidad', titulo: 'Pulso tembloroso', subtitulo: '', iconos: '', rasgos: 'Lesión.',
    texto: 'Asigna esta carta a tu próxima prueba de habilidad. Obtienes –1 a esa prueba.', ambientacion: '' } };
TEMPLATES.debilidad_enemigo_c1 = { label: 'DEBILIDAD (enemigo)', size: { ...C1V }, build: debilidadEnemigoC1, back: backC1(),
  data: { ...ENEMIGO_DATA, ...DEB_DATA, tipo: 'Enemigo', titulo: 'Hombre del paraguas', rasgos: 'Humano.', marco: 'enemy_weakness_story', combate: '3', vida: '3', evitar: '2', herida: '1', horror: '0', victoria: '',
    texto: 'Cazador.\n**Obligado** – Cuando Hombre del paraguas se enfrente a ti: agota 1 de tus apoyos.', ilustracion: '' } };

// ---------- v0.23: REVERSO DE HISTORIA (cualquier carta de una cara: el reverso pasa a ser una carta de Historia, marco scenario_no_circle) ----------
// (ojo: historiaReverso() es el reverso de Plan y Acto; este es otro)
function reversoHistoriaC1() {
  return [
    N('image', 'Marco (Historia)', 0, 0, 822, 1122, { src: '{marco_h}', fit: 'stretch', locked: true, hideMissing: true }),
    N('text', 'Título (reverso)', 112, 178, 598, 70, { text: '{titulo_b}', font: 'Teutonic', size: 10.83 * PT, color: INK2, glyphScale: 0.8, align: 'center', valign: 'baseline', base: 50, autofit: true }),
    tx('Texto (reverso)', '{texto_b}', 112, 262, 598, 690, 34.8, { size: 8.5 * PT, minSize: 7 * PT, lineHeight: 1.0, paraSpacing: 0.254, autofit: true }),
    N('icon', 'Icono de escenario', 695, 1055, 26, 26, { src: '{icono_escenario}', tint: WHITE }),
    footC1('Nº único', '{numero}{cara}', 727, 80, 'left', 700, 1049, 19.6, WHITE),
  ];
}

// ---------- v0.24: CARTA DE ESCENARIO (pestaña «Otras»): marcos scenario_no_circle / scenario, texto en las dos caras ----------
// Medidas de «Reality Acid» (carta oficial 750x1050 + 36 px). Campos sin sufijo = anverso; con «_b» = reverso (suf).
// Encabezado y nota van centrados encima del texto; las líneas que empiezan por «-- » llevan el bolo.
function cartaEscenarioC1(suf = '', conIcono = false) {
  const y0 = conIcono ? 316 : 281, sube = conIcono ? 40 : 56;
  const n = [
    N('image', 'Marco', 0, 0, 822, 1122, { src: `{marco${suf}}`, fit: 'stretch', locked: true, hideMissing: true }),
    ...(conIcono ? [N('icon', 'Icono de escenario (grande)', 387, 159.5, 50, 50, { src: '{icono_escenario}', tint: INK2 })] : []),
    N('text', 'Título', 112, conIcono ? 222 : 190, 598, 104, { text: `{titulo${suf}}`, font: 'Teutonic', size: 15.7 * PT, color: INK2, align: 'center', valign: 'baseline', base: 65, lineHeight: 0.7, autofit: true, glyphScale: 0.8, subrayado: 8 }),
    tx('Texto', `[centro]**{encabezado${suf}}**\n[centro]*{nota${suf}}*\n{texto${suf}}`, 114, y0, 604, 956 - y0, 40, { size: 7.55 * PT, minSize: 6.5 * PT, lineHeight: 1.0, paraSpacing: 0.3, autofit: true, vineta: 'rombo', glyphScale: 1.15, sube: `titulo${suf}`, subePx: sube }),
    ...remapC1(pieV(false, true), OLD_V, C1V),
  ];
  return n;
}
// ---------- v0.53: PORTADA (pestaña «Otras»): anverso con la ilustración a sangre y contraportada. No lleva número ni cuenta entre las cartas ----------
const PORT_ORO = '#cdb27a', PORT_CREMA = '#f1e6cb';
const portMarco = () => [
  N('shape', 'Filete exterior', 58, 58, 706, 1006, { fill: 'none', stroke: PORT_ORO + '99', strokeWidth: 2 }),
  N('shape', 'Filete interior', 65, 65, 692, 992, { fill: 'none', stroke: PORT_ORO + '55', strokeWidth: 1 }) ];
const portAdorno = y => [
  N('shape', 'Línea', 138, y + 6, 546, 2, { fill: PORT_ORO + '99' }),
  N('shape', 'Rombo', 401, y - 3, 20, 20, { kind: 'path', d: 'M10 0 L20 10 L10 20 L0 10 Z', vbW: 20, vbH: 20, fill: PORT_ORO }) ];
const portTxt = (name, text, y, h, size, o = {}) => N('text', name, 82, y, 658, h, { text, size, color: PORT_CREMA, align: 'center', lineHeight: 1.1, paraSpacing: 0.12, autofit: true, ...o });
const PORT_SOMBRA = '0 2px 10px #000, 0 0 3px #000';
const portadaC1 = () => [
  N('image', 'Ilustración', 0, 0, 822, 1122, { src: '{ilustracion}', fit: 'cover' }),
  N('shape', 'Sombra de arriba', 0, 0, 822, 270, { fill: 'linear:#080b12e0,#080b1299,#080b1200' }),
  N('shape', 'Sombra de abajo', 0, 790, 822, 332, { fill: 'linear:#0a0a0c00,#0a0a0cd9,#0a0a0cf5' }),
  ...portMarco(),
  N('image', 'Rótulo', 111, 70, 600, 150, { src: '{rotulo}', fit: 'contain', posY: 0, hideMissing: true }),
  N('image', 'Rótulo: letras', 206, 94, 411, 94, { src: '{rotulo_letras}', fit: 'contain', hideMissing: true }), // v0.56: en otra capa, encima de la tabla
  portTxt('Título (primera línea)', '{antetitulo}', 72, 52, 50, { font: 'Teutonic', lineHeight: 1, shadow: PORT_SOMBRA, baja: 'rotulo', bajaPx: 154 }),
  portTxt('Título', '{titulo}', 122, 96, 112, { font: 'Teutonic', lineHeight: 0.82, shadow: PORT_SOMBRA, valign: 'middle', sube: 'antetitulo', subePx: 40, baja: 'rotulo', bajaPx: 154 }),
  portTxt('Subtítulo', '{subtitulo}', 222, 40, 30, { italic: true, shadow: PORT_SOMBRA, baja: 'rotulo', bajaPx: 154 }),
  portTxt('Investigadores y autor', '**{investigadores}**\n{autor}', 866, 80, 28, { valign: 'bottom' }),
  ...portAdorno(954),
  portTxt('Texto legal', '{legal}', 974, 74, 21.5, { color: '#ded3ba', lineHeight: 1.07 }) ];
const contraportadaC1 = () => [
  N('image', 'Ilustración', 0, 0, 822, 1122, { src: '{ilustracion_b}', fit: 'cover' }),
  N('shape', 'Sombra', 0, 0, 822, 1122, { fill: 'linear:#080b12b0,#080b12d0,#0a0a0cf0' }),
  ...portMarco(),
  N('image', 'Logotipo', 91, 104, 640, 486, { src: '{logo}', fit: 'contain', posY: 100, hideMissing: true }), // apoyado en la línea
  N('shape', 'Línea', 138, 590, 546, 3, { fill: PORT_ORO }),
  portTxt('Título (contraportada)', '{titulo_b}', 618, 92, 84, { font: 'Teutonic', lineHeight: 1, shadow: PORT_SOMBRA, valign: 'middle' }),
  portTxt('Texto (contraportada)', '{texto_b}', 724, 176, 30),
  portTxt('Asociación y contacto', '**{asociacion}**\n{contacto}', 936, 92, 30, { valign: 'bottom' }) ];
TEMPLATES.portada_c1 = { label: 'PORTADA', size: { ...C1V }, faceNames: ['Portada', 'Contraportada'], build: portadaC1, back: contraportadaC1,
  data: { antetitulo: '', titulo: 'Título del escenario', subtitulo: '', investigadores: 'Escenario para 1 a 4 investigadores', autor: '',
    legal: 'Material no oficial hecho por fans. Arkham Horror: El juego de cartas y todos sus derechos son de Fantasy Flight Games, que no ha producido ni aprobado este escenario.',
    rotulo: '', rotulo_letras: '', ilustracion: '', reverso: 'Contraportada', titulo_b: '¡Gracias por jugar!', texto_b: '', asociacion: '', contacto: '', logo: '', ilustracion_b: '', trasera: 'encounter', copias: '1' } };
// ---------- v0.78: CARTA DE HISTORIA (pestaña «Otras»): el color de los frisos se elige en cada carta (COLOR_HIST en model.js) ----------
function historiaC1(s = '') {
  return [
    N('shape', 'Color de los frisos', 60, 53, 702, 1017, { fill: `{color_friso${s}}`, locked: true }), // se ve por los huecos del marco propio; el de Shoggoth ya trae su color
    N('image', 'Marco', 0, 0, 822, 1122, { src: `{marco${s}}`, fit: 'stretch', locked: true, hideMissing: true }),
    tx('Título', `{titulo${s}}`, 122, 92, 496, 84, 62, { font: 'Teutonic', size: 13 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
    N('icon', 'Icono de colección', 653, 106.5, 56, 56, { src: '{icono_set}', tint: INK2 }),
    tx('Texto', `{texto${s}}`, 116, 246, 590, 736, 34.8, { size: 8.5 * PT, minSize: 6.5 * PT, lineHeight: 1.0, paraSpacing: 0.254, autofit: true }),
    footC1('Copyright', '{copyright}', 152, 280, 'left', 700, 990, 19.6, INK2),
    footC1('Nº en la colección', '{posicion}', 480, 90, 'right', 700, 990, 19.6, INK2),
    N('icon', 'Icono de escenario', 583, 992.1, 25, 25, { src: '{icono_escenario}', tint: INK2 }),
    footC1('Nº único', '{numero}{cara}', 616, 70, 'left', 700, 990, 19.6, INK2),
    tx('Tipo de carta', `{tipo${s}}`, 357, 1034, 108, 40, 29, { size: 6 * PT, weight: 700, uppercase: true, align: 'center', autofit: true }),
  ];
}
TEMPLATES.historia_c1 = { label: 'CARTA DE HISTORIA', size: { ...C1V }, faceNames: ['Anverso', 'Reverso'], build: () => historiaC1(''), back: () => historiaC1('_b'),
  data: { titulo: 'Historia', texto: 'Escribe aquí la historia.', tipo: 'Historia', color_historia: 'General', titulo_b: 'Historia', texto_b: 'Escribe aquí cómo sigue la historia.', tipo_b: 'Historia', color_historia_b: 'General', marco: 'story_', marco_b: 'story_',
    trasera: 'encounter', icono_set: 'Icono Conjunto', icono_escenario: 'Icono Escenario', copyright: '© 2026 Fan-made', posicion: '', numero: '1', copias: '1' } };
// ---------- v0.78: PLAN o ACTO A CARTA COMPLETA (pestaña «Otras»): la ilustración ocupa toda la carta y el texto va en una caja abajo ----------
const pieCompleto = () => [
  footC1('Autor', 'Illus. {ilustrador}', 66, 330, 'left', 600, 748), footC1('Copyright', '{copyright}', 411, 300, 'center', 700, 748), footC1('Nº en la colección', '{posicion}', 860, 110, 'center', 700, 748),
  N('icon', 'Icono de escenario', 984.5, 750.1, 25, 25, { src: '{icono_escenario}', tint: WHITE }), footC1('Nº único', '{numero}{cara}', 1016, 70, 'left', 700, 748)];
const completaCara = (s, dy, alto) => [
  N('image', 'Ilustración', 0, 0, 1122, 822, { src: `{ilustracion${s}}`, fit: 'cover' }),
  N('image', 'Marco', 0, 0, 1122, 822, { src: `{marco${s}}`, fit: 'stretch', locked: true, hideMissing: true }),
  N('icon', 'Icono de colección', 112.5, 456.5 + dy, 58, 58, { src: '{icono_set}', tint: INK2 }),
  tx('Plan/Acto y nº', '{etiqueta} {num_historia}{cara}', 222, 482 + dy, 118, 44, 32, { size: 6.5 * PT, weight: 700, align: 'left', autofit: true }),
  tx('Título', `{titulo${s}}`, 342, 478 + dy, 436, 54, 41, { font: 'Teutonic', size: 11 * PT, align: 'center', autofit: true, glyphScale: 0.8 }),
  tx('Texto', `>{ambientacion${s}}\n{texto${s}}`, 82, 548 + dy, 956, alto, 34, { size: 8.5 * PT, minSize: 6.5 * PT, lineHeight: 1.0, paraSpacing: 0.2, autofit: true, flavorAlign: 'left' }),
  ...(s ? [] : [statN('Perdición o pistas', '{cifra}', 987.5, 431, 14, 83)]),
  ...pieCompleto() ];
TEMPLATES.completa_c1 = { label: 'PLAN O ACTO A CARTA COMPLETA', size: { ...C1H }, faceNames: ['Anverso', 'Reverso'], build: () => completaCara('', 0, 170), back: () => completaCara('_b', 57, 117),
  data: { ...HIST_DATA, plan_acto: 'Plan', num_historia: '1', titulo: 'Plan con ilustración', ambientacion: 'La ilustración ocupa toda la carta.', texto: '**Forzado** – Escribe aquí el texto.', cifra: '6',
    titulo_b: 'Reverso', ambientacion_b: 'Escribe aquí lo que ocurre al avanzar.', texto_b: '', ilustracion_b: '', marco: 'act_agenda_full_front', marco_b: 'act_agenda_full_back' } };
TEMPLATES.especial_c1 = { label: 'CARTA DE ESCENARIO', size: { ...C1V }, faceNames: ['Anverso', 'Reverso'], build: () => cartaEscenarioC1(''), back: () => cartaEscenarioC1('_b'),
  data: { titulo: 'Carta de Escenario', encabezado: '', nota: '', texto: 'Escribe aquí el texto.', titulo_b: '', encabezado_b: '', nota_b: '', texto_b: 'Escribe aquí el texto del reverso.', marco: 'scenario_no_circle', marco_b: 'scenario_no_circle',
    trasera: 'encounter', icono_escenario: 'Icono Escenario', copyright: '© 2026 Fan-made', posicion: '', numero: '1', copias: '1' } };

// Ilustración de ejemplo de cada plantilla (piezas/Imagenes/Ejemplo). La biblioteca plantillas/ lleva las mismas.
const EJEMPLOS = {
  plan: { ilustracion: 'Amenaza barco IA' },
  completa: { ilustracion: 'Escena noche IA' },
  acto: { ilustracion: 'Objetivo cofre IA' },
  lugar: { ilustracion: 'Escena costa IA', ilustracion_b: 'Lugar faro IA' },
  enemigo: { ilustracion: 'Adversario arana IA' },
  enemigo_unico: { ilustracion: 'Adversario gaviota IA' },
  traicion: { ilustracion: 'Peligro tentaculos IA' },
  debilidad: { ilustracion: 'Defecto espejo IA' },
  debilidad_enemigo: { ilustracion: 'Adversario arana IA' },
  apoyo: { ilustracion: 'Objeto linterna IA' },
  apoyo_historia: { ilustracion: 'Retrato erudito IA' },
  debilidad_apoyo: { ilustracion: 'Objeto brujula IA' },
  evento: { ilustracion: 'Accion hoguera IA' },
  habilidad: { ilustracion: 'Talento libro IA' },
  debilidad_evento: { ilustracion: 'Accion puerta IA' },
  debilidad_habilidad: { ilustracion: 'Defecto altura IA' },
  personaje: { ilustracion: 'Retrato cartografa IA', ilustracion_b: 'Retrato cartografa IA' },
};
Object.assign(EJEMPLOS, PERSONAL.ilustraciones);
for (const [k, d] of Object.entries(PERSONAL.muestras || {})) if (TEMPLATES[k]) Object.assign(TEMPLATES[k].data, d);
