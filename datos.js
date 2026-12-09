// Lectura de ficheros CSV (y Excel) y detección del tipo de cada columna.
const Datos = (() => {
  'use strict';

  // CSV con comillas, separador , ; o tabulador, y saltos de línea dentro de comillas
  function leerCSV(texto) {
    texto = texto.replace(/^﻿/, '');
    const primera = texto.slice(0, texto.indexOf('\n') + 1 || texto.length);
    const sep = [',', ';', '\t'].map(s => [s, primera.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const filas = []; let fila = [], campo = '', comillas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (comillas) {
        if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else comillas = false; }
        else campo += c;
      } else if (c === '"') comillas = true;
      else if (c === sep) { fila.push(campo); campo = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && texto[i + 1] === '\n') i++;
        fila.push(campo); campo = '';
        if (fila.some(v => v.trim() !== '')) filas.push(fila);
        fila = [];
      } else campo += c;
    }
    fila.push(campo); if (fila.some(v => v.trim() !== '')) filas.push(fila);
    const cab = filas.shift().map((c, i) => c.trim() || `columna_${i + 1}`);
    return filas.map(f => Object.fromEntries(cab.map((c, i) => [c, (f[i] ?? '').trim()])));
  }

  // Excel: se carga la librería SheetJS solo cuando hace falta
  async function leerExcel(buffer) {
    if (!window.XLSX) await new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.onload = ok; s.onerror = () => mal(new Error('No se ha podido cargar el lector de Excel. Guarda el archivo como CSV.'));
      document.head.appendChild(s);
    });
    const libro = XLSX.read(buffer, { type: 'array' });
    return leerCSV(XLSX.utils.sheet_to_csv(libro.Sheets[libro.SheetNames[0]]));
  }

  // "3,5" -> 3.5 ; "1.234,5" -> 1234.5 ; "75%" -> 75 ; "" -> null
  function numero(v) {
    if (v === null || v === undefined) return null;
    let s = String(v).trim().replace(/[€$%\s]/g, '');
    if (s === '' || /^(na|nan|null|-)$/i.test(s)) return null;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(',', '.');
    return /^-?\d*\.?\d+(e-?\d+)?$/i.test(s) ? Number(s) : null;
  }

  const ES_FECHA = /^\d{4}-\d{2}(-\d{2})?$|^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/;

  // Tipos: numerica, categoria, texto, id, fecha, vacia
  function detectar(filas) {
    const cols = Object.keys(filas[0] || {});
    return cols.map(nombre => {
      const vals = filas.map(f => f[nombre]).filter(v => v !== '');
      const nums = vals.map(numero).filter(v => v !== null);
      const unicos = new Set(vals);
      let tipo;
      if (!vals.length) tipo = 'vacia';
      else if (nums.length / vals.length >= 0.9) {
        const enteros = nums.every(Number.isInteger);
        tipo = (/^(id|cod|codigo|n)$|(^|_)id($|_)|^cliente$|^usuario$/i.test(nombre) && enteros && unicos.size >= vals.length * 0.95) ? 'id' : 'numerica';
        if (tipo === 'numerica' && new Set(nums).size < 2) tipo = 'vacia';
      } else if (vals.filter(v => ES_FECHA.test(v)).length / vals.length >= 0.8) tipo = 'fecha';
      else {
        const largo = vals.reduce((s, v) => s + v.length, 0) / vals.length;
        if (largo > 30) tipo = 'texto';
        else if (unicos.size <= Math.max(15, filas.length * 0.2) && unicos.size >= 2) tipo = 'categoria';
        else tipo = 'otra';
      }
      return { nombre, tipo, unicos: unicos.size, faltan: filas.length - vals.length };
    });
  }

  // "rapidez_envio" -> "Rapidez envío" no; solo se cambian guiones por espacios y la primera letra
  const bonito = n => { const s = n.replace(/[_-]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };

  const PISTAS_OBJETIVO = /puntu|nota|valora|satisf.*(general|global)|rating|score|estrell|recomend|nps|ventas|ingres|convers|compra|reserv|fideli/i;

  return { leerCSV, leerExcel, numero, detectar, bonito, PISTAS_OBJETIVO };
})();
