/* Caso Black. Modelo del experimento: se arma en tiempo de ejecución con lo que hay en privado/.
   Aquí no vive ninguna cifra del caso: factores, niveles, corridas, metas y óptimo llegan de
   privado/ak_config.json, privado/ak_doe.csv y privado/guion_black.json. */

export const LETRAS = 'ABCDEF';
/* Términos del modelo saturado (15 columnas de la fracción de 16). Las interacciones se nombran
   como las leyó el equipo; cada una carga con sus alias. */
export const TERMINOS = ['A', 'B', 'C', 'D', 'E', 'F', 'AB', 'AC', 'AD', 'AE', 'AF', 'BD', 'BF', 'ABD', 'ABF'];
const T90 = { 1: 3.078, 2: 1.886, 3: 1.638, 4: 1.533, 5: 1.476, 6: 1.44, 7: 1.415, 8: 1.397, 9: 1.383, 10: 1.372 };

const mediana = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

/* Palabras de la relación definidora, leídas del texto del guion o de la configuración ("I = ABCE = BCDF = ADEF"). */
export function palabrasDe(texto) {
  const m = String(texto || '').match(/\b[A-F]{3,6}\b/g) || [];
  return [...new Set(m)];
}
function mult(a, b) { const s = {}; for (const c of a + b) s[c] = !s[c]; return Object.keys(s).filter(c => s[c]).sort().join(''); }

export function crearModelo(cfg, corridasCsv, guion) {
  const F = cfg.p4.factores.map((f, i) => ({ i, l: f.l || LETRAS[i], id: f.id, nombre: f.nom, bajo: f.lo, alto: f.hi, unidad: f.u, teoria: f.teoria }));
  const R = cfg.p4.respuestas.map(r => ({ id: r.id, nombre: r.nom, corto: r.corto, unidad: r.u, meta: r.meta, lo: r.lo, t: r.t, hi: r.hi, dec: r.dec || 0, tecnica: r.tec }));
  const cols = ['despegado', 'angulo', 'dicke', 'sandwich'];
  const corridas = corridasCsv.map(f => {
    const v = [f.A_anchos, f.B_cercha, f.C_gonogo, f.D_platina, f.E_panza, f.F_regleta].map(Number);
    const y = {}; R.forEach((r, k) => { y[r.id] = Number(f[cols[k]]); });
    return { n: +f.corrida, orden: +f.orden, v, x: v.map((val, i) => (val >= (F[i].bajo + F[i].alto) / 2 ? 1 : -1)), y };
  });
  const palabras = palabrasDe(guion?.experimento?.alias?.relacion_definidora || cfg.p4.diseno);
  if (!palabras.length) palabras.push('ABCE', 'BCDF', 'ADEF');
  [...palabras].forEach(a => palabras.forEach(b => { const p = mult(a, b); if (p.length > 2 && !palabras.includes(p)) palabras.push(p); }));

  const col = (x, t) => { let v = 1; for (const c of t) v *= x[LETRAS.indexOf(c)]; return v; };
  const efectosDe = (filas, id) => TERMINOS.map(t => { let s = 0; filas.forEach(r => { s += col(r.x, t) * r.y[id]; }); return { t, v: s / (filas.length / 2) }; });
  const cache = {};
  function analisis(id) {
    if (cache[id]) return cache[id];
    const ef = efectosDe(corridas, id), ab = ef.map(e => Math.abs(e.v)), s0 = 1.5 * mediana(ab), pse = 1.5 * mediana(ab.filter(a => a < 2.5 * s0));
    const d = Math.max(1, Math.round(ef.length / 3)), me = (T90[d] || 1.4) * pse;
    ef.forEach(e => { e.sig = Math.abs(e.v) > me; });
    const media = corridas.reduce((a, r) => a + r.y[id], 0) / corridas.length;
    return (cache[id] = { ef, pse, me, media });
  }
  /* Diseño ortogonal: el coeficiente es medio efecto. `sin` deja fuera términos (por ejemplo los triples). */
  function pred(id, x, sin = null) {
    const a = analisis(id); let y = a.media;
    for (const e of a.ef) if (!sin || !sin.includes(e.t)) y += (e.v / 2) * col(x, e.t);
    return y;
  }
  function deseo(r, y) {
    if (r.meta === 'min') return y <= r.t ? 1 : y >= r.hi ? 0 : (r.hi - y) / (r.hi - r.t);
    if (y < r.lo || y > r.hi) return 0;
    return y <= r.t ? (y - r.lo) / (r.t - r.lo) : (r.hi - y) / (r.hi - r.t);
  }
  function evaluar(x) {
    const y = [], d = []; let lg = 0;
    R.forEach(r => { const yi = pred(r.id, x), di = deseo(r, yi); y.push(yi); d.push(di); lg += Math.log(Math.max(di, 1e-9)) / R.length; });
    return { y, d, D: d.some(v => v <= 0) ? 0 : Math.exp(lg) };
  }
  const real = (i, x) => F[i].bajo + (x + 1) / 2 * (F[i].alto - F[i].bajo);
  const cod = (i, v) => limitar((v - F[i].bajo) / (F[i].alto - F[i].bajo) * 2 - 1, -1, 1);
  const alias = t => palabras.map(w => mult(t, w)).filter(a => a.length).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  const nombreT = t => t.split('').map(l => F[LETRAS.indexOf(l)].nombre).join(' por ');
  /* Pares de interacciones dobles confundidas entre sí, en el orden del guion */
  const pares = [];
  for (const t of TERMINOS.filter(t => t.length === 2)) { const al = alias(t).filter(a => a.length === 2); if (al.length) pares.push({ t, alias: al }); }

  const optimo = (cfg.p4.optimo_equipo && cfg.p4.optimo_equipo.x) || null;
  return { F, R, corridas, palabras, analisis, pred, deseo, evaluar, real, cod, alias, nombreT, pares, optimo, col, efectosDe,
    optimoReportado: cfg.p4.optimo_equipo || null,
    idFactor: id => F.findIndex(f => f.id === id) };
}

