/* Taller DMAIC · kit de datos
   Lectura de los datos privados de un caso, lector de CSV y azar con semilla.
   Uso:  import { leerPrivado, leerPrivadoJSON, leerCSV, azar } from './kit/datos.js';
   Este archivo no lleva cifras ni textos de ningún caso. Los datos reales viven en privado/ (fuera de git)
   y se leen cuando la página ya está abierta. */

/* Con una sesión en vivo, registro.js trae sync.js por su cuenta y tarda un momento: se le espera antes de leer. */
const haySesion = () => { try { return /^#s=/.test(location.hash) || !!(sessionStorage.getItem('dm_sesion_v1') || sessionStorage.getItem('dm_llave_v1')); } catch (e) { return false; } };
async function esperarSesion() {
  for (let i = 0; i < 80 && haySesion() && !globalThis.DM_SYNC?.sesion?.() && !globalThis.DM_SYNC?.hayLlave?.(); i++) await new Promise((r) => setTimeout(r, 100));
}

/**
 * Lee un archivo privado del caso. Devuelve su texto, o null si no se pudo leer.
 * nombre: archivo dentro de privado/ (por ejemplo 'green_historia.json').
 * rutaRepo: ruta del mismo archivo en el repositorio de datos de la sesión; si existe DM_SYNC.leerCaso se intenta primero por ahí.
 */
export async function leerPrivado(nombre, rutaRepo) {
  if (rutaRepo) await esperarSesion();
  try {
    const leer = globalThis.DM_SYNC?.leerCaso;
    if (rutaRepo && typeof leer === 'function') {
      const t = await leer.call(globalThis.DM_SYNC, rutaRepo);
      if (typeof t === 'string' && t.length) return t;
    }
  } catch (e) { /* se intenta con el archivo local */ }
  try {
    const r = await fetch('privado/' + String(nombre).replace(/^\/+/, ''), { cache: 'no-store' });
    if (!r.ok) return null;
    const t = await r.text();
    /* un servidor que responde la página de inicio en vez de 404 no es el archivo */
    if (!/\.html?$/i.test(nombre) && /^\s*<!doctype html/i.test(t)) return null;
    return t;
  } catch (e) { return null; }
}

/** Igual que leerPrivado, pero ya convertido de JSON. Devuelve null si no hay archivo o no es JSON válido. */
export async function leerPrivadoJSON(nombre, rutaRepo) {
  const t = await leerPrivado(nombre, rutaRepo);
  if (t == null) return null;
  try { return JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { return null; }
}

/** Lee un CSV privado y lo entrega como filas (ver leerCSV). Devuelve null si no hay archivo. */
export async function leerPrivadoCSV(nombre, rutaRepo, op) {
  const t = await leerPrivado(nombre, rutaRepo);
  return t == null ? null : leerCSV(t, op);
}

const esNumero = (s) => /^[+-]?(\d+([.,]\d+)?|[.,]\d+)(e[+-]?\d+)?$/i.test(s);

/**
 * Convierte el texto de un CSV en filas.
 * op: { sep: ',' | ';' | '\t' (se detecta solo), cabecera: true, numeros: true, comentario: '#' }
 * Con cabecera devuelve objetos { columna: valor }; sin cabecera, arreglos. El resultado trae además
 * .columnas (nombres) y .comentarios (las líneas que empiezan con #, sin el signo).
 * Acepta comillas, comillas dobles escapadas, saltos de línea dentro de comillas, BOM y fin de línea de Windows.
 */
export function leerCSV(texto, op = {}) {
  const com = op.comentario === undefined ? '#' : op.comentario;
  const t = String(texto ?? '').replace(/^\uFEFF/, '');
  const comentarios = [];
  let sep = op.sep;
  if (!sep) {
    const muestra = t.split(/\r?\n/).find((l) => l.trim() && !(com && l.trimStart().startsWith(com))) || '';
    const cuenta = (c) => { let n = 0, dentro = false; for (const ch of muestra) { if (ch === '"') dentro = !dentro; else if (ch === c && !dentro) n++; } return n; };
    sep = [',', ';', '\t'].map((c) => [c, cuenta(c)]).sort((a, b) => b[1] - a[1])[0][0];
  }
  const filas = [];
  let fila = [], campo = '', dentro = false, citado = false, inicio = true;
  const cierraCampo = () => { fila.push(citado ? campo : campo.trim()); campo = ''; citado = false; };
  const cierraFila = () => { cierraCampo(); if (fila.length > 1 || fila[0] !== '') filas.push(fila); fila = []; inicio = true; };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else dentro = false; } else campo += c;
      continue;
    }
    if (inicio && com && c === com) {
      let j = t.indexOf('\n', i); if (j < 0) j = t.length;
      comentarios.push(t.slice(i + com.length, j).trim()); i = j; continue;
    }
    if (inicio && (c === ' ' || c === '\t') && sep !== c) continue;
    inicio = false;
    if (c === '"' && campo.trim() === '') { dentro = true; citado = true; campo = ''; }
    else if (c === sep) cierraCampo();
    else if (c === '\n') cierraFila();
    else if (c !== '\r') campo += c;
  }
  if (campo !== '' || fila.length) cierraFila();

  const conv = (v) => {
    if (op.numeros === false || typeof v !== 'string' || v === '') return v;
    if (!esNumero(v)) return v;
    /* con ; como separador los decimales suelen venir con coma */
    const n = Number(sep === ';' || !v.includes('.') ? v.replace(',', '.') : v);
    return Number.isFinite(n) ? n : v;
  };
  let salida, columnas;
  if (op.cabecera === false) {
    salida = filas.map((f) => f.map(conv));
    columnas = [];
  } else {
    columnas = (filas.shift() || []).map((c, i) => c || 'col' + (i + 1));
    salida = filas.map((f) => Object.fromEntries(columnas.map((c, i) => [c, conv(f[i] ?? '')])));
  }
  Object.defineProperty(salida, 'columnas', { value: columnas });
  Object.defineProperty(salida, 'comentarios', { value: comentarios });
  return salida;
}

