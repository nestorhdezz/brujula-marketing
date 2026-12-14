// Bot de reseñas: se pegan reseñas (o se cargan las del archivo), las clasifica en positivas, mixtas
// o negativas, detecta temas, idioma y urgencias, y escribe una respuesta personalizada para cada una.
const Resenas = (() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let lista = [], op = { tono: 'cercano', firma: '', contacto: '', filtro: 'todas' }, cont = null, datos = null, avisar = () => {};
  try { const g = JSON.parse(localStorage.getItem('brujula-resenas') || 'null'); if (g) { lista = g.lista || []; Object.assign(op, g.op || {}); } } catch (e) {}
  const guardar = () => { try { localStorage.setItem('brujula-resenas', JSON.stringify({ lista: lista.slice(0, 200), op })); } catch (e) {} };

  // ---------- Análisis de cada reseña ----------
  const URGENTE = ['intoxic', 'cucarach', 'chinche', 'rata ', 'ratas', 'raton', 'robo', 'robaron', 'robado', 'estafa', 'denuncia', 'abogado', 'sanidad', 'moho', 'herid', 'sangre', 'alergi', 'enferm', 'vomit', 'hospital', 'policia', 'poisoning', 'bed bug', 'bedbug', 'cockroach', 'stolen', 'theft', 'mould', 'mold', 'sick', 'scam', 'lawyer', 'police', 'injur'];
  const EN = new Set(['the', 'and', 'was', 'very', 'we', 'staff', 'room', 'great', 'with', 'our', 'were', 'but', 'they', 'would', 'is', 'it', 'this', 'had', 'stay', 'nice', 'good', 'friendly']);
  const ES = new Set(['el', 'la', 'que', 'muy', 'y', 'de', 'los', 'las', 'con', 'pero', 'nos', 'fue', 'es', 'todo', 'una', 'un', 'en', 'por', 'para', 'estuvo', 'bien']);
  function idioma(t) { const ps = norm(t).match(/[a-zñ]+/g) || []; let e = 0, s = 0; ps.forEach(p => { if (EN.has(p)) e++; if (ES.has(p)) s++; }); return e > s ? 'en' : 'es'; }
  const NEG2 = ['desastr', 'asco', 'asquer', 'lamentabl', 'verguenz', 'inacept', 'cutre', 'chinche', 'cucarach', 'sucied', 'pesadilla', 'nefast', 'disgust', 'gross', 'nightmare', 'unacceptable', 'filthy'];
  function tonoFrase(f) {
    const ps = norm(f).match(/[a-zñ]+/g) || []; let pos = 0, neg = 0;
    ps.forEach((p, i) => {
      let v = Extras.POS.some(w => p.startsWith(w)) ? 1 : (Extras.NEG.some(w => p.startsWith(w)) || NEG2.some(w => p.startsWith(w))) ? -1 : 0;
      if (v && (Extras.NIEGA.has(ps[i - 1]) || Extras.NIEGA.has(ps[i - 2]))) v = -v;
      if (v > 0) pos++; else if (v < 0) neg++;
    });
    return { pos, neg };
  }
  function estrellasDe(t) {
    const st = (t.match(/★/g) || []).length; if (st) return Math.min(5, st);
    let m = t.match(/(\d(?:[.,]\d)?)\s*(?:\/\s*5\b|de 5\b|estrellas?|stars?)/i); if (m) return Math.min(5, Math.round(parseFloat(m[1].replace(',', '.'))));
    m = t.match(/(\d{1,2}(?:[.,]\d)?)\s*\/\s*10\b/); if (m) return Math.min(5, Math.max(1, Math.round(parseFloat(m[1].replace(',', '.')) / 2)));
    return null;
  }
  function analizar(texto, nombre = '', estrellas = null) {
    const frases = texto.split(/[.!?¡¿\n]+|\b(?:pero|aunque|sin embargo|but|however)\b/i).filter(f => f.trim());
    const tp = new Set(), tn = new Set(); let pos = 0, neg = 0;
    frases.forEach(f => {
      const tf = tonoFrase(f), n = norm(f); pos += tf.pos; neg += tf.neg;
      Extras.TEMAS.forEach(t => { if (t.claves.some(c => n.includes(c))) { if (tf.neg > tf.pos) tn.add(t.id); else if (tf.pos > 0) tp.add(t.id); } });
    });
    tn.forEach(id => tp.delete(id));
    let tono = estrellas != null ? (estrellas >= 4 ? 'positiva' : estrellas === 3 ? 'mixta' : 'negativa') : (pos > 0 && neg > 0 ? 'mixta' : neg > pos ? 'negativa' : pos > 0 ? 'positiva' : 'mixta');
    if (tono === 'positiva' && neg > 0 && tn.size) tono = 'mixta';
    const n = norm(texto) + ' ', urgente = URGENTE.some(w => n.includes(w));
    return { texto: texto.trim(), nombre: nombre.trim(), estrellas, tono, temasPos: [...tp], temasNeg: [...tn], urgente, idioma: idioma(texto) };
  }
  // Separa el texto pegado en reseñas: una línea en blanco entre cada una
  function trocear(bruto) {
    return bruto.split(/\n\s*\n/).map(b => b.trim()).filter(b => b.length > 3).map(b => {
      const ls = b.split('\n').map(l => l.trim()).filter(Boolean);
      const est = estrellasDe(b); let nombre = '';
      if (ls.length > 1 && ls[0].length <= 30 && !/[!?]$/.test(ls[0]) && ls[0].split(/\s+/).length <= 4 && /^[A-ZÁÉÍÓÚÑ]/.test(ls[0]) && !(ls[0].endsWith('.') && ls[0].length > 12) && !estrellasDe(ls[0])) nombre = ls.shift();
      const cuerpo = ls.filter(l => !/^(★+|\d(?:[.,]\d)?\s*(?:\/\s*5|de 5|estrellas?|stars?)\.?)$/i.test(l)).join(' ');
      return analizar(cuerpo || b, nombre, est);
    });
  }

  // ---------- Respuestas ----------
  const NOM = { es: { comida: 'la comida', limpieza: 'la limpieza', personal: 'el trato del equipo', habitacion: 'la habitación', precio: 'la relación calidad-precio', ubicacion: 'la ubicación', instalaciones: 'las instalaciones', animacion: 'la animación', ruido: 'la tranquilidad', wifi: 'la conexión wifi', envio: 'el envío', web: 'nuestra web', producto: 'el producto' },
    en: { comida: 'the food', limpieza: 'the cleanliness', personal: 'our team', habitacion: 'the room', precio: 'the value for money', ubicacion: 'the location', instalaciones: 'the facilities', animacion: 'the entertainment', ruido: 'the peace and quiet', wifi: 'the wifi', envio: 'the delivery', web: 'our website', producto: 'the product' } };
  const ACCION = { es: { comida: 'trasladado tu comentario al equipo de cocina para revisar el menú', limpieza: 'reforzado la revisión diaria de limpieza', personal: 'hablado con el equipo para mejorar la atención', habitacion: 'revisado el estado de las habitaciones', precio: 'revisado cómo explicamos lo que incluye cada tarifa', ubicacion: 'añadido información más clara sobre cómo llegar', instalaciones: 'programado una revisión de las instalaciones', animacion: 'compartido tu opinión con el equipo de animación', ruido: 'revisado las zonas con más ruido', wifi: 'revisado la conexión wifi', envio: 'revisado tu pedido con la empresa de transporte', web: 'pasado tu comentario al equipo de la web', producto: 'revisado el producto con nuestro equipo de calidad' },
    en: { comida: 'shared your comments with our kitchen team', limpieza: 'reinforced our daily cleaning checks', personal: 'spoken with the team to improve our service', habitacion: 'checked the condition of our rooms', precio: 'reviewed how we explain what each rate includes', ubicacion: 'added clearer directions', instalaciones: 'scheduled a review of our facilities', animacion: 'shared your feedback with our entertainment team', ruido: 'reviewed the noisiest areas', wifi: 'checked the wifi connection', envio: 'reviewed your order with the courier', web: 'passed your comments to our web team', producto: 'reviewed the product with our quality team' } };
  const unir = (xs, y) => xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ` ${y} ` + xs[xs.length - 1];
  const hash = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  function responder(rs) {
    const marca = Marca.get().nombre || 'nuestro equipo', firma = op.firma || (rs.idioma === 'en' ? `The ${marca} team` : `El equipo de ${marca}`);
    const v = (hash(rs.texto) + (rs.variante || 0)) % 3, f = op.tono === 'formal', nm = rs.nombre ? rs.nombre.split(' ')[0] : '';
    const contacto = op.contacto || (rs.idioma === 'en' ? '[your email]' : '[tu correo]');
    if (rs.idioma === 'en') {
      const L = NOM.en, pos = rs.temasPos.map(t => L[t]), neg = rs.temasNeg.filter(t => t !== 'ruido').map(t => L[t]);
      const p = [];
      p.push(nm ? `Dear ${nm},` : 'Dear guest,');
      if (rs.tono === 'positiva') p.push([`Thank you so much for your wonderful review!`, `What a lovely review, thank you!`, `Thank you for taking the time to share your experience!`][v] + (pos.length ? ` We're delighted that you enjoyed ${unir(pos, 'and')}.` : ` We're delighted you had a great time with us.`));
      else { p.push([`Thank you for taking the time to share your experience.`, `Thank you for your honest feedback.`, `We appreciate you telling us about your experience.`][v]); if (pos.length) p.push(`We're glad you enjoyed ${unir(pos, 'and')}.`); }
      if (neg.length) p.push(`We're very sorry that ${unir(neg, 'and')} did not meet your expectations.`);
      if (rs.temasNeg.includes('ruido')) p.push(`We also apologise for the noise.`);
      const acc = rs.temasNeg.map(t => ACCION.en[t]).filter(Boolean);
      if (acc.length) p.push(`We have already ${unir(acc.slice(0, 2), 'and')}.`);
      else if (rs.tono === 'negativa') p.push(`We have shared your comments with the whole team so we can improve.`);
      if (rs.urgente) p.push(`We would like to speak with you directly: please write to us at ${contacto} so we can sort this out as soon as possible.`);
      p.push(rs.tono === 'positiva' ? [`We hope to welcome you back very soon!`, `See you again soon!`, `We look forward to having you back!`][v] : `We would love the chance to show you that we can do better.`);
      return p.join(' ').replace(/^(Dear [^,]+,) /, '$1\n\n') + `\n\nBest regards,\n${firma}`;
    }
    const L = NOM.es, pos = rs.temasPos.map(t => L[t]), negIds = rs.temasNeg.filter(t => t !== 'ruido'), neg = negIds.map(t => L[t]);
    const plural = neg.length > 1 || negIds.some(t => ['instalaciones'].includes(t));
    const p = [];
    p.push(f ? (nm ? `Estimado/a ${nm}:` : 'Estimado/a cliente:') : (nm ? `¡Hola, ${nm}!` : '¡Hola!'));
    if (rs.tono === 'positiva') {
      p.push(f ? [`Le agradecemos mucho su reseña.`, `Muchas gracias por dedicarnos unas palabras tan amables.`, `Le damos las gracias por compartir su experiencia.`][v] : [`¡Muchísimas gracias por tu reseña!`, `¡Qué alegría leer esto, muchas gracias!`, `¡Gracias por tomarte el tiempo de escribirnos!`][v]);
      p.push(pos.length ? (f ? `Nos complace saber que disfrutó de ${unir(pos, 'y')}.` : `Nos alegra muchísimo que hayas disfrutado de ${unir(pos, 'y')}.`) : (f ? `Nos complace saber que su experiencia fue tan positiva.` : `Nos alegra mucho que lo hayas pasado tan bien.`));
    } else {
      p.push(f ? [`Le agradecemos que se haya tomado el tiempo de contarnos su experiencia.`, `Gracias por su opinión sincera.`, `Valoramos mucho que comparta su experiencia con nosotros.`][v] : [`Gracias por tomarte el tiempo de contarnos tu experiencia.`, `Gracias por tu opinión sincera.`, `Te agradecemos mucho que nos lo cuentes.`][v]);
      if (pos.length) p.push(f ? `Nos alegra que disfrutara de ${unir(pos, 'y')}.` : `Nos alegra que te gustara ${unir(pos, 'y')}.`);
    }
    if (neg.length) p.push(f ? `Lamentamos sinceramente que ${unir(neg, 'y')} no ${plural ? 'estuvieran' : 'estuviera'} a la altura de lo que esperaba.` : `Sentimos mucho que ${unir(neg, 'y')} no ${plural ? 'estuvieran' : 'estuviera'} a la altura.`);
    if (rs.temasNeg.includes('ruido')) p.push(f ? 'Le pedimos disculpas también por las molestias del ruido.' : 'Sentimos también las molestias por el ruido.');
    const acc = rs.temasNeg.map(t => ACCION.es[t]).filter(Boolean).map(a => f ? a.replace('tu comentario', 'su comentario').replace('tu pedido', 'su pedido').replace('tu opinión', 'su opinión') : a);
    if (acc.length) p.push(`Ya hemos ${unir(acc.slice(0, 2), 'y')}.`);
    else if (rs.tono === 'negativa') p.push(f ? 'Hemos trasladado sus comentarios a todo el equipo para mejorar.' : 'Hemos compartido tus comentarios con todo el equipo para mejorar.');
    if (rs.urgente) p.push(f ? `Nos gustaría hablar con usted directamente: le rogamos que nos escriba a ${contacto} para resolverlo cuanto antes.` : `Nos gustaría hablar contigo directamente: escríbenos a ${contacto} y lo resolvemos cuanto antes.`);
    p.push(rs.tono === 'positiva' ? (f ? [`Esperamos tener el placer de recibirle de nuevo.`, `Será un placer volver a atenderle.`, `Le esperamos de nuevo muy pronto.`][v] : [`¡Esperamos verte de nuevo muy pronto!`, `¡Te esperamos pronto!`, `¡Hasta la próxima!`][v])
      : (f ? 'Nos encantaría tener la oportunidad de demostrarle que podemos hacerlo mejor.' : 'Nos encantaría tener otra oportunidad para demostrarte que podemos hacerlo mejor.'));
    const saludo = p.shift();
    return `${saludo}\n\n${p.join(' ').replace(/\bde el\b/g, 'del').replace(/\ba el\b/g, 'al')}\n\n${f ? 'Atentamente,' : 'Un saludo,'}\n${firma}`;
  }

  // ---------- Interfaz ----------
  const TONO = { positiva: ['🟢', 'Positiva'], mixta: ['🟡', 'Mixta'], negativa: ['🔴', 'Negativa'] };
  const nombreTema = id => (Extras.TEMAS.find(t => t.id === id) || { nombre: id, icono: '' });
  function agregar(nuevas) {
    nuevas.forEach(n => { if (lista.some(x => x.texto === n.texto)) return; n.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); n.respuesta = responder(n); lista.unshift(n); });
    guardar(); pintarLista();
  }
  function pintar(c, r, extra, opciones) {
    cont = c; datos = { r, extra }; avisar = opciones.avisar || avisar;
    c.innerHTML = `<article class="tarjeta"><h3>Meter reseñas</h3>
        <p class="ayuda">Copia las reseñas de Google, TripAdvisor o Booking y pégalas aquí, con una línea en blanco entre cada una. Si la primera línea es el nombre y hay estrellas (★★★★★ o «4/5»), también se usan.</p>
        <textarea class="rs-pegar" data-rs-pegar rows="6" placeholder="María G.&#10;★★★★★&#10;Todo genial, el personal muy amable y la piscina estupenda.&#10;&#10;Juan&#10;2/5&#10;La habitación estaba sucia y la comida fría."></textarea>
        <div class="botones" style="margin-top:10px"><button type="button" class="boton boton-marca" data-rs-anadir>Analizar y responder</button>
          <button type="button" class="boton boton-suave" data-rs-archivo${r.cfg.textos.length ? '' : ' hidden'}>Cargar las del archivo</button>
          <button type="button" class="boton boton-suave" data-rs-vaciar>Vaciar la bandeja</button></div>
        <div class="rs-ajustes">
          <label>Tono<select data-rs-op="tono"><option value="cercano">Cercano (tú)</option><option value="formal">Formal (usted)</option></select></label>
          <label>Firma<input type="text" data-rs-op="firma" placeholder="El equipo de ${esc(Marca.get().nombre)}" value="${esc(op.firma)}"></label>
          <label>Contacto para casos urgentes<input type="text" data-rs-op="contacto" placeholder="correo o teléfono" value="${esc(op.contacto)}"></label>
        </div></article>
      <div data-rs-resumen></div>
      <div class="rs-filtros" data-rs-filtros></div>
      <div class="rs-lista" data-rs-lista></div>
      <p class="ayuda">Las respuestas se escriben con plantillas a partir de lo que dice cada reseña. Revísalas antes de publicarlas: se copian y se pegan en Google, TripAdvisor o Booking, porque esas webs no dejan publicar desde otras aplicaciones sin su permiso oficial.</p>`;
    c.querySelector('[data-rs-op="tono"]').value = op.tono;
    c.querySelector('[data-rs-anadir]').addEventListener('click', () => {
      const ta = c.querySelector('[data-rs-pegar]'), nuevas = trocear(ta.value);
      if (!nuevas.length) return avisar('Pega al menos una reseña.', true);
      agregar(nuevas); ta.value = ''; avisar(`${nuevas.length} reseña${nuevas.length > 1 ? 's' : ''} analizada${nuevas.length > 1 ? 's' : ''}`);
    });
    c.querySelector('[data-rs-archivo]').addEventListener('click', () => {
      const col = r.cfg.textos[0], cinco = r.escala && r.escala.min >= 1 && r.escala.max <= 5;
      const nuevas = r.usadas.map((f, i) => ({ t: String(f[col] || '').trim(), y: r.y[i] })).filter(x => x.t.length > 10).slice(0, 120).map(x => analizar(x.t, '', cinco ? Math.round(x.y) : null));
      agregar(nuevas); avisar(`${nuevas.length} reseñas cargadas del archivo`);
    });
    c.querySelector('[data-rs-vaciar]').addEventListener('click', () => { if (!lista.length) return; lista = []; guardar(); pintarLista(); avisar('Bandeja vacía'); });
    c.querySelectorAll('[data-rs-op]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      op[inp.dataset.rsOp] = inp.value; lista.forEach(x => { if (!x.editada) x.respuesta = responder(x); }); guardar();
      clearTimeout(pintar._t); pintar._t = setTimeout(pintarLista, 250);
    }));
    pintarLista();
  }
  function pintarLista() {
    if (!cont) return;
    const n = lista.length, cuenta = t => lista.filter(x => x.tono === t).length, urg = lista.filter(x => x.urgente).length, pend = lista.filter(x => !x.hecha).length;
    const quejas = {}; lista.forEach(x => x.temasNeg.forEach(t => { quejas[t] = (quejas[t] || 0) + 1; }));
    const topQ = Object.entries(quejas).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const pct = v => n ? Math.round(v / n * 100) : 0;
    cont.querySelector('[data-rs-resumen]').innerHTML = n ? `<div class="rs-kpis">
      <div class="kpi"><b>${n}</b><span>reseñas en la bandeja</span></div>
      <div class="kpi"><b>${pct(cuenta('positiva'))} %</b><span>🟢 positivas</span></div>
      <div class="kpi"><b>${pct(cuenta('mixta'))} %</b><span>🟡 mixtas</span></div>
      <div class="kpi"><b>${pct(cuenta('negativa'))} %</b><span>🔴 negativas</span></div>
      <div class="kpi"><b>${pend}</b><span>sin responder${urg ? ` · <strong class="t-mejorar">${urg} urgente${urg > 1 ? 's' : ''}</strong>` : ''}</span></div></div>
      ${topQ.length ? `<p class="rs-quejas">Lo que más se critica: ${topQ.map(([t, k]) => `${nombreTema(t).icono} <b>${esc(nombreTema(t).nombre.toLowerCase())}</b> (${k})`).join(' · ')}</p>` : ''}` : '';
    const FIL = [['todas', 'Todas', n], ['pendientes', 'Sin responder', pend], ['urgentes', '⚠ Urgentes', urg], ['negativa', '🔴 Negativas', cuenta('negativa')], ['mixta', '🟡 Mixtas', cuenta('mixta')], ['positiva', '🟢 Positivas', cuenta('positiva')]];
    cont.querySelector('[data-rs-filtros]').innerHTML = n ? FIL.map(([k, t, c]) => `<button type="button" class="chip${op.filtro === k ? ' activo' : ''}" data-rs-fil="${k}">${t} <small>${c}</small></button>`).join('') : '';
    cont.querySelectorAll('[data-rs-fil]').forEach(b => b.addEventListener('click', () => { op.filtro = b.dataset.rsFil; guardar(); pintarLista(); }));
    const orden = { negativa: 0, mixta: 1, positiva: 2 };
    const vis = lista.filter(x => op.filtro === 'todas' || (op.filtro === 'pendientes' && !x.hecha) || (op.filtro === 'urgentes' && x.urgente) || x.tono === op.filtro)
      .sort((a, b) => (a.hecha - b.hecha) || (b.urgente - a.urgente) || (orden[a.tono] - orden[b.tono]));
    cont.querySelector('[data-rs-lista]').innerHTML = !n ? '<div class="tarjeta vacio">La bandeja está vacía. Pega unas reseñas arriba o carga las del archivo.</div>'
      : !vis.length ? '<p class="vacio">No hay reseñas con este filtro.</p>'
      : vis.map(x => `<article class="tarjeta rs-item${x.urgente ? ' urgente' : ''}${x.hecha ? ' hecha' : ''}" data-rs-id="${x.id}">
        <header><span class="rs-tono ${x.tono}">${TONO[x.tono][0]} ${TONO[x.tono][1]}</span>${x.urgente ? '<span class="rs-urg">⚠ Urgente</span>' : ''}${x.estrellas ? `<span class="etiqueta-t">${'★'.repeat(x.estrellas)}${'☆'.repeat(5 - x.estrellas)}</span>` : ''}<span class="etiqueta-t">${x.idioma === 'en' ? '🇬🇧 Inglés' : '🇪🇸 Español'}</span>${x.nombre ? `<b>${esc(x.nombre)}</b>` : ''}${x.hecha ? '<span class="rs-hecha">✓ Respondida</span>' : ''}</header>
        <blockquote class="rs-texto">${esc(x.texto)}</blockquote>
        ${x.temasPos.length || x.temasNeg.length ? `<div class="rs-temas">${x.temasPos.map(t => `<span class="rs-tema bien">${nombreTema(t).icono} ${esc(nombreTema(t).nombre)}</span>`).join('')}${x.temasNeg.map(t => `<span class="rs-tema mal">${nombreTema(t).icono} ${esc(nombreTema(t).nombre)}</span>`).join('')}</div>` : ''}
        <label class="rs-etq">Respuesta propuesta${x.editada ? ' (editada por ti)' : ''}</label>
        <textarea class="rs-resp" data-rs-resp rows="${Math.min(14, Math.ceil(x.respuesta.length / 90) + x.respuesta.split('\n').length)}">${esc(x.respuesta)}</textarea>
        <div class="botones"><button type="button" class="boton boton-marca peq" data-rs-copiar>Copiar</button><button type="button" class="boton boton-suave peq" data-rs-otra>↻ Otra versión</button>
          <button type="button" class="boton boton-suave peq" data-rs-hecha>${x.hecha ? '↩ Marcar sin responder' : '✓ Marcar como respondida'}</button><button type="button" class="boton boton-suave peq" data-rs-borrar aria-label="Borrar">🗑</button></div>
      </article>`).join('');
    cont.querySelectorAll('[data-rs-id]').forEach(card => {
      const x = lista.find(y => y.id === card.dataset.rsId);
      card.querySelector('[data-rs-resp]').addEventListener('input', e => { x.respuesta = e.target.value; x.editada = true; guardar(); });
      card.querySelector('[data-rs-copiar]').addEventListener('click', () => navigator.clipboard.writeText(x.respuesta).then(() => avisar('Respuesta copiada: pégala en la web de la reseña'), () => avisar('No se ha podido copiar', true)));
      card.querySelector('[data-rs-otra]').addEventListener('click', () => { x.variante = (x.variante || 0) + 1; x.editada = false; x.respuesta = responder(x); guardar(); pintarLista(); });
      card.querySelector('[data-rs-hecha]').addEventListener('click', () => { x.hecha = !x.hecha; guardar(); pintarLista(); });
      card.querySelector('[data-rs-borrar]').addEventListener('click', () => { lista = lista.filter(y => y !== x); guardar(); pintarLista(); });
    });
  }
  Marca.alCambiar(() => { lista.forEach(x => { if (!x.editada) x.respuesta = responder(x); }); if (cont && cont.querySelector('[data-rs-lista]') && document.activeElement?.tagName !== 'TEXTAREA') pintarLista(); });

  return { pintar, analizar, trocear, responder, lista: () => lista };
})();
