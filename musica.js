// Música de la brújula: estilos generados con Web Audio (sin derechos de autor), canción propia
// subida por el usuario y música de fondo suave para la web.
const Musica = (() => {
  'use strict';
  const COMPAS = 2.4;                                        // un compás = una escena del vídeo
  const nota = n => 440 * Math.pow(2, (n - 69) / 12);
  const ESTILOS = {
    alegre: { n: 'Alegre y positiva' },
    corporativa: { n: 'Motivadora (tipo anuncio)' },
    tranquila: { n: 'Tranquila y elegante' },
    epica: { n: 'Épica (tráiler)' },
    electronica: { n: 'Electrónica (verano)' }
  };
  let propia = null;                                          // { nombre, datos: ArrayBuffer }
  const ruidos = new WeakMap();
  function ruido(ac) {
    if (ruidos.has(ac)) return ruidos.get(ac);
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ruidos.set(ac, b); return b;
  }

  // ---------- Instrumentos sencillos ----------
  function tono(ac, dst, f, t, dur, { tipo = 'sine', vol = 0.1, ataque = 0.01, filtro = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let ult = o;
    if (filtro) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filtro; o.connect(lp); ult = lp; }
    ult.connect(g).connect(dst); o.start(t); o.stop(t + dur + 0.05);
  }
  function bombo(ac, dst, t, vol = 0.6, grave = 1) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(120 * grave, t); o.frequency.exponentialRampToValueAtTime(38 * grave, t + 0.18);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(dst); o.start(t); o.stop(t + 0.3);
  }
  function golpe(ac, dst, t, { vol = 0.2, f = 1800, q = 0.8, dur = 0.12, tipo = 'bandpass' } = {}) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = ruido(ac); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(dst); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  // ---------- Estilos: cada uno programa un compás que empieza en t ----------
  const PROG = {
    alegre: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
    corporativa: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
    tranquila: [[62, 65, 69, 72], [58, 62, 65, 69], [60, 64, 67, 71], [57, 60, 64, 67]],
    epica: [[50, 57, 62], [46, 53, 58], [48, 55, 60], [45, 52, 57]],
    electronica: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
  };
  function compas(ac, dst, estilo, t, k) {
    const ac_ = PROG[estilo][k % 4], p = COMPAS / 4, raiz = ac_[0];
    if (estilo === 'alegre') {
      ac_.forEach(n => tono(ac, dst, nota(n), t, COMPAS, { tipo: 'triangle', vol: 0.06, ataque: 0.25 }));
      tono(ac, dst, nota(raiz - 12), t, COMPAS, { vol: 0.2, ataque: 0.2 });
      for (let i = 0; i < 4; i++) { bombo(ac, dst, t + i * p, 0.45); tono(ac, dst, nota(ac_[i % 3] + 12), t + i * p + p / 2, 0.3, { vol: 0.05 }); }
    } else if (estilo === 'corporativa') {
      ac_.forEach(n => tono(ac, dst, nota(n - 12), t, COMPAS, { tipo: 'sine', vol: 0.06, ataque: 0.4 }));
      for (let i = 0; i < 8; i++) tono(ac, dst, nota(ac_[[0, 1, 2, 1][i % 4]] + 12), t + i * p / 2, 0.4, { tipo: 'triangle', vol: 0.07, ataque: 0.005 });
      for (let i = 0; i < 4; i++) { bombo(ac, dst, t + i * p, 0.35); if (i % 2) golpe(ac, dst, t + i * p, { vol: 0.18, f: 1500, dur: 0.15 }); }
      tono(ac, dst, nota(raiz - 24), t, COMPAS, { tipo: 'sine', vol: 0.18, ataque: 0.05 });
    } else if (estilo === 'tranquila') {
      ac_.forEach(n => tono(ac, dst, nota(n), t, COMPAS * 1.3, { tipo: 'sine', vol: 0.05, ataque: 0.8, filtro: 1400 }));
      tono(ac, dst, nota(raiz - 12), t, COMPAS * 1.2, { vol: 0.12, ataque: 0.6 });
      [0, 1.5, 2.5].forEach((b, i) => tono(ac, dst, nota(ac_[(i + k) % ac_.length] + 12), t + b * p, 1.2, { vol: 0.04, ataque: 0.01 }));
    } else if (estilo === 'epica') {
      ac_.forEach(n => tono(ac, dst, nota(n), t, COMPAS, { tipo: 'sawtooth', vol: 0.035, ataque: 0.3, filtro: 900 }));
      tono(ac, dst, nota(raiz - 12), t, COMPAS, { tipo: 'sawtooth', vol: 0.08, ataque: 0.1, filtro: 400 });
      [0, 0.75, 2, 2.5, 3].forEach(b => bombo(ac, dst, t + b * p, 0.7, 0.8));
      if (k % 2 === 1) golpe(ac, dst, t + 3.5 * p, { vol: 0.35, f: 400, q: 0.5, dur: 0.6, tipo: 'lowpass' });
    } else if (estilo === 'electronica') {
      for (let i = 0; i < 4; i++) { bombo(ac, dst, t + i * p, 0.6); golpe(ac, dst, t + i * p + p / 2, { vol: 0.08, f: 8000, tipo: 'highpass', dur: 0.05 }); }
      for (let i = 0; i < 8; i++) tono(ac, dst, nota(raiz - 12), t + i * p / 2, p / 2 * 0.9, { tipo: 'sawtooth', vol: 0.07, ataque: 0.005, filtro: 700 });
      for (let i = 0; i < 16; i++) tono(ac, dst, nota(ac_[i % 3] + 12 + (i % 6 === 5 ? 12 : 0)), t + i * p / 4, 0.12, { tipo: 'square', vol: 0.025, ataque: 0.003, filtro: 2500 });
    }
  }

  // Programa la música durante «dur» segundos; devuelve un objeto para pararla
  function programar(ac, salida, dur, estilo, inicio = ac.currentTime + 0.05) {
    const maestro = ac.createGain(); maestro.connect(salida);
    maestro.gain.setValueAtTime(0.0001, inicio); maestro.gain.exponentialRampToValueAtTime(0.9, inicio + 0.4);
    maestro.gain.setValueAtTime(0.9, inicio + Math.max(0.5, dur - 1.2)); maestro.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    const comp = ac.createDynamicsCompressor(), extra = ac.createGain(); extra.gain.value = 1.6; comp.connect(extra).connect(maestro);
    for (let k = 0; k * COMPAS < dur; k++) compas(ac, comp, estilo, inicio + k * COMPAS, k);
    return { parar: () => { try { maestro.gain.cancelScheduledValues(ac.currentTime); maestro.gain.setValueAtTime(0.0001, ac.currentTime); maestro.disconnect(); } catch (e) {} } };
  }

  // Canción propia: se decodifica, se detecta el ritmo y suena desde el punto elegido con un fundido al final
  // ajustes: { desde: segundo de la canción en el que empieza, vol: de 0 a 1.5 }
  async function programarPropia(ac, salida, dur, aj = {}, inicio = ac.currentTime + 0.05) {
    const buf = await ac.decodeAudioData(propia.datos.slice(0));
    const desde = Math.max(0, Math.min((aj.desde || 0) + (propia.fase || 0), Math.max(0, buf.duration - 1))), vol = aj.vol ?? 1;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf;
    g.gain.setValueAtTime(0.0001, inicio); g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), inicio + 0.15);
    g.gain.setValueAtTime(Math.max(0.001, vol), inicio + Math.max(0.3, dur - 1.5)); g.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    s.connect(g).connect(salida); s.start(inicio, desde); s.stop(inicio + dur + 0.1);
    return { parar: () => { try { s.stop(); } catch (e) {} } };
  }
  async function poner(ac, salida, dur, estilo, aj = {}) {
    if (estilo === 'propia' && propia) return programarPropia(ac, salida, dur, aj);
    if (ESTILOS[estilo]) { const sal = ac.createGain(); sal.gain.value = aj.vol ?? 1; sal.connect(salida); return programar(ac, sal, dur, estilo); }
    return { parar() {} };
  }
  // Detección del ritmo: energía de los golpes (onsets) y autocorrelación entre 70 y 180 pulsaciones por minuto
  function analizarRitmo(buf) {
    const sr = buf.sampleRate, d = buf.getChannelData(0), d2 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : null;
    const hop = 512, n = Math.floor(Math.min(d.length, sr * 60) / hop), env = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      let e = 0; for (let j = i * hop, f = j + hop; j < f; j++) { const v = d2 ? (d[j] + d2[j]) / 2 : d[j]; e += v * v; }
      e = Math.sqrt(e / hop); env[i] = Math.max(0, e - prev); prev = e;
    }
    const fps = sr / hop; let mejor = 0, lagMejor = 0;
    for (let bpm = 70; bpm <= 180; bpm += 0.5) {
      const lag = 60 * fps / bpm, L = Math.floor(lag); let s = 0;
      for (let i = 0; i + lag * 4 < n; i++) { const a = i + lag, w = a - Math.floor(a); s += env[i] * (env[Math.floor(a)] * (1 - w) + (env[Math.floor(a) + 1] || 0) * w); }
      if (s > mejor) { mejor = s; lagMejor = lag; }
    }
    const bpm = lagMejor ? 60 * fps / lagMejor : 100;
    // Fase: dónde caen los golpes dentro de un pulso
    let fMejor = 0, sMejor = -1; const lag = Math.max(1, Math.round(lagMejor || fps * 0.6));
    for (let f = 0; f < lag; f++) { let s = 0; for (let i = f; i < n; i += lagMejor || lag) s += env[Math.round(i)] || 0; if (s > sMejor) { sMejor = s; fMejor = f; } }
    let compas = 4 * 60 / bpm; while (compas < 1.8) compas *= 2; while (compas > 3.4) compas /= 2;
    return { bpm: Math.round(bpm), fase: fMejor / fps, compas };
  }
  async function cargarPropia(archivo) {
    const datos = await archivo.arrayBuffer();
    const ac = new AudioContext();
    try {
      const buf = await ac.decodeAudioData(datos.slice(0));
      propia = { nombre: archivo.name, datos, duracion: buf.duration, ...analizarRitmo(buf) };
    } catch (e) { propia = null; throw new Error('No se ha podido leer ese audio. Prueba con un MP3 o un WAV.'); }
    finally { ac.close(); }
    return propia;
  }

  // ---------- Escuchar una vez (vista previa) ----------
  let prev = null;
  async function escuchar(estilo, dur, aj = {}) {
    parar();
    const ac = new AudioContext(), salida = ac.createGain(); salida.gain.value = 0.8; salida.connect(ac.destination);
    const h = await poner(ac, salida, dur, estilo, aj);
    prev = { ac, h, fin: setTimeout(parar, dur * 1000 + 300) };
  }
  function parar() { if (prev) { clearTimeout(prev.fin); prev.h.parar(); prev.ac.close(); prev = null; } }
  const sonando = () => !!prev;

  // ---------- Música de fondo de la web (suave y en bucle) ----------
  let fondo = null;
  function fondoWeb(encender) {
    if (!encender) { if (fondo) { clearInterval(fondo.int); fondo.maestro.gain.setTargetAtTime(0.0001, fondo.ac.currentTime, 0.4); const f = fondo; setTimeout(() => f.ac.close(), 1500); fondo = null; } return false; }
    if (fondo) return true;
    const ac = new AudioContext(), maestro = ac.createGain(); maestro.gain.value = 0.0001; maestro.connect(ac.destination);
    maestro.gain.setTargetAtTime(0.35, ac.currentTime, 1.2);
    let siguiente = ac.currentTime + 0.1, k = 0;
    const prog = () => { while (siguiente < ac.currentTime + 6) { compas(ac, maestro, 'tranquila', siguiente, k++); siguiente += COMPAS; } };
    prog(); fondo = { ac, maestro, int: setInterval(prog, 2000) };
    return true;
  }

  return { ESTILOS, COMPAS, programar, poner, cargarPropia, escuchar, parar, sonando, fondoWeb, propia: () => propia };
})();
