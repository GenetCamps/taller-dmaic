/* Caso Green: medir como se midió. «La pieza dice dónde le duele»: primero la mesa predice, luego mide,
   y el mapa aparece sobre la placa y sobre la visera. Cada lectura la registra el kit de medición en DM_REG. */
import { h, pulir, segmentos } from '../kit/hud.js';
import { crearInstrumento } from '../kit/instrumentos.js';
import { crearGrafica } from '../kit/graficas.js';
import { ZONAS, REJILLA, colorTemp, viseraCerrada } from './maquina.js';
import { crearAmperimetro } from './extras.js';
import { fmt } from './datos.js';

const mem = { termico: {}, cursor: {} };          // lecturas de la mesa por máquina y zona
const T = ms => new Promise(r => setTimeout(r, ms));

/* tira de seis botones acomodados como la pieza: arriba T6, T4, T2; abajo T5, T3, T1 */
function tiraZonas({ max = 2, al } = {}) {
  const sel = new Set(), bots = {};
  const el = h('div', { class: 'gr-zonas', role: 'group', 'aria-label': 'Zonas de la visera, vista por la cara del espejo con el codo arriba a la derecha' },
    REJILLA.flat().map(z => (bots[z] = h('button', { type: 'button', 'aria-pressed': 'false', text: z, onclick: () => { if (sel.has(z)) sel.delete(z); else { if (sel.size >= max) { const v = [...sel][0]; sel.delete(v); bots[v].setAttribute('aria-pressed', 'false'); } sel.add(z); } bots[z].setAttribute('aria-pressed', String(sel.has(z))); al?.([...sel]); } }))));
  return { el, sel, bots };
}

