/* Caso Green: lo que queda. Estudio de medición con la escala de gap, metrología del plato en la máquina de coordenadas,
   desgaste de la nervadura, plan de control con su carta y el estado real del proyecto.
   Las cifras salen de privado/ al momento. Lo que el proyecto no documenta se dice como pendiente; no se rellena. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat } from '../kit/materiales.js';
import { h, pulir, segmentos, deslizador } from '../kit/hud.js';
import { crearGrafica } from '../kit/graficas.js';
import * as E from '../kit/estad.js';
import { viseraCerrada } from './maquina.js';
import { crearCMM } from './extras.js';
import { cargarJalonRutina, fmt, dinero } from './datos.js';

const hechos = (C, id, re) => (C.D.esc[id]?.se_sabe || []).filter(s => re.test(s.dato));
const reg = m => { try { window.DM_REG?.medicion(m); } catch (e) { /* nada */ } };

/* ───────────── estudio de medición: la escala de gap de 1 a 4 con dos evaluadores de la mesa ───────────── */
let lote = null;
export function estudioMedicion(C) {
  const { hud, D } = C; C.cerrarActividad();
  const m = C.mesaCalidad, GAPS = [0, 6, 1.5, 11, 3, 0.6];       // piezas del curso: supuesto, se dice en pantalla
  if (!lote) lote = GAPS.map((gp, k) => { const v = viseraCerrada({ tela: '#8d9096', gapMm: gp }); v.scale.setScalar(.6); v.position.set(m.x - .66 + (k % 3) * .5, m.y + .004, m.z - .32 + Math.floor(k / 3) * .34); v.rotation.x = -.0; C.planta.add(v); return v; });
  lote.forEach(v => { v.visible = true; });
  C.volar({ p: [m.x - .1, 2.1, m.z + .95], t: [m.x - .1, .9, m.z - .1] });
  const escala = hechos(C, 'G06', /^Escala del gap score/i)[0];
  const notas = [[], []]; let quien = 0, etqs = [], puntos = [], panel = null;
  const titulo = () => `Evaluador ${quien + 1}: califiquen las seis`;
  function calificar(k) {
    const bots = h('div', { class: 'gr-zonas', style: { gridTemplateColumns: 'repeat(4, 1fr)' } }, [1, 2, 3, 4].map(n => h('button', { type: 'button', text: String(n), onclick: () => { md.cerrar(n); } })));
    const md = hud.modal({ titulo: `Visera ${k + 1}: ¿qué nivel de gap le dan?`, texto: pulir(escala?.dato || ''), nodo: bots, cerrable: true, acciones: [] });
    md.fin.then(n => { if (!n) return; notas[quien][k] = n; reg({ instrumento: D.instrumentos.escala?.nombre || 'Escala de gap de 1 a 4', objetivo: `Visera ${k + 1}`, valor: n, unidad: 'nivel', quien: 'Evaluador ' + (quien + 1) });
      puntos[k].estado('visto'); const van = notas[quien].filter(Boolean).length; panel.poner({ titulo: titulo(), avance: van / 6 }); if (van === 6) sigue(); });
  }
  function sigue() {
    if (quien === 0) { quien = 1; puntos.forEach(p => p.estado('nuevo')); panel.poner({ sobre: 'Ahora el segundo, sin ver al primero', titulo: titulo(), avance: 0, texto: 'El primer evaluador voltea a otro lado. Sus calificaciones están guardadas y no se ven.' }); return; }
    puntos.forEach(p => p.quitar()); puntos = [];
    const pares = GAPS.map((_, k) => [notas[0][k], notas[1][k]]), igual = pares.filter(p => p[0] === p[1]).length;
    etqs = pares.map((p, k) => hud.etiqueta({ ancla: lote[k].userData.canto, texto: `${p[0]} y ${p[1]}`, sub: `Visera ${k + 1}`, cifra: true, tono: p[0] === p[1] ? 'tinta' : 'rojo', lado: k < 3 ? 'arriba' : 'abajo', dist: 50 }));
    let icc = null; try { icc = E.icc(pares); } catch (e) { /* sin variación */ }
    const v = icc && icc.icc2;
    const nodo = h('div', null, C.listaHechos([...hechos(C, 'G06', /Estudio por atributos|intraclase|vernier: 5 piezas|Jalón de rutina|core break/i), ...hechos(C, 'G06', /^Si el estudio previo/i)]),
      h('p', { class: 'gr-nota', text: 'Las seis viseras de esta mesa son piezas del curso (supuesto). Las cifras de arriba son las del estudio real.' }));
    panel.poner({ sobre: 'Su estudio contra el del proyecto', titulo: `Coincidieron en ${igual} de 6`, avance: 1, cifra: v != null && isFinite(v) ? { valor: 'ICC ' + fmt(v, 2), tono: v >= .75 ? 'ok' : 'alerta' } : null,
      texto: D.msa ? `En el proyecto, ${D.msa.evaluadores} evaluadores calificaron ${D.msa.piezas} viseras y coincidieron en ${D.msa.coinciden}.${D.icc ? ' Su correlación intraclase promedió ' + fmt(D.icc.promedio, 2) + '.' : ''}` : '', nodo,
      acciones: [{ texto: 'Ver el jalón de rutina', al: jalon }, { texto: 'Terminar', tipo: 'prim', al: () => C.cerrarActividad() }] });
    C.avance('msa', `${igual} de 6`); C.colgar('rr'); C.evento('hallazgo', `Estudio de medición de la mesa: coincidieron en ${igual} de 6 viseras`, 'msa');
  }
  async function jalon() {
    const nodo = h('div'), caj = C.hoja({ alto: 'lleno', sobre: 'Lo que se mide todos los días', titulo: 'El jalón de rutina', nodo, acciones: [{ texto: 'Volver a la mesa', tipo: 'prim', al: () => caj.cerrar() }] });
    const datos = await cargarJalonRutina();
    if (datos && D.spec) { const y = datos.map(a => a[0]); crearGrafica('histograma', nodo, { tema: 'papel', titulo: 'Jalón de rutina, punto 1', unidad: 'N', lie: D.spec.lie, datos: y }); nodo.append(h('p', { class: 'gr-nota', text: `${y.length.toLocaleString('es-MX')} renglones de una de las hojas de captura. Abajo de ${D.spec.lie} N: ${y.filter(v => v < D.spec.lie).length}.` })); }
    else nodo.append(h('p', { class: 'gr-nota', text: 'No se pudo leer la hoja de captura del jalón.' }));
    nodo.append(C.listaHechos(hechos(C, 'G06', /Jalón de rutina|core break|estudio previo del jalón/i)), h('p', { text: 'Una medida que nunca falla no está viendo el defecto. Este jalón rompe el núcleo; el sello que se abre es otro.' }));
  }
  puntos = lote.map((v, k) => hud.punto({ ancla: v.userData.canto, n: k + 1, titulo: `Calificar la visera ${k + 1}`, al: () => calificar(k) }));
  panel = hud.panel({ zona: 'der-abajo', sobre: 'Escala de gap de 1 a 4', titulo: titulo(), avance: 0, texto: 'Dos personas de la mesa califican las mismas seis viseras, cada una sin ver a la otra. Empieza la primera.', nodo: escala ? h('p', { class: 'gr-nota', text: pulir(escala.dato) }) : null,
    acciones: [{ texto: 'Terminar', al: () => C.cerrarActividad() }] });
  C.limpiar.push(() => { panel.cerrar(); puntos.forEach(p => p.quitar()); etqs.forEach(e => e.quitar()); lote.forEach(v => { v.visible = false; }); });
  C.m = { poner: (q, arr) => { quien = q; arr.forEach((n, k) => { notas[q][k] = n; }); sigue(); }, calificar, jalon };
}

