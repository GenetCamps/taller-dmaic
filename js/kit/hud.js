/* Taller DMAIC · kit de interfaz (HUD)
   La capa que flota sobre las plantas 3D de Yellow, Green y Black.
   Uso:  import { crearHud } from './kit/hud.js';  const hud = crearHud(mundo, { nivel: 'yellow' });
   Del motor solo usa mundo.proyectar, mundo.alCuadro y mundo.lienzo (contrato «Motor ↔ HUD»). No importa nada del motor.
   Estilos en css/kit.css (después de css/tokens.css). Referencia completa en js/kit/LEEME_hud.md.
   Este archivo no lleva cifras ni textos de los casos: todo llega por parámetros. */

const NS = 'http://www.w3.org/2000/svg';

/* ───────────────────────── Utilidades ───────────────────────── */

/** Crea un elemento. a: { class, text, html, style:{}, data:{}, onclick, ...atributos }. Los hijos pueden ser nodos, textos o arreglos. */
export function h(tag, a, ...hijos) {
  const el = document.createElement(tag);
  if (a) for (const k in a) {
    const v = a[k];
    if (v == null) continue;
    if (k.startsWith('aria-')) { el.setAttribute(k, String(v)); continue; }
    if (v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') { for (const p in v) if (v[p] != null) p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p]); }
    else if (k === 'data') { for (const d in v) if (v[d] != null && v[d] !== false) el.dataset[d] = v[d] === true ? '' : v[d]; }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of hijos.flat(Infinity)) if (c != null && c !== false && c !== '') el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
function s(tag, a) { const el = document.createElementNS(NS, tag); if (a) for (const k in a) if (a[k] != null) el.setAttribute(k, a[k]); return el; }

/* Iconos de trazo (24×24). Sin emojis. */
const ICO = {
  cerrar: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alerta: 'M12 5.5v8.5M12 18v.4',
  devuelto: 'M9.5 6L5 10.5 9.5 15M5 10.5h9.5a4.5 4.5 0 010 9H11',
  pausa: 'M8.5 5v14M15.5 5v14',
  seguir: 'M8 5.5l10.5 6.5L8 18.5z',
  salir: 'M13 4h6v16h-6M10 8l-4 4 4 4M6 12h9',
  expediente: 'M8 4h11v13H8zM5 8v12h11',
  sello: 'M10 3h4v6l2.5 4h-9L10 9zM5 13h14v4H5zM5 21h14',
  carpeta: 'M4 4h13l3 3v13H4zM8 4v16M11.5 9h5.500M11.500 13h5.500',
  libreta: 'M6 3h12v18H6zM9.5 3v18M12.5 8h3M12.5 12h3',
  reloj: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2',
  gasto: 'M12 3a9 9 0 100 18 9 9 0 000-18zM14.6 9.4c-.5-.9-1.5-1.4-2.6-1.4-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2 2.6.9 2.6 2.1-1.1 2-2.6 2c-1.2 0-2.2-.6-2.7-1.5M12 6.2v11.6',
  dias: 'M4 6h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4',
  confianza: 'M12 3l7.5 3v5c0 4.6-3.1 8.2-7.5 10-4.4-1.8-7.5-5.4-7.5-10V6zM8.8 12l2.3 2.3 4.2-4.4',
  riesgo: 'M5 12a7 7 0 0112-4.9L19.5 9.5M19.5 5v4.5H15M19 12a7 7 0 01-12 4.9L4.5 14.5M4.5 19v-4.5H9',
  abierta: 'M9 6l-5.5 6L9 18M15 6l5.5 6L15 18',
  cerrada: 'M3.5 6L9 12l-5.5 6M20.5 6L15 12l5.5 6',
  culpa: 'M16.5 9.2a2.6 2.6 0 100-5.2 2.6 2.6 0 000 5.2zM11.5 20c0-3.3 2.2-5.6 5-5.6s5 2.3 5 5.6M2.5 11.5h6M6 8.5l3 3-3 3',
  evidencia: 'M7 3h7l4 4v14H7zM14 3v4h4M9.8 14.2l2 2 3.4-4',
  enviar: 'M5 12h13M12.5 6l6 6-6 6',
  candado: 'M7.5 11V8a4.5 4.5 0 019 0v3M5.5 11h13v9.5h-13z',
  persona: 'M12 11.5a4 4 0 100-8 4 4 0 000 8zM4.5 21c0-4.2 3.2-7 7.5-7s7.5 2.8 7.5 7',
  gente: 'M8.5 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.5 2.4-6 5.5-6s5.5 2.5 5.5 6M16.5 11a2.6 2.6 0 100-5.2M16.5 14.2c2.7.3 4.5 2.6 4.5 5.8',
  saltar: 'M5 5.5l9 6.5-9 6.5zM18 5.5v13',
  sonido: 'M4 10v4h3.5l5 4V6l-5 4zM16 9.5a4 4 0 010 5M18.5 7a7.5 7.5 0 010 10',
  voz: 'M4 5h16v11h-9l-4 4v-4H4zM8.5 9.5h7M8.5 12.5h4.5',
  movimiento: 'M3.5 12c2.8-6.5 5.7 6.5 8.5 0s5.700 6.5 8.500 0',
  lupa: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM15.3 15.3L20 20',
  ubicacion: 'M12 21s-6.5-5.800-6.500-10.700a6.500 6.500 0 0113 0C18.500 15.200 12 21 12 21zM12 8a2.300 2.300 0 100 4.600A2.300 2.300 0 0012 8z',
  herramientas: 'M4 4h16v16H4zM8 4v5.5M16 4v5.5M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01M16 17.5h.01',
  hecho: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12.300l2.700 2.700L16 9.500',
  opinion: 'M5 17.500v-4.500c0-3 1.500-5 4-6M13.500 17.500v-4.500c0-3 1.500-5 4-6M5 13h3.500v4.500H5zM13.500 13H17v4.500h-3.500z',
  atras: 'M11 6l-6 6 6 6M5 12h14',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.300v.400',
  vacio: 'M4 8l8-4.500L20 8v8l-8 4.500L4 16zM4 8l8 4.500L20 8M12 12.500v8',
  error: 'M12 3.500L21.500 20h-19zM12 10v5M12 17.800v.400',
  teclado: 'M3 6.500h18v11H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  mas: 'M12 5v14M5 12h14',
  punto: 'M12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z',
  reiniciar: 'M4.500 12a7.500 7.500 0 107.500-7.500H7.500M10.500 1.500l-3 3 3 3',
  instrumento: 'M4 14a8 8 0 0116 0M12 14l4-5M4 18h16',
};
/** Devuelve un icono SVG del kit por nombre. */
export function ico(nombre, clase) {
  const el = s('svg', { class: 'k-ico' + (clase ? ' ' + clase : ''), viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
  el.append(s('path', { d: ICO[nombre] || ICO.punto }));
  return el;
}
export const ICONOS = Object.keys(ICO);

const T = { rapido: 120, medio: 240, lento: 480, cine: 900 };
function leerTiempos() {
  const cs = getComputedStyle(document.documentElement);
  for (const k in T) { const v = cs.getPropertyValue('--' + k).trim(); if (v) T[k] = v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000; }
}
/** true cuando hay que evitar el movimiento (sistema o interruptor «Reducir movimiento»). */
export function quieto() { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('k-quieto'); }
const espera = (ms) => new Promise((r) => setTimeout(r, quieto() ? Math.min(ms, 30) : ms));
const acota = (v, a, b) => Math.min(b, Math.max(a, v));
const nf = (v) => (Math.round(v * 10) / 10).toLocaleString('es-MX');
const sg = (d) => (d > 0 ? '+' : '−');

function entrar(el) { el.dataset.k = 'entra'; void el.offsetWidth; el.dataset.k = 'dentro'; return el; }
function salir(el, dur) {
  return new Promise((res) => {
    if (!el || !el.isConnected) return res();
    el.dataset.k = 'sale';
    setTimeout(() => { el.remove(); res(); }, quieto() ? 0 : (dur ?? T.medio + 40));
  });
}
/* Vuelve a disparar una animación CSS ligada a un atributo data-. */
function chispa(el, attr, dur = 900) {
  if (!el) return;
  delete el.dataset[attr]; void el.offsetWidth; el.dataset[attr] = '';
  clearTimeout(el['_k' + attr]); el['_k' + attr] = setTimeout(() => { delete el.dataset[attr]; }, dur);
}
function poner(el, k, v) { if (v) { if (!(k in el.dataset)) el.dataset[k] = ''; } else if (k in el.dataset) delete el.dataset[k]; }
/* Cuenta de un número a otro dentro de un elemento. */
function contar(el, de, a, fmt = nf, dur = T.cine) {
  cancelAnimationFrame(el._kc);
  if (quieto() || de === a) { el.textContent = fmt(a); return; }
  const t0 = performance.now(), ent = Number.isInteger(de) && Number.isInteger(a);
  const paso = (t) => {
    const p = acota((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3), v = de + (a - de) * e;
    el.textContent = fmt(ent ? Math.round(v) : v);
    if (p < 1) el._kc = requestAnimationFrame(paso);
  };
  el._kc = requestAnimationFrame(paso);
}
/* Hace volar una copia de «origen» hasta «destino» (ficha de voto, costo, tarjeta ganada). */
function volar(origen, destino, capa, { dur = 720, fin = 0.35, arco = 70 } = {}) {
  return new Promise((res) => {
    if (quieto() || !origen || !destino || !origen.isConnected || !destino.isConnected) return res();
    const a = origen.getBoundingClientRect(), b = destino.getBoundingClientRect();
    if (!a.width || !b.width) return res();
    const c = origen.cloneNode(true);
    Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: '0', pointerEvents: 'none', transformOrigin: '50% 50%', transition: 'none', animation: 'none' });
    delete c.dataset.k;
    if (origen.tagName === 'svg') { const A = [origen, ...origen.querySelectorAll('*')], B = [c, ...c.querySelectorAll('*')]; A.forEach((n, i) => { const e = getComputedStyle(n); for (const p of ['fill', 'stroke', 'strokeWidth', 'strokeLinecap', 'strokeLinejoin']) B[i].style[p] = e[p]; if (i) B[i].style.opacity = e.opacity; }); }
    (capa || document.body).append(c);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const an = c.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - arco}px) scale(${(1 + fin) / 2})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${fin})`, opacity: 0.25 },
    ], { duration: dur, easing: 'cubic-bezier(.45,0,.25,1)' });
    an.onfinish = an.oncancel = () => { c.remove(); res(); };
  });
}

/* Pila de capas abiertas: Esc cierra la de arriba y Tab no se sale de ella. */
const pila = [];
let teclasListas = false;
const FOCO = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
function enfocables(el) { return [...el.querySelectorAll(FOCO)].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'); }
function instalarTeclas() {
  if (teclasListas) return; teclasListas = true;
  document.addEventListener('keydown', (e) => {
    const c = pila[pila.length - 1]; if (!c) return;
    if (e.key === 'Escape') { if (c.alEsc) { e.preventDefault(); e.stopPropagation(); c.alEsc(); } return; }
    if (c.alTecla && c.alTecla(e) === true) { e.preventDefault(); return; }
    if (e.key === 'Tab' && c.trampa) {
      const f = enfocables(c.el); if (!f.length) { e.preventDefault(); return; }
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
}
/* Registra una capa. Devuelve la función que la cierra y regresa el foco a donde estaba. */
function abrirCapa(el, { alEsc, alTecla, trampa = true, foco } = {}) {
  const c = { el, alEsc, alTecla, trampa, previa: document.activeElement };
  pila.push(c);
  requestAnimationFrame(() => { const f = (typeof foco === 'function' ? foco() : foco) || enfocables(el)[0]; if (f && f.isConnected) f.focus({ preventScroll: true }); });
  return () => {
    const i = pila.indexOf(c); if (i < 0) return; pila.splice(i, 1);
    if (c.previa && c.previa.isConnected && c.previa !== document.body) c.previa.focus({ preventScroll: true });
  };
}
/* Flechas para moverse dentro de un grupo de botones (opciones, menú, rejilla). */
function flechas(cont, sel, { cols = 0 } = {}) {
  cont.addEventListener('keydown', (e) => {
    const k = e.key; if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(k)) return;
    if (e.target.matches('input[type="text"], textarea')) return;
    const f = [...cont.querySelectorAll(sel)].filter((x) => !x.disabled && x.getClientRects().length); if (!f.length) return;
    let i = f.indexOf(document.activeElement); if (i < 0) i = 0;
    const paso = (typeof cols === 'function' ? cols() : cols) || 1;
    if (k === 'ArrowRight') i += 1; else if (k === 'ArrowLeft') i -= 1; else if (k === 'ArrowDown') i += paso; else if (k === 'ArrowUp') i -= paso; else if (k === 'Home') i = 0; else i = f.length - 1;
    e.preventDefault(); f[(i + f.length) % f.length].focus();
  });
}

/**
 * Quita «A · B», las rayas largas y las MAYÚSCULAS sostenidas de un texto de datos, para cumplir la redacción del contrato.
 * corto: true para títulos y renglones de origen (une con coma en vez de punto).
 */
export function pulir(t, { corto = false } = {}) {
  if (t == null) return '';
  const SIGLAS = /^(DMAIC|ANOVA|SMART|SIPOC|GEMBA)$/;
  let r = String(t)
    .replace(/\s+·\s+/g, corto ? ', ' : '. ')
    .replace(/\s+[—–]\s+/g, corto ? ', ' : ': ')
    .replace(/(^|[^\p{L}\p{N}])(\p{Lu}{5,}|NO|SÍ)(?=$|[^\p{L}\p{N}-])/gu, (m, a, w) => (SIGLAS.test(w) ? m : a + w.toLowerCase()));
  r = r.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
  return r;
}

/* ───────────────────────── Catálogos ───────────────────────── */

/** Los siete sellos (ids fijos del contrato) con su nombre en pantalla. */
export const SELLOS = [
  { id: 'llamada', nombre: 'Llamada' }, { id: 'junta', nombre: 'Junta' }, { id: 'gemba', nombre: 'Gemba' }, { id: 'dm', nombre: 'Medir' },
  { id: 'analyze', nombre: 'Causa' }, { id: 'ic', nombre: 'Mejora' }, { id: 'cierre', nombre: 'Cierre' },
];
const ESTADO_SELLO = { pendiente: 'pendiente', curso: 'en curso', pidio: 'pidió sello', sellado: 'sellado', devuelto: 'devuelto con nota' };
const ICO_SELLO = { pidio: 'alerta', sellado: 'check', devuelto: 'devuelto' };

/** Recursos de una decisión. Las claves «dinero» y «conf» de los datos viejos se aceptan como «gasto» y «confianza». */
export const RECURSOS = {
  gasto: { nombre: 'Gasto', icono: 'gasto', sube: 'mal', max: 100, val: (v) => '$' + nf(v) + ' mil', delta: (d) => sg(d) + '$' + nf(Math.abs(d)) + ' mil' },
  dias: { nombre: 'Días', icono: 'dias', sube: 'mal', max: 60, val: (v) => nf(v), delta: (d) => sg(d) + nf(Math.abs(d)) + (Math.abs(d) === 1 ? ' día' : ' días') },
  confianza: { nombre: 'Confianza del cliente', icono: 'confianza', sube: 'bien', tono: 'bien', max: 100, val: (v) => nf(v), delta: (d) => sg(d) + nf(Math.abs(d)) + ' de confianza' },
  riesgo: { nombre: 'Riesgo de que regrese', icono: 'riesgo', sube: 'mal', tono: 'mal', max: 100, val: (v) => nf(v), delta: (d) => sg(d) + nf(Math.abs(d)) + ' de riesgo' },
};
const ALIAS = { dinero: 'gasto', conf: 'confianza' };
const idRecurso = (k) => ALIAS[k] || k;

/** Tipos de pregunta de la entrevista. */
export const TIPOS_PREGUNTA = {
  abierta: { nombre: 'Abierta', icono: 'abierta' },
  cerrada: { nombre: 'Cerrada', icono: 'cerrada' },
  culpa: { nombre: 'Busca culpable', icono: 'culpa' },
  evidencia: { nombre: 'Pide evidencia', icono: 'evidencia' },
};
/** Clasificador ligero de preguntas (el caso puede pasar el suyo, por ejemplo con DM_MOTOR.analizar). */
export function clasificarPregunta(texto) {
  const n = ' ' + String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"«»]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  if (n.trim().length < 3) return null;
  if (/ (culpa|culpable|quien fue|quien lo hizo|quien lamino|quien la hizo|fue el|fue la|fuiste|por que no te fijas|no se fijan|descuid|tu error|su error|flojo|no sabe) /.test(n) || / quien (lamino|hizo|aplico|inspecciono|dejo|se equivoco) /.test(n)) return 'culpa';
  if (/ (ensename|enseneme|me ensenas|me ensena|muestrame|muestreme|me muestras|puedo ver|podemos ver|dejame ver|tienes el registro|tiene el registro|hay registro|donde esta escrito|donde dice|como lo sabes|como lo sabe|como sabes|con que lo mides|con que lo miden|que dato|tienes datos|tiene datos|bitacora|hoja de|evidencia) /.test(n)) return 'evidencia';
  if (/ (es cierto que|verdad que|no es cierto|si o no|a poco) /.test(n)) return 'cerrada';
  if (/ (que|como|cuando|donde|cuanto|cuanta|cuantos|cuantas|cual|cuales|por que|para que|platicame|cuentame|describeme|quien|quienes) /.test(n)) return 'abierta';
  return 'cerrada';
}

/* Herramientas del tablero de sombras (fotograma 09). Dibujos de trazo en 64×64. */
const D_HERR = {
  hechos: 'M26 10a16 16 0 100 32 16 16 0 000-32zM38 38l16 16',
  pareto: 'M11 54V10h10v44M27 54V24h10v30M43 54V38h10v16',
  ishikawa: 'M6 32h46M44 22l10 10-10 10M16 14l9 18M16 50l9-18M31 14l9 18M31 50l9-18',
  kappa: 'M23 16a16 16 0 100 32 16 16 0 000-32zM41 16a16 16 0 100 32 16 16 0 000-32z',
  fisher: 'M10 10h44v44H10zM32 10v44M10 32h44',
  pugh: 'M32 8v46M20 54h24M10 18h44M10 18L4 34h12zM54 18l-6 16h12z',
  rr: 'M6 10h52v10H6zM18 20v26l8 8V20M38 20v34l8-8V20',
  cpk: 'M10 8v48M54 8v48M12 52c11 0 10-38 20-38s9 38 20 38',
  imr: 'M8 12h48M8 52h48M8 38l10-12 9 12 10-16 9 12 10-8',
  regresion: 'M10 8v46h46M22 42h.01M30 36h.01M38 28h.01M46 22h.01M16 48l36-32',
  doe: 'M8 22L22 8h34v34L42 56H8zM8 22h34v34M42 22L56 8',
  fmea: 'M32 8l26 46H6zM32 24v14M32 46v.5',
  perdidas: 'M8 8h48v48H8zM20 20h.01M32 20h.01M44 20h.01M20 32h.01M32 32h.01M44 32h.01M20 44h.01M32 44h.01M44 44h.01',
  variacion: 'M32 6v14M12 34V20h40v14M32 20v14M6 34h12v14H6zM26 34h12v14H26zM46 34h12v14H46z',
  fraccionado: 'M12 14h40L32 54zM12 14h.01M52 14h.01M32 54h.01',
  respuestas: 'M32 12a20 20 0 100 40 20 20 0 000-40zM32 24a8 8 0 100 16 8 8 0 000-16zM32 4v10M32 50v10M4 32h10M50 32h10',
  qfod: 'M32 6l26 19-10 31H16L6 25zM32 22l11 8-4 13H25l-4-13z',
  bc: 'M10 16c0-5 10-9 22-9s22 4 22 9-10 9-22 9-22-4-22-9zM10 16v32c0 5 10 9 22 9s22-4 22-9V16M10 32c0 5 10 9 22 9s22-4 22-9',
};
/** Herramientas por nivel para el tablero de sombras. */
export const HERRAMIENTAS = {
  yellow: [
    { id: 'hechos', nombre: 'Hechos u opiniones' }, { id: 'pareto', nombre: 'Pareto de 3 niveles' }, { id: 'ishikawa', nombre: 'Ishikawa y 5 porqués' },
    { id: 'kappa', nombre: 'Kappa' }, { id: 'fisher', nombre: 'Fisher' }, { id: 'pugh', nombre: 'Pugh' },
  ],
  green: [
    { id: 'rr', nombre: 'R&R' }, { id: 'cpk', nombre: 'Cp y Cpk' }, { id: 'imr', nombre: 'Carta I-MR' },
    { id: 'regresion', nombre: 'Regresión' }, { id: 'doe', nombre: 'DOE completo' }, { id: 'fmea', nombre: 'FMEA' },
  ],
  black: [
    { id: 'perdidas', nombre: 'Matriz de pérdidas' }, { id: 'variacion', nombre: 'Componentes de variación' }, { id: 'fraccionado', nombre: 'DOE fraccionado' },
    { id: 'respuestas', nombre: 'Varias respuestas' }, { id: 'qfod', nombre: '5QF0D' }, { id: 'bc', nombre: 'B/C duro y virtual' },
  ],
};
const NOMBRE_NIVEL = { yellow: 'Yellow', green: 'Green', black: 'Black' };
function dibujoHerr(id) {
  const g = s('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' });
  g.append(s('path', { class: 'k-herr__f', d: D_HERR[id] || D_HERR.hechos }), s('path', { class: 'k-herr__c', d: D_HERR[id] || D_HERR.hechos }));
  return g;
}

/* ───────────────────────── Controles sueltos ───────────────────────── */

/** Botón. o: { texto, icono, tipo: 'prim'|'ok'|'luz'|'plano', tam: 'grande'|'chico', al, tecla, titulo, cuenta, href } */
export function boton(o = {}) {
  const cls = ['k-btn', o.tipo && 'k-btn--' + o.tipo, o.tam && 'k-btn--' + o.tam, !o.texto && 'k-btn--icono'].filter(Boolean).join(' ');
  const el = h(o.href ? 'a' : 'button', { class: cls, type: o.href ? null : 'button', href: o.href, title: o.titulo, 'aria-label': !o.texto ? o.titulo : null, disabled: o.inactivo },
    o.icono && ico(o.icono), o.texto && h('span', { class: 'k-btn__txt', text: o.texto }), o.cuenta != null && h('span', { class: 'k-btn__cuenta', text: o.cuenta }), o.tecla && h('kbd', { text: o.tecla }));
  if (o.al) el.addEventListener('click', (e) => o.al(e, el));
  return el;
}

/** Segmentos (uno de varios). o: { etiqueta, opciones: [{ id, texto, sub }], valor, al(id) }. Devuelve { el, valor(), poner(id) } */
export function segmentos(o) {
  const pulgar = h('span', { class: 'k-seg__pulgar' });
  const el = h('div', { class: 'k-seg', role: 'radiogroup', 'aria-label': o.etiqueta }, pulgar);
  let valor = o.valor ?? o.opciones[0]?.id;
  const bs = o.opciones.map((op) => {
    const b = h('button', { type: 'button', role: 'radio', data: { id: op.id }, onclick: () => poner(op.id, true) }, op.texto, op.sub && h('small', { text: op.sub }));
    el.append(b); return b;
  });
  function pinta() {
    for (const b of bs) { const on = b.dataset.id === String(valor); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on && b.offsetWidth) { pulgar.style.width = b.offsetWidth + 'px'; pulgar.style.transform = `translateX(${b.offsetLeft}px)`; } }
  }
  function poner(id, avisar) { valor = id; pinta(); if (avisar) o.al?.(id); }
  el.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const i = bs.findIndex((b) => b.dataset.id === String(valor)), n = bs[(i + d + bs.length) % bs.length]; poner(n.dataset.id, true); n.focus();
  });
  pinta(); requestAnimationFrame(pinta); if (document.fonts?.ready) document.fonts.ready.then(pinta);
  new ResizeObserver(pinta).observe(el);
  return { el, valor: () => valor, poner: (id) => poner(id, false) };
}

/** Deslizador grande para ajustes de máquina. o: { etiqueta, min, max, paso, valor, unidad, decimales, marcas: [n|{ v, texto }], zona: { de, a }, al(v), alSoltar(v) } */
export function deslizador(o) {
  const min = o.min ?? 0, max = o.max ?? 100, dec = o.decimales ?? (String(o.paso ?? 1).split('.')[1]?.length || 0);
  const fmt = (v) => Number(v).toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const num = h('b', { class: 'cifra' }), entrada = h('input', { type: 'range', min, max, step: o.paso ?? 1, value: o.valor ?? min, 'aria-label': o.etiqueta + (o.unidad ? ', en ' + o.unidad : '') });
  const zona = o.zona && h('span', { class: 'k-des__zona', style: { left: ((o.zona.de - min) / (max - min)) * 100 + '%', width: ((o.zona.a - o.zona.de) / (max - min)) * 100 + '%' } });
  const marcas = o.marcas && h('div', { class: 'k-des__marcas', 'aria-hidden': 'true' }, o.marcas.map((m) => { const v = typeof m === 'object' ? m.v : m; return h('span', { style: { left: ((v - min) / (max - min)) * 100 + '%' }, text: typeof m === 'object' ? m.texto ?? fmt(v) : fmt(v) }); }));
  const el = h('div', { class: 'k-des' },
    h('span', { class: 'k-des__nom', text: o.etiqueta }), h('span', { class: 'k-des__val' }, num, o.unidad && h('small', { text: o.unidad })),
    h('div', { class: 'k-des__riel' }, h('div', { class: 'k-des__pista' }, zona, h('span', { class: 'k-des__lleno' })), h('span', { class: 'k-des__pulgar' }), entrada), marcas);
  function pinta() {
    const v = Number(entrada.value); num.textContent = fmt(v); el.style.setProperty('--p', (v - min) / (max - min || 1));
    entrada.setAttribute('aria-valuetext', fmt(v) + (o.unidad ? ' ' + o.unidad : ''));
    if (o.zona) el.dataset.enZona = v >= o.zona.de && v <= o.zona.a ? 'si' : 'no';
  }
  entrada.addEventListener('input', () => { pinta(); o.al?.(Number(entrada.value)); });
  entrada.addEventListener('change', () => o.alSoltar?.(Number(entrada.value)));
  pinta();
  return { el, entrada, valor: () => Number(entrada.value), poner: (v) => { entrada.value = v; pinta(); } };
}

/** Perilla. o: { etiqueta, min, max, paso, valor, unidad, decimales, al(v), alSoltar(v) }. Flechas, Inicio, Fin y arrastre. */
export function perilla(o) {
  const min = o.min ?? 0, max = o.max ?? 100, paso = o.paso ?? 1, dec = o.decimales ?? (String(paso).split('.')[1]?.length || 0);
  const fmt = (v) => Number(v).toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  let valor = acota(o.valor ?? min, min, max);
  const R = 46, ARCO = 270, LARGO = 2 * Math.PI * R * (ARCO / 360), TOTAL = 2 * Math.PI * R;
  const g = s('svg', { viewBox: '0 0 104 104', 'aria-hidden': 'true' });
  const base = s('circle', { class: 'k-per__arco', cx: 52, cy: 52, r: R, 'stroke-dasharray': `${LARGO} ${TOTAL}`, transform: 'rotate(135 52 52)' });
  const arco = s('circle', { class: 'k-per__arco k-per__arco--v', cx: 52, cy: 52, r: R, 'stroke-dasharray': `${LARGO} ${TOTAL}`, transform: 'rotate(135 52 52)' });
  const giro = s('g', { class: 'k-per__giro' });
  giro.append(s('circle', { class: 'k-per__cuerpo', cx: 52, cy: 52, r: 33 }), s('line', { class: 'k-per__aguja', x1: 52, y1: 30, x2: 52, y2: 44 }));
  g.append(base, arco, giro);
  const num = h('b'), dial = h('div', { class: 'k-per__dial', role: 'slider', tabindex: 0, 'aria-label': o.etiqueta, 'aria-valuemin': min, 'aria-valuemax': max }, g);
  const el = h('div', { class: 'k-per' }, dial, h('span', { class: 'k-per__val cifra' }, num, o.unidad && h('small', { text: o.unidad })), h('span', { class: 'k-per__nom', text: o.etiqueta }));
  function pinta() {
    const p = (valor - min) / (max - min || 1);
    arco.setAttribute('stroke-dashoffset', LARGO * (1 - p)); giro.style.transform = `rotate(${-135 + p * ARCO}deg)`;
    num.textContent = fmt(valor); dial.setAttribute('aria-valuenow', valor); dial.setAttribute('aria-valuetext', fmt(valor) + (o.unidad ? ' ' + o.unidad : ''));
  }
  function poner(v, avisar) { v = acota(Math.round(v / paso) * paso, min, max); v = Number(v.toFixed(6)); if (v === valor) return; valor = v; pinta(); if (avisar) o.al?.(valor); }
  dial.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (d) { e.preventDefault(); poner(valor + d * paso, true); o.alSoltar?.(valor); }
    else if (e.key === 'Home') { e.preventDefault(); poner(min, true); o.alSoltar?.(valor); } else if (e.key === 'End') { e.preventDefault(); poner(max, true); o.alSoltar?.(valor); }
  });
  dial.addEventListener('pointerdown', (e) => {
    dial.setPointerCapture(e.pointerId); dial.focus();
    const mueve = (ev) => {
      const r = dial.getBoundingClientRect(); let ang = Math.atan2(ev.clientY - (r.top + r.height / 2), ev.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
      ang = (ang - 135 + 360) % 360; if (ang > ARCO) ang = ang > ARCO + (360 - ARCO) / 2 ? 0 : ARCO;
      poner(min + (ang / ARCO) * (max - min), true);
    };
    const suelta = () => { dial.removeEventListener('pointermove', mueve); dial.removeEventListener('pointerup', suelta); dial.removeEventListener('pointercancel', suelta); o.alSoltar?.(valor); };
    dial.addEventListener('pointermove', mueve); dial.addEventListener('pointerup', suelta); dial.addEventListener('pointercancel', suelta); mueve(e);
  });
  dial.addEventListener('wheel', (e) => { e.preventDefault(); poner(valor + (e.deltaY < 0 ? paso : -paso), true); }, { passive: false });
  pinta();
  return { el, valor: () => valor, poner: (v) => poner(v, false) };
}

/** Interruptor. o: { etiqueta, sub, valor, al(bool) } */
export function interruptor(o) {
  let valor = !!o.valor;
  const el = h('button', { class: 'k-int', type: 'button', role: 'switch', 'aria-checked': valor },
    h('span', { class: 'k-int__riel' }), h('span', { class: 'k-int__txt' }, o.etiqueta, o.sub && h('small', { text: o.sub })));
  el.addEventListener('click', () => { valor = !valor; el.setAttribute('aria-checked', valor); o.al?.(valor); });
  return { el, valor: () => valor, poner: (v) => { valor = !!v; el.setAttribute('aria-checked', valor); } };
}

/** Pasos. o: { pasos: [texto|{ id, texto }], actual: índice, etiqueta }. Devuelve { el, ir(i), actual() } */
export function pasos(o) {
  let actual = o.actual ?? 0;
  const lis = o.pasos.map((p) => h('li', { text: typeof p === 'string' ? p : p.texto }));
  const el = h('ol', { class: 'k-pasos', 'aria-label': o.etiqueta || 'Pasos' }, lis);
  function pinta() { lis.forEach((li, i) => { li.dataset.estado = i < actual ? 'hecho' : i === actual ? 'actual' : 'pendiente'; if (i === actual) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); }
  pinta();
  return { el, ir: (i) => { actual = acota(i, 0, lis.length); pinta(); }, actual: () => actual };
}

/** Tira de sellos suelta (para páginas de papel). estados: { id: 'sellado'|{ estado, explica } }. grande: con nombres. */
export function tiraSellos(estados = {}, { grande = false } = {}) {
  const el = h('ol', { class: 'k-sellos' + (grande ? ' k-sellos--g' : '') });
  for (const S of SELLOS) {
    const e = normalizaSello(estados[S.id]);
    const li = h('li', { class: 'k-sellos__i', data: { estado: e.estado, id: S.id }, title: grande ? null : S.nombre + ': ' + ESTADO_SELLO[e.estado] },
      h('span', { class: 'k-sello' }, ICO_SELLO[e.estado] && ico(ICO_SELLO[e.estado])), h('b', { text: S.nombre }), h('small', { text: e.explica || '' }),
      h('span', { class: 'k-sr', text: S.nombre + ': ' + ESTADO_SELLO[e.estado] + (e.explica ? ', lo explica ' + e.explica : '') }));
    el.append(li);
  }
  return el;
}
function normalizaSello(v) {
  if (v == null) return { estado: 'pendiente' };
  const o = typeof v === 'object' ? { ...v } : { estado: v };
  const e = String(o.estado ?? o.est ?? (o.sellado ? 'sellado' : '')).toLowerCase();
  o.estado = /sell|ok|true|hecho/.test(e) ? 'sellado' : /pid|ped|solic|esper/.test(e) ? 'pidio' : /dev|regres|nota/.test(e) ? 'devuelto' : /curso|actual|abiert/.test(e) ? 'curso' : 'pendiente';
  /* el registro guarda en «explica» el id de la persona y en «explicaNombre» su nombre; la respuesta del facilitador viene en «resp» */
  o.explicaId = o.explicaNombre != null ? o.explica : null;
  o.explica = o.explicaNombre ?? o.explica ?? o.quien ?? o.explico ?? '';
  o.nota = o.nota ?? o.resp?.nota ?? '';
  o.por = o.por ?? o.resp?.por ?? '';
  if (!o.hora && o.resp?.t) { try { o.hora = new Date(o.resp.t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }); } catch (e) { o.hora = ''; } }
  return o;
}

/** Tarjeta de evidencia con la anatomía fija del contrato. d: { codigo, titulo, origen, texto, caja, n, total, falta } · tam: 'carta'|'mini' */
export function tarjetaEvidencia(d, { tam = 'carta', crudo = false } = {}) {
  const lim = crudo ? (x) => x || '' : (x) => pulir(x), limC = crudo ? lim : (x) => pulir(x, { corto: true });
  const cuerpo = h('div', { class: 'k-ev__txt' });
  if (!d.falta) {
    const partes = String(d.texto || '').split(/\s+·\s+/);
    if (!crudo && partes.length >= 3) {
      /* una lista de datos: un dato por renglón */
      const m = partes[partes.length - 1].match(/^(.*?[\d%)])\.\s+(\p{Lu}.*)$/su); let cola = null;
      if (m) { partes[partes.length - 1] = m[1]; cola = m[2]; }
      cuerpo.append(h('ul', null, partes.map((p) => h('li', { text: lim(p).replace(/\.$/, '') }))));
      if (cola) cuerpo.append(h('p', { text: lim(cola) }));
    } else {
      for (const p of lim(d.texto).split(/\n+|(?<=[.!?»”])\s+(?=[«“"])/)) if (p.trim()) cuerpo.append(h('p', { text: p.trim() }));
    }
  }
  const el = h('article', { class: 'k-ev', data: { tam, falta: d.falta, codigo: d.codigo } },
    h('header', { class: 'k-ev__franja' }, h('b', { text: d.codigo })),
    h('div', { class: 'k-ev__cuerpo' }, h('h3', { class: 'k-ev__tit', text: d.falta ? 'Falta' : limC(d.titulo) }), !d.falta && d.origen && h('p', { class: 'k-ev__origen', text: limC(d.origen) }), cuerpo),
    h('footer', { class: 'k-ev__pie', text: d.pie || (d.n ? `Caja ${d.caja || ''}, tarjeta ${d.n} de ${d.total}`.replace('  ', ' ') : '') }));
  return el;
}

/* ───────────────────────── El HUD ───────────────────────── */

/**
 * Crea la interfaz sobre la escena.
 * mundo: lo que entrega el motor (se usan proyectar, alCuadro y lienzo). Puede ser null en páginas sin 3D.
 * op: { nivel: 'yellow'|'green'|'black', raiz: nodo, pagina: false para no tocar <html> }
 */
export function crearHud(mundo, op = {}) {
  instalarTeclas(); leerTiempos();
  document.documentElement.classList.add('k-con-hud');
  if (op.pagina !== false) document.documentElement.classList.add('k-pagina');
  const raiz = h('div', { class: 'k-hud', data: { nivel: op.nivel || 'yellow' } });
  const capa = {};
  for (const n of ['anclas', 'hud', 'panel', 'modal', 'cine', 'aviso']) raiz.append((capa[n] = h('div', { class: 'k-capa k-capa--' + n })));
  (op.raiz || document.body).append(raiz);
  const vozSR = h('p', { class: 'k-sr', 'aria-live': 'polite' }); capa.aviso.append(vozSR);
  /** Lo anuncia a quien usa lector de pantalla. */
  function decir(t) { vozSR.textContent = ''; setTimeout(() => { vozSR.textContent = t; }, 40); }
  function reg(tipo, datos) { try { window.DM_REG?.evento?.(tipo, datos); } catch (e) { /* el registro es opcional */ } }
  const nivel = () => raiz.dataset.nivel;

  /* ── Zonas: los paneles viven en los bordes, el centro queda para la escena ── */
  const Z = {};
  const zonas = h('div', { class: 'k-zonas' });
  for (const lado of ['izq', 'centro', 'der']) {
    const c = h('div', { class: 'k-col k-col--' + lado });
    for (const v of ['arriba', 'abajo']) c.append((Z[lado + '-' + v] = h('div', { class: `k-zona k-zona--${lado} k-zona--${lado}-${v}` })));
    zonas.append(c);
  }
  capa.hud.append(zonas);
  const ATAJO_ZONA = { izq: 'izq-arriba', der: 'der-arriba', arriba: 'centro-arriba', abajo: 'centro-abajo', centro: 'centro-abajo' };
  const zona = (n) => Z[n] || Z[ATAJO_ZONA[n]] || Z['der-arriba'];

  /* ── Anclas: puntos, etiquetas y nodos que siguen a un lugar de la escena ── */
  const guias = s('svg', { class: 'k-guias', 'aria-hidden': 'true' }); capa.anclas.append(guias);
  const anclados = new Set();
  let bajaCuadro = null, lienzo = { x: 0, y: 0 }, barraAlto = 60, obst = [], tObst = 0, misionEl = null, muelleEl = null;
  const obstP = []; /* los puntos de la escena también estorban a las etiquetas */
  function medirVentana() {
    const r = mundo?.lienzo?.getBoundingClientRect?.(); lienzo = r ? { x: r.left, y: r.top, der: r.width ? r.right : innerWidth } : { x: 0, y: 0, der: innerWidth };
    barraAlto = parseFloat(getComputedStyle(raiz).getPropertyValue('--k-barra-alto')) || 60;
    for (const a of anclados) if (a.tipo !== 'punto') medir(a);
    tObst = 0;
  }
  addEventListener('resize', medirVentana); medirVentana();
  function medir(a) { a.w = a.el.offsetWidth; a.h = a.el.offsetHeight; }
  function proyecta(a) {
    const o = typeof a === 'function' ? a() : a;
    if (!o) return { x: 0, y: 0, visible: false };
    if (o instanceof Element) { const r = o.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, visible: r.width > 0 }; }
    if (o.px) return { x: o.px.x, y: o.px.y, visible: o.px.visible !== false };
    if (!mundo?.proyectar) return { x: 0, y: 0, visible: false };
    const p = mundo.proyectar(o) || {};
    return { x: p.x + lienzo.x, y: p.y + lienzo.y, visible: p.visible !== false && isFinite(p.x) && isFinite(p.y) };
  }
  function vigilar() {
    if (bajaCuadro || !anclados.size) return;
    if (mundo?.alCuadro) bajaCuadro = mundo.alCuadro(cuadro);
    else { let id; const f = () => { cuadro(); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); bajaCuadro = () => cancelAnimationFrame(id); }
  }
  function soltar(a) {
    anclados.delete(a);
    if (!anclados.size && bajaCuadro) { bajaCuadro(); bajaCuadro = null; }
  }
  function medirObstaculos(ahora) {
    tObst = ahora; obst = [];
    const mete = (c) => { const r = c.getBoundingClientRect(); if (r.width && r.height) obst.push({ cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height }); };
    for (const k in Z) for (const c of Z[k].children) mete(c);
    if (misionEl?.isConnected) mete(misionEl);
    if (muelleEl?.isConnected) mete(muelleEl);
    for (const c of capa.panel.children) mete(c);
  }
  let tPrev = performance.now();
  function cuadro() {
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - tPrev) / 1000); tPrev = ahora;
    if (ahora - tObst > 420) medirObstaculos(ahora);
    const W = lienzo.der || innerWidth, H = innerHeight, seg = { x0: 10, y0: barraAlto + 10, x1: W - 10, y1: H - 10 };
    const k = quieto() ? 1 : 1 - Math.exp(-dt * 15), vivas = []; obstP.length = 0;
    for (const a of anclados) {
      const p = proyecta(a.ancla); a.ax = p.x; a.ay = p.y;
      a.vis = p.visible && p.x > -30 && p.x < W + 30 && p.y > -30 && p.y < H + 30;
      if (a.tipo === 'punto') { pintaPunto(a, seg, H); if (a.vis) obstP.push({ cx: a.ax, cy: a.ay, w: 40, h: 40 }); }
      else if (a.vis) vivas.push(a);
      else if (!a.oculta) { a.oculta = true; a.x = null; poner(a.el, 'fuera', true); if (a.linea) { poner(a.linea, 'fuera', true); poner(a.dot, 'fuera', true); } }
    }
    if (vivas.length) resolver(vivas, seg, k);
  }
  function mover(a, x, y) {
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
    if (x !== a.px || y !== a.py) { a.px = x; a.py = y; a.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
  }
  function pintaPunto(a, seg, H) {
    let x = a.ax, y = a.ay; const fuera = !a.vis, conFoco = document.activeElement === a.el;
    if (fuera && conFoco) {
      /* fuera de cuadro pero con foco: se pega al borde con una flecha hacia donde está */
      const cx = (seg.x0 + seg.x1) / 2, cy = (seg.y0 + seg.y1) / 2;
      let dx = a.ax - cx, dy = a.ay - cy; if (!isFinite(dx) || !isFinite(dy) || (!dx && !dy)) { dx = 1; dy = 0; }
      const e = Math.min(((seg.x1 - seg.x0) / 2 - 34) / Math.abs(dx || 1e-6), ((seg.y1 - seg.y0) / 2 - 34) / Math.abs(dy || 1e-6));
      x = cx + dx * e; y = cy + dy * e;
      a.el.style.setProperty('--giro', (Math.atan2(dy, dx) * 180) / Math.PI + 'deg');
    }
    poner(a.el, 'borde', fuera && conFoco); poner(a.el, 'fuera', fuera && !conFoco);
    if (!fuera || conFoco) { mover(a, x, y); poner(a.el, 'arriba', y > H - 96); }
  }
  function acotarA(a, seg) { a.tx = acota(a.tx, seg.x0 + a.w / 2, Math.max(seg.x0 + a.w / 2, seg.x1 - a.w / 2)); a.ty = acota(a.ty, seg.y0 + a.h / 2, Math.max(seg.y0 + a.h / 2, seg.y1 - a.h / 2)); }
  function empujar(a, o, seg) {
    const ox = (a.w + o.w) / 2 + 10 - Math.abs(a.tx - o.cx), oy = (a.h + o.h) / 2 + 10 - Math.abs(a.ty - o.cy);
    if (ox <= 0 || oy <= 0) return false;
    /* cuatro salidas posibles; gana la más corta que quepa en pantalla */
    const c = [
      { x: o.cx - (a.w + o.w) / 2 - 10, y: a.ty }, { x: o.cx + (a.w + o.w) / 2 + 10, y: a.ty },
      { x: a.tx, y: o.cy - (a.h + o.h) / 2 - 10 }, { x: a.tx, y: o.cy + (a.h + o.h) / 2 + 10 },
    ].filter((p) => p.x - a.w / 2 >= seg.x0 && p.x + a.w / 2 <= seg.x1 && p.y - a.h / 2 >= seg.y0 && p.y + a.h / 2 <= seg.y1)
      .sort((p, q) => Math.hypot(p.x - a.tx, p.y - a.ty) - Math.hypot(q.x - a.tx, q.y - a.ty))[0];
    if (c) { a.tx = c.x; a.ty = c.y; }
    return !!c;
  }
  function resolver(vivas, seg, k) {
    let cx = 0, cy = 0; for (const a of vivas) { cx += a.ax; cy += a.ay; }
    if (vivas.length > 1) { cx /= vivas.length; cy /= vivas.length; } else { cx = (seg.x0 + seg.x1) / 2; cy = (seg.y0 + seg.y1) / 2; }
    for (const a of vivas) {
      let lado = a.op.lado || 'auto';
      if (lado === 'auto') {
        const d = a.ax - cx;
        if (!a.lado) a.lado = d < 0 ? 'izq' : 'der'; else if (a.lado === 'izq' && d > 56) a.lado = 'der'; else if (a.lado === 'der' && d < -56) a.lado = 'izq';
        lado = a.lado;
      }
      const dist = a.op.dist ?? 88, sube = a.op.sube ?? 36;
      let tx = a.ax, ty = a.ay;
      if (lado === 'izq') { tx = a.ax - dist - a.w / 2; ty = a.ay - sube; }
      else if (lado === 'der') { tx = a.ax + dist + a.w / 2; ty = a.ay - sube; }
      else if (lado === 'arriba') ty = a.ay - dist * 0.6 - a.h / 2;
      else if (lado === 'abajo') ty = a.ay + dist * 0.6 + a.h / 2;
      else if (lado === 'pegada') ty = a.ay + a.h / 2 + 14;
      else if (lado === 'encima') ty = a.ay - a.h / 2 - 14;
      a.tx = tx; a.ty = ty; acotarA(a, seg);
    }
    for (let it = 0; it < 12; it++) {
      let mov = false;
      for (let i = 0; i < vivas.length; i++) for (let j = i + 1; j < vivas.length; j++) {
        const a = vivas[i], b = vivas[j];
        const ox = (a.w + b.w) / 2 + 8 - Math.abs(a.tx - b.tx), oy = (a.h + b.h) / 2 + 7 - Math.abs(a.ty - b.ty);
        if (ox <= 0 || oy <= 0) continue;
        mov = true;
        if (oy <= ox * 1.6) { const d = a.ty < b.ty || (a.ty === b.ty && a.ay <= b.ay) ? -1 : 1; a.ty += (d * oy) / 2; b.ty -= (d * oy) / 2; }
        else { const d = a.tx <= b.tx ? -1 : 1; a.tx += (d * ox) / 2; b.tx -= (d * ox) / 2; }
      }
      for (const a of vivas) { for (const o of obst) if (empujar(a, o, seg)) mov = true; for (const o of obstP) if (empujar(a, o, seg)) mov = true; acotarA(a, seg); }
      if (!mov) break;
    }
    for (const a of vivas) {
      if (a.x == null) { a.x = a.tx; a.y = a.ty; } else { a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k; }
      const x = Math.round(a.x - a.w / 2), y = Math.round(a.y - a.h / 2);
      if (x !== a.px || y !== a.py) { a.px = x; a.py = y; a.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
      if (a.oculta) { a.oculta = false; poner(a.el, 'fuera', false); }
      if (a.linea) {
        const qx = acota(a.ax, a.x - a.w / 2, a.x + a.w / 2), qy = acota(a.ay, a.y - a.h / 2, a.y + a.h / 2), dentro = qx === a.ax && qy === a.ay;
        a.linea.setAttribute('x1', a.ax.toFixed(1)); a.linea.setAttribute('y1', a.ay.toFixed(1)); a.linea.setAttribute('x2', qx.toFixed(1)); a.linea.setAttribute('y2', qy.toFixed(1));
        a.dot.setAttribute('cx', a.ax.toFixed(1)); a.dot.setAttribute('cy', a.ay.toFixed(1));
        poner(a.linea, 'fuera', dentro); poner(a.dot, 'fuera', false);
      }
    }
  }

  /**
   * Punto de la escena: un botón real que sigue a su ancla.
   * o: { ancla, titulo, n, icono, estado: 'nuevo'|'visto'|'importante', rotulo: true para dejar el título a la vista, al(ctrl), alEnfocar(ctrl) }
   */
  function punto(o) {
    const marca = h('span', { class: 'k-punto__marca' });
    const tit = h('span', { class: 'k-punto__tit', text: o.titulo || '' });
    const el = h('button', { class: 'k-punto', type: 'button', data: { rotulo: o.rotulo ? '' : null } }, h('span', { class: 'k-punto__onda' }), marca, h('span', { class: 'k-punto__flecha' }), tit);
    const a = { tipo: 'punto', el, ancla: o.ancla, op: o };
    let estado = '';
    const TXT = { nuevo: 'punto nuevo', visto: 'ya visto', importante: 'punto importante' };
    function pinta(e) {
      estado = e; el.dataset.estado = e; marca.replaceChildren(e === 'visto' ? ico('check') : o.n != null ? String(o.n) : ico(e === 'importante' ? 'alerta' : o.icono || 'lupa'));
      el.setAttribute('aria-label', (o.titulo || 'Punto de la escena') + ', ' + TXT[e]);
    }
    pinta(o.estado || 'nuevo');
    const ctrl = {
      el, id: o.id,
      estado: (e) => { if (e == null) return estado; pinta(e); return ctrl; },
      titulo: (t) => { o.titulo = t; tit.textContent = t; pinta(estado); return ctrl; },
      ancla: (n) => { a.ancla = n; return ctrl; },
      enfocar: () => el.focus({ preventScroll: true }),
      quitar: () => { soltar(a); return salir(el); },
    };
    el.addEventListener('click', () => o.al?.(ctrl));
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) o.alEnfocar?.(ctrl); });
    capa.anclas.append(el); entrar(el); anclados.add(a); vigilar();
    return ctrl;
  }

  /**
   * Etiqueta anclada con línea guía. No se encima con otras ni se sale de la pantalla.
   * o: { ancla, texto, sub, tono: 'tinta'|'rojo'|'amarillo'|'verde'|'papel', lado: 'auto'|'izq'|'der'|'arriba'|'abajo'|'pegada'|'encima', dist, cifra: true, linea: false, al() }
   */
  function etiqueta(o) {
    const dentro = h('span', { class: 'k-etq__in' });
    const el = h(o.al ? 'button' : 'div', { class: 'k-etq', type: o.al ? 'button' : null, data: { tono: o.tono, cifra: o.cifra ? '' : null } }, dentro);
    const a = { tipo: 'etq', el, ancla: o.ancla, op: o };
    const conLinea = o.linea !== false && o.lado !== 'pegada' && o.lado !== 'encima';
    if (conLinea) {
      a.linea = s('line', { class: 'k-guia', pathLength: 1 }); a.dot = s('circle', { class: 'k-guia-p', r: 6, 'data-tono': o.tono === 'rojo' || o.tono === 'verde' || o.tono === 'papel' ? o.tono : null });
      guias.append(a.linea, a.dot);
    }
    function escribe(texto, sub) { dentro.replaceChildren(texto ?? '', sub ? h('small', { text: sub }) : ''); medir(a); }
    if (o.al) el.addEventListener('click', () => o.al(ctrl));
    capa.anclas.append(el); escribe(o.texto, o.sub);
    a.oculta = true; poner(el, 'fuera', true);
    entrar(el); if (conLinea) { entrar(a.linea); entrar(a.dot); poner(a.linea, 'fuera', true); poner(a.dot, 'fuera', true); }
    anclados.add(a); vigilar();
    const ctrl = {
      el,
      texto: (t, sub) => { escribe(t, sub); return ctrl; },
      tono: (t) => { if (t) el.dataset.tono = t; else delete el.dataset.tono; if (a.dot) a.dot.dataset.tono = t || ''; return ctrl; },
      golpe: () => { chispa(el, 'golpe', T.lento + 60); return ctrl; },
      ancla: (n) => { a.ancla = n; return ctrl; },
      quitar: () => { soltar(a); if (a.linea) { salir(a.linea); salir(a.dot); } return salir(el); },
    };
    return ctrl;
  }

  /** Ancla cualquier nodo a un lugar de la escena (participa en el acomodo de etiquetas). o: { ancla, lado, dist } */
  function anclar(nodo, o = {}) {
    const el = h('div', { class: 'k-ancla-libre' }, nodo);
    const a = { tipo: 'libre', el, ancla: o.ancla, op: { lado: 'arriba', ...o } };
    capa.anclas.append(el); medir(a); a.oculta = true; poner(el, 'fuera', true); entrar(el); anclados.add(a); vigilar();
    return { el, medir: () => medir(a), ancla: (n) => { a.ancla = n; }, quitar: () => { soltar(a); return salir(el); } };
  }

  /* ── Paneles ── */
  /**
   * Panel de vidrio o de papel en una zona del borde.
   * o: { zona, superficie: 'vidrio'|'papel', sobre, titulo, texto, cifra: texto|{ valor, tono }, avance: 0..1, nodo, html, acciones: [boton], acento, cerrable, alCerrar, clase, vivo }
   */
  function panel(o = {}) {
    const placa = h('div', { class: 'k-panel__placa' });
    const el = h('section', { class: 'k-panel' + (o.superficie === 'papel' ? ' k-panel--papel' : '') + (o.clase ? ' ' + o.clase : ''), data: { acento: o.acento }, 'aria-live': o.vivo ? 'polite' : null }, placa);
    const P = {};
    function arma(d) {
      Object.assign(o, d);
      P.sobre = o.sobre ? h('p', { class: 'k-panel__sobre', text: o.sobre }) : null;
      P.cifra = o.cifra != null ? h('b', { class: 'k-panel__cifra', data: { tono: typeof o.cifra === 'object' ? o.cifra.tono : null }, text: typeof o.cifra === 'object' ? o.cifra.valor : o.cifra }) : null;
      P.tit = o.titulo ? h('h3', { class: 'k-panel__tit', text: o.titulo }) : null;
      P.txt = o.texto ? h('p', { class: 'k-panel__txt', text: o.texto }) : null;
      P.cuerpo = o.nodo || o.html ? h('div', { class: 'k-panel__cuerpo', html: o.html }, o.nodo) : null;
      P.avance = o.avance != null ? h('span', { class: 'k-panel__avance', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(o.avance * 100), style: { '--p': o.avance } }, h('i')) : null;
      P.pie = o.acciones?.length ? h('footer', { class: 'k-panel__pie' }, o.acciones.map((b) => (b.nodeType ? b : boton(b)))) : null;
      P.x = o.cerrable ? boton({ icono: 'cerrar', tipo: 'plano', tam: 'chico', titulo: 'Cerrar', al: () => ctrl.cerrar() }) : null;
      if (P.x) P.x.classList.add('k-panel__x');
      placa.replaceChildren(...[P.x, P.sobre, P.cifra, P.tit, P.txt, P.cuerpo, P.avance, P.pie].filter(Boolean));
    }
    arma({});
    (o.en || zona(o.zona)).append(el); entrar(el); tObst = 0;
    const ctrl = {
      el, placa,
      /** Cambia el contenido. Con los mismos campos que al crear. */
      poner: (d) => {
        if (d && Object.keys(d).every((k) => k === 'avance' || k === 'cifra') && (d.avance == null || P.avance) && (d.cifra == null || P.cifra)) {
          if (d.avance != null) { o.avance = d.avance; P.avance.style.setProperty('--p', d.avance); P.avance.setAttribute('aria-valuenow', Math.round(d.avance * 100)); }
          if (d.cifra != null) { o.cifra = d.cifra; P.cifra.textContent = typeof d.cifra === 'object' ? d.cifra.valor : d.cifra; if (typeof d.cifra === 'object') P.cifra.dataset.tono = d.cifra.tono || ''; }
        } else arma(d);
        return ctrl;
      },
      golpe: () => { chispa(el, 'golpe', T.lento + 60); return ctrl; },
      cerrar: () => { o.alCerrar?.(); tObst = 0; return salir(el); },
    };
    return ctrl;
  }

  /* ── Cajón lateral: panel de detalle, expediente y libreta ── */
  const cajones = { izq: null, der: null };
  /**
   * Panel de detalle que entra desde un lado sin tapar el centro.
   * o: { lado: 'der'|'izq', alto: 'auto'|'lleno', sobre, titulo, nodo, html, texto, acciones: [boton], alCerrar, clase }
   */
  function detalle(o = {}) {
    const lado = o.lado === 'izq' ? 'izq' : 'der';
    cajones[lado]?.cerrar();
    const tit = h('h2', { class: 'k-cajon__tit', tabindex: -1, text: o.titulo || '' });
    const cuerpo = h('div', { class: 'k-cajon__cuerpo', html: o.html }, o.texto && h('p', { text: o.texto }), o.nodo);
    const pie = h('footer', { class: 'k-cajon__pie' });
    const el = h('aside', { class: 'k-cajon k-papel' + (o.clase ? ' ' + o.clase : ''), role: 'dialog', 'aria-modal': 'false', 'aria-label': o.titulo, data: { lado, alto: o.alto === 'lleno' ? 'lleno' : 'auto' } },
      h('header', { class: 'k-cajon__cab' }, o.sobre && h('p', { class: 'k-cajon__sobre', text: o.sobre }), tit,
        Object.assign(boton({ icono: 'cerrar', tipo: 'plano', titulo: 'Cerrar', al: () => ctrl.cerrar() }), { className: 'k-btn k-btn--plano k-btn--icono k-cajon__x' })),
      cuerpo, pie);
    function acciones(lista) { pie.replaceChildren(...(lista || []).map((b) => (b.nodeType ? b : boton(b)))); pie.hidden = !lista?.length; }
    acciones(o.acciones);
    capa.panel.append(el); entrar(el); tObst = 0;
    let vivo = true;
    const cierraCapa = abrirCapa(el, { alEsc: () => ctrl.cerrar(), trampa: false, foco: tit });
    const ctrl = {
      el, cuerpo, lado,
      titulo: (t) => { tit.textContent = t; el.setAttribute('aria-label', t); return ctrl; },
      acciones,
      abierto: () => vivo,
      cerrar: () => { if (!vivo) return Promise.resolve(); vivo = false; cajones[lado] = null; cierraCapa(); o.alCerrar?.(); tObst = 0; return salir(el, T.lento); },
    };
    cajones[lado] = ctrl;
    return ctrl;
  }

  /**
   * Tarjeta de hallazgo: lo que se ve en un punto y la pregunta «¿hecho u opinión?».
   * o: { n, lugar, titulo, observacion, dice: { quien, texto }, pregunta, opciones: [{ id, texto }], correcta, porque: texto|{ id: texto },
   *      punto: { id, nombre, ancla }, anotar: true, lado, alClasificar(id, acierto) }
   * Devuelve una promesa con { respuesta, acierto } cuando la mesa cierra la tarjeta (respuesta null si no clasificó).
   */
  function hallazgo(o = {}) {
    return new Promise((resuelve) => {
      const ops = o.opciones || [{ id: 'hecho', texto: 'Hecho' }, { id: 'opinion', texto: 'Opinión' }];
      const fb = h('div', { class: 'k-juicio__fb', role: 'status', hidden: true });
      let respuesta = null, acierto = null;
      const bs = ops.map((op) => h('button', { class: 'k-btn', type: 'button', 'aria-pressed': 'false', onclick: () => clasifica(op, true) }, op.texto));
      const nodo = h('div', null,
        o.observacion && h('p', { class: 'k-dato' }, h('b', { text: 'Lo que se ve' }), o.observacion),
        o.dice && h('figure', { class: 'k-cita' }, h('blockquote', { text: '«' + o.dice.texto + '»' }), h('figcaption', { text: o.dice.quien })),
        h('div', { class: 'k-juicio' }, h('p', { class: 'k-juicio__preg', id: 'k-juicio-p', text: o.pregunta || '¿Es un hecho o una opinión?' }), h('div', { class: 'k-juicio__ops', role: 'group', 'aria-labelledby': 'k-juicio-p' }, bs), fb));
      const d = detalle({ lado: o.lado || 'der', sobre: [o.n != null ? 'Punto ' + o.n : null, o.lugar].filter(Boolean).join(', '), titulo: o.titulo, nodo, alCerrar: () => resuelve({ respuesta, acierto }) });
      function clasifica(op, avisar) {
        respuesta = op.id; acierto = o.correcta == null ? null : op.id === o.correcta;
        bs.forEach((b, i) => b.setAttribute('aria-pressed', ops[i].id === op.id));
        const pq = typeof o.porque === 'object' ? o.porque?.[op.id] : o.porque;
        fb.hidden = false; fb.dataset.ok = acierto == null ? '' : acierto ? 'si' : 'no';
        fb.replaceChildren(h('b', { text: acierto == null ? 'Anotado como ' + op.texto.toLowerCase() : acierto ? 'Así es: ' + op.texto.toLowerCase() : 'Revisen otra vez' }), pq || '');
        entrar(fb);
        if (avisar) { o.alClasificar?.(op.id, acierto); reg('hallazgo', { txt: `${o.titulo || 'Punto ' + (o.n ?? '')}: lo clasificaron como ${op.texto.toLowerCase()}` + (acierto == null ? '' : acierto ? ' (acierto)' : ' (a revisar)'), punto: o.punto?.id ?? o.n, respuesta, acierto }); }
        const cierra = { texto: 'Seguir en la planta', tipo: acierto === false ? null : 'prim', al: () => d.cerrar() };
        if (acierto !== false && o.anotar !== false && libretaCtrl) {
          d.acciones([{ texto: 'Anotar en la libreta', icono: 'libreta', tipo: 'prim', al: () => { libretaCtrl.anotar({ texto: o.dice ? '«' + o.dice.texto + '» ' + o.dice.quien : o.observacion || o.titulo, tipo: op.id === 'hecho' || op.id === 'opinion' ? op.id : null, punto: o.punto, vuela: nodo }); d.cerrar(); } }, { ...cierra, tipo: null }]);
        } else d.acciones([cierra]);
      }
      flechas(nodo.querySelector('.k-juicio__ops'), 'button');
    });
  }

  /* ── Barra del caso ── */
  let barraCtrl = null;
  let horaPlanta = null; /* la hora del reloj de planta, para fechar las notas de la libreta con la hora de la historia */
  const TURNO = { 1: '1.er turno', 2: '2.º turno', 3: '3.er turno' };
  /**
   * o: { nivel, caso, lugar, reloj: { hora: 'HH:MM'|minutos, turno }, turnos: [6, 14, 22], mision: { sobre, texto, hecho, total },
   *      mesa: { nombre, personas }, alExpediente, alPedirSello, alPausa, alSalir, salirA: 'academia.html', expediente: false para quitar el botón }
   */
  function barra(o = {}) {
    if (barraCtrl) barraCtrl.el.remove();
    if (o.nivel) raiz.dataset.nivel = o.nivel;
    const inicio = o.turnos || [6, 14, 22];
    const hora = h('span', { class: 'k-reloj__hora' }), turno = h('span', { class: 'k-reloj__turno' }), dia = h('i', { class: 'k-reloj__dia' }, h('u'), h('u'), h('u'), h('s'));
    const reloj = h('div', { class: 'k-reloj', role: 'group', 'aria-label': 'Reloj de planta' }, hora, turno, dia);
    const mesaNom = h('b'), mesaGente = h('span'), mesa = h('div', { class: 'k-mesa' }, mesaNom, mesaGente);
    const tira = h('button', { class: 'k-tira', type: 'button', onclick: () => sellos.abrir() });
    const bExp = o.expediente === false ? null : boton({ texto: 'Expediente', icono: 'expediente', cuenta: '0', titulo: 'Abrir el expediente de la mesa', al: () => (o.alExpediente ? o.alExpediente() : expedienteCtrl?.alternar()) });
    const bSello = boton({ texto: 'Pedir sello', icono: 'sello', tipo: 'prim', al: () => (o.alPedirSello ? o.alPedirSello() : sellos.pedir()) });
    const bPausa = boton({ icono: 'pausa', titulo: 'Pausa', al: () => (o.alPausa ? o.alPausa() : pausa.abrir()) });
    const bSalir = boton({ icono: 'salir', titulo: 'Salir del caso', al: () => salirDelCaso() });
    const el = h('header', { class: 'k-barra' },
      h('div', { class: 'k-barra__nivel', text: NOMBRE_NIVEL[nivel()] || nivel() }),
      h('div', { class: 'k-barra__caso' }, h('b', { text: o.caso || '' }), o.lugar && h('span', { text: o.lugar })),
      reloj, tira, mesa, h('div', { class: 'k-barra__acc' }, bExp, bSello, bPausa, bSalir));
    capa.hud.prepend(el); entrar(el);

    let min = null, nTurno = null;
    function ponReloj(v, t) {
      if (v == null) { reloj.hidden = true; horaPlanta = null; return ctrl; }
      reloj.hidden = false;
      const m = typeof v === 'number' ? v : (() => { const p = String(v).match(/(\d+):(\d+)/); return p ? +p[1] * 60 + +p[2] : 0; })();
      const hh = Math.floor(m / 60) % 24, mm = Math.floor(m % 60), h12 = hh % 12 || 12;
      const txt = h12 + ':' + String(mm).padStart(2, '0'), sufijo = hh < 12 ? 'a.m.' : 'p.m.';
      if (m !== min) { hora.replaceChildren(txt, h('small', { text: sufijo })); if (min != null) chispa(reloj, 'tic', T.medio + 40); }
      min = m; horaPlanta = txt + ' ' + sufijo;
      const tt = t || (hh >= inicio[0] && hh < inicio[1] ? 1 : hh >= inicio[1] && hh < inicio[2] ? 2 : 3);
      reloj.style.setProperty('--dia', (((m - inicio[0] * 60 + 1440) % 1440) / 1440).toFixed(4));
      if (tt !== nTurno) {
        const antes = nTurno; nTurno = tt; reloj.dataset.turno = tt; turno.textContent = TURNO[tt] || tt + '.º turno';
        if (antes != null) { chispa(reloj, 'cambio', T.cine + 60); decir('Cambio de turno: ' + turno.textContent); }
      }
      reloj.setAttribute('aria-label', `Reloj de planta: ${txt} ${sufijo}, ${turno.textContent}`);
      return ctrl;
    }

    let mis = null, M = {};
    function ponMision(d) {
      if (!d) { if (mis) { salir(mis); mis = null; misionEl = null; } return ctrl; }
      if (!mis) {
        M = { sobre: h('span', { class: 'k-mision__sobre' }), txt: h('span', { class: 'k-mision__txt' }), num: h('span', { class: 'k-mision__num' }), riel: h('span', { class: 'k-mision__riel' }, h('i')) };
        mis = misionEl = h('div', { class: 'k-mision', role: 'status' }, M.sobre, M.txt, M.num, M.riel);
        capa.hud.append(mis); entrar(mis); M.d = {};
      }
      const a = M.d, cambiaTexto = d.texto != null && d.texto !== a.texto;
      M.d = { ...a, ...d };
      const total = M.d.total, hecho = M.d.hecho ?? 0, lista = total ? hecho >= total : !!M.d.hecha;
      M.sobre.textContent = lista ? 'Misión cumplida' : M.d.sobre || 'Misión';
      M.txt.textContent = M.d.texto || ''; M.txt.title = M.d.texto || '';
      M.num.textContent = total ? `${hecho} de ${total}` : '';
      mis.style.setProperty('--p', total ? acota(hecho / total, 0, 1) : lista ? 1 : 0);
      poner(mis, 'hecha', lista);
      if (cambiaTexto && a.texto != null) chispa(mis, 'cambio', T.lento + 60);
      else if (a.hecho != null && hecho !== a.hecho) chispa(mis, 'avance', T.lento + 60);
      if (cambiaTexto) decir('Misión: ' + M.d.texto); else if (lista && !a._lista) decir('Misión cumplida');
      M.d._lista = lista; tObst = 0;
      return ctrl;
    }

    function ponMesa(m) {
      const n = normalizaMesa(m ?? leerMesa());
      mesa.hidden = !n.nombre && !n.personas.length;
      mesaNom.textContent = n.nombre || 'Mesa'; mesaGente.textContent = n.personas.map((p) => p.nombre).join(', ');
      mesa.title = n.personas.map((p) => p.nombre + (p.planta ? ', ' + p.planta : '')).join('\n');
      return ctrl;
    }
    function pintaTira() {
      const est = sellos.estado(), n = SELLOS.filter((S) => est[S.id].estado === 'sellado').length;
      const act = SELLOS.find((S) => ['pidio', 'devuelto', 'curso'].includes(est[S.id].estado));
      tira.replaceChildren(tiraSellos(est), h('span', { class: 'k-tira__txt' }, act ? act.nombre : 'Sellos', h('small', { text: act ? ESTADO_SELLO[est[act.id].estado] : n + ' de 7' })));
      tira.setAttribute('aria-label', `Sellos: ${n} de 7 sellados` + (act ? `. ${act.nombre}, ${ESTADO_SELLO[est[act.id].estado]}` : '') + '. Abrir el detalle');
      const pid = act && est[act.id].estado === 'pidio';
      bSello.disabled = !!pid || n === 7; bSello.querySelector('.k-btn__txt').textContent = pid ? 'Sello pedido' : est[act?.id]?.estado === 'devuelto' ? 'Volver a pedir' : 'Pedir sello';
    }
    function salirDelCaso() {
      if (o.alSalir && o.confirmarSalida === false) return o.alSalir();
      modal({ titulo: '¿Salir del caso?', texto: 'Su avance queda guardado en el registro. Pueden volver cuando quieran.', acciones: [
        { texto: 'Salir al portal', tipo: 'prim', icono: 'salir', al: (c) => { c.cerrar(); if (o.alSalir) o.alSalir(); else location.href = o.salirA || 'academia.html'; } },
        { texto: 'Seguir en el caso', al: (c) => c.cerrar() }] });
    }
    const ctrl = barraCtrl = {
      el, botones: { expediente: bExp, sello: bSello, pausa: bPausa, salir: bSalir },
      /** reloj('16:12') o reloj(972). El turno se deduce de la hora o se fuerza con el segundo argumento. */
      reloj: ponReloj,
      /** mision({ texto, hecho, total }) cambia o avanza la misión; mision(null) la quita. */
      mision: ponMision,
      mesa: ponMesa,
      /** Actualiza la cuenta del botón Expediente. */
      expediente: (n, total, premio) => { if (!bExp) return ctrl; bExp.querySelector('.k-btn__cuenta').textContent = String(n); if (premio) chispa(bExp, 'premio', 1150); return ctrl; },
      _tira: pintaTira, _mesaAuto: () => { if (o.mesa == null) ponMesa(); },
    };
    ponReloj(o.reloj?.hora ?? o.reloj ?? null, o.reloj?.turno); ponMesa(o.mesa); pintaTira(); if (o.mision) ponMision(o.mision);
    if (expedienteCtrl) expedienteCtrl._cuenta();
    medirVentana();
    return ctrl;
  }
  function leerMesa() { try { return window.DM_REG?.mesa?.(); } catch (e) { return null; } }
  function normalizaMesa(m) {
    if (!m) return { nombre: '', personas: [] };
    if (Array.isArray(m)) m = { personas: m };
    const gente = m.personas || m.integrantes || m.miembros || m.gente || m.nombres || [];
    return { nombre: m.nombre || (m.mesa != null ? (/^mesa/i.test(String(m.mesa)) ? String(m.mesa) : 'Mesa ' + m.mesa) : m.id != null ? 'Mesa ' + m.id : ''), personas: gente.map((p) => (typeof p === 'string' ? { nombre: p } : { nombre: p.nombre || p.n || '', planta: p.planta || p.p || '' })).filter((p) => p.nombre) };
  }

  /* ── Medidores de recursos ── */
  /**
   * o: { zona, titulo, items: [{ id, nombre, valor, max, min, tono: 'bien'|'mal'|'alerta', sube: 'mal'|'bien', icono, val(v), delta(d) }], superficie }
   * Devuelve { el, valor(id), poner(id, v), cambiar({ id: delta }, { desde: nodo }) }.
   */
  function medidores(o = {}) {
    const filas = {};
    const lista = h('div', { class: 'k-meds' });
    for (const it0 of o.items || []) {
      const id = idRecurso(it0.id), it = { min: 0, max: 100, ...(RECURSOS[id] || {}), ...it0, id };
      it.val = it.val || nf; it.delta = it.delta || ((d) => sg(d) + nf(Math.abs(d)));
      const val = h('b', { class: 'k-med__val', text: it.val(it.valor ?? 0) });
      const el = h('div', { class: 'k-med', data: { id, tono: it.tono }, role: 'meter', 'aria-label': it.nombre, 'aria-valuemin': it.min, 'aria-valuemax': it.max, 'aria-valuenow': it.valor ?? 0, 'aria-valuetext': it.val(it.valor ?? 0) },
        h('span', { class: 'k-med__nom' }, it.icono && ico(it.icono), it.nombre), val, h('i', { class: 'k-med__pista' }, h('u', { class: 'k-med__fantasma' }), h('u', { class: 'k-med__barra' })));
      it.valor = it.valor ?? 0; it.el = el; it.elVal = val;
      el.style.setProperty('--p', frac(it, it.valor)); el.style.setProperty('--p0', frac(it, it.valor));
      filas[id] = it; lista.append(el);
    }
    function frac(it, v) { return acota((v - it.min) / (it.max - it.min || 1), 0, 1); }
    const p = panel({ zona: o.zona || 'der-arriba', en: o.en, titulo: o.titulo, nodo: lista, superficie: o.superficie, clase: 'k-panel--meds' });
    function pon(id, v, { silencio = false, desde } = {}) {
      const it = filas[idRecurso(id)]; if (!it) return;
      const antes = it.valor, d = v - antes; if (!d) return;
      it.valor = v;
      it.el.style.setProperty('--p0', Math.max(frac(it, antes), frac(it, v))); it.el.style.setProperty('--p', frac(it, v));
      it.el.setAttribute('aria-valuenow', v); it.el.setAttribute('aria-valuetext', it.val(v));
      if (silencio) { it.elVal.textContent = it.val(v); return; }
      contar(it.elVal, antes, v, it.val);
      chispa(it.el, 'cambio', T.cine * 1.7);
      it.el.querySelector('.k-med__delta')?.remove();
      const signo = (d > 0) === (it.sube === 'bien') ? 'ok' : 'mal';
      const chip = h('span', { class: 'k-med__delta', data: { signo }, text: it.delta(d) });
      const sale = () => { it.el.append(chip); setTimeout(() => chip.remove(), quieto() ? 2400 : 2500); };
      if (desde) volar(desde, it.el, capa.aviso, { fin: 0.6, arco: 40, dur: 620 }).then(sale); else sale();
      decir(`${it.nombre}: ${it.delta(d)}. Ahora ${it.val(v)}`);
    }
    const ctrl = {
      el: p.el, panel: p,
      valor: (id) => filas[idRecurso(id)]?.valor,
      valores: () => Object.fromEntries(Object.values(filas).map((it) => [it.id, it.valor])),
      poner: pon,
      /** cambiar({ dias: +2, confianza: -8 }) anima cada medidor y muestra el cambio. desde: { id: nodo } hace volar el costo desde ese nodo. */
      cambiar: (deltas, { desde } = {}) => { let i = 0; for (const k in deltas) { const it = filas[idRecurso(k)]; if (!it || !deltas[k]) continue; const n = i++; setTimeout(() => pon(k, it.valor + deltas[k], { desde: desde?.[k] || desde?.[idRecurso(k)] }), quieto() ? 0 : n * 220); } return ctrl; },
      cerrar: () => p.cerrar(),
    };
    return ctrl;
  }
  /** Los cuatro medidores de un caso: gasto, días, confianza del cliente y riesgo de que regrese. o: { cliente, valores: { gasto, dias, confianza, riesgo }, max: {}, zona } */
  function medidoresCaso(o = {}) {
    const v = o.valores || {}, mx = o.max || {};
    return medidores({ zona: o.zona, en: o.en, items: ['gasto', 'dias', 'confianza', 'riesgo'].map((id) => ({ id, valor: v[id] ?? v[Object.keys(ALIAS).find((k) => ALIAS[k] === id)] ?? 0, max: mx[id] ?? RECURSOS[id].max, nombre: id === 'confianza' && o.cliente ? 'Confianza de ' + o.cliente : RECURSOS[id].nombre })) });
  }
  /* Fichas de costo de una opción: [{ id, d, nodo }] */
  function costos(costo) {
    const out = [];
    for (const k in costo || {}) {
      const id = idRecurso(k), R = RECURSOS[id], d = costo[k]; if (!R || !d) continue;
      out.push({ id, d, nodo: h('span', { class: 'k-costo', data: { signo: (d > 0) === (R.sube === 'bien') ? 'ok' : 'mal', id } }, ico(R.icono), R.delta(d)) });
    }
    return out;
  }

  /* ── Diálogo de decisión: la escena se pone en pausa ── */
  const CALIDAD = { buena: 'Decisión sólida', media: 'Decisión a medias', mala: 'Decisión que sale cara' };
  const inicial = (n) => (String(n || '?').trim()[0] || '?').toUpperCase();
  /**
   * d: { id, sobre, quien: { nombre, linea, color }, pregunta,
   *      opciones: [{ id, titulo, texto, costo: { gasto, dias, confianza, riesgo }, consecuencia: { titulo, texto, calidad: 'buena'|'media'|'mala' } }] (de 2 a 4),
   *      votantes: [nombres] (si falta, los de DM_REG.mesa()), voto: 'secreto'|false, medidores: control de hud.medidores,
   *      consecuencia: async (opcion, resumen) => ({ titulo, texto, calidad }), alPausar(bool), textoSeguir }
   * Devuelve una promesa con { id, opcion, votos: { nombre: id }, conteo: { id: n }, unanime, empate, rondas }.
   */
  function decision(d) {
    return new Promise((resuelve) => {
      const ops = d.opciones.slice(0, 4).map((o, i) => ({ ...o, letra: 'ABCD'[i] }));
      const votantes = d.votantes || normalizaMesa(leerMesa()).personas.map((p) => p.nombre);
      const secreto = d.voto !== false && d.voto !== 'ninguno' && votantes.length >= 2;
      let fase = 'leer', turno = 0, votos = [], elegida = null, rondas = 0, empate = false, conteo = {};

      const preg = h('h2', { class: 'k-dec__preg', tabindex: -1, text: d.pregunta });
      const cab = h('div', { class: 'k-panel k-dec__cab' }, h('div', { class: 'k-panel__placa' },
        d.sobre && h('p', { class: 'k-panel__sobre', text: d.sobre }),
        d.quien && h('p', { class: 'k-dec__quien', style: { '--pj': d.quien.color } }, h('b', { text: d.quien.nombre + ': ' }), d.quien.linea), preg));
      const huecoMeds = h('div', { class: 'k-dec__meds' });
      const gB = h('b'), gS = h('span'), gBot = h('div', { class: 'k-panel__pie', style: { margin: 0, flexWrap: 'nowrap' } });
      const asientos = votantes.map((n) => { const f = h('span', { class: 'k-ficha', text: inicial(n) }); return { n, f, el: h('div', { class: 'k-asiento' }, f, h('span', { text: n })) }; });
      const filaAs = h('div', { class: 'k-asientos', hidden: !secreto, 'aria-hidden': 'true' }, asientos.map((a) => a.el));
      const guia = h('div', { class: 'k-voto', role: 'status' }, filaAs, h('div', { class: 'k-voto__txt' }, gB, gS), gBot);
      const lista = h('div', { class: 'k-dec__ops', style: { '--n': ops.length }, role: 'group', 'aria-label': 'Opciones' });
      const abajo = h('div', { class: 'k-dec__abajo' }, guia, lista);
      for (const [i, o] of ops.entries()) {
        o.costos = costos(o.costo || o.efectos);
        o.votosEl = h('span', { class: 'k-op__votos', 'aria-hidden': 'true' });
        o.el = h('button', { class: 'k-op', type: 'button', style: { '--i': i }, onclick: () => elige(o),
          'aria-label': `Opción ${o.letra}: ${o.titulo}. ${o.texto || ''}` + (o.costos.length ? ' Costo: ' + o.costos.map((c) => c.nodo.textContent).join(', ') + '.' : '') },
          h('span', { class: 'k-op__tecla', 'aria-hidden': 'true', text: o.letra }), h('b', { class: 'k-op__tit', text: o.titulo }), o.texto && h('span', { class: 'k-op__txt', text: o.texto }),
          o.costos.length ? h('span', { class: 'k-op__costos' }, o.costos.map((c) => c.nodo)) : null, o.votosEl);
        lista.append(o.el);
      }
      const el = h('div', { class: 'k-dec', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Decisión de la mesa. ' + d.pregunta, data: { fase: 'leer' } },
        h('div', { class: 'k-dec__velo' }), h('div', { class: 'k-dec__banda k-dec__banda--a' }), h('div', { class: 'k-dec__banda k-dec__banda--b' }),
        h('p', { class: 'k-dec__pausa' }, ico('pausa'), 'La escena está en pausa. Decide la mesa.'),
        h('div', { class: 'k-dec__arriba' }, cab, huecoMeds), abajo);

      /* los medidores suben a la decisión para verse sobre el velo */
      let medsCasa = null;
      if (d.medidores?.el) { const m = d.medidores.el; medsCasa = { padre: m.parentNode, sig: m.nextSibling }; huecoMeds.append(m); }

      raiz.dataset.pausa = 'decision'; d.alPausar?.(true);
      capa.modal.append(el); entrar(el);
      const cierraCapa = abrirCapa(el, { foco: preg, alEsc: () => chispa(guia, 'cambio', T.lento), alTecla: (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input, textarea')) return false;
        const o = ops.find((x) => x.letra === e.key.toUpperCase()); if (!o || !activa(o)) return false; elige(o); return true;
      } });
      flechas(lista, '.k-op');
      decir('Decisión de la mesa. ' + d.pregunta);

      function activa(o) { return fase === 'voto' || fase === 'directo' || (fase === 'empate' && (o.el.dataset.estado === 'empate' || o.el.dataset.estado === 'elegida')); }
      function habilita() { for (const o of ops) { o.el.setAttribute('aria-disabled', !activa(o)); o.el.tabIndex = fase === 'cons' ? -1 : 0; } }
      function ponGuia(b, sub, botones = []) {
        gB.textContent = b; gS.textContent = sub || '';
        gBot.replaceChildren(...botones.map(boton)); gBot.hidden = !botones.length;
        chispa(guia, 'cambio', T.lento + 40); decir(b + '. ' + (sub || ''));
        const primero = gBot.querySelector('.k-btn'); if (primero) requestAnimationFrame(() => primero.focus({ preventScroll: true }));
      }
      const teclas = () => (ops.length === 2 ? 'A o B' : ops.length === 3 ? 'A, B o C' : 'A, B, C o D');

      function aLeer() {
        fase = 'leer'; el.dataset.fase = 'leer'; habilita();
        ponGuia('Lean las opciones y discutan', 'Después cada quien vota sin que los demás vean.', [{ texto: 'Empezar el voto secreto', tipo: 'prim', icono: 'candado', al: aVotar }]);
      }
      function aVotar() {
        fase = 'voto'; el.dataset.fase = 'voto'; turno = 0; votos = []; rondas++;
        for (const o of ops) { delete o.el.dataset.estado; o.votosEl.replaceChildren(); }
        for (const a of asientos) { delete a.el.dataset.estado; delete a.f.dataset.cara; a.f.replaceChildren(inicial(a.n)); }
        habilita(); turnoDe();
      }
      function turnoDe() {
        asientos.forEach((a, i) => { if (i === turno) a.el.dataset.estado = 'turno'; });
        ponGuia('Vota ' + votantes[turno], `Los demás voltean a otro lado. Clic en una opción o tecla ${teclas()}.`);
        preg.focus({ preventScroll: true });
      }
      async function elige(o) {
        if (!activa(o)) return;
        if (fase === 'voto') {
          votos.push(o.id); const a = asientos[turno];
          a.el.dataset.estado = 'voto'; a.f.replaceChildren(ico('check')); chispa(a.f, 'cae', T.lento);
          preg.focus({ preventScroll: true }); /* el foco no delata el voto */
          turno++;
          if (turno < votantes.length) { fase = 'cambio'; habilita(); ponGuia('Voto guardado', 'Sigue ' + votantes[turno] + '.'); await espera(850); fase = 'voto'; habilita(); turnoDe(); }
          else { fase = 'revela'; habilita(); ponGuia(votantes.length === 2 ? 'Ya votaron los dos' : `Ya votaron los ${votantes.length}`, 'Nadie sabe todavía qué ganó.', [{ texto: 'Revelar los votos', tipo: 'prim', al: revelar }]); }
        } else {
          elegida = o;
          for (const x of ops) { if (x === o) x.el.dataset.estado = 'elegida'; else if (fase === 'empate') { if (x.el.dataset.estado === 'elegida') x.el.dataset.estado = 'empate'; } else delete x.el.dataset.estado; }
          ponGuia('Eligieron ' + o.letra, o.titulo, [{ texto: 'Tomar esta decisión', tipo: 'prim', al: confirma }]);
        }
      }
      async function revelar() {
        fase = 'vuela'; habilita(); gBot.replaceChildren(); gBot.hidden = true;
        gB.textContent = 'Los votos'; gS.textContent = '';
        conteo = {};
        for (const [i, id] of votos.entries()) {
          const o = ops.find((x) => x.id === id), a = asientos[i];
          a.f.dataset.cara = ''; a.f.replaceChildren(o.letra); chispa(a.f, 'cae', T.lento);
          await espera(260);
          await volar(a.f, o.votosEl, capa.aviso, { fin: 0.76, arco: 50, dur: 480 });
          o.votosEl.append(h('span', { class: 'k-ficha k-ficha--chica', data: { cara: '' }, title: a.n, text: inicial(a.n) }));
          conteo[id] = (conteo[id] || 0) + 1; chispa(o.el, 'parpadeo', T.lento);
          await espera(180);
        }
        const max = Math.max(...Object.values(conteo)), primeras = ops.filter((o) => conteo[o.id] === max);
        if (primeras.length === 1) {
          elegida = primeras[0]; fase = 'gana'; empate = false;
          for (const o of ops) o.el.dataset.estado = o === elegida ? 'gana' : 'fuera';
          const unan = max === votantes.length;
          ponGuia(unan ? 'Decisión unánime: ' + elegida.letra : `Ganó ${elegida.letra} con ${max} de ${votantes.length} votos`,
            unan ? 'Todos coinciden. Digan en una frase por qué.' : 'Quien votó distinto dice por qué, en una frase. Luego decidan.',
            [{ texto: 'Tomar esta decisión', tipo: 'prim', al: confirma }, { texto: 'Votar otra vez', al: aVotar }]);
        } else {
          fase = 'empate'; empate = true; elegida = null;
          for (const o of ops) o.el.dataset.estado = primeras.includes(o) ? 'empate' : 'fuera';
          habilita();
          ponGuia('Empate entre ' + primeras.map((o) => o.letra).join(' y '), 'Platiquen un minuto y elijan una entre todos.', [{ texto: 'Votar otra vez', al: aVotar }]);
        }
        habilita();
      }
      async function confirma() {
        const o = elegida; if (!o) return;
        fase = 'cons'; el.dataset.fase = 'cons'; habilita();
        const mapa = Object.fromEntries(votantes.slice(0, votos.length).map((n, i) => [n, votos[i]]));
        const resumen = { id: o.id, opcion: o, votos: mapa, conteo, unanime: secreto ? conteo[o.id] === votantes.length : null, empate, rondas };
        reg('decision', { txt: `Decisión: ${d.pregunta} Eligieron ${o.letra}: ${o.titulo}` + (secreto ? (resumen.unanime ? ' (unánime)' : ` (${conteo[o.id] || 0} de ${votantes.length} votos)`) : ''), id: d.id, opcion: o.id, votos: mapa, unanime: resumen.unanime, empate, rondas });
        for (const x of ops) if (x !== o) x.el.dataset.estado = 'fuera';
        o.el.dataset.estado = 'gana';
        guia.hidden = true;
        if (d.consecuencia === false) { /* la consecuencia la cuenta la escena: solo se mueven los medidores y se cierra */
          const costo0 = o.costo || o.efectos;
          if (d.medidores && costo0) { d.medidores.cambiar(costo0, { desde: Object.fromEntries(o.costos.map((k) => [k.id, k.nodo])) }); await espera(1100); } else await espera(450);
          return cerrar();
        }
        let c = o.consecuencia || null;
        if (d.consecuencia) { try { c = (await d.consecuencia(o, resumen)) || c; } catch (e) { console.error(e); } }
        const costo = o.costo || o.efectos;
        if (d.medidores && costo) d.medidores.cambiar(costo, { desde: Object.fromEntries(o.costos.map((k) => [k.id, k.nodo])) });
        const sigue = boton({ texto: d.textoSeguir || 'Seguir con el caso', tipo: 'prim', tam: 'grande', icono: 'seguir', al: cerrar });
        const cons = h('section', { class: 'k-panel k-cons', data: { acento: 'x', calidad: c?.calidad }, role: 'status' }, h('div', { class: 'k-panel__placa' },
          h('p', { class: 'k-panel__sobre', text: CALIDAD[c?.calidad] || 'Lo que pasó' }), h('h3', { class: 'k-panel__tit', text: c?.titulo || o.titulo }),
          c?.texto && h('p', { class: 'k-panel__txt', text: c.texto }),
          o.costos.length ? h('div', { class: 'k-op__costos' }, o.costos.map((k) => k.nodo.cloneNode(true))) : null,
          h('footer', { class: 'k-panel__pie' }, sigue)));
        await espera(d.medidores && costo ? 500 : 120);
        abajo.append(cons); entrar(cons);
        decir((CALIDAD[c?.calidad] || 'Lo que pasó') + '. ' + (c?.texto || ''));
        requestAnimationFrame(() => sigue.focus({ preventScroll: true }));
        async function cerrar() {
          cierraCapa();
          await salir(el, T.cine);
          if (medsCasa) medsCasa.padre?.insertBefore(d.medidores.el, medsCasa.sig?.parentNode === medsCasa.padre ? medsCasa.sig : null);
          delete raiz.dataset.pausa; d.alPausar?.(false); tObst = 0;
          resuelve(resumen);
        }
      }

      if (secreto) aLeer();
      else { fase = 'directo'; el.dataset.fase = 'leer'; habilita(); ponGuia('Elijan una opción', `Clic o tecla ${teclas()}.`); requestAnimationFrame(() => ops[0].el.focus({ preventScroll: true })); }
    });
  }

  /* ── Subtítulos y cinemática ── */
  const cineEl = h('div', { class: 'k-cine' }, h('div', { class: 'k-cine__banda k-cine__banda--a' }), h('div', { class: 'k-cine__banda k-cine__banda--b' }));
  capa.cine.append(cineEl);
  let subEl = null, subTok = 0;
  /**
   * Subtítulo con el nombre de quien habla. d: { quien, texto, color, dur (ms), queda: true para dejarlo hasta el siguiente }
   * Devuelve una promesa que se cumple cuando termina su tiempo de lectura. subtitulo(null) lo quita.
   */
  function subtitulo(d) {
    const tok = ++subTok;
    if (!d || !d.texto) { if (subEl) { const e = subEl; subEl = null; salir(e); } return Promise.resolve(); }
    const dur = d.dur ?? acota(d.texto.length * 52 + 900, 1700, 8500);
    const p = h('p', null, d.quien && h('b', { text: d.quien + ': ' }));
    const trozos = d.texto.split(/(\s+)/).filter(Boolean), n = trozos.filter((w) => /\S/.test(w)).length;
    let i = 0;
    for (const w of trozos) p.append(/\S/.test(w) ? h('span', { class: 'k-w', style: { '--i': i++ }, text: w }) : ' ');
    p.style.setProperty('--paso', acota((dur * 0.5) / Math.max(1, n), 24, 95).toFixed(0) + 'ms');
    const el = h('div', { class: 'k-subs', style: { '--pj': d.color } }, p);
    if (subEl) subEl.remove();
    subEl = el; capa.cine.append(el); entrar(el);
    if (!d.mudo) decir((d.quien ? d.quien + ': ' : '') + d.texto);
    return new Promise((res) => {
      let listo = false;
      const fin = () => { if (listo) return; listo = true; clearTimeout(tm); if (tok === subTok && !d.queda) { subEl = null; salir(el); } res(); };
      const tm = setTimeout(fin, dur);
      p.title = 'Clic para seguir'; p.addEventListener('click', fin); /* quien ya leyó no espera */
    });
  }
  let rotuloEl = null, tituloEl = null, saltarEl = null, cierraSaltar = null;
  const cine = {
    /** Entra a modo cine: bandas, sin barra ni puntos. o: { rotulo, sub, alSaltar, textoSaltar, bandas: false si las franjas ya las pinta el motor } */
    entrar(o = {}) {
      raiz.dataset.modo = 'cine';
      if (o.bandas === false) raiz.dataset.bandas = 'no'; else delete raiz.dataset.bandas;
      if (o.rotulo) cine.rotulo(o.rotulo, o.sub);
      cine._quitaSaltar();
      if (o.alSaltar) {
        saltarEl = boton({ texto: o.textoSaltar || 'Saltar la escena', icono: 'saltar', tecla: 'Esc', al: () => o.alSaltar() });
        saltarEl.classList.add('k-saltar'); cineEl.append(saltarEl); entrar(saltarEl);
        cierraSaltar = abrirCapa(saltarEl, { alEsc: () => o.alSaltar(), trampa: false, foco: saltarEl });
      }
      return cine;
    },
    _quitaSaltar() { if (saltarEl) { salir(saltarEl); saltarEl = null; } if (cierraSaltar) { cierraSaltar(); cierraSaltar = null; } },
    /** Sale del modo cine y limpia rótulo, título y subtítulo. */
    salir() { delete raiz.dataset.modo; cine.rotulo(null); cine._quitaSaltar(); if (tituloEl) { salir(tituloEl, T.lento); tituloEl = null; } subtitulo(null); return cine; },
    /** Rótulo de lugar arriba a la izquierda. rotulo(null) lo quita. */
    rotulo(texto, sub) {
      if (rotuloEl) { salir(rotuloEl); rotuloEl = null; }
      if (texto) { rotuloEl = h('p', { class: 'k-rotulo' }, h('b', { text: texto }), sub && h('span', { text: sub })); cineEl.append(rotuloEl); entrar(rotuloEl); decir(texto + (sub ? '. ' + sub : '')); }
      return cine;
    },
    /** Título grande de apertura. o: { sobre, titulo, sub, dur }. Devuelve una promesa que se cumple cuando se va. */
    titulo(o) {
      if (tituloEl) { tituloEl.remove(); tituloEl = null; }
      if (!o) return Promise.resolve();
      const el = (tituloEl = h('div', { class: 'k-titulo' }, o.sobre && h('span', { text: o.sobre }), h('b', { text: o.titulo }), o.sub && h('em', { text: o.sub })));
      cineEl.append(el); entrar(el); decir([o.sobre, o.titulo, o.sub].filter(Boolean).join('. '));
      if (o.dur === 0) return Promise.resolve();
      return new Promise((res) => setTimeout(() => { if (tituloEl === el) { tituloEl = null; salir(el, T.lento).then(res); } else res(); }, o.dur ?? 3600));
    },
    activo: () => raiz.dataset.modo === 'cine',
    /**
     * Manejadores listos para el cine del kit 3D: crearCine(mundo, { actores, voz, ...hud.cine.manejadores({ saltar: () => cine3d.saltar() }) }).
     * o: { saltar, bandas: true si las franjas las pinta el HUD (por omisión las pinta el motor), colores: { idActor: color }, medidores, votantes, voto,
     *      consecuencia (igual que en decision; false por omisión: la consecuencia la actúa la escena), alInicio, alFin(r), alDecision(d, resumen) }
     */
    manejadores(o = {}) {
      return {
        alInicio() { cine.entrar({ bandas: o.bandas === true, alSaltar: o.saltar }); o.alInicio?.(); },
        alFin(r) { cine.salir(); o.alFin?.(r); },
        alRotulo(r) { cine.rotulo(r ? r.titulo : null, r ? r.sub : null); },
        alLinea(l) { subtitulo(l && l.texto ? { quien: l.nombre || l.quien, texto: l.texto, color: o.colores?.[l.quien], queda: true, dur: 3600000 } : null); },
        alDecision(d) {
          return decision({ id: d.id, sobre: d.sobre, quien: d.quienDice, pregunta: d.pregunta, voto: d.voto ?? o.voto, votantes: d.votantes || o.votantes, medidores: o.medidores,
            consecuencia: d.consecuencia ?? o.consecuencia ?? false,
            opciones: (d.opciones || []).map((op) => ({ ...op, titulo: op.titulo || op.texto, texto: op.titulo ? op.texto : op.nota })),
          }).then((r) => { o.alDecision?.(d, r); return r.id; });
        },
      };
    },
  };

  /* ── Entrevista en escena ── */
  const RUBRICA = [
    { id: 'abierta', nombre: 'Pregunta abierta', si: 'Dejaron hablar: hubo preguntas de qué, cómo y cuánto.', no: 'Todas se contestaban con sí o no.' },
    { id: 'sinCulpa', nombre: 'Sin buscar culpable', si: 'Nadie quedó señalado.', no: 'Una pregunta sonó a culpa y la persona se cerró.' },
    { id: 'evidencia', nombre: 'Pide evidencia', si: 'Pidieron ver el dato, el registro o el método.', no: 'Se quedaron con lo dicho. Faltó pedir verlo.' },
    { id: 'seguimiento', nombre: 'Da seguimiento', si: 'Siguieron el hilo de una respuesta.', no: 'Cada pregunta empezó de cero.' },
  ];
  const palabras = (t) => new Set(String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 4));
  /**
   * o: { personaje: { id, nombre, rol, color, ancla }, confianza: { valor, max, umbral }, titulo, apertura: { titulo, texto },
   *      opciones: [{ id, texto, tipo: 'abierta'|'cerrada'|'culpa'|'evidencia', pista, sigue }], mostrarTipo: 'siempre'|'despues', libre: true,
   *      alPreguntar: async ({ id, texto, tipo, libre, n, sigue }) => ({ lineas: [texto], confianza, lectura: { titulo, texto, tono }, evidencias: [código], por, opciones, sigue, fin }),
   *      alDecir: async (texto, personaje) => {} (para la voz), clasificar(texto), rubrica: true, zona, mesa: 'Mesa 2', alTerminar(resumen) }
   * Devuelve { fin: promesa con el resumen, preguntar, opciones, confianza, lectura, terminar, cerrar }.
   */
  function entrevista(o = {}) {
    const pj = o.personaje || {}, hist = [], max = o.confianza?.max ?? 4, umbral = o.confianza?.umbral;
    let conf = null, ocupada = false, cerrada = false, ultima = '', lect = null, rub = null, finRes, ctrl = null;
    const fin = new Promise((r) => { finRes = r; });
    const clasifica = o.clasificar || clasificarPregunta, verTipo = o.mostrarTipo === 'siempre';

    const segs = Array.from({ length: max }, (_, i) => h('i', { data: { umbral: umbral != null && i === umbral - 1 && umbral < max ? '' : null } }));
    const confTxt = h('span');
    const confEl = h('div', { class: 'k-conf', role: 'meter', 'aria-label': 'Confianza de ' + (pj.nombre || 'la persona'), 'aria-valuemin': 0, 'aria-valuemax': max }, segs, confTxt);
    const plato = h('div', { class: 'k-plato', style: { '--pj': pj.color } }, h('b', { text: pj.nombre || '' }), pj.rol && h('span', { class: 'k-plato__rol', text: pj.rol }), confEl,
      h('span', { class: 'k-plato__puntos', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
    let platoCtrl;
    if (pj.ancla) platoCtrl = anclar(plato, { ancla: pj.ancla, lado: o.ladoPlato || 'arriba', dist: o.distPlato ?? 44 });
    else { const caja = h('div', { class: 'k-panel' }, plato); zona('izq-abajo').append(caja); entrar(caja); platoCtrl = { quitar: () => salir(caja) }; }
    function ponConfianza(v, silencio) {
      v = acota(Math.round(v), 0, max); const antes = conf; conf = v;
      segs.forEach((sg2, i) => { const on = i < v; if (on && antes != null && i >= antes) chispa(sg2, 'nuevo', T.lento); poner(sg2, 'on', on); });
      confTxt.textContent = `Confianza ${v} de ${max}`; confEl.setAttribute('aria-valuenow', v);
      if (antes != null && v !== antes && !silencio) { plato.dataset.cambio = v > antes ? 'sube' : 'baja'; clearTimeout(plato._kc); plato._kc = setTimeout(() => delete plato.dataset.cambio, T.lento + 400); decir(`La confianza de ${pj.nombre} ${v > antes ? 'sube' : 'baja'} a ${v} de ${max}`); }
      return ctrl;
    }
    ponConfianza(o.confianza?.valor ?? 0, true);

    const lista = h('div', { class: 'k-ent__pregs', role: 'group', 'aria-label': 'Preguntas sugeridas' });
    const campo = h('input', { class: 'k-campo', type: 'text', placeholder: 'Escriban su pregunta', 'aria-label': 'Pregunta libre para ' + (pj.nombre || 'la persona'), maxlength: 220, autocomplete: 'off' });
    const clasif = h('p', { class: 'k-ent__clasif', 'aria-live': 'polite' });
    const bEnviar = boton({ texto: 'Preguntar', tipo: 'prim', icono: 'enviar' }); bEnviar.type = 'submit';
    const libre = o.libre === false ? null : h('form', { class: 'k-ent__libre', onsubmit: (e) => { e.preventDefault(); const t = campo.value.trim(); if (t.length < 3) return; campo.value = ''; clasif.replaceChildren(); preguntar({ texto: t, libre: true }); } }, campo, clasif, bEnviar);
    const cuenta = h('span'), bFin = boton({ texto: 'Terminar la entrevista', tam: 'chico', al: () => terminar() });
    const cuerpo = h('div', { class: 'k-ent' }, lista, libre, h('div', { class: 'k-ent__fin' }, cuenta, bFin));
    const p = panel({ zona: o.zona || 'der-arriba', titulo: o.titulo || `¿Cómo le preguntan a ${pj.nombre}?`, nodo: cuerpo });
    flechas(lista, '.k-preg', { cols: 1 });
    function chipTipo(tipo, pista) {
      const Tp = TIPOS_PREGUNTA[tipo]; if (!Tp) return pista ? h('span', { class: 'k-tipo', text: pista }) : null;
      return h('span', { class: 'k-tipo', data: { tipo } }, ico(Tp.icono), h('b', { text: Tp.nombre + (pista ? '.' : '') }), pista || '');
    }
    campo.addEventListener('input', () => {
      const t = campo.value.trim(), tipo = t.length > 5 && verTipo ? clasifica(t) : null;
      clasif.replaceChildren(...(tipo && TIPOS_PREGUNTA[tipo] ? ['Suena a', chipTipo(tipo)] : []));
    });
    function ponOpciones(ops) {
      lista.replaceChildren();
      (ops || []).forEach((q, i) => {
        const usada = hist.some((x) => x.id != null && x.id === q.id);
        const b = h('button', { class: 'k-preg', type: 'button', data: { tipo: verTipo || usada ? q.tipo : null, usada: usada ? '' : null }, onclick: () => preguntar(q, b) },
          h('b', { text: q.texto }), verTipo || usada ? chipTipo(q.tipo, q.pista) : q.pista && h('span', { class: 'k-tipo', text: q.pista }));
        lista.append(b);
        if (!quieto()) { b.dataset.k = 'entra'; setTimeout(() => { if (b.isConnected) b.dataset.k = 'dentro'; }, 60 + i * 70); }
      });
      tObst = 0; return ctrl;
    }
    function ponLectura(l) {
      if (!l) { lect?.cerrar(); lect = null; return ctrl; }
      const d = { titulo: l.titulo, texto: l.texto };
      if (lect) { lect.poner(d); lect.el.dataset.acento = l.tono === 'mal' ? 'rojo' : l.tono === 'ok' ? 'verde' : 'amarillo'; lect.golpe(); }
      else lect = panel({ zona: 'izq-arriba', ...d, acento: l.tono === 'mal' ? 'rojo' : l.tono === 'ok' ? 'verde' : 'amarillo', vivo: true });
      return ctrl;
    }
    function pintaCuenta() { const n = hist.length; cuenta.textContent = n === 0 ? 'Aún no preguntan nada.' : n === 1 ? 'Llevan 1 pregunta.' : `Llevan ${n} preguntas.`; bFin.disabled = n === 0; }
    async function preguntar(q, b) {
      if (ocupada || cerrada) return;
      ocupada = true; poner(cuerpo, 'ocupada', true); poner(plato, 'piensa', true);
      const tipo = q.tipo || clasifica(q.texto) || 'cerrada';
      let sigue = q.sigue ?? (hist.length > 0 && [...palabras(q.texto)].some((w) => palabras(ultima).has(w)));
      const item = { id: q.id ?? null, texto: q.texto, tipo, libre: !!q.libre, sigue: !!sigue };
      hist.push(item); pintaCuenta();
      reg('entrevista', { con: pj.nombre, pregunta: q.texto, tipo, libre: !!q.libre });
      if (b) { b.dataset.usada = ''; b.dataset.tipo = tipo; if (!verTipo) b.querySelector('.k-tipo')?.replaceWith(chipTipo(tipo, q.pista)); }
      subtitulo({ quien: o.mesa || 'Ustedes', texto: q.texto, dur: 1500, mudo: true });
      let r = null;
      try { r = await o.alPreguntar?.({ ...q, tipo, n: hist.length, sigue: !!sigue }); } catch (e) { console.error(e); }
      r = r || {};
      if (r.sigue != null) item.sigue = !!r.sigue;
      if (r.tipo) item.tipo = r.tipo;
      poner(plato, 'piensa', false);
      if (r.confianza != null) ponConfianza(r.confianza);
      if (r.lectura) ponLectura(r.lectura);
      for (const l of [].concat(r.lineas ?? r.texto ?? [])) {
        if (cerrada) break;
        ultima = typeof l === 'string' ? l : l.texto;
        await Promise.all([subtitulo({ quien: pj.nombre, color: pj.color, texto: ultima, dur: l.dur }), Promise.resolve(o.alDecir?.(ultima, pj)).catch(() => {})]);
      }
      if (!cerrada) for (const cod of r.evidencias || []) await evidencia.ganar(cod, { por: r.por });
      if (r.opciones && !cerrada) ponOpciones(r.opciones);
      ocupada = false; poner(cuerpo, 'ocupada', false);
      if (r.fin && !cerrada) terminar();
      else if (!cerrada && b && document.activeElement === document.body) (lista.querySelector('.k-preg:not([data-usada])') || campo)?.focus?.({ preventScroll: true });
    }
    function resumen() {
      const R = { abierta: hist.some((q) => q.tipo === 'abierta'), sinCulpa: hist.length > 0 && !hist.some((q) => q.tipo === 'culpa'), evidencia: hist.some((q) => q.tipo === 'evidencia'), seguimiento: hist.some((q) => q.sigue) };
      return { personaje: pj.id ?? pj.nombre, preguntas: hist.slice(), rubrica: R, puntos: Object.values(R).filter(Boolean).length, confianza: conf };
    }
    function terminar() {
      if (cerrada || rub) return;
      const res = resumen();
      reg('entrevista', { con: pj.nombre, pregunta: `cierre con ${res.puntos} de 4 en cómo preguntaron (${hist.length} ${hist.length === 1 ? 'pregunta' : 'preguntas'})`, rubrica: res.rubrica, puntos: res.puntos, confianza: conf });
      if (o.rubrica === false) return cerrar();
      const filas = RUBRICA.map((f) => h('div', { class: 'k-rub__fila', data: { ok: res.rubrica[f.id] ? 'si' : 'no', k: 'entra' } }, h('span', { class: 'k-rub__marca' }, ico(res.rubrica[f.id] ? 'check' : 'cerrar')), h('b', { text: f.nombre }), h('span', { text: res.rubrica[f.id] ? f.si : f.no })));
      const falta = RUBRICA.filter((f) => !res.rubrica[f.id]).map((f) => f.nombre.toLowerCase());
      const total = h('p', { class: 'k-rub__total' }, h('b', { text: `${res.puntos} de 4` }), h('span', { text: falta.length ? 'Para la próxima: ' + falta.join(', ') + '.' : 'Así se entrevista en el gemba.' }));
      p.cerrar(); subtitulo(null);
      rub = panel({ zona: o.zona || 'der-arriba', superficie: 'papel', sobre: 'Entrevista con ' + (pj.nombre || ''), titulo: 'Cómo preguntaron', nodo: h('div', { role: 'status' }, filas, total),
        acciones: [{ texto: 'Cerrar la entrevista', tipo: 'prim', al: () => cerrar() }] });
      filas.forEach((f, i) => setTimeout(() => { f.dataset.k = 'dentro'; }, quieto() ? 0 : 260 + i * 300));
      requestAnimationFrame(() => rub.el.querySelector('.k-btn')?.focus({ preventScroll: true }));
      decir(`Cómo preguntaron: ${res.puntos} de 4.`);
    }
    function cerrar() {
      if (cerrada) return fin; cerrada = true;
      const res = resumen();
      p.cerrar(); rub?.cerrar(); lect?.cerrar(); platoCtrl.quitar(); subtitulo(null);
      o.alTerminar?.(res); finRes(res);
      return fin;
    }
    ctrl = { fin, el: p.el, plato, preguntar: (q) => preguntar(typeof q === 'string' ? { texto: q, libre: true } : q), opciones: ponOpciones, confianza: ponConfianza, lectura: ponLectura, terminar, cerrar, historial: () => hist.slice() };
    ponOpciones(o.opciones); pintaCuenta();
    if (o.apertura) ponLectura(o.apertura);
    return ctrl;
  }

  /* ── Muelle: accesos abajo a la izquierda (libreta, herramientas, instrumentos del caso) ── */
  const muelleBotones = new Map();
  const muelle = {
    /** it: { id, icono, texto, cuenta, al }. Devuelve { el, cuenta(n, premio), quitar() }. Volver a llamar con el mismo id lo actualiza. */
    poner(it) {
      if (!muelleEl) { muelleEl = h('nav', { class: 'k-muelle', 'aria-label': 'Herramientas de la mesa' }); capa.hud.append(muelleEl); capa.hud.dataset.muelle = ''; entrar(muelleEl); }
      let c = muelleBotones.get(it.id);
      if (c) { c.cuenta(it.cuenta); return c; }
      const el = boton({ texto: it.texto, icono: it.icono, cuenta: it.cuenta ?? null, titulo: it.titulo, al: () => it.al?.(c) }); el.dataset.id = it.id; if (!it.titulo) el.title = it.texto;
      muelleEl[it.primero ? 'prepend' : 'append'](el); tObst = 0;
      c = {
        el,
        cuenta: (n, premio) => { let k = el.querySelector('.k-btn__cuenta'); if (n == null) { k?.remove(); return c; } if (!k) { k = h('span', { class: 'k-btn__cuenta' }); el.append(k); } k.textContent = n; if (premio) chispa(el, 'premio', 1150); return c; },
        quitar: () => { el.remove(); muelleBotones.delete(it.id); if (!muelleBotones.size) { muelleEl.remove(); muelleEl = null; delete capa.hud.dataset.muelle; } },
      };
      muelleBotones.set(it.id, c);
      return c;
    },
    quitar: (id) => muelleBotones.get(id)?.quitar(),
  };

  /* ── Evidencias y expediente ── */
  let expedienteCtrl = null, libretaCtrl = null, sombrasCtrl = null;
  const horaCorta = () => new Date().toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
  function datosEv(cod) {
    const E = expedienteCtrl?._datos || window.DM_CASO?.evidencias || {}, claves = Object.keys(E), d = E[cod];
    if (!d) return null;
    return { codigo: cod, titulo: d.titulo, origen: d.origen, texto: d.texto, caja: expedienteCtrl?._caja || NOMBRE_NIVEL[nivel()] || '' };
  }
  const evidencia = {
    /** Devuelve el nodo de la tarjeta. cod: 'E10' o un objeto de datos. */
    tarjeta: (cod, o) => tarjetaEvidencia(typeof cod === 'string' ? datosEv(cod) || { codigo: cod, falta: true } : cod, o),
    /**
     * «La ganaron»: muestra la tarjeta, avisa «Saquen la tarjeta E10 de su caja», la anota en el registro y la guarda en el expediente.
     * o: { por: 'al preguntarle a Don Chuy por el extractor', mesa, hora }. Promesa: true si era nueva.
     */
    ganar(cod, o = {}) {
      return new Promise((res) => {
        const d = typeof cod === 'string' ? datosEv(cod) : cod;
        if (!d) { console.warn('[hud] evidencia sin datos:', cod); return res(false); }
        if (expedienteCtrl?.tiene(d.codigo) || (evEnCurso.has(d.codigo) && !o.deRegistro)) return res(false);
        evEnCurso.add(d.codigo);
        /* el registro manda: si existe, la evidencia se guarda ahí (y viaja al tablero del facilitador) */
        try { if (o.deRegistro) { /* ya está en el registro */ } else if (window.DM_REG?.registrarEv) window.DM_REG.registrarEv([d.codigo], o.origen || 'caso'); else reg('evidencia', { codigo: d.codigo, titulo: d.titulo, por: o.por || '' }); } catch (e) { /* el registro es opcional */ }
        const carta = h('div', { class: 'k-gana__carta' }, h('span', { class: 'k-ev-sombra' }, tarjetaEvidencia(d)));
        const listo = boton({ texto: 'Ya está en la mesa', tipo: 'prim', tam: 'grande', icono: 'check', al: () => cerrar() });
        const mesaTxt = o.mesa || normalizaMesa(leerMesa()).nombre;
        const el = h('div', { class: 'k-gana', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Evidencia ganada: ${d.codigo}, ${d.titulo}` }, h('div', { class: 'k-gana__velo' }), carta,
          h('section', { class: 'k-panel k-gana__aviso', data: { acento: 'amarillo' } }, h('div', { class: 'k-panel__placa' },
            h('p', { class: 'k-panel__sobre', text: 'En el registro, ' + (o.hora || horaCorta()) }),
            h('h2', { class: 'k-panel__tit', text: o.titulo || 'Ganaron la evidencia ' + d.codigo }),
            h('p', { class: 'k-panel__txt', text: o.texto || (mesaTxt ? mesaTxt + ' la ganó' : 'La ganaron') + (o.por ? ' ' + o.por : '') + '.' }),
            h('p', { class: 'k-gana__orden' }, 'Saquen la tarjeta ', h('b', { text: d.codigo }), ' de su caja.'),
            h('footer', { class: 'k-panel__pie' }, listo))));
        capa.modal.append(el); entrar(el);
        const cierraCapa = abrirCapa(el, { foco: listo, alEsc: () => cerrar() });
        decir(`Ganaron la evidencia ${d.codigo}: ${d.titulo}. Saquen la tarjeta ${d.codigo} de su caja.`);
        let ya = false;
        async function cerrar() {
          if (ya) return; ya = true; cierraCapa();
          const vuelo = volar(carta, barraCtrl?.botones.expediente, capa.aviso, { fin: 0.12, arco: 30, dur: 640 });
          carta.style.visibility = 'hidden'; salir(el, T.lento);
          await vuelo;
          expedienteCtrl?.ganar(d.codigo, true);
          if (!o.deRegistro) evEnCurso.delete(d.codigo);
          res(true);
        }
      });
    },
  };

  /**
   * Expediente: cajón lateral con las tarjetas ganadas y las que faltan.
   * o: { evidencias: { E01: { titulo, origen, texto } } (si falta, DM_CASO.evidencias), ganadas: [códigos], caja: 'Yellow', grupos: [{ nombre, ids }], titulo, alAbrir(código) }
   */
  function expediente(o = {}) {
    const E = o.evidencias || window.DM_CASO?.evidencias || {}, claves = Object.keys(E), caja = o.caja || NOMBRE_NIVEL[nivel()] || '';
    let delRegistro = []; try { delRegistro = window.DM_REG?.evidencias?.() || []; } catch (e) { delRegistro = []; }
    const ganadas = new Set((o.ganadas || delRegistro).filter((c) => E[c]));
    const nuevas = new Set(); let cajon = null;
    const cuenta = (premio) => barraCtrl?.expediente(ganadas.size, null, premio);
    const dato = (cod) => ({ codigo: cod, ...E[cod], caja });
    function rejilla() {
      if (!claves.length) return vacio({ icono: 'expediente', titulo: 'Este caso todavía no tiene evidencias', texto: 'Aparecerán aquí cuando el caso las cargue.' });
      if (!ganadas.size) return vacio({ icono: 'expediente', titulo: 'Todavía no hay evidencias', texto: 'Se ganan en la planta: observando, midiendo y preguntando.' });
      const cont = h('div');
      for (const g of o.grupos || [{ nombre: null, ids: claves }]) {
        const ids = g.ids.filter((c) => ganadas.has(c)); if (!ids.length) continue;
        const rej = h('div', { class: 'k-exp__rejilla' });
        for (const cod of ids) {
          const tiene = ganadas.has(cod);
          rej.append(h('button', { class: 'k-exp__celda', type: 'button', data: { nueva: nuevas.has(cod) ? '' : null, cod }, 'aria-disabled': tiene ? null : 'true', 'aria-label': tiene ? `${cod}: ${pulir(E[cod].titulo, { corto: true })}. Abrir la tarjeta` : `${cod}: todavía no la ganan`,
            onclick: () => (tiene ? ver(cod) : aviso({ tono: 'info', titulo: 'Esa todavía no la ganan', texto: `La ${cod} se gana en la planta: observando, midiendo o preguntando.` })) },
            h('span', { class: 'k-ev-sombra' }, tarjetaEvidencia(tiene ? dato(cod) : { codigo: cod, falta: true }, { tam: 'mini' }))));
        }
        flechas(rej, '.k-exp__celda', { cols: () => { const f = [...rej.children]; return f.filter((x) => x.offsetTop === f[0].offsetTop).length; } });
        cont.append(h('section', { class: 'k-exp__grupo' }, g.nombre && h('h3', null, g.nombre), rej));
      }
      return cont;
    }
    function pinta(foco) {
      if (!cajon) return;
      cajon.titulo(o.titulo || 'Expediente de la mesa'); cajon.cuerpo.replaceChildren(rejilla()); cajon.acciones([]);
      if (foco) requestAnimationFrame(() => cajon?.cuerpo.querySelector(`[data-cod="${foco}"]`)?.focus({ preventScroll: true }));
    }
    function ver(cod) {
      if (!cajon) abrir();
      const det = h('div', { class: 'k-exp__detalle' }, h('span', { class: 'k-ev-sombra' }, tarjetaEvidencia(dato(cod))));
      cajon.titulo(cod + ', ' + pulir(E[cod].titulo, { corto: true })); cajon.cuerpo.replaceChildren(det); entrar(det); cajon.cuerpo.scrollTop = 0;
      cajon.acciones([{ texto: 'Volver al expediente', icono: 'atras', al: () => pinta(cod) }]);
      requestAnimationFrame(() => cajon?.el.querySelector('.k-cajon__pie .k-btn')?.focus({ preventScroll: true }));
      o.alAbrir?.(cod);
    }
    function abrir(cod) {
      if (!cajon) cajon = detalle({ lado: 'der', alto: 'lleno', sobre: 'Caja ' + caja, titulo: o.titulo || 'Expediente de la mesa', clase: 'k-exp', alCerrar: () => { cajon = null; nuevas.clear(); } });
      if (cod && ganadas.has(cod)) ver(cod); else pinta();
      return ctrl;
    }
    const ctrl = (expedienteCtrl = {
      abrir, ver,
      cerrar: () => cajon?.cerrar(),
      alternar: () => (cajon ? cajon.cerrar() : abrir()),
      /** La agrega sin la ceremonia (para restaurar el avance). Con premio=true hace brincar el botón. */
      ganar: (cod, premio) => { if (!E[cod] || ganadas.has(cod)) return false; ganadas.add(cod); nuevas.add(cod); cuenta(premio); if (cajon) pinta(); o.alGanar?.(cod); return true; },
      tiene: (cod) => ganadas.has(cod),
      ganadas: () => [...ganadas],
      faltan: () => claves.filter((c) => !ganadas.has(c)),
      _datos: E, _caja: caja, _cuenta: () => cuenta(false),
    });
    cuenta(false);
    return ctrl;
  }

  /* ── Libreta de gemba ── */
  /**
   * o: { notas: [{ texto, tipo: 'hecho'|'opinion', punto: { id, nombre, ancla }, quien, hora }], alIr(punto, nota), alCambiar(notas), muelle: false para no poner el botón }
   * Devuelve { anotar(nota), abrir(), cerrar(), alternar(), notas() }.
   */
  function libreta(o = {}) {
    let cajon = null, filtro = 'todas', serie = 0;
    const norma = (n) => ({ id: n.id ?? 'n' + ++serie, texto: n.texto, tipo: n.tipo === 'hecho' || n.tipo === 'opinion' ? n.tipo : null, punto: n.punto || null, quien: n.quien || '', hora: n.hora || horaPlanta || horaCorta() });
    const notas = (o.notas || []).map(norma), nuevas = new Set();
    const NOM = { hecho: 'Hecho', opinion: 'Opinión' };
    const bot = o.muelle === false ? null : muelle.poner({ id: 'libreta', icono: 'libreta', texto: 'Libreta', cuenta: notas.length, al: () => ctrl.alternar() });
    function cuentas() { const hh = notas.filter((n) => n.tipo === 'hecho').length, oo = notas.filter((n) => n.tipo === 'opinion').length, ss = notas.length - hh - oo; return { hh, oo, ss }; }
    function fila(n) {
      const chip = h('button', { class: 'k-chip k-nota__tipo', type: 'button', data: { tono: n.tipo === 'hecho' ? 'ok' : n.tipo === 'opinion' ? 'alerta' : 'sin' },
        'aria-label': n.tipo ? `Marcada como ${NOM[n.tipo].toLowerCase()}. Cambiar a ${n.tipo === 'hecho' ? 'opinión' : 'hecho'}` : 'Sin clasificar. Marcar como hecho',
        onclick: () => { n.tipo = n.tipo === 'hecho' ? 'opinion' : 'hecho'; o.alCambiar?.(notas.slice()); pinta(n.id); } }, ico(n.tipo === 'opinion' ? 'opinion' : 'hecho'), n.tipo ? NOM[n.tipo] : 'Sin clasificar');
      const lugar = n.punto?.nombre && (o.alIr ? h('button', { class: 'k-nota__punto', type: 'button', onclick: () => o.alIr(n.punto, n) }, ico('ubicacion'), 'Ver en la planta: ' + n.punto.nombre) : h('span', { class: 'k-nota__punto' }, ico('ubicacion'), n.punto.nombre));
      const oculta = (filtro === 'hechos' && n.tipo !== 'hecho') || (filtro === 'opiniones' && n.tipo !== 'opinion');
      return h('li', { class: 'k-nota', data: { id: n.id, nueva: nuevas.has(n.id) ? '' : null, oculta: oculta ? '' : null } }, chip, h('span', { class: 'k-nota__hora', text: [n.quien, n.hora].filter(Boolean).join(', ') }), h('p', { class: 'k-nota__txt', text: n.texto }), lugar);
    }
    function pinta(focoId) {
      if (!cajon) return;
      const c = cuentas();
      const seg = segmentos({ etiqueta: 'Qué notas ver', valor: filtro, opciones: [{ id: 'todas', texto: 'Todas', sub: String(notas.length) }, { id: 'hechos', texto: 'Hechos', sub: String(c.hh) }, { id: 'opiniones', texto: 'Opiniones', sub: String(c.oo) }], al: (v) => { filtro = v; pinta(); } });
      const cuerpo = notas.length
        ? h('div', null, h('div', { class: 'k-lib__resumen' }, seg.el, c.ss ? h('span', { class: 'k-lib__cuenta', text: c.ss === 1 ? 'Falta clasificar 1 nota.' : `Faltan clasificar ${c.ss} notas.` }) : null), h('ol', null, notas.slice().reverse().map(fila)))
        : vacio({ icono: 'libreta', titulo: 'La libreta está vacía', texto: 'Anoten lo que ven en cada punto de la planta. Un hecho se puede comprobar; una opinión, todavía no.' });
      cajon.cuerpo.replaceChildren(cuerpo);
      if (focoId) cajon.cuerpo.querySelector(`[data-id="${focoId}"] .k-nota__tipo`)?.focus({ preventScroll: true });
      setTimeout(() => nuevas.clear(), 1900);
    }
    const ctrl = (libretaCtrl = {
      /** Anota un hecho u opinión ligado a un punto de la planta. */
      anotar(n) {
        const x = norma(n); notas.push(x); nuevas.add(x.id);
        reg('nota', { txt: (x.tipo ? NOM[x.tipo] + ': ' : 'Nota: ') + x.texto + (x.punto?.nombre ? ' (' + x.punto.nombre + ')' : ''), tipo: x.tipo, punto: x.punto?.id ?? x.punto?.nombre ?? null });
        o.alCambiar?.(notas.slice());
        if (cajon) pinta();
        else if (bot && n.vuela?.isConnected) volar(n.vuela, bot.el, capa.aviso, { fin: 0.1, dur: 600 }).then(() => bot.cuenta(notas.length, true));
        bot?.cuenta(notas.length, !n.vuela || !!cajon);
        decir('Anotado en la libreta: ' + x.texto);
        return x;
      },
      abrir() { if (!cajon) { cajon = detalle({ lado: 'izq', alto: 'lleno', sobre: 'Lo que vieron en la planta', titulo: 'Libreta de gemba', clase: 'k-lib', alCerrar: () => { cajon = null; } }); } pinta(); return ctrl; },
      cerrar: () => cajon?.cerrar(),
      alternar: () => (cajon ? cajon.cerrar() : ctrl.abrir()),
      notas: () => notas.slice(),
      boton: bot,
    });
    return ctrl;
  }

  /* ── Sellos ── */
  const selloLocal = {}, cfgSellos = {};
  let selloPrev = null, pide = null;
  const REG = () => window.DM_REG;
  function leerSellos() {
    let R = null; try { R = REG()?.sellos?.(); } catch (e) { R = null; }
    const out = {};
    for (const S of SELLOS) {
      let v = null;
      if (Array.isArray(R)) v = R.find((x) => x && (x.id === S.id || x.sello === S.id)); else if (R && typeof R === 'object') v = R[S.id];
      /* manda el registro; lo local solo vale sin registro o cuando se forzó con sellos.poner() */
      out[S.id] = selloLocal[S.id]?.forzado || !R ? normalizaSello(selloLocal[S.id]) : normalizaSello(v);
    }
    if (!SELLOS.some((S) => ['curso', 'pidio', 'devuelto'].includes(out[S.id].estado))) { const p = SELLOS.find((S) => out[S.id].estado !== 'sellado'); if (p) out[p.id] = { ...out[p.id], estado: 'curso' }; }
    return out;
  }
  function sellosCambian() {
    const est = leerSellos(), prev = selloPrev; selloPrev = est;
    barraCtrl?._tira();
    if (prev) for (const S of SELLOS) {
      const a = prev[S.id].estado, b = est[S.id].estado; if (a === b) continue;
      if (b === 'sellado') estampar(S, est[S.id]);
      else if (b === 'devuelto') {
        chispa(capa.hud.querySelector(`.k-tira [data-id="${S.id}"]`), 'recien', T.lento + 200);
        decir(`El sello de ${S.nombre} regresó con nota. ${est[S.id].nota || ''}`);
        if (pide) pide.pinta(); else aviso({ tono: 'mal', titulo: `${S.nombre} regresó con nota`, texto: est[S.id].nota || 'Su facilitador dejó una nota.', dur: 12000, accion: { texto: 'Ver la nota', al: () => sellos.abrir(S.id) } });
      } else if (pide) pide.pinta();
    } else if (pide) pide.pinta();
    cfgSellos.alCambiar?.(est);
  }
  function estampar(S, e) {
    if (pide) pide.cerrar();
    const g = s('svg', { viewBox: '0 0 300 300', 'aria-hidden': 'true' });
    const t1 = s('text', { x: 150, y: 86 }); t1.textContent = 'Sellado';
    const t2 = s('text', { x: 150, y: 236, class: 'k-estampa__g' }); t2.textContent = S.nombre;
    g.append(s('circle', { class: 'k-estampa__onda', cx: 150, cy: 150, r: 140 }), s('circle', { class: 'k-estampa__disco', cx: 150, cy: 150, r: 144 }),
      s('circle', { class: 'k-estampa__aro', cx: 150, cy: 150, r: 134, 'stroke-width': 10 }), s('circle', { class: 'k-estampa__aro', cx: 150, cy: 150, r: 116, 'stroke-width': 3 }),
      t1, s('path', { class: 'k-estampa__palomita', d: 'M112 152l26 27 52-58' }), t2);
    const el = h('div', { class: 'k-estampa' }, g); capa.aviso.append(el);
    setTimeout(() => { chispa(capa.hud, 'temblor', 380); chispa(capa.panel, 'temblor', 380); chispa(capa.hud.querySelector(`.k-tira [data-id="${S.id}"]`), 'recien', T.lento + 200); }, quieto() ? 0 : T.cine * 0.5);
    setTimeout(() => salir(el, T.lento), 2700);
    const i = SELLOS.indexOf(S), sig = SELLOS[i + 1];
    aviso({ tono: 'ok', titulo: `Sello de ${S.nombre}`, texto: (e.por ? `Lo selló ${e.por}. ` : '') + (e.explica ? `Lo explicó ${e.explica}. ` : '') + (sig ? `Sigue ${sig.nombre}.` : 'Tienen los siete sellos.'), dur: 6500 });
    decir(`Sello de ${S.nombre}, sellado.`);
  }
  const MOTIVO_SELLO = { personas: 'Antes de pedir un sello anoten en el registro a las personas de la mesa.', explica: 'Elijan quién lo explica.', sellado: 'Ese sello ya está sellado.', sello: 'Ese sello no existe en este caso.' };
  const sellos = {
    /** c: { requisitos: { gemba: [{ texto, ok }] } o función (id) => lista (si falta, las revisiones del registro), mesa, alCambiar(estados), alPedir(id, explica), alPausar(bool) } */
    config(c) { Object.assign(cfgSellos, c); return sellos; },
    /** Estados ya normalizados: { llamada: { estado, explica, nota, por, hora, revisiones }, ... } con estado pendiente, curso, pidio, sellado o devuelto. */
    estado: () => selloPrev || (selloPrev = leerSellos()),
    /** Vuelve a leer el registro y repinta (se llama sola con DM_REG.alCambiar). */
    refrescar: () => sellosCambian(),
    /** Fuerza el estado de un sello sin pasar por el registro (galería, pruebas, páginas sin registro). poner(id, null) lo suelta. extra: { explica, nota, por, hora, silencio: true para no animar } */
    poner(id, estado, extra = {}) {
      const { silencio, ...resto } = extra;
      if (estado == null) delete selloLocal[id]; else selloLocal[id] = { estado, ...resto, forzado: true };
      if (silencio) { selloPrev = leerSellos(); barraCtrl?._tira(); if (pide) pide.pinta(); } else sellosCambian();
      return sellos;
    },
    actual() { const est = sellos.estado(); return SELLOS.find((S) => ['devuelto', 'pidio', 'curso'].includes(est[S.id].estado))?.id || null; },
    abrir: (id) => sellos.pedir(id),
    /** Abre el flujo «Pedir sello» del sello en curso (o del id que se pase). */
    pedir(id) {
      if (pide) return pide;
      let sid = id || sellos.actual() || 'cierre', elegido = null, fallo = '';
      const caja = h('div', { class: 'k-pide__caja' });
      const el = h('div', { class: 'k-pide', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Sellos de la mesa', onpointerdown: (e) => { if (e.target === el) cerrar(); } }, caja);
      const verRegistro = (S) => (REG()?.abrir ? boton({ texto: 'Ver el registro', icono: 'libreta', tipo: 'plano', al: () => { cerrar(); try { REG().abrir(S.id); } catch (e) { console.error(e); } } }) : null);
      function pinta() {
        const est = sellos.estado(), S = SELLOS.find((x) => x.id === sid) || SELLOS[0], e = est[S.id], i = SELLOS.indexOf(S);
        const mesa = normalizaMesa(cfgSellos.mesa ?? leerMesa());
        const tit = h('h2', { class: 'k-pide__tit', tabindex: -1 });
        const partes = [h('p', { class: 'k-pide__sobre', text: `Sello ${i + 1} de 7` }), tit, h('div', { class: 'k-pide__tira' }, tiraSellos(est, { grande: true }))];
        const pie = h('footer', { class: 'k-pide__pie' });
        if (e.estado === 'sellado' || e.estado === 'pendiente') {
          const todos = SELLOS.every((x) => est[x.id].estado === 'sellado');
          tit.textContent = todos ? 'Tienen los siete sellos' : e.estado === 'sellado' ? `${S.nombre} ya está sellado` : `Todavía no llegan a ${S.nombre}`;
          partes.push(h('p', { class: 'k-pide__nota k-pide__nota--g', text: todos ? 'El caso está completo. Lo que sigue es su 1x1 en su propia línea.' : e.estado === 'sellado' ? (e.explica ? `Lo explicó ${e.explica}.` : 'Su facilitador ya lo corroboró.') : 'Los sellos van en orden. Terminen primero el que está en curso.' }));
          pie.append(boton({ texto: 'Seguir con el caso', tipo: 'prim', al: cerrar }), verRegistro(S) || '');
        } else if (e.estado === 'pidio') {
          tit.textContent = `Pidieron el sello de ${S.nombre}`;
          partes.push(h('div', { class: 'k-pide__espera', role: 'status' }, h('ol', { class: 'k-sellos' }, h('li', { class: 'k-sellos__i', data: { estado: 'pidio' } }, h('span', { class: 'k-sello' }, ico('alerta')))),
            h('p', null, 'Esperen a su facilitador.', h('span', { text: (e.explica ? `Lo explica ${e.explica}. ` : '') + 'Los demás no ayudan: si se atora, el sello regresa con nota.' }))));
          pie.append(boton({ texto: 'Seguir trabajando mientras llega', tipo: 'prim', al: cerrar }), verRegistro(S) || '');
        } else {
          tit.textContent = e.estado === 'devuelto' ? `Volver a pedir el sello de ${S.nombre}` : `Pedir el sello de ${S.nombre}`;
          if (e.estado === 'devuelto') partes.push(h('div', { class: 'k-pide__devuelto' }, h('b', { text: 'Regresó con nota' + (e.por ? ' de ' + e.por : '') + (e.hora ? ', ' + e.hora : '') }), h('p', { text: e.nota || 'Su facilitador pidió corregir algo antes de sellar.' })));
          if (fallo) partes.push(h('div', { class: 'k-pide__devuelto', role: 'alert' }, h('b', { text: 'No se pudo pedir el sello' }), h('p', { text: fallo })));
          let req = typeof cfgSellos.requisitos === 'function' ? cfgSellos.requisitos(S.id) : cfgSellos.requisitos?.[S.id];
          if (!req && Array.isArray(e.revisiones)) req = e.revisiones.map((r) => ({ texto: r.texto ?? r.txt, ok: r.ok }));
          /* quién explica: se sugiere a quien menos ha explicado */
          const veces = Object.fromEntries(mesa.personas.map((p) => [p.nombre, SELLOS.filter((x) => est[x.id].explica === p.nombre && x.id !== S.id).map((x) => x.nombre)]));
          let sugerida = null; try { sugerida = REG()?.sugerirExplica?.(S.id)?.nombre || null; } catch (e2) { sugerida = null; }
          if (!sugerida || !mesa.personas.some((p) => p.nombre === sugerida)) sugerida = mesa.personas.slice().sort((a, b) => veces[a.nombre].length - veces[b.nombre].length)[0]?.nombre || null;
          if (!elegido || !mesa.personas.some((p) => p.nombre === elegido)) elegido = sugerida;
          const sinGente = !mesa.personas.length && !!REG()?.pedirSello;
          const bPedir = boton({ tipo: 'prim', tam: 'grande', icono: 'sello', texto: 'Pedir el sello', al: () => enviar(S, mesa) });
          const pintaBoton = () => { bPedir.querySelector('.k-btn__txt').textContent = elegido ? `Pedir el sello. Lo explica ${elegido}` : 'Pedir el sello'; bPedir.disabled = sinGente || (mesa.personas.length > 0 && !elegido); };
          const gente = h('div', { class: 'k-gente', role: 'radiogroup', 'aria-label': 'Quién lo explica' }, mesa.personas.map((p) => {
            const v = veces[p.nombre];
            const b = h('button', { class: 'k-persona', type: 'button', role: 'radio', 'aria-checked': p.nombre === elegido, onclick: () => { elegido = p.nombre; for (const x of gente.children) x.setAttribute('aria-checked', x === b); pintaBoton(); } },
              h('b', { text: p.nombre }), h('span', { text: [p.planta, v.length === 0 ? 'No ha explicado' : v.length === 1 ? 'Explicó ' + v[0] : `Explicó ${v.length} sellos`].filter(Boolean).join('. ') }), p.nombre === sugerida && h('em', { text: 'Le toca' }));
            return b;
          }));
          flechas(gente, '.k-persona', { cols: 2 });
          partes.push(h('div', { class: 'k-pide__dos' },
            req?.length ? h('div', null, h('h3', { text: 'Lo que va a revisar su facilitador' }), h('ul', { class: 'k-lista' }, req.map((r) => h('li', { data: { ok: r.ok == null ? null : r.ok ? 'si' : 'no' } }, h('span', null, r.texto, h('span', { class: 'k-sr', text: r.ok == null ? '' : r.ok ? ', listo' : ', falta' })))))) : null,
            mesa.personas.length ? h('div', null, h('h3', { text: '¿Quién lo explica?' }), gente, h('p', { class: 'k-pide__nota', text: 'Explica una sola persona, sin ayuda. Sugerimos a quien menos ha explicado.' }))
              : h('div', null, h('h3', { text: '¿Quién lo explica?' }), h('p', { class: 'k-pide__nota', text: sinGente ? MOTIVO_SELLO.personas : 'No hay nombres de la mesa. Su facilitador elegirá quién explica.' }))));
          pintaBoton();
          pie.append(bPedir, boton({ texto: 'Todavía no', al: cerrar }), verRegistro(S) || '');
        }
        partes.push(pie); caja.replaceChildren(...partes);
        requestAnimationFrame(() => (caja.querySelector('.k-btn--prim:not([disabled])') || tit).focus({ preventScroll: true }));
      }
      function enviar(S, mesa) {
        const p = mesa.personas.find((x) => x.nombre === elegido);
        let r = null; fallo = '';
        if (REG()?.pedirSello) { try { r = REG().pedirSello(S.id, { explica: p?.id ?? elegido ?? undefined }); } catch (e) { console.error(e); r = { ok: false }; } }
        if (r && r.ok === false) { fallo = MOTIVO_SELLO[r.motivo] || 'El registro no aceptó la petición. Intenten otra vez.'; pinta(); return; }
        if (!REG()?.pedirSello) selloLocal[S.id] = { estado: 'pidio', explica: elegido, hora: horaCorta(), forzado: true };
        cfgSellos.alPedir?.(S.id, elegido);
        decir(`Pidieron el sello de ${S.nombre}. Lo explica ${elegido || 'la mesa'}.`);
        sellosCambian(); if (pide) pinta();
      }
      let cierraCapa = null;
      function cerrar() { if (!pide) return; pide = null; cierraCapa?.(); delete raiz.dataset.pausa; cfgSellos.alPausar?.(false); return salir(el, T.lento); }
      pide = { el, pinta, cerrar };
      pinta();
      raiz.dataset.pausa = 'sello'; cfgSellos.alPausar?.(true);
      capa.modal.append(el); entrar(el);
      cierraCapa = abrirCapa(el, { alEsc: cerrar, foco: () => caja.querySelector('.k-btn--prim:not([disabled])') || caja.querySelector('.k-pide__tit') });
      return pide;
    },
  };
  /* Lo que cambia en el registro: sellos, nombres de la mesa y evidencias que entrega el facilitador. */
  const evEnCurso = new Set();
  let colaEv = Promise.resolve();
  function evidenciasDelRegistro() {
    let L = []; try { L = REG()?.evidencias?.() || []; } catch (e) { L = []; }
    for (const cod of L) {
      if (evEnCurso.has(cod)) continue;
      if (!expedienteCtrl) continue;
      if (!expedienteCtrl._datos[cod] || expedienteCtrl.tiene(cod)) continue;
      evEnCurso.add(cod);
      colaEv = colaEv.then(() => evidencia.ganar(cod, { titulo: 'Su facilitador les entregó la evidencia ' + cod, texto: 'Llegó desde el tablero del facilitador.', origen: 'facilitador', deRegistro: true })).catch(() => {}).then(() => evEnCurso.delete(cod));
    }
  }
  let bajaRegistro = null;
  try { bajaRegistro = REG()?.alCambiar?.(() => { sellosCambian(); barraCtrl?._mesaAuto(); evidenciasDelRegistro(); }) || null; } catch (e) { /* sin registro */ }

  /* ── Avisos ── */
  const avisosEl = h('div', { class: 'k-avisos', role: 'region', 'aria-label': 'Avisos' }); capa.aviso.append(avisosEl);
  const ICO_TONO = { ok: 'check', mal: 'error', info: 'info', alerta: 'alerta' };
  /**
   * aviso('texto') o aviso({ titulo, texto, tono: 'alerta'|'ok'|'mal'|'info', icono, dur (ms, 0 = fijo), accion: { texto, al } }). Devuelve { cerrar() }.
   */
  function aviso(a, extra) {
    const d = typeof a === 'string' ? { texto: a, ...extra } : a || {};
    const dur = d.dur ?? (d.accion ? 9000 : 4800);
    let resta = dur, t0 = 0, tm = null, vivo = true;
    const cierra = () => { if (!vivo) return; vivo = false; clearTimeout(tm); salir(el); };
    const el = h('div', { class: 'k-aviso', role: d.tono === 'mal' ? 'alert' : 'status', data: { tono: d.tono || 'alerta' }, style: { '--dur': dur + 'ms' } },
      ico(d.icono || ICO_TONO[d.tono] || 'info'), h('div', { class: 'k-aviso__txt' }, d.titulo && h('b', { text: d.titulo }), d.texto && h('span', { text: d.texto })),
      d.accion ? boton({ texto: d.accion.texto, tam: 'chico', tipo: 'luz', al: () => { d.accion.al?.(); cierra(); } }) : boton({ icono: 'cerrar', tam: 'chico', tipo: 'plano', titulo: 'Quitar el aviso', al: cierra }),
      dur > 0 && h('i', { class: 'k-aviso__reloj' }));
    const anda = () => { if (dur > 0 && vivo) { t0 = performance.now(); tm = setTimeout(cierra, resta); } };
    const para = () => { if (tm) { clearTimeout(tm); tm = null; resta = Math.max(900, resta - (performance.now() - t0)); } };
    el.addEventListener('mouseenter', para); el.addEventListener('mouseleave', anda); el.addEventListener('focusin', para); el.addEventListener('focusout', anda);
    avisosEl.append(el); entrar(el); anda();
    while (avisosEl.children.length > 3) avisosEl.firstElementChild.remove();
    return { el, cerrar: cierra };
  }

  /* ── Modal ── */
  /**
   * o: { titulo, texto, html, nodo, acciones: [{ texto, tipo, icono, valor, al(ctrl) }], ancho (px), cerrable: false para obligar a elegir }
   * Devuelve { el, caja, cerrar(valor), fin: promesa con el valor }.
   */
  function modal(o = {}) {
    let finRes, vivo = true, cierraCapa = null;
    const fin = new Promise((r) => { finRes = r; });
    const tit = h('h2', { class: 'k-modal__tit', tabindex: -1, text: o.titulo || '' });
    const ctrl = { fin, cerrar: (valor) => { if (!vivo) return fin; vivo = false; cierraCapa?.(); salir(el, T.lento); o.alCerrar?.(valor); finRes(valor); return fin; } };
    const acciones = (o.acciones || [{ texto: 'Cerrar', tipo: 'prim' }]).map((a) => (a.nodeType ? a : boton({ ...a, al: () => (a.al ? a.al(ctrl) : ctrl.cerrar(a.valor)) })));
    const x = o.cerrable === false ? null : Object.assign(boton({ icono: 'cerrar', tipo: 'plano', titulo: 'Cerrar', al: () => ctrl.cerrar() }), { className: 'k-btn k-btn--plano k-btn--icono k-modal__x' });
    const caja = h('div', { class: 'k-modal__caja k-papel' + (o.clase ? ' ' + o.clase : ''), style: { '--k-modal-ancho': o.ancho ? o.ancho + 'px' : null } }, x, tit,
      h('div', { class: 'k-modal__cuerpo', html: o.html }, o.texto && h('p', { text: o.texto }), o.nodo), acciones.length ? h('footer', { class: 'k-modal__pie' }, acciones) : null);
    const el = h('div', { class: 'k-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.titulo, onpointerdown: (e) => { if (e.target === el && o.cerrable !== false) ctrl.cerrar(); } }, caja);
    capa.modal.append(el); entrar(el);
    cierraCapa = abrirCapa(el, { alEsc: o.cerrable === false ? null : () => ctrl.cerrar(), foco: () => caja.querySelector('.k-modal__pie .k-btn--prim') || caja.querySelector('.k-modal__pie .k-btn') || tit });
    ctrl.el = el; ctrl.caja = caja;
    return ctrl;
  }

  /* ── Menú de pausa ── */
  const pausaCfg = {};
  let pausaEl = null, cierraPausa = null;
  try { if (localStorage.getItem('dm_kit_quieto') === '1') document.documentElement.classList.add('k-quieto'); } catch (e) { /* sin almacenamiento */ }
  const pausa = {
    /** c: { alPausar(bool), alSalir, salirA, extras: [{ texto, icono, al }], sonido: { valor, al }, voz: { valor, al }, atajos: [{ tecla, texto }], conEsc: false, caso } */
    config(c) { Object.assign(pausaCfg, c); return pausa; },
    abierta: () => !!pausaEl,
    alternar: () => (pausaEl ? pausa.cerrar() : pausa.abrir()),
    abrir() {
      if (pausaEl) return pausa;
      const it = (texto, icono, al) => h('li', null, h('button', { type: 'button', onclick: al }, ico(icono), texto));
      const menu = h('ul', { class: 'k-menu' },
        it('Seguir con el caso', 'seguir', () => pausa.cerrar()),
        it('Ver los sellos', 'sello', () => { pausa.cerrar(); sellos.abrir(); }),
        expedienteCtrl && it('Abrir el expediente', 'expediente', () => { pausa.cerrar(); expedienteCtrl.abrir(); }),
        libretaCtrl && it('Abrir la libreta de gemba', 'libreta', () => { pausa.cerrar(); libretaCtrl.abrir(); }),
        sombrasCtrl && it('Ver el tablero de herramientas', 'herramientas', () => { pausa.cerrar(); sombrasCtrl.abrir(); }),
        window.DM_REG?.abrir && it('Ver el registro de la mesa', 'reloj', () => { pausa.cerrar(); window.DM_REG.abrir(); }),
        (pausaCfg.extras || []).map((x) => it(x.texto, x.icono || 'punto', () => { pausa.cerrar(); x.al?.(); })),
        it('Salir al portal', 'salir', () => { pausa.cerrar(); if (pausaCfg.alSalir) pausaCfg.alSalir(); else location.href = pausaCfg.salirA || 'academia.html'; }));
      const ajustes = h('div', { class: 'k-pausa__ajustes' },
        pausaCfg.sonido && interruptor({ etiqueta: 'Sonido', sub: 'Planta, cortinas y sellos.', valor: pausaCfg.sonido.valor, al: (v) => { pausaCfg.sonido.valor = v; pausaCfg.sonido.al?.(v); } }).el,
        pausaCfg.voz && interruptor({ etiqueta: 'Voz de los personajes', valor: pausaCfg.voz.valor, al: (v) => { pausaCfg.voz.valor = v; pausaCfg.voz.al?.(v); } }).el,
        interruptor({ etiqueta: 'Reducir movimiento', sub: 'Quita recorridos, pulsos y rebotes.', valor: document.documentElement.classList.contains('k-quieto'), al: (v) => { document.documentElement.classList.toggle('k-quieto', v); try { localStorage.setItem('dm_kit_quieto', v ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } pausaCfg.alMovimiento?.(v); } }).el);
      const atajos = h('dl', { class: 'k-pausa__atajos' }, [{ tecla: 'Esc', texto: 'Pausa o cerrar lo que esté abierto' }, { tecla: 'Tab', texto: 'Recorrer los puntos de la planta' }, { tecla: 'A B C D', texto: 'Elegir una opción en una decisión' }, ...(pausaCfg.atajos || [])].map((a) => [h('dt', null, h('kbd', { text: a.tecla })), h('dd', { text: a.texto })]));
      pausaEl = h('div', { class: 'k-pausa', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pausa', onpointerdown: (e) => { if (e.target === pausaEl) pausa.cerrar(); } },
        h('div', { class: 'k-pausa__col' }, h('p', { class: 'k-pausa__sobre', text: pausaCfg.caso || NOMBRE_NIVEL[nivel()] || '' }), h('h2', { class: 'k-pausa__tit', text: 'Pausa' }), menu, ajustes, atajos),
        h('div', { class: 'k-pausa__sellos' }, h('p', { text: 'Sus sellos' }), tiraSellos(sellos.estado(), { grande: true })));
      flechas(menu, 'button', { cols: 1 });
      raiz.dataset.pausa = 'menu'; pausaCfg.alPausar?.(true);
      capa.modal.append(pausaEl); entrar(pausaEl);
      cierraPausa = abrirCapa(pausaEl, { alEsc: () => pausa.cerrar() });
      return pausa;
    },
    cerrar() {
      if (!pausaEl) return pausa;
      const e = pausaEl; pausaEl = null; cierraPausa?.(); salir(e, T.lento);
      delete raiz.dataset.pausa; pausaCfg.alPausar?.(false);
      return pausa;
    },
  };
  const teclaPausa = (e) => { if (e.key === 'Escape' && !e.defaultPrevented && !pila.length && pausaCfg.conEsc !== false && raiz.dataset.modo !== 'cine' && !raiz.dataset.pausa) { e.preventDefault(); pausa.abrir(); } };
  document.addEventListener('keydown', teclaPausa);

  /* ── Carga, vacío y error ── */
  /**
   * Pantalla de carga con avance. o: { titulo, pista }. Devuelve { avance(0..1, texto), lista() (sube el portón; promesa), error(o) }.
   */
  function carga(o = {}) {
    const pista = h('p', { class: 'k-carga__pista', text: o.pista || 'Preparando la nave' }), pct = h('b', { text: '0%' });
    const riel = h('div', { class: 'k-carga__riel', role: 'progressbar', 'aria-label': 'Avance de la carga', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, h('i'), h('u'), pct);
    const el = h('div', { class: 'k-carga', data: { k: 'dentro' } }, h('span', { class: 'k-carga__nivel', text: NOMBRE_NIVEL[nivel()] || '' }), h('h1', { class: 'k-carga__tit', text: o.titulo || '' }), pista, riel);
    capa.cine.append(el);
    const ctrl = {
      el,
      avance(v, texto) {
        const p = acota(v, 0, 1); riel.style.setProperty('--p', p); pct.textContent = Math.round(p * 100) + '%'; riel.setAttribute('aria-valuenow', Math.round(p * 100));
        if (texto && texto !== pista.textContent) { pista.textContent = texto; chispa(pista, 'cambio', T.lento); }
        return ctrl;
      },
      lista() { ctrl.avance(1); return espera(380).then(() => salir(el, T.cine + 60)); },
      error(e) { el.remove(); return error(e); },
    };
    return ctrl;
  }
  /**
   * Estado a pantalla completa. o: { icono, titulo, texto, detalle, acciones: [boton] }. Devuelve { el, cerrar() }.
   */
  function estado(o = {}) {
    const tit = h('h1', { class: 'k-estado__tit', tabindex: -1, text: o.titulo || '' });
    const el = h('div', { class: 'k-estado', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': o.titulo }, h('div', { class: 'k-estado__caja' },
      h('span', { class: 'k-estado__ico' }, ico(o.icono || 'vacio')), tit, o.texto && h('p', { class: 'k-estado__txt', text: o.texto }),
      h('div', null, o.detalle && h('p', { class: o.sigue ? 'k-estado__txt' : 'k-estado__det', text: o.detalle }), o.acciones?.length ? h('div', { class: 'k-estado__pie' }, o.acciones.map((b) => (b.nodeType ? b : boton(b)))) : null)));
    capa.cine.append(el); entrar(el);
    const cierraCapa = abrirCapa(el, { foco: () => el.querySelector('.k-btn') || tit });
    return { el, cerrar: () => { cierraCapa(); return salir(el); } };
  }
  /** Error de datos: «No hay datos del caso. Abran el enlace de la sesión». o: { titulo, texto, detalle, acciones } */
  function error(o = {}) {
    if (o.sinLlave) return estado({ icono: 'candado', sigue: true, titulo: o.sinLlave + ' se abre con llave', texto: 'Este nivel lleva datos reales y no están en la página pública. Si son una mesa, abran el enlace que les mandó su facilitador.',
      detalle: 'Si eres el facilitador: entra a tu modo, abre Talleres y escoge ' + o.sinLlave + '. Ahí escribes la llave una sola vez.',
      acciones: [{ texto: 'Entrar como facilitador', tipo: 'prim', href: 'academia.html#facilitador' }, { texto: 'Volver al portal', icono: 'atras', href: 'academia.html' }] });
    return estado({ icono: 'error', titulo: o.titulo || 'No hay datos del caso', texto: o.texto || 'Abran el enlace de la sesión que les dio su facilitador.', detalle: o.detalle,
      acciones: o.acciones || [{ texto: 'Volver al portal', tipo: 'prim', icono: 'atras', href: o.salirA || 'academia.html' }, { texto: 'Intentar otra vez', icono: 'reiniciar', al: () => location.reload() }] });
  }

  /* ── Tablero de sombras ── */
  /**
   * o: { niveles: ['yellow', 'green', 'black'] (por omisión, el del caso), dominadas: [ids], herramientas: { yellow: [...] }, muelle: false }
   * Devuelve { colgar(id), abrir(), tablero(), dominadas() }.
   */
  function sombras(o = {}) {
    const H = { ...HERRAMIENTAS, ...(o.herramientas || {}) }, niveles = o.niveles || [nivel()], dom = new Set(o.dominadas || []);
    const todas = niveles.flatMap((n) => H[n] || []);
    let abierto = null;
    const txtCuenta = () => `${todas.filter((t) => dom.has(t.id)).length} de ${todas.length}`;
    const bot = o.muelle === false ? null : muelle.poner({ id: 'sombras', icono: 'herramientas', texto: 'Herramientas', cuenta: txtCuenta(), al: () => ctrl.abrir() });
    function celda(t) { return h('div', { class: 'k-herr', role: 'listitem', data: { id: t.id, colgada: dom.has(t.id) ? '' : null } }, dibujoHerr(t.id), h('span', null, t.nombre, h('span', { class: 'k-sr', text: dom.has(t.id) ? ', dominada' : ', pendiente' }))); }
    function tablero() {
      return h('div', { class: 'k-sombras', role: 'list', 'aria-label': 'Tablero de herramientas' }, niveles.map((n) => h('div', { class: 'k-sombras__fila', data: { nivel: n } }, h('div', { class: 'k-sombras__nivel', text: NOMBRE_NIVEL[n] || n }), h('div', { class: 'k-sombras__rejilla' }, (H[n] || []).map(celda)))));
    }
    const ctrl = (sombrasCtrl = {
      tablero, boton: bot,
      dominadas: () => [...dom],
      abrir() {
        if (abierto) return abierto;
        const m = modal({ titulo: 'Tablero de herramientas', nodo: h('div', null, h('p', { style: { marginBottom: 'var(--e4)' }, text: 'Cada herramienta se cuelga cuando la mesa la usa bien en el caso.' }), tablero()), ancho: niveles.length > 1 ? 980 : 900, acciones: [{ texto: 'Volver al caso', tipo: 'prim' }], alCerrar: () => { abierto = null; } });
        abierto = m; return m;
      },
      /** Cuelga una herramienta dominada, con su animación. */
      colgar(id, { silencio = false } = {}) {
        const t = todas.find((x) => x.id === id); if (!t || dom.has(id)) return false;
        dom.add(id); bot?.cuenta(txtCuenta(), !silencio);
        reg('nota', { txt: 'Herramienta dominada: ' + t.nombre, clave: 'herr:' + id });
        if (silencio) return true;
        decir('Herramienta dominada: ' + t.nombre);
        const en = abierto?.caja.querySelector(`.k-herr[data-id="${id}"]`);
        if (en) { en.dataset.colgada = ''; chispa(en, 'cuelga', 1600); return true; }
        const c = celda(t); c.dataset.nivel = niveles.find((n) => (H[n] || []).includes(t)) || nivel();
        const el = h('section', { class: 'k-panel k-dominada', role: 'status' }, h('div', { class: 'k-panel__placa' }, c, h('p', { class: 'k-panel__sobre', text: 'Herramienta dominada' }), h('h3', { class: 'k-panel__tit', text: t.nombre })));
        capa.aviso.append(el); entrar(el); chispa(c, 'cuelga', 1600);
        setTimeout(async () => { if (bot) await volar(c.querySelector('svg'), bot.el, capa.aviso, { fin: 0.3, dur: 560 }); salir(el); }, 3400);
        return true;
      },
    });
    return ctrl;
  }

  /* ── El objeto que usan los casos ── */
  const hud = {
    el: raiz, capas: capa, mundo,
    /** Cambia el nivel (color de la placa y del tablero). */
    nivel: (n) => { if (n) raiz.dataset.nivel = n; return raiz.dataset.nivel; },
    zona, decir,
    barra, panel, detalle, hallazgo, punto, etiqueta, anclar,
    medidores, medidoresCaso, decision, entrevista, subtitulo, cine,
    evidencia, expediente, libreta, sellos, aviso, modal, pausa, carga, estado, error, sombras, muelle,
    /** Los controles sueltos, por si no se quieren importar uno por uno. */
    ctl: { boton, segmentos, deslizador, perilla, interruptor, pasos, tiraSellos, tarjetaEvidencia, vacio, ico, h },
    /** Quita toda la interfaz y deja de escuchar. */
    destruir() {
      if (bajaCuadro) { bajaCuadro(); bajaCuadro = null; }
      anclados.clear(); removeEventListener('resize', medirVentana); document.removeEventListener('keydown', teclaPausa);
      for (let i = pila.length - 1; i >= 0; i--) if (raiz.contains(pila[i].el)) pila.splice(i, 1);
      bajaRegistro?.(); raiz.remove(); document.documentElement.classList.remove('k-con-hud'); if (op.pagina !== false) document.documentElement.classList.remove('k-pagina');
    },
  };
  return hud;
}

/** Bloque de «todavía no hay nada» para meter dentro de un panel o cajón. o: { icono, titulo, texto, accion: boton } */
export function vacio(o = {}) {
  return h('div', { class: 'k-vacio' }, ico(o.icono || 'vacio'), o.titulo && h('b', { text: o.titulo }), o.texto && h('span', { text: o.texto }), o.accion && (o.accion.nodeType ? o.accion : boton(o.accion)));
}
