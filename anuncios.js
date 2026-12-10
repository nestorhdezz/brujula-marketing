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
    marca: { fondo: ['#174a5d', '#0b2733'], acento: '#e7c27d', texto: '#ffffff', suave: '#c5d4d7', n: 'Azul y oro' },
    claro: { fondo: ['#fbfaf6', '#ece6d6'], acento: '#b58a45', texto: '#123a4a', suave: '#5d6b70', n: 'Claro' },
    vivo: { fondo: ['#f47230', '#b8461a'], acento: '#fff1d6', texto: '#ffffff', suave: '#ffe0cc', n: 'Naranja' },
    noche: { fondo: ['#1d1830', '#09080f'], acento: '#8fd3ff', texto: '#ffffff', suave: '#b9c0d0', n: 'Noche' }
  };
  const DUR = 2.4;                                   // segundos por escena (un compás a 100 ppm)
  const SERIF = '"DM Serif Display", Georgia, serif', SANS = 'Inter, system-ui, Arial, sans-serif';
  const PLANOS = { comida: 'Plano cenital de un plato emplatándose', limpieza: 'La cámara avanza despacio por una habitación impecable', personal: 'El equipo saluda a cámara', habitacion: 'Cama recién hecha con luz natural',
    precio: 'Lista de todo lo que incluye apareciendo en pantalla', ubicacion: 'Paseo desde la puerta hasta la playa o el centro', instalaciones: 'Piscina o instalaciones a cámara lenta', animacion: 'Actividad en grupo con gente riendo',
    ruido: 'Habitación tranquila con la ventana cerrada', wifi: 'Alguien trabajando con el portátil en una terraza', envio: 'Un paquete llega a la puerta y se abre', web: 'Pantalla del móvil comprando en tres toques',
    producto: 'Primer plano del producto girando', otro: 'Plano del producto o del servicio en uso' };

  let op = { marca: 'Tu marca', cta: '', formato: 'vertical', estilo: 'marca', musica: true };
  let escenas = [], lienzo = null, ctx = null, raf = null, t0 = 0, pausa = false, tPausa = 0, grabando = false, cont = null, datos = null;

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
  function fotograma(c, t, W, H) {
    const est = ESTILOS[op.estilo], act = escenas.filter(e => e.on), n = act.length, total = n * DUR;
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

  // ---------- Animación de la vista previa ----------
  const total = () => escenas.filter(e => e.on).length * DUR;
  function bucle(ahora) {
    if (!lienzo) return;
    const T = total() || DUR;
    const t = Math.max(0, pausa ? tPausa : ((ahora - t0) / 1000));
    if (!grabando && !pausa && t >= T) t0 = ahora;
    fotograma(ctx, grabando ? Math.min(t, T - 0.001) : t % T, lienzo.width, lienzo.height);
    const vt = grabando ? Math.min(t, T) : t % T, ii = Math.min(Math.floor(vt / DUR) + 1, escenas.filter(e => e.on).length);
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
    const act = escenas.filter(e => e.on), T = total();
    const ahora = pausa ? tPausa : ((performance.now() - t0) / 1000) % T;
    const i = Math.min(act.length - 1, Math.floor(ahora / DUR));
    const c2 = document.createElement('canvas'); c2.width = lienzo.width; c2.height = lienzo.height;
    fotograma(c2.getContext('2d'), i * DUR + DUR * 0.7, c2.width, c2.height);
    c2.toBlob(bl => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = `imagen-escena-${i + 1}-${op.formato}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); avisar(`Imagen de la escena ${i + 1} descargada`); }, 'image/png');
  }
  let avisar = (t) => console.log(t);

  // ---------- Guion, textos y calendario ----------
  function guion(r) {
    const act = escenas.filter(e => e.on), datos_ = act.filter(e => e.tipo === 'dato'), cita = act.find(e => e.tipo === 'cita');
    const l = []; let s = 0; const tramo = d => { const a = s; s += d; return `${a}-${s} s`; };
    l.push({ t: tramo(3), plano: 'Plano general llamativo del lugar o del producto', pantalla: '¿Qué es lo que más valoran nuestros clientes?', voz: 'Hemos preguntado a nuestros clientes qué es lo que más valoran.' });
    datos_.slice(0, 2).forEach(d => l.push({ t: tramo(4), plano: PLANOS[d.tema] || PLANOS.otro, pantalla: `${d.decimales ? f2(d.numero, d.decimales) : d.numero}${d.sufijo === '%' ? ' %' : d.sufijo || ''} ${d.texto}`, voz: `${d.decimales ? f2(d.numero, d.decimales) : d.numero}${d.sufijo === '%' ? ' por ciento' : ''} ${d.texto}.` }));
    if (cita) l.push({ t: tramo(4), plano: 'Cliente real sonriendo o su reseña en pantalla (con su permiso)', pantalla: `«${cita.texto}»`, voz: 'Y esto es lo que nos cuentan.' });
    l.push({ t: tramo(3), plano: 'Logo y lugar o producto de fondo', pantalla: `${op.marca} · ${op.cta}`, voz: `${op.cta}. Te esperamos.` });
    return l;
  }
  function textos(r, sec) {
    const ds = escenas.filter(e => e.on && e.tipo === 'dato'), d0 = ds[0], d1 = ds[1];
    const tags = [...new Set([...sec.tags, ...ds.map(d => '#' + norm(Datos.bonito(d.factor || '')).replace(/[^a-z0-9]/g, '')).filter(x => x.length > 2), '#opinionesreales'])].slice(0, 8).join(' ');
    const fr = d => `${d.decimales ? f2(d.numero, d.decimales) : d.numero}${d.sufijo === '%' ? ' %' : d.sufijo || ''} ${d.texto}`;
    return [
      { red: 'Instagram', texto: `${d0 ? `✨ ${fr(d0)}.` : '✨ Nuestros clientes hablan por nosotros.'}${d1 ? `\n💬 Y ${fr(d1)}.` : ''}\n\nNo lo decimos nosotros: lo dicen ${r.n} opiniones de clientes reales.\n\n👉 ${op.cta} · ${op.marca}\n\n${tags}` },
      { red: 'TikTok', texto: `POV: miras los datos de ${r.n} clientes y esto es lo que más valoran 👀 ${d0 ? `(${fr(d0)})` : ''}\n${tags.split(' ').slice(0, 4).join(' ')} #fyp` },
      { red: 'Historia con encuesta', texto: `Pregunta: ¿Qué es lo que más te gusta de ${op.marca}?\nOpción A: ${d0 ? Datos.bonito(d0.factor || 'La experiencia') : 'La experiencia'}\nOpción B: ${d1 ? Datos.bonito(d1.factor || 'El trato') : 'El trato'}\n(Al día siguiente, compartir el resultado con el dato real de la brújula.)` }
    ];
  }
  function calendario(r, extra) {
    const ds = escenas.filter(e => e.on && e.tipo === 'dato'), d = k => ds[k % Math.max(1, ds.length)];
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
    escenas = crearEscenas(r, extra);
    c.innerHTML = `<div class="an-cuerpo">
      <article class="tarjeta an-vista" data-no-imprimir>
        <div class="an-lienzo"><canvas data-an-lienzo aria-label="Vista previa del vídeo"></canvas></div>
        <div class="an-controles"><button type="button" class="icono" data-an-play title="Pausar o seguir" aria-label="Pausar o seguir">⏸</button><button type="button" class="icono" data-an-inicio title="Desde el principio" aria-label="Desde el principio">⟲</button><small data-an-tiempo></small></div>
      </article>
      <div>
        <article class="tarjeta">
          <h3>Tu vídeo</h3>
          <div class="an-campos">
            <label>Nombre de la marca<input type="text" data-an="marca" value="${esc(op.marca)}" maxlength="40"></label>
            <label>Llamada a la acción<input type="text" data-an="cta" value="${esc(op.cta)}" maxlength="30"></label>
            <label>Formato<select data-an="formato">${Object.entries(FORMATOS).map(([k, v]) => `<option value="${k}"${k === op.formato ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
            <label>Estilo<select data-an="estilo">${Object.entries(ESTILOS).map(([k, v]) => `<option value="${k}"${k === op.estilo ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
          </div>
          <label class="an-check"><input type="checkbox" data-an="musica"${op.musica ? ' checked' : ''}> Añadir música de fondo (se crea en el navegador, sin derechos de autor)</label>
          <div class="botones" style="margin-top:14px"><button type="button" class="boton boton-marca" data-an-grabar>⬇ Descargar vídeo</button><button type="button" class="boton boton-suave" data-an-imagen>🖼 Imagen de esta escena</button></div>
          <p class="ayuda" style="margin:10px 0 0">El vídeo se graba en tiempo real (${f2(total(), 1)} s): no cambies de pestaña mientras tanto. Sale en MP4 si el navegador lo permite y si no en WebM.</p>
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
    const NOM = { gancho: 'Inicio', dato: 'Dato', cita: 'Opinión', cierre: 'Cierre' };
    const caja = cont.querySelector('[data-an-escenas]');
    caja.innerHTML = escenas.map((e, i) => `<div class="an-escena"><label class="an-check"><input type="checkbox" data-esc-on="${i}"${e.on ? ' checked' : ''}${e.tipo === 'cierre' ? ' disabled' : ''}><b>${i + 1}. ${NOM[e.tipo]}</b>${e.tipo === 'dato' ? ` <span class="etiqueta-t">${e.decimales ? f2(e.numero, e.decimales) : e.numero}${e.sufijo === '%' ? ' %' : e.sufijo}</span>` : ''}</label>
      ${e.tipo === 'cierre' ? '<small>Marca y llamada a la acción</small>' : `<input type="text" data-esc-txt="${i}" value="${esc(e.texto)}" aria-label="Texto de la escena ${i + 1}">`}</div>`).join('');
    caja.querySelectorAll('[data-esc-on]').forEach(x => x.addEventListener('change', () => { escenas[+x.dataset.escOn].on = x.checked; t0 = performance.now(); pintarTextos(); }));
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

  return { pintar, arrancar, parar, escenas: () => escenas };
})();
