// Asistente virtual de la brújula: responde preguntas sobre el análisis con reglas de palabras clave,
// se le puede hablar con el micrófono y puede leer las respuestas en voz alta. No usa servicios externos.
(() => {
  'use strict';
  const f2 = Analisis.f2;
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ,. ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const B = n => Datos.bonito(n).toLowerCase();
  const tiene = (t, ...ps) => ps.some(p => new RegExp(`(^| )${p}`).test(t));
  let voz = false;

  // ---------- Interfaz ----------
  const raiz = document.createElement('div');
  raiz.className = 'asis';
  raiz.innerHTML = `
    <button type="button" class="asis-abrir" aria-expanded="false" aria-controls="asis-panel"><span aria-hidden="true">💬</span> Pregunta a la brújula</button>
    <section class="asis-panel" id="asis-panel" hidden aria-label="Asistente virtual">
      <header><div><b>Asistente de la brújula</b><small>Responde sobre tus datos · sin salir del navegador</small></div>
        <button type="button" class="asis-voz" title="Leer las respuestas en voz alta" aria-pressed="false">🔈</button>
        <button type="button" class="asis-cerrar" aria-label="Cerrar">×</button></header>
      <div class="asis-mensajes" aria-live="polite"></div>
      <div class="asis-sugerencias"></div>
      <form class="asis-form"><input type="text" placeholder="Escribe o pulsa el micrófono…" aria-label="Pregunta" autocomplete="off">
        <button type="button" class="asis-mic" title="Dictar la pregunta" aria-label="Dictar la pregunta">🎤</button><button type="submit" aria-label="Enviar">➤</button></form>
    </section>`;
  document.body.appendChild(raiz);
  const $ = s => raiz.querySelector(s);
  const panel = $('.asis-panel'), mensajes = $('.asis-mensajes'), entrada = $('.asis-form input');

  function decir(html, quien = 'bot') {
    const p = document.createElement('div');
    p.className = `asis-msg ${quien}`; p.innerHTML = html;
    mensajes.appendChild(p); mensajes.scrollTop = mensajes.scrollHeight;
    if (quien === 'bot' && voz && 'speechSynthesis' in window) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(p.textContent); u.lang = 'es-ES'; u.rate = 1.05;
      speechSynthesis.speak(u);
    }
  }
  function sugerir(lista) {
    $('.asis-sugerencias').innerHTML = lista.map(s => `<button type="button">${s}</button>`).join('');
  }
  const sugerenciasBase = () => {
    const r = window.BRUJULA && window.BRUJULA.r;
    if (!r) return ['¿Qué datos sirven?', '¿Qué hace la brújula?', '¿Qué es una regresión?'];
    const s = ['¿Qué tengo que mejorar?', '¿Qué hago bien?', '¿Cuánto puedo subir?'];
    const peor = [...r.factores].sort((a, b) => b.ganancia - a.ganancia)[0];
    if (peor) s.push(`¿Cómo va ${B(peor.nombre)}?`);
    if (r.tipos) s.push('¿Qué tipos de clientes hay?');
    if (r.evol) s.push('¿Cómo evoluciona?');
    if (r.satis) s.push(r.satis.nps ? '¿Cuál es el NPS?' : '¿Cuántos críticos hay?');
    s.push('¿Es fiable el análisis?');
    return s;
  };

  // ---------- Respuestas ----------
  const GLOSARIO = [
    [['r2', 'r cuadrado', 'coeficiente de determinacion'], 'El <b>R²</b> es la parte del objetivo que explican los factores, de 0 a 1. Un R² de 0,70 quiere decir que los factores explican el 70 % de las diferencias en el objetivo.'],
    [['beta', 'tipificado'], 'El <b>coeficiente β</b> es el peso de un factor en la regresión, medido en desviaciones típicas. Sirve para comparar factores con escalas distintas: cuanto más alto, más mueve el objetivo.'],
    [['p valor', 'pvalor', 'p-valor', 'significativ'], 'El <b>p-valor</b> dice si un efecto puede ser casualidad. Si es menor que 0,05, se considera significativo: es muy poco probable que salga por azar.'],
    [['regresion'], 'La <b>regresión lineal múltiple</b> estima cuánto cambia el objetivo cuando un factor sube una unidad y los demás se quedan igual. Se calcula por mínimos cuadrados.'],
    [['correlacion'], 'La <b>correlación de Pearson (r)</b> va de −1 a 1 e indica si dos variables suben juntas (positiva) o una sube cuando la otra baja (negativa).'],
    [['k medias', 'kmedias', 'k-medias', 'cluster', 'silueta'], 'El <b>k-medias</b> agrupa a los clientes que valoran los factores de forma parecida. La <b>silueta</b> mide lo bien separados que quedan los grupos: cuanto más cerca de 1, mejor.'],
    [['anova'], 'El <b>ANOVA</b> compara la media del objetivo entre grupos. Si el p-valor es menor que 0,05, los grupos son distintos de verdad.'],
    [['nps', 'net promoter'], 'El <b>NPS</b> (Net Promoter Score) es el porcentaje de promotores (9-10) menos el de detractores (0-6). Va de −100 a 100; por encima de 30 se considera bueno.'],
    [['matriz', 'importancia', 'desempeno'], 'La <b>matriz de prioridades</b> cruza el peso de cada factor con su nivel actual. Lo que pesa mucho y está flojo es lo que hay que mejorar ya.']
  ];

  function responder(pregunta) {
    const t = norm(pregunta);
    const datos = window.BRUJULA, r = datos && datos.r;
    // Glosario (vale con o sin datos)
    if (tiene(t, 'que es', 'que significa', 'que quiere decir', 'explica', 'definicion') || !r) {
      const g = GLOSARIO.find(([ps]) => ps.some(p => t.includes(norm(p))));
      if (g) return g[1];
    }
    if (tiene(t, 'hola', 'buenas', 'hey')) return `¡Hola! Pregúntame lo que quieras sobre ${r ? 'tu análisis' : 'la brújula'}.`;
    if (tiene(t, 'gracias')) return '¡De nada! Si quieres, te leo el plan en voz alta: activa el altavoz 🔈 y pregúntame «¿qué tengo que mejorar?».';
    if (!r) {
      if (tiene(t, 'datos', 'archivo', 'csv', 'excel', 'subir', 'sirve')) return 'Sirve un CSV o Excel con <b>una fila por cliente, opinión o encuesta</b>: una columna numérica con el objetivo (nota, satisfacción, ventas…) y otras con los factores que pueden influir. Si quieres probar, usa uno de los ejemplos de arriba.';
      if (tiene(t, 'hace', 'para que', 'funciona', 'ayuda')) return 'La brújula calcula qué factores mueven tu objetivo y cuáles están flojos, y te da un <b>plan de mejora</b>. Primero sube un archivo o prueba un ejemplo, y luego pregúntame.';
      return 'Todavía no hay datos analizados. Sube un archivo o prueba un ejemplo, pulsa <b>Analizar</b> y pregúntame lo que quieras.';
    }
    const obj = B(r.objetivo), p = r.plan;

    // Simulación: «si X sube a 0,5» / «si mejoro X hasta 8»
    const sim = t.match(/si (?:mejoro |subo |sube |pongo |llega )?(?:la |el |los |las )?([a-zñ ]+?) (?:sube |llega |pasa )?(?:a|hasta|en) (-?\d+(?:[.,]\d+)?)/);
    if (sim) {
      const f = buscarFactor(sim[1]);
      if (f) {
        const v = Number(sim[2].replace(',', '.')), pred = Math.min(r.escala.max, Math.max(r.escala.min, r.my + f.b * (v - f.media)));
        return `Si la media de <b>${B(f.nombre)}</b> pasara de ${f2(f.media)} a ${f2(v)}, ${obj} pasaría de ${f2(r.my)} a <b>${f2(pred)}</b> (${pred >= r.my ? '+' : ''}${f2(pred - r.my)}), con todo lo demás igual. Puedes probar más combinaciones en el simulador.`;
      }
    }
    // Satisfechos, tipos de clientes y evolución
    if (tiene(t, 'nps', 'satisfech', 'critic', 'promotor', 'detractor')) {
      const s = r.satis; if (!s) return 'La escala del objetivo no es de 1 a 5 ni de 0 a 10, así que no se calcula el reparto de satisfechos y críticos.';
      return s.nps ? `El <b>NPS es ${Math.round(s.indice)}</b>: ${Math.round(s.alto)} % promotores, ${Math.round(s.medio)} % pasivos y ${Math.round(s.bajo)} % detractores.`
        : `El ${Math.round(s.alto)} % están satisfechos (4-5), el ${Math.round(s.medio)} % neutros y el <b>${Math.round(s.bajo)} % son críticos</b> (1-2).`;
    }
    if (tiene(t, 'tipos', 'perfil', 'segmentacion', 'cluster', 'clases de cliente')) {
      const tp = r.tipos; if (!tp) return 'No se han podido sacar tipos de clientes: hacen falta al menos 30 filas y 2 factores.';
      return `Hay <b>${tp.k} tipos de clientes</b>:<ul>${tp.grupos.map(g => `<li><b>${g.nombre}</b> (${Math.round(g.pct)} %, ${obj} ${f2(g.media)})${g.falla.length ? `: fallan en ${g.falla.map(B).join(' y ')}` : g.destaca.length ? `: valoran mejor ${g.destaca.map(B).join(' y ')}` : ''}.</li>`).join('')}</ul>`;
    }
    if (tiene(t, 'evolu', 'tendencia', 'tiempo', 'meses', 'por mes', 'historic', 'va bajando', 'va subiendo')) {
      const e = r.evol; if (!e) return 'No hay una columna de fecha con suficientes meses para ver la evolución.';
      return e.p < 0.1 ? `${Datos.bonito(r.objetivo)} va <b>${e.pendiente > 0 ? 'subiendo' : 'bajando'}</b> unos ${f2(Math.abs(e.pendiente))} puntos al mes (p = ${f2(e.p, 3)}). ${e.pendiente < 0 ? 'Es una señal de alarma: algo ha empeorado.' : ''}`
        : `No hay una tendencia clara en el tiempo (p = ${f2(e.p, 3)}): los cambios entre meses pueden ser casualidad.`;
    }
    // Un factor concreto
    const f = buscarFactor(t);
    if (f && !tiene(t, 'que tengo que mejorar', 'que mejoro')) {
      const consejo = { 'Mejorar ya': 'Es una prioridad: pesa mucho y su nivel es bajo.', 'Mantener y comunicar': 'Es un punto fuerte: hay que mantenerlo y usarlo en las campañas.',
        'Vigilar': 'Su nivel es bajo, pero mueve menos el objetivo: hay que vigilarlo.', 'Poca prioridad': f.sig ? 'Influye, pero ya está en buen nivel.' : 'Casi no influye: no compensa invertir aquí.',
        'Efecto negativo': 'Cuanto más alto, peor va el objetivo: conviene revisar por qué.' }[f.grupo];
      return `<b>${Datos.bonito(f.nombre)}</b>: media ${f2(f.media)} (nivel del ${Math.round(f.desempeno * 100)} %), peso β = ${f2(f.beta)}, p-valor ${f.p < 0.001 ? '< 0,001' : f2(f.p, 3)}${f.sig ? ' (significativo)' : ' (no significativo)'}. ${consejo}${f.ganancia > 0.005 ? ` Si los casos flojos llegaran a la media, ${obj} subiría unos <b>${f2(f.ganancia)}</b>.` : ''}`;
    }
    // Un grupo concreto (por ejemplo «familia» o «tiktok»)
    for (const s of r.segmentos) {
      const g = s.lista.find(x => t.includes(norm(String(x.grupo))) && norm(String(x.grupo)).length > 2);
      if (g) {
        const pos = s.lista.indexOf(g) + 1;
        return `El grupo <b>${g.grupo}</b> (${B(s.nombre)}) tiene una media de ${obj} de <b>${f2(g.media)}</b> con ${g.n} casos, frente a ${f2(r.my)} en total. Es el ${pos}.º de ${s.lista.length}. ${s.p < 0.05 ? 'Las diferencias entre grupos son significativas.' : 'Ojo: las diferencias entre grupos no son significativas, pueden ser casualidad.'}`;
      }
    }
    if (tiene(t, 'bien', 'fuerte', 'funciona', 'positiv', 'destaca')) {
      return p.bien.length ? `Lo que funciona bien:<ul>${p.bien.map(x => `<li>${x}</li>`).join('')}</ul>Úsalo como mensaje principal en las campañas.` : 'No hay factores que pesen mucho y estén en buen nivel. Lo primero es mejorar lo que falla.';
    }
    if (tiene(t, 'falla', 'mal', 'problema', 'peor', 'debil', 'flojo', 'negativ', 'quej')) {
      if (tiene(t, 'comentario', 'palabra', 'dicen', 'quej') && r.textos[0]) return `En los comentarios con ${obj} baja se repiten: ${r.textos[0].bajo.slice(0, 6).map(w => `«${w.palabra}»`).join(', ')}.`;
      return p.falla.length ? `Lo que está fallando:<ul>${p.falla.map(x => `<li>${x}</li>`).join('')}</ul>` : 'No hay ningún factor flojo que pese mucho. ¡Buena señal!';
    }
    if (tiene(t, 'mejorar', 'prioridad', 'primero', 'que hago', 'plan', 'consejo', 'recomienda', 'empiezo', 'accion')) {
      return `Este es el plan, paso a paso:<ol>${p.pasos.map(x => `<li><b>${x.cuando}:</b> ${x.que}</li>`).join('')}</ol>`;
    }
    if (tiene(t, 'cuanto', 'subir', 'ganar', 'potencial', 'mejora total', 'maximo')) {
      return `Ahora ${obj} está en <b>${f2(r.my)}</b> (salud ${p.salud}/100). Si se aplica el plan, podría llegar a unos <b>${f2(p.nuevo)}</b> (+${f2(p.nuevo - r.my)}). Lo que más aporta es ${[...r.factores].sort((a, b) => b.ganancia - a.ganancia).slice(0, 2).map(x => `${B(x.nombre)} (+${f2(x.ganancia)})`).join(' y ')}.`;
    }
    if (tiene(t, 'nota', 'salud', 'como va', 'como estoy', 'resumen', 'general', 'veredicto')) {
      return `<b>${p.veredicto}</b>: salud de ${p.salud} sobre 100. ${Datos.bonito(r.objetivo)} medio: ${f2(r.my)} en una escala de ${f2(p.escala.min, 0)} a ${f2(p.escala.max, 0)}. ${p.falla[0] ? `Lo más urgente: ${p.falla[0]}` : ''}`;
    }
    if (tiene(t, 'grupo', 'segmento', 'pais', 'canal', 'compar')) {
      const s = r.segmentos[0]; if (!s) return 'No hay columnas de grupos para comparar.';
      return `Por <b>${B(s.nombre)}</b>: ${s.lista.map(g => `${g.grupo} ${f2(g.media)}`).join(' · ')}. ${s.p < 0.05 ? 'Las diferencias son significativas.' : 'Las diferencias no son significativas.'}`;
    }
    if (tiene(t, 'comentario', 'palabra', 'dicen', 'opinan', 'texto')) {
      const tx = r.textos[0]; if (!tx) return 'No hay una columna de comentarios con suficientes casos.';
      return `Con ${obj} baja se repiten ${tx.bajo.slice(0, 5).map(w => `«${w.palabra}»`).join(', ')}. Con ${obj} alta, ${tx.alto.slice(0, 5).map(w => `«${w.palabra}»`).join(', ')}.`;
    }
    if (tiene(t, 'fiable', 'confianza', 'r2', 'modelo', 'seguro', 'exact')) {
      return r.reg ? `Los factores explican el <b>${Math.round(r.reg.r2 * 100)} %</b> de ${obj} (R² = ${f2(r.reg.r2)}) con ${r.n} casos. ${r.reg.r2 >= 0.5 ? 'Es una base sólida.' : r.reg.r2 >= 0.2 ? 'Es aceptable, pero hay otras causas que no están en los datos.' : 'Es poco: las conclusiones son solo orientativas.'} Recuerda que una relación estadística no demuestra la causa.`
        : 'No se ha podido ajustar la regresión múltiple; los resultados salen de relaciones simples.';
    }
    const g = GLOSARIO.find(([ps]) => ps.some(x => t.includes(norm(x))));
    if (g) return g[1];
    return 'No te he entendido del todo. Prueba con alguna de estas preguntas, o nombra un factor o un grupo de tus datos.';
  }

  const GENERICAS = new Set(['cliente', 'clientes', 'satisfaccion', 'valoracion', 'nivel', 'media', 'total', 'general', 'euros', 'grado']);
  function buscarFactor(texto) {
    const r = window.BRUJULA && window.BRUJULA.r; if (!r) return null;
    const t = norm(texto);
    return r.factores.map(f => {
      const n = norm(Datos.bonito(f.nombre)), partes = n.split(' ').filter(x => x.length > 3 && !GENERICAS.has(x));
      const exacto = t.includes(n), parcial = partes.filter(x => t.includes(x.slice(0, Math.max(4, x.length - 2)))).length;
      return { f, puntos: exacto ? 10 : parcial };
    }).filter(x => x.puntos > 0).sort((a, b) => b.puntos - a.puntos)[0]?.f || null;
  }

  function preguntar(texto) {
    if (!texto.trim()) return;
    decir(texto.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])), 'yo');
    setTimeout(() => { decir(responder(texto)); sugerir(sugerenciasBase()); }, 250);
  }

  // ---------- Eventos ----------
  function abrir(si) {
    panel.hidden = !si; $('.asis-abrir').setAttribute('aria-expanded', si);
    if (si && !mensajes.children.length) {
      decir(window.BRUJULA ? '¡Hola! Ya he visto tu análisis. Pregúntame qué mejorar, cómo va un factor o un grupo, o qué significa algún término.' : '¡Hola! Soy el asistente de la brújula. Cuando analices unos datos, te explico los resultados. Mientras, pregúntame lo que quieras.');
      sugerir(sugerenciasBase());
    }
    if (si) entrada.focus();
  }
  $('.asis-abrir').addEventListener('click', () => abrir(panel.hidden));
  $('.asis-cerrar').addEventListener('click', () => abrir(false));
  $('.asis-form').addEventListener('submit', e => { e.preventDefault(); preguntar(entrada.value); entrada.value = ''; });
  $('.asis-sugerencias').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') preguntar(e.target.textContent); });
  $('.asis-voz').addEventListener('click', e => {
    voz = !voz; e.currentTarget.setAttribute('aria-pressed', voz); e.currentTarget.textContent = voz ? '🔊' : '🔈';
    if (!voz && 'speechSynthesis' in window) speechSynthesis.cancel();
  });
  // Dictado por voz (Chrome y Edge)
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) $('.asis-mic').hidden = true;
  else $('.asis-mic').addEventListener('click', e => {
    const boton = e.currentTarget, rec = new Rec();
    rec.lang = 'es-ES'; rec.interimResults = false;
    boton.classList.add('escuchando');
    rec.onresult = ev => { const txt = ev.results[0][0].transcript; preguntar(txt); };
    rec.onerror = () => decir('No he podido escucharte. Revisa el permiso del micrófono o escribe la pregunta.');
    rec.onend = () => boton.classList.remove('escuchando');
    rec.start();
  });

  // Cuando hay un análisis nuevo, el asistente lo anuncia
  window.addEventListener('brujula:analisis', () => {
    if (!panel.hidden) { decir('He visto el análisis nuevo. ¿Qué quieres saber?'); sugerir(sugerenciasBase()); }
    $('.asis-abrir').classList.add('aviso'); setTimeout(() => $('.asis-abrir').classList.remove('aviso'), 2500);
  });
  window.Asistente = { preguntar, abrir, responder };
})();
