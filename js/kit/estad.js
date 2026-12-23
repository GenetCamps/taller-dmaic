/* Taller DMAIC. Estadística del kit de medición.
   Funciones puras, sin DOM y sin dependencias: sirven igual en el navegador y en node.
   Ningún dato de los casos vive aquí: todo llega por parámetro.

   Pruebas contra valores publicados:   node js/kit/estad.js
   En el navegador:                     import { pruebas } from './kit/estad.js'; pruebas();

   Convenciones: los arreglos son de números; «lie» y «lse» son los límites de especificación
   (también se aceptan lsl y usl); los diseños usan factores codificados en -1 y +1. */

/* ───────────────────────── Azar reproducible ───────────────────────── */

function hashTexto(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Generador con semilla (número o texto). La misma semilla da la misma secuencia. */
export function crearAzar(semilla = Date.now()) {
  let a = (typeof semilla === 'string' ? hashTexto(semilla) : Math.floor(semilla)) >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = (mu = 0, sigma = 1) => { let x = 0, y = 0; while (!x) x = u(); while (!y) y = u(); return mu + sigma * Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * y); };
  const entero = (min, max) => min + Math.floor(u() * (max - min + 1));
  const barajar = (arr) => { const o = arr.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const elegir = (arr) => arr[Math.floor(u() * arr.length)];
  return { u, normal, entero, barajar, elegir };
}

/* ───────────────────────── Descriptivas ───────────────────────── */

export const suma = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
export const media = (a) => (a.length ? suma(a) / a.length : NaN);
export function varianza(a, poblacional = false) {
  const n = a.length; if (n < (poblacional ? 1 : 2)) return NaN;
  const m = media(a); let s = 0; for (let i = 0; i < n; i++) s += (a[i] - m) * (a[i] - m);
  return s / (poblacional ? n : n - 1);
}
export const desv = (a, poblacional = false) => Math.sqrt(varianza(a, poblacional));
export const minimo = (a) => a.reduce((m, v) => (v < m ? v : m), Infinity);
export const maximo = (a) => a.reduce((m, v) => (v > m ? v : m), -Infinity);
export const rango = (a) => maximo(a) - minimo(a);
const ordenar = (a) => a.slice().sort((x, y) => x - y);

/** Cuantil p (0 a 1). tipo 7 es el de Excel y R; tipo 6 es el de Minitab. */
export function cuantil(a, p, tipo = 7) {
  const s = ordenar(a), n = s.length; if (!n) return NaN;
  const h = tipo === 6 ? (n + 1) * p - 1 : (n - 1) * p;
  if (h <= 0) return s[0]; if (h >= n - 1) return s[n - 1];
  const i = Math.floor(h); return s[i] + (h - i) * (s[i + 1] - s[i]);
}
export const mediana = (a) => cuantil(a, 0.5);

export function resumen(a) {
  const q1 = cuantil(a, 0.25), q3 = cuantil(a, 0.75);
  return { n: a.length, media: media(a), mediana: mediana(a), desv: desv(a), min: minimo(a), max: maximo(a), q1, q3, ric: q3 - q1, rango: rango(a) };
}

/** Cinco números de la gráfica de caja, con bigotes a k veces el rango intercuartil. */
export function caja(a, k = 1.5) {
  const r = resumen(a), lo = r.q1 - k * r.ric, hi = r.q3 + k * r.ric, dentro = a.filter((v) => v >= lo && v <= hi);
  return { ...r, bigoteBajo: minimo(dentro), bigoteAlto: maximo(dentro), atipicos: a.filter((v) => v < lo || v > hi) };
}

/** Clases de un histograma. Sin «clases» usa la regla de Sturges. */
export function histograma(a, { clases, min, max } = {}) {
  const n = a.length, lo = min ?? minimo(a), hi = max ?? maximo(a);
  const k = Math.max(1, clases ?? Math.ceil(1 + Math.log2(Math.max(1, n)))), w = (hi - lo) / k || 1;
  const bins = Array.from({ length: k }, (_, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, n: 0 }));
  a.forEach((v) => { if (v < lo || v > hi) return; bins[Math.min(k - 1, Math.floor((v - lo) / w))].n++; });
  return { clases: bins, ancho: w, min: lo, max: hi, n };
}

/** Pareto: ordena de mayor a menor y agrega porcentaje y acumulado. items: [{ nombre, valor }]. */
export function pareto(items, clave = 'valor') {
  const total = items.reduce((s, it) => s + it[clave], 0); let ac = 0;
  return items.slice().sort((x, y) => y[clave] - x[clave]).map((it) => { ac += it[clave]; return { ...it, pct: total ? 100 * it[clave] / total : 0, acum: total ? 100 * ac / total : 0 }; });
}

/* ───────────────────────── Funciones especiales y distribuciones ───────────────────────── */

const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lnGamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  x -= 1; let s = LG[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) s += LG[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(s);
}
export const lnFactorial = (n) => lnGamma(n + 1);

/** Gamma incompleta regularizada inferior P(a, x). */
export function gammaP(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) { let ap = a, del = 1 / a, s = del; for (let i = 0; i < 500; i++) { ap += 1; del *= x / ap; s += del; if (Math.abs(del) < Math.abs(s) * 1e-16) break; } return s * Math.exp(-x + a * Math.log(x) - lnGamma(a)); }
  return 1 - gammaQ(a, x);
}
export function gammaQ(a, x) {
  if (x <= 0) return 1;
  if (x < a + 1) return 1 - gammaP(a, x);
  const T = 1e-300; let b = x + 1 - a, c = 1 / T, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < T) d = T; c = b + an / c; if (Math.abs(c) < T) c = T; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break; }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}
