/* Caso Black. Portafolio y Finanzas: la pérdida que justificó el proyecto, la detección (Pugh),
   las 5 preguntas de cero defectos antes y después, el beneficio duro y virtual, y la expansión.
   Las cifras se leen de privado/ak_config.json y privado/guion_black.json. */
import { h, boton, segmentos } from '../kit/hud.js';
import { DISP } from '../kit/materiales.js';
import { fmt } from './modelo.js';
import { chip, dato, limpio } from './historia.js';

const dinero = v => '$' + fmt(v, 0);

export function crearFinanzas(ctx) {
  const { hud, cfg, guion, REG } = ctx, S = ctx.estado;
  let det = null, parte = 'portafolio';
  const limpiar = () => { const d = det; det = null; d?.cerrar(); };
  /* aquí solo sale lo que ya preguntaron: lo demás se junta caminando */
  const sabidos = e => { const n = ctx.juntados(e.id), m = e.se_sabe.length; return h('div', { class: 'bk-doc' }, n.length > 0 && h('ul', { class: 'bk-datos' }, n.map(i => dato(e.se_sabe[i]))), n.length < m && h('p', { class: 'r-nota', text: `Llevan ${n.length} de ${m} datos de esta escena. Lo demás lo tiene la gente en la planta.` })); };
  const esc = id => guion.escenas.find(e => e.id === id);

  /* ── la pizarra del rincón de calidad ── */
  ctx.pintarPizarra = id => {
    const p0 = cfg.p0, bc = cfg.p6.bc, modo = id === 'B11' || id === 'bc' ? 'bc' : 'perdida';
    ctx.pizarra.userData.pintar?.((x, w, hh) => {
      x.fillStyle = '#f4f5f2'; x.fillRect(0, 0, w, hh); x.fillStyle = '#1F2630'; x.fillRect(0, 0, w, hh * .16); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `700 ${hh * .08}px ${DISP}`;
      x.fillText(modo === 'bc' ? 'Beneficio contra costo' : 'Tablero de pérdidas. Espumadora A', w * .03, hh * .085);
      const base = hh * .84, alto = hh * .5;
      if (modo === 'perdida') { const d = p0.paros_mes, mx = Math.max(...d.map(v => v[1])), bw = w * .5 / d.length;
        d.forEach(([mes, v], i) => { const bh = v / mx * alto, bx = w * .05 + i * bw * 1.15; x.fillStyle = v > mx * .4 ? '#D42A2F' : '#59616D'; x.fillRect(bx, base - bh, bw, bh); x.fillStyle = '#1F2630'; x.font = `600 ${hh * .05}px ${DISP}`; x.fillText(mes, bx, base + hh * .05); x.fillText(fmt(v, 0), bx, base - bh - hh * .035); });
        x.fillStyle = '#59616D'; x.font = `500 ${hh * .05}px ${DISP}`; x.fillText('Paros menores por mes, minutos', w * .05, hh * .23);
        x.fillStyle = '#D42A2F'; x.font = `700 ${hh * .13}px ${DISP}`; x.fillText(dinero(p0.perdida_usd), w * .68, hh * .42); x.fillStyle = '#1F2630'; x.font = `500 ${hh * .05}px ${DISP}`; x.fillText('dólares atacables', w * .68, hh * .53); x.fillText('Renglón abierto', w * .68, hh * .3);
        x.fillText('Meta: bajar ' + p0.meta_pct + '%', w * .68, hh * .66); x.fillText('en ' + p0.meses_meta + ' meses', w * .68, hh * .73);
      } else { const items = [['Duro', bc.duro, '#2E9461'], ['Virtual', bc.virtual, '#8fa3b8'], ['Costo', bc.costo, '#D42A2F']], mx = Math.max(...items.map(i => i[1]));
        items.forEach(([n, v, c], i) => { const bh = Math.max(4, v / mx * alto), bx = w * .08 + i * w * .17; x.fillStyle = c; x.fillRect(bx, base - bh, w * .12, bh); x.fillStyle = '#1F2630'; x.font = `600 ${hh * .05}px ${DISP}`; x.fillText(n, bx, base + hh * .05); x.fillText(dinero(v), bx, base - bh - hh * .035); });
        x.fillStyle = '#1F2630'; x.font = `700 ${hh * .2}px ${DISP}`; x.fillText(String(bc.bc), w * .7, hh * .45); x.font = `500 ${hh * .05}px ${DISP}`; x.fillText('beneficio entre costo', w * .7, hh * .6); }
    });
  };
  ctx.pintarPizarra('B01');

  function portafolio() {
    const e = esc('B01'), p0 = cfg.p0;
    return h('div', { class: 'bk-doc' },
      h('p', { class: 'bk-grande' }, h('b', { class: 'cifra', text: dinero(p0.perdida_usd) }), ' dólares atacables. ', h('b', { class: 'cifra', text: fmt(p0.paro_min, 0) }), ' minutos de paros menores.'),
      h('table', { class: 'bk-tabla' }, h('thead', {}, h('tr', {}, h('th', { text: 'Mes' }), h('th', { class: 'n', text: 'Paros menores, min' }))), h('tbody', {}, p0.paros_mes.map(([m, v]) => h('tr', { data: { pag: 'si' } }, h('td', { text: m }), h('td', { class: 'n', text: fmt(v, 2) }))))),
      h('h4', { text: 'Lo que ya saben de esta pérdida' }), sabidos(e),
      h('p', {}, chip('pendiente'), 'El documento solo trae el renglón abierto. Los otros nueve renglones de la matriz no vienen.'),
      h('h4', { text: 'El tema, con las cinco letras' }), h('p', {}, chip('supuesto'), 'Las cinco letras las redactó el curso a partir del tema del proyecto. No vienen así en el documento.'), h('ul', { class: 'bk-datos' }, p0.smart.map(s => h('li', {}, h('b', { text: s[1] + '. ' }), limpio(s[2])))));
  }

  function control() {
    const pg = cfg.p5.pugh, pesos = pg.criterios.map(() => 1), tot = h('div');
    const pinta = () => { const t = pg.opciones.map(o => o.s.reduce((a, v, i) => a + v * pesos[i], 0)), g = t.indexOf(Math.max(...t));
      tot.replaceChildren(...pg.opciones.map((o, i) => h('div', { class: 'bk-barra', data: { gana: i === g ? 'si' : 'no' } }, h('span', { text: limpio(o.nom) }), h('i', { style: { '--p': t[i] / Math.max(...t) } }), h('b', { class: 'cifra', text: fmt(t[i], 2) })))); };
    const ctl = h('div', { class: 'bk-pesos' }, pg.criterios.map((c, i) => { const r = h('input', { type: 'range', min: 0, max: 2, step: .25, value: 1, 'aria-label': 'Peso de ' + c }); r.addEventListener('input', () => { pesos[i] = +r.value; pinta(); S.finanzas.pugh = true; ctx.guardar(); }); return h('label', {}, h('span', { text: c }), r); }));
    pinta();
    const q5 = cfg.p5.q5;
    return h('div', { class: 'bk-doc' }, h('h4', { text: 'Cómo se van a enterar: matriz de Pugh' }), tot, h('p', { class: 'bk-nota', text: 'Muevan el peso de cada criterio y vean si cambia la que gana.' }), ctl, h('p', {}, chip('real'), 'Las calificaciones de cada celda son las del proyecto, ya ponderadas. Con todos los pesos en 1 gana la opción que eligió el equipo.'),
      h('h4', { text: 'Las 5 preguntas de cero defectos, antes y después' }),
      h('div', { class: 'bk-q5' }, q5.map(x => h('div', { class: 'bk-q5__f' }, h('span', { text: limpio(x.q) }), h('span', { class: 'bk-q5__n' }, [1, 2, 3, 4, 5].map(n => h('i', { data: { e: n <= x.antes ? 'antes' : n <= x.despues ? 'despues' : 'falta' } }))), h('b', { class: 'cifra', text: x.antes + ' a ' + x.despues })))),
      h('p', {}, chip('real'), limpio(cfg.p7.brecha)),
      boton({ texto: 'Ya las revisamos', tam: 'chico', al: () => { ctx.colgar?.('qfod'); S.finanzas.control = true; ctx.guardar(); hud.aviso({ texto: 'Anotado: detección y cero defectos.', tono: 'ok' }); } }));
  }

  function beneficio() {
    const bc = cfg.p6.bc, e = esc('B11'), salida = h('div');
    const ops = [{ id: 'total', texto: 'Todo junto' }, { id: 'duro', texto: 'Solo duro' }, { id: 'ambos', texto: 'Los dos, separados' }];
    const pon = id => { const txt = { total: `Presentan ${dinero(bc.beneficio)} contra ${dinero(bc.costo)}: B/C de ${fmt(bc.beneficio / bc.costo, 1)}. Finanzas va a preguntar cuánto de eso se ve en el presupuesto.`,
      duro: `Presentan ${dinero(bc.duro)} contra ${dinero(bc.costo)}: B/C de ${fmt(bc.duro / bc.costo, 1)}. Es defendible renglón por renglón, pero dejan fuera el tiempo liberado.`,
      ambos: `Duro ${dinero(bc.duro)}, que se ve en el presupuesto, y virtual ${dinero(bc.virtual)}, que es tiempo liberado. Juntos dan el B/C de ${bc.bc} que reporta la hoja. Así lo pide un buen caso.` }[id];
      salida.replaceChildren(h('p', { text: txt })); ctx.pintarPizarra('bc'); S.finanzas.bc = id; ctx.guardar(); if (id === 'ambos') ctx.colgar?.('bc'); };
    const seg = segmentos({ etiqueta: 'Qué número defienden', opciones: ops, valor: S.finanzas.bc || 'total', al: pon });
    const mx = Math.max(bc.duro, bc.virtual, bc.costo);
    const cuerpo = h('div', { class: 'bk-doc' },
      ...[['Beneficio duro', bc.duro, 'si'], ['Beneficio virtual', bc.virtual, 'no'], ['Costo', bc.costo, 'mal']].map(([n, v, g]) => h('div', { class: 'bk-barra', data: { gana: g } }, h('span', { text: n }), h('i', { style: { '--p': v / mx } }), h('b', { class: 'cifra', text: dinero(v) }))),
      h('h4', { text: '¿Con qué número se paran frente a Finanzas?' }), seg.el, salida, h('p', {}, chip('supuesto'), limpio(cfg.p6.intro)),
      h('h4', { text: 'Lo que ya saben del beneficio' }), sabidos(e));
    if (S.finanzas.bc) pon(S.finanzas.bc);
    return cuerpo;
  }

  function expansion() { const e = esc('B12');
    return h('div', { class: 'bk-doc' }, h('h4', { text: 'Lo que ya saben de la expansión' }), sabidos(e), h('h4', { text: 'Lo que falta' }), h('ul', { class: 'bk-datos' }, guion.estado_real.falta.map(dato)), h('p', {}, chip('pendiente'), limpio(guion.estado_real.no_inventar))); }

  const PARTES = { portafolio: ['Portafolio', 'Por qué este proyecto', portafolio], control: ['Plan de control', 'Detección y cero defectos', control], bc: ['Finanzas', 'Beneficio duro y virtual', beneficio], expansion: ['Paso 7', 'Estandarizar y expandir', expansion] };
  function abrir(p) { parte = PARTES[p] ? p : 'portafolio'; const P = PARTES[parte];
    ctx.pintarPizarra(parte === 'bc' ? 'bc' : 'B01');
    det = ctx.hoja({ sobre: P[0], titulo: P[1], nodo: P[2](), acciones: [{ texto: 'Terminar', tipo: 'prim', al: () => ctx.cerrarActividad() }] });
    if (parte === 'portafolio') { ctx.colgar?.('perdidas'); } }

  return {
    entrar(o = {}) {
      abrir(o.parte || parte);
      REG?.evento('etapa', { que: 'Portafolio y finanzas', valor: PARTES[parte][1], clave: 'black:fin:' + parte });
    },
    salir() { limpiar(); }, abrir
  };
}
