// Interfaz: cargar el archivo, elegir columnas, analizar y mostrar el informe.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const f2 = Analisis.f2;
  let filas = [], columnas = [], nombreArchivo = '';

  const estado = (t, error) => { const e = $('[data-estado]'); e.textContent = t || ''; e.classList.toggle('error', !!error); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Carga ----------
  async function cargarArchivo(f) {
    try {
      estado(`Leyendo ${f.name}…`);
      nombreArchivo = f.name;
      filas = /\.xlsx?$/i.test(f.name) ? await Datos.leerExcel(await f.arrayBuffer()) : Datos.leerCSV(await f.text());
      preparar();
    } catch (e) { estado(e.message || 'No se ha podido leer el archivo.', true); }
  }
  async function cargarEjemplo(url) {
    try {
      estado('Cargando el ejemplo…');
      nombreArchivo = url.split('/').pop();
      filas = Datos.leerCSV(await (await fetch(url)).text());
      preparar();
    } catch (e) { estado('No se ha podido cargar el ejemplo.', true); }
  }

  const ETIQ = { numerica: 'número', categoria: 'grupos', texto: 'texto', id: 'identificador', fecha: 'fecha', vacia: 'sin datos', otra: 'no se usa' };

  function preparar() {
    if (!filas.length) return estado('El archivo no tiene filas de datos.', true);
    columnas = Datos.detectar(filas);
    const num = columnas.filter(c => c.tipo === 'numerica');
    if (num.length < 2) return estado('Hacen falta al menos dos columnas numéricas: el objetivo y un factor.', true);
    estado('');
    $('[data-resumen]').innerHTML = `<strong>${esc(nombreArchivo)}</strong>: ${filas.length} filas y ${columnas.length} columnas. Se ha detectado el tipo de cada columna; puedes cambiar lo que se analiza.`;
    $('[data-columnas]').innerHTML = columnas.map(c => `<span class="chip t-${c.tipo}" title="${c.unicos} valores distintos${c.faltan ? `, ${c.faltan} vacíos` : ''}">${esc(Datos.bonito(c.nombre))} <small>${ETIQ[c.tipo]}</small></span>`).join('');
    const sugerido = (num.find(c => Datos.PISTAS_OBJETIVO.test(c.nombre)) || num[num.length - 1]).nombre;
    $('[data-objetivo]').innerHTML = num.map(c => `<option value="${esc(c.nombre)}"${c.nombre === sugerido ? ' selected' : ''}>${esc(Datos.bonito(c.nombre))}</option>`).join('');
    casillas('[data-segmentos]', columnas.filter(c => c.tipo === 'categoria'), true);
    casillas('[data-textos]', columnas.filter(c => c.tipo === 'texto'), true);
    $('[data-caja-textos]').hidden = !columnas.some(c => c.tipo === 'texto');
    const fechas = columnas.filter(c => c.tipo === 'fecha');
    $('[data-fecha]').innerHTML = '<option value="">Ninguna</option>' + fechas.map((c, i) => `<option value="${esc(c.nombre)}"${i === 0 ? ' selected' : ''}>${esc(Datos.bonito(c.nombre))}</option>`).join('');
    $('[data-caja-fecha]').hidden = !fechas.length;
    ponerFactores();
    $('[data-config]').hidden = false; $('[data-resultados]').hidden = true;
    $('[data-config]').scrollIntoView({ behavior: 'smooth' });
  }

  function casillas(sel, cols, marcadas) {
    $(sel).innerHTML = cols.length ? cols.map(c => `<label><input type="checkbox" value="${esc(c.nombre)}"${marcadas ? ' checked' : ''}> ${esc(Datos.bonito(c.nombre))}</label>`).join('') : '<em>Ninguna</em>';
  }
  function ponerFactores() {
    const obj = $('[data-objetivo]').value;
    casillas('[data-factores]', columnas.filter(c => c.tipo === 'numerica' && c.nombre !== obj), true);
  }
  const marcadas = sel => [...document.querySelectorAll(`${sel} input:checked`)].map(i => i.value);

  // ---------- Análisis e informe ----------
  function analizar() {
    const cfg = { objetivo: $('[data-objetivo]').value, factores: marcadas('[data-factores]'), segmentos: marcadas('[data-segmentos]'), textos: marcadas('[data-textos]'), fecha: $('[data-fecha]').value };
    if (!cfg.factores.length) return estado('Marca al menos un factor.', true);
    const r = Analisis.ejecutar(filas, cfg);
    if (r.error) return estado(r.error, true);
    estado('');
    pintar(r);
  }

  function pintar(r) {
    const obj = Datos.bonito(r.objetivo);
    ultimo = r;
    window.BRUJULA = { r };
    window.dispatchEvent(new Event('brujula:analisis'));
    $('[data-resultados]').hidden = false;
    pintarPlan(r, obj);
    pintarSatis(r);
    pintarSimulador(r, obj);
    pintarTipos(r, obj);
    pintarMapa(r, obj);
    $('[data-conclusiones]').innerHTML = r.conclusiones.map(c => `<li class="c-${c.tipo}">${c.texto}</li>`).join('');
    $('[data-avisos]').innerHTML = r.avisos.map(a => `<p>⚠ ${esc(a)}</p>`).join('');
    const sig = r.factores.filter(f => f.sig).length;
    $('[data-cifras]').innerHTML = [
      [r.n, `filas analizadas${r.total > r.n ? ` de ${r.total}` : ''}`],
      [f2(r.my), `${obj.toLowerCase()} de media (desviación ${f2(r.sy)})`],
      [r.reg ? `${Math.round(r.reg.r2 * 100)} %` : '—', 'del objetivo explicado por los factores (R²)'],
      [`${sig} de ${r.factores.length}`, 'factores con efecto significativo']
    ].map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('');

    const porGanancia = [...r.factores].sort((a, b) => b.ganancia - a.ganancia);
    const porPeso = [...r.factores].sort((a, b) => b.beta - a.beta);
    const dibujar = () => {
      Graf.matriz($('[data-g-matriz]'), r.factores, r.cortes, `Matriz de prioridades de ${obj}`);
      Graf.barras($('[data-g-ganancia]'), porGanancia.map(f => ({ etiqueta: Datos.bonito(f.nombre), valor: f.ganancia, color: Graf.COLOR[f.grupo],
        tip: `<b>${Datos.bonito(f.nombre)}</b><br>+${f2(f.ganancia)} puntos de ${obj.toLowerCase()}<br>${f.grupo}` })), { titulo: 'Ganancia por factor', formato: v => '+' + f2(v) });
      Graf.barras($('[data-g-peso]'), porPeso.map(f => ({ etiqueta: Datos.bonito(f.nombre), valor: f.beta, apagada: !f.sig,
        color: f.beta >= 0 ? 'var(--c-mantener)' : 'var(--c-mejorar)',
        tip: `<b>${Datos.bonito(f.nombre)}</b><br>β = ${f2(f.beta)} · b = ${f2(f.b, 3)}<br>p-valor = ${f.p < 0.001 ? '< 0,001' : f2(f.p, 3)}` })), { titulo: 'Peso de cada factor' });
      Graf.histograma($('[data-g-hist]'), r.y, `Distribución de ${obj}`);
      const segs = r.segmentos.slice(0, 2);
      $('[data-caja-seg]').hidden = !segs.length;
      $('[data-g-seg]').innerHTML = segs.map((s, i) => `<h3>${esc(Datos.bonito(s.nombre))} <small>${s.p < 0.05 ? `diferencias significativas (p = ${s.p < 0.001 ? '< 0,001' : f2(s.p, 3)})` : `sin diferencias significativas (p = ${f2(s.p, 3)})`}</small></h3><div class="grafico" data-seg="${i}"></div>`).join('');
      if (r.evol) Graf.linea($('[data-g-evol]'), r.evol.meses, r.evol.pendiente, `Evolución de ${obj}`);
      segs.forEach((s, i) => Graf.barras(document.querySelector(`[data-seg="${i}"]`), s.lista.slice(0, 8).map(g => ({ etiqueta: `${g.grupo} (${g.n})`, valor: g.media, apagada: s.p >= 0.05,
        tip: `<b>${esc(g.grupo)}</b><br>Media: ${f2(g.media)}<br>${g.n} casos` })), { titulo: `Media de ${obj} por ${s.nombre}` }));
    };
    dibujar();
    window.onresize = () => { clearTimeout(window._rt); window._rt = setTimeout(dibujar, 200); };

    $('[data-tabla]').innerHTML = `<thead><tr><th>Factor</th><th>Media</th><th>r</th><th>b</th><th>β</th><th>p-valor</th><th>Ganancia</th><th>Prioridad</th></tr></thead><tbody>` +
      porGanancia.map(f => `<tr><td>${esc(Datos.bonito(f.nombre))}</td><td>${f2(f.media)}</td><td>${f2(f.r)}</td><td>${f2(f.b, 3)}</td><td>${f2(f.beta)}</td><td class="${f.sig ? 'si' : ''}">${f.p < 0.001 ? '< 0,001' : f2(f.p, 3)}</td><td>+${f2(f.ganancia)}</td><td><span class="grupo" style="--c:${Graf.COLOR[f.grupo]}">${f.grupo}</span></td></tr>`).join('') + '</tbody>';
    $('[data-modelo]').textContent = r.reg ? `Regresión múltiple con ${r.n} casos: R² = ${f2(r.reg.r2)}, R² ajustado = ${f2(r.reg.r2aj)}, error típico = ${f2(r.reg.sigma)}, contraste F con p ${r.reg.pf < 0.001 ? '< 0,001' : '= ' + f2(r.reg.pf, 3)}.` : 'No se ha podido ajustar la regresión múltiple; los valores son de regresiones simples.';

    const t = r.textos[0];
    $('[data-caja-pal]').hidden = !t;
    if (t) {
      const lista = (ws, titulo, clase) => `<div><h3 class="${clase}">${titulo}</h3>${ws.length ? `<ul class="palabras">${ws.map(w => `<li><span>${esc(w.palabra)}</span><i style="--p:${Math.min(100, w.pct)}%"></i><small>${Math.round(w.pct)} %</small></li>`).join('')}</ul>` : '<p class="ayuda">No hay palabras que destaquen.</p>'}</div>`;
      $('[data-palabras]').innerHTML = lista(t.bajo, `Más frecuentes con ${obj.toLowerCase()} baja`, 'c-mejorar-t') + lista(t.alto, `Más frecuentes con ${obj.toLowerCase()} alta`, 'c-mantener-t');
    }
    $('[data-caja-evol]').hidden = !r.evol;
    if (r.evol) $('[data-evol-ayuda]').innerHTML = `Media de ${esc(obj.toLowerCase())} cada mes. ` + (r.evol.p < 0.1
      ? `La tendencia es <strong>${r.evol.pendiente > 0 ? 'al alza' : 'a la baja'}</strong>: ${r.evol.pendiente > 0 ? 'sube' : 'baja'} unos ${f2(Math.abs(r.evol.pendiente))} puntos al mes (p = ${f2(r.evol.p, 3)}).`
      : `No hay una tendencia clara (p = ${f2(r.evol.p, 3)}): los cambios entre meses pueden ser casualidad.`) + ' La línea discontinua es la tendencia.';
    $('[data-resultados]').scrollIntoView({ behavior: 'smooth' });
  }

  // ---------- Plan de mejora general ----------
  function pintarPlan(r, obj) {
    const p = r.plan, esc_ = p.escala, col = p.salud >= 65 ? 'var(--c-mantener)' : p.salud >= 50 ? 'var(--oro)' : 'var(--c-mejorar)';
    const sube = p.nuevo - r.my;
    $('[data-plan]').innerHTML = `
      <div class="plan-arriba"><p class="antetitulo">Plan de mejora general</p><div class="botones"><button type="button" class="boton boton-claro" data-escuchar>🔊 Escuchar el plan</button><button type="button" class="boton boton-claro" data-preguntar>💬 Preguntar al asistente</button></div></div>
      <div class="plan-cabecera">
        <div class="salud" style="--v:${p.salud};--col:${col}"><div><b>${p.salud}</b><span>de 100</span></div></div>
        <div><h2 class="plan-veredicto">${p.veredicto}</h2>
          <p>${esc(obj)} medio: <strong>${f2(r.my)}</strong> en una escala de ${f2(esc_.min, 0)} a ${f2(esc_.max, 0)}.</p>
          ${sube > 0.005 ? `<p class="plan-meta">Si se aplica el plan: <strong>${f2(r.my)}</strong> <span>→</span> <strong>${f2(p.nuevo)}</strong> <em>(+${f2(sube)})</em></p>` : ''}</div>
      </div>
      <div class="dos plan-listas">
        <div><h3 class="c-mejorar-t">Qué está fallando</h3>${p.falla.length ? `<ul>${p.falla.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="ayuda">No hay ningún factor flojo que pese mucho.</p>'}</div>
        <div><h3 class="c-mantener-t">Qué funciona bien</h3>${p.bien.length ? `<ul>${p.bien.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="ayuda">No hay factores que pesen mucho y estén en buen nivel.</p>'}</div>
      </div>
      <h3>Qué hacer, paso a paso</h3>
      <ol class="pasos">${p.pasos.map(x => `<li><span>${esc(x.cuando)}</span>${esc(x.que)}</li>`).join('')}</ol>`;
    const leer = $('[data-escuchar]');
    if (!('speechSynthesis' in window)) leer.hidden = true;
    leer.addEventListener('click', () => {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); leer.textContent = '🔊 Escuchar el plan'; return; }
      const texto = `${p.veredicto}. La salud es de ${p.salud} sobre 100. ` + (sube > 0.005 ? `Si se aplica el plan, ${obj.toLowerCase()} pasaría de ${f2(r.my)} a ${f2(p.nuevo)}. ` : '') +
        (p.falla.length ? `Qué está fallando: ${p.falla.join(' ')} ` : '') + (p.bien.length ? `Qué funciona bien: ${p.bien.join(' ')} ` : '') +
        `Qué hacer: ${p.pasos.map(x => `${x.cuando}: ${x.que}`).join(' ')}`;
      const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-ES'; u.rate = 1.05;
      u.onend = () => { leer.textContent = '🔊 Escuchar el plan'; };
      speechSynthesis.cancel(); speechSynthesis.speak(u); leer.textContent = '⏹ Parar';
    });
    $('[data-preguntar]').addEventListener('click', () => window.Asistente && window.Asistente.abrir(true));
  }

  function pintarSatis(r) {
    const s = r.satis; $('[data-caja-satis]').hidden = !s;
    if (!s) return;
    const tramo = (v, c, t) => v > 0 ? `<i style="flex:${v};background:${c}" title="${t}: ${Math.round(v)} %">${v >= 8 ? Math.round(v) + ' %' : ''}</i>` : '';
    $('[data-satis]').innerHTML = `<div class="apilada">${tramo(s.bajo, 'var(--c-mejorar)', s.nombres[2])}${tramo(s.medio, 'var(--c-gris)', s.nombres[1])}${tramo(s.alto, 'var(--c-mantener)', s.nombres[0])}</div>
      <div class="leyenda"><span><i style="background:var(--c-mejorar)"></i>${s.nombres[2]}: ${Math.round(s.bajo)} %</span><span><i style="background:var(--c-gris)"></i>${s.nombres[1]}: ${Math.round(s.medio)} %</span><span><i style="background:var(--c-mantener)"></i>${s.nombres[0]}: ${Math.round(s.alto)} %</span></div>
      <p class="ayuda">${s.nps ? `<strong>NPS = ${Math.round(s.indice)}</strong> (promotores menos detractores, de −100 a 100). ${s.indice >= 30 ? 'Es un buen resultado.' : s.indice >= 0 ? 'Hay más promotores que detractores, pero con margen.' : 'Hay más detractores que promotores: es la primera alarma.'}`
        : `Por cada cliente crítico hay ${s.bajo ? f2(s.alto / s.bajo, 1) : 'muchos'} satisfechos. ${s.bajo >= 20 ? 'Uno de cada cinco o más es crítico: hay que responderles y arreglar lo que critican.' : ''}`}</p>`;
  }

  // ---------- Simulador ----------
  function pintarSimulador(r, obj) {
    const fs = r.factores.filter(f => f.b > 0).sort((a, b) => b.ganancia - a.ganancia);
    const nuevo = Object.fromEntries(fs.map(f => [f.nombre, f.media]));
    const paso = f => (f.max - f.min) / 100;
    $('[data-sim]').innerHTML = fs.map(f => `<label class="sim-fila"><span>${esc(Datos.bonito(f.nombre))}</span>
      <input type="range" min="${f.min}" max="${f.max}" step="${paso(f)}" value="${f.media}" data-sim-f="${esc(f.nombre)}" aria-label="Nueva media de ${esc(Datos.bonito(f.nombre))}">
      <output data-sim-o="${esc(f.nombre)}">${f2(f.media)}</output></label>`).join('') +
      `<button type="button" class="enlace oscuro" data-sim-reset>Volver a los valores actuales</button>`;
    const calcular = () => {
      const pred = Math.min(r.escala.max, Math.max(r.escala.min, r.my + fs.reduce((s, f) => s + f.b * (nuevo[f.nombre] - f.media), 0)));
      const d = pred - r.my;
      $('[data-sim-res]').innerHTML = `<span>${esc(obj)} previsto</span><b>${f2(pred)}</b><em class="${d > 0.005 ? 'sube' : d < -0.005 ? 'baja' : ''}">${d > 0.005 ? '+' : ''}${f2(d)} sobre la media actual (${f2(r.my)})</em>`;
    };
    document.querySelectorAll('[data-sim-f]').forEach(inp => inp.addEventListener('input', () => {
      nuevo[inp.dataset.simF] = Number(inp.value);
      document.querySelector(`[data-sim-o="${CSS.escape(inp.dataset.simF)}"]`).textContent = f2(Number(inp.value));
      calcular();
    }));
    $('[data-sim-reset]').addEventListener('click', () => pintarSimulador(r, obj));
    calcular();
  }

  // ---------- Tipos de clientes ----------
  function pintarTipos(r, obj) {
    const t = r.tipos; $('[data-caja-tipos]').hidden = !t;
    if (!t) return;
    const lista = ns => ns.map(n => Datos.bonito(n).toLowerCase()).join(' y ');
    $('[data-tipos-ayuda]').textContent = `Se han encontrado ${t.k} tipos de clientes según cómo valoran los factores (k-medias, silueta = ${f2(t.sil)}). ` +
      (t.claro ? `Su ${obj.toLowerCase()} es distinta, así que cada tipo necesita un mensaje distinto.` : `Su ${obj.toLowerCase()} es parecida: se diferencian en lo que valoran, no en el resultado.`);
    $('[data-tipos]').innerHTML = t.grupos.map(g => `<article><h3>${g.nombre}</h3><p class="tipo-cifras"><b>${Math.round(g.pct)} %</b> de los casos · ${esc(obj.toLowerCase())} media <b>${f2(g.media)}</b></p>
      ${g.destaca.length ? `<p>Valoran mejor: <strong>${esc(lista(g.destaca))}</strong>.</p>` : ''}${g.falla.length ? `<p>Fallan en: <strong>${esc(lista(g.falla))}</strong>.</p>` : ''}
      <ul class="perfil">${g.perfil.map(p => `<li><span>${esc(Datos.bonito(p.nombre))}</span><i><u style="${p.z >= 0 ? `left:50%;width:${Math.min(50, p.z * 25)}%;background:var(--c-mantener)` : `right:50%;width:${Math.min(50, -p.z * 25)}%;background:var(--c-mejorar)`}"></u></i></li>`).join('')}</ul></article>`).join('');
  }

  // ---------- Mapa de calor por grupos ----------
  function pintarMapa(r, obj) {
    const m = r.mapa; $('[data-caja-mapa]').hidden = !m;
    if (!m) return;
    $('[data-mapa-ayuda]').innerHTML = `Media de cada factor según <strong>${esc(Datos.bonito(m.segmento).toLowerCase())}</strong>. <span class="muestra bajo"></span> por debajo de la media general · <span class="muestra alto"></span> por encima. Sirve para saber qué arreglar en cada grupo.`;
    const color = z => { const a = Math.min(1, Math.abs(z) / 0.8) * 0.55; return z < 0 ? `rgba(244,114,48,${a})` : `rgba(37,125,224,${a})`; };
    $('[data-mapa]').innerHTML = `<thead><tr><th>Factor</th>${m.grupos.map(g => `<th>${esc(g)}</th>`).join('')}</tr></thead><tbody>` +
      m.filas.map(f => `<tr><td>${esc(Datos.bonito(f.nombre))}</td>${f.celdas.map(c => `<td style="background:${color(c.z)}" title="${f2(c.z)} desviaciones respecto a la media">${f2(c.media)}</td>`).join('')}</tr>`).join('') + '</tbody>';
  }

  // ---------- Exportar a CSV ----------
  let ultimo = null;
  function exportar() {
    if (!ultimo) return;
    const r = ultimo, q = v => `"${String(v).replace(/"/g, '""')}"`, n = v => String(Math.round(v * 10000) / 10000).replace('.', ',');
    const lineas = [['factor', 'media', 'r', 'b', 'beta', 'p_valor', 'ganancia', 'prioridad'].join(';'),
      ...r.factores.map(f => [q(f.nombre), n(f.media), n(f.r), n(f.b), n(f.beta), n(f.p), n(f.ganancia), q(f.grupo)].join(';')),
      '', 'plan;' + q(r.plan.veredicto), `salud;${r.plan.salud}`, `media_actual;${n(r.my)}`, `media_con_plan;${n(r.plan.nuevo)}`,
      ...r.plan.pasos.map(p => `${q(p.cuando)};${q(p.que)}`)];
    const blob = new Blob(['\uFEFF' + lineas.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'brujula-resultados.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Eventos ----------
  $('#archivo').addEventListener('change', e => e.target.files[0] && cargarArchivo(e.target.files[0]));
  const zona = $('[data-subida]');
  ['dragenter', 'dragover'].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.add('encima'); }));
  ['dragleave', 'drop'].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.remove('encima'); }));
  zona.addEventListener('drop', e => e.dataTransfer.files[0] && cargarArchivo(e.dataTransfer.files[0]));
  document.querySelectorAll('[data-ejemplo]').forEach(b => b.addEventListener('click', () => cargarEjemplo(b.dataset.ejemplo)));
  $('[data-objetivo]').addEventListener('change', ponerFactores);
  $('[data-analizar]').addEventListener('click', analizar);
  $('[data-imprimir]').addEventListener('click', () => window.print());
  $('[data-exportar]').addEventListener('click', exportar);
})();
