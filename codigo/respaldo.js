// v0.65 · «🗄 Copia completa»: el proyecto que se ve, con sus imágenes, sus fuentes y las plantillas, en un solo .zip (lo hace iniciar.py),
// y la vuelta: leer ese .zip, decir qué falta o es distinto en esta carpeta y recuperarlo sin pisar nada sin preguntar.
const mb = b => b >= 1e9 ? nota1(b / 1e9, 1) + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB';
const pesoPieza = i => +String(i.firma || '').split('-')[1] || 0;

// Archivos de piezas/ que usa el proyecto: las que piden las cartas al dibujarse y las que se nombran en cualquier texto o ajuste (guía, registro…)
function piezasUsadas() {
  const nombres = new Set(), porNombre = new Map(Object.keys(ASSETS).map(k => [normName(k), k]));
  USADAS = nombres;
  try { allCards().forEach(c => { const r = resolveCard(c); r.faces.forEach((f, i) => cardHTML(r, i)); }); } finally { USADAS = null; }
  const mira = x => {
    if (typeof x === 'string') { if (x.length < 200) nombres.add(x); for (const m of x.matchAll(/\[(?:img:)?([^\]=\n]+)\]/gi)) nombres.add(m[1].trim()); }
    else if (x && typeof x === 'object') Object.values(x).forEach(mira);
  };
  mira({ ...P, library: null, exportes: null });
  const usa = new Set([...nombres].map(n => ASSETS[n] ? n : porNombre.get(normName(n))).filter(Boolean));
  if (P.guia || P.registro) Object.keys(ASSET_INFO).forEach(k => { if (ASSET_INFO[k].carpeta === 'registro') usa.add(k); }); // los papeles de la guía y de la hoja de registro
  return [...usa].map(k => ASSET_INFO[k]).filter(i => i?.archivo);
}

function abrirRespaldo() {
  if (WEB) return webDescargar();
  if (!SERVER) return alert('Abre el programa con Iniciar para hacer copias completas.');
  const usa = piezasUsadas(), todas = Object.values(ASSET_INFO).filter(i => i.archivo), peso = l => mb(l.reduce((s, i) => s + pesoPieza(i), 0));
  const m = modal('Copia completa', `<p>Guarda en un solo archivo lo que tienes en pantalla, con sus imágenes, tus fuentes y las plantillas. Cópialo después a un USB o a la nube: si se estropea este ordenador, con él lo recuperas todo.</p>
    <label class="ckop"><input type="radio" name="rq" value="usa" checked><span><b>Solo las imágenes de este proyecto</b><small>${usa.length} imágenes, ${peso(usa)}</small></span></label>
    <label class="ckop"><input type="radio" name="rq" value="todas"><span><b>Toda la carpeta de piezas</b><small>${todas.length} imágenes, ${peso(todas)}</small></span></label>
    <p class="suave">Si usas fuentes con licencia, como Arno Pro, van dentro: guarda el archivo para ti.</p>
    <div class="row"><button class="primary" data-hacer>Hacer la copia completa</button><button data-recuperar>Recuperar una copia completa…</button></div>
    ${INV ? '' : `<h4>📱 Leerlo en el móvil</h4><p>Crea un archivo más ligero, con las cartas y la guía, para leerlas durante la partida. Pásalo al móvil y ábrelo en <b translate="no">${LECTOR_URL}</b></p><div class="row"><button data-movil>Crear el archivo para el móvil</button></div>`}`);
  if (!INV) m.querySelector('[data-movil]').onclick = e => descargaMovil(e.target);
  m.querySelector('[data-recuperar]').onclick = elegirRespaldo;
  m.querySelector('[data-hacer]').onclick = async () => {
    const q = m.querySelector('[name=rq]:checked').value, cuerpo = m.querySelector('.mbody');
    closeInPlace?.(true); cuerpo.innerHTML = '<p>Guardando la copia… Puede tardar unos segundos.</p>';
    const r = await postJSON('api/respaldo', { nombre: (P.nombre || '').trim(), proyecto: paraArchivo(P), todas: q === 'todas', piezas: usa.map(i => i.archivo) });
    if (!r.ok) { status('⚠ No se ha hecho la copia'); return modal('⚠ No se ha hecho la copia', `<p>${esc(r.error || 'Error desconocido')}</p>`); }
    status('Copia completa: salida/' + r.archivo);
    const f = modal('Copia completa hecha', `<p>✔ Guardada y comprobada: <b>${mb(r.bytes)}</b>, con ${r.imagenes} imágenes y ${r.fuentes} fuentes.</p><code class="ruta" translate="no">${esc(r.ruta)}</code>
      ${r.faltan.length ? `<p class="rv-aviso">⚠ No se han encontrado estas imágenes: ${esc(r.faltan.join(', '))}. Pulsa «⟳ Carpetas» y repite la copia.</p>` : ''}
      <p>Todavía está en este ordenador. Cópiala a un USB o a la nube.</p><div class="row"><button class="primary" data-abrir>📂 Abrir la carpeta</button></div>`);
    f.querySelector('[data-abrir]').onclick = () => postJSON('api/abrir-salida', {});
  };
}