/** Saca una columna de las filas de leerCSV como arreglo (solo números si numeros es true). */
export function columna(filas, nombre, { numeros = false } = {}) {
  const v = filas.map((f) => f[nombre]);
  return numeros ? v.filter((x) => typeof x === 'number' && Number.isFinite(x)) : v;
}

/**
 * Azar con semilla: la misma semilla da siempre la misma secuencia, en cualquier laptop.
 * const a = azar('green-mesa-2');  a.sig()  a.entero(1, 6)  a.entre(2, 5)  a.normal(10, .4)  a.elegir(lista)  a.barajar(lista)
 * a.rama('dinamometro') entrega otro generador independiente, estable para esa etiqueta.
 */
export function azar(semilla = 1) {
  const txt = String(semilla);
  /* xmur3: de un texto a una semilla de 32 bits */
  let h = 1779033703 ^ txt.length;
  for (let i = 0; i < txt.length; i++) { h = Math.imul(h ^ txt.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  let a = (h ^= h >>> 16) >>> 0;
  /* mulberry32 */
  const sig = () => {
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  let guardada = null;
  const api = {
    semilla: txt,
    /** Número en [0, 1). */
    sig,
    /** Número en [min, max). */
    entre: (min = 0, max = 1) => min + (max - min) * sig(),
    /** Entero entre min y max, los dos incluidos. */
    entero: (min, max) => Math.floor(min + (max - min + 1) * sig()),
    /** true con probabilidad p. */
    suerte: (p = 0.5) => sig() < p,
    /** Normal con media y desviación estándar dadas (Box-Muller). */
    normal(media = 0, de = 1) {
      if (guardada != null) { const z = guardada; guardada = null; return media + de * z; }
      let u = 0, v = 0; while (u === 0) u = sig(); while (v === 0) v = sig();
      const r = Math.sqrt(-2 * Math.log(u)), th = 2 * Math.PI * v;
      guardada = r * Math.sin(th);
      return media + de * r * Math.cos(th);
    },
    /** Un elemento de la lista. */
    elegir: (lista) => lista[Math.floor(sig() * lista.length)],
    /** Copia barajada de la lista (Fisher-Yates). */
    barajar(lista) {
      const o = lista.slice();
      for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(sig() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      return o;
    },
    /** Otro generador, independiente de este y estable para la misma etiqueta. */
    rama: (etiqueta) => azar(txt + '/' + etiqueta),
  };
  return api;
}
