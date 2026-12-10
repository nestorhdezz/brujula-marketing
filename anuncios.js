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
  const DUR = 2.4;                                   // segundos por escena (un compás a 100 ppm)
  const SERIF = '"DM Serif Display", Georgia, serif', SANS = 'Inter, system-ui, Arial, sans-serif';
  const PLANOS = { comida: 'Plano cenital de un plato emplatándose', limpieza: 'La cámara avanza despacio por una habitación impecable', personal: 'El equipo saluda a cámara', habitacion: 'Cama recién hecha con luz natural',
    precio: 'Lista de todo lo que incluye apareciendo en pantalla', ubicacion: 'Paseo desde la puerta hasta la playa o el centro', instalaciones: 'Piscina o instalaciones a cámara lenta', animacion: 'Actividad en grupo con gente riendo',
    ruido: 'Habitación tranquila con la ventana cerrada', wifi: 'Alguien trabajando con el portátil en una terraza', envio: 'Un paquete llega a la puerta y se abre', web: 'Pantalla del móvil comprando en tres toques',
    producto: 'Primer plano del producto girando', otro: 'Plano del producto o del servicio en uso' };

  let op = { marca: 'Tu marca', cta: '', formato: 'vertical', estilo: 'marca', musica: true, modo: 'wrapped', paleta: 'elegante' };
  let escH = [], escW = [], lienzo = null, ctx = null, raf = null, t0 = 0, pausa = false, tPausa = 0, grabando = false, cont = null, datos = null;

  // ---------- Escenas a partir de los resultados ----------
  function sector(r, extra) {
    const temas = r.cfg.factores.map(Extras.temaDe).map(t => t.id).concat((extra.comentarios?.temas || []).map(t => t.id));
    if (temas.some(t => ['habitacion', 'instalaciones', 'animacion', 'ubicacion'].includes(t))) return { cta: 'Reserva tu estancia', tags: ['#hotel', '#vacaciones', '#viajar', '#escapada'] };
    if (temas.some(t => ['envio', 'web', 'producto'].includes(t))) return { cta: 'Compra ahora', tags: ['#tiendaonline', '#compras', '#envios', '#calidad'] };
    if (temas.includes('comida')) return { cta: 'Reserva tu mesa', tags: ['#restaurante', '#gastronomia', '#comida'] };
    return { cta: 'Descúbrenos', tags: ['#clientesfelices', '#calidad'] };
  }
  function crearEscenas(r, extra) {
    const out = [];
    const xDe = n => r.X[r.cfg.factores.indexOf(n)] || [];
    out.push({ tipo: 'gancho', on: true, texto: '¿Qué es lo que más valoran nuestros clientes?', sub: `Lo dicen ${r.n} opiniones reales` });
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
    out.push({ tipo: 'cierre', on: true });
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
  const lista = () => op.modo === 'wrapped' ? escW : escH;
  const activas = () => lista().filter(e => e.on);
  function situar(t) {
    const a = activas(); let ini = 0;
    for (let k = 0; k < a.length; k++) { const d = (a[k].barras || 1) * DUR; if (t < ini + d || k === a.length - 1) return { e: a[k], k, ini, d, a }; ini += d; }
    return null;
  }
  function fotograma(c, t, W, H) { return op.modo === 'wrapped' ? fotogramaW(c, t, W, H) : fotogramaH(c, t, W, H); }
  function fotogramaH(c, t, W, H) {
    const est = ESTILOS[op.estilo], act = escH.filter(e => e.on), n = act.length, total = n * DUR;
    const u = Math.min(W, H) / 1080, vertical = H > W;
    // Fondo con dos manchas de luz que se mueven despacio
    const g = c.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, est.fondo[0]); g.addColorStop(1, est.fondo[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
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
    if (e.tipo !== 'cierre') { brujula(c, m + 26 * u, m + 60 * u, 26 * u, est); c.font = `600 ${30 * u}px ${SANS}`; c.fillStyle = est.texto; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(op.marca, m + 64 * u, m + 60 * u); }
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
      brujula(c, cx, cy - (vertical ? 300 : 230) * u, 90 * u, est);
      textoCentrado(c, op.marca, cx, cy - 20 * u, ancho, H, `400 {t}px ${SERIF}`, 120 * u, est.texto, 2);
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
  const PAL = () => (WPALS[op.paleta] || WPALS.elegante);
  const GENERICAS = new Set(['hotel', 'tienda', 'producto', 'servicio', 'cliente', 'clientes', 'todo', 'experiencia', 'estancia', 'lugar', 'sitio']);
  function crearWrapped(r, extra) {
    const out = [], obj = b(r.objetivo), xDe = n => r.X[r.cfg.factores.indexOf(n)] || [];
    const anio = r.evol ? r.evol.meses[r.evol.meses.length - 1].mes.slice(0, 4) : String(new Date().getFullYear());
    out.push({ tipo: 'w-intro', on: true, anio, texto: 'Por qué venir, contado con datos' });
    out.push({ tipo: 'w-num', on: true, kicker: `Este ${anio}`, numero: r.n, texto: 'clientes nos contaron su experiencia' });
    const top = r.factores.filter(f => f.beta > 0 && !['Mejorar ya', 'Vigilar', 'Efecto negativo'].includes(f.grupo))
      .map(f => ({ f, pa: Extras.pctAlto(xDe(f.nombre)), t: Extras.temaDe(f.nombre) })).filter(x => x.pa && x.pa.pct >= 25)
      .sort((a, b2) => b2.pa.pct - a.pa.pct).slice(0, 3);
    if (top.length >= 2) out.push({ tipo: 'w-top', on: true, barras: 2, texto: 'Lo que más les enamoró', items: top.map(x => ({ nombre: Datos.bonito(x.f.nombre), valor: `${Math.round(x.pa.pct)} %`, icono: x.t.icono, frase: x.pa.texto.includes('menciona') ? 'lo elogia' : 'le pone nota alta' })) });
    const s = r.satis;
    if (s && !s.nps && s.alto >= 50) out.push({ tipo: 'w-num', on: true, kicker: 'Y lo mejor', numero: Math.round(s.alto), sufijo: ' %', texto: 'salió satisfecho' });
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
    out.push({ tipo: 'w-cta', on: true, texto: '¿Te lo vas a perder?' });
    return out;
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
      c.globalAlpha = 0.5; c.beginPath(); c.arc(cx + 40 * u * Math.sin(t * 0.7), cy - 30 * u, R0 * 0.7, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1; c.fillStyle = pal.ac2; c.beginPath(); c.arc(cx - R0 * 0.9, cy + R0 * 0.55, 26 * u * e, 0, Math.PI * 2); c.fill();
    } else if (v === 1) {
      c.strokeStyle = pal.ac; c.lineWidth = 5 * u; c.globalAlpha = 0.8;
      for (let j = 0; j < 7; j++) { const y = cy - R0 + j * R0 * 0.32 + 10 * u * Math.sin(t + j); c.beginPath(); c.moveTo(cx - R0 * (0.4 + j * 0.08), y); c.lineTo(cx + R0, y); c.stroke(); }
    } else if (v === 2) {
      c.strokeStyle = pal.ac; c.lineWidth = 5 * u;
      for (let j = 0; j < 4; j++) { c.globalAlpha = 1 - j * 0.2; c.beginPath(); c.arc(cx, cy, R0 * (0.35 + j * 0.22) + 6 * u * Math.sin(t * 1.6 + j), 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = pal.ac2; estrella(c, cx - R0 * 1.05, cy - R0 * 0.75, 40 * u * e, t * 0.5);
    } else {
      c.strokeStyle = pal.ac; c.lineWidth = 7 * u; c.beginPath(); c.arc(cx, cy, R0, Math.PI * (0.9 + 0.05 * Math.sin(t)), Math.PI * 2.1 * e); c.stroke();
      c.fillStyle = pal.ac; c.beginPath(); c.arc(cx, cy, R0 * 0.18, 0, Math.PI * 2); c.fill();
      c.fillStyle = pal.ac2; c.globalAlpha = 0.85; c.beginPath(); c.arc(cx - R0 * 0.8, cy - R0 * 0.8, 18 * u * e, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  function formas(c, k, pal, t, ent, W, H, u) {
    const v = k % 4, e = rebote(ent);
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
    const LP = PAL().lista, pal = LP[k % LP.length], prev = LP[(k + LP.length - 1) % LP.length], lt = t - ini, fino = PAL().fino, P9 = fino ? 800 : 900;
    // Transición: el color nuevo entra en un círculo que crece desde una esquina
    const rv = k === 0 ? 1 : suave(lt / 0.45), cxr = k % 2 ? 0 : W, cyr = k % 2 ? H : 0;
    c.fillStyle = prev.bg; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.arc(cxr, cyr, rv * Math.hypot(W, H) * 1.02, 0, Math.PI * 2); c.clip();
    c.fillStyle = pal.bg; c.fillRect(0, 0, W, H);
    formas(c, k, pal, t, Math.min(1, lt / 0.7), W, H, u);
    // Barras de progreso
    const m = 40 * u, hueco = 10 * u, totalD = a.reduce((x, y) => x + (y.barras || 1) * DUR, 0); let x0 = m;
    a.forEach((y, j) => {
      const bw = (W - 2 * m - hueco * (a.length - 1)) * ((y.barras || 1) * DUR) / totalD;
      c.fillStyle = pal.fg; c.globalAlpha = 0.25; c.fillRect(x0, m, bw, 6 * u);
      c.globalAlpha = 0.95; c.fillRect(x0, m, bw * (j < k ? 1 : j === k ? Math.min(1, lt / d) : 0), 6 * u); x0 += bw + hueco;
    });
    c.globalAlpha = 1;
    c.font = `800 ${30 * u}px ${SANS}`; c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(op.marca, m, m + 52 * u);
    // Contenido
    const ent = suave((lt - 0.2) / 0.5), sal = k < a.length - 1 ? 1 - suave((lt - (d - 0.3)) / 0.3) : 1;
    c.globalAlpha = ent * sal; c.translate(0, (1 - ent) * 90 * u);
    const X = 90 * u, ancho = W > H * 1.2 ? W * 0.56 : W - 180 * u, y0 = vertical ? H * 0.21 : H * 0.17;
    const kicker = (txt, y) => escribir(c, txt, X, y, ancho, fino ? 600 : 800, 44 * u, pal.fg, 2);
    if (e.tipo === 'w-intro') {
      const ya = ajustar(c, e.anio, P9, (vertical ? 420 : 330) * u, ancho, 1); c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillText(e.anio, X - 12 * u, y0 + 60 * u);
      escribir(c, op.marca, X, y0, ancho, 800, 50 * u, pal.fg, 1);
      escribir(c, e.texto, X, y0 + 100 * u + ya.t, ancho, P9, 104 * u, pal.fg, 4);
    } else if (e.tipo === 'w-num') {
      const h = kicker(e.kicker, y0);
      const v = e.numero * suave((lt - 0.3) / 1.1);
      const num = (e.decimales ? f2(v, e.decimales) : Math.round(v).toLocaleString('es-ES')) + (e.sufijo === ' %' ? ' %' : '');
      const r1 = ajustar(c, num, P9, (vertical ? 400 : 300) * u, ancho, 1);
      c.fillStyle = pal.fg; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(num, X - 10 * u, y0 + h + 30 * u);
      let y = y0 + h + 40 * u + r1.t;
      if (e.sufijo && e.sufijo !== ' %') { y += escribir(c, e.sufijo.trim(), X, y, ancho, 800, 70 * u, pal.fg, 1); }
      escribir(c, e.texto, X, y + 20 * u, ancho, 800, 82 * u, pal.fg, 3);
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
      escribir(c, e.texto, X, y0 + h + 100 * u + hp, ancho, 700, 56 * u, pal.fg, 3);
    } else if (e.tipo === 'w-cita') {
      c.font = `${P9} ${300 * u}px ${SERIF}`; c.fillStyle = pal.ac; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('“', X - 20 * u, y0 - 60 * u);
      const hc = escribir(c, e.texto, X, y0 + 200 * u, ancho, 800, 84 * u, pal.fg, vertical ? 7 : 4, 1.12);
      escribir(c, '— ' + e.sub, X, y0 + 240 * u + hc, ancho, 600, 40 * u, pal.fg, 1);
    } else if (e.tipo === 'w-resumen') {
      // Tarjeta final para compartir
      const cw = Math.min(W - 120 * u, vertical ? W : 1100 * u), ch = vertical ? H * 0.56 : H * 0.8, cx0 = (W - cw) / 2, cy0 = vertical ? H * 0.19 : H * 0.12;
      const pe = rebote(Math.min(1, Math.max(0, (lt - 0.15) / 0.6)));
      c.save(); c.translate(W / 2, cy0 + ch / 2); c.scale(0.7 + 0.3 * pe, 0.7 + 0.3 * pe); c.translate(-W / 2, -(cy0 + ch / 2));
      const C0 = LP[0], tarjetaBg = pal.bg === C0.bg ? LP[2].bg : C0.bg, tFg = pal.bg === C0.bg ? LP[2].fg : C0.fg, tAc = pal.bg === C0.bg ? LP[2].ac : C0.ac, tAc2 = pal.bg === C0.bg ? LP[2].ac2 : C0.ac2;
      c.fillStyle = tarjetaBg; c.beginPath(); c.roundRect(cx0, cy0, cw, ch, 40 * u); c.fill();
      const P = 60 * u, IX = cx0 + P, IW = cw - 2 * P; let y = cy0 + P;
      y += escribir(c, op.marca, IX, y, IW, P9, 64 * u, tFg, 1) + 4 * u;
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
    } else if (e.tipo === 'w-cta') {
      const h = escribir(c, e.texto, X, y0 + 40 * u, ancho, P9, (vertical ? 150 : 120) * u, pal.fg, 4, 1);
      escribir(c, op.marca, X, y0 + 100 * u + h, ancho, 800, 60 * u, pal.fg, 1);
      const cta = op.cta || 'Descúbrenos', lat = 1 + 0.05 * Math.sin(lt * Math.PI * 3.3);
      c.font = `${P9} ${50 * u}px ${SANS}`; const tw = c.measureText(cta).width + 120 * u, th = 120 * u, by = y0 + 260 * u + h;
      c.save(); c.translate(X + tw / 2, by + th / 2); c.scale(lat, lat);
      c.fillStyle = pal.fg; c.beginPath(); c.roundRect(-tw / 2, -th / 2, tw, th, th / 2); c.fill();
      c.fillStyle = pal.bg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cta, 0, 3 * u); c.restore();
    }
    c.restore();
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
    const vt = grabando ? Math.min(t, T) : t % T, ii = (situar(vt)?.k ?? 0) + 1;
    cont.querySelector('[data-an-tiempo]').textContent = `${grabando ? '● Grabando · ' : ''}${f2(vt, 1)} s de ${f2(T, 1)} s · escena ${ii}`;
    raf = requestAnimationFrame(bucle);
  }
  function arrancar() { parar(); if (!lienzo) return; t0 = performance.now() - (pausa ? tPausa * 1000 : 0); raf = requestAnimationFrame(bucle); }
  function parar() { if (raf) cancelAnimationFrame(raf); raf = null; }
  function ponerFormato() {
    const f = FORMATOS[op.formato]; lienzo.width = f.w; lienzo.height = f.h;
    lienzo.style.aspectRatio = `${f.w} / ${f.h}`;
  }

  // ---------- Música (Web Audio): acordes suaves y un ritmo ligero ----------
  function musica(ac, salida, dur) {
    const maestro = ac.createGain(); maestro.gain.value = 0.0001; maestro.connect(salida);
    const t = ac.currentTime + 0.05;
    maestro.gain.exponentialRampToValueAtTime(0.32, t + 0.6); maestro.gain.setValueAtTime(0.32, t + dur - 1.2); maestro.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const nota = n => 440 * Math.pow(2, (n - 69) / 12);
    const ACORDES = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]];   // Do, Sol, La menor, Fa
    const pulso = DUR / 4;
    for (let k = 0; k * DUR < dur; k++) {
      const ini = t + k * DUR, ac_ = ACORDES[k % 4];
      [...ac_, ac_[0] - 12].forEach(n => {
        const o = ac.createOscillator(), gg = ac.createGain();
        o.type = n < 55 ? 'sine' : 'triangle'; o.frequency.value = nota(n);
        gg.gain.setValueAtTime(0.0001, ini); gg.gain.exponentialRampToValueAtTime(n < 55 ? 0.22 : 0.07, ini + 0.25); gg.gain.exponentialRampToValueAtTime(0.0001, ini + DUR);
        o.connect(gg).connect(maestro); o.start(ini); o.stop(ini + DUR + 0.05);
      });
      for (let p = 0; p < 4; p++) {                                         // golpe suave en cada tiempo
        const ti = ini + p * pulso, o = ac.createOscillator(), gg = ac.createGain();
        o.frequency.setValueAtTime(110, ti); o.frequency.exponentialRampToValueAtTime(40, ti + 0.18);
        gg.gain.setValueAtTime(0.5, ti); gg.gain.exponentialRampToValueAtTime(0.0001, ti + 0.2);
        o.connect(gg).connect(maestro); o.start(ti); o.stop(ti + 0.22);
        const nota2 = ac.createOscillator(), g2 = ac.createGain();             // arpegio
        nota2.type = 'sine'; nota2.frequency.value = nota(ac_[p % 3] + 12);
        g2.gain.setValueAtTime(0.0001, ti + pulso / 2); g2.gain.exponentialRampToValueAtTime(0.05, ti + pulso / 2 + 0.02); g2.gain.exponentialRampToValueAtTime(0.0001, ti + pulso / 2 + 0.3);
        nota2.connect(g2).connect(maestro); nota2.start(ti + pulso / 2); nota2.stop(ti + pulso / 2 + 0.32);
      }
    }
  }

  // ---------- Grabar y descargar ----------
  async function grabar(boton) {
    if (grabando) return;
    if (!window.MediaRecorder || !lienzo.captureStream) return avisar('Este navegador no puede grabar vídeo. Prueba con Chrome o Edge.', true);
    try { await document.fonts.ready; } catch (e) {}
    const T = total(), stream = lienzo.captureStream(30);
    let ac = null;
    if (op.musica) {
      try { ac = new AudioContext(); const dest = ac.createMediaStreamDestination(); musica(ac, dest, T); stream.addTrack(dest.stream.getAudioTracks()[0]); } catch (e) { ac = null; }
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
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `anuncio-${norm(op.marca).replace(/[^a-z0-9]+/g, '-') || 'marca'}-${op.formato}.${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      avisar(ext === 'mp4' ? 'Vídeo descargado en MP4' : 'Vídeo descargado en WebM. Para Instagram, conviértelo a MP4 o súbelo a TikTok o YouTube, que lo aceptan.');
    };
    grabando = true; pausa = false; boton.disabled = true; boton.textContent = '● Grabando…';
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
    l.push({ t: tramo(3), plano: 'Logo y lugar o producto de fondo', pantalla: `${op.marca} · ${op.cta}`, voz: `${op.cta}. Te esperamos.` });
    return l;
  }
  function textos(r, sec) {
    const ds = escH.filter(e => e.on && e.tipo === 'dato'), d0 = ds[0], d1 = ds[1];
    const tags = [...new Set([...sec.tags, ...ds.map(d => '#' + norm(Datos.bonito(d.factor || '')).replace(/[^a-z0-9]/g, '')).filter(x => x.length > 2), '#opinionesreales'])].slice(0, 8).join(' ');
    const fr = d => `${d.decimales ? f2(d.numero, d.decimales) : d.numero}${d.sufijo === '%' ? ' %' : d.sufijo || ''} ${d.texto}`;
    return [
      { red: 'Instagram', texto: `${d0 ? `✨ ${fr(d0)}.` : '✨ Nuestros clientes hablan por nosotros.'}${d1 ? `\n💬 Y ${fr(d1)}.` : ''}\n\nNo lo decimos nosotros: lo dicen ${r.n} opiniones de clientes reales.\n\n👉 ${op.cta} · ${op.marca}\n\n${tags}` },
      { red: 'TikTok', texto: `POV: miras los datos de ${r.n} clientes y esto es lo que más valoran 👀 ${d0 ? `(${fr(d0)})` : ''}\n${tags.split(' ').slice(0, 4).join(' ')} #fyp` },
      { red: 'Historia con encuesta', texto: `Pregunta: ¿Qué es lo que más te gusta de ${op.marca}?\nOpción A: ${d0 ? Datos.bonito(d0.factor || 'La experiencia') : 'La experiencia'}\nOpción B: ${d1 ? Datos.bonito(d1.factor || 'El trato') : 'El trato'}\n(Al día siguiente, compartir el resultado con el dato real de la brújula.)` }
    ];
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
    escH = crearEscenas(r, extra); escW = crearWrapped(r, extra);
    c.innerHTML = `<div class="an-cuerpo">
      <article class="tarjeta an-vista" data-no-imprimir>
        <div class="an-lienzo"><canvas data-an-lienzo aria-label="Vista previa del vídeo"></canvas></div>
        <div class="an-controles"><button type="button" class="icono" data-an-play title="Pausar o seguir" aria-label="Pausar o seguir">⏸</button><button type="button" class="icono" data-an-inicio title="Desde el principio" aria-label="Desde el principio">⟲</button><small data-an-tiempo></small></div>
      </article>
      <div>
        <article class="tarjeta">
          <h3>Tu vídeo</h3>
          <div class="an-campos">
            <label>Tipo de vídeo<select data-an="modo"><option value="wrapped"${op.modo === 'wrapped' ? ' selected' : ''}>Resumen del año (tipo Wrapped)</option><option value="historia"${op.modo === 'historia' ? ' selected' : ''}>Historia elegante</option></select></label>
            <label>Formato<select data-an="formato">${Object.entries(FORMATOS).map(([k, v]) => `<option value="${k}"${k === op.formato ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
            <label>Nombre de la marca<input type="text" data-an="marca" value="${esc(op.marca)}" maxlength="40"></label>
            <label>Llamada a la acción<input type="text" data-an="cta" value="${esc(op.cta)}" maxlength="30"></label>
            <label data-caja-paleta${op.modo === 'wrapped' ? '' : ' hidden'}>Colores<select data-an="paleta">${Object.entries(WPALS).map(([k, v]) => `<option value="${k}"${k === op.paleta ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
            <label data-caja-estilo${op.modo === 'wrapped' ? ' hidden' : ''}>Estilo<select data-an="estilo">${Object.entries(ESTILOS).map(([k, v]) => `<option value="${k}"${k === op.estilo ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
          </div>
          <label class="an-check"><input type="checkbox" data-an="musica"${op.musica ? ' checked' : ''}> Añadir música de fondo (se crea en el navegador, sin derechos de autor)</label>
          <div class="botones" style="margin-top:14px"><button type="button" class="boton boton-marca" data-an-grabar>⬇ Descargar vídeo</button><button type="button" class="boton boton-suave" data-an-imagen>🖼 Imagen de esta escena</button></div>
          <p class="ayuda" style="margin:10px 0 0">El vídeo se graba en tiempo real (<span data-an-dur>${f2(total(), 1)}</span> s): no cambies de pestaña mientras tanto. Sale en MP4 si el navegador lo permite y si no en WebM.</p>
        </article>
        <article class="tarjeta"><h3>Escenas</h3><p class="ayuda">Salen de tus resultados. Puedes quitar escenas o cambiar el texto.</p><div class="an-escenas" data-an-escenas></div>
          <p class="ayuda" style="margin:10px 0 0">⚠ Publica solo datos y opiniones reales. Si una cita es un resumen y no las palabras del cliente, cámbiala o quítala.</p></article>
      </div></div>
      <article class="tarjeta"><header><h3>🎬 Guion para grabar un reel</h3><button type="button" class="boton boton-suave peq" data-an-copiar="guion">Copiar guion</button></header><div class="tabla"><table data-an-guion></table></div>
        <p class="ayuda" style="margin:10px 0 0">Música: algo alegre y suave, entre 95 y 110 pulsaciones por minuto. Subtítulos siempre puestos: la mayoría ve los vídeos sin sonido.</p></article>
      <article class="tarjeta"><h3>✍️ Textos para publicar</h3><div class="an-textos" data-an-textos></div></article>
      <article class="tarjeta"><h3>🗓 Calendario de 4 semanas</h3><div class="tabla"><table data-an-cal></table></div></article>`;
    lienzo = c.querySelector('[data-an-lienzo]'); ctx = lienzo.getContext('2d');
    ponerFormato(); pintarEscenas(); pintarTextos();
    c.querySelectorAll('[data-an]').forEach(inp => inp.addEventListener(inp.type === 'text' ? 'input' : 'change', () => {
      const k = inp.dataset.an; op[k] = inp.type === 'checkbox' ? inp.checked : inp.value;
      if (k === 'cta') op._auto = false;
      if (k === 'formato') ponerFormato();
      if (k === 'modo') { c.querySelector('[data-caja-estilo]').hidden = op.modo === 'wrapped'; c.querySelector('[data-caja-paleta]').hidden = op.modo !== 'wrapped'; pintarEscenas(); t0 = performance.now(); tPausa = 0; }
      c.querySelector('[data-an-dur]').textContent = f2(total(), 1);
      pintarTextos(); if (pausa) fotograma(ctx, tPausa, lienzo.width, lienzo.height);
    }));
    c.querySelector('[data-an-play]').addEventListener('click', e => {
      if (grabando) return;
      if (pausa) { pausa = false; t0 = performance.now() - tPausa * 1000; e.currentTarget.textContent = '⏸'; }
      else { tPausa = ((performance.now() - t0) / 1000) % (total() || DUR); pausa = true; e.currentTarget.textContent = '▶'; }
    });
    c.querySelector('[data-an-inicio]').addEventListener('click', () => { if (grabando) return; t0 = performance.now(); tPausa = 0; });
    c.querySelector('[data-an-grabar]').addEventListener('click', e => grabar(e.currentTarget));
    c.querySelector('[data-an-imagen]').addEventListener('click', imagen);
    c.querySelectorAll('[data-an-copiar]').forEach(bt => bt.addEventListener('click', () => {
      const g = guion(r);
      const txt = `GUION · ${op.marca}\n\n` + g.map(x => `${x.t}\nPlano: ${x.plano}\nTexto en pantalla: ${x.pantalla}\nVoz: ${x.voz}`).join('\n\n');
      navigator.clipboard.writeText(txt).then(() => avisar('Guion copiado'), () => avisar('No se ha podido copiar', true));
    }));
  }
  function pintarEscenas() {
    const NOM = { gancho: 'Inicio', dato: 'Dato', cita: 'Opinión', cierre: 'Cierre', 'w-intro': 'Portada', 'w-num': 'Cifra', 'w-top': 'Top 3', 'w-palabra': 'Récord', 'w-cita': 'Opinión', 'w-resumen': 'Resumen para compartir', 'w-cta': 'Cierre' };
    const caja = cont.querySelector('[data-an-escenas]'), escenas = lista();
    const etq = e => e.tipo === 'dato' || e.tipo === 'w-num' ? `${e.decimales ? f2(e.numero, e.decimales) : e.numero.toLocaleString('es-ES')}${e.sufijo === '%' ? ' %' : e.sufijo || ''}` : e.tipo === 'w-palabra' ? e.palabra : e.tipo === 'w-top' ? e.items.map(x => x.nombre).join(' · ') : '';
    const fija = e => e.tipo === 'cierre' || e.tipo === 'w-cta';
    caja.innerHTML = escenas.map((e, i) => `<div class="an-escena"><label class="an-check"><input type="checkbox" data-esc-on="${i}"${e.on ? ' checked' : ''}${fija(e) ? ' disabled' : ''}><b>${i + 1}. ${NOM[e.tipo]}</b>${etq(e) ? ` <span class="etiqueta-t">${esc(etq(e))}</span>` : ''}</label>
      ${e.tipo === 'cierre' ? '<small>Marca y llamada a la acción</small>' : e.tipo === 'w-top' || e.tipo === 'w-resumen' ? '<small>Se rellena solo con tus datos</small>' : `<input type="text" data-esc-txt="${i}" value="${esc(e.texto)}" aria-label="Texto de la escena ${i + 1}">`}</div>`).join('');
    caja.querySelectorAll('[data-esc-on]').forEach(x => x.addEventListener('change', () => { escenas[+x.dataset.escOn].on = x.checked; t0 = performance.now(); pintarTextos(); cont.querySelector('[data-an-dur]').textContent = f2(total(), 1); }));
    caja.querySelectorAll('[data-esc-txt]').forEach(x => x.addEventListener('input', () => { escenas[+x.dataset.escTxt].texto = x.value; pintarTextos(); }));
  }
  function pintarTextos() {
    const { r, extra } = datos, sec = sector(r, extra);
    cont.querySelector('[data-an-guion]').innerHTML = `<thead><tr><th>Tiempo</th><th>Plano</th><th>Texto en pantalla</th><th>Voz en off</th></tr></thead><tbody>${guion(r).map(x => `<tr><td>${x.t}</td><td>${esc(x.plano)}</td><td>${esc(x.pantalla)}</td><td>${esc(x.voz)}</td></tr>`).join('')}</tbody>`;
    const tx = textos(r, sec);
    cont.querySelector('[data-an-textos]').innerHTML = tx.map((x, i) => `<div class="an-texto"><header><span class="etiqueta-t">${x.red}</span><button type="button" class="boton boton-suave peq" data-copiar-tx="${i}">Copiar</button></header><p>${esc(x.texto).replace(/\n/g, '<br>')}</p></div>`).join('');
    cont.querySelectorAll('[data-copiar-tx]').forEach(bt => bt.addEventListener('click', () => navigator.clipboard.writeText(tx[+bt.dataset.copiarTx].texto).then(() => avisar('Texto copiado'), () => avisar('No se ha podido copiar', true))));
    cont.querySelector('[data-an-cal]').innerHTML = `<thead><tr><th></th><th>Lunes · reel</th><th>Miércoles · publicación</th><th>Viernes · historia</th></tr></thead><tbody>${calendario(r, extra).map(f => `<tr>${f.map((x, i) => i ? `<td>${esc(x)}</td>` : `<td><b>${x}</b></td>`).join('')}</tr>`).join('')}</tbody>`;
  }

  // Un fotograma suelto como imagen (para pruebas y miniaturas)
  function cuadro(t, w, h) { const c2 = document.createElement('canvas'); c2.width = w || lienzo.width; c2.height = h || lienzo.height; fotograma(c2.getContext('2d'), t, c2.width, c2.height); return c2.toDataURL('image/jpeg', 0.85); }

  return { pintar, arrancar, parar, escenas: () => lista(), op: () => op, total, situar, cuadro };
})();
