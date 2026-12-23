/* Yellow, analizar: la ventana del adhesivo, las dos pruebas comparativas y el tablero de causas.
   Guarda en adh (sim, laminadas, lotes, ab, abOk) y en causa (tablero, validado), con las reglas de js/adhesivo.js y js/causa.js. */
import { h, boton, segmentos, deslizador, interruptor } from '../kit/hud.js';
import { fisherProporciones, icDiferenciaProporciones } from '../kit/estad.js';
import { C, ADH, CAUSA, CZ, QS, adh, num, limpio, lectura, bloque, cifra, pregunta, falta, piezas, quieto } from './comun.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (t, a = {}, ...hijos) => { const e = document.createElementNS(NS, t); for (const k in a) if (a[k] != null) k === 'text' ? e.textContent = a[k] : e.setAttribute(k, a[k]); e.append(...hijos.flat().filter(Boolean)); return e; };
const entre = (v, a, b) => Math.max(a, Math.min(b, v));

/* ───────────── 1. La ventana de tiempo abierto ───────────── */
export function trabajoVentana(K) {
  const { S } = K;
  return {
    id: 'ventana', etapa: 'dm', titulo: 'Cuánto aguanta el adhesivo', sobre: 'Medir', nota: 'La espera del carrito contra la ficha técnica',
    estado: () => { const a = S().adh || {}; return { hecho: a.resp?.a2 !== undefined, texto: !K.exp.tiene('E06') ? 'Falta la ficha' : a.resp?.a2 !== undefined ? 'Listo' : a.laminadas ? `${a.laminadas} piezas` : 'Pendiente' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont);
      const f = falta(K, ['E06'], { para: 'Para saber cuánto puede esperar una pieza con adhesivo, hay que leerlo en su ficha.', quien: ['paty', 'ana'] }); if (f) { cont.append(f); return; }
      const a = adh(S), m = a.sim ??= { T: 23, espera: 6, ext: true };
      const W = 640, H = 330, X0 = 46, X1 = W - 14, Y0 = 16, Y1 = H - 42, TA = 19, TB = 33, MA = 11;
      const X = t => X0 + (t - TA) / (TB - TA) * (X1 - X0), Y = v => Y1 - v / MA * (Y1 - Y0);
      const zona = s('path', { class: 'v-zona' }), ods = s('g', { class: 'v-ods' }), punto = s('g', { class: 'v-punto' }, s('line', { class: 'v-guia', x1: 0, x2: 0 }), s('circle', { r: 15 }), s('path', { d: 'M-6,3h12M-5,3v-7M5,3v-7M-7,-4h14' })), svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'y-ventana', role: 'img', 'aria-label': 'Tiempo de espera contra temperatura, con la ventana de la ficha' });
      for (let v = 0; v <= 10; v += 2) svg.append(s('line', { class: 'v-rej', x1: X0, x2: X1, y1: Y(v), y2: Y(v) }), s('text', { x: X0 - 8, y: Y(v) + 4, 'text-anchor': 'end', text: v }));
      for (const [t] of ADH.FICHA) svg.append(s('line', { class: 'v-rej', x1: X(t), x2: X(t), y1: Y0, y2: Y1 }), s('text', { x: X(t), y: Y1 + 17, 'text-anchor': 'middle', text: t + ' °C' }));
      svg.append(s('text', { x: X0, y: H - 6, text: 'Temperatura de la nave' }), s('text', { x: X0 + 6, y: Y0 + 10, text: 'Minutos de espera' }), zona, ods, punto);
      if (K.exp.tiene('E09')) ods.append(s('rect', { x: X0, width: X1 - X0, y: Y(8), height: Y(5) - Y(8) }), s('text', { x: X1 - 6, y: Y(8) + 15, 'text-anchor': 'end', text: 'Lo que pide la ODS: 5 a 8 min' }));
      const est = h('div', { class: 'y-veredicto', role: 'status' }), res = h('div', { class: 'y-lam' }), hist = h('ul', { class: 'y-lotes' });
      const dT = deslizador({ etiqueta: 'Temperatura', min: 20, max: 32, paso: .1, valor: m.T, unidad: '°C', al: v => { m.T = v; pinta(); } }), dE = deslizador({ etiqueta: 'Espera del carrito', min: .5, max: 10, paso: .1, valor: m.espera, unidad: 'min', al: v => { m.espera = v; pinta(); } });
      const ie = interruptor({ etiqueta: 'Extractor encendido', valor: m.ext, al: v => { m.ext = v; pinta(); K.guardar(); } });
      const turnos = h('div', { class: 'y-fila' }, [1, 2, 3].map(k => boton({ texto: ['', '1.er turno', '2.º turno', '3.er turno'][k], tam: 'chico', al: () => { m.T = ADH.TURNOS[k].T; m.ext = ADH.TURNOS[k].ext; dT.poner?.(m.T); ie.poner(m.ext); pinta(); K.guardar(); } })));
      const cr = (S().gemba?.cronos || []).filter(c => c.ok), ult = cr.filter(c => c.turno === 2).pop() || cr.pop();
      if (ult) turnos.append(boton({ texto: `Su medición: ${Math.floor(ult.seg / 60)}:${String(Math.round(ult.seg % 60)).padStart(2, '0')} en el ${['', '1.er', '2.º', '3.er'][ult.turno]} turno`, tam: 'chico', icono: 'reloj', al: () => { m.espera = +(ult.seg / 60).toFixed(1); m.T = ADH.TURNOS[ult.turno].T; m.ext = ADH.TURNOS[ult.turno].ext; dT.poner?.(m.T); dE.poner?.(m.espera); ie.poner(m.ext); pinta(); K.guardar(); } }));
      function pinta() {
        const p = [], q = []; for (let t = 20; t <= 32; t += .5) { const v = ADH.ventana(t, m.ext); p.push(`${X(t)},${Y(v[1])}`); q.unshift(`${X(t)},${Y(v[0])}`); } zona.setAttribute('d', 'M' + p.concat(q).join('L') + 'Z');
        const r = ADH.prob(m.T, m.espera, m.ext), [v0, v1] = r.v, x = X(m.T), y = Y(m.espera), g = punto.firstChild; punto.setAttribute('transform', `translate(${x},${y})`); g.setAttribute('y1', Y(v0) - y); g.setAttribute('y2', Y(v1) - y); punto.dataset.fuera = r.fuera ? '1' : '';
        est.dataset.tono = r.fuera ? 'mal' : 'ok'; est.replaceChildren(h('b', { text: !r.fuera ? 'Dentro de la ventana' : m.espera > v1 ? `Se pasó por ${num(m.espera - v1)} min` : `Le faltan ${num(v0 - m.espera)} min` }), h('span', { text: `A ${num(m.T)} °C se puede laminar entre ${num(v0)} y ${num(v1)} min.` + (m.ext ? '' : ' Con el extractor apagado, el solvente se queda y la ventana se cierra antes.') }));
      }
      /* se puede arrastrar el carrito sobre la gráfica */
      const mueve = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H; m.T = +entre(TA + (x - X0) / (X1 - X0) * (TB - TA), 20, 32).toFixed(1); m.espera = +entre((Y1 - y) / (Y1 - Y0) * MA, .5, 10).toFixed(1); dT.poner?.(m.T); dE.poner?.(m.espera); pinta(); };
      svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); svg.dataset.lleva = '1'; mueve(e); }); svg.addEventListener('pointermove', e => { if (svg.dataset.lleva) mueve(e); });
      for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { if (svg.dataset.lleva) { delete svg.dataset.lleva; K.guardar(); } });
      const lotes = () => hist.replaceChildren(...(a.lotes || []).slice().reverse().map(l => h('li', null, h('b', { class: 'cifra', text: `${l.x} de ${l.n}` }), h('span', { text: `${num(l.T)} °C, ${num(l.espera ?? l.e)} min${l.ext ? '' : ', sin extractor'}` }), h('em', { text: num(100 * l.x / l.n, 0) + '%' }))));
      const corre = async n => {
        const p = ADH.prob(m.T, m.espera, m.ext).p; let x = 0; for (let i = 0; i < n; i++) if (Math.random() < p) x++;
        a.laminadas = (a.laminadas || 0) + n; K.guardar();
        const pz = piezas(x, n, { col: n === 1 ? 1 : 16 }), t = h('p', { class: 'y-nota' }); res.replaceChildren(pz.el, t); res.dataset.una = n === 1 ? '1' : '0'; await pz.llenar((i, k) => { t.textContent = n === 1 ? (k ? 'Le salió burbuja unas horas después.' : 'Salió bien. Una pieza no demuestra nada: corran más.') : `${k} de ${i} con burbuja`; });
        if (n > 1) { (a.lotes ??= []).push({ T: m.T, espera: m.espera, ext: m.ext, n, x }); a.lotes = a.lotes.slice(-6); K.guardar(); lotes(); } K.pintar();
      };
      cont.append(h('p', { class: 'y-nota', text: 'La franja es lo que permite la ficha del adhesivo. Arrastren el carrito y vean dónde cae cada turno.' }),
        h('div', { class: 'y-dos y-dos--sim' }, h('div', { class: 'y-graf' }, svg, est), h('div', { class: 'y-mandos' }, h('p', { class: 'y-preg', text: 'Las condiciones de un turno' }), turnos, dT.el, dE.el, ie.el, h('div', { class: 'y-fila' }, boton({ texto: 'Laminar una pieza', tam: 'chico', al: () => corre(1) }), boton({ texto: 'Laminar 80 piezas', tam: 'chico', tipo: 'prim', al: () => corre(80) })), res, hist)),
        h('p', { class: 'y-nota', text: 'La franja viene de la ficha. Lo que se recorta sin extractor y las burbujas de cada corrida son un modelo del curso.' }), pregunta(K, QS.a2));
      lotes(); pinta(); requestAnimationFrame(() => { dT.poner?.(m.T); dE.poner?.(m.espera); });
    }
  };
}

