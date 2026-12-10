// Análisis de los datos: qué factores mueven el objetivo, cuáles hay que mejorar primero,
// qué segmentos van peor y qué palabras aparecen en los casos malos. Devuelve también las conclusiones.
const Analisis = (() => {
  'use strict';
  const { media, desv, correlacion, regresion, anova } = Est;
  const f2 = (x, d = 2) => Number(x).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

  const VACIAS = new Set(('a al algo algunas algunos ante antes como con contra cual cuando de del desde donde dos durante e el ella ellas ellos en entre era es esa ese eso esta estaba estas este esto estos fue fueron ha había han hasta hay la las le les lo los mas más me mi muy nada ni no nos o otra otro para pero poco por porque que qué se sea ser si sí sin sobre son su sus también tan te tiene todo todos tu un una uno unos y ya the and was were for with very but not our they this that are have had its it is to of in on at an a as be so too all bien buen buena').split(' '));

  function palabrasDe(texto) {
    return (texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-zñ]{4,}/g) || [])
      .filter(p => !VACIAS.has(p));
  }

  function ejecutar(filas, cfg) {
    const { objetivo, factores, segmentos, textos } = cfg;
    // Solo las filas con objetivo y todos los factores numéricos
    const usadas = filas.filter(f => Datos.numero(f[objetivo]) !== null && factores.every(c => Datos.numero(f[c]) !== null));
    const y = usadas.map(f => Datos.numero(f[objetivo]));
    const X = factores.map(c => usadas.map(f => Datos.numero(f[c])));
    const n = y.length;
    const res = { n, total: filas.length, objetivo, my: media(y), sy: desv(y), y, avisos: [] };
    if (n < 10) { res.error = `Solo hay ${n} filas completas. Hacen falta al menos 10 para sacar conclusiones.`; return res; }

    // 1. Factores: correlación simple y regresión múltiple
    const reg = factores.length && n - factores.length - 1 >= 2 ? regresion(y, X) : null;
    if (factores.length && !reg) res.avisos.push('Hay pocos datos para tantos factores, o algunos factores repiten la misma información. Se usan solo las correlaciones.');
    res.reg = reg;
    res.factores = factores.map((c, j) => {
      const x = X[j], mx = media(x), sx = desv(x), mn = Math.min(...x), mxx = Math.max(...x);
      const r = correlacion(x, y);
      const b = reg ? reg.b[j + 1] : r * res.sy / (sx || 1);           // sin regresión: pendiente simple
      const p = reg ? reg.p[j + 1] : Est.pT(Math.abs(r) * Math.sqrt((n - 2) / Math.max(1e-12, 1 - r * r)), n - 2);
      const beta = sx && res.sy ? b * sx / res.sy : 0;                  // coeficiente tipificado: peso comparable
      const desempeno = mxx > mn ? (mx - mn) / (mxx - mn) : 0.5;        // nivel medio, de 0 (mínimo) a 1 (máximo)
      // Ganancia si los casos por debajo de la media subieran hasta la media
      const ganancia = Math.max(0, b) * media(x.map(v => Math.max(0, mx - v)));
      return { nombre: c, media: mx, desv: sx, min: mn, max: mxx, r, b, beta, p, desempeno, ganancia, sig: p < 0.05 };
    });
    // Factores muy parecidos entre sí
    for (let a = 0; a < factores.length; a++) for (let b = a + 1; b < factores.length; b++) {
      const r = correlacion(X[a], X[b]);
      if (Math.abs(r) > 0.8) res.avisos.push(`${Datos.bonito(factores[a])} y ${Datos.bonito(factores[b])} están muy relacionados (r = ${f2(r)}): el modelo reparte el efecto entre los dos.`);
    }

    // 2. Matriz de prioridades: peso (beta) frente a nivel (desempeño)
    const positivos = res.factores.filter(f => f.beta > 0);
    const corteP = positivos.length ? media(positivos.map(f => f.beta)) : 0;
    const corteD = res.factores.length ? media(res.factores.map(f => f.desempeno)) : 0.5;
    res.cortes = { peso: corteP, nivel: corteD };
    res.factores.forEach(f => {
      f.grupo = f.beta <= 0 || !f.sig && Math.abs(f.beta) < corteP * 0.5 ? 'Poca prioridad'
        : f.beta >= corteP && f.desempeno < corteD ? 'Mejorar ya'
        : f.beta >= corteP ? 'Mantener y comunicar'
        : f.desempeno < corteD ? 'Vigilar' : 'Poca prioridad';
      if (f.beta < 0 && f.sig) f.grupo = 'Efecto negativo';
    });

    // 3. Segmentos: ¿hay grupos con el objetivo más bajo?
    res.segmentos = segmentos.map(c => {
      const vals = usadas.map(f => f[c] || 'Sin dato');
      const a = anova(y, vals);
      a.lista = a.lista.filter(g => g.n >= 3).sort((p, q) => q.media - p.media);
      return { nombre: c, ...a };
    }).filter(s => s.lista.length >= 2).sort((a, b) => a.p - b.p);

    // 4. Texto: palabras más típicas de los casos con el objetivo bajo y alto
    const corte = Est.mediana(y);
    res.textos = textos.map(c => {
      const bajo = new Map(), alto = new Map(); let nb = 0, na = 0;
      usadas.forEach((f, i) => {
        const ps = new Set(palabrasDe(f[c] || '')); if (!ps.size) return;
        const m = y[i] < corte ? bajo : y[i] > corte ? alto : null; if (!m) return;
        m === bajo ? nb++ : na++;
        ps.forEach(p => m.set(p, (m.get(p) || 0) + 1));
      });
      const top = (m, otro, nm, no) => [...m.entries()].filter(([, k]) => k >= 3)
        .map(([p, k]) => ({ palabra: p, veces: k, pct: k / nm * 100, dif: k / nm - (otro.get(p) || 0) / Math.max(no, 1) }))
        .filter(w => w.dif > 0).sort((a, b) => b.dif - a.dif).slice(0, 10);
      return { nombre: c, bajo: top(bajo, alto, nb, na), alto: top(alto, bajo, na, nb), nb, na };
    }).filter(t => t.nb >= 5 && t.na >= 5);

    // 5. Más análisis: escala, satisfechos/críticos, tipos de clientes, evolución y mapa por grupos
    res.escala = escalaDe(y);
    res.satis = satisfaccion(y, res.escala);
    res.tipos = tipos(y, X, factores);
    res.evol = cfg.fecha ? evolucion(y, usadas.map(f => f[cfg.fecha])) : null;
    res.mapa = mapa(usadas, factores, X, res.segmentos[0]);
    res.usadas = usadas; res.X = X; res.cfg = cfg;
    res.plan = planGeneral(res);
    res.conclusiones = conclusiones(res);
    return res;
  }

  function conclusiones(res) {
    const N = n => `<strong>${Datos.bonito(n).toLowerCase()}</strong>`;
    const obj = Datos.bonito(res.objetivo).toLowerCase();
    const out = [];
    const orden = [...res.factores].sort((a, b) => b.ganancia - a.ganancia);
    const mejorar = orden.filter(f => f.grupo === 'Mejorar ya');
    const prioridad = (mejorar.length ? mejorar : orden.filter(f => f.ganancia > 0 && f.sig)).slice(0, 2);
    prioridad.forEach((f, i) => out.push({ tipo: 'mejorar', texto:
      `${i === 0 ? 'Lo primero que hay que mejorar es' : 'Después,'} ${N(f.nombre)}: es de lo que más pesa en ${obj} y su nivel está por debajo del resto. Si los casos que están por debajo de la media llegaran a la media, ${obj} subiría unos <strong>${f2(f.ganancia)}</strong> puntos de media.` }));
    const fuertes = res.factores.filter(f => f.grupo === 'Mantener y comunicar').sort((a, b) => b.beta - a.beta);
    if (fuertes.length) out.push({ tipo: 'mantener', texto:
      `Los puntos fuertes son ${fuertes.map(f => N(f.nombre)).join(', ')}: pesan mucho y ya funcionan bien. Hay que mantenerlos y usarlos como mensaje principal en las campañas.` });
    const vigilar = res.factores.filter(f => f.grupo === 'Vigilar');
    if (vigilar.length) out.push({ tipo: 'vigilar', texto:
      `Hay que vigilar ${vigilar.map(f => N(f.nombre)).join(', ')}: su nivel es bajo, aunque mueven menos ${obj}.` });
    const menos = res.factores.filter(f => f.grupo === 'Poca prioridad' && f.sig && f.beta > 0);
    if (menos.length) out.push({ tipo: 'mantener', texto:
      `También influyen, aunque menos, ${menos.map(f => N(f.nombre)).join(', ')}. Ya están en buen nivel: basta con no descuidarlos.` });
    const nada = res.factores.filter(f => f.grupo === 'Poca prioridad' && !f.sig);
    if (nada.length) out.push({ tipo: 'nada', texto:
      `No compensa invertir en ${nada.map(f => N(f.nombre)).join(', ')}: con estos datos casi no influyen en ${obj}.` });
    res.factores.filter(f => f.grupo === 'Efecto negativo').forEach(f => out.push({ tipo: 'vigilar', texto:
      `Cuanto más alto es ${N(f.nombre)}, más baja ${obj}. Conviene revisar por qué.` }));
    const seg = res.segmentos.find(s => s.p < 0.05);
    if (seg) {
      const peor = seg.lista[seg.lista.length - 1], mejor = seg.lista[0];
      out.push({ tipo: 'segmento', texto:
        `Según ${N(seg.nombre)}, el grupo con peor ${obj} es <strong>${peor.grupo}</strong> (${f2(peor.media)}, frente a ${f2(mejor.media)} de ${mejor.grupo}). Merece acciones dirigidas solo a ese grupo.` });
    }
    const t = res.textos[0];
    if (t && t.bajo.length) out.push({ tipo: 'texto', texto:
      `En los comentarios con ${obj} baja se repiten palabras como ${t.bajo.slice(0, 5).map(w => `«${w.palabra}»`).join(', ')}. Son las quejas concretas que hay que atender.` });
    if (res.reg) out.push({ tipo: 'nota', texto: res.reg.r2 < 0.2
      ? `Ojo: los factores solo explican el ${Math.round(res.reg.r2 * 100)} % de ${obj}. Hay otras causas que no están en los datos, así que estas conclusiones son orientativas.`
      : `Los factores explican el ${Math.round(res.reg.r2 * 100)} % de ${obj} (R² = ${f2(res.reg.r2)}), así que las conclusiones tienen una base sólida.` });
    return out;
  }


  // ---------- Escala del objetivo (1-5, 0-10, 1-10 o la de los datos) ----------
  function escalaDe(y) {
    const mn = Math.min(...y), mx = Math.max(...y), enteros = y.every(Number.isInteger);
    if (enteros && mn >= 1 && mx <= 5) return { min: 1, max: 5, tipo: '1-5' };
    if (enteros && mn >= 0 && mx <= 10) return { min: mn >= 1 ? 1 : 0, max: 10, tipo: mn >= 1 ? '1-10' : '0-10' };
    if (mn >= 0 && mx <= 100 && mx > 10) return { min: 0, max: 100, tipo: '0-100' };
    return { min: mn, max: mx, tipo: 'datos' };
  }

  // ---------- Clientes satisfechos y críticos (o NPS en escala 0-10) ----------
  function satisfaccion(y, esc) {
    let alto, bajo, nombres;
    if (esc.tipo === '0-10' || esc.tipo === '1-10') { alto = v => v >= 9; bajo = v => v <= 6; nombres = ['Promotores (9-10)', 'Pasivos (7-8)', 'Detractores (0-6)']; }
    else if (esc.tipo === '1-5') { alto = v => v >= 4; bajo = v => v <= 2; nombres = ['Satisfechos (4-5)', 'Neutros (3)', 'Críticos (1-2)']; }
    else return null;
    const n = y.length, a = y.filter(alto).length / n * 100, b = y.filter(bajo).length / n * 100;
    return { alto: a, medio: 100 - a - b, bajo: b, indice: a - b, nombres, nps: esc.tipo !== '1-5' };
  }

  // ---------- Tipos de clientes: k-medias sobre los factores tipificados ----------
  function kmedias(Z, k, semilla) {
    const n = Z.length, d = Z[0].length;
    let s = semilla; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const centros = [Z[Math.floor(azar() * n)]];
    while (centros.length < k) {                                 // k-means++: centros iniciales separados
      const dist = Z.map(z => Math.min(...centros.map(c => c.reduce((t, v, j) => t + (v - z[j]) ** 2, 0))));
      let r = azar() * dist.reduce((a, b) => a + b, 0), i = 0;
      while ((r -= dist[i]) > 0 && i < n - 1) i++;
      centros.push(Z[i]);
    }
    let grupo = Array(n).fill(0), cs = centros.map(c => [...c]);
    for (let it = 0; it < 50; it++) {
      let cambio = false;
      Z.forEach((z, i) => {
        let mejor = 0, dm = Infinity;
        cs.forEach((c, g) => { const dd = c.reduce((t, v, j) => t + (v - z[j]) ** 2, 0); if (dd < dm) { dm = dd; mejor = g; } });
        if (grupo[i] !== mejor) { grupo[i] = mejor; cambio = true; }
      });
      cs = cs.map((c, g) => { const m = Z.filter((_, i) => grupo[i] === g); return m.length ? Array.from({ length: d }, (_, j) => media(m.map(z => z[j]))) : c; });
      if (!cambio && it) break;
    }
    const sse = Z.reduce((t, z, i) => t + cs[grupo[i]].reduce((a, v, j) => a + (v - z[j]) ** 2, 0), 0);
    return { grupo, centros: cs, sse };
  }
  function silueta(Z, grupo, k) {
    const idx = Z.length > 400 ? Z.map((_, i) => i).filter(i => i % Math.ceil(Z.length / 400) === 0) : Z.map((_, i) => i);
    const dist = (a, b) => Math.sqrt(a.reduce((t, v, j) => t + (v - b[j]) ** 2, 0));
    return media(idx.map(i => {
      const porG = Array.from({ length: k }, () => []);
      idx.forEach(j => { if (j !== i) porG[grupo[j]].push(dist(Z[i], Z[j])); });
      const a = porG[grupo[i]].length ? media(porG[grupo[i]]) : 0;
      const b = Math.min(...porG.filter((_, g) => g !== grupo[i] && porG[g].length).map(media));
      return Math.max(a, b) ? (b - a) / Math.max(a, b) : 0;
    }));
  }
  function tipos(y, X, nombres) {
    if (X.length < 2 || y.length < 30) return null;
    const ms = X.map(media), ss = X.map(desv);
    const Z = y.map((_, i) => X.map((c, j) => ss[j] ? (c[i] - ms[j]) / ss[j] : 0));
    let mejor = null;
    for (let k = 2; k <= 4; k++) {
      const r = [1, 7, 42, 99, 2024].map(sem => kmedias(Z, k, sem)).sort((a, b) => a.sse - b.sse)[0];
      if (new Set(r.grupo).size < k) continue;
      r.k = k; r.sil = silueta(Z, r.grupo, k);
      if (!mejor || r.sil > mejor.sil + 0.02) mejor = r;
    }
    if (!mejor) return null;
    const grupos = Array.from({ length: mejor.k }, (_, g) => {
      const ids = mejor.grupo.map((v, i) => v === g ? i : -1).filter(i => i >= 0);
      const perfil = nombres.map((nm, j) => ({ nombre: nm, z: media(ids.map(i => Z[i][j])), media: media(ids.map(i => X[j][i])) }));
      return { n: ids.length, pct: ids.length / y.length * 100, media: media(ids.map(i => y[i])), perfil };
    }).sort((a, b) => b.media - a.media);
    const claro = grupos[0].media - grupos[grupos.length - 1].media >= 0.3 * desv(y);
    grupos.forEach((g, i) => {
      const altos = [...g.perfil].sort((a, b) => b.z - a.z).filter(p => p.z > 0.3).slice(0, 2);
      const bajos = [...g.perfil].sort((a, b) => a.z - b.z).filter(p => p.z < -0.3).slice(0, 2);
      g.nombre = !claro ? `Tipo ${'ABCD'[i]}` : i === 0 ? 'Clientes contentos' : i === grupos.length - 1 ? 'Clientes descontentos' : 'Clientes intermedios';
      g.destaca = altos.map(p => p.nombre); g.falla = bajos.map(p => p.nombre);
    });
    return { k: mejor.k, sil: mejor.sil, grupos, claro };
  }

  // ---------- Evolución en el tiempo (media del objetivo por mes) ----------
  function aMes(v) {
    let m;
    if ((m = /^(\d{4})-(\d{2})/.exec(v))) return `${m[1]}-${m[2]}`;
    if ((m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/.exec(v))) { const a = m[3].length === 2 ? '20' + m[3] : m[3]; return `${a}-${m[2].padStart(2, '0')}`; }
    return null;
  }
  function evolucion(y, fechas) {
    const por = new Map();
    fechas.forEach((f, i) => { const m = aMes(f || ''); if (!m) return; if (!por.has(m)) por.set(m, []); por.get(m).push(y[i]); });
    const meses = [...por.entries()].filter(([, v]) => v.length >= 2).sort(([a], [b]) => a.localeCompare(b)).map(([mes, v]) => ({ mes, n: v.length, media: media(v) }));
    if (meses.length < 3) return null;
    const t = meses.map((_, i) => i), yy = meses.map(m => m.media);
    const pend = correlacion(t, yy) * desv(yy) / (desv(t) || 1);
    const r = regresion(yy, [t]);
    return { meses, pendiente: pend, p: r ? r.p[1] : 1 };
  }

  // ---------- Mapa: media de cada factor en cada grupo ----------
  function mapa(usadas, factores, X, seg) {
    if (!seg) return null;
    const grupos = seg.lista.slice(0, 8).map(g => g.grupo);
    const vals = usadas.map(f => f[seg.nombre] || 'Sin dato');
    return { segmento: seg.nombre, grupos, filas: factores.map((c, j) => {
      const mg = media(X[j]), sg = desv(X[j]) || 1;
      return { nombre: c, celdas: grupos.map(g => { const v = X[j].filter((_, i) => vals[i] === g); return { media: media(v), z: (media(v) - mg) / sg }; }) };
    }) };
  }

  // ---------- Plan de mejora general ----------
  function planGeneral(res) {
    const esc = res.escala, obj = Datos.bonito(res.objetivo).toLowerCase();
    const salud = Math.round((res.my - esc.min) / ((esc.max - esc.min) || 1) * 100);
    const utiles = res.factores.filter(f => f.b > 0 && (f.sig || f.grupo !== 'Poca prioridad'));
    const total = utiles.reduce((s, f) => s + f.ganancia, 0);
    const nuevo = Math.min(esc.max, res.my + total);
    const malos = [...res.factores].filter(f => f.grupo === 'Mejorar ya' || f.grupo === 'Vigilar' || f.grupo === 'Efecto negativo').sort((a, b) => b.ganancia - a.ganancia);
    const buenos = res.factores.filter(f => f.grupo === 'Mantener y comunicar').sort((a, b) => b.beta - a.beta);
    const segMalo = res.segmentos.find(s => s.p < 0.05);
    const tipoMalo = res.tipos && res.tipos.claro ? res.tipos.grupos[res.tipos.grupos.length - 1] : null;
    const veredicto = salud >= 80 ? 'Va muy bien' : salud >= 65 ? 'Va bien, pero hay margen' : salud >= 50 ? 'Aprobado justo' : 'Necesita mejorar';
    const falla = malos.slice(0, 3).map(f => f.grupo === 'Efecto negativo'
      ? `${Datos.bonito(f.nombre)}: cuanto más alto, peor ${obj}.`
      : `${Datos.bonito(f.nombre)}: está al ${Math.round(f.desempeno * 100)} % de su nivel máximo y ${f.grupo === 'Mejorar ya' ? 'es de lo que más pesa' : 'algo influye'} en ${obj}.`);
    if (segMalo) { const p = segMalo.lista[segMalo.lista.length - 1]; falla.push(`El grupo «${p.grupo}» (${Datos.bonito(segMalo.nombre).toLowerCase()}) es el que peor ${obj} tiene: ${f2(p.media)}.`); }
    if (res.satis && res.satis.bajo >= 20) falla.push(`El ${Math.round(res.satis.bajo)} % son ${res.satis.nombres[2].split(' ')[0].toLowerCase()}.`);
    if (res.evol && res.evol.p < 0.1 && res.evol.pendiente < 0) falla.push(`${Datos.bonito(res.objetivo)} va bajando con el tiempo: unos ${f2(-res.evol.pendiente)} puntos al mes.`);
    const bien = buenos.map(f => `${Datos.bonito(f.nombre)}: pesa mucho y ya está en buen nivel (${Math.round(f.desempeno * 100)} %).`);
    if (res.evol && res.evol.p < 0.1 && res.evol.pendiente > 0) bien.push(`${Datos.bonito(res.objetivo)} va subiendo con el tiempo.`);
    const pasos = [];
    if (malos[0]) pasos.push({ cuando: 'Ahora', que: `Arreglar ${Datos.bonito(malos[0].nombre).toLowerCase()}. Es lo que más sube ${obj} (+${f2(malos[0].ganancia)}).` });
    if (malos[1]) pasos.push({ cuando: 'Después', que: `Mejorar ${malos.slice(1, 3).map(f => Datos.bonito(f.nombre).toLowerCase()).join(' y ')}.` });
    if (segMalo) pasos.push({ cuando: 'En paralelo', que: `Acciones dirigidas al grupo «${segMalo.lista[segMalo.lista.length - 1].grupo}».` });
    else if (tipoMalo && tipoMalo.falla.length) pasos.push({ cuando: 'En paralelo', que: `Recuperar a los clientes descontentos (${Math.round(tipoMalo.pct)} %), que fallan sobre todo en ${tipoMalo.falla.map(n => Datos.bonito(n).toLowerCase()).join(' y ')}.` });
    if (buenos.length) pasos.push({ cuando: 'Siempre', que: `Comunicar ${buenos.slice(0, 2).map(f => Datos.bonito(f.nombre).toLowerCase()).join(' y ')} en las campañas: es lo que mejor funciona.` });
    pasos.push({ cuando: 'Cada trimestre', que: 'Repetir este análisis con datos nuevos para comprobar si las mejoras funcionan.' });
    return { salud, veredicto, total, nuevo, falla, bien, pasos, escala: esc };
  }

  return { ejecutar, f2, mapa };
})();
