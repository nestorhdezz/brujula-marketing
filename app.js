// Interfaz de la brújula: bienvenida, ajustes, menú lateral con secciones y todos los informes.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const f2 = Analisis.f2;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const B = n => esc(Datos.bonito(n));
  const b = n => esc(Datos.bonito(n).toLowerCase());
  const pv = p => p < 0.001 ? '< 0,001' : f2(p, 3);

  // ---------- Iconos (trazos SVG de 24 × 24) ----------
  const ICONOS = {
    casa: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6', lista: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
    matriz: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', barras: 'M5 20V10M11 20V4M17 20v-7M2 20h20',
    rayo: 'M13 2L4 14h8l-1 8 9-12h-8z', diana: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
    bombilla: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z', personas: 'M16 20v-1.5A3.5 3.5 0 0 0 12.5 15h-6A3.5 3.5 0 0 0 3 18.5V20M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 4.2a3.5 3.5 0 0 1 0 6.6',
    tarta: 'M21 15.5A9.5 9.5 0 1 1 8.5 2.9M21.5 12A9.5 9.5 0 0 0 12 2.5V12z', linea: 'M3 17l5-6 4 4 8-9M15 6h5v5',
    bocadillo: 'M20 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z', escudo: 'M12 21s7.5-3.5 7.5-9.5V5.5L12 3 4.5 5.5v6C4.5 17.5 12 21 12 21zM9 12l2 2 4-4',
    tabla: 'M3 4h18v16H3zM3 10h18M3 15h18M9 4v16', ajustes: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16v-5M12 8h.01', informe: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8M9 9h3', copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
    csv: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5', descargar: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    luna: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', sol: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    menu: 'M3 6h18M3 12h18M3 18h18', subir: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
    cambiar: 'M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5', archivo: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6',
    filtro: 'M3 5h18l-7 8v6l-4 2v-8z', video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3', camiseta: 'M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z', regalo: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z', estrella: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z', qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM14 18h2M18 14h3M6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6z', movil: 'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2', nota: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', notaNo: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM3 3l18 18', flecha: 'M5 12h14M13 6l6 6-6 6'
  };
  const icono = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[n]}"/></svg>`;
  const ponerIconos = (raiz = document) => $$('[data-icono]', raiz).forEach(e => { e.innerHTML = icono(e.dataset.icono); });

  // ---------- Secciones ----------
  const VISTAS = [
    { id: 'resumen', grupo: 'Resumen', titulo: 'Plan de mejora', icono: 'casa', intro: 'Lo más importante de tus datos en un vistazo: cómo vas, qué falla, qué funciona y qué hacer.' },
    { id: 'diagnostico', grupo: 'Resumen', titulo: 'Diagnóstico', icono: 'lista', intro: 'Las conclusiones del análisis, explicadas con palabras.' },
    { id: 'informe', grupo: 'Resumen', titulo: 'Informe del análisis', icono: 'informe', intro: 'El análisis completo contado como un informe, fase a fase: qué se quiere saber, qué datos hay, cómo se preparan, qué se encuentra, hasta dónde es fiable y qué se propone. Se puede descargar en PDF.' },
    { id: 'prioridades', grupo: 'Prioridades', titulo: 'Matriz de prioridades', icono: 'matriz', intro: 'Cada punto es un factor. Arriba están los que más pesan y a la izquierda los que peor nivel tienen. Lo de la zona sombreada es lo que hay que mejorar ya.' },
    { id: 'factores', grupo: 'Prioridades', titulo: 'Peso de los factores', icono: 'barras', intro: 'Cuánto subiría el objetivo al mejorar cada factor y cuánto pesa cada uno en la regresión.' },
    { id: 'simulador', grupo: 'Herramientas', titulo: 'Simulador', icono: 'rayo', intro: 'Mueve la media de cada factor y mira cuánto cambiaría el objetivo. Sirve para probar escenarios.' },
    { id: 'metas', grupo: 'Herramientas', titulo: 'Calculadora de metas', icono: 'diana', intro: 'Elige a dónde quieres llegar y la brújula reparte la mejora entre los factores que más influyen.' },
    { id: 'acciones', grupo: 'Herramientas', titulo: 'Ideas de marketing', icono: 'bombilla', intro: 'Acciones concretas a partir de tus resultados: qué arreglar, qué comunicar y a quién dirigirse.' },
    { id: 'tipos', grupo: 'Clientes', titulo: 'Tipos de clientes', icono: 'personas', intro: '', si: r => r.tipos },
    { id: 'grupos', grupo: 'Clientes', titulo: 'Grupos', icono: 'tarta', intro: 'Compara el objetivo entre grupos, mira qué falla en cada uno y enfrenta dos grupos cara a cara.', si: r => r.segmentos.length },
    { id: 'evolucion', grupo: 'Clientes', titulo: 'Evolución', icono: 'linea', intro: '', si: r => r.evol },
    { id: 'comentarios', grupo: 'Clientes', titulo: 'Comentarios', icono: 'bocadillo', intro: 'De qué hablan los clientes, en qué tono y qué temas bajan el objetivo.', si: r => r.cfg.textos.length && (r.textos.length || extra.comentarios) },
    { id: 'anuncios', grupo: 'Promoción', titulo: 'Vídeos para redes', icono: 'video', intro: 'Elige la red (TikTok, Reels o Shorts) y la brújula crea el vídeo con tus datos, tu música y tus fotos. También te da el texto para publicar, el guion para grabar y un calendario.' },
    { id: 'wrapped', grupo: 'Promoción', titulo: 'Wrapped del cliente', icono: 'regalo', intro: 'Un enlace para que cada cliente cree su propio vídeo tipo Wrapped con tu marca y lo comparta en sus historias.' },
    { id: 'resenas', grupo: 'Promoción', titulo: 'Bot de reseñas', icono: 'estrella', intro: 'Pega tus reseñas: el bot las clasifica en positivas, mixtas o negativas, avisa de las urgentes y escribe una respuesta para cada una.' },
    { id: 'qr', grupo: 'Promoción', titulo: 'QR para reseñas', icono: 'qr', intro: 'Un cartel con QR para que tus clientes dejen su reseña en Google o TripAdvisor. Más reseñas, mejor posición y más datos para analizar.' },
    { id: 'merch', grupo: 'Promoción', titulo: 'Tu marca y merchandising', icono: 'camiseta', intro: 'El nombre, el logo, el eslogan y los colores de tu marca, que se usan en toda la app, e ideas de merchandising sacadas de tus datos.' },
    { id: 'fiabilidad', grupo: 'Datos', titulo: 'Calidad y fiabilidad', icono: 'escudo', intro: 'Hasta qué punto se puede confiar en los resultados y cuántos datos harían falta para afinar más.' },
    { id: 'explorar', grupo: 'Datos', titulo: 'Explorar los datos', icono: 'tabla', intro: 'Las filas de tu archivo, con buscador y orden por columnas.' },
    { id: 'ajustes', grupo: 'Datos', titulo: 'Ajustes del análisis', icono: 'ajustes', intro: 'Revisa qué se analiza. La brújula ya ha elegido lo más probable; cambia lo que quieras y pulsa Analizar.', siempre: true },
    { id: 'metodo', grupo: 'Datos', titulo: 'Cómo se calcula', icono: 'info', intro: 'Los métodos estadísticos que hay detrás de cada sección.', siempre: true }
  ];

  let filas = [], columnas = [], nombreArchivo = '', r = null, extra = {}, actual = 'ajustes', filtro = '';
  const dibujos = {};           // funciones que dibujan los gráficos de cada sección
  const ajustesGuardados = {};  // última configuración elegida

  // ---------- Avisos ----------
  let tToast;
  function avisar(t, error) {
    const e = $('[data-toast]'); e.textContent = t; e.classList.toggle('error', !!error); e.classList.add('ver');
    clearTimeout(tToast); tToast = setTimeout(() => e.classList.remove('ver'), error ? 5000 : 2600);
  }
  async function copiar(texto, ok = 'Copiado') {
    try { await navigator.clipboard.writeText(texto); }
    catch (e) { const t = document.createElement('textarea'); t.value = texto; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    avisar(ok);
  }

  // ---------- Carga del archivo ----------
  async function cargarArchivo(f) {
    try {
      avisar(`Leyendo ${f.name}…`);
      nombreArchivo = f.name;
      filas = /\.xlsx?$/i.test(f.name) ? await Datos.leerExcel(await f.arrayBuffer()) : Datos.leerCSV(await f.text());
      preparar();
    } catch (e) { avisar(e.message || 'No se ha podido leer el archivo.', true); }
  }
  async function cargarEjemplo(url) {
    try {
      nombreArchivo = url.split('/').pop();
      filas = Datos.leerCSV(await (await fetch(url)).text());
      preparar(true);
    } catch (e) { avisar('No se ha podido cargar el ejemplo.', true); }
  }

  const ETIQ = { numerica: 'número', categoria: 'grupos', texto: 'texto', id: 'identificador', fecha: 'fecha', vacia: 'sin datos', otra: 'no se usa' };

  function preparar(directo) {
    if (!filas.length) return avisar('El archivo no tiene filas de datos.', true);
    columnas = Datos.detectar(filas);
    const num = columnas.filter(c => c.tipo === 'numerica');
    if (num.length < 2) return avisar('Hacen falta al menos dos columnas numéricas: el objetivo y un factor.', true);
    r = null; extra = {}; filtro = ''; Object.keys(ajustesGuardados).forEach(k => delete ajustesGuardados[k]);
    $('[data-bienvenida]').hidden = true; $('[data-app]').hidden = false;
    $('[data-archivo-nombre]').textContent = nombreArchivo;
    $('[data-archivo-info]').textContent = `${filas.length} filas · ${columnas.length} columnas`;
    construirVistas();
    pintarAjustes();
    ponerFiltro();
    if (directo) analizar(); else ir('ajustes');
  }

  // ---------- Construcción del menú y de las secciones ----------
  function construirVistas() {
    $('[data-vistas]').innerHTML = VISTAS.map(v => `<section class="vista" id="v-${v.id}" data-titulo="${esc(v.titulo)}">${v.intro ? `<p class="intro" data-intro>${v.intro}</p>` : '<p class="intro" data-intro></p>'}<div data-cuerpo></div></section>`).join('');
    menu();
  }
  function menu() {
    let grupo = '', html = '';
    VISTAS.forEach(v => {
      if (v.grupo !== grupo) { grupo = v.grupo; html += `<h2>${grupo}</h2>`; }
      const hay = v.siempre || (r && (!v.si || v.si(r)));
      const oculto = r && v.si && !v.si(r);
      const nA = r ? extra.acciones.filter(a => a.tipo === 'arreglar').length : 0;
      const marca = v.id === 'acciones' && nA ? `<em title="${nA} cosas que arreglar">${nA}</em>` : '';
      if (!oculto) html += `<a href="#${v.id}" data-ir="${v.id}" class="${hay ? '' : 'apagada'}${v.id === actual ? ' activa' : ''}">${icono(v.icono)}<span>${v.titulo}</span>${marca}</a>`;
    });
    $('[data-nav]').innerHTML = html;
  }

  function ir(id, sinHash) {
    const v = VISTAS.find(x => x.id === id) || VISTAS[0];
    if (!r && !v.siempre) return ir('ajustes', sinHash);
    if (r && v.si && !v.si(r)) return ir('resumen', sinHash);
    actual = v.id;
    $$('.vista').forEach(s => s.classList.toggle('activa', s.id === `v-${v.id}`));
    $$('[data-ir]').forEach(a => a.classList.toggle('activa', a.dataset.ir === v.id));
    $('[data-titulo]').textContent = v.titulo;
    $('[data-seccion]').textContent = v.grupo;
    document.title = `${v.titulo} · Brújula de marketing`;
    if (!sinHash && location.hash !== `#${v.id}`) history.pushState(null, '', `#${v.id}`);
    cerrarMenu();
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => dibujos[v.id] && dibujos[v.id]());
    if (v.id === 'anuncios') Anuncios.arrancar(); else Anuncios.parar();
  }

  // ---------- Ajustes ----------
  function pildoras(cols, tipo, nombre, marcadas) {
    if (!cols.length) return '<p class="vacio">No hay columnas de este tipo.</p>';
    return `<div class="pildoras${tipo === 'radio' ? ' radio' : ''}">${cols.map(c => `<label><input type="${tipo}" name="${nombre}" value="${esc(c.nombre)}"${marcadas(c) ? ' checked' : ''}><span>${B(c.nombre)}</span></label>`).join('')}</div>`;
  }
  function pintarAjustes() {
    const num = columnas.filter(c => c.tipo === 'numerica');
    const g = ajustesGuardados;
    const obj = g.objetivo || (num.find(c => Datos.PISTAS_OBJETIVO.test(c.nombre)) || num[num.length - 1]).nombre;
    const cats = columnas.filter(c => c.tipo === 'categoria'), txts = columnas.filter(c => c.tipo === 'texto'), fechas = columnas.filter(c => c.tipo === 'fecha');
    const sec = $('#v-ajustes [data-cuerpo]');
    sec.innerHTML = `<div class="tarjeta">
      <header><h3>${esc(nombreArchivo)}</h3><span class="etiqueta-t">${filas.length} filas · ${columnas.length} columnas</span></header>
      <div class="columnas">${columnas.map(c => `<span class="chip t-${c.tipo}" title="${c.unicos} valores distintos${c.faltan ? `, ${c.faltan} vacíos` : ''}">${B(c.nombre)} <small>${ETIQ[c.tipo]}</small></span>`).join('')}</div>
    </div>
    <div class="tarjeta">
      <div class="paso-ajuste"><b>1</b><h3>¿Qué quieres mejorar?</h3><div><p>El objetivo: una columna numérica como la nota, la satisfacción o las ventas.</p>${pildoras(num, 'radio', 'objetivo', c => c.nombre === obj)}</div></div>
      <div class="paso-ajuste"><b>2</b><h3>¿Qué puede influir?</h3><div><p>Los factores. Toca para quitar o poner.</p><div data-factores></div></div></div>
      <div class="paso-ajuste"><b>3</b><h3>¿Qué grupos comparar?</h3><div><p>Columnas con categorías, como el canal o el tipo de cliente.</p>${pildoras(cats, 'checkbox', 'segmentos', c => !g.segmentos || g.segmentos.includes(c.nombre))}</div></div>
      ${txts.length ? `<div class="paso-ajuste"><b>4</b><h3>¿Hay comentarios?</h3><div><p>Columnas de texto libre para buscar temas y palabras.</p>${pildoras(txts, 'checkbox', 'textos', c => !g.textos || g.textos.includes(c.nombre))}</div></div>` : ''}
      ${fechas.length ? `<div class="paso-ajuste"><b>${txts.length ? 5 : 4}</b><h3>¿Hay fecha?</h3><div><p>Para ver cómo evoluciona el objetivo mes a mes.</p><div class="pildoras radio">${[{ nombre: '', et: 'Ninguna' }, ...fechas.map(c => ({ nombre: c.nombre, et: Datos.bonito(c.nombre) }))].map(c => `<label><input type="radio" name="fecha" value="${esc(c.nombre)}"${(g.fecha ?? fechas[0].nombre) === c.nombre ? ' checked' : ''}><span>${esc(c.et)}</span></label>`).join('')}</div></div></div>` : ''}
      <div class="ajustes-pie"><button type="button" class="boton boton-marca boton-grande" data-analizar>Analizar ${icono('flecha')}</button></div>
    </div>`;
    const ponerFactores = () => {
      const o = $('input[name="objetivo"]:checked', sec).value;
      $('[data-factores]', sec).innerHTML = pildoras(num.filter(c => c.nombre !== o), 'checkbox', 'factores', c => !g.factores || g.factores.includes(c.nombre) || g.objetivo === c.nombre);
    };
    ponerFactores();
    $$('input[name="objetivo"]', sec).forEach(i => i.addEventListener('change', ponerFactores));
    $('[data-analizar]', sec).addEventListener('click', () => analizar());
  }
  function leerAjustes() {
    const sec = $('#v-ajustes');
    const marcadas = n => $$(`input[name="${n}"]:checked`, sec).map(i => i.value);
    return { objetivo: marcadas('objetivo')[0], factores: marcadas('factores'), segmentos: marcadas('segmentos'), textos: marcadas('textos'), fecha: marcadas('fecha')[0] || '' };
  }

  // ---------- Filtro global: analizar solo un grupo ----------
  function ponerFiltro() {
    const cats = columnas.filter(c => c.tipo === 'categoria');
    $('[data-caja-filtro]').hidden = !cats.length;
    $('[data-filtro]').innerHTML = `<option value="">Todos los datos</option>` + cats.map(c => {
      const vals = [...new Set(filas.map(f => f[c.nombre]).filter(v => v !== ''))].sort();
      return `<optgroup label="${B(c.nombre)}">${vals.map(v => `<option value="${esc(c.nombre + '\u0001' + v)}">${esc(v)} (${filas.filter(f => f[c.nombre] === v).length})</option>`).join('')}</optgroup>`;
    }).join('');
  }
  const filasFiltradas = () => { if (!filtro) return filas; const [c, v] = filtro.split('\u0001'); return filas.filter(f => f[c] === v); };

  // ---------- Análisis ----------
  function analizar() {
    const cfg = leerAjustes();
    if (!cfg.objetivo) return avisar('Elige el objetivo.', true);
    if (!cfg.factores.length) return avisar('Marca al menos un factor.', true);
    if (filtro) cfg.segmentos = cfg.segmentos.filter(s => s !== filtro.split('\u0001')[0]);
    const res = Analisis.ejecutar(filasFiltradas(), cfg);
    if (res.error) {
      avisar(filtro ? `Con ese filtro ${res.error.charAt(0).toLowerCase() + res.error.slice(1)}` : res.error, true);
      if (filtro) { filtro = ''; $('[data-filtro]').value = ''; $('[data-caja-filtro]').classList.remove('activo'); }
      return;
    }
    Object.assign(ajustesGuardados, cfg);
    r = res;
    extra = { comentarios: Extras.comentarios(r), calidad: Extras.calidad(filasFiltradas(), columnas, r), fiab: Extras.fiabilidad(r), parecidos: Extras.parecidos(r), acciones: Extras.acciones(r) };
    window.BRUJULA = { r, extra, filtro };
    $('[data-acciones]').hidden = false;
    pintarTodo();
    menu();
    window.dispatchEvent(new Event('brujula:analisis'));
    ir(actual === 'ajustes' || !VISTAS.find(v => v.id === actual && (!v.si || v.si(r))) ? 'resumen' : actual);
    avisar(filtro ? `Analizando solo «${filtro.split('\u0001')[1]}»: ${r.n} filas` : `Análisis listo: ${r.n} filas`);
  }

  const cuerpo = id => $(`#v-${id} [data-cuerpo]`);
  const intro = (id, html) => { $(`#v-${id} [data-intro]`).innerHTML = html; };

  function pintarTodo() {
    const obj = Datos.bonito(r.objetivo);
    Object.keys(dibujos).forEach(k => delete dibujos[k]);
    pintarResumen(obj); pintarDiagnostico(); pintarInforme(obj); pintarPrioridades(obj); pintarFactores(obj);
    pintarSimulador(obj); pintarMetas(obj); pintarAcciones();
    Anuncios.pintar(cuerpo('anuncios'), r, extra, { avisar });
    Merch.pintar(cuerpo('merch'), r, extra, { avisar }); Resenas.pintar(cuerpo('resenas'), r, extra, { avisar });
    Promo.pintarQR(cuerpo('qr'), r, extra, { avisar }); Promo.pintarWrapped(cuerpo('wrapped'), r, extra, { avisar }); pintarTipos(obj); pintarGrupos(obj);
    pintarEvolucion(obj); pintarComentarios(obj); pintarFiabilidad(obj); pintarExplorar(); pintarMetodo();
  }

  // ---------- Resumen ----------
  function pintarResumen(obj) {
    const p = r.plan, col = p.salud >= 65 ? 'var(--c-vigilar)' : p.salud >= 50 ? 'var(--oro2)' : 'var(--c-mejorar)';
    const sube = p.nuevo - r.my, sig = r.factores.filter(f => f.sig).length, s = r.satis;
    const tramo = (v, c, t) => v > 0 ? `<i style="flex:${v};background:${c}" title="${t}: ${Math.round(v)} %">${v >= 8 ? Math.round(v) + ' %' : ''}</i>` : '';
    cuerpo('resumen').innerHTML = `
      <div class="resumen-arriba">
        <article class="tarjeta hero">
          <div class="salud" style="--v:${p.salud};--col:${col}" role="img" aria-label="Salud ${p.salud} de 100"><div><b>${p.salud}</b><span>de 100</span></div></div>
          <div><h2>${p.veredicto}</h2>
            <p>Media de ${esc(obj).toLowerCase()}: <strong>${f2(r.my)}</strong> en una escala de ${f2(p.escala.min, 0)} a ${f2(p.escala.max, 0)}.</p>
            ${sube > 0.005 ? `<p class="meta">Con el plan: <strong>${f2(r.my)}</strong><span>→</span><strong>${f2(p.nuevo)}</strong> <em>+${f2(sube)}</em></p>` : ''}
            <div class="botones"><button type="button" class="boton boton-suave peq" data-escuchar>🔊 Escuchar el plan</button><button type="button" class="boton boton-suave peq" data-preguntar>💬 Preguntar al asistente</button></div></div>
        </article>
        <div class="kpis">
          <div class="kpi"><b>${r.n}</b><span>filas analizadas${r.total > r.n ? ` de ${r.total}` : ''}</span></div>
          <div class="kpi"><b>${r.reg ? Math.round(r.reg.r2 * 100) + ' %' : '—'}</b><span>del objetivo explicado por los factores</span></div>
          <div class="kpi"><b>${sig} de ${r.factores.length}</b><span>factores que influyen de verdad</span></div>
          <div class="kpi"><b>${s ? (s.nps ? Math.round(s.indice) : Math.round(s.alto) + ' %') : f2(r.sy)}</b><span>${s ? (s.nps ? 'NPS (de −100 a 100)' : 'clientes satisfechos') : 'desviación típica'}</span></div>
        </div>
      </div>
      <div class="dos">
        <article class="tarjeta"><h3 class="t-mejorar">Qué está fallando</h3>${p.falla.length ? `<ul class="lista-puntos lista-mal">${p.falla.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="vacio">No hay ningún factor flojo que pese mucho.</p>'}</article>
        <article class="tarjeta"><h3 class="t-mantener">Qué funciona bien</h3>${p.bien.length ? `<ul class="lista-puntos lista-bien">${p.bien.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="vacio">No hay factores que pesen mucho y estén en buen nivel.</p>'}</article>
      </div>
      <article class="tarjeta"><h3>Qué hacer, paso a paso</h3><ol class="pasos">${p.pasos.map(x => `<li><span>${esc(x.cuando)}</span>${esc(x.que)}</li>`).join('')}</ol></article>
      ${s ? `<article class="tarjeta"><h3>${s.nps ? 'Promotores y detractores' : 'Satisfechos y críticos'}</h3>
        <div class="apilada">${tramo(s.bajo, 'var(--c-mejorar)', s.nombres[2])}${tramo(s.medio, 'var(--c-gris)', s.nombres[1])}${tramo(s.alto, 'var(--c-mantener)', s.nombres[0])}</div>
        <div class="leyenda"><span><i style="background:var(--c-mejorar)"></i>${s.nombres[2]}: ${Math.round(s.bajo)} %</span><span><i style="background:var(--c-gris)"></i>${s.nombres[1]}: ${Math.round(s.medio)} %</span><span><i style="background:var(--c-mantener)"></i>${s.nombres[0]}: ${Math.round(s.alto)} %</span></div>
        <p class="ayuda">${s.nps ? `NPS = ${Math.round(s.indice)}. ${s.indice >= 30 ? 'Es un buen resultado.' : s.indice >= 0 ? 'Hay más promotores que detractores, pero con margen.' : 'Hay más detractores que promotores: es la primera alarma.'}` : `Por cada cliente crítico hay ${s.bajo ? f2(s.alto / s.bajo, 1) : 'muchos'} satisfechos.${s.bajo >= 20 ? ' Uno de cada cinco o más es crítico: hay que responderles y arreglar lo que critican.' : ''}`}</p></article>` : ''}
      <div class="siguientes">
        <a class="siguiente" href="#anuncios"><span>${icono('video')}</span><span><b>Vídeo para TikTok, Reels o Shorts</b><small>Con tus datos, tu música y tus fotos</small></span></a>
        <a class="siguiente" href="#resenas"><span>${icono('estrella')}</span><span><b>Responder reseñas</b><small>El bot las clasifica y escribe la respuesta</small></span></a>
        <a class="siguiente" href="#wrapped"><span>${icono('regalo')}</span><span><b>Wrapped del cliente</b><small>Que tus clientes hagan tu publicidad</small></span></a>
      </div>`;
    const leer = $('[data-escuchar]');
    if (!('speechSynthesis' in window)) leer.hidden = true;
    leer.addEventListener('click', () => {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); leer.textContent = '🔊 Escuchar el plan'; return; }
      const u = new SpeechSynthesisUtterance(textoResumen()); u.lang = 'es-ES'; u.rate = 1.05;
      u.onend = () => { leer.textContent = '🔊 Escuchar el plan'; };
      speechSynthesis.cancel(); speechSynthesis.speak(u); leer.textContent = '⏹ Parar';
    });
    $('[data-preguntar]').addEventListener('click', () => window.Asistente && window.Asistente.abrir(true));
  }
  function textoResumen() {
    const p = r.plan, obj = Datos.bonito(r.objetivo).toLowerCase(), sube = p.nuevo - r.my;
    return `${p.veredicto}. La salud es de ${p.salud} sobre 100. ` + (sube > 0.005 ? `Si se aplica el plan, ${obj} pasaría de ${f2(r.my)} a ${f2(p.nuevo)}. ` : '') +
      (p.falla.length ? `Qué está fallando: ${p.falla.join(' ')} ` : '') + (p.bien.length ? `Qué funciona bien: ${p.bien.join(' ')} ` : '') +
      `Qué hacer: ${p.pasos.map(x => `${x.cuando}: ${x.que}`).join(' ')}`;
  }
  function textoCopiar() {
    const p = r.plan, obj = Datos.bonito(r.objetivo);
    return [`BRÚJULA DE MARKETING · ${nombreArchivo}${filtro ? ` (solo ${filtro.split('\u0001')[1]})` : ''}`, '',
      `${p.veredicto} · salud ${p.salud}/100`, `Media de ${obj.toLowerCase()}: ${f2(r.my)}${p.nuevo - r.my > 0.005 ? ` → ${f2(p.nuevo)} con el plan` : ''}`, '',
      'QUÉ ESTÁ FALLANDO', ...p.falla.map(t => `- ${t}`), '', 'QUÉ FUNCIONA BIEN', ...(p.bien.length ? p.bien.map(t => `- ${t}`) : ['- Nada destacado']), '',
      'QUÉ HACER', ...p.pasos.map((x, i) => `${i + 1}. ${x.cuando}: ${x.que}`)].join('\n');
  }

  // ---------- Diagnóstico ----------
  function pintarDiagnostico() {
    cuerpo('diagnostico').innerHTML = `<ol class="conclusiones">${r.conclusiones.map(c => `<li class="c-${c.tipo}">${c.texto}</li>`).join('')}</ol>${r.avisos.map(a => `<p class="aviso">⚠ ${esc(a)}</p>`).join('')}`;
  }

  // ---------- Informe del análisis: las fases de CRISP-DM contadas con preguntas ----------
  function pintarInforme(obj) {
    const o = esc(obj.toLowerCase()), p = r.plan, s = r.satis, c = extra.calidad, fi = extra.fiab, k = extra.comentarios, cf = r.cfg;
    const y = (xs, f) => { const v = xs.map(f); return v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' y ' + v[v.length - 1]; };
    const papel = n => n === r.objetivo ? 'Objetivo' : cf.factores.includes(n) ? 'Factor' : cf.segmentos.includes(n) ? 'Grupo' : cf.textos.includes(n) ? 'Comentario' : n === cf.fecha ? 'Fecha' : 'No se usa';
    const sig = r.factores.filter(f => f.sig && f.beta > 0).sort((a, b) => b.beta - a.beta);
    const porPeso = [...r.factores].sort((a, b) => b.beta - a.beta);
    const de = g => r.factores.filter(f => f.grupo === g);
    const seg = r.segmentos[0], t = r.tipos, e = r.evol;
    const rango = p.escala.max - p.escala.min, margen = rango > 0 ? rango * 0.05 : r.sy / 2;
    const vif = extra.parecidos ? extra.parecidos.vif.map((v, j) => ({ nombre: extra.parecidos.nombres[j], v })).filter(x => x.v > 5) : [];
    const fecha = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    const sil = t ? (t.sil < 0.25 ? 'casi no se distinguen' : t.sil < 0.5 ? 'se distinguen poco' : t.sil < 0.7 ? 'se distinguen bastante bien' : 'se distinguen muy bien') : '';
    const r2 = r.reg ? r.reg.r2 : null;
    const acc = extra.acciones.filter(a => a.meta || a.kpi).slice(0, 6);
    const apartados = [];
    let n1 = 0, n2 = 0;
    const fase = (titulo, contenido) => { n1++; n2 = 0; apartados.push({ id: `inf-${n1}`, titulo: `${n1}. ${titulo}` }); return `<h2 class="inf-fase" id="inf-${n1}">${n1}. ${titulo}</h2>${contenido()}`; };
    const pregunta = (titulo, html) => { n2++; return `<article class="tarjeta inf-bloque"><h3>${n1}.${n2} ${titulo}</h3>${html}</article>`; };

    let html = `<div class="inf-cabecera tarjeta">
      <div><p class="inf-ceja">Informe del análisis</p><h2>¿Qué hay que mejorar en ${o}?</h2>
      <p>${esc(nombreArchivo)}${filtro ? ` · solo «${esc(filtro.split('\u0001')[1])}»` : ''} · ${r.n} filas analizadas · ${fecha}</p></div>
      <div class="botones" data-no-imprimir><button type="button" class="boton peq" data-inf-pdf>⬇ Descargar en PDF</button><button type="button" class="boton boton-suave peq" data-inf-copiar>Copiar el texto</button></div></div>`;

    html += fase('Comprensión del negocio', () =>
      pregunta('¿Qué se quiere saber?', `<p>Se analiza el archivo <strong>${esc(nombreArchivo)}</strong> para saber qué hace subir o bajar <strong>${o}</strong> y por dónde conviene empezar a mejorar.</p>`) +
      pregunta('Objetivos', `<ol class="inf-lista">
        <li>Medir el nivel actual de ${o}.</li>
        ${cf.factores.length ? `<li>Encontrar qué factores pesan más en ${o}.</li>` : ''}
        ${seg ? `<li>Ver si hay grupos de clientes con un resultado peor.</li>` : ''}
        ${t ? `<li>Descubrir qué tipos de clientes hay.</li>` : ''}
        ${k ? `<li>Conocer de qué hablan los clientes en sus comentarios.</li>` : ''}
        <li>Proponer acciones concretas y cómo medirlas.</li></ol>`));

    html += fase('Comprensión de los datos', () =>
      pregunta('¿Qué datos hay?', `<p>El archivo tiene <strong>${c.total} filas</strong> y <strong>${columnas.length} columnas</strong>. La brújula reconoce el tipo de cada columna y el papel que tiene en el análisis:</p>
        <div class="tabla"><table><thead><tr><th>Columna</th><th>Tipo</th><th>Papel</th><th>Valores distintos</th><th>Vacíos</th></tr></thead><tbody>
        ${columnas.map(x => `<tr><td>${B(x.nombre)}</td><td>${ETIQ[x.tipo] || x.tipo}</td><td>${papel(x.nombre)}</td><td>${x.unicos}</td><td>${x.faltan || '—'}</td></tr>`).join('')}</tbody></table></div>`) +
      pregunta(`¿Cómo está ${o}?`, `<p>La media de ${o} es <strong>${f2(r.my)}</strong> en una escala de ${f2(p.escala.min, 0)} a ${f2(p.escala.max, 0)}, con una desviación típica de ${f2(r.sy)}.${s ? ` El ${Math.round(s.alto)} % de los casos son ${esc(s.nombres[0].toLowerCase())}, el ${Math.round(s.medio)} % ${esc(s.nombres[1].toLowerCase())} y el ${Math.round(s.bajo)} % ${esc(s.nombres[2].toLowerCase())}.` : ''}</p>
        ${s ? `<div class="apilada">${[[s.bajo, 'var(--c-mejorar)'], [s.medio, 'var(--c-gris)'], [s.alto, 'var(--c-mantener)']].map(([v, col]) => v > 0 ? `<i style="flex:${v};background:${col}">${v >= 8 ? Math.round(v) + ' %' : ''}</i>` : '').join('')}</div>
        <p class="ayuda">${s.nps ? `NPS = ${Math.round(s.indice)} (de −100 a 100).` : `Por cada cliente crítico hay ${s.bajo ? f2(s.alto / s.bajo, 1) : 'muchos'} satisfechos.`}</p>` : ''}`));

    html += fase('Preparación de los datos', () =>
      pregunta('¿Faltan datos o hay valores raros?', `<p>Se usan las <strong>${r.n} filas</strong> que tienen ${o} y todos los factores${r.total > r.n ? `; se quedan fuera ${r.total - r.n} (${f2(c.incompletas, 0)} %) por tener algún dato vacío` : '. No falta ningún dato'}. ${c.dup ? `Hay ${c.dup} filas repetidas.` : 'No hay filas repetidas.'} ${c.atipicos.length ? `Aparecen valores atípicos (regla de 1,5 veces el rango intercuartílico) en ${y(c.atipicos, a => `${b(a.nombre)} (${a.n})`)}.` : 'No aparecen valores atípicos en los factores.'}</p>
        <p>La nota de calidad de los datos es <strong>${c.puntos} de 100</strong> (${esc(c.nota.toLowerCase())}).</p>`) +
      pregunta('¿Hay factores que repiten información?', `<p>${vif.length ? `${y(vif, x => `${b(x.nombre)} (VIF = ${f2(x.v, 1)})`)} comparten mucha información con otros factores, así que su peso por separado se lee con cuidado.` : 'Ningún factor tiene un VIF mayor que 5: no se repiten información entre ellos de forma preocupante.'}</p>${r.avisos.map(a => `<p class="aviso">⚠ ${esc(a)}</p>`).join('')}`));

    const modelo = () => {
    let modelo = pregunta('¿Qué se quiere predecir y cómo?', `<p>${r.reg ? `Se ajusta una <strong>regresión lineal múltiple</strong> con ${o} como variable objetivo y ${r.factores.length} factores. Para comparar factores medidos en escalas distintas se usa el coeficiente tipificado (β).` : 'Con estos datos no se puede ajustar una regresión múltiple, así que se usan correlaciones simples entre cada factor y el objetivo.'}</p>`);
    if (r.factores.length) {
      modelo += pregunta(`¿Qué factores pesan más en ${o}?`, `<p>${r.reg ? `Los factores explican el <strong>${Math.round(r2 * 100)} %</strong> de la variación de ${o} (R² ajustado = ${f2(r.reg.r2aj)}; contraste F con p ${pv(r.reg.pf)}). ` : ''}${sig.length ? `Influyen de forma significativa (p &lt; 0,05) ${sig.length} de ${r.factores.length} factores; por orden de peso: ${y(sig, f => `<strong>${b(f.nombre)}</strong>`)}.` : 'Ningún factor influye de forma significativa con estos datos.'}</p>
        <div class="grafico" data-g-inf-peso></div>
        <div class="tabla"><table><thead><tr><th>Factor</th><th>Media</th><th>r</th><th>β</th><th>p-valor</th><th>Prioridad</th></tr></thead><tbody>
        ${porPeso.map(f => `<tr><td>${B(f.nombre)}</td><td>${f2(f.media)}</td><td>${f2(f.r)}</td><td>${f2(f.beta)}</td><td class="${f.sig ? 'si' : ''}">${pv(f.p)}</td><td><span class="grupo" style="--c:${Graf.COLOR[f.grupo]}">${f.grupo}</span></td></tr>`).join('')}</tbody></table></div>`);
      modelo += pregunta('¿Qué hay que mejorar primero?', `<p>Se cruza el peso de cada factor con su nivel actual (matriz de importancia y desempeño). ${de('Mejorar ya').length ? `Lo que hay que mejorar ya es ${y(de('Mejorar ya'), f => `<strong>${b(f.nombre)}</strong>`)}: ${de('Mejorar ya').length > 1 ? 'pesan mucho y están' : 'pesa mucho y está'} por debajo del resto.` : 'Ningún factor que pese mucho está flojo.'} ${de('Mantener y comunicar').length ? `En cambio, ${y(de('Mantener y comunicar'), f => `<strong>${b(f.nombre)}</strong>`)} pesa${de('Mantener y comunicar').length > 1 ? 'n' : ''} mucho y está${de('Mantener y comunicar').length > 1 ? 'n' : ''} bien: conviene mantener${de('Mantener y comunicar').length > 1 ? 'los' : 'lo'} y comunicar${de('Mantener y comunicar').length > 1 ? 'los' : 'lo'}.` : ''}</p>
        <div class="grafico" data-g-inf-matriz></div>`);
    }
    if (seg) {
      const lg = seg.lista, mejor = lg[0], peor = lg[lg.length - 1];
      modelo += pregunta(`¿Hay grupos con peor resultado?`, `<p>Se compara ${o} según <strong>${b(seg.nombre)}</strong> con un ANOVA de un factor. ${seg.p < 0.05 ? `Las diferencias son significativas (F = ${f2(seg.f)}, p ${pv(seg.p)})${seg.eta2 ? ` y ${b(seg.nombre)} explica el ${Math.round(seg.eta2 * 100)} % de la variación` : ''}. El mejor grupo es «${esc(mejor.grupo)}» (${f2(mejor.media)}) y el peor, «${esc(peor.grupo)}» (${f2(peor.media)}).` : `No hay diferencias significativas (p = ${pv(seg.p)}): la media de ${o} es parecida en todos los grupos. Aun así, la media va de ${f2(peor.media)} en «${esc(peor.grupo)}» a ${f2(mejor.media)} en «${esc(mejor.grupo)}».`}</p>
        <div class="grafico" data-g-inf-seg></div>`);
    }
    if (t) {
      modelo += pregunta('¿Qué tipos de clientes hay?', `<p>Con k-medias sobre los factores tipificados salen <strong>${t.k} tipos de clientes</strong>. La silueta es ${f2(t.sil)}: los grupos ${sil}.</p>
        <ul class="inf-lista">${t.grupos.map(g => `<li><strong>${esc(g.nombre)}</strong> (${Math.round(g.pct)} % de los casos, media de ${o} de ${f2(g.media)})${g.destaca.length ? `: destacan en ${y(g.destaca, b)}` : ''}${g.falla.length ? `${g.destaca.length ? ' y' : ':'} flojean en ${y(g.falla, b)}` : ''}.</li>`).join('')}</ul>`);
    }
    if (k) {
      const temas = k.temas.slice(0, 6);
      modelo += pregunta('¿De qué hablan los clientes?', `<p>Se leen ${k.n} comentarios. El ${Math.round(k.pos)} % tiene un tono positivo, el ${Math.round(k.neg)} % negativo y el resto es neutro. ${temas.length ? `Los temas que más salen son ${y(temas.slice(0, 3), x => `${esc(x.nombre.toLowerCase())} (${Math.round(x.pct)} %)`)}.` : ''}</p>
        ${temas.length ? `<div class="tabla"><table><thead><tr><th>Tema</th><th>Lo mencionan</th><th>En tono negativo</th><th>${esc(obj)} con el tema</th><th>Sin el tema</th></tr></thead><tbody>
        ${temas.map(x => `<tr><td>${x.icono} ${esc(x.nombre)}</td><td>${Math.round(x.pct)} %</td><td>${Math.round(x.neg)} %</td><td>${f2(x.media)}</td><td>${f2(x.mediaSin)}</td></tr>`).join('')}</tbody></table></div>` : ''}`);
    }
    if (e) {
      modelo += pregunta(`¿Cómo evoluciona ${o}?`, `<p>${e.p < 0.1 ? `La tendencia es <strong>${e.pendiente > 0 ? 'al alza' : 'a la baja'}</strong>: ${e.pendiente > 0 ? 'sube' : 'baja'} unos ${f2(Math.abs(e.pendiente))} puntos al mes (p = ${pv(e.p)}).` : `No hay una tendencia clara (p = ${pv(e.p)}): los cambios entre meses pueden ser casualidad.`}</p>`);
    }
    return modelo;
    };
    html += fase('Modelado', modelo);

    html += fase('Evaluación', () =>
      pregunta('¿Hasta dónde son fiables los resultados?', `<p>Con ${r.n} casos, la media de ${o} se conoce con un margen de <strong>±${f2(fi.margen)}</strong> al 95 % de confianza: está entre ${f2(fi.ic[0])} y ${f2(fi.ic[1])}. Para bajar el margen a ±${f2(margen)} harían falta unas ${Extras.muestra(r.sy, margen)} respuestas.</p>
        ${r.reg ? `<p>${r2 < 0.3 ? `Los factores explican poco de la variación de ${o} (R² = ${f2(r2)}): hay otras cosas que influyen y que no están en el archivo.` : r2 < 0.6 ? `Los factores explican una parte importante de la variación de ${o} (R² = ${f2(r2)}), pero no toda.` : `Los factores explican la mayor parte de la variación de ${o} (R² = ${f2(r2)}).`}</p>` : ''}`) +
      pregunta('Discusión crítica', `<ul class="inf-lista">
        <li>Una relación estadística no demuestra que un factor sea la causa: el análisis indica por dónde empezar.</li>
        <li>La regresión supone relaciones lineales entre los factores y ${o}.</li>
        ${k ? '<li>Los comentarios se analizan por palabras clave: no se entiende la ironía ni el contexto de cada frase.</li>' : ''}
        ${r.n < 100 ? `<li>La muestra es pequeña (${r.n} casos), así que posiblemente algunos efectos pequeños no se detectan.</li>` : ''}
        <li>Los datos son los del archivo: si no representan a todos los clientes, las conclusiones tampoco.</li></ul>`));

    html += fase('Despliegue', () =>
      pregunta('¿Qué se propone hacer?', `<ol class="pasos">${p.pasos.map(x => `<li><span>${esc(x.cuando)}</span>${esc(x.que)}</li>`).join('')}</ol>
        ${p.nuevo - r.my > 0.005 ? `<p>Si se aplica el plan, ${o} podría pasar de <strong>${f2(r.my)}</strong> a <strong>${f2(p.nuevo)}</strong>. Es una estimación del modelo, no un resultado garantizado.</p>` : ''}`) +
      (acc.length ? pregunta('¿Cómo se mide si funciona?', `<div class="tabla"><table><thead><tr><th>Acción</th><th>Meta</th><th>Indicador</th></tr></thead><tbody>
        ${acc.map(a => `<tr><td>${a.icono || ''} ${esc(a.titulo)}</td><td>${esc(a.meta || '—')}</td><td>${esc(a.kpi || '—')}</td></tr>`).join('')}</tbody></table></div>`) : '') +
      pregunta('¿Cómo se comunica?', `<p>Con estos resultados, desde la propia brújula se pueden crear <strong>vídeos para redes</strong>, responder las <strong>reseñas</strong>, preparar <strong>carteles con QR</strong> para conseguir más opiniones y el <strong>Wrapped del cliente</strong> para que los clientes compartan la marca.</p>`));

    html += fase('Conclusiones', () =>
      `<article class="tarjeta inf-bloque"><p><strong>${esc(p.veredicto)}</strong>: la salud de ${o} es de <strong>${p.salud} sobre 100</strong>.</p>
        <ol class="conclusiones">${r.conclusiones.slice(0, 6).map(x => `<li class="c-${x.tipo}">${x.texto}</li>`).join('')}</ol></article>`);
    html += `<p class="inf-pie">Informe generado con la Brújula de marketing el ${fecha}. Todos los cálculos se hacen en el navegador: los datos no salen del ordenador.</p>`;

    const indice = `<nav class="tarjeta inf-indice" data-no-imprimir><b>Índice</b>${apartados.map(a => `<button type="button" data-inf-ir="${a.id}">${esc(a.titulo)}</button>`).join('')}</nav>`;
    const c0 = cuerpo('informe');
    c0.innerHTML = html.replace('</div></div>', '</div></div>' + indice);
    $$('[data-inf-ir]', c0).forEach(bt => bt.addEventListener('click', () => $('#' + bt.dataset.infIr, c0).scrollIntoView({ behavior: 'smooth', block: 'start' })));
    $('[data-inf-pdf]', c0).addEventListener('click', () => {
      document.body.classList.add('solo-informe');
      const quitar = () => { document.body.classList.remove('solo-informe'); window.removeEventListener('afterprint', quitar); };
      window.addEventListener('afterprint', quitar);
      window.print();
      setTimeout(quitar, 1500);
    });
    $('[data-inf-copiar]', c0).addEventListener('click', () => {
      const clon = c0.cloneNode(true); $$('[data-no-imprimir], .grafico', clon).forEach(x => x.remove());
      navigator.clipboard.writeText(clon.innerText.replace(/\n{3,}/g, '\n\n')).then(() => avisar('Texto del informe copiado'), () => avisar('No se ha podido copiar', true));
    });
    dibujos.informe = () => {
      const g = $('[data-g-inf-peso]', c0);
      if (g) Graf.barras(g, porPeso.map(f => ({ etiqueta: Datos.bonito(f.nombre), valor: f.beta, apagada: !f.sig, color: f.beta >= 0 ? 'var(--c-mantener)' : 'var(--c-mejorar)',
        tip: `<b>${B(f.nombre)}</b><br>β = ${f2(f.beta)}<br>p-valor = ${pv(f.p)}` })), { titulo: 'Peso de cada factor' });
      const m = $('[data-g-inf-matriz]', c0);
      if (m) Graf.matriz(m, r.factores, r.cortes, `Matriz de prioridades de ${obj}`);
      const sg = $('[data-g-inf-seg]', c0);
      if (sg && seg) Graf.barras(sg, seg.lista.slice(0, 10).map(x => ({ etiqueta: `${x.grupo} (${x.n})`, valor: x.media, apagada: seg.p >= 0.05,
        color: x.media < r.my ? 'var(--c-mejorar)' : 'var(--c-mantener)', tip: `<b>${esc(x.grupo)}</b><br>Media: ${f2(x.media)}<br>${x.n} casos` })), { titulo: `Media de ${obj} por ${Datos.bonito(seg.nombre)}` });
    };
  }

  // ---------- Prioridades ----------
  function pintarPrioridades(obj) {
    const cuenta = g => r.factores.filter(f => f.grupo === g).length;
    cuerpo('prioridades').innerHTML = `<article class="tarjeta">
      <div class="leyenda"><span><i style="background:var(--c-mejorar)"></i>Mejorar ya (${cuenta('Mejorar ya')})</span><span><i style="background:var(--c-mantener)"></i>Mantener y comunicar (${cuenta('Mantener y comunicar')})</span><span><i style="background:var(--c-vigilar)"></i>Vigilar (${cuenta('Vigilar')})</span><span><i style="background:var(--c-gris)"></i>Poca prioridad (${cuenta('Poca prioridad')})</span>${cuenta('Efecto negativo') ? `<span><i class="hueco"></i>Efecto negativo (${cuenta('Efecto negativo')})</span>` : ''}</div>
      <div class="grafico" data-g-matriz></div></article>
      <div class="dos">${['Mejorar ya', 'Mantener y comunicar'].map(g => `<article class="tarjeta"><h3 style="color:${g === 'Mejorar ya' ? 'var(--t-mejorar)' : 'var(--t-mantener)'}">${g}</h3>${cuenta(g) ? `<ul class="lista-puntos ${g === 'Mejorar ya' ? 'lista-mal' : 'lista-bien'}">${r.factores.filter(f => f.grupo === g).map(f => `<li><a class="enlace" href="#simulador">${B(f.nombre)}</a>: peso ${f2(f.beta)}, nivel ${Math.round(f.desempeno * 100)} %</li>`).join('')}</ul>` : '<p class="vacio">Ningún factor en este grupo.</p>'}</article>`).join('')}</div>`;
    dibujos.prioridades = () => Graf.matriz($('[data-g-matriz]'), r.factores, r.cortes, `Matriz de prioridades de ${obj}`);
  }

  // ---------- Peso de los factores ----------
  function pintarFactores(obj) {
    const porGanancia = [...r.factores].sort((a, b) => b.ganancia - a.ganancia), porPeso = [...r.factores].sort((a, b) => b.beta - a.beta);
    cuerpo('factores').innerHTML = `<div class="dos">
      <article class="tarjeta"><h3>Cuánto subiría ${b(r.objetivo)}</h3><p class="ayuda">Puntos que ganaría la media si los casos por debajo de la media de cada factor llegaran a la media.</p><div class="grafico" data-g-ganancia></div></article>
      <article class="tarjeta"><h3>Peso de cada factor (β)</h3><p class="ayuda">Coeficiente tipificado de la regresión. Las barras claras no son significativas (p ≥ 0,05).</p><div class="grafico" data-g-peso></div></article></div>
      <article class="tarjeta"><h3>Tabla de resultados</h3><div class="tabla"><table><thead><tr><th>Factor</th><th>Media</th><th>r</th><th>b</th><th>β</th><th>p-valor</th><th>Ganancia</th><th>Prioridad</th></tr></thead><tbody>
      ${porGanancia.map(f => `<tr><td>${B(f.nombre)}</td><td>${f2(f.media)}</td><td>${f2(f.r)}</td><td>${f2(f.b, 3)}</td><td>${f2(f.beta)}</td><td class="${f.sig ? 'si' : ''}">${pv(f.p)}</td><td>+${f2(f.ganancia)}</td><td><span class="grupo" style="--c:${Graf.COLOR[f.grupo]}">${f.grupo}</span></td></tr>`).join('')}</tbody></table></div>
      <p class="ayuda" style="margin:10px 0 0">${r.reg ? `Regresión múltiple con ${r.n} casos: R² = ${f2(r.reg.r2)}, R² ajustado = ${f2(r.reg.r2aj)}, error típico = ${f2(r.reg.sigma)}, contraste F con p ${r.reg.pf < 0.001 ? '< 0,001' : '= ' + f2(r.reg.pf, 3)}.` : 'No se ha podido ajustar la regresión múltiple; los valores son de regresiones simples.'}</p></article>`;
    dibujos.factores = () => {
      Graf.barras($('[data-g-ganancia]'), porGanancia.map(f => ({ etiqueta: Datos.bonito(f.nombre), valor: f.ganancia, color: Graf.COLOR[f.grupo],
        tip: `<b>${B(f.nombre)}</b><br>+${f2(f.ganancia)} puntos de ${esc(obj.toLowerCase())}<br>${f.grupo}` })), { titulo: 'Ganancia por factor', formato: v => '+' + f2(v) });
      Graf.barras($('[data-g-peso]'), porPeso.map(f => ({ etiqueta: Datos.bonito(f.nombre), valor: f.beta, apagada: !f.sig, color: f.beta >= 0 ? 'var(--c-mantener)' : 'var(--c-mejorar)',
        tip: `<b>${B(f.nombre)}</b><br>β = ${f2(f.beta)} · b = ${f2(f.b, 3)}<br>p-valor = ${pv(f.p)}` })), { titulo: 'Peso de cada factor' });
    };
  }

  // ---------- Simulador ----------
  function pintarSimulador(obj) {
    const fs = r.factores.filter(f => f.b > 0).sort((a, b) => b.ganancia - a.ganancia);
    const nuevo = Object.fromEntries(fs.map(f => [f.nombre, f.media]));
    const c = cuerpo('simulador');
    c.innerHTML = fs.length ? `<article class="tarjeta"><div class="sim-cuerpo"><div>${fs.map(f => `<label class="sim-fila"><span>${B(f.nombre)}</span>
      <input type="range" min="${f.min}" max="${f.max}" step="${(f.max - f.min) / 100}" value="${f.media}" data-sim-f="${esc(f.nombre)}" aria-label="Nueva media de ${B(f.nombre)}">
      <output data-sim-o="${esc(f.nombre)}">${f2(f.media)}</output></label>`).join('')}
      <button type="button" class="enlace" data-sim-reset style="margin-top:8px">Volver a los valores actuales</button></div>
      <div class="marcador" data-sim-res></div></div></article>` : '<p class="vacio">No hay factores con efecto positivo para simular.</p>';
    if (!fs.length) return;
    const calcular = () => {
      const pred = Math.min(r.escala.max, Math.max(r.escala.min, r.my + fs.reduce((s, f) => s + f.b * (nuevo[f.nombre] - f.media), 0)));
      const d = pred - r.my;
      $('[data-sim-res]').innerHTML = `<span>${esc(obj)} previsto</span><b>${f2(pred)}</b><em class="${d > 0.005 ? 'sube' : d < -0.005 ? 'baja' : ''}">${d > 0.005 ? '+' : ''}${f2(d)} sobre la media actual (${f2(r.my)})</em>`;
    };
    $$('[data-sim-f]', c).forEach(inp => inp.addEventListener('input', () => {
      nuevo[inp.dataset.simF] = Number(inp.value);
      $(`[data-sim-o="${CSS.escape(inp.dataset.simF)}"]`, c).textContent = f2(Number(inp.value));
      calcular();
    }));
    $('[data-sim-reset]', c).addEventListener('click', () => pintarSimulador(obj));
    calcular();
  }

  // ---------- Calculadora de metas ----------
  function pintarMetas(obj) {
    const mx = r.escala.max, paso = (mx - r.escala.min) / 200;
    const inicial = Math.min(mx, Math.round((r.my + (mx - r.my) * 0.3) / paso) * paso);
    const c = cuerpo('metas');
    c.innerHTML = `<div class="sim-cuerpo"><div>
      <article class="tarjeta"><h3>¿A qué ${b(r.objetivo)} quieres llegar?</h3>
        <div class="meta-control"><input type="range" min="${r.my}" max="${mx}" step="${paso}" value="${inicial}" data-meta aria-label="Meta"><output data-meta-o></output></div>
        <div class="meta-escala"><span>Ahora: ${f2(r.my)}</span><span>Máximo: ${f2(mx)}</span></div>
        <label class="selector">Plazo <select data-plazo><option value="3">3 meses</option><option value="6" selected>6 meses</option><option value="12">1 año</option></select></label></article>
      <article class="tarjeta"><header><h3>Qué hay que conseguir</h3><button type="button" class="boton boton-suave peq" data-copiar-metas>${icono('copiar')} Copiar como objetivos</button></header><div data-meta-pasos></div></article></div>
      <div class="marcador" data-meta-res></div></div>
      <p class="ayuda">Se empieza por los factores de «Mejorar ya» y, dentro de cada grupo, por los que más mueven el objetivo. Para que la meta sea realista, cada factor recorre como mucho la mitad de lo que le falta hasta el mejor valor de los datos.</p>`;
    let ultimo = null;
    const fecha = m => { const d = new Date(); d.setMonth(d.getMonth() + m); return d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); };
    const calcular = () => {
      const meta = Number($('[data-meta]', c).value), m = Extras.metas(r, meta);
      ultimo = { meta, m };
      $('[data-meta-o]', c).textContent = f2(meta);
      $('[data-meta-res]', c).innerHTML = `<span>Meta de ${esc(obj.toLowerCase())}</span><b>${f2(meta)}</b><em class="${m.alcanza ? 'sube' : 'baja'}">${m.alcanza ? `+${f2(meta - r.my)} · alcanzable mejorando ${m.pasos.length} factor${m.pasos.length === 1 ? '' : 'es'}` : `Demasiado ambiciosa: con estos factores se llega como mucho a ${f2(m.maximo)}`}</em>`;
      $('[data-meta-pasos]', c).innerHTML = m.pasos.length ? m.pasos.map(p => `<div class="meta-paso"><b>${B(p.nombre)}</b><span class="flecha">${f2(p.de)} → ${f2(p.a)}</span>
        <div class="meta-barra"><i style="width:${Math.min(100, (p.a - p.de) / Math.max(1e-9, p.tope - p.de) * 100)}%"></i></div><small>Aporta +${f2(p.aporta)} a ${esc(obj.toLowerCase())}</small></div>`).join('')
        : '<p class="vacio">Mueve el control para fijar una meta por encima de la media actual.</p>';
    };
    $('[data-meta]', c).addEventListener('input', calcular);
    $('[data-copiar-metas]', c).addEventListener('click', () => {
      if (!ultimo || !ultimo.m.pasos.length) return avisar('Primero fija una meta.', true);
      const plazo = Number($('[data-plazo]', c).value), hasta = fecha(plazo);
      copiar([`Objetivo general: subir ${obj.toLowerCase()} de ${f2(r.my)} a ${f2(ultimo.meta)} antes de ${hasta}.`, '',
        ...ultimo.m.pasos.map((p, i) => `${i + 1}. Subir la media de ${Datos.bonito(p.nombre).toLowerCase()} de ${f2(p.de)} a ${f2(p.a)} antes de ${hasta}. Se mide con ${Extras.temaDe(p.nombre).kpi === 'media del factor' ? 'la media de ' + Datos.bonito(p.nombre).toLowerCase() : 'la ' + Extras.temaDe(p.nombre).kpi}, revisándola cada mes.`),
        '', `Responsable: [nombre]. Revisión: repetir el análisis de la brújula con los datos nuevos.`].join('\n'), 'Objetivos copiados');
    });
    calcular();
  }

  // ---------- Ideas de marketing ----------
  function pintarAcciones() {
    const ETQ = { arreglar: 'Arreglar', comunicar: 'Comunicar', grupo: 'Grupo', recuperar: 'Recuperar', fidelizar: 'Fidelizar' };
    const c = cuerpo('acciones');
    c.innerHTML = extra.acciones.length ? `<div class="ideas">${extra.acciones.map((a, i) => `<article class="tarjeta idea${a.urgente ? ' urgente' : ''}">
      <header><span>${a.icono}</span><div><span class="etiqueta-t ${a.tipo}">${a.urgente ? 'Lo primero · ' : ''}${ETQ[a.tipo]}</span><h3>${esc(a.titulo)}</h3></div></header>
      <p class="porque">${esc(a.porque)}</p>
      <ul>${a.lista.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${a.mensaje ? `<div class="mensaje"><p>«${esc(a.mensaje)}»</p><button type="button" class="icono" data-copiar-texto="${esc(a.mensaje)}" title="Copiar el mensaje" aria-label="Copiar el mensaje">${icono('copiar')}</button></div>` : ''}
      ${a.plantilla ? `<details><summary>Ver plantilla de respuesta</summary><div class="plantilla">${esc(a.plantilla)}</div><button type="button" class="boton boton-suave peq" data-copiar-texto="${esc(a.plantilla)}">${icono('copiar')} Copiar plantilla</button></details>` : ''}
      ${a.kpi ? `<p class="pie-idea">📏 Indicador: ${esc(a.kpi)}${a.meta ? `<br>🎯 ${esc(a.meta)}` : ''}</p>` : ''}
    </article>`).join('')}</div>` : '<p class="vacio">No hay suficientes resultados para proponer acciones.</p>';
    $$('[data-copiar-texto]', c).forEach(bt => bt.addEventListener('click', () => copiar(bt.dataset.copiarTexto)));
  }

  // ---------- Tipos de clientes ----------
  function pintarTipos(obj) {
    const t = r.tipos; if (!t) { cuerpo('tipos').innerHTML = ''; return; }
    const lista = ns => ns.map(n => b(n)).join(' y ');
    intro('tipos', `Se han encontrado <strong>${t.k} tipos de clientes</strong> según cómo valoran los factores (k-medias, silueta = ${f2(t.sil)}). ` +
      (t.claro ? `Su ${esc(obj.toLowerCase())} es distinta, así que cada tipo necesita un mensaje distinto.` : `Su ${esc(obj.toLowerCase())} es parecida: se diferencian en lo que valoran, no en el resultado.`));
    cuerpo('tipos').innerHTML = `<div class="tipos">${t.grupos.map(g => `<article class="tarjeta"><h3>${g.nombre}</h3><p class="tipo-cifras"><b>${Math.round(g.pct)} %</b> de los casos · ${esc(obj.toLowerCase())} media <b>${f2(g.media)}</b></p>
      ${g.destaca.length ? `<p>Valoran mejor: <strong>${lista(g.destaca)}</strong>.</p>` : ''}${g.falla.length ? `<p>Fallan en: <strong>${lista(g.falla)}</strong>.</p>` : ''}
      <ul class="perfil">${g.perfil.map(p => `<li><span>${B(p.nombre)}</span><i><u style="${p.z >= 0 ? `left:50%;width:${Math.min(50, p.z * 25)}%;background:var(--c-mantener)` : `right:50%;width:${Math.min(50, -p.z * 25)}%;background:var(--c-mejorar)`}"></u></i></li>`).join('')}</ul></article>`).join('')}</div>
      <p class="ayuda" style="margin-top:12px">Las barras muestran si cada tipo valora el factor por encima (azul) o por debajo (naranja) de la media de todos los clientes.</p>`;
  }

  // ---------- Grupos ----------
  function pintarGrupos(obj) {
    const c = cuerpo('grupos');
    if (!r.segmentos.length) { c.innerHTML = ''; return; }
    c.innerHTML = `<article class="tarjeta"><header><h3>${esc(obj)} por grupo</h3>${r.segmentos.length > 1 ? `<label class="selector">Comparar por <select data-seg>${r.segmentos.map((s, i) => `<option value="${i}">${B(s.nombre)}</option>`).join('')}</select></label>` : ''}</header>
      <p class="ayuda" data-seg-ayuda></p><div class="grafico" data-g-seg></div></article>
      <article class="tarjeta"><h3>Qué falla en cada grupo</h3><p class="ayuda">Media de cada factor en cada grupo. <span class="muestra bajo"></span> por debajo de la media general · <span class="muestra alto"></span> por encima.</p><div class="tabla"><table class="mapa" data-mapa></table></div></article>
      <article class="tarjeta"><h3>Cara a cara</h3><p class="ayuda">Elige dos grupos y mira en qué se diferencian de verdad (prueba t de Welch).</p>
        <div class="botones" data-no-imprimir style="margin-bottom:12px"><select data-ga aria-label="Primer grupo"></select><span style="align-self:center">frente a</span><select data-gb aria-label="Segundo grupo"></select></div>
        <div data-cara></div></article>`;
    const color = z => { const a = Math.min(1, Math.abs(z) / 0.8) * 0.55; return z < 0 ? `rgba(244,114,48,${a})` : `rgba(37,125,224,${a})`; };
    const elegir = () => {
      const s = r.segmentos[Number(($('[data-seg]', c) || { value: 0 }).value)];
      $('[data-seg-ayuda]', c).innerHTML = s.p < 0.05 ? `Hay <strong>diferencias significativas</strong> entre grupos (ANOVA, p = ${pv(s.p)}).` : `Las diferencias entre grupos <strong>no son significativas</strong> (p = ${pv(s.p)}): pueden ser casualidad.`;
      dibujos.grupos = () => Graf.barras($('[data-g-seg]', c), s.lista.slice(0, 10).map(g => ({ etiqueta: `${g.grupo} (${g.n})`, valor: g.media, apagada: s.p >= 0.05,
        color: g.media < r.my ? 'var(--c-mejorar)' : 'var(--c-mantener)', tip: `<b>${esc(g.grupo)}</b><br>Media: ${f2(g.media)}<br>${g.n} casos` })), { titulo: `Media de ${obj} por ${s.nombre}` });
      dibujos.grupos();
      const m = Analisis.mapa(r.usadas, r.cfg.factores, r.X, s);
      $('[data-mapa]', c).innerHTML = `<thead><tr><th>Factor</th>${m.grupos.map(g => `<th>${esc(g)}</th>`).join('')}</tr></thead><tbody>` +
        m.filas.map(f => `<tr><td>${B(f.nombre)}</td>${f.celdas.map(x => `<td style="background:${color(x.z)}" title="${f2(x.z)} desviaciones respecto a la media">${f2(x.media)}</td>`).join('')}</tr>`).join('') + '</tbody>';
      const ops = s.lista.map(g => `<option>${esc(g.grupo)}</option>`).join('');
      $('[data-ga]', c).innerHTML = ops; $('[data-gb]', c).innerHTML = ops;
      $('[data-ga]', c).selectedIndex = 0; $('[data-gb]', c).selectedIndex = s.lista.length - 1;
      cara(s);
    };
    const cara = s => {
      const ga = $('[data-ga]', c).value, gb = $('[data-gb]', c).value;
      if (ga === gb) { $('[data-cara]', c).innerHTML = '<p class="vacio">Elige dos grupos distintos.</p>'; return; }
      const k = Extras.comparar(r, s.nombre, ga, gb), o = k.objetivo;
      const filaT = x => `<tr><td>${B(x.nombre)}</td><td>${f2(x.m1)}</td><td>${f2(x.m2)}</td><td class="dif ${x.dif < 0 ? 'baja' : 'sube'}">${x.dif > 0 ? '+' : ''}${f2(x.dif)}</td><td>${pv(x.p)}</td><td><span class="chip-p ${x.p < 0.05 ? 'si' : 'no'}">${x.p < 0.05 ? 'Sí' : 'No'}</span> ${Extras.tamano(x.d)}</td></tr>`;
      const difs = k.factores.filter(x => x.p < 0.05).sort((a, b2) => Math.abs(b2.d) - Math.abs(a.d));
      $('[data-cara]', c).innerHTML = `<p>${o.p < 0.05 ? `<strong>${esc(ga)}</strong> tiene ${o.dif > 0 ? 'mejor' : 'peor'} ${esc(obj.toLowerCase())} que <strong>${esc(gb)}</strong> (${f2(o.m1)} frente a ${f2(o.m2)}) y la diferencia es significativa.` : `En ${esc(obj.toLowerCase())}, ${esc(ga)} (${f2(o.m1)}) y ${esc(gb)} (${f2(o.m2)}) no se diferencian de forma significativa.`}
        ${difs.length ? ` Donde más se separan: ${difs.slice(0, 3).map(x => `<strong>${b(x.nombre)}</strong>`).join(', ')}.` : ''}</p>
        <div class="tabla"><table><thead><tr><th>Variable</th><th>${esc(ga)} (${k.na})</th><th>${esc(gb)} (${k.nb})</th><th>Diferencia</th><th>p-valor</th><th>¿Distinto? · tamaño</th></tr></thead><tbody>${filaT(o)}${k.factores.map(filaT).join('')}</tbody></table></div>`;
    };
    const sel = $('[data-seg]', c); if (sel) sel.addEventListener('change', elegir);
    ['[data-ga]', '[data-gb]'].forEach(q => $(q, c).addEventListener('change', () => cara(r.segmentos[Number((sel || { value: 0 }).value)])));
    elegir();
  }

  // ---------- Evolución ----------
  function pintarEvolucion(obj) {
    const e = r.evol; if (!e) { cuerpo('evolucion').innerHTML = ''; return; }
    const mejor = [...e.meses].sort((a, b2) => b2.media - a.media)[0], peor = [...e.meses].sort((a, b2) => a.media - b2.media)[0];
    intro('evolucion', `Media de ${esc(obj.toLowerCase())} cada mes. ` + (e.p < 0.1 ? `La tendencia es <strong>${e.pendiente > 0 ? 'al alza' : 'a la baja'}</strong>: ${e.pendiente > 0 ? 'sube' : 'baja'} unos ${f2(Math.abs(e.pendiente))} puntos al mes (p = ${f2(e.p, 3)}).` : `No hay una tendencia clara (p = ${f2(e.p, 3)}): los cambios entre meses pueden ser casualidad.`));
    cuerpo('evolucion').innerHTML = `<article class="tarjeta"><div class="grafico" data-g-evol></div><p class="ayuda" style="margin:8px 0 0">La línea discontinua es la tendencia.</p></article>
      <div class="dos"><div class="kpi"><b>${esc(mejor.mes)}</b><span>mejor mes: ${f2(mejor.media)} (${mejor.n} casos)</span></div><div class="kpi"><b>${esc(peor.mes)}</b><span>peor mes: ${f2(peor.media)} (${peor.n} casos)</span></div></div>`;
    dibujos.evolucion = () => Graf.linea($('[data-g-evol]'), e.meses, e.pendiente, `Evolución de ${obj}`);
  }

  // ---------- Comentarios ----------
  function pintarComentarios(obj) {
    const k = extra.comentarios, t = r.textos[0], o = esc(obj.toLowerCase()), c = cuerpo('comentarios');
    let html = '';
    if (k) {
      html += `<div class="dos"><article class="tarjeta"><h3>Tono de los comentarios</h3>
        <div class="apilada"><i style="flex:${k.neg};background:var(--c-mejorar)">${k.neg >= 8 ? Math.round(k.neg) + ' %' : ''}</i><i style="flex:${k.neu};background:var(--c-gris)">${k.neu >= 8 ? Math.round(k.neu) + ' %' : ''}</i><i style="flex:${k.pos};background:var(--c-mantener)">${k.pos >= 8 ? Math.round(k.pos) + ' %' : ''}</i></div>
        <div class="leyenda"><span><i style="background:var(--c-mejorar)"></i>Negativo ${Math.round(k.neg)} %</span><span><i style="background:var(--c-gris)"></i>Neutro o mixto ${Math.round(k.neu)} %</span><span><i style="background:var(--c-mantener)"></i>Positivo ${Math.round(k.pos)} %</span></div>
        <p class="ayuda">Se cuentan palabras positivas y negativas de un diccionario, teniendo en cuenta el «no». El tono ${k.acuerdo > 0.3 ? `<strong>cuadra bien</strong> con ${o} (r = ${f2(k.acuerdo)})` : k.acuerdo > 0.1 ? `cuadra a medias con ${o} (r = ${f2(k.acuerdo)})` : `casi no cuadra con ${o} (r = ${f2(k.acuerdo)}): tómalo con cautela`}.</p></article>
        <article class="tarjeta"><h3>Comentarios más críticos</h3>${k.ejemplos.map(x => `<blockquote class="cita">${esc(x.t.length > 220 ? x.t.slice(0, 220) + '…' : x.t)}<small>${o}: ${f2(x.y, 0)}</small></blockquote>`).join('')}</article></div>`;
      if (k.temas.length) {
        const mx = Math.max(...k.temas.map(x => x.pct));
        html += `<article class="tarjeta"><h3>De qué hablan</h3><p class="ayuda">Temas detectados por palabras clave. La diferencia compara ${o} cuando se habla del tema con cuando no.</p>
          <div class="tabla"><table><thead><tr><th>Tema</th><th>Lo mencionan</th><th>En tono negativo</th><th>${o} si se menciona</th><th>Diferencia</th></tr></thead><tbody>
          ${k.temas.map(x => `<tr><td>${x.icono} ${esc(x.nombre)}</td><td><span class="minibarra" style="width:${x.pct / mx * 90}px"></span>${Math.round(x.pct)} %</td><td>${Math.round(x.neg)} %</td><td>${f2(x.media)}</td><td class="dif ${x.dif < -0.05 ? 'baja' : x.dif > 0.05 ? 'sube' : ''}">${x.dif > 0 ? '+' : ''}${f2(x.dif)}</td></tr>`).join('')}</tbody></table></div>
          ${(() => { const peor = [...k.temas].sort((a, b2) => a.dif - b2.dif)[0]; return peor && peor.dif < -0.1 ? `<p style="margin:12px 0 0">El tema que más baja ${o} es <strong>${esc(peor.nombre.toLowerCase())}</strong>: cuando sale, ${o} es ${f2(-peor.dif)} puntos más baja.</p>` : ''; })()}</article>`;
      }
    }
    if (t) {
      const lista = (ws, titulo, clase, mal) => `<article class="tarjeta"><h3 class="${clase}">${titulo}</h3>${ws.length ? `<ul class="palabras${mal ? ' mal' : ''}">${ws.map(w => `<li><span>${esc(w.palabra)}</span><i style="--p:${Math.min(100, w.pct)}%"></i><small>${Math.round(w.pct)} %</small></li>`).join('')}</ul>` : '<p class="vacio">No hay palabras que destaquen.</p>'}</article>`;
      html += `<div class="dos">${lista(t.bajo, `Palabras con ${o} baja`, 't-mejorar', true)}${lista(t.alto, `Palabras con ${o} alta`, 't-mantener')}</div>`;
    }
    c.innerHTML = html || '<p class="vacio">No hay comentarios suficientes.</p>';
  }

  // ---------- Calidad y fiabilidad ----------
  function pintarFiabilidad(obj) {
    const q = extra.calidad, fi = extra.fiab, pa = extra.parecidos, o = esc(obj.toLowerCase());
    const col = q.puntos >= 85 ? 'var(--c-vigilar)' : q.puntos >= 70 ? 'var(--c-mantener)' : q.puntos >= 50 ? 'var(--oro2)' : 'var(--c-mejorar)';
    const rango = r.escala.max - r.escala.min, margenes = [0.02, 0.05, 0.1].map(x => x * rango);
    const colorR = v => { const a = Math.min(1, Math.abs(v)) * 0.6; return v >= 0 ? `rgba(37,125,224,${a})` : `rgba(244,114,48,${a})`; };
    cuerpo('fiabilidad').innerHTML = `<div class="dos">
      <article class="tarjeta"><h3>Calidad de los datos</h3>
        <div class="nota-calidad"><div class="anillo" style="--v:${q.puntos};--col:${col}"><b>${q.puntos}</b></div><div><b style="font-size:18px">${q.nota}</b><p class="ayuda" style="margin:2px 0 0">Nota de 0 a 100 según filas completas, duplicados, valores raros y tamaño.</p></div></div>
        <div class="cifras-mini"><div><b>${q.usadas} de ${q.total}</b><span>filas completas</span></div><div><b>${q.dup}</b><span>filas repetidas</span></div><div><b>${q.atipicos.reduce((s, a) => s + a.n, 0)}</b><span>valores atípicos</span></div></div>
        ${q.vacios.length ? `<p class="ayuda" style="margin:0">Columnas con huecos: ${q.vacios.slice(0, 4).map(v => `${B(v.nombre)} (${Math.round(v.pct)} %)`).join(', ')}.</p>` : '<p class="ayuda" style="margin:0">No hay columnas con huecos.</p>'}
        ${q.atipicos.length ? `<p class="ayuda" style="margin:6px 0 0">Atípicos (regla del rango intercuartílico): ${q.atipicos.slice(0, 4).map(a => `${B(a.nombre)} (${a.n})`).join(', ')}.</p>` : ''}</article>
      <article class="tarjeta"><h3>Margen de error</h3>
        <p>Media de ${esc(obj).toLowerCase()}: <strong>${f2(r.my)}</strong>. Con un 95 % de confianza, la media real está entre <strong>${f2(fi.ic[0])}</strong> y <strong>${f2(fi.ic[1])}</strong> (± ${f2(fi.margen)}).</p>
        ${fi.margenSatis !== undefined ? `<p>El porcentaje de ${r.satis.nombres[0].split(' ')[0].toLowerCase()} (${Math.round(r.satis.alto)} %) tiene un margen de ± ${f2(fi.margenSatis, 1)} puntos.</p>` : ''}
        <h3 style="font-size:17px;margin-top:14px">¿Cuántas respuestas hacen falta?</h3>
        <div class="tabla"><table><thead><tr><th>Margen deseado</th><th>Respuestas</th><th>Tienes</th></tr></thead><tbody>${margenes.map(e => { const n = Extras.muestra(r.sy, e); return `<tr><td>± ${f2(e)}</td><td>${n.toLocaleString('es-ES')}</td><td>${r.n >= n ? '<span class="chip-p si">Suficiente</span>' : `<span class="chip-p no">Faltan ${(n - r.n).toLocaleString('es-ES')}</span>`}</td></tr>`; }).join('')}</tbody></table></div></article></div>
      <article class="tarjeta"><h3>Factores que se parecen</h3><p class="ayuda">Correlación entre factores. Si dos se parecen mucho (más de 0,8) o el VIF pasa de 5, el modelo no sabe bien a cuál darle el mérito.</p>
        <div class="tabla"><table class="calor"><thead><tr><th></th>${pa.nombres.map(n => `<th title="${B(n)}">${B(n).slice(0, 10)}</th>`).join('')}<th>VIF</th></tr></thead><tbody>
        ${pa.nombres.map((n, i) => `<tr><td>${B(n)}</td>${pa.R[i].map((v, j) => `<td style="background:${i === j ? 'var(--panel2)' : colorR(v)}">${i === j ? '—' : f2(v)}</td>`).join('')}<td><span class="chip-p ${pa.vif[i] > 5 ? 'no' : 'si'}">${f2(pa.vif[i], 1)}</span></td></tr>`).join('')}</tbody></table></div>
        <p class="ayuda" style="margin:10px 0 0">${pa.vif.some(v => v > 5) ? '⚠ Hay factores que repiten información: conviene quitar alguno en los ajustes.' : '✓ Ningún factor repite la información de otro: los pesos son fiables.'}</p></article>
      <article class="tarjeta"><h3>Ajuste del modelo</h3><p style="margin:0">${r.reg ? `Los factores explican el <strong>${Math.round(r.reg.r2 * 100)} %</strong> de ${o} (R² ajustado = ${f2(r.reg.r2aj)}). El contraste F tiene p ${r.reg.pf < 0.001 ? '< 0,001' : '= ' + f2(r.reg.pf, 3)}: ${r.reg.pf < 0.05 ? 'el modelo en conjunto es significativo.' : 'el modelo en conjunto no es significativo.'} ${r.reg.r2 < 0.2 ? 'Hay otras causas importantes que no están en los datos.' : r.reg.r2 < 0.5 ? 'Explica una parte importante, pero no todo.' : 'Es un ajuste alto: las conclusiones tienen una base sólida.'}` : 'No se ha podido ajustar la regresión múltiple.'}</p></article>`;
  }

  // ---------- Explorar los datos ----------
  function pintarExplorar() {
    const datos = filasFiltradas(), cols = columnas.filter(cc => cc.tipo !== 'vacia').map(cc => cc.nombre);
    let busca = '', orden = null, sube = true, pag = 0;
    const POR = 25, c = cuerpo('explorar');
    c.innerHTML = `<article class="tarjeta"><div class="explorar-barra"><input type="search" placeholder="Buscar en todas las columnas…" data-busca aria-label="Buscar"><button type="button" class="boton boton-suave peq" data-bajar>${icono('descargar')} Descargar estas filas</button></div>
      <div class="tabla"><table data-tabla-datos></table></div><div class="paginas"><span data-cuenta></span><span class="botones"><button type="button" class="boton boton-suave peq" data-ant>← Anterior</button><button type="button" class="boton boton-suave peq" data-sig>Siguiente →</button></span></div></article>`;
    const lista = () => {
      let l = busca ? datos.filter(f => cols.some(k => String(f[k]).toLowerCase().includes(busca))) : datos;
      if (orden) l = [...l].sort((a, b2) => { const x = Datos.numero(a[orden]), y = Datos.numero(b2[orden]); const v = x !== null && y !== null ? x - y : String(a[orden]).localeCompare(String(b2[orden]), 'es'); return sube ? v : -v; });
      return l;
    };
    const pintar = () => {
      const l = lista(), n = Math.max(1, Math.ceil(l.length / POR)); pag = Math.min(pag, n - 1);
      $('[data-tabla-datos]', c).innerHTML = `<thead><tr>${cols.map(k => `<th class="ordenable" data-col="${esc(k)}">${B(k)}${orden === k ? (sube ? ' ↑' : ' ↓') : ''}</th>`).join('')}</tr></thead><tbody>` +
        l.slice(pag * POR, pag * POR + POR).map(f => `<tr>${cols.map(k => `<td class="${String(f[k]).length > 40 ? 'texto-largo' : ''}" title="${String(f[k]).length > 40 ? esc(f[k]) : ''}">${esc(f[k])}</td>`).join('')}</tr>`).join('') + '</tbody>';
      $('[data-cuenta]', c).textContent = `${l.length} filas · página ${pag + 1} de ${n}`;
      $('[data-ant]', c).disabled = pag === 0; $('[data-sig]', c).disabled = pag >= n - 1;
      $$('th[data-col]', c).forEach(th => th.addEventListener('click', () => { if (orden === th.dataset.col) sube = !sube; else { orden = th.dataset.col; sube = true; } pintar(); }));
    };
    $('[data-busca]', c).addEventListener('input', e => { busca = e.target.value.toLowerCase().trim(); pag = 0; pintar(); });
    $('[data-ant]', c).addEventListener('click', () => { pag--; pintar(); });
    $('[data-sig]', c).addEventListener('click', () => { pag++; pintar(); });
    $('[data-bajar]', c).addEventListener('click', () => {
      const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      bajar([cols.map(q).join(';'), ...lista().map(f => cols.map(k => q(f[k])).join(';'))].join('\n'), 'brujula-datos.csv');
    });
    pintar();
  }

  // ---------- Método ----------
  function pintarMetodo() {
    cuerpo('metodo').innerHTML = `<article class="tarjeta metodo"><ol>
      <li><strong>Correlación de Pearson (r)</strong> entre cada factor y el objetivo: va de −1 a 1 e indica si suben juntos.</li>
      <li><strong>Regresión lineal múltiple</strong> por mínimos cuadrados con todos los factores a la vez: el coeficiente <em>b</em> dice cuánto cambia el objetivo cuando el factor sube una unidad y los demás no cambian. El p-valor sale de la t de Student; con p &lt; 0,05 el efecto es significativo. R² es la parte del objetivo que explican los factores.</li>
      <li><strong>Coeficiente tipificado β</strong> = b · desviación del factor / desviación del objetivo. Sirve para comparar factores con escalas distintas.</li>
      <li><strong>Matriz de prioridades</strong> (análisis importancia-desempeño): el peso es β y el nivel es la media del factor en su escala (0 % el valor más bajo de los datos, 100 % el más alto). Los cortes son la media de los pesos positivos y la media de los niveles.</li>
      <li><strong>Ganancia</strong> = b · media de lo que le falta a cada caso para llegar a la media del factor.</li>
      <li><strong>Plan general</strong>: la salud es la media del objetivo en su escala. La mejora posible suma las ganancias de los factores que influyen.</li>
      <li><strong>Satisfechos y críticos</strong>: en escala de 1 a 5, satisfechos 4-5 y críticos 1-2. En escala de 0 a 10 se calcula el NPS: promotores 9-10 menos detractores 0-6.</li>
      <li><strong>Simulador</strong>: objetivo previsto = media actual + Σ b · (nueva media del factor − media actual).</li>
      <li><strong>Calculadora de metas</strong>: reparte la subida necesaria entre los factores con efecto positivo, por orden de prioridad, con un tope de la mitad de lo que le falta a cada factor hasta su mejor valor.</li>
      <li><strong>Ideas de marketing</strong>: cada factor se asocia a un tema (comida, precio, envío…) por palabras clave, y cada tema tiene acciones e indicadores propuestos. Los mensajes usan los porcentajes reales de los datos.</li>
      <li><strong>Tipos de clientes</strong>: k-medias sobre los factores tipificados, probando de 2 a 4 grupos y eligiendo el número con mejor silueta.</li>
      <li><strong>Grupos</strong>: ANOVA de un factor. El mapa colorea la media de cada factor en cada grupo según lo lejos que está de la media general. La comparación cara a cara usa la t de Welch y la d de Cohen para el tamaño de la diferencia.</li>
      <li><strong>Evolución</strong>: media del objetivo por mes y recta de tendencia por mínimos cuadrados.</li>
      <li><strong>Comentarios</strong>: palabras que aparecen mucho más por debajo que por encima de la mediana del objetivo; temas por palabras clave; tono con un diccionario de palabras positivas y negativas que tiene en cuenta la negación.</li>
      <li><strong>Calidad y fiabilidad</strong>: intervalo de confianza del 95 % con la t de Student, tamaño de muestra n = (1,96 · s / margen)², atípicos con la regla de 1,5 veces el rango intercuartílico y VIF a partir de la inversa de la matriz de correlaciones.</li>
      <li><strong>Vídeos para redes</strong>: el vídeo se dibuja fotograma a fotograma en un lienzo (canvas) y se graba con MediaRecorder. Cada red tiene su formato y sus zonas ocupadas por los botones. Con una canción propia se detecta el ritmo (energía de los golpes y autocorrelación entre 70 y 180 pulsaciones por minuto) y cada escena dura un compás.</li>
      <li><strong>Bot de reseñas</strong>: cada reseña se divide en frases; en cada frase se cuentan palabras positivas y negativas (teniendo en cuenta el «no») y se buscan los temas. Con eso se decide el tono, qué temas gustan y cuáles se critican. Las palabras de riesgo (intoxicación, robo, chinches…) la marcan como urgente. La respuesta se escribe con plantillas en español o en inglés.</li>
      <li><strong>QR</strong>: el código se genera en el navegador siguiendo la norma ISO/IEC 18004 (modo byte, corrección de errores M, Reed-Solomon y la máscara con menos penalización).</li>
      <li><strong>Wrapped del cliente</strong>: el enlace lleva el nombre, el eslogan y los colores de la marca. El vídeo se crea en el móvil del cliente y sus respuestas no se envían a ningún sitio.</li>
      <li><strong>Merchandising</strong>: las ideas salen del punto fuerte de los datos (el factor con más clientes en la parte alta de la escala), del grupo que mejor lo pasa y del tipo de negocio.</li>
      <li><strong>Música</strong>: los estilos se componen con osciladores y ruido filtrado de Web Audio (acordes, bajo, percusión y arpegios), así que no tienen derechos de autor. También se puede subir una canción propia.</li>
      <li><strong>Asistente</strong>: responde con reglas de palabras clave usando los resultados del análisis. El dictado y la lectura en voz alta usan las funciones de voz del propio navegador.</li>
    </ol><p>Una relación estadística no demuestra que un factor sea la causa. Las conclusiones indican por dónde empezar, y conviene comprobarlas con más datos.</p></article>`;
  }

  // ---------- Exportar ----------
  function bajar(texto, nombre) {
    const blob = new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exportar() {
    if (!r) return;
    const q = v => `"${String(v).replace(/"/g, '""')}"`, n = v => String(Math.round(v * 10000) / 10000).replace('.', ',');
    bajar([['factor', 'media', 'r', 'b', 'beta', 'p_valor', 'ganancia', 'prioridad'].join(';'),
      ...r.factores.map(f => [q(f.nombre), n(f.media), n(f.r), n(f.b), n(f.beta), n(f.p), n(f.ganancia), q(f.grupo)].join(';')),
      '', 'plan;' + q(r.plan.veredicto), `salud;${r.plan.salud}`, `media_actual;${n(r.my)}`, `media_con_plan;${n(r.plan.nuevo)}`,
      ...r.plan.pasos.map(p => `${q(p.cuando)};${q(p.que)}`), '', 'ideas de marketing', ...extra.acciones.map(a => `${q(a.tipo)};${q(a.titulo)};${q(a.lista.join(' / '))}`)].join('\n'), 'brujula-resultados.csv');
  }

  // ---------- Menú en el móvil ----------
  function cerrarMenu() { $('[data-lateral]').classList.remove('abierta'); $('[data-velo]').classList.remove('ver'); }
  $('[data-menu]').addEventListener('click', () => { $('[data-lateral]').classList.add('abierta'); $('[data-velo]').classList.add('ver'); });
  $('[data-velo]').addEventListener('click', cerrarMenu);

  // ---------- Tema claro u oscuro ----------
  function ponerTema(t) {
    if (t === 'oscuro') document.documentElement.dataset.tema = 'oscuro'; else delete document.documentElement.dataset.tema;
    $('[data-tema] span').innerHTML = icono(t === 'oscuro' ? 'sol' : 'luna');
    try { localStorage.setItem('brujula-tema', t); } catch (e) {}
  }
  // ---------- Música de fondo de la web ----------
  function ponerBotonMusica() { $$('[data-musica-web]').forEach(bt => { const on = !!musicaOn; bt.innerHTML = icono(on ? 'nota' : 'notaNo'); bt.setAttribute('aria-pressed', on); bt.title = on ? 'Quitar la música de fondo' : 'Poner música de fondo'; bt.classList.toggle('sonando', on); }); }
  let musicaOn = false;
  $$('[data-musica-web]').forEach(bt => bt.addEventListener('click', () => { musicaOn = Musica.fondoWeb(!musicaOn); if (musicaOn) Musica.parar(); ponerBotonMusica(); avisar(musicaOn ? '🎵 Música de fondo puesta' : 'Música de fondo quitada'); }));
  document.addEventListener('brujula:musica-web', () => { musicaOn = false; ponerBotonMusica(); });
  ponerBotonMusica();
  $('[data-tema]').addEventListener('click', () => ponerTema(document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'));

  // ---------- Impresión: se muestran y dibujan todas las secciones ----------
  window.addEventListener('beforeprint', () => { $$('.vista').forEach(v => v.classList.add('activa')); Object.values(dibujos).forEach(d => d()); });
  window.addEventListener('afterprint', () => ir(actual, true));

  // ---------- Eventos ----------
  ponerIconos();
  ponerTema(document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro');
  $('#archivo').addEventListener('change', e => { if (e.target.files[0]) cargarArchivo(e.target.files[0]); e.target.value = ''; });
  const zona = $('[data-subida]');
  ['dragenter', 'dragover'].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.add('encima'); }));
  ['dragleave', 'drop'].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.remove('encima'); }));
  zona.addEventListener('drop', e => e.dataTransfer.files[0] && cargarArchivo(e.dataTransfer.files[0]));
  // También se puede soltar un archivo nuevo encima de la aplicación
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => { e.preventDefault(); if (!$('[data-app]').hidden && e.dataTransfer.files[0]) cargarArchivo(e.dataTransfer.files[0]); });
  $$('[data-ejemplo]').forEach(bt => bt.addEventListener('click', () => cargarEjemplo(bt.dataset.ejemplo)));
  $('[data-cambiar]').addEventListener('click', () => { $('[data-app]').hidden = true; $('[data-bienvenida]').hidden = false; r = null; window.BRUJULA = null; history.replaceState(null, '', location.pathname); });
  $('[data-nav]').addEventListener('click', e => { const a = e.target.closest('[data-ir]'); if (a) { e.preventDefault(); ir(a.dataset.ir); } });
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]:not([data-ir])'); if (a && !$('[data-app]').hidden) { e.preventDefault(); ir(a.getAttribute('href').slice(1)); } });
  window.addEventListener('popstate', () => { if (!$('[data-app]').hidden) ir(location.hash.slice(1) || 'resumen', true); });
  $('[data-filtro]').addEventListener('change', e => { filtro = e.target.value; $('[data-caja-filtro]').classList.toggle('activo', !!filtro); analizar(); });
  $('[data-copiar]').addEventListener('click', () => r && copiar(textoCopiar(), 'Resumen copiado'));
  $('[data-imprimir]').addEventListener('click', () => window.print());
  $('[data-exportar]').addEventListener('click', exportar);
  window.addEventListener('scroll', () => $('.barra').classList.toggle('con-sombra', window.scrollY > 4), { passive: true });
  window.addEventListener('resize', () => { clearTimeout(window._rt); window._rt = setTimeout(() => dibujos[actual] && dibujos[actual](), 200); });

  // Para el asistente: ir a una sección
  // ---------- App instalable (PWA) ----------
  let instalar = null;
  const verInstalar = v => $$('[data-instalar]').forEach(b => { b.hidden = !v; });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; verInstalar(true); });
  window.addEventListener('appinstalled', () => { instalar = null; verInstalar(false); avisar('¡App instalada! Ya la tienes con su icono'); });
  const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent), instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (esIOS && !instalada) verInstalar(true);
  $$('[data-instalar]').forEach(b => b.addEventListener('click', async () => {
    if (instalar) { instalar.prompt(); const r_ = await instalar.userChoice; if (r_.outcome === 'accepted') verInstalar(false); instalar = null; }
    else avisar(esIOS ? 'En el iPhone: pulsa Compartir y luego «Añadir a pantalla de inicio»' : 'Abre el menú del navegador y elige «Instalar app»');
  }));
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

  window.Brujula = { ir, vistas: VISTAS.map(v => ({ id: v.id, titulo: v.titulo })) };
})();
