// Funciones estadísticas: media, desviación, correlación, regresión lineal múltiple y ANOVA de un factor.
// Todo se calcula en el navegador, sin librerías externas.
const Est = (() => {
  'use strict';

  const media = x => x.reduce((s, v) => s + v, 0) / x.length;
  const varianza = x => { const m = media(x); return x.reduce((s, v) => s + (v - m) ** 2, 0) / (x.length - 1); };
  const desv = x => Math.sqrt(varianza(x));
  const mediana = x => { const o = [...x].sort((a, b) => a - b), k = o.length >> 1; return o.length % 2 ? o[k] : (o[k - 1] + o[k]) / 2; };

  function correlacion(x, y) {
    const mx = media(x), my = media(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < x.length; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  }

  // ---- Distribuciones t y F (función beta incompleta regularizada) ----
  function lgamma(z) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let x = z, y = z, t = x + 5.5; t -= (x + 0.5) * Math.log(t);
    let s = 1.000000000190015; for (const ci of c) s += ci / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    const MAX = 200, EPS = 3e-14, FPMIN = 1e-300;
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= MAX; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function betaInc(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  // p-valor bilateral de un estadístico t con gl grados de libertad
  const pT = (t, gl) => betaInc(gl / 2, 0.5, gl / (gl + t * t));
  // p-valor de un estadístico F con (g1, g2) grados de libertad
  const pF = (f, g1, g2) => f <= 0 ? 1 : betaInc(g2 / 2, g1 / 2, g2 / (g2 + g1 * f));

  // ---- Álgebra: inversa por Gauss-Jordan con pivote parcial ----
  function inversa(A) {
    const n = A.length, M = A.map((fila, i) => [...fila, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let f = c + 1; f < n; f++) if (Math.abs(M[f][c]) > Math.abs(M[p][c])) p = f;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      [M[c], M[p]] = [M[p], M[c]];
      const piv = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= piv;
      for (let f = 0; f < n; f++) if (f !== c) { const k = M[f][c]; if (k) for (let j = 0; j < 2 * n; j++) M[f][j] -= k * M[c][j]; }
    }
    return M.map(fila => fila.slice(n));
  }

  // ---- Regresión lineal múltiple por mínimos cuadrados: y = b0 + b1·x1 + ... ----
  function regresion(y, X) {           // X: array de columnas
    const n = y.length, k = X.length, p = k + 1, gl = n - p;
    if (gl < 2) return null;
    const fila = i => [1, ...X.map(c => c[i])];
    const XtX = Array.from({ length: p }, () => Array(p).fill(0)), Xty = Array(p).fill(0);
    for (let i = 0; i < n; i++) { const f = fila(i); for (let a = 0; a < p; a++) { Xty[a] += f[a] * y[i]; for (let b = 0; b < p; b++) XtX[a][b] += f[a] * f[b]; } }
    const inv = inversa(XtX); if (!inv) return null;
    const b = inv.map(r => r.reduce((s, v, j) => s + v * Xty[j], 0));
    let sse = 0; const my = media(y); let sst = 0;
    for (let i = 0; i < n; i++) { const f = fila(i); const pred = f.reduce((s, v, j) => s + v * b[j], 0); sse += (y[i] - pred) ** 2; sst += (y[i] - my) ** 2; }
    const s2 = sse / gl, r2 = sst ? 1 - sse / sst : 0;
    const se = inv.map((r, j) => Math.sqrt(Math.max(r[j] * s2, 0)));
    const t = b.map((v, j) => (se[j] ? v / se[j] : 0));
    const p_ = t.map(v => pT(Math.abs(v), gl));
    const f = k > 0 && r2 < 1 ? (r2 / k) / ((1 - r2) / gl) : 0;
    return { b, se, t, p: p_, r2, r2aj: 1 - (1 - r2) * (n - 1) / gl, sigma: Math.sqrt(s2), f, pf: pF(f, k, gl), n, gl };
  }

  // ---- ANOVA de un factor: ¿la media de y cambia según el grupo? ----
  function anova(y, grupos) {
    const por = new Map();
    y.forEach((v, i) => { const g = grupos[i]; if (!por.has(g)) por.set(g, []); por.get(g).push(v); });
    const lista = [...por.entries()].map(([g, v]) => ({ grupo: g, n: v.length, media: media(v) }));
    const k = lista.length, n = y.length, m = media(y);
    if (k < 2 || n - k < 1) return { lista, p: 1, f: 0 };
    const ssb = lista.reduce((s, g) => s + g.n * (g.media - m) ** 2, 0);
    const ssw = [...por.values()].reduce((s, v) => { const mv = media(v); return s + v.reduce((a, x) => a + (x - mv) ** 2, 0); }, 0);
    const f = ssw ? (ssb / (k - 1)) / (ssw / (n - k)) : 0;
    return { lista, f, p: pF(f, k - 1, n - k), eta2: ssb / (ssb + ssw) };
  }

  return { media, desv, mediana, correlacion, regresion, anova, pT, pF };
})();