function betaCF(x, a, b) {
  const T = 1e-300, qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < T) d = T; d = 1 / d; let h = d;
  for (let m = 1; m < 500; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
/** Beta incompleta regularizada I_x(a, b). */
export function betaI(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betaCF(x, a, b) / a : 1 - bt * betaCF(1 - x, b, a) / b;
}

export const normalPdf = (z, mu = 0, sigma = 1) => Math.exp(-0.5 * ((z - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));
export function normalCdf(z, mu = 0, sigma = 1) {
  const x = (z - mu) / sigma; if (x === 0) return 0.5;
  const q = 0.5 * gammaQ(0.5, x * x / 2); return x < 0 ? q : 1 - q;
}
/** Inversa de la normal estándar (Acklam con un paso de refinamiento). */
export function normalInv(p) {
  if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  let x, q, r;
  if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  const e = normalCdf(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2);
  return x - u / (1 + x * u / 2);
}

function invertir(cdf, p, lo, hi) {
  while (cdf(hi) < p && hi < 1e15) hi *= 2;
  for (let i = 0; i < 300; i++) { const m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; if (hi - lo <= 1e-14 * Math.max(1, Math.abs(hi))) break; }
  return (lo + hi) / 2;
}
export function tCdf(t, gl) { const p = 0.5 * betaI(gl / (gl + t * t), gl / 2, 0.5); return t > 0 ? 1 - p : p; }
export function tInv(p, gl) { if (p === 0.5) return 0; if (p < 0.5) return -tInv(1 - p, gl); return invertir((x) => tCdf(x, gl), p, 0, 1); }
export const chi2Cdf = (x, gl) => gammaP(gl / 2, x / 2);
export const chi2Inv = (p, gl) => invertir((x) => chi2Cdf(x, gl), p, 0, Math.max(1, gl));
export const fCdf = (f, g1, g2) => (f <= 0 ? 0 : betaI(g1 * f / (g1 * f + g2), g1 / 2, g2 / 2));
export const fInv = (p, g1, g2) => invertir((x) => fCdf(x, g1, g2), p, 0, 1);

/* ───────────────────────── Intervalos de confianza y tamaño de muestra ───────────────────────── */

/** Intervalo de la media con t de Student. Acepta los datos o { media, desv, n }. */
export function icMedia(a, confianza = 0.95) {
  const n = Array.isArray(a) ? a.length : a.n, m = Array.isArray(a) ? media(a) : a.media, s = Array.isArray(a) ? desv(a) : a.desv;
  const gl = n - 1, ee = s / Math.sqrt(n), margen = tInv(1 - (1 - confianza) / 2, gl) * ee;
  return { media: m, desv: s, n, gl, ee, margen, ic: [m - margen, m + margen] };
}
/** Intervalo de la desviación estándar con chi cuadrada. */
export function icDesv(a, confianza = 0.95) {
  const n = Array.isArray(a) ? a.length : a.n, s = Array.isArray(a) ? desv(a) : a.desv, gl = n - 1, al = 1 - confianza;
  return { desv: s, n, ic: [s * Math.sqrt(gl / chi2Inv(1 - al / 2, gl)), s * Math.sqrt(gl / chi2Inv(al / 2, gl))] };
}
/** Intervalo de una proporción. metodo: 'wilson' (recomendado con muestras chicas) o 'wald'. */
export function icProporcion(x, n, confianza = 0.95, metodo = 'wilson') {
  const p = x / n, z = normalInv(1 - (1 - confianza) / 2);
  if (metodo === 'wald') { const m = z * Math.sqrt(p * (1 - p) / n); return { p, n, ic: [Math.max(0, p - m), Math.min(1, p + m)] }; }
  const d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return { p, n, ic: [Math.max(0, c - m), Math.min(1, c + m)] };
}
/** Diferencia de dos proporciones (p1 - p2) con su intervalo normal. */
export function icDiferenciaProporciones(x1, n1, x2, n2, confianza = 0.95) {
  const p1 = x1 / n1, p2 = x2 / n2, d = p1 - p2, ee = Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2), z = normalInv(1 - (1 - confianza) / 2);
  return { p1, p2, diferencia: d, ee, ic: [d - z * ee, d + z * ee] };
}
/** Piezas para estimar una media con cierto margen de error. */
export function tamanoMuestraMedia({ desv: s, margen, confianza = 0.95 }) { const z = normalInv(1 - (1 - confianza) / 2); return Math.ceil((z * s / margen) ** 2 - 1e-9); }
/** Piezas para estimar una proporción con cierto margen de error. */
export function tamanoMuestraProporcion({ p = 0.5, margen, confianza = 0.95 }) { const z = normalInv(1 - (1 - confianza) / 2); return Math.ceil(z * z * p * (1 - p) / (margen * margen) - 1e-9); }
/** Piezas por grupo para detectar una diferencia entre dos medias. */
export function tamanoMuestraDosMedias({ desv: s, diferencia, alfa = 0.05, potencia = 0.8 }) { const z = normalInv(1 - alfa / 2) + normalInv(potencia); return Math.ceil(2 * (z * s / diferencia) ** 2 - 1e-9); }
/** Piezas por grupo para detectar una diferencia entre dos proporciones. */
export function tamanoMuestraDosProporciones({ p1, p2, alfa = 0.05, potencia = 0.8 }) {
  const za = normalInv(1 - alfa / 2), zb = normalInv(potencia), pm = (p1 + p2) / 2;
  return Math.ceil((za * Math.sqrt(2 * pm * (1 - pm)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / ((p1 - p2) ** 2) - 1e-9);
}

/* ───────────────────────── Capacidad y cartas de control ───────────────────────── */

/* Constantes de cartas por tamaño de subgrupo n = 2 a 10 */
export const CONST_CARTA = {
  2: { d2: 1.128, A2: 1.880, D3: 0, D4: 3.267 }, 3: { d2: 1.693, A2: 1.023, D3: 0, D4: 2.574 }, 4: { d2: 2.059, A2: 0.729, D3: 0, D4: 2.282 },
  5: { d2: 2.326, A2: 0.577, D3: 0, D4: 2.114 }, 6: { d2: 2.534, A2: 0.483, D3: 0, D4: 2.004 }, 7: { d2: 2.704, A2: 0.419, D3: 0.076, D4: 1.924 },
  8: { d2: 2.847, A2: 0.373, D3: 0.136, D4: 1.864 }, 9: { d2: 2.970, A2: 0.337, D3: 0.184, D4: 1.816 }, 10: { d2: 3.078, A2: 0.308, D3: 0.223, D4: 1.777 }
};

export function rangosMoviles(a) { const r = []; for (let i = 1; i < a.length; i++) r.push(Math.abs(a[i] - a[i - 1])); return r; }

/** Reglas de Nelson 1 (un punto a más de 3 sigmas) y 2 (nueve seguidos del mismo lado de la línea central). */
export function nelson(a, { lc, sigma, reglas = [1, 2] } = {}) {
  const c = lc ?? media(a), s = sigma ?? media(rangosMoviles(a)) / 1.128, out = [];
  let lado = 0, racha = 0;
  a.forEach((v, i) => {
    if (reglas.includes(1) && Math.abs(v - c) > 3 * s) out.push({ i, regla: 1, texto: 'Punto fuera de los límites' });
    const l = v > c ? 1 : v < c ? -1 : 0; if (l !== 0 && l === lado) racha++; else { lado = l; racha = l ? 1 : 0; }
    if (reglas.includes(2) && racha >= 9) out.push({ i, regla: 2, desde: i - racha + 1, texto: 'Nueve o más seguidos del mismo lado' });
  });
  return out;
}

/** Carta de individuales y rangos móviles. «base» limita los puntos con que se calculan los límites. */
export function cartaIMR(a, { base, reglas = [1, 2] } = {}) {
  const ref = base ? a.slice(0, base) : a, rm = rangosMoviles(a), rmRef = rangosMoviles(ref), lc = media(ref), rbar = media(rmRef), sigma = rbar / 1.128;
  const x = { lc, lcs: lc + 2.66 * rbar, lci: lc - 2.66 * rbar, sigma }, r = { lc: rbar, lcs: 3.267 * rbar, lci: 0, valores: rm };
  const senales = nelson(a, { lc, sigma, reglas });
  const senalesRM = rm.map((v, i) => (v > r.lcs ? { i: i + 1, regla: 1, texto: 'Rango móvil fuera del límite' } : null)).filter(Boolean);
  return { x, rm: r, senales, senalesRM, n: a.length };
}

/** Carta de promedios y rangos. subgrupos: [[...], [...]] del mismo tamaño (2 a 10). */
export function cartaXbarR(subgrupos) {
  const n = subgrupos[0].length, K = CONST_CARTA[n]; if (!K) throw new Error('El tamaño de subgrupo debe estar entre 2 y 10');
  const xb = subgrupos.map(media), rs = subgrupos.map(rango), xbb = media(xb), rbar = media(rs);
  const x = { lc: xbb, lcs: xbb + K.A2 * rbar, lci: xbb - K.A2 * rbar, valores: xb }, r = { lc: rbar, lcs: K.D4 * rbar, lci: K.D3 * rbar, valores: rs };
  return { n, x, r, sigma: rbar / K.d2, fueraX: xb.map((v, i) => (v > x.lcs || v < x.lci ? i : -1)).filter((i) => i >= 0), fueraR: rs.map((v, i) => (v > r.lcs || v < r.lci ? i : -1)).filter((i) => i >= 0) };
}

/** Capacidad del proceso. Cp y Cpk usan la variación de corto plazo (rango móvil); Pp y Ppk la total. */
export function capacidad(a, opciones = {}) {
  const lie = opciones.lie ?? opciones.lsl ?? null, lse = opciones.lse ?? opciones.usl ?? null;
  const m = media(a), sL = desv(a), sC = opciones.sigmaCorto ?? media(rangosMoviles(a)) / 1.128;
  const idx = (s) => {
    const u = lse != null ? (lse - m) / (3 * s) : null, l = lie != null ? (m - lie) / (3 * s) : null;
    return { p: lie != null && lse != null ? (lse - lie) / (6 * s) : null, pu: u, pl: l, pk: u == null ? l : l == null ? u : Math.min(u, l) };
  };
  const c = idx(sC), p = idx(sL);
  const bajo = lie != null ? normalCdf(lie, m, sL) : 0, alto = lse != null ? 1 - normalCdf(lse, m, sL) : 0;
  return { n: a.length, media: m, desv: sL, sigmaCorto: sC, lie, lse, cp: c.p, cpu: c.pu, cpl: c.pl, cpk: c.pk, pp: p.p, ppu: p.pu, ppl: p.pl, ppk: p.pk,
    ppm: { bajo: bajo * 1e6, alto: alto * 1e6, total: (bajo + alto) * 1e6 }, fuera: a.filter((v) => (lie != null && v < lie) || (lse != null && v > lse)).length };
}

/* ───────────────────────── Sistema de medición por atributos: kappa ───────────────────────── */

/** Kappa de Cohen entre dos evaluadores (o un evaluador contra el patrón). a y b: juicios de las mismas piezas. */
export function kappaCohen(a, b, { categorias } = {}) {
  const n = a.length, cats = categorias ?? [...new Set([...a, ...b])], k = cats.length, T = Array.from({ length: k }, () => new Array(k).fill(0));
  for (let i = 0; i < n; i++) T[cats.indexOf(a[i])][cats.indexOf(b[i])]++;
  return kappaTabla(T, cats);
}
/** Kappa de Cohen a partir de la tabla de coincidencias (filas: evaluador A, columnas: evaluador B). */
export function kappaTabla(T, categorias) {
  const k = T.length, n = suma(T.map(suma)); let po = 0, pe = 0;
  for (let i = 0; i < k; i++) { po += T[i][i] / n; pe += (suma(T[i]) / n) * (suma(T.map((f) => f[i])) / n); }
  const kappa = pe === 1 ? 1 : (po - pe) / (1 - pe), ee = pe === 1 ? 0 : Math.sqrt(po * (1 - po) / (n * (1 - pe) ** 2));
  return { kappa, acuerdo: po, esperado: pe, n, tabla: T, categorias: categorias ?? T.map((_, i) => i), ee, ic: [kappa - 1.96 * ee, kappa + 1.96 * ee] };
}
/** Kappa de Fleiss con la tabla de conteos: filas son piezas, columnas son categorías, cada celda cuántos evaluadores la eligieron. */
export function kappaFleissConteos(tabla) {
  const N = tabla.length, n = suma(tabla[0]), k = tabla[0].length;
  const pj = Array.from({ length: k }, (_, j) => suma(tabla.map((f) => f[j])) / (N * n));
  const Pi = tabla.map((f) => (suma(f.map((v) => v * v)) - n) / (n * (n - 1))), Pm = media(Pi), Pe = suma(pj.map((v) => v * v));
  return { kappa: Pe === 1 ? 1 : (Pm - Pe) / (1 - Pe), acuerdo: Pm, esperado: Pe, piezas: N, evaluadores: n, proporciones: pj };
}
/** Kappa de Fleiss con los juicios crudos: calificaciones[pieza][evaluador] = categoría. */
export function kappaFleiss(calificaciones, { categorias } = {}) {
  const cats = categorias ?? [...new Set(calificaciones.flat())];
  return { ...kappaFleissConteos(calificaciones.map((f) => cats.map((c) => f.filter((v) => v === c).length))), categorias: cats };
}

/* ───────────────────────── Correlación intraclase (Shrout y Fleiss) ───────────────────────── */

/** matriz[sujeto][juez]. Devuelve las seis formas de ICC y los cuadrados medios. */
export function icc(matriz) {
  const n = matriz.length, k = matriz[0].length, g = media(matriz.flat()), fil = matriz.map(media), col = Array.from({ length: k }, (_, j) => media(matriz.map((f) => f[j])));
  const scT = suma(matriz.flat().map((v) => (v - g) ** 2)), scB = k * suma(fil.map((v) => (v - g) ** 2)), scJ = n * suma(col.map((v) => (v - g) ** 2)), scW = scT - scB, scE = scW - scJ;
  const BMS = scB / (n - 1), WMS = scW / (n * (k - 1)), JMS = scJ / (k - 1), EMS = scE / ((n - 1) * (k - 1));
  return {
    icc1: (BMS - WMS) / (BMS + (k - 1) * WMS), icc2: (BMS - EMS) / (BMS + (k - 1) * EMS + k * (JMS - EMS) / n), icc3: (BMS - EMS) / (BMS + (k - 1) * EMS),
    icc1k: (BMS - WMS) / BMS, icc2k: (BMS - EMS) / (BMS + (JMS - EMS) / n), icc3k: (BMS - EMS) / BMS, cm: { entre: BMS, dentro: WMS, jueces: JMS, error: EMS }, n, k
  };
}

/* ───────────────────────── R&R cruzado por ANOVA ───────────────────────── */

/** Estudio R&R cruzado y balanceado. datos: [{ pieza, operador, valor }], cada operador mide cada pieza las mismas veces.
    opciones: tolerancia (ancho total), k (6 sigmas por defecto), alfaInteraccion (0.25: si la interacción no pasa, se junta con la repetibilidad). */
export function rrCruzado(datos, { tolerancia = null, k = 6, alfaInteraccion = 0.25 } = {}) {
  const piezas = [...new Set(datos.map((d) => d.pieza))], ops = [...new Set(datos.map((d) => d.operador))], a = piezas.length, b = ops.length;
  const celda = new Map(); datos.forEach((d) => { const c = d.pieza + '\u0001' + d.operador; if (!celda.has(c)) celda.set(c, []); celda.get(c).push(d.valor); });
  const n = datos.length / (a * b);
  if (celda.size !== a * b || [...celda.values()].some((v) => v.length !== n) || n < 2 || a < 2 || b < 2) throw new Error('El estudio debe ser cruzado y balanceado: cada operador mide cada pieza al menos 2 veces.');
  const todos = datos.map((d) => d.valor), g = media(todos);
  const mP = piezas.map((p) => media(datos.filter((d) => d.pieza === p).map((d) => d.valor))), mO = ops.map((o) => media(datos.filter((d) => d.operador === o).map((d) => d.valor)));
  const scP = b * n * suma(mP.map((v) => (v - g) ** 2)), scO = a * n * suma(mO.map((v) => (v - g) ** 2));
  const scCel = n * suma([...celda.values()].map((v) => (media(v) - g) ** 2)), scT = suma(todos.map((v) => (v - g) ** 2)), scI = Math.max(0, scCel - scP - scO), scE = scT - scCel;
  const glP = a - 1, glO = b - 1, glI = glP * glO, glE = a * b * (n - 1), cmP = scP / glP, cmO = scO / glO, cmI = scI / glI, cmE = scE / glE;
  const fI = cmI / cmE, pI = 1 - fCdf(fI, glI, glE), conInteraccion = pI <= alfaInteraccion;
  const cmErr = conInteraccion ? cmI : (scI + scE) / (glI + glE), glErr = conInteraccion ? glI : glI + glE;
  const fP = cmP / cmErr, fO = cmO / cmErr;
  const anova = { pieza: { sc: scP, gl: glP, cm: cmP, f: fP, p: 1 - fCdf(fP, glP, glErr) }, operador: { sc: scO, gl: glO, cm: cmO, f: fO, p: 1 - fCdf(fO, glO, glErr) },
    interaccion: { sc: scI, gl: glI, cm: cmI, f: fI, p: pI }, repetibilidad: { sc: scE, gl: glE, cm: cmE }, total: { sc: scT, gl: a * b * n - 1 } };
  const vRep = conInteraccion ? cmE : cmErr, vInt = conInteraccion ? Math.max(0, (cmI - cmE) / n) : 0, vOp = Math.max(0, (cmO - cmErr) / (a * n)), vPz = Math.max(0, (cmP - cmErr) / (b * n));
  const vRepro = vOp + vInt, vRR = vRep + vRepro, vTot = vRR + vPz;
  const v = { repetibilidad: vRep, operador: vOp, interaccion: vInt, reproducibilidad: vRepro, rr: vRR, pieza: vPz, total: vTot };
  const mapa = (f) => Object.fromEntries(Object.entries(v).map(([c, x]) => [c, f(x)]));
  const ds = mapa(Math.sqrt);
  return { piezas: a, operadores: b, repeticiones: n, conInteraccion, anova, varianza: v, desv: ds,
    pctContribucion: mapa((x) => (vTot ? 100 * x / vTot : 0)), pctEstudio: mapa((x) => (vTot ? 100 * Math.sqrt(x / vTot) : 0)),
    pctTolerancia: tolerancia ? mapa((x) => 100 * k * Math.sqrt(x) / tolerancia) : null,
    ndc: vRR > 0 ? Math.max(1, Math.floor(1.41 * ds.pieza / ds.rr)) : Infinity, nombres: { piezas, operadores: ops } };
}

/** Estudio corto de medición: varias piezas medidas varias veces con el mismo instrumento. matriz[pieza][repetición].
    niveles = LCS del rango / incremento + 1: cuántos escalones del instrumento caben en la variación de la medición.
    razon = raíz((1 + rho) / (1 - rho)): la razón de discriminación de Wheeler, con rho = parte de la variación que es de las piezas. */
export function discriminacion(matriz, { incremento = null } = {}) {
  const c = cartaXbarR(matriz), sE = c.sigma, vX = varianza(matriz.flat()), rho = vX > 0 ? Math.max(0, 1 - sE * sE / vX) : 0;
  return { piezas: matriz.length, repeticiones: c.n, rbar: c.r.lc, lcsR: c.r.lcs, sigmaMedicion: sE, x: c.x, r: c.r,
    fueraX: c.fueraX.length, pctFueraX: 100 * c.fueraX.length / matriz.length, rho, razon: rho < 1 ? Math.sqrt((1 + rho) / (1 - rho)) : Infinity,
    niveles: incremento ? c.r.lcs / incremento + 1 : null, incremento };
}

/** Regla 10 a 1: el instrumento debe partir la tolerancia (o la variación del proceso) en 10 escalones o más. */
export function regla10a1(resolucion, ancho) { const escalones = ancho / resolucion; return { escalones, cumple: escalones >= 10 - 1e-9, resolucionMaxima: ancho / 10 }; }

/** Cuántos valores distintos aparecen en las lecturas (un instrumento burdo da muy pocos). */
export const valoresDistintos = (a, decimales = 6) => new Set(a.map((v) => v.toFixed(decimales))).size;

/* ───────────────────────── Pruebas de hipótesis ───────────────────────── */

const lnHiper = (x, N, K, n) => lnFactorial(K) - lnFactorial(x) - lnFactorial(K - x) + lnFactorial(N - K) - lnFactorial(n - x) - lnFactorial(N - K - n + x) - lnFactorial(N) + lnFactorial(n) + lnFactorial(N - n);

/** Prueba exacta de Fisher para la tabla [[a, b], [c, d]]. p es de dos colas (suma las tablas tan raras o más que la observada). */
export function fisherExacta(a, b, c, d) {
  const N = a + b + c + d, K = a + c, n = a + b, lo = Math.max(0, n + K - N), hi = Math.min(n, K), po = Math.exp(lnHiper(a, N, K, n));
  let p = 0, pMenor = 0, pMayor = 0;
  for (let x = lo; x <= hi; x++) { const q = Math.exp(lnHiper(x, N, K, n)); if (q <= po * (1 + 1e-7)) p += q; if (x <= a) pMenor += q; if (x >= a) pMayor += q; }
  return { p: Math.min(1, p), pMenor: Math.min(1, pMenor), pMayor: Math.min(1, pMayor), razonMomios: b * c === 0 ? Infinity : (a * d) / (b * c) };
}
/** Fisher con el formato «x de n»: defectos y piezas de cada grupo. */
export const fisherProporciones = (x1, n1, x2, n2) => fisherExacta(x1, n1 - x1, x2, n2 - x2);

/** t de dos muestras. Por defecto la de Welch (no supone varianzas iguales). */
export function tDosMuestras(a, b, { varianzasIguales = false, confianza = 0.95 } = {}) {
  const n1 = a.length, n2 = b.length, m1 = media(a), m2 = media(b), v1 = varianza(a), v2 = varianza(b); let ee, gl;
  if (varianzasIguales) { const sp = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2); ee = Math.sqrt(sp * (1 / n1 + 1 / n2)); gl = n1 + n2 - 2; }
  else { ee = Math.sqrt(v1 / n1 + v2 / n2); gl = (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1)); }
  const d = m1 - m2, t = d / ee, p = 2 * (1 - tCdf(Math.abs(t), gl)), m = tInv(1 - (1 - confianza) / 2, gl) * ee;
  return { t, gl, p, diferencia: d, ee, ic: [d - m, d + m], medias: [m1, m2], desvs: [Math.sqrt(v1), Math.sqrt(v2)], n: [n1, n2] };
}
export function tUnaMuestra(a, mu0 = 0, confianza = 0.95) {
  const r = icMedia(a, confianza), t = (r.media - mu0) / r.ee;
  return { t, gl: r.gl, p: 2 * (1 - tCdf(Math.abs(t), r.gl)), media: r.media, ic: r.ic };
}
export const tPareada = (a, b, confianza = 0.95) => tUnaMuestra(a.map((v, i) => v - b[i]), 0, confianza);

/** ANOVA de un factor. grupos: [[...], [...], ...]. */
export function anovaUnFactor(grupos) {
  const todos = grupos.flat(), g = media(todos), N = todos.length, k = grupos.length;
  const scE = suma(grupos.map((x) => x.length * (media(x) - g) ** 2)), scD = suma(grupos.map((x) => { const m = media(x); return suma(x.map((v) => (v - m) ** 2)); }));
  const glE = k - 1, glD = N - k, f = (scE / glE) / (scD / glD);
  return { f, p: 1 - fCdf(f, glE, glD), entre: { sc: scE, gl: glE, cm: scE / glE }, dentro: { sc: scD, gl: glD, cm: scD / glD }, medias: grupos.map(media) };
}

/** Regresión lineal simple y = ordenada + pendiente · x. */
export function regresionLineal(x, y, confianza = 0.95) {
  const n = x.length, mx = media(x), my = media(y); let sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); syy += (y[i] - my) ** 2; }
  const pendiente = sxy / sxx, ordenada = my - pendiente * mx, r = sxy / Math.sqrt(sxx * syy), sce = Math.max(0, syy - pendiente * sxy), gl = n - 2;
  const s = gl > 0 ? Math.sqrt(sce / gl) : NaN, eePendiente = s / Math.sqrt(sxx), t = pendiente / eePendiente, p = gl > 0 ? 2 * (1 - tCdf(Math.abs(t), gl)) : NaN, m = gl > 0 ? tInv(1 - (1 - confianza) / 2, gl) * eePendiente : NaN;
  return { n, pendiente, ordenada, r, r2: r * r, s, eePendiente, t, p, gl, icPendiente: [pendiente - m, pendiente + m], predecir: (v) => ordenada + pendiente * v };
}

