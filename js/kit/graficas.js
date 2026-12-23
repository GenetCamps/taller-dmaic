/* Taller DMAIC. Gráficas animadas del kit de medición.
   SVG sin librerías, con la identidad del sitio (css/tokens.css y css/medicion.css) en tema papel y tema vidrio.
   Cada gráfica dice su hallazgo en una oración, trae tabla de respaldo y se recorre con teclado.

   import { crearGrafica } from './kit/graficas.js';
   const g = crearGrafica('corrida', '#caja', { titulo: 'Espera del carrito', unidad: 'min', lse: 4 });
   g.datos([3.1, 4.4, 5.2]);  g.agregar(6.0);

   Tipos: corrida, imr, promedios, histograma, pareto, dispersion, caja, efectos, interaccion, cubo, calor, aguja, componentes. */
import * as E from './estad.js';

const NS = 'http://www.w3.org/2000/svg';
const REDUCE = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const quieto = () => REDUCE.matches;
const CH = 6.4; /* ancho medio de un carácter de eje, en px */

/* ───────────────────────── Utilidades ───────────────────────── */

function poner(e, a) {
  if (!a) return e;
  for (const k in a) {
    const v = a[k]; if (v == null || v === false) continue;
    if (k === 'text') e.textContent = v; else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v); else e.setAttribute(k, v === true ? '' : v);
  }
  return e;
}
function colgar(e, hijos) { if (hijos == null) return e; (Array.isArray(hijos) ? hijos : [hijos]).forEach((c) => { if (c == null || c === false) return; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
const s = (tag, a, hijos) => colgar(poner(document.createElementNS(NS, tag), a), hijos);
const h = (tag, a, hijos) => colgar(poner(document.createElement(tag), a), hijos);
const limpiar = (e) => { while (e.firstChild) e.removeChild(e.firstChild); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const anchoTxt = (t, f = 1) => String(t).length * CH * f;
let lienzoMedir = null, familiaMedir = '';
/** Ancho real de un texto de eje, medido con un lienzo fuera de pantalla. */
function medir(t, px = 11.5, peso = 400) {
  if (typeof document === 'undefined') return anchoTxt(t);
  if (!lienzoMedir) { lienzoMedir = document.createElement('canvas').getContext('2d'); familiaMedir = getComputedStyle(document.documentElement).getPropertyValue('--disp').trim() || 'sans-serif'; }
  if (!lienzoMedir) return anchoTxt(t);
  lienzoMedir.font = peso + ' ' + px + 'px ' + familiaMedir; return lienzoMedir.measureText(String(t)).width;
}
/** Recorta con puntos suspensivos solo si de verdad no cabe. */
function caber(t, maxW, px, peso) { t = String(t); if (medir(t, px, peso) <= maxW) return t; let n = t.length - 1; while (n > 1 && medir(t.slice(0, n).trimEnd() + '…', px, peso) > maxW) n--; return t.slice(0, n).trimEnd() + '…'; }
/** Devuelve el texto en una línea o, si no cabe y tiene espacios, en dos. */
function partir(t, maxW, px, peso, forzar) {
  t = String(t); if ((medir(t, px, peso) <= maxW && !forzar) || !/\s/.test(t)) return [caber(t, maxW, px, peso)];
  const pal = t.split(/\s+/); let mejor = null;
  for (let i = 1; i < pal.length; i++) { const a = pal.slice(0, i).join(' '), b = pal.slice(i).join(' '), w = Math.max(medir(a, px, peso), medir(b, px, peso)); if (!mejor || w < mejor.w) mejor = { a, b, w }; }
  return [caber(mejor.a, maxW, px, peso), caber(mejor.b, maxW, px, peso)];
}
const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
const minus = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const FMT = new Map();
function fmt(v, d = 0) {
  if (v == null || !isFinite(v)) return 'sin dato';
  if (!FMT.has(d)) FMT.set(d, new Intl.NumberFormat('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d }));
  return FMT.get(d).format(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v);
}
function decDe(a) { let d = 0; for (const v of a) { if (v == null || !isFinite(v)) continue; let k = 0; while (k < 3 && Math.abs(v * 10 ** k - Math.round(v * 10 ** k)) > 1e-7) k++; if (k > d) d = k; } return d; }
function pasoBonito(rango, n) { const bruto = rango / Math.max(1, n), p = 10 ** Math.floor(Math.log10(bruto)), f = bruto / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
function ejeBonito(min, max, n = 5) {
  if (!(max > min)) { const c = min || 0; min = c - 1; max = c + 1; }
  const paso = pasoBonito(max - min, n), a = Math.floor(min / paso + 1e-9) * paso, b = Math.ceil(max / paso - 1e-9) * paso, ticks = [];
  for (let v = a; v <= b + paso * 1e-6; v += paso) ticks.push(+v.toFixed(10));
  let dec = 0; while (dec < 6 && Math.abs(paso * 10 ** dec - Math.round(paso * 10 ** dec)) > 1e-9) dec++;
  return { min: a, max: b, paso, ticks, dec };
}
function ejeDe(vals, op = {}, n = 5) {
  const v = vals.filter((x) => x != null && isFinite(x)); if (!v.length) return ejeBonito(0, 1, n);
  let lo = Math.min(...v), hi = Math.max(...v); const pad = (hi - lo || Math.abs(hi) || 1) * 0.08, cero = lo >= 0;
  lo = op.yMin ?? lo - pad; hi = op.yMax ?? hi + pad; if (cero && lo < 0) lo = 0;
  return ejeBonito(lo, hi, n);
}
const anchoEje = (ey, suf = '') => Math.max(...ey.ticks.map((t) => anchoTxt(fmt(t, ey.dec) + suf))) + 14;
function barraV(x, y, w, yb, r = 4) { r = Math.min(r, w / 2, Math.max(0, yb - y)); return `M${x},${yb}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${yb}Z`; }
function barraH(x, y, w, alto, r = 4) { r = Math.min(r, alto / 2, Math.max(0, w)); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + alto - r}Q${x + w},${y + alto} ${x + w - r},${y + alto}H${x}Z`; }
const camino = (a) => a.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
/* Separa etiquetas que se enciman (se mueve la etiqueta, no la marca). */
function separar(items, sep, lo, hi) {
  const o = items.slice().sort((a, b) => a.y - b.y); o.forEach((it) => { it.yt = clamp(it.y, lo, hi); });
  for (let i = 1; i < o.length; i++) if (o[i].yt - o[i - 1].yt < sep) o[i].yt = o[i - 1].yt + sep;
  if (o.length && o[o.length - 1].yt > hi) { o[o.length - 1].yt = hi; for (let i = o.length - 2; i >= 0; i--) if (o[i + 1].yt - o[i].yt < sep) o[i].yt = o[i + 1].yt - sep; }
  return items;
}
function chip(xc, y, texto, xmin, xmax, clase = '') {
  const w = anchoTxt(texto, 0.97) + 14, x = clamp(xc - w / 2, xmin, Math.max(xmin, xmax - w));
  return s('g', { class: 'g-chip ' + clase }, [s('rect', { x, y, width: w, height: 18, rx: 2 }), s('text', { x: x + w / 2, y: y + 13, 'text-anchor': 'middle', text: texto })]);
}
function listar(nombres) { const q = nombres.map((n) => '«' + n + '»'); return q.length <= 1 ? q.join('') : q.slice(0, -1).join(', ') + ' y ' + q[q.length - 1]; }
/* Color real de una variable CSS, para las gráficas que calculan tonos (calor y cubo). */
function colorDe(fig, valor) {
  let p = fig.querySelector(':scope > .med-g-sonda'); if (!p) p = fig.appendChild(h('i', { class: 'med-g-sonda', 'aria-hidden': 'true' }));
  p.style.color = valor; const m = getComputedStyle(p).color.match(/[\d.]+/g) || [0, 0, 0];
  return [+m[0], +m[1], +m[2]];
}
const mezcla = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
function luminancia(c) { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
const tintaSobre = (c) => (luminancia(c) > 0.36 ? 'g-sobre-claro' : 'g-sobre-oscuro');

/* ───────────────────────── Armazón común ───────────────────────── */

const TIPOS = {};

/** Crea una gráfica dentro de «contenedor» (elemento o selector). Ver LEEME_medicion.md. */
export function crearGrafica(tipo, contenedor, opciones = {}) {
  const def = TIPOS[tipo]; if (!def) throw new Error('Gráfica desconocida: «' + tipo + '». Tipos: ' + Object.keys(TIPOS).join(', '));
  const cont = typeof contenedor === 'string' ? document.querySelector(contenedor) : contenedor;
  if (!cont) throw new Error('crearGrafica: no existe el contenedor');
  const op = { tema: 'papel', animar: true, alto: def.alto, ...opciones };
  const st = { d: null, foco: 0, marcas: [], visto: false, enVista: false, vivo: true, ancho: 0, hallazgo: '', nuevo: null, x: {} };
  st.d = def.normalizar(opciones.datos, op, st);

  const eTitulo = h('h3', { class: 'med-g-titulo' }), eSub = h('p', { class: 'med-g-sub' }), eLey = h('div', { class: 'med-g-leyenda' }), eNav = h('div', { class: 'med-g-nav' });
  const svg = s('svg', { class: 'med-g-svg', role: def.interactiva ? 'group' : 'img' });
  const capa = h('div', { class: 'med-g-capa' }), tip = h('div', { class: 'med-g-tip', hidden: true, 'aria-hidden': 'true' });
  const lienzo = h('div', { class: 'med-g-lienzo' }, [svg, capa, tip]);
  const eHall = h('figcaption', { class: 'med-g-hallazgo' });
  const eTabla = h('div', { class: 'med-g-tabla' }), eComo = h('p', { class: 'med-g-como' });
  const eDet = h('details', { class: 'med-calc' }, [h('summary', { text: 'Ver los datos en tabla' }), eTabla, eComo]);
  const el = h('figure', { class: 'med-g' + (op.plana ? ' med-g-plana' : ''), 'data-med-tema': op.tema, 'data-tipo': tipo },
    [h('div', { class: 'med-g-cab' }, [h('div', { class: 'med-g-tit' }, [eTitulo, eSub]), eLey]), eNav, lienzo, eHall, op.sinTabla ? null : eDet]);
  cont.appendChild(el);
  let anillo = null, cruz = null, tipFijo = -1;

  /* Tooltip único de la gráfica. filas: [[valor, etiqueta]]. El valor manda, la etiqueta acompaña. */
  function tipEn(info, ancla) {
    limpiar(tip); if (info.t) tip.appendChild(h('span', { class: 'med-g-tip-t', text: info.t }));
    (info.filas || []).forEach(([v, l]) => tip.appendChild(h('span', { class: 'med-g-tip-f' }, [h('b', { text: v }), l ? h('i', { text: l }) : null])));
    tip.hidden = false; const tw = tip.offsetWidth, th = tip.offsetHeight, alto = lienzo.clientHeight;
    const x = clamp(ancla.x - tw / 2, 2, Math.max(2, st.ancho - tw - 2)); let y = ancla.y - th - 10; if (y < 2) y = Math.min(ancla.y + 14, alto - th - 2);
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function tipFuera() { tip.hidden = true; tipFijo = -1; if (cruz) cruz.style.display = 'none'; }
  function mostrar(i) {
    const m = st.marcas[i]; if (!m) return; tipFijo = i;
    if (m.tip) tipEn(m.tip, m.ancla || { x: m.caja.x + m.caja.w / 2, y: m.caja.y });
    if (cruz) { if (m.cruz) { poner(cruz, { x1: m.cruz.x, x2: m.cruz.x, y1: m.cruz.y0, y2: m.cruz.y1 }); cruz.style.display = ''; } else cruz.style.display = 'none'; }
    st.marcas.forEach((q, j) => q.el.classList.toggle('g-activa', j === i));
  }
  function ocultar() { tipFuera(); st.marcas.forEach((q) => q.el.classList.remove('g-activa')); }
  function enfocar(i) {
    st.foco = i; st.marcas.forEach((q, j) => q.el.setAttribute('tabindex', j === i ? '0' : '-1'));
    const m = st.marcas[i]; mostrar(i);
    if (anillo && m.el.matches(':focus-visible')) { poner(anillo, { x: m.caja.x - 3, y: m.caja.y - 3, width: m.caja.w + 6, height: m.caja.h + 6 }); anillo.style.display = ''; }
  }
  function tecla(ev, i) {
    const n = st.marcas.length, m = st.marcas[i]; let j = null;
    if (def.navegar) j = def.navegar(st, i, ev.key);
    if (j == null) { if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') j = Math.min(n - 1, i + 1); else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') j = Math.max(0, i - 1); else if (ev.key === 'Home') j = 0; else if (ev.key === 'End') j = n - 1; }
    if (j != null && j >= 0) { ev.preventDefault(); if (j !== i) st.marcas[j].el.focus(); return; }
    if ((ev.key === 'Enter' || ev.key === ' ') && m.activar) { ev.preventDefault(); m.activar(true); }
    if (ev.key === 'Escape') ocultar();
  }

  function pintar(modo) {
    if (!st.vivo) return;
    if (!op.animar || quieto()) modo = false;
    const espera = op.animar && !quieto() && !st.visto;
    if (espera) { modo = false; el.setAttribute('data-espera', ''); } else el.removeAttribute('data-espera');
    const W = Math.max(240, Math.round(lienzo.clientWidth || cont.clientWidth || 420)); st.ancho = W;
    const teniaFoco = svg.contains(document.activeElement) || eNav.contains(document.activeElement);
    limpiar(svg); limpiar(capa); limpiar(eNav); st.marcas = []; tip.hidden = true;
    const fondo = s('g', { class: 'g-fondo' }), marcas = s('g', { class: 'g-marcas' }); svg.append(fondo, marcas);
    const ctx = { svg, fondo, marcas, capa, nav: eNav, W, H: op.alto, op, st, modo, fig: el, api, tipEn, tipFuera,
      repintar: pintar, color: (v) => colorDe(el, v),
      /* Animación de entrada. En modo 'nuevo' solo entra lo marcado como nuevo. */
      an(e, clase, o = {}) {
        if (!modo || (modo === 'nuevo' && !o.nuevo)) return e;
        e.classList.add('g-entra', 'g-a-' + clase);
        const ret = modo === 'nuevo' ? (o.retNuevo || 0) : (o.ret != null ? o.ret : (o.i || 0) * (o.paso || 30));
        if (ret) e.style.animationDelay = Math.round(ret) + 'ms'; return e;
      },
      /* Marca con tooltip, foco con flechas y, si trae «activar», papel de botón. */
      marca(e, info) {
        const i = st.marcas.length; st.marcas.push({ el: e, ...info });
        poner(e, { tabindex: '-1', role: info.activar ? 'button' : 'img', 'aria-label': info.aria }); e.classList.add('g-marca'); if (info.activar) e.classList.add('g-boton');
        e.addEventListener('focus', () => enfocar(i)); e.addEventListener('blur', () => { if (anillo) anillo.style.display = 'none'; ocultar(); });
        e.addEventListener('keydown', (ev) => tecla(ev, i));
        if (!info.sinPuntero) { e.addEventListener('pointerenter', () => mostrar(i)); e.addEventListener('pointerleave', ocultar); }
        if (info.activar) e.addEventListener('click', () => info.activar(false));
        return i;
      },
      /* Capa que busca el punto más cercano al puntero: nadie tiene que atinarle a un punto de 8 px. */
      cercania(pts, modoC = 'x') {
        if (!pts.length) return;
        const zona = s('rect', { class: 'g-zona', x: 0, y: 0, width: W, height: 9999 }); svg.appendChild(zona);
        zona.addEventListener('pointermove', (ev) => {
          const r = svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top; let mejor = null, dm = Infinity;
          const en = pts.filter((p) => p.y0 == null || (py >= p.y0 - 14 && py <= p.y1 + 14)), lista = en.length ? en : pts;
          lista.forEach((p) => { const d = modoC === 'xy' ? Math.hypot(p.x - px, p.y - py) : Math.abs(p.x - px); if (d < dm) { dm = d; mejor = p; } });
          if (mejor && mejor.i !== tipFijo) mostrar(mejor.i);
        });
        zona.addEventListener('pointerleave', ocultar);
      },
      /* Cifra que cuenta hasta su valor. */
      contar(e, de, a, dec, suf = '') {
        if (!modo) { e.textContent = fmt(a, dec) + suf; return; }
        const t0 = performance.now(), dur = 800; e.textContent = fmt(de, dec) + suf;
        const paso = (t) => { if (!st.vivo || !e.isConnected) return; const k = clamp((t - t0) / dur, 0, 1), q = 1 - (1 - k) ** 3; e.textContent = fmt(de + (a - de) * q, dec) + suf; if (k < 1) requestAnimationFrame(paso); };
        requestAnimationFrame(paso);
      },
      vacio(texto) { fondo.appendChild(s('text', { class: 'g-vacio', x: W / 2, y: op.alto / 2, 'text-anchor': 'middle', text: texto })); return { hallazgo: texto }; },
      unidadY(t) { if (t) fondo.appendChild(s('text', { class: 'g-unid', x: 0, y: 11, text: t })); },
      salir(fn) { marcas.classList.add('g-sale'); setTimeout(fn, quieto() || !op.animar ? 0 : 170); }
    };
    const r = def.dibujar(ctx) || {}, H = Math.round(r.alto || op.alto);
    poner(svg, { viewBox: `0 0 ${W} ${H}`, height: H, preserveAspectRatio: 'xMinYMin meet' });
    cruz = s('line', { class: 'g-cruz' }); cruz.style.display = 'none'; svg.insertBefore(cruz, marcas);
    anillo = s('rect', { class: 'g-foco', rx: 4 }); anillo.style.display = 'none'; svg.appendChild(anillo);
    st.foco = clamp(st.foco, 0, Math.max(0, st.marcas.length - 1));
    st.marcas.forEach((m, i) => m.el.setAttribute('tabindex', i === st.foco ? '0' : '-1'));
    if (teniaFoco && st.marcas[st.foco]) st.marcas[st.foco].el.focus();
    /* Textos */
    eTitulo.textContent = op.titulo || ''; eTitulo.hidden = !op.titulo;
    eSub.textContent = r.subtitulo || op.subtitulo || ''; eSub.hidden = !eSub.textContent;
    const auto = r.hallazgo || '';
    st.hallazgo = typeof op.hallazgo === 'function' ? op.hallazgo(r.resumen || {}, auto) : (op.hallazgo || auto);
    eHall.textContent = st.hallazgo; eHall.hidden = !st.hallazgo;
    svg.setAttribute('aria-label', [op.titulo, st.hallazgo].filter(Boolean).join('. ') || 'Gráfica');
    /* Leyenda */
    limpiar(eLey);
    (r.leyenda || []).forEach((l) => {
      if (l.titulo) { eLey.appendChild(h('span', { class: 'med-g-ley-t', text: l.titulo })); return; }
      const m = s('svg', { viewBox: '0 0 18 12', width: 18, height: 12, 'aria-hidden': 'true' });
      if (l.tipo === 'punto') m.appendChild(forma(l.forma || 0, 9, 6, 4, 'g-punto ' + (l.clase || '')));
      else if (l.tipo === 'linea') { m.appendChild(s('line', { class: 'g-linea ' + (l.clase || ''), x1: 1, x2: 17, y1: 6, y2: 6 })); if (l.forma != null) m.appendChild(forma(l.forma, 9, 6, 3.4, 'g-punto ' + (l.clase || ''))); }
      else m.appendChild(poner(s('rect', { class: 'g-barra ' + (l.clase || ''), x: 3, y: 1, width: 12, height: 10, rx: 2 }), l.color ? { style: 'fill:' + l.color } : null));
      eLey.appendChild(h('span', { class: 'med-g-ley' }, [m, h('span', { text: l.nombre })]));
    });
    eLey.hidden = !eLey.firstChild; eNav.hidden = !eNav.firstChild;
    /* Tabla de respaldo */
    if (!op.sinTabla) {
      limpiar(eTabla);
      if (r.tabla && r.tabla.filas.length) {
        const t = h('table', { class: 'med-g-t' }, [h('caption', { class: 'med-sr', text: op.titulo || 'Datos de la gráfica' }), h('thead', null, h('tr', null, r.tabla.cols.map((c) => h('th', { scope: 'col', text: c })))),
          h('tbody', null, r.tabla.filas.map((f) => h('tr', null, f.map((c, i) => h(i ? 'td' : 'th', i ? null : { scope: 'row' }, String(c))))))]);
        eTabla.appendChild(t);
      }
      eComo.textContent = (r.tabla && r.tabla.como) || ''; eComo.hidden = !eComo.textContent; eDet.hidden = !(r.tabla && r.tabla.filas.length);
    }
    st.nuevo = null;
  }

  const api = {
    el, tipo,
    /** Reemplaza los datos y dibuja con animación. */
    datos(d) { st.d = def.normalizar(d, op, st); st.foco = 0; pintar('todo'); return api; },
    /** Llega una medición en vivo: solo entra animado lo nuevo. */
    agregar(p) { if (!def.agregar) throw new Error('La gráfica «' + tipo + '» no admite agregar()'); def.agregar(st, p, op); pintar('nuevo'); return api; },
    /** Vuelve a correr la animación de entrada. */
    repetir() { if (def.reiniciar) def.reiniciar(st); pintar('todo'); return api; },
    /** Cambia entre 'papel' y 'vidrio'. */
    tema(t) { op.tema = t; el.setAttribute('data-med-tema', t); pintar(false); return api; },
    /** Cambia opciones (límites, título, unidad) y redibuja sin animar. */
    opciones(o) { Object.assign(op, o); pintar(false); return api; },
    hallazgo() { return st.hallazgo; },
    destruir() { st.vivo = false; if (def.destruir) def.destruir(st); if (ro) ro.disconnect(); if (io) io.disconnect(); el.remove(); }
  };
  if (def.extender) def.extender(api, st, op, pintar);

  let ro = null, io = null;
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver((es) => es.forEach((e) => {
      st.enVista = e.isIntersecting;
      if (e.isIntersecting && !st.visto) { st.visto = true; pintar('todo'); }
      if (def.alVer) def.alVer(st);
    }), { threshold: 0.2 });
    io.observe(el);
  } else { st.visto = true; st.enVista = true; }
  pintar('todo');
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => { const w = Math.round(lienzo.clientWidth); if (w && Math.abs(w - st.ancho) > 1) pintar(false); }); ro.observe(lienzo); }
  return api;
}

function forma(k, x, y, r, clase) {
  if (k === 1) return s('rect', { class: clase, x: x - r * 0.9, y: y - r * 0.9, width: r * 1.8, height: r * 1.8, rx: 1 });
  if (k === 2) return s('path', { class: clase, d: `M${x},${y - r * 1.15}L${x + r * 1.1},${y + r * 0.85}H${x - r * 1.1}Z` });
  return s('circle', { class: clase, cx: x, cy: y, r });
}
const numeros = (d) => (d || []).map((v) => (typeof v === 'number' ? v : v.y)).filter((v) => v != null && isFinite(v));

/* Serie por orden de medición: rejilla, referencias con nombre y número, línea que se dibuja y puntos que entran. */
function panelSerie(ctx, P) {
  const { fondo, marcas } = ctx, { ys, x0, x1, y0, y1, ey, dec } = P, n = ys.length, off = P.off || 0, nX = Math.max(P.nX || 0, n + off, 2), pad = 10;
  const fx = (i) => x0 + pad + ((i + off) / (nX - 1)) * (x1 - x0 - 2 * pad), fy = (v) => y1 - ((v - ey.min) / (ey.max - ey.min)) * (y1 - y0);
  ey.ticks.forEach((t) => { const y = Math.round(fy(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x0, x2: x1, y1: y, y2: y }), s('text', { class: 'g-tick', x: x0 - 8, y: y + 4, 'text-anchor': 'end', text: fmt(t, ey.dec) })); });
  fondo.appendChild(s('line', { class: 'g-eje', x1: x0, x2: x1, y1: y1 + 0.5, y2: y1 + 0.5 }));
  if (P.ejeX !== false) { const paso = Math.max(1, Math.round(pasoBonito(nX, 7))); for (let i = 0; i < nX; i++) if ((i + 1) % paso === 0 || (i === 0 && paso > 2)) fondo.appendChild(s('text', { class: 'g-tick', x: fx(i - off), y: y1 + 16, 'text-anchor': 'middle', text: String(i + 1) })); }
  if (P.titulo) fondo.appendChild(s('text', { class: 'g-pan', x: x0, y: y0 - 8, text: P.titulo }));
  (P.fases || []).forEach((f, k) => {
    const i = f.desde - 1, xi = k === 0 ? x0 : (fx(i - 1 - off) + fx(i - off)) / 2;
    if (k > 0) fondo.appendChild(s('line', { class: 'g-eje', x1: xi, x2: xi, y1: y0 - 4, y2: y1 }));
    fondo.appendChild(s('text', { class: 'g-pan', x: xi + (k ? 6 : 2), y: y0 + 8, text: f.nombre }));
  });
  const et = [];
  (P.refs || []).forEach((r) => { const y = fy(r.v); if (y < y0 - 1 || y > y1 + 1) return; marcas.appendChild(ctx.an(s('line', { class: 'g-ref', x1: x0, x2: x1, y1: y, y2: y }), 'aparece')); et.push({ y, t: r.nombre + ' ' + fmt(r.v, r.dec ?? dec) }); });
  separar(et, 13, y0 + 4, y1 - 2).forEach((e) => marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: x1 + 6, y: e.yt + 4, text: e.t }), 'aparece')));
  const pp = ys.map((v, i) => [fx(i), fy(v)]);
  if (n > 1) {
    if (ctx.modo === 'nuevo') { marcas.appendChild(s('path', { class: 'g-linea', d: camino(pp.slice(0, n - 1)) })); marcas.appendChild(ctx.an(s('path', { class: 'g-linea', d: camino(pp.slice(n - 2)), pathLength: 1 }), 'traza-corta', { nuevo: true })); }
    else marcas.appendChild(ctx.an(s('path', { class: 'g-linea', d: camino(pp), pathLength: 1 }), 'traza'));
  }
  const r = n > 80 ? 2.6 : n > 40 ? 3.3 : 4, pts = [];
  ys.forEach((v, i) => {
    const [x, y] = pp[i], malo = P.mal ? P.mal(i) : false, o = { nuevo: i === n - 1, ret: n > 1 ? (i / (n - 1)) * 760 : 0, retNuevo: 160 }, g = s('g', { class: 'g-pt' });
    if (malo) g.appendChild(ctx.an(s('circle', { class: 'g-anillo ' + (P.claseMarca || 'mal'), cx: x, cy: y, r: r + 3.5 }), 'pop', o));
    g.appendChild(ctx.an(s('circle', { class: 'g-punto' + (malo ? ' ' + (P.claseMarca || 'mal') : ''), cx: x, cy: y, r }), 'pop', o));
    marcas.appendChild(g);
    const mi = ctx.marca(g, { tip: P.tip(i, malo), ancla: { x, y: y - r }, caja: { x: x - 9, y: y - 9, w: 18, h: 18 }, cruz: { x, y0, y1 }, aria: P.aria(i, malo), sinPuntero: true });
    pts.push({ x, y, i: mi, y0, y1 });
  });
  (P.chips || []).forEach((c) => { const [x, y] = pp[c.i - off] || []; if (x == null) return; /* El aviso prueba arriba, abajo y a los lados del punto: gana el lugar que cabe en el panel y no tapa otros puntos */
    const cw = anchoTxt(c.texto, 0.97) + 14, lugar = [[x - cw / 2, y - 28], [x - cw / 2, y + 12], [x + 14, y - 9], [x - 14 - cw, y - 9]].map(([cx0, top], q) => { const xx = clamp(cx0, x0, Math.max(x0, x1 - cw)), tapa = pp.filter(([px, py]) => px > xx - 6 && px < xx + cw + 6 && py > top - 6 && py < top + 24).length; return { xc: xx + cw / 2, top, costo: (top >= y0 - 2 && top + 18 <= y1 + 2 ? 0 : 100) + tapa * 10 + q }; }).sort((m, n2) => m.costo - n2.costo)[0];
    marcas.appendChild(ctx.an(chip(lugar.xc, lugar.top, c.texto, x0, x1, 'mal'), 'aparece', { nuevo: c.i - off === n - 1, ret: 850, retNuevo: 260 })); });
  if (P.ultimo && n && !(P.chips || []).some((c) => c.i - off === n - 1)) { const [x, y] = pp[n - 1], der = x + 10 + anchoTxt(fmt(ys[n - 1], dec)) < x1; marcas.appendChild(ctx.an(s('text', { class: 'g-dir', x: der ? x + 8 : x - 8, y: y - 9 < y0 + 8 ? y + 18 : y - 9, 'text-anchor': der ? 'start' : 'end', text: fmt(ys[n - 1], dec) }), 'aparece', { nuevo: true, ret: 860, retNuevo: 260 })); }
  return pts;
}

/* ───────────────────────── 1. Corrida ───────────────────────── */
TIPOS.corrida = {
  alto: 220,
  normalizar: (d) => (d || []).map((p) => (typeof p === 'number' ? { y: p } : { ...p })),
  agregar(st, p) { st.d.push(typeof p === 'number' ? { y: p } : { ...p }); },
  dibujar(ctx) {
    const { op, st, W, H } = ctx, ys = st.d.map((p) => p.y), n = ys.length, u = op.unidad ? ' ' + op.unidad : '';
    const nom = { lie: 'LIE', lse: 'LSE', objetivo: 'Objetivo', ...(op.nombres || {}) }, refs = [];
    if (op.lse != null) refs.push({ v: op.lse, nombre: nom.lse }); if (op.objetivo != null) refs.push({ v: op.objetivo, nombre: nom.objetivo }); if (op.lie != null) refs.push({ v: op.lie, nombre: nom.lie });
    const ey = ejeDe([...ys, ...refs.map((r) => r.v)], op), dec = op.decimales ?? Math.max(decDe(ys), 0);
    const fases = op.fases && op.fases.length > 1 ? op.fases : null;
    const cv = n && op.centro !== false && !fases ? (op.centro === 'media' ? E.media(ys) : E.mediana(ys)) : null;
    if (cv != null) refs.push({ v: cv, nombre: op.centro === 'media' ? 'Media' : 'Mediana', dec: dec + 1 });
    const mal = (i) => (op.lie != null && ys[i] < op.lie) || (op.lse != null && ys[i] > op.lse);
    const mr = refs.length ? Math.max(...refs.map((r) => anchoTxt(r.nombre + ' ' + fmt(r.v, r.dec ?? dec)))) + 12 : 16;
    ctx.unidadY(op.ejeY || op.unidad);
    const pts = panelSerie(ctx, { ys, x0: anchoEje(ey), x1: W - mr, y0: 24, y1: H - 26, ey, dec, refs, mal, nX: op.nEsperado, fases: op.fases, ultimo: true,
      tip: (i, m) => ({ t: st.d[i].etiqueta || 'Medición ' + (i + 1), filas: [[fmt(ys[i], dec) + u, m ? 'fuera de especificación' : '']] }),
      aria: (i, m) => (st.d[i].etiqueta || 'Medición ' + (i + 1)) + ': ' + fmt(ys[i], dec) + u + (m ? ', fuera de especificación' : '') });
    ctx.cercania(pts);
    let hall; const fuera = ys.filter((_, i) => mal(i)).length;
    if (!n) hall = 'Aún no hay mediciones.';
    else if (fases && n >= fases[1].desde) {
      const med = fases.map((f, k) => { const a = ys.slice(f.desde - 1, fases[k + 1] ? fases[k + 1].desde - 1 : n); return a.length ? E.mediana(a) : null; }).filter((v) => v != null), a = med[0], b = med[med.length - 1];
      hall = `La mediana pasó de ${fmt(a, dec + 1)}${u} en «${fases[0].nombre}» a ${fmt(b, dec + 1)}${u} en «${fases[med.length - 1].nombre}».`;
    } else if (op.lie != null || op.lse != null) hall = fuera ? `${fuera} de ${pl(n, 'medición queda', 'mediciones quedan')} fuera de especificación.` : (n === 1 ? 'La medición está dentro de especificación.' : `Las ${n} mediciones están dentro de especificación.`);
    else hall = `${pl(n, 'medición', 'mediciones')}: van de ${fmt(E.minimo(ys), dec)} a ${fmt(E.maximo(ys), dec)}${u}, con mediana de ${fmt(E.mediana(ys), dec + 1)}${u}.`;
    return { hallazgo: hall, resumen: { n, fuera, centro: cv },
      tabla: { cols: ['Núm.', 'Valor' + (op.unidad ? ' (' + op.unidad + ')' : ''), 'Estado'].slice(0, op.lie != null || op.lse != null ? 3 : 2), filas: st.d.map((p, i) => [p.etiqueta || i + 1, fmt(p.y, dec), mal(i) ? 'Fuera de especificación' : 'Dentro'].slice(0, op.lie != null || op.lse != null ? 3 : 2)), como: cv != null ? 'La línea punteada es la ' + (op.centro === 'media' ? 'media' : 'mediana') + ' de todas las mediciones.' : '' } };
  }
};

/* ───────────────────────── 2. Carta I-MR ───────────────────────── */
TIPOS.imr = {
  alto: 330,
  normalizar: numeros,
  agregar(st, p) { st.d.push(typeof p === 'number' ? p : p.y); },
  dibujar(ctx) {
    const { op, st, W, H } = ctx, a = st.d, n = a.length, u = op.unidad ? ' ' + op.unidad : '';
    if (n < 2) return ctx.vacio('Hacen falta al menos 2 mediciones para armar la carta.');
    const c = E.cartaIMR(a, { base: op.base, reglas: op.reglas || [1, 2] }), dec = op.decimales ?? decDe(a), dl = dec + 1;
    const eyX = ejeDe([...a, c.x.lcs, c.x.lci], op, 4), eyR = ejeBonito(0, Math.max(...c.rm.valores, c.rm.lcs) * 1.08, 3);
    const refsX = [{ v: c.x.lcs, nombre: 'LCS', dec: dl }, { v: c.x.lc, nombre: 'LC', dec: dl }, { v: c.x.lci, nombre: 'LCI', dec: dl }], refsR = [{ v: c.rm.lcs, nombre: 'LCS', dec: dl }, { v: c.rm.lc, nombre: 'LC', dec: dl }];
    const mr = Math.max(...[...refsX, ...refsR].map((r) => anchoTxt(r.nombre + ' ' + fmt(r.v, dl)))) + 12, x0 = Math.max(anchoEje(eyX), anchoEje(eyR)), x1 = W - mr;
    const util = H - 26 - 26 - 40, yA0 = 26, yA1 = 26 + Math.round(util * 0.6), yB0 = yA1 + 40, yB1 = H - 26;
    const sx = new Map(); c.senales.forEach((q) => { if (!sx.has(q.i)) sx.set(q.i, q); });
    const sr = new Set(c.senalesRM.map((q) => q.i)), chips = []; let c1 = false, c2 = false;
    c.senales.forEach((q) => { if (q.regla === 1 && !c1) { c1 = true; chips.push({ i: q.i, texto: 'fuera de límites' }); } if (q.regla === 2 && !c2 && !chips.some((k) => k.i === q.i)) { c2 = true; chips.push({ i: q.i, texto: '9 seguidos del mismo lado' }); } });
    const nombre = (i) => 'Medición ' + (i + 1), que = (i) => (sx.has(i) ? minus(sx.get(i).texto) : '');
    const pA = panelSerie(ctx, { ys: a, x0, x1, y0: yA0, y1: yA1, ey: eyX, dec, refs: refsX, mal: (i) => sx.has(i), nX: op.nEsperado, ejeX: false, chips, titulo: 'Individuales' + (op.unidad ? ' (' + op.unidad + ')' : ''),
      tip: (i) => ({ t: nombre(i), filas: [[fmt(a[i], dec) + u, que(i)]] }), aria: (i) => nombre(i) + ': ' + fmt(a[i], dec) + u + (sx.has(i) ? ', señal: ' + que(i) : '') });
    const rchips = c.senalesRM.length ? [{ i: c.senalesRM[0].i, texto: 'salto brusco' }] : [];
    const pB = panelSerie(ctx, { ys: c.rm.valores, off: 1, x0, x1, y0: yB0, y1: yB1, ey: eyR, dec: dl, refs: refsR, mal: (k) => sr.has(k + 1), nX: Math.max(op.nEsperado || 0, n), chips: rchips, titulo: 'Rango móvil: cuánto brinca de una medición a la siguiente',
      tip: (k) => ({ t: 'De la ' + (k + 1) + ' a la ' + (k + 2), filas: [[fmt(c.rm.valores[k], dl) + u, sr.has(k + 1) ? 'salto fuera del límite' : 'rango móvil']] }), aria: (k) => 'Rango móvil de la medición ' + (k + 1) + ' a la ' + (k + 2) + ': ' + fmt(c.rm.valores[k], dl) + u + (sr.has(k + 1) ? ', fuera del límite' : '') });
    ctx.cercania([...pA, ...pB]);
    const idx = new Set([...sx.keys(), ...sr]);
    return { hallazgo: idx.size ? `${idx.size} de ${n} puntos dan señal: el proceso no es estable, algo cambió.` : `Ningún punto da señal en ${n} mediciones: el proceso se comporta estable.`, resumen: { n, senales: idx.size, carta: c },
      tabla: { cols: ['Núm.', 'Valor', 'Rango móvil', 'Señal'], filas: a.map((v, i) => [i + 1, fmt(v, dec), i ? fmt(c.rm.valores[i - 1], dl) : '', sx.has(i) ? sx.get(i).texto : (sr.has(i) ? 'Salto fuera del límite' : 'Sin señal')]),
        como: 'Línea central: el promedio. Límites: el promedio más y menos 2.66 veces el rango móvil promedio. Límite del rango móvil: 3.267 veces su promedio. Señales: un punto fuera de los límites, o nueve seguidos del mismo lado de la línea central.' } };
  }
};

/* ───────────────────────── 2b. Carta de promedios (estudio de medición con subgrupos) ───────────────────────── */
TIPOS.promedios = {
  alto: 240,
  normalizar: (d) => (d || []).map((g) => g.slice()),
  agregar(st, p) { st.d.push(p.slice()); },
  dibujar(ctx) {
    const { op, st, W, H } = ctx, G = st.d.filter((g) => g.length), k = G.length, u = op.unidad ? ' ' + op.unidad : '', que = op.nombrePunto || 'Pieza';
    if (k < 2) return ctx.vacio('Hacen falta al menos 2 piezas medidas varias veces.');
    const m = G[0].length; if (m < 2 || m > 10 || G.some((g) => g.length !== m)) return ctx.vacio('Cada pieza debe medirse las mismas veces, de 2 a 10.');
    const c = E.cartaXbarR(G), xb = c.x.valores, dec = op.decimales ?? decDe(G.flat()), dl = dec + 1, bueno = !!op.fueraEsBueno, fuera = new Set(c.fueraX), f = fuera.size;
    const refs = [{ v: c.x.lcs, nombre: 'LCS', dec: dl }, { v: c.x.lc, nombre: 'LC', dec: dl }, { v: c.x.lci, nombre: 'LCI', dec: dl }], ey = ejeDe([...xb, c.x.lcs, c.x.lci], op);
    const mr = Math.max(...refs.map((r) => anchoTxt(r.nombre + ' ' + fmt(r.v, dl)))) + 12, palabra = bueno ? 'se distingue del ruido' : 'fuera de límites';
    ctx.unidadY('Promedio de ' + m + ' mediciones' + (op.unidad ? ' (' + op.unidad + ')' : ''));
    const pts = panelSerie(ctx, { ys: xb, x0: anchoEje(ey), x1: W - mr, y0: 24, y1: H - 26, ey, dec: dl, refs, mal: (i) => fuera.has(i), claseMarca: bueno ? 'ok' : 'mal', nX: op.nEsperado,
      tip: (i, x) => ({ t: que + ' ' + (i + 1), filas: [[fmt(xb[i], dl) + u, x ? palabra : 'promedio'], [fmt(c.r.valores[i], dl) + u, 'rango entre sus mediciones']] }),
      aria: (i, x) => que + ' ' + (i + 1) + ': promedio ' + fmt(xb[i], dl) + u + ', rango ' + fmt(c.r.valores[i], dl) + (x ? ', ' + palabra : '') });
    ctx.cercania(pts);
    const hall = bueno ? (f > k / 2 ? `${f} de ${k} promedios salen de los límites: el instrumento distingue las piezas.` : `Solo ${f} de ${k} promedios salen de los límites: el instrumento no alcanza a distinguir las piezas.`)
      : (f ? `${f} de ${pl(k, 'promedio sale', 'promedios salen')} de los límites: el proceso no es estable.` : `Ningún promedio sale de los límites en ${k} subgrupos: el proceso se comporta estable.`);
    return { hallazgo: hall, resumen: { fuera: f, puntos: k, carta: c },
      leyenda: f ? [{ nombre: bueno ? 'Fuera de los límites: la pieza se distingue del ruido de medir' : 'Fuera de los límites', tipo: 'punto', clase: bueno ? 'ok' : 'mal' }] : null,
      tabla: { cols: [que, ...G[0].map((_, j) => 'Medición ' + (j + 1)), 'Promedio', 'Rango', 'Fuera de límites'], filas: G.map((g, i) => [i + 1, ...g.map((v) => fmt(v, dec)), fmt(xb[i], dl), fmt(c.r.valores[i], dl), fuera.has(i) ? 'Sí' : 'No']),
        como: 'Los límites salen del rango promedio, que es lo que varía la medición al repetirla sobre la misma pieza: promedio general más y menos ' + fmt(E.CONST_CARTA[m].A2, 3) + ' veces ese rango.' + (bueno ? ' Si los promedios de las piezas se salen de los límites, la diferencia entre piezas es más grande que el ruido de medir: el sistema sirve.' : '') } };
  }
};

/* ───────────────────────── 3. Histograma ───────────────────────── */
TIPOS.histograma = {
  alto: 230,
  normalizar: numeros,
  agregar(st, p) { const v = typeof p === 'number' ? p : p.y; st.d.push(v); st.nuevo = v; },
  dibujar(ctx) {
    const { op, st, W, H, fondo, marcas } = ctx, a = st.d, n = a.length, u = op.unidad ? ' ' + op.unidad : '';
    if (!n) return ctx.vacio('Aún no hay datos.');
    const nom = { lie: 'LIE', lse: 'LSE', objetivo: 'Objetivo', ...(op.nombres || {}) }, dec = op.decimales ?? decDe(a);
    const mn = E.minimo(a), mx = E.maximo(a), k = op.clases ?? clamp(Math.ceil(1 + Math.log2(n)), 5, 11), paso = pasoBonito((mx - mn) || 1, k);
    const ini = Math.floor(mn / paso + 1e-9) * paso; let fin = Math.ceil(mx / paso - 1e-9) * paso; if (fin <= mx) fin += paso;
    const nb = Math.max(1, Math.round((fin - ini) / paso)), bins = Array.from({ length: nb }, (_, i) => ({ x0: +(ini + i * paso).toFixed(9), x1: +(ini + (i + 1) * paso).toFixed(9), n: 0 }));
    a.forEach((v) => { bins[clamp(Math.floor((v - ini) / paso + 1e-9), 0, nb - 1)].n++; });
    const refs = []; if (op.lie != null) refs.push({ v: op.lie, t: nom.lie }); if (op.objetivo != null) refs.push({ v: op.objetivo, t: nom.objetivo }); if (op.lse != null) refs.push({ v: op.lse, t: nom.lse });
    const dx0 = Math.min(ini, ...refs.map((r) => r.v - paso / 2)), dx1 = Math.max(fin, ...refs.map((r) => r.v + paso / 2));
    const ey = ejeBonito(0, Math.max(...bins.map((b) => b.n)), 4); if (ey.paso < 1) { ey.ticks = ey.ticks.filter((t) => Number.isInteger(t)); ey.dec = 0; }
    const x0 = anchoEje(ey), x1 = W - 14, y0 = refs.length ? 38 : 16, y1 = H - 26, fx = (v) => x0 + ((v - dx0) / (dx1 - dx0)) * (x1 - x0), fy = (v) => y1 - (v / ey.max) * (y1 - y0);
    ey.ticks.forEach((t) => { const y = Math.round(fy(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x0, x2: x1, y1: y, y2: y }), s('text', { class: 'g-tick', x: x0 - 8, y: y + 4, 'text-anchor': 'end', text: fmt(t, 0) })); });
    fondo.appendChild(s('line', { class: 'g-eje', x1: x0, x2: x1, y1: y1 + 0.5, y2: y1 + 0.5 }));
    const pd = decDe([paso, ini]), cada = Math.max(1, Math.ceil((bins.length + 1) / Math.max(2, Math.floor((x1 - x0) / 46))));
    for (let i = 0; i <= bins.length; i += cada) { const v = ini + i * paso; fondo.appendChild(s('text', { class: 'g-tick', x: fx(v), y: y1 + 16, 'text-anchor': 'middle', text: fmt(v, pd) })); }
    ctx.unidadY('Piezas');
    if (op.ejeX || op.unidad) fondo.appendChild(s('text', { class: 'g-unid', x: x1, y: 11, 'text-anchor': 'end', text: op.ejeX || op.unidad }));
    const fueraBin = (b) => { const m = (b.x0 + b.x1) / 2; return (op.lie != null && m < op.lie) || (op.lse != null && m > op.lse); };
    const iNuevo = st.nuevo != null ? clamp(Math.floor((st.nuevo - ini) / paso + 1e-9), 0, nb - 1) : -1;
    bins.forEach((b, i) => {
      const bx = fx(b.x0) + 1, bw = Math.max(2, fx(b.x1) - fx(b.x0) - 2), by = fy(b.n), g = s('g');
      g.appendChild(s('rect', { class: 'g-toque', x: fx(b.x0), y: y0, width: fx(b.x1) - fx(b.x0), height: y1 - y0 }));
      if (b.n) g.appendChild(ctx.an(s('path', { class: 'g-barra' + (fueraBin(b) ? ' mal' : ''), d: barraV(bx, by, bw, y1) }), 'crece-y', { i, paso: 45 }));
      if (i === iNuevo && b.n) g.appendChild(ctx.an(s('rect', { class: 'g-destello', x: bx, y: by, width: bw, height: Math.max(3, fy(b.n - 1) - by), rx: 2 }), 'destello', { nuevo: true }));
      marcas.appendChild(g);
      ctx.marca(g, { tip: { t: 'De ' + fmt(b.x0, pd) + ' a ' + fmt(b.x1, pd) + u, filas: [[pl(b.n, 'pieza', 'piezas'), fueraBin(b) ? 'fuera de especificación' : '']] }, ancla: { x: bx + bw / 2, y: by }, caja: { x: bx, y: by, w: bw, h: Math.max(4, y1 - by) }, aria: 'De ' + fmt(b.x0, pd) + ' a ' + fmt(b.x1, pd) + u + ': ' + pl(b.n, 'pieza', 'piezas') + (fueraBin(b) ? ', fuera de especificación' : '') });
    });
    const m = E.media(a), sd = n > 1 ? E.desv(a) : 0;
    if (op.curva !== false && n >= 8 && sd > 0) { const p = []; for (let i = 0; i <= 64; i++) { const v = dx0 + (i / 64) * (dx1 - dx0); p.push([fx(v), Math.max(y0 - 8, fy(n * paso * E.normalPdf(v, m, sd)))]); } marcas.appendChild(ctx.an(s('path', { class: 'g-linea neutro', d: camino(p), pathLength: 1 }), 'traza', { ret: 250 })); }
    const et = refs.map((r) => ({ x: fx(r.v), t: r.t + ' ' + fmt(r.v, Math.max(dec, decDe([r.v]))) })).sort((p, q) => p.x - q.x); let fila = 0;
    et.forEach((e, i) => { const w = anchoTxt(e.t); e.xt = clamp(e.x, x0 + w / 2, x1 - w / 2); fila = i && e.xt - et[i - 1].xt < (w + anchoTxt(et[i - 1].t)) / 2 + 8 ? 1 - fila : 0; e.fila = fila;
      marcas.appendChild(ctx.an(s('line', { class: 'g-ref', x1: e.x, x2: e.x, y1: y0 - (e.fila ? 2 : 14), y2: y1 }), 'aparece')); marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: e.xt, y: e.fila ? 11 : 24, 'text-anchor': 'middle', text: e.t }), 'aparece')); });
    const fuera = a.filter((v) => (op.lie != null && v < op.lie) || (op.lse != null && v > op.lse)).length, hayEsp = op.lie != null || op.lse != null;
    const cap = hayEsp && n >= 10 && sd > 0 ? E.capacidad(a, { lie: op.lie, lse: op.lse }) : null; let hall;
    if (cap) { const nivel = E.veredictoCpk(cap.cpk).nivel, fr = { ok: 'el proceso cabe con holgura', alerta: 'el proceso cabe apenas', mal: 'el proceso no cabe en la especificación' }[nivel];
      hall = (fuera ? `${fuera} de ${pl(n, 'pieza queda', 'piezas quedan')} fuera y el Cpk es ${fmt(cap.cpk, 2)}` : `Ninguna de las ${n} piezas queda fuera y el Cpk es ${fmt(cap.cpk, 2)}`) + ': ' + fr + '.'; }
    else if (hayEsp) hall = fuera ? `${fuera} de ${pl(n, 'pieza queda', 'piezas quedan')} fuera de especificación.` : `Las ${n} piezas están dentro de especificación.`;
    else hall = `${pl(n, 'dato', 'datos')} alrededor de ${fmt(m, dec + 1)}${u}, con desviación de ${fmt(sd, dec + 1)}${u}.`;
    return { hallazgo: hall, resumen: { n, fuera, media: m, desv: sd, capacidad: cap }, leyenda: op.curva !== false && n >= 8 && sd > 0 ? [{ nombre: 'Piezas medidas', tipo: 'barra' }, { nombre: 'Curva normal con la misma media y desviación', tipo: 'linea', clase: 'neutro' }] : null,
      tabla: { cols: ['Desde', 'Hasta', 'Piezas'], filas: bins.map((b) => [fmt(b.x0, pd), fmt(b.x1, pd), b.n]),
        como: `Media ${fmt(m, dec + 2)}${u}, desviación ${fmt(sd, dec + 2)}${u}.` + (cap ? ` Cpk ${fmt(cap.cpk, 2)} (con la variación de una pieza a la siguiente) y Ppk ${fmt(cap.ppk, 2)} (con la variación total). Cpk es la distancia de la media al límite más cercano, dividida entre 3 desviaciones.` : '') } };
  }
};

/* ───────────────────────── 4. Pareto de tres niveles ───────────────────────── */
function valorNodo(n) { return n.valor != null ? n.valor : (n.hijos || []).reduce((a, c) => a + valorNodo(c), 0); }
TIPOS.pareto = {
  alto: 250, interactiva: true,
  normalizar(d, op, st) { st.x.ruta = []; return Array.isArray(d) ? { nombre: 'Todo', hijos: d } : (d || { nombre: 'Todo', hijos: [] }); },
  reiniciar() {},
  extender(api, st, op, pintar) {
    const avisar = () => { if (st.x.fnBajar) st.x.fnBajar({ ruta: st.x.ruta.slice(), nodo: TIPOS.pareto.nodo(st) }); };
    st.x.ir = (ruta) => { st.x.ruta = ruta.slice(); st.foco = 0; avisar(); pintar('todo'); };
    /** Va directo a un nivel: irA(['Máquina 2', 'T3']). irA([]) regresa al inicio. */
    api.irA = (ruta) => { st.x.ir(ruta || []); return api; };
    /** Avisa cada vez que la mesa cambia de nivel: fn({ ruta, nodo }). */
    api.alBajar = (fn) => { st.x.fnBajar = fn; return api; };
    api.ruta = () => st.x.ruta.slice();
  },
  nodo(st) { let n = st.d; for (const nombre of st.x.ruta) { const c = (n.hijos || []).find((q) => q.nombre === nombre); if (!c) break; n = c; } return n; },
  dibujar(ctx) {
    const { op, st, W, H, fondo, marcas, nav } = ctx, raiz = st.d, nodo = TIPOS.pareto.nodo(st), prof = st.x.ruta.length, niveles = op.niveles || [];
    const u = op.unidad ? ' ' + op.unidad : '', max = op.maxBarras || 7;
    let items = E.pareto((nodo.hijos || []).map((c) => ({ nombre: c.nombre, valor: valorNodo(c), abre: !!(c.hijos && c.hijos.length) })));
    if (items.length > max) { const cola = items.slice(max - 1); items = items.slice(0, max - 1).concat([{ nombre: 'Otros', valor: cola.reduce((a, c) => a + c.valor, 0), abre: false, otros: true }]); }
    const total = items.reduce((a, c) => a + c.valor, 0); let ac = 0; items.forEach((it) => { it.pct = total ? 100 * it.valor / total : 0; ac += it.pct; it.acum = ac; });
    /* Migas de pan: botones reales para regresar */
    if (prof || raiz.nombre) {
      const miga = (texto, ruta, actual) => (actual ? h('span', { class: 'med-g-miga actual', 'aria-current': 'true', text: texto }) : poner(h('button', { class: 'med-g-miga', type: 'button', text: texto }), null));
      const partes = [raiz.nombre || 'Todo', ...st.x.ruta];
      partes.forEach((t, i) => { const e = miga(t, null, i === partes.length - 1); if (i < partes.length - 1) e.addEventListener('click', () => ctx.salir(() => st.x.ir(st.x.ruta.slice(0, i)))); nav.appendChild(e); if (i < partes.length - 1) nav.appendChild(h('span', { class: 'med-g-sep', 'aria-hidden': 'true', text: '›' })); });
      if (items.some((it) => it.abre)) nav.appendChild(h('span', { class: 'med-g-pista', text: 'Toquen una barra para abrirla' + (niveles[prof + 1] ? ' por ' + minus(niveles[prof + 1]) : '') + '.' }));
    }
    if (!items.length) return ctx.vacio('Aún no hay datos.');
    const dec = op.decimales ?? decDe(items.map((it) => it.valor)), x0 = 46, x1 = W - 44, y0 = 24, k = items.length, banda = (x1 - x0) / k, dosL = items.some((it) => partir(it.nombre, banda - 6).length > 1), etq = items.map((it) => partir(it.nombre, banda - 6, undefined, undefined, dosL)), y1 = H - (dosL ? 50 : 38), bw = Math.min(30, banda * 0.58), fy = (p) => y1 - (p / 100) * (y1 - y0);
    [0, 20, 40, 60, 80, 100].forEach((t) => { const y = Math.round(fy(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x0, x2: x1, y1: y, y2: y }), s('text', { class: 'g-tick', x: x0 - 8, y: y + 4, 'text-anchor': 'end', text: t + ' %' })); });
    fondo.appendChild(s('line', { class: 'g-eje', x1: x0, x2: x1, y1: y1 + 0.5, y2: y1 + 0.5 }));
    ctx.unidadY('Parte del total');
    if (k > 1) { marcas.appendChild(ctx.an(s('line', { class: 'g-ref', x1: x0, x2: x1, y1: fy(80), y2: fy(80) }), 'aparece')); marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: x1 + 6, y: fy(80) + 4, text: '80 %' }), 'aparece')); }
    const pA = [];
    items.forEach((it, i) => {
      const xc = x0 + banda * (i + 0.5), by = fy(it.pct), g = s('g');
      g.appendChild(s('rect', { class: 'g-toque', x: x0 + banda * i, y: y0 - 6, width: banda, height: H - y0 + 6 }));
      g.appendChild(ctx.an(s('path', { class: 'g-barra' + (it.otros ? ' neutro' : ''), d: barraV(xc - bw / 2, by, bw, y1) }), 'crece-y', { i, paso: 60 }));
      g.appendChild(ctx.an(s('text', { class: 'g-dir', x: xc, y: by - (i === 0 && k > 1 ? 11 : 6), 'text-anchor': 'middle', text: fmt(it.valor, dec) }), 'aparece', { ret: 260 + i * 60 }));
      etq[i].forEach((t, q) => g.appendChild(s('text', { class: 'g-tick g-cat', x: xc, y: y1 + 16 + q * 12, 'text-anchor': 'middle', text: t })));
      if (it.abre) g.appendChild(s('path', { class: 'g-abre', d: `M${xc - 4.5},${y1 + (dosL ? 35 : 23)}h9l-4.5,5.5z` }));
      marcas.appendChild(g); pA.push([xc, fy(it.acum)]);
      const sig = niveles[prof + 1] ? minus(niveles[prof + 1]) : 'detalle';
      ctx.marca(g, { tip: { t: it.nombre, filas: [[fmt(it.valor, dec) + u, ''], [fmt(it.pct, 0) + ' %', 'del total'], [fmt(it.acum, 0) + ' %', 'acumulado']] }, ancla: { x: xc, y: by - 16 }, caja: { x: xc - Math.max(bw, 30) / 2, y: by - 4, w: Math.max(bw, 30), h: y1 - by + 8 },
        aria: `${it.nombre}: ${fmt(it.valor, dec)}${u}, ${fmt(it.pct, 0)} % del total, ${fmt(it.acum, 0)} % acumulado` + (it.abre ? '. Enter para abrir por ' + sig : ''), activar: it.abre ? () => ctx.salir(() => st.x.ir(st.x.ruta.concat(it.nombre))) : null });
    });
    if (k > 1) {
      marcas.appendChild(ctx.an(s('path', { class: 'g-linea s2', d: camino(pA), pathLength: 1 }), 'traza', { ret: 320 }));
      pA.forEach((p, i) => marcas.appendChild(ctx.an(s('circle', { class: 'g-punto s2', cx: p[0], cy: p[1], r: 3.6 }), 'pop', { ret: 380 + (i / k) * 760 })));
      const i80 = items.findIndex((it) => it.acum >= 79.5), iE = i80 > 0 && i80 < k - 1 ? i80 : (i80 === 0 ? 0 : -1);
      if (iE >= 0) marcas.appendChild(ctx.an(s('text', { class: 'g-dir', x: pA[iE][0] + 8, y: pA[iE][1] + (pA[iE][1] - 18 < y0 ? 16 : -8), text: fmt(items[iE].acum, 0) + ' %' }), 'aparece', { ret: 1100 }));
    }
    /* Hallazgo: los pocos que juntan la mayor parte */
    const real = items.filter((it) => !it.otros); let hall;
    if (real.length === 1) hall = `«${real[0].nombre}» es lo único en este nivel.`;
    else if (real[0].pct >= 50) hall = `«${real[0].nombre}» junta ${fmt(real[0].pct, 0)} % del total: empiecen ahí.`;
    else { let q = 0, s2 = 0; while (q < real.length && q < 3 && s2 < 70) { s2 += real[q].pct; q++; } hall = s2 >= 60 && q < real.length ? `${listar(real.slice(0, q).map((it) => it.nombre))} juntan ${fmt(s2, 0)} % del total.` : `Ninguna barra domina: las ${real.length} se reparten parejo y el Pareto no señala por dónde empezar.`; }
    return { hallazgo: hall, subtitulo: (niveles[prof] ? 'Por ' + minus(niveles[prof]) : '') + (prof ? (niveles[prof] ? ' en ' : 'En ') + st.x.ruta.join(', ') : ''), resumen: { ruta: st.x.ruta.slice(), total, items },
      leyenda: k > 1 ? [{ nombre: 'Parte de cada barra', tipo: 'barra' }, { nombre: 'Acumulado', tipo: 'linea', clase: 's2', forma: 0 }] : null,
      tabla: { cols: [niveles[prof] || 'Categoría', 'Valor', '% del total', '% acumulado'], filas: items.map((it) => [it.nombre, fmt(it.valor, dec), fmt(it.pct, 1), fmt(it.acum, 1)]), como: 'Las barras van de mayor a menor. La línea suma las barras de izquierda a derecha: donde cruza 80 % terminan las pocas categorías que pesan más.' } };
  }
};

/* ───────────────────────── 5. Dispersión con recta ───────────────────────── */
TIPOS.dispersion = {
  alto: 240,
  normalizar: (d) => (d || []).map((p) => ({ ...p })),
  agregar(st, p) { st.d.push({ ...p }); },
  dibujar(ctx) {
    const { op, st, W, H, fondo, marcas, svg } = ctx, d = st.d, n = d.length, xs = d.map((p) => p.x), ys = d.map((p) => p.y);
    if (!n) return ctx.vacio('Aún no hay datos.');
    const ex = ejeDe(xs, {}, Math.max(3, Math.floor(W / 90))), ey = ejeDe(ys, op, 4), dx = op.decimalesX ?? decDe(xs), dy = op.decimales ?? decDe(ys);
    const ux = op.unidadX ? ' ' + op.unidadX : '', uy = op.unidadY ? ' ' + op.unidadY : '', nx = op.ejeX || 'X', ny = op.ejeY || 'Y';
    const x0 = anchoEje(ey), x1 = W - 16, y0 = 24, y1 = H - 44, fx = (v) => x0 + ((v - ex.min) / (ex.max - ex.min)) * (x1 - x0), fy = (v) => y1 - ((v - ey.min) / (ey.max - ey.min)) * (y1 - y0);
    ey.ticks.forEach((t) => { const y = Math.round(fy(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x0, x2: x1, y1: y, y2: y }), s('text', { class: 'g-tick', x: x0 - 8, y: y + 4, 'text-anchor': 'end', text: fmt(t, ey.dec) })); });
    ex.ticks.forEach((t) => fondo.appendChild(s('text', { class: 'g-tick', x: fx(t), y: y1 + 16, 'text-anchor': 'middle', text: fmt(t, ex.dec) })));
    fondo.appendChild(s('line', { class: 'g-eje', x1: x0, x2: x1, y1: y1 + 0.5, y2: y1 + 0.5 }));
    ctx.unidadY(ny + (op.unidadY ? ' (' + op.unidadY + ')' : ''));
    fondo.appendChild(s('text', { class: 'g-unid', x: (x0 + x1) / 2, y: H - 8, 'text-anchor': 'middle', text: nx + (op.unidadX ? ' (' + op.unidadX + ')' : '') }));
    const id = 'gc' + Math.random().toString(36).slice(2, 8); svg.appendChild(s('clipPath', { id }, s('rect', { x: x0, y: y0 - 6, width: x1 - x0, height: y1 - y0 + 6 })));
    const reg = op.recta !== false && n >= 3 && E.desv(xs) > 0 ? E.regresionLineal(xs, ys) : null;
    if (reg) marcas.appendChild(ctx.an(s('path', { class: 'g-linea neutro', 'clip-path': `url(#${id})`, d: camino([[fx(ex.min), fy(reg.predecir(ex.min))], [fx(ex.max), fy(reg.predecir(ex.max))]]), pathLength: 1 }), 'traza', { ret: 500 }));
    const pts = [];
    d.forEach((p, i) => { const x = fx(p.x), y = fy(p.y), c = ctx.an(s('circle', { class: 'g-punto', cx: x, cy: y, r: n > 60 ? 3.2 : 4.4 }), 'pop', { nuevo: i === n - 1, ret: (i / n) * 600 }); marcas.appendChild(c);
      const mi = ctx.marca(c, { tip: { t: p.etiqueta || 'Pieza ' + (i + 1), filas: [[fmt(p.y, dy) + uy, ny], [fmt(p.x, dx) + ux, nx]] }, ancla: { x, y: y - 5 }, caja: { x: x - 9, y: y - 9, w: 18, h: 18 }, aria: (p.etiqueta || 'Pieza ' + (i + 1)) + ': ' + nx + ' ' + fmt(p.x, dx) + ux + ', ' + ny + ' ' + fmt(p.y, dy) + uy, sinPuntero: true }); pts.push({ x, y, i: mi }); });
    ctx.cercania(pts, 'xy');
    let hall = `${pl(n, 'pieza medida', 'piezas medidas')}.`;
    if (reg) hall = reg.p < 0.05 ? `A mayor ${minus(nx)}, ${reg.pendiente > 0 ? 'mayor' : 'menor'} ${minus(ny)}: la recta explica ${fmt(100 * reg.r2, 0)} % de lo que cambia.` : `No se ve una relación clara entre ${minus(nx)} y ${minus(ny)}: la recta apenas explica ${fmt(100 * reg.r2, 0)} % de lo que cambia.`;
    return { hallazgo: hall, resumen: { n, regresion: reg }, leyenda: reg ? [{ nombre: 'Cada punto es una pieza', tipo: 'punto' }, { nombre: 'Recta que mejor acompaña a los puntos', tipo: 'linea', clase: 'neutro' }] : null,
      tabla: { cols: ['Pieza', nx, ny], filas: d.map((p, i) => [p.etiqueta || i + 1, fmt(p.x, dx), fmt(p.y, dy)]), como: reg ? `Recta: ${minus(ny)} = ${fmt(reg.ordenada, dy + 2)} + ${fmt(reg.pendiente, dy + 3)} por ${minus(nx)}. R² = ${fmt(reg.r2, 2)}: la parte de lo que cambia ${minus(ny)} que la recta explica. Valor p de la pendiente: ${reg.p < 0.001 ? 'menor que 0.001' : fmt(reg.p, 3)}.` : '' } };
  }
};

/* ───────────────────────── 6. Caja ───────────────────────── */
TIPOS.caja = {
  alto: 240,
  normalizar: (d) => (d || []).map((g) => ({ nombre: g.nombre, valores: (g.valores || []).slice() })),
  dibujar(ctx) {
    const { op, st, W, H, fondo, marcas } = ctx, G = st.d.filter((g) => g.valores.length), k = G.length, u = op.unidad ? ' ' + op.unidad : '';
    if (!k) return ctx.vacio('Aún no hay datos.');
    const nom = { lie: 'LIE', lse: 'LSE', ...(op.nombres || {}) }, todos = G.flatMap((g) => g.valores), dec = op.decimales ?? decDe(todos), C = G.map((g) => E.caja(g.valores));
    const refs = []; if (op.lse != null) refs.push({ v: op.lse, nombre: nom.lse }); if (op.lie != null) refs.push({ v: op.lie, nombre: nom.lie });
    const ey = ejeDe([...todos, ...refs.map((r) => r.v)], op), mr = refs.length ? Math.max(...refs.map((r) => anchoTxt(r.nombre + ' ' + fmt(r.v, dec)))) + 12 : 14;
    const x0 = anchoEje(ey), x1 = W - mr, y0 = 22, banda = (x1 - x0) / k, nomG = G.map((g) => g.nombre), dosL = nomG.some((t) => partir(t, banda - 4).length > 1), etq = nomG.map((t) => partir(t, banda - 4, undefined, undefined, dosL)), y1 = H - (dosL ? 40 : 28), bw = Math.min(34, banda * 0.46), fy = (v) => y1 - ((v - ey.min) / (ey.max - ey.min)) * (y1 - y0);
    ey.ticks.forEach((t) => { const y = Math.round(fy(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x0, x2: x1, y1: y, y2: y }), s('text', { class: 'g-tick', x: x0 - 8, y: y + 4, 'text-anchor': 'end', text: fmt(t, ey.dec) })); });
    fondo.appendChild(s('line', { class: 'g-eje', x1: x0, x2: x1, y1: y1 + 0.5, y2: y1 + 0.5 })); ctx.unidadY(op.ejeY || op.unidad);
    const et = []; refs.forEach((r) => { const y = fy(r.v); marcas.appendChild(ctx.an(s('line', { class: 'g-ref', x1: x0, x2: x1, y1: y, y2: y }), 'aparece')); et.push({ y, t: r.nombre + ' ' + fmt(r.v, dec) }); });
    separar(et, 13, y0 + 4, y1 - 2).forEach((e) => marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: x1 + 6, y: e.yt + 4, text: e.t }), 'aparece')));
    G.forEach((g, i) => {
      const c = C[i], xc = x0 + banda * (i + 0.5), e = s('g'), ret = i * 90;
      e.appendChild(s('rect', { class: 'g-toque', x: x0 + banda * i, y: y0, width: banda, height: y1 - y0 + 24 }));
      e.appendChild(ctx.an(s('path', { class: 'g-bigote', d: `M${xc},${fy(c.bigoteAlto)}V${fy(c.q3)}M${xc},${fy(c.q1)}V${fy(c.bigoteBajo)}M${xc - bw / 4},${fy(c.bigoteAlto)}h${bw / 2}M${xc - bw / 4},${fy(c.bigoteBajo)}h${bw / 2}` }), 'aparece', { ret: ret + 260 }));
      e.appendChild(ctx.an(s('rect', { class: 'g-caja', x: xc - bw / 2, y: fy(c.q3), width: bw, height: Math.max(2, fy(c.q1) - fy(c.q3)), rx: 2 }), 'abre-y', { ret }));
      e.appendChild(ctx.an(s('line', { class: 'g-mediana', x1: xc - bw / 2, x2: xc + bw / 2, y1: fy(c.mediana), y2: fy(c.mediana) }), 'aparece', { ret: ret + 200 }));
      if (op.puntos) g.valores.forEach((v, j) => { const jit = ((Math.imul(j + 1 + i * 131, 2654435761) >>> 0) % 1000) / 1000 - 0.5; e.appendChild(ctx.an(s('circle', { class: 'g-crudo', cx: xc + jit * bw * 0.72, cy: fy(v), r: 2.3 }), 'aparece', { ret: ret + 320 + j * 8 })); });
      else c.atipicos.forEach((v) => e.appendChild(ctx.an(s('circle', { class: 'g-punto', cx: xc, cy: fy(v), r: 3.4 }), 'pop', { ret: ret + 420 })));
      const debajo = (op.lie != null && c.min < op.lie) || (op.lse != null && c.max > op.lse);
      etq[i].forEach((t, q) => e.appendChild(s('text', { class: 'g-tick g-cat', x: xc, y: y1 + 16 + q * 12, 'text-anchor': 'middle', text: t })));
      marcas.appendChild(e);
      ctx.marca(e, { tip: { t: g.nombre, filas: [[fmt(c.mediana, dec + 1) + u, 'mediana'], [fmt(c.q1, dec + 1) + ' a ' + fmt(c.q3, dec + 1), 'la mitad central'], [fmt(c.min, dec) + ' a ' + fmt(c.max, dec), pl(c.n, 'pieza', 'piezas')]] }, ancla: { x: xc, y: fy(c.max) - 4 }, caja: { x: xc - bw / 2 - 3, y: fy(c.max) - 3, w: bw + 6, h: fy(c.min) - fy(c.max) + 6 },
        aria: `${g.nombre}: mediana ${fmt(c.mediana, dec + 1)}${u}, de ${fmt(c.min, dec)} a ${fmt(c.max, dec)}, ${pl(c.n, 'pieza', 'piezas')}` + (debajo ? ', con piezas fuera de especificación' : '') });
    });
    const orden = G.map((g, i) => ({ n: g.nombre, m: C[i].mediana, ric: C[i].ric, fuera: (op.lie != null && C[i].min < op.lie) || (op.lse != null && C[i].max > op.lse) })).sort((a, b) => a.m - b.m), fuera = orden.filter((o) => o.fuera);
    let hall = k === 1 ? `La mitad central de «${orden[0].n}» va de ${fmt(C[0].q1, dec + 1)} a ${fmt(C[0].q3, dec + 1)}${u}.` : `La mediana va de ${fmt(orden[0].m, dec + 1)}${u} en «${orden[0].n}» a ${fmt(orden[k - 1].m, dec + 1)}${u} en «${orden[k - 1].n}».`;
    if (fuera.length) hall = hall.replace(/\.$/, '') + `, y ${listar(fuera.map((o) => o.n))} ${fuera.length === 1 ? 'tiene' : 'tienen'} piezas fuera de especificación.`;
    return { hallazgo: hall, resumen: { grupos: G.map((g, i) => ({ nombre: g.nombre, ...C[i] })) },
      tabla: { cols: ['Grupo', 'Piezas', 'Mínimo', 'Cuartil 1', 'Mediana', 'Cuartil 3', 'Máximo'], filas: G.map((g, i) => [g.nombre, C[i].n, fmt(C[i].min, dec), fmt(C[i].q1, dec + 1), fmt(C[i].mediana, dec + 1), fmt(C[i].q3, dec + 1), fmt(C[i].max, dec)]), como: 'La caja guarda la mitad central de las piezas y la raya es la mediana. Los bigotes llegan hasta la pieza más lejana que no se aparta más de 1.5 veces el alto de la caja.' } };
  }
};

/* ───────────────────────── 7. Efectos principales ───────────────────────── */
TIPOS.efectos = {
  alto: 220,
  normalizar: (d) => (d || []).map((f) => ({ factor: f.factor, bajo: { ...f.bajo }, alto: { ...f.alto } })),
  dibujar(ctx) {
    const { op, st, W, H, fondo, marcas } = ctx, F = st.d, k = F.length, u = op.unidad ? ' ' + op.unidad : '';
    if (!k) return ctx.vacio('Aún no hay datos.');
    const ys = F.flatMap((f) => [f.bajo.y, f.alto.y]), dec = op.decimales ?? Math.min(2, decDe(ys)), mg = op.media ?? E.media(ys), ey = ejeDe([...ys, mg], op, 4);
    const tm = fmt(mg, dec), x0 = anchoEje(ey), x1 = W - Math.max(medir('Media', 11.5, 600), medir(tm, 11.5, 600)) - 14, y0 = 36, y1 = H - 30, hueco = 8, pw = (x1 - x0 - hueco * (k - 1)) / k, fy = (v) => y1 - ((v - ey.min) / (ey.max - ey.min)) * (y1 - y0);
    ey.ticks.forEach((t) => { const y = Math.round(fy(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x0, x2: x1, y1: y, y2: y }), s('text', { class: 'g-tick', x: x0 - 8, y: y + 4, 'text-anchor': 'end', text: fmt(t, ey.dec) })); });
    fondo.appendChild(s('line', { class: 'g-eje', x1: x0, x2: x1, y1: y1 + 0.5, y2: y1 + 0.5 })); ctx.unidadY(op.ejeY || op.unidad);
    marcas.appendChild(ctx.an(s('line', { class: 'g-ref', x1: x0, x2: x1, y1: fy(mg), y2: fy(mg) }), 'aparece')); marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: x1 + 6, y: fy(mg) - 2, text: 'Media' }), 'aparece')); marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: x1 + 6, y: fy(mg) + 11, text: tm }), 'aparece'));
    const ef = F.map((f) => f.alto.y - f.bajo.y), orden = ef.map((e, i) => [Math.abs(e), i]).sort((a, b) => b[0] - a[0]), iM = orden[0][1], pesoF = (i) => (i === iM ? 700 : 600), pxF = F.every((f, i) => medir(f.factor, 12, pesoF(i)) <= pw + 4) ? 12 : 10.5;
    F.forEach((f, i) => {
      const px = x0 + i * (pw + hueco), xa = px + pw * 0.24, xb = px + pw * 0.76, ya = fy(f.bajo.y), yb = fy(f.alto.y), fuerte = i === iM, g = s('g', { class: fuerte ? 'g-fuerte' : 'g-debil' }), ret = i * 110;
      g.appendChild(s('rect', { class: 'g-toque', x: px, y: y0 - 22, width: pw, height: y1 - y0 + 46 }));
      if (i) fondo.appendChild(s('line', { class: 'g-rej', x1: px - hueco / 2, x2: px - hueco / 2, y1: y0 - 18, y2: y1 }));
      g.appendChild(s('text', { class: 'g-fac', x: px + pw / 2, y: y0 - 12, 'text-anchor': 'middle', style: pxF < 12 ? { fontSize: pxF + 'px' } : null, text: caber(f.factor, pw + 4, pxF, pesoF(i)) }));
      g.appendChild(ctx.an(s('path', { class: 'g-linea' + (fuerte ? ' fuerte' : ' neutro'), d: camino([[xa, ya], [xb, yb]]), pathLength: 1 }), 'traza-corta', { ret }));
      [[xa, ya], [xb, yb]].forEach((p, q) => g.appendChild(ctx.an(s('circle', { class: 'g-punto' + (fuerte ? '' : ' neutro'), cx: p[0], cy: p[1], r: fuerte ? 5 : 4 }), 'pop', { ret: ret + q * 200 })));
      [[xa, f.bajo.nivel], [xb, f.alto.nivel]].forEach(([x, t]) => g.appendChild(s('text', { class: 'g-tick', x, y: y1 + 16, 'text-anchor': 'middle', text: String(t ?? '') })));
      if (fuerte) g.appendChild(ctx.an(s('text', { class: 'g-dir', x: xb, y: yb + (yb < ya ? -10 : 18), 'text-anchor': 'middle', text: (ef[i] > 0 ? '+' : '') + fmt(ef[i], dec) }), 'aparece', { ret: ret + 420 }));
      marcas.appendChild(g);
      ctx.marca(g, { tip: { t: f.factor, filas: [[fmt(f.bajo.y, dec) + u, 'en ' + f.bajo.nivel], [fmt(f.alto.y, dec) + u, 'en ' + f.alto.nivel], [(ef[i] > 0 ? '+' : '') + fmt(ef[i], dec) + u, 'efecto']] }, ancla: { x: px + pw / 2, y: Math.min(ya, yb) - 8 }, caja: { x: px + 2, y: y0 - 4, w: pw - 4, h: y1 - y0 + 8 }, aria: `${f.factor}: ${fmt(f.bajo.y, dec)}${u} en ${f.bajo.nivel} y ${fmt(f.alto.y, dec)}${u} en ${f.alto.nivel}. Efecto ${fmt(ef[i], dec)}${u}` });
    });
    const f1 = F[iM], seg = orden[1] && orden[1][0] >= 0.7 * orden[0][0] ? F[orden[1][1]] : null;
    return { hallazgo: orden[0][0] === 0 ? 'Ningún factor mueve la respuesta.' : `«${f1.factor}» es el factor que más mueve la respuesta: ${fmt(Math.abs(ef[iM]), dec)}${u} entre su nivel bajo y su nivel alto` + (seg ? `, seguido de cerca por «${seg.factor}».` : '.'), resumen: { efectos: F.map((f, i) => ({ factor: f.factor, efecto: ef[i] })), media: mg },
      tabla: { cols: ['Factor', 'Nivel bajo', 'Respuesta', 'Nivel alto', 'Respuesta', 'Efecto'], filas: F.map((f, i) => [f.factor, f.bajo.nivel, fmt(f.bajo.y, dec), f.alto.nivel, fmt(f.alto.y, dec), fmt(ef[i], dec)]), como: 'El efecto de un factor es el promedio de las corridas en su nivel alto menos el promedio en su nivel bajo. Entre más inclinada la línea, más pesa el factor.' } };
  }
};

