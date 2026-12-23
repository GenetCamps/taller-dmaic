/* Caso Green: el gemba con todas las máquinas. El dato vive sobre cada termoformadora:
   una barra que sube con su scrap, sus paros o su temperatura. La mesa compara y decide cuál es la mejor y cuál la peor. */
import * as THREE from 'three';
import { h, pulir, segmentos } from '../kit/hud.js';
import { fmt, dinero } from './datos.js';

const METRICAS = {
  scrap: [{ id: 'scrap_usd', texto: 'Dólares', val: v => dinero(v) }, { id: 'piezas', texto: 'Piezas', val: v => v.toLocaleString('es-MX') + ' piezas' }, { id: 'pct_scrap_va', texto: 'Porcentaje', val: v => fmt(v) + ' % de su scrap' }],
  paros: [{ id: 'paros_min', texto: 'Minutos de paro', val: v => v + ' min' }, { id: 'tiempo_muerto', texto: 'Tiempo muerto', val: v => fmt(v, 2) + ' (unidad pendiente)' }],
  calor: [{ id: 'temp_media', texto: 'Promedio', val: v => fmt(v) + ' °C' }, { id: 'temp_desv', texto: 'Cuánto se mueve', val: v => fmt(v) + ' °C' }, { id: 'abajo_de_343', texto: 'Lecturas frías', val: (v, d) => `${v} de ${d.lecturas}` }]
};
let barrasG = null;

export function barras(C, tema = 'scrap') {
  const { hud, mundo, D } = C; C.cerrarActividad();
  const ms = METRICAS[tema], lista = Object.values(C.maqs);
  if (!barrasG) { barrasG = {}; const geo = new THREE.BoxGeometry(.8, 1, .5).translate(0, .5, 0);
    for (const M of lista) { const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x59616d, roughness: .5, emissive: 0xd42a2f, emissiveIntensity: 0 })); b.position.set(M.x, 2.35, M.z - .1); b.scale.y = .001; b.userData.din = true; b.castShadow = true; C.planta.add(b); const tope = new THREE.Object3D(); b.userData.tope = tope; C.planta.add(tope); barrasG[M.id] = b; } }
  let etqs = [], panel = null;
  async function poner(idm) {
    const m = ms.find(x => x.id === idm), vals = lista.map(M => M.d[m.id]), max = Math.max(...vals.filter(v => v != null));
    etqs.forEach(e => e.quitar()); etqs = [];
    const desde = lista.map(M => barrasG[M.id].scale.y), hasta = vals.map(v => (v == null ? .001 : Math.max(.03, v / max * 3.4)));
    lista.forEach((M, i) => { const b = barrasG[M.id]; b.visible = true; const top = vals[i] === max; b.material.color.set(top ? 0xd42a2f : 0xf3c318); b.material.emissiveIntensity = top ? .5 : 0; });
    await mundo.animar({ dur: C.q.has('quieto') ? .01 : 1.1, curva: 'salida', paso: e => lista.forEach((M, i) => { const b = barrasG[M.id]; b.scale.y = desde[i] + (hasta[i] - desde[i]) * e; b.userData.tope.position.set(M.x, 2.35 + b.scale.y, M.z - .1); }) });
    etqs = lista.map((M, i) => hud.etiqueta({ ancla: barrasG[M.id].userData.tope, texto: vals[i] == null ? 'sin dato' : m.val(vals[i], M.d), sub: M.d.nombre, cifra: vals[i] != null, tono: vals[i] === max ? 'rojo' : (vals[i] == null ? 'amarillo' : 'tinta'), lado: 'arriba', dist: 30 }));
    const con = lista.filter((M, i) => vals[i] != null), tot = vals.filter(v => v != null).reduce((a, b) => a + b, 0), peor = con.find((M) => M.d[m.id] === max);
    panel.poner({ titulo: tema === 'scrap' ? 'Dónde duele más' : tema === 'paros' ? 'Dónde se para más' : 'Dónde está más frío', cifra: m.id === 'scrap_usd' ? { valor: dinero(tot), tono: 'mal' } : m.id === 'piezas' ? { valor: tot.toLocaleString('es-MX') + ' piezas', tono: 'mal' } : m.id === 'paros_min' ? { valor: tot.toLocaleString('es-MX') + ' min', tono: 'mal' } : null,
      texto: `La barra más alta es la ${peor?.d.nombre}. Cambien la vista: la máquina que encabeza no es la misma en cada una.` });
    C.avance('barras:' + m.id);
  }
  const sel = segmentos({ etiqueta: 'Ver', opciones: ms.map(m => ({ id: m.id, texto: m.texto })), valor: ms[0].id, al: poner });
  const nota = tema === 'paros' ? pulir((D.esc.G03?.se_sabe || []).find(s => /Acciones que más se repiten/i.test(s.dato))?.dato || '') : pulir(D.guion.maquinas.cuantas_son?.mientras || '');
  panel = hud.panel({ zona: 'der-abajo', sobre: tema === 'scrap' ? 'Scrap por visera abierta' : tema === 'paros' ? 'Bitácora de mantenimiento' : 'Estudio térmico', titulo: '', nodo: h('div', null, sel.el, h('p', { class: 'gr-nota', text: nota })),
    acciones: [{ texto: 'Comparar las máquinas', al: () => comparar(C) }, { texto: 'Bajar las barras', tipo: 'prim', al: () => C.cerrarActividad() }] });
  C.irVista('nave', 1.8);
  poner(ms[0].id);
  C.limpiar.push(() => { panel.cerrar(); etqs.forEach(e => e.quitar()); for (const b of Object.values(barrasG)) { b.visible = false; b.scale.y = .001; } });
  C.b = { poner };
}