/* ───────────────────────── Diseño de experimentos 2^k ───────────────────────── */

export const LETRAS = 'ABCDEFGHJKLMNOPQ';

/** Multiplica dos palabras del diseño: las letras repetidas se cancelan. 'AB' por 'ABCE' da 'CE'. */
export function multiplicarPalabras(a, b) {
  const s = new Map(); (a + b).split('').forEach((c) => { if (c !== 'I') s.set(c, !s.get(c)); });
  const o = [...s.keys()].filter((c) => s.get(c)).sort().join(''); return o || 'I';
}
const porOrden = (x, y) => x.length - y.length || (x < y ? -1 : x > y ? 1 : 0);

/** Factorial completo 2^k en orden estándar (de Yates): la primera columna alterna más rápido. */
export function disenoFactorial(k, { letras = LETRAS } = {}) {
  const corridas = Array.from({ length: 2 ** k }, (_, i) => Array.from({ length: k }, (_, j) => ((i >> j) & 1 ? 1 : -1)));
  return { k, p: 0, factores: letras.slice(0, k).split(''), corridas, generadores: [], palabras: [], relacion: 'I', resolucion: Infinity, alias: (t) => [t] };
}

/** Factorial fraccionado 2^(k-p). generadores: ['E=ABC', 'F=BCD'] (admite signo: 'E=-ABC').
    Devuelve las corridas, la relación definidora, la resolución y una función alias(término). */
