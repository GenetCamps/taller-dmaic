/* Caso Black: dibujos acotados de lo que se toca dentro del molde. Al estilo de un plano sencillo: vistas, cotas, datums y
   marcos de control geométrico. La cota trae su letra; el valor aparece solo si está en privado/black_planos.json.
   Aquí hay formas a mano alzada de la geometría, sin escala y sin ninguna cifra del caso. */
import { h, boton } from '../kit/hud.js';
import { chip } from './historia.js';

const NS = 'http://www.w3.org/2000/svg';
export const svg = (n, a = {}, ...hijos) => { const e = document.createElementNS(NS, n); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...hijos.flat().filter(x => x != null)); return e; };
const txt = (x, y, t, a = {}) => { const e = svg('text', { x, y, ...a }); e.textContent = t; return e; };

/* ───────────── el corte del molde cerrado, con sus piezas en grupos que se mueven ───────────── */
export const NOMBRES = { tapa: 'Tapa', lainas: 'Lainas', platina: 'Platina', lamina: 'Lámina', espuma: 'Espuma', liner: 'Liner', gasket: 'Gasket', regleta: 'Regleta', cercha: 'Cercha', anchos: 'Micarta y brazo', block: 'Block', botador: 'Botador', panza: 'Panza', gonogo: 'Go no go' };
/* quién toca a quién con el molde cerrado: sale del corte del molde y de cómo lo contó el dueño */
export const TOCA = { tapa: ['lainas', 'botador'], lainas: ['tapa', 'platina'], platina: ['lainas', 'lamina'], lamina: ['platina', 'espuma', 'gasket', 'anchos'], espuma: ['lamina', 'liner', 'gasket'], liner: ['espuma', 'gasket', 'panza', 'gonogo'], gasket: ['lamina', 'liner', 'regleta', 'cercha', 'espuma'], regleta: ['gasket'], cercha: ['gasket'], anchos: ['lamina', 'block'], block: ['anchos', 'botador'], botador: ['tapa', 'block'], panza: ['liner'], gonogo: ['liner'] };
const HACE = { tapa: 'Baja con el tambor y empuja todo lo demás.', lainas: 'Se ponen o se quitan para subir o bajar la platina.', platina: 'Aprieta la lámina desde arriba.', lamina: 'La cara de la puerta. El gasket se pega a su canto doblado.', espuma: 'Crece y empuja hacia todos lados hasta que el molde la detiene.', liner: 'La pieza blanca de adentro. En su dique se sienta el gasket y su orilla es la ceja.', gasket: 'Queda entre la ceja y la regleta. La cercha lo detiene de lado.', regleta: 'Es el asiento del gasket: le da altura.', cercha: 'Entra o sale para detener el gasket de costado.', anchos: 'La pared que se cierra contra el costado de la puerta.', block: 'La columna que guía el cierre.', botador: 'La tapa lo oprime y el brazo se cierra.', panza: 'El fondo del molde. Se sube o se baja.', gonogo: 'La cavidad del dique. Se abre o se cierra.' };

