/* Taller DMAIC. Instrumentos de medición simulados, plan de medición, hoja de datos y estudio del sistema de medición.
   Módulo ES sin dependencias externas. Requiere css/tokens.css y css/medicion.css.
   Ninguna cifra de los casos vive aquí: resolución, sesgo, repetibilidad, operadores y verdades llegan por parámetro.
   Referencia y ejemplos: js/kit/LEEME_medicion.md

   Partes: 1 utilidades, 2 catálogo de instrumentos (dibujo, errores de uso y animación), 3 crearInstrumento,
           4 hoja de datos, 5 estudio del sistema de medición, 6 plan de medición. */
import * as E from './estad.js';
import { crearGrafica, componentesDeRR } from './graficas.js';

/* ───────────────────────── 1. Utilidades ───────────────────────── */

const NS = 'http://www.w3.org/2000/svg';
const MQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const suave = (k) => 1 - Math.pow(1 - k, 3);
const lineal = (k) => k;
const entraSale = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const rebote = (k) => 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
const amortiguado = (k) => (k >= 1 ? 1 : 1 - Math.exp(-5.2 * k) * Math.cos(2.4 * 2 * Math.PI * k));
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const decimalesDe = (res) => { let d = 0, r = res; while (d < 6 && Math.abs(r - Math.round(r)) > 1e-9) { r *= 10; d++; } return d; };
const redondear = (v, res) => { const d = decimalesDe(res); return +(Math.round(v / res) * res).toFixed(d); };
const fmt = (v, d = 1) => (typeof v !== 'number' || !isFinite(v) ? String(v) : v.toFixed(d).replace('-', '\u2212'));
const dom = (x) => (typeof x === 'string' ? document.querySelector(x) : x);
/* «Ver la verdad del simulador» solo se muestra al facilitador: página abierta con ?fac (o <html data-fac>). */
try { if (/[?&]fac(=|&|$)/.test(location.search)) document.documentElement.dataset.fac = '1'; } catch (e) { /* sin ventana */ }

function el(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
  hijos.flat().forEach((c) => { if (c != null && c !== false) e.append(c); });
  return e;
}
function svgDe(marcado, vb = '0 0 360 230', clase = 'mi-svg') { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', clase); s.setAttribute('focusable', 'false'); s.innerHTML = marcado; return s; }
function refsDe(raiz) { const o = {}; raiz.querySelectorAll('[data-r]').forEach((n) => { o[n.dataset.r] = n; }); return o; }
const T = (n, t) => { if (n) n.setAttribute('transform', t); };
const A = (n, o) => { if (n) for (const k in o) n.setAttribute(k, o[k]); };
const X = (n, s) => { if (n) n.textContent = s; };

/* Interpolación con promesa. ctl: { vel, instantaneo, cancelado } permite acelerar o saltar la animación. */
function tween(ms, paso, ctl, ease = suave) {
  return new Promise((ok) => {
    const d = ms / ((ctl && ctl.vel) || 1);
    if (MQ.matches || d < 20 || (ctl && ctl.instantaneo) || typeof requestAnimationFrame !== 'function' || document.hidden) { paso(1, 1); ok(); return; }
    const t0 = performance.now();
    const f = (t) => { if (ctl && (ctl.cancelado || ctl.instantaneo)) { paso(1, 1); ok(); return; } const k = clamp((t - t0) / d, 0, 1); paso(ease(k), k); if (k < 1) requestAnimationFrame(f); else ok(); };
    requestAnimationFrame(f);
  });
}
const pausa = (ms, ctl) => tween(ms, () => {}, ctl, lineal);

/* Pantalla de cristal líquido: cifra en Bahnschrift con los segmentos «fantasma» detrás. */
function lcd(x, y, w, h, o = {}) {
  const fs = o.fs || Math.round(h * 0.72), r = o.r || 'lcd', yb = (h * 0.5 + fs * 0.36).toFixed(1);
  return `<g transform="translate(${x} ${y})"><rect class="mi-cs" x="-4" y="-4" width="${w + 8}" height="${h + 8}" rx="5"/><rect class="mi-lc" width="${w}" height="${h}" rx="2.5"/>` +
    `<text class="mi-lf" x="${w - 5}" y="${yb}" font-size="${fs}" text-anchor="end">${o.fantasma || '888.8'}</text>` +
    `<text class="mi-lt" data-r="${r}" x="${w - 5}" y="${yb}" font-size="${fs}" text-anchor="end">${o.ini || ''}</text>` +
    (o.unidad ? `<text class="mi-lu" data-r="${r}u" x="4" y="9" font-size="${o.fu || 7.5}">${o.unidad}</text>` : '') +
    `<text class="mi-lu" data-r="${r}e" x="4" y="${h - 3.5}" font-size="6.5"></text></g>`;
}
/* Marcas radiales de una carátula. */
function marcas(cx, cy, r1, r2, n, desde = 0, hasta = 360, cada = 5, r1g = null, clase = 'mi-tk') {
  let s = '';
  for (let i = 0; i <= n; i++) {
    if (hasta - desde >= 360 && i === n) break;
    const a = (desde + (hasta - desde) * i / n) * Math.PI / 180, g = i % cada === 0, ra = g && r1g != null ? r1g : r1;
    s += `<line class="${clase}${g ? ' g' : ''}" x1="${n1(cx + ra * Math.sin(a))}" y1="${n1(cy - ra * Math.cos(a))}" x2="${n1(cx + r2 * Math.sin(a))}" y2="${n1(cy - r2 * Math.cos(a))}"/>`;
  }
  return s;
}
const fmtTiempo = (s, dec = 1) => { const m = Math.floor(s / 60), r = s - 60 * m; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(dec); };
const palomita = (x, y, k = 1) => `<path class="mi-ok-t" d="M${x - 5 * k} ${y} l${3.5 * k} ${4 * k} l${7 * k} ${-8 * k}"/>`;
const tache = (x, y, k = 1) => `<path class="mi-mal-t" d="M${x - 4.5 * k} ${y - 4.5 * k} l${9 * k} ${9 * k} M${x + 4.5 * k} ${y - 4.5 * k} l${-9 * k} ${9 * k}"/>`;

/* ───────────────────────── 2. Catálogo de instrumentos ─────────────────────────
   Cada tipo define: nombre, unidad, resolución, repetibilidad y rango por defecto; la acción del botón;
   controles (condiciones de uso que la mesa puede mover); uso(c, verdad) con el error de uso y sus avisos;
   dibujar(ins) con el SVG; preparar(ins, R) para la pose según las condiciones; animar(ins, R, lec, ctl). */

const TIPOS = {};

/* ── Cronómetro digital ── */
TIPOS.cronometro = {
  nombre: 'Cronómetro', unidad: 's', resolucion: 0.1, repetibilidad: 0.18, rango: [0, 5999], accion: 'Cronometrar', accionViva: ['Arrancar el cronómetro', 'Detener el cronómetro'], unidadVisible: 'min:s',
  ayuda: 'El error está en el dedo: cada quien arranca y detiene un poco distinto.',
  formato: (v, ins) => fmtTiempo(v, decimalesDe(ins.modelo.resolucion)),
  dibujar() {
    let seg = ''; for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, g = i % 5 === 0; seg += `<line class="mi-seg" data-i="${i}" x1="${n1(180 + (g ? 61 : 64) * Math.sin(a))}" y1="${n1(124 - (g ? 61 : 64) * Math.cos(a))}" x2="${n1(180 + 71 * Math.sin(a))}" y2="${n1(124 - 71 * Math.cos(a))}"/>`; }
    return `<ellipse class="mi-so" cx="180" cy="217" rx="64" ry="7"/>
      <path class="mi-cable" d="M180 10 C150 -8 104 2 96 40 S70 96 52 92"/>
      <g transform="rotate(-36 180 124)"><rect class="mi-as" x="175" y="30" width="10" height="10"/><rect class="mi-a" x="170" y="22" width="20" height="12" rx="4"/></g>
      <g transform="rotate(36 180 124)"><rect class="mi-as" x="175" y="30" width="10" height="10"/><rect class="mi-a" x="170" y="22" width="20" height="12" rx="4"/></g>
      <g data-r="corona"><rect class="mi-as" x="174" y="24" width="12" height="14"/><rect class="mi-ro" x="165" y="9" width="30" height="19" rx="6"/><rect class="mi-brillo" x="170" y="12" width="20" height="3" rx="1.5"/></g>
      <circle class="mi-cs" cx="180" cy="127" r="88"/><circle class="mi-c" cx="180" cy="124" r="88"/><circle class="mi-cl" cx="180" cy="124" r="81"/><circle class="mi-cs" cx="180" cy="124" r="77"/>
      <g data-r="anillo">${seg}</g>
      ${lcd(127, 100, 106, 46, { fantasma: '88:88.8', fs: 31, r: 'lcd', ini: '0:00.0' })}
      <text class="mi-rot" x="180" y="170" text-anchor="middle" font-size="8.5">min : s</text>
      <text class="mi-rot" x="180" y="84" text-anchor="middle" font-size="8.5" data-r="modo">listo</text>`;
  },
  preparar(ins, R) { this.pintar(ins, R, ins.ultima ? ins.ultima.valor : 0); },
  pintar(ins, R, s) {
    X(R.lcd, fmtTiempo(s, decimalesDe(ins.modelo.resolucion))); const enc = Math.floor(s % 60);
    if (R.anillo && R.anillo._n !== enc) { R.anillo._n = enc; R.anillo.querySelectorAll('.mi-seg').forEach((l, i) => l.classList.toggle('on', i <= enc && s > 0)); }
  },
  async animar(ins, R, lec, ctl) {
    X(R.modo, 'corriendo'); await tween(90, (k) => T(R.corona, `translate(0 ${3 * k})`), ctl); T(R.corona, '');
    await tween(clamp(700 + lec.valor * 6, 900, 1700), (k) => this.pintar(ins, R, lec.valor * k), ctl, lineal);
    await tween(90, (k) => T(R.corona, `translate(0 ${3 * k})`), ctl); T(R.corona, ''); this.pintar(ins, R, lec.valor); X(R.modo, 'detenido');
  }
};

/* ── Pirómetro (termómetro infrarrojo de pistola, «de láser») ── */
TIPOS.pirometro = {
  nombre: 'Pirómetro', unidad: '°C', resolucion: 0.1, repetibilidad: 0.8, rango: [-30, 900], accion: 'Disparar el pirómetro', extra: { optica: 12, emisividad: 0.95 },
  ayuda: 'Lee el promedio de un círculo. Entre más lejos, más grande el círculo.',
  controles: [{ id: 'distancia', nombre: 'Distancia a la pieza', min: 10, max: 120, paso: 5, valor: 30, unidad: 'cm' }, { id: 'angulo', nombre: 'Ángulo contra la superficie', min: 0, max: 60, paso: 5, valor: 0, unidad: '°' }],
  uso(c, verdad) {
    const o = c.obj, amb = o.ambiente ?? 25, fondo = o.fondo ?? amb, ancho = o.ancho ?? 40, avisos = []; let delta = 0;
    const punto = c.cond.distancia * 10 / c.m.optica / Math.max(0.3, Math.cos(c.cond.angulo * Math.PI / 180));
    if (punto > ancho) { delta += (fondo - verdad) * (1 - ancho / punto); avisos.push(`El círculo que lee mide ${fmt(punto, 0)} mm y la zona solo ${fmt(ancho, 0)} mm: promedia con lo de alrededor.`); }
    if (c.cond.angulo > 30) { delta -= (verdad - amb) * 0.22 * Math.pow((c.cond.angulo - 30) / 30, 1.5); avisos.push('Apuntan muy de lado: a más de 30° la lectura baja.'); }
    const eReal = o.emisividad ?? c.m.emisividad;
    if (Math.abs(eReal - c.m.emisividad) > 0.03) { delta += (verdad - amb) * (Math.pow(eReal / c.m.emisividad, 0.25) - 1); avisos.push('La emisividad ajustada no es la del material.'); }
    return { delta, avisos, extra: { punto, ancho } };
  },
  dibujar(ins) {
    return `<rect class="mi-cs" x="312" y="92" width="48" height="56" rx="3"/><rect class="mi-c" x="312" y="92" width="48" height="8"/>
      <g data-r="placa"><rect class="mi-pz" x="300" y="56" width="12" height="124" rx="2"/><rect class="mi-pzs" x="308" y="56" width="4" height="124" rx="1"/><rect class="mi-cal" data-r="franja" x="296.5" y="111" width="5" height="14" rx="1.5"/></g>
      <polygon class="mi-cono" data-r="cono" points="0,0"/><line class="mi-haz" data-r="haz" x1="0" y1="0" x2="0" y2="0"/><circle class="mi-la" data-r="punto" cx="300" cy="118" r="2.6"/>
      <g transform="translate(230 8)"><clipPath id="${ins.uid}pc"><rect width="62" height="46" rx="4"/></clipPath><rect class="mi-pz" width="62" height="46" rx="4"/>
        <g clip-path="url(#${ins.uid}pc)"><rect class="mi-cal" data-r="ibanda" x="0" y="17" width="62" height="12"/><ellipse class="mi-spot" data-r="ipunto" cx="31" cy="23" rx="10" ry="10"/><circle class="mi-la" cx="31" cy="23" r="1.6"/></g>
        <rect class="mi-marco" width="62" height="46" rx="4"/><text class="mi-cap" data-r="icap" x="31" y="57" text-anchor="middle" font-size="8.5">vista de frente</text></g>
      <text class="mi-cap" data-r="angt" x="282" y="196" text-anchor="end" font-size="9"></text>
      <g data-r="arma"><polygon class="mi-c" points="-100,14 -66,14 -77,82 -112,82"/><polygon class="mi-go" points="-97,32 -73,32 -80,78 -107,78"/>
        <path class="mi-gr" d="M-96 44h20 M-98 54h20 M-100 64h20"/><path class="mi-gu" d="M-66 16q15 3 12 22l-16 3"/><rect class="mi-ro" data-r="gatillo" x="-69" y="17" width="7" height="18" rx="3"/>
        <rect class="mi-cs" x="-118" y="-17" width="112" height="36" rx="9"/><rect class="mi-c" x="-118" y="-20" width="112" height="36" rx="9"/><rect class="mi-cl" x="-110" y="-20" width="96" height="5" rx="2.5"/>
        <rect class="mi-cs" x="-13" y="-18" width="15" height="32" rx="3"/><ellipse class="mi-lente" cx="1" cy="-4" rx="2.6" ry="9"/><circle class="mi-la" cx="1" cy="10" r="1.8"/>
        <rect class="mi-am" x="-36" y="-11" width="17" height="6" rx="1"/><path class="mi-gr" d="M-36 2h17 M-36 7h17"/>
        ${lcd(-110, -12, 62, 22, { fs: 15, unidad: '°C', r: 'lcd', ini: '---' })}</g>`;
  },
  preparar(ins, R) {
    const c = ins.cond, o = ins.obj || {}, d = lerp(58, 168, (c.distancia - 10) / 110), xl = 300 - d, punto = c.distancia * 10 / ins.modelo.optica, ancho = o.ancho ?? 40, cos = Math.max(0.3, Math.cos(c.angulo * Math.PI / 180));
    T(R.arma, `translate(${n1(xl)} 118)`); T(R.placa, `rotate(${c.angulo} 300 118)`);
    const sp = clamp(punto * 1.1 / cos, 4, 118), fr = clamp(ancho * 1.1, 4, 110);
    A(R.franja, { y: n1(118 - fr / 2), height: n1(fr) });
    A(R.cono, { points: `${n1(xl + 3)},112 300,${n1(118 - sp / 2)} 300,${n1(118 + sp / 2)} ${n1(xl + 3)},117` }); A(R.haz, { x1: n1(xl + 3), y1: 128, x2: 300, y2: 118 });
    const k = 0.62, ib = clamp(ancho * k, 2, 46); A(R.ibanda, { y: n1(23 - ib / 2), height: n1(ib) }); A(R.ipunto, { rx: n1(punto * k / 2), ry: n1(punto * k / 2 / cos) });
    X(R.icap, 'círculo de ' + fmt(punto / cos, 0) + ' mm'); X(R.angt, c.angulo ? 'a ' + c.angulo + '° de frente' : '');
  },
  async animar(ins, R, lec, ctl) {
    const raiz = R.haz.ownerSVGElement; raiz.classList.add('laser'); X(R.lcde, '');
    await tween(110, (k) => T(R.gatillo, `rotate(${-14 * k} -66 18)`), ctl);
    const base = lec.valor, d = decimalesDe(ins.modelo.resolucion);
    await tween(820, (k, t) => X(R.lcd, fmt(base * (0.55 + 0.45 * k) + (1 - t) * Math.sin(t * 40) * base * 0.04, d)), ctl);
    X(R.lcd, fmt(base, d)); X(R.lcde, 'HOLD'); await tween(110, (k) => T(R.gatillo, `rotate(${-14 * (1 - k)} -66 18)`), ctl); await pausa(500, ctl); raiz.classList.remove('laser');
  }
};

/* ── Termómetro de contacto con pantalla (termopar) ── */
TIPOS.termopar = {
  nombre: 'Termómetro de contacto', unidad: '°C', resolucion: 0.1, repetibilidad: 0.4, rango: [-50, 1200], accion: 'Tocar la pieza con la sonda', extra: { tau: 2.2, cargaTermica: 0.012 },
  ayuda: 'Toca la pieza y tarda en llegar a su temperatura. Si leen antes, leen de menos.',
  controles: [{ id: 'espera', nombre: 'Tiempo de contacto', min: 1, max: 20, paso: 1, valor: 12, unidad: 's' }],
  uso(c, verdad) {
    const amb = c.obj.ambiente ?? 25, f = 1 - Math.exp(-c.cond.espera / c.m.tau), avisos = [];
    if (f < 0.985) avisos.push('Leyeron antes de que la cifra dejara de subir.');
    return { delta: (amb - verdad) * (1 - f) - (verdad - amb) * c.m.cargaTermica * f, avisos, extra: { estabilizado: f, ambiente: amb } };
  },
  dibujar() {
    return `<ellipse class="mi-so" cx="76" cy="204" rx="56" ry="6"/><rect class="mi-cs" x="168" y="170" width="168" height="34" rx="3"/><rect class="mi-pz" x="168" y="158" width="168" height="16" rx="2"/><rect class="mi-pzs" x="168" y="170" width="168" height="4"/>
      <rect class="mi-cal" x="216" y="158" width="62" height="6" rx="2"/>
      <g class="mi-vapor"><path d="M226 150q-5-7 0-14t0-14"/><path d="M247 150q-5-7 0-14t0-14"/><path d="M268 150q-5-7 0-14t0-14"/></g>
      <path class="mi-cable" data-r="cable" d="M76 30 C76 -6 247 -18 247 34"/>
      <g data-r="sonda"><rect class="mi-go" x="240" y="34" width="14" height="46" rx="5"/><rect class="mi-cl" x="243" y="40" width="3" height="32" rx="1.5"/><rect class="mi-a" x="245" y="80" width="4" height="58"/><circle class="mi-a" cx="247" cy="138" r="3"/></g>
      <circle class="mi-onda" data-r="onda" cx="247" cy="156" r="0"/>
      <rect class="mi-am" x="62" y="24" width="28" height="16" rx="3"/><rect class="mi-go" x="22" y="36" width="108" height="162" rx="14"/><rect class="mi-c" x="28" y="42" width="96" height="150" rx="9"/><rect class="mi-cl" x="34" y="42" width="84" height="4" rx="2"/>
      ${lcd(38, 58, 76, 40, { fs: 26, unidad: '°C', r: 'lcd', ini: '---' })}
      <circle class="mi-ro" cx="50" cy="128" r="9"/><circle class="mi-cl" cx="76" cy="128" r="9"/><circle class="mi-cl" cx="102" cy="128" r="9"/><rect class="mi-cl" x="41" y="150" width="70" height="12" rx="6"/>
      <text class="mi-rot" x="76" y="181" text-anchor="middle" font-size="8.5">sonda tipo K</text>`;
  },
  preparar(ins, R) { T(R.sonda, 'translate(0 -22)'); A(R.cable, { d: 'M76 30 C76 -6 247 -40 247 12' }); },
  async animar(ins, R, lec, ctl) {
    const amb = lec.extra.ambiente ?? 25, d = decimalesDe(ins.modelo.resolucion), tau = ins.modelo.tau, esp = lec.cond.espera; X(R.lcde, ''); X(R.lcd, fmt(amb, d));
    await tween(380, (k) => { T(R.sonda, `translate(0 ${-22 + 40 * k})`); A(R.cable, { d: `M76 30 C76 -6 247 ${n1(-40 + 40 * k)} 247 ${n1(12 + 40 * k)}` }); }, ctl, entraSale);
    tween(500, (k) => A(R.onda, { r: n1(16 * k), opacity: n1(1 - k) }), ctl);
    const fin = 1 - Math.exp(-esp / tau);
    await tween(clamp(500 + esp * 110, 700, 2200), (k, t) => { const f = 1 - Math.exp(-esp * t / tau); X(R.lcd, fmt(amb + (lec.valor - amb) * f / fin, d)); X(R.lcde, t < 1 ? 'subiendo' : ''); }, ctl, lineal);
    X(R.lcd, fmt(lec.valor, d)); X(R.lcde, fin < 0.985 ? 'subiendo' : 'estable');
    await pausa(200, ctl); await tween(320, (k) => { T(R.sonda, `translate(0 ${18 - 40 * k})`); A(R.cable, { d: `M76 30 C76 -6 247 ${n1(-40 * k)} 247 ${n1(52 - 40 * k)}` }); }, ctl, entraSale);
  }
};