/* ───────────────────────── 8. Interacción ───────────────────────── */
TIPOS.interaccion = {
  alto: 230,
  normalizar: (d) => (d ? { ...d, lineas: (d.lineas || []).map((l) => ({ nombre: l.nombre, y: l.y.slice() })) } : { lineas: [], nivelesX: ['', ''] }),
  dibujar(ctx) {
    const { op, st, W, H, fondo, marcas } = ctx, D = st.d, L = D.lineas, u = op.unidad ? ' ' + op.unidad : '';
    if (!L.length) return ctx.vacio('Aún no hay datos.');
    const ys = L.flatMap((l) => l.y), dec = op.decimales ?? Math.min(2, decDe(ys)), ey = ejeDe(ys, op, 4), cl = ['', 's2', 'neutro'];
    const mr = Math.min(120, Math.max(...L.map((l) => anchoTxt(l.nombre))) + 22), x0 = anchoEje(ey), x1 = W - mr, y0 = 24, y1 = H - 44, xa = x0 + (x1 - x0) * 0.18, xb = x0 + (x1 - x0) * 0.82, fy = (v) => y1 - ((v - ey.min) / (ey.max - ey.min)) * (y1 - y0);
    ey.ticks.forEach((t) => { const y = Math.round(fy(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x0, x2: x1, y1: y, y2: y }), s('text', { class: 'g-tick', x: x0 - 8, y: y + 4, 'text-anchor': 'end', text: fmt(t, ey.dec) })); });
    fondo.appendChild(s('line', { class: 'g-eje', x1: x0, x2: x1, y1: y1 + 0.5, y2: y1 + 0.5 })); ctx.unidadY(op.ejeY || op.unidad);
    [[xa, D.nivelesX[0]], [xb, D.nivelesX[1]]].forEach(([x, t]) => fondo.appendChild(s('text', { class: 'g-tick', x, y: y1 + 16, 'text-anchor': 'middle', text: String(t) })));
    fondo.appendChild(s('text', { class: 'g-unid', x: (xa + xb) / 2, y: H - 8, 'text-anchor': 'middle', text: D.factorX || '' }));
    const et = L.map((l, i) => ({ y: fy(l.y[1]), t: l.nombre, i }));
    L.forEach((l, i) => {
      const ya = fy(l.y[0]), yb = fy(l.y[1]), c = cl[Math.min(i, 2)], ret = i * 260;
      marcas.appendChild(ctx.an(s('path', { class: 'g-linea ' + c, d: camino([[xa, ya], [xb, yb]]), pathLength: 1 }), 'traza-corta', { ret }));
      [[xa, ya, 0], [xb, yb, 1]].forEach(([x, y, q]) => { const m = ctx.an(forma(Math.min(i, 2), x, y, 5, 'g-punto ' + c), 'pop', { ret: ret + q * 240 }); marcas.appendChild(m);
        ctx.marca(m, { tip: { t: l.nombre, filas: [[fmt(l.y[q], dec) + u, (D.factorX ? D.factorX + ' ' : '') + D.nivelesX[q]]] }, ancla: { x, y: y - 7 }, caja: { x: x - 9, y: y - 9, w: 18, h: 18 }, aria: `${D.factorLineas ? D.factorLineas + ' ' : ''}${l.nombre}, ${D.factorX ? D.factorX + ' ' : ''}${D.nivelesX[q]}: ${fmt(l.y[q], dec)}${u}` }); });
    });
    const cerca = et.some((a, i) => et.some((b, j) => i < j && Math.abs(a.y - b.y) < 9));
    if (!cerca) separar(et, 13, y0 + 4, y1 - 2).forEach((e) => marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: xb + 10, y: e.yt + 4, text: e.t }), 'aparece', { ret: 500 })));
    let hall = 'Con una sola línea no se puede ver interacción.';
    if (L.length >= 2) {
      const [a, b] = L, d1 = a.y[0] - b.y[0], d2 = a.y[1] - b.y[1], p1 = a.y[1] - a.y[0], p2 = b.y[1] - b.y[0], esc = Math.max(Math.abs(p1), Math.abs(p2), (ey.max - ey.min) * 0.12), fx = minus(D.factorX || 'el primer factor'), fl = minus(D.factorLineas || 'el segundo');
      hall = d1 * d2 < 0 ? `Las líneas se cruzan: lo que hace ${fx} depende de ${fl}. No se puede fijar uno sin mirar el otro.` : Math.abs(p1 - p2) > 0.3 * esc ? `Las líneas no van paralelas: ${fx} pega distinto según ${fl}. Hay interacción.` : `Las líneas van casi paralelas: ${fx} y ${fl} no se estorban entre sí.`;
    }
    return { hallazgo: hall, leyenda: [{ titulo: (D.factorLineas || 'Líneas') + ':' }, ...L.map((l, i) => ({ nombre: l.nombre, tipo: 'linea', clase: cl[Math.min(i, 2)], forma: Math.min(i, 2) }))],
      tabla: { cols: [D.factorLineas || 'Línea', (D.factorX || 'X') + ' ' + D.nivelesX[0], (D.factorX || 'X') + ' ' + D.nivelesX[1], 'Cambio'], filas: L.map((l) => [l.nombre, fmt(l.y[0], dec), fmt(l.y[1], dec), fmt(l.y[1] - l.y[0], dec)]), como: 'Cada punto es el promedio de las corridas con esa combinación. Si el cambio es parecido en todas las líneas, no hay interacción.' } };
  }
};