export function corteMolde(modelo) {
  const s = svg('svg', { viewBox: '0 0 760 452', class: 'pl-corte', role: 'img', 'aria-label': 'Corte del molde cerrado con la puerta adentro' });
  s.append(svg('defs', {}, svg('pattern', { id: 'pl-raya', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('line', { x1: 0, y1: 0, x2: 0, y2: 7, class: 'pl-raya' }))));
  const G = {}, g = (id, ...hh) => { const e = svg('g', { 'data-p': id, class: 'pl-pz' }, ...hh); G[id] = e; s.append(e); return e; }, r = (x, y, w, hh, a) => svg('rect', { x, y, width: w, height: hh, ...a });
  g('block', r(640, 116, 78, 314)); g('panza', svg('path', { d: 'M40 294H372L386 430H40Z' })); g('gonogo', r(446, 300, 17, 130)); s.append(r(470, 280, 92, 150, { class: 'pl-cuerpo' }), r(30, 430, 700, 12, { class: 'pl-cuerpo' }));
  g('espuma', svg('path')); g('regleta', r(474, 240, 78, 22)); const lr = r(474, 262, 78, 18, { class: 'pl-laina' }); s.insertBefore(lr, G.regleta);
  g('liner', svg('path', { class: 'pl-hilo' })); g('gasket', svg('path', { d: 'M480 190H545V212Q545 238 513 238Q480 238 480 212ZM492 199V212Q494 227 513 227Q532 227 533 212V199Z', 'fill-rule': 'evenodd' }));
  g('cercha', r(549, 205, 74, 17), ...[572, 592].map(x => r(x, 210, 12, 7, { class: 'pl-hueco' }))); g('anchos', r(552, 116, 14, 84), r(566, 112, 32, 92, { class: 'pl-brazo' }), r(598, 148, 52, 16, { class: 'pl-brazo' }));
  g('lamina', svg('path', { d: 'M40 106H547V164H519', class: 'pl-hilo' })); g('platina', r(92, 74, 426, 28)); g('lainas', ...[0, 1, 2, 3].map(i => r(130, 58 + i * 4, 350, 3))); g('botador', r(668, 62, 22, 54), r(660, 58, 38, 9)); g('tapa', r(30, 34, 700, 24));
  for (const id in G) { const t = svg('title'); t.textContent = NOMBRES[id]; G[id].append(t); }
  const ix = id => modelo.idFactor(id), F = modelo.F, d = (v, id) => v[ix(id)] - (F[ix(id)].bajo + F[ix(id)].alto) / 2, ESC = { platina: 5, regleta: 7, cercha: 9, panza: 7, gonogo: 6, anchos: 4 };
  const mueve = (e, x, y) => e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); const pos = {};
  function poner(v) {
    const pl = d(v, 'platina') * ESC.platina, re = d(v, 'regleta') * ESC.regleta, ce = d(v, 'cercha') * ESC.cercha, pa = d(v, 'panza') * ESC.panza, go = d(v, 'gonogo') * ESC.gonogo, an = d(v, 'anchos') * ESC.anchos / 2;
    mueve(G.platina, 0, pl); mueve(G.lamina, 0, pl); mueve(G.regleta, 0, -re); mueve(G.gasket, 0, -re); mueve(G.cercha, -ce, -re); mueve(G.panza, 0, -pa); mueve(G.gonogo, go, 0); mueve(G.anchos, an, 0);
    G.lainas.querySelectorAll('rect').forEach((q, i) => q.setAttribute('y', 58 + i * (16 + pl) / 4)); lr.setAttribute('y', 262 - re); lr.setAttribute('height', Math.max(2, 18 + re));
    const yc = 291 - pa, yf = 360 - pa * .4, xg = 443 + go, ya = 187 - re, yl = 108 + pl;
    G.liner.querySelector('path').setAttribute('d', `M40 ${yc}H384V${yf}H${xg}V${ya}H536`); G.espuma.querySelector('path').setAttribute('d', `M40 ${yl}H544V${ya - 3}H${xg - 3}V${yf - 3}H387V${yc - 3}H40Z`);
    Object.assign(pos, { pl, re, ce, pa, go, an, yc, yf, xg, ya });
  }
  poner(F.map(f => (f.bajo + f.alto) / 2));
  return { el: s, G, pos, poner, marcar(id, vecinos = true) { for (const k in G) G[k].dataset.on = !id ? '' : k === id ? 'si' : vecinos && TOCA[id]?.includes(k) ? 'toca' : 'no'; } };
}