/* ───────────── metrología: el plato de carga en la máquina de coordenadas ───────────── */
let cmm3d = null;
function armarCMM(C) {
  const g = P.grupo('cmm', C.planta, { din: true }), x = C.metrologia.x, z = C.metrologia.z; g.position.set(x, 0, z);
  P.caja(1.3, .7, .9, mat.aceroOsc, 0, .35, 0, g); P.caja(1.36, .1, .96, mat.fierro || mat.aceroOsc, 0, .75, 0, g);                 // base y mesa de granito
  const puente = P.grupo('puente', g, { din: true });
  P.caja(.08, .62, .12, mat.blanco, -.6, 1.11, 0, puente); P.caja(.08, .62, .12, mat.blanco, .6, 1.11, 0, puente); P.caja(1.32, .12, .16, mat.blanco, 0, 1.46, 0, puente);
  const carro = P.grupo('carro', puente, { din: true }); P.caja(.16, .2, .2, mat.acero, 0, 1.46, 0, carro);
  const pinola = P.grupo('pinola', carro, { din: true }); P.caja(.05, .5, .05, mat.inox, 0, 1.2, 0, pinola); P.cil(.004, .004, .08, mat.negro, 0, .92, 0, pinola, 6);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(.012, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd42a2f, emissive: 0xd42a2f, emissiveIntensity: .6 })); bola.position.set(0, .875, 0); pinola.add(bola);
  const plato = P.caja(.62, .022, .4, mat.amarillo, 0, .812, 0, g); plato.material = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: .6, roughness: .4 });
  const anclas = Array.from({ length: 10 }, (_, i) => { const a = new THREE.Object3D(); a.position.set(-.25 + (i % 5) * .125, .826, -.1 + Math.floor(i / 5) * .2); g.add(a); return a; });
  C.cam.definir('cmm', { p: [x + .55, 1.95, z + 2.15], t: [x - .12, 1.02, z] });
  return { g, puente, carro, pinola, anclas };
}
export function ponerCMM(C) { cmm3d = cmm3d || armarCMM(C); return cmm3d.g; }
export function metrologia(C) {
  const { hud, D, mundo } = C; C.cerrarActividad();
  cmm3d = cmm3d || armarCMM(C); C.irVista('cmm', 1.6);
  const conPlato = D.maquinas.filter(mq => mq.plato_mm); let actual = conPlato[0], etqs = [], ocupado = false;
  const ins = crearCMM({ nombre: D.instrumentos.cmm?.nombre || 'Máquina de coordenadas', tema: 'vidrio' });
  const cuerpo = h('div');
  const limpia = () => { etqs.forEach(e => e.quitar()); etqs = []; };
  async function tocar(i, valor, rot) {
    const a = cmm3d.anclas[i], dur = C.q.has('quieto') ? .01 : .5;
    await mundo.animar({ dur, curva: 'io', paso: e => { cmm3d.puente.position.z += (a.position.z - cmm3d.puente.position.z) * e; cmm3d.carro.position.x += (a.position.x - cmm3d.carro.position.x) * e; } });
    await mundo.animar({ dur: dur * .6, curva: 'entrada', paso: e => { cmm3d.pinola.position.y = -.037 * e; } });
    await ins.tocar({ nombre: `${actual.nombre}, plato de carga, ${rot}`, valor, u: (i % 5) / 4 });
    etqs.push(hud.etiqueta({ ancla: a, texto: valor == null ? 'sin dato' : `${fmt(valor, 3)} mm`, sub: rot, cifra: valor != null, tono: valor == null ? 'amarillo' : 'tinta', lado: i < 5 ? 'arriba' : 'abajo', dist: 46 + (i % 5) * 10 }));
    await mundo.animar({ dur: dur * .6, curva: 'salida', paso: e => { cmm3d.pinola.position.y = -.037 * (1 - e); } });
  }
  async function medir() {
    if (ocupado) return; ocupado = true; limpia(); const pm = actual.plato_mm;
    // del reporte solo se conocen el punto más bajo, el más alto y el rango de los 10: los demás quedan como pendientes
    await tocar(2, pm.min, 'el punto más bajo'); await tocar(6, null, 'punto sin dato en el sitio'); await tocar(9, pm.max, 'el punto más alto');
    panel.poner({ titulo: `${actual.nombre}: ${fmt(pm.rango, 1)} mm entre el más alto y el más bajo`, cifra: { valor: fmt(pm.rango, 1) + ' mm', tono: 'mal' } });
    C.avance('cmm', { ...(C.estado.cmm || {}), [actual.id]: true }); C.evento('hallazgo', `Metrología del plato de la ${actual.nombre}: ${fmt(pm.rango, 1)} mm de rango`, 'cmm:' + actual.id); ocupado = false;
  }
  const sel = segmentos({ etiqueta: 'Plato de la máquina', opciones: conPlato.map(mq => ({ id: mq.id, texto: mq.nombre })), valor: actual?.id, al: id => { actual = conPlato.find(x => x.id === id); limpia(); panel.poner({ titulo: 'Diez puntos sobre el plato', cifra: null }); } });
  cuerpo.append(sel.el, h('div', { class: 'gr-ins' }, ins.el), h('p', { class: 'gr-nota', text: 'Del reporte de metrología el sitio solo trae el punto más bajo, el más alto y el rango de cada plato. Los otros ocho puntos y su ubicación exacta están pendientes.' }));
  const panel = hud.panel({ zona: 'der-abajo', sobre: 'Laboratorio de metrología', titulo: conPlato.length ? 'Diez puntos sobre el plato' : 'Las medidas del plato están pendientes', nodo: cuerpo,
    acciones: [conPlato.length ? { texto: 'Medir el plato', tipo: 'prim', al: medir } : null, { texto: 'Backers y heat plate', al: () => { const caj = C.hoja({ alto: 'lleno', sobre: 'Lo demás que midió metrología', titulo: 'Backers y heat plate', nodo: C.listaHechos(hechos(C, 'G07', /Backers|backers|Heat plate|heat plate|T3 coincide|Qué son/)), acciones: [{ texto: 'Volver', tipo: 'prim', al: () => caj.cerrar() }] }); } }, { texto: 'Terminar', al: () => C.cerrarActividad() }].filter(Boolean) });
  C.limpiar.push(() => { panel.cerrar(); limpia(); });
  C.c = { medir };
}

