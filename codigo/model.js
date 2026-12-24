// Modelo: un tipo de nodo por cada tipo de carta, más Colección y los nodos de grupo «Plan y Acto» y «Lugares».
// La carta de REFERENCIA es la raíz del escenario: icono de escenario, numeración y total de cartas.
// La maquetación de cada tipo de carta (capas de anverso y reverso) se guarda una sola vez en P.tipos[tipo].

// Tipos de carta. tpl = modelo de templates.js · sufijo = añade «a»/«b» al número único (texto en las dos caras)
// trasera = trasera común (imagen) · mapa / historia = aparece en esas pestañas
const CARD_TYPES = {
  referencia:    { label: 'Referencia',    color: '#7a6a4a', tpl: 'referencia_c1', sufijo: true,  hint: 'Raíz del escenario: icono de escenario, copyright y numeración. Reúne las demás cartas y cuenta el total. Su carta: dificultad y fichas del caos.' },
  plan:          { label: 'Plan',          color: '#8a2f2f', tpl: 'plan_c1',       sufijo: true,  historia: true, hint: 'Avance de la aventura (horizontal). Se encadena en la pestaña «Plan y Acto».' },
  acto:          { label: 'Acto',          color: '#2f5f86', tpl: 'acto_c1',       sufijo: true,  historia: true, hint: 'Avance de la aventura (horizontal). Se encadena en la pestaña «Plan y Acto».' },
  lugar:         { label: 'Lugar',         color: '#3c6e3c', tpl: 'lugar_c1',      sufijo: false, mapa: true, hint: 'Anverso sin revelar y reverso revelado. Se crea y se conecta en la pestaña «Lugares».' },
  traicion:      { label: 'Traición',      color: '#5b3c6e', tpl: 'traicion_c1',     trasera: 'encounter', hint: 'Carta de encuentro. Trasera común de escenario.' },
  enemigo:       { label: 'Enemigo',       color: '#6e3c3c', tpl: 'enemigo_c1',      trasera: 'encounter', hint: 'Combate, vida, evitar; hasta 3 iconos de herida y 3 de horror en arco.' },
  enemigo_unico: { label: 'Enemigo único', color: '#8a4a22', tpl: 'enemigo_unico_c1', trasera: 'encounter', hint: 'Como Enemigo, con nombre propio (estrella) y subtítulo.' },
  // v0.42 · Apoyo Historia: personaje u objeto que se encuentra durante el escenario. reversos = el «Tipo de reverso» se elige entre REVERSOS
  apoyo_historia: { label: 'Apoyo Historia', color: '#2f5a8a', tpl: 'apoyo_historia_c1', trasera: 'encounter', inv: true, reversos: true, marco: d => `asset_${d._cl}${d.subtitulo ? '_subtitle' : ''}`, hint: 'Personaje u objeto que se encuentra durante la historia y ayuda a los investigadores. Reverso: trasera de escenario o de jugador, Enemigo único, Traición o Historia.' },
  debilidad:     { label: 'Debilidad',     color: '#4a4a52', tpl: 'debilidad_c1',    trasera: 'player', inv: true, hint: 'Debilidad de traición (carta de jugador). Trasera de jugador.' },
  // v0.23 · cartas de investigador (pestaña «Investigador»). marco: pieza automática según {clase}
  apoyo:         { label: 'Apoyo',         color: '#2f5a8a', tpl: 'apoyo_c1',     trasera: 'player', inv: true, marco: d => `asset_${d._cl}${d.subtitulo ? '_subtitle' : ''}`, hint: 'Carta de jugador o del escenario: coste, iconos de habilidad, ranuras, salud y cordura opcionales.' },
  evento:        { label: 'Evento',        color: '#8a6a2f', tpl: 'evento_c1',    trasera: 'player', inv: true, marco: d => d._cl === 'multi' ? 'event_multi_2' : `event_${d._cl}`, hint: 'Carta de jugador: coste e iconos de habilidad.' },
  habilidad:     { label: 'Habilidad',     color: '#6e5a2f', tpl: 'habilidad_c1', trasera: 'player', inv: true, marco: d => `skill_${d._cl}`, hint: 'Carta de jugador: iconos de habilidad (sin coste).' },
  personaje:     { label: 'Investigador',  color: '#7a2f4a', tpl: 'personaje_c1', inv: true, marco: d => `investigator_${d._par}${d._cl === 'multi' || d._cl === 'specialist' ? 'neutral' : d._cl}`, marco_b: d => `investigator_back_${d._par}${d._cl === 'multi' || d._cl === 'specialist' ? 'neutral' : d._cl}`, hint: 'La carta del investigador (horizontal): habilidades, salud, cordura y capacidad; en el reverso, construcción del mazo e historia.' },
  debilidad_apoyo:     { label: 'Debilidad (apoyo)',     color: '#4a4a52', tpl: 'debilidad_apoyo_c1',     trasera: 'player', inv: true, marco: d => d.subtitulo ? 'asset_weakness_subtitle' : 'asset_weakness', hint: 'Debilidad con forma de Apoyo.' },
  debilidad_evento:    { label: 'Debilidad (evento)',    color: '#4a4a52', tpl: 'debilidad_evento_c1',    trasera: 'player', inv: true, marco: d => d.subtitulo ? 'event_weakness_subtitle' : 'event_weakness', hint: 'Debilidad con forma de Evento.' },
  debilidad_habilidad: { label: 'Debilidad (habilidad)', color: '#4a4a52', tpl: 'debilidad_habilidad_c1', trasera: 'player', inv: true, marco: d => d.subtitulo ? 'skill_weakness_subtitle' : 'skill_weakness', hint: 'Debilidad con forma de Habilidad.' },
  debilidad_enemigo:   { label: 'Debilidad (enemigo)',   color: '#4a4a52', tpl: 'debilidad_enemigo_c1',   trasera: 'player', inv: true, hint: 'Debilidad con forma de Enemigo.' },
  // v0.24 · pestaña «Otras»: el anverso y el reverso se eligen en cada carta (campos cara_a y cara_b, ver CARAS)
  especial: { label: 'Carta especial', color: '#2f6a6e', tpl: 'especial_c1', sufijo: true, hint: 'Carta con el anverso y el reverso a elegir. Por defecto, Carta de Escenario con texto en las dos caras.' },
  // v0.78 · la Carta de Historia se crea como carta especial (cara «Historia»); aquí está su plantilla
  carta_historia: { label: 'Carta de Historia', color: '#5f6a3c', tpl: 'historia_c1', sufijo: true, hint: 'Carta de Historia: un texto que cuenta algo de la trama. El color de los frisos se elige en cada carta. Se crea en la pestaña «Otras».' },
  completa: { label: 'Plan o Acto completo', color: '#8a5a2f', tpl: 'completa_c1', sufijo: true, hint: 'Plan o Acto con una ilustración especial que ocupa toda la carta, en las dos caras.' },
  // v0.53 · portada del escenario: sinNumero = no se numera ni cuenta en el total; sale la primera al exportar. Su reverso es la contraportada o una trasera
  portada: { label: 'Portada', color: '#8a6a2f', tpl: 'portada_c1', sinNumero: true, hint: 'Carta de portada del escenario, con contraportada. No lleva número ni cuenta entre las cartas.' },
};
// v0.78 · Color de los frisos de la Carta de Historia: [marco de Shoggoth, color con el marco propio]
const COLOR_HIST = { 'General': ['story_', '#585e3a'], 'Neutral': ['story_neutral', '#796f6c'], 'Guardián': ['story_guardian', '#485870'], 'Buscador': ['story_seeker', '#a3682e'], 'Rebelde': ['story_rogue', '#3e6648'], 'Místico': ['story_mystic', '#7a405a'], 'Superviviente': ['story_survivor', '#9e3c36'], 'Otro color': ['story_', '#585e3a'] };
function ponColorHist(d, own, s = '') {
  const c = COLOR_HIST[d['color_historia' + s]] || COLOR_HIST.General, otro = String(d['color_otro' + s] || '');
  d['color_friso' + s] = d['color_historia' + s] === 'Otro color' && /^#[0-9a-f]{6}$/i.test(otro) ? otro : c[1];
  if (!own?.['marco' + s]) d['marco' + s] = ASSETS[c[0]] || !ASSETS.story_ ? c[0] : 'story_';
}
const sinNumero = c => !!CARD_TYPES[c?.kind]?.sinNumero;
const REV_PORTADA = ['Contraportada', 'Trasera de escenario', 'Trasera de jugador'];
// Clases de las cartas de jugador: nombre en la carta → clave de las piezas CAP01 (asset_guardian, guardian_0…)
const CLASES = { 'Guardián': 'guardian', 'Buscador': 'seeker', 'Rebelde': 'rogue', 'Místico': 'mystic', 'Superviviente': 'survivor', 'Neutral': 'neutral', 'Multiclase': 'multi', 'Especialista': 'specialist' };
const RANURAS = { 'Mano': 'slot_hand', 'Dos manos': 'slot_hands', 'Arcano': 'slot_arcane', 'Dos arcanos': 'slot_arcanes', 'Aliado': 'slot_ally', 'Cuerpo': 'slot_body', 'Accesorio': 'slot_accessory', 'Tarot': 'slot_tarot', 'Cabeza': 'slot_hat', 'Pie': 'slot_foot', 'Máscara': 'slot_mask', 'En blanco': 'slot_blank' };
const HAB_COLOR = { voluntad: '#194669', intelecto: '#532c49', combate: '#76301a', agilidad: '#1a5c44', comodin: '#725514' }; // tomados de cartas oficiales (Voluntad, v0.64: mediana de First Aid, Daisy's Tote Bag, Peter Sylvestre, Old Book of Lore y Skids)
// v0.60 · Iconos de habilidad como en las cartas oficiales: rombo del color de la habilidad, contorno fino y el símbolo en blanco (herramientas/simbolos.py).
// Trazos de la fuente, no texto: el contorno tiene que quedar por fuera del símbolo. [escala, x, y, trazo]; el rombo mide 50 × 47 px a 300 ppp, como en la .18 Derringer.
const HAB_TRAZO = {
  voluntad: [0.05857, 16.49, 53.74, 'M375 667L412 662L430 658L447 653L463 646L479 638L494 627L509 616L524 603L538 590L550 575L562 561L571 546L579 530L586 513L592 496L597 478L602 442L602 406L600 389L596 372L584 337L556 275L550 262L543 251L522 221L516 212L512 201L510 190L509 177L510 164L512 151L520 123L533 82L538 68L571 12L576 -1L576 -11L571 -19L560 -24L544 -28L523 -29L499 -30L401 -27L305 -29L261 -27L244 -24L231 -19L224 -12L222 -1L224 11L238 48L240 59L239 66L234 71L226 73L218 73L187 72L178 72L169 74L145 85L131 95L124 100L115 113L113 119L113 135L117 160L117 168L115 174L112 180L107 186L83 204L79 208L76 213L77 218L80 223L99 242L101 247L100 252L95 256L86 260L51 271L41 276L33 283L30 290L31 300L36 311L72 365L79 378L84 391L86 403L85 414L76 460L75 471L76 484L83 511L93 540L107 568L114 581L123 592L132 602L154 621L178 636L203 649L228 658L254 665L280 668L309 670ZM467 467L459 489L447 508L431 525L413 538L392 547L370 552L347 553L325 549L304 541L284 529L268 514L254 495L245 475L240 452L239 430L243 407L251 386L263 367L278 350L297 337L318 327L340 322L362 322L385 325L406 333L425 345L442 361L455 379L465 400L470 422L471 445ZM422 419L417 407L410 395L401 385L390 377L377 371L364 368L350 368L337 370L324 375L312 382L302 391L295 403L289 415L286 428L285 442L288 455L292 468L300 480L309 490L320 498L332 503L346 506L359 507L373 505L386 500L397 493L407 483L415 472L421 460L424 446L424 433ZM383 449L377 459L367 466L355 468L343 466L333 459L326 449L324 437L326 426L333 415L343 409L355 406L367 409L377 415L383 426L386 437Z'],
  intelecto: [0.05395, 12.88, 52.26, 'M30 58L30 600L229 637L383 555L383 3L229 85ZM309 421L313 424L317 429L319 436L319 443L315 449L310 454L305 455L111 474L104 472L100 470L97 466L94 460L94 453L96 446L101 441L107 438L302 420ZM309 276L313 279L317 284L319 291L319 298L315 304L312 308L305 310L111 329L106 328L100 325L97 321L94 315L94 308L96 301L101 296L107 293L302 275ZM591 637L790 600L790 58L591 85L437 3L437 555ZM719 441L724 446L726 453L727 457L726 462L722 468L716 472L709 474L515 455L510 454L505 449L502 445L500 438L502 431L505 425L511 421L518 420L713 438ZM719 296L724 301L726 308L727 313L726 317L722 323L716 327L709 329L515 310L510 309L505 304L502 300L500 294L502 287L505 281L511 276L518 275L713 293Z'],
  combate: [0.05857, 17.69, 53.74, 'M223 124L213 151L478 193L484 195L492 201L490 166ZM552 25L206 -30L186 101L524 154ZM214 168L190 177L172 187L193 188L215 193L221 197L231 209L240 217L251 225L262 231L288 240L353 257L390 267L408 276L423 288L436 306L440 317L443 334L440 351L434 367L424 381L415 390L424 399L430 405L436 398L444 391L461 382L473 379L491 377L513 379L530 385L542 390L556 402L557 389L556 360L552 332L546 307L538 284L526 263L512 243L495 226L475 210ZM37 525L47 538L59 548L74 555L91 558L108 559L123 555L132 551L156 401L144 397L122 388L101 376L81 357L66 336L57 348L53 355L49 370L30 486L30 502L34 518ZM169 625L176 630L190 636L207 639L216 640L232 639L247 633L257 626L255 613L256 594L280 440L283 429L287 417L257 416L226 414L199 411L173 406L146 575L146 583L150 599L158 613ZM309 663L324 667L342 670L358 668L373 662L386 653L396 640L400 633L403 625L405 614L398 601L395 591L393 578L393 568L412 444L414 432L419 420L413 411L400 401L392 405L373 412L352 415L308 417L301 427L297 443L272 604L274 620L279 636L284 643L295 654ZM462 633L479 635L495 633L503 631L511 627L524 618L534 605L541 590L561 467L561 451L557 435L549 421L544 415L532 404L517 398L500 395L483 394L475 396L460 401L453 406L442 417L437 423L430 438L410 561L410 578L414 593L421 608L433 619L446 628ZM74 311L82 331L95 347L110 361L129 372L151 382L175 389L201 394L229 397L258 399L320 399L351 398L370 395L386 389L400 381L411 371L419 360L424 348L426 336L424 324L420 312L412 301L400 291L385 284L367 278L298 261L268 252L255 246L242 239L229 231L218 221L208 208L190 205L172 204L156 206L141 210L127 217L114 225L103 236L93 249L86 263L80 278L76 294Z'],
  agilidad: [0.05857, 18.66, 53.74, 'M444 183L430 177L422 192L436 206L444 217L452 231L457 244L462 258L469 301L472 333L472 362L471 393L466 424L460 454L451 482L440 511L435 520L439 545L442 577L443 608L441 639L436 670L455 646L472 621L486 593L499 565L509 534L517 503L523 471L526 437L528 403L527 368L523 332L515 279L511 263L505 247L497 233L489 221L479 209L468 199L456 190ZM425 216L416 207L403 236L394 262L385 289L378 316L371 344L366 377L373 381L375 384L376 388L376 391L374 395L370 397L367 398L374 458L375 487L374 515L372 545L366 574L358 605L378 582L396 557L412 532L425 505L436 478L445 449L451 421L455 392L457 363L456 333L454 304L446 261L443 248L438 237L432 226ZM189 460L201 451L214 445L227 440L241 436L255 435L270 435L284 436L297 439L310 443L323 448L334 454L344 462L345 430L348 391L284 367L199 384ZM286 347L351 371L356 341L363 312L370 284L379 257L399 205L411 180L436 132L443 116L449 100L452 86L453 73L452 61L450 50L445 41L440 33L433 26L425 21L416 18L406 16L350 10L331 50L314 38L295 28L274 18L252 9L229 1L204 -6L179 -13L126 -22L98 -25L42 -30L36 -18L31 -6L30 7L31 19L34 32L40 44L48 55L58 66L69 76L83 84L97 92L114 98L133 108L150 121L165 137L178 156L188 178L196 204L202 234L205 269L205 309L202 363Z'],
  comodin: [0.05874, 20.52, 53.80, 'M152 434L33 418L30 448L31 474L36 503L45 532L58 560L75 585L87 600L98 610L121 629L147 645L174 657L203 665L233 669L259 669L279 667L304 662L322 656L346 645L363 636L384 620L395 610L406 600L418 585L433 563L442 546L452 522L457 503L461 478L463 463L462 433L457 403L448 374L435 347L418 322L398 299L320 235L307 215L307 183L186 183L186 233L187 242L189 251L192 259L225 309L230 316L237 322L314 385L322 394L329 405L335 417L339 430L342 450L342 463L339 476L335 489L329 501L322 512L313 522L303 531L285 541L273 545L253 549L233 548L220 545L201 538L190 531L180 522L167 507L160 495L155 483L152 470L151 450ZM317 32L314 19L308 6L300 -5L290 -15L278 -22L265 -27L251 -29L237 -29L224 -26L211 -20L200 -12L190 -2L183 10L178 23L176 37L176 51L179 64L185 77L193 88L203 98L215 105L228 110L242 112L256 112L269 109L282 103L293 95L303 85L310 73L315 60L317 46Z'],
};
// En la carta: 1 em = 11 pt (el tamaño de la capa «Icono de habilidad»); al cambiar ese tamaño, el icono crece con él
function habSVG(h, enFrase) {
  const [s, x, y, d] = HAB_TRAZO[h], c = HAB_COLOR[h], t = `transform="translate(${x} ${y}) scale(${s} ${-s})" d="${d}"`;
  return `<svg class="${enFrase ? 'habl' : 'hab'}" viewBox="8 5 54 60" style="width:${enFrase ? '1.08em;height:1.2em' : '1.178em;height:1.309em'}"><path d="M10 35L35 11.5L60 35L35 58.5Z" fill="${c}"/><path ${t} fill="${c}" stroke="${c}" stroke-width="${(2 / s).toFixed(1)}" stroke-linejoin="round"/><path ${t} fill="#fff"/></svg>`;
}
// Campos que se eligen de una lista (en vez de escribirlos)
const FIELD_OPTS = { reverso: ['Trasera', 'Historia'], clase: Object.keys(CLASES), nivel: ['', '0', '1', '2', '3', '4', '5'], ranura: ['', ...Object.keys(RANURAS)], ranura2: ['', ...Object.keys(RANURAS)], variante: ['Normal', 'Paralelo'], unico: ['', 'unico'] };
// Campos que se pueden dejar vacíos a propósito (sin nivel, sin iconos, sin ranura…): vacío no vuelve al valor de ejemplo
const VACIABLE = /^(nivel|iconos|ranura2?|unico)(_b)?$/;
// Un objeto no tiene salud ni cordura: en los Apoyos Historia también se pueden dejar vacíos estos campos
// v0.59: en el Creador de investigadores un campo vacío está vacío (no vuelve al texto de ejemplo de la plantilla)
const vaciable = (k, kind) => INV || VACIABLE.test(k) || kind === 'apoyo_historia' && /^(subtitulo|salud|cordura|coste)$/.test(k);
const quitaAcentos = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Datos automáticos de las cartas de investigador: marco, círculo de coste, cajas de iconos, ranuras, salud/cordura, estrella de único
function autoInv(card, d) {
  const ct = CARD_TYPES[card.kind]; if (!ct || !ct.inv) return;
  const own = card.props ? datosFamilia(card) : {};
  if (card.props?.deInv) { d.nivel = ''; if (!own.clase) d.clase = claseDeInv(card.props.deInv); } // cartas propias de un investigador: sin nivel y, si no se dice otra, de su clase
  d._cl = CLASES[d.clase] || 'neutral'; d._par = d.variante === 'Paralelo' ? 'parallel_' : '';
  const deb = /^debilidad/.test(card.kind);
  if (ct.marco && !own.marco) d.marco = ct.marco(d);
  if (ct.marco_b && !own.marco_b) d.marco_b = ct.marco_b(d);
  d.estrella = d.unico ? '[unico]' : '';
  if (!own.coste_img) d.coste_img = deb ? 'weakness_no_level' : `${d._cl}_${d.nivel !== '' && d.nivel != null ? d.nivel : 'no_level'}`;
  if (!own.nivel_img) d.nivel_img = !deb && +d.nivel > 0 ? 'level_' + d.nivel : '';
  d.aro_img = deb ? '' : `skill_${d.nivel !== '' && d.nivel != null ? d.nivel : 'no_level'}`; // v0.59 · Habilidad: media luna con los puntos (nivel 0 apagados) o lisa si no tiene nivel
  const habs = quitaAcentos(d.iconos).split(/[\s,;]+/).map(h => h === 'comodín' ? 'comodin' : h).filter(h => HAB_COLOR[h]).slice(0, 5);
  for (let i = 0; i < 5; i++) { const h = habs[i]; d['hab' + (i + 1)] = h ? `[hab:${h}]` : ''; d['caja' + (i + 1)] = h ? `skill_box_${deb ? 'weakness' : d._cl}` : ''; }
  d.ranura_img = RANURAS[d.ranura] || ''; d.ranura2_img = RANURAS[d.ranura2] || '';
  d.salud_img = d.salud && card.kind !== 'personaje' ? 'health_base' : ''; d.cordura_img = d.cordura && card.kind !== 'personaje' ? 'sanity_base' : '';
}
const INV_AUTO = ['_cl', '_par', 'estrella', 'coste_img', 'nivel_img', 'aro_img', 'ranura_img', 'ranura2_img', 'salud_img', 'cordura_img', ...[1, 2, 3, 4, 5].flatMap(i => ['hab' + i, 'caja' + i])];
const isCard = n => !!(n && CARD_TYPES[n.kind]);
const KINDS = {
  ...Object.fromEntries(Object.entries(CARD_TYPES).map(([k, t]) => [k, { label: t.label, color: t.color, out: 'carta', hint: t.hint, card: true }])),
  coleccion: { label: 'Colección', color: '#86742a', out: 'coleccion', tab: 'col', hint: 'Subgrupo de cartas del escenario con su icono (negro). Engancha a su izquierda nodos de Plan y Acto, Lugares, Traiciones…: sus cartas son de esta colección. Da la numeración 1/4, 2/4… Doble clic: su pestaña.' },
  historia: { label: 'Plan y Acto', color: '#5d4a8a', out: 'carta', group: true, tab: 'historia', hint: 'Todos los Planes y Actos. Se crean y se encadenan en la pestaña «Plan y Acto».' },
  lugares: { label: 'Lugares', color: '#2f6e4a', out: 'carta', group: true, tab: 'mapa', hint: 'Todos los Lugares. Se crean, se definen y se conectan en la pestaña «Lugares».' },
  traiciones: { label: 'Traiciones', color: '#5b3c6e', out: 'carta', group: true, tab: 'traiciones', hint: 'Todas las Traiciones, de cualquier colección. Se crean y se ven juntas en la pestaña «Traiciones».' },
  enemigos: { label: 'Enemigos', color: '#6e3c3c', out: 'carta', group: true, tab: 'enemigos', hint: 'Todos los Enemigos y Enemigos únicos. Se crean y se ven juntos en la pestaña «Enemigos».' },
  apoyos: { label: 'Apoyos Historia', color: '#2f5a8a', out: 'carta', group: true, tab: 'apoyos', hint: 'Personajes y objetos que se encuentran durante la historia y ayudan a los investigadores. Se crean en la pestaña «Ap. Historia».' },
  otros: { label: 'Debilidades', color: '#4a4a52', out: 'carta', group: true, tab: 'otros', hint: 'Todas las Debilidades: Traición, Apoyo, Evento, Habilidad y Enemigo. Se crean y se ven juntas en la pestaña «Debilidad».' },
  investigadores: { label: 'Investigador', color: '#7a2f4a', out: 'carta', group: true, tab: 'investigador', hint: 'Cartas de investigador: Apoyo, Evento, Habilidad y la carta del Investigador (las debilidades van en la pestaña «Debilidad»). Se crean en la pestaña «Investigador».' },
  especiales: { label: 'Otras', color: '#2f6a6e', out: 'carta', group: true, tab: 'otras', hint: 'Cartas especiales que no salen en todos los escenarios: Carta de Escenario y cualquier combinación de anverso y reverso. Se crean en la pestaña «Otras».' },
};
const TAB_LBL = { nodos: 'Nodos', historia: 'Plan y Acto', mapa: 'Lugares', traiciones: 'Traiciones', enemigos: 'Enemigos', apoyos: 'Ap. Historia', otros: 'Debilidad', investigador: 'Investigador', otras: 'Otras' };
// Grupos básicos (a la derecha de la Referencia) y qué cartas acepta cada grupo de enganche
const GROUP_KINDS = ['historia', 'lugares', 'traiciones', 'enemigos', 'apoyos', 'otros', 'investigadores', 'especiales'];
const GROUP_ACCEPTS = {};
const GROUP_FOR = {};
const isLinkGroup = n => false;
// Cartas que viven en una pestaña (no salen en el grafo general; las representa su nodo de grupo)
const GROUP_OF = { plan: 'historia', acto: 'historia', lugar: 'lugares', traicion: 'traiciones', enemigo: 'enemigos', enemigo_unico: 'enemigos', apoyo_historia: 'apoyos', debilidad: 'otros', apoyo: 'investigadores', evento: 'investigadores', habilidad: 'investigadores', personaje: 'investigadores', debilidad_apoyo: 'otros', debilidad_evento: 'otros', debilidad_habilidad: 'otros', debilidad_enemigo: 'otros', especial: 'especiales', carta_historia: 'especiales', completa: 'especiales', portada: 'especiales' };
const grupoKind = c => GROUP_OF[c.kind];
const isGroup = n => !!(n && KINDS[n.kind]?.group);
const PORT_LBL = { coleccion: 'Colección', cartas: 'Cartas', colecciones: 'Colecciones' };
// Símbolos de lugar (piezas de la carpeta piezas/)
const SIMBOLOS = ['Circulo', 'Cuadrado', 'Triangulo', 'Rombo', 'Cruz', 'T', 'Tilde', 'Luna', 'Igual', 'Corazon', 'Picas', 'Coma', 'Estrella', 'Reloj Arena', 'Trilobites'];
const MAX_CON = 6;