/* ───────────── estudio térmico de la nervadura ───────────── */
export async function estudioTermico(C, idMaq = null) {
  const { hud, D } = C; C.cerrarActividad();
  const M = C.activar(idMaq || (C.activa && C.maqs[C.activa].d.temps ? C.activa : Object.values(C.maqs).find(m => m.d.temps)?.id));
  if (!M || !M.d.temps) { hud.aviso({ titulo: 'Esta máquina no entró al estudio térmico', texto: 'No hay lecturas de su nervadura en los datos del proyecto.', tono: 'alerta' }); return; }
  const u = M.u, d = M.d, lect = mem.termico[M.id] = mem.termico[M.id] || {};
  if (!u.enRayosX()) u.rayosX(true); if (!u.enCiclo) { if (!u.visera) u.cargar(); u.pose('libre'); }
  C.apartar(M); C.irVista('pieza:' + M.id, 1.4);
  const anc = z => u.visera?.userData.anclas[z] || u.anclasNido[z], lado = z => (REJILLA[0].includes(z) ? 'arriba' : 'abajo'), dist = z => 58 + REJILLA.flat().indexOf(z) % 3 * 26;
  const laser = crearInstrumento('pirometro', { nombre: D.instrumentos.laser?.nombre || 'Termómetro láser', semilla: 'laser|' + M.id });
  const contacto = crearInstrumento('termopar', { nombre: D.instrumentos.pantalla?.nombre || 'Termómetro de pantalla', semilla: 'contacto|' + M.id });
  const amp = crearAmperimetro({ nombre: D.instrumentos.amperaje?.nombre || 'Medidor de amperaje', nota: pulir(D.instrumentos.amperaje?.pendiente || '') });
  let cual = 'laser', pred = [], puntos = [], etqs = {}, panel = null;
  const banco = h('div', { class: 'gr-ins' });
  const montar = () => { banco.replaceChildren(); if (cual === 'amp') banco.append(amp.el); else (cual === 'laser' ? laser : contacto).montar(banco, { tema: 'vidrio', compacto: true, sinBoton: true }); };
  const pintar = () => {
    const temps = Object.fromEntries(ZONAS.map(z => [z, lect[z]?.t ?? null]));
    u.calor(temps, { min: D.minimo, max: D.maximo, muertas: d.muertas.filter(z => lect[z]?.amp === 0) });
    u.visera?.userData.pintarMapa(Object.fromEntries(ZONAS.filter(z => lect[z]?.t != null).map(z => [z, { color: colorTemp(lect[z].t, D.minimo, D.maximo), anillo: pred.includes(z) }])));
  };
  // cada lectura sale de las tomadas en el sitio para esa máquina y zona, si coinciden con la cifra del guion; si no, manda el guion
  const verdad = z => { const L = d.lecturas_zona?.[z], g0 = d.temps[z]; if (L?.length && Math.abs(L.reduce((a, l) => a + l.t, 0) / L.length - g0) <= 5) { const k = (mem.cursor[M.id + z] = (mem.cursor[M.id + z] ?? -1) + 1) % L.length; return L[k].t; } return g0; };

  async function medir(z) {
    const nombre = `${d.nombre}, zona ${z}`;
    if (cual === 'amp') {
      const muerta = d.muertas.includes(z); await amp.medir({ nombre, valor: muerta ? 0 : null });
      lect[z] = { ...(lect[z] || {}), amp: muerta ? 0 : null };
      etqs[z]?.quitar(); etqs[z] = hud.etiqueta({ ancla: anc(z), lado: lado(z), texto: muerta ? '0.0 A' : (lect[z].t != null ? `${fmt(lect[z].t, 0)} °C` : z), sub: muerta ? `${z}: 0 A en la hoja del estudio. Pendiente confirmar que sea zona fría` : `${z}: amperaje sin dato en el sitio`, cifra: true, tono: muerta ? 'rojo' : 'tinta', dist: dist(z) });
    } else {
      const ins = cual === 'laser' ? laser : contacto;
      const lec = await ins.medir({ nombre, verdad: verdad(z), ancho: 60, ambiente: 28 }, { rapido: C.q.has('quieto'), operador: { nombre: '', sesgo: 0, ruido: 0 } });
      lect[z] = { ...(lect[z] || {}), t: lec.valor };
      const frio = D.minimo != null && lec.valor < D.minimo;
      etqs[z]?.quitar(); etqs[z] = hud.etiqueta({ ancla: anc(z), lado: lado(z), texto: `${fmt(lec.valor, 0)} °C`, sub: frio ? `${z}: ${fmt(D.minimo - lec.valor, 0)} °C abajo del mínimo` : `${z}: arriba del mínimo`, cifra: true, tono: frio ? 'rojo' : 'tinta', dist: dist(z) });
    }
    puntos.find(p => p.z === z)?.pt.estado('visto'); pintar(); avance();
  }
  function avance() {
    const n = ZONAS.filter(z => lect[z]?.t != null).length;
    if (n < ZONAS.length) { panel.poner({ titulo: `Van ${n} de ${ZONAS.length} zonas`, avance: n / ZONAS.length }); return; }
    const ord = ZONAS.slice().sort((a, b) => lect[a].t - lect[b].t), frias = ord.slice(0, 2), abajo = ZONAS.filter(z => lect[z].t < D.minimo).length;
    const atino = pred.filter(z => frias.includes(z)).length;
    panel.poner({ sobre: `${d.nombre}: la pieza dice dónde le duele`, titulo: `Las más frías: ${frias.join(' y ')}`, avance: 1,
      texto: `${abajo} de ${ZONAS.length} zonas quedaron abajo de ${D.minimo} °C. Ustedes dijeron ${pred.join(' y ') || 'nada'}: ${atino === 2 ? 'le atinaron a las dos' : atino === 1 ? 'le atinaron a una' : 'la pieza dice otra cosa'}.` });
    panel.golpe?.(); C.avance('termico', { ...(C.estado.termico || {}), [M.id]: true });
    C.evento('hallazgo', `Estudio térmico en la ${d.nombre}: las zonas más frías fueron ${frias.join(' y ')}`, 'termico:' + M.id);
  }
  function tabla() {
    const ids = Object.keys(mem.termico).filter(id => ZONAS.some(z => mem.termico[id][z]?.t != null)), nodo = h('div');
    const caj = C.hoja({ alto: 'lleno', sobre: 'Estudio térmico', titulo: 'Lo que llevan medido', nodo, acciones: [{ texto: 'Seguir midiendo', tipo: 'prim', al: () => caj.cerrar() }] });
    crearGrafica('calor', nodo, { tema: 'papel', titulo: 'Temperatura de la nervadura', unidad: '°C', decimales: 0, umbral: D.minimo, sentido: 'menor', nombres: { mal: 'Abajo del mínimo', bien: 'Arriba del mínimo' },
      datos: { filas: ids.map(id => C.maqs[id].d.nombre), columnas: ZONAS, valores: ids.map(id => ZONAS.map(z => mem.termico[id][z]?.t ?? null)) } });
    nodo.append(h('p', { class: 'gr-nota', text: 'Cada cifra es el promedio de esa zona en el estudio térmico del proyecto; solo en algunas máquinas el sitio guarda las lecturas sueltas. La temperatura de ajuste de la receta es otra hoja y no cuadra con este estudio: pendiente de aclarar.' }));
  }
  function fase2() {
    C.avance('prediccion_termica', pred.join(','));
    panel.cerrar();
    const sel = segmentos({ etiqueta: 'Instrumento', opciones: [{ id: 'laser', texto: 'Láser' }, { id: 'contacto', texto: 'De pantalla' }, { id: 'amp', texto: 'Amperaje' }], valor: cual, al: id => { cual = id; montar(); } });
    panel = hud.panel({ zona: 'der-abajo', sobre: `${d.nombre}: midan las seis zonas`, titulo: `Van 0 de ${ZONAS.length} zonas`, avance: 0, nodo: h('div', null, sel.el, banco),
      acciones: [{ texto: 'Ver la tabla', al: tabla }, { texto: 'Medir otra máquina', al: otra }, { texto: 'Terminar', tipo: 'prim', al: () => C.cerrarActividad() }] });
    montar();
    puntos = ZONAS.map(z => ({ z, pt: hud.punto({ ancla: anc(z), titulo: 'Zona ' + z, estado: lect[z]?.t != null ? 'visto' : 'nuevo', al: () => medir(z) }) }));
    pintar(); if (ZONAS.some(z => lect[z]?.t != null)) avance();
  }
  function otra() {
    const lista = Object.values(C.maqs).filter(m => m.d.temps);
    const nodo = h('ol', { class: 'gr-ruta' }, lista.map(m => h('li', null, h('button', { type: 'button', onclick: () => { caj.cerrar(); estudioTermico(C, m.id); } }, h('b', { text: m.d.nombre.replace(/^TF-?/, '') }), h('span', { text: 'Termoformadora ' + m.d.nombre }), h('small', { text: C.estado.termico?.[m.id] ? 'medida' : '' })))));
    const caj = hud.detalle({ lado: 'izq', sobre: 'Estudio térmico', titulo: '¿Cuál sigue?', nodo });
  }
  const tira = tiraZonas({ max: 2, al: s => { pred = s; } });
  panel = hud.panel({ zona: 'der-abajo', sobre: `${d.nombre}: primero predigan`, titulo: '¿Qué dos zonas creen que están más frías?',
    texto: 'Márquenlas antes de sacar el termómetro. Cada zona de la visera cerrada corresponde a un tramo de la nervadura que la selló.', nodo: h('div', null, tira.el, h('p', { class: 'gr-nota', text: 'Cómo caen las seis zonas sobre la placa es un supuesto del modelo: no está dibujado en los documentos.' })),
    acciones: [{ texto: 'Ya predijimos, a medir', tipo: 'prim', al: () => { if (pred.length < 1) { hud.aviso('Marquen al menos una zona'); return; } fase2(); } }] });
  C.limpiar.push(() => { panel?.cerrar(); puntos.forEach(p => p.pt.quitar()); Object.values(etqs).forEach(e => e.quitar()); laser.destruir(); contacto.destruir(); u.mapaCalor.visible = false; u.visera?.userData.pintarMapa(null, { visible: false }); if (u.enRayosX()) u.rayosX(false); if (!u.enCiclo) u.pose('reposo'); C.apartar(M, false); });
  C.t = { medir, fase2, pred: z => { pred = z; } };
}