/* ───────────── desgaste de la nervadura: un cálculo, no una medición ───────────── */
export function desgaste(C) {
  const { hud, D } = C; C.cerrarActividad();
  const M = C.activar(C.piloto().id, { silencio: true }), u = M.u;
  C.apartar(M); if (!u.enRayosX()) u.rayosX(true); if (!u.enCiclo) u.pose('cepillo'); C.irVista('bajo:' + M.id, 1.5);
  const f = hechos(C, 'G08', /Archard/i)[0]?.dato || '', mm = f.match(/cerca de ([\d,]+) horas.*?cerca de ([\d,]+) horas/i);
  const adv = mm ? +mm[1].replace(/,/g, '') : null, cri = mm ? +mm[2].replace(/,/g, '') : null;
  const estado = h('p', { class: 'gr-nota' }), nodo = h('div');
  let etq = null;
  const pon = hrs => { const e = adv == null ? 'sin dato' : hrs >= cri ? 'crítico' : hrs >= adv ? 'advertencia' : 'dentro de lo previsto'; estado.textContent = `A las ${Math.round(hrs).toLocaleString('es-MX')} horas de trabajo el modelo dice: ${e}.`;
    etq?.quitar(); etq = hud.etiqueta({ ancla: u.partes.nervadura, texto: e.charAt(0).toUpperCase() + e.slice(1), sub: 'Nervadura, según el modelo de desgaste', tono: hrs >= cri ? 'rojo' : hrs >= adv ? 'amarillo' : 'tinta', dist: 80 }); if (u.nervadura.material) u.nervadura.material.emissiveIntensity = Math.max(.15, 1.2 - hrs / (cri || 4000)); };
  if (adv != null) { const d = deslizador({ etiqueta: 'Horas de trabajo de la nervadura', min: 0, max: Math.round(cri * 1.2), paso: 50, valor: 0, al: pon }); nodo.append(d.el || d, estado); }
  nodo.append(C.listaHechos(hechos(C, 'G08', /Archard|Datos del modelo|Cepillo:|constante de desgaste|libro del modelo|Qué acero|Causa raíz/i)),
    h('p', { class: 'gr-nota', text: 'El análisis de modos de falla (FMEA) no está en los documentos del proyecto: queda pendiente.' }));
  const panel = hud.panel({ zona: 'der-abajo', sobre: 'El cepillo talla la nervadura en cada ciclo', titulo: 'Cuánto dura una nervadura', nodo, acciones: [{ texto: 'Terminar', tipo: 'prim', al: () => C.cerrarActividad() }] });
  if (adv != null) pon(0);
  C.limpiar.push(() => { panel.cerrar(); etq?.quitar(); if (u.nervadura.material) u.nervadura.material.emissiveIntensity = u.calorNerv; if (u.enRayosX()) u.rayosX(false); if (!u.enCiclo) u.pose('reposo'); C.apartar(M, false); });
  C.avance('desgaste');
}