export function disenoFraccionado(k, generadores, { letras = LETRAS } = {}) {
  const p = generadores.length, factores = letras.slice(0, k).split(''), base = disenoFactorial(k - p, { letras });
  const gens = generadores.map((g) => { const [izq, der] = g.replace(/\s/g, '').split('='); const neg = der[0] === '-'; return { letra: izq, de: der.replace(/^[-+]/, ''), signo: neg ? -1 : 1 }; });
  const corridas = base.corridas.map((x) => { const f = x.slice(); gens.forEach((g) => { let v = g.signo; g.de.split('').forEach((c) => { v *= f[factores.indexOf(c)]; }); f[factores.indexOf(g.letra)] = v; }); return f; });
  const gp = gens.map((g) => multiplicarPalabras(g.letra, g.de)), palabras = [];
  for (let m = 1; m < 2 ** p; m++) { let w = 'I'; for (let j = 0; j < p; j++) if ((m >> j) & 1) w = multiplicarPalabras(w, gp[j]); palabras.push(w); }
  palabras.sort(porOrden);
  const alias = (t) => [t, ...palabras.map((w) => multiplicarPalabras(t, w)).sort(porOrden)];
  return { k, p, factores, corridas, generadores: gens.map((g) => g.letra + ' = ' + (g.signo < 0 ? '-' : '') + g.de), palabras, relacion: 'I = ' + palabras.join(' = '), resolucion: Math.min(...palabras.map((w) => w.length)), alias };
}

/** Términos que el diseño puede estimar, uno por cadena de alias (el más simple de cada cadena), hasta N - 1. */
export function terminosEstimables(diseno, ordenMax = 3) {
  const { factores, corridas } = diseno, vistos = new Set(), out = [], combos = (n, desde = 0, pref = '') => (n === 0 ? [pref] : factores.slice(desde).flatMap((f, i) => combos(n - 1, desde + i + 1, pref + f)));
  for (let o = 1; o <= Math.min(ordenMax, factores.length); o++) combos(o).forEach((t) => { const cadena = diseno.alias(t).slice().sort(porOrden)[0]; if (cadena === 'I' || vistos.has(cadena)) return; vistos.add(cadena); if (out.length < corridas.length - 1) out.push(t); });
  return out;
}

/** Columna de signos de un término ('A', 'AB', 'ACD') para las corridas dadas. */
export function columna(corridas, termino, factores = LETRAS.split('')) {
  const idx = termino.split('').map((c) => factores.indexOf(c));
  return corridas.map((x) => idx.reduce((v, i) => v * x[i], 1));
}