/* ───────────── pictograma: dónde cae el defecto ───────────── */
let silueta = null;
export async function pictograma(C) {
  const { hud, D, mundo } = C; C.cerrarActividad();
  const pic = D.picto, m = C.mesaCalidad;
  if (!silueta) { silueta = viseraCerrada({ tela: '#b4b6b9' }); silueta.scale.setScalar(2.1); silueta.position.set(m.x, m.y + .004, m.z - .2); C.planta.add(silueta); }
  silueta.visible = true; silueta.userData.pintarMapa(Object.fromEntries(ZONAS.map(z => [z, { texto: z }])));
  C.volar({ p: [m.x, 2.25, m.z + .75], t: [m.x, .9, m.z - .02] });
  if (!pic) { const p0 = hud.panel({ zona: 'der-abajo', titulo: 'El conteo del pictograma está pendiente', texto: 'No se encontró el conteo por zona en los datos del proyecto.', cerrable: true }); C.limpiar.push(() => { p0.cerrar(); silueta.visible = false; }); return; }
  let pred = [], panel = null, etqs = [];
  const tira = tiraZonas({ max: 2, al: s => { pred = s; silueta.userData.pintarMapa(Object.fromEntries(ZONAS.map(z => [z, { texto: z, anillo: s.includes(z) }]))); } });
  async function contar() {
    if (!pred.length) { hud.aviso('Marquen al menos una zona'); return; }
    C.avance('prediccion_picto', pred.join(','));
    panel.poner({ sobre: 'Formato de pictograma', titulo: 'Una marca por cada defecto', texto: 'Las marcas caen donde apareció cada defecto.', nodo: null, acciones: [] });
    await mundo.animar({ dur: C.q.has('quieto') ? .05 : 4.5, curva: 'lineal', paso: e => {
      silueta.userData.pintarMapa(Object.fromEntries(ZONAS.map(z => [z, { marcas: Math.round((pic.zonas[z] || 0) * e), anillo: pred.includes(z) }])));
    } });
    const ord = ZONAS.slice().sort((a, b) => (pic.zonas[b] || 0) - (pic.zonas[a] || 0)), dos = ord.slice(0, 2), suma = dos.reduce((a, z) => a + pic.zonas[z], 0);
    etqs = ord.map((z, k) => hud.etiqueta({ ancla: silueta.userData.anclas[z], texto: String(pic.zonas[z] || 0), sub: z, cifra: true, tono: k < 2 ? 'rojo' : 'tinta', dist: 60 + k * 8 }));
    const atino = pred.filter(z => dos.includes(z)).length;
    try { window.DM_REG?.medicion({ instrumento: D.instrumentos.pictograma?.nombre || 'Formato de pictograma', objetivo: 'Marcas por zona de la visera', valor: pic.total, unidad: 'marcas' }); } catch (e) { /* nada */ }
    const lados = pic.lados ? ` Por lado: ${pic.lados.izq} izquierdas y ${pic.lados.der} derechas.` : '';
    const nodo = h('p', { class: 'gr-nota', text: pulir((C.D.esc.G05?.decision?.alternativas || []).find(a => /m[aá]quinas/i.test(a.opcion))?.que_habria_pasado || '') });
    panel.poner({ sobre: `${pic.total} marcas sobre la silueta`, titulo: `${dos.join(' y ')} juntan ${suma} de ${pic.total}`, cifra: { valor: Math.round(suma / pic.total * 100) + ' %', tono: 'mal' },
      texto: `Ustedes dijeron ${pred.join(' y ')}: ${atino === 2 ? 'le atinaron a las dos' : atino === 1 ? 'le atinaron a una' : 'la pieza dice otra cosa'}. Un defecto con domicilio apunta a una causa con domicilio.${lados}`, nodo,
      acciones: [{ texto: 'Terminar', tipo: 'prim', al: () => C.cerrarActividad() }] });
    panel.golpe?.(); C.evento('hallazgo', `Pictograma: ${dos.join(' y ')} juntan ${suma} de ${pic.total} marcas`, 'picto');
  }
  panel = hud.panel({ zona: 'der-abajo', sobre: 'Antes de ver un solo dato', titulo: '¿En qué dos zonas creen que cae el defecto?', texto: 'La visera está vista por la cara del espejo, con el codo arriba a la derecha.', nodo: tira.el,
    acciones: [{ texto: 'Ya predijimos, a contar', tipo: 'prim', al: contar }] });
  C.limpiar.push(() => { panel?.cerrar(); etqs.forEach(e => e.quitar()); silueta.visible = false; });
  C.p = { contar, pred: z => { pred = z; } };
}