/* ── Termohigrómetro de ambiente ── */
TIPOS.termohigrometro = {
  nombre: 'Termohigrómetro', unidad: '°C', resolucion: 0.1, repetibilidad: 0.2, rango: [-10, 60], accion: 'Leer el ambiente', extra: { magnitud: 'temperatura', resolucionHumedad: 1, repetibilidadHumedad: 1.5, tau: 3 },
  ayuda: 'Mide el aire donde está colgado, no donde está la pieza.',
  controles: [{ id: 'espera', nombre: 'Minutos en el lugar antes de leer', min: 1, max: 15, paso: 1, valor: 10, unidad: 'min' }],
  propio(c, verdad) {
    const v = typeof verdad === 'object' ? verdad : { temperatura: verdad, humedad: c.obj.humedad ?? 50 }, prev = c.obj.previo ?? { temperatura: 22, humedad: 45 };
    const f = 1 - Math.exp(-c.cond.espera / c.m.tau), avisos = f < 0.95 ? ['Leyeron recién llegados: el aparato todavía traía el clima de donde venía.'] : [];
    const t = redondear(lerp(prev.temperatura, v.temperatura, f) + c.m.sesgo + c.op.sesgo + c.azar.normal(0, c.m.repetibilidad), c.m.resolucion);
    const h = clamp(redondear(lerp(prev.humedad, v.humedad, f) + c.azar.normal(0, c.m.repetibilidadHumedad), c.m.resolucionHumedad), 0, 100), hum = c.m.magnitud === 'humedad';
    return { valor: hum ? h : t, unidad: hum ? '% HR' : '°C', verdad: hum ? v.humedad : v.temperatura, avisos, extra: { temperatura: t, humedad: h, estabilizado: f } };
  },
  dibujar() {
    let rej = ''; for (let i = 0; i < 6; i++) rej += `<rect class="mi-as" x="${150 + (i % 2) * 4}" y="${40 + i * 5}" width="${60 - (i % 2) * 8}" height="2.4" rx="1.2"/>`;
    return `<circle class="mi-as" cx="180" cy="14" r="4"/><path class="mi-gu" d="M180 14v14"/>
      <rect class="mi-as" x="98" y="29" width="164" height="182" rx="16"/><rect class="mi-al" x="98" y="24" width="164" height="182" rx="16"/><rect class="mi-a" x="98" y="190" width="164" height="16" rx="8"/>${rej}
      <g transform="translate(114 78)"><rect class="mi-cs" x="-4" y="-4" width="140" height="102" rx="6"/><rect class="mi-lc" width="132" height="94" rx="3"/>
        <text class="mi-lf" x="100" y="40" font-size="40" text-anchor="end">88.8</text><text class="mi-lt" data-r="lcd" x="100" y="40" font-size="40" text-anchor="end">--.-</text><text class="mi-lu" x="104" y="22" font-size="13">°C</text>
        <line class="mi-ldiv" x1="6" y1="52" x2="126" y2="52"/>
        <text class="mi-lf" x="82" y="84" font-size="30" text-anchor="end">88</text><text class="mi-lt" data-r="hum" x="82" y="84" font-size="30" text-anchor="end">--</text><text class="mi-lu" x="87" y="84" font-size="12">% HR</text>
        <g data-r="est">${[0, 1, 2, 3].map((i) => `<rect class="mi-lseg" x="${8 + i * 7}" y="64" width="5" height="${6 + i * 3}" transform="translate(0 ${-i * 3})"/>`).join('')}</g></g>
      <circle class="mi-cs" cx="150" cy="197" r="4"/><circle class="mi-cs" cx="180" cy="197" r="4"/><circle class="mi-cs" cx="210" cy="197" r="4"/>`;
  },
  preparar() {},
  async animar(ins, R, lec, ctl) {
    const e = lec.extra, seg = [...R.est.children];
    await tween(1300, (k, t) => { X(R.lcd, fmt(lerp(e.temperatura - 2.4, e.temperatura, k), decimalesDe(ins.modelo.resolucion))); X(R.hum, fmt(lerp(e.humedad + 6, e.humedad, k), 0)); seg.forEach((s, i) => s.classList.toggle('on', t * 4 * e.estabilizado > i)); }, ctl);
    X(R.lcd, fmt(e.temperatura, decimalesDe(ins.modelo.resolucion))); X(R.hum, fmt(e.humedad, 0));
  }
};

/* ── Dinamómetro de jalón ── */
TIPOS.dinamometro = {
  nombre: 'Dinamómetro', unidad: 'N', resolucion: 0.1, repetibilidad: 1.2, rango: [0, 500], accion: 'Jalar hasta que abra', extra: { recorrido: 12 },
  ayuda: 'Guarda el pico: la fuerza más alta antes de que la unión abra o se rompa.',
  controles: [{ id: 'angulo', nombre: 'Ángulo del jalón', min: 0, max: 40, paso: 5, valor: 0, unidad: '°' }, { id: 'tiron', nombre: 'Qué tan de golpe jalan', min: 0, max: 10, paso: 1, valor: 2, unidad: '' }],
  uso(c, verdad) {
    const avisos = []; let delta = 0;
    if (c.cond.angulo > 5) { delta -= verdad * (1 - Math.cos(c.cond.angulo * Math.PI / 180)) * 1.6; avisos.push('Jalan chueco: parte de la fuerza se va de lado y el pico sale más bajo.'); }
    if (c.cond.tiron > 4) { delta += verdad * 0.012 * (c.cond.tiron - 4) * (1 + c.azar.u()); avisos.push('Jalan de golpe: el tirón infla el pico.'); }
    const modo = typeof c.obj.modo === 'function' ? c.obj.modo(c) : c.obj.modo || 'abre';
    return { delta, avisos, extra: { modo } };
  },
  despues(c, lec) {
    const p = lec.valor, rompe = lec.extra.modo === 'rompe', xp = rompe ? 0.78 : 0.66, pts = [];
    for (let i = 0; i <= 60; i++) { const x = i / 60; let f;
      if (x <= xp) f = p * (1 - Math.exp(-3.4 * x / xp)) / (1 - Math.exp(-3.4)) * (1 + 0.012 * Math.sin(x * 55));
      else if (rompe) f = p * Math.max(0.03, 1 - (x - xp) * 28);
      else f = p * (0.52 + 0.48 * Math.exp(-(x - xp) * 30) + 0.05 * Math.sin(x * 70));
      pts.push({ x: x * c.m.recorrido, f: Math.max(0, f) }); }
    lec.extra.curva = pts; lec.extra.xPico = xp * c.m.recorrido; lec.extra.modoTexto = c.obj.modoTexto ?? (rompe ? 'se rompe el material' : 'se abre la unión');
  },
  dibujar() {
    return `<rect class="mi-cs" x="296" y="20" width="64" height="94" rx="3"/><rect class="mi-c" x="296" y="20" width="64" height="8"/><rect class="mi-a" x="288" y="50" width="14" height="10" rx="2"/><rect class="mi-a" x="288" y="80" width="14" height="10" rx="2"/>
      <rect class="mi-pz" x="262" y="62" width="40" height="16" rx="3"/><rect class="mi-pzs" x="262" y="74" width="40" height="4" rx="2"/>
      <path class="mi-tira" data-r="tira" d="M246 70 L264 70"/><path class="mi-mal-t" data-r="rotura" d="" />
      <g data-r="cuerpo"><rect class="mi-go" x="34" y="46" width="30" height="48" rx="8"/><path class="mi-gr" d="M40 56h18 M40 64h18 M40 72h18 M40 80h18"/>
        <rect class="mi-cs" x="60" y="37" width="124" height="70" rx="9"/><rect class="mi-c" x="60" y="33" width="124" height="70" rx="9"/><rect class="mi-cl" x="68" y="33" width="108" height="5" rx="2.5"/>
        ${lcd(72, 46, 72, 32, { fs: 22, unidad: 'N', r: 'lcd', ini: '0.0' })}
        <circle class="mi-ro" cx="165" cy="52" r="7"/><circle class="mi-cl" cx="165" cy="70" r="7"/><circle class="mi-cl" cx="165" cy="88" r="7"/><text class="mi-rot" x="108" y="96" text-anchor="middle" font-size="8">pico</text>
        <rect class="mi-as" x="184" y="64" width="12" height="12" rx="2"/><rect class="mi-a" x="194" y="67" width="40" height="6"/><path class="mi-gancho" d="M234 70h7a8 8 0 1 1 -8 8"/></g>
      <g transform="translate(46 128)"><line class="mi-ej" x1="0" y1="0" x2="0" y2="86"/><line class="mi-ej" x1="0" y1="86" x2="286" y2="86"/><line class="mi-rj" x1="0" y1="43" x2="286" y2="43"/><line class="mi-rj" x1="0" y1="2" x2="286" y2="2"/>
        <path class="mi-curva" data-r="curva" d=""/><g data-r="pico" opacity="0"><circle class="mi-pico" cx="0" cy="0" r="5"/><text class="mi-cap f" data-r="picot" x="0" y="-9" text-anchor="middle" font-size="10.5"></text></g>
        <text class="mi-cap" x="-6" y="-4" font-size="8.5">fuerza</text><text class="mi-cap" x="286" y="98" text-anchor="end" font-size="8.5">recorrido</text><text class="mi-cap f" data-r="modot" x="286" y="14" text-anchor="end" font-size="10"></text></g>`;
  },
  preparar(ins, R) { T(R.cuerpo, ''); A(R.tira, { d: 'M246 70 L264 70' }); },
  async animar(ins, R, lec, ctl) {
    const pts = lec.extra.curva, p = lec.valor, top = Math.max(p * 1.18, 1), xm = pts[pts.length - 1].x, d = decimalesDe(ins.modelo.resolucion), ang = lec.cond.angulo || 0;
    const px = (q) => `${n1(286 * q.x / xm)} ${n1(86 - 84 * q.f / top)}`; let pico = 0; A(R.curva, { d: '' }); A(R.pico, { opacity: 0 }); A(R.rotura, { d: '' }); X(R.modot, ''); X(R.lcde, '');
    await tween(1700, (k) => {
      const n = Math.max(1, Math.round(k * (pts.length - 1))), q = pts[n], dx = -34 * q.x / xm; pico = Math.max(pico, q.f);
      A(R.curva, { d: 'M' + pts.slice(0, n + 1).map(px).join(' L') }); X(R.lcd, fmt(q.f, d)); T(R.cuerpo, `translate(${n1(dx)} 0) rotate(${-ang * 0.4} 246 70)`);
      const suelto = q.x > lec.extra.xPico + 0.2; A(R.tira, { d: suelto ? `M${n1(246 + dx)} 70 q6 ${lec.extra.modo === 'rompe' ? 2 : 9} 10 ${lec.extra.modo === 'rompe' ? 0 : 14}` : `M${n1(246 + dx)} 70 L264 70` });
      if (suelto && lec.extra.modo === 'rompe') A(R.rotura, { d: 'M262 60l-5 6l5 4l-5 6l5 4' });
    }, ctl, lineal);
    const ip = pts.reduce((b, q, i) => (q.f > pts[b].f ? i : b), 0), qp = pts[ip]; A(R.pico, { opacity: 1, transform: `translate(${n1(286 * qp.x / xm)} ${n1(86 - 84 * qp.f / top)})` });
    X(R.picot, 'pico ' + fmt(p, d) + ' N'); X(R.modot, lec.extra.modoTexto); X(R.lcd, fmt(p, d)); X(R.lcde, 'PICO');
    await tween(260, (k) => T(R.cuerpo, `translate(${n1(-34 * (1 - k))} 0)`), ctl);
  }
};

/* ── Vernier digital (calibrador) ── */
TIPOS.vernier = {
  nombre: 'Vernier', unidad: 'mm', resolucion: 0.01, repetibilidad: 0.012, rango: [0, 150], accion: 'Cerrar las mordazas', extra: { visual: [0, 40] },
  ayuda: 'Si aprietan de más o lo ponen chueco, la pieza no cambia pero la cifra sí.',
  controles: [{ id: 'fuerza', nombre: 'Qué tanto aprietan', min: 0, max: 10, paso: 1, valor: 3, unidad: '' }, { id: 'inclinacion', nombre: 'Inclinación del vernier', min: 0, max: 15, paso: 1, valor: 0, unidad: '°' }],
  uso(c, verdad) {
    const avisos = [], blando = c.obj.blandura ?? 0; let delta = 0;
    if (c.cond.fuerza > 5 && blando > 0) { delta -= blando * (c.cond.fuerza - 5) / 5; avisos.push('Aprietan de más y la pieza cede: la lectura sale chica.'); }
    if (c.cond.inclinacion > 2) { delta += verdad * (1 / Math.cos(c.cond.inclinacion * Math.PI / 180) - 1); avisos.push('El vernier está inclinado: mide en diagonal y la lectura sale grande.'); }
    return { delta, avisos };
  },
  dibujar() {
    let tk = ''; for (let i = 0; i <= 74; i++) tk += `M${52 + i * 3.8} 96v${i % 10 === 0 ? 8 : i % 5 === 0 ? 6 : 3.5}`;
    return `<ellipse class="mi-so" cx="180" cy="200" rx="150" ry="6"/>
      <rect class="mi-pz" data-r="pieza" x="50" y="126" width="60" height="52" rx="3"/><rect class="mi-pzs" data-r="piezas" x="50" y="170" width="60" height="8" rx="3"/>
      <g data-r="todo"><rect class="mi-as" x="24" y="96" width="320" height="19"/><rect class="mi-a" x="24" y="96" width="320" height="16"/><rect class="mi-al" x="24" y="96" width="320" height="2.5"/><path class="mi-tk" d="${tk}"/>
      <polygon class="mi-a" points="24,96 50,96 50,182 46,182 36,144 24,144"/><polygon class="mi-al" points="46,112 50,112 50,182 46,182"/><polygon class="mi-a" points="32,96 50,96 50,66 46,66"/>
      <g data-r="corr"><rect class="mi-as" x="142" y="102" width="212" height="4.5"/>
        <polygon class="mi-a" points="50,112 76,112 76,144 64,144 54,182 50,182"/><polygon class="mi-al" points="50,112 54,112 54,182 50,182"/><polygon class="mi-a" points="50,96 68,96 54,66 50,66"/>
        <rect class="mi-cs" x="50" y="87" width="98" height="39" rx="5"/><rect class="mi-c" x="50" y="84" width="98" height="39" rx="5"/><rect class="mi-cl" x="56" y="84" width="86" height="4" rx="2"/>
        ${lcd(60, 92, 60, 23, { fs: 15, fantasma: '888.88', unidad: 'mm', r: 'lcd', ini: '0.00', fu: 6.5 })}
        <circle class="mi-ro" cx="134" cy="97" r="4.5"/><circle class="mi-cl" cx="134" cy="111" r="4.5"/><circle class="mi-as" cx="120" cy="131" r="8"/><circle class="mi-a" cx="120" cy="130" r="8"/><path class="mi-gr2" d="M114 130h12 M120 124v12 M116 126l8 8 M124 126l-8 8"/></g></g>`;
  },
  anchoPx(ins, v) { const [a, b] = ins.modelo.visual; return clamp(lerp(12, 150, (v - a) / (b - a)), 6, 170); },
  preparar(ins, R, lec) {
    const v = lec ? lec.verdad : ins.ultima ? ins.ultima.verdad : (ins.obj && typeof ins.obj.verdad === 'number' ? ins.obj.verdad : lerp(ins.modelo.visual[0], ins.modelo.visual[1], 0.4)), w = this.anchoPx(ins, v);
    A(R.pieza, { width: n1(w) }); A(R.piezas, { width: n1(w) }); T(R.corr, `translate(${n1(w + 56)} 0)`); T(R.todo, `rotate(${n1(-(ins.cond.inclinacion || 0) * 0.7)} 50 150)`); X(R.lcde, '');
  },
  async animar(ins, R, lec, ctl) {
    const w = this.anchoPx(ins, lec.verdad), aprieta = lec.verdad - lec.valor > ins.modelo.resolucion * 4 ? clamp((lec.verdad - lec.valor) / lec.verdad * w * 3, 1, 8) : 0, d = decimalesDe(ins.modelo.resolucion), [va, vb] = ins.modelo.visual, mm = (px) => va + (px - 12) / 138 * (vb - va);
    A(R.pieza, { width: n1(w) }); A(R.piezas, { width: n1(w) }); const inc = lec.cond.inclinacion || 0;
    await tween(900, (k) => { const x = lerp(w + 56, w - aprieta, k); T(R.corr, `translate(${n1(x)} 0)`); X(R.lcd, fmt(Math.max(0, lerp(mm(w + 56), lec.valor, k)), d)); if (x < w) { A(R.pieza, { width: n1(x) }); A(R.piezas, { width: n1(x) }); } }, ctl, entraSale);
    X(R.lcd, fmt(lec.valor, d)); X(R.lcde, inc > 2 ? 'chueco' : 'HOLD');
  }
};

