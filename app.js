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
    const cfg = { objetivo: $('[data-objetivo]').value, factores: marcadas('[data-factores]'), segmentos: marcadas('[data-segmentos]'), textos: marcadas('[data-textos]') };
    if (!cfg.factores.length) return estado('Marca al menos un factor.', true);
    const r = Analisis.ejecutar(filas, cfg);
    if (r.error) return estado(r.error, true);
    estado('');
    pintar(r);
  }

  function pintar(r) {
    const obj = Datos.bonito(r.objetivo);
    $('[data-resultados]').hidden = false;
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
    $('[data-resultados]').scrollIntoView({ behavior: 'smooth' });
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
})();