/* ───────────── cotas ───────────── */
function taller(s, D, elegir) {
  const F = 6, T = {};
  const punta = (x, y, a) => svg('path', { d: `M${x} ${y}l${(-10 * Math.cos(a - .32)).toFixed(1)} ${(-10 * Math.sin(a - .32)).toFixed(1)}L${(x - 10 * Math.cos(a + .32)).toFixed(1)} ${(y - 10 * Math.sin(a + .32)).toFixed(1)}Z`, class: 'pl-punta' });
  const valor = id => { const c = D[id] || {}; return c.valor != null ? c.valor : c.letra || '?'; };
  const grupo = (id, ...hh) => { const g = svg('g', { class: 'pl-cota', 'data-c': id, tabindex: 0, role: 'button', 'aria-label': 'Cota ' + (D[id]?.nombre || id) }, ...hh); if (D[id]?.valor == null) g.dataset.falta = ''; const al = () => elegir(id); g.addEventListener('click', al); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); al(); } }); s.append(g); T[id] = g; return g; };
  const rotulo = (x, y, t) => { const w = String(t).length * 8.2 + 14; return [svg('rect', { x: x - w / 2, y: y - 12, width: w, height: 23, class: 'pl-caja' }), txt(x, y + 5, t, { 'text-anchor': 'middle' })]; };
  return { T,
    hz(id, x1, x2, y0, y) { const s2 = y < y0 ? -F : F; return grupo(id, svg('path', { d: `M${x1} ${y0 + s2}V${y + s2}M${x2} ${y0 + s2}V${y + s2}`, class: 'pl-ext' }), svg('path', { d: `M${x1} ${y}H${x2}`, class: 'pl-lin' }), ...(Math.abs(x2 - x1) > 34 ? [punta(x1, y, Math.PI), punta(x2, y, 0), ...rotulo((x1 + x2) / 2, y, valor(id))] : [svg('path', { d: `M${x1 - 22} ${y}H${x1}M${x2} ${y}H${x2 + 26}`, class: 'pl-lin' }), punta(x1, y, 0), punta(x2, y, Math.PI), ...rotulo(x2 + 34 + String(valor(id)).length * 4, y, valor(id))])); },
    vt(id, y1, y2, x0, x) { const s2 = x < x0 ? -F : F; return grupo(id, svg('path', { d: `M${x0 + s2} ${y1}H${x + s2}M${x0 + s2} ${y2}H${x + s2}`, class: 'pl-ext' }), svg('path', { d: `M${x} ${y1}V${y2}`, class: 'pl-lin' }), ...(Math.abs(y2 - y1) > 44 ? [punta(x, y1, -Math.PI / 2), punta(x, y2, Math.PI / 2), ...rotulo(x, (y1 + y2) / 2, valor(id))] : [svg('path', { d: `M${x} ${y1 - 20}V${y1}M${x} ${y2}V${y2 + 24}`, class: 'pl-lin' }), punta(x, y1, Math.PI / 2), punta(x, y2, -Math.PI / 2), ...rotulo(x, y2 + 34, valor(id))])); },
    ang(id, x, y, r, a0, a1, tx, ty) { const p = a => [x + r * Math.cos(a), y - r * Math.sin(a)], [x0, y0] = p(a0), [x1, y1] = p(a1); return grupo(id, svg('path', { d: `M${x} ${y}L${x + (r + 16) * Math.cos(a0)} ${y - (r + 16) * Math.sin(a0)}M${x} ${y}L${x + (r + 16) * Math.cos(a1)} ${y - (r + 16) * Math.sin(a1)}`, class: 'pl-ext' }), svg('path', { d: `M${x0} ${y0}A${r} ${r} 0 0 0 ${x1} ${y1}`, class: 'pl-lin' }), punta(x1, y1, -a1 - Math.PI / 2), ...rotulo(tx, ty, valor(id))); },
    guia(id, x, y, tx, ty) { return grupo(id, svg('path', { d: `M${x} ${y}L${tx} ${ty}`, class: 'pl-lin' }), punta(x, y, Math.atan2(y - ty, x - tx)), ...rotulo(tx, ty, valor(id))); },
    /* marco de control geométrico: símbolo, tolerancia y datum */
    marco(id, x, y, sim, datum, gx, gy) {
      const S = { planitud: 'M6 19L11 7H26L21 19Z', perp: 'M6 19H26M16 19V6', paral: 'M8 20L15 6M17 20L24 6', angular: 'M7 19H26M7 19L22 7', perfil: 'M7 18A9.500 9.500 0 0 1 25 18Z', posicion: 'M16 13m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M16 4V22M7 13H25' }[sim], w = datum ? 100 : 72;
      return grupo(id, gx != null ? svg('path', { d: `M${gx} ${gy}L${gx < x ? x : gx > x + w ? x + w : gx} ${gy < y ? y : gy > y + 26 ? y + 26 : y + 13}`, class: 'pl-lin' }) : null, svg('rect', { x, y, width: w, height: 26, class: 'pl-marco' }), svg('path', { d: `M${x + 32} ${y}v26${datum ? `M${x + 72} ${y}v26` : ''}`, class: 'pl-lin' }), svg('path', { d: S, transform: `translate(${x} ${y})`, class: 'pl-sim' }), txt(x + 52, y + 18, D[id]?.valor ?? 't', { 'text-anchor': 'middle' }), datum ? txt(x + 86, y + 18, datum, { 'text-anchor': 'middle' }) : null);
    },
    datum(l, x, y, dy = 1) { s.append(svg('g', { class: 'pl-datum' }, svg('path', { d: `M${x - 8} ${y}H${x + 8}L${x} ${y + 12 * dy}Z` }), svg('path', { d: `M${x} ${y + 12 * dy}v${10 * dy}`, class: 'pl-lin' }), svg('rect', { x: x - 11, y: dy > 0 ? y + 22 : y - 44, width: 22, height: 22, class: 'pl-marco' }), txt(x, dy > 0 ? y + 38 : y - 28, l, { 'text-anchor': 'middle' }))); }
  };
}
const lienzoP = t => svg('svg', { viewBox: '0 0 760 452', class: 'pl-dib', role: 'group', 'aria-label': t });
const forma = (d, c = 'pl-pza') => svg('path', { d, class: c }), vistaT = (s, x, y, t) => s.append(txt(x, y, t, { class: 'pl-vista' }));