/* ── Galgas de espesores (y galga pasa o no pasa) ── */
TIPOS.galgas = {
  nombre: 'Galgas de espesores', unidad: 'mm', resolucion: 0.1, repetibilidad: 0, rango: [0, 5], accion: 'Probar las hojas', extra: { hojas: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0], limites: null },
  ayuda: 'No da una cifra fina: dice entre qué dos hojas está el hueco.',
  controles: [{ id: 'fuerza', nombre: 'Qué tanto fuerzan la hoja', min: 0, max: 10, paso: 1, valor: 2, unidad: '' }],
  propio(c, verdad) {
    const lim = c.m.limites, hojas = lim ? [lim.pasa, lim.noPasa] : c.m.hojas.slice().sort((a, b) => a - b), avisos = [];
    const holgura = (c.cond.fuerza > 5 ? (c.cond.fuerza - 5) * 0.012 * (c.obj.blandura ?? 1) : 0) + c.op.sesgo + c.azar.normal(0, c.m.repetibilidad);
    if (c.cond.fuerza > 5) avisos.push('Fuerzan la hoja: entra una más gruesa de la que cabe.');
    const entra = hojas.map((h) => h <= verdad + holgura), iPasa = entra.lastIndexOf(true), mayor = iPasa >= 0 ? hojas[iPasa] : 0, sig = hojas[iPasa + 1] ?? null;
    if (lim) { const ok = entra[0] && !entra[1]; return { valor: ok ? 'pasa' : 'no pasa', unidad: '', verdad, avisos, extra: { hojas, entra, entraPasa: entra[0], entraNoPasa: entra[1], texto: ok ? 'Entra la hoja pasa y no entra la hoja no pasa.' : entra[1] ? 'Entra hasta la hoja no pasa: el hueco es grande.' : 'No entra ni la hoja pasa: el hueco es chico.' } }; }
    return { valor: mayor, unidad: 'mm', verdad, avisos, extra: { hojas, entra, pasa: mayor, noPasa: sig, texto: iPasa < 0 ? 'No entra ni la hoja más delgada.' : sig == null ? 'Entra hasta la hoja más gruesa.' : `Entra la de ${fmt(mayor, 2)} y no entra la de ${fmt(sig, 2)}.` } };
  },
  hojasDe(ins) { const l = ins.modelo.limites; return l ? [l.pasa, l.noPasa] : ins.modelo.hojas.slice().sort((a, b) => a - b); },
  dibujar(ins) {
    const hs = this.hojasDe(ins), n = hs.length, lim = ins.modelo.limites; let h = '';
    hs.forEach((v, i) => { const a = n > 1 ? lerp(-66, -6, i / (n - 1)) : -30; h += `<g data-hoja="${i}" transform="rotate(${n1(a)} 64 176)"><rect class="mi-as" x="56" y="168.5" width="168" height="17" rx="8"/><rect class="mi-a" x="56" y="167" width="168" height="17" rx="8"/><rect class="mi-al" x="66" y="168.5" width="150" height="2.5" rx="1"/><text class="mi-grab" x="208" y="179.5" text-anchor="end" font-size="9.5">${lim ? (i ? 'no pasa' : 'pasa') : fmt(v, 2)}</text></g>`; });
    return `<ellipse class="mi-so" cx="120" cy="206" rx="100" ry="6"/>
      <rect class="mi-pz" x="258" y="40" width="92" height="74" rx="3"/><rect class="mi-pzs" x="258" y="106" width="92" height="8"/><rect class="mi-pz" data-r="abajo" x="258" y="128" width="92" height="66" rx="3"/><rect class="mi-pzs" data-r="abajos" x="258" y="186" width="92" height="8"/>
      <path class="mi-cota" data-r="cota" d=""/>
      <g data-r="abanico">${h}</g>
      <g data-r="prueba" opacity="0"><rect class="mi-as" x="0" y="-7" width="168" height="17" rx="8"/><rect class="mi-a" x="0" y="-8.5" width="168" height="17" rx="8"/><text class="mi-grab" data-r="pruebat" x="152" y="4" text-anchor="end" font-size="9.5"></text></g>
      <rect class="mi-cs" x="34" y="160" width="74" height="36" rx="12"/><rect class="mi-c" x="34" y="157" width="74" height="36" rx="12"/><circle class="mi-a" cx="64" cy="175" r="6.5"/><circle class="mi-as" cx="64" cy="175" r="2.5"/>
      <g data-r="marcas" transform="translate(118 214)"></g>`;
  },
  huecoPx(ins, v) { const hs = this.hojasDe(ins), mx = hs[hs.length - 1] * 1.25; return clamp(4 + 20 * v / mx, 4, 28); },
  preparar(ins, R, lec) {
    const v = lec ? lec.verdad : ins.ultima ? ins.ultima.verdad : (ins.obj && typeof ins.obj.verdad === 'number' ? ins.obj.verdad : this.hojasDe(ins)[Math.floor(this.hojasDe(ins).length / 2)]), g = this.huecoPx(ins, v);
    A(R.abajo, { y: n1(114 + g) }); A(R.abajos, { y: n1(172 + g) }); A(R.cota, { d: `M250 114v${n1(g)} M246 114h8 M246 ${n1(114 + g)}h8` }); R.abanico._g = g;
  },
  async animar(ins, R, lec, ctl) {
    const e = lec.extra, hs = e.hojas, lim = ins.modelo.limites, g = this.huecoPx(ins, lec.verdad), yc = 114 + g / 2; this.preparar(ins, R, lec); R.marcas.innerHTML = '';
    const iP = e.entra.lastIndexOf(true), probar = [...new Set([Math.max(0, iP), Math.min(hs.length - 1, iP + 1)])]; let xc = 0;
    for (let q = 0; q < probar.length; q++) {
      const i = probar[q], entra = e.entra[i], hoja = R.abanico.querySelector(`[data-hoja="${i}"]`), a0 = hs.length > 1 ? lerp(-66, -6, i / (hs.length - 1)) : -30, esp = clamp(2 + 18 * hs[i] / (hs[hs.length - 1] * 1.25), 2, 26);
      hoja.setAttribute('opacity', 0.25); X(R.pruebat, lim ? (i ? 'no pasa' : 'pasa') : fmt(hs[i], 2)); A(R.prueba, { opacity: 1 });
      await tween(420, (k) => T(R.prueba, `translate(${n1(lerp(56, 92, k))} ${n1(lerp(176, yc, k))}) rotate(${n1(a0 * (1 - k))} 8 0) scale(1 ${n1(lerp(1, esp / 17, k))})`), ctl, entraSale);
      if (entra) await tween(380, (k) => T(R.prueba, `translate(${n1(92 + 62 * k)} ${n1(yc)}) scale(1 ${n1(esp / 17)})`), ctl);
      else await tween(420, (k, t) => T(R.prueba, `translate(${n1(92 + 6 * Math.sin(t * 22) * (1 - t))} ${n1(yc)}) scale(1 ${n1(esp / 17)})`), ctl, lineal);
      const txt = `${lim ? (i ? 'no pasa' : 'pasa') : fmt(hs[i], 2)}: ${entra ? 'entra' : 'no entra'}`, wc = 28 + txt.length * 5.3, m = document.createElementNS(NS, 'g'); m.setAttribute('transform', `translate(${n1(xc)} 0)`); xc += wc + 8;
      m.innerHTML = `<rect class="${entra ? 'mi-chip ok' : 'mi-chip mal'}" x="-10" y="-11" width="${n1(wc)}" height="18" rx="4"/>${entra ? palomita(1, -3, 0.8) : tache(1, -2, 0.75)}<text class="mi-chip-t" x="12" y="2" font-size="10">${txt}</text>`; R.marcas.append(m);
      await pausa(160, ctl); A(R.prueba, { opacity: 0 }); hoja.setAttribute('opacity', 1);
    }
  }
};

/* ── Medidor de alturas con indicador de carátula ── */
TIPOS.alturas = {
  nombre: 'Medidor de alturas', unidad: 'mm', resolucion: 0.01, repetibilidad: 0.008, rango: [0, 600], accion: 'Bajar el palpador', extra: { visual: [0, 60], ceroPerdido: 0.12 },
  ayuda: 'Mide contra la mesa de granito. Lo que haya debajo de la pieza se suma a la pieza.',
  controles: [{ id: 'suciedad', nombre: 'Rebaba o polvo bajo la pieza', min: 0, max: 10, paso: 1, valor: 0, unidad: '' }, { id: 'cero', nombre: 'Pusieron el cero en la mesa', tipo: 'si-no', valor: 1 }],
  uso(c) {
    const avisos = []; let delta = 0;
    if (c.cond.suciedad > 0) { delta += 0.004 * c.cond.suciedad * (1 + c.azar.u()); if (c.cond.suciedad > 2) avisos.push('Hay rebaba o polvo bajo la pieza: la levanta y la lectura sale alta.'); }
    if (!c.cond.cero) { delta += c.m.ceroPerdido; avisos.push('No pusieron el cero en la mesa: todas las lecturas traen el mismo corrimiento.'); }
    return { delta, avisos };
  },
  dibujar() {
    let esc = ''; for (let i = 0; i < 30; i++) esc += `M82 ${30 + i * 5}h${i % 5 ? -4 : -7}`;
    return `<rect class="mi-gra" x="20" y="192" width="320" height="24" rx="2"/><rect class="mi-gra-l" x="20" y="188" width="320" height="7"/>
      <rect class="mi-cs" x="40" y="174" width="72" height="14" rx="3"/><rect class="mi-as" x="68" y="22" width="16" height="154"/><rect class="mi-a" x="68" y="22" width="13" height="154"/><rect class="mi-al" x="68" y="22" width="3" height="154"/><path class="mi-tk" d="${esc}"/>
      <rect class="mi-pz" data-r="pieza" x="176" y="150" width="100" height="38" rx="2"/><rect class="mi-pzs" data-r="piezas" x="176" y="150" width="100" height="5"/><rect class="mi-rebaba" data-r="rebaba" x="176" y="186" width="100" height="2" opacity="0"/>
      <g data-r="carro"><rect class="mi-as" x="104" y="55" width="92" height="11"/><rect class="mi-a" x="104" y="55" width="92" height="8"/>
        <rect class="mi-cs" x="42" y="42" width="66" height="46" rx="6"/><rect class="mi-c" x="42" y="39" width="66" height="46" rx="6"/><rect class="mi-cl" x="48" y="39" width="54" height="4" rx="2"/>
        ${lcd(49, 49, 52, 22, { fs: 15, fantasma: '888.88', r: 'lcd', ini: '0.00' })}<circle class="mi-a" cx="114" cy="78" r="6"/><circle class="mi-as" cx="114" cy="78" r="2.2"/>
        <rect class="mi-as" x="221" y="92" width="7" height="20"/><g data-r="emb"><rect class="mi-a" x="223" y="108" width="3" height="34"/><circle class="mi-a" cx="224.5" cy="143" r="2.8"/></g>
        <circle class="mi-as" cx="224.5" cy="63" r="35"/><circle class="mi-a" cx="224.5" cy="61" r="35"/><circle class="mi-es" cx="224.5" cy="61" r="30"/>${marcas(224.5, 61, 26, 29, 50, 0, 360, 5, 23.5)}
        <text class="mi-num" x="224.5" y="46" text-anchor="middle" font-size="7">0</text><text class="mi-num" x="224.5" y="81" text-anchor="middle" font-size="7">50</text>
        <g data-r="aguja"><line class="mi-ag" x1="224.5" y1="68" x2="224.5" y2="35"/></g><circle class="mi-c" cx="224.5" cy="61" r="3.4"/></g>`;
  },
  altoPx(ins, v) { const [a, b] = ins.modelo.visual; return clamp(lerp(16, 76, (v - a) / (b - a)), 10, 84); },
  preparar(ins, R, lec) {
    const v = lec ? lec.verdad : ins.ultima ? ins.ultima.verdad : (ins.obj && typeof ins.obj.verdad === 'number' ? ins.obj.verdad : lerp(ins.modelo.visual[0], ins.modelo.visual[1], 0.45)), hp = this.altoPx(ins, v), sucio = ins.cond.suciedad > 2 ? 2.5 : 0;
    A(R.pieza, { y: n1(188 - hp - sucio), height: n1(hp) }); A(R.piezas, { y: n1(188 - hp - sucio) }); A(R.rebaba, { opacity: sucio ? 1 : 0, y: n1(188 - sucio), height: n1(sucio || 1) });
    R.carro._toca = 188 - hp - sucio - 145.8; T(R.carro, `translate(0 ${n1(R.carro._toca - 24)})`); T(R.emb, '');
  },
  async animar(ins, R, lec, ctl) {
    this.preparar(ins, R, lec); const ty = R.carro._toca, d = decimalesDe(ins.modelo.resolucion), frac = ((lec.valor % 1) + 1) % 1; X(R.lcde, '');
    await tween(620, (k) => T(R.carro, `translate(0 ${n1(ty - 24 + 24 * k)})`), ctl, entraSale);
    await tween(900, (k, t) => { const s = Math.min(1, t * 3); T(R.carro, `translate(0 ${n1(ty + 4 * s)})`); T(R.emb, `translate(0 ${n1(-4 * s)})`); T(R.aguja, `rotate(${n1(360 * frac * k)} 224.5 61)`); X(R.lcd, fmt(lec.valor * clamp(k, 0, 1.2), d)); }, ctl, amortiguado);
    T(R.aguja, `rotate(${n1(360 * frac)} 224.5 61)`); X(R.lcd, fmt(lec.valor, d)); X(R.lcde, lec.cond.cero ? '' : 'sin cero');
  }
};

/* ── Manómetro de carátula ── */
TIPOS.manometro = {
  nombre: 'Manómetro', unidad: 'PSI', resolucion: 1, repetibilidad: 0.4, rango: [0, 120], accion: 'Leer la aguja', extra: { zonaRoja: null },
  ayuda: 'Es de aguja: cada quien la lee desde su ángulo y redondea a su modo.',
  controles: [{ id: 'paralaje', nombre: 'Qué tan de lado miran la carátula', min: 0, max: 40, paso: 5, valor: 0, unidad: '°' }],
  uso(c) {
    if (c.cond.paralaje <= 10) return { delta: 0, avisos: [] };
    return { delta: (c.m.rango[1] - c.m.rango[0]) * 0.0045 * (c.cond.paralaje / 10) * (c.op.sesgo < 0 ? -1 : 1), avisos: ['Miran la aguja de lado: se lee corrida contra la escala.'] };
  },
  ang(ins, v) { const [a, b] = ins.modelo.rango; return -135 + 270 * clamp((v - a) / (b - a), -0.02, 1.02); },
  dibujar(ins) {
    const [a, b] = ins.modelo.rango, zr = ins.modelo.zonaRoja; let nums = '';
    for (let i = 0; i <= 6; i++) { const an = (-135 + 45 * i) * Math.PI / 180; nums += `<text class="mi-num" x="${n1(180 + 46 * Math.sin(an))}" y="${n1(98 - 46 * Math.cos(an) + 4)}" text-anchor="middle" font-size="11">${+(a + (b - a) * i / 6).toFixed(1)}</text>`; }
    let arco = ''; if (zr) { const p = (v) => { const an = this.ang(ins, v) * Math.PI / 180; return `${n1(180 + 66 * Math.sin(an))} ${n1(98 - 66 * Math.cos(an))}`; }; arco = `<path class="mi-zr" d="M${p(zr[0])} A66 66 0 ${Math.abs(this.ang(ins, zr[1]) - this.ang(ins, zr[0])) > 180 ? 1 : 0} 1 ${p(zr[1])}"/>`; }
    return `<rect class="mi-as" x="24" y="203" width="312" height="15" rx="3"/><rect class="mi-a" x="24" y="203" width="312" height="5" rx="2"/><rect class="mi-cs" x="120" y="200" width="10" height="21" rx="2"/><rect class="mi-cs" x="230" y="200" width="10" height="21" rx="2"/>
      <rect class="mi-as" x="171" y="178" width="18" height="26"/><rect class="mi-a" x="164" y="186" width="32" height="10" rx="2"/>
      <circle class="mi-cs" cx="180" cy="101" r="87"/><circle class="mi-c" cx="180" cy="98" r="87"/><circle class="mi-a" cx="180" cy="98" r="80"/><circle class="mi-al" cx="180" cy="97" r="76"/><circle class="mi-es" cx="180" cy="98" r="74"/>
      ${arco}${marcas(180, 98, 63, 70, 60, -135, 135, 5, 58)}${nums}
      <text class="mi-num" x="180" y="138" text-anchor="middle" font-size="12">${ins.modelo.unidad}</text>
      <g data-r="aguja"><polygon class="mi-ag-f" points="180,36 183,98 180,116 177,98"/></g><circle class="mi-c" cx="180" cy="98" r="7.5"/><circle class="mi-a" cx="180" cy="98" r="2.6"/>
      <path class="mi-vidrio" d="M124 62 A66 66 0 0 1 176 32"/>
      <g data-r="nota" opacity="0" transform="translate(262 150) rotate(-5)"><rect class="mi-as" x="1" y="2" width="88" height="40" rx="2"/><rect class="mi-es" width="88" height="40" rx="2"/><text class="mi-num" x="8" y="13" font-size="8.5">anotado</text><text class="mi-num f" data-r="notat" x="80" y="33" text-anchor="end" font-size="19"></text></g>`;
  },
  preparar(ins, R) { T(R.aguja, `rotate(${n1(this.ang(ins, ins.ultima ? ins.ultima.crudo : ins.modelo.rango[0]))} 180 98)`); },
  async animar(ins, R, lec, ctl) {
    const a0 = this.ang(ins, ins.modelo.rango[0]), a1 = this.ang(ins, lec.crudo); A(R.nota, { opacity: 0 });
    await tween(1250, (k) => T(R.aguja, `rotate(${n1(lerp(a0, a1, k))} 180 98)`), ctl, amortiguado);
    T(R.aguja, `rotate(${n1(a1)} 180 98)`); X(R.notat, fmt(lec.valor, decimalesDe(ins.modelo.resolucion)) + ' ' + ins.modelo.unidad);
    await tween(260, (k) => A(R.nota, { opacity: n1(k), transform: `translate(262 ${n1(160 - 10 * k)}) rotate(-5)` }), ctl);
  }
};

/* ── Flexómetro ── */
TIPOS.flexometro = {
  nombre: 'Flexómetro', unidad: 'mm', resolucion: 1, repetibilidad: 0.5, rango: [0, 8000], accion: 'Tender la cinta', extra: { visual: [0, 1000] },
  ayuda: 'Bueno para medidas largas. Para décimas de milímetro no alcanza.',
  controles: [{ id: 'inclinacion', nombre: 'Qué tan chueca queda la cinta', min: 0, max: 10, paso: 1, valor: 0, unidad: '°' }, { id: 'gancho', nombre: 'El gancho quedó mal asentado', tipo: 'si-no', valor: 0 }],
  uso(c, verdad) {
    const avisos = []; let delta = 0;
    if (c.cond.inclinacion > 1) { delta += verdad * (1 / Math.cos(c.cond.inclinacion * Math.PI / 180) - 1); avisos.push('La cinta quedó chueca: mide en diagonal y la lectura sale larga.'); }
    if (c.cond.gancho) { delta += c.azar.u() < 0.5 ? -0.9 : 0.9; avisos.push('El gancho no asentó: suma o quita casi un milímetro.'); }
    return { delta, avisos };
  },
  largoPx(ins, v) { const [a, b] = ins.modelo.visual; return clamp(lerp(30, 250, (v - a) / (b - a)), 24, 262); },
  dibujar(ins) {
    const [a, b] = ins.modelo.visual, paso = (b - a) / 20; let tk = '', nums = '';
    for (let i = 0; i <= 24; i++) { const x = 34 + 220 * i / 20; tk += `M${n1(x)} 135v${i % 2 ? 4 : 7}`; if (i % 4 === 0 && i) nums += `<text class="mi-grab" x="${n1(x)}" y="146.5" text-anchor="middle" font-size="6">${Math.round(a + paso * i)}</text>`; }
    return `<ellipse class="mi-so" cx="180" cy="196" rx="158" ry="6"/><rect class="mi-pz" data-r="pieza" x="34" y="152" width="200" height="34" rx="2"/><rect class="mi-pzs" data-r="piezas" x="34" y="180" width="200" height="6"/>
      <clipPath id="${ins.uid}c"><rect data-r="clip" x="28" y="130" width="40" height="20"/></clipPath>
      <g clip-path="url(#${ins.uid}c)"><rect class="mi-cinta" x="30" y="135" width="330" height="13"/><path class="mi-tk" d="${tk}"/>${nums}</g>
      <path class="mi-gancho2" d="M34 133v20h-5v-16"/>
      <g data-r="caja"><rect class="mi-cs" x="-5" y="132" width="10" height="18" rx="2"/><rect class="mi-cs" x="2" y="91" width="68" height="66" rx="14"/><rect class="mi-cinta-c" x="2" y="88" width="68" height="66" rx="14"/><path class="mi-go" d="M2 138h68v2a14 14 0 0 1 -14 14h-40a14 14 0 0 1 -14 -14z"/>
        <circle class="mi-cs" cx="36" cy="116" r="16"/><circle class="mi-a" cx="36" cy="116" r="6"/><rect class="mi-ro" x="24" y="82" width="24" height="10" rx="4"/><rect class="mi-brillo" x="12" y="92" width="34" height="3" rx="1.5"/></g>
      <g data-r="lente" opacity="0"></g>`;
  },
  preparar(ins, R) {
    const v = ins.ultima ? ins.ultima.verdad : (ins.obj && typeof ins.obj.verdad === 'number' ? ins.obj.verdad : lerp(ins.modelo.visual[0], ins.modelo.visual[1], 0.6)), L = this.largoPx(ins, v);
    A(R.pieza, { width: n1(L) }); A(R.piezas, { width: n1(L) }); const x = ins.ultima ? 34 + L + 12 : 52; T(R.caja, `translate(${n1(x)} 0)`); A(R.clip, { width: n1(x - 26) }); if (!ins.ultima) A(R.lente, { opacity: 0 });
  },
  async animar(ins, R, lec, ctl) {
    const L = this.largoPx(ins, lec.verdad), xe = 34 + L, d = decimalesDe(ins.modelo.resolucion); A(R.pieza, { width: n1(L) }); A(R.piezas, { width: n1(L) }); A(R.lente, { opacity: 0 });
    await tween(950, (k) => { const x = lerp(52, xe + 12, k); T(R.caja, `translate(${n1(x)} 0)`); A(R.clip, { width: n1(x - 26) }); }, ctl, entraSale);
    const cx = clamp(xe - 6, 60, 300), base = Math.floor(lec.crudo), off = (lec.crudo - base) * 9; let tk = '', nm = '';
    for (let i = -5; i <= 5; i++) { const x = i * 9 - off, mm = base + i; tk += `M${n1(x)} -18v${mm % 10 === 0 ? 16 : mm % 5 === 0 ? 12 : 8}`; if (mm % 5 === 0) nm += `<text class="mi-grab" x="${n1(x)}" y="8" text-anchor="middle" font-size="8.5">${mm}</text>`; }
    R.lente.innerHTML = `<line class="mi-gu" x1="${n1(xe)}" y1="134" x2="${n1(cx)}" y2="76"/><clipPath id="${ins.uid}l"><circle cx="${n1(cx)}" cy="46" r="30"/></clipPath><circle class="mi-cs" cx="${n1(cx)}" cy="48" r="34"/><circle class="mi-a" cx="${n1(cx)}" cy="46" r="34"/>
      <g clip-path="url(#${ins.uid}l)"><rect class="mi-es" x="${n1(cx - 32)}" y="14" width="64" height="64"/><rect class="mi-cinta" x="${n1(cx - 32)}" y="26" width="64" height="32"/><rect class="mi-pz" x="${n1(cx - 32)}" y="58" width="32" height="22"/><g transform="translate(${n1(cx)} 46)"><path class="mi-tk g" d="${tk}"/>${nm}</g><line class="mi-indice" x1="${n1(cx)}" y1="16" x2="${n1(cx)}" y2="78"/></g>`;
    await tween(300, (k) => A(R.lente, { opacity: n1(k) }), ctl); void d;
  }
};