/* ───────────── plan de control, capacidad y carta ───────────── */
export async function control(C) {
  const { hud, D } = C; C.cerrarActividad();
  const nodo = h('div'), caj = C.hoja({ alto: 'lleno', ancho: 'ancho', sobre: 'Para que no se regrese', titulo: 'Plan de control', nodo, acciones: [{ texto: 'Seguir en la planta', tipo: 'prim', al: () => caj.cerrar() }] });
  nodo.append(h('h3', { class: 'gr-sub', text: 'Qué se vigila, con qué y quién' }), C.listaHechos(hechos(C, 'G12', /Plan de control|Melt time y seal|Temperatura de la nervadura|Dimensión del backer/i)));
  // capacidad de la temperatura con las lecturas reales de cada máquina
  const g1 = h('div'); nodo.append(h('h3', { class: 'gr-sub', text: 'De dónde se parte: la temperatura de la nervadura' }), g1);
  const piloto = C.piloto().d, lect = z => Object.values(z || {}).flat().map(l => l.t);
  const series = D.maquinas.filter(mq => mq.lecturas_zona && lect(mq.lecturas_zona).length > 5 && (mq.id === piloto.id || mq.cpk_temp != null)).slice(0, 2);
  for (const mq of series) { const y = lect(mq.lecturas_zona), div = h('div'); g1.append(div); crearGrafica('histograma', div, { tema: 'papel', titulo: `${mq.nombre}: ${y.length} lecturas del sitio`, unidad: '°C', lie: D.minimo, datos: y });
    if (mq.cpk_temp != null) div.append(h('p', { class: 'gr-nota', text: `Cpk publicado en el proyecto para la ${mq.nombre}: ${fmt(mq.cpk_temp, 2)}, calculado con 30 lecturas. Esta gráfica solo trae las ${y.length} que guarda el sitio.` })); }
  nodo.append(C.listaHechos(hechos(C, 'G04', /Capacidad/i)));
  // la carta: lo que hoy tiene puntos es el jalón de rutina
  const g2 = h('div'); nodo.append(h('h3', { class: 'gr-sub', text: 'La carta de individuales y rango móvil' }), C.listaHechos(hechos(C, 'G12', /Carta de control/i)), g2);
  const datos = await cargarJalonRutina();
  if (datos) { crearGrafica('imr', g2, { tema: 'papel', titulo: 'Jalón de rutina, punto 1, primeros 60 renglones', unidad: 'N', datos: datos.slice(0, 60).map(a => a[0]) }); g2.append(h('p', { class: 'gr-nota', text: 'Esta es la única serie que hoy tiene puntos, y mide la rotura del núcleo. La carta de la resistencia del sello empieza con la corrida de confirmación, que está pendiente.' })); }
  nodo.append(h('h3', { class: 'gr-sub', text: 'Orden de réplica' }), h('dl', { class: 'gr-datos' }, D.maquinas.filter(mq => mq.replica_usd != null).sort((a, b) => b.replica_usd - a.replica_usd).flatMap(mq => [h('dt', { text: mq.nombre }), h('dd', { text: dinero(mq.replica_usd) })])),
    C.listaHechos(hechos(C, 'G12', /Réplica horizontal|Las seis suman|En qué va/i)));
  C.avance('control'); C.colgar('imr'); C.colgar('cpk');
}