function elegirRespaldo() {
  if (!SERVER) return alert('Abre el programa con Iniciar para recuperar copias completas.');
  pickFiles('.zip', false, async ([f]) => {
    if (!f) return;
    modal('Recuperar una copia completa', '<p>Leyendo y comprobando el archivo…</p>');
    let r; try { r = await (await fetch('api/respaldo-leer', { method: 'POST', body: f })).json(); } catch (e) { r = { ok: false, error: 'No hay conexión con el programa (¿has cerrado la ventana de Iniciar?)' }; }
    if (!r.ok) return modal('No se puede usar este archivo', `<p>${esc(r.error || 'Error desconocido')}</p><p>No se ha cambiado nada.</p>`);
    muestraRespaldo(r);
  });
}
function muestraRespaldo(r) {
  const m = modal('Recuperar una copia completa', `<p><b>${esc(r.nombre)}</b>, copia del ${esc(fechaTxt(r.fecha))}.</p>
    <ul><li>${r.iguales} archivos ya están en tu carpeta y son iguales.</li><li>${r.nuevos.length} archivos faltan y se van a añadir.</li>${r.distintos.length ? `<li><b>${r.distintos.length} imágenes o fuentes son distintas</b> de las que tienes ahora: <span translate="no">${esc(r.distintos.slice(0, 8).join(', '))}${r.distintos.length > 8 ? '…' : ''}</span></li>` : ''}</ul>
    ${r.distintos.length ? `<label class="ckop"><input type="radio" name="rd" value="" checked><span><b>Dejar las que tengo ahora</b></span></label>
    <label class="ckop"><input type="radio" name="rd" value="1"><span><b>Poner las de la copia</b><small>Las de ahora se guardan aparte, en la carpeta salida.</small></span></label>` : ''}
    <p>${r.renombra ? `Ya tienes un proyecto con ese nombre y es distinto. No se toca: el recuperado se llamará <b translate="no">${esc(r.destino)}</b>.` : `El proyecto queda en <b translate="no">proyectos/${esc(r.destino)}</b>.`} Lo que tienes ahora en pantalla se guarda antes en las copias de seguridad.</p>
    <div class="row"><button class="primary" data-si>Recuperar y abrir</button></div>`);
  m.querySelector('[data-si]').onclick = async () => {
    const cambiar = !!m.querySelector('[name=rd]:checked')?.value; m.querySelector('.mbody').innerHTML = '<p>Recuperando…</p>';
    await backup(true);
    const x = await postJSON('api/respaldo-recuperar', { id: r.id, cambiar });
    if (!x.ok) return modal('No se ha podido recuperar todo', `<p>${esc(x.error || 'Error desconocido')}</p><p>El proyecto que tienes en pantalla no ha cambiado. Puedes repetirlo con el mismo archivo.</p>`);
    await loadResources(); m.style.display = 'none';
    const f = await infoProyecto({ archivo: x.archivo }); loadProjectObj(await leeProyecto(x.archivo), f && { archivo: x.archivo, fecha: f.fecha });
    if (r.investigadores !== INV) return; // loadProjectObj ya ha dicho con qué programa se abre
    status('Recuperado ' + x.archivo); avisoGuardado('Copia completa recuperada', x.archivo);
    if (x.apartados) modal('Copia completa recuperada', `<p>Las imágenes y fuentes que tenías antes están en:</p><code class="ruta" translate="no">${esc(x.apartados)}</code>`);
  };
}
const bindRespaldo = () => { $('#btnRespaldo').onclick = abrirRespaldo; };