function newGNode(kind, x, y, props = {}) {
  let base;
  if (CARD_TYPES[kind]) base = { data: {} };
  else base = {
    coleccion: () => ({ nombre: 'Colección', icono: '' }),
    historia: () => ({ nombre: 'Plan y Acto' }),
    lugares: () => ({ nombre: 'Lugares', orden: [] }),
  }[kind]?.() || { nombre: KINDS[kind].label };
  if (CARD_TYPES[kind] && tipoPartida(kind) !== kind) base.plantilla = tipoPartida(kind);
  if (kind === 'referencia') Object.assign(base, { copyright: '© 2026 Fan-made', inicio: 1, cifras: 0, icono: '' });
  return { id: uid(), kind, x, y, props: Object.assign(base, props) };
}

// ---- maquetaciones por tipo (P.tipos) ----
// v0.27: sale de la biblioteca plantillas/ (LIB, plantillas.js); templates.js solo se usa si falta el archivo
function buildTipo(kind) {
  const b = LIB[kind]; if (b) return { id: 'tipo_' + kind, kind: 'tipo', tipo: b.tipo, origen: { rev: b.rev }, props: clone(b.plantilla) };
  const ct = CARD_TYPES[kind], t = TEMPLATES[ct.tpl];
  const d = { ...clone(t.data), ...EJEMPLOS[kind] };
  if (ct.trasera) d.trasera = ct.trasera;
  return { id: 'tipo_' + kind, kind: 'tipo', tipo: kind, props: { name: ct.label, size: { ...t.size }, faces: [{ name: t.faceNames?.[0] || 'Anverso', nodes: t.build() }, { name: t.faceNames?.[1] || 'Reverso', nodes: t.back ? t.back() : [] }], defaults: d } };
}
function ensureTipos() {
  P.tipos = P.tipos || {};
  for (const k in CARD_TYPES) if (!P.tipos[k]) P.tipos[k] = buildTipo(k);
}
const tipoNode = kind => { ensureTipos(); return P.tipos[kind]; };
// Plantilla que usa una carta (P.tipos[id]) y plantilla de partida de un tipo en este proyecto
const tipoIdDe = c => { const p = c.props?.plantilla || basicaDe(c)?.props.plantilla; return p && P.tipos?.[p] ? p : c.kind; };
const tipoDe = c => tipoNode(tipoIdDe(c));
const tipoPartida = kind => { const id = P.plantillaDe?.[kind]; return id && P.tipos?.[id] ? id : kind; };