/* ───────────────────────── 9. Cubo del DOE ───────────────────────── */
const V8 = []; for (let c = -1; c <= 1; c += 2) for (let b = -1; b <= 1; b += 2) for (let a = -1; a <= 1; a += 2) V8.push([a, b, c]);
const ARISTAS = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (V8[i].filter((v, q) => v !== V8[j][q]).length === 1) ARISTAS.push([i, j]);
TIPOS.cubo = {
  alto: 330, interactiva: true,
  normalizar(d) { d = d || {}; const esq = new Map(); (d.esquinas || []).forEach((e) => { if (e.y != null) esq.set(e.x.join(), e.y); }); return { factores: d.factores || ['A', 'B', 'C'], niveles: d.niveles || [['bajo', 'alto'], ['bajo', 'alto'], ['bajo', 'alto']], esq }; },
  agregar(st, p) { st.d.esq.set(p.x.join(), p.y); st.nuevo = p.x.join(); },
  reiniciar(st) { st.x.yaw = null; st.x.fase = 0; },
  extender(api, st) {
    /** Avisa cuando la mesa elige una esquina: fn({ x: [±1, ±1, ±1], y, niveles }). */
    api.alElegir = (fn) => { st.x.fnElegir = fn; return api; };
  },
  alVer(st) { if (st.x.cubo) st.x.cubo.revisar(); },
  destruir(st) { if (st.x.cubo) st.x.cubo.parar(); },
  dibujar(ctx) {
    const { op, st, W, H, marcas, capa, svg } = ctx, D = st.d, X = st.x, u = op.unidad ? ' ' + op.unidad : '';
    if (X.cubo) X.cubo.parar();
    if (X.yaw == null) { X.yaw = -0.6; X.pitch = 0.34; X.fase = 0; }
    const vals = V8.map((v) => (D.esq.has(v.join()) ? D.esq.get(v.join()) : null)), con = vals.filter((v) => v != null), dec = op.decimales ?? Math.min(2, decDe(con));
    const mn = con.length ? Math.min(...con) : 0, mx = con.length ? Math.max(...con) : 1, norm = (v) => (mx > mn ? (v - mn) / (mx - mn) : 0.5);
    const iMejor = con.length && op.mejor !== false ? vals.indexOf(op.mejor === 'min' ? mn : mx) : -1;
    const cDato = ctx.color('var(--m-dato)'), cSup = ctx.color('var(--g-sup)'), cClaro = mezcla(cSup, cDato, 0.32);
    const R = Math.min(W * 0.235, (H - 96) / 2.88), cx = W / 2, cy = 24 + 1.23 * R, IDX = Object.fromEntries(V8.map((v, i) => [v.join(), i]));
    const nivel = (q, v) => String(D.niveles[q][v > 0 ? 1 : 0]), describe = (v) => D.factores.map((f, q) => f + ' en ' + nivel(q, v[q])).join(', ');
    const proy = (v, yaw, pitch) => { const x1 = v[0] * Math.cos(yaw) + v[2] * Math.sin(yaw), z1 = -v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw), y2 = v[1] * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = v[1] * Math.sin(pitch) + z1 * Math.cos(pitch), kk = 7 / (7 - z2); return { x: cx + x1 * R * kk, y: cy - y2 * R * kk, z: z2, k: kk }; };
    const gA = s('g'), gE = s('g'), gT = s('g'); marcas.append(gA, gT, gE);
    const lineas = ARISTAS.map((a, i) => { const l = ctx.an(s('line', { class: 'g-arista', pathLength: 1 }), 'traza-corta', { i, paso: 40 }); gA.appendChild(l); return l; });
    /* Ejes: nombre del factor a media arista y sus dos niveles en las puntas */
    const EJ = [{ a: [-1, -1, 1], b: [1, -1, 1], q: 0 }, { a: [-1, -1, 1], b: [-1, 1, 1], q: 1 }, { a: [1, -1, -1], b: [1, -1, 1], q: 2 }].map((e) => ({ ...e, nom: gT.appendChild(s('text', { class: 'g-fac', 'text-anchor': 'middle', text: D.factores[e.q] })), n0: gT.appendChild(s('text', { class: 'g-tick', 'text-anchor': 'middle', text: nivel(e.q, e.a[e.q]) })), n1: gT.appendChild(s('text', { class: 'g-tick', 'text-anchor': 'middle', text: nivel(e.q, e.b[e.q]) })) }));
    const esferas = V8.map((v, i) => {
      const y = vals[i], g = s('g', { class: 'g-esfera' + (y == null ? ' hueca' : '') + (i === iMejor ? ' mejor' : '') }), nuevo = st.nuevo === v.join(), o = { nuevo, ret: 380 + i * 70 };
      const base = ctx.an(s('circle', { class: 'g-esf' }), 'pop', o), brillo = y == null ? null : ctx.an(s('circle', { class: 'g-esf-b' }), 'pop', o), sel = s('circle', { class: 'g-esf-sel' });
      if (y != null && i !== iMejor) base.style.fill = rgb(mezcla(cClaro, cDato, norm(y)));
      g.append(sel, base); if (brillo) g.appendChild(brillo); gE.appendChild(g);
      const b = h('button', { type: 'button', class: 'med-g-esq' + (y == null ? ' hueca' : '') + (i === iMejor ? ' mejor' : '') + (ctx.modo === 'todo' || (ctx.modo === 'nuevo' && nuevo) ? ' entra' : ''), 'aria-label': describe(v) + ': ' + (y == null ? 'sin correr' : fmt(y, dec) + u + (i === iMejor ? ', la mejor esquina' : '')) }, y == null ? null : h('span', { class: 'med-g-esq-v', text: fmt(y, dec) }));
      if (ctx.modo === 'todo') b.style.animationDelay = 520 + i * 70 + 'ms';
      const ver = () => ctx.tipEn({ t: y == null ? 'Sin correr' : fmt(y, dec) + u, filas: D.factores.map((f, q) => [nivel(q, v[q]), f]) }, { x: esferas[i].p.x, y: esferas[i].p.y - esferas[i].r - 2 });
      b.addEventListener('pointerenter', ver); b.addEventListener('focus', ver); b.addEventListener('pointerleave', ctx.tipFuera); b.addEventListener('blur', ctx.tipFuera);
      b.addEventListener('click', () => { X.sel = v.join(); cuadro(); if (X.fnElegir) X.fnElegir({ x: v.slice(), y, niveles: v.map((w, q) => nivel(q, w)) }); });
      capa.appendChild(b);
      return { g, base, brillo, sel, b, v, y, p: { x: 0, y: 0 }, r: 0 };
    });
    let ordenPrev = '';
    function cuadro() {
      const yaw = X.yaw + (op.girar === false ? 0 : 0.4 * Math.sin(X.fase || 0)), P = V8.map((v) => proy(v, yaw, X.pitch));
      ARISTAS.forEach(([i, j], q) => { poner(lineas[q], { x1: P[i].x.toFixed(1), y1: P[i].y.toFixed(1), x2: P[j].x.toFixed(1), y2: P[j].y.toFixed(1) }); lineas[q].style.opacity = (0.42 + 0.58 * clamp(((P[i].z + P[j].z) / 2 + 1.5) / 3, 0, 1)).toFixed(2); });
      const rad = V8.map((_, i) => (vals[i] == null ? 7 : 8.5 + 9 * norm(vals[i])) * P[i].k);
      EJ.forEach((e) => { const ia = IDX[e.a.join()], ib = IDX[e.b.join()], a = P[ia], b = P[ib], mx2 = (a.x + b.x) / 2, my2 = (a.y + b.y) / 2; let nx = mx2 - cx, ny = my2 - cy; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
        /* El nivel se aparta de la esfera y, si queda debajo, también de la cifra que cuelga de ella */
        const punta = (el, p, i) => { const d = rad[i] + 17, baja = ny > 0 && vals[i] != null ? 24 * ny : 0; poner(el, { x: (p.x + nx * d + (p.x - mx2) * 0.12).toFixed(1), y: (p.y + ny * d + 4 + baja).toFixed(1) }); };
        poner(e.nom, { x: (mx2 + nx * 30).toFixed(1), y: (my2 + ny * 30 + 4).toFixed(1) }); punta(e.n0, a, ia); punta(e.n1, b, ib); });
      const orden = esferas.map((_, i) => i).sort((a, b) => P[a].z - P[b].z), clave = orden.join('');
      if (clave !== ordenPrev) { orden.forEach((i) => gE.appendChild(esferas[i].g)); ordenPrev = clave; }
      esferas.forEach((e, i) => {
        const p = P[i], r = rad[i]; e.p = p; e.r = r;
        poner(e.base, { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: r.toFixed(1) }); if (e.brillo) poner(e.brillo, { cx: (p.x - r * 0.32).toFixed(1), cy: (p.y - r * 0.34).toFixed(1), r: (r * 0.3).toFixed(1) });
        poner(e.sel, { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: (r + 5).toFixed(1) }); e.sel.style.display = X.sel === e.v.join() ? '' : 'none';
        const d = Math.round(2 * r + 10); e.b.style.width = e.b.style.height = d + 'px'; e.b.style.transform = `translate(${(p.x - d / 2).toFixed(1)}px, ${(p.y - d / 2).toFixed(1)}px)`; e.b.style.zIndex = String(10 + orden.indexOf(i));
        e.b.classList.toggle('sel', X.sel === e.v.join());
      });
    }
    let previo = 0;
    const C = X.cubo = { raf: 0,
      revisar() { const debe = st.vivo && st.enVista && !quieto() && op.girar !== false && !X.arrastra; if (debe && !C.raf) { previo = 0; C.raf = requestAnimationFrame(C.tic); } else if (!debe && C.raf) { cancelAnimationFrame(C.raf); C.raf = 0; } },
      tic(t) { C.raf = 0; if (!svg.isConnected) return; if (previo && !(X.pausa > t)) X.fase = (X.fase || 0) + Math.min(64, t - previo) / 2600; previo = t; cuadro(); C.revisar(); },
      parar() { if (C.raf) cancelAnimationFrame(C.raf); C.raf = 0; } };
    cuadro(); C.revisar();
    /* Girar: arrastrando o con las flechas */
    const girar = (dy, dp) => { X.yaw += dy; X.pitch = clamp(X.pitch + dp, -0.25, 0.95); X.pausa = performance.now() + 3500; cuadro(); };
    svg.onpointerdown = (ev) => { X.arrastra = { x: ev.clientX, y: ev.clientY }; try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ } C.revisar(); };
    svg.onpointermove = (ev) => { if (!X.arrastra) return; girar((ev.clientX - X.arrastra.x) * 0.011, (ev.clientY - X.arrastra.y) * 0.007); X.arrastra = { x: ev.clientX, y: ev.clientY }; };
    svg.onpointerup = svg.onpointercancel = () => { if (X.arrastra) { X.arrastra = null; C.revisar(); } };
    svg.classList.add('g-gira');
    capa.onkeydown = (ev) => { const m = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[ev.key]; if (m) { ev.preventDefault(); girar(m[0], m[1]); } };
    const faltan = 8 - con.length; let hall = 'Aún no se corre ninguna esquina.';
    if (con.length) hall = (iMejor >= 0 ? `La mejor esquina da ${fmt(vals[iMejor], dec)}${u}: ${describe(V8[iMejor])}.` : `${pl(con.length, 'esquina corrida', 'esquinas corridas')}.`) + (faltan ? ` ${faltan === 1 ? 'Falta 1 esquina' : 'Faltan ' + faltan + ' esquinas'} por correr.` : '');
    return { hallazgo: hall, subtitulo: op.subtitulo || 'Arrastren o usen las flechas para girar. Cada esquina es una corrida.', resumen: { mejor: iMejor >= 0 ? { x: V8[iMejor], y: vals[iMejor] } : null, faltan },
      leyenda: [{ nombre: 'Más grande y más oscura: respuesta mayor', tipo: 'barra' }, ...(iMejor >= 0 ? [{ nombre: 'La mejor esquina', tipo: 'barra', color: 'var(--amarillo)' }] : [])],
      tabla: { cols: [...D.factores, 'Respuesta'], filas: V8.map((v, i) => [...v.map((w, q) => nivel(q, w)), vals[i] == null ? 'Sin correr' : fmt(vals[i], dec)]), como: 'Cada esquina es una combinación de los tres factores en su nivel bajo o alto. Si faltan esquinas, el experimento todavía no alcanza para separar los efectos.' } };
  }
};