/* ── Juicio visual, con o sin muestra límite (pasa o no pasa, o calificación en escala) ── */
TIPOS.visual = {
  nombre: 'Juicio visual', unidad: '', resolucion: 1, repetibilidad: 0.16, rango: [0, 1], accion: 'Juzgar la pieza', extra: { limite: 0.5, escala: null, defecto: 'burbuja' },
  ayuda: 'El instrumento es el ojo. Sin muestra límite, cada ojo trae su propio criterio.',
  controles: [{ id: 'muestra', nombre: 'Con la muestra límite a la mano', tipo: 'si-no', valor: 0 }, { id: 'prisa', nombre: 'Prisa al revisar', min: 0, max: 10, paso: 1, valor: 2, unidad: '' }],
  propio(c, verdad) {
    const con = !!c.cond.muestra, k = con ? 0.3 : 1, avisos = [];
    const percibe = verdad + c.op.sesgo * k + c.azar.normal(0, c.m.repetibilidad * c.op.ruido * k * (1 + c.cond.prisa * 0.08));
    if (c.cond.prisa > 6) avisos.push('Revisan con prisa: el ojo se salta lo chico y exagera lo grande.');
    if (c.m.escala) { const [a, b] = c.m.escala, cal = clamp(Math.round(a + (b - a) * percibe), a, b); return { valor: cal, unidad: '', verdad: clamp(Math.round(a + (b - a) * verdad), a, b), avisos, extra: { percibe, severidad: verdad, conMuestra: con } }; }
    const juicio = percibe > c.m.limite ? 'no pasa' : 'pasa', real = verdad > c.m.limite ? 'no pasa' : 'pasa';
    return { valor: juicio, unidad: '', verdad: real, avisos, extra: { percibe, severidad: verdad, conMuestra: con, acierta: juicio === real } };
  },
  defectos(ins, sev, id) {
    const z = E.crearAzar('pieza ' + (id ?? sev)), n = 1 + Math.round(sev * 4); let s = '';
    if (ins.modelo.defecto === 'abertura') { const h = 1 + sev * 20; return `<path class="mi-abertura" d="M52 126 Q124 ${n1(126 - h)} 196 126 Q124 ${n1(126 + h)} 52 126z"/><path class="mi-costura" d="M40 126h12 M196 126h14"/>`; }
    for (let i = 0; i < n; i++) { const r = Math.max(1.5, (2 + sev * 11) * (0.55 + 0.45 * z.u()) * (i ? 0.7 : 1)), x = 58 + z.u() * 130, y = 88 + z.u() * 72; s += `<circle class="mi-burb" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}"/><path class="mi-burb-b" d="M${n1(x - r * 0.55)} ${n1(y - r * 0.2)}a${n1(r * 0.6)} ${n1(r * 0.6)} 0 0 1 ${n1(r * 0.5)} ${n1(-r * 0.45)}"/>`; }
    return s;
  },
  dibujar(ins) {
    const esc = ins.modelo.escala, lim = ins.modelo.limite; let chips = '';
    if (esc) for (let v = esc[0]; v <= esc[1]; v++) chips += `<g data-cal="${v}" transform="translate(${n1(40 + (v - esc[0]) * (172 / Math.max(1, esc[1] - esc[0])) - 13)} 190)"><rect class="mi-cal-c" width="26" height="22" rx="4"/><text class="mi-cal-t" x="13" y="16" text-anchor="middle" font-size="13">${v}</text></g>`;
    const muestraDef = ins.modelo.defecto === 'abertura' ? `<path class="mi-abertura" d="M254 122 Q287 ${n1(122 - 1 - lim * 20)} 320 122 Q287 ${n1(122 + 1 + lim * 20)} 254 122z"/>` : `<circle class="mi-burb" cx="287" cy="122" r="${n1(2 + lim * 11)}"/>`;
    return `<rect class="mi-cs" x="60" y="6" width="150" height="6"/><polygon class="mi-c" points="96,12 164,12 180,32 80,32"/><ellipse class="mi-foco" cx="130" cy="33" rx="34" ry="4"/><polygon class="mi-luz" data-r="luz" points="82,34 178,34 236,${esc ? 184 : 196} 24,${esc ? 184 : 196}"/>
      ${esc ? '' : '<rect class="mi-cs" x="10" y="196" width="340" height="18" rx="2"/><rect class="mi-c" x="10" y="196" width="340" height="4"/>'}
      <rect class="mi-pzs" x="36" y="72" width="176" height="112" rx="11"/><rect class="mi-pz" x="36" y="68" width="176" height="112" rx="11"/><g data-r="def"></g>
      <ellipse class="mi-mirada" data-r="mirada" cx="70" cy="96" rx="24" ry="18" opacity="0"/>
      <g data-r="sinm"><rect class="mi-hueco" x="234" y="66" width="106" height="116" rx="4"/><text class="mi-cap" x="287" y="120" text-anchor="middle" font-size="9.5">sin muestra</text><text class="mi-cap" x="287" y="133" text-anchor="middle" font-size="9.5">límite</text></g>
      <g data-r="muestra" opacity="0"><rect class="mi-as" x="236" y="68" width="106" height="116" rx="3"/><rect class="mi-es" x="234" y="64" width="106" height="116" rx="3"/><path class="mi-ro" d="M237 64h100a3 3 0 0 1 3 3v15h-106v-15a3 3 0 0 1 3-3z"/><text class="mi-bl" x="287" y="77" text-anchor="middle" font-size="9.5">muestra límite</text>
        <rect class="mi-pz" x="246" y="90" width="82" height="62" rx="6"/>${muestraDef}<text class="mi-num" x="287" y="168" text-anchor="middle" font-size="9">hasta aquí pasa</text></g>
      <g data-r="sello" opacity="0"><rect class="mi-sello-r" x="-62" y="-22" width="124" height="44" rx="7"/><g data-r="selloi"></g><text class="mi-sello-t" data-r="sellot" x="12" y="8" text-anchor="middle" font-size="21"></text></g>
      <g data-r="esc">${chips}</g>`;
  },
  preparar(ins, R, lec) {
    const con = !!ins.cond.muestra; A(R.muestra, { opacity: con ? 1 : 0 }); A(R.sinm, { opacity: con ? 0 : 1 });
    const o = ins.obj || {}, sev = lec ? lec.extra.severidad : ins.ultima ? ins.ultima.extra.severidad : (typeof o.verdad === 'number' ? o.verdad : 0.42); R.def.innerHTML = this.defectos(ins, sev, o.id);
  },
  async animar(ins, R, lec, ctl) {
    R.def.innerHTML = this.defectos(ins, lec.extra.severidad, lec.objetivo.id); A(R.sello, { opacity: 0 }); R.esc.querySelectorAll('[data-cal]').forEach((g) => g.classList.remove('on'));
    const rec = [[70, 96], [178, 96], [178, 152], [70, 152], [124, 124]]; A(R.mirada, { opacity: 1 });
    for (let i = 1; i < rec.length; i++) await tween(260, (k) => A(R.mirada, { cx: n1(lerp(rec[i - 1][0], rec[i][0], k)), cy: n1(lerp(rec[i - 1][1], rec[i][1], k)) }), ctl, entraSale);
    A(R.mirada, { opacity: 0 });
    if (ins.modelo.escala) { const g = R.esc.querySelector(`[data-cal="${lec.valor}"]`); if (g) g.classList.add('on'); return; }
    const ok = lec.valor === 'pasa'; R.sello.setAttribute('class', ok ? 'mi-sello ok' : 'mi-sello mal'); R.selloi.innerHTML = ok ? palomita(-40, 1, 1.5) : tache(-42, 0, 1.3); X(R.sellot, ok ? 'Pasa' : 'No pasa');
    await tween(300, (k) => A(R.sello, { opacity: n1(Math.min(1, k * 1.5)), transform: `translate(124 160) rotate(-7) scale(${n1(lerp(1.4, 0.86, k))})` }), ctl, rebote);
  }
};

