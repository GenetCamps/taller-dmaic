/* Caso Black. El experimento con presupuesto: la fracción real de 16 tratamientos, cada corrida se paga,
   los efectos confundidos son los reales y la mesa puede pagar un segundo experimento para separar un par.
   También el estudio de medición previo. Las corridas salen de privado/ak_doe.csv (reconstruidas para el curso)
   y el segundo experimento es un supuesto del curso: así se rotula en pantalla. */
import { h, boton, segmentos, pulir } from '../kit/hud.js';
import { LETRAS, planSeparar, simularSeparar, fmt } from './modelo.js';
import { panelRespuestas } from './banco.js';
import { chip, limpio } from './historia.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (n, a, ...hijos) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); e.append(...hijos.filter(Boolean)); return e; };

export function crearExperimento(ctx) {
  const { hud, modelo, molde, guion, cfg, REG, mundo } = ctx, F = modelo.F, R = modelo.R, S = ctx.estado;
  const porCorrida = +(String(guion.experimento.diseno).match(/(\d+)\s+puertas por/) || [0, 3])[1];
  const orden = modelo.corridas.slice().sort((a, b) => a.orden - b.orden);
  const PRES = orden.length * porCorrida * 2;                       // supuesto del curso: el doble de lo que costó la fracción
  if (!S.exp) S.exp = { pagadas: 0, sep: {}, conf: null, mse: 0 };
  const X = S.exp;
  const gastado = () => X.pagadas * porCorrida + Object.keys(X.sep).length * 8 * porCorrida + (X.conf ? porCorrida : 0);
  const quedan = () => PRES - gastado();
  let cosas = [], det = null, resp = null, ocupado = false, parte = 'plan', tablaEl = null, cifraEl = null, caja = null;
  const limpiar = () => { cosas.forEach(c => (c.cerrar || c.quitar)?.call(c)); cosas = []; const d = det; det = null; tablaEl = cifraEl = null; d?.cerrar(); };
  const signo = v => v > 0 ? '+' : '−';

  /* ── tabla de corridas ── */
  function tabla() {
    const t = h('table', { class: 'bk-tabla' }, h('thead', {}, h('tr', {}, h('th', { text: 'Orden' }), ...F.map(f => h('th', { title: f.nombre, text: f.nombre.slice(0, 3) })), ...R.map(r => h('th', { class: 'n', title: r.nombre, text: r.corto.slice(0, 4) })))));
    const tb = h('tbody');
    orden.forEach((c, i) => { const pag = i < X.pagadas;
      tb.append(h('tr', { data: { pag: pag ? 'si' : 'no', act: i === X.pagadas - 1 ? 'si' : 'no' } }, h('td', { text: String(c.orden) }), ...c.v.map((v, j) => h('td', { data: { s: c.x[j] > 0 ? 'a' : 'b' }, text: fmt(v, 0) })), ...R.map(r => h('td', { class: 'n', text: pag ? fmt(c.y[r.id], r.dec) : '' })))); });
    t.append(tb); return t;
  }
  function repintar() { if (tablaEl) { const n = tabla(); tablaEl.replaceWith(n); tablaEl = n; } if (cifraEl) cifraEl.textContent = quedan() + ' puertas'; }

  async function pagar(todas = false) {
    if (ocupado || X.pagadas >= orden.length) return; ocupado = true; if (ctx.vistas.vista === 'mesa') ctx.vistas.poner('mitad');
    try {
      do {
        const c = orden[X.pagadas];
        if (!todas) { molde.ponerTodo(c.v, { silencio: true }); if (molde.estado !== 'abierto') await molde.abrir(); await mundo.esperar(.5);
          await molde.cerrar({ rapido: true, fraccion: Math.min(1, c.y[R[0].id] / ctx.largoPuerta()) }); }
        X.pagadas++; ctx.guardar(); const res = modelo.evaluar(c.x); resp?.poner({ y: R.map(r => c.y[r.id]), d: res.d, D: res.D });
        repintar();
      } while (todas && X.pagadas < orden.length);
      if (todas) { const c = orden[orden.length - 1]; molde.ponerTodo(c.v, { silencio: true }); }
      ctx.sonido.tocar('tic'); ctx.guardar();
      REG?.evento('nota', { txt: `Experimento: ${X.pagadas} de ${orden.length} corridas pagadas. Quedan ${quedan()} puertas.`, sello: 'analyze', clave: 'black:exp:' + X.pagadas });
      if (X.pagadas >= orden.length) { ctx.colgar?.('fraccionado'); hud.aviso({ titulo: 'Las 16 corridas están pagadas', texto: 'Ya pueden leer los efectos.', tono: 'ok', accion: { texto: 'Leer los efectos', al: () => ctx.vistas.abrir(ctx.T.B08) } }); }
      pintar();
    } finally { ocupado = false; }
  }

  /* ── Pareto de efectos con el margen de Lenth ── */
  function pareto(r) {
    const a = modelo.analisis(r.id), ef = a.ef.slice().sort((x, y) => Math.abs(y.v) - Math.abs(x.v)), mx = Math.max(a.me * 1.15, Math.abs(ef[0].v)), W = 470, H = ef.length * 21 + 34, x0 = 196, ancho = W - x0 - 52;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bk-pareto', role: 'img', 'aria-label': 'Pareto de efectos de ' + r.nombre });
    ef.forEach((e, i) => { const y = 8 + i * 21, w = Math.abs(e.v) / mx * ancho, al = e.t.length === 2 ? modelo.alias(e.t).filter(t => t.length === 2) : [];
      const nom = svg('text', { x: x0 - 8, y: y + 12, 'text-anchor': 'end', class: 'n' + (e.sig ? ' sig' : '') }); nom.textContent = (e.t.length > 2 ? e.t.split('').join('·') : modelo.nombreT(e.t)) + (al.length ? ' *' : '');
      const val = svg('text', { x: x0 + w + 5, y: y + 12, class: 'v' }); val.textContent = fmt(e.v, r.dec || 1);
      s.append(nom, svg('rect', { x: x0, y, width: Math.max(1, w), height: 15, class: e.sig ? 'sig' : 'no' }), val); });
    const xm = x0 + a.me / mx * ancho, tm = svg('text', { x: xm > W - 130 ? xm + 40 : xm + 4, y: H - 6, class: 'me', 'text-anchor': xm > W - 130 ? 'end' : 'start' }); tm.textContent = 'margen de error ' + fmt(a.me, r.dec + 1);
    s.append(svg('line', { x1: xm, x2: xm, y1: 2, y2: H - 20, class: 'me' }), tm);
    return s;
  }

  function vistaLeer() {
    const cuerpo = h('div', { class: 'bk-doc' });
    if (X.pagadas < orden.length) { cuerpo.append(h('p', { text: `Faltan ${orden.length - X.pagadas} corridas. Con la fracción incompleta no se puede estimar ningún efecto.` })); return cuerpo; }
    const zona = h('div'), lect = h('p');
    const pon = id => { const r = R.find(x => x.id === id), a = modelo.analisis(id); zona.replaceChildren(pareto(r)); const sig = a.ef.filter(e => e.sig).sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
      lect.replaceChildren(h('b', { text: 'Pasan el margen: ' }), sig.length ? sig.map(e => modelo.nombreT(e.t)).join(', ') + '.' : 'ninguno.'); };
    const seg = segmentos({ etiqueta: 'Respuesta', opciones: R.map(r => ({ id: r.id, texto: r.corto })), valor: R[0].id, al: pon });
    cuerpo.append(seg.el, zona, lect, h('p', { class: 'bk-nota' }, chip('real'), '* Interacción confundida con otra. ' + pulir(guion.experimento.alias.en_palabras)),
      h('p', { class: 'bk-nota' }, chip('pendiente'), 'El documento trae la tabla de signos de las 16 corridas, pero no sus mediciones. Estas se reconstruyeron para el curso: dan los mismos factores significativos y un óptimo casi igual al que reportó el equipo. Los márgenes de error salen aproximados.'));
    pon(R[0].id);
    /* pares confundidos que pasan el margen en alguna respuesta */
    const pares = modelo.pares.filter(p => R.some(r => modelo.analisis(r.id).ef.find(e => e.t === p.t).sig));
    cuerpo.append(h('h4', { text: 'Separar lo confundido cuesta' }), h('p', { text: `Con 8 corridas más (${8 * porCorrida} puertas) se separa un par. No alcanza para los tres.` }));
    for (const p of pares) {
      const caja = h('div', { class: 'bk-par' }), nomA = modelo.nombreT(p.t), nomB = modelo.nombreT(p.alias[0]);
      const pinta = () => { const r = X.sep[p.t];
        caja.replaceChildren(h('b', { text: `${nomA}, o ${nomB}` }),
          r ? h('div', {}, ...R.filter(x => modelo.analisis(x.id).ef.find(e => e.t === p.t).sig).map(x => { const q = r[x.id]; return h('p', { text: `${x.corto}: ${nomA} ${fmt(q.primera, x.dec || 1)}; ${nomB} ${fmt(q.segunda, x.dec || 1)}; margen ${fmt(q.me, x.dec || 1)}.` }); }),
            h('p', { class: 'bk-nota' }, chip('supuesto'), 'El proyecto real no corrió este segundo experimento. El simulador supone que la lectura del equipo era la correcta y le suma ruido.'))
            : boton({ texto: `Pagar 8 corridas para separarlas`, tam: 'chico', inactivo: quedan() < 8 * porCorrida, al: () => separar(p, pinta) })); };
      pinta(); cuerpo.append(caja);
    }
    const cf = h('div', { class: 'bk-par' });
    const pintaC = () => cf.replaceChildren(h('b', { text: 'Corrida de confirmación en el ajuste elegido' }), X.conf ? h('div', {}, h('p', { text: R.map((r, i) => `${r.corto} ${fmt(X.conf[i], r.dec)} ${r.unidad}`).join('; ') + '.' }), h('p', { class: 'bk-nota' }, chip('supuesto'), 'Simulada. El documento no trae la corrida de confirmación ni la tendencia después del cambio.'))
      : boton({ texto: `Pagar la confirmación (${porCorrida} puertas)`, tam: 'chico', inactivo: quedan() < porCorrida, al: () => { const rnd = ctx.azar(ctx.semilla() + 'conf'), e = modelo.evaluar(modelo.optimo); X.conf = e.y.map((y, i) => y + rnd.normal(0, modelo.analisis(R[i].id).pse * .6)); ctx.guardar(); pintaC(); repintar(); } }));
    pintaC(); cuerpo.append(cf);
    return cuerpo;
  }
  function separar(p, pinta) {
    if (quedan() < 8 * porCorrida) return;
    const fijos = modelo.optimo.map(v => (v >= 0 ? 1 : -1)), plan = planSeparar(modelo, p, fijos), sim = simularSeparar(modelo, p, plan, ctx.azar(ctx.semilla() + 'sep' + p.t));
    X.sep[p.t] = sim.res; ctx.guardar(); pinta(); repintar();
    REG?.evento('nota', { txt: `Segundo experimento (supuesto del curso): 8 corridas para separar ${modelo.nombreT(p.t)} de ${modelo.nombreT(p.alias[0])}.`, sello: 'analyze' });
  }

  /* ── estudio del sistema de medición ── */
  function vistaMSE() {
    const m = cfg.p3.mse, filas = ctx.mse.map(f => [f.m1, f.m2, f.m3].map(Number)), inc = m.incremento, D4 = 2.574;
    const cuerpo = h('div', { class: 'bk-doc' }), tb = h('tbody'), resumen = h('div');
    const t = h('table', { class: 'bk-tabla' }, h('thead', {}, h('tr', {}, h('th', { text: 'Puerta' }), h('th', { class: 'n', text: '1.ª' }), h('th', { class: 'n', text: '2.ª' }), h('th', { class: 'n', text: '3.ª' }), h('th', { class: 'n', text: 'Rango' }))), tb);
    const pinta = () => { tb.replaceChildren(...filas.map((f, i) => h('tr', { data: { pag: i < X.mse ? 'si' : 'no' } }, h('td', { text: String(i + 1) }), ...f.map(v => h('td', { class: 'n', text: i < X.mse ? fmt(v, 2) : '' })), h('td', { class: 'n', text: i < X.mse ? fmt(Math.max(...f) - Math.min(...f), 2) : '' }))));
      if (X.mse >= filas.length) { const rb = filas.reduce((a, f) => a + Math.max(...f) - Math.min(...f), 0) / filas.length, lcs = D4 * rb, D = lcs / inc + 1;
        resumen.replaceChildren(h('p', {}, h('b', { text: `Rango promedio ${fmt(rb, 3)}. Límite superior del rango ${fmt(lcs, 3)}. Razón de discriminación ${fmt(D, 1)}.` })),
          h('p', {}, chip('real'), pulir(m.nota_real)), h('p', {}, chip('pendiente'), 'Las 45 lecturas se reconstruyeron para el curso. Qué característica se palpó con el brazo no viene en el documento.')); ctx.colgar?.('variacion'); }
      else resumen.replaceChildren(h('p', { text: 'Tres auditores, cinco puertas cada uno, tres veces. Midan antes de gastar puertas en el experimento.' })); };
    const medir = async () => { if (ocupado) return; ocupado = true; try { while (X.mse < filas.length) { X.mse++; pinta(); ctx.palpar?.(X.mse); ctx.sonido.tocar('tic', { vol: .3 }); await new Promise(ok => setTimeout(ok, 260)); }
      ctx.guardar(); REG?.medicion?.({ instrumento: 'Brazo Faro', objetivo: 'Estudio de medición: 3 auditores, 5 puertas, 3 veces', valor: filas.length * 3, unidad: 'lecturas', quien: 'Auditores 1, 2 y 3' }); } finally { ocupado = false; } };
    cuerpo.append(h('p', { text: pulir(m.intro).replace('15 puertas, 3 mediciones cada una', '3 auditores, 5 puertas cada uno, 3 mediciones por puerta') }), boton({ texto: 'Medir las puertas con el brazo', tipo: 'prim', tam: 'chico', al: medir }), t, resumen); pinta();
    return cuerpo;
  }

  /* lo que queda del presupuesto y los botones para gastarlo: arriba de la tabla de corridas */
  function control() {
    cifraEl = h('b', { class: 'cifra bk-cifra', text: quedan() + ' puertas' }); caja = h('div', { class: 'r-fila' }); pintar();
    return h('div', { class: 'bk-doc' }, h('div', null, cifraEl, h('p', { text: `Les quedan, de ${PRES}. Cada corrida gasta ${porCorrida} puertas.` })), caja, h('p', { class: 'bk-nota' }, chip('supuesto'), 'El presupuesto es del curso. El proyecto real gastó ' + orden.length * porCorrida + ' puertas en la fracción.'));
  }
  function pintar() {
    if (!caja) return; const completo = X.pagadas >= orden.length, ver = parte === 'plan';
    caja.replaceChildren(...(completo ? [h('p', { class: 'r-nota', text: 'Las 16 corridas están pagadas.' })] : ver ? [boton({ texto: `Pagar la corrida ${X.pagadas + 1}`, tipo: 'prim', al: () => pagar(false) }), boton({ texto: 'Pagar las que faltan', al: () => pagar(true) })] : []));
  }

  function abrir(p) {
    parte = ['plan', 'leer', 'mse'].includes(p) ? p : 'plan'; tablaEl = cifraEl = caja = null;
    const vistas = { plan: ['Las 16 corridas del experimento', () => { tablaEl = tabla(); return h('div', { class: 'bk-doc' }, control(), h('div', { class: 'bk-desborda' }, tablaEl), h('p', { class: 'bk-nota' }, chip('real'), limpio(guion.experimento.diseno)), h('p', { class: 'bk-nota' }, chip('pendiente'), limpio(guion.experimento.corridas.dato) + ' El orden de esta tabla es del curso: no es el orden en que se corrieron.')); }],
      leer: ['Los efectos de las cuatro respuestas', () => h('div', { class: 'bk-doc' }, control(), vistaLeer())], mse: ['¿Sirve la medición?', vistaMSE] };
    const v = vistas[parte];
    det = ctx.hoja({ sobre: parte === 'mse' ? 'Brazo Faro' : 'Fracción de 16 tratamientos', titulo: v[0], nodo: v[1](), acciones: [{ texto: 'Terminar', tipo: 'prim', al: () => { if (!ocupado) ctx.cerrarActividad(); } }] });
  }

  return {
    /* mesa: solo la hoja. En la planta, además, el molde enseña cada corrida con sus cuatro respuestas */
    entrar(o = {}) {
      if (!o.mesa && o.parte !== 'mse') {
        resp = panelRespuestas(ctx); resp.limpiar('Paguen una corrida para ver sus cuatro respuestas.');
        cosas.push(hud.panel({ zona: 'izq-abajo', sobre: 'La corrida en el molde', titulo: 'Las cuatro respuestas', nodo: resp.el }));
        if (X.pagadas > 0) { const c = orden[X.pagadas - 1], e = modelo.evaluar(c.x); resp.poner({ y: R.map(r => c.y[r.id]), d: e.d, D: e.D }); }
      }
      abrir(o.parte);
    },
    salir() { limpiar(); resp = null; },
    pagar, abrir, presupuesto: PRES, quedan
  };
}
