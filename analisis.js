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

  return { ejecutar, f2 };
})();
