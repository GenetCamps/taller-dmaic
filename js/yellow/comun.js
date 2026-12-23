/* Yellow. Piezas que comparten los trabajos de la mesa: preguntas, avisos de «les falta evidencia», bloques y lecturas.
   Las reglas y los datos del caso viven en js/adhesivo.js y js/causa.js; aquí solo se pintan.
   K es el contexto que arma principal.js: { S, guardar, exp, sello, ganar, colgar, irPersona, abrir, sonar, decir, hud, pintar } */
import { h, boton, pulir } from '../kit/hud.js';

export const C = window.DM_CASO, ADH = window.DM_ADH._t, CAUSA = window.DM_CAUSA, CZ = window.DM_CAUSA._t;
export const nombre = id => C.personajes[id]?.nombre || id;
export const num = (v, d = 1) => Number(v).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d });
/* Los textos del cuaderno traen adornos que aquí no se usan */
export const limpio = t => pulir(String(t ?? '')).replace(/\s*→\s*/g, ', ').replace(/(\d)\s*–\s*(\d)/g, '$1 a $2').replace(/κ/g, 'kappa').replace(/\bAnalyze\b/g, 'analizar').replace(/B\/C\s*(?:≈|cerca de)?\s*10:1/g, 'por cada dólar regresaron diez').replace(/(\d|%|USD)\s*≈\s*/g, '$1, cerca de ').replace(/≈\s*/g, 'cerca de ').replace(/(^|[^\w])Ésa\b/g, '$1Esa');
export const adh = S => { const a = S().adh ??= {}; a.resp ??= {}; a.aciertos ??= {}; return a; };
export const quieto = () => document.documentElement.classList.contains('k-quieto') || matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('reducido');

export const lectura = (tono, titulo, texto, ...mas) => h('p', { data: { tono } }, titulo && h('b', { text: titulo }), texto || '', ...mas);
/** Un paso del trabajo, con su encabezado */
export const bloque = (titulo, sub, ...nodos) => h('section', { class: 'y-bloque' }, h('header', null, h('h3', { text: titulo }), sub && h('p', { text: sub })), ...nodos.filter(Boolean));
export const cifra = (valor, texto, tono) => h('div', { class: 'y-cifra', data: { tono } }, h('b', { class: 'cifra', text: valor }), h('span', { text: texto }));

/* Una pregunta con opciones. Se elige, se platica y se contesta: la primera respuesta es la que cuenta. */
export function pregunta(K, q, { alContestar } = {}) {
  const caja = h('fieldset', { class: 'y-pregunta' });
  let elegida = null;
  function pinta() {
    const a = adh(K.S), r = a.resp[q.id], ya = r !== undefined;
    const ops = h('div', { class: 'y-opciones' }, q.o.map((o, i) => h('button', { type: 'button', disabled: ya, 'aria-pressed': String((ya ? r : elegida) === i), data: { bien: ya && i === q.c ? '' : null, mal: ya && i === r && r !== q.c ? '' : null }, onclick: () => { elegida = i; pinta(); caja.querySelectorAll('.y-opciones button')[i].focus(); } }, h('i', { 'aria-hidden': 'true', text: 'ABCD'[i] }), h('span', { text: limpio(o) }))));
    caja.replaceChildren(h('legend', { text: limpio(q.t) }), ops, ya
      ? h('div', { class: 'y-lectura', 'aria-live': 'polite' }, lectura(r === q.c ? 'ok' : 'mal', r === q.c ? 'Así es' : 'No era esa', limpio(q.e)))
      : h('div', { class: 'y-fila' }, boton({ texto: 'Contestar', tam: 'chico', tipo: 'prim', inactivo: elegida == null, al: () => { a.resp[q.id] = elegida; a.aciertos[q.id] = elegida === q.c; K.guardar(); K.sonar(elegida === q.c ? 'bien' : 'clic'); pinta(); K.pintar(); alContestar?.(elegida === q.c); } }), h('span', { class: 'y-nota', text: 'Pónganse de acuerdo: cuenta la primera respuesta.' })));
  }
  pinta(); return caja;
}
export const QS = Object.fromEntries([...ADH.QS, ADH.QC1].map(q => [q.id, q]));

/* Si falta una evidencia, el trabajo dice qué es y quién la tiene. */
export function falta(K, codigos, { para, quien = [], trabajo = null } = {}) {
  const no = codigos.filter(c => !K.exp.tiene(c)); if (!no.length) return null;
  const t = no.map(c => limpio(C.evidencias[c].titulo).toLowerCase());
  return h('div', { class: 'y-falta' }, h('h3', { text: 'Todavía no pueden: les falta evidencia' }),
    h('p', { text: `${para} Les falta ${no.map((c, i) => `la ${c}, ${t[i]}`).join(', y ')}.` + (quien.length ? ` ${quien.map(nombre).join(' o ')} ${quien.length > 1 ? 'pueden' : 'puede'} dársela si le preguntan bien.` : '') }),
    h('div', { class: 'y-fila' }, quien.map(id => boton({ texto: `Ir con ${nombre(id)}`, tam: 'chico', icono: 'voz', al: () => K.irPersona(id) })), trabajo && boton({ texto: trabajo.texto, tam: 'chico', tipo: 'prim', al: () => K.abrir(trabajo.id) })));
}
/** Cuadrícula de piezas: x malas de n, repartidas parejo. Devuelve { el, llenar() → promesa } */
export function piezas(x, n, { col = 20, etiqueta = '', dur = 1400 } = {}) {
  const malas = new Set(Array.from({ length: x }, (_, i) => Math.floor((i + .5) * n / x))), cel = Array.from({ length: n }, () => h('i'));
  const el = h('div', { class: 'y-piezas', role: 'img', 'aria-label': `${etiqueta} ${x} de ${n} con burbuja`.trim(), style: { '--col': col } }, cel);
  const poner = i => { cel[i].dataset.v = malas.has(i) ? 'mal' : 'ok'; };
  return { el, completo() { cel.forEach((_, i) => poner(i)); }, llenar: (alPaso) => new Promise(ok => { if (quieto()) { cel.forEach((_, i) => poner(i)); alPaso?.(n, x); return ok(); } let i = 0, m = 0; const t0 = performance.now(), sigue = t => { const q = Math.min(n, Math.ceil((t - t0) / dur * n)); while (i < q) { poner(i); if (malas.has(i)) m++; i++; } alPaso?.(i, m); if (i < n && (el.isConnected || i < 2)) requestAnimationFrame(sigue); else ok(); }; requestAnimationFrame(sigue); }) };
}
/** Campo con etiqueta que se guarda al salir */
export function campo({ id, etiqueta, valor = '', tipo = 'text', unidad, ayuda, filas, al, ...o }) {
  const e = filas ? h('textarea', { id, class: 'k-campo', rows: filas, placeholder: ayuda, maxlength: 400 }) : h('input', { id, class: 'k-campo', type: tipo, placeholder: ayuda, autocomplete: 'off', ...o }); e.value = valor;
  e.addEventListener('change', () => al?.(e.value));
  return { el: h('label', { class: 'y-campo', for: id }, h('span', { text: etiqueta }), h('span', { class: 'y-campo__fila' }, e, unidad && h('small', { text: unidad }))), e };
}