/* ───────────────────────── 10. Mapa de calor ───────────────────────── */
TIPOS.calor = {
  alto: 250,
  normalizar: (d) => (d ? { filas: d.filas.slice(), columnas: d.columnas.slice(), valores: d.filas.map((_, i) => d.columnas.map((_, j) => (d.valores && d.valores[i] ? d.valores[i][j] ?? null : null))) } : { filas: [], columnas: [], valores: [] }),
  agregar(st, p) { const i = typeof p.fila === 'number' ? p.fila : st.d.filas.indexOf(p.fila), j = typeof p.columna === 'number' ? p.columna : st.d.columnas.indexOf(p.columna); if (i < 0 || j < 0) return; st.d.valores[i][j] = p.valor; st.nuevo = i + ',' + j; },
  navegar(st, i, key) { const c = st.d.columnas.length, n = st.marcas.length; if (!c) return null; if (key === 'ArrowDown') return i + c < n ? i + c : i; if (key === 'ArrowUp') return i - c >= 0 ? i - c : i; if (key === 'ArrowRight') return Math.min(n - 1, i + 1); if (key === 'ArrowLeft') return Math.max(0, i - 1); return null; },
  dibujar(ctx) {
    const { op, st, W, fondo, marcas } = ctx, D = st.d, nf = D.filas.length, nc = D.columnas.length, u = op.unidad ? ' ' + op.unidad : '';
    if (!nf || !nc) return ctx.vacio('Aún no hay datos.');
    const todos = D.valores.flat().filter((v) => v != null), dec = op.decimales ?? Math.min(1, decDe(todos)), um = op.umbral, menorMal = op.sentido !== 'mayor-es-mal';
    const nom = { mal: um != null ? (menorMal ? 'Debajo de ' : 'Arriba de ') + fmt(um, decDe([um])) + u : '', bien: um != null ? (menorMal ? 'Arriba de ' : 'Debajo de ') + fmt(um, decDe([um])) + u : '', ...(op.nombres || {}) };
    const cMal = ctx.color('var(--rojo)'), cBien = ctx.color('var(--m-dato)'), cNeu = ctx.color('var(--g-neutro)');
    const esMalo = (v) => um != null && (menorMal ? v < um : v > um), mn = todos.length ? Math.min(...todos) : 0, mx = todos.length ? Math.max(...todos) : 1;
    const dMal = um != null ? Math.max(1e-9, ...todos.filter(esMalo).map((v) => Math.abs(v - um))) : 1, dBien = um != null ? Math.max(1e-9, ...todos.filter((v) => !esMalo(v)).map((v) => Math.abs(v - um))) : 1;
    const tono = (v) => (um == null ? mezcla(cNeu, cBien, 0.12 + 0.88 * (mx > mn ? (v - mn) / (mx - mn) : 0.5)) : v === um ? cNeu : esMalo(v) ? mezcla(cNeu, cMal, 0.3 + 0.7 * Math.abs(v - um) / dMal) : mezcla(cNeu, cBien, 0.16 + 0.6 * Math.abs(v - um) / dBien));
    const ml = Math.max(...D.filas.map((f) => anchoTxt(f, 1.02))) + 12, x0 = ml, x1 = W - 2, y0 = 22, cw = (x1 - x0) / nc, chh = clamp(Math.floor((op.alto - y0 - 4) / nf), 26, 42), H = y0 + nf * chh + 4;
    D.columnas.forEach((c, j) => fondo.appendChild(s('text', { class: 'g-tick g-cat', x: x0 + cw * (j + 0.5), y: 13, 'text-anchor': 'middle', text: c })));
    D.filas.forEach((f, i) => fondo.appendChild(s('text', { class: 'g-tick g-cat', x: x0 - 8, y: y0 + chh * (i + 0.5) + 4, 'text-anchor': 'end', text: f })));
    let nMal = 0, peor = null; const malCol = D.columnas.map(() => 0), conCol = D.columnas.map(() => 0);
    D.valores.forEach((fila, i) => fila.forEach((v, j) => {
      const x = x0 + cw * j + 1, y = y0 + chh * i + 1, w = cw - 2, hh = chh - 2, g = s('g'), nuevo = st.nuevo === i + ',' + j, o = { nuevo, ret: (i + j) * 34 };
      if (v == null) g.appendChild(s('rect', { class: 'g-celda hueca', x: x + 0.5, y: y + 0.5, width: w - 1, height: hh - 1, rx: 3 }));
      else {
        const c = tono(v), malo = esMalo(v), cls = tintaSobre(c), tx = fmt(v, dec), tw = anchoTxt(tx, 1.05); conCol[j]++;
        if (malo) { nMal++; malCol[j]++; if (!peor || Math.abs(v - um) > Math.abs(peor.v - um)) peor = { v, i, j }; }
        g.appendChild(ctx.an(poner(s('rect', { class: 'g-celda', x, y, width: w, height: hh, rx: 3 }), { style: 'fill:' + rgb(c) }), 'celda', o));
        const conFlecha = malo && w > tw + 16, tx0 = x + w / 2 + (conFlecha ? 5 : 0);
        g.appendChild(ctx.an(s('text', { class: 'g-celda-t ' + cls, x: tx0, y: y + hh / 2 + 4.5, 'text-anchor': 'middle', text: tx }), 'aparece', { nuevo, ret: o.ret + 120 }));
        if (conFlecha) { const fx2 = tx0 - tw / 2 - 8, fy2 = y + hh / 2; g.appendChild(s('path', { class: 'g-celda-f ' + cls, d: menorMal ? `M${fx2 - 4},${fy2 - 3}h8l-4,6.5z` : `M${fx2 - 4},${fy2 + 3}h8l-4,-6.5z` })); }
      }
      marcas.appendChild(g);
      ctx.marca(g, { tip: { t: D.filas[i] + ', ' + D.columnas[j], filas: [[v == null ? 'Sin dato' : fmt(v, dec) + u, v != null && esMalo(v) ? minus(nom.mal) : '']] }, ancla: { x: x + w / 2, y }, caja: { x, y, w, h: hh }, aria: `${D.filas[i]}, ${D.columnas[j]}: ${v == null ? 'sin dato' : fmt(v, dec) + u}${v != null && esMalo(v) ? ', ' + minus(nom.mal) : ''}` });
    }));
    let hall = `${pl(todos.length, 'lectura', 'lecturas')}, de ${fmt(mn, dec)} a ${fmt(mx, dec)}${u}.`;
    if (um != null && todos.length) {
      const cols = D.columnas.filter((_, j) => conCol[j] >= 2 && malCol[j] / conCol[j] >= 0.6);
      hall = !nMal ? `Las ${todos.length} lecturas quedan del lado bueno de ${fmt(um, decDe([um]))}${u}.` : `${nMal} de ${pl(todos.length, 'lectura queda', 'lecturas quedan')} ${menorMal ? 'debajo' : 'arriba'} de ${fmt(um, decDe([um]))}${u}` + (cols.length && cols.length <= 3 ? `, casi todas en ${listar(cols)}.` : `. La más lejana: ${D.filas[peor.i]} en ${D.columnas[peor.j]}, con ${fmt(peor.v, dec)}${u}.`);
    }
    return { alto: H, hallazgo: hall, resumen: { malas: nMal, lecturas: todos.length, peor },
      leyenda: um != null ? [{ nombre: nom.mal, tipo: 'barra', color: rgb(mezcla(cNeu, cMal, 0.85)) }, { nombre: nom.bien, tipo: 'barra', color: rgb(mezcla(cNeu, cBien, 0.6)) }] : [{ nombre: 'Más oscuro: valor mayor', tipo: 'barra' }],
      tabla: { cols: ['', ...D.columnas], filas: D.filas.map((f, i) => [f, ...D.valores[i].map((v) => (v == null ? 'Sin dato' : fmt(v, dec)))]), como: um != null ? 'El color mide qué tan lejos queda cada lectura del umbral: rojo del lado que no pasa, azul del lado bueno, gris justo en el umbral.' : '' } };
  }
};