/* Segundo experimento (supuesto del curso: el proyecto real no lo corrió).
   Separa un par de interacciones confundidas: la otra media fracción en los cuatro factores de la palabra,
   con los otros dos factores fijos. Devuelve las corridas que habría que pagar. */
export function planSeparar(modelo, par, fijos) {
  const letras = [...new Set((par.t + par.alias[0]).split(''))].sort();      // cuatro letras de la palabra
  const libres = letras.slice(0, 3), dep = letras[3];
  const signo = (() => { const c = modelo.corridas[0]; return letras.reduce((a, l) => a * c.x[LETRAS.indexOf(l)], 1); })();   // signo de la palabra en la fracción original
  const filas = [];
  for (let k = 0; k < 8; k++) {
    const x = fijos.slice();
    libres.forEach((l, j) => { x[LETRAS.indexOf(l)] = (k >> j) & 1 ? 1 : -1; });
    const prod = libres.reduce((a, l) => a * x[LETRAS.indexOf(l)], 1);
    x[LETRAS.indexOf(dep)] = -signo * prod;                                   // la otra mitad: la palabra cambia de signo
    filas.push({ n: k + 1, x });
  }
  return { letras, filas };
}
/* Simula las corridas del segundo experimento. La «verdad» del simulador es la lectura del equipo
   (el efecto es de la interacción que ellos nombraron) más un ruido del tamaño del error de Lenth. */
export function simularSeparar(modelo, par, plan, rnd) {
  const triples = TERMINOS.filter(t => t.length === 3);
  const filas = plan.filas.map(f => {
    const y = {};
    modelo.R.forEach(r => { const a = modelo.analisis(r.id); y[r.id] = modelo.pred(r.id, f.x, triples) + rnd.normal(0, a.pse * 0.8); });
    return { ...f, y };
  });
  const res = {};
  modelo.R.forEach(r => {
    const a = modelo.analisis(r.id), l1 = a.ef.find(e => e.t === par.t).v;
    let s = 0; filas.forEach(f => { s += modelo.col(f.x, par.t) * f.y[r.id]; });
    const l2 = s / 4;                                                          // en la otra mitad estima (primera menos segunda)
    res[r.id] = { suma: l1, resta: l2, primera: (l1 + l2) / 2, segunda: (l1 - l2) / 2, me: a.me };
  });
  return { filas, res };
}

export const fmt = (v, dec = 0) => (v == null || !isFinite(v)) ? 'pendiente' : Number(v).toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });
export { limitar, mediana };
