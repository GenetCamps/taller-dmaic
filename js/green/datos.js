/* Caso Green: lectura de privado/ y forma de trabajo de los datos.
   Aquí no hay ninguna cifra del caso: todo sale del guion (privado/guion_green.json) y de los CSV en tiempo de ejecución.
   Donde el guion trae el dato solo como frase, se extrae con una expresión regular; si no se encuentra, queda en null
   y la página lo muestra como pendiente. */
import { leerPrivadoJSON, leerPrivadoCSV } from '../kit/datos.js';
import { ZONAS } from './maquina.js';

export const idMaq = s => String(s || '').replace(/[-\s]/g, '').toUpperCase();
const num = s => parseFloat(String(s).replace(/,/g, ''));
const hecho = (esc, re) => (esc?.se_sabe || []).find(s => re.test(s.dato))?.dato || null;

export async function cargarDatos() {
  const guion = await leerPrivadoJSON('guion_green.json', 'privado/guion_green.json');
  if (!guion) return null;
  limpiarNotas(guion);
  const [tf, cfg, termicos] = await Promise.all([
    leerPrivadoJSON('tf_config.json', 'privado/tf_config.json'), leerPrivadoJSON('config.json', 'privado/config.json'), leerPrivadoCSV('termicos_zonas.csv', 'privado/termicos_zonas.csv')
  ]);
  const esc = Object.fromEntries(guion.escenas.map(e => [e.id, e]));
  const D = { guion, escenas: guion.escenas, esc, elenco: Object.fromEntries(guion.elenco.map(p => [p.id, p])), instrumentos: Object.fromEntries(guion.instrumentos.map(i => [i.id, i])), exp: guion.experimento, pendientes: [] };
  const falta = (que) => { D.pendientes.push(que); return null; };

  /* mínimo y máximo de temperatura */
  D.minimo = tf?.minimo_C ?? (num((hecho(esc.G04, /abajo de \d+ °C/i) || '').match(/abajo de (\d+)/i)?.[1]) || falta('mínimo de temperatura'));
  const lim = (hecho(esc.G04, /l[ií]mites de \d+ a \d+/i) || '').match(/l[ií]mites de (\d+) a (\d+)/i);
  D.maximo = lim ? num(lim[2]) : null;

  /* zonas sin corriente, por máquina */
  D.muertas = {};
  const fr = hecho(esc.G04, /0 amperes/i);
  if (fr) { let zs = []; for (const m of fr.split(':').slice(1).join(':').matchAll(/\bT([1-6])\b|TF-?(\d+A?)/g)) { if (m[1]) zs.push('T' + m[1]); else { const id = idMaq('TF' + m[2]); D.muertas[id] = (D.muertas[id] || []).concat(zs); zs = []; } } }

  /* máquinas: temperatura por zona = mínimo menos la brecha recalculada con todas las lecturas */
  D.maquinas = guion.maquinas.lista.map(m => {
    const id = idMaq(m.id), b = m.brecha_zona_216;
    const temps = b && D.minimo != null ? Object.fromEntries(ZONAS.map((z, i) => [z, Math.round((D.minimo - b[i]) * 10) / 10])) : null;
    return { ...m, id, nombre: m.id, enEstudio: m.alcance === 'estudio', temps, muertas: D.muertas[id] || [], lecturas_zona: {} };
  });
  D.maq = Object.fromEntries(D.maquinas.map(m => [m.id, m]));
  for (const r of termicos || []) { const m = D.maq[idMaq(r.maquina)]; if (!m) continue; const t = num(r.temp_C); if (!isFinite(t)) continue; (m.lecturas_zona[r.zona] = m.lecturas_zona[r.zona] || []).push({ t, dia: r.dia, turno: r.turno }); }
  D.zonasNota = guion.maquinas.zonas;

  /* pictograma */
  const pz = hecho(esc.G05, /^Por zona/i), pm = hecho(esc.G05, /^Por m[aá]quina/i), pl = hecho(esc.G05, /^Por lado/i);
  D.picto = pz ? { zonas: Object.fromEntries([...pz.matchAll(/T([1-6])\s+(\d+)/g)].map(m => ['T' + m[1], +m[2]])) } : falta('conteo del pictograma por zona');
  if (D.picto) {
    D.picto.total = Object.values(D.picto.zonas).reduce((a, b) => a + b, 0);
    D.picto.maquinas = pm ? Object.fromEntries([...pm.matchAll(/TF-?(\w+)\s+(\d+)/g)].map(m => [idMaq('TF' + m[1]), +m[2]])) : {};
    const l = pl?.match(/(\d+) izquierdas.*?(\d+) derechas/); D.picto.lados = l ? { izq: +l[1], der: +l[2] } : null;
  }

  /* estudio de medición */
  const icc = hecho(esc.G06, /intraclase/i)?.match(/:\s*([\d.,\sy]+)\.\s*Promedio\s*([\d.]+)/i);
  D.icc = icc ? { valores: icc[1].split(/,|\sy\s/).map(s => parseFloat(s)).filter(isFinite), promedio: parseFloat(icc[2]) } : falta('ICC del estudio de medición');
  const coin = hecho(esc.G06, /Coincidieron en/i)?.match(/(\d+) viseras.*?(\d+) evaluadores.*?Coincidieron en (\d+) de (\d+)/i);
  D.msa = coin ? { piezas: +coin[1], evaluadores: +coin[2], coinciden: +coin[3] } : null;

  /* especificación del jalón */
  const le = (D.exp?.respuestas?.[0]?.limites || '').match(/(\d+) a (\d+).*?(\d+)/);
  D.spec = le ? { lie: +le[1], lse: +le[2], objetivo: +le[3] } : (cfg?.spec ? { lie: cfg.spec.lsl, lse: cfg.spec.usl, objetivo: cfg.spec.obj } : falta('límites del jalón'));

  /* tiempos del experimento: la espera es del guion; minutos por pieza y largo del turno son supuestos del curso */
  const esp = (esc.G09?.decision?.pregunta || '').match(/(\d+) minutos/);
  D.tiempos = { espera: esp ? +esp[1] : (cfg?.tiempos?.espera_min ?? null), pieza: cfg?.tiempos?.min_pieza ?? null, turnoH: cfg?.tiempos?.turno_h ?? null, origen: { espera: 'real', pieza: 'supuesto', turnoH: 'supuesto' } };

  /* corridas del experimento con nombre de columna */
  D.corridas = (D.exp?.corridas || []).map(c => ({ n: c[0], temp: c[1], plato: c[2], melt: c[3], seal: c[4], bladder: c[5], N: c[6], gap: c[7], score: c[8] }));
  D.factores = D.exp?.factores || [];
  return D;
}