/* ───────────────────────── 11. Medidor de aguja ───────────────────────── */
TIPOS.aguja = {
  alto: 200,
  normalizar: (d, op, st) => { st.x.previo = st.x.valor; st.x.valor = typeof d === 'number' ? d : (d && d.valor != null ? d.valor : null); return st.x.valor; },
  agregar(st, p) { st.x.previo = st.x.valor; st.x.valor = st.d = typeof p === 'number' ? p : p.valor; },
  dibujar(ctx) {
    const { op, st, W, H, fondo, marcas } = ctx, v = st.d, mn = op.min ?? 0, mx = op.max ?? 100, dec = op.decimales ?? (mx - mn <= 5 ? 2 : mx - mn <= 50 ? 1 : 0), u = op.unidad ? ' ' + op.unidad : '';
    const zonas = (op.zonas && op.zonas.length ? op.zonas : [{ hasta: mx, nivel: 'ok' }]).slice().sort((a, b) => a.hasta - b.hasta);
    const cx = W / 2, cy = H - 70, r = Math.max(40, Math.min(W / 2 - 40, cy - 20)), fr = (x) => clamp((x - mn) / (mx - mn), 0, 1), pt = (f, rr) => [cx - rr * Math.cos(Math.PI * f), cy - rr * Math.sin(Math.PI * f)];
    const zv = v == null ? null : zonas.find((z) => v <= z.hasta) || zonas[zonas.length - 1]; let desde = mn;
    const pal = { mal: 'no pasa', alerta: 'atención', ok: 'bien' }, etq = [{ v: mn }];
    zonas.forEach((z, i) => { const a = fr(desde) + (i ? 0.007 : 0), b = fr(Math.min(z.hasta, mx)) - (i < zonas.length - 1 ? 0.007 : 0), p0 = pt(a, r), p1 = pt(b, r);
      if (b > a) fondo.appendChild(s('path', { class: 'g-zona-a ' + z.nivel + (zv === z ? ' activa' : ''), d: `M${p0[0].toFixed(1)},${p0[1].toFixed(1)}A${r},${r} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)}` }));
      desde = z.hasta; if (z.hasta < mx) etq.push({ v: z.hasta }); });
    etq.push({ v: mx });
    etq.forEach((e) => { const f = fr(e.v), p = pt(f, r + 16); fondo.appendChild(s('text', { class: 'g-tick', x: p[0], y: p[1] + 4, 'text-anchor': f < 0.1 ? 'end' : f > 0.9 ? 'start' : 'middle', text: fmt(e.v, decDe([e.v])) })); });
    const f1 = v == null ? 0 : fr(v), f0 = ctx.modo === 'nuevo' && st.x.previo != null ? fr(st.x.previo) : 0, ang = (f) => -180 * (1 - f);
    const aguja = s('g', { class: 'g-aguja' }, s('path', { d: `M-9,0L0,-3.6L${r - 16},0L0,3.6Z` }));
    marcas.appendChild(s('g', { transform: `translate(${cx} ${cy})` }, [aguja, s('circle', { class: 'g-eje-a', r: 7 }), s('circle', { class: 'g-eje-b', r: 2.5 })]));
    if (ctx.modo) { aguja.style.transform = `rotate(${ang(f0)}deg)`; requestAnimationFrame(() => requestAnimationFrame(() => { aguja.classList.add('g-mueve'); aguja.style.transform = `rotate(${ang(f1)}deg)`; })); } else aguja.style.transform = `rotate(${ang(f1)}deg)`;
    if (op.etiqueta) marcas.appendChild(s('text', { class: 'g-unid', x: cx, y: cy + 24, 'text-anchor': 'middle', text: op.etiqueta }));
    const num = s('text', { class: 'g-cifra', x: cx, y: cy + 52, 'text-anchor': 'middle' }); marcas.appendChild(num);
    if (v == null) num.textContent = 'sin dato'; else ctx.contar(num, ctx.modo === 'nuevo' && st.x.previo != null ? st.x.previo : mn, v, dec, u);
    if (zv) { const t = zv.nombre || pal[zv.nivel] || '', w = anchoTxt(t, 1.05), x = cx - w / 2 + 8, y = cy + 66; marcas.appendChild(ctx.an(s('g', { class: 'g-estado ' + zv.nivel }, [forma(zv.nivel === 'ok' ? 0 : zv.nivel === 'alerta' ? 2 : 1, x - 10, y - 4, 4.2, 'g-estado-f'), s('text', { class: 'g-estado-t', x, y, text: t })]), 'aparece', { nuevo: true, ret: 700, retNuevo: 500 })); }
    const txt = { mal: 'queda en la zona que no pasa', alerta: 'queda en la zona de atención', ok: 'queda en la zona buena' };
    return { hallazgo: v == null ? 'Aún no hay valor.' : `${op.etiqueta || 'El valor'} es ${fmt(v, dec)}${u}: ${zv.texto || txt[zv.nivel] || ''}.`, resumen: { valor: v, zona: zv },
      tabla: { cols: ['Zona', 'Desde', 'Hasta', 'Aquí está'], filas: zonas.map((z, i) => [z.nombre || pal[z.nivel] || z.nivel, fmt(i ? zonas[i - 1].hasta : mn, decDe([i ? zonas[i - 1].hasta : mn])), fmt(Math.min(z.hasta, mx), decDe([Math.min(z.hasta, mx)])), zv === z ? fmt(v, dec) + u : '']), como: '' } };
  }
};

