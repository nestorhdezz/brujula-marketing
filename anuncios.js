// Estudio de anuncios: crea un vídeo animado con los puntos fuertes de los datos (se descarga en MP4 o WebM),
// imágenes para publicar, un guion para grabar un reel, textos para redes y un calendario de publicaciones.
// Todo se genera en el navegador: el vídeo se graba desde un lienzo con MediaRecorder y la música con Web Audio.
const Anuncios = (() => {
  'use strict';
  const f2 = Analisis.f2;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const b = n => Datos.bonito(n).toLowerCase();
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const FORMATOS = { vertical: { w: 1080, h: 1920, n: 'Reel o TikTok (9:16)' }, cuadrado: { w: 1080, h: 1080, n: 'Publicación (1:1)' }, horizontal: { w: 1920, h: 1080, n: 'YouTube o web (16:9)' } };
  const ESTILOS = {
    marca: { fondo: ['#4b2aa8', '#1d1147'], acento: '#c8f560', texto: '#ffffff', suave: '#d4cdf2', n: 'Violeta y lima' },
    claro: { fondo: ['#fbfaff', '#ebe6fa'], acento: '#6c3cf0', texto: '#2d1b69', suave: '#6b6880', n: 'Claro' },
    vivo: { fondo: ['#f47230', '#b8461a'], acento: '#fff1d6', texto: '#ffffff', suave: '#ffe0cc', n: 'Naranja' },
    noche: { fondo: ['#1d1830', '#09080f'], acento: '#8fd3ff', texto: '#ffffff', suave: '#b9c0d0', n: 'Noche' }
  };
  let DUR = 2.4;                                     // segundos por escena (un compás; con tu canción, un compás de su ritmo)
  // Cada red tiene su formato, su duración ideal y las zonas que tapan los botones de la app
  const REDES = {
    tiktok: { n: 'TikTok', formato: 'vertical', max: 60, ideal: '15 a 30 s', zonas: [[0, 0.8, 1, 0.2, 'descripción y música'], [0.86, 0.38, 0.14, 0.42, 'botones']], horas: 'de martes a jueves, entre las 18:00 y las 21:00', consejo: 'El primer segundo decide si la gente se queda: empieza con la cifra más fuerte.', tags: ['#fyp', '#parati'] },
    reels: { n: 'Instagram Reels', formato: 'vertical', max: 90, ideal: '15 a 30 s', zonas: [[0, 0.82, 1, 0.18, 'descripción'], [0, 0, 1, 0.07, 'cabecera'], [0.86, 0.45, 0.14, 0.37, 'botones']], horas: 'entre las 11:00 y las 13:00 o entre las 19:00 y las 21:00', consejo: 'Elige una portada clara: es lo que se ve en tu perfil.', tags: ['#reels', '#reelsinstagram'] },
    shorts: { n: 'YouTube Shorts', formato: 'vertical', max: 60, ideal: '20 a 45 s', zonas: [[0, 0.83, 1, 0.17, 'título y canal'], [0.86, 0.42, 0.14, 0.4, 'botones']], horas: 'entre las 12:00 y las 15:00 o entre las 19:00 y las 22:00', consejo: 'El título cuenta mucho para que te encuentren: di qué es y dónde.', tags: ['#shorts'] },
    post: { n: 'Publicación de Instagram (1:1)', formato: 'cuadrado', max: 60, ideal: '10 a 20 s', zonas: [], horas: 'entre las 11:00 y las 13:00', consejo: 'Funciona bien como primera imagen de un carrusel.', tags: [] },
    youtube: { n: 'YouTube o web (16:9)', formato: 'horizontal', max: 600, ideal: '30 a 60 s', zonas: [], horas: 'por la tarde, entre las 17:00 y las 20:00', consejo: 'Úsalo también en la web o en la pantalla de recepción.', tags: [] }
  };
  const SERIF = '"DM Serif Display", Georgia, serif', SANS = 'Inter, system-ui, Arial, sans-serif';
  const PLANOS = { comida: 'Plano cenital de un plato emplatándose', limpieza: 'La cámara avanza despacio por una habitación impecable', personal: 'El equipo saluda a cámara', habitacion: 'Cama recién hecha con luz natural',
    precio: 'Lista de todo lo que incluye apareciendo en pantalla', ubicacion: 'Paseo desde la puerta hasta la playa o el centro', instalaciones: 'Piscina o instalaciones a cámara lenta', animacion: 'Actividad en grupo con gente riendo',
    ruido: 'Habitación tranquila con la ventana cerrada', wifi: 'Alguien trabajando con el portátil en una terraza', envio: 'Un paquete llega a la puerta y se abre', web: 'Pantalla del móvil comprando en tres toques',
    producto: 'Primer plano del producto girando', otro: 'Plano del producto o del servicio en uso' };

  let op = { cta: '', red: 'tiktok', formato: 'vertical', estilo: 'marca', musica: 'alegre', modo: 'wrapped', paleta: 'elegante', subtitulos: true, corta: false, zonas: true, ritmo: true, desde: 0, vol: 1 };
  let medios = [];                                    // fotos y vídeos propios: { tipo, el }
  const marcaN = () => (Marca.get().nombre || 'Tu marca');
  const r_n = () => (datos && datos.r ? datos.r.n : '');
  let escH = [], escW = [], lienzo = null, ctx = null, raf = null, t0 = 0, pausa = false, tPausa = 0, grabando = false, cont = null, datos = null;

  // ---------- Escenas a partir de los resultados ----------
  function sector(r, extra) {
    const temas = r.cfg.factores.map(Extras.temaDe).map(t => t.id).concat((extra.comentarios?.temas || []).map(t => t.id));
    if (temas.some(t => ['habitacion', 'instalaciones', 'animacion', 'ubicacion'].includes(t))) return { cta: 'Reserva tu estancia', tags: ['#hotel', '#vacaciones', '#viajar', '#escapada'] };
    if (temas.some(t => ['envio', 'web', 'producto'].includes(t))) return { cta: 'Compra ahora', tags: ['#tiendaonline', '#compras', '#envios', '#calidad'] };
    if (temas.includes('comida')) return { cta: 'Reserva tu mesa', tags: ['#restaurante', '#gastronomia', '#comida'] };
    return { cta: 'Descúbrenos', tags: ['#clientesfelices', '#calidad'] };
  }
  function crearEscenas(r, extra) { const l = crearEscenas0(r, extra); const d = l.find(e => e.tipo === 'dato'); if (d) d.corta = true; return l; }
  function crearEscenas0(r, extra) {
    const out = [];
    const xDe = n => r.X[r.cfg.factores.indexOf(n)] || [];
    out.push({ tipo: 'gancho', on: true, corta: true, texto: '¿Qué es lo que más valoran nuestros clientes?', sub: `Lo dicen ${r.n} opiniones reales` });
    const fuertes = r.factores.filter(f => f.beta > 0 && !['Mejorar ya', 'Vigilar', 'Efecto negativo'].includes(f.grupo) && (f.grupo === 'Mantener y comunicar' || f.sig || f.desempeno >= r.cortes.nivel))
      .map(f => ({ f, pa: Extras.pctAlto(xDe(f.nombre)), t: Extras.temaDe(f.nombre) })).filter(x => x.pa && x.pa.pct >= 30)
      .sort((a, b2) => (b2.f.grupo === 'Mantener y comunicar') - (a.f.grupo === 'Mantener y comunicar') || b2.pa.pct - a.pa.pct).slice(0, 3);
    const frase = (pa, n) => pa.texto.includes('menciona') ? `de los clientes elogia su ${n}` : pa.texto.includes('4 o 5') ? `de los clientes valora con 4 o 5 su ${n}` : `de los clientes valora con un 8 o más su ${n}`;
    fuertes.forEach(x => out.push({ tipo: 'dato', on: true, numero: Math.round(x.pa.pct), sufijo: '%', icono: x.t.icono, texto: frase(x.pa, b(x.f.nombre)), tema: x.t.id, factor: x.f.nombre }));
    const s = r.satis;
    if (s && !s.nps && s.alto >= 50) out.push({ tipo: 'dato', on: true, numero: Math.round(s.alto), sufijo: '%', icono: '😊', texto: 'de nuestros clientes salen satisfechos' });
    else if (s && s.nps && s.alto >= 30) out.push({ tipo: 'dato', on: true, numero: Math.round(s.alto), sufijo: '%', icono: '⭐', texto: 'nos da un 9 o un 10' });
    if (r.plan.salud >= 65) out.push({ tipo: 'dato', on: true, numero: r.my, decimales: 1, sufijo: ` / ${f2(r.escala.max, 0)}`, icono: '⭐', texto: `de ${b(r.objetivo)} media en ${r.n} opiniones` });
    const k = extra.comentarios;
    if (k) {
      const col = k.columna, cand = r.usadas.map((f, i) => ({ t: String(f[col] || '').trim(), y: r.y[i] }))
        .filter(x => x.t.length >= 30 && x.t.length <= 150 && x.y >= r.my && !/(critica|queja|pero|aunque|mal|sucio)/.test(norm(x.t))).sort((a, b2) => b2.y - a.y || a.t.length - b2.t.length);
      if (cand[0]) out.push({ tipo: 'cita', on: true, texto: cand[0].t, sub: 'Lo que dicen nuestros clientes' });
    }
    out.push({ tipo: 'cierre', on: true, corta: true });
    return out;
  }

  // ---------- Dibujo de un fotograma ----------
  const suave = p => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  function lineas(c, texto, ancho) {
    const ps = String(texto).split(/\s+/), out = []; let l = '';
    ps.forEach(p => { const prueba = l ? l + ' ' + p : p; if (c.measureText(prueba).width > ancho && l) { out.push(l); l = p; } else l = prueba; });
    if (l) out.push(l); return out;
  }
  function textoCentrado(c, texto, x, y, ancho, alto, fuente, tam, color, maxLineas = 6) {
    let t = tam, ls;
    do { c.font = fuente.replace('{t}', t); ls = lineas(c, texto, ancho); t *= 0.92; } while (ls.length > maxLineas && t > 20);
    t /= 0.92; const lh = t * 1.18;
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    ls.forEach((l, i) => c.fillText(l, x, y + (i - (ls.length - 1) / 2) * lh));
    return ls.length * lh;
  }
  function brujula(c, x, y, r, est) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = est.acento; c.globalAlpha = 0.18; c.fill(); c.globalAlpha = 1;
    c.beginPath(); c.moveTo(0, -r * 0.75); c.lineTo(r * 0.22, 0); c.lineTo(0, r * 0.75); c.lineTo(-r * 0.22, 0); c.closePath(); c.fillStyle = est.acento; c.fill();
    c.beginPath(); c.arc(0, 0, r * 0.1, 0, Math.PI * 2); c.fillStyle = est.fondo[1]; c.fill();
    c.restore();
  }
  // ---------- Fotos y vídeos propios de fondo (con zoom lento) ----------
  function dibujarMedio(c, m, W, H, p) {
    const el = m.el, sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight;
    if (!sw || !sh) return false;
    const z = Math.max(W / sw, H / sh) * (1.04 + 0.08 * Math.min(1, Math.max(0, p))), dw = sw * z, dh = sh * z;
    c.drawImage(el, (W - dw) / 2 + (p - 0.5) * 0.03 * W, (H - dh) / 2, dw, dh);
    return true;
  }
  // ---------- Texto que aparece palabra a palabra, con la palabra actual resaltada (estilo TikTok) ----------
  function escribirW(c, texto, x, y, ancho, peso, tam, color, maxL = 4, il = 1.05, lt = 99, ac = color, bg = '#000') {
    if (!op.subtitulos) return escribir(c, texto, x, y, ancho, peso, tam, color, maxL, il);
    const { ls, t } = ajustar(c, texto, peso, tam, ancho, maxL);
    const n = ls.join(' ').split(/\s+/).length, vel = Math.min(0.2, 1.3 / Math.max(1, n)), ini = 0.3, sp = c.measureText(' ').width;
    c.textAlign = 'left'; c.textBaseline = 'top';
    let k = 0;
    ls.forEach((l, li) => {
      let xx = x; const yy = y + li * t * il;
      l.split(' ').forEach(w => {
        const tw = c.measureText(w).width, ti = ini + k * vel, p = (lt - ti) / 0.2;
        if (p > 0) {
          const sc = Math.max(0.01, Math.min(1.06, rebote(Math.min(1, p)))), actual = lt - ti < vel * 1.6 && k < n;
          c.save(); c.translate(xx + tw / 2, yy + t / 2); c.scale(sc, sc);
          if (actual) { const pd = t * 0.14; c.fillStyle = ac; c.beginPath(); c.roundRect(-tw / 2 - pd, -t * 0.56, tw + 2 * pd, t * 1.12, t * 0.18); c.fill(); c.fillStyle = bg; }
          else c.fillStyle = color;
          c.fillText(w, -tw / 2, -t / 2); c.restore();
        }
        xx += tw + sp; k++;
      });
    });
    return ls.length * t * il;
  }
  let escO = {};
  const lista = () => op.modo === 'wrapped' ? escW : op.modo === 'historia' ? escH : (escO[op.modo] || []);
  const activas = () => lista().filter(e => e.on && (!op.corta || e.corta));
  function situar(t) {
    const a = activas(); let ini = 0;
    for (let k = 0; k < a.length; k++) { const d = (a[k].barras || 1) * DUR; if (t < ini + d || k === a.length - 1) return { e: a[k], k, ini, d, a }; ini += d; }
    return null;
  }
  function fotograma(c, t, W, H) { return op.modo === 'historia' ? fotogramaH(c, t, W, H) : fotogramaW(c, t, W, H); }
  function fotogramaH(c, t, W, H) {
    const est = ESTILOS[op.estilo], act = activas(), n = act.length, total = n * DUR;
    const u = Math.min(W, H) / 1080, vertical = H > W;
    // Fondo con dos manchas de luz que se mueven despacio
    const g = c.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, est.fondo[0]); g.addColorStop(1, est.fondo[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (medios.length && n) { const iM = Math.max(0, Math.min(n - 1, Math.floor(Math.max(0, t) / DUR))); if (dibujarMedio(c, medios[iM % medios.length], W, H, (t - iM * DUR) / DUR)) { c.globalAlpha = 0.62; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
    [[0.8 + 0.08 * Math.sin(t * 0.6), 0.15 + 0.05 * Math.cos(t * 0.5), 0.55], [0.15 + 0.06 * Math.cos(t * 0.4), 0.85 + 0.04 * Math.sin(t * 0.7), 0.45]].forEach(([px, py, rr]) => {
      const rg = c.createRadialGradient(px * W, py * H, 0, px * W, py * H, rr * Math.max(W, H));
      rg.addColorStop(0, est.acento + '40'); rg.addColorStop(1, est.acento + '00'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    });
    if (!n) return;
    t = Math.max(0, t);
    const i = Math.max(0, Math.min(n - 1, Math.floor(t / DUR))), p = Math.min(1, (t - i * DUR) / DUR), e = act[i];
    // Barras de progreso tipo historia
    const m = 40 * u, hueco = 10 * u, bw = (W - 2 * m - hueco * (n - 1)) / n;
    act.forEach((_, k) => {
      c.fillStyle = est.texto; c.globalAlpha = 0.25; c.fillRect(m + k * (bw + hueco), m, bw, 6 * u);
      c.globalAlpha = 0.95; c.fillRect(m + k * (bw + hueco), m, bw * (k < i ? 1 : k === i ? p : 0), 6 * u);
    });
    c.globalAlpha = 1;
    // Marca arriba
    if (e.tipo !== 'cierre') { Marca.emblema(c, m + 26 * u, m + 60 * u, 26 * u, { fondo: est.fondo[0] }); c.font = `600 ${30 * u}px ${SANS}`; c.fillStyle = est.texto; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(marcaN(), m + 64 * u, m + 60 * u); }
    // Entrada y salida de la escena
    const entra = suave(p / 0.22), sale = i < n - 1 ? 1 - suave((p - 0.9) / 0.1) : 1;
    c.save(); c.globalAlpha = entra * sale; c.translate(0, (1 - entra) * 60 * u);
    const cx = W / 2, cy = H / 2, ancho = W - (vertical ? 160 : 260) * u;
    if (e.tipo === 'gancho') {
      textoCentrado(c, e.texto, cx, cy - 40 * u, ancho, H, `400 {t}px ${SERIF}`, 96 * u, est.texto, 5);
      c.globalAlpha *= suave((p - 0.25) / 0.2);
      textoCentrado(c, e.sub, cx, cy + (vertical ? 260 : 190) * u, ancho, H, `500 {t}px ${SANS}`, 40 * u, est.acento, 2);
    } else if (e.tipo === 'dato') {
      if (e.icono) { c.font = `${110 * u}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.icono, cx, cy - (vertical ? 360 : 300) * u); }
      const v = e.numero * suave(p / 0.5);
      const num = (e.decimales ? f2(v, e.decimales) : Math.round(v).toLocaleString('es-ES')) + (e.sufijo === '%' ? ' %' : '');
      c.font = `400 ${(vertical ? 300 : 250) * u}px ${SERIF}`; c.fillStyle = est.acento; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(num, cx, cy - 60 * u);
      if (e.sufijo && e.sufijo !== '%') { c.font = `500 ${54 * u}px ${SANS}`; c.fillStyle = est.suave; c.fillText(e.sufijo.trim(), cx, cy + 90 * u); }
      textoCentrado(c, e.texto, cx, cy + (e.sufijo && e.sufijo !== '%' ? 220 : 170) * u, ancho, H, `600 {t}px ${SANS}`, 58 * u, est.texto, 3);
    } else if (e.tipo === 'cita') {
      c.font = `400 ${260 * u}px ${SERIF}`; c.fillStyle = est.acento; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('“', cx, cy - (vertical ? 380 : 300) * u);
      textoCentrado(c, e.texto, cx, cy - 20 * u, ancho, H, `italic 400 {t}px ${SERIF}`, 66 * u, est.texto, vertical ? 7 : 4);
      textoCentrado(c, '— ' + e.sub, cx, cy + (vertical ? 330 : 250) * u, ancho, H, `500 {t}px ${SANS}`, 34 * u, est.suave, 1);
    } else if (e.tipo === 'cierre') {
      const lat = 1 + 0.04 * Math.sin(p * Math.PI * 4);
      Marca.emblema(c, cx, cy - (vertical ? 300 : 230) * u, 90 * u, { fondo: est.fondo[0] });
      textoCentrado(c, marcaN(), cx, cy - 20 * u, ancho, H, `400 {t}px ${SERIF}`, 120 * u, est.texto, 2);
      const cta = op.cta || 'Descúbrenos';
      c.font = `700 ${46 * u}px ${SANS}`; const tw = c.measureText(cta).width + 110 * u, th = 110 * u, by = cy + (vertical ? 200 : 160) * u;
      c.save(); c.translate(cx, by); c.scale(lat, lat);
      c.fillStyle = est.acento; c.beginPath(); c.roundRect(-tw / 2, -th / 2, tw, th, th / 2); c.fill();
      c.fillStyle = est.fondo[1]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cta, 0, 2 * u); c.restore();
    }
    c.restore();
    // Marca de agua pequeña
    c.globalAlpha = 0.5; c.font = `500 ${22 * u}px ${SANS}`; c.fillStyle = est.suave; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText('Datos de clientes analizados con la Brújula de marketing', W / 2, H - 40 * u); c.globalAlpha = 1;
    return total;
  }


  // ================= Vídeo tipo «Wrapped» =================
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const WPALS = {
    elegante: { n: 'Elegante', fino: true, lista: [
      { bg: '#0f1b2d', fg: '#ffffff', ac: '#d9b26f', ac2: '#8fa8c8' },
      { bg: '#efe7da', fg: '#1b1b1b', ac: '#b4532a', ac2: '#0f1b2d' },
      { bg: '#12372a', fg: '#ffffff', ac: '#e8d7a8', ac2: '#7fb59a' },
      { bg: '#e9edf2', fg: '#0f1b2d', ac: '#2d4a7a', ac2: '#d9b26f' },
      { bg: '#b4532a', fg: '#ffffff', ac: '#f3e3c3', ac2: '#0f1b2d' },
      { bg: '#2b2440', fg: '#ffffff', ac: '#cdb8ff', ac2: '#d9b26f' }] },
    marca: { n: 'Colores de la brújula', fino: true, lista: [
      { bg: '#1d1147', fg: '#ffffff', ac: '#c8f560', ac2: '#b9a6ff' },
      { bg: '#f4f1fb', fg: '#1d1147', ac: '#6c3cf0', ac2: '#c8f560' },
      { bg: '#4b2aa8', fg: '#ffffff', ac: '#c8f560', ac2: '#e9e4fa' },
      { bg: '#e9e4fa', fg: '#2d1b69', ac: '#4b2aa8', ac2: '#6c3cf0' },
      { bg: '#2d1b69', fg: '#ffffff', ac: '#b9a6ff', ac2: '#c8f560' },
      { bg: '#120c2c', fg: '#ffffff', ac: '#c8f560', ac2: '#6c3cf0' }] },
    neon: { n: 'Neón (muy llamativo)', fino: false, lista: [
      { bg: '#121212', fg: '#ffffff', ac: '#c8f560', ac2: '#ff4fa3' },
      { bg: '#c8f560', fg: '#121212', ac: '#7b2ff7', ac2: '#ff4fa3' },
      { bg: '#ff4fa3', fg: '#121212', ac: '#fff36b', ac2: '#7b2ff7' },
      { bg: '#3d5afe', fg: '#ffffff', ac: '#ff7a1a', ac2: '#c8f560' },
      { bg: '#ff7a1a', fg: '#121212', ac: '#3d5afe', ac2: '#fff36b' },
      { bg: '#7b2ff7', fg: '#ffffff', ac: '#ff4fa3', ac2: '#c8f560' }] }
  };
  const PAL = () => op.paleta === 'kit' ? { n: 'Colores de tu marca', fino: true, lista: Marca.paletaVideo() } : (WPALS[op.paleta] || WPALS.elegante);
  const GENERICAS = new Set(['hotel', 'tienda', 'producto', 'servicio', 'cliente', 'clientes', 'todo', 'experiencia', 'estancia', 'lugar', 'sitio']);
  function crearWrapped(r, extra) {
    const out = [], obj = b(r.objetivo), xDe = n => r.X[r.cfg.factores.indexOf(n)] || [];
    const anio = r.evol ? r.evol.meses[r.evol.meses.length - 1].mes.slice(0, 4) : String(new Date().getFullYear());
    out.push({ tipo: 'w-intro', on: true, corta: true, anio, texto: 'Por qué venir, contado con datos' });
    out.push({ tipo: 'w-num', on: true, kicker: `Este ${anio}`, numero: r.n, texto: 'clientes nos contaron su experiencia' });
    const top = r.factores.filter(f => f.beta > 0 && !['Mejorar ya', 'Vigilar', 'Efecto negativo'].includes(f.grupo))
      .map(f => ({ f, pa: Extras.pctAlto(xDe(f.nombre)), t: Extras.temaDe(f.nombre) })).filter(x => x.pa && x.pa.pct >= 25)
      .sort((a, b2) => b2.pa.pct - a.pa.pct).slice(0, 3);
    if (top.length >= 2) out.push({ tipo: 'w-top', on: true, corta: true, barras: 2, texto: 'Lo que más les enamoró', items: top.map(x => ({ nombre: Datos.bonito(x.f.nombre), valor: `${Math.round(x.pa.pct)} %`, icono: x.t.icono, frase: x.pa.texto.includes('menciona') ? 'lo elogia' : 'le pone nota alta' })) });
    const s = r.satis;
    if (s && !s.nps && s.alto >= 50) out.push({ tipo: 'w-num', on: true, corta: true, kicker: 'Y lo mejor', numero: Math.round(s.alto), sufijo: ' %', texto: 'salió satisfecho' });
    else if (s && s.nps && s.alto >= 30) out.push({ tipo: 'w-num', on: true, kicker: 'Y lo mejor', numero: Math.round(s.alto), sufijo: ' %', texto: 'nos daría un 9 o un 10' });
    else if (r.plan.salud >= 65) out.push({ tipo: 'w-num', on: true, kicker: 'Nota media', numero: r.my, decimales: 1, sufijo: ` / ${f2(r.escala.max, 0)}`, texto: `en ${r.n} opiniones` });
    const tx = r.textos[0];
    if (tx) {
      const tallos = r.cfg.factores.map(n => norm(n).slice(0, 6));
      const w = tx.alto.find(x => !GENERICAS.has(x.palabra) && !tallos.some(tl => x.palabra.startsWith(tl)));
      if (w) out.push({ tipo: 'w-palabra', on: true, kicker: 'La palabra que más se repite', palabra: `«${w.palabra}»`, texto: `en el ${Math.round(w.pct)} % de las mejores opiniones` });
    }
    if (r.evol) {
      const m = [...r.evol.meses].filter(x => x.n >= 3).sort((a, b2) => b2.media - a.media)[0];
      if (m && m.media > r.my) out.push({ tipo: 'w-palabra', on: true, kicker: 'El mes en que más lo disfrutaron', palabra: MESES[Number(m.mes.slice(5, 7)) - 1] || m.mes, texto: `${obj} media de ${f2(m.media)}` });
    }
    const seg = r.segmentos.map(sg => ({ sg, g: sg.lista.filter(g => g.n >= 10 && !/^(no indicado|sin dato|otro|otros|na|n\/a|desconocido|-)$/i.test(String(g.grupo).trim()))[0] })).filter(x => x.g && x.g.media > r.my).sort((a, b2) => b2.g.media - a.g.media)[0];
    if (seg) out.push({ tipo: 'w-palabra', on: true, kicker: 'Quienes mejor lo pasan', palabra: String(seg.g.grupo), texto: `${obj} media de ${f2(seg.g.media)} en ${seg.g.n} opiniones` });
    const k = extra.comentarios;
    if (k) {
      const cand = r.usadas.map((f, i) => ({ t: String(f[k.columna] || '').trim(), y: r.y[i] }))
        .filter(x => x.t.length >= 30 && x.t.length <= 140 && x.y >= r.my && !/(critica|queja|pero|aunque|mal|sucio)/.test(norm(x.t))).sort((a, b2) => b2.y - a.y || a.t.length - b2.t.length);
      if (cand[0]) out.push({ tipo: 'w-cita', on: true, texto: cand[0].t, sub: 'Lo que dicen nuestros clientes' });
    }
    out.push({ tipo: 'w-resumen', on: true, barras: 2, texto: `Nuestro ${anio}` });
    out.push({ tipo: 'w-cta', on: true, corta: true, texto: '¿Te lo vas a perder?' });
    return out;
  }


  // ================= Más tipos de vídeo =================
  const MODOS = {
    wrapped: { n: 'Resumen del año (tipo Wrapped)', ayuda: 'Pantallas de colores con las cifras del año, como el Wrapped de Spotify.' },
    razones: { n: '3 razones para venir', ayuda: 'Formato lista: tres motivos con datos reales. Funciona muy bien para guardar y compartir.' },
    resenas: { n: 'Leyendo nuestras reseñas', ayuda: 'Las mejores opiniones aparecen como tarjetas con estrellas, una detrás de otra.' },
    pov: { n: 'POV (estilo TikTok)', ayuda: '«POV: llegas a…» con frases cortas. Queda mucho mejor con tus fotos o vídeos de fondo.' },
    quiz: { n: '¿Adivinas? (pregunta y respuesta)', ayuda: 'Una pregunta con opciones y luego la respuesta con el dato real. Hace que la gente lo vea hasta el final.' },
    noticia: { n: 'Última hora (tipo noticiario)', ayuda: 'Tus datos contados como titulares de telediario, con cinta de noticias abajo.' },
    mejoras: { n: 'Lo que hemos mejorado', ayuda: 'Transparencia: qué criticaron los clientes y qué se está haciendo. Publícalo solo cuando los cambios sean reales.' },
    historia: { n: 'Historia elegante', ayuda: 'Más sobria: degradado, cifras centradas y letra clásica.' }
  };
  const NOTICIA = [{ bg: '#0f1b2d', fg: '#ffffff', ac: '#e63946', ac2: '#ffd166' }, { bg: '#13243b', fg: '#ffffff', ac: '#e63946', ac2: '#ffd166' }];
  const FRASE_POV = { personal: 'y el personal te trata como en casa 🤝', comida: 'y la comida está de diez 🍽️', limpieza: 'y todo está impecable ✨', habitacion: 'y la habitación es otro nivel 🛏️',
    ubicacion: 'y lo tienes todo al lado 📍', instalaciones: 'y la piscina te está esperando 🏊', animacion: 'y por la noche hay fiesta 🎉', precio: 'y encima no te sale caro 💶', ruido: 'y duermes como un bebé 😴',
    wifi: 'y el wifi vuela 📶', envio: 'y te llega volando 📦', web: 'y comprar es facilísimo 💻', producto: 'y la calidad se nota ✨', otro: 'y todo te encanta 💛' };
  const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function puntosFuertes(r) {
    const xDe = n => r.X[r.cfg.factores.indexOf(n)] || [];
    return r.factores.filter(f => f.beta > 0 && !['Mejorar ya', 'Vigilar', 'Efecto negativo'].includes(f.grupo))
      .map(f => ({ f, pa: Extras.pctAlto(xDe(f.nombre)), t: Extras.temaDe(f.nombre) })).filter(x => x.pa && x.pa.pct >= 20).sort((a, b2) => b2.pa.pct - a.pa.pct);
  }
  const verboPara = s => s.cta === 'Compra ahora' ? 'comprar' : s.cta === 'Reserva tu mesa' ? 'venir a comer' : 'venir';
  const frasePct = x => x.pa.texto.includes('menciona') ? 'lo elogia' : x.pa.texto.includes('4 o 5') ? 'le pone 4 o 5' : 'le pone un 8 o más';
  function mejorOpinion(r, extra, n = 4) {
    const k = extra.comentarios; if (!k) return [];
    const seg = r.cfg.segmentos[0];
    return r.usadas.map((f, i) => ({ t: String(f[k.columna] || '').trim(), y: r.y[i], g: seg ? f[seg] : '' }))
      .filter(x => x.t.length >= 25 && x.t.length <= 170 && x.y >= r.my && !/(critica|queja|pero|aunque|mal|sucio)/.test(norm(x.t)))
      .sort((a, b2) => b2.y - a.y || a.t.length - b2.t.length).slice(0, n);
  }
  function crearOtros(r, extra) {
    const sec = sector(r, extra), fu = puntosFuertes(r), s = r.satis, obj = b(r.objetivo), cierre = texto => ({ tipo: 'w-cta', on: true, corta: true, texto });
    const out = {};
    // 3 razones
    const raz = fu.slice(0, 3).map(x => ({ titulo: Datos.bonito(x.f.nombre), icono: x.t.icono, dato: `El ${Math.round(x.pa.pct)} % de los clientes ${frasePct(x)}` }));
    if (raz.length < 3 && s && !s.nps && s.alto >= 50) raz.push({ titulo: 'Los clientes salen contentos', icono: '😊', dato: `El ${Math.round(s.alto)} % sale satisfecho` });
    if (raz.length < 3) raz.push({ titulo: 'Lo dicen los datos', icono: '📊', dato: `${r.n} opiniones reales analizadas` });
    out.razones = [{ tipo: 'r-intro', on: true, corta: true, texto: `razones para ${verboPara(sec)} a ${marcaN()}`, numero: raz.length },
      ...raz.map((x, i) => ({ tipo: 'r-razon', on: true, corta: i === 0, numero: i + 1, texto: x.titulo, sub: x.dato, icono: x.icono })), cierre('¿A qué esperas?')];
    // Reseñas
    const ops = mejorOpinion(r, extra), cinco = r.escala && r.escala.max <= 5;
    out.resenas = [{ tipo: 'v-intro', on: true, corta: true, texto: 'Leyendo nuestras reseñas', sub: '★★★★★' },
      ...ops.map((x, i) => ({ tipo: 'v-card', on: true, corta: i < 2, texto: x.t, estrellas: cinco ? Math.max(1, Math.min(5, Math.round(x.y))) : 5, quien: x.g ? `Cliente · ${x.g}` : 'Cliente verificado' })),
      { tipo: 'v-media', on: true, corta: true, numero: r.my, texto: `de ${obj} media en ${r.n} opiniones`, sufijo: cinco ? ' / 5' : ` / ${f2(r.escala.max, 0)}` }, cierre('¿Serás la próxima reseña?')];
    // POV
    out.pov = [{ tipo: 'p-frase', on: true, corta: true, texto: `POV: llegas a ${marcaN()}` },
      ...fu.slice(0, 4).map((x, i) => ({ tipo: 'p-frase', on: true, corta: i < 2, texto: FRASE_POV[x.t.id] || FRASE_POV.otro, sub: `(el ${Math.round(x.pa.pct)} % de los clientes ${frasePct(x)})` })),
      { tipo: 'p-frase', on: true, corta: true, texto: sec.cta === 'Compra ahora' ? 'y ya estás pidiendo otra vez 😅' : 'y ya no te quieres ir 😭' }, cierre(sec.cta === 'Compra ahora' ? '¿Te animas?' : '¿Te vienes?')];
    // Quiz
    const q = [];
    if (fu.length) {
      const otros = r.factores.filter(f => f.nombre !== fu[0].f.nombre).sort(() => 0.5 - Math.random()).slice(0, 2).map(f => Datos.bonito(f.nombre));
      const opciones = [Datos.bonito(fu[0].f.nombre), ...otros].sort();
      q.push({ tipo: 'q-pregunta', on: true, corta: true, barras: 2, texto: '¿Qué es lo que más valoran nuestros clientes?', opciones, buena: Datos.bonito(fu[0].f.nombre) });
      q.push({ tipo: 'q-respuesta', on: true, corta: true, texto: `¡${Datos.bonito(fu[0].f.nombre)}!`, sub: `El ${Math.round(fu[0].pa.pct)} % de los clientes ${frasePct(fu[0])}`, icono: fu[0].t.icono });
    }
    if (s && s.alto >= 30) {
      const v = Math.round(s.alto), ops2 = [v, Math.max(5, v - 23), Math.min(98, v + 19)].sort((a, b2) => a - b2);
      q.push({ tipo: 'q-pregunta', on: true, barras: 2, texto: s.nps ? '¿Cuántos nos darían un 9 o un 10?' : '¿Cuántos clientes salen satisfechos?', opciones: ops2.map(x => `${x} %`), buena: `${v} %` });
      q.push({ tipo: 'q-respuesta', on: true, texto: `¡El ${v} %!`, sub: 'Datos de clientes reales', icono: '🎯' });
    }
    out.quiz = [...q, cierre('Compruébalo tú')];
    // Noticia
    const n = [{ tipo: 'n-titular', on: true, corta: true, antetitulo: 'Última hora', texto: s && !s.nps && s.alto >= 50 ? `El ${Math.round(s.alto)} % de los clientes de ${marcaN()} sale satisfecho` : `${r.n} clientes opinan sobre ${marcaN()}` }];
    if (fu[0]) n.push({ tipo: 'n-titular', on: true, corta: true, antetitulo: 'Exclusiva', texto: `${Datos.bonito(fu[0].f.nombre)}, lo más valorado por el ${Math.round(fu[0].pa.pct)} % de los clientes` });
    if (r.evol) { const mm = [...r.evol.meses].filter(x => x.n >= 3).sort((a, b2) => b2.media - a.media)[0]; if (mm && mm.media > r.my) n.push({ tipo: 'n-titular', on: true, antetitulo: 'Récord', texto: `${MESES_L[+mm.mes.slice(5, 7) - 1] || mm.mes}, el mes con mejor nota: ${f2(mm.media)}` }); }
    if (fu[1]) n.push({ tipo: 'n-titular', on: true, antetitulo: 'Confirmado', texto: `Los clientes también destacan ${b(fu[1].f.nombre)}` });
    n.push({ tipo: 'n-titular', on: true, corta: true, antetitulo: 'Seguiremos informando', texto: `${op.cta || 'Descúbrelo'} en ${marcaN()}` });
    out.noticia = n;
    // Mejoras
    const flojos = r.factores.filter(f => f.grupo === 'Mejorar ya' || f.grupo === 'Vigilar').sort((a, b2) => b2.ganancia - a.ganancia).slice(0, 3);
    out.mejoras = [{ tipo: 'm-intro', on: true, corta: true, texto: 'Nos lo dijeron… y lo estamos cambiando', sub: `Escuchamos a ${r.n} clientes` },
      ...flojos.map((f, i) => ({ tipo: 'm-cambio', on: true, corta: i === 0, barras: 2, antes: `${Datos.bonito(f.nombre)} podía mejorar`, texto: Extras.temaDe(f.nombre).arreglar[0], icono: Extras.temaDe(f.nombre).icono })),
      cierre('Gracias por ayudarnos a mejorar')];
    if (!flojos.length) out.mejoras.splice(1, 0, { tipo: 'm-intro', on: true, texto: 'Ahora mismo no hay nada que falle mucho', sub: 'Seguimos escuchando cada opinión' });
    return out;
  }

  // Dibujo de los tipos nuevos (se llama desde fotogramaW con el contexto preparado)
  function dibujarOtros(c, e, z) {
    const { X, ancho, y0, u, W, H, lt, pal, P9, vertical, kicker } = z;
    if (e.tipo === 'r-intro') {
      const yN = y0 - 40 * u; c.font = `900 ${(vertical ? 620 : 420) * u}px ${SANS}`; c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top';
      const sc = Math.max(0.01, rebote(Math.min(1, (lt - 0.1) / 0.5))); c.save(); c.translate(X, yN); c.scale(sc, sc); c.fillText(String(e.numero), -20 * u, 0); c.restore();
      escribirW(c, e.texto, X, yN + (vertical ? 640 : 440) * u, ancho, P9, 100 * u, pal.fg, 4, 1.05, lt, pal.ac, pal.bg);
    } else if (e.tipo === 'r-razon') {
      c.save(); c.font = `900 ${(vertical ? 520 : 380) * u}px ${SANS}`; c.lineWidth = 8 * u; c.strokeStyle = pal.ac; c.textAlign = 'right'; c.textBaseline = 'top'; c.globalAlpha *= 0.9;
      c.strokeText(String(e.numero), W - 60 * u, y0 - 60 * u); c.restore();
      c.font = `${130 * u}px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(e.icono, X, y0 + (vertical ? 300 : 150) * u);
      const h = escribirW(c, e.texto, X, y0 + (vertical ? 480 : 310) * u, ancho, P9, 120 * u, pal.fg, 3, 1.02, lt, pal.ac, pal.bg);
      escribir(c, e.sub, X, y0 + (vertical ? 520 : 340) * u + h, ancho, 600, 54 * u, pal.fg, 3);
    } else if (e.tipo === 'v-intro') {
      escribirW(c, e.texto, X, y0 + 60 * u, ancho, P9, 130 * u, pal.fg, 3, 1.02, lt, pal.ac, pal.bg);
      const n = Math.min(5, Math.floor((lt - 0.6) / 0.15) + 1);
      c.font = `${110 * u}px ${SANS}`; c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top'; if (n > 0) c.fillText('★'.repeat(n), X, y0 + (vertical ? 560 : 420) * u);
    } else if (e.tipo === 'v-card' || e.tipo === 'v-media') {
      if (e.tipo === 'v-media') {
        kicker('En resumen', y0);
        const v = e.numero * suave((lt - 0.3) / 1.1); c.font = `${P9} ${(vertical ? 360 : 260) * u}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'top';
        c.fillText(f2(v, 1), X - 10 * u, y0 + 80 * u); const tw = c.measureText(f2(e.numero, 1)).width;
        escribir(c, e.sufijo.trim(), X + tw + 10 * u, y0 + (vertical ? 260 : 190) * u, ancho - tw, 800, 70 * u, pal.fg, 1);
        escribir(c, e.texto, X, y0 + (vertical ? 500 : 380) * u, ancho, 700, 60 * u, pal.fg, 3); return;
      }
      // Tarjeta tipo reseña de Google
      const cw = Math.min(ancho + 60 * u, W - 100 * u), cx0 = (W - cw) / 2, cy0 = y0 + 20 * u, P0 = 50 * u, inner = cw - 2 * P0;
      c.font = `500 ${58 * u}px ${SANS}`;
      const { ls, t } = ajustar(c, `«${e.texto}»`, 600, 58 * u, inner, vertical ? 8 : 4);
      const ch = P0 * 2 + 150 * u + ls.length * t * 1.25 + 30 * u;
      const pe = rebote(Math.min(1, Math.max(0, (lt - 0.1) / 0.5)));
      c.save(); c.translate(W / 2, cy0 + ch / 2); c.rotate((1 - pe) * 0.08); c.scale(0.85 + 0.15 * pe, 0.85 + 0.15 * pe); c.translate(-W / 2, -(cy0 + ch / 2));
      c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 16 * u; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(cx0, cy0, cw, ch, 36 * u); c.fill(); c.shadowColor = 'transparent';
      const inicial = (e.quien.replace('Cliente · ', '').trim()[0] || 'C').toUpperCase();
      c.fillStyle = pal.ac2 === '#ffffff' ? pal.bg : pal.bg; c.beginPath(); c.arc(cx0 + P0 + 40 * u, cy0 + P0 + 40 * u, 40 * u, 0, Math.PI * 2); c.fill();
      c.font = `800 ${40 * u}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(inicial, cx0 + P0 + 40 * u, cy0 + P0 + 42 * u);
      c.font = `700 ${36 * u}px ${SANS}`; c.fillStyle = '#1b1b1b'; c.textAlign = 'left'; c.fillText(e.quien, cx0 + P0 + 100 * u, cy0 + P0 + 22 * u);
      const nE = Math.min(e.estrellas, Math.max(0, Math.floor((lt - 0.3) / 0.12) + 1));
      c.font = `${40 * u}px ${SANS}`; c.fillStyle = '#f5b301'; c.fillText('★'.repeat(nE), cx0 + P0 + 100 * u, cy0 + P0 + 68 * u); c.fillStyle = '#d6d6d6'; c.fillText('★'.repeat(5 - e.estrellas), cx0 + P0 + 100 * u + c.measureText('★'.repeat(e.estrellas)).width, cy0 + P0 + 68 * u);
      // texto que se va escribiendo (como si se leyera)
      const total_ = ls.join(' ').length, vis = Math.floor(total_ * Math.min(1, Math.max(0, (lt - 0.5) / Math.max(0.8, z.d - 1.2)))); let cuenta = 0;
      c.font = `600 ${t}px ${SANS}`; c.fillStyle = '#222222'; c.textAlign = 'left'; c.textBaseline = 'top';
      ls.forEach((l, i) => { const quedan = Math.max(0, Math.min(l.length, vis - cuenta)); if (quedan) c.fillText(l.slice(0, quedan), cx0 + P0, cy0 + P0 + 150 * u + i * t * 1.25); cuenta += l.length + 1; });
      c.restore();
    } else if (e.tipo === 'p-frase') {
      // Rótulos tipo TikTok: frase centrada con fondo por línea
      c.font = `800 ${86 * u}px ${SANS}`;
      const { ls, t } = ajustar(c, e.texto, 800, 86 * u, W - 200 * u, 4);
      const yC = H * (vertical ? 0.42 : 0.45) - ls.length * t * 0.65;
      ls.forEach((l, i) => {
        const pi = rebote(Math.min(1, Math.max(0, (lt - 0.15 - i * 0.12) / 0.35))); if (pi <= 0) return;
        const tw = c.measureText(l).width, pd = 26 * u, yy = yC + i * t * 1.3;
        c.save(); c.translate(W / 2, yy + t / 2); c.scale(pi, pi);
        c.fillStyle = 'rgba(255,255,255,.96)'; c.beginPath(); c.roundRect(-tw / 2 - pd, -t * 0.62, tw + 2 * pd, t * 1.24, 18 * u); c.fill();
        c.fillStyle = '#111111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l, 0, 2 * u); c.restore();
      });
      if (e.sub) { c.globalAlpha *= suave((lt - 0.8) / 0.4); c.font = `600 ${38 * u}px ${SANS}`; c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(e.sub, W / 2, yC + ls.length * t * 1.3 + 30 * u); }
    } else if (e.tipo === 'q-pregunta' || e.tipo === 'q-respuesta') {
      if (e.tipo === 'q-respuesta') {
        c.font = `${200 * u}px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'top'; const sc = Math.max(0.01, rebote(Math.min(1, lt / 0.5)));
        c.save(); c.translate(X + 100 * u, y0 + 100 * u); c.scale(sc, sc); c.fillText(e.icono, -100 * u, -100 * u); c.restore();
        const h = escribir(c, e.texto, X, y0 + 280 * u, ancho, P9, 130 * u, pal.fg, 3, 1.02);
        escribir(c, e.sub, X, y0 + 320 * u + h, ancho, 600, 56 * u, pal.fg, 3); return;
      }
      const h = escribirW(c, e.texto, X, y0, ancho, P9, 88 * u, pal.fg, 4, 1.05, lt, pal.ac, pal.bg);
      const revela = lt > z.d * 0.62, fila = (vertical ? 170 : 120) * u;
      e.opciones.forEach((o, i) => {
        const pi = rebote(Math.min(1, Math.max(0, (lt - 0.8 - i * 0.2) / 0.35))); if (pi <= 0) return;
        const y = y0 + h + 70 * u + i * fila, ok = o === e.buena, w_ = W - 2 * X;
        c.save(); c.globalAlpha *= Math.min(1, pi) * (revela && !ok ? 0.35 : 1);
        c.fillStyle = revela && ok ? pal.ac : 'rgba(255,255,255,.14)'; c.strokeStyle = pal.fg; c.lineWidth = 4 * u;
        c.beginPath(); c.roundRect(X, y, w_ * pi, fila - 30 * u, 24 * u); c.fill(); if (!(revela && ok)) c.stroke();
        c.font = `800 ${54 * u}px ${SANS}`; c.fillStyle = revela && ok ? pal.bg : pal.fg; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(`${'ABC'[i]}   ${o}${revela && ok ? '  ✓' : ''}`, X + 36 * u, y + (fila - 30 * u) / 2); c.restore();
      });
      if (!revela) { const cuenta = Math.ceil((z.d * 0.62 - lt) / (z.d * 0.62 / 3)); if (lt > 1.2 && cuenta >= 1 && cuenta <= 3) { c.font = `900 ${120 * u}px ${SANS}`; c.fillStyle = pal.ac; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText(String(cuenta), W - X, y0 + h + 70 * u + 3 * fila); } }
    } else if (e.tipo === 'n-titular') {
      const yb = y0 + (vertical ? 200 : 60) * u;
      const pi = suave((lt - 0.1) / 0.35);
      c.font = `900 ${56 * u}px ${SANS}`; const anchoB = Math.min(W, c.measureText(e.antetitulo.toUpperCase()).width + X + 60 * u);
      c.fillStyle = '#e63946'; c.fillRect(0, yb, anchoB * pi, 100 * u); c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(e.antetitulo.toUpperCase(), X, yb + 52 * u);
      c.fillStyle = '#ffffff'; c.globalAlpha *= suave((lt - 0.35) / 0.4);
      const h = escribir(c, e.texto, X, yb + 150 * u, ancho, 900, 96 * u, '#ffffff', 5, 1.08);
      c.fillStyle = '#ffd166'; c.fillRect(X, yb + 180 * u + h, 140 * u, 10 * u);
    } else if (e.tipo === 'm-intro') {
      escribirW(c, e.texto, X, y0 + 40 * u, ancho, P9, 116 * u, pal.fg, 4, 1.03, lt, pal.ac, pal.bg);
      escribir(c, e.sub, X, y0 + (vertical ? 620 : 420) * u, ancho, 600, 56 * u, pal.fg, 2);
    } else if (e.tipo === 'm-cambio') {
      kicker('Lo que nos dijeron', y0);
      c.font = `${100 * u}px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(e.icono, X, y0 + 70 * u);
      const ha = escribir(c, e.antes, X, y0 + 200 * u, ancho, 800, 78 * u, pal.fg, 2);
      const pt = suave((lt - 1.2) / 0.4);                                   // tachado
      if (pt > 0) { c.save(); c.strokeStyle = pal.ac; c.lineWidth = 10 * u; c.beginPath(); c.moveTo(X, y0 + 200 * u + ha * 0.5); c.lineTo(X + ancho * 0.9 * pt, y0 + 200 * u + ha * 0.45); c.stroke(); c.restore(); }
      const pa = suave((lt - 1.8) / 0.5);
      if (pa > 0) { c.save(); c.globalAlpha *= pa; c.translate(0, (1 - pa) * 40 * u); kicker('Lo que estamos haciendo', y0 + 300 * u + ha); escribir(c, '✓ ' + e.texto, X, y0 + 380 * u + ha, ancho, 800, 70 * u, pal.fg, 5); c.restore(); }
    }
  }

  const rebote = p => { p = Math.min(1, Math.max(0, p)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  function ajustar(c, texto, peso, tam, ancho, maxL) {
    let t = tam, ls;
    do { c.font = `${peso} ${t}px ${SANS}`; ls = lineas(c, texto, ancho); t *= 0.93; } while ((ls.length > maxL || ls.some(l => c.measureText(l).width > ancho)) && t > 18);
    t /= 0.93; c.font = `${peso} ${t}px ${SANS}`;
    return { ls, t };
  }
  function escribir(c, texto, x, y, ancho, peso, tam, color, maxL = 4, interlinea = 1.05) {
    const { ls, t } = ajustar(c, texto, peso, tam, ancho, maxL);
    c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'top';
    ls.forEach((l, i) => c.fillText(l, x, y + i * t * interlinea));
    return ls.length * t * interlinea;
  }
  function estrella(c, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.restore();
  }
  function formasFinas(c, k, pal, t, e, W, H, u) {
    const v = k % 4, hz = W > H * 1.2, cx = hz ? W * 0.8 : W * 0.78, cy = hz ? H * 0.5 : H * 0.8, R0 = (hz ? 260 : 300) * u * e;
    c.save(); c.lineCap = 'round';
    if (v === 0) {
      c.strokeStyle = pal.ac; c.lineWidth = 6 * u; c.beginPath(); c.arc(cx, cy, R0, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 0.5; c.beginPath(); c.arc(cx + 40 * u * Math.sin(t * 0.7), cy - 30 * u, Math.max(0, R0 * 0.7), 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1; c.fillStyle = pal.ac2; c.beginPath(); c.arc(cx - R0 * 0.9, cy + R0 * 0.55, 26 * u * e, 0, Math.PI * 2); c.fill();
    } else if (v === 1) {
      c.strokeStyle = pal.ac; c.lineWidth = 5 * u; c.globalAlpha = 0.8;
      for (let j = 0; j < 7; j++) { const y = cy - R0 + j * R0 * 0.32 + 10 * u * Math.sin(t + j); c.beginPath(); c.moveTo(cx - R0 * (0.4 + j * 0.08), y); c.lineTo(cx + R0, y); c.stroke(); }
    } else if (v === 2) {
      c.strokeStyle = pal.ac; c.lineWidth = 5 * u;
      for (let j = 0; j < 4; j++) { c.globalAlpha = 1 - j * 0.2; c.beginPath(); c.arc(cx, cy, Math.max(0, R0 * (0.35 + j * 0.22) + 6 * u * Math.sin(t * 1.6 + j) * e), 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = pal.ac2; estrella(c, cx - R0 * 1.05, cy - R0 * 0.75, 40 * u * e, t * 0.5);
    } else {
      c.strokeStyle = pal.ac; c.lineWidth = 7 * u; c.beginPath(); c.arc(cx, cy, R0, Math.PI * (0.9 + 0.05 * Math.sin(t)), Math.PI * 2.1 * e); c.stroke();
      c.fillStyle = pal.ac; c.beginPath(); c.arc(cx, cy, R0 * 0.18, 0, Math.PI * 2); c.fill();
      c.fillStyle = pal.ac2; c.globalAlpha = 0.85; c.beginPath(); c.arc(cx - R0 * 0.8, cy - R0 * 0.8, 18 * u * e, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  function formas(c, k, pal, t, ent, W, H, u) {
    const v = k % 4, e = Math.max(0, rebote(ent));
    if (PAL().fino) return formasFinas(c, k, pal, t, e, W, H, u);
    c.save();
    if (W > H * 1.2) {                       // horizontal: las formas van en la parte derecha, lejos del texto
      c.beginPath(); c.rect(W * 0.62, 0, W, H); c.clip();
      if (v === 0) {
        c.fillStyle = pal.ac; c.beginPath(); c.arc(W * 0.84 + 20 * u * Math.sin(t), H * 0.5, 300 * u * e, 0, Math.PI * 2); c.fill();
        c.fillStyle = pal.ac2; c.beginPath(); c.arc(W * 0.68, H * 0.86, 110 * u * e, 0, Math.PI * 2); c.fill();
      } else if (v === 1) {
        c.translate(W * 0.81, H * 0.5); c.rotate(-0.35); c.fillStyle = pal.ac;
        for (let j = -4; j <= 4; j++) { const y = j * 140 * u + ((t * 80 * u) % (140 * u)); c.fillRect(-260 * u * e, y, 520 * u * e, 64 * u); }
      } else if (v === 2) {
        c.strokeStyle = pal.ac; c.lineWidth = 30 * u;
        for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(W * 0.83, H * 0.58, (80 + j * 80 + 14 * Math.sin(t * 2 + j)) * u * e, 0, Math.PI * 2); c.stroke(); }
        c.fillStyle = pal.ac2; estrella(c, W * 0.69, H * 0.22, 90 * u * e, t * 0.8);
      } else {
        c.fillStyle = pal.ac; estrella(c, W * 0.82, H * 0.5, 250 * u * e, -t * 0.5);
        c.fillStyle = pal.ac2; c.beginPath(); c.ellipse(W * 0.7, H * 0.92, 200 * u * e, 110 * u * e, 0.3 + 0.1 * Math.sin(t), 0, Math.PI * 2); c.fill();
      }
      c.restore(); return;
    }
    if (W <= H * 1.2 && H < W * 1.2) { c.translate(W / 2, H); c.scale(0.7, 0.7); c.translate(-W / 2, -H); }   // cuadrado: formas más pequeñas
    if (v === 0) {
      c.fillStyle = pal.ac; c.beginPath(); c.arc(W * 0.92 + 30 * u * Math.sin(t), H * 0.86, 330 * u * e, 0, Math.PI * 2); c.fill();
      c.fillStyle = pal.ac2; c.beginPath(); c.arc(W * 0.12, H * 0.93 + 20 * u * Math.cos(t * 1.3), 150 * u * e, 0, Math.PI * 2); c.fill();
    } else if (v === 1) {
      c.translate(W * 0.5, H * 0.92); c.rotate(-0.35); c.fillStyle = pal.ac;
      for (let j = -6; j <= 6; j++) { const x = j * 150 * u + ((t * 90 * u) % (150 * u)); c.fillRect(x, -110 * u * e, 70 * u, 220 * u * e); }
    } else if (v === 2) {
      c.strokeStyle = pal.ac; c.lineWidth = 34 * u;
      for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(W * 0.05, H * 0.95, (120 + j * 95 + 18 * Math.sin(t * 2 + j)) * u * e, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = pal.ac2; estrella(c, W * 0.86, H * 0.84, 120 * u * e, t * 0.8);
    } else {
      c.fillStyle = pal.ac; estrella(c, W * 0.85, H * 0.88, 230 * u * e, -t * 0.5);
      c.fillStyle = pal.ac2; c.beginPath(); c.ellipse(W * 0.18, H * 0.97, 260 * u * e, 150 * u * e, 0.3 + 0.1 * Math.sin(t), 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  function fotogramaW(c, t, W, H) {
    const s = situar(t); if (!s) return;
    const { e, k, ini, d, a } = s, u = Math.min(W, H) / 1080, vertical = H > W;
    const LP = op.modo === 'noticia' ? NOTICIA : PAL().lista, pal = LP[k % LP.length], prev = LP[(k + LP.length - 1) % LP.length], lt = t - ini, fino = PAL().fino, P9 = fino ? 800 : 900;
    const sinFormas = op.modo === 'pov' || op.modo === 'noticia' || op.modo === 'resenas';
    // Transición: el color nuevo entra en un círculo que crece desde una esquina
    const rv = k === 0 ? 1 : suave(lt / 0.45), cxr = k % 2 ? 0 : W, cyr = k % 2 ? H : 0;
    c.fillStyle = prev.bg; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.arc(cxr, cyr, rv * Math.hypot(W, H) * 1.02, 0, Math.PI * 2); c.clip();
    c.fillStyle = pal.bg; c.fillRect(0, 0, W, H);
    if (medios.length && e.tipo !== 'w-resumen' && dibujarMedio(c, medios[k % medios.length], W, H, lt / d)) { c.globalAlpha = op.modo === 'pov' ? 0.25 : 0.6; c.fillStyle = op.modo === 'pov' ? '#000000' : pal.bg; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (!sinFormas) formas(c, k, pal, t, Math.min(1, lt / 0.7), W, H, u);
    if (op.modo === 'noticia') { c.save(); c.globalAlpha = 0.08; c.strokeStyle = '#ffffff'; c.lineWidth = 2 * u; for (let gx = 0; gx < W; gx += 60 * u) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); } c.restore(); }
    // Barras de progreso
    const m = 40 * u, hueco = 10 * u, totalD = a.reduce((x, y) => x + (y.barras || 1) * DUR, 0); let x0 = m;
    a.forEach((y, j) => {
      const bw = (W - 2 * m - hueco * (a.length - 1)) * ((y.barras || 1) * DUR) / totalD;
      c.fillStyle = pal.fg; c.globalAlpha = 0.25; c.fillRect(x0, m, bw, 6 * u);
      c.globalAlpha = 0.95; c.fillRect(x0, m, bw * (j < k ? 1 : j === k ? Math.min(1, lt / d) : 0), 6 * u); x0 += bw + hueco;
    });
    c.globalAlpha = 1;
    c.font = `800 ${30 * u}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(marcaN(), m, m + 52 * u);
    // Contenido
    const ent = suave((lt - 0.2) / 0.5), sal = k < a.length - 1 ? 1 - suave((lt - (d - 0.3)) / 0.3) : 1;
    c.globalAlpha = ent * sal; c.translate(0, (1 - ent) * 90 * u);
    const X = 90 * u, ancho = W > H * 1.2 ? W * 0.56 : W - 180 * u, y0 = vertical ? H * 0.21 : H * 0.17;
    const kicker = (txt, y) => escribir(c, txt, X, y, ancho, fino ? 600 : 800, 44 * u, pal.fg, 2);
    if (e.tipo === 'w-intro') {
      const ya = ajustar(c, e.anio, P9, (vertical ? 420 : 330) * u, ancho, 1); c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillText(e.anio, X - 12 * u, y0 + 60 * u);
      escribir(c, marcaN(), X, y0, ancho, 800, 50 * u, pal.fg, 1);
      escribirW(c, e.texto, X, y0 + 100 * u + ya.t, ancho, P9, 104 * u, pal.fg, 4, 1.05, lt, pal.ac, pal.bg);
    } else if (e.tipo === 'w-num') {
      const h = kicker(e.kicker, y0);
      const v = e.numero * suave((lt - 0.3) / 1.1);
      const num = (e.decimales ? f2(v, e.decimales) : Math.round(v).toLocaleString('es-ES')) + (e.sufijo === ' %' ? ' %' : '');
      const r1 = ajustar(c, num, P9, (vertical ? 400 : 300) * u, ancho, 1);
      c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(num, X - 10 * u, y0 + h + 30 * u);
      let y = y0 + h + 40 * u + r1.t;
      if (e.sufijo && e.sufijo !== ' %') { y += escribir(c, e.sufijo.trim(), X, y, ancho, 800, 70 * u, pal.fg, 1); }
      escribirW(c, e.texto, X, y + 20 * u, ancho, 800, 82 * u, pal.fg, 3, 1.05, lt - 0.8, pal.ac, pal.bg);
    } else if (e.tipo === 'w-top') {
      const h = kicker(e.texto, y0), fila = (vertical ? 230 : 170) * u;
      e.items.forEach((it, j) => {
        const pj = rebote(Math.min(1, Math.max(0, (lt - 0.5 - j * 0.55) / 0.45)));
        if (pj <= 0) return;
        const y = y0 + h + 60 * u + j * fila, esc_ = j === 0 ? 1.15 : 1;
        c.save(); c.globalAlpha *= Math.min(1, pj); c.translate((1 - pj) * -200 * u, 0);
        c.font = `${P9} ${110 * u * esc_}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(`#${j + 1}`, X, y);
        const xn = X + 200 * u * esc_;
        escribir(c, `${it.icono} ${it.nombre}`, xn, y + 4 * u, ancho - (xn - X), P9, 70 * u * esc_, pal.fg, 1);
        escribir(c, `${it.valor} ${it.frase}`, xn, y + 84 * u * esc_, ancho - (xn - X), 700, 42 * u, pal.fg, 1);
        c.restore();
      });
    } else if (e.tipo === 'w-palabra') {
      const h = kicker(e.kicker, y0);
      const hp = escribir(c, e.palabra, X, y0 + h + 60 * u, ancho, P9, (vertical ? 200 : 160) * u, pal.fg, 2, 1);
      escribirW(c, e.texto, X, y0 + h + 100 * u + hp, ancho, 700, 56 * u, pal.fg, 3, 1.05, lt - 0.5, pal.ac, pal.bg);
    } else if (e.tipo === 'w-cita') {
      c.font = `${P9} ${300 * u}px ${SERIF}`; c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('“', X - 20 * u, y0 - 60 * u);
      const hc = escribirW(c, e.texto, X, y0 + 200 * u, ancho, 800, 84 * u, pal.fg, vertical ? 7 : 4, 1.12, lt, pal.ac, pal.bg);
      escribir(c, '— ' + e.sub, X, y0 + 240 * u + hc, ancho, 600, 40 * u, pal.fg, 1);
    } else if (e.tipo === 'w-resumen') {
      // Tarjeta final para compartir
      const cw = Math.min(W - 120 * u, vertical ? W : 1100 * u), ch = vertical ? H * 0.56 : H * 0.8, cx0 = (W - cw) / 2, cy0 = vertical ? H * 0.19 : H * 0.12;
      const pe = rebote(Math.min(1, Math.max(0, (lt - 0.15) / 0.6)));
      c.save(); c.translate(W / 2, cy0 + ch / 2); c.scale(0.7 + 0.3 * pe, 0.7 + 0.3 * pe); c.translate(-W / 2, -(cy0 + ch / 2));
      const C0 = LP[0], tarjetaBg = pal.bg === C0.bg ? LP[2].bg : C0.bg, tFg = pal.bg === C0.bg ? LP[2].fg : C0.fg, tAc = pal.bg === C0.bg ? LP[2].ac : C0.ac, tAc2 = pal.bg === C0.bg ? LP[2].ac2 : C0.ac2;
      c.fillStyle = tarjetaBg; c.beginPath(); c.roundRect(cx0, cy0, cw, ch, 40 * u); c.fill();
      const P = 60 * u, IX = cx0 + P, IW = cw - 2 * P; let y = cy0 + P;
      y += escribir(c, marcaN(), IX, y, IW, P9, 64 * u, tFg, 1) + 4 * u;
      y += escribir(c, e.texto, IX, y, IW, 700, 40 * u, tAc, 1) + 36 * u;
      const topE = a.find(x => x.tipo === 'w-top'), nums = a.filter(x => x.tipo === 'w-num'), pals = a.filter(x => x.tipo === 'w-palabra');
      if (topE) {
        y += escribir(c, 'LO MÁS VALORADO', IX, y, IW, 800, 30 * u, tAc2, 1) + 10 * u;
        topE.items.forEach((it, j) => { y += escribir(c, `${j + 1}. ${it.nombre} · ${it.valor}`, IX, y, IW, 800, 52 * u, tFg, 1) + 8 * u; });
        y += 26 * u;
      }
      const datosR = [...nums.map(x => [x.decimales ? f2(x.numero, x.decimales) + (x.sufijo || '') : Math.round(x.numero).toLocaleString('es-ES') + (x.sufijo || ''), x.texto]), ...pals.map(x => [x.palabra, x.kicker.toLowerCase()])].slice(0, vertical ? 5 : 3);
      datosR.forEach(([v, txt]) => {
        if (y > cy0 + ch - 120 * u) return;
        escribir(c, v, IX, y, IW * 0.42, P9, 54 * u, tAc, 1);
        escribir(c, txt, IX + IW * 0.45, y + 8 * u, IW * 0.55, 600, 32 * u, tFg, 2, 1.15);
        y += 96 * u;
      });
      c.restore();
    } else if (e.tipo.length > 2 && e.tipo[1] === '-' && e.tipo[0] !== 'w') {
      dibujarOtros(c, e, { X, ancho, y0, u, W, H, lt, d, pal, P9, vertical, kicker });
    } else if (e.tipo === 'w-cta') {
      const h = escribirW(c, e.texto, X, y0 + 40 * u, ancho, P9, (vertical ? 150 : 120) * u, pal.fg, 4, 1, lt, pal.ac, pal.bg);
      Marca.emblema(c, X + 38 * u, y0 + 130 * u + h, 38 * u, { fondo: pal.bg });
      escribir(c, marcaN(), X + 96 * u, y0 + 100 * u + h, ancho - 96 * u, 800, 60 * u, pal.fg, 1);
      const cta = op.cta || 'Descúbrenos', lat = 1 + 0.05 * Math.sin(lt * Math.PI * 3.3);
      c.font = `${P9} ${50 * u}px ${SANS}`; const tw = c.measureText(cta).width + 120 * u, th = 120 * u, by = y0 + 260 * u + h;
      c.save(); c.translate(X + tw / 2, by + th / 2); c.scale(lat, lat);
      c.fillStyle = pal.fg; c.beginPath(); c.roundRect(-tw / 2, -th / 2, tw, th, th / 2); c.fill();
      c.fillStyle = pal.bg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cta, 0, 3 * u); c.restore();
    }
    c.restore();
    if (op.modo === 'noticia') {
      const yt = H * (vertical ? 0.74 : 0.84), hT = 76 * u;
      c.font = `900 ${34 * u}px ${SANS}`; const bE = c.measureText('EN DIRECTO').width + 48 * u;
      c.fillStyle = '#e63946'; c.fillRect(0, yt, bE, hT); c.fillStyle = '#ffffff'; c.fillRect(bE, yt, W - bE, hT);
      c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#ffffff'; c.fillText('EN DIRECTO', 24 * u, yt + hT / 2);
      const cinta = `${marcaN().toUpperCase()}  ·  DATOS DE ${r_n()} CLIENTES REALES  ·  ${String(op.cta || '').toUpperCase()}  ·  `;
      c.save(); c.beginPath(); c.rect(bE, yt, W - bE, hT); c.clip(); c.font = `800 ${32 * u}px ${SANS}`; c.fillStyle = '#0f1b2d';
      const cw_ = c.measureText(cinta).width, off = (t * 160 * u) % cw_; for (let x = bE + 20 * u - off; x < W; x += cw_) c.fillText(cinta, x, yt + hT / 2); c.restore();
    }
    c.globalAlpha = 0.55; c.font = `600 ${22 * u}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText('Datos de clientes reales analizados con la Brújula de marketing', W / 2, H - 36 * u); c.globalAlpha = 1;
  }

  // ---------- Animación de la vista previa ----------
  const total = () => activas().reduce((x, e) => x + (e.barras || 1) * DUR, 0);
  function bucle(ahora) {
    if (!lienzo) return;
    const T = total() || DUR;
    const t = Math.max(0, pausa ? tPausa : ((ahora - t0) / 1000));
    if (!grabando && !pausa && t >= T) t0 = ahora;
    fotograma(ctx, grabando ? Math.min(t, T - 0.001) : t % T, lienzo.width, lienzo.height);
    if (!grabando && op.zonas) zonas(ctx, lienzo.width, lienzo.height);
    const vt = grabando ? Math.min(t, T) : t % T, ii = (situar(vt)?.k ?? 0) + 1;
    cont.querySelector('[data-an-tiempo]').textContent = `${grabando ? '● Grabando · ' : ''}${f2(vt, 1)} s de ${f2(T, 1)} s · escena ${ii}`;
    raf = requestAnimationFrame(bucle);
  }
  // Zonas que tapan los botones y textos de cada red (solo en la vista previa, no salen en el vídeo)
  function zonas(c, W, H) {
    const z = REDES[op.red].zonas; if (!z.length) return;
    const u = Math.min(W, H) / 1080;
    c.save(); c.setLineDash([14 * u, 10 * u]); c.lineWidth = 3 * u;
    z.forEach(([x, y, w, h, nombre]) => {
      c.fillStyle = 'rgba(255,40,90,.16)'; c.fillRect(x * W, y * H, w * W, h * H); c.strokeStyle = 'rgba(255,40,90,.8)'; c.strokeRect(x * W, y * H, w * W, h * H);
      c.fillStyle = 'rgba(255,255,255,.95)'; c.font = `700 ${24 * u}px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'top';
      if (w > 0.3) c.fillText(`Lo tapa ${REDES[op.red].n}: ${nombre}`, x * W + 14 * u, y * H + 10 * u);
      else { c.save(); c.translate(x * W + 12 * u, (y + h) * H - 14 * u); c.rotate(-Math.PI / 2); c.fillText(nombre, 0, 0); c.restore(); }
    });
    c.restore();
  }
  function videosMedio(play) { medios.forEach(m => { if (m.tipo === 'video') { try { play ? m.el.play() : m.el.pause(); } catch (e) {} } }); }
  function arrancar() { videosMedio(true); parar(); if (!lienzo) return; t0 = performance.now() - (pausa ? tPausa * 1000 : 0); raf = requestAnimationFrame(bucle); }
  function parar() { if (raf) cancelAnimationFrame(raf); raf = null; videosMedio(false); }
  function ponerFormato() {
    const f = FORMATOS[op.formato]; lienzo.width = f.w; lienzo.height = f.h;
    lienzo.style.aspectRatio = `${f.w} / ${f.h}`;
  }

  // ---------- Grabar y descargar ----------
  async function grabar(boton) {
    if (grabando) return;
    if (!window.MediaRecorder || !lienzo.captureStream) return avisar('Este navegador no puede grabar vídeo. Prueba con Chrome o Edge.', true);
    try { await document.fonts.ready; } catch (e) {}
    const T = total(), stream = lienzo.captureStream(30);
    let ac = null;
    Musica.parar();
    if (op.musica !== 'ninguna' && (op.musica !== 'propia' || Musica.propia())) {
      try { ac = new AudioContext(); const dest = ac.createMediaStreamDestination(); await Musica.poner(ac, dest, T, op.musica, { desde: op.desde, vol: op.vol }); stream.addTrack(dest.stream.getAudioTracks()[0]); } catch (e) { ac = null; }
    }
    const tipos = ac ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,opus', 'video/webm;codecs=vp9,opus', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'];
    const mime = tipos.find(x => MediaRecorder.isTypeSupported(x));
    if (!mime) return avisar('Este navegador no puede grabar vídeo.', true);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 }), trozos = [];
    rec.ondataavailable = e => e.data.size && trozos.push(e.data);
    rec.onstop = () => {
      grabando = false; boton.disabled = false; boton.innerHTML = '⬇ Descargar vídeo';
      if (ac) ac.close();
      const ext = mime.includes('mp4') ? 'mp4' : 'webm', blob = new Blob(trozos, { type: mime.split(';')[0] });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${norm(marcaN()).replace(/[^a-z0-9]+/g, '-') || 'marca'}-${op.red}.${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      avisar(ext === 'mp4' ? 'Vídeo descargado en MP4' : 'Vídeo descargado en WebM. Para Instagram, conviértelo a MP4 o súbelo a TikTok o YouTube, que lo aceptan.');
    };
    grabando = true; pausa = false; boton.disabled = true; boton.textContent = '● Grabando…';
    medios.forEach(m => { if (m.tipo === 'video') { try { m.el.currentTime = 0; m.el.play(); } catch (e) {} } });
    t0 = performance.now(); parar(); raf = requestAnimationFrame(bucle);
    rec.start(250);
    setTimeout(() => rec.stop(), T * 1000 + 250);
  }
  function imagen() {
    const T = total();
    const ahora = pausa ? tPausa : ((performance.now() - t0) / 1000) % T;
    const s_ = situar(ahora), i = s_.k;
    const c2 = document.createElement('canvas'); c2.width = lienzo.width; c2.height = lienzo.height;
    fotograma(c2.getContext('2d'), s_.ini + s_.d * 0.85, c2.width, c2.height);
    c2.toBlob(bl => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = `imagen-escena-${i + 1}-${op.formato}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); avisar(`Imagen de la escena ${i + 1} descargada`); }, 'image/png');
  }
  let avisar = (t) => console.log(t);

  // ---------- Guion, textos y calendario ----------
  function guion(r) {
    const act = escH.filter(e => e.on), datos_ = act.filter(e => e.tipo === 'dato'), cita = act.find(e => e.tipo === 'cita');
    const l = []; let s = 0; const tramo = d => { const a = s; s += d; return `${a}-${s} s`; };
    l.push({ t: tramo(3), plano: 'Plano general llamativo del lugar o del producto', pantalla: '¿Qué es lo que más valoran nuestros clientes?', voz: 'Hemos preguntado a nuestros clientes qué es lo que más valoran.' });
    datos_.slice(0, 2).forEach(d => l.push({ t: tramo(4), plano: PLANOS[d.tema] || PLANOS.otro, pantalla: `${d.decimales ? f2(d.numero, d.decimales) : d.numero}${d.sufijo === '%' ? ' %' : d.sufijo || ''} ${d.texto}`, voz: `${d.decimales ? f2(d.numero, d.decimales) : d.numero}${d.sufijo === '%' ? ' por ciento' : ''} ${d.texto}.` }));
    if (cita) l.push({ t: tramo(4), plano: 'Cliente real sonriendo o su reseña en pantalla (con su permiso)', pantalla: `«${cita.texto}»`, voz: 'Y esto es lo que nos cuentan.' });
    l.push({ t: tramo(3), plano: 'Logo y lugar o producto de fondo', pantalla: `${marcaN()} · ${op.cta}`, voz: `${op.cta}. Te esperamos.` });
    return l;
  }
  function textos(r, sec) {
    const ds = escH.filter(e => e.on && e.tipo === 'dato'), d0 = ds[0], d1 = ds[1];
    const tags = [...new Set([...sec.tags, ...ds.map(d => '#' + norm(Datos.bonito(d.factor || '')).replace(/[^a-z0-9]/g, '')).filter(x => x.length > 2), '#opinionesreales'])].slice(0, 8).join(' ');
    const fr = d => `${d.decimales ? f2(d.numero, d.decimales) : d.numero}${d.sufijo === '%' ? ' %' : d.sufijo || ''} ${d.texto}`;
    const red = REDES[op.red], tg = [...new Set([...tags.split(' '), ...red.tags])].join(' ');
    const out = [];
    if (op.red === 'tiktok') out.push({ red: 'Texto para TikTok', texto: `POV: miras los datos de ${r.n} clientes y esto es lo que más valoran 👀 ${d0 ? `(${fr(d0)})` : ''}\n👉 ${op.cta}\n${tg.split(' ').slice(0, 5).join(' ')}` });
    else if (op.red === 'shorts' || op.red === 'youtube') {
      out.push({ red: 'Título', texto: `${d0 ? fr(d0).charAt(0).toUpperCase() + fr(d0).slice(1) : 'Lo que más valoran nuestros clientes'} | ${marcaN()}${op.red === 'shorts' ? ' #shorts' : ''}` });
      out.push({ red: 'Descripción', texto: `${r.n} clientes reales nos han dado su opinión y estos son los resultados.${d1 ? `\n✔ ${fr(d1)}.` : ''}\n\n👉 ${op.cta}: [pon aquí tu enlace]\n\n${tg}` });
    } else out.push({ red: 'Texto para Instagram', texto: `${d0 ? `✨ ${fr(d0)}.` : '✨ Nuestros clientes hablan por nosotros.'}${d1 ? `\n💬 Y ${fr(d1)}.` : ''}\n\nNo lo decimos nosotros: lo dicen ${r.n} opiniones de clientes reales.\n\n👉 ${op.cta} · ${marcaN()}\n\n${tags}` });
    out.push({ red: 'Historia con encuesta', texto: `Pregunta: ¿Qué es lo que más te gusta de ${marcaN()}?\nOpción A: ${d0 ? Datos.bonito(d0.factor || 'La experiencia') : 'La experiencia'}\nOpción B: ${d1 ? Datos.bonito(d1.factor || 'El trato') : 'El trato'}\n(Al día siguiente, compartir el resultado con el dato real de la brújula.)` });
    return out;
  }
  function calendario(r, extra) {
    const ds = escH.filter(e => e.on && e.tipo === 'dato'), d = k => ds[k % Math.max(1, ds.length)];
    const flojo = r.factores.filter(f => f.grupo === 'Mejorar ya').sort((a, b2) => b2.ganancia - a.ganancia)[0];
    const fr = x => x ? b(x.factor || x.texto) : 'la experiencia';
    return [
      ['Semana 1', `Reel con el vídeo de la brújula`, `Carrusel: «${ds.length || 3} datos de nuestros clientes»`, `Historia con encuesta sobre ${fr(d(0))}`],
      ['Semana 2', `Reel grabado con el guion (${fr(d(0))})`, 'Publicación con una opinión real de un cliente', 'Historia: detrás de las cámaras del equipo'],
      ['Semana 3', `Reel sobre ${fr(d(1))}`, flojo ? `Publicación «Estamos mejorando ${b(flojo.nombre)}»: contar los cambios` : 'Publicación con preguntas frecuentes', 'Historia: compartir fotos de clientes (con permiso)'],
      ['Semana 4', 'Reel con una oferta o ventaja para nuevos clientes', `Carrusel con el resultado de la encuesta de historias`, `Historia con cuenta atrás: «${op.cta}»`]
    ];
  }

  // ---------- Interfaz ----------
  function pintar(c, r, extra, opciones) {
    cont = c; datos = { r, extra }; avisar = opciones.avisar || avisar;
    const sec = sector(r, extra);
    if (!op.cta || op._auto) { op.cta = sec.cta; op._auto = true; }
    escH = crearEscenas(r, extra); escW = crearWrapped(r, extra); escO = crearOtros(r, extra);
    c.innerHTML = `<div class="an-cuerpo">
      <article class="tarjeta an-vista" data-no-imprimir>
        <div class="an-lienzo"><canvas data-an-lienzo aria-label="Vista previa del vídeo"></canvas></div>
        <div class="an-controles"><button type="button" class="icono" data-an-play title="Pausar o seguir" aria-label="Pausar o seguir">⏸</button><button type="button" class="icono" data-an-inicio title="Desde el principio" aria-label="Desde el principio">⟲</button><small data-an-tiempo></small></div>
      </article>
      <div>
        <article class="tarjeta">
          <h3>Tu vídeo</h3>
          <div class="an-campos">
            <label>Tipo de vídeo<select data-an="modo">${Object.entries(MODOS).map(([k, v]) => `<option value="${k}"${k === op.modo ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
            <label>¿Para dónde es?<select data-an="red">${Object.entries(REDES).map(([k, v]) => `<option value="${k}"${k === op.red ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
            <label>Nombre de la marca<input type="text" data-an-marca value="${esc(marcaN())}" maxlength="40"></label>
            <label>Llamada a la acción<input type="text" data-an="cta" value="${esc(op.cta)}" maxlength="30"></label>
            <label data-caja-paleta${op.modo === 'historia' || op.modo === 'noticia' ? ' hidden' : ''}>Colores<select data-an="paleta">${Object.entries(WPALS).map(([k, v]) => `<option value="${k}"${k === op.paleta ? ' selected' : ''}>${v.n}</option>`).join('')}<option value="kit"${op.paleta === 'kit' ? ' selected' : ''}>Colores de tu marca</option></select></label>
            <label data-caja-estilo${op.modo === 'historia' ? '' : ' hidden'}>Estilo<select data-an="estilo">${Object.entries(ESTILOS).map(([k, v]) => `<option value="${k}"${k === op.estilo ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
          </div>
          <p class="an-modo-ayuda" data-an-modo-ayuda>${MODOS[op.modo].ayuda}</p>
          <div class="an-red" data-an-red></div>
          <div class="an-opciones">
            <label class="an-check"><input type="checkbox" data-an="corta"${op.corta ? ' checked' : ''}> Versión corta (unos 15 s)</label>
            <label class="an-check"><input type="checkbox" data-an="subtitulos"${op.subtitulos ? ' checked' : ''}> Texto palabra a palabra (estilo TikTok)</label>
            <label class="an-check"><input type="checkbox" data-an="zonas"${op.zonas ? ' checked' : ''}> Ver lo que tapa la app (solo en la vista previa)</label>
          </div>
          <div class="an-medios"><b>📷 Tus fotos y vídeos</b><span data-an-medios-txt>${medios.length ? `${medios.length} archivo${medios.length > 1 ? 's' : ''} de fondo` : 'Opcional: salen de fondo en cada escena, con un zoom suave.'}</span>
            <label class="boton boton-suave peq" style="cursor:pointer">⬆ Subir<input type="file" accept="image/*,video/*" multiple data-an-medios hidden></label><button type="button" class="boton boton-suave peq" data-an-medios-quitar${medios.length ? '' : ' hidden'}>Quitar</button></div>
          <div class="an-musica"><label>🎵 Música<select data-an="musica">${Object.entries(Musica.ESTILOS).map(([k, v]) => `<option value="${k}"${k === op.musica ? ' selected' : ''}>${v.n}</option>`).join('')}<option value="propia"${op.musica === 'propia' ? ' selected' : ''}>Mi canción (subir MP3)…</option><option value="ninguna"${op.musica === 'ninguna' ? ' selected' : ''}>Sin música</option></select></label>
            <button type="button" class="boton boton-suave peq" data-an-escuchar>▶ Escuchar</button><input type="file" accept="audio/*" data-an-audio hidden><small data-an-cancion>${Musica.propia() ? '🎧 ' + esc(Musica.propia().nombre) : ''}</small></div>
          <div class="an-ajustes-musica">
            <label data-caja-desde${op.musica === 'propia' && Musica.propia() ? '' : ' hidden'}>Empieza en <input type="range" min="0" max="${Musica.propia() ? Math.max(0, Math.floor(Musica.propia().duracion - 5)) : 0}" step="0.5" value="${op.desde}" data-an="desde"><output data-an-desde>${f2(op.desde, 1)} s</output></label>
            <label>Volumen <input type="range" min="0.2" max="1.5" step="0.05" value="${op.vol}" data-an="vol"></label>
            <label class="an-check" data-caja-ritmo${op.musica === 'propia' && Musica.propia() ? '' : ' hidden'}><input type="checkbox" data-an="ritmo"${op.ritmo ? ' checked' : ''}> Cambiar de escena al ritmo <small data-an-bpm>${Musica.propia() ? `(${Musica.propia().bpm} ppm)` : ''}</small></label>
          </div>
          <p class="ayuda" style="margin:6px 0 0">Las músicas de la lista se crean en el navegador y no tienen derechos de autor. Si subes tu canción, asegúrate de que puedes usarla en publicidad.</p>
          <p class="ayuda" style="margin:4px 0 0">Logo y colores: se cambian en <a href="#merch">Tu marca</a>.</p>
          <div class="botones" style="margin-top:14px"><button type="button" class="boton boton-marca" data-an-grabar>⬇ Descargar vídeo</button><button type="button" class="boton boton-suave" data-an-imagen>🖼 Imagen de esta escena</button></div>
          <p class="ayuda" style="margin:10px 0 0">El vídeo se graba en tiempo real (<span data-an-dur>${f2(total(), 1)}</span> s): no cambies de pestaña mientras tanto. Sale en MP4 si el navegador lo permite y si no en WebM.</p>
        </article>
        <article class="tarjeta"><h3>Escenas</h3><p class="ayuda">Salen de tus resultados. Puedes quitar escenas o cambiar el texto.</p><div class="an-escenas" data-an-escenas></div>
          <p class="ayuda" style="margin:10px 0 0">⚠ Publica solo datos y opiniones reales. Si una cita es un resumen y no las palabras del cliente, cámbiala o quítala.</p></article>
      </div></div>
      <article class="tarjeta"><header><h3>🎬 Guion para grabar un reel</h3><button type="button" class="boton boton-suave peq" data-an-copiar="guion">Copiar guion</button></header><div class="tabla"><table data-an-guion></table></div>
        <p class="ayuda" style="margin:10px 0 0">Música: algo alegre y suave, entre 95 y 110 pulsaciones por minuto (o la misma que elijas arriba para el vídeo). Subtítulos siempre puestos: la mayoría ve los vídeos sin sonido.</p></article>
      <article class="tarjeta"><h3>✍️ Textos para publicar</h3><div class="an-textos" data-an-textos></div></article>
      <article class="tarjeta"><h3>🗓 Calendario de 4 semanas</h3><div class="tabla"><table data-an-cal></table></div></article>`;
    lienzo = c.querySelector('[data-an-lienzo]'); ctx = lienzo.getContext('2d'); op.formato = REDES[op.red].formato;
    ponerFormato(); pintarEscenas(); pintarTextos();
    c.querySelectorAll('[data-an]').forEach(inp => inp.addEventListener(inp.type === 'text' || inp.type === 'range' ? 'input' : 'change', () => {
      const k = inp.dataset.an; op[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'range' ? Number(inp.value) : inp.value;
      if (k === 'red') { op.formato = REDES[op.red].formato; ponerFormato(); infoRed(); }
      if (k === 'desde') c.querySelector('[data-an-desde]').textContent = f2(op.desde, 1) + ' s';
      if (k === 'musica' || k === 'ritmo') ritmo();
      if (k === 'corta') { t0 = performance.now(); tPausa = 0; }
      if (k === 'musica') { Musica.parar(); const be = c.querySelector('[data-an-escuchar]'); be.textContent = '▶ Escuchar'; if (op.musica === 'propia' && !Musica.propia()) c.querySelector('[data-an-audio]').click(); }
      if (k === 'cta') op._auto = false;
      if (k === 'formato') ponerFormato();
      if (k === 'modo') { c.querySelector('[data-caja-estilo]').hidden = op.modo !== 'historia'; c.querySelector('[data-caja-paleta]').hidden = op.modo === 'historia' || op.modo === 'noticia'; c.querySelector('[data-an-modo-ayuda]').textContent = MODOS[op.modo].ayuda; pintarEscenas(); t0 = performance.now(); tPausa = 0; }
      c.querySelector('[data-an-dur]').textContent = f2(total(), 1); infoRed();
      pintarTextos(); if (pausa) fotograma(ctx, tPausa, lienzo.width, lienzo.height);
    }));
    const infoRed = () => {
      const rd = REDES[op.red], T = total();
      c.querySelector('[data-an-red]').innerHTML = `<b>${rd.n}</b> · duración ideal ${rd.ideal} (el tuyo: ${f2(T, 1)} s)${T > rd.max ? ` · <span class="t-mejorar">⚠ pasa del máximo de ${rd.max} s: marca «Versión corta» o quita escenas</span>` : ''}<br>🕒 Suele funcionar publicar ${rd.horas}. Mira también las estadísticas de tu cuenta.<br>💡 ${rd.consejo}`;
    };
    const ritmo = () => {
      const pr = Musica.propia(), propia_ = op.musica === 'propia' && pr;
      DUR = propia_ && op.ritmo ? pr.compas : 2.4;
      c.querySelector('[data-caja-desde]').hidden = !propia_; c.querySelector('[data-caja-ritmo]').hidden = !propia_;
      if (pr) { const rg = c.querySelector('[data-an="desde"]'); rg.max = Math.max(0, Math.floor(pr.duracion - 5)); c.querySelector('[data-an-bpm]').textContent = `(${pr.bpm} ppm)`; }
      c.querySelector('[data-an-dur]').textContent = f2(total(), 1); infoRed(); t0 = performance.now();
    };
    ritmo();
    c.querySelector('[data-an-medios]').addEventListener('change', e => {
      const fs = [...e.target.files]; if (!fs.length) return;
      fs.slice(0, 12).forEach(f => {
        const url = URL.createObjectURL(f);
        if (f.type.startsWith('video')) { const v = document.createElement('video'); v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.play().catch(() => {}); medios.push({ tipo: 'video', el: v }); }
        else { const im = new Image(); im.src = url; medios.push({ tipo: 'img', el: im }); }
      });
      c.querySelector('[data-an-medios-txt]').textContent = `${medios.length} archivo${medios.length > 1 ? 's' : ''} de fondo`;
      c.querySelector('[data-an-medios-quitar]').hidden = false; avisar('Fotos y vídeos añadidos al fondo'); e.target.value = '';
    });
    c.querySelector('[data-an-medios-quitar]').addEventListener('click', e => { videosMedio(false); medios = []; c.querySelector('[data-an-medios-txt]').textContent = 'Opcional: salen de fondo en cada escena, con un zoom suave.'; e.currentTarget.hidden = true; });
    c.querySelector('[data-an-play]').addEventListener('click', e => {
      if (grabando) return;
      if (pausa) { pausa = false; t0 = performance.now() - tPausa * 1000; e.currentTarget.textContent = '⏸'; }
      else { tPausa = ((performance.now() - t0) / 1000) % (total() || DUR); pausa = true; e.currentTarget.textContent = '▶'; }
    });
    c.querySelector('[data-an-inicio]').addEventListener('click', () => { if (grabando) return; t0 = performance.now(); tPausa = 0; });
    c.querySelector('[data-an-grabar]').addEventListener('click', e => grabar(e.currentTarget));
    c.querySelector('[data-an-marca]').addEventListener('input', e => Marca.set({ nombre: e.target.value }));
    c.querySelector('[data-an-audio]').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const pr = await Musica.cargarPropia(f); c.querySelector('[data-an-cancion]').textContent = '🎧 ' + pr.nombre; op.musica = 'propia'; op.desde = 0; c.querySelector('[data-an="musica"]').value = 'propia'; ritmo(); avisar(`Canción lista: ${pr.bpm} pulsaciones por minuto, las escenas cambian al ritmo`); }
      catch (err) { avisar(err.message, true); }
    });
    c.querySelector('[data-an-escuchar]').addEventListener('click', async e => {
      const bt = e.currentTarget;
      if (Musica.sonando()) { Musica.parar(); bt.textContent = '▶ Escuchar'; return; }
      if (op.musica === 'ninguna') return avisar('Elige una música primero.');
      if (op.musica === 'propia' && !Musica.propia()) return c.querySelector('[data-an-audio]').click();
      Musica.fondoWeb(false); document.dispatchEvent(new Event('brujula:musica-web'));
      pausa = false; t0 = performance.now(); bt.textContent = '⏹ Parar';
      await Musica.escuchar(op.musica, total(), { desde: op.desde, vol: op.vol });
      setTimeout(() => { if (!Musica.sonando()) bt.textContent = '▶ Escuchar'; }, total() * 1000 + 500);
    });
    c.querySelector('[data-an-imagen]').addEventListener('click', imagen);
    c.querySelectorAll('[data-an-copiar]').forEach(bt => bt.addEventListener('click', () => {
      const g = guion(r);
      const txt = `GUION · ${marcaN()}\n\n` + g.map(x => `${x.t}\nPlano: ${x.plano}\nTexto en pantalla: ${x.pantalla}\nVoz: ${x.voz}`).join('\n\n');
      navigator.clipboard.writeText(txt).then(() => avisar('Guion copiado'), () => avisar('No se ha podido copiar', true));
    }));
  }
  function pintarEscenas() {
    const NOM = { gancho: 'Inicio', dato: 'Dato', cita: 'Opinión', cierre: 'Cierre', 'w-intro': 'Portada', 'w-num': 'Cifra', 'w-top': 'Top 3', 'w-palabra': 'Récord', 'w-cita': 'Opinión', 'w-resumen': 'Resumen para compartir', 'w-cta': 'Cierre', 'r-intro': 'Portada', 'r-razon': 'Razón', 'v-intro': 'Portada', 'v-card': 'Reseña', 'v-media': 'Nota media', 'p-frase': 'Frase', 'q-pregunta': 'Pregunta', 'q-respuesta': 'Respuesta', 'n-titular': 'Titular', 'm-intro': 'Portada', 'm-cambio': 'Cambio' };
    const caja = cont.querySelector('[data-an-escenas]'), escenas = lista();
    const etq = e => e.tipo === 'dato' || e.tipo === 'w-num' ? `${e.decimales ? f2(e.numero, e.decimales) : e.numero.toLocaleString('es-ES')}${e.sufijo === '%' ? ' %' : e.sufijo || ''}` : e.tipo === 'w-palabra' ? e.palabra : e.tipo === 'w-top' ? e.items.map(x => x.nombre).join(' · ') : '';
    const fija = e => e.tipo === 'cierre' || e.tipo === 'w-cta';
    caja.innerHTML = escenas.map((e, i) => `<div class="an-escena"><label class="an-check"><input type="checkbox" data-esc-on="${i}"${e.on ? ' checked' : ''}${fija(e) ? ' disabled' : ''}><b>${i + 1}. ${NOM[e.tipo]}</b>${etq(e) ? ` <span class="etiqueta-t">${esc(etq(e))}</span>` : ''}</label>
      ${e.tipo === 'cierre' ? '<small>Marca y llamada a la acción</small>' : e.tipo === 'w-top' || e.tipo === 'w-resumen' || e.tipo === 'v-media' ? '<small>Se rellena solo con tus datos</small>' : `<input type="text" data-esc-txt="${i}" value="${esc(e.texto)}" aria-label="Texto de la escena ${i + 1}">`}</div>`).join('');
    caja.querySelectorAll('[data-esc-on]').forEach(x => x.addEventListener('change', () => { escenas[+x.dataset.escOn].on = x.checked; t0 = performance.now(); pintarTextos(); cont.querySelector('[data-an-dur]').textContent = f2(total(), 1); }));
    caja.querySelectorAll('[data-esc-txt]').forEach(x => x.addEventListener('input', () => { escenas[+x.dataset.escTxt].texto = x.value; escenas[+x.dataset.escTxt].editado = true; pintarTextos(); }));
  }
  function pintarTextos() {
    const { r, extra } = datos, sec = sector(r, extra);
    cont.querySelector('[data-an-guion]').innerHTML = `<thead><tr><th>Tiempo</th><th>Plano</th><th>Texto en pantalla</th><th>Voz en off</th></tr></thead><tbody>${guion(r).map(x => `<tr><td>${x.t}</td><td>${esc(x.plano)}</td><td>${esc(x.pantalla)}</td><td>${esc(x.voz)}</td></tr>`).join('')}</tbody>`;
    const tx = textos(r, sec);
    cont.querySelector('[data-an-textos]').innerHTML = tx.map((x, i) => `<div class="an-texto"><header><span class="etiqueta-t">${x.red}</span><button type="button" class="boton boton-suave peq" data-copiar-tx="${i}">Copiar</button></header><p>${esc(x.texto).replace(/\n/g, '<br>')}</p></div>`).join('');
    cont.querySelectorAll('[data-copiar-tx]').forEach(bt => bt.addEventListener('click', () => navigator.clipboard.writeText(tx[+bt.dataset.copiarTx].texto).then(() => avisar('Texto copiado'), () => avisar('No se ha podido copiar', true))));
    cont.querySelector('[data-an-cal]').innerHTML = `<thead><tr><th></th><th>Lunes · reel</th><th>Miércoles · publicación</th><th>Viernes · historia</th></tr></thead><tbody>${calendario(r, extra).map(f => `<tr>${f.map((x, i) => i ? `<td>${esc(x)}</td>` : `<td><b>${x}</b></td>`).join('')}</tr>`).join('')}</tbody>`;
  }

  Marca.alCambiar(() => {
    if (datos && datos.r) {
      const nuevo = crearOtros(datos.r, datos.extra);
      Object.keys(nuevo).forEach(m => { const viejo = escO[m] || []; escO[m] = nuevo[m].map((e, i) => viejo[i] && viejo[i].tipo === e.tipo ? (viejo[i].editado ? viejo[i] : { ...e, on: viejo[i].on }) : e); });
      if (cont && cont.querySelector('[data-an-escenas]') && !['wrapped', 'historia'].includes(op.modo) && document.activeElement?.dataset?.escTxt === undefined) pintarEscenas();
    }
    if (!cont || !datos || !cont.querySelector('[data-an-textos]')) return; const i = cont.querySelector('[data-an-marca]'); if (i && document.activeElement !== i) i.value = marcaN(); pintarTextos(); });

  // Un fotograma suelto como imagen (para pruebas y miniaturas)
  function cuadro(t, w, h) { const c2 = document.createElement('canvas'); c2.width = w || lienzo.width; c2.height = h || lienzo.height; fotograma(c2.getContext('2d'), t, c2.width, c2.height); return c2.toDataURL('image/jpeg', 0.85); }

  return { pintar, arrancar, parar, escenas: () => lista(), op: () => op, total, situar, cuadro };
})();
