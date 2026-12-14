// Generador de códigos QR (modo byte, corrección de errores M, versiones 1 a 15).
// Sigue la norma ISO/IEC 18004: datos + Reed-Solomon, patrones fijos, máscara con menor penalización.
const QR = (() => {
  'use strict';
  const ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24];   // códigos de corrección por bloque (nivel M)
  const BLOQUES = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10];               // número de bloques (nivel M)
  const ALINEACION = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
  const bit = (x, i) => ((x >>> i) & 1) !== 0;
  function modulosDatos(v) {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  const codigosDatos = v => Math.floor(modulosDatos(v) / 8) - ECC[v] * BLOQUES[v];

  // ---------- Reed-Solomon en GF(256) ----------
  function mult(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function divisor(grado) {
    const r = new Array(grado).fill(0); r[grado - 1] = 1; let raiz = 1;
    for (let i = 0; i < grado; i++) { for (let j = 0; j < r.length; j++) { r[j] = mult(r[j], raiz); if (j + 1 < r.length) r[j] ^= r[j + 1]; } raiz = mult(raiz, 0x02); }
    return r;
  }
  function resto(datos, div) {
    const r = div.map(() => 0);
    for (const b of datos) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mult(c, f); }); }
    return r;
  }

  function crear(texto) {
    const bytes = [...new TextEncoder().encode(texto)];
    let v = 1;
    for (; v <= 15; v++) { const cc = v < 10 ? 8 : 16; if (4 + cc + bytes.length * 8 <= codigosDatos(v) * 8) break; }
    if (v > 15) throw new Error('El enlace es demasiado largo para el QR.');
    // Bits de datos
    const bits = []; const poner = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    poner(4, 4); poner(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => poner(b, 8));
    const cap = codigosDatos(v) * 8;
    poner(0, Math.min(4, cap - bits.length)); poner(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) poner(p, 8);
    const datos = []; for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // Bloques con corrección de errores, intercalados
    const nb = BLOQUES[v], ne = ECC[v], brutos = Math.floor(modulosDatos(v) / 8), cortos = nb - brutos % nb, largoCorto = Math.floor(brutos / nb);
    const bloques = [], div = divisor(ne);
    for (let i = 0, k = 0; i < nb; i++) {
      const d = datos.slice(k, k + largoCorto - ne + (i < cortos ? 0 : 1)); k += d.length;
      const e = resto(d, div); if (i < cortos) d.push(0); bloques.push(d.concat(e));
    }
    const final = [];
    for (let i = 0; i < bloques[0].length; i++) bloques.forEach((b, j) => { if (i !== largoCorto - ne || j >= cortos) final.push(b[i]); });

    // ---------- Matriz ----------
    const n = v * 4 + 17, M = Array.from({ length: n }, () => new Array(n).fill(false)), F = Array.from({ length: n }, () => new Array(n).fill(false));
    const fijo = (x, y, o) => { M[y][x] = o; F[y][x] = true; };
    for (let i = 0; i < n; i++) { fijo(6, i, i % 2 === 0); fijo(i, 6, i % 2 === 0); }
    const buscador = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < n && yy >= 0 && yy < n) fijo(xx, yy, d !== 2 && d !== 4); } };
    buscador(3, 3); buscador(n - 4, 3); buscador(3, n - 4);
    const al = ALINEACION[v], na = al.length;
    for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fijo(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const formato = mascara => {
      const d = (0 << 3) | mascara; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) fijo(8, i, bit(b, i));
      fijo(8, 7, bit(b, 6)); fijo(8, 8, bit(b, 7)); fijo(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) fijo(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) fijo(n - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) fijo(8, n - 15 + i, bit(b, i));
      fijo(8, n - 8, true);
    };
    formato(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const o = bit(b, i), a = n - 11 + i % 3, c = Math.floor(i / 3); fijo(a, c, o); fijo(c, a, o); }
    }
    // Colocar los datos en zigzag
    let i = 0;
    for (let der = n - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
        const x = der - j, sube = ((der + 1) & 2) === 0, y = sube ? n - 1 - vert : vert;
        if (!F[y][x] && i < final.length * 8) { M[y][x] = bit(final[i >>> 3], 7 - (i & 7)); i++; }
      }
    }
    // Máscaras
    const COND = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
      (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const aplicar = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && COND[m](x, y)) M[y][x] = !M[y][x]; };
    const penal = () => {
      let p = 0, oscuros = 0;
      const lineas = [];
      for (let y = 0; y < n; y++) { lineas.push(M[y]); lineas.push(M.map(f => f[y])); }
      const P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0].join(''), P2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1].join('');
      lineas.forEach(l => {
        let run = 1;
        for (let k = 1; k <= l.length; k++) { if (k < l.length && l[k] === l[k - 1]) run++; else { if (run >= 5) p += run - 2; run = 1; } }
        const s = l.map(Number).join(''); let pos = -1;
        while ((pos = s.indexOf(P1, pos + 1)) !== -1) p += 40;
        pos = -1; while ((pos = s.indexOf(P2, pos + 1)) !== -1) p += 40;
      });
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (M[y][x]) oscuros++;
        if (x < n - 1 && y < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) p += 3;
      }
      return p + Math.floor(Math.abs(oscuros * 20 - n * n * 10) / (n * n)) * 10;
    };
    let mejor = 0, minimo = Infinity;
    for (let m = 0; m < 8; m++) { aplicar(m); formato(m); const q = penal(); if (q < minimo) { minimo = q; mejor = m; } aplicar(m); }
    aplicar(mejor); formato(mejor);
    return { tam: n, modulos: M, version: v };
  }

  // Dibuja el QR en un lienzo: x, y = esquina; lado = tamaño total (con margen de 4 módulos)
  function dibujar(c, texto, x, y, lado, { oscuro = '#111111', claro = '#ffffff', margen = 4 } = {}) {
    const q = crear(texto), m = lado / (q.tam + 2 * margen);
    c.save(); c.fillStyle = claro; c.fillRect(x, y, lado, lado); c.fillStyle = oscuro;
    for (let fy = 0; fy < q.tam; fy++) for (let fx = 0; fx < q.tam; fx++) if (q.modulos[fy][fx]) c.fillRect(Math.floor(x + (fx + margen) * m), Math.floor(y + (fy + margen) * m), Math.ceil(m), Math.ceil(m));
    c.restore(); return q;
  }
  return { crear, dibujar };
})();
if (typeof module !== 'undefined') module.exports = QR;