export const PLANOS = [
  { id: 'ensamble', titulo: 'Cómo se tocan', nota: 'Toquen una pieza: se encienden las que la tocan con el molde cerrado.' },
  { id: 'molde', titulo: 'Molde cerrado', nota: 'Los seis ajustes, donde se mueven. El movimiento está exagerado.' },
  { id: 'liner', titulo: 'Liner', nota: 'Salen en pareja de la misma hoja: la chica, FC, y la grande, RC. Abajo, el corte de la orilla.', dibujar(s, c) {
    s.append(forma('M60 62H700V196H60Z', 'pl-hoja3')); for (const [a, b, n] of [[78, 262, 'FC'], [290, 682, 'RC']]) { const m = (a + b) / 2; s.append(forma(`M${a} 76H${b}V182H${a}Z`), forma(`M${a + 14} 90H${b - 14}V168H${a + 14}ZM${a + 26} 102H${b - 26}V156H${a + 26}Z`, 'pl-hueco2'), ...[-.5, .5].map(k => forma(`M${m + k * (b - a) * .42} 102V156`, 'pl-fina')), txt(m, 136, n, { class: 'pl-vista', 'text-anchor': 'middle' })); }
    vistaT(s, 60, 40, 'La hoja, desde arriba'); s.append(forma('M60 344Q255 296 450 344H470V412H560V300H622A11 11 0 0 1 644 300H700', 'pl-hilo pl-liner'), forma('M60 320H255', 'pl-guia')); vistaT(s, 60, 284, 'Corte de la orilla');
    c.hz('fc_largo', 78, 262, 182, 222); c.hz('rc_largo', 290, 682, 182, 222); c.vt('liner_ancho', 76, 182, 60, 26); c.hz('ceja_largo', 304, 668, 90, 44); c.vt('panza', 320, 344, 60, 34); c.hz('ceja_ancho', 562, 700, 300, 262); c.hz('dique_ancho', 470, 560, 412, 438); c.vt('dique_fondo', 344, 412, 470, 432); c.guia('gota', 638, 292, 668, 330); c.guia('liner_espesor', 505, 409, 388, 432); c.guia('liner_radio', 558, 405, 612, 396); c.marco('g_ceja_plana', 624, 356, 'planitud', '', 690, 303); c.datum('A', 330, 324);
  } },
  { id: 'gasket', titulo: 'Gasket', nota: 'Corte del perfil y el aro completo.', dibujar(s, c) {
    s.append(forma('M150 250H400V280H330V318H350L275 372L200 318H220V280H150ZM232 292V322L275 352L318 322V292Z', 'pl-hule')); s.append(forma('M170 250V160Q170 96 275 96Q380 96 380 160V250ZM190 232V164Q190 116 275 116Q360 116 360 164V232Z', 'pl-hule')); vistaT(s, 60, 48, 'Corte del perfil');
    s.append(forma('M500 90H700V330H500ZM514 104V316H686V104Z', 'pl-hule')); vistaT(s, 500, 48, 'El aro, de frente');
    c.hz('burbuja_ancho', 170, 380, 96, 72); c.vt('burbuja_alto', 96, 250, 170, 104); c.hz('gasket_ancho', 150, 400, 372, 412); c.hz('gasket_pared', 360, 380, 200, 200); c.guia('gasket_dureza', 300, 104, 424, 128); c.guia('gasket_color', 236, 262, 84, 306); c.hz('aro_ancho', 500, 700, 330, 366); c.vt('aro_largo', 90, 330, 700, 730);
  } },
  { id: 'lamina', titulo: 'Lámina', nota: 'Corte de la charola y el detalle de su canto.', dibujar(s, c) {
    s.append(forma('M60 110H420M60 110V190H92M420 110V190H388', 'pl-hilo pl-lam')); vistaT(s, 60, 48, 'Corte de la charola'); s.append(forma('M470 100H600V306H690', 'pl-hilo pl-lam pl-grueso'), svg('circle', { cx: 420, cy: 150, r: 56, class: 'pl-det' })); vistaT(s, 470, 48, 'Detalle del canto');
    c.hz('lamina_ancho', 60, 420, 110, 76); c.vt('canto_alto', 110, 190, 60, 28); c.hz('canto_labio', 60, 92, 190, 222); c.ang('ang_ext', 600, 100, 62, Math.PI, Math.PI * 1.5, 536, 168); c.ang('ang_int', 600, 306, 52, 0, Math.PI / 2, 666, 246); c.marco('g_canto', 624, 156, 'perp', 'A', 604, 169); c.datum('A', 486, 104);
    s.append(forma('M70 270H230V410H70ZM260 270H420V410H260Z', 'pl-lam2'), ...[290, 310, 330, 350, 370, 390].map(y => forma(`M82 ${y}H218`, 'pl-fina')), ...[280, 300, 320, 340, 360, 380, 400].map(x => forma(`M${x} 282V398`, 'pl-fina'))); vistaT(s, 70, 434, 'Pulido horizontal'); vistaT(s, 260, 434, 'Pulido vertical'); c.guia('pulido', 420, 330, 500, 380);
  } },
  { id: 'puerta', titulo: 'Puerta espumada', nota: 'Las cuatro respuestas, donde se miden.', dibujar(s, c) {
    s.append(forma('M66 86H546V192H492V262H420V206H66Z', 'pl-foam'), forma('M60 82H550V186H516', 'pl-hilo pl-lam'), forma('M60 208H418V264H494V196H540', 'pl-hilo pl-liner'), forma('M502 200H548V222Q548 246 525 246Q502 246 502 222Z', 'pl-hule')); vistaT(s, 60, 48, 'Corte de la orilla');
    c.vt('sandwich', 82, 264, 60, 28); c.ang('angulo', 550, 82, 58, Math.PI, Math.PI * 1.5, 488, 146); c.hz('dicke', 418, 494, 264, 296); c.marco('g_cara', 170, 118, 'planitud', '', 190, 84);
    s.append(forma('M60 340H700V400H60Z', 'pl-lam2'), forma('M60 400H250Q300 416 360 412T470 400H700V414H470Q400 430 340 426T250 414H60Z', 'pl-hule'), forma('M250 402Q300 416 360 412T470 402Z', 'pl-gap')); vistaT(s, 60, 448, 'Canto de la puerta, de lado'); c.hz('despegado', 250, 470, 340, 318);
  } },
  { id: 'pallet', titulo: 'Pallet y tapa', nota: 'La base, los postes y la platina en cuña.', dibujar(s, c) {
    s.append(forma('M70 330H690V352H70Z'), forma('M90 130H112V330H90ZM648 130H670V330H648Z', 'pl-pza2'), forma('M70 106H690V130H70Z', 'pl-pza2'), forma('M160 130H600V166L160 178Z', 'pl-plat'), forma('M200 260H350V330H200ZM400 260H570V330H400Z', 'pl-hueco2')); vistaT(s, 60, 48, 'De frente');
    c.vt('postes', 130, 330, 670, 724); c.vt('placa_espesor', 330, 352, 70, 40); c.hz('pallet_ancho', 70, 690, 352, 392); c.vt('cuna_bisagra', 130, 178, 160, 136); c.vt('cuna_mullion', 130, 166, 600, 622); c.marco('g_tapa', 300, 66, 'paral', 'A', 390, 106); c.datum('A', 480, 352); c.marco('g_moldes', 330, 212, 'posicion', 'A', 290, 260);
  } }
];