/* ───────────────────────── 12. Componentes de variación ───────────────────────── */
/** Arma los datos de la gráfica «componentes» con el resultado de rrCruzado(). */
export function componentesDeRR(rr) {
  const f = (clave, nombre) => ({ clave, nombre, pctContribucion: rr.pctContribucion[clave], pctEstudio: rr.pctEstudio[clave] });
  return [f('rr', 'R&R total'), f('repetibilidad', 'Repetibilidad'), f('reproducibilidad', 'Reproducibilidad'), f('pieza', 'Pieza a pieza')];
}
TIPOS.componentes = {
  alto: 220,
  normalizar: (d) => (d || []).map((c) => ({ ...c })),
  dibujar(ctx) {
    const { op, st, W, fondo, marcas } = ctx, C = st.d, k = C.length;
    if (!k) return ctx.vacio('Aún no hay estudio.');
    const refs = op.referencias || [10, 30], ml = Math.max(...C.map((c) => anchoTxt(c.nombre, 1.02))) + 14, x0 = ml, x1 = W - 52, y0 = 30, fila = 40, H = y0 + k * fila + 26, y1 = H - 26, tope = Math.max(100, ...C.flatMap((c) => [c.pctContribucion, c.pctEstudio])), fx = (v) => x0 + (v / tope) * (x1 - x0);
    [0, 20, 40, 60, 80, 100].forEach((t) => { const x = Math.round(fx(t)) + 0.5; fondo.append(s('line', { class: 'g-rej', x1: x, x2: x, y1: y0, y2: y1 }), s('text', { class: 'g-tick', x, y: y1 + 16, 'text-anchor': 'middle', text: t + ' %' })); });
    fondo.appendChild(s('line', { class: 'g-eje', x1: x0 + 0.5, x2: x0 + 0.5, y1: y0, y2: y1 }));
    refs.forEach((r) => { marcas.appendChild(ctx.an(s('line', { class: 'g-ref', x1: fx(r), x2: fx(r), y1: y0 - 6, y2: y1 }), 'aparece')); marcas.appendChild(ctx.an(s('text', { class: 'g-ref-t', x: fx(r), y: y0 - 10, 'text-anchor': 'middle', text: r + ' %' }), 'aparece')); });
    C.forEach((c, i) => {
      const y = y0 + i * fila + 8, g = s('g');
      g.appendChild(s('rect', { class: 'g-toque', x: 0, y: y - 8, width: W, height: fila }));
      g.appendChild(s('text', { class: 'g-tick g-cat' + (i === 0 ? ' g-fuerte-t' : ''), x: x0 - 8, y: y + 15, 'text-anchor': 'end', text: c.nombre }));
      [[c.pctContribucion, '', 0], [c.pctEstudio, ' s2', 13]].forEach(([v, cl, dy], q) => {
        g.appendChild(ctx.an(s('path', { class: 'g-barra' + cl, d: barraH(x0 + 1, y + dy, Math.max(1.5, fx(v) - x0 - 1), 11, 3) }), 'crece-x', { ret: i * 90 + q * 60 }));
        g.appendChild(ctx.an(s('text', { class: 'g-dir g-chico', x: fx(v) + 6, y: y + dy + 9.5, text: fmt(v, 1) + ' %' }), 'aparece', { ret: 320 + i * 90 + q * 60 }));
      });
      marcas.appendChild(g);
      ctx.marca(g, { tip: { t: c.nombre, filas: [[fmt(c.pctEstudio, 1) + ' %', 'de la variación del estudio'], [fmt(c.pctContribucion, 1) + ' %', 'de contribución']] }, ancla: { x: fx(Math.max(c.pctContribucion, c.pctEstudio)) / 2 + x0 / 2, y }, caja: { x: x0 - 2, y: y - 4, w: x1 - x0 + 4, h: 32 }, aria: `${c.nombre}: ${fmt(c.pctEstudio, 1)} % de la variación del estudio y ${fmt(c.pctContribucion, 1)} % de contribución` });
    });
    const rr = C.find((c) => c.clave === 'rr') || C[0], pe = rr.pctEstudio, nivel = E.veredictoRR(pe, op.ndc ?? (pe <= 10 ? 5 : pe <= 30 ? 2 : 1)).nivel;
    const fr = { ok: 'casi no estorba, lo que ven es la pieza', alerta: 'mete ruido y sirve con reservas', mal: 'mete tanto ruido que no distingue una pieza de otra' }[nivel];
    return { alto: H, hallazgo: `El sistema de medición pone ${fmt(pe, 1)} % de la variación del estudio: ${fr}.`, resumen: { pctEstudio: pe, nivel },
      leyenda: [{ nombre: 'Contribución (de la varianza)', tipo: 'barra' }, { nombre: 'Variación del estudio (de la desviación)', tipo: 'barra', clase: 's2' }],
      tabla: { cols: ['Fuente', '% de contribución', '% de variación del estudio'], filas: C.map((c) => [c.nombre, fmt(c.pctContribucion, 2), fmt(c.pctEstudio, 2)]), como: 'La contribución reparte la varianza total y suma 100 %. La variación del estudio compara desviaciones, por eso no suma 100 %. Criterio usual para el R&R en variación del estudio: hasta 10 % es bueno, de 10 a 30 % sirve con reservas y más de 30 % no sirve.' + (op.ndc != null ? ' Categorías distintas que el sistema distingue: ' + op.ndc + ' (se piden 5 o más).' : '') } };
  }
};

/** Nombres de los tipos disponibles. */
export const TIPOS_DE_GRAFICA = Object.keys(TIPOS);