/* ───────────── 2. Las dos pruebas comparativas ───────────── */
export function trabajoPruebas(K) {
  const { S } = K;
  const TIT = { E13: '¿La espera del carrito mueve la burbuja?', E14: '¿El lote de vinil mueve la burbuja?' };
  const GR = { E13: ['Fuera de la ventana', 'Dentro de la ventana'], E14: ['Lote anterior', 'Lote nuevo'] };
  function azar(k) { /* las mismas piezas, barajadas: qué tan seguido sale una diferencia así por pura suerte */
    const A = ADH.AB[k], n1 = A.n[0], N = n1 + A.n[1], M = A.x[0] + A.x[1], real = A.x[0] - A.x[1], cuenta = {}, V = 1000; let igual = 0;
    for (let v = 0; v < V; v++) { let x = 0, malas = M; for (let i = 0; i < n1; i++) if (Math.random() < malas / (N - i)) { x++; malas--; } const d = x - (M - x); cuenta[d] = (cuenta[d] || 0) + 1; if (Math.abs(d) >= Math.abs(real)) igual++; }
    const ds = Object.keys(cuenta).map(Number), a = Math.min(...ds, -Math.abs(real)), b = Math.max(...ds, Math.abs(real)), mx = Math.max(...Object.values(cuenta)), barras = []; for (let d = a; d <= b; d += 2) barras.push(h('i', { data: { cola: Math.abs(d) >= Math.abs(real) ? '' : null, real: d === real ? '' : null }, style: { height: (cuenta[d] ? Math.max(2, 100 * cuenta[d] / mx) : 0) + '%' }, title: `Diferencia de ${d} burbujas: ${cuenta[d] || 0} veces` }));
    return h('div', { class: 'y-azar' }, h('div', { class: 'y-azar__b', role: 'img', 'aria-label': `De mil repartos al azar, ${igual} dieron una diferencia igual o mayor` }, barras), h('p', null, h('b', { text: `${num(igual, 0)} de 1,000 repartos` }), ` al azar dieron una diferencia de ${Math.abs(real)} ${Math.abs(real) === 1 ? 'burbuja' : 'burbujas'} o más. La prueba de Fisher dice lo mismo con una cuenta exacta: p = ${num(fisherProporciones(A.x[0], A.n[0], A.x[1], A.n[1]).p, k === 'E13' ? 3 : 2)}.`));
  }
  function intervalo(k) { const A = ADH.AB[k], r = icDiferenciaProporciones(A.x[0], A.n[0], A.x[1], A.n[1]), pos = v => (100 * v + 15) / 45 * 100; return h('div', { class: 'y-ic', data: { cero: r.ic[0] < 0 && r.ic[1] > 0 ? '' : null }, role: 'img', 'aria-label': `Diferencia de ${num(100 * r.diferencia)} puntos, entre ${num(100 * r.ic[0])} y ${num(100 * r.ic[1])}` }, h('div', null, h('i', { style: { left: pos(0) + '%' } }), h('u', { style: { left: pos(r.ic[0]) + '%', width: pos(r.ic[1]) - pos(r.ic[0]) + '%' } }), h('b', { style: { left: pos(r.diferencia) + '%' } })), h('p', { class: 'y-nota', text: `La diferencia es de ${num(100 * r.diferencia)} puntos. Con estas piezas, la verdadera puede estar entre ${num(100 * r.ic[0])} y ${num(100 * r.ic[1])}. La raya vertical es cero: sin diferencia.` })); }
  return {
    id: 'pruebas', etapa: 'analyze', titulo: 'Señal o suerte', sobre: 'Analizar', nota: 'Dos pruebas comparativas: la espera y el lote de vinil',
    estado: () => { const a = S().adh || {}; return { hecho: !!a.abOk, texto: a.abOk ? 'Listo' : !K.exp.tiene('E12') ? 'Falta una medición confiable' : a.corridas ? 'Falta concluir' : 'Pendiente' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont);
      const f = falta(K, ['E12'], { para: 'En estas pruebas se cuentan burbujas pieza por pieza. Si los inspectores no coinciden, el resultado no dice nada.', trabajo: { id: 'medicion', texto: 'Arreglar la medición' } }); if (f) { cont.append(f); return; }
      const a = adh(S), ab = a.ab ??= {}, co = a.corridas ??= {}, lec = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), Q = QS.a4;
      const tarj = k => {
        const A = ADH.AB[k], el = h('article', { class: 'y-ab' }), P = A.x.map((x, i) => piezas(x, A.n[i], { col: 10, etiqueta: GR[k][i] + ':' })), T = A.x.map((x, i) => h('b', { class: 'cifra', text: '0' }));
        const figs = h('div', { class: 'y-ab__g' }, P.map((p, i) => h('figure', null, h('figcaption', { text: GR[k][i] }), p.el, h('p', null, T[i], h('span', { text: ` de ${A.n[i]}` })))));
        const sigue = () => { T.forEach((t, i) => { t.textContent = A.x[i]; t.nextSibling.textContent = ` de ${A.n[i]}, ${num(100 * A.x[i] / A.n[i])}%`; });
          const z = h('div'), op = h('div', { class: 'y-ops', role: 'group', 'aria-label': 'Señal o suerte' }, [['senal', 'Es señal', 'Eso sí mueve la burbuja'], ['ruido', 'Pudo ser suerte', 'No hay evidencia de que la mueva']].map(([id, t, d]) => h('button', { type: 'button', disabled: a.abOk, 'aria-pressed': String(ab[k] === id), onclick: e => { ab[k] = id; a.abRev = false; K.guardar(); lec.replaceChildren(); for (const b of op.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, h('b', { text: t }), h('span', { text: d }))));
          el.append(intervalo(k), h('div', { class: 'y-fila' }, boton({ texto: '¿Y si fue pura suerte?', tam: 'chico', al: () => z.replaceChildren(azar(k)) })), z, h('p', { class: 'y-preg', text: '¿Qué dicen ustedes?' }), op); };
        el.append(h('h3', { text: TIT[k] }), figs);
        if (co[k]) { P.forEach(p => p.completo()); sigue(); }
        else { const b = h('div', { class: 'y-fila' }, boton({ texto: `Hacer la prueba con ${A.n[0] + A.n[1]} piezas`, tipo: 'prim', al: async () => { b.remove(); await Promise.all(P.map((p, i) => p.llenar((n, m) => { T[i].textContent = m; }))); co[k] = 1; K.guardar(); K.pintar(); sigue(); if (co.E13 && co.E14) fin(); } })); el.append(b); }
        return el;
      };
      const abajo = h('div', { class: 'y-trab' });
      function fin() {
        const ops = h('div', { class: 'y-opciones' }, Q.o.map((o, i) => h('button', { type: 'button', disabled: a.abOk, 'aria-pressed': String(ab.q3 === i), data: { bien: a.abOk && i === Q.c ? '' : null }, onclick: () => { ab.q3 = i; K.guardar(); fin(); abajo.querySelectorAll('.y-opciones button')[i]?.focus(); } }, h('i', { 'aria-hidden': 'true', text: 'ABCD'[i] }), h('span', { text: limpio(o) }))));
        abajo.replaceChildren(h('fieldset', { class: 'y-pregunta' }, h('legend', { text: 'La prueba del lote dio 9 de 60 contra 8 de 60. ¿Qué pueden afirmar?' }), ops), a.abOk ? h('div', { class: 'y-lectura' }, lectura('ok', 'La espera es señal. El lote, no', 'Fuera de la ventana hubo casi cuatro veces más burbujas, y casi nunca sale así por suerte. El cambio de lote del día 3 coincidió en fecha, nada más. Eso no prueba que el lote sea inocente: dice que no hay razón para gastar en cambiarlo.')) : h('div', { class: 'y-fila' }, boton({ texto: 'Revisar nuestra conclusión', tipo: 'prim', al: revisar })), ...(a.abOk ? [pregunta(K, QS.a5), h('p', { class: 'y-nota', text: 'Dentro de la ventana todavía salió 5%. La espera es una causa, pero hay algo más. Anótenlo para el tablero de causas.' })] : [lec]));
      }
      async function revisar() {
        if (!ab.E13 || !ab.E14 || ab.q3 === undefined) { lec.replaceChildren(lectura('alerta', 'Falta contestar', 'Digan si cada prueba es señal o suerte, y qué pueden afirmar del lote.')); return; }
        const mal = []; if (ab.E13 !== 'senal') mal.push('En la prueba de la espera, vean si la barra toca la raya del cero.'); if (ab.E14 !== 'ruido') mal.push('En la prueba del lote, 9 contra 8 es una burbuja de diferencia. Repártanlas al azar y vean qué tan seguido sale.'); if (ab.q3 !== Q.c) mal.push('Sobre el lote: no encontrar diferencia, ¿es lo mismo que demostrar que no la hay?');
        const ok = !mal.length; if (a.resp.a4 === undefined) { a.resp.a4 = ab.q3; a.aciertos.a4 = ab.q3 === Q.c; } a.aciertos.ab = ok; a.resp.ab = ok ? 1 : 0;
        if (!ok) { a.abRev = true; a.abIntentos = (a.abIntentos || 0) + 1; K.guardar(); K.sonar('clic'); lec.replaceChildren(lectura('alerta', 'Vuelvan a mirar', ''), ...mal.map(t => lectura('alerta', null, t))); return; }
        a.abOk = true; K.guardar(); K.sonar('bien'); K.pintar(); cont.querySelectorAll('.y-ab .y-ops button').forEach(b => { b.disabled = true; }); fin(); K.colgar('fisher'); for (const e of ['E13', 'E14']) if (!K.exp.tiene(e)) await K.ganar(e, 'al leer bien las dos pruebas');
      }
      cont.append(h('p', { class: 'y-nota', text: 'En cada prueba solo cambia una cosa. Todo lo demás se queda igual, y Lupita revisa con la muestra límite.' }), h('div', { class: 'y-ab__par' }, tarj('E13'), tarj('E14')), abajo); if (co.E13 && co.E14) fin();
    }
  };
}

/* ───────────── 3. El tablero de causas: la cadena de porqués y la espina ───────────── */
const PREGUNTA = ['¿Qué ve el cliente?', '¿Dónde nace?', '¿Qué la provoca directamente?', '¿Y eso por qué?', '¿Y eso por qué?', '¿Y eso por qué?', '¿Qué del sistema lo permitió?'];
const CARTAS = CAUSA.CARTAS, txtK = k => limpio(CARTAS[k].t);
export function trabajoCausas(K) {
  const { S } = K; let vista = 'cadena', sel = null, abierta = null;
  const z = () => CZ.estado(), vig = () => { const v = z().validado; return v && v.firma === CZ.firma(z().tablero) ? v : null; };
  const libres = () => CZ.ORDEN.filter(k => !z().tablero[k]?.loc), pruebas = () => [...CZ.evs(S()), ...CZ.gVistos(S())];
  return {
    id: 'causas', etapa: 'analyze', titulo: 'El tablero de causas', sobre: 'Analizar', nota: 'La cadena de porqués y la espina, cada causa con su evidencia',
    estado: () => { const v = vig(), n = Object.values(z().tablero).filter(c => c.loc).length; return { hecho: !!(v && v.raiz && v.agrav), texto: v ? (v.raiz ? (v.agrav ? 'Causa raíz demostrada' : 'Faltan agravantes') : v.directa ? 'Solo la causa directa' : `${v.demostrados} de 8 demostrados`) : n ? `${n} causas puestas` : 'Pendiente' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab y-tablero' }), res = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), cab = h('div', { class: 'y-tablero__cab' }), mesa = h('div', { class: 'y-tablero__m' }), band = h('div', { class: 'y-causas', role: 'group', 'aria-label': 'Causas por acomodar' });
      const mueve = (k, d) => { CZ.colocar(k, d); sel = null; if (d === 'pool') abierta = null; else abierta = k; res.replaceChildren(); K.sonar('clic'); K.pintar(); pinta(); };
      const recibe = (el, d) => { el.addEventListener('dragover', e => { e.preventDefault(); el.dataset.sobre = ''; }); el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) delete el.dataset.sobre; }); el.addEventListener('drop', e => { e.preventDefault(); delete el.dataset.sobre; const k = e.dataTransfer.getData('text/plain'); if (CARTAS[k]) mueve(k, d); }); return el; };
      const arr = k => ({ draggable: 'true', ondragstart: e => { e.dataTransfer.setData('text/plain', k); e.dataTransfer.effectAllowed = 'move'; sel = k; cont.dataset.elige = ''; }, ondragend: () => { sel = null; pinta(); } });
      function puesta(k) {
        const c = z().tablero[k], v = vig(), eo = v?.eslabones.find(o => o.carta === k), n = c.sop?.length || 0, ab = abierta === k;
        const el = h('div', { class: 'y-puesta', data: { sin: n ? null : '', e: eo?.estado }, ...arr(k) }, h('p', { text: txtK(k) }),
          h('div', { class: 'y-puesta__p' }, (c.sop || []).map(e => h('button', { type: 'button', title: 'Quitar ' + limpio(CZ.tituloSop(e)), onclick: () => { c.sop = c.sop.filter(x => x !== e); K.guardar(); res.replaceChildren(); pinta(); } }, e, h('span', { 'aria-hidden': 'true', text: '×' }))), h('button', { type: 'button', class: 'y-puesta__ag', 'aria-expanded': String(ab), onclick: () => { abierta = ab ? null : k; pinta(); } }, n ? 'Más evidencia' : '¿Con qué lo demuestran?'), h('button', { type: 'button', class: 'y-puesta__q', onclick: () => mueve(k, 'pool') }, 'Quitar')));
        if (ab) { const P = pruebas(); el.append(h('ul', { class: 'y-elige' }, P.length ? P.map(e => { const on = c.sop?.includes(e); return h('li', null, h('button', { type: 'button', 'aria-pressed': String(!!on), disabled: !on && n >= 4, onclick: () => { if (on) { c.sop = c.sop.filter(x => x !== e); K.guardar(); } else CZ.colocar(e, 'sop:' + k); res.replaceChildren(); K.pintar(); pinta(); } }, h('b', { text: e }), h('span', { text: limpio(CZ.tituloSop(e)) }))); }) : h('li', { text: 'Todavía no tienen evidencias. Vayan a la planta por ellas.' }))); }
        if (eo && eo.estado !== 'ok') el.append(h('p', { class: 'y-crit', text: limpio(eo.nota) }));
        return el;
      }
      const hueco = (d, txt) => h('button', { type: 'button', class: 'y-hueco', disabled: !sel, onclick: () => sel && mueve(sel, d) }, sel ? 'Poner aquí' : txt);
      function cadena() {
        const t = z().tablero, en = {}; for (const k in t) if (t[k].loc?.startsWith('slot:')) en[+t[k].loc.slice(5)] = k;
        return h('ol', { class: 'y-cadena' }, CZ.ESL.map((e, i) => recibe(h('li', { data: { i, e: vig()?.eslabones[i].estado }, style: { '--i': i } }, h('header', null, h('b', { text: PREGUNTA[i] })), en[i] ? puesta(en[i]) : hueco('slot:' + i, 'Sin causa'), en[i] && sel && sel !== en[i] ? hueco('slot:' + i, '') : null), 'slot:' + i)));
      }
      function espina() {
        const t = z().tablero; return h('div', { class: 'y-espina' }, h('div', { class: 'y-espina__r' }, CZ.RAMAS.map(([id, n]) => { const ks = Object.keys(t).filter(k => t[k].loc === 'rama:' + id); return recibe(h('section', { data: { r: id } }, h('h4', { text: n }), ks.map(puesta), sel || !ks.length ? hueco('rama:' + id, 'Nada todavía') : null), 'rama:' + id); })), h('p', { class: 'y-espina__c' }, 'Burbuja junto a la manija del DP-220'));
      }
      function resultado(v) {
        const t = v.raiz ? ['ok', 'Demostraron la causa raíz', 'La cadena llega al sistema: una hoja de operación sin ventana y nadie a cargo de los cambios.'] : v.directa ? ['alerta', 'Llegaron a la causa directa', 'Saben qué pasa. Falta por qué el sistema lo permite: sigan preguntando.'] : ['alerta', 'Todavía no hay una causa demostrada', 'Acomoden la cadena y pónganle evidencia a cada eslabón.'];
        const l = [lectura(...t, h('small', { text: `${v.demostrados} de 8 puntos demostrados.` }))];
        l.push(v.agrav ? lectura('ok', `${v.agravantes} cosas que lo empeoran, demostradas`, 'Están en su lugar de la espina y con evidencia.') : lectura('alerta', 'Falta la espina', `Llevan ${v.agravantes} de 2 cosas que empeoran el problema. Van en la espina, en su rama y con evidencia.`));
        if (v.sinEvidencia) l.push(lectura('alerta', v.sinEvidencia === 1 ? 'Hay una causa sin evidencia' : `Hay ${v.sinEvidencia} causas sin evidencia`, 'Sin evidencia no cuenta. Pónganle una o quítenla.'));
        for (const x of v.trampas) if (x.id !== 'directa') l.push(lectura('mal', null, limpio(x.txt)));
        if (v.raiz && v.agrav) l.push(h('div', { class: 'y-fila' }, boton({ texto: 'Pedir el sello de analizar', icono: 'sello', tam: 'chico', al: () => K.sello('analyze') }), boton({ texto: 'Elegir la contramedida', tam: 'chico', al: () => K.abrir('mejora') })));
        return l;
      }
      const seg = segmentos({ etiqueta: 'Parte del tablero', valor: vista, opciones: [{ id: 'cadena', texto: 'Cadena de porqués' }, { id: 'espina', texto: 'Espina de causas' }], al: v => { vista = v; sel = null; pinta(); } });
      cab.append(seg.el, boton({ texto: 'Revisar el tablero', tipo: 'prim', al: () => { const v = CZ.registrarValidacion(); K.sonar(v.raiz ? 'bien' : 'clic'); if (v.raiz && v.agrav) K.colgar('ishikawa'); K.pintar(); pinta(); res.replaceChildren(...resultado(v)); res.scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' }); } }));
      function pinta() {
        cont.dataset.parte = vista; const L = libres(); sel ? cont.dataset.elige = '' : delete cont.dataset.elige;
        band.replaceChildren(h('p', { class: 'y-causas__t', text: sel ? 'Ahora toquen dónde va' : L.length ? `${L.length} causas sobre la mesa. Unas son ciertas, otras solo se dicen` : 'Ya no quedan causas sobre la mesa' }), ...L.map(k => h('button', { type: 'button', 'aria-pressed': String(sel === k), ...arr(k), onclick: () => { sel = sel === k ? null : k; pinta(); band.querySelector('[aria-pressed="true"]')?.focus(); } }, txtK(k))));
        mesa.replaceChildren(h('p', { class: 'y-nota', text: vista === 'cadena' ? 'Lean de arriba abajo preguntando por qué, y de abajo arriba diciendo «y por eso». Si no se entiende, falta un eslabón.' : 'Aquí van las causas posibles y lo que empeora el problema, cada una en su rama.' }), vista === 'cadena' ? cadena() : espina());
      }
      cont.append(h('p', { class: 'y-nota', text: 'Tomen una causa y pónganla en su lugar. Luego digan con qué evidencia la demuestran. Si prefieren el papel, armen primero la cartulina y pasen aquí su acuerdo.' }), cab, res, h('div', { class: 'y-tablero__par' }, recibe(band, 'pool'), mesa)); caja.append(cont); pinta(); const v = vig(); if (v) res.replaceChildren(...resultado(v));
      requestAnimationFrame(() => seg.poner(vista));
    }
  };
}
