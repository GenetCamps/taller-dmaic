/* Caso Black: los días del proyecto y la hoja de registro de la mesa.
   La mesa decide qué puertas anota y qué anota de cada una; solo puede separar por lo que escribió. Lo que no se anotó un día ya no se sabe.
   La hoja se sigue llenando sola mientras revisan sus líneas, porque los días corren para todo.
   Las puertas salen de privado/black_traza.json, que es supuesto del curso. Son las mismas para todas las mesas, para poder comparar rutas. */
import { h, boton } from '../kit/hud.js';
import { azar } from '../kit/datos.js';
import { chip } from './historia.js';

const NS = 'http://www.w3.org/2000/svg';
const COLS = [['hora', 'Hora'], ['turno', 'Turno'], ['cargo', 'Quién la cargó'], ['maq', 'Espumadora'], ['molde', 'Número de molde'], ['modelo', 'Modelo de la puerta'], ['color', 'Color del gasket'], ['lote', 'Lote del gasket'], ['batalla', 'Cómo entró el gasket'], ['liner', 'Color del liner'], ['pulido', 'Pulido de la lámina'], ['lugar', 'En qué parte se despegó']];
const NOM = Object.fromEntries(COLS), QUE = [['muestra', 'Una de cada diez, al azar'], ['malas', 'Las que salen mal'], ['todas', 'Todas']], POCAS = 20;
const s = (n, a = {}, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
const pct = (m, n) => (n ? (m / n * 100).toFixed(1) + '%' : '');

/* Las puertas de un día. Puro: el mismo día da siempre lo mismo */
export function puertasDelDia(D, d) {
  const r = azar(D.semilla + '|' + d).sig, n = D.puertas_por_dia + Math.round((r() * 2 - 1) * D.variacion), L = [], maqs = Object.entries(D.maquinas);
  const cual = p => { let x = r() * p.reduce((a, b) => a + b, 0); for (let i = 0; i < p.length; i++) if ((x -= p[i]) < 0) return i; return p.length - 1; };
  for (let i = 0; i < n; i++) {
    const [maq, M] = maqs[cual(maqs.map(m => m[1].parte))], turno = i < n / 2 ? '1' : '2', molde = String(1 + Math.floor(r() * D.moldes)), q = { n: i + 1, d, turno, maq, molde, cargo: 'Persona ' + (maqs.findIndex(m => m[0] === maq) + 1) };
    let p = M.malas + (M.moldes_extra?.[molde] || 0);
    for (const k of ['color', 'pulido', 'liner', 'modelo']) { const j = cual(D[k].en[maq]); q[k] = D[k].opciones[j]; p += D[k].extra[j] || 0; }
    const l = Math.floor((d - 1) / D.lote.cada_dias) % D.lote.opciones.length; q.lote = D.lote.opciones[l]; p += D.lote.extra[l] || 0;
    const b = r() < D.batalla.turno[turno] ? 1 : 0; q.batalla = D.batalla.opciones[b]; p += D.batalla.extra[b] || 0;
    const min = Math.floor(i / n * 960) + 360; q.hora = String(Math.floor(min / 60)).padStart(2, '0') + ':00'; q.mala = r() < p;
    /* el gasket corre por la orilla: el punto se acomoda sobre el lado más cercano */
    const z = D.zonas.find(z => r() < z.peso), t = r() * 4, lado = Math.floor(t), f = t - lado; let x = [f, 1, f, 0][lado], y = [0, f, 1, f][lado];
    if (z) { x = z.x + (r() - .5) * z.ancho * 2; y = z.y + (r() - .5) * z.ancho * 3; const o = [y, 1 - x, 1 - y, x], m = o.indexOf(Math.min(...o)); if (m === 0) y = 0; else if (m === 1) x = 1; else if (m === 2) y = 1; else x = 0; }
    q.lugar = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]; L.push(q);
  }
  return L;
}

