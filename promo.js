// Promoción: carteles con QR para conseguir reseñas y el generador del enlace «Wrapped del cliente».
const Promo = (() => {
  'use strict';
  const { esc, SANS } = Marca;
  let avisar = () => {};
  const sectorDe = r => {
    const temas = r.cfg.factores.map(Extras.temaDe).map(t => t.id);
    if (temas.some(t => ['habitacion', 'instalaciones', 'animacion', 'ubicacion'].includes(t))) return 'hotel';
    if (temas.some(t => ['envio', 'web', 'producto'].includes(t))) return 'tienda';
    if (temas.includes('comida')) return 'restaurante';
    return 'otro';
  };
  const TITULOS = { hotel: '¿Qué tal tu estancia?', restaurante: '¿Qué tal la comida?', tienda: '¿Qué te ha parecido tu compra?', otro: '¿Qué tal tu experiencia?' };
  function bajarCanvas(cv, nombre) { cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); }
  const slug = () => (Marca.get().nombre || 'marca').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');

  // ---------- Cartel con QR ----------
  const FORMATOS = { a4: { n: 'Cartel A4', w: 2480, h: 3508 }, mesa: { n: 'Tarjeta de mesa (A6)', w: 1240, h: 1748 }, pegatina: { n: 'Pegatina redonda', w: 1200, h: 1200 }, qr: { n: 'Solo el QR', w: 1200, h: 1200 } };
  function cartel(c, W, H, formato, enlace, titulo, sub) {
    const k = Marca.get(), c1 = k.color1, c2 = k.color2, tinta1 = Marca.tintaPara(c1);
    const acento = Marca.contraste('#ffffff', c2) >= 2 ? c2 : Marca.mezcla(c2, '#000000', 0.45);
    c.save(); c.clearRect(0, 0, W, H);
    if (formato === 'qr') { QR.dibujar(c, enlace, 0, 0, W, { oscuro: '#111111' }); c.restore(); return; }
    if (formato === 'pegatina') {
      const R = W / 2;
      c.fillStyle = c1; c.beginPath(); c.arc(R, R, R, 0, Math.PI * 2); c.fill();
      Marca.centrado(c, titulo, R, R * 0.36, W * 0.62, 800, W * 0.07, tinta1, 2);
      const q = W * 0.46; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(R - q / 2 - W * 0.02, R * 0.62, q + W * 0.04, q + W * 0.04, W * 0.03); c.fill();
      QR.dibujar(c, enlace, R - q / 2, R * 0.62 + W * 0.02, q, { margen: 1 });
      c.font = `700 ${W * 0.045}px ${SANS}`; c.fillStyle = Marca.contraste(c1, c2) >= 2 ? c2 : tinta1; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★★★★★', R, R * 1.74);
      c.restore(); return;
    }
    // Cartel o tarjeta (vertical)
    const u = W / 1000;
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    c.fillStyle = c1; c.fillRect(0, 0, W, H * 0.13);
    Marca.emblema(c, W * 0.12, H * 0.065, H * 0.038, { fondo: c1 });
    c.font = `800 ${46 * u}px ${SANS}`; c.fillStyle = tinta1; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(k.nombre, W * 0.19, H * 0.065);
    Marca.centrado(c, titulo, W / 2, H * 0.205, W * 0.84, 800, 88 * u, c1 === '#ffffff' ? '#111111' : (Marca.contraste('#ffffff', c1) >= 3 ? c1 : '#111111'), 2);
    Marca.centrado(c, sub, W / 2, H * 0.325, W * 0.78, 500, 38 * u, '#555555', 2);
    const q = W * 0.54, qx = (W - q) / 2, qy = H * 0.39;
    c.strokeStyle = acento; c.lineWidth = 10 * u; c.beginPath(); c.roundRect(qx - 30 * u, qy - 30 * u, q + 60 * u, q + 60 * u, 40 * u); c.stroke();
    QR.dibujar(c, enlace, qx, qy, q, { margen: 1 });
    c.font = `700 ${64 * u}px ${SANS}`; c.fillStyle = acento; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★★★★★', W / 2, qy + q + 110 * u);
    Marca.centrado(c, 'Escanea con la cámara del móvil', W / 2, qy + q + 190 * u, W * 0.8, 600, 36 * u, '#333333', 1);
    c.fillStyle = c1; c.fillRect(0, H * 0.92, W, H * 0.08);
    Marca.centrado(c, k.eslogan || '¡Gracias por tu opinión!', W / 2, H * 0.96, W * 0.85, 600, 38 * u, tinta1, 1);
    c.restore();
  }

  function pintarQR(c, r, extra, opciones) {
    avisar = opciones.avisar || avisar;
    const sec = sectorDe(r);
    let op = { enlace: '', titulo: TITULOS[sec], sub: 'Cuéntanoslo en 30 segundos: nos ayuda muchísimo', formato: 'a4' };
    try { Object.assign(op, JSON.parse(localStorage.getItem('brujula-qr') || '{}')); } catch (e) {}
    const guardar = () => { try { localStorage.setItem('brujula-qr', JSON.stringify(op)); } catch (e) {} };
    c.innerHTML = `<div class="qr-cuerpo">
      <article class="tarjeta"><h3>Tu enlace de reseñas</h3>
        <label class="mk-campo">Enlace<input type="url" data-qr="enlace" placeholder="https://g.page/r/…/review" value="${esc(op.enlace)}"></label>
        <details class="qr-ayuda"><summary>¿Dónde encuentro mi enlace?</summary><ul class="lista-puntos">
          <li><b>Google:</b> entra en tu Perfil de Empresa de Google, pulsa «Pedir reseñas» y copia el enlace (empieza por g.page/r/…).</li>
          <li><b>TripAdvisor:</b> en TripAdvisor para empresas, busca «Conseguir más opiniones» y copia el enlace de «Escribir una opinión».</li>
          <li><b>Otra web:</b> sirve cualquier enlace, también el de tu página de reseñas o el de tu Instagram.</li></ul></details>
        <label class="mk-campo">Título<input type="text" data-qr="titulo" value="${esc(op.titulo)}" maxlength="40"></label>
        <label class="mk-campo">Texto<input type="text" data-qr="sub" value="${esc(op.sub)}" maxlength="70"></label>
        <label class="mk-campo">Formato<select data-qr="formato">${Object.entries(FORMATOS).map(([k, v]) => `<option value="${k}"${k === op.formato ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label>
        <div class="botones" style="margin-top:10px"><button type="button" class="boton boton-marca" data-qr-bajar>⬇ Descargar para imprimir</button></div>
        <p class="ayuda" style="margin:10px 0 0">Se descarga en alta calidad, listo para la imprenta. Los colores y el logo salen de <a href="#merch">Tu marca</a>.</p>
      </article>
      <article class="tarjeta qr-vista"><canvas data-qr-lienzo aria-label="Vista previa del cartel"></canvas><p class="vacio" data-qr-vacio>Pega tu enlace para ver el cartel.</p></article>
      </div>
      <article class="tarjeta"><header><h3>Pídelas también por mensaje</h3><div class="botones"><button type="button" class="boton boton-suave peq" data-qr-copiar>Copiar mensaje</button><a class="boton boton-suave peq" data-qr-wa target="_blank" rel="noopener">Abrir en WhatsApp</a></div></header>
        <p class="plantilla" data-qr-msg></p>
        <p class="ayuda" style="margin:0">El mejor momento es justo al terminar: al dejar la habitación, al pagar la cuenta o cuando llega el pedido.</p></article>`;
    const lienzo = c.querySelector('[data-qr-lienzo]');
    const valido = () => /^https?:\/\/\S+\.\S+/.test(op.enlace);
    const msg = () => `¡Gracias por elegir ${Marca.get().nombre}! 😊 Si tienes 30 segundos, tu opinión nos ayuda muchísimo: ${op.enlace || '[tu enlace]'}`;
    const dibujar = () => {
      const f = FORMATOS[op.formato], esc_ = Math.min(1, 900 / f.h);
      lienzo.hidden = !valido(); c.querySelector('[data-qr-vacio]').hidden = valido();
      c.querySelector('[data-qr-msg]').textContent = msg();
      c.querySelector('[data-qr-wa]').href = 'https://wa.me/?text=' + encodeURIComponent(msg());
      if (!valido()) return;
      lienzo.width = Math.round(f.w * esc_); lienzo.height = Math.round(f.h * esc_);
      const cx = lienzo.getContext('2d'); cx.save(); cx.scale(esc_, esc_);
      try { cartel(cx, f.w, f.h, op.formato, op.enlace, op.titulo, op.sub); } catch (e) { avisar(e.message, true); }
      cx.restore();
    };
    c.querySelectorAll('[data-qr]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { op[inp.dataset.qr] = inp.value.trim(); guardar(); dibujar(); }));
    c.querySelector('[data-qr-bajar]').addEventListener('click', () => {
      if (!valido()) return avisar('Pega primero un enlace que empiece por https://', true);
      const f = FORMATOS[op.formato], cv = document.createElement('canvas'); cv.width = f.w; cv.height = f.h;
      cartel(cv.getContext('2d'), f.w, f.h, op.formato, op.enlace, op.titulo, op.sub); bajarCanvas(cv, `${slug()}-resenas-${op.formato}.png`); avisar('Descargado en alta calidad');
    });
    c.querySelector('[data-qr-copiar]').addEventListener('click', () => navigator.clipboard.writeText(msg()).then(() => avisar('Mensaje copiado'), () => avisar('No se ha podido copiar', true)));
    dibujar();
    Marca.alCambiar(() => { if (c.isConnected) dibujar(); });
  }

  // ---------- Wrapped del cliente: enlace personalizado ----------
  function enlaceWrapped(o) {
    const k = Marca.get(), base = location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
    const p = new URLSearchParams({ n: k.nombre, e: k.eslogan || '', c1: k.color1.slice(1), c2: k.color2.slice(1), s: o.sector, h: o.hashtag || '', ig: o.ig || '', u: o.web || '', cta: o.cta || '' });
    [...p.keys()].forEach(x => { if (!p.get(x)) p.delete(x); });
    return `${base}cliente.html?${p.toString()}`;
  }
  function pintarWrapped(c, r, extra, opciones) {
    avisar = opciones.avisar || avisar;
    const k = Marca.get();
    let o = { sector: sectorDe(r), hashtag: '#' + slug().replace(/-/g, ''), ig: '', web: '', cta: '' };
    try { Object.assign(o, JSON.parse(localStorage.getItem('brujula-wrapped') || '{}')); } catch (e) {}
    const guardar = () => { try { localStorage.setItem('brujula-wrapped', JSON.stringify(o)); } catch (e) {} };
    c.innerHTML = `<div class="wc-cuerpo"><div>
      <article class="tarjeta"><h3>Cómo funciona</h3><ol class="wc-pasos">
        <li>Creas tu enlace aquí abajo, con tu marca y tus colores.</li>
        <li>Se lo mandas a tus clientes por WhatsApp o correo, o lo pones en un cartel con QR.</li>
        <li>El cliente responde unas preguntas rápidas y le sale <b>su propio vídeo</b> tipo Wrapped con tu marca.</li>
        <li>Lo comparte en sus historias y te etiqueta: publicidad gratis y de verdad.</li></ol></article>
      <article class="tarjeta"><h3>Tu enlace</h3>
        <div class="an-campos">
          <label>Tipo de negocio<select data-wc="sector"><option value="hotel">Hotel o alojamiento</option><option value="restaurante">Restaurante o bar</option><option value="tienda">Tienda</option><option value="otro">Otro</option></select></label>
          <label>Hashtag<input type="text" data-wc="hashtag" value="${esc(o.hashtag)}" maxlength="30"></label>
          <label>Tu usuario de Instagram<input type="text" data-wc="ig" value="${esc(o.ig)}" placeholder="@tumarca" maxlength="30"></label>
          <label>Web de reservas o tienda (opcional)<input type="url" data-wc="web" value="${esc(o.web)}" placeholder="https://…"></label>
        </div>
        <label class="mk-campo" style="margin-top:12px">Enlace para tus clientes<input type="text" readonly data-wc-enlace></label>
        <div class="botones"><button type="button" class="boton boton-marca" data-wc-copiar>Copiar enlace</button><a class="boton boton-suave" data-wc-abrir target="_blank" rel="noopener">Abrir</a><button type="button" class="boton boton-suave" data-wc-qr>⬇ Cartel con QR</button></div>
        <p class="ayuda" style="margin:10px 0 0">El nombre, el eslogan y los colores salen de <a href="#merch">Tu marca</a> (${esc(k.nombre)}). Las respuestas de los clientes no se guardan en ningún sitio: el vídeo se crea en su propio móvil.</p></article>
      <article class="tarjeta"><h3>Ideas para que lo compartan</h3><ul class="lista-puntos">
        <li>Mándalo el último día de la estancia o justo después de la compra, cuando el recuerdo está fresco.</li>
        <li>Sortea un premio entre quienes lo suban a sus historias y te etiqueten.</li>
        <li>Comparte en tus historias los Wrapped que te etiqueten: tus clientes se convierten en tu contenido.</li></ul></article>
      </div>
      <article class="tarjeta wc-movil"><p class="ayuda" style="text-align:center;margin:0 0 8px">Así lo ve tu cliente</p><div class="wc-marco"><iframe data-wc-frame title="Vista previa del Wrapped del cliente" loading="lazy"></iframe></div></article></div>`;
    c.querySelector('[data-wc="sector"]').value = o.sector;
    const actualizar = (frame = true) => {
      const url = enlaceWrapped(o);
      c.querySelector('[data-wc-enlace]').value = url; c.querySelector('[data-wc-abrir]').href = url;
      if (frame) { clearTimeout(actualizar._t); actualizar._t = setTimeout(() => { c.querySelector('[data-wc-frame]').src = url + '&vista=1'; }, 500); }
    };
    c.querySelectorAll('[data-wc]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { o[inp.dataset.wc] = inp.value.trim(); guardar(); actualizar(); }));
    c.querySelector('[data-wc-copiar]').addEventListener('click', () => navigator.clipboard.writeText(c.querySelector('[data-wc-enlace]').value).then(() => avisar('Enlace copiado'), () => avisar('No se ha podido copiar', true)));
    c.querySelector('[data-wc-qr]').addEventListener('click', () => {
      const f = FORMATOS.mesa, cv = document.createElement('canvas'); cv.width = f.w; cv.height = f.h;
      cartel(cv.getContext('2d'), f.w, f.h, 'mesa', enlaceWrapped(o), 'Crea tu Wrapped', `Tu ${o.sector === 'tienda' ? 'año de compras' : o.sector === 'restaurante' ? 'año con nosotros' : 'estancia'} en un vídeo para compartir`);
      bajarCanvas(cv, `${slug()}-wrapped-qr.png`); avisar('Cartel con QR descargado');
    });
    actualizar();
    Marca.alCambiar(() => { if (c.isConnected) actualizar(); });
  }

  return { pintarQR, pintarWrapped, cartel, enlaceWrapped };
})();
