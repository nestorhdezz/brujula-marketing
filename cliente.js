// Wrapped del cliente: página que abre el cliente con el enlace del negocio. Con sus respuestas crea
// un vídeo vertical tipo Wrapped con la marca del negocio, para descargarlo o compartirlo en sus historias.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const P = new URLSearchParams(location.search);
  const hex = v => /^[0-9a-f]{6}$/i.test(v || '') ? '#' + v : null;
  const M = { nombre: P.get('n') || 'Nuestro negocio', eslogan: P.get('e') || '', c1: hex(P.get('c1')) || '#2d1b69', c2: hex(P.get('c2')) || '#c8f560', sector: P.get('s') || 'hotel', hashtag: P.get('h') || '', ig: P.get('ig') || '', web: P.get('u') || '' };
  if (M.ig && !M.ig.startsWith('@')) M.ig = '@' + M.ig;
  if (M.hashtag && !M.hashtag.startsWith('#')) M.hashtag = '#' + M.hashtag;
  const ANIO = String(new Date().getFullYear());
  const SANS = 'Inter, system-ui, Arial, sans-serif', SERIF = 'Georgia, serif', DUR = 2.4;

  // ---------- Colores ----------
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const aHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mezcla = (a, b, t) => { const x = rgb(a), y = rgb(b); return aHex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const tinta = f => contraste(f, '#ffffff') >= contraste(f, '#111111') ? '#ffffff' : '#111111';
  const PAL = [mezcla(M.c1, '#000000', 0.25), mezcla(M.c1, '#ffffff', 0.9), M.c1, mezcla(M.c2, '#ffffff', 0.55), mezcla(M.c1, '#000000', 0.5), mezcla(M.c1, '#ffffff', 0.78)]
    .map(bg => { const fg = tinta(bg); return { bg, fg, ac: contraste(bg, M.c2) >= 2 ? M.c2 : (fg === '#ffffff' ? mezcla(M.c2, '#ffffff', 0.5) : M.c1), ac2: contraste(bg, M.c1) >= 2 ? M.c1 : fg }; });
  document.documentElement.style.setProperty('--c1', M.c1); document.documentElement.style.setProperty('--c2', M.c2); document.documentElement.style.setProperty('--t1', tinta(M.c1));
  document.querySelector('meta[name=theme-color]').content = M.c1;

  // ---------- Preguntas según el tipo de negocio ----------
  const S = {
    hotel: { num: ['¿Cuántas noches estuviste?', 5, 'noches', 'noche', 'con nosotros'], con: true, extra: n => `${(n * 24).toLocaleString('es-ES')} horas de desconexión`,
      gustos: [['piscina', '🏊', 'Piscina'], ['comida', '🍽️', 'Comida'], ['playa', '🏖️', 'Playa'], ['habitacion', '🛏️', 'Habitación'], ['personal', '🤝', 'Personal'], ['animacion', '🎉', 'Animación'], ['spa', '🧖', 'Spa'], ['vistas', '🌅', 'Vistas']], perfil: 'Tu personalidad viajera' },
    restaurante: { num: ['¿Cuántas veces has venido este año?', 3, 'visitas', 'visita', 'este año'], con: true, extra: n => n > 5 ? 'Ya eres de la casa' : 'Y las que quedan',
      gustos: [['platos', '🍝', 'Los platos'], ['postres', '🍰', 'Los postres'], ['bebidas', '🍷', 'Las bebidas'], ['ambiente', '🕯️', 'El ambiente'], ['servicio', '🤝', 'El servicio'], ['vistas', '🌅', 'Las vistas']], perfil: 'Tu perfil de comensal' },
    tienda: { num: ['¿Cuántos pedidos has hecho este año?', 3, 'pedidos', 'pedido', 'este año'], con: false, extra: n => n > 5 ? 'Cliente de los buenos' : 'Y los que quedan',
      gustos: [['calidad', '✨', 'Calidad'], ['envio', '📦', 'Envío rápido'], ['precio', '💶', 'Precio'], ['atencion', '🤝', 'Atención'], ['presentacion', '🎁', 'Presentación'], ['web', '💻', 'Web fácil']], perfil: 'Tu perfil de comprador' },
    otro: { num: ['¿Cuántas veces has venido este año?', 3, 'visitas', 'visita', 'este año'], con: true, extra: () => 'Y las que quedan',
      gustos: [['servicio', '🤝', 'El trato'], ['calidad', '✨', 'La calidad'], ['ambiente', '🕯️', 'El ambiente'], ['precio', '💶', 'El precio'], ['ubicacion', '📍', 'La ubicación']], perfil: 'Tu perfil de cliente' }
  }[M.sector] || null;
  const CFG = S || { num: ['¿Cuántas veces has venido?', 3, 'visitas', 'visita', 'este año'], con: true, extra: () => '', gustos: [['servicio', '🤝', 'El trato'], ['calidad', '✨', 'La calidad']], perfil: 'Tu perfil' };
  const CON = [['pareja', '💑', 'En pareja'], ['familia', '👨‍👩‍👧', 'En familia'], ['amigos', '🥳', 'Con amigos'], ['solo', '🧘', 'Solo o sola'], ['trabajo', '💼', 'Por trabajo']];
  const PERFIL = {
    piscina: ['Cazador de sol', '☀️', 'Tu sitio favorito tenía agua y tumbona.'], playa: ['Alma de playa', '🏖️', 'Arena, mar y nada de prisas.'], comida: ['Foodie de buffet', '🍽️', 'Viniste por el sitio y te quedaste por la comida.'],
    habitacion: ['Experto en descanso', '😴', 'Dormir bien también es un plan.'], personal: ['Fan del buen trato', '🤝', 'Te ganaron las personas.'], animacion: ['Alma de la fiesta', '🎉', 'Si había actividad, allí estabas.'],
    spa: ['Modo relax', '🧖', 'Tu plan: desconectar de todo.'], vistas: ['Coleccionista de atardeceres', '🌅', 'La galería de tu móvil lo confirma.'],
    platos: ['Gourmet de la casa', '🍝', 'Sabes lo que es bueno.'], postres: ['Goloso sin remedio', '🍰', 'Siempre hay hueco para el postre.'], bebidas: ['Experto en brindis', '🥂', 'Cada visita es una celebración.'], ambiente: ['Buscador de buen rollo', '✨', 'Para ti el sitio importa tanto como el plato.'],
    servicio: ['Fan del buen trato', '🤝', 'Te ganaron las personas.'], calidad: ['Cazador de calidad', '💎', 'No te conformas con cualquier cosa.'], envio: ['Impaciente feliz', '⚡', 'Lo querías ya, y llegó.'], precio: ['Cazador de ofertas', '🏷️', 'Sabes encontrar lo que vale la pena.'],
    atencion: ['Fan del buen trato', '🤝', 'Te ganaron las personas.'], presentacion: ['Amante de los detalles', '🎁', 'Abrir el paquete ya es parte del regalo.'], web: ['Comprador exprés', '🛒', 'Tres clics y listo.'], ubicacion: ['Explorador', '🧭', 'Te encanta descubrir sitios nuevos.']
  };

  // ---------- Formulario ----------
  const R = { nombre: '', num: CFG.num[1], con: '', gustos: [], momento: '', nota: 0 };
  $('[data-marca]').textContent = M.nombre; $('[data-titulo]').textContent = `Tu ${ANIO} en ${M.nombre}`; document.title = `Tu Wrapped · ${M.nombre}`;
  $('[data-p-num]').textContent = CFG.num[0]; $('[data-num]').textContent = R.num;
  $('[data-caja-con]').hidden = !CFG.con;
  const chipsCon = $('[data-con]'), chipsG = $('[data-gusto]'), est = $('[data-estrellas]');
  chipsCon.innerHTML = CON.map(([k, e, t]) => `<button type="button" data-k="${k}">${e} ${t}</button>`).join('');
  chipsG.innerHTML = CFG.gustos.map(([k, e, t]) => `<button type="button" data-k="${k}">${e} ${t}</button>`).join('');
  est.innerHTML = [1, 2, 3, 4, 5].map(i => `<button type="button" data-n="${i}" aria-label="${i} estrellas">★</button>`).join('');
  const pintarChips = () => {
    chipsCon.querySelectorAll('button').forEach(b => b.classList.toggle('si', b.dataset.k === R.con));
    chipsG.querySelectorAll('button').forEach(b => { const i = R.gustos.indexOf(b.dataset.k); b.classList.toggle('si', i >= 0); b.innerHTML = b.innerHTML.replace(/<i>.*<\/i>/, '') + (i >= 0 ? `<i>${i + 1}</i>` : ''); });
    est.querySelectorAll('button').forEach(b => b.classList.toggle('si', +b.dataset.n <= R.nota));
  };
  chipsCon.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { R.con = b.dataset.k; pintarChips(); } });
  chipsG.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, i = R.gustos.indexOf(k); if (i >= 0) R.gustos.splice(i, 1); else if (R.gustos.length < 3) R.gustos.push(k); else avisar('Como mucho 3: quita uno primero'); pintarChips(); });
  est.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { R.nota = +b.dataset.n; pintarChips(); } });
  $('[data-menos]').addEventListener('click', () => { R.num = Math.max(1, R.num - 1); $('[data-num]').textContent = R.num; });
  $('[data-mas]').addEventListener('click', () => { R.num = Math.min(365, R.num + 1); $('[data-num]').textContent = R.num; });
  let tT; function avisar(t) { const e = $('[data-toast]'); e.textContent = t; e.classList.add('ver'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('ver'), 2600); }

  // Logo con iniciales en la cabecera
  const ini = (M.nombre.trim().split(/\s+/).filter(p => p.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(p)).slice(0, 2).map(p => p[0]).join('') || M.nombre.slice(0, 2)).toUpperCase();
  function emblema(c, x, y, r, fondo) {
    const cf = contraste(fondo, M.c1) < 2 ? M.c2 : M.c1, ct = contraste(cf, M.c2) >= 2.2 ? M.c2 : tinta(cf);
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = cf; c.fill();
    c.font = `800 ${r * (ini.length > 1 ? 0.78 : 1)}px ${SANS}`; c.fillStyle = ct; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ini, x, y + r * 0.04); c.restore();
  }
  emblema($('[data-logo]').getContext('2d'), 64, 64, 60, M.c1);

  // ---------- Escenas ----------
  let escenas = [];
  function crearEscenas() {
    const nombre = R.nombre || 'Tú', g = R.gustos.map(k => CFG.gustos.find(x => x[0] === k)).filter(Boolean);
    const out = [{ tipo: 'intro', kicker: `${nombre}, este es tu`, texto: `en ${M.nombre}` }];
    out.push({ tipo: 'num', kicker: M.sector === 'hotel' ? 'Pasaste' : 'Este año', numero: R.num, texto: `${R.num === 1 ? CFG.num[3] : CFG.num[2]} ${CFG.num[4]}`, sub: CFG.extra(R.num) });
    if (CFG.con && R.con) { const c = CON.find(x => x[0] === R.con); out.push({ tipo: 'palabra', kicker: 'Viniste', palabra: c[2].toLowerCase(), icono: c[1], texto: R.con === 'solo' ? 'Tu momento, tus planes.' : 'Los mejores planes se comparten.' }); }
    if (g.length) out.push({ tipo: 'top', barras: g.length > 1 ? 2 : 1, kicker: 'Lo que más te gustó', items: g });
    if (R.momento.trim()) out.push({ tipo: 'cita', kicker: 'Tu momento favorito', texto: R.momento.trim() });
    if (R.nota) out.push({ tipo: 'nota', kicker: 'Tu nota', nota: R.nota, texto: R.nota >= 4 ? '¡Gracias! Nos has alegrado el día.' : 'Gracias por contárnoslo: tomamos nota para mejorar.' });
    const pf = PERFIL[R.gustos[0]];
    if (pf) out.push({ tipo: 'palabra', kicker: CFG.perfil, palabra: pf[0], icono: pf[1], texto: pf[2] });
    out.push({ tipo: 'resumen', barras: 2, nombre, g, pf });
    out.push({ tipo: 'cta', texto: 'Comparte tu Wrapped' });
    return out;
  }

  // ---------- Dibujo ----------
  const suave = p => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  const rebote = p => { p = Math.min(1, Math.max(0, p)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  function lineas(c, texto, ancho) { const ps = String(texto).split(/\s+/), out = []; let l = ''; ps.forEach(p => { const pr = l ? l + ' ' + p : p; if (c.measureText(pr).width > ancho && l) { out.push(l); l = p; } else l = pr; }); if (l) out.push(l); return out; }
  function ajustar(c, texto, peso, tam, ancho, maxL, fuente = SANS) { let t = tam, ls; do { c.font = `${peso} ${t}px ${fuente}`; ls = lineas(c, texto, ancho); t *= 0.93; } while ((ls.length > maxL || ls.some(l => c.measureText(l).width > ancho)) && t > 18); t /= 0.93; c.font = `${peso} ${t}px ${fuente}`; return { ls, t }; }
  function escribir(c, texto, x, y, ancho, peso, tam, color, maxL = 4, il = 1.05, fuente = SANS) { const { ls, t } = ajustar(c, texto, peso, tam, ancho, maxL, fuente); c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'top'; ls.forEach((l, i) => c.fillText(l, x, y + i * t * il)); return ls.length * t * il; }
  function formas(c, k, pal, t, e, W, H, u) {
    const v = k % 4, cx = W * 0.78, cy = H * 0.8, R0 = 300 * u * e;
    c.save(); c.lineCap = 'round'; c.strokeStyle = pal.ac;
    if (v === 0) { c.lineWidth = 6 * u; c.beginPath(); c.arc(cx, cy, R0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 0.5; c.beginPath(); c.arc(cx + 40 * u * Math.sin(t * 0.7), cy - 30 * u, R0 * 0.7, 0, Math.PI * 2); c.stroke(); }
    else if (v === 1) { c.lineWidth = 5 * u; c.globalAlpha = 0.8; for (let j = 0; j < 7; j++) { const y = cy - R0 + j * R0 * 0.32 + 10 * u * Math.sin(t + j); c.beginPath(); c.moveTo(cx - R0 * (0.4 + j * 0.08), y); c.lineTo(cx + R0, y); c.stroke(); } }
    else if (v === 2) { c.lineWidth = 5 * u; for (let j = 0; j < 4; j++) { c.globalAlpha = 1 - j * 0.2; c.beginPath(); c.arc(cx, cy, Math.max(0, R0 * (0.35 + j * 0.22) + 6 * u * Math.sin(t * 1.6 + j) * e), 0, Math.PI * 2); c.stroke(); } }
    else { c.lineWidth = 7 * u; c.beginPath(); c.arc(cx, cy, R0, Math.PI * (0.9 + 0.05 * Math.sin(t)), Math.PI * 2.1 * e); c.stroke(); c.fillStyle = pal.ac; c.beginPath(); c.arc(cx, cy, R0 * 0.18, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  const totalD = () => escenas.reduce((s, e) => s + (e.barras || 1) * DUR, 0);
  function situar(t) { let ini = 0; for (let k = 0; k < escenas.length; k++) { const d = (escenas[k].barras || 1) * DUR; if (t < ini + d || k === escenas.length - 1) return { e: escenas[k], k, ini, d }; ini += d; } return null; }
  function fotograma(c, t, W, H) {
    const s = situar(Math.max(0, t)); if (!s) return;
    const { e, k, ini, d } = s, u = W / 1080, pal = PAL[k % PAL.length], prev = PAL[(k + PAL.length - 1) % PAL.length], lt = Math.max(0, t - ini);
    const rv = k === 0 ? 1 : suave(lt / 0.45), cxr = k % 2 ? 0 : W, cyr = k % 2 ? H : 0;
    c.fillStyle = prev.bg; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.arc(cxr, cyr, rv * Math.hypot(W, H) * 1.02, 0, Math.PI * 2); c.clip();
    c.fillStyle = pal.bg; c.fillRect(0, 0, W, H);
    formas(c, k, pal, t, Math.max(0, rebote(Math.min(1, lt / 0.7))), W, H, u);
    // barras de progreso
    const m = 40 * u, hueco = 10 * u, T = totalD(); let x0 = m;
    escenas.forEach((y, j) => { const bw = (W - 2 * m - hueco * (escenas.length - 1)) * ((y.barras || 1) * DUR) / T; c.fillStyle = pal.fg; c.globalAlpha = 0.25; c.fillRect(x0, m, bw, 6 * u); c.globalAlpha = 0.95; c.fillRect(x0, m, bw * (j < k ? 1 : j === k ? Math.min(1, lt / d) : 0), 6 * u); x0 += bw + hueco; });
    c.globalAlpha = 1; emblema(c, m + 24 * u, m + 56 * u, 24 * u, pal.bg);
    c.font = `800 ${30 * u}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(M.nombre, m + 60 * u, m + 56 * u);
    const ent = suave((lt - 0.2) / 0.5), sal = k < escenas.length - 1 ? 1 - suave((lt - (d - 0.3)) / 0.3) : 1;
    c.globalAlpha = ent * sal; c.translate(0, (1 - ent) * 90 * u);
    const X = 90 * u, ancho = W - 180 * u, y0 = H * 0.21;
    const kick = (txt, y) => escribir(c, txt, X, y, ancho, 600, 46 * u, pal.fg, 2);
    if (e.tipo === 'intro') {
      const h = kick(e.kicker, y0);
      const ya = ajustar(c, ANIO, 900, 420 * u, ancho, 1); c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(ANIO, X - 12 * u, y0 + h + 20 * u);
      escribir(c, e.texto, X, y0 + h + 60 * u + ya.t, ancho, 800, 96 * u, pal.fg, 3);
    } else if (e.tipo === 'num') {
      const h = kick(e.kicker, y0), v = Math.round(e.numero * suave((lt - 0.3) / 1.1));
      const r1 = ajustar(c, String(v), 900, 420 * u, ancho, 1); c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(String(v), X - 10 * u, y0 + h + 20 * u);
      const h2 = escribir(c, e.texto, X, y0 + h + 50 * u + r1.t, ancho, 800, 84 * u, pal.fg, 2);
      if (e.sub) escribir(c, e.sub, X, y0 + h + 90 * u + r1.t + h2, ancho, 600, 48 * u, pal.fg, 2);
    } else if (e.tipo === 'palabra') {
      const h = kick(e.kicker, y0);
      c.font = `${170 * u}px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(e.icono, X, y0 + h + 30 * u);
      const hp = escribir(c, e.palabra, X, y0 + h + 240 * u, ancho, 900, 150 * u, pal.fg, 2, 1);
      escribir(c, e.texto, X, y0 + h + 280 * u + hp, ancho, 600, 54 * u, pal.fg, 3);
    } else if (e.tipo === 'top') {
      const h = kick(e.kicker, y0), fila = 250 * u;
      e.items.forEach((it, j) => {
        const pj = rebote(Math.min(1, Math.max(0, (lt - 0.5 - j * 0.6) / 0.45))); if (pj <= 0) return;
        const y = y0 + h + 80 * u + j * fila, sc = j === 0 ? 1.15 : 1;
        c.save(); c.globalAlpha *= Math.min(1, pj); c.translate((1 - pj) * -200 * u, 0);
        c.font = `900 ${110 * u * sc}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(`#${j + 1}`, X, y);
        escribir(c, `${it[1]} ${it[2]}`, X + 210 * u * sc, y + 10 * u, ancho - 210 * u * sc, 900, 80 * u * sc, pal.fg, 1);
        c.restore();
      });
    } else if (e.tipo === 'cita') {
      const h = kick(e.kicker, y0);
      c.font = `900 ${300 * u}px ${SERIF}`; c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('“', X - 20 * u, y0 + h - 20 * u);
      escribir(c, e.texto, X, y0 + h + 240 * u, ancho, 800, 88 * u, pal.fg, 6, 1.12);
    } else if (e.tipo === 'nota') {
      const h = kick(e.kicker, y0), tam = 160 * u;
      for (let i = 0; i < 5; i++) {
        const pi = rebote(Math.min(1, Math.max(0, (lt - 0.4 - i * 0.18) / 0.35))), lleno = i < e.nota;
        c.save(); c.translate(X + tam * 0.5 + i * tam * 1.05, y0 + h + 140 * u); c.scale(Math.max(0.01, pi), Math.max(0.01, pi));
        c.font = `${tam}px ${SANS}`; c.fillStyle = lleno ? pal.ac : pal.fg; c.globalAlpha *= lleno ? 1 : 0.25; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', 0, 0); c.restore();
      }
      escribir(c, e.texto, X, y0 + h + 300 * u, ancho, 800, 80 * u, pal.fg, 4);
    } else if (e.tipo === 'resumen') {
      const cw = W - 120 * u, ch = H * 0.62, cx0 = 60 * u, cy0 = H * 0.17, pe = rebote(Math.min(1, Math.max(0, (lt - 0.15) / 0.6)));
      const bgC = pal.bg === PAL[0].bg ? PAL[2] : PAL[0];
      c.save(); c.translate(W / 2, cy0 + ch / 2); c.scale(0.7 + 0.3 * pe, 0.7 + 0.3 * pe); c.translate(-W / 2, -(cy0 + ch / 2));
      c.fillStyle = bgC.bg; c.beginPath(); c.roundRect(cx0, cy0, cw, ch, 44 * u); c.fill();
      const P0 = 64 * u, IX = cx0 + P0, IW = cw - 2 * P0; let y = cy0 + P0;
      y += escribir(c, `${e.nombre} · ${ANIO}`, IX, y, IW, 900, 66 * u, bgC.fg, 1) + 6 * u;
      y += escribir(c, M.nombre, IX, y, IW, 700, 40 * u, bgC.ac, 1) + 40 * u;
      const fila = (a, b) => { escribir(c, a, IX, y, IW * 0.45, 900, 56 * u, bgC.ac, 1); escribir(c, b, IX + IW * 0.48, y + 10 * u, IW * 0.52, 600, 34 * u, bgC.fg, 2, 1.15); y += 110 * u; };
      fila(String(R.num), `${R.num === 1 ? CFG.num[3] : CFG.num[2]} ${CFG.num[4]}`);
      if (R.con) fila(CON.find(x => x[0] === R.con)[1], CON.find(x => x[0] === R.con)[2].toLowerCase());
      if (R.nota) fila('★'.repeat(R.nota), 'tu nota');
      if (e.g.length) { y += escribir(c, 'TU TOP', IX, y, IW, 800, 30 * u, bgC.ac, 1) + 10 * u; e.g.forEach((it, j) => { y += escribir(c, `${j + 1}. ${it[1]} ${it[2]}`, IX, y, IW, 800, 50 * u, bgC.fg, 1) + 8 * u; }); y += 20 * u; }
      if (e.pf && y < cy0 + ch - 140 * u) escribir(c, `${e.pf[1]} ${e.pf[0]}`, IX, y, IW, 800, 48 * u, bgC.ac, 1);
      c.restore();
      if (M.hashtag || M.ig) escribir(c, [M.hashtag, M.ig].filter(Boolean).join('  ·  '), X, cy0 + ch + 50 * u, ancho, 800, 46 * u, pal.fg, 1);
    } else if (e.tipo === 'cta') {
      const h = escribir(c, e.texto, X, y0 + 40 * u, ancho, 900, 140 * u, pal.fg, 3, 1);
      let y = y0 + 110 * u + h;
      if (M.ig) y += escribir(c, `y etiqueta a ${M.ig}`, X, y, ancho, 700, 60 * u, pal.fg, 1) + 20 * u;
      if (M.hashtag) y += escribir(c, M.hashtag, X, y, ancho, 900, 70 * u, pal.ac, 1) + 40 * u;
      const lat = 1 + 0.05 * Math.sin(lt * Math.PI * 3.3), txt = M.nombre;
      c.font = `900 ${50 * u}px ${SANS}`; const tw = Math.min(ancho, c.measureText(txt).width + 120 * u), th = 120 * u;
      c.save(); c.translate(X + tw / 2, y + th / 2); c.scale(lat, lat); c.fillStyle = pal.fg; c.beginPath(); c.roundRect(-tw / 2, -th / 2, tw, th, th / 2); c.fill();
      c.fillStyle = pal.bg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, 3 * u); c.restore();
    }
    c.restore();
    c.globalAlpha = 0.5; c.font = `600 ${22 * u}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('Hecho con la Brújula de marketing', W / 2, H - 36 * u); c.globalAlpha = 1;
  }

  // ---------- Reproducción, descarga y compartir ----------
  const lienzo = $('[data-lienzo]'), ctx = lienzo.getContext('2d');
  let raf = null, t0 = 0, grabando = false, archivo = null;
  function bucle(ahora) { const T = totalD(), t = (ahora - t0) / 1000; if (!grabando && t >= T + 1.5) t0 = ahora; fotograma(ctx, Math.min(t, T - 0.001), 1080, 1920); raf = requestAnimationFrame(bucle); }
  function reproducir() { cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(bucle); }
  async function grabar() {
    if (!window.MediaRecorder || !lienzo.captureStream) throw new Error('Tu navegador no puede crear el vídeo. Prueba con Chrome o guarda la imagen.');
    try { await document.fonts.ready; } catch (e) {}
    const T = totalD(), stream = lienzo.captureStream(30); let ac = null;
    if ($('[data-musica]').checked) { try { ac = new AudioContext(); const dest = ac.createMediaStreamDestination(); Musica.programar(ac, dest, T, 'alegre'); stream.addTrack(dest.stream.getAudioTracks()[0]); } catch (e) { ac = null; } }
    const tipos = ac ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,opus', 'video/webm;codecs=vp9,opus', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'];
    const mime = tipos.find(x => MediaRecorder.isTypeSupported(x)); if (!mime) throw new Error('Tu navegador no puede crear el vídeo.');
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 }), trozos = [];
    rec.ondataavailable = e => e.data.size && trozos.push(e.data);
    grabando = true; reproducir(); rec.start(250);
    await new Promise(res => { rec.onstop = res; setTimeout(() => rec.stop(), T * 1000 + 250); });
    grabando = false; if (ac) ac.close();
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    return new File(trozos, `mi-wrapped-${M.nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')}.${ext}`, { type: mime.split(';')[0] });
  }
  async function conVideo(boton, fn) {
    const txt = boton.textContent; document.querySelectorAll('.acciones button').forEach(b => { b.disabled = true; });
    try {
      if (!archivo) { boton.textContent = '● Creando tu vídeo…'; $('[data-nota]').textContent = `Tarda ${Math.ceil(totalD())} segundos: no cierres esta pantalla.`; archivo = await grabar(); }
      await fn(archivo);
    } catch (e) { if (e.name !== 'AbortError') avisar(e.message || 'No se ha podido completar'); }
    finally { boton.textContent = txt; document.querySelectorAll('.acciones button').forEach(b => { b.disabled = false; }); $('[data-nota]').textContent = ''; }
  }
  const bajar = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('[data-crear]').addEventListener('click', () => {
    R.nombre = $('[data-nombre]').value.trim(); R.momento = $('[data-momento]').value;
    if (!R.nombre) return avisar('Pon tu nombre para personalizar el vídeo');
    escenas = crearEscenas(); archivo = null;
    $('[data-form]').hidden = true; $('[data-video]').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' }); reproducir();
  });
  $('[data-musica]').addEventListener('change', () => { archivo = null; });
  $('[data-repetir]').addEventListener('click', reproducir);
  $('[data-editar]').addEventListener('click', () => { cancelAnimationFrame(raf); $('[data-video]').hidden = true; $('[data-form]').hidden = false; });
  $('[data-bajar]').addEventListener('click', e => conVideo(e.currentTarget, async f => { bajar(f); avisar(f.name.endsWith('mp4') ? 'Vídeo guardado' : 'Vídeo guardado en WebM'); }));
  $('[data-compartir]').addEventListener('click', e => conVideo(e.currentTarget, async f => {
    const texto = `Mi ${ANIO} en ${M.nombre} ${[M.hashtag, M.ig].filter(Boolean).join(' ')}`.trim();
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Mi Wrapped', text: texto });
    else { bajar(f); avisar('Tu móvil no deja compartir directo: se ha guardado el vídeo para que lo subas a tus historias'); }
  }));
  $('[data-imagen]').addEventListener('click', () => {
    const s = escenas.findIndex(x => x.tipo === 'resumen'); let ini = 0; for (let i = 0; i < s; i++) ini += (escenas[i].barras || 1) * DUR;
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; fotograma(cv.getContext('2d'), ini + DUR * 1.6, 1080, 1920);
    cv.toBlob(b => { bajar(new File([b], 'mi-wrapped.png', { type: 'image/png' })); avisar('Imagen guardada'); }, 'image/png');
  });
  window.WrappedCliente = { R, crearEscenas: () => (escenas = crearEscenas()), totalD, fotograma };
})();