export function crearTraza(C, D) {
  const S = C.estado, dias = {}; if (!D) return { hay: false, trabajo: null, quedan: () => 99, dia: () => 0, avanzar: () => true, separar: () => null, anota: () => false, tira: () => null };
  const T = S.traza ??= { dia: 0, hojas: [], div: [1, 1] }, G = C.local.traza ??= { que: '', cols: [], por: '', y: '', solo: '' };
  const dia = d => (dias[d] ??= puertasDelDia(D, d)), quedan = () => D.dias_proyecto - T.dia, vigente = d => T.hojas.filter(x => x.desde <= d).pop();
  const guarda = () => { C.guardar(); C.pintar(); };
  function avanzar(n) { if (n > quedan()) return false; T.dia += n; guarda(); return true; }
  /* lo anotado: solo las puertas y las columnas de la hoja de ese día */
  function filas() {
    const L = []; for (let d = 1; d <= T.dia; d++) { const j = vigente(d); if (!j) continue; const r = azar('muestra|' + d).sig; for (const p of dia(d)) { const cae = r() < .1; if (j.que === 'malas' ? p.mala : j.que === 'todas' || cae) L.push({ p, j }); } } return L;
  }
  const anota = c => T.hojas.some(x => x.cols.includes(c));
  /* cuenta por una o dos columnas. Con puras malas no hay de cuántas */
  function cuenta(cols) {
    const F = filas().filter(f => cols.every(c => f.j.cols.includes(c))), con = F.filter(f => f.j.que !== 'malas'), base = con.length ? con : F, m = new Map();
    for (const { p } of base) { const k = cols.map(c => p[c]).join('|'); const x = m.get(k) || { k: cols.map(c => p[c]), n: 0, malas: 0 }; x.n++; if (p.mala) x.malas++; m.set(k, x); }
    return { filas: [...m.values()].sort((a, b) => a.k.join().localeCompare(b.k.join(), 'es', { numeric: true })), total: con.length > 0, n: base.length, fuera: F.length - base.length };
  }
  function tabla(cols) {
    const Q = cuenta(cols); if (!Q.n) return h('p', { class: 'r-nota', text: 'Todavía no hay puertas con ese dato anotado.' });
    const mx = Math.max(...Q.filas.map(f => Q.total ? f.malas / f.n : f.malas), .0001);
    return h('div', { class: 'bk-desborda' }, h('table', { class: 'bk-tabla tz-t' }, h('thead', null, h('tr', null, cols.map(c => h('th', { text: NOM[c] })), Q.total && h('th', { class: 'n', text: 'Puertas' }), h('th', { class: 'n', text: 'Malas' }), h('th', { class: 'n', text: 'Porcentaje' }), h('th', { 'aria-hidden': 'true' }))),
      h('tbody', null, Q.filas.map(f => h('tr', null, f.k.map((v, i) => h('td', { text: cols[i] === 'maq' ? 'Espumadora ' + v : cols[i] === 'molde' ? 'Molde ' + v : cols[i] === 'turno' ? 'Turno ' + v : v })), Q.total && h('td', { class: 'n', text: f.n + (f.n < POCAS ? ', pocas' : '') }), h('td', { class: 'n', text: f.malas }), h('td', { class: 'n', text: Q.total ? pct(f.malas, f.n) : 'No se sabe' }), h('td', { class: 'tz-b' }, h('i', { style: { width: (Q.total ? f.malas / f.n : f.malas) / mx * 100 + '%' } })))))),
      !Q.total && h('p', { class: 'tz-ojo', text: 'Solo tienen puertas malas. No saben de cuántas salieron, así que no hay porcentaje.' }), Q.fuera > 0 && h('p', { class: 'r-nota', text: `No entran ${Q.fuera} puertas de los días en que solo anotaron las malas.` }));
  }

  /* La puerta de frente con lo despegado. Las divisiones las pone la mesa */
  function croquis(pinta) {
    const F = filas().filter(f => f.j.cols.includes('lugar') && f.p.mala), con = filas().filter(f => f.j.cols.includes('lugar') && f.j.que !== 'malas').length, W = 230, H = 400, [nc, nr] = T.div;
    const g = s('svg', { viewBox: `-14 -14 ${W + 28} ${H + 28}`, class: 'tz-puerta', role: 'img', 'aria-label': `La puerta de frente con ${F.length} lugares donde se despegó, dividida en ${nc * nr}` });
    g.append(s('rect', { x: -10, y: -10, width: W + 20, height: H + 20, rx: 8, class: 'tz-lam' }), s('rect', { x: 8, y: 8, width: W - 16, height: H - 16, rx: 5, class: 'tz-gas' }));
    const caja = Array.from({ length: nc * nr }, () => 0); for (const { p } of F) caja[Math.min(nr - 1, Math.floor(p.lugar[1] * nr)) * nc + Math.min(nc - 1, Math.floor(p.lugar[0] * nc))]++;
    for (let i = 1; i < nc; i++) g.append(s('path', { d: `M${W * i / nc} 0V${H}`, class: 'tz-div' })); for (let i = 1; i < nr; i++) g.append(s('path', { d: `M0 ${H * i / nr}H${W}`, class: 'tz-div' }));
    F.forEach(({ p }, i) => { const r = azar('q' + p.d + '-' + p.n).sig, k = () => (r() - .5) * 9; g.append(s('circle', { cx: 8 + p.lugar[0] * (W - 16) + k(), cy: 8 + p.lugar[1] * (H - 16) + k(), r: 3.6, class: 'tz-p' })); });
    if (nc * nr > 1) caja.forEach((n, i) => { const x = W * (i % nc + .5) / nc, y = H * (Math.floor(i / nc) + .5) / nr; g.append(s('text', { x, y: y + 4, class: 'tz-n', 'text-anchor': 'middle' }, String(n))); });
    const mas = (i, t) => h('label', { class: 'tz-div__c' }, t, h('select', { class: 'k-campo', id: 'tz-div' + i, onchange: ev => { T.div[i] = +ev.target.value; C.guardar(); pinta('tz-div' + i); } }, [1, 2, 3, 4, 5, 6].map(n => { const o = h('option', { value: n, text: n }); o.selected = T.div[i] === n; return o; })));
    return h('div', { class: 'tz-croquis' }, g, h('div', { class: 'tz-lado' }, h('p', { text: `${F.length} ${F.length === 1 ? 'puerta despegada' : 'puertas despegadas'}` + (con ? ` de ${con} anotadas.` : '. No anotaron las buenas.') }), mas(0, 'Dividir a lo ancho en'), mas(1, 'Dividir a lo alto en'),
      nc * nr > 1 && h('p', { class: 'r-nota', text: con ? 'La parte con más: ' + pct(Math.max(...caja), F.length) + ' de lo despegado.' : 'El número es cuántas cayeron en cada parte.' })));
  }
  const tira = () => h('div', { class: 'tz-dias', role: 'img', 'aria-label': `Van ${T.dia} de ${D.dias_proyecto} días` }, h('b', { text: `Día ${T.dia} de ${D.dias_proyecto}` }), h('span', { class: 'tz-tira', 'aria-hidden': 'true' }, Array.from({ length: D.dias_proyecto }, (_, i) => h('i', { data: { e: i < T.dia ? (vigente(i + 1) ? 'hoja' : 'si') : null } }))));

  const trabajo = {
    id: 'TRAZA', titulo: 'Hoja de registro', sobre: 'Lo que ustedes deciden anotar', nota: '¿Qué necesitan saber de las puertas que salen?', grupo: 'Gemba',
    estado: () => { const n = Array.from({ length: T.dia }, (_, i) => vigente(i + 1)).filter(Boolean).length; return { hecho: n > 0, texto: n ? `${n} ${n === 1 ? 'día anotado' : 'días anotados'}` : T.hojas.length ? 'Lista para empezar' : 'Sin empezar' }; },
    montar(caja) {
      const c = h('div', { class: 'r-trab r-hoja tz' }); caja.append(c);
      function pinta(foco) {
        const y = caja.scrollTop, act = T.hojas.at(-1), F = filas(), cambia = !act || act.que !== G.que || act.cols.join() !== G.cols.join(), sirve = G.que && G.cols.length, usadas = COLS.filter(([k]) => k !== 'lugar' && k !== 'hora' && anota(k) || k === 'hora' && anota(k));
        const radio = (k, t) => { const i = h('input', { type: 'radio', name: 'tz-que', id: 'tz-q-' + k, value: k }); i.checked = G.que === k; i.onchange = () => { G.que = k; C.guardarLocal(); pinta('tz-q-' + k); }; return h('label', null, i, t); };
        const caso = ([k, t]) => { const i = h('input', { type: 'checkbox', id: 'tz-c-' + k }); i.checked = G.cols.includes(k); i.disabled = !i.checked && G.cols.length >= D.max_columnas; i.onchange = () => { G.cols = i.checked ? [...G.cols, k] : G.cols.filter(x => x !== k); C.guardarLocal(); pinta('tz-c-' + k); }; return h('label', { data: { no: i.disabled ? '' : null } }, i, t); };
        const elige = (id, v, ops, al, vacio) => { const e = h('select', { class: 'k-campo', id }, h('option', { value: '', text: vacio }), ops.map(([a, t]) => h('option', { value: a, text: t }))); e.value = v || ''; e.onchange = () => { al(e.value); C.guardarLocal(); pinta(id); }; return e; };
        if (!anota(G.por)) G.por = ''; if (!anota(G.y) || G.y === G.por) G.y = '';
        const malas = F.filter(f => f.p.mala).length, pasa = n => boton({ texto: n === 1 ? 'Dejar pasar un día' : `Dejar pasar ${n} días`, tam: 'chico', inactivo: quedan() < n, al: () => { if (avanzar(n)) { C.REG?.evento('nota', { txt: `Dejaron pasar ${n === 1 ? 'un día' : n + ' días'}. Van en el día ${T.dia}` }); pinta(); } } });
        c.replaceChildren(...[tira(), h('p', { class: 'r-nota', text: 'Los días también corren cuando revisan una línea. La hoja se llena sola todos los días que esté vigente.' }), h('div', { class: 'r-fila' }, pasa(1), pasa(5)),
          h('h4', { text: 'Su hoja' }), h('fieldset', { class: 'tz-campo' }, h('legend', { text: '¿Qué puertas anotan a la salida de espumado?' }), h('div', { class: 'bk-estado' }, QUE.map(([k, t]) => radio(k, t)))),
          h('fieldset', { class: 'tz-campo' }, h('legend', { text: `¿Qué anotan de cada una? Caben ${D.max_columnas} datos` }), h('div', { class: 'tz-cols' }, COLS.map(caso))),
          h('div', { class: 'r-fila' }, boton({ texto: act ? 'Cambiar la hoja desde mañana' : 'Empezar a registrar', tipo: 'prim', inactivo: !sirve || !cambia || quedan() < 1, al: () => {
            const n = { desde: T.dia + 1, que: G.que, cols: G.cols.slice() }; if (act && act.desde === n.desde) T.hojas.pop(); T.hojas.push(n); T.hojas = S.traza.hojas = T.hojas.slice(-12); C.REG?.evento('decision', { txt: `Hoja de registro: ${QUE.find(q => q[0] === n.que)[1].toLowerCase()}. Anotan ${n.cols.map(k => NOM[k].toLowerCase()).join(', ')}`, clave: 'black:hoja:' + n.desde + n.que + n.cols.join() }); guarda(); pinta(); } })),
          act && h('p', { class: 'r-nota', text: `La hoja vigente empezó el día ${act.desde}: ${QUE.find(q => q[0] === act.que)[1].toLowerCase()}, con ${act.cols.map(k => NOM[k].toLowerCase()).join(', ')}.` + (T.hojas.length > 1 ? ' Lo de antes se queda como lo anotaron.' : '') }),
          !F.length ? h('p', { class: 'tz-vacio', text: act ? 'La hoja está lista y vacía. Dejen pasar un día o vayan a revisar una línea.' : 'Todavía no anotan nada. Lo que no se apunta un día ya no se puede recuperar.' }) : [
            h('h4', { text: 'Lo que llevan' }), h('p', { text: `${F.length} ${F.length === 1 ? 'puerta anotada' : 'puertas anotadas'}, ${malas} con el gasket despegado.` }),
            h('div', { class: 'bk-desborda' }, h('table', { class: 'bk-tabla' }, h('thead', null, h('tr', null, h('th', { text: 'Día' }), h('th', { text: 'Gasket' }), F.at(-1).j.cols.map(k => h('th', { text: NOM[k] })))), h('tbody', null, F.slice(-5).map(({ p, j }) => h('tr', null, h('td', { text: p.d }), h('td', { text: p.mala ? 'Despegado' : 'Bien' }), F.at(-1).j.cols.map(k => h('td', { text: !j.cols.includes(k) ? 'Sin anotar' : k === 'lugar' ? (p.mala ? 'En el croquis' : '') : p[k] }))))))), h('p', { class: 'r-nota', text: 'Son las últimas cinco.' }),
            usadas.length > 0 && [h('h4', { text: 'Separar lo anotado' }), h('div', { class: 'tz-por' }, h('label', { for: 'tz-por' }, 'Separar por'), elige('tz-por', G.por, usadas, v => { G.por = v; }, 'Escojan un dato'), G.por && [h('label', { for: 'tz-y' }, 'y también por'), elige('tz-y', G.y, usadas.filter(u => u[0] !== G.por), v => { G.y = v; }, 'Nada más')]), G.por && tabla([G.por, G.y].filter(Boolean))],
            anota('lugar') && [h('h4', { text: 'En la puerta' }), croquis(pinta)]],
          h('p', { class: 'r-nota tz-pie' }, chip('supuesto'), 'Estas puertas las inventó el curso para practicar. No son las del proyecto.')].flat(9).filter(Boolean));
        caja.scrollTop = y; if (foco) c.querySelector('#' + foco)?.focus({ preventScroll: true });
      }
      pinta();
    }
  };
  return { hay: true, trabajo, quedan, dia: () => T.dia, avanzar, tabla, anota, tira, _filas: filas, _cuenta: cuenta };
}
