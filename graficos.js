// Gráficos en SVG hechos a mano: matriz de prioridades, barras horizontales e histograma.
// Cada marca tiene su recuadro informativo al pasar el ratón (o al tocarla en el móvil).
const Graf = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const COLOR = { 'Mejorar ya': 'var(--c-mejorar)', 'Mantener y comunicar': 'var(--c-mantener)', 'Vigilar': 'var(--c-vigilar)',
                  'Poca prioridad': 'var(--c-gris)', 'Efecto negativo': 'var(--c-negativo)' };
  const f2 = Analisis.f2;

  function el(tag, attrs = {}, padre) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (padre) padre.appendChild(e);
    return e;
  }
  function texto(padre, x, y, t, attrs = {}) { const e = el('text', { x, y, ...attrs }, padre); e.textContent = t; return e; }

  // Recuadro informativo compartido
  let tip;
  function tooltip(marca, html) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    const mostrar = ev => {
      tip.innerHTML = html; tip.style.display = 'block';
      const r = tip.getBoundingClientRect(), x = ev.clientX ?? marca.getBoundingClientRect().left, y = ev.clientY ?? marca.getBoundingClientRect().top;
      tip.style.left = Math.min(window.innerWidth - r.width - 8, Math.max(8, x + 14)) + 'px';
      tip.style.top = Math.max(8, y - r.height - 12) + 'px';
    };
    marca.addEventListener('pointermove', mostrar); marca.addEventListener('pointerdown', mostrar);
    marca.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
    marca.setAttribute('tabindex', '0'); marca.addEventListener('focus', e => mostrar(e)); marca.addEventListener('blur', () => { tip.style.display = 'none'; });
  }

  function lienzo(cont, alto) {
    cont.innerHTML = '';
    const ancho = Math.max(320, cont.clientWidth || 700);
    const svg = el('svg', { viewBox: `0 0 ${ancho} ${alto}`, width: '100%', role: 'img' }, cont);
    return { svg, ancho, alto };
  }

  // ---- Matriz de prioridades: nivel actual (x) frente a peso en el objetivo (y) ----
  function matriz(cont, factores, cortes, titulo) {
    const { svg, ancho, alto } = lienzo(cont, 440);
    svg.setAttribute('aria-label', titulo);
    const m = { i: 64, d: 24, a: 26, b: 52 }, w = ancho - m.i - m.d, h = alto - m.a - m.b;
    const betas = factores.map(f => f.beta);
    let y0 = Math.min(0, ...betas), y1 = Math.max(...betas, cortes.peso * 1.4, 0.05);
    const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;
    const X = v => m.i + v * w, Y = v => m.a + (y1 - v) / (y1 - y0) * h;
    const g = el('g', {}, svg);
    // Cuadrante «Mejorar ya» sombreado
    el('rect', { x: X(0), y: Y(y1), width: X(cortes.nivel) - X(0), height: Y(cortes.peso) - Y(y1), class: 'zona' }, g);
    // Ejes y líneas de corte
    [0, 0.25, 0.5, 0.75, 1].forEach(v => { el('line', { x1: X(v), x2: X(v), y1: m.a, y2: m.a + h, class: 'rejilla' }, g); texto(g, X(v), m.a + h + 18, `${v * 100} %`, { class: 'eje', 'text-anchor': 'middle' }); });
    const pasos = 4; for (let k = 0; k <= pasos; k++) { const v = y0 + (y1 - y0) * k / pasos; el('line', { x1: m.i, x2: m.i + w, y1: Y(v), y2: Y(v), class: 'rejilla' }, g); texto(g, m.i - 8, Y(v) + 4, f2(v), { class: 'eje', 'text-anchor': 'end' }); }
    if (y0 < 0) el('line', { x1: m.i, x2: m.i + w, y1: Y(0), y2: Y(0), class: 'cero' }, g);
    el('line', { x1: X(cortes.nivel), x2: X(cortes.nivel), y1: m.a, y2: m.a + h, class: 'corte' }, g);
    el('line', { x1: m.i, x2: m.i + w, y1: Y(cortes.peso), y2: Y(cortes.peso), class: 'corte' }, g);
    texto(g, m.i + w / 2, alto - 8, 'Nivel actual del factor (0 % = el peor valor de los datos, 100 % = el mejor)', { class: 'titulo-eje', 'text-anchor': 'middle' });
    texto(g, 14, m.a + h / 2, 'Peso en el objetivo (β)', { class: 'titulo-eje', 'text-anchor': 'middle', transform: `rotate(-90 14 ${m.a + h / 2})` });
    texto(g, X(0) + 8, m.a + 16, 'MEJORAR YA', { class: 'cuadrante c-mejorar' });
    texto(g, X(1) - 8, m.a + 16, 'MANTENER Y COMUNICAR', { class: 'cuadrante', 'text-anchor': 'end' });
    texto(g, X(0) + 8, Y(y0) - 8, 'VIGILAR', { class: 'cuadrante' });
    texto(g, X(1) - 8, Y(y0) - 8, 'POCA PRIORIDAD', { class: 'cuadrante', 'text-anchor': 'end' });
    // Puntos con su nombre
    const puestos = [];
    factores.forEach(f => {
      const cx = X(f.desempeno), cy = Y(f.beta);
      const grupo = el('g', { class: 'punto' }, g);
      el('circle', { cx, cy, r: 14, fill: 'transparent' }, grupo);                 // zona de toque más grande
      el('circle', { cx, cy, r: 7, fill: f.grupo === 'Efecto negativo' ? 'var(--fondo)' : COLOR[f.grupo], stroke: f.grupo === 'Efecto negativo' ? COLOR[f.grupo] : 'var(--fondo)', 'stroke-width': 2 }, grupo);
      let ly = cy - 12; while (puestos.some(p => Math.abs(p.y - ly) < 14 && Math.abs(p.x - cx) < 90)) ly += 14;
      puestos.push({ x: cx, y: ly });
      const derecha = cx > m.i + w - 90;
      texto(grupo, cx + (derecha ? -10 : 10), ly, Datos.bonito(f.nombre), { class: 'etiqueta', 'text-anchor': derecha ? 'end' : 'start' });
      tooltip(grupo, `<b>${Datos.bonito(f.nombre)}</b><br>${f.grupo}<br>Peso (β): ${f2(f.beta)}${f.sig ? '' : ' · no significativo'}<br>Nivel: ${Math.round(f.desempeno * 100)} % (media ${f2(f.media)})`);
    });
  }

  // ---- Barras horizontales (admite valores negativos) ----
  function barras(cont, items, { titulo, formato = v => f2(v), unidad = '' } = {}) {
    const fila = 34, alto = items.length * fila + 40;
    const { svg, ancho } = lienzo(cont, alto);
    svg.setAttribute('aria-label', titulo);
    const etiq = Math.min(190, ancho * 0.36), m = { i: etiq + 12, d: 70, a: 8 }, w = ancho - m.i - m.d;
    const vmin = Math.min(0, ...items.map(i => i.valor)), vmax = Math.max(0, ...items.map(i => i.valor)) || 1;
    const X = v => m.i + (v - vmin) / (vmax - vmin) * w;
    el('line', { x1: X(0), x2: X(0), y1: m.a, y2: m.a + items.length * fila, class: 'cero' }, svg);
    items.forEach((it, k) => {
      const y = m.a + k * fila, g = el('g', { class: 'barra' }, svg);
      el('rect', { x: 0, y, width: ancho, height: fila, fill: 'transparent' }, g);
      texto(g, etiq, y + fila / 2 + 5, it.etiqueta, { class: 'etiqueta', 'text-anchor': 'end' });
      const x0 = X(Math.min(0, it.valor)), ancho_ = Math.max(2, Math.abs(X(it.valor) - X(0)));
      el('rect', { x: x0, y: y + 8, width: ancho_, height: fila - 16, rx: 4, fill: it.color || 'var(--c-mantener)', opacity: it.apagada ? 0.45 : 1 }, g);
      texto(g, it.valor >= 0 ? X(it.valor) + 6 : X(0) + 6, y + fila / 2 + 5, formato(it.valor) + unidad, { class: 'valor' });
      if (it.tip) tooltip(g, it.tip);
    });
  }

  // ---- Histograma del objetivo ----
  function histograma(cont, y, titulo) {
    const { svg, ancho, alto } = lienzo(cont, 220);
    svg.setAttribute('aria-label', titulo);
    const unicos = [...new Set(y)].sort((a, b) => a - b);
    let clases;
    if (unicos.length <= 12 && unicos.every(Number.isInteger)) clases = unicos.map(v => ({ ini: v, fin: v, n: y.filter(x => x === v).length, et: String(v) }));
    else {
      const k = Math.min(12, Math.ceil(Math.log2(y.length) + 1)), mn = Math.min(...y), mx = Math.max(...y), paso = (mx - mn) / k || 1;
      clases = Array.from({ length: k }, (_, i) => ({ ini: mn + i * paso, fin: mn + (i + 1) * paso, n: 0, et: f2(mn + i * paso, 1) }));
      y.forEach(v => { clases[Math.min(k - 1, Math.floor((v - mn) / paso))].n++; });
    }
    const m = { i: 36, d: 10, a: 12, b: 30 }, w = ancho - m.i - m.d, h = alto - m.a - m.b, nmax = Math.max(...clases.map(c => c.n));
    const bw = w / clases.length;
    [0, 0.5, 1].forEach(v => { const yy = m.a + h - v * h; el('line', { x1: m.i, x2: m.i + w, y1: yy, y2: yy, class: 'rejilla' }, svg); texto(svg, m.i - 6, yy + 4, Math.round(v * nmax), { class: 'eje', 'text-anchor': 'end' }); });
    clases.forEach((c, i) => {
      const bh = c.n / nmax * h, g = el('g', { class: 'barra' }, svg);
      el('rect', { x: m.i + i * bw, y: m.a, width: bw, height: h, fill: 'transparent' }, g);
      el('rect', { x: m.i + i * bw + 1, y: m.a + h - bh, width: Math.max(1, bw - 2), height: bh, rx: 4, fill: 'var(--c-mantener)' }, g);
      texto(g, m.i + i * bw + bw / 2, alto - 10, c.et, { class: 'eje', 'text-anchor': 'middle' });
      tooltip(g, `<b>${c.ini === c.fin ? c.et : `${f2(c.ini)} a ${f2(c.fin)}`}</b><br>${c.n} casos (${Math.round(c.n / y.length * 100)} %)`);
    });
  }

  // ---- Línea: media del objetivo por mes, con la tendencia ----
  function linea(cont, meses, pendiente, titulo) {
    const { svg, ancho, alto } = lienzo(cont, 240);
    svg.setAttribute('aria-label', titulo);
    const m = { i: 44, d: 16, a: 14, b: 34 }, w = ancho - m.i - m.d, h = alto - m.a - m.b;
    const ys = meses.map(x => x.media); let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = (y1 - y0) * 0.2 || 0.5; y0 -= pad; y1 += pad;
    const X = i => m.i + (meses.length === 1 ? w / 2 : i / (meses.length - 1) * w), Y = v => m.a + (y1 - v) / (y1 - y0) * h;
    for (let k = 0; k <= 3; k++) { const v = y0 + (y1 - y0) * k / 3; el('line', { x1: m.i, x2: m.i + w, y1: Y(v), y2: Y(v), class: 'rejilla' }, svg); texto(svg, m.i - 6, Y(v) + 4, f2(v), { class: 'eje', 'text-anchor': 'end' }); }
    const paso = Math.ceil(meses.length / 8);
    meses.forEach((x, i) => { if (i % paso === 0 || i === meses.length - 1) texto(svg, X(i), alto - 12, x.mes.slice(5) + '/' + x.mes.slice(2, 4), { class: 'eje', 'text-anchor': 'middle' }); });
    // tendencia (recta de regresión sobre los meses)
    const mi = (meses.length - 1) / 2, my = Est.media(ys);
    el('line', { x1: X(0), y1: Y(my - pendiente * mi), x2: X(meses.length - 1), y2: Y(my + pendiente * mi), class: 'tendencia' }, svg);
    el('polyline', { points: meses.map((x, i) => `${X(i)},${Y(x.media)}`).join(' '), fill: 'none', stroke: 'var(--c-mantener)', 'stroke-width': 2 }, svg);
    meses.forEach((x, i) => {
      const g = el('g', { class: 'punto' }, svg);
      el('circle', { cx: X(i), cy: Y(x.media), r: 12, fill: 'transparent' }, g);
      el('circle', { cx: X(i), cy: Y(x.media), r: 4.5, fill: 'var(--c-mantener)', stroke: 'var(--fondo)', 'stroke-width': 2 }, g);
      tooltip(g, `<b>${x.mes}</b><br>Media: ${f2(x.media)}<br>${x.n} casos`);
    });
  }

  return { matriz, barras, histograma, linea, COLOR };
})();
