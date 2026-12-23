/* Caso Green: los dos instrumentos que no trae el kit de medición, dibujados con su mismo lenguaje.
   - Máquina de coordenadas de puente (CMM) del laboratorio de metrología.
   - Medidor de amperaje de gancho (pinza). Con qué se midió de verdad está pendiente en el guion: se dice en pantalla.
   Ninguno inventa lecturas: reciben el valor de privado/ o muestran «sin dato». Cada lectura va a DM_REG.medicion. */
import { h } from '../kit/hud.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, a = {}, ...hijos) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...hijos); return e; };
const registrar = m => { try { window.DM_REG?.medicion(m); } catch (e) { /* nada */ } };
const espera = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));

/* Medidor de amperaje de gancho. medir({ nombre, valor }) con valor en amperes o null si no hay dato. */
export function crearAmperimetro({ nombre = 'Medidor de amperaje', nota = '', tema = 'vidrio' } = {}) {
  const num = h('b', { class: 'cifra', text: '0.0' }), lcd = h('div', { class: 'gr-lcd' }, num, h('small', { text: 'A' }));
  const svg = s('svg', { viewBox: '0 0 160 92', role: 'img', 'aria-label': 'Pinza de amperaje cerrada sobre el cable de la resistencia' },
    s('line', { x1: 0, y1: 30, x2: 160, y2: 30, stroke: '#d6cfbf', 'stroke-width': 7, 'stroke-linecap': 'round' }),
    s('rect', { x: 46, y: 44, width: 28, height: 44, rx: 5, fill: '#D42A2F' }), s('rect', { x: 51, y: 58, width: 18, height: 12, rx: 2, fill: '#14191F' }),
    s('path', { d: 'M48 46 C40 20 50 12 60 12', fill: 'none', stroke: '#F3C318', 'stroke-width': 7, 'stroke-linecap': 'round' }),
    s('path', { class: 'gr-pinza', d: 'M72 46 C80 20 70 12 60 12', fill: 'none', stroke: '#F3C318', 'stroke-width': 7, 'stroke-linecap': 'round' }));
  const pie = h('p', { text: nota });
  const el = h('div', { class: 'gr-instr', data: { tema } }, h('h4', { text: nombre }), svg, lcd, pie);
  const ins = { el, historial: [],
    async medir({ nombre: obj = '', valor = null, quien = '' } = {}) {
      el.dataset.activo = ''; await espera(260); delete el.dataset.activo; await espera(240);
      if (valor == null) { lcd.dataset.t = 'pend'; num.textContent = 'sin dato'; }
      else { delete lcd.dataset.t; num.textContent = Number(valor).toFixed(1); registrar({ instrumento: nombre, objetivo: obj, valor, unidad: 'A', quien }); }
      const lec = { valor, unidad: 'A', objetivo: obj }; ins.historial.push(lec); return lec;
    } };
  return ins;
}

/* Máquina de coordenadas de puente. puntos: [{ nombre, valor | null }] ; medir() recorre el palpador punto por punto. */
export function crearCMM({ nombre = 'Máquina de coordenadas', tema = 'papel', unidad = 'mm' } = {}) {
  const num = h('b', { class: 'cifra', text: '0.000' }), lcd = h('div', { class: 'gr-lcd' }, num, h('small', { text: unidad }));
  const palpa = s('g', { class: 'gr-palpa' }, s('rect', { x: -5, y: 14, width: 10, height: 40, fill: '#8a8f96' }), s('line', { x1: 0, y1: 54, x2: 0, y2: 68, stroke: '#14191F', 'stroke-width': 2 }), s('circle', { cx: 0, cy: 70, r: 3.4, fill: '#D42A2F' }));
  const pieza = s('rect', { x: 30, y: 74, width: 100, height: 8, rx: 2, fill: '#c9b37e' });
  const svg = s('svg', { viewBox: '0 0 160 100', role: 'img', 'aria-label': 'Máquina de coordenadas: puente, palpador y la pieza sobre la mesa de granito' },
    s('rect', { x: 8, y: 82, width: 144, height: 12, rx: 2, fill: '#3E4652' }), s('rect', { x: 14, y: 14, width: 9, height: 68, fill: '#59616D' }), s('rect', { x: 137, y: 14, width: 9, height: 68, fill: '#59616D' }),
    s('rect', { x: 10, y: 8, width: 140, height: 10, rx: 2, fill: '#E4E8EC', stroke: '#59616D' }), pieza, palpa);
  palpa.style.transform = 'translate(80px, -8px)';
  const pie = h('p', { text: 'El palpador toca la pieza punto por punto.' });
  const el = h('div', { class: 'gr-instr', data: { tema } }, h('h4', { text: nombre }), svg, lcd, pie);
  const ins = { el, historial: [],
    /* toca un punto: u de 0 a 1 a lo largo de la pieza */
    async tocar({ nombre: obj = '', valor = null, u = .5, quien = '', decimales = 3 } = {}) {
      palpa.style.transform = `translate(${34 + u * 92}px, -8px)`; await espera(420);
      palpa.style.transform = `translate(${34 + u * 92}px, 1px)`; await espera(360);
      if (valor == null) { lcd.dataset.t = 'pend'; num.textContent = 'sin dato'; }
      else { delete lcd.dataset.t; num.textContent = Number(valor).toFixed(decimales); registrar({ instrumento: nombre, objetivo: obj, valor, unidad, quien }); }
      palpa.style.transform = `translate(${34 + u * 92}px, -8px)`;
      const lec = { valor, unidad, objetivo: obj }; ins.historial.push(lec); return lec;
    },
    nota(t) { pie.textContent = t; } };
  return ins;
}