// Maquetación propia de una carta (props.maq): se presenta como un «tipo» que solo usa esa carta
function cardTpl(c) {
  const t = tipoDe(c);
  return { id: 'carta_' + c.id, kind: 'tipo', tipo: c.kind, carta: c.id, props: { name: t.props.name, size: t.props.size, faces: c.props.maq.faces, defaults: t.props.defaults } };
}
const gnode = id => {
  if (typeof id === 'string' && id.startsWith('tipo_')) return tipoNode(id.slice(5));
  if (typeof id === 'string' && id.startsWith('carta_')) { const c = P.nodes.find(n => n.id === id.slice(6)); return c && c.props.maq ? cardTpl(c) : null; }
  return P.nodes.find(n => n.id === id);
};
const linksTo = (id, port) => P.links.filter(l => l.to === id && (port == null || l.port === port)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const linksFrom = id => P.links.filter(l => l.from === id);
const srcOf = (id, port) => { const l = linksTo(id, port)[0]; return l ? gnode(l.from) : null; };
function templateOf(card) { if (!isCard(card)) return null; const b = !card.props.maq && basicaDe(card); return card.props.maq ? cardTpl(card) : b?.props.maq ? cardTpl(b) : tipoDe(card); }
// ---- v0.59: familias de niveles (Creador de investigadores) ----
// Una mejora es otra carta con props.mejoraDe = id de su carta básica. En props.data solo guarda lo que cambia; lo demás sale de la básica.
const basicaDe = c => c?.props?.mejoraDe ? P.nodes.find(n => n.id === c.props.mejoraDe) : null;
const datosFamilia = c => { const b = basicaDe(c); return b ? { ...b.props.data, ...c.props.data } : c.props.data || {}; };
const claseDeInv = id => { const i = gnode(id); return i && (i.props.data.clase || tipoDe(i).props.defaults.clase) || 'Neutral'; };

function inputsOf(n) {
  if (n.kind === 'referencia') return [{ id: 'colecciones', type: 'coleccion', multi: true }, { id: 'cartas', type: 'carta', multi: true }];
  if (n.kind === 'coleccion') return [{ id: 'cartas', type: 'carta', multi: true }];
  if (isLinkGroup(n)) return [{ id: 'cartas', type: 'carta', multi: true }];
  if (isCard(n)) return [{ id: 'coleccion', type: 'coleccion' }];
  return [];
}
function canLink(fromNode, toNode, port) {
  if (!fromNode || !toNode || fromNode === toNode) return false;
  if (port === 'cartas') {
    if (fromNode.kind === 'referencia' || GROUP_OF[fromNode.kind]) return false;
    if ((toNode.kind === 'referencia' || toNode.kind === 'coleccion') && !isGroup(fromNode)) return false; // a la Referencia y a las Colecciones se enganchan grupos
    if (isLinkGroup(toNode)) { const acc = GROUP_ACCEPTS[toNode.kind]; if (!isCard(fromNode) || (acc && !acc.includes(fromNode.kind))) return false; }
  }
  const inp = inputsOf(toNode).find(p => p.id === port);
  return inp && KINDS[fromNode.kind]?.out === inp.type;
}
function addLink(from, to, port) {
  const fn = gnode(from), tn = gnode(to);
  if (!canLink(fn, tn, port)) return false;
  const inp = inputsOf(tn).find(p => p.id === port);
  if (P.links.some(l => l.from === from && l.to === to && l.port === port)) return false;
  if (!inp.multi) P.links = P.links.filter(l => !(l.to === to && l.port === port));
  if (port === 'cartas') P.links = P.links.filter(l => !(l.from === from && l.port === 'cartas'));
  if (port === 'colecciones' || port === 'coleccion' && tn.kind === 'referencia') P.links = P.links.filter(l => !(l.from === from && (l.port === 'colecciones' || l.port === 'coleccion' && gnode(l.to)?.kind === 'referencia')));
  const order = Math.max(0, ...linksTo(to, port).map(l => (l.order ?? 0) + 1));
  P.links.push({ id: uid(), from, to, port, order });
  return true;
}
function removeNode(id) {
  P.nodes = P.nodes.filter(n => n.id !== id); P.links = P.links.filter(l => l.from !== id && l.to !== id);
  for (const b of [P.mapa, P.historia]) if (b) { delete b.pos[id]; b.edges = b.edges.filter(e => e.from !== id && e.to !== id); }
}

// ---- tableros (pestañas Mapa de lugares y Plan y Acto) ----
function board(name) { P[name] = P[name] || { pos: {}, edges: [] }; return P[name]; }

// Símbolo de cada lugar: el propio o uno libre asignado automáticamente (se guarda).
function ensureSimbolos() {
  const lugares = P.nodes.filter(n => n.kind === 'lugar');
  const used = new Set(lugares.map(n => n.props.data.simbolo).filter(Boolean));
  lugares.forEach(n => { if (!n.props.data.simbolo) { const s = SIMBOLOS.find(s => !used.has(s)) || SIMBOLOS[0]; n.props.data.simbolo = s; used.add(s); } });
}
// Lugares a los que se puede ir desde «id» (flecha de id a otro, o doble)
function conexionesDe(id) {
  const out = [];
  board('mapa').edges.forEach(e => {
    if (e.from === id) out.push(e.to);
    else if (e.to === id && e.both !== false) out.push(e.from);
  });
  return [...new Set(out)].map(gnode).filter(Boolean);
}
// Orden en la historia: cadenas de planes y de actos (1, 2, 3…) siguiendo las flechas
function ordenHistoria() {
  const h = board('historia'), res = {};
  for (const kind of ['plan', 'acto']) {
    const cards = P.nodes.filter(n => n.kind === kind);
    const next = {}, hasPrev = new Set();
    h.edges.forEach(e => { const a = gnode(e.from), b = gnode(e.to); if (a?.kind === kind && b?.kind === kind) { (next[e.from] = next[e.from] || []).push(e.to); hasPrev.add(e.to); } });
    const pos = id => h.pos[id] || { x: 0, y: 0 };
    const roots = cards.filter(c => !hasPrev.has(c.id)).sort((a, b) => pos(a.id).x - pos(b.id).x || pos(a.id).y - pos(b.id).y);
    const seen = new Set(); let n = 0;
    const walk = (id, k) => { if (seen.has(id)) return; seen.add(id); res[id] = k; (next[id] || []).forEach(t => walk(t, k + 1)); };
    roots.forEach(r => { if (!seen.has(r.id)) walk(r.id, 1); });
    cards.forEach(c => { if (!(c.id in res)) res[c.id] = ++n; });
  }
  return res;
}

// ---- grupos y referencia ----
// Puede haber varios nodos de un mismo grupo (uno suelto en la Referencia y otros dentro de Colecciones).
// El grupo «principal» de un tipo es el enganchado a la Referencia (o uno sin enganchar).
const groupsOf = kind => P.nodes.filter(n => n.kind === kind);
const parentOf = g => { const l = g && linksFrom(g.id).find(l => l.port === 'cartas'); return l ? gnode(l.to) : null; };
const groupNode = kind => { const gs = groupsOf(kind); return gs.find(g => parentOf(g)?.kind === 'referencia') || gs.find(g => !parentOf(g)) || gs[0]; };
// Grupo al que pertenece una carta de pestaña (props.grupo; si no, el principal de su tipo)
function grupoDe(card) {
  const k = grupoKind(card); if (!k) return null;
  const g = card.props.grupo && gnode(card.props.grupo);
  return g && g.kind === k ? g : groupNode(k);
}
// Colección de una carta: la del nodo de grupo en el que está (la Referencia: su enlace «Colección»)
function colOf(card) {
  if (!card) return null;
  if (GROUP_OF[card.kind]) { const p = parentOf(grupoDe(card)); return p && p.kind === 'coleccion' ? p : null; }
  return srcOf(card.id, 'coleccion');
}
// Referencia de una colección: la enlazada; si solo hay una Referencia, esa
function refOfCol(col) {
  const l = linksFrom(col.id).find(l => (l.port === 'colecciones' || l.port === 'coleccion') && gnode(l.to)?.kind === 'referencia');
  if (l) return gnode(l.to);
  const rs = referencias(); return rs.length === 1 ? rs[0] : null;
}
// Mete la carta en la colección: en su nodo de grupo de ese tipo (se crea si no existe); sin colección = grupo principal
function setCardColeccion(card, colId) {
  const k = grupoKind(card); if (!k) { P.links = P.links.filter(l => !(l.to === card.id && l.port === 'coleccion')); if (colId) addLink(colId, card.id, 'coleccion'); return; }
  if (!colId) { delete card.props.grupo; return; }
  const col = gnode(colId); if (!col) return;
  let g = groupsOf(k).find(x => parentOf(x) === col);
  if (!g) {
    const n = linksTo(col.id, 'cartas').length;
    g = newGNode(k, col.x - 330, col.y + n * 150); P.nodes.push(g); addLink(g.id, col.id, 'cartas');
  }
  card.props.grupo = g.id;
}
// v0.13: las colecciones se eligen por nodo de grupo (antes: un enlace por carta)
function migrateV9() {
  if ((P.version || 0) >= 9) { P.links.forEach(l => { if (l.port === 'coleccion' && gnode(l.to)?.kind === 'referencia') l.port = 'colecciones'; }); return; }
  P.nodes.filter(n => GROUP_OF[n.kind]).forEach(c => {
    const l = P.links.find(l => l.to === c.id && l.port === 'coleccion'); if (!l) return;
    P.links = P.links.filter(x => x !== l); setCardColeccion(c, l.from);
  });
  P.links.forEach(l => { if (l.port === 'coleccion' && gnode(l.to)?.kind === 'referencia') l.port = 'colecciones'; });
  const rs = referencias(); // colecciones sueltas: a la única Referencia
  if (rs.length === 1) P.nodes.filter(n => n.kind === 'coleccion' && !linksFrom(n.id).some(l => l.port === 'colecciones' || l.port === 'coleccion' && gnode(l.to)?.kind === 'referencia')).forEach(c => addLink(c.id, rs[0].id, 'colecciones'));
  P.version = 9;
}
// v0.23b: las debilidades de investigador pasan de la pestaña «Investigador» a «Debilidad» (grupo «otros»)
function migrateDebilidades() {
  P.nodes.filter(n => /^debilidad_/.test(n.kind) && n.props.grupo).forEach(c => {
    const g = gnode(c.props.grupo); if (!g || g.kind !== 'investigadores') return;
    const p = parentOf(g); if (p && p.kind === 'coleccion') setCardColeccion(c, p.id); else delete c.props.grupo;
  });
  P.nodes.filter(n => n.kind === 'otros' && n.props.nombre === 'Otros').forEach(g => g.props.nombre = 'Debilidades');
  ['plan', 'acto'].forEach(k => { const t = P.tipos?.[k], f = t?.props?.faces?.[1]; if (f && f.nodes.some(n => n.name === 'Marco (Historia)')) t.props.faces[1] = buildTipo(k).props.faces[1]; }); // arreglo: reverso de Plan/Acto pisado (21-12)
  P.nodes.forEach(c => { if ((c.kind === 'plan' || c.kind === 'acto') && c.props.maq?.faces?.[1]?.nodes.some(n => n.name === 'Marco (Historia)')) c.props.maq.faces[1] = clone(tipoDe(c).props.faces[1]); });
  const dd = P.tipos?.debilidad_apoyo?.props?.defaults; if (dd && dd.subtitulo === 'Fue culpa mía') { dd.subtitulo = ''; dd.unico = ''; } // «Apoyo» sin subtítulo; «Apoyo único» lo pone
  const dh = P.tipos?.debilidad_habilidad?.props?.defaults; if (dh && dh.subtitulo === 'Hambre sin fin') dh.subtitulo = ''; // Habilidad: marco skill_weakness
}
// v0.42: los Apoyos de la pestaña «Apoyos» (v0.40, props.deEscenario) son ahora cartas de tipo Apoyo Historia. Siguen en su grupo y con su número
function migrateApoyos() {
  P.nodes.filter(n => n.kind === 'apoyo' && n.props.deEscenario).forEach(c => { ensureTipos(); delete c.props.deEscenario; cambiaTipoApoyo(c, 'apoyo_historia'); });
  P.nodes.filter(n => n.kind === 'apoyos' && n.props.nombre === 'Apoyos').forEach(g => { g.props.nombre = KINDS.apoyos.label; });
}
const referencias = () => P.nodes.filter(n => n.kind === 'referencia');
// Pone el grupo nuevo «g» justo antes de «v» en la numeración, para que ningún número cambie al pasar cartas de uno a otro,
// y su nodo debajo de los demás grupos
function junto(g, v) {
  const lg = linksFrom(g.id).find(l => l.port === 'cartas'), lv = linksFrom(v.id).find(l => l.port === 'cartas' && l.to === lg?.to);
  if (lv) {
    const o = lv.order ?? 0; linksTo(lg.to, 'cartas').forEach(l => { if (l !== lg && (l.order ?? 0) >= o) l.order = (l.order ?? 0) + 1; }); lg.order = o;
    const bl = gnode(lg.to).props.bloques, i = bl ? bl.indexOf(v.id) : -1; if (i >= 0) bl.splice(i, 0, g.id);
  }
  const gs = P.nodes.filter(n => isGroup(n) && n !== g && parentOf(n)?.kind !== 'coleccion');
  g.x = v.x; g.y = Math.max(...gs.map(n => n.y + 110 + 20 * Math.min(9, membersOf(n).length)));
}
// Cambia una carta entre «Apoyo» (de jugador) y «Apoyo Historia». Lo que no tenía escrito sigue diciendo lo mismo
// aunque la otra plantilla traiga otro valor de ejemplo (p. ej. un objeto sin salud ni cordura).
function cambiaTipoApoyo(card, kind) {
  const antes = tipoDe(card).props.defaults, own = card.props.data, de = card.kind, suya = tipoIdDe(card) !== card.kind;
  card.kind = kind; if (suya) return; // con una plantilla mía no cambia nada
  delete card.props.plantilla; if (tipoPartida(kind) !== kind) card.props.plantilla = tipoPartida(kind);
  const ahora = tipoDe(card).props.defaults;
  for (const k of new Set([...Object.keys(antes), ...Object.keys(ahora)])) {
    if (AUTO_FIELDS.includes(k) || own[k] != null && own[k] !== '') continue;
    const v = own[k] === '' && vaciable(k, de) ? '' : antes[k] ?? ''; if (v !== (ahora[k] ?? '') && (v !== '' || vaciable(k, kind))) own[k] = v;
  }
}
// Pasa una carta de Apoyo a la pestaña «Ap. Historia» (si) o a «Investigador», sin sacarla de su colección
function ponApoyo(card, si) {
  if (card.kind !== (si ? 'apoyo' : 'apoyo_historia')) return false;
  const col = colOf(card), tab = KINDS[grupoKind(card)].tab;
  cambiaTipoApoyo(card, si ? 'apoyo_historia' : 'apoyo');
  delete card.props.grupo; ensureGroups(); if (col) setCardColeccion(card, col.id);
  delete board(tab).pos[card.id]; delete board(tab).fija?.[card.id]; return true;
}
// Crea los nodos de grupo que falten, a la derecha de la Referencia, y los enlaza a ella si solo hay una.
// todos = también Traiciones, Enemigos y Otros (proyecto nuevo); si no, solo Plan y Acto y Lugares.
function ensureGroups(todos) {
  migrateV9();
  migrateDebilidades();
  migrateApoyos();
  const refs = referencias(), r = refs[0];
  GROUP_KINDS.forEach(k => {
    let g = groupNode(k);
    if (g && parentOf(g)?.kind === 'coleccion') g = null; // el principal no puede ser el de una colección
    const vecino = !g && k === 'apoyos' && groupNode('investigadores'); // proyecto anterior a la pestaña «Apoyos»
    if (!g) { const i = GROUP_KINDS.indexOf(k); g = newGNode(k, r ? r.x + 340 : 400, (r ? r.y - 120 : 0) + [0, 170, 340, 560, 780, 1000, 1220, 1440][i]); P.nodes.push(g); }
    if (refs.length === 1 && !linksFrom(g.id).some(l => l.port === 'cartas')) addLink(g.id, refs[0].id, 'cartas');
    if (vecino) junto(g, vecino);
  });
}
// Cartas de un grupo, en orden: planes y actos siguiendo las flechas; lugares en el orden de su lista
function membersOf(g) {
  if (g.kind === 'historia') {
    if (!HISTCACHE) HISTCACHE = ordenHistoria();
    const by = k => P.nodes.filter(n => n.kind === k && grupoDe(n) === g).sort((a, b) => (HISTCACHE[a.id] || 0) - (HISTCACHE[b.id] || 0));
    return [...by('plan'), ...by('acto')];
  }
  if (g.kind !== 'historia') { // lugares, traiciones, enemigos, otros: en el orden de su lista
    const ls = P.nodes.filter(n => grupoKind(n) === g.kind && grupoDe(n) === g), ord = g.props.orden || [];
    return [...ord.map(id => ls.find(l => l.id === id)).filter(Boolean), ...ls.filter(l => !ord.includes(l.id))];
  }
  if (isLinkGroup(g)) return linksTo(g.id, 'cartas').map(l => gnode(l.from)).filter(isCard);
  return [];
}
// Referencia (escenario) a la que pertenece una carta
function refOf(card) {
  if (!card) return null;
  if (card.kind === 'referencia') return card;
  if (card.kind === 'coleccion') return refOfCol(card);
  const g = GROUP_OF[card.kind] ? grupoDe(card) : isGroup(card) ? card : null; if (!g) return null;
  const p = parentOf(g);
  return !p ? null : p.kind === 'referencia' ? p : p.kind === 'coleccion' ? refOfCol(p) : null;
}
// ---- v0.26: bloques de numeración ----
// Un bloque es un grupo enganchado a la Referencia o una Colección entera. Orden: r.props.bloques (ids); los que no
// estén ahí van detrás, en el orden de siempre (grupos por su enlace y después colecciones). b.props.inicioFijo = empieza en ese nº.
function bloquesDe(r) {
  const cols = P.nodes.filter(n => n.kind === 'coleccion' && refOfCol(n) === r)
    .sort((a, b) => ((linksTo(r.id, 'colecciones').find(l => l.from === a.id)?.order ?? 999) - (linksTo(r.id, 'colecciones').find(l => l.from === b.id)?.order ?? 999)) || a.y - b.y);
  const nat = [...linksTo(r.id, 'cartas').map(l => gnode(l.from)).filter(isGroup), ...cols], ord = r.props.bloques || [];
  return [...ord.map(id => nat.find(b => b.id === id)).filter(Boolean), ...nat.filter(b => !ord.includes(b.id))];
}
// Pone «orden» en los sitios que esos mismos ids ocupan dentro de «ids» (los demás no se mueven)
function enSuSitio(ids, orden) { const s = new Set(orden), q = [...orden]; return ids.map(id => s.has(id) ? q.shift() : id); }
// Cartas de un bloque, en orden. Colección: col.props.orden si se ha ordenado a mano (los Planes y Actos siguen sus flechas)
function cardsOfBloque(b) {
  if (isGroup(b)) return membersOf(b);
  const gs = linksTo(b.id, 'cartas').map(l => gnode(l.from)).filter(isGroup), cs = gs.flatMap(membersOf), ord = b.props.orden;
  if (!ord) return cs;
  const vivas = cs.map(c => c.id), ids = [...ord.filter(id => vivas.includes(id)), ...vivas.filter(id => !ord.includes(id))];
  return enSuSitio(ids, gs.filter(g => g.kind === 'historia').flatMap(membersOf).map(c => c.id)).map(id => cs.find(c => c.id === id));
}
// Cambia el orden de un bloque; el de una colección se guarda también en sus grupos para que las pestañas coincidan
function ordenarBloque(b, ids) {
  b.props.orden = ids;
  if (b.kind === 'coleccion') linksTo(b.id, 'cartas').map(l => gnode(l.from)).filter(isGroup).forEach(g => { const ms = new Set(membersOf(g).map(c => c.id)); g.props.orden = ids.filter(id => ms.has(id)); });
}
function ordenarGrupo(g, ids) {
  g.props.orden = ids; const col = parentOf(g);
  if (col?.kind === 'coleccion' && col.props.orden) col.props.orden = enSuSitio(cardsOfBloque(col).map(c => c.id), ids);
}
// Cartas de un escenario en orden: la Referencia y después sus bloques
const cardsOfRef = r => (r.props.sinCarta ? ordenInv(r) : [r, ...bloquesDe(r).flatMap(cardsOfBloque)]).filter(c => !sinNumero(c));
const copiasDe = c => c.guia ? 1 : Math.max(1, parseInt(baseData(c).copias) || 1);
// Cada copia física de las cartas (una entrada por copia: cambia su posición 1/4, 2/4…)
const copyList = cards => cards.flatMap(c => Array.from({ length: copiasDe(c) }, (_, i) => [c, i]));
const copySuffix = () => '';  // cada copia ya tiene su propio nº en el nombre de archivo
const totalCartas = r => cardsOfRef(r).reduce((s, c) => s + copiasDe(c), 0);

// ---- numeración de cada escenario ----
// Reparte los números: cada bloque sigue al anterior salvo que tenga inicio fijo.
// tramos: {b, cards, k (con copias), ini, fin, fijo} · pisan: [a, b, desde, hasta] · huecos: {de, a, antes}
function planNumeros(r) {
  let num = parseInt(r.props.inicio) || 1; const pad = parseInt(r.props.cifras) || 0, nums = {};
  if (r.props.sinCarta) return planInv(r, num, pad); // v0.59 Creador de investigadores: la Referencia no es una carta (investigadores.js)
  const tramos = [{ b: r, cards: [r] }, ...bloquesDe(r).map(b => ({ b, cards: cardsOfBloque(b).filter(c => !sinNumero(c)) }))];
  tramos.forEach(t => {
    t.k = t.cards.reduce((s, c) => s + copiasDe(c), 0); t.fijo = t.b !== r && parseInt(t.b.props.inicioFijo) > 0;
    if (t.fijo && t.k) num = parseInt(t.b.props.inicioFijo); // un bloque vacío no mueve a los siguientes
    t.ini = num; t.fin = num + t.k - 1; let pos = 0; const col = t.b.kind === 'coleccion';
    t.cards.forEach(c => {
      const k = copiasDe(c), numeros = Array.from({ length: k }, (_, i) => String(num + i).padStart(pad, '0'));
      // con colección: posición dentro de la colección; sin colección y con varias copias: 1/k … k/k
      const posiciones = col || k > 1 ? Array.from({ length: k }, (_, i) => `${(col ? pos : 0) + i + 1}/${col ? t.k : k}`) : [''];
      nums[c.id] = { numero: numeros[0], numeros, rango: k > 1 ? `${numeros[0]}-${numeros[k - 1]}` : numeros[0], posicion: k > 1 ? `${posiciones[0].split('/')[0]}-${posiciones[k - 1]}` : posiciones[0], posiciones, escenarioId: r.id };
      num += k; pos += k;
    });
  });
  const llenos = tramos.filter(t => t.k), pisan = [], huecos = [];
  llenos.forEach((a, i) => llenos.slice(i + 1).forEach(b => { const de = Math.max(a.ini, b.ini), h = Math.min(a.fin, b.fin); if (de <= h) pisan.push([a.b, b.b, de, h]); }));
  let max = null; [...llenos].sort((a, b) => a.ini - b.ini).forEach(t => { if (max != null && t.ini > max + 1) huecos.push({ de: max + 1, a: t.ini - 1, antes: t.b }); max = Math.max(max ?? t.fin, t.fin); });
  return { tramos, nums, pisan, huecos, min: Math.min(...llenos.map(t => t.ini)), max };
}
const numbering = () => Object.assign({}, ...referencias().map(r => planNumeros(r).nums));
let NUMCACHE = null, HISTCACHE = null;
function invalidate() { NUMCACHE = null; HISTCACHE = null; }

// Datos antes de numerar: tipo < colección < escenario < propios < automáticos (símbolos, conexiones, orden)
function baseData(card) {
  const t = templateOf(card);
  const d = Object.assign({}, t ? t.props.defaults : {});
  const g = colOf(card);
  if (g) { d.coleccion = g.props.nombre; if (g.props.icono) d.icono_set = g.props.icono; }
  const el = refOf(card);
  if (el) { d.escenario = propiosDe(el).titulo || TEMPLATES.referencia_eloi.data.titulo; if (el.props.copyright) d.copyright = el.props.copyright; if (el.props.icono && !CARD_TYPES[card.kind]?.iconoPropio) d.icono_escenario = el.props.icono; }
  if (!g && el && el.props.icono && GROUP_OF[card.kind]) d.icono_set = el.props.icono; // carta del escenario (sin colección): icono grande = el del escenario
  const bas = basicaDe(card), own = bas ? { ...propiosDe(bas), ...propiosDe(card) } : propiosDe(card); // en el idioma que se ve (idioma.js)
  for (const [k, v] of Object.entries(own)) if (v != null && (v !== '' || vaciable(k, card.kind))) d[k] = v;
  if (card.kind === 'especial') return traduceFijos(card, datosCaras(card, d, own));
  if (CARD_TYPES[card.kind].reversos) datosReverso(card, d, own);
  autoInv(card, d);
  if (card.kind === 'portada') { // sin escribir: el título del escenario, la misma ilustración por detrás
    if (!own.titulo) d.titulo = d.escenario || d.titulo; if (!d.ilustracion_b) d.ilustracion_b = d.ilustracion;
    const r = reversoDe(card); if (r !== 'Contraportada' && (!d.trasera || ['encounter', 'player'].includes(d.trasera))) d.trasera = r === 'Trasera de jugador' ? 'player' : 'encounter';
  }
  if (card.kind === 'carta_historia') ['', '_b'].forEach(s => ponColorHist(d, own, s));
  if (card.kind === 'completa') { d.etiqueta = d.plan_acto || 'Plan'; if (!own.ilustracion_b) d.ilustracion_b = d.ilustracion; if (!own.cifra && d.etiqueta === 'Acto') d.cifra = '2[porinvestigador]'; }
  if (card.kind === 'lugar') {
    const cs = conexionesDe(card.id).map(n => n.props.data.simbolo).filter(Boolean);
    for (let i = 1; i <= MAX_CON; i++) d['con' + i] = cs[i - 1] || '';
  }
  if (CARD_TYPES[card.kind].historia) {
    if (!HISTCACHE) HISTCACHE = ordenHistoria();
    if (!card.props.data.orden) d.orden = String(HISTCACHE[card.id] || 1);
  }
  return traduceFijos(card, d);
}
// ---- v0.24: cartas de «Otras» (kind especial): cada cara es la de un tipo de carta, con su marco y sus textos ----
// Al elegir otra cara cambian juntos el marco y la maquetación, así los textos siempre encajan. Solo caras verticales (mismo tamaño).
// CARAS: nombre → { kind, i } = cara i de ese tipo · { icono } = Escenario con círculo · { trasera } = imagen de trasera (solo reverso)
const CARAS = {
  'Escenario': { kind: 'especial' }, 'Escenario con icono': { kind: 'especial', icono: true },
  'Historia': { kind: 'carta_historia', i: 0 }, 'Referencia': { kind: 'referencia', i: 0 }, 'Traición': { kind: 'traicion', i: 0 }, 'Enemigo': { kind: 'enemigo', i: 0 }, 'Enemigo único': { kind: 'enemigo_unico', i: 0 },
  'Lugar (sin revelar)': { kind: 'lugar', i: 0 }, 'Lugar (revelado)': { kind: 'lugar', i: 1 },
  'Apoyo': { kind: 'apoyo', i: 0 }, 'Apoyo Historia': { kind: 'apoyo_historia', i: 0 }, 'Evento': { kind: 'evento', i: 0 }, 'Habilidad': { kind: 'habilidad', i: 0 },
  'Debilidad (traición)': { kind: 'debilidad', i: 0 }, 'Debilidad (apoyo)': { kind: 'debilidad_apoyo', i: 0 }, 'Debilidad (evento)': { kind: 'debilidad_evento', i: 0 }, 'Debilidad (habilidad)': { kind: 'debilidad_habilidad', i: 0 }, 'Debilidad (enemigo)': { kind: 'debilidad_enemigo', i: 0 },
  'Trasera de escenario': { trasera: 'encounter' }, 'Trasera de jugador': { trasera: 'player' }, 'Otra trasera (imagen)': { trasera: '{trasera}' },
};
FIELD_OPTS.cara_a = Object.keys(CARAS).filter(k => !CARAS[k].trasera); FIELD_OPTS.cara_b = Object.keys(CARAS);
// Campos comunes a las dos caras; los demás llevan «_b» en el reverso
const COMUNES = new Set(['numero', 'cara', 'posicion', 'copyright', 'icono_escenario', 'icono_set', 'coleccion', 'escenario', 'copias', 'orden', 'trasera', 'cara_a', 'cara_b']);
const sinB = k => k.replace(/_b$/, '');
const campoCara = (k, s) => COMUNES.has(k) ? k : sinB(k) + (s === 'b' ? '_b' : '');
const caraDe = (card, s) => { const v = card.props.data['cara_' + s]; return FIELD_OPTS['cara_' + s].includes(v) ? v : 'Escenario'; };
const nombreCara = (card, s) => `${s === 'a' ? 'Anverso' : 'Reverso'} (${caraDe(card, s)})`;
const caraEspecial = (card, s) => ({ name: nombreCara(card, s), nodes: nodosCara(caraDe(card, s), s) });
const ESC_ICONO = {};
function nodosCara(nombre, s) {
  const c = CARAS[nombre], S = tipoNode('especial').props.size;
  if (c.trasera) return [Object.assign(N('image', 'Trasera', 0, 0, S.w, S.h, { src: traseraVista(c.trasera), fit: 'stretch', locked: true }), { id: 'trasera_esp' })];
  if (c.icono) return ESC_ICONO[s] || (ESC_ICONO[s] = cartaEscenarioC1(s === 'b' ? '_b' : '', true).map((n, i) => Object.assign(n, { id: `esc_ico_${s}${i}` })));
  const nodes = tipoNode(tipoPartida(c.kind)).props.faces[c.i ?? (s === 'b' ? 1 : 0)].nodes;
  return clone(nodes).map(n => { ['text', 'src', 'repeat', 'fill'].forEach(p => { if (typeof n[p] === 'string') n[p] = n[p].replace(/\{(\w+)\}/g, (_, k) => `{${campoCara(k, s)}}`); }); if (n.sube) n.sube = campoCara(n.sube, s); return n; });
}
// Datos de las dos caras: valores de ejemplo del tipo elegido < propios de esa cara (en el reverso, con «_b») < automáticos (marco, coste…)
function datosCaras(card, d, own) {
  const out = {};
  for (const k in d) if (COMUNES.has(k)) out[k] = d[k];
  ['a', 'b'].forEach(s => ponDatosCara(out, s, CARAS[caraDe(card, s)], own));
  return out;
}
function ponDatosCara(out, s, c, own) {
  if (c.trasera) return;
  const t = tipoNode(tipoPartida(c.kind)), def = t.props.defaults, ds = {}, mio = {};
  for (const k in out) if (COMUNES.has(k)) ds[k] = out[k];
  for (const k in def) if (!COMUNES.has(k) && !/_b$/.test(k)) ds[k] = def[k];
  fieldsIn(t.props.faces[c.i ?? (s === 'b' ? 1 : 0)].nodes).forEach(k => { if (!COMUNES.has(k)) ds[sinB(k)] = def[k] ?? ''; });
  if (c.icono) ds.marco = 'scenario';
  for (const k in own) if (!COMUNES.has(k) && /_b$/.test(k) === (s === 'b') && own[k] != null && (own[k] !== '' || VACIABLE.test(k))) mio[sinB(k)] = ds[sinB(k)] = own[k];
  autoInv({ kind: c.kind, props: { data: mio } }, ds);
  if (c.kind === 'carta_historia') ponColorHist(ds, mio);
  for (const k in ds) if (!COMUNES.has(k)) out[campoCara(k, s)] = ds[k];
}
// ---- v0.42: reversos de un Apoyo Historia ----
// { trasera } = solo imagen · { cara } = la cara de ese tipo de carta, con sus textos en los campos «_b» · Historia = reversoHistoriaC1
const REVERSOS = {
  'Trasera de escenario': { trasera: 'encounter', txt: 'Solo imagen. Lo más común: la carta es de un único escenario.' },
  'Trasera de jugador': { trasera: 'player', txt: 'Solo imagen. Para campañas largas: la carta puede entrar en el mazo del jugador en el siguiente escenario.' },
  'Enemigo único': { cara: 'Enemigo único', txt: 'El apoyo ayuda al principio, pero puede convertirse en un enemigo.' },
  'Traición': { cara: 'Traición', txt: 'El apoyo ayuda al principio, pero puede acabar en una traición.' },
  'Historia': { txt: 'Al hacer lo que pide la carta (por ejemplo, negociar) se le da la vuelta y cuenta algo de la trama.' },
};
const conReversos = kind => !!CARD_TYPES[kind]?.reversos;
const opcReverso = kind => kind === 'portada' ? REV_PORTADA : conReversos(kind) ? Object.keys(REVERSOS) : FIELD_OPTS.reverso;
// Tipo de reverso de una carta: el elegido, el de su plantilla o, si no hay ninguno, el que dice su trasera
function reversoDe(card) {
  if (card.kind === 'portada') { const v = card.props.data.reverso || tipoDe(card).props.defaults.reverso; return REV_PORTADA.includes(v) ? v : REV_PORTADA[0]; }
  const v = card.props.data.reverso; if (!conReversos(card.kind)) return v === 'Historia' ? v : 'Trasera';
  const def = tipoDe(card).props.defaults, t = card.props.data.trasera;
  return REVERSOS[v] ? v : t ? (['player', TRASERAS_PAR.player].includes(t) ? 'Trasera de jugador' : 'Trasera de escenario') : REVERSOS[def.reverso] ? def.reverso : def.trasera === 'player' ? 'Trasera de jugador' : 'Trasera de escenario';
}
// Guarda el tipo de reverso (carta o valores de la plantilla). Las traseras de imagen también se eligen en «Reverso (trasera)»
function ponReverso(store, v, kind) { store.reverso = v; if (conReversos(kind) && REVERSOS[v]?.trasera) store.trasera = REVERSOS[v].trasera; }
const POR_ESCRIBIR = { titulo: 'Escribe aquí el título', texto: 'Escribe aquí el texto del reverso.' };
function datosReverso(card, d, own) {
  const r = REVERSOS[reversoDe(card)], def = tipoDe(card).props.defaults;
  if (r.trasera) { if (!d.trasera || ['encounter', 'player'].includes(d.trasera)) d.trasera = r.trasera; return; }
  if (r.cara) ponDatosCara(d, 'b', CARAS[r.cara], own);
  // el mismo personaje por detrás: nombre, ilustración… del anverso mientras no se escriban otros
  ['titulo', 'subtitulo', 'rasgos', 'ilustracion', 'ilustrador'].forEach(k => { const b = k + '_b'; if (!own[b]) d[b] = def[b] || d[k]; });
  if (!own.texto_b) d.texto_b = def.texto_b || POR_ESCRIBIR.texto;
}
// Campos de la carta que no se ven en ninguna capa pero cambian la cara (clase, iconos de habilidad, ranuras…)
const camposInv = kind => kind === 'carta_historia' ? ['color_historia', 'color_otro'] : kind === 'lugar' ? ['con_subtitulo', 'subtitulo'] : kind === 'completa' ? ['plan_acto', 'num_historia'] : !CARD_TYPES[kind]?.inv ? [] : ['clase', 'variante', 'nivel', 'unico', 'iconos', 'ranura', 'ranura2'].filter(k => k in tipoNode(kind).props.defaults && !(k === 'unico' && kind === 'debilidad_enemigo') && !(k === 'iconos' && MAQ && SIN_ICONOS.includes(kind))); // esa plantilla no lleva estrella
const camposOcultos = nombre => { const c = CARAS[nombre]; return c.trasera ? [] : camposInv(c.kind); };
// ¿Número con «a»/«b»? (texto en las dos caras)
const llevaSufijo = card => card.kind === 'especial' ? !CARAS[caraDe(card, 'b')].trasera : !!CARD_TYPES[card.kind]?.sufijo || !!reversoTexto(card);
// Capas de partida de una carta (las de su tipo o, en «Otras», las de las caras elegidas) y puesta al día de su maquetación propia
const carasBase = card => card.kind === 'especial' ? ['a', 'b'].map(s => caraEspecial(card, s)) : basicaDe(card)?.props.maq?.faces || tipoDe(card).props.faces; // una mejora parte de los ajustes de su carta básica
// Lo mismo, contando el reverso con texto (Historia, Enemigo único o Traición): es a lo que vuelve una carta al resetearla
const facesBase = card => reversoTexto(card) ? [carasBase(card)[0], caraTexto(card)] : carasBase(card);
function syncCarasMaq(c) {
  if (c && c.kind === 'especial' && c.props.maq) ['a', 'b'].forEach((s, i) => { if (c.props.maq.faces[i]?.name !== nombreCara(c, s)) c.props.maq.faces[i] = clone(caraEspecial(c, s)); });
}
// v0.23: ¿la carta usa el reverso de Historia? (solo cartas cuya cara de atrás es una trasera común)
const usaTrasera = t => !!t && imageFieldsIn(t.props.faces[1]?.nodes || []).includes('trasera');
const esHistoria = card => reversoDe(card) === 'Historia' && usaTrasera(tipoDe(card));
// Tipo de reverso si lleva texto ('' = trasera de imagen) y cómo se llama esa cara
const reversoTexto = card => { if (card.kind === 'especial') return ''; const r = reversoDe(card); return (r === 'Historia' || conReversos(card.kind) && REVERSOS[r].cara) && usaTrasera(tipoDe(card)) ? r : ''; };
const nombreReverso = r => `Reverso (${r})`;
const esCaraTexto = f => !!f && ['Historia', 'Enemigo único', 'Traición'].some(r => f.name === nombreReverso(r));
const caraTexto = card => { const r = reversoTexto(card); return r === 'Historia' ? caraHistoria() : { name: nombreReverso(r), nodes: nodosCara(REVERSOS[r].cara, 'b') }; };
let HIST_NODES = null; // se construye una vez (ids estables para las cachés de miniaturas)
const caraHistoria = () => ({ name: 'Reverso (Historia)', nodes: HIST_NODES || (HIST_NODES = reversoHistoriaC1()) });
let PORT_TRASERA = null;
function carasDe(card, t) {
  if (card.kind === 'portada' && reversoDe(card) !== 'Contraportada') return [t.props.faces[0], PORT_TRASERA ||= { name: 'Reverso (trasera)', nodes: [Object.assign(N('image', 'Trasera', 0, 0, 822, 1122, { src: '{trasera}', fit: 'stretch', locked: true }), { id: 'port_tras' })] }];
  if (card.kind === 'especial') return ['a', 'b'].map((s, i) => { const f = card.props.maq?.faces[i], n = nombreCara(card, s); return f && f.name === n ? f : caraEspecial(card, s); });
  const fs = t.props.faces, tipoT = tipoDe(card);
  const r = reversoTexto(card);
  if (r) return t !== tipoT && fs[1]?.name === nombreReverso(r) ? fs : [fs[0], caraTexto(card)];
  if (t !== tipoT && esCaraTexto(fs[1])) return [fs[0], tipoT.props.faces[1]]; // volvió a «Trasera»
  return fs;
}
// En el editor de una carta: la cara de atrás sigue al «Tipo de reverso» (editable solo en esa carta)
function syncReversoMaq(c) {
  if (!c || !c.props.maq || !usaTrasera(tipoDe(c)) && !esCaraTexto(c.props.maq.faces[1])) return;
  const fs = c.props.maq.faces, r = reversoTexto(c);
  if (r) { if (fs[1]?.name !== nombreReverso(r)) fs[1] = clone(caraTexto(c)); }
  else if (esCaraTexto(fs[1])) fs[1] = clone(tipoDe(c).props.faces[1]);
}
function resolveCard(card, copia = 0) {
  if (card.guia) return resuelveGuia(card); // guiacarta.js
  const t = templateOf(card);
  const d = baseData(card);
  if (!NUMCACHE) NUMCACHE = numbering();
  const nb = NUMCACHE[card.id];
  if (nb) { if (!card.props.data.numero) d.numero = (nb.numeros && nb.numeros[Math.min(copia, nb.numeros.length - 1)]) || nb.numero; if (!card.props.data.posicion) d.posicion = (nb.posiciones && nb.posiciones[Math.min(copia, nb.posiciones.length - 1)]) || ''; }
  const hist = esHistoria(card);
  if (hist && !d.marco_h) d.marco_h = 'scenario_no_circle'; // reverso de Historia por defecto (Eloi)
  piezasPropias(d); marcoSub(d, card.kind === 'especial');
  const suf = llevaSufijo(card);
  const faceData = [{ ...d, cara: suf ? 'a' : '' }, { ...d, cara: suf ? 'b' : '' }];
  const faces = t ? capaSub(capasCap2(carasDe(card, t), d), d, card.kind === 'especial') : [{ name: 'Anverso', nodes: [] }];
  return { faces, data: faceData[0], faceData, tpl: t, size: t && t.props.size };
}
// Datos de los valores por defecto de un tipo (para previsualizar la maquetación sin carta)
// v0.59: en el Maquetador, Apoyo, Evento y Habilidad se ven sin iconos: se eligen en cada carta
const SIN_ICONOS = ['apoyo', 'evento', 'habilidad'];
function tipoCtx(t) { const d = { ...t.props.defaults }; if (MAQ && SIN_ICONOS.includes(t.tipo)) d.iconos = ''; autoInv({ kind: t.tipo, props: { data: t.props.defaults } }, d); if (t.tipo === 'carta_historia') ['', '_b'].forEach(s => ponColorHist(d, null, s)); if (t.tipo === 'completa') { d.etiqueta = d.plan_acto || 'Plan'; d.ilustracion_b ||= d.ilustracion; } piezasPropias(d); marcoSub(d); return { faces: capaSub(capasCap2(t.props.faces, d), d), data: d, faceData: [{ ...d, cara: 'a' }, { ...d, cara: 'b' }], size: t.props.size }; }

const AUTO_FIELDS = [...INV_AUTO, 'numero', 'posicion', 'cara', 'orden', 'coleccion', 'escenario', 'icono_escenario', 'copyright', 'icono_set', ...Array.from({ length: MAX_CON }, (_, i) => 'con' + (i + 1))];
function originOf(card, k) {
  if (card.props.data[k] || card.props.data[k] === '' && vaciable(k, card.kind)) return 'propio';
  if (basicaDe(card)?.props.data[k] != null) return 'de su carta básica';
  if (k === 'clase' && card.props.deInv) return 'la de su investigador';
  if (['numero', 'posicion'].includes(k) && (NUMCACHE || numbering())[card.id]) return 'Referencia (automático)';
  if (/^con\d$/.test(k)) return 'Lugares (automático)';
  if (k === 'orden') return 'Plan y Acto (automático)';
  if ((k === 'marco' && CARD_TYPES[card.kind]?.marco) || (k === 'marco_b' && CARD_TYPES[card.kind]?.marco_b)) return 'según la clase (automático)';
  if (k === 'coleccion' || k === 'icono_set') { if (colOf(card)) return 'Colección'; }
  if (['escenario', 'copyright', 'icono_escenario'].includes(k) && !(k === 'icono_escenario' && CARD_TYPES[card.kind]?.iconoPropio)) { const r = refOf(card); if (r && (k !== 'icono_escenario' || r.props.icono) && (k !== 'copyright' || r.props.copyright)) return 'Referencia'; }
  return 'por defecto';
}
const cardTitle = c => { const r = resolveCard(c); return r.data.titulo || CARD_TYPES[c.kind].label; };
// «5 cartas (2 distintas)»: cuenta las copias
const cuentaCartas = todas => { const cs = todas.filter(c => !sinNumero(c)), por = cs.length < todas.length ? ' + portada' : '', t = cs.reduce((s, c) => s + copiasDe(c), 0); return `${t} carta${t === 1 ? '' : 's'}${t !== cs.length ? ` (${cs.length} distinta${cs.length === 1 ? '' : 's'})` : ''}${por}`; };
const nodeTitle = n => isCard(n) ? cardTitle(n) : n.kind === 'tipo' ? n.props.name : isGroup(n) ? cuentaCartas(membersOf(n)) : n.props.nombre;

const FIELD_LBL = { titulo: 'Título', titulo_b: 'Título (reverso)', tipo: 'Tipo', subtipo: 'Subtipo', rasgos: 'Rasgos', texto: 'Texto de reglas', texto_b: 'Texto (reverso)', ilustracion: 'Ilustración', ilustracion_b: 'Ilustración (reverso)', icono_set: 'Icono de la colección',
  ilustrador: 'Ilustrador', copyright: 'Copyright', posicion: 'Posición en la colección (1/4…)', numero: 'Nº único en el escenario', coleccion: 'Colección', copias: 'Copias',
  marco: 'Marco (pieza con hueco)', marco_b: 'Marco del reverso', ambientacion: 'Texto de ambientación', ambientacion_b: 'Ambientación (reverso)', trasera: 'Reverso (trasera)', reverso: 'Tipo de reverso', marco_h: 'Marco de Historia', combate: 'Combate', vida: 'Vida', evitar: 'Evitar',
  herida: 'Herida (nº de iconos)', horror: 'Horror (nº de iconos)', subtitulo: 'Subtítulo', con_subtitulo: 'Con subtítulo', color_historia: 'Color de los frisos', color_otro: 'Tu color', plan_acto: '¿Plan o Acto?', num_historia: 'Número del Plan o Acto', cifra: 'Perdición o pistas (círculo)', victoria: 'Victoria', dificultad: 'Dificultad (anverso)', dificultad_b: 'Dificultad (reverso)',
  craneo: 'Calavera', sectario: 'Sectario', tablilla: 'Tablilla', antiguo: 'Antiguo', craneo_b: 'Calavera (reverso)', sectario_b: 'Sectario (reverso)', tablilla_b: 'Tablilla (reverso)', antiguo_b: 'Antiguo (reverso)',
  ficha1: 'Ficha 1', ficha2: 'Ficha 2', ficha3: 'Ficha 3', ficha4: 'Ficha 4',
  escenario: 'Escenario', icono_escenario: 'Icono del escenario', simbolo: 'Símbolo del lugar', velo: 'Velo', pistas: 'Pistas', perdicion: 'Perdición (umbral)', umbral: 'Pistas para avanzar', orden: 'Nº en la historia',
  etiqueta: 'Etiqueta (Plan/Acto)', rasgos_b: 'Rasgos (reverso)',
  clase: 'Clase', nivel: 'Nivel (vacío = sin nivel)', coste: 'Coste', iconos: 'Iconos de habilidad (p. ej. «voluntad combate comodín»)', ranura: 'Ranura', ranura2: 'Segunda ranura', salud: 'Salud', cordura: 'Cordura',
  voluntad: 'Voluntad', intelecto: 'Intelecto', agilidad: 'Agilidad', variante: 'Variante (normal o paralelo)', unico: 'Único (estrella delante del nombre)', historia: 'Historia (reverso, todo el ancho)',
  cara_a: 'Anverso: tipo de cara', cara_b: 'Reverso: tipo de cara', encabezado: 'Encabezado (centrado, en negrita)', nota: 'Nota (centrada, en cursiva)', antetitulo: 'Título: primera línea, más pequeña (opcional)', investigadores: 'Número de investigadores', autor: 'Autor (p. ej. «Un escenario de…»)', legal: 'Texto legal', asociacion: 'Asociación (contraportada)', contacto: 'Contacto (correo o web)', logo: 'Logotipo', rotulo: 'Rótulo encima del título (imagen, opcional)', rotulo_letras: 'Letras del rótulo (imagen, si van aparte)', ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => ['con' + i, `Conexión ${i} (símbolo)`])) };