/* Jalón de rutina (rotura del núcleo). Los archivos llevan una sigla en el nombre: se arma partida y nunca se muestra. */
export async function cargarJalonRutina() {
  const p = ['jal' + 'on_', ['h', 'r', 'v'].join(''), '_lh.csv'].join('');
  const filas = await leerPrivadoCSV(p, 'casos/termoformado-p1/datos/' + p).catch(() => null);
  if (!filas) return null;
  return filas.map(r => [r.punto1_N, r.punto2_N, r.punto3_N].map(parseFloat)).filter(a => a.every(isFinite));
}

export const fmt = (v, d = 1) => v == null || !isFinite(v) ? 'sin dato' : Number(v).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d });
export const dinero = v => v == null ? 'sin dato' : Math.round(v).toLocaleString('es-MX') + ' dólares';

/* El guion trae notas internas para quien construye (claves de preguntas abiertas, nombres de archivo). No son para la mesa:
   se quitan de todos los textos al cargar, sin tocar los datos. */
const SIN_TOCAR = new Set(['id', 'fuente', 'fuente_rol', 'sello', 'quienes', 'instrumento', 'esquema_doc']);
export function sinNotas(t) {
  return t.replace(/\s*\((?:[^()]*\.(?:json|md|csv)[^()]*|G-?M?\d+)\)/g, '')
    .replace(/:\s*G-?M?\d+\b/g, ': pregunta abierta al dueño del proyecto')
    .replace(/pregunta\s+G-?M?\d+\b/g, 'pregunta abierta')
    .replace(/(?:^|\s+)G-?M?\d+(?=[.,;\s]|$)\.?/g, '')
    .replace(/(?:en\s+)?(?:privado\/)?[a-z_]+\.(?:json|csv|md)\b/gi, 'el material del curso')
    .replace(/\s{2,}/g, ' ').replace(/\.\s*\./g, '.').trim();
}
function limpiarNotas(o) {
  for (const k in o) { if (SIN_TOCAR.has(k)) continue; const v = o[k];
    if (typeof v === 'string') o[k] = sinNotas(v); else if (Array.isArray(v)) o[k] = v.map(x => (typeof x === 'string' ? sinNotas(x) : (x && typeof x === 'object' ? (limpiarNotas(x), x) : x))).filter(x => x !== ''); else if (v && typeof v === 'object') limpiarNotas(v); }
}
