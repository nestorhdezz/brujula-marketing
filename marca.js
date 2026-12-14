// Tu marca y merchandising: guarda el nombre, el eslogan, el logo y los colores de la marca,
// y crea maquetas de productos (camiseta, taza, bolsa, gorra, pegatina y cartel) listas para descargar.
const Marca = (() => {
  'use strict';
  const SANS = 'Inter, system-ui, Arial, sans-serif', SERIF = '"DM Serif Display", Georgia, serif';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let kit = { nombre: 'Tu marca', eslogan: '', color1: '#2d1b69', color2: '#c8f560', logo: null };
  try { Object.assign(kit, JSON.parse(localStorage.getItem('brujula-marca') || '{}')); } catch (e) {}
  let logoImg = null; const oyentes = [];
  function cargarLogo() { logoImg = null; if (!kit.logo) return; const im = new Image(); im.onload = () => { logoImg = im; oyentes.forEach(f => f(kit)); }; im.src = kit.logo; }
  cargarLogo();
  const get = () => kit;
  function set(parcial) {
    const cambiaLogo = 'logo' in parcial && parcial.logo !== kit.logo;
    Object.assign(kit, parcial);
    try { localStorage.setItem('brujula-marca', JSON.stringify(kit)); } catch (e) {}
    if (cambiaLogo) cargarLogo();
    oyentes.forEach(f => f(kit));
  }
  const alCambiar = f => oyentes.push(f);

  // ---------- Colores ----------
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mezcla = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const tintaPara = fondo => contraste(fondo, '#ffffff') >= contraste(fondo, '#111111') ? '#ffffff' : '#111111';
  // Paleta para el vídeo tipo Wrapped con los colores de la marca
  function paletaVideo() {
    const c1 = kit.color1, c2 = kit.color2;
    const fondos = [mezcla(c1, '#000000', 0.25), mezcla(c1, '#ffffff', 0.9), c1, mezcla(c2, '#ffffff', 0.55), mezcla(c1, '#000000', 0.5), mezcla(c1, '#ffffff', 0.78)];
    return fondos.map(bg => { const fg = tintaPara(bg); const ac = contraste(bg, c2) >= 2 ? c2 : (fg === '#ffffff' ? mezcla(c2, '#ffffff', 0.5) : c1); return { bg, fg, ac, ac2: contraste(bg, c1) >= 2 ? c1 : fg }; });
  }

  // ---------- Logo: el subido o un monograma con las iniciales ----------
  const iniciales = n => (String(n).trim().split(/\s+/).filter(p => p.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(p)).slice(0, 2).map(p => p[0]).join('') || String(n).trim().slice(0, 2)).toUpperCase();
  function emblema(c, x, y, r, { fondo = '#ffffff' } = {}) {
    if (logoImg) {
      const s = Math.min(2 * r / logoImg.width, 2 * r / logoImg.height);
      c.drawImage(logoImg, x - logoImg.width * s / 2, y - logoImg.height * s / 2, logoImg.width * s, logoImg.height * s);
      return;
    }
    const oscuro = lum(fondo) < 0.25, cf = oscuro && contraste(fondo, kit.color1) < 2 ? kit.color2 : kit.color1;
    const ct = contraste(cf, kit.color2) >= 2.2 ? kit.color2 : tintaPara(cf);
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = cf; c.fill();
    c.beginPath(); c.arc(x, y, r * 0.86, 0, Math.PI * 2); c.strokeStyle = ct; c.globalAlpha = 0.5; c.lineWidth = r * 0.03; c.stroke(); c.globalAlpha = 1;
    const ini = iniciales(kit.nombre);
    c.font = `800 ${r * (ini.length > 1 ? 0.78 : 1)}px ${SANS}`; c.fillStyle = ct; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(ini, x, y + r * 0.04);
    c.restore();
  }
  const hayLogo = () => !!logoImg;

  // ---------- Texto ----------
  function ajustar(c, texto, peso, tam, ancho, maxL, fuente = SANS) {
    let t = tam, ls;
    const partir = () => { const ps = String(texto).split(/\s+/), out = []; let l = ''; ps.forEach(p => { const pr = l ? l + ' ' + p : p; if (c.measureText(pr).width > ancho && l) { out.push(l); l = p; } else l = pr; }); if (l) out.push(l); return out; };
    do { c.font = `${peso} ${t}px ${fuente}`; ls = partir(); t *= 0.93; } while ((ls.length > maxL || ls.some(l => c.measureText(l).width > ancho)) && t > 8);
    t /= 0.93; c.font = `${peso} ${t}px ${fuente}`; return { ls, t };
  }
  function centrado(c, texto, x, y, ancho, peso, tam, color, maxL = 2, fuente = SANS) {
    const { ls, t } = ajustar(c, texto, peso, tam, ancho, maxL, fuente);
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    ls.forEach((l, i) => c.fillText(l, x, y + (i - (ls.length - 1) / 2) * t * 1.08));
    return ls.length * t * 1.08;
  }
  function arco(c, texto, x, y, r, arriba, peso, tam, color) {
    c.save(); c.font = `${peso} ${tam}px ${SANS}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    const letras = [...texto], esp = tam * 0.12, anchos = letras.map(l => c.measureText(l).width + esp), total = anchos.reduce((a, b) => a + b, 0);
    let ang = (arriba ? -Math.PI / 2 : Math.PI / 2) + (arriba ? -1 : 1) * total / r / 2;
    letras.forEach((l, i) => {
      const a = ang + (arriba ? 1 : -1) * anchos[i] / r / 2;
      c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); c.rotate(a + (arriba ? Math.PI / 2 : -Math.PI / 2)); c.fillText(l, 0, 0); c.restore();
      ang += (arriba ? 1 : -1) * anchos[i] / r;
    });
    c.restore();
  }

  // ---------- Diseño que va impreso en el producto ----------
  // tipo: 'logo-nombre' | 'logo' | 'eslogan' | 'insignia'; fondo: color del producto (para elegir la tinta)
  function disenio(c, x, y, w, h, tipo, fondo) {
    const tinta = contraste(fondo, kit.color1) >= 2.5 ? kit.color1 : tintaPara(fondo);
    const acento = contraste(fondo, kit.color2) >= 2 ? kit.color2 : tinta;
    const cx = x + w / 2, cy = y + h / 2, m = Math.min(w, h);
    const eslogan = kit.eslogan || '';
    if (tipo === 'logo') emblema(c, cx, cy, m * 0.42, { fondo });
    else if (tipo === 'logo-nombre') {
      emblema(c, cx, y + h * 0.3, m * 0.24, { fondo });
      centrado(c, kit.nombre, cx, y + h * 0.66, w * 0.95, 800, m * 0.16, tinta, 2);
      if (eslogan && m * 0.07 >= 11) centrado(c, eslogan, cx, y + h * 0.87, w * 0.9, 500, m * 0.07, tinta, 1);
    } else if (tipo === 'eslogan') {
      centrado(c, eslogan || kit.nombre, cx, cy - m * 0.06, w * 0.95, 800, m * 0.2, tinta, 3);
      c.fillStyle = acento; c.fillRect(cx - m * 0.08, y + h * 0.78, m * 0.16, m * 0.012);
      centrado(c, kit.nombre.toUpperCase(), cx, y + h * 0.86, w * 0.8, 700, m * 0.06, tinta, 1);
    } else if (tipo === 'insignia') {
      const R = m * 0.47;
      c.save(); c.strokeStyle = tinta; c.lineWidth = m * 0.018; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
      c.lineWidth = m * 0.006; c.beginPath(); c.arc(cx, cy, R * 0.68, 0, Math.PI * 2); c.stroke(); c.restore();
      arco(c, kit.nombre.toUpperCase().slice(0, 26), cx, cy, R * 0.84, true, 800, m * (kit.nombre.length > 16 ? 0.06 : 0.075), tinta);
      arco(c, (eslogan || 'Calidad garantizada').toUpperCase().slice(0, 30), cx, cy, R * 0.84, false, 600, m * 0.05, tinta);
      c.fillStyle = acento; [-1, 1].forEach(s => { c.beginPath(); c.arc(cx + s * R * 0.84, cy, m * 0.015, 0, Math.PI * 2); c.fill(); });
      emblema(c, cx, cy, R * 0.52, { fondo });
    }
  }

  return { get, set, alCambiar, emblema, disenio, hayLogo, paletaVideo, tintaPara, contraste, mezcla, centrado, ajustar, iniciales, SANS, SERIF, esc };
})();

// ================= Vista «Tu marca y merchandising»: kit de marca + ideas de merchandising =================
const Merch = (() => {
  'use strict';
  const { esc } = Marca;
  let datos = null, avisar = () => {};
  function bajarCanvas(cv, nombre) { cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); }
  const slug = () => (Marca.get().nombre || 'marca').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
  function bajarLogo() { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; Marca.emblema(cv.getContext('2d'), 512, 512, 480, { fondo: '#ffffff' }); bajarCanvas(cv, `${slug()}-logo.png`); avisar('Logo descargado'); }

  // Producto estrella según el punto fuerte de los datos
  const ESTRELLA = {
    comida: ['🍽️', 'Recetario o delantal del chef', ['Un recetario corto con 5 platos de la casa, para regalar o vender.', 'Un delantal con el eslogan para la tienda o el restaurante.']],
    personal: ['🤝', 'Camisetas del equipo con el eslogan', ['El equipo las lleva puestas: salen en todas las fotos de los clientes.', 'Se pueden vender o sortear después.']],
    limpieza: ['🧴', 'Neceser con productos de la marca', ['Gel, champú y crema con el logo en un neceser de tela.', 'Va en la habitación o se vende en recepción.']],
    habitacion: ['😴', 'Antifaz y almohada «Duerme como aquí»', ['Antifaz y funda de almohada con el logo.', 'Recuerda la parte de la experiencia que más gusta.']],
    ubicacion: ['🏖️', 'Toalla de playa con la marca', ['Toalla grande con el logo y el nombre del sitio.', 'Se ve en la playa y en las fotos de los clientes.']],
    instalaciones: ['🏊', 'Toalla y chanclas de piscina', ['Pack de piscina con el logo.', 'Ideal como regalo para los que repiten.']],
    animacion: ['🎉', 'Pulseras y gorras de las actividades', ['Pulseras de colores para las actividades y gorras para los peques.', 'Los niños las enseñan al volver a casa.']],
    precio: ['💳', 'Tarjeta de cliente con ventajas', ['Una tarjeta bonita con descuentos para la próxima vez.', 'Hace que la relación calidad-precio se note más.']],
    envio: ['📦', 'Caja de envío bonita (unboxing)', ['Caja o papel con el logo y una nota de agradecimiento.', 'Mucha gente graba el momento de abrir el paquete.']],
    producto: ['✨', 'Edición limitada numerada', ['Una tirada corta de tu producto estrella con un diseño especial.', 'Crea ganas de comprar antes de que se acabe.']],
    web: ['🏷️', 'Pegatina con código de descuento', ['Pegatina con el logo y un código para la próxima compra en la web.', 'Va dentro de cada pedido.']],
    otro: ['⭐', 'Producto con tu eslogan', ['Camiseta o bolsa con el eslogan.', 'Para el equipo y para regalar a los mejores clientes.']]
  };
  function ideasMerch(r, extra) {
    const k = Marca.get(), out = [], xDe = n => r.X[r.cfg.factores.indexOf(n)] || [];
    const temas = r.cfg.factores.map(Extras.temaDe).map(t => t.id);
    const hotel = temas.some(t => ['habitacion', 'instalaciones', 'animacion', 'ubicacion'].includes(t)), tienda = temas.some(t => ['envio', 'web', 'producto'].includes(t));
    const top = r.factores.filter(f => f.beta > 0 && !['Mejorar ya', 'Vigilar', 'Efecto negativo'].includes(f.grupo)).map(f => ({ f, pa: Extras.pctAlto(xDe(f.nombre)), t: Extras.temaDe(f.nombre) })).filter(x => x.pa && x.pa.pct >= 25).sort((a, b) => b.pa.pct - a.pa.pct);
    const vistos = new Set();
    top.slice(0, 3).forEach(x => {
      const id = ESTRELLA[x.t.id] ? x.t.id : 'otro'; if (vistos.has(id) || vistos.size >= 2) return; vistos.add(id);
      const [ic, tit, como] = ESTRELLA[id];
      out.push({ ic, tit, porque: `El ${Math.round(x.pa.pct)} % de tus clientes ${x.pa.texto.includes('menciona') ? 'elogia su' : 'valora con nota alta su'} ${Datos.bonito(x.f.nombre).toLowerCase()}: es tu punto fuerte y el merchandising lo recuerda.`, como, coste: 'Medio', para: 'Vender y regalar' });
    });
    if (!vistos.has('personal')) out.push({ ic: '👕', tit: 'Uniforme del equipo', porque: 'La marca sale en todas las fotos que hacen los clientes y el equipo se siente parte de ella.', como: ['Camisetas o polos con el logo y el eslogan.', 'Un color distinto para cada departamento.'], coste: 'Medio', para: 'Equipo' });
    out.push(hotel ? { ic: '🎁', tit: 'Kit de bienvenida para los que repiten', porque: 'Un cliente que vuelve es el que más vale. Un detalle le hace sentirse reconocido.', como: ['Bolsa de tela con un producto local de las islas y una nota escrita a mano.', 'Se entrega en la habitación al llegar.'], coste: 'Bajo', para: 'Regalo' }
      : tienda ? { ic: '🎁', tit: 'Regalo en el tercer pedido', porque: 'Premia a los clientes que repiten y les da un motivo para volver a comprar.', como: ['Una taza o una bolsa con el logo dentro del tercer pedido.', 'Con una nota: «Gracias por confiar otra vez».'], coste: 'Bajo', para: 'Regalo' }
      : { ic: '🎁', tit: 'Detalle para los clientes habituales', porque: 'Premia a los que repiten y les da un motivo para volver.', como: ['Una taza o una botella con el logo.', 'Se entrega en la quinta visita.'], coste: 'Bajo', para: 'Regalo' });
    out.push({ ic: '🎨', tit: 'Edición con un artista canario', porque: 'Da contenido para redes, apoya lo local y hace el producto único.', como: ['Un artista de la isla diseña una bolsa o una camiseta en edición limitada.', 'Se presenta con un reel del artista trabajando.'], coste: 'Medio', para: 'Vender' });
    out.push({ ic: '🌱', tit: 'Merchandising sostenible', porque: 'Cada vez más clientes lo valoran y se usa todos los días, así que la marca se ve mucho.', como: ['Botella reutilizable o bolsa de algodón orgánico con el logo.', 'Mejor pocos productos y buenos que muchos y baratos.'], coste: 'Bajo', para: 'Regalo y venta' });
    const seg = r.segmentos.map(sg => ({ sg, g: sg.lista.filter(g => g.n >= 10 && !/^(no indicado|sin dato|otro|otros|na|-)$/i.test(String(g.grupo).trim()))[0] })).filter(x => x.g && x.g.media > r.my).sort((a, b) => b.g.media - a.g.media)[0];
    if (seg) out.push({ ic: '🎯', tit: `Pack para «${seg.g.grupo}»`, porque: `Es el grupo que mejor lo pasa (${Analisis.f2(seg.g.media)} de media). Un producto pensado para ellos refuerza lo que ya les gusta.`, como: ['Elegir 2 o 3 productos que encajen con ese tipo de cliente.', 'Anunciarlo solo para ese público en redes.'], coste: 'Bajo', para: 'Vender' });
    out.push({ ic: '📸', tit: 'Sorteo con el Wrapped del cliente', porque: 'Los clientes comparten su vídeo y la marca llega a sus amigos sin pagar publicidad.', como: ['Sortear un pack de productos entre quienes compartan su Wrapped y mencionen la marca.', 'El enlace se crea en «Wrapped del cliente».'], coste: 'Bajo', para: 'Redes', enlace: ['#wrapped', 'Crear el enlace'] });
    out.push({ ic: '🔳', tit: 'Pegatinas y tarjetas con QR de reseñas', porque: 'Más reseñas suben tu posición en Google y dan más datos a la brújula.', como: ['Tarjeta en la mesa, la habitación o el paquete con el QR.', 'Con un mensaje corto: «¿Qué tal? Cuéntanoslo».'], coste: 'Bajo', para: 'Reseñas', enlace: ['#qr', 'Crear el QR'] });
    return out.map(x => ({ ...x, frase: k.eslogan || k.nombre }));
  }

  // ---------- Interfaz ----------
  function pintar(c, r, extra, opciones) {
    datos = { r, extra }; avisar = opciones.avisar || avisar;
    const k = Marca.get(), sug = sugerencias(r, extra), ideas = ideasMerch(r, extra);
    c.innerHTML = `<div class="mk-cuerpo">
      <article class="tarjeta mk-kit"><h3>Tu marca</h3><p class="ayuda">Se usa en los vídeos, en el Wrapped del cliente, en los carteles con QR y en las respuestas a reseñas. Se guarda en este navegador.</p>
        <div class="mk-logo"><canvas width="240" height="240" data-mk-logo aria-label="Logo"></canvas>
          <div class="botones"><label class="boton boton-suave peq" style="cursor:pointer">⬆ Subir logo<input type="file" accept="image/*" data-mk-subir hidden></label>${k.logo ? '<button type="button" class="boton boton-suave peq" data-mk-quitar>Quitar logo</button>' : ''}<button type="button" class="boton boton-suave peq" data-mk-bajar-logo>⬇ Logo</button></div>
          <small class="ayuda">${k.logo ? 'Logo subido.' : 'Sin logo: se crea uno con las iniciales. Mejor si es PNG con fondo transparente.'}</small></div>
        <label class="mk-campo">Nombre<input type="text" data-mk="nombre" value="${esc(k.nombre)}" maxlength="40"></label>
        <label class="mk-campo">Eslogan<input type="text" data-mk="eslogan" value="${esc(k.eslogan)}" maxlength="50" placeholder="Una frase corta"></label>
        <div class="mk-sugerencias">${sug.map(x => `<button type="button" class="chip" data-mk-sug="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="mk-colores"><label>Color principal<input type="color" data-mk="color1" value="${k.color1}"></label><label>Color de acento<input type="color" data-mk="color2" value="${k.color2}"></label></div>
      </article>
      <div>
        <article class="tarjeta"><h3>Ideas de merchandising</h3><p class="ayuda">Salen de tus datos: lo que más valoran tus clientes, quién lo pasa mejor y qué tipo de negocio es.</p>
          <div class="mk-ideas">${ideas.map(x => `<div class="mk-idea"><header><span>${x.ic}</span><div><b>${esc(x.tit)}</b><small>Coste ${x.coste.toLowerCase()} · ${esc(x.para)}</small></div></header>
            <p>${esc(x.porque)}</p><ul>${x.como.map(y => `<li>${esc(y)}</li>`).join('')}</ul>${x.enlace ? `<a class="enlace" href="${x.enlace[0]}">${x.enlace[1]} →</a>` : ''}</div>`).join('')}</div></article>
        <article class="tarjeta"><h3>Cómo producirlo sin arriesgar</h3><ul class="lista-puntos">
          <li>Empieza con pocas unidades: las webs de impresión bajo demanda hacen pedidos desde una sola pieza.</li>
          <li>Pide siempre una muestra antes de encargar muchas.</li>
          <li>Descarga el logo en alta calidad con el botón «⬇ Logo» y mándalo a la imprenta o a la web de personalización.</li>
          <li>Usa el eslogan: «${esc(k.eslogan || k.nombre)}».</li>
          <li>Mide si funciona: cuántos se venden o se regalan y si suben las menciones en redes.</li></ul></article>
      </div></div>`;
    const redibujar = () => { const lg = c.querySelector('[data-mk-logo]'); if (!lg) return; const lc = lg.getContext('2d'); lc.clearRect(0, 0, 240, 240); Marca.emblema(lc, 120, 120, 105, { fondo: '#ffffff' }); };
    c._redibujar = redibujar;
    c.querySelectorAll('[data-mk]').forEach(inp => inp.addEventListener('input', () => Marca.set({ [inp.dataset.mk]: inp.value })));
    c.querySelectorAll('[data-mk-sug]').forEach(bt => bt.addEventListener('click', () => { c.querySelector('[data-mk="eslogan"]').value = bt.dataset.mkSug; Marca.set({ eslogan: bt.dataset.mkSug }); }));
    c.querySelector('[data-mk-subir]').addEventListener('change', e => { const f = e.target.files[0]; if (f) subirLogo(f, () => pintar(c, r, extra, opciones)); });
    const q = c.querySelector('[data-mk-quitar]'); if (q) q.addEventListener('click', () => { Marca.set({ logo: null }); pintar(c, r, extra, opciones); });
    c.querySelector('[data-mk-bajar-logo]').addEventListener('click', bajarLogo);
    redibujar();
  }
  // El logo se reduce a 600 px como máximo para poder guardarlo
  function subirLogo(f, listo) {
    const rd = new FileReader();
    rd.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 600 / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); Marca.set({ logo: cv.toDataURL('image/png') }); avisar('Logo subido'); setTimeout(listo, 150); }; im.onerror = () => avisar('No se ha podido leer la imagen', true); im.src = rd.result; };
    rd.readAsDataURL(f);
  }
  function sugerencias(r, extra) {
    const out = [], xDe = n => r.X[r.cfg.factores.indexOf(n)] || [];
    const top = r.factores.filter(f => f.beta > 0 && !['Mejorar ya', 'Vigilar', 'Efecto negativo'].includes(f.grupo)).map(f => ({ f, pa: Extras.pctAlto(xDe(f.nombre)) })).filter(x => x.pa).sort((a, b) => b.pa.pct - a.pa.pct)[0];
    if (top) out.push(`${Datos.bonito(top.f.nombre)} que enamora`);
    out.push(`${r.n} opiniones no mienten`);
    const temas = r.cfg.factores.map(Extras.temaDe).map(t => t.id);
    if (temas.some(t => ['habitacion', 'instalaciones', 'animacion', 'ubicacion'].includes(t))) out.push('Tu sitio para desconectar');
    else if (temas.some(t => ['envio', 'web', 'producto'].includes(t))) out.push('Calidad que llega a tu puerta');
    else out.push('Hecho para ti');
    return out;
  }
  Marca.alCambiar(() => { document.querySelectorAll('#v-merch [data-cuerpo]').forEach(cc => cc._redibujar && cc._redibujar()); });

  return { pintar };
})();