/* ───────────── caja de instrumentos del caso ───────────── */
export function abrirCaja(C) {
  const { hud, D } = C;
  const ir = (f) => () => { caj.cerrar(); f(); };
  const usos = { laser: ['Medir la nervadura', () => estudioTermico(C)], pantalla: ['Medir la nervadura', () => estudioTermico(C)], amperaje: ['Buscar la resistencia sin corriente', () => estudioTermico(C)], pictograma: ['Marcar la silueta', () => pictograma(C)],
    escala: ['Calificar viseras', () => C.modulo('estudios').then(m => m.estudioMedicion(C))], vernier: ['Medir el gap en el experimento', () => C.modulo('doe').then(m => m.abrir(C, 'correr'))], jalon: ['Jalar en el experimento', () => C.modulo('doe').then(m => m.abrir(C, 'correr'))],
    cmm: ['Medir el plato', () => C.modulo('estudios').then(m => m.metrologia(C))], scrap: ['Levantar el scrap', () => C.modulo('gemba').then(m => m.barras(C, 'scrap'))], bitacora: ['Leer los paros', () => C.modulo('gemba').then(m => m.barras(C, 'paros'))], archard: ['Ver el desgaste', () => C.modulo('estudios').then(m => m.desgaste(C))] };
  const nodo = h('div', null, Object.values(D.instrumentos).map(i => h('div', { class: 'gr-med' }, h('b', { text: pulir(i.nombre) }), h('span', { text: `Mide: ${pulir(i.mide || '')}${i.unidad ? '. Unidad: ' + pulir(i.unidad) : ''}` }), h('span', { text: pulir(i.como_se_usa || '') }),
    i.pendiente ? h('em', { text: 'Pendiente: ' + pulir(i.pendiente) }) : null, usos[i.id] ? h('div', null, h('button', { type: 'button', class: 'k-btn k-btn--chico', text: usos[i.id][0], onclick: ir(usos[i.id][1]) })) : null)));
  const caj = C.hoja({ alto: 'lleno', sobre: 'Con qué se midió en el proyecto', titulo: 'Instrumentos', nodo });
}
