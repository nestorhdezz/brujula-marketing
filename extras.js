// Análisis extra de la brújula: metas, ideas de marketing, temas y tono de los comentarios,
// comparación de dos grupos, calidad de los datos y fiabilidad de los resultados.
const Extras = (() => {
  'use strict';
  const { media, desv, correlacion, pT } = Est;
  const f2 = Analisis.f2;
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const B = n => Datos.bonito(n).toLowerCase();

  // ---------- Temas de marketing: palabras clave, acciones e indicador ----------
  const TEMAS = [
    { id: 'comida', nombre: 'Comida', icono: '🍽️', claves: ['comida', 'desayun', 'buffet', 'bufe', 'restaur', 'cena', 'almuerzo', 'plato', 'menu', 'cocina', 'food', 'breakfast', 'dinner', 'meal'],
      arreglar: ['Revisar los platos que más se critican y renovar el menú.', 'Controlar la temperatura y la reposición del buffet en las horas punta.', 'Pasar una encuesta de dos preguntas sobre la comida al final de la estancia.'],
      comunicar: ['Reels de los platos y del equipo de cocina en Instagram y TikTok.', 'Destacar la gastronomía en la web y en las fichas de Booking y Google.'], kpi: 'nota media de la comida' },
    { id: 'limpieza', nombre: 'Limpieza', icono: '🧽', claves: ['limpi', 'sucio', 'sucia', 'suciedad', 'polvo', 'higien', 'olor', 'clean', 'dirty'],
      arreglar: ['Añadir una revisión diaria con una lista de comprobación por zonas.', 'Reforzar el equipo de limpieza los días de más ocupación.', 'Responder cada queja de limpieza en menos de 24 horas.'],
      comunicar: ['Enseñar los protocolos de limpieza en la web y en redes.', 'Usar frases reales de clientes sobre la limpieza en los anuncios.'], kpi: 'porcentaje de opiniones con quejas de limpieza' },
    { id: 'personal', nombre: 'Atención y personal', icono: '🤝', claves: ['personal', 'atencion', 'atent', 'amabl', 'trato', 'recepci', 'servicio', 'camarer', 'empleado', 'soporte', 'staff', 'friendly', 'rude'],
      arreglar: ['Formar al equipo en atención al cliente y en cómo resolver quejas.', 'Medir el tiempo de respuesta a las consultas y fijar un máximo.', 'Reconocer cada mes al empleado mejor valorado por los clientes.'],
      comunicar: ['Presentar al equipo en redes con historias cortas.', 'Pedir reseña a los clientes justo después de una buena atención.'], kpi: 'nota media de la atención' },
    { id: 'habitacion', nombre: 'Habitación y descanso', icono: '🛏️', claves: ['habitaci', 'cama', 'colchon', 'almohad', 'bano', 'ducha', 'toalla', 'insonoriz', 'room', 'bed', 'bathroom', 'shower'],
      arreglar: ['Hacer una lista de las habitaciones con más quejas y renovarlas primero.', 'Revisar colchones, aire acondicionado y baños en cada cambio de temporada.', 'Ofrecer un cambio de habitación rápido cuando haya una queja.'],
      comunicar: ['Fotos y vídeos reales de las habitaciones renovadas.', 'Promocionar las habitaciones superiores con una ventaja clara.'], kpi: 'nota media de la habitación' },
    { id: 'precio', nombre: 'Precio', icono: '💶', claves: ['precio', 'caro', 'barato', 'tarifa', 'coste', 'oferta', 'descuento', 'pago', 'price', 'expensive', 'cheap', 'value'],
      arreglar: ['Explicar mejor qué incluye cada tarifa antes de la compra.', 'Crear paquetes con extras que suban el valor percibido sin bajar el precio.', 'Premiar a los clientes que repiten en vez de hacer rebajas generales.'],
      comunicar: ['Comparativa sencilla de todo lo que incluye el precio.', 'Ofertas por reservar o comprar con antelación.'], kpi: 'nota de la relación calidad-precio' },
    { id: 'ubicacion', nombre: 'Ubicación', icono: '📍', claves: ['ubicaci', 'situaci', 'playa', 'centro', 'cerca', 'lejos', 'zona', 'location', 'beach'],
      arreglar: ['Dar información clara de cómo llegar y de los transportes.', 'Ofrecer traslados o acuerdos con taxis y alquiler de coches.', 'Recomendar planes cercanos para aprovechar la zona.'],
      comunicar: ['Contenido sobre la zona: playas, rutas y planes cerca.', 'Mapa con distancias reales en la web.'], kpi: 'nota media de la ubicación' },
    { id: 'instalaciones', nombre: 'Instalaciones', icono: '🏊', claves: ['piscina', 'instalacion', 'gimnas', 'spa', 'jardin', 'hamaca', 'ascensor', 'pool', 'gym'],
      arreglar: ['Hacer un plan de mantenimiento con fechas para cada instalación.', 'Controlar el aforo y la temperatura de las piscinas.', 'Avisar antes de la llegada de las obras o cierres.'],
      comunicar: ['Vídeos de las instalaciones en las horas más bonitas del día.', 'Promocionar experiencias: spa, piscina o gimnasio.'], kpi: 'nota media de las instalaciones' },
    { id: 'animacion', nombre: 'Animación y actividades', icono: '🎉', claves: ['animaci', 'actividad', 'espectacul', 'show', 'entreten', 'musica', 'fiesta', 'miniclub', 'entertainment'],
      arreglar: ['Renovar el programa de actividades con lo que piden los clientes.', 'Separar las actividades por públicos: familias, parejas y amigos.', 'Publicar el horario de actividades cada mañana.'],
      comunicar: ['Historias en directo de las actividades del día.', 'Calendario de eventos especiales en la web y en redes.'], kpi: 'nota media de la animación' },
    { id: 'ruido', nombre: 'Ruido', icono: '🔇', claves: ['ruido', 'ruidos', 'molest', 'noise', 'noisy'],
      arreglar: ['Mejorar el aislamiento de las habitaciones con más quejas.', 'Fijar horarios de silencio y respetarlos.', 'Asignar habitaciones tranquilas a quien lo pida al reservar.'],
      comunicar: ['Ofrecer la opción «habitación tranquila» al reservar.'], kpi: 'porcentaje de quejas por ruido' },
    { id: 'wifi', nombre: 'Wifi y tecnología', icono: '📶', claves: ['wifi', 'internet', 'conexion', 'cobertura', 'television'],
      arreglar: ['Medir la velocidad del wifi en todas las zonas y reforzar las peores.', 'Dar el wifi gratis y sin pasos complicados.'],
      comunicar: ['Anunciar el wifi rápido como ventaja para quien trabaja a distancia.'], kpi: 'quejas sobre la conexión' },
    { id: 'envio', nombre: 'Envío y entrega', icono: '📦', claves: ['envio', 'entrega', 'paquete', 'retraso', 'mensajer', 'rapidez', 'plazo', 'shipping', 'delivery'],
      arreglar: ['Revisar con la empresa de transporte los envíos que llegan tarde.', 'Avisar al cliente en cada paso del envío con un enlace de seguimiento.', 'Dar un plazo de entrega realista en la web.'],
      comunicar: ['Destacar el envío rápido o gratis en los anuncios.', 'Mensajes del tipo «pide hoy y lo tienes mañana».'], kpi: 'días medios de entrega' },
    { id: 'web', nombre: 'Web y compra online', icono: '💻', claves: ['web', 'pagina', 'facilidad', 'carrito', 'checkout', 'online', 'website', 'app'],
      arreglar: ['Probar la compra con usuarios reales y quitar los pasos que sobran.', 'Revisar la velocidad de la web en el móvil.', 'Añadir más formas de pago y un chat de ayuda.'],
      comunicar: ['Enseñar en un vídeo corto lo fácil que es comprar.'], kpi: 'porcentaje de carritos abandonados' },
    { id: 'producto', nombre: 'Producto', icono: '🎁', claves: ['producto', 'calidad', 'articulo', 'material', 'defect', 'roto', 'product', 'quality'],
      arreglar: ['Revisar los productos con más devoluciones y quejas.', 'Mejorar las fotos y descripciones para que no haya sorpresas.', 'Controlar la calidad antes de enviar.'],
      comunicar: ['Reseñas y fotos de clientes reales en la ficha del producto.', 'Contenido que muestre cómo se hace el producto.'], kpi: 'porcentaje de devoluciones' }
  ];
  const GENERICO = { id: 'otro', nombre: 'Otro', icono: '🧭',
    arreglar: ['Preguntar a los clientes con una encuesta corta qué falla exactamente.', 'Nombrar a un responsable y fijar una meta mensual.', 'Revisar el resultado cada mes con datos nuevos.'],
    comunicar: ['Usar este punto fuerte como mensaje principal en redes y en la web.'], kpi: 'media del factor' };

  const temaDe = nombre => { const n = norm(nombre).replace(/[_-]+/g, ' '); return TEMAS.find(t => t.claves.some(c => n.includes(c))) || GENERICO; };

  // Porcentaje de casos en la parte alta de la escala del factor
  function pctAlto(x) {
    const mn = Math.min(...x), mx = Math.max(...x), ent = x.every(Number.isInteger);
    let cumple, texto;
    if (mn >= -1 && mx <= 1 && ent) { cumple = v => v > 0; texto = 'lo menciona para bien'; }
    else if (ent && mn >= 1 && mx <= 5) { cumple = v => v >= 4; texto = 'lo valora con 4 o 5'; }
    else if (mn >= 0 && mx <= 10) { cumple = v => v >= 8; texto = 'lo valora con un 8 o más'; }
    else return null;
    return { pct: x.filter(cumple).length / x.length * 100, texto };
  }

  // ---------- Calculadora de metas ----------
  // Reparte la subida necesaria entre los factores que influyen, empezando por los prioritarios.
  // Cada factor puede recorrer como mucho la mitad de lo que le falta hasta el mejor valor de los datos.
  function metas(r, objetivoNuevo) {
    const falta = objetivoNuevo - r.my;
    const orden = { 'Mejorar ya': 0, 'Vigilar': 1, 'Mantener y comunicar': 2, 'Poca prioridad': 3 };
    const cand = r.factores.filter(f => f.b > 0 && (f.sig || f.grupo !== 'Poca prioridad'))
      .sort((a, b) => (orden[a.grupo] ?? 4) - (orden[b.grupo] ?? 4) || b.b - a.b);
    let resto = Math.max(0, falta);
    const pasos = [];
    for (const f of cand) {
      if (resto <= 1e-9) break;
      const tope = (f.max - f.media) * 0.5;
      if (tope <= 0) continue;
      const sube = Math.min(tope, resto / f.b);
      pasos.push({ nombre: f.nombre, de: f.media, a: f.media + sube, aporta: sube * f.b, tope: f.media + tope });
      resto -= sube * f.b;
    }
    const maximo = r.my + cand.reduce((s, f) => s + Math.max(0, (f.max - f.media) * 0.5) * f.b, 0);
    return { falta, pasos, alcanza: resto <= 1e-6, maximo: Math.min(r.escala.max, maximo) };
  }

  // ---------- Ideas de marketing ----------
  function acciones(r) {
    const obj = B(r.objetivo), out = [];
    const xDe = nombre => r.X[r.cfg.factores.indexOf(nombre)] || [];
    const flojos = r.factores.filter(f => ['Mejorar ya', 'Vigilar', 'Efecto negativo'].includes(f.grupo)).sort((a, b) => b.ganancia - a.ganancia).slice(0, 4);
    flojos.forEach((f, i) => {
      const t = temaDe(f.nombre);
      out.push({ tipo: 'arreglar', urgente: i === 0, icono: t.icono, titulo: `Mejorar ${B(f.nombre)}`,
        porque: f.grupo === 'Efecto negativo' ? `Cuanto más alto es, peor va ${obj}.` : `Está al ${Math.round(f.desempeno * 100)} % de su nivel y ${f.grupo === 'Mejorar ya' ? 'es de lo que más pesa' : 'algo influye'} en ${obj}.`,
        lista: t.arreglar, kpi: t.kpi === 'media del factor' ? `media de ${B(f.nombre)}` : t.kpi,
        meta: `Subir la media de ${B(f.nombre)} de ${f2(f.media)} a ${f2(f.media + (f.max - f.media) * 0.25)}.` });
    });
    const fuertes = r.factores.filter(f => f.grupo === 'Mantener y comunicar' || (f.sig && f.beta > 0 && f.desempeno >= r.cortes.nivel)).sort((a, b) => b.beta - a.beta).slice(0, 3);
    fuertes.forEach(f => {
      const t = temaDe(f.nombre), pa = pctAlto(xDe(f.nombre));
      out.push({ tipo: 'comunicar', icono: t.icono, titulo: `Comunicar ${B(f.nombre)}`,
        porque: `Pesa en ${obj} y ya está en buen nivel (${Math.round(f.desempeno * 100)} %).`, lista: t.comunicar,
        mensaje: pa && pa.pct >= 30 ? `El ${Math.round(pa.pct)} % de nuestros clientes ${pa.texto}: ${B(f.nombre)}.` : `${Datos.bonito(f.nombre)}: lo que más valoran nuestros clientes.` });
    });
    const seg = r.segmentos.find(s => s.p < 0.05);
    if (seg) {
      const peor = seg.lista[seg.lista.length - 1], mejor = seg.lista[0];
      out.push({ tipo: 'grupo', icono: '🎯', titulo: `Campaña para «${peor.grupo}»`,
        porque: `Es el grupo con peor ${obj} según ${B(seg.nombre)}: ${f2(peor.media)} frente a ${f2(mejor.media)} de «${mejor.grupo}».`,
        lista: [`Preguntar a este grupo qué espera y qué le ha fallado.`, `Crear una oferta o un servicio pensado solo para «${peor.grupo}».`, `Medir ${obj} de este grupo por separado cada mes.`] });
    }
    if (r.satis && r.satis.bajo > 0) {
      const nombre = r.satis.nombres[2].split(' ')[0].toLowerCase();
      out.push({ tipo: 'recuperar', icono: '💌', titulo: `Recuperar a los ${nombre}`,
        porque: `Son el ${Math.round(r.satis.bajo)} % de los casos. Un cliente que ve su queja resuelta suele volver.`,
        lista: ['Contestar en menos de 24 horas a cada opinión negativa.', 'Ofrecer una compensación pequeña y concreta.', 'Volver a preguntar a las dos semanas si se ha resuelto.'],
        plantilla: `Hola, [nombre]:\n\nGracias por contarnos tu experiencia. Sentimos que ${flojos[0] ? B(flojos[0].nombre) : 'tu experiencia'} no estuviera a la altura. Ya lo hemos revisado con el equipo y estamos aplicando cambios.\n\nNos gustaría compensarte con [ventaja concreta] en tu próxima visita. Si quieres, responde a este mensaje y lo dejamos preparado.\n\nUn saludo,\n[firma]` });
    }
    if (r.tipos && r.tipos.claro) {
      const bueno = r.tipos.grupos[0];
      out.push({ tipo: 'fidelizar', icono: '⭐', titulo: `Convertir a los ${bueno.nombre.toLowerCase()} en embajadores`,
        porque: `Son el ${Math.round(bueno.pct)} % y su ${obj} media es ${f2(bueno.media)}.`,
        lista: ['Pedirles una reseña pública justo después de la compra o la estancia.', 'Darles un código para invitar a amigos con ventaja para los dos.', 'Contenido hecho por ellos (fotos, vídeos) para las redes.'] });
    }
    return out;
  }

  // ---------- Temas y tono de los comentarios ----------
  const POS = ['excelent', 'genial', 'perfect', 'maravill', 'encant', 'estupend', 'fantast', 'increibl', 'recomend', 'amabl', 'agradabl', 'comod', 'precios', 'bonit', 'impecabl', 'delicios', 'atent', 'bueno', 'buena', 'buenisim', 'mejor', 'great', 'excellent', 'amazing', 'love', 'friendly', 'nice', 'good', 'wonderful', 'best', 'helpful', 'beautiful'];
  const NEG = ['malo', 'mala', 'pesim', 'horribl', 'terribl', 'sucio', 'sucia', 'fatal', 'decepci', 'peor', 'caro', 'ruido', 'frio', 'fria', 'lento', 'lenta', 'roto', 'rota', 'problema', 'queja', 'mediocre', 'escas', 'viejo', 'vieja', 'antigu', 'desagradabl', 'borde', 'critica', 'limitad', 'bad', 'dirty', 'awful', 'worst', 'poor', 'rude', 'noisy', 'disappoint', 'broken', 'slow', 'expensive'];
  const NIEGA = new Set(['no', 'ni', 'nada', 'nunca', 'not', 'sin']);
  function tono(texto) {
    const ps = norm(texto).match(/[a-zñ]+/g) || [];
    let s = 0;
    ps.forEach((p, i) => {
      const v = POS.some(w => p.startsWith(w)) ? 1 : NEG.some(w => p.startsWith(w)) ? -1 : 0;
      if (v) s += NIEGA.has(ps[i - 1]) || NIEGA.has(ps[i - 2]) ? -v : v;
    });
    return s;
  }
  function comentarios(r) {
    const col = r.cfg.textos[0]; if (!col) return null;
    const filas = r.usadas.map((f, i) => ({ t: f[col] || '', y: r.y[i] })).filter(x => x.t.trim().length > 3);
    if (filas.length < 10) return null;
    const temas = TEMAS.map(t => {
      const con = filas.filter(x => { const n = norm(x.t); return t.claves.some(c => n.includes(c)); });
      if (con.length < 3) return null;
      const sin = filas.filter(x => !con.includes(x));
      const neg = con.filter(x => tono(x.t) < 0).length;
      return { ...t, n: con.length, pct: con.length / filas.length * 100, media: media(con.map(x => x.y)), mediaSin: sin.length ? media(sin.map(x => x.y)) : media(con.map(x => x.y)), neg: neg / con.length * 100 };
    }).filter(Boolean).map(t => ({ ...t, dif: t.media - t.mediaSin })).sort((a, b) => b.n - a.n);
    const tonos = filas.map(x => tono(x.t));
    const pos = tonos.filter(v => v > 0).length, neg = tonos.filter(v => v < 0).length;
    const ejemplos = filas.map((x, i) => ({ ...x, s: tonos[i] })).sort((a, b) => a.y - b.y || a.s - b.s).slice(0, 3);
    return { n: filas.length, temas, pos: pos / filas.length * 100, neg: neg / filas.length * 100, neu: (filas.length - pos - neg) / filas.length * 100,
      acuerdo: correlacion(tonos, filas.map(x => x.y)), ejemplos, columna: col };
  }

  // ---------- Comparar dos grupos (t de Welch y d de Cohen) ----------
  function welch(a, b) {
    const n1 = a.length, n2 = b.length;
    if (n1 < 2 || n2 < 2) return null;
    const m1 = media(a), m2 = media(b), v1 = desv(a) ** 2, v2 = desv(b) ** 2;
    const se = Math.sqrt(v1 / n1 + v2 / n2);
    const t = se ? (m1 - m2) / se : 0;
    const gl = se ? (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1)) : 1;
    const sp = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2));
    return { m1, m2, dif: m1 - m2, t, gl, p: se ? pT(Math.abs(t), gl) : 1, d: sp ? (m1 - m2) / sp : 0 };
  }
  function comparar(r, seg, ga, gb) {
    const vals = r.usadas.map(f => f[seg] || 'Sin dato');
    const ia = vals.map((v, i) => v === ga ? i : -1).filter(i => i >= 0), ib = vals.map((v, i) => v === gb ? i : -1).filter(i => i >= 0);
    const fila = (nombre, x) => ({ nombre, ...welch(ia.map(i => x[i]), ib.map(i => x[i])) });
    return { na: ia.length, nb: ib.length, objetivo: fila(r.objetivo, r.y), factores: r.cfg.factores.map((c, j) => fila(c, r.X[j])).filter(x => x.m1 !== undefined) };
  }
  const tamano = d => { const a = Math.abs(d); return a < 0.2 ? 'muy pequeña' : a < 0.5 ? 'pequeña' : a < 0.8 ? 'mediana' : 'grande'; };

  // ---------- Calidad de los datos ----------
  function cuartil(o, q) { const p = (o.length - 1) * q, b = Math.floor(p); return o[b] + (o[b + 1] !== undefined ? (p - b) * (o[b + 1] - o[b]) : 0); }
  function calidad(filas, columnas, r) {
    const total = filas.length;
    const vistos = new Set(); let dup = 0;
    filas.forEach(f => { const k = JSON.stringify(f); if (vistos.has(k)) dup++; else vistos.add(k); });
    const vacios = columnas.filter(c => c.faltan > 0).map(c => ({ nombre: c.nombre, pct: c.faltan / total * 100 })).sort((a, b) => b.pct - a.pct);
    const atipicos = r.cfg.factores.map((c, j) => {
      const o = [...r.X[j]].sort((a, b) => a - b), q1 = cuartil(o, 0.25), q3 = cuartil(o, 0.75), iqr = q3 - q1;
      const k = iqr > 0 ? r.X[j].filter(v => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr).length : 0;
      return { nombre: c, n: k, pct: k / r.n * 100 };
    }).filter(a => a.n > 0).sort((a, b) => b.n - a.n);
    const incompletas = (total - r.n) / total * 100;
    const pctAt = atipicos.length ? Math.max(...atipicos.map(a => a.pct)) : 0;
    let puntos = 100 - Math.min(35, incompletas) - Math.min(20, dup / total * 200) - Math.min(15, pctAt) - (r.n < 50 ? 20 : r.n < 100 ? 8 : 0);
    puntos = Math.max(0, Math.round(puntos));
    return { total, usadas: r.n, incompletas, dup, vacios, atipicos, puntos, nota: puntos >= 85 ? 'Muy buena' : puntos >= 70 ? 'Buena' : puntos >= 50 ? 'Mejorable' : 'Floja' };
  }

  // ---------- Fiabilidad: intervalo de confianza, margen de error y tamaño de muestra ----------
  function tCritico(gl) { let lo = 0, hi = 50; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; pT(m, gl) > 0.05 ? lo = m : hi = m; } return (lo + hi) / 2; }
  function fiabilidad(r) {
    const t = tCritico(r.n - 1), e = t * r.sy / Math.sqrt(r.n);
    const out = { ic: [r.my - e, r.my + e], margen: e, t };
    if (r.satis) { const p = r.satis.alto / 100; out.margenSatis = 1.96 * Math.sqrt(p * (1 - p) / r.n) * 100; }
    return out;
  }
  const muestra = (sy, margen) => Math.ceil((1.96 * sy / margen) ** 2);

  // ---------- Factores que se parecen: correlaciones e inflación de la varianza (VIF) ----------
  function inversa(A) {
    const n = A.length, M = A.map((f, i) => [...f, ...A.map((_, j) => +(i === j))]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
      if (Math.abs(M[p][c]) < 1e-10) return null;
      [M[c], M[p]] = [M[p], M[c]];
      const d = M[c][c]; M[c] = M[c].map(v => v / d);
      for (let i = 0; i < n; i++) if (i !== c) { const k = M[i][c]; M[i] = M[i].map((v, j) => v - k * M[c][j]); }
    }
    return M.map(f => f.slice(n));
  }
  function parecidos(r) {
    const nombres = r.cfg.factores, X = r.X;
    const R = X.map(a => X.map(b => correlacion(a, b)));
    const inv = nombres.length >= 2 ? inversa(R) : null;
    return { nombres, R, vif: nombres.map((_, j) => inv ? inv[j][j] : 1) };
  }

  return { POS, NEG, NIEGA, tono, TEMAS, temaDe, metas, acciones, comentarios, comparar, tamano, calidad, fiabilidad, muestra, parecidos, pctAlto };
})();