/* ───────────── dónde quedó el proyecto de verdad ───────────── */
export function estadoReal(C) {
  const { hud, D } = C, er = D.guion.estado_real || {}, fin = D.guion.finales || [];
  const real = fin.find(f => f.id === 'real');
  const nodo = h('div', { class: 'gr-estado' }, h('span', { class: 'gr-sello', text: pulir(real?.titulo || 'En validación') }),
    C.listaHechos([er.veredicto, er.fecha_del_documento, er.meta].filter(Boolean)),
    h('h3', { class: 'gr-sub', text: 'Lo que ya está hecho' }), C.listaHechos(er.hecho), h('h3', { class: 'gr-sub', text: 'Lo que falta' }), C.listaHechos(er.falta),
    C.listaHechos(hechos(C, 'G13', /Escenarios de ahorro|Qué pasó después/i)),
    h('p', { class: 'gr-nota', text: 'Este caso no termina con un Cpk final ni con un ahorro logrado: el proyecto real todavía no los tiene.' }));
  const caj = C.hoja({ alto: 'lleno', sobre: 'El proyecto real', titulo: 'Dónde quedó', nodo, acciones: [{ texto: 'Cerrar', tipo: 'prim', al: () => caj.cerrar() }] });
  C.avance('estado_real');
}