/* La mesa nombra la mejor y la peor. Solo ve los datos de las máquinas que ya visitó. */
export function comparar(C) {
  const { hud, D } = C; const lista = Object.values(C.maqs), vistas = C.estado.vistas || {};
  const cols = [['scrap_usd', 'Scrap, dólares', v => Math.round(v).toLocaleString('es-MX')], ['pct_scrap_va', 'Scrap, %', v => fmt(v)], ['temp_media', 'Nervadura, °C', v => fmt(v)], ['temp_desv', 'Se mueve, °C', v => fmt(v)], ['marcas_pictograma', 'Marcas', v => v], ['paros_min', 'Paros, min', v => v]];
  const tabla = h('table', { class: 'med-tabla', style: { width: '100%', borderCollapse: 'collapse', fontSize: 'var(--t-1)' } }, h('thead', null, h('tr', null, h('th', { text: 'Máquina', style: { textAlign: 'left' } }), cols.map(c => h('th', { text: c[1], style: { textAlign: 'right', padding: '4px 6px' } })))),
    h('tbody', null, lista.map(M => h('tr', { style: { borderTop: '1px solid var(--concreto-o)' } }, h('th', { text: M.d.nombre, style: { textAlign: 'left', padding: '6px 0' } }), cols.map(c => h('td', { style: { textAlign: 'right', padding: '4px 6px', fontVariantNumeric: 'tabular-nums' }, text: !vistas[M.id] ? 'visítenla' : (M.d[c[0]] == null ? 'sin dato' : c[2](M.d[c[0]])) }))))));
  const elige = (et) => { const s = h('select', { class: 'k-campo', 'aria-label': et }, h('option', { value: '', text: 'Elijan' }), lista.filter(M => M.d.enEstudio).map(M => h('option', { value: M.id, text: M.d.nombre }))); return s; };
  const sMejor = elige('La mejor'), sPeor = elige('La peor'), res = h('div');
  const est = lista.filter(M => M.d.enEstudio);
  const ext = (k, dir) => est.slice().sort((a, b) => dir * (a.d[k] - b.d[k]))[0];
  function revisar() {
    if (!sMejor.value || !sPeor.value) { hud.aviso('Elijan las dos'); return; }
    const bob = ext('scrap_usd', 1), wow = ext('scrap_usd', -1), fria = ext('temp_media', 1), mueve = ext('temp_desv', -1), marcas = ext('marcas_pictograma', -1);
    const duda = (D.esc.G05?.se_sabe || []).find(s => s.origen === 'pendiente' && /mejor por scrap/i.test(s.dato));
    res.replaceChildren(h('h3', { class: 'gr-sub', text: 'Depende de con qué la midan' }), h('ul', { class: 'k-lista' },
      h('li', { data: { ok: sMejor.value === bob.id ? 'si' : 'no' }, text: `Por dólares de scrap la mejor es la ${bob.d.nombre} y la peor la ${wow.d.nombre}. Así las llamó el proyecto.` }),
      h('li', { data: { ok: sPeor.value === wow.id ? 'si' : 'no' }, text: `La más fría es la ${fria.d.nombre}. La que más se mueve es la ${mueve.d.nombre}.` }),
      h('li', { text: `La que más marcas lleva en el pictograma es la ${marcas.d.nombre}.` })), duda ? C.listaHechos([duda]) : null);
    C.avance('comparar', `${sMejor.value}/${sPeor.value}`); C.evento('hallazgo', `Compararon máquinas: dijeron mejor ${C.maqs[sMejor.value].d.nombre} y peor ${C.maqs[sPeor.value].d.nombre}`, 'comparar');
  }
  const nodo = h('div', null, tabla, h('p', { class: 'gr-nota', text: 'Solo aparecen las cifras de las máquinas que ya visitaron.' }), h('h3', { class: 'gr-sub', text: '¿Cuál es la mejor y cuál la peor?' }),
    h('div', { style: { display: 'flex', gap: 'var(--e3)', flexWrap: 'wrap', alignItems: 'center' } }, h('label', null, 'La mejor ', sMejor), h('label', null, 'La peor ', sPeor)), res);
  const caj = C.hoja({ alto: 'lleno', sobre: 'Gemba', titulo: 'Comparar las máquinas', nodo, acciones: [{ texto: 'Revisar', tipo: 'prim', al: revisar }, { texto: 'Ver el calor sobre la nave', al: () => { caj.cerrar(); barras(C, 'calor'); } }] });
}