/* Hoja de planos. D: cotas de privado/black_planos.json; lineas: para abrir una línea de investigación desde su cota */
export function hojaPlanos({ modelo, datos, valores, lineas, cual = 'ensamble' }) {
  const D = { ...(datos?.cotas || {}) }, f = n => n.toLocaleString('es-MX', { maximumFractionDigits: 2 });
  /* lo que mide el experimento sale de la misma configuración que usa el molde */
  for (const [c, r] of [['despegado', 'des'], ['angulo', 'ang'], ['dicke', 'dic'], ['sandwich', 'san']]) { const q = modelo.R.find(x => x.id === r); if (q) D[c] = { ...D[c], nombre: q.nombre, valor: (q.meta === 'min' ? 'máx. ' + f(q.hi) : f(q.t)) + (q.unidad === '°' ? '°' : ''), rango: q.meta === 'min' ? `Meta ${f(q.t)} ${q.unidad}, máximo ${f(q.hi)} ${q.unidad}` : `Objetivo ${f(q.t)}, de ${f(q.lo)} a ${f(q.hi)} ${q.unidad}`, con: q.tecnica, origen: 'real' }; }
  for (const F of modelo.F) D['aj_' + F.id] = { nombre: F.nombre, que: HACE[F.id], rango: `De ${f(F.bajo)} a ${f(F.alto)} ${F.unidad} en el experimento`, con: 'Vernier', origen: 'real', letra: F.l };
  const marco = h('div', { class: 'pl-hoja' }), ficha = h('div', { class: 'pl-ficha', 'aria-live': 'polite' }), tabs = h('div', { class: 'pl-tabs', role: 'tablist', 'aria-label': 'Dibujos' }), nota = h('p', { class: 'pl-nota' });
  let corte = null, T = null, act = null;
  const linea = l => l && lineas?.hay && lineas.tiene?.(l) ? boton({ texto: 'Abrir su línea de investigación', tam: 'chico', al: () => lineas.abrirDesde(l) }) : null;
  function verCota(id) { const c = D[id] || {}; for (const k in T) T[k].dataset.on = k === id ? 'si' : ''; if (corte && id.startsWith('aj_')) corte.marcar(id.slice(3), false);
    ficha.replaceChildren(...[h('h4', { text: c.nombre || id }), c.que && h('p', { text: c.que }), h('p', {}, chip(c.valor != null || c.rango ? c.origen || 'real' : c.origen === 'supuesto' ? 'supuesto' : 'pendiente'), c.rango || (c.valor != null ? 'En el dibujo: ' + c.valor + (c.unidad ? ' ' + c.unidad : '') : c.origen === 'supuesto' ? 'Este control lo propone el curso. El dibujo del proyecto no trae su tolerancia.' : 'Falta su valor. Pídanlo o mídanlo.')), c.nota && h('p', { text: c.nota }), c.con && h('p', {}, h('b', { text: 'Con qué se mide: ' }), c.con), linea(c.linea)].filter(Boolean)); }
  function verPieza(id) { corte.marcar(id); const t = TOCA[id]; ficha.replaceChildren(h('h4', { text: NOMBRES[id] }), h('p', { text: HACE[id] }), h('p', {}, h('b', { text: 'La tocan: ' }), t.map(k => NOMBRES[k].toLowerCase()).join(', ') + '.'), h('p', { class: 'pl-nota', text: 'Si cambia una de ellas, pregúntense qué le pasa a esta.' })); }
  function ver(id) {
    act = id; const p = PLANOS.find(x => x.id === id); tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === id)); nota.textContent = p.nota; T = {}; corte = null;
    if (p.dibujar) { const s = lienzoP(p.titulo), c = taller(s, D, verCota); p.dibujar(s, c); T = c.T; marco.replaceChildren(s); ficha.replaceChildren(h('h4', { text: p.titulo }), h('p', { text: 'Toquen una cota para ver qué es y con qué se mide. Las que traen letra todavía no tienen valor.' })); return; }
    corte = corteMolde(modelo); const v = valores?.(); if (v) corte.poner(v); marco.replaceChildren(corte.el);
    if (id === 'ensamble') { for (const k in corte.G) { corte.G[k].addEventListener('click', () => verPieza(k)); corte.G[k].setAttribute('tabindex', 0); corte.G[k].addEventListener('keydown', e => { if (e.key === 'Enter') verPieza(k); }); } verPieza('gasket'); }
    else { const q = corte.pos, c = taller(corte.el, D, verCota); T = c.T; c.vt('aj_platina', 58, 102 + q.pl, 92, 70); c.vt('aj_regleta', 240 - q.re, 280, 552, 632); c.hz('aj_cercha', 549 - q.ce, 623 - q.ce, 222 - q.re, 261 - q.re); c.vt('aj_panza', 294 - q.pa, 430, 40, 200); c.hz('aj_gonogo', 384, 446 + q.go, 362, 400); c.hz('aj_anchos', 40, 552 + q.an, 190, 208);
      ficha.replaceChildren(h('h4', { text: 'Los seis ajustes' }), h('p', { text: 'Cada letra es un factor del experimento. Toquen una para ver qué mueve.' })); }
  }
  tabs.append(...PLANOS.map(p => h('button', { type: 'button', role: 'tab', data: { id: p.id }, onclick: () => ver(p.id) }, p.titulo)));
  const el = h('div', { class: 'pl' }, tabs, h('div', { class: 'pl-cuerpo2' }, h('div', { class: 'pl-papel' }, marco, h('div', { class: 'pl-cajetin' }, nota, h('span', { text: 'Dibujo del curso, sin escala. Milímetros y grados.' }))), ficha));
  ver(cual); return { el, ver, get actual() { return act; } };
}