/* ── Pantalla de la máquina (HMI): tiempos, consignas y lecturas que da el propio equipo ── */
TIPOS.pantalla = {
  nombre: 'Pantalla de la máquina', unidad: '', resolucion: 0.1, repetibilidad: 0, rango: [-1e9, 1e9], accion: 'Leer la pantalla', extra: { parametros: [], muestra: 'consigna', titulo: 'Receta activa' },
  ayuda: 'La pantalla dice lo que la máquina cree que hace. No siempre es lo que le pasa a la pieza.',
  formato: (v, ins, lec) => fmt(v, lec && lec.extra && lec.extra.decimales != null ? lec.extra.decimales : decimalesDe(ins.modelo.resolucion)),
  filaDe(ins, o) { const P = ins.modelo.parametros; let i = P.findIndex((p) => p.id === o.parametro || p.nombre === o.parametro || p.id === o.id); return i; },
  propio(c, verdad) {
    const o = c.obj, i = this.filaDe(c.ins, o), p = i >= 0 ? c.m.parametros[i] : {}, dec = o.decimales ?? p.decimales ?? decimalesDe(c.m.resolucion);
    const mostrado = c.m.muestra === 'real' ? verdad + c.m.sesgo + c.azar.normal(0, c.m.repetibilidad) : (o.consigna ?? p.valor ?? verdad);
    return { valor: +(+mostrado).toFixed(dec), unidad: o.unidad ?? p.unidad ?? '', verdad, avisos: [], extra: { consigna: o.consigna ?? p.valor, real: verdad, fila: i, decimales: dec } };
  },
  dibujar(ins) {
    return `<rect class="mi-cs" x="34" y="24" width="292" height="190" rx="10"/><rect class="mi-c" x="34" y="20" width="292" height="190" rx="10"/><rect class="mi-cl" x="42" y="20" width="276" height="4" rx="2"/>
      <rect class="mi-hmi" x="48" y="34" width="208" height="162" rx="3"/><rect class="mi-hmi-b" x="48" y="34" width="208" height="20" rx="3"/><text class="mi-hmi-t" data-r="tit" x="56" y="48" font-size="10"></text><circle class="mi-led on" cx="246" cy="44" r="3"/>
      <rect class="mi-hmi-sel" data-r="sel" x="52" y="60" width="200" height="25" rx="3" opacity="0"/><g data-r="filas"></g>
      <circle class="mi-am" cx="291" cy="62" r="20"/><circle class="mi-ro" cx="291" cy="62" r="14"/><circle class="mi-ro-o" cx="291" cy="62" r="9"/>
      <circle class="mi-cs" cx="291" cy="118" r="12"/><rect class="mi-a" x="288" y="104" width="6" height="18" rx="2" transform="rotate(35 291 118)"/>
      <circle class="mi-led on" cx="280" cy="164" r="5"/><circle class="mi-led" cx="302" cy="164" r="5"/><text class="mi-rot" x="291" y="186" text-anchor="middle" font-size="8">ciclo</text>`;
  },
  preparar(ins, R) {
    X(R.tit, ins.modelo.titulo); R.filas.innerHTML = '';
    ins.modelo.parametros.slice(0, 5).forEach((p, i) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(0 ${60 + i * 27})`);
      const a = document.createElementNS(NS, 'text'); A(a, { class: 'mi-hmi-t', x: 60, y: 16, 'font-size': 10.5 }); a.textContent = p.nombre;
      const b = document.createElementNS(NS, 'text'); A(b, { class: 'mi-hmi-v', x: 246, y: 18, 'font-size': 15, 'text-anchor': 'end' }); b.textContent = fmt(+p.valor, p.decimales ?? 1) + (p.unidad ? ' ' + p.unidad : ''); g.append(a, b);
      if (i) { const l = document.createElementNS(NS, 'line'); A(l, { class: 'mi-hmi-l', x1: 56, y1: -1, x2: 248, y2: -1 }); g.append(l); } R.filas.append(g); });
  },
  async animar(ins, R, lec, ctl) {
    const f = Math.max(0, lec.extra.fila), fila = R.filas.children[f]; A(R.sel, { opacity: 1 });
    if (fila) fila.lastChild && (fila.children[1].textContent = fmt(lec.valor, lec.extra.decimales) + (lec.unidad ? ' ' + lec.unidad : ''));
    await tween(240 + f * 140, (k) => A(R.sel, { y: n1(60 + lerp(0, f * 27, k)) }), ctl, entraSale);
    await tween(520, (k, t) => A(R.sel, { opacity: n1(0.55 + 0.45 * Math.cos(t * Math.PI * 4)) }), ctl, lineal); A(R.sel, { opacity: 1 });
  }
};

/* ── Brazo de medición por coordenadas con palpador ── */
TIPOS.brazo = {
  nombre: 'Brazo de medición', unidad: 'mm', resolucion: 0.01, repetibilidad: 0.02, rango: [-9999, 9999], accion: 'Tocar el punto con el palpador', extra: {},
  ayuda: 'Toca un punto y da su cota contra el modelo. Si la base se mueve, todo se mueve.',
  controles: [{ id: 'toques', nombre: 'Toques por punto', min: 1, max: 5, paso: 1, valor: 1, unidad: '' }, { id: 'base', nombre: 'Base bien sujeta', tipo: 'si-no', valor: 1 }],
  uso(c) {
    const avisos = []; let delta = 0;
    if (!c.cond.base) { delta += c.azar.normal(0, 0.08) + 0.015 * c.n; avisos.push('La base no está sujeta: el brazo perdió su referencia y las cotas se corren.'); }
    return { delta, avisos, ruido: 1 / Math.sqrt(c.cond.toques), extra: { toques: c.cond.toques } };
  },
  pose(R, tx, ty) {
    const S = [96, 156], L1 = 100, L2 = 92, W = [tx - 16, ty - 30], dx = W[0] - S[0], dy = W[1] - S[1], d = clamp(Math.hypot(dx, dy), 12, L1 + L2 - 1);
    const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), t1 = Math.atan2(dy, dx) - a, Ex = S[0] + L1 * Math.cos(t1), Ey = S[1] + L1 * Math.sin(t1);
    ['b1', 'b1s'].forEach((k) => A(R[k], { x1: S[0], y1: S[1], x2: n1(Ex), y2: n1(Ey) })); ['b2', 'b2s'].forEach((k) => A(R[k], { x1: n1(Ex), y1: n1(Ey), x2: n1(W[0]), y2: n1(W[1]) }));
    A(R.j1, { transform: `translate(${n1(Ex)} ${n1(Ey)})` }); A(R.j2, { transform: `translate(${n1(W[0])} ${n1(W[1])})` }); A(R.p, { x1: n1(W[0]), y1: n1(W[1]), x2: n1(tx - 1.6), y2: n1(ty - 3) }); A(R.rubi, { cx: n1(tx), cy: n1(ty) }); R.rubi._p = [tx, ty];
  },
  dibujar() {
    return `<rect class="mi-cs" x="14" y="198" width="332" height="18" rx="2"/><rect class="mi-c" x="14" y="198" width="332" height="4"/>
      <path class="mi-pz" d="M160 198V146q0-8 8-8h120q8 0 8 8V198z"/><path class="mi-pzs" d="M160 190h136v8h-136z"/><rect class="mi-pzs" x="176" y="138" width="104" height="4" rx="2"/>
      <circle class="mi-onda" data-r="onda" cx="0" cy="0" r="0"/>
      <rect class="mi-cs" x="68" y="180" width="56" height="18" rx="3"/><rect class="mi-c" x="68" y="178" width="56" height="16" rx="3"/><circle class="mi-a" cx="78" cy="186" r="3.5"/><rect class="mi-as" x="86" y="156" width="20" height="24"/><rect class="mi-a" x="86" y="156" width="6" height="24"/>
      <line class="mi-tubo-s" data-r="b1s"/><line class="mi-tubo" data-r="b1"/><line class="mi-tubo-s d" data-r="b2s"/><line class="mi-tubo d" data-r="b2"/><line class="mi-palp" data-r="p"/>
      <circle class="mi-c" cx="96" cy="156" r="11"/><circle class="mi-a" cx="96" cy="156" r="4.5"/><g data-r="j1"><circle class="mi-c" r="10"/><circle class="mi-a" r="4"/></g><g data-r="j2"><circle class="mi-c" r="7.5"/><circle class="mi-a" r="3"/></g>
      <circle class="mi-rubi" data-r="rubi" r="3.6"/>
      <rect class="mi-cs" x="234" y="17" width="116" height="62" rx="6"/><rect class="mi-c" x="234" y="14" width="116" height="62" rx="6"/>${lcd(242, 22, 100, 28, { fs: 19, fantasma: '8888.88', unidad: 'mm', r: 'lcd', ini: '0.00', fu: 6.5 })}
      <text class="mi-rot" data-r="xyz" x="292" y="68" text-anchor="middle" font-size="8">palpador libre</text>`;
  },
  preparar(ins, R) { this.pose(R, 178, 104); },
  async animar(ins, R, lec, ctl) {
    const o = lec.objetivo, xt = lerp(182, 276, clamp(o.u ?? 0.5, 0, 1)), yt = 138 - 3.6, n = Math.min(3, lec.extra.toques || 1), d = decimalesDe(ins.modelo.resolucion); let [cx, cy] = R.rubi._p || [178, 104]; X(R.lcde, '');
    const ir = (x, y, ms) => { const x0 = cx, y0 = cy; cx = x; cy = y; return tween(ms, (k) => this.pose(R, lerp(x0, x, k), lerp(y0, y, k)), ctl, entraSale); };
    for (let i = 0; i < n; i++) { const x = clamp(xt + (i - (n - 1) / 2) * 16, 180, 278);
      await ir(x, 116, i ? 240 : 520); await ir(x, yt, 220); A(R.onda, { cx: n1(x), cy: n1(yt + 3) }); tween(420, (k) => A(R.onda, { r: n1(15 * k), opacity: n1(1 - k) }), ctl);
      X(R.xyz, `X ${fmt(o.x ?? x * 2.4, 1)}  Y ${fmt(o.y ?? 120.5, 1)}  toque ${i + 1} de ${lec.extra.toques}`); X(R.lcd, fmt(lec.valor + (i < n - 1 ? (i ? -1 : 1) * ins.modelo.repetibilidad * 1.3 : 0), d)); await pausa(150, ctl); await ir(x, 116, 180); }
    X(R.lcd, fmt(lec.valor, d)); X(R.lcde, 'cota'); await ir(178, 104, 420);
  }
};

/* ── Escáner 3D óptico: mapa de color de la desviación contra el nominal, con escala y corte de sección ── */
TIPOS.escaner = {
  nombre: 'Escáner 3D', unidad: 'mm', resolucion: 0.01, repetibilidad: 0.03, rango: [-99, 99], accion: 'Escanear la pieza', extra: { tolerancia: 1, columnas: 24, filas: 10 },
  ayuda: 'No mide un punto: mide toda la superficie y la compara contra el modelo.',
  controles: [{ id: 'corte', nombre: 'Dónde pasa el corte de sección', min: 0, max: 100, paso: 5, valor: 50, unidad: '%' }, { id: 'mate', nombre: 'Superficie matizada, sin brillos', tipo: 'si-no', valor: 1 }],
  propio(c, verdad) {
    const nc = c.m.columnas, nf = c.m.filas, ruido = c.m.repetibilidad * (c.cond.mate ? 1 : 5), tol = c.obj.tolerancia ?? c.m.tolerancia, M = [], V = [];
    const base = (u, v, r, q) => (typeof verdad === 'function' ? verdad(u, v) : Array.isArray(verdad) ? verdad[Math.min(verdad.length - 1, Math.floor(v * verdad.length))][Math.min(verdad[0].length - 1, Math.floor(u * verdad[0].length))] : +verdad || 0);
    for (let r = 0; r < nf; r++) { M.push([]); for (let q = 0; q < nc; q++) { const b = base((q + 0.5) / nc, (r + 0.5) / nf, r, q); V.push(b); M[r].push(redondear(b + c.m.sesgo + c.azar.normal(0, ruido), c.m.resolucion)); } }
    const pl = M.flat(), mayor = (a) => a.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0), pt = c.obj.punto;
    const valor = pt ? M[Math.min(nf - 1, Math.floor(pt[1] * nf))][Math.min(nc - 1, Math.floor(pt[0] * nc))] : mayor(pl);
    return { valor, unidad: 'mm', verdad: pt ? base(pt[0], pt[1]) : mayor(V), avisos: c.cond.mate ? [] : ['La superficie brilla: el escáner inventa relieve donde no lo hay.'],
      extra: { mapa: M, min: Math.min(...pl), max: Math.max(...pl), pctFuera: 100 * pl.filter((v) => Math.abs(v) > tol).length / pl.length, tolerancia: tol } };
  },
  clase(d, tol) { const k = clamp(Math.round(3 * d / tol), -3, 3); return 'mi-d ' + (k === 0 ? 'd0' : k > 0 ? 'dp' + k : 'dn' + (-k)); },
  dibujar(ins) {
    const nc = ins.modelo.columnas, nf = ins.modelo.filas, w = 262 / nc, h = 110 / nf; let cel = '', ley = '';
    for (let r = 0; r < nf; r++) for (let q = 0; q < nc; q++) cel += `<rect class="mi-d vacia" data-q="${q}" data-f="${r}" x="${n1(30 + q * w)}" y="${n1(96 + r * h)}" width="${n1(w + 0.4)}" height="${n1(h + 0.4)}"/>`;
    ['dp3', 'dp2', 'dp1', 'd0', 'dn1', 'dn2', 'dn3'].forEach((c, i) => { ley += `<rect class="mi-d ${c}" x="304" y="${n1(96 + i * 110 / 7)}" width="11" height="${n1(110 / 7 + 0.4)}"/>`; });
    const pegas = [[52, 112], [118, 104], [196, 114], [268, 106], [70, 190], [160, 196], [246, 188]].map(([x, y]) => `<circle class="mi-diana" cx="${x}" cy="${y}" r="3"/>`).join('');
    return `<clipPath id="${ins.uid}c"><rect x="30" y="96" width="262" height="110" rx="16"/></clipPath><rect class="mi-pzs" x="30" y="100" width="262" height="110" rx="16"/><rect class="mi-pz" x="30" y="96" width="262" height="110" rx="16"/>
      <g clip-path="url(#${ins.uid}c)" data-r="mapa">${cel}</g>${pegas}<rect class="mi-marco" x="30" y="96" width="262" height="110" rx="16"/>
      ${ley}<text class="mi-cap f" data-r="lmax" x="320" y="104" font-size="9"></text><text class="mi-cap f" x="320" y="154" font-size="9">0</text><text class="mi-cap f" data-r="lmin" x="320" y="205" font-size="9"></text>
      <g data-r="cortg" opacity="0"><line class="mi-corte" data-r="corte" x1="24" y1="150" x2="298" y2="150"/><text class="mi-cap f" data-r="ca" x="18" y="153" text-anchor="end" font-size="9">A</text></g>
      <g data-r="perfil" opacity="0" transform="translate(30 12)"><rect class="mi-perf-f" x="0" y="0" width="262" height="68" rx="3"/><line class="mi-ref" x1="0" y1="12" x2="262" y2="12"/><line class="mi-ref" x1="0" y1="56" x2="262" y2="56"/><line class="mi-ej" x1="0" y1="34" x2="262" y2="34"/>
        <path class="mi-curva" data-r="perf" d=""/><text class="mi-cap" x="4" y="9" font-size="8">corte A-A, desviación contra el modelo</text><text class="mi-cap" data-r="pmax" x="266" y="15" font-size="8"></text><text class="mi-cap" data-r="pmin" x="266" y="59" font-size="8"></text></g>
      <line class="mi-haz" data-r="linea" x1="30" y1="96" x2="30" y2="206" opacity="0"/>
      <g data-r="esc"><path class="mi-cable" d="M0 10 C-30 -20 -60 20 -90 -6"/><rect class="mi-go" x="-7" y="8" width="14" height="28" rx="6"/><path class="mi-cs" d="M-40 38q40-24 80 0l-9 34q-31-14-62 0z"/><path class="mi-c" d="M-40 34q40-24 80 0l-9 34q-31-14-62 0z"/>
        <circle class="mi-cs" cx="-23" cy="46" r="8"/><circle class="mi-lente" cx="-23" cy="46" r="4"/><circle class="mi-cs" cx="23" cy="46" r="8"/><circle class="mi-lente" cx="23" cy="46" r="4"/><rect class="mi-cs" x="-5" y="42" width="10" height="10" rx="2"/><circle class="mi-la" cx="0" cy="47" r="2"/><line class="mi-haz" data-r="rayo" x1="0" y1="52" x2="0" y2="92" opacity="0"/></g>`;
  },
  pintarCorte(ins, R) {
    const lec = ins.ultima; if (!lec || !lec.extra.mapa) return; const M = lec.extra.mapa, nf = M.length, nc = M[0].length, f = clamp(Math.round(ins.cond.corte / 100 * (nf - 1)), 0, nf - 1), tol = lec.extra.tolerancia, y = 96 + (f + 0.5) * 110 / nf;
    A(R.corte, { y1: n1(y), y2: n1(y) }); A(R.ca, { y: n1(y + 3) }); A(R.perf, { d: 'M' + M[f].map((v, q) => `${n1((q + 0.5) * 262 / nc)} ${n1(34 - clamp(v / tol, -1.5, 1.5) * 22)}`).join(' L') });
    X(R.pmax, '+' + fmt(tol, 2)); X(R.pmin, fmt(-tol, 2));
  },
  preparar(ins, R) {
    const tol = (ins.obj && ins.obj.tolerancia) ?? ins.modelo.tolerancia; X(R.lmax, '+' + fmt(tol, 2)); X(R.lmin, fmt(-tol, 2));
    if (ins.ultima) this.pintarCorte(ins, R); else T(R.esc, 'translate(70 0)');
  },
  async animar(ins, R, lec, ctl) {
    const M = lec.extra.mapa, nc = M[0].length, tol = lec.extra.tolerancia, cel = [...R.mapa.children]; cel.forEach((c) => c.setAttribute('class', 'mi-d vacia')); X(R.lmax, '+' + fmt(tol, 2)); X(R.lmin, fmt(-tol, 2));
    A(R.perfil, { opacity: 0 }); A(R.cortg, { opacity: 0 }); A(R.esc, { opacity: 1 }); A(R.linea, { opacity: 1 }); A(R.rayo, { opacity: 1 }); let hecho = -1;
    await tween(2000, (k) => { const x = lerp(30, 292, k), q = Math.floor(k * nc - 0.001); T(R.esc, `translate(${n1(x)} 0)`); A(R.linea, { x1: n1(x), x2: n1(x) });
      for (let j = hecho + 1; j <= q; j++) cel.forEach((c) => { if (+c.dataset.q === j) c.setAttribute('class', this.clase(M[+c.dataset.f][j], tol)); }); hecho = Math.max(hecho, q); }, ctl, lineal);
    cel.forEach((c) => c.setAttribute('class', this.clase(M[+c.dataset.f][+c.dataset.q], tol))); A(R.linea, { opacity: 0 }); A(R.rayo, { opacity: 0 }); ins.ultima = lec; this.pintarCorte(ins, R);
    await tween(380, (k) => { A(R.esc, { opacity: n1(1 - k) }); A(R.perfil, { opacity: n1(k) }); A(R.cortg, { opacity: n1(k) }); }, ctl);
  }
};

/** Tipos de instrumento disponibles. */
export const TIPOS_DE_INSTRUMENTO = Object.keys(TIPOS);
TIPOS.calibrador = TIPOS.vernier; TIPOS.indicador = TIPOS.alturas; TIPOS.termometro = TIPOS.termopar;

/* ───────────────────────── 3. crearInstrumento ───────────────────────── */

let SEQ = 0;
const CLAVES_MODELO = ['nombre', 'unidad', 'resolucion', 'sesgo', 'linealidad', 'repetibilidad', 'deriva', 'rango'];

/** Crea un instrumento simulado.
    opciones: nombre, unidad, resolucion, sesgo, linealidad, repetibilidad, deriva (por medición), rango [mín, máx],
              operadores [{ id, nombre, sesgo, ruido }], condiciones { ... }, semilla, tema ('papel' | 'vidrio'),
              más las propias de cada tipo (por ejemplo optica y emisividad en el pirómetro, hojas en las galgas). */
export function crearInstrumento(tipo, opciones = {}) {
  const def = TIPOS[tipo]; if (!def) throw new Error('Instrumento desconocido: ' + tipo + '. Tipos: ' + TIPOS_DE_INSTRUMENTO.join(', '));
  const modelo = { nombre: def.nombre, unidad: def.unidad, resolucion: def.resolucion, sesgo: 0, linealidad: 0, repetibilidad: def.repetibilidad, deriva: 0, rango: def.rango.slice(), ...(def.extra || {}) };
  Object.keys(opciones).forEach((k) => { if (opciones[k] !== undefined && (k in modelo || CLAVES_MODELO.includes(k))) modelo[k] = opciones[k]; });
  const cond = {}; (def.controles || []).forEach((c) => { cond[c.id] = c.valor; }); Object.assign(cond, opciones.condiciones || {});
  const oyentes = new Set(), ctl = { vel: 1, instantaneo: false, cancelado: false };
  const ins = { tipo, def, uid: 'mi' + (++SEQ), nombre: modelo.nombre, unidad: modelo.unidad, modelo, cond, tema: opciones.tema || 'papel', azar: E.crearAzar(opciones.semilla ?? (Date.now() + SEQ * 7919)), historial: [], ultima: null, obj: null, el: null, ctl,
    operadores: (opciones.operadores || []).map((o) => ({ sesgo: 0, ruido: 1, ...o })), controles: (def.controles || []).map((c) => ({ ...c })), ayuda: def.ayuda };
  let R = null, ui = null, cola = Promise.resolve(), opActual = opciones.operador ?? null, siguiendo = null, enVivo = null;

  const operadorDe = (x) => {
    if (x && typeof x === 'object') return { sesgo: 0, ruido: 1, ...x };
    const o = ins.operadores.find((p) => p.id === x || p.nombre === x); return o || { id: x ?? '', nombre: x ?? '', sesgo: 0, ruido: 1 };
  };
  const objetivoDe = (o) => (o == null ? (ins.obj || { verdad: 0 }) : typeof o === 'number' || typeof o === 'function' ? { verdad: o } : o);
  const textoDe = (v, lec) => (typeof v !== 'number' ? String(v) : def.formato ? def.formato(v, ins, lec) : fmt(v, decimalesDe(modelo.resolucion)));

  /* El modelo común: verdad + sesgo + linealidad + deriva + operador + repetibilidad + error de uso, y al final la resolución. */
  function calcular(objetivo, o = {}) {
    const obj = objetivoDe(objetivo), op = operadorDe(o.operador ?? opActual), c = { ins, obj, cond: { ...cond, ...(o.condiciones || {}) }, op, azar: o.azar || ins.azar, n: ins.historial.length, m: modelo };
    const verdad = typeof obj.verdad === 'function' && tipo !== 'escaner' ? obj.verdad(c) : obj.verdad;
    let lec;
    if (def.propio) lec = def.propio(c, verdad);
    else {
      const uso = def.uso ? def.uso(c, verdad) : { delta: 0, avisos: [] };
      const e = { sesgo: modelo.sesgo + modelo.linealidad * verdad, deriva: modelo.deriva * c.n, operador: op.sesgo, repetibilidad: c.azar.normal(0, modelo.repetibilidad * op.ruido * (uso.ruido ?? 1)), uso: uso.delta };
      const crudo = verdad + e.sesgo + e.deriva + e.operador + e.repetibilidad + e.uso, valor = redondear(clamp(crudo, modelo.rango[0], modelo.rango[1]), modelo.resolucion);
      e.redondeo = valor - crudo; lec = { valor, unidad: modelo.unidad, verdad, crudo, error: e, avisos: uso.avisos || [], extra: uso.extra || {} };
    }
    lec.crudo ??= typeof lec.valor === 'number' ? lec.valor : null; lec.error ??= {}; lec.extra ??= {};
    Object.assign(lec, { instrumento: ins.nombre, tipo, objetivo: obj, operador: op.nombre || '', cond: c.cond, t: Date.now() }); lec.texto = textoDe(lec.valor, lec) + (def.unidadVisible ? ' ' + def.unidadVisible : lec.unidad ? ' ' + lec.unidad : '');
    if (def.despues) def.despues(c, lec);
    return lec;
  }
  function mostrar(lec) {
    if (!ui) return;
    ui.valor.textContent = textoDe(lec.valor, lec); ui.unidad.textContent = def.unidadVisible ?? (lec.unidad || ''); ui.quien.textContent = lec.operador ? 'Midió ' + lec.operador : '';
    ui.avisos.replaceChildren(...(ins.mostrarAvisos === false ? [] : lec.avisos.map((a) => el('li', { text: a }))));
    ui.vivo.textContent = `${ins.nombre}: ${lec.texto}${lec.objetivo.nombre ? ' en ' + lec.objetivo.nombre : ''}.`;
    ui.valor.classList.remove('entra'); void ui.valor.offsetWidth; ui.valor.classList.add('entra');
  }
  function registrar(lec, o) {
    ins.historial.push(lec); ins.ultima = lec; oyentes.forEach((f) => { try { f(lec); } catch (e) { console.error(e); } });
    if (o.registrar !== false) window.DM_REG?.medicion({ instrumento: ins.nombre, objetivo: lec.objetivo.nombre || lec.objetivo.id || '', valor: lec.valor, unidad: lec.unidad, quien: lec.operador });
  }

  /** Mide con animación. Devuelve una promesa con { valor, unidad, t, texto, operador, objetivo, verdad, error, avisos, extra }. */
  ins.medir = (objetivo, o = {}) => {
    const turno = cola.then(async () => {
      if (objetivo != null) ins.obj = objetivoDe(objetivo);
      if (o.condiciones) Object.assign(cond, o.condiciones);
      const lec = calcular(objetivo, o);
      if (ins.el && R) {
        ins.el.dataset.estado = 'midiendo'; if (ui) { ui.boton.disabled = true; ui.obj.textContent = lec.objetivo.nombre || ''; }
        ctl.cancelado = false; const prev = { vel: ctl.vel, inst: ctl.instantaneo }; if (o.velocidad) ctl.vel = o.velocidad; if (o.rapido) ctl.instantaneo = true;
        if (def.preparar) def.preparar(ins, R, lec); if (ui) ui.sincronizar();
        try { await def.animar(ins, R, lec, ctl); } catch (e) { console.error(e); }
        ctl.vel = prev.vel; ctl.instantaneo = prev.inst; ins.el.dataset.estado = 'listo'; if (ui) ui.boton.disabled = false;
      }
      registrar(lec, o); mostrar(lec); return lec;
    });
    cola = turno.catch(() => {}); return turno;
  };
  /** Calcula una lectura sin animar ni registrar (para ensayar un plan o correr muchas de golpe). */
  ins.simular = (objetivo, o = {}) => calcular(objetivo, o);
  /** Avisa cada vez que hay una lectura. Devuelve la función para darse de baja. */
  ins.alMedir = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };
  /** Fija el objetivo que mide el botón de la tarjeta. */
  ins.objetivo = (o) => { ins.obj = objetivoDe(o); if (ui) ui.obj.textContent = ins.obj.nombre || ''; if (R && def.preparar) { const u = ins.ultima; ins.ultima = null; def.preparar(ins, R); ins.ultima = u; } return ins; };
  const tiposConVista = ['escaner'];
  /** Fija quién mide con el botón de la tarjeta. */
  ins.operador = (o) => { opActual = o; return ins; };
  /** Cambia las condiciones de uso (distancia, ángulo, espera, etc.) y actualiza el dibujo. */
  ins.condiciones = (c) => { Object.assign(cond, c || {}); if (R && def.preparar) { if (tiposConVista.includes(tipo) && ins.ultima) def.pintarCorte(ins, R); else def.preparar(ins, R); } if (ui) ui.sincronizar(); return ins; };
  /** Acelera (2, 4, 8) o salta (Infinity) las animaciones siguientes. */
  ins.velocidad = (v) => { ctl.instantaneo = !isFinite(v); ctl.vel = isFinite(v) ? v : 1; return ins; };

  /* Cronómetro en vivo: arranca y detiene con el reloj real. escala: segundos simulados por segundo real. */
  if (tipo === 'cronometro') {
    ins.iniciar = (o = {}) => {
      if (enVivo) return; const t0 = performance.now(), escala = o.escala ?? 1; enVivo = { t0, escala, o }; if (ins.el) ins.el.dataset.estado = 'midiendo'; if (R) X(R.modo, 'corriendo');
      const paso = () => { if (!enVivo) return; if (R) def.pintar(ins, R, (performance.now() - t0) / 1000 * escala); enVivo.raf = requestAnimationFrame(paso); }; paso();
      if (ui) ui.boton.textContent = def.accionViva[1];
    };
    ins.detener = (o = {}) => {
      if (!enVivo) return null; cancelAnimationFrame(enVivo.raf); const real = (performance.now() - enVivo.t0) / 1000 * enVivo.escala, op = operadorDe(o.operador ?? enVivo.o.operador ?? opActual), opts = { ...enVivo.o, ...o }; enVivo = null;
      const crudo = Math.max(0, real + modelo.sesgo + op.sesgo + ins.azar.normal(0, modelo.repetibilidad * op.ruido)), obj = objetivoDe(opts.objetivo);
      const lec = { valor: redondear(crudo, modelo.resolucion), unidad: 's', verdad: real, crudo, error: { operador: op.sesgo }, avisos: [], extra: {}, instrumento: ins.nombre, tipo, objetivo: obj, operador: op.nombre || '', cond: { ...cond }, t: Date.now() };
      lec.texto = textoDe(lec.valor) + ' min:s'; if (R) { def.pintar(ins, R, lec.valor); X(R.modo, 'detenido'); } if (ins.el) ins.el.dataset.estado = 'listo'; if (ui) ui.boton.textContent = def.accionViva[0];
      registrar(lec, opts); mostrar(lec); return lec;
    };
  }

  /** Dibuja el instrumento dentro de un contenedor. opciones: tema, compacto, sinBoton, conControles, enVivo (cronómetro), titulo. */
  ins.montar = (contenedor, o = {}) => {
    const host = dom(contenedor); if (o.tema) ins.tema = o.tema; if (o.mostrarAvisos === false) ins.mostrarAvisos = false;
    const svg = svgDe(def.dibujar(ins)); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', ins.nombre + '. ' + (def.ayuda || ''));
    const vivo = tipo === 'cronometro' && o.enVivo;
    ui = { obj: el('span', { class: 'mi-obj' }), valor: el('span', { class: 'cifra mi-valor', text: '\u00B7\u00B7\u00B7' }), unidad: el('span', { class: 'mi-unidad', text: def.unidadVisible ?? modelo.unidad }), quien: el('span', { class: 'mi-quien' }), avisos: el('ul', { class: 'mi-avisos' }), vivo: el('span', { class: 'med-sr', 'aria-live': 'polite' }) };
    ui.boton = el('button', { class: 'med-btn prim mi-medir', type: 'button', text: vivo ? def.accionViva[0] : (o.accion || def.accion), onclick: () => { if (vivo) { if (enVivo) ins.detener(); else ins.iniciar({ escala: o.escala }); } else ins.medir(); } });
    const res = typeof modelo.resolucion === 'number' && modelo.unidad && !def.propio ? `de ${fmt(modelo.resolucion, decimalesDe(modelo.resolucion))} en ${fmt(modelo.resolucion, decimalesDe(modelo.resolucion))} ${modelo.unidad}` : '';
    const ctrls = el('div', { class: 'mi-controles' }), entradas = [];
    if (o.conControles) ins.controles.forEach((c) => {
      const id = ins.uid + '-' + c.id, sal = el('output', { class: 'mi-ctl-v', for: id });
      const inp = c.tipo === 'si-no' ? el('input', { type: 'checkbox', id }) : el('input', { type: 'range', id, min: c.min, max: c.max, step: c.paso || 1 });
      const pinta = () => { if (c.tipo === 'si-no') { inp.checked = !!cond[c.id]; sal.textContent = cond[c.id] ? 'sí' : 'no'; } else { inp.value = cond[c.id]; sal.textContent = cond[c.id] + (c.unidad ? ' ' + c.unidad : ''); } };
      inp.addEventListener('input', () => { cond[c.id] = c.tipo === 'si-no' ? (inp.checked ? 1 : 0) : +inp.value; pinta(); ins.condiciones({}); });
      entradas.push(pinta); pinta(); ctrls.append(el('div', { class: 'mi-ctl' + (c.tipo === 'si-no' ? ' sn' : '') }, el('label', { for: id, text: c.nombre }), inp, sal));
    });
    ui.sincronizar = () => entradas.forEach((f) => f());
    ins.el = el('div', { class: 'mi' + (o.compacto ? ' mi-compacto' : ''), 'data-med-tema': ins.tema, 'data-tipo': tipo, 'data-estado': 'reposo' },
      el('div', { class: 'mi-cab' }, el('b', { class: 'mi-nombre', text: o.titulo || ins.nombre }), res ? el('span', { class: 'mi-res', text: res }) : null, ui.obj),
      el('div', { class: 'mi-lienzo' }, svg),
      el('div', { class: 'mi-pie' }, el('div', { class: 'mi-lectura' }, ui.valor, ui.unidad, ui.quien), o.sinBoton ? null : ui.boton),
      ui.avisos, o.conControles && ins.controles.length ? ctrls : null, o.conAyuda && def.ayuda ? el('p', { class: 'mi-ayuda', text: def.ayuda }) : null, ui.vivo);
    R = refsDe(svg); if (ins.obj) ui.obj.textContent = ins.obj.nombre || ''; if (def.preparar) def.preparar(ins, R);
    if (host) host.append(ins.el); return ins.el;
  };

  /** Hace que la tarjeta siga un ancla de la escena 3D. mundo: { proyectar, alCuadro, lienzo }. Devuelve la función para soltarla.
      opciones: dx, dy (desplazamiento en px desde el ancla), capa (dónde colgarla), tema, y las de montar. */
  ins.seguir = (mundo, ancla, o = {}) => {
    if (siguiendo) siguiendo();
    const capa = dom(o.capa) || document.body, dx = o.dx ?? 36, dy = o.dy ?? -40, caja = el('div', { class: 'mi-flota', style: 'opacity:0' });
    const guia = svgDe('<line class="mi-guia" x1="0" y1="0" x2="0" y2="0"/><circle class="mi-guia-p" r="5"/><circle class="mi-guia-a" r="5"/>', '0 0 1 1', 'mi-guia-svg'); guia.removeAttribute('viewBox');
    if (!ins.el) ins.montar(null, { tema: 'vidrio', compacto: true, ...o }); caja.append(guia, ins.el); capa.append(caja);
    const sal = {}, ln = guia.querySelector('line'); let w = 0, h = 0;
    const paso = () => {
      const p = mundo.proyectar(ancla, sal), base = mundo.lienzo && capa === document.body ? mundo.lienzo.getBoundingClientRect() : { left: 0, top: 0 };
      if (!w) { w = ins.el.offsetWidth; h = ins.el.offsetHeight; }
      caja.style.opacity = p.visible ? 1 : 0; caja.style.pointerEvents = p.visible ? '' : 'none'; if (!p.visible) return;
      const x = p.x + base.left + (capa === document.body ? window.scrollX : 0), y = p.y + base.top + (capa === document.body ? window.scrollY : 0);
      caja.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; ins.el.style.transform = `translate(${dx}px, ${dy < 0 ? dy - h : dy}px)`;
      A(ln, { x2: dx, y2: dy });
    };
    const baja = mundo.alCuadro(paso); paso();
    siguiendo = () => { baja(); caja.remove(); siguiendo = null; }; return siguiendo;
  };
  ins.destruir = () => { ctl.cancelado = true; if (siguiendo) siguiendo(); if (enVivo) cancelAnimationFrame(enVivo.raf); if (ins.el) ins.el.remove(); oyentes.clear(); };
  return ins;
}

/** Ficha de cada tipo: nombre, unidad, resolución, repetibilidad por defecto, acción, ayuda y controles. Sirve para armar menús. */
export function fichaInstrumento(tipo) { const d = TIPOS[tipo]; return d ? { tipo, nombre: d.nombre, unidad: d.unidad, resolucion: d.resolucion, repetibilidad: d.repetibilidad, rango: d.rango, accion: d.accion, ayuda: d.ayuda, controles: (d.controles || []).map((c) => ({ ...c })) } : null; }

/* ───────────────────────── 4. Hoja de datos ───────────────────────── */

/** Hoja de datos viva: se llena medición por medición y lleva la cuenta.
    opciones: titulo, columnas [{ id, nombre, num, decimales }], valor (id de la columna con la lectura), tolerancia { min, max },
              decimales, alto (px máximos del cuerpo), tema, sinCopiar, sinResumen. */
export function crearHoja(contenedor, o = {}) {
  const cols = o.columnas || [{ id: 'n', nombre: 'N.º' }, { id: 'pieza', nombre: 'Pieza' }, { id: 'quien', nombre: 'Quién' }, { id: 'valor', nombre: 'Lectura', num: true }];
  const tol = o.tolerancia || {}, dec = o.decimales ?? 1, filas = [], cv = o.valor || 'valor', st = {};
  const tbody = el('tbody'), cuenta = el('span', { class: 'mh-cuenta', text: 'Sin mediciones todavía' }), pie = el('dl', { class: 'mh-pie' });
  [['media', 'media'], ['desv', 'desviación'], ['min', 'mínimo'], ['max', 'máximo']].forEach(([k, t]) => { st[k] = el('dd', { class: 'cifra', text: '\u2013' }); pie.append(el('div', {}, el('dt', { text: t }), st[k])); });
  const cuerpo = el('div', { class: 'mh-cuerpo', tabindex: 0, role: 'region', 'aria-label': o.titulo || 'Hoja de datos' }, el('table', {}, el('thead', {}, el('tr', {}, cols.map((c) => el('th', { scope: 'col', class: c.num ? 'num' : '', text: c.nombre })))), tbody));
  const copiar = el('button', { class: 'med-btn chico', type: 'button', text: 'Copiar los datos' });
  copiar.addEventListener('click', async () => { try { await navigator.clipboard.writeText(api.csv()); copiar.textContent = 'Datos copiados'; } catch (e) { copiar.textContent = 'No se pudo copiar'; } setTimeout(() => { copiar.textContent = 'Copiar los datos'; }, 1800); });
  const raiz = el('section', { class: 'mh', 'data-med-tema': o.tema || 'papel' }, el('header', { class: 'mh-cab' }, el('b', { text: o.titulo || 'Hoja de datos' }), cuenta, o.sinCopiar ? null : copiar), cuerpo, o.sinResumen ? null : pie);
  if (o.alto) cuerpo.style.maxHeight = o.alto + 'px';
  const txt = (c, v) => (v == null ? '' : c.num && typeof v === 'number' ? fmt(v, c.decimales ?? dec) : String(v));
  const resumir = () => {
    const v = filas.map((f) => f[cv]).filter((x) => typeof x === 'number'); cuenta.textContent = !filas.length ? 'Sin mediciones todavía' : filas.length === 1 ? '1 medición' : filas.length + ' mediciones';
    st.media.textContent = v.length ? fmt(E.media(v), dec + 1) : '\u2013'; st.desv.textContent = v.length > 1 ? fmt(E.desv(v), dec + 1) : '\u2013'; st.min.textContent = v.length ? fmt(E.minimo(v), dec) : '\u2013'; st.max.textContent = v.length ? fmt(E.maximo(v), dec) : '\u2013';
  };
  const api = {
    el: raiz,
    /** Agrega una fila (objeto con las claves de las columnas). */
    agregar(f, { animar = true } = {}) {
      const fila = { n: filas.length + 1, ...f }; filas.push(fila); const v = fila[cv], bajo = typeof v === 'number' && tol.min != null && v < tol.min, alto = typeof v === 'number' && tol.max != null && v > tol.max;
      tbody.append(el('tr', { class: (animar ? 'entra' : '') + (bajo || alto ? ' fuera' : '') }, cols.map((c) => el('td', { class: c.num ? 'num' : '' }, txt(c, fila[c.id]), c.id === cv && (bajo || alto) ? el('span', { class: 'mh-marca', text: bajo ? 'bajo' : 'alto' }) : null))));
      cuerpo.scrollTop = cuerpo.scrollHeight; resumir(); return fila;
    },
    limpiar() { filas.length = 0; tbody.replaceChildren(); resumir(); },
    filas: () => filas.slice(), valores: () => filas.map((f) => f[cv]),
    csv: () => [cols.map((c) => c.nombre).join('\t'), ...filas.map((f) => cols.map((c) => f[c.id] ?? '').join('\t'))].join('\n'),
    destruir() { raiz.remove(); }
  };
  if (dom(contenedor)) dom(contenedor).append(raiz); return api;
}

/* ───────────────────────── 5. Estudio del sistema de medición ───────────────────────── */

const ICONO = { ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', alerta: '<path d="M12 5v8.5M12 17.6v.4"/>', mal: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>' };
const NIVEL = { ok: 'Sirve', alerta: 'Sirve con reservas', mal: 'No sirve' };
function icono(nivel) { const s = svgDe(ICONO[nivel] || ICONO.alerta, '0 0 24 24', 'me-ico ' + nivel); s.setAttribute('aria-hidden', 'true'); return s; }
const tablaDe = (cab, filas) => el('table', { class: 'med-tabla' }, el('thead', {}, el('tr', {}, cab.map((c, i) => el('th', { scope: 'col', class: i ? 'num' : '', text: c })))), el('tbody', {}, filas.map((f) => el('tr', {}, f.map((c, i) => el(i ? 'td' : 'th', { scope: i ? null : 'row', class: i ? 'num' : '', text: c }))))));

/** Mini estudio del sistema de medición con veredicto en palabras simples.
    tipo 'rr':             { datos: [{ pieza, operador, valor }], tolerancia }                R&R cruzado por ANOVA
    tipo 'kappa':          { juicios: { Nombre: [...], Otro: [...] }, patron: [...] }         acuerdo entre inspectores (atributos)
    tipo 'icc':            { calificaciones: matriz[pieza][evaluador], evaluadores: [...] }   escala visual con varios evaluadores
    tipo 'discriminacion': { matriz: [pieza][repetición], incremento }                        niveles que distingue el instrumento
    Devuelve { el, resultado, veredicto }. */
export function crearEstudio(contenedor, o = {}) {
  const tema = o.tema || 'papel', grafica = el('div', { class: 'me-grafica' }), dec = o.decimales ?? 2; let res, ver, cifras = [], calc = [], despues = null;
  if (o.tipo === 'rr') {
    res = E.rrCruzado(o.datos, { tolerancia: o.tolerancia }); ver = E.veredictoRR(res.pctEstudio.rr, res.ndc); const inst = res.pctEstudio.repetibilidad >= res.pctEstudio.reproducibilidad;
    cifras = [[fmt(res.pctEstudio.rr, 1) + ' %', 'de la variación que ven la pone el sistema de medición'], [isFinite(res.ndc) ? String(res.ndc) : 'muchos', res.ndc === 1 ? 'grupo: no separa unas piezas de otras' : 'grupos de piezas que alcanza a distinguir'], [inst ? 'El instrumento' : 'Las personas', 'es de donde viene más ruido']];
    despues = () => crearGrafica('componentes', grafica, { tema, ndc: res.ndc, alto: 150 }).datos(componentesDeRR(res));
    const A2 = res.anova, f = (x, d = 4) => (x == null ? '' : fmt(x, d));
    calc = [el('p', { text: 'Repetibilidad es lo que cambia cuando la misma persona mide la misma pieza otra vez. Reproducibilidad es lo que cambia de una persona a otra. Juntas forman el R&R.' }),
      el('p', {}, el('code', { text: '% de variación del estudio = 100 × desviación R&R / desviación total' }), el('br'), el('code', { text: 'categorías distintas = 1.41 × desviación de las piezas / desviación R&R' })),
      tablaDe(['Fuente', 'Suma de cuadrados', 'g.l.', 'Cuadrado medio', 'F', 'p'], [['Piezas', f(A2.pieza.sc), A2.pieza.gl, f(A2.pieza.cm), f(A2.pieza.f, 2), f(A2.pieza.p, 3)], ['Personas', f(A2.operador.sc), A2.operador.gl, f(A2.operador.cm), f(A2.operador.f, 2), f(A2.operador.p, 3)], ['Pieza por persona', f(A2.interaccion.sc), A2.interaccion.gl, f(A2.interaccion.cm), f(A2.interaccion.f, 2), f(A2.interaccion.p, 3)], ['Repetibilidad', f(A2.repetibilidad.sc), A2.repetibilidad.gl, f(A2.repetibilidad.cm), '', ''], ['Total', f(A2.total.sc), A2.total.gl, '', '', '']]),
      el('p', { text: res.conInteraccion ? 'La interacción pieza por persona se conserva en el modelo.' : 'La interacción pieza por persona no pesa (p mayor de 0.25) y se junta con la repetibilidad.' })];
  } else if (o.tipo === 'kappa') {
    const nombres = Object.keys(o.juicios), J = nombres.map((n) => o.juicios[n]), np = J[0].length, cats = o.categorias || [...new Set(J.flat().concat(o.patron || []))];
    res = nombres.length === 2 ? E.kappaCohen(J[0], J[1], { categorias: cats }) : E.kappaFleiss(J[0].map((_, i) => J.map((j) => j[i])), { categorias: cats });
    ver = E.veredictoKappa(res.kappa); const iguales = J[0].filter((_, i) => J.every((j) => j[i] === J[0][i])).length; res.iguales = iguales; res.piezas = np;
    cifras = [[fmt(res.kappa, 2), 'kappa: 1 es acuerdo total y 0 es como echar un volado'], [fmt(100 * iguales / np, 0) + ' %', 'de las piezas las juzgaron igual'], [String(np - iguales), 'piezas en las que no coincidieron']];
    if (o.patron) { res.contraPatron = nombres.map((n, i) => ({ nombre: n, kappa: E.kappaCohen(J[i], o.patron, { categorias: cats }).kappa, aciertos: J[i].filter((v, q) => v === o.patron[q]).length })); }
    const m = Math.min(np, 40), filas = o.patron ? [...nombres, 'Patrón'] : nombres, JJ = o.patron ? [...J, o.patron] : J, w = 15, x0 = 78; let s = '';
    for (let i = 0; i < m; i++) { const dif = !J.every((j) => j[i] === J[0][i]); if (dif) s += `<rect class="me-dif" x="${x0 + i * w - 1}" y="2" width="${w}" height="${filas.length * 18 + 8}" rx="3"/>`; }
    const buena = o.buena ?? (cats.includes('pasa') ? 'pasa' : cats[0]), mala = cats.find((c) => c !== buena) ?? 'no pasa';
    filas.forEach((n, r) => { s += `<text class="me-eje" data-f="${r}" x="${x0 - 8}" y="${21 + r * 18}" text-anchor="end" font-size="11"></text>`; for (let i = 0; i < m; i++) s += `<circle class="me-pt${JJ[r][i] !== buena ? ' no' : ''}${r >= nombres.length ? ' pat' : ''}" cx="${x0 + i * w + w / 2 - 1}" cy="${17 + r * 18}" r="4.5"/>`; });
    const sv = svgDe(s, `0 0 ${x0 + m * w + 4} ${filas.length * 18 + 12}`, 'me-svg'); sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', `Juicios de ${nombres.join(', ')} en ${m} piezas. Coinciden en ${iguales} de ${np}.`);
    sv.querySelectorAll('[data-f]').forEach((t) => { t.textContent = filas[+t.dataset.f]; }); grafica.append(sv, el('p', { class: 'me-ley' }, el('i', { class: 'me-pt-l' }), String(buena), el('i', { class: 'me-pt-l no' }), String(mala), el('i', { class: 'me-dif-l' }), 'no coincidieron'));
    calc = [el('p', { text: 'Kappa compara cuántas veces coinciden los inspectores contra cuántas coincidirían por pura suerte.' }), el('p', {}, el('code', { text: 'kappa = (acuerdo observado − acuerdo por azar) / (1 − acuerdo por azar)' })),
      tablaDe(['Dato', 'Valor'], [['Acuerdo observado', fmt(100 * res.acuerdo, 1) + ' %'], ['Acuerdo por azar', fmt(100 * res.esperado, 1) + ' %'], ['Kappa', fmt(res.kappa, 3)], ...(res.contraPatron || []).map((c) => [c.nombre + ' contra el patrón', `kappa ${fmt(c.kappa, 2)}, ${c.aciertos} de ${np} aciertos`])]), el('p', { text: 'Criterio usual: 0.75 o más es bueno, menos de 0.40 no sirve.' })];
  } else if (o.tipo === 'icc') {
    const M = o.calificaciones, ev = o.evaluadores || M[0].map((_, i) => 'Evaluador ' + (i + 1)); res = E.icc(M); ver = E.veredictoICC(res.icc2);
    const dif = M.map((f) => E.rango(f)), iguales = dif.filter((d) => d === 0).length, lo = Math.min(...M.flat()), hi = Math.max(...M.flat()), np = M.length, w = Math.max(12, Math.min(22, 320 / np)); let s = '';
    cifras = [[fmt(res.icc2, 2), 'ICC: 1 es que todos califican igual'], [fmt(100 * iguales / np, 0) + ' %', 'de las piezas con la misma calificación de todos'], [String(Math.max(...dif)), 'puntos de diferencia en la pieza más discutida']];
    const y = (v) => 96 - (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * 84;
    for (let v = lo; v <= hi; v++) s += `<line class="me-rej" x1="26" y1="${n1(y(v))}" x2="${30 + np * w}" y2="${n1(y(v))}"/><text class="me-eje" x="20" y="${n1(y(v) + 4)}" text-anchor="end" font-size="10">${v}</text>`;
    M.forEach((f, i) => { const x = 30 + i * w + w / 2; if (dif[i]) s += `<line class="me-ext" x1="${n1(x)}" y1="${n1(y(Math.min(...f)))}" x2="${n1(x)}" y2="${n1(y(Math.max(...f)))}"/>`; f.forEach((v, j) => { s += `<circle class="me-pt e${j % 3}" cx="${n1(x + (j - (f.length - 1) / 2) * 3.2)}" cy="${n1(y(v))}" r="3.6"/>`; }); });
    const sv = svgDe(s, `0 0 ${34 + np * w} 108`, 'me-svg'); sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', `Calificaciones de ${ev.length} evaluadores en ${np} piezas. Coinciden del todo en ${iguales}.`);
    grafica.append(sv, el('p', { class: 'me-ley', text: 'Cada columna es una pieza y cada punto la calificación de un evaluador. La raya marca cuánto se separan.' }));
    calc = [el('p', { text: 'El ICC dice qué parte de las diferencias entre calificaciones viene de las piezas y no de quién califica. Se usa cuando la calificación es una escala (0, 1, 2, 3) y no un simple pasa o no pasa.' }), el('p', {}, el('code', { text: 'ICC(2,1) = (CM piezas − CM error) / (CM piezas + (k − 1) CM error + k (CM evaluadores − CM error) / n)' })),
      tablaDe(['Dato', 'Valor'], [['ICC(2,1), acuerdo absoluto', fmt(res.icc2, 3)], ['ICC(3,1), consistencia', fmt(res.icc3, 3)], ['Cuadrado medio entre piezas', fmt(res.cm.entre, 3)], ['Cuadrado medio entre evaluadores', fmt(res.cm.jueces, 3)], ['Cuadrado medio del error', fmt(res.cm.error, 3)]]), el('p', { text: 'Criterio usual: 0.75 o más es bueno, menos de 0.50 no sirve.' })];
  } else {
    res = E.discriminacion(o.matriz, { incremento: o.incremento }); const niveles = res.niveles ?? res.razon; ver = E.veredictoDiscriminacion(niveles);
    const buena = res.pctFueraX > 50; if (ver.nivel === 'ok' && !buena) ver = { nivel: 'alerta', texto: 'El incremento alcanza, pero las piezas del estudio se parecen demasiado entre sí para probarlo.' };
    cifras = [[fmt(niveles, niveles >= 100 ? 0 : 1), 'niveles distintos que el sistema alcanza a distinguir'], [`${res.fueraX} de ${res.piezas}`, 'promedios fuera de los límites: aquí eso es bueno'], [fmt(res.sigmaMedicion, dec + 1), 'desviación de la medición sola']];
    const xb = res.x.valores, np = xb.length, lo = Math.min(...xb, res.x.lci), hi = Math.max(...xb, res.x.lcs), y = (v) => 100 - (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * 88, w = 320 / np; let s = `<line class="me-lim" x1="6" y1="${n1(y(res.x.lcs))}" x2="330" y2="${n1(y(res.x.lcs))}"/><line class="me-lim" x1="6" y1="${n1(y(res.x.lci))}" x2="330" y2="${n1(y(res.x.lci))}"/><line class="me-rej" x1="6" y1="${n1(y(res.x.lc))}" x2="330" y2="${n1(y(res.x.lc))}"/>`;
    s += `<path class="me-lin" d="M${xb.map((v, i) => `${n1(8 + i * w + w / 2)} ${n1(y(v))}`).join(' L')}"/>`; xb.forEach((v, i) => { const f = v > res.x.lcs || v < res.x.lci; s += `<circle class="me-pt ${f ? 'bien' : 'gris'}" cx="${n1(8 + i * w + w / 2)}" cy="${n1(y(v))}" r="${f ? 5 : 4}"/>`; });
    const sv = svgDe(s, '0 0 336 112', 'me-svg'); sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', `Carta de promedios de ${np} piezas. ${res.fueraX} salen de los límites.`);
    grafica.append(sv, el('p', { class: 'me-ley', text: 'Los límites salen solo del ruido de la medición. Si los promedios de las piezas se salen, el instrumento sí ve la diferencia entre ellas.' }));
    calc = [el('p', { text: 'Cada pieza se mide varias veces. El rango entre esas repeticiones es puro ruido de medición.' }), el('p', {}, el('code', { text: 'niveles = límite superior del rango / menor incremento del instrumento + 1' })),
      tablaDe(['Dato', 'Valor'], [['Rango promedio', fmt(res.rbar, dec + 1)], ['Límite superior del rango', fmt(res.lcsR, dec + 1)], ['Menor incremento', o.incremento != null ? String(o.incremento) : 'sin dato'], ['Niveles', res.niveles != null ? fmt(res.niveles, 2) : 'sin dato'], ['Razón de discriminación de Wheeler', isFinite(res.razon) ? fmt(res.razon, 2) : 'muy alta'], ['Promedios fuera de límites', fmt(res.pctFueraX, 0) + ' %']]), el('p', { text: 'Se piden 10 niveles o más, y más de la mitad de los promedios fuera de los límites.' })];
  }
  const raiz = el('section', { class: 'me' + (o.compacto ? ' me-compacto' : ''), 'data-med-tema': tema, 'data-nivel': ver.nivel },
    el('header', { class: 'me-cab' }, el('span', { class: 'me-sobre', text: 'Estudio del sistema de medición' }), el('h3', { text: o.titulo || '¿Podemos confiar en lo que medimos?' })),
    el('div', { class: 'me-veredicto' }, icono(ver.nivel), el('p', {}, el('b', { text: NIVEL[ver.nivel] + '. ' }), ver.texto)),
    el('div', { class: 'me-cifras' }, cifras.map(([n, t]) => el('div', {}, el('b', { class: 'cifra', text: n }), el('span', { text: t })))),
    grafica, el('details', { class: 'med-calc' }, el('summary', { text: 'Ver cómo se calcula' }), calc));
  if (dom(contenedor)) dom(contenedor).append(raiz);
  if (despues) { try { despues(); } catch (e) { console.error(e); } }
  return { el: raiz, resultado: res, veredicto: ver, destruir: () => raiz.remove() };
}

/* ───────────────────────── 6. Plan de medición ───────────────────────── */

const esNum = (car) => !car.tipo || car.tipo === 'variable';

/** Plan de medición: la mesa decide dónde, con qué, cuántas piezas, cuántas veces, quién y en qué orden; lo ejecuta y lee lo que su plan le dejó ver.
    escenario: { titulo, pregunta, caracteristicas, instrumentos, operadores, grupos, maxPiezas, maxRepeticiones, deriva, cambioGrupoSeg, presupuestoMin, semilla, inicial, tema }
    Ver LEEME_medicion.md para la forma completa. Devuelve { el, ejecutar(), formato(), resultado(id), estado(), alTerminar(fn), destruir() }. */
export function crearPlan(contenedor, esc) {
  const tema = esc.tema || 'papel', cars = esc.caracteristicas, sem = String(esc.semilla ?? 'plan'), SIN_GRUPO = [{ id: '_', nombre: '' }];
  /* Los grupos que se comparan pueden ser del escenario o de cada característica. */
  const gruposDe = (c) => (c.grupos && c.grupos.length ? c.grupos : esc.grupos && esc.grupos.length ? esc.grupos : SIN_GRUPO); let grupos = gruposDe(cars[0]), hayGrupos = grupos.length > 1;
  const fijar = (c) => { grupos = gruposDe(c); hayGrupos = grupos.length > 1; };
  const muestraDe = (c) => { const m = c.muestra || ['pieza', 'piezas', 'f']; return { uno: m[0], varios: m[1], fem: (m[2] || 'm') === 'f' }; };
  const st = { car: 0, paso: 1, sel: {}, res: {}, intentos: {}, corriendo: false, saltar: false }, oyentes = new Set(), cacheV = {}; let insVivo = null;
  cars.forEach((c) => { const ini = (esc.inicial && esc.inicial[c.id]) || {}; st.intentos[c.id] = [];
    st.sel[c.id] = { puntos: new Set(ini.puntos || (c.puntos && c.puntos[0] ? [c.puntos[0].id] : [])), instrumento: ini.instrumento || c.instrumentos[0], piezas: ini.piezas || 3, repeticiones: ini.repeticiones || 1, operadores: new Set(ini.operadores || [esc.operadores[0].id]), orden: ini.orden || 'bloque' }; });

  function verdadDe(car, g, pieza, punto) {
    const k = car.id + '|' + g + '|' + pieza + '|' + punto; if (k in cacheV) return cacheV[k];
    const z = E.crearAzar(sem + k), v = car.verdad;
    return (cacheV[k] = typeof v === 'function' ? v({ pieza, punto, grupo: g, azar: z }) : (v.media ?? 0) + ((v.porGrupo || {})[g] ?? 0) + ((v.porPunto || {})[punto] ?? 0) + z.normal(0, v.desvPieza ?? 0));
  }
  function unidades(car) {
    const s = st.sel[car.id], pts = car.puntos && car.puntos.length ? car.puntos.filter((p) => s.puntos.has(p.id)) : [{ id: '_', nombre: '' }], ops = esc.operadores.filter((o) => s.operadores.has(o.id)), U = [];
    grupos.forEach((g) => ops.forEach((op) => { for (let p = 1; p <= s.piezas; p++) pts.forEach((pt) => { for (let r = 1; r <= s.repeticiones; r++) U.push({ grupo: g, op, pieza: p, punto: pt, rep: r }); }); }));
    return s.orden === 'azar' ? E.crearAzar(sem + 'orden' + st.intentos[car.id].length).barajar(U) : U;
  }
  function tiempo(U, defI) {
    let cg = 0, co = 0; for (let i = 1; i < U.length; i++) { if (U[i].grupo !== U[i - 1].grupo) cg++; if (U[i].op !== U[i - 1].op) co++; }
    return U.length * (defI.segundos ?? 10) + cg * (esc.cambioGrupoSeg ?? 0) + co * (esc.cambioOperadorSeg ?? 0);
  }
  const insDe = (car) => esc.instrumentos[st.sel[car.id].instrumento];
  const modeloDe = (defI) => ({ ...fichaInstrumento(defI.tipo), ...(defI.opciones || {}), nombre: defI.nombre || fichaInstrumento(defI.tipo).nombre });

  /* ── Esqueleto ── */
  const pasos = [['1', 'Planear'], ['2', 'Medir'], ['3', 'Leer lo que salió']].map(([n, t], i) => el('button', { type: 'button', class: 'mp-tab', 'data-k': 'tab' + i, onclick: () => { if (st.corriendo) return; if (i === 0 || st.res[cars[st.car].id]) { st.paso = i + 1; pintar(); } } }, el('span', { class: 'cifra', text: n }), t));
  const riel = el('nav', { class: 'mp-riel', 'aria-label': 'Características por medir' }), panel = el('div', { class: 'mp-panel' }), vivo = el('span', { class: 'med-sr', 'aria-live': 'polite' });
  const raiz = el('section', { class: 'mp', 'data-med-tema': tema },
    el('header', { class: 'mp-cab' }, el('div', {}, el('span', { class: 'mp-sobre', text: esc.titulo || 'Plan de medición' }), el('h3', { text: esc.pregunta || '¿Qué quieren saber?' })), el('div', { class: 'mp-tabs', role: 'group', 'aria-label': 'Pasos del plan' }, pasos)),
    el('div', { class: 'mp-cuerpo' }, riel, panel), vivo);

  const chip = (k, txt, on, fn, sub) => el('button', { class: 'mp-chip', type: 'button', 'data-k': k, 'aria-pressed': on ? 'true' : 'false', onclick: fn }, el('span', { text: txt }), sub ? el('small', { text: sub }) : null);
  const contador = (k, val, min, max, fn, nombre) => el('div', { class: 'mp-paso', role: 'group', 'aria-label': nombre },
    el('button', { type: 'button', class: 'mp-pm', 'data-k': k + '-', 'aria-label': 'Menos ' + nombre, disabled: val <= min, onclick: () => fn(val - 1), text: '\u2212' }), el('output', { class: 'cifra', text: val }),
    el('button', { type: 'button', class: 'mp-pm', 'data-k': k + '+', 'aria-label': 'Más ' + nombre, disabled: val >= max, onclick: () => fn(val + 1), text: '+' }));
  const fila = (n, preg, ctrl, nota) => el('div', { class: 'mp-fila' }, el('span', { class: 'mp-num cifra', text: n }), el('b', { class: 'mp-preg', text: preg }), el('div', { class: 'mp-ctrl' }, ctrl), el('div', { class: 'mp-nota' }, nota));
  function escalera(regla) {
    const n = Math.max(1, Math.min(40, Math.round(regla.escalones))); let s = `<rect class="mp-esc-f" x="0.5" y="4" width="239" height="14" rx="2"/>`;
    for (let i = 1; i < n; i++) s += `<line class="mp-esc-l" x1="${n1(240 * i / n)}" y1="4" x2="${n1(240 * i / n)}" y2="18"/>`;
    const sv = svgDe(s, '0 0 240 22', 'mp-esc ' + (regla.cumple ? 'ok' : 'mal')); sv.setAttribute('aria-hidden', 'true'); return sv;
  }
  function tira(U) {
    const paso = Math.ceil(U.length / 60), t = el('div', { class: 'mp-tira', role: 'img', 'aria-label': 'Orden de las mediciones' });
    for (let i = 0; i < U.length; i += paso) { const gi = grupos.indexOf(U[i].grupo); t.append(el('i', { class: 'g' + (hayGrupos ? gi % 3 : 9), text: hayGrupos && U.length <= 36 ? (U[i].grupo.corto || U[i].grupo.nombre.slice(-1)) : '' })); }
    return t;
  }

  /* ── Paso 1: planear ── */
  function pintarPlanear() {
    const car = cars[st.car], s = st.sel[car.id], U = unidades(car), defI = insDe(car), m = modeloDe(defI), tol = car.tolerancia || {}, ancho = tol.min != null && tol.max != null ? tol.max - tol.min : null;
    const regla = ancho && esNum(car) && typeof m.resolucion === 'number' ? E.regla10a1(m.resolucion, ancho) : null, min = tiempo(U, defI) / 60, pres = esc.presupuestoMin, pasa = pres != null && min > pres + 1e-9, vacio = !U.length, uni = car.unidad ?? m.unidad ?? '';
    const mu = muestraDe(car), cambia = (f) => () => { f(); pintar(); }, alt = (set, id) => cambia(() => { if (set.has(id)) { if (set.size > 1) set.delete(id); } else set.add(id); });
    const F = [];
    if (car.puntos && car.puntos.length > 1) F.push(fila(F.length + 1, '¿Dónde?', car.puntos.map((p) => chip('pt' + p.id, p.nombre, s.puntos.has(p.id), alt(s.puntos, p.id))), s.puntos.size < car.puntos.length ? `${s.puntos.size} de ${car.puntos.length} puntos. Lo que no midan, no lo van a ver.` : 'Todos los puntos.'));
    F.push(fila(F.length + 1, '¿Con qué?', car.instrumentos.map((id) => { const d = esc.instrumentos[id], mm = modeloDe(d); return chip('in' + id, mm.nombre, s.instrumento === id, cambia(() => { s.instrumento = id; }), esNum(car) && typeof mm.resolucion === 'number' ? `de ${fmt(mm.resolucion, decimalesDe(mm.resolucion))} en ${fmt(mm.resolucion, decimalesDe(mm.resolucion))} ${mm.unidad || uni}` : d.nota || ''); }),
      regla ? [escalera(regla), el('span', { text: `La tolerancia mide ${fmt(ancho, decimalesDe(m.resolucion))} ${uni}. Con este instrumento caben ${fmt(regla.escalones, 0)} escalones: ${regla.cumple ? 'alcanza.' : 'no alcanza, se piden 10 o más.'}` })] : (defI.nota || '')));
    F.push(fila(F.length + 1, `¿${mu.fem ? 'Cuántas' : 'Cuántos'} ${mu.varios}?`, contador('pz', s.piezas, 1, esc.maxPiezas ?? 30, (v) => { s.piezas = v; pintar(); }, mu.varios + (hayGrupos ? ' por grupo' : '')),
      (hayGrupos ? `${s.piezas} de cada uno: ${grupos.map((g) => g.nombre).join(' y ')}. ` : '') + (s.piezas < 5 ? `Con ${mu.fem ? 'pocas' : 'pocos'} ${mu.varios} el promedio baila.` : s.piezas < 10 ? 'El promedio ya se asienta un poco.' : 'Con tantas, el promedio se asienta.')));
    F.push(fila(F.length + 1, `¿Cuántas veces cada ${mu.fem ? 'una' : 'uno'}?`, contador('rp', s.repeticiones, 1, esc.maxRepeticiones ?? 3, (v) => { s.repeticiones = v; pintar(); }, 'repeticiones'), s.repeticiones < 2 ? 'Con una sola vez no pueden separar el ruido de la medición del de la pieza.' : 'Repetir deja ver cuánto ruido mete la medición.'));
    F.push(fila(F.length + 1, '¿Quién mide?', esc.operadores.map((o) => chip('op' + o.id, o.nombre, s.operadores.has(o.id), alt(s.operadores, o.id))), s.operadores.size < 2 ? 'Con una sola persona no sabrán si otra mediría distinto.' : 'Así pueden comparar entre personas.'));
    F.push(fila(F.length + 1, '¿En qué orden?', [chip('orb', 'En bloque', s.orden === 'bloque', cambia(() => { s.orden = 'bloque'; })), chip('ora', 'Al azar', s.orden === 'azar', cambia(() => { s.orden = 'azar'; }))],
      [tira(U), el('span', { text: s.orden === 'bloque' ? 'Rápido de medir. Si algo cambia en el camino, se revuelve con lo que comparan.' : 'Tarda más por los cambios, pero protege la comparación.' })]));
    const barra = el('div', { class: 'mp-barra' + (pasa ? ' pasa' : ''), role: 'img', 'aria-label': pres != null ? `${fmt(min, 0)} de ${pres} minutos` : `${fmt(min, 0)} minutos` }, el('i', { style: `width:${clamp(pres ? 100 * min / pres : 100, 0, 100)}%` }));
    panel.replaceChildren(el('div', { class: 'mp-filas' }, F), el('div', { class: 'mp-resumen' },
      el('div', { class: 'mp-total' }, el('b', { class: 'cifra', text: U.length }), el('span', { text: U.length === 1 ? 'medición' : 'mediciones' })),
      el('div', { class: 'mp-tiempo' }, el('span', {}, el('b', { class: 'cifra', text: fmt(min, min < 10 ? 1 : 0) }), pres != null ? ` de ${pres} minutos` : ' minutos'), barra, pasa ? el('span', { class: 'mp-aviso', text: 'No les alcanza el tiempo. Quiten algo de su plan.' }) : null),
      el('button', { class: 'med-btn prim', type: 'button', 'data-k': 'medir', disabled: pasa || vacio, onclick: () => api.ejecutar(), text: 'Medir con este plan' })));
  }

  /* ── Paso 2: medir ── */
  async function ejecutar() {
    if (st.corriendo) return null; fijar(cars[st.car]); const car = cars[st.car], mu = muestraDe(car), s = st.sel[car.id], U = unidades(car), defI = insDe(car), n = U.length, num = esNum(car), tol = car.tolerancia || {}, min = tiempo(U, defI) / 60;
    st.corriendo = true; st.saltar = false; st.paso = 2; pintarRiel(); pintarTabs();
    const ins = crearInstrumento(defI.tipo, { ...(defI.opciones || {}), nombre: defI.nombre, condiciones: defI.condiciones, semilla: sem + car.id + 'ins' + st.intentos[car.id].length, operadores: esc.operadores.map((o) => ({ id: o.id, nombre: o.nombre, sesgo: (o.sesgos && o.sesgos[s.instrumento]) ?? o.sesgo ?? 0, ruido: o.ruido ?? 1 })) });
    if (insVivo) insVivo.destruir(); insVivo = ins; const m = ins.modelo, dec = num ? decimalesDe(m.resolucion) : 0;
    const prog = el('p', { class: 'mp-prog' }), banco = el('div', { class: 'mp-banco' }), der = el('div', { class: 'mp-der' }), saltar = el('button', { class: 'med-btn chico', type: 'button', 'data-k': 'saltar', text: 'Saltar al final', onclick: () => { st.saltar = true; ins.ctl.instantaneo = true; } });
    panel.replaceChildren(el('div', { class: 'mp-medir' }, el('div', { class: 'mp-izq' }, banco, el('div', { class: 'mp-progf' }, prog, saltar)), der));
    ins.montar(banco, { tema, sinBoton: true, mostrarAvisos: false });
    const cols = [{ id: 'n', nombre: 'N.º' }, hayGrupos ? { id: 'grupoNombre', nombre: car.nombreGrupo || esc.nombreGrupo || 'Grupo' } : null, { id: 'pieza', nombre: mu.uno[0].toUpperCase() + mu.uno.slice(1) }, car.puntos && car.puntos.length > 1 ? { id: 'puntoNombre', nombre: 'Punto' } : null, { id: 'operador', nombre: 'Quién' }, s.repeticiones > 1 ? { id: 'rep', nombre: 'Vez' } : null, { id: 'valor', nombre: 'Lectura' + (car.unidad ? ', ' + car.unidad : ''), num: true }].filter(Boolean);
    const hoja = crearHoja(der, { tema, columnas: cols, tolerancia: tol, decimales: dec, alto: 168, sinCopiar: true });
    const gcont = el('div', { class: 'mp-graf' }); der.append(gcont); let graf = null, cuenta = {};
    if (num) { try { graf = crearGrafica('corrida', gcont, { tema, alto: 150, nEsperado: n, lie: tol.min, lse: tol.max, nombres: { lie: 'Mínimo', lse: 'Máximo' }, unidad: car.unidad, decimales: dec, sinTabla: true, plana: true, titulo: 'Lecturas en el orden en que se tomaron' }); graf.datos([]); } catch (e) { console.error(e); } }
    const datos = [], dv = (esc.deriva && esc.deriva.porMedicion) || 0;
    for (let i = 0; i < n; i++) {
      const u = U[i], base = verdadDe(car, u.grupo.id, u.pieza, u.punto.id), nombre = [mu.uno + ' ' + u.pieza, u.punto.nombre, u.grupo.nombre].filter(Boolean).join(', ');
      const obj = { id: car.id + u.grupo.id + u.pieza + u.punto.id, nombre, verdad: base + dv * i, ...(car.objetivo ? car.objetivo({ pieza: u.pieza, punto: u.punto.id, grupo: u.grupo.id }) : {}) };
      prog.textContent = `Medición ${i + 1} de ${n}: ${nombre}. Mide ${u.op.nombre}.`;
      const lento = !st.saltar && i < 5, lec = await ins.medir(obj, { operador: u.op.id, registrar: false, velocidad: i < 2 ? 1.6 : 5, rapido: !lento });
      const d = { grupo: u.grupo.id, grupoNombre: u.grupo.nombre, pieza: u.pieza, punto: u.punto.id, puntoNombre: u.punto.nombre, operador: u.op.nombre, rep: u.rep, valor: lec.valor, unidad: lec.unidad, verdad: num ? base : lec.verdad, orden: i, clave: u.grupo.id + '|' + u.pieza + '|' + u.punto.id };
      datos.push(d); hoja.agregar(d, { animar: !st.saltar });
      if (graf) graf.agregar(lec.valor); else { cuenta[lec.valor] = (cuenta[lec.valor] || 0) + 1; gcont.replaceChildren(el('div', { class: 'mp-cuenta' }, Object.keys(cuenta).sort().map((k) => el('div', {}, el('b', { class: 'cifra', text: cuenta[k] }), el('span', { text: String(k) }))))); }
      if (!st.saltar && !lento) await pausa(n > 60 ? 16 : 45);
      if (!raiz.isConnected) { st.corriendo = false; return null; }
    }
    const R = analizar(car, s, datos, m, min); st.res[car.id] = R; st.intentos[car.id].push(R.resumen); st.corriendo = false;
    window.DM_REG?.medicion({ instrumento: m.nombre, objetivo: `${car.nombre}: plan de ${n} mediciones`, valor: num ? +fmt(E.media(datos.map((x) => x.valor)), dec + 1).replace('\u2212', '-') : n, unidad: num ? car.unidad || m.unidad : 'juicios', quien: [...new Set(datos.map((x) => x.operador))].join(', ') });
    vivo.textContent = `Terminaron ${n} mediciones de ${car.nombre}.`; prog.textContent = `Listo: ${n} mediciones.`;
    saltar.replaceWith(el('button', { class: 'med-btn prim chico', type: 'button', 'data-k': 'leer', text: 'Leer lo que salió', onclick: () => { st.paso = 3; pintar(); } }));
    pintarRiel(); pintarTabs(); oyentes.forEach((f) => { try { f(R); } catch (e) { console.error(e); } });
    if (esc.avanzar !== false) { await pausa(700); if (st.paso === 2 && !st.corriendo && raiz.isConnected) { st.paso = 3; pintar(); } }
    return R;
  }

  function analizar(car, s, datos, m, minutos) {
    const num = esNum(car), tol = car.tolerancia || {}, ancho = tol.min != null && tol.max != null ? tol.max - tol.min : null, ops = [...new Set(datos.map((d) => d.operador))], claves = [...new Set(datos.map((d) => d.clave))];
    const R = { caracteristica: car.id, config: { puntos: [...s.puntos], instrumento: s.instrumento, piezas: s.piezas, repeticiones: s.repeticiones, operadores: [...s.operadores], orden: s.orden }, datos, minutos, n: datos.length, estudio: null };
    const celda = (k, op) => datos.filter((d) => d.clave === k && d.operador === op).sort((a, b) => a.rep - b.rep).map((d) => d.valor);
    if (num) {
      const v = datos.map((d) => d.valor);
      R.porGrupo = grupos.map((g) => { const x = datos.filter((d) => d.grupo === g.id).map((d) => d.valor); return x.length > 1 ? { grupo: g, ...E.icMedia(x) } : { grupo: g, n: x.length, media: x[0], ic: null, margen: null }; });
      R.distintos = E.valoresDistintos(v); R.regla = ancho && typeof m.resolucion === 'number' ? E.regla10a1(m.resolucion, ancho) : null; R.resolucion = m.resolucion;
      if (grupos.length === 2) { const a = datos.filter((d) => d.grupo === grupos[0].id), b = datos.filter((d) => d.grupo === grupos[1].id);
        if (a.length > 1 && b.length > 1) { R.diferencia = E.tDosMuestras(b.map((d) => d.valor), a.map((d) => d.valor)); R.diferenciaReal = E.media(b.map((d) => d.verdad)) - E.media(a.map((d) => d.verdad)); R.derivaEnDiferencia = ((esc.deriva && esc.deriva.porMedicion) || 0) * (E.media(b.map((d) => d.orden)) - E.media(a.map((d) => d.orden))); } }
      if (ops.length > 1 && s.repeticiones > 1 && claves.length > 1) R.estudio = { tipo: 'rr', datos: datos.map((d) => ({ pieza: d.clave, operador: d.operador, valor: d.valor })), tolerancia: ancho };
      else if (s.repeticiones > 1 && claves.length > 1) R.estudio = { tipo: 'discriminacion', matriz: claves.map((k) => celda(k, ops[0])), incremento: m.resolucion, decimales: decimalesDe(m.resolucion) };
    } else if (ops.length > 1) {
      if (car.tipo === 'escala') R.estudio = { tipo: 'icc', calificaciones: claves.map((k) => ops.map((o) => celda(k, o)[0])), evaluadores: ops };
      else R.estudio = { tipo: 'kappa', juicios: Object.fromEntries(ops.map((o) => [o, claves.map((k) => celda(k, o)[0])])), patron: claves.map((k) => datos.find((d) => d.clave === k).verdad) };
    } else if (s.repeticiones > 1 && car.tipo !== 'escala') R.estudio = { tipo: 'kappa', juicios: { 'Primera vez': claves.map((k) => celda(k, ops[0])[0]), 'Segunda vez': claves.map((k) => celda(k, ops[0])[1]) }, patron: claves.map((k) => datos.find((d) => d.clave === k).verdad) };
    let nivelEst = null; if (R.estudio) { try { const tmp = crearEstudio(null, R.estudio); nivelEst = tmp.veredicto.nivel; R.estudio.veredicto = tmp.veredicto; R.estudio.resultado = tmp.resultado; } catch (e) { R.estudio = null; } }
    const mg = num ? Math.max(...R.porGrupo.map((g) => g.margen ?? 0)) : null;
    R.resumen = { mediciones: R.n, minutos, margen: mg, distintos: num ? R.distintos : null, estudio: nivelEst, orden: s.orden };
    return R;
  }

  /* ── Paso 3: leer lo que el plan dejó ver ── */
  function consecuencia(nivel, pregunta, visual, texto, extra) {
    return el('article', { class: 'mp-cons', 'data-nivel': nivel }, el('header', {}, icono(nivel), el('h4', { text: pregunta })), visual ? el('div', { class: 'mp-cons-v' }, visual) : null, el('p', { text: texto }), extra || null);
  }
  function intervalos(R, car) {
    const tol = car.tolerancia || {}, G = R.porGrupo.filter((g) => g.n), vals = G.flatMap((g) => (g.ic ? g.ic : [g.media])).concat([tol.min, tol.max].filter((x) => x != null)), lo0 = Math.min(...vals), hi0 = Math.max(...vals), pad = (hi0 - lo0 || 1) * 0.08, lo = lo0 - pad, hi = hi0 + pad;
    const x0 = hayGrupos ? 78 : 8, x = (v) => x0 + (v - lo) / (hi - lo) * (292 - x0), H = 26 + G.length * 24, d = decimalesDe(R.resolucion ?? 0.1); let s = '';
    [['min', tol.min], ['max', tol.max]].forEach(([k, v]) => { if (v != null) s += `<line class="mp-ic-t" x1="${n1(x(v))}" y1="12" x2="${n1(x(v))}" y2="${H}"/><text class="mp-ic-e" x="${n1(x(v))}" y="9" text-anchor="middle" font-size="9">${k === 'min' ? 'mín ' : 'máx '}${fmt(v, d)}</text>`; });
    G.forEach((g, i) => { const y = 28 + i * 24; if (hayGrupos) s += `<text class="mp-ic-n" data-g="${i}" x="0" y="${y + 4}" font-size="11"></text>`;
      if (g.ic) s += `<line class="mp-ic g${hayGrupos ? i : 9}" x1="${n1(x(g.ic[0]))}" y1="${y}" x2="${n1(x(g.ic[1]))}" y2="${y}"/><path class="mp-ic-c g${hayGrupos ? i : 9}" d="M${n1(x(g.ic[0]))} ${y - 6}v12 M${n1(x(g.ic[1]))} ${y - 6}v12"/>`;
      s += `<circle class="mp-ic-p g${hayGrupos ? i : 9}" cx="${n1(x(g.media))}" cy="${y}" r="5"/>`; });
    const sv = svgDe(s, `0 0 300 ${H + 4}`, 'mp-ic-svg'); sv.setAttribute('role', 'img'); sv.setAttribute('aria-label', 'Intervalo de confianza del promedio'); sv.querySelectorAll('[data-g]').forEach((t) => { t.textContent = G[+t.dataset.g].grupo.nombre; }); return sv;
  }
  function pintarLeer() {
    const car = cars[st.car], R = st.res[car.id]; if (!R) { st.paso = 1; return pintarPlanear(); }
    const num = esNum(car), uni = car.unidad || '', d = num ? decimalesDe(R.resolucion ?? 0.1) : 0, C = [], tol = car.tolerancia || {}, ancho = tol.min != null && tol.max != null ? tol.max - tol.min : null;
    if (num) {
      const G = R.porGrupo.filter((g) => g.n), rng = (g) => (g.ic ? `entre ${fmt(g.ic[0], d + 1)} y ${fmt(g.ic[1], d + 1)} ${uni}` : 'sin intervalo: hay una sola lectura'); let nivel, texto;
      if (hayGrupos && G.length === 2 && G[0].ic && G[1].ic) { const encima = G[0].ic[1] >= G[1].ic[0] && G[1].ic[1] >= G[0].ic[0]; nivel = encima ? 'alerta' : 'ok';
        texto = `${G[0].grupo.nombre}: ${rng(G[0])}. ${G[1].grupo.nombre}: ${rng(G[1])}. ${encima ? 'Los intervalos se enciman: con estos datos no pueden decir que sean distintos.' : 'No se enciman: la diferencia se sostiene.'}`; }
      else { const g = G[0], rel = g.margen == null ? 1 : ancho ? g.margen / ancho : g.margen / (g.desv || 1) / 2; nivel = g.margen == null || rel > 0.25 ? 'mal' : rel > 0.1 ? 'alerta' : 'ok';
        texto = `Con ${g.n} ${g.n === 1 ? 'lectura' : 'lecturas'}, el promedio verdadero puede estar ${rng(g)}. ${nivel === 'ok' ? 'Es un intervalo cerrado: el promedio ya dice algo.' : 'Con más piezas el intervalo se cierra.'}`; }
      C.push(consecuencia(nivel, '¿Qué tan seguro es el promedio?', intervalos(R, car), texto));
      if (car.puntos && car.puntos.length > 1) {
        const med = car.puntos.map((p) => { const x = R.datos.filter((q) => q.punto === p.id).map((q) => q.valor); return { p, n: x.length, media: x.length ? E.media(x) : null }; }), falt = med.filter((m) => !m.n), con = med.filter((m) => m.n);
        const bajo = con.reduce((a, b) => (b.media < a.media ? b : a)), alto = con.reduce((a, b) => (b.media > a.media ? b : a)), real = (p) => E.media(grupos.flatMap((g) => Array.from({ length: 12 }, (_, i) => verdadDe(car, g.id, i + 1, p.id))));
        C.push(consecuencia(falt.length ? 'alerta' : 'ok', '¿Midieron donde está el problema?', el('div', { class: 'mp-pts' }, med.map((m) => el('div', { class: m.n ? null : 'sin' }, el('span', { text: m.p.nombre }), el('b', { class: 'cifra', text: m.n ? fmt(m.media, d + 1) : 'sin medir' })))),
          falt.length ? `Dejaron sin medir: ${falt.map((m) => m.p.nombre).join(', ')}. Si el problema está ahí, este plan no lo ve.` : `Midieron los ${med.length} puntos. Van de ${fmt(bajo.media, d + 1)} ${uni} en ${bajo.p.nombre} a ${fmt(alto.media, d + 1)} ${uni} en ${alto.p.nombre}.`,
          el('details', { class: 'med-calc med-calc--verdad' }, el('summary', { text: 'Ver la verdad del simulador' }), el('p', { text: 'Promedio verdadero de cada punto: ' + car.puntos.map((p) => `${p.nombre}, ${fmt(real(p), d + 1)} ${uni}`).join('; ') + '.' }))));
      }
      if (R.regla) C.push(consecuencia(R.regla.cumple ? (R.distintos < 5 ? 'alerta' : 'ok') : 'mal', '¿El instrumento distingue las piezas?', escalera(R.regla),
        `Sus ${R.n} lecturas tomaron ${R.distintos} ${R.distintos === 1 ? 'valor distinto' : 'valores distintos'}. En la tolerancia caben ${fmt(R.regla.escalones, 0)} escalones del instrumento${R.regla.cumple ? '.' : ': son muy pocos. Piezas distintas les dan el mismo número.'}`));
    } else {
      const cu = {}; R.datos.forEach((x) => { cu[x.valor] = (cu[x.valor] || 0) + 1; });
      C.push(consecuencia('alerta', '¿Qué contaron?', el('div', { class: 'mp-cuenta' }, Object.keys(cu).sort().map((k) => el('div', {}, el('b', { class: 'cifra', text: cu[k] }), el('span', { text: String(k) })))), `Son ${R.n} juicios. El conteo solo vale lo que valga el criterio de quien juzga: revisen el estudio de al lado.`));
    }
    if (hayGrupos) {
      const bloque = R.config.orden === 'bloque', nom = grupos.map((g) => g.nombre), dif = R.diferencia;
      const verdad = dif && R.diferenciaReal != null ? el('details', { class: 'med-calc med-calc--verdad' }, el('summary', { text: 'Ver la verdad del simulador' }), el('p', { text: `La diferencia verdadera entre ${nom[1]} y ${nom[0]} es ${fmt(R.diferenciaReal, d + 1)} ${uni}. Ustedes midieron ${fmt(dif.diferencia, d + 1)}. Lo que cambió con el tiempo mientras medían le sumó ${fmt(R.derivaEnDiferencia, d + 1)} a esa cuenta.${esc.deriva && esc.deriva.texto ? ' ' + esc.deriva.texto : ''}` })) : null;
      C.push(consecuencia(bloque ? 'alerta' : 'ok', '¿El orden protegió la comparación?', tira(R.datos.map((x) => ({ grupo: grupos.find((g) => g.id === x.grupo) }))),
        (dif ? `Diferencia que ven entre ${nom[1]} y ${nom[0]}: ${fmt(dif.diferencia, d + 1)} ${uni}. ` : '') + (bloque ? `Midieron en bloque: primero todo ${nom[0]} y luego todo ${nom[1]}. Si algo cambió mientras medían, quedó revuelto con esa diferencia y ya no se puede separar.` : 'Mezclaron el orden: lo que haya cambiado con el tiempo se repartió parejo entre los dos.'), verdad));
    }
    if (R.estudio) { const caja = el('div', { class: 'mp-est' }); try { crearEstudio(caja, { ...R.estudio, tema, compacto: true }); } catch (e) { console.error(e); }
      C.push(el('article', { class: 'mp-cons mp-cons-est', 'data-nivel': R.estudio.veredicto ? R.estudio.veredicto.nivel : 'alerta' }, caja)); }
    else C.push(consecuencia('mal', '¿Cuánto ruido mete el sistema de medición?', null, num ? 'Con este plan no se puede saber. Midieron cada pieza una sola vez: el ruido de la medición quedó pegado al de la pieza. Para separarlos hay que repetir, y para comparar personas hacen falta dos o más.' : 'Con este plan no se puede saber. Juzgó una sola persona y una sola vez: no hay contra quién comparar su criterio.'));
    const I = st.intentos[car.id], niv = { ok: 'sirve', alerta: 'con reservas', mal: 'no sirve' };
    const intentos = el('div', { class: 'mp-intentos' }, el('b', { text: 'Sus intentos' }), tablaDe(['Intento', 'Mediciones', 'Minutos', num ? 'El promedio baila, más o menos' : 'Juicios', num ? 'Valores distintos' : 'Orden', 'Sistema de medición'], I.map((r, i) => [String(i + 1), String(r.mediciones), fmt(r.minutos, 0), num ? (r.margen != null && r.margen > 0 ? fmt(r.margen, d + 1) + ' ' + uni : 'sin dato') : String(r.mediciones), num ? String(r.distintos) : (r.orden === 'azar' ? 'al azar' : 'en bloque'), r.estudio ? niv[r.estudio] : 'no se pudo saber'])));
    panel.replaceChildren(el('div', { class: 'mp-leer' }, el('div', { class: 'mp-conss' }, C), el('div', { class: 'mp-pie' }, intentos, el('button', { class: 'med-btn prim', type: 'button', 'data-k': 'otra', text: 'Cambiar el plan y medir otra vez', onclick: () => { st.paso = 1; pintar(); } }))));
  }

  /* ── Riel, pestañas y formato ── */
  function formato() {
    return cars.map((c) => { const s = st.sel[c.id], m = modeloDe(esc.instrumentos[s.instrumento]); return { id: c.id, caracteristica: c.nombre, tecnica: c.tecnica || '', instrumento: m.nombre, puntos: c.puntos ? c.puntos.filter((p) => s.puntos.has(p.id)).map((p) => p.nombre) : [], piezas: s.piezas * gruposDe(c).length, repeticiones: s.repeticiones, quien: esc.operadores.filter((o) => s.operadores.has(o.id)).map((o) => o.nombre), orden: s.orden === 'azar' ? 'al azar' : 'en bloque', medida: !!st.res[c.id] }; });
  }
  function pintarRiel() {
    const F = formato();
    riel.replaceChildren(el('b', { class: 'mp-riel-t', text: 'Qué van a medir' }), ...cars.map((c, i) => el('button', { type: 'button', class: 'mp-car', 'data-k': 'car' + i, 'aria-current': i === st.car ? 'true' : null, disabled: st.corriendo, onclick: () => { st.car = i; st.paso = 1; pintar(); } },
      el('span', { class: 'mp-car-n', text: c.nombre }), c.tecnica ? el('small', { text: c.tecnica }) : null, el('span', { class: 'mp-car-e' + (st.res[c.id] ? ' ok' : ''), text: st.res[c.id] ? 'medida' : 'sin medir' }))),
      el('details', { class: 'med-calc mp-formato' }, el('summary', { text: 'Ver el formato del plan' }), tablaDe(['Característica', 'Técnica', 'Instrumento', 'Puntos', 'Piezas', 'Veces', 'Quién', 'Orden'], F.map((f) => [f.caracteristica, f.tecnica, f.instrumento, f.puntos.join(', '), String(f.piezas), String(f.repeticiones), f.quien.join(', '), f.orden]))));
  }
  function pintarTabs() { const hay = !!st.res[cars[st.car].id]; pasos.forEach((b, i) => { b.setAttribute('aria-current', st.paso === i + 1 ? 'step' : 'false'); b.disabled = st.corriendo || (i > 0 && !hay); }); }
  function pintar() {
    const k = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    fijar(cars[st.car]); pintarRiel(); pintarTabs(); raiz.dataset.paso = st.paso;
    if (st.paso === 1) pintarPlanear(); else if (st.paso === 3) pintarLeer(); else if (!st.corriendo && st.res[cars[st.car].id]) { st.paso = 3; pintarTabs(); pintarLeer(); }
    if (k) { const n = raiz.querySelector(`[data-k="${k}"]`); if (n && !n.disabled) n.focus(); }
  }

  const api = { el: raiz, ejecutar, formato, resultado: (id) => st.res[id ?? cars[st.car].id] || null, estado: () => ({ caracteristica: cars[st.car].id, paso: st.paso, corriendo: st.corriendo, seleccion: JSON.parse(JSON.stringify(st.sel, (k, v) => (v instanceof Set ? [...v] : v))) }),
    /** Cambia la selección de una característica: plan.elegir('temp', { piezas: 10, orden: 'azar' }). */
    elegir(id, cambios) { const s = st.sel[id]; if (!s) return api; Object.keys(cambios).forEach((k) => { s[k] = s[k] instanceof Set ? new Set(cambios[k]) : cambios[k]; }); if (!st.corriendo) pintar(); return api; },
    irA(paso) { if (!st.corriendo) { st.paso = paso; pintar(); } return api; },
    saltar() { st.saltar = true; if (insVivo) insVivo.ctl.instantaneo = true; return api; },
    alTerminar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }, destruir() { if (insVivo) insVivo.destruir(); raiz.remove(); } };
  if (dom(contenedor)) dom(contenedor).append(raiz); pintar(); return api;
}