/** Efectos por contrastes. y: una respuesta por corrida (el promedio si hubo réplicas). */
export function efectos(corridas, y, { terminos, factores = LETRAS.slice(0, corridas[0].length).split('') } = {}) {
  const N = corridas.length, ts = terminos ?? factores, scT = suma(y.map((v) => (v - media(y)) ** 2));
  return ts.map((t) => { const col = columna(corridas, t, factores); let c = 0; for (let i = 0; i < N; i++) c += col[i] * y[i]; const sc = c * c / N; return { termino: t, efecto: c / (N / 2), coef: c / N, sc, pct: scT ? 100 * sc / scT : 0 }; });
}

/** Pseudo error estándar de Lenth para diseños sin réplicas. efs: números o [{ efecto }].
    me es el margen de error (un efecto mayor se toma como real) y sme el margen simultáneo, más exigente. */
export function lenth(efs, { alfa = 0.05 } = {}) {
  const v = efs.map((e) => Math.abs(typeof e === 'number' ? e : e.efecto)), m = v.length, s0 = 1.5 * mediana(v), pse = 1.5 * mediana(v.filter((x) => x < 2.5 * s0)), gl = m / 3;
  const me = tInv(1 - alfa / 2, gl) * pse, sme = tInv((1 + (1 - alfa) ** (1 / m)) / 2, gl) * pse;
  return { pse, me, sme, gl, s0, significativos: efs.map((e, i) => (v[i] > me ? (typeof e === 'number' ? i : e.termino) : null)).filter((x) => x !== null) };
}

/** Promedio de la respuesta en el nivel bajo y en el alto de un factor (índice o letra). */
export function mediasPorNivel(corridas, y, factor, factores = LETRAS.split('')) {
  const i = typeof factor === 'number' ? factor : factores.indexOf(factor);
  return { bajo: media(y.filter((_, r) => corridas[r][i] < 0)), alto: media(y.filter((_, r) => corridas[r][i] > 0)) };
}
/** Promedios de las cuatro combinaciones de dos factores: claves '--', '+-', '-+', '++' (primero f1, luego f2). */
export function interaccion(corridas, y, f1, f2, factores = LETRAS.split('')) {
  const i = typeof f1 === 'number' ? f1 : factores.indexOf(f1), j = typeof f2 === 'number' ? f2 : factores.indexOf(f2), o = {};
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { o[(a > 0 ? '+' : '-') + (b > 0 ? '+' : '-')] = media(y.filter((_, r) => corridas[r][i] === a && corridas[r][j] === b)); });
  return o;
}
/** Promedios en las 8 esquinas del cubo de tres factores. Devuelve [{ x: [a, b, c], y, n }]. */
export function cubo(corridas, y, tres, factores = LETRAS.split('')) {
  const ix = tres.map((f) => (typeof f === 'number' ? f : factores.indexOf(f))), out = [];
  for (let c = -1; c <= 1; c += 2) for (let b = -1; b <= 1; b += 2) for (let a = -1; a <= 1; a += 2) {
    const ys = y.filter((_, r) => corridas[r][ix[0]] === a && corridas[r][ix[1]] === b && corridas[r][ix[2]] === c);
    out.push({ x: [a, b, c], y: ys.length ? media(ys) : null, n: ys.length });
  }
  return out;
}

function resolverLineal(A, b) {
  const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
  for (let i = 0; i < n; i++) {
    let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
    [M[i], M[p]] = [M[p], M[i]]; const d = M[i][i] || 1e-12; for (let j = i; j <= n; j++) M[i][j] /= d;
    for (let q = 0; q < n; q++) if (q !== i) { const f = M[q][i]; if (f) for (let j = i; j <= n; j++) M[q][j] -= f * M[i][j]; }
  }
  return M.map((r) => r[n]);
}
/** Ajuste por mínimos cuadrados con los términos elegidos. Sirve con réplicas o con corridas faltantes.
    Devuelve coeficientes (el efecto es el doble), R², s y predecir(x) para cualquier punto codificado. */
export function ajustarModelo(corridas, y, terminos, factores = LETRAS.slice(0, corridas[0].length).split('')) {
  const N = y.length, p = terminos.length + 1, fila = (x) => [1, ...terminos.map((t) => t.split('').reduce((v, c) => v * x[factores.indexOf(c)], 1))], A = corridas.map(fila);
  const AtA = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => { let s = 0; for (let q = 0; q < N; q++) s += A[q][i] * A[q][j]; return s + (i === j ? 1e-10 : 0); }));
  const Aty = Array.from({ length: p }, (_, i) => { let s = 0; for (let q = 0; q < N; q++) s += A[q][i] * y[q]; return s; });
  const b = resolverLineal(AtA, Aty), my = media(y); let sce = 0, sct = 0;
  A.forEach((r, q) => { const yh = r.reduce((s, v, i) => s + v * b[i], 0); sce += (y[q] - yh) ** 2; sct += (y[q] - my) ** 2; });
  const gl = N - p;
  return { terminos, coef: b, constante: b[0], efectos: terminos.map((t, i) => ({ termino: t, efecto: 2 * b[i + 1], coef: b[i + 1] })), r2: sct ? 1 - sce / sct : 1, r2aj: gl > 0 && sct ? 1 - (sce / gl) / (sct / (N - 1)) : null, s: gl > 0 ? Math.sqrt(sce / gl) : null, gl,
    predecir: (x) => fila(x).reduce((s, v, i) => s + v * b[i], 0) };
}

/* ───────────────────────── Deseabilidad (Derringer y Suich) ───────────────────────── */

/** Deseabilidad individual entre 0 y 1.
    meta 'max': 0 en «bajo» o menos, 1 en «objetivo» o más.  meta 'min': 1 en «objetivo» o menos, 0 en «alto» o más.
    meta 'objetivo': 1 justo en «objetivo», 0 fuera de «bajo» y «alto».  peso: forma de la rampa (1 es lineal). */
export function deseabilidad(y, { meta = 'objetivo', bajo, objetivo, alto, peso = 1, pesoAlto } = {}) {
  const r2 = pesoAlto ?? peso;
  if (meta === 'max') return y <= bajo ? 0 : y >= objetivo ? 1 : ((y - bajo) / (objetivo - bajo)) ** peso;
  if (meta === 'min') return y <= objetivo ? 1 : y >= alto ? 0 : ((alto - y) / (alto - objetivo)) ** r2;
  if (y < bajo || y > alto) return 0;
  return y <= objetivo ? (objetivo === bajo ? 1 : ((y - bajo) / (objetivo - bajo)) ** peso) : (alto === objetivo ? 1 : ((alto - y) / (alto - objetivo)) ** r2);
}
/** Deseabilidad compuesta: media geométrica ponderada. Si una respuesta vale 0, todo vale 0. */
export function deseabilidadCompuesta(ds, importancias) {
  const w = importancias ?? ds.map(() => 1), sw = suma(w); if (ds.some((d) => d <= 0)) return 0;
  return Math.exp(suma(ds.map((d, i) => w[i] * Math.log(d))) / sw);
}
/** Busca el punto codificado (entre -1 y +1) que maximiza f(x). Malla gruesa y después ajuste fino por coordenada. */
export function buscarOptimo(f, k, { malla = 5, paso = 0.02, vueltas = 4 } = {}) {
  const g = Array.from({ length: malla }, (_, i) => -1 + 2 * i / (malla - 1)); let mejor = { valor: -Infinity, x: null };
  const rec = (x) => { if (x.length === k) { const v = f(x); if (v > mejor.valor) mejor = { valor: v, x: x.slice() }; return; } g.forEach((gv) => rec(x.concat(gv))); };
  rec([]);
  let x = mejor.x.slice();
  for (let it = 0; it < vueltas; it++) for (let i = 0; i < k; i++) for (let s = -1; s <= 1 + 1e-9; s += paso) { const y = x.slice(); y[i] = Math.round(s * 1000) / 1000; const v = f(y); if (v > mejor.valor + 1e-12) { mejor = { valor: v, x: y }; x = y.slice(); } }
  return mejor;
}

/* ───────────────────────── Veredictos en palabras simples ───────────────────────── */
/* Cada veredicto devuelve { nivel: 'ok' | 'alerta' | 'mal', texto }. Los criterios son los de uso común (AIAG). */