// v0.24: en las cartas de «Otras» cualquier campo puede ir también en el reverso
Object.keys(FIELD_LBL).forEach(k => { if (!/_b$/.test(k) && !FIELD_LBL[k + '_b']) FIELD_LBL[k + '_b'] = FIELD_LBL[k] + ' (reverso)'; });
Object.assign(FIELD_OPTS, { con_subtitulo: ['No', 'Sí'], color_historia: Object.keys(COLOR_HIST), plan_acto: ['Plan', 'Acto'] });
['clase', 'nivel', 'ranura', 'ranura2', 'unico', 'con_subtitulo', 'color_historia'].forEach(k => FIELD_OPTS[k + '_b'] = FIELD_OPTS[k]);

// Proyecto nuevo: solo la Referencia, con los grupos básicos a su derecha
function newProject(lib) {
  P = { version: 9, cap01: 1, library: lib || {}, nodes: [], links: [], view: { x: 40, y: 150, z: 0.75 }, tipos: {}, mapa: { pos: {}, edges: [] }, historia: { pos: {}, edges: [] } };
  ensureTipos();
  P.nodes.push(newGNode('referencia', 40, 120, { data: { titulo: 'Mi escenario' } }));
  ensureGroups(true);
  invalidate();
}
// Proyecto de ejemplo: Referencia a la izquierda, grupos en medio y cartas a la derecha.
function exampleProject() {
  P = { version: 9, cap01: 1, library: {}, nodes: [], links: [], view: { x: 30, y: 140, z: 0.55 }, tipos: {}, mapa: { pos: {}, edges: [] }, historia: { pos: {}, edges: [] } };
  ensureTipos();
  const add = (k, x, y, data = {}, extra = {}) => { const n = newGNode(k, x, y, CARD_TYPES[k] ? { data, ...extra } : data); P.nodes.push(n); return n; };
  const ref = add('referencia', 40, 120, { titulo: 'Mi escenario' }, { copyright: '© 2026 Fan-made', inicio: 182, cifras: 0, icono: 'Icono Escenario' });
  ensureGroups(true);
  const g = k => groupNode(k);
  const p1 = add('plan', 0, 0, { titulo: 'Sube la marea' }), p2 = add('plan', 0, 0, { titulo: 'Se abre la puerta' }), a1 = add('acto', 0, 0, { titulo: 'La casa del farero' });
  const l1 = add('lugar', 0, 0, { titulo: 'Casa del farero' }), l2 = add('lugar', 0, 0, { titulo: 'Biblioteca' }), l3 = add('lugar', 0, 0, { titulo: 'Muelles' });
  const X = g('historia').x + 320;
  const tr = add('traicion', 0, 0, { titulo: 'Niebla en la escalera', rasgos: 'Presagio.' });
  const en = add('enemigo', 0, 0, { titulo: 'Centinela de la bruma', herida: '1', horror: '2' });
  const eu = add('enemigo_unico', 0, 0, { titulo: 'El Farero Mudo', herida: '2', horror: '2' });
  add('debilidad', 0, 0, { titulo: 'Página arrancada' });
  const col = add('coleccion', X, g('especiales').y + 200, { nombre: 'Gente de la costa', icono: 'Icono Conjunto' });
  addLink(col.id, ref.id, 'colecciones');
  [tr, en, eu].forEach(c => setCardColeccion(c, col.id));
  const h = board('historia');
  h.edges.push({ id: uid(), from: p1.id, to: p2.id });
  const m = board('mapa'); m.pos[l1.id] = { x: 300, y: 40 }; m.pos[l2.id] = { x: 60, y: 480 }; m.pos[l3.id] = { x: 540, y: 480 };
  m.edges.push({ id: uid(), from: l1.id, to: l2.id, both: true }, { id: uid(), from: l1.id, to: l3.id, both: true }, { id: uid(), from: l2.id, to: l3.id, both: false });
  ensureSimbolos();
  invalidate();
}
// Proyectos de la v0.6 (nodo Escenario aparte): el Escenario pasa a la Referencia y los Planes, Actos y Lugares a sus grupos.
function fixStatGlyphs(o) {
  const walk = x => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    if (x.type === 'text' && +x.glyphScale === 0.49 && +x.glyphRaise === 0.44 && +x.size) { x.glyphScale = +(GLYPH_PT * (300 / 72) / x.size).toFixed(3); x.glyphRaise = GLYPH_RAISE; return; }
    // v0.16: el símbolo de las cifras sube más (antes 0.15)
    if (x.type === 'text' && +x.glyphRaise === 0.15 && /\{(vida|combate|evitar|umbral|pistas|perdicion)\}/.test(x.text || '')) x.glyphRaise = GLYPH_RAISE;
    // v0.17: en las cifras el símbolo se alinea arriba con el número, midiendo las fuentes
    if (x.type === 'text' && x.glyphTop == null && /\{(vida|combate|evitar|umbral|pistas|perdicion)\}/.test(x.text || '')) x.glyphTop = true;
    // v0.18: en el Lugar el símbolo de las pistas va negro con filete blanco (como las cartas oficiales)
    if (x.type === 'text' && x.glyphColor == null && /\{pistas\}/.test(x.text || '') && x.name === 'Pistas') { x.glyphColor = '#231f20'; x.glyphStroke = '#ffffff'; }
    // v0.19: y el número también negro con filete blanco
    if (x.type === 'text' && x.name === 'Pistas' && /\{pistas\}/.test(x.text || '') && String(x.color).toLowerCase() === '#f5ebdb') { x.color = '#231f20'; x.stroke = '#ffffff'; }
    if (x.type === 'text' && x.glyphTop) return;
    Object.values(x).forEach(walk);
  };
  walk(o.tipos); (o.nodes || []).forEach(n => walk(n.props && n.props.maq));
}
// v0.23: las maquetaciones de tipo pasan a las plantillas CAP01 (822x1122). Las anteriores se guardan en o.tiposAntiguos.
const MARCOS_ANTIGUOS = ['Traicion_base', 'Enemigo_General', 'E_Unico', 'REFERENCIA_base', 'Plan_Base', 'Plan_B_Base', 'Acto_Base', 'Acto_B_Base', 'Lugar_Frente', 'Lugar_Trasera', 'DEBILIDAD', 'Trasera-Encuentros', 'Trasera-Jugador'];
function migrateCAP01(o) {
  if (o.cap01) return;
  o.tiposAntiguos = o.tiposAntiguos || {};
  for (const k of Object.keys(o.tipos || {})) {
    const t = o.tipos[k], sz = t && t.props && t.props.size;
    if (sz && (sz.w === 812 || sz.w === 813 || sz.h === 812)) { o.tiposAntiguos[k] = t; delete o.tipos[k]; }
  }
  (o.nodes || []).forEach(n => { const d = n.props && n.props.data; if (!d) return; ['marco', 'marco_b', 'trasera'].forEach(f => { if (MARCOS_ANTIGUOS.includes(d[f])) delete d[f]; }); });
  o.cap01 = 1;
}
function migrateProject(o) {
  migrateCAP01(o);
  fixStatGlyphs(o);
  if ((o.version || 0) < 8) { // v0.9: Traiciones, Enemigos y Debilidades viven en sus pestañas (ya no se enlazan con cables)
    const byId = id => o.nodes.find(n => n.id === id);
    o.links = o.links.filter(l => !(l.port === 'cartas' && GROUP_OF[byId(l.from)?.kind]));
    if ((o.version || 0) >= 6) o.version = 8;
  }
  if ((o.version || 0) >= 9) return o;
  if ((o.version || 0) >= 6) { o.version = 8; return o; }
  const escs = o.nodes.filter(n => n.kind === 'escenario');
  const byId = id => o.nodes.find(n => n.id === id);
  escs.forEach(e => {
    const ins = o.links.filter(l => l.to === e.id && l.port === 'cartas').sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    let ref = ins.map(l => byId(l.from)).find(n => n?.kind === 'referencia');
    if (!ref) { ref = { id: uid(), kind: 'referencia', x: e.x, y: e.y, props: { data: { titulo: e.props.nombre || 'Mi escenario' } } }; o.nodes.push(ref); }
    Object.assign(ref.props, { copyright: e.props.copyright || '', inicio: e.props.inicio || 1, cifras: e.props.cifras || 0, icono: e.props.icono || '' });
    ref.x = e.x; ref.y = e.y;
    o.links = o.links.filter(l => l.to !== e.id && l.from !== e.id);
    let k = 0;
    ins.forEach(l => { const n = byId(l.from); if (n && n !== ref && !GROUP_OF[n.kind]) o.links.push({ id: uid(), from: n.id, to: ref.id, port: 'cartas', order: k++ }); });
  });
  o.nodes = o.nodes.filter(n => n.kind !== 'escenario');
  o.links = o.links.filter(l => !(l.port === 'cartas' && GROUP_OF[o.nodes.find(n => n.id === l.from)?.kind]));
  o.version = 8;
  return o;
}