export function veredictoKappa(k) {
  if (k >= 0.75) return { nivel: 'ok', texto: 'Los inspectores juzgan igual. Su criterio sirve para decidir.' };
  if (k >= 0.4) return { nivel: 'alerta', texto: 'Los inspectores coinciden a medias. Falta un criterio claro antes de confiar en el conteo.' };
  return { nivel: 'mal', texto: 'Los inspectores coinciden casi lo mismo que echando un volado. El conteo de defectos no es confiable.' };
}
/** Para calificaciones en escala con varios evaluadores. Usa ICC(2,1): acuerdo absoluto de un evaluador cualquiera. */
export function veredictoICC(v) {
  if (v >= 0.75) return { nivel: 'ok', texto: 'Los evaluadores califican parecido. La escala sirve para comparar piezas.' };
  if (v >= 0.5) return { nivel: 'alerta', texto: 'Los evaluadores coinciden a medias. La escala necesita un ejemplo de cada calificación.' };
  return { nivel: 'mal', texto: 'Cada evaluador califica a su modo. La escala todavía no sirve para decidir.' };
}
export function veredictoRR(pctEstudio, ndc) {
  if (pctEstudio <= 10 && ndc >= 5) return { nivel: 'ok', texto: 'El sistema de medición casi no estorba. Lo que ven es la pieza.' };
  if (pctEstudio <= 30 && ndc >= 2) return { nivel: 'alerta', texto: 'El sistema de medición mete ruido. Sirve con reservas: conviene mejorarlo antes de decidir.' };
  return { nivel: 'mal', texto: 'El sistema de medición mete tanto ruido que no distingue una pieza de otra. Así no se puede decidir.' };
}
export function veredictoDiscriminacion(niveles) {
  if (niveles >= 10) return { nivel: 'ok', texto: 'El instrumento distingue de sobra entre piezas.' };
  if (niveles >= 5) return { nivel: 'alerta', texto: 'El instrumento distingue apenas. Un incremento más fino ayudaría.' };
  return { nivel: 'mal', texto: 'El instrumento es demasiado burdo: da los mismos números para piezas distintas.' };
}
export function veredictoCpk(cpk) {
  if (cpk >= 1.33) return { nivel: 'ok', texto: 'El proceso cabe con holgura dentro de la especificación.' };
  if (cpk >= 1) return { nivel: 'alerta', texto: 'El proceso cabe apenas. Cualquier corrimiento saca piezas de especificación.' };
  return { nivel: 'mal', texto: 'El proceso no cabe en la especificación: produce piezas fuera aunque nadie se equivoque.' };
}

/* ───────────────────────── Pruebas contra valores publicados ───────────────────────── */

/** Corre las pruebas y devuelve [{ grupo, nombre, esperado, obtenido, ok, fuente }]. */
export function pruebas() {
  const R = [];
  const cerca = (grupo, nombre, obtenido, esperado, tol, fuente) => R.push({ grupo, nombre, esperado, obtenido, ok: Math.abs(obtenido - esperado) <= tol, tolerancia: tol, fuente });
  const igual = (grupo, nombre, obtenido, esperado, fuente) => R.push({ grupo, nombre, esperado, obtenido, ok: String(obtenido) === String(esperado), tolerancia: 0, fuente });

  /* Distribuciones: tablas estadísticas habituales */
  const TAB = 'Tablas estadísticas (normal, t, chi cuadrada y F)';
  cerca('Distribuciones', 'Normal acumulada en z = 1.96', normalCdf(1.96), 0.9750021, 1e-7, TAB);
  cerca('Distribuciones', 'Normal inversa de 0.975', normalInv(0.975), 1.959964, 1e-6, TAB);
  cerca('Distribuciones', 'Normal inversa de 0.001', normalInv(0.001), -3.090232, 1e-6, TAB);
  cerca('Distribuciones', 't de 0.975 con 5 g.l.', tInv(0.975, 5), 2.570582, 1e-6, TAB);
  cerca('Distribuciones', 't de 0.975 con 1 g.l.', tInv(0.975, 1), 12.7062, 1e-4, TAB);
  cerca('Distribuciones', 'Chi cuadrada de 0.95 con 10 g.l.', chi2Inv(0.95, 10), 18.30704, 1e-5, TAB);
  cerca('Distribuciones', 'F de 0.95 con 2 y 10 g.l.', fInv(0.95, 2, 10), 4.102821, 1e-5, TAB);

  /* Descriptivas */
  const d8 = [2, 4, 4, 4, 5, 5, 7, 9];
  cerca('Descriptivas', 'Desviación poblacional de 2, 4, 4, 4, 5, 5, 7, 9', desv(d8, true), 2, 1e-12, 'Ejemplo clásico de desviación estándar');
  cerca('Descriptivas', 'Cuartil 1 de 1 a 9, tipo 7', cuantil([1, 2, 3, 4, 5, 6, 7, 8, 9], 0.25), 3, 1e-12, 'Definición 7 de Hyndman y Fan (Excel, R)');
  cerca('Descriptivas', 'Cuartil 1 de 1 a 9, tipo 6', cuantil([1, 2, 3, 4, 5, 6, 7, 8, 9], 0.25, 6), 2.5, 1e-12, 'Definición 6 de Hyndman y Fan (Minitab)');
  const par = pareto([{ nombre: 'a', valor: 10 }, { nombre: 'b', valor: 60 }, { nombre: 'c', valor: 30 }]);
  igual('Descriptivas', 'Pareto ordena y acumula', par.map((p) => p.nombre + Math.round(p.acum)).join(' '), 'b60 c90 a100', 'Cálculo directo');

  /* Carta I-MR: Montgomery, Introduction to Statistical Quality Control, ejemplo de costos de hipotecas */
  const MON = 'Montgomery, Introduction to Statistical Quality Control, ejemplo 6.5';
  const hip = [310, 288, 297, 298, 307, 303, 294, 297, 308, 306, 294, 299, 297, 299, 314, 295, 293, 306, 301, 304], im = cartaIMR(hip);
  cerca('Carta I-MR', 'Línea central', im.x.lc, 300.5, 1e-9, MON);
  cerca('Carta I-MR', 'Rango móvil promedio', im.rm.lc, 7.79, 0.005, MON);
  cerca('Carta I-MR', 'Límite superior de individuales', im.x.lcs, 321.22, 0.01, MON);
  cerca('Carta I-MR', 'Límite inferior de individuales', im.x.lci, 279.78, 0.01, MON);
  cerca('Carta I-MR', 'Límite superior del rango móvil', im.rm.lcs, 25.45, 0.01, MON);
  const corr = [0, 1, -1, 0.5, -0.5, 0.2, 1, 1.2, 0.8, 1.1, 0.9, 1.3, 1, 1.2, 0.7, 5.2];
  igual('Carta I-MR', 'Nelson 1 marca el punto lejano', nelson(corr, { lc: 0, sigma: 1, reglas: [1] }).map((s) => s.i).join(','), '15', 'Definición de la regla 1');
  igual('Carta I-MR', 'Nelson 2 marca desde el noveno punto seguido', nelson(corr, { lc: 0, sigma: 1, reglas: [2] }).map((s) => s.i).join(','), '13,14,15', 'Definición de la regla 2');

  /* Capacidad */
  const cap = capacidad([9.8, 10.1, 10.0, 9.9, 10.2, 10.0, 9.7, 10.3, 10.1, 9.9], { lie: 9.4, lse: 10.9 });
  cerca('Capacidad', 'Pp con desviación total', cap.pp, 0.25 / desv([9.8, 10.1, 10.0, 9.9, 10.2, 10.0, 9.7, 10.3, 10.1, 9.9]), 1e-12, 'Definición: (LSE - LIE) / 6s');
  cerca('Capacidad', 'Ppk es el lado más apretado', cap.ppk, 0.6 / (3 * 0.18257418583505536), 1e-9, 'Definición: mín(LSE - media, media - LIE) / 3s');
  cerca('Capacidad', 'Cp con sigma de rango móvil', capacidad(hip, { lie: 270, lse: 330 }).cp, 60 / (6 * (148 / 19) / 1.128), 1e-9, 'Definición: sigma = rango móvil promedio / 1.128');

  /* Kappa */
  cerca('Kappa', 'Cohen, tabla 20, 5, 10, 15', kappaTabla([[20, 5], [10, 15]]).kappa, 0.4, 1e-12, 'Ejemplo clásico de kappa de Cohen (50 propuestas, 2 lectores)');
  const A = [], B = []; [[20, 's', 's'], [5, 's', 'n'], [10, 'n', 's'], [15, 'n', 'n']].forEach(([n, a, b]) => { for (let i = 0; i < n; i++) { A.push(a); B.push(b); } });
  cerca('Kappa', 'Cohen con los juicios crudos', kappaCohen(A, B).kappa, 0.4, 1e-12, 'Mismo ejemplo, otra entrada');
  const FL = [[0, 0, 0, 0, 14], [0, 2, 6, 4, 2], [0, 0, 3, 5, 6], [0, 3, 9, 2, 0], [2, 2, 8, 1, 1], [7, 7, 0, 0, 0], [3, 2, 6, 3, 0], [2, 5, 3, 2, 2], [6, 5, 2, 1, 0], [0, 2, 2, 3, 7]], fl = kappaFleissConteos(FL);
  cerca('Kappa', 'Fleiss, 10 sujetos y 14 evaluadores', fl.kappa, 0.210, 0.0005, 'Fleiss (1971), ejemplo de 5 categorías');
  cerca('Kappa', 'Fleiss, acuerdo observado', fl.acuerdo, 0.378, 0.0005, 'Fleiss (1971)');

  /* ICC: Shrout y Fleiss (1979), 6 sujetos y 4 jueces */
  const SF = 'Shrout y Fleiss (1979), tabla 4';
  const ic = icc([[9, 2, 5, 8], [6, 1, 3, 2], [8, 4, 6, 8], [7, 1, 2, 6], [10, 5, 6, 9], [6, 2, 4, 7]]);
  cerca('ICC', 'ICC(1,1)', ic.icc1, 0.17, 0.005, SF); cerca('ICC', 'ICC(2,1)', ic.icc2, 0.29, 0.005, SF); cerca('ICC', 'ICC(3,1)', ic.icc3, 0.71, 0.005, SF);
  cerca('ICC', 'ICC(1,k)', ic.icc1k, 0.44, 0.005, SF); cerca('ICC', 'ICC(2,k)', ic.icc2k, 0.62, 0.005, SF); cerca('ICC', 'ICC(3,k)', ic.icc3k, 0.91, 0.005, SF);

  /* R&R cruzado: AIAG MSA 4.ª edición, 10 piezas, 3 evaluadores, 3 intentos */
  const AIAG = 'AIAG, Measurement Systems Analysis, 4.ª edición, ejemplo de ANOVA';
  const G = { A: [[0.29, -0.56, 1.34, 0.47, -0.80, 0.02, 0.59, -0.31, 2.26, -1.36], [0.41, -0.68, 1.17, 0.50, -0.92, -0.11, 0.75, -0.20, 1.99, -1.25], [0.64, -0.58, 1.27, 0.64, -0.84, -0.21, 0.66, -0.17, 2.01, -1.31]],
    B: [[0.08, -0.47, 1.19, 0.01, -0.56, -0.20, 0.47, -0.63, 1.80, -1.68], [0.25, -1.22, 0.94, 1.03, -1.20, 0.22, 0.55, 0.08, 2.12, -1.62], [0.07, -0.68, 1.34, 0.20, -1.28, 0.06, 0.83, -0.34, 2.19, -1.50]],
    C: [[0.04, -1.38, 0.88, 0.14, -1.46, -0.29, 0.02, -0.46, 1.77, -1.49], [-0.11, -1.13, 1.09, 0.20, -1.07, -0.67, 0.01, -0.56, 1.45, -1.77], [-0.15, -0.96, 0.67, 0.11, -1.45, -0.49, 0.21, -0.49, 1.87, -2.16]] };
  const dat = []; Object.entries(G).forEach(([op, ints]) => ints.forEach((fila) => fila.forEach((v, p) => dat.push({ pieza: p + 1, operador: op, valor: v }))));
  const rr = rrCruzado(dat);
  cerca('R&R cruzado', 'Suma de cuadrados de piezas', rr.anova.pieza.sc, 88.3619, 0.0005, AIAG);
  cerca('R&R cruzado', 'Suma de cuadrados de evaluadores', rr.anova.operador.sc, 3.1673, 0.0005, AIAG);
  cerca('R&R cruzado', 'Suma de cuadrados de la interacción', rr.anova.interaccion.sc, 0.3590, 0.0005, AIAG);
  cerca('R&R cruzado', 'Suma de cuadrados del equipo', rr.anova.repetibilidad.sc, 2.7589, 0.0005, AIAG);
  cerca('R&R cruzado', 'Desviación de repetibilidad (EV)', rr.desv.repetibilidad, 0.199933, 0.00001, AIAG);
  cerca('R&R cruzado', 'Desviación del evaluador (AV)', rr.desv.reproducibilidad, 0.226838, 0.00001, AIAG);
  cerca('R&R cruzado', 'Desviación R&R', rr.desv.rr, 0.302373, 0.00001, AIAG);
  cerca('R&R cruzado', 'Desviación de piezas (PV)', rr.desv.pieza, 1.042327, 0.00001, AIAG);
  cerca('R&R cruzado', 'Porcentaje de variación del estudio, R&R', rr.pctEstudio.rr, 27.9, 0.05, AIAG);
  cerca('R&R cruzado', 'Porcentaje de contribución, R&R', rr.pctContribucion.rr, 7.76, 0.01, AIAG);
  igual('R&R cruzado', 'Número de categorías distintas', rr.ndc, 4, AIAG);

  /* Estudio corto: constantes y definiciones */
  const dm = discriminacion([[10.0, 10.2, 10.1], [12.0, 12.1, 11.9], [14.1, 14.0, 14.2], [9.0, 9.2, 9.1]], { incremento: 0.1 });
  cerca('Estudio corto', 'Límite superior del rango con n = 3', dm.lcsR, 2.574 * 0.2, 1e-9, 'Constante D4 de tablas de cartas de control');
  cerca('Estudio corto', 'Niveles = LCS del rango / incremento + 1', dm.niveles, 2.574 * 0.2 / 0.1 + 1, 1e-9, 'Definición usada en el estudio del caso');
  cerca('Estudio corto', 'Razón de Wheeler con rho = 0.8', Math.sqrt(1.8 / 0.2), 3, 1e-12, 'Wheeler, EMP: raíz((1 + rho) / (1 - rho))');
  igual('Estudio corto', 'Regla 10 a 1: tolerancia 2.0 con pasos de 0.5', regla10a1(0.5, 2).escalones + ' ' + regla10a1(0.5, 2).cumple, '4 false', 'Regla 10 a 1');

  /* Fisher */
  cerca('Fisher', 'La dama del té, dos colas', fisherExacta(3, 1, 1, 3).p, 0.4857143, 1e-6, 'Fisher (1935), The Design of Experiments');
  cerca('Fisher', 'La dama del té, una cola', fisherExacta(3, 1, 1, 3).pMayor, 0.2428571, 1e-6, 'Fisher (1935)');
  cerca('Fisher', 'Tabla 1, 9, 11, 3, dos colas', fisherExacta(1, 9, 11, 3).p, 0.002759456, 1e-8, 'Ejemplo clásico de 24 personas (hipergeométrica)');
  cerca('Fisher', 'Tabla 1, 9, 11, 3, una cola', fisherExacta(1, 9, 11, 3).pMenor, 0.001379728, 1e-8, 'Mismo ejemplo');

  cerca('Fisher', '15 de 80 contra 4 de 80, dos colas', fisherProporciones(15, 80, 4, 80).p, 0.01279239, 1e-8, 'Calculado con scipy (fisher_exact)');

  /* t de dos muestras: datos de sueño de Student */
  const ST = 'Datos de sueño de Student (1908), resultados de R';
  const s1 = [0.7, -1.6, -0.2, -1.2, -0.1, 3.4, 3.7, 0.8, 0.0, 2.0], s2 = [1.9, 0.8, 1.1, 0.1, -0.1, 4.4, 5.5, 1.6, 4.6, 3.4], w = tDosMuestras(s1, s2);
  cerca('Prueba t', 'Welch, estadístico t', w.t, -1.8608, 0.00005, ST); cerca('Prueba t', 'Welch, grados de libertad', w.gl, 17.776, 0.0005, ST);
  cerca('Prueba t', 'Welch, valor p', w.p, 0.07939, 0.000005, ST); cerca('Prueba t', 'Welch, límite inferior del intervalo', w.ic[0], -3.3654832, 1e-6, ST);
  cerca('Prueba t', 'Varianzas iguales, valor p', tDosMuestras(s1, s2, { varianzasIguales: true }).p, 0.07919, 0.000005, ST);
  cerca('Prueba t', 'Pareada, valor p', tPareada(s1, s2).p, 0.002833, 0.0000005, ST);

  const an = anovaUnFactor([[1, 2, 3, 4], [2, 3, 4, 5], [5, 6, 7, 8]]);
  cerca('Prueba t', 'ANOVA de un factor, F', an.f, 10.4, 1e-9, 'Calculado con scipy (f_oneway)'); cerca('Prueba t', 'ANOVA de un factor, valor p', an.p, 0.004572125, 1e-8, 'Calculado con scipy (f_oneway)');

  /* Regresión: primer conjunto de Anscombe */
  const AN = 'Anscombe (1973), conjunto I';
  const reg = regresionLineal([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68]);
  cerca('Regresión', 'Pendiente', reg.pendiente, 0.5001, 0.00005, AN); cerca('Regresión', 'Ordenada', reg.ordenada, 3.0001, 0.00005, AN);
  cerca('Regresión', 'Correlación r', reg.r, 0.8164, 0.00005, AN); cerca('Regresión', 'Valor p de la pendiente', reg.p, 0.00217, 0.000005, AN);

  /* DOE completo: velocidad de filtración, Montgomery */
  const FI = 'Montgomery, Design and Analysis of Experiments, ejemplo 6.2';
  const d4 = disenoFactorial(4), yf = [45, 71, 48, 65, 68, 60, 80, 65, 43, 100, 45, 104, 75, 86, 70, 96];
  const ef = efectos(d4.corridas, yf, { terminos: ['A', 'B', 'C', 'D', 'AB', 'AC', 'AD', 'BC', 'BD', 'CD', 'ABC', 'ABD', 'ACD', 'BCD', 'ABCD'] }), E = Object.fromEntries(ef.map((e) => [e.termino, e.efecto]));
  cerca('DOE completo', 'Efecto de A', E.A, 21.625, 1e-9, FI); cerca('DOE completo', 'Efecto de C', E.C, 9.875, 1e-9, FI); cerca('DOE completo', 'Efecto de D', E.D, 14.625, 1e-9, FI);
  cerca('DOE completo', 'Interacción AC', E.AC, -18.125, 1e-9, FI); cerca('DOE completo', 'Interacción AD', E.AD, 16.625, 1e-9, FI);
  const L = lenth(ef);
  cerca('DOE completo', 'Pseudo error de Lenth', L.pse, 2.625, 1e-9, FI + ' (salida de Minitab)');
  cerca('DOE completo', 'Margen de error de Lenth', L.me, 6.748, 0.0005, 'Lenth (1989): t de 0.975 con m/3 g.l. por PSE');
  cerca('DOE completo', 'Margen simultáneo de Lenth', L.sme, 13.69896, 0.00001, 'Lenth (1989), calculado con scipy');
  igual('DOE completo', 'Efectos que pasan el margen', L.significativos.join(' '), 'A C D AC AD', FI);
  const mod = ajustarModelo(d4.corridas, yf, ['A', 'C', 'D', 'AC', 'AD']);
  cerca('DOE completo', 'Modelo reducido: constante', mod.constante, 70.0625, 1e-6, FI); cerca('DOE completo', 'Modelo reducido: R²', mod.r2, 0.9660, 0.00005, FI);
  cerca('DOE completo', 'Interacción: A alto con C bajo', interaccion(d4.corridas, yf, 'A', 'C')['+-'], (71 + 65 + 100 + 104) / 4, 1e-9, 'Promedio de las cuatro corridas');

  /* DOE fraccionado */
  const MF = 'Montgomery, Design and Analysis of Experiments, diseños 2^(k-p)';
  const f62 = disenoFraccionado(6, ['E=ABC', 'F=BCD']);
  igual('DOE fraccionado', '2^(6-2): relación definidora', f62.relacion, 'I = ABCE = ADEF = BCDF', MF);
  igual('DOE fraccionado', '2^(6-2): resolución', f62.resolucion, 4, MF);
  igual('DOE fraccionado', '2^(6-2): alias de AB', f62.alias('AB').join(' = '), 'AB = CE = ACDF = BDEF', MF);
  igual('DOE fraccionado', '2^(6-2): corridas', f62.corridas.length, 16, MF);
  igual('DOE fraccionado', '2^(6-2): cadenas estimables', terminosEstimables(f62).length, 15, MF);
  igual('DOE fraccionado', '2^(6-2): la columna E es el producto ABC', columna(f62.corridas, 'E').join() === columna(f62.corridas, 'ABC').join(), true, MF);
  const f51 = disenoFraccionado(5, ['E=ABCD']);
  igual('DOE fraccionado', '2^(5-1): relación y resolución', f51.relacion + ', ' + f51.resolucion, 'I = ABCDE, 5', MF);
  const f74 = disenoFraccionado(7, ['D=AB', 'E=AC', 'F=BC', 'G=ABC']);
  igual('DOE fraccionado', '2^(7-4): resolución III con 8 corridas', f74.resolucion + ' ' + f74.corridas.length, '3 8', MF);
  igual('DOE fraccionado', 'Producto de palabras', multiplicarPalabras('AB', 'ABCE'), 'CE', 'Álgebra de la relación definidora');

  /* Deseabilidad: Derringer y Suich (1980), compuesto para llanta */
  const DS = 'Derringer y Suich (1980), ejemplo de la banda de rodadura';
  const dd = [deseabilidad(129.5, { meta: 'max', bajo: 120, objetivo: 170 }), deseabilidad(1300, { meta: 'max', bajo: 1000, objetivo: 1300 }), deseabilidad(465.7, { meta: 'objetivo', bajo: 400, objetivo: 500, alto: 600 }), deseabilidad(68, { meta: 'objetivo', bajo: 60, objetivo: 67.5, alto: 75 })];
  cerca('Deseabilidad', 'd1, abrasión (mayor es mejor)', dd[0], 0.189, 0.002, DS); cerca('Deseabilidad', 'd3, elongación (objetivo)', dd[2], 0.656, 0.002, DS); cerca('Deseabilidad', 'd4, dureza (objetivo)', dd[3], 0.932, 0.002, DS);
  cerca('Deseabilidad', 'Compuesta de las cuatro', deseabilidadCompuesta(dd), 0.583, 0.002, DS);
  cerca('Deseabilidad', 'Una respuesta en cero anula todo', deseabilidadCompuesta([1, 0.9, 0]), 0, 0, 'Propiedad de la media geométrica');
  cerca('Deseabilidad', 'Menor es mejor, a media rampa', deseabilidad(87, { meta: 'min', objetivo: 74, alto: 100 }), 0.5, 1e-12, 'Definición de Derringer y Suich');

  /* Intervalos y tamaños de muestra */
  const icm = icMedia({ media: 50, desv: 10, n: 25 });
  cerca('Intervalos', 'Media 50, s 10, n 25: límite superior', icm.ic[1], 50 + 2.063899 * 2, 1e-5, 'Fórmula t con 24 g.l.');
  cerca('Intervalos', 'Wilson, 15 de 80: límite inferior', icProporcion(15, 80).ic[0], 0.117053, 0.000001, 'Intervalo de Wilson, calculado con scipy');
  cerca('Intervalos', 'Wilson, 15 de 80: límite superior', icProporcion(15, 80).ic[1], 0.286583, 0.000001, 'Intervalo de Wilson, calculado con scipy');
  cerca('Intervalos', 'Desviación con n = 10 y s = 1: límite inferior', icDesv({ desv: 1, n: 10 }).ic[0], 0.687835, 0.000001, 'Chi cuadrada con 9 g.l., calculado con scipy');
  cerca('Intervalos', 'Desviación con n = 10 y s = 1: límite superior', icDesv({ desv: 1, n: 10 }).ic[1], 1.825610, 0.000001, 'Chi cuadrada con 9 g.l., calculado con scipy');
  igual('Tamaño de muestra', 'Media: sigma 15, margen 5, 95%', tamanoMuestraMedia({ desv: 15, margen: 5 }), 35, 'n = (z sigma / E)²');
  igual('Tamaño de muestra', 'Proporción: p 0.5, margen 0.05, 95%', tamanoMuestraProporcion({ margen: 0.05 }), 385, 'n = z² p (1 - p) / E²');
  igual('Tamaño de muestra', 'Dos medias: diferencia de 1 sigma, potencia 80%', tamanoMuestraDosMedias({ desv: 1, diferencia: 1 }), 16, 'n = 2 (z alfa + z beta)² sigma² / delta²');

  /* Azar reproducible */
  const z1 = crearAzar('mesa 1'), z2 = crearAzar('mesa 1');
  igual('Azar', 'La misma semilla repite la secuencia', [z1.u(), z1.normal(), z1.entero(1, 6)].join(), [z2.u(), z2.normal(), z2.entero(1, 6)].join(), 'Propiedad del generador');
  return R;
}

/* Al correr «node js/kit/estad.js» imprime el resultado de las pruebas. */
if (typeof process !== 'undefined' && process.argv && process.argv[1] && /estad\.js$/.test(String(process.argv[1]).replace(/\\/g, '/')) && typeof window === 'undefined') {
  const R = pruebas(), mal = R.filter((r) => !r.ok); let g = '';
  const f = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toPrecision(7)) : String(v));
  R.forEach((r) => { if (r.grupo !== g) { g = r.grupo; console.log('\n' + g); } console.log('  ' + (r.ok ? 'ok   ' : 'FALLA') + ' ' + r.nombre + ': ' + f(r.obtenido) + ' (esperado ' + f(r.esperado) + ')'); });
  console.log('\n' + (R.length - mal.length) + ' de ' + R.length + ' pruebas pasan.' + (mal.length ? ' Fallan: ' + mal.map((r) => r.nombre).join('; ') : ''));
  process.exitCode = mal.length ? 1 : 0;
}
