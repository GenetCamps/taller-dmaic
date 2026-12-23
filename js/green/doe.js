/* Caso Green: el experimento se camina. Dos cubos dentro de la planta, uno por temperatura (la parcela difícil de cambiar).
   Cada corrida es una esquina. Ir a una esquina cuesta tiempo de turno; cruzar de un cubo al otro cuesta además la espera
   de estabilización. Los resultados son los publicados del proyecto (privado/guion_green.json). El óptimo es una esquina
   fantasma: nadie la corrió. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat } from '../kit/materiales.js';
import { h, pulir } from '../kit/hud.js';
import { crearInstrumento } from '../kit/instrumentos.js';
import { viseraCerrada } from './maquina.js';
import { fmt } from './datos.js';

const L = .95, Y0 = .72, CX = [-14.25, -12.35], CZ = .35;
const EXACTO = { nombre: '', sesgo: 0, ruido: 0 };
let esc = null;                 // la escenografía se arma una vez
const S = { hechas: [], min: 0, cambios: 0, temp: null, orden: [] };

function armar(C) {
  const { D } = C, F = D.factores, g = P.grupo('doe', C.planta, { din: true });
  const niv = f => F[f].corrido;
  const pos = (c) => { const k = niv(0).indexOf(c.temp), ux = niv(1).indexOf(c.plato), uy = niv(2).indexOf(c.melt), uz = niv(3).indexOf(c.seal); return new THREE.Vector3(CX[k] - L / 2 + ux * L, Y0 + uy * L, CZ + L / 2 - uz * L); };
  const mLinea = new THREE.LineBasicMaterial({ color: 0x14191f }), geoCubo = new THREE.EdgesGeometry(new THREE.BoxGeometry(L, L, L));
  CX.forEach((x, k) => {
    const cubo = new THREE.LineSegments(geoCubo, mLinea); cubo.position.set(x, Y0 + L / 2, CZ); g.add(cubo);
    const base = P.caja(L + .5, .04, L + .5, mat.aceroOsc, x, .02, CZ, g); base.receiveShadow = true;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.cil(.012, .012, Y0 - .04, mat.acero, x + dx * L / 2, .04 + (Y0 - .04) / 2, CZ + dz * L / 2, g, 6);
    P.etiqueta([`${niv(0)[k]} ${F[0].unidad}`], { ancho: .62, alto: .2, padre: g, x, y: Y0 + L + .3, z: CZ - L / 2, w: 512, h: 160, fondo: k ? '#D42A2F' : '#2B6CB0', tinta: '#ffffff', tam: 110 });
  });
  const x0 = CX[0];
  P.etiqueta([`${F[1].nombre}: ${niv(1)[0]} a ${niv(1)[1]} ${F[1].unidad}`], { ancho: .9, alto: .11, padre: g, x: x0, y: Y0 - .1, z: CZ + L / 2 + .02, w: 1024, h: 128, tam: 76 });
  const eM = P.etiqueta([`${F[2].nombre}: ${niv(2)[0]} a ${niv(2)[1]} ${F[2].unidad}`], { ancho: .9, alto: .11, padre: g, x: x0 - L / 2 - .09, y: Y0 + L / 2, z: CZ + L / 2 + .02, w: 1024, h: 128, tam: 76 }); eM.rotation.z = Math.PI / 2;
  const eS = P.etiqueta([`${F[3].nombre}: ${niv(3)[0]} a ${niv(3)[1]} ${F[3].unidad}`], { ancho: .9, alto: .11, padre: g, x: CX[1] + L / 2 + .09, y: Y0 - .1, z: CZ, ry: Math.PI / 2, w: 1024, h: 128, tam: 76 });
  const geoE = new THREE.SphereGeometry(.07, 18, 12), geoAro = new THREE.TorusGeometry(.1, .012, 6, 24);
  const nodos = D.corridas.map(c => {
    const p = pos(c), mat = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: .45 }), e = new THREE.Mesh(geoE, mat); e.position.copy(p); e.castShadow = true; g.add(e);
    if (c.bladder === niv(4)[1]) { const aro = new THREE.Mesh(geoAro, new THREE.MeshStandardMaterial({ color: 0xf3c318, roughness: .5 })); aro.position.copy(p); aro.rotation.x = Math.PI / 2; g.add(aro); }
    return { c, e, mat, p };
  });
  // el óptimo: misma esquina que una corrida, con el otro nivel de bladder. Fantasma.
  const o = D.exp.optimo, po = pos({ temp: o.temperatura, plato: o.plato, melt: o.melt, seal: o.seal }).add(new THREE.Vector3(.2, .2, 0));
  const fant = new THREE.Mesh(geoE, new THREE.MeshBasicMaterial({ color: 0xf3c318, transparent: true, opacity: .45, depthWrite: false })); fant.position.copy(po); fant.scale.setScalar(1.3); fant.visible = false; g.add(fant);
  const muestra = viseraCerrada({ tela: '#8d9096' }); muestra.visible = false; muestra.scale.setScalar(.9); g.add(muestra);
  C.cam.definir('doe:0', { p: [-13.75, 2.2, CZ + 4.9], t: [-13.6, Y0 + L / 2 - .05, CZ] });
  C.cam.definir('doe:1', { p: [-12.85, 2.2, CZ + 4.9], t: [-13.0, Y0 + L / 2 - .05, CZ] });
  C.cam.definir('doe:2', { p: [-13.3, 2.3, CZ + 5.2], t: [-13.3, Y0 + L / 2 - .05, CZ] });
  return { g, nodos, fant, muestra, niv };
}

export function preparar(C) { if (C.D.corridas?.length) esc = esc || armar(C); }
const colorN = (N, spec) => (N >= spec.objetivo ? 0x2e9461 : N >= spec.lie ? 0xf3c318 : 0xd42a2f);

export function abrir(C, fase = 'correr') {
  const { hud, D, mundo } = C; C.cerrarActividad();
  if (!D.corridas?.length) { hud.aviso({ titulo: 'Las corridas del experimento están pendientes', tono: 'alerta' }); return; }
  esc = esc || armar(C); esc.g.visible = true;
  const { nodos, niv } = esc, F = D.factores, spec = D.spec || { lie: 0, objetivo: 0 }, tm = D.tiempos, c8 = D.exp.corrida_8;
  const PZ = 3, minCorrida = (tm.pieza || 0) * PZ, turno = (tm.turnoH || 0) * 60;
  const din = crearInstrumento('dinamometro', { nombre: D.instrumentos.jalon?.nombre || 'Dinamómetro', semilla: 'doe' });
  const ver = crearInstrumento('vernier', { nombre: D.instrumentos.vernier?.nombre || 'Vernier', semilla: 'doe', visual: [0, 14] });
  let puntos = [], etqs = {}, extra = [], panel = null, ocupado = false;
  const banco = h('div', { class: 'gr-ins' }), reloj = h('div', { class: 'gr-turno' }, h('span'), h('i'));
  const sub = c => `Plato ${c.plato}, melt ${fmt(c.melt)}, seal ${fmt(c.seal)}, bladder ${c.bladder}`;
  const pintaReloj = () => { reloj.firstChild.textContent = `Turno: ${Math.round(S.min)} de ${turno} min. Cambios de temperatura: ${S.cambios}`; reloj.style.setProperty('--p', turno ? Math.min(1, S.min / turno) : 0); if (S.min > turno) reloj.dataset.pasado = ''; else delete reloj.dataset.pasado; };
  const rotula = (n, corto = false) => {
    const c = n.c, pend = c.n === 8 && c8;
    etqs[c.n]?.quitar(); n.mat.color.set(colorN(c.N, spec)); n.mat.emissive?.set(0x000000);
    etqs[c.n] = hud.etiqueta({ ancla: n.e, texto: `${fmt(c.N)} N`, sub: `Corrida ${c.n}${corto ? '' : '. Gap ' + fmt(c.gap, 2) + ' mm'}${pend ? '. Pendiente de confirmar' : ''}`, cifra: true, tono: pend ? 'amarillo' : (c.N < spec.lie ? 'rojo' : 'tinta'), lado: 'auto', dist: 40 + (c.n % 4) * 14 });
  };

  async function visitar(n) {
    if (ocupado) return; const c = n.c, k = niv(0).indexOf(c.temp);
    if (S.hechas.includes(c.n)) { hud.aviso(`La corrida ${c.n} ya está hecha`); return; }
    ocupado = true;
    const cruza = S.temp != null && S.temp !== c.temp;
    if (cruza) { S.cambios++; S.min += tm.espera || 0; hud.aviso({ titulo: `Cambiaron la temperatura: ${tm.espera} minutos de espera`, texto: 'La placa tarda en estabilizarse. Por eso la temperatura es el factor difícil de cambiar.', tono: 'alerta', dur: 4500 }); }
    S.temp = c.temp; S.min += minCorrida; S.orden.push(c.n); pintaReloj();
    C.irVista('doe:' + k, 1.1); C.pasear?.(k ? CX[1] + 1.15 : CX[0] - 1.15, CZ + .3, CX[k], CZ);
    if (fase === 'orden') { n.mat.color.set(0x14191f); S.hechas.push(c.n); puntos.find(p => p.n === n)?.pt.estado('visto'); etqs[c.n] = hud.etiqueta({ ancla: n.e, texto: String(S.orden.length), sub: sub(c), cifra: true, lado: 'auto', dist: 36 }); ocupado = false; avance(); return; }
    // la pieza de esta corrida aparece en la esquina con su gap, se jala y se mide
    const v = esc.muestra; v.visible = true; v.userData.gap(c.gap); v.position.copy(n.p).add(new THREE.Vector3(-.19, .1, -.08)); v.rotation.set(.5, 0, 0);
    panel.poner({ titulo: `Corrida ${c.n}: ${c.temp} °C`, texto: sub(c) + '. Tres piezas: se jalan y se les mide el gap.' });
    const rap = C.q.has('quieto');
    await din.medir({ nombre: `Corrida ${c.n}, resistencia del sello`, verdad: c.N, modo: 'abre' }, { operador: EXACTO, rapido: rap });
    await ver.medir({ nombre: `Corrida ${c.n}, gap`, verdad: c.gap }, { operador: EXACTO, rapido: rap });
    S.hechas.push(c.n); rotula(n); puntos.find(p => p.n === n)?.pt.estado('visto');
    C.avance('doe_corridas', S.hechas.length); ocupado = false; avance();
  }
  function avance() {
    pintaReloj(); if (!panel) return; const n = S.hechas.length, tot = nodos.length;
    if (n < tot) { panel.poner({ sobre: fase === 'orden' ? 'Plan del experimento' : 'Experimento en la ' + (C.piloto().d.nombre), titulo: `${n} de ${tot} corridas`, avance: n / tot }); return; }
    const real = minCorrida * tot + (tm.espera || 0);
    panel.poner({ sobre: 'Terminaron las 16', titulo: S.cambios <= 1 ? 'Un solo cambio de temperatura' : `${S.cambios} cambios de temperatura`, avance: 1,
      texto: `Ustedes usaron ${Math.round(S.min)} minutos. El equipo real corrió ocho seguidas por temperatura: un solo cambio, ${real} minutos con estos tiempos.` });
    panel.golpe?.();
    if (fase === 'orden') { C.avance('doe_orden', S.orden.join(',')); C.evento('hallazgo', `Ordenaron las 16 corridas con ${S.cambios} cambios de temperatura`, 'doe_orden'); }
    else C.evento('hallazgo', `Corrieron las 16 corridas del experimento en ${Math.round(S.min)} minutos`, 'doe_fin');
  }
  function reiniciar() { S.hechas = []; S.min = 0; S.cambios = 0; S.temp = null; S.orden = []; Object.values(etqs).forEach(e => e.quitar()); etqs = {}; nodos.forEach(n => n.mat.color.set(0x8a8f96)); puntos.forEach(p => p.pt.estado('nuevo')); esc.muestra.visible = false; avance(); }
  function efectos() {
    const ef = D.exp.efectos_resistencia || {}, nodo = h('div');
    const caj = C.hoja({ alto: 'lleno', sobre: 'Resistencia del sello', titulo: 'Qué movió el resultado', nodo, acciones: [{ texto: 'Volver al cubo', tipo: 'prim', al: () => caj.cerrar() }] });
    const filas = Object.entries(ef).filter(([k]) => k !== 'media').sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    const mx = Math.max(...filas.map(f => Math.abs(f[1])));
    nodo.append(h('h3', { class: 'gr-sub', text: 'Efecto de cada factor, en newtons' }), h('div', { class: 'gr-efectos' }, filas.map(([k, v]) => h('div', { class: 'gr-efecto', data: { s: v < 0 ? 'neg' : 'pos' } },
      h('span', { text: k.replace(/_por_/g, ' por ').replace(/_/g, ' ') }), h('i', { style: { '--p': Math.abs(v) / mx } }), h('b', { text: (v > 0 ? '+' : '') + fmt(v, 2) })))),
      h('p', { class: 'gr-nota', text: `Promedio de las 16 corridas: ${fmt(ef.media, 2)} N. Barra roja: al subir el factor, la resistencia baja.` }));
    nodo.append(C.listaHechos([{ dato: D.exp.modelo?.nota || '', origen: 'real' }, c8 ? { dato: c8.dato + ' ' + c8.mientras, origen: 'pendiente' } : null].filter(Boolean)));
    C.colgar('regresion');
  }

  // puntos: una esquina, un botón
  puntos = nodos.map(n => ({ n, pt: hud.punto({ ancla: n.e, titulo: `Corrida en ${n.c.temp} °C: ${sub(n.c)}`, estado: 'nuevo', al: () => visitar(n) }) }));
  if (fase === 'orden') reiniciar();
  const leyenda = h('p', { class: 'gr-nota', text: `Cada esquina es una corrida. El aro amarillo marca bladder en ${niv(4)[1]} ${F[4].unidad}; sin aro, ${niv(4)[0]}. Cada corrida son ${PZ} piezas a ${tm.pieza} minutos (supuesto del curso). La espera de ${tm.espera} minutos al cambiar la temperatura es real.` });

  C.pasear?.(CX[0] - 1.15, CZ + .3, CX[0], CZ);
  if (fase === 'optimo') {
    S.hechas = nodos.map(n => n.c.n); nodos.forEach(n => rotula(n, true)); puntos.forEach(p => p.pt.quitar()); puntos = [];
    const o = D.exp.optimo, sb = D.exp.sensibilidad_bladder; esc.fant.visible = true;
    const mejor = nodos.slice().sort((a, b) => b.c.N - a.c.N)[0];
    extra.push(hud.etiqueta({ ancla: esc.fant, texto: `${fmt(o.resistencia_prevista)} N previstos`, sub: `Nadie corrió esta esquina. Intervalo: ${o.intervalo_prediccion_95.join(' a ')} N`, cifra: true, tono: 'amarillo', lado: 'arriba', dist: 90 }));
    C.irVista('doe:0', 1.4);
    panel = hud.panel({ zona: 'der-abajo', sobre: 'El óptimo que nadie corrió', titulo: `Lo mejor medido: ${fmt(mejor.c.N)} N, corrida ${mejor.c.n}`, cifra: { valor: `${fmt(o.resistencia_prevista)} N`, tono: 'alerta' },
      texto: `El modelo propone ${o.temperatura} °C, plato ${o.plato}, melt ${fmt(o.melt)}, seal ${fmt(o.seal)} y bladder ${o.bladder}. Es la esquina fantasma: misma que la corrida ${mejor.c.n}, con el otro nivel de bladder.`,
      nodo: h('div', null, C.listaHechos([{ dato: o.nota, origen: 'real' }, { dato: 'La cifra prevista sale del modelo, no de una pieza. Se confirma con la corrida de 30 piezas, que está pendiente.', origen: 'pendiente' },
        sb ? { dato: `Bladder de ${sb.de} a ${sb.a}: la resistencia prevista pasa de ${sb.resistencia[0]} a ${sb.resistencia[1]} N y el gap score de ${sb.gap_score[0]} a ${sb.gap_score[1]}.`, origen: 'real' } : null].filter(Boolean))),
      acciones: [{ texto: 'Ver qué movió el resultado', al: efectos }, { texto: 'Terminar', tipo: 'prim', al: () => C.cerrarActividad() }] });
    C.avance('doe_optimo');
  } else {
    C.irVista('doe:2', 1.6);
    S.hechas.forEach(k => { const n = nodos.find(x => x.c.n === k); if (fase !== 'orden' && n) { rotula(n); puntos.find(p => p.n === n)?.pt.estado('visto'); } });
    panel = hud.panel({ zona: 'der-abajo', sobre: '', titulo: '', avance: 0, nodo: h('div', null, reloj, fase === 'correr' ? banco : null, leyenda),
      texto: fase === 'orden' ? 'Toquen las esquinas en el orden en que las correrían. Todavía no hay resultados: solo el costo del camino.' : 'Toquen una esquina para correrla. Caminar de un cubo al otro cuesta la espera de estabilización.',
      acciones: [fase === 'correr' ? { texto: 'Ver qué movió el resultado', al: efectos } : null, { texto: 'Empezar de nuevo', al: reiniciar }, { texto: 'Terminar', tipo: 'prim', al: () => C.cerrarActividad() }].filter(Boolean) });
    if (fase === 'correr') { din.montar(banco, { tema: 'vidrio', compacto: true, sinBoton: true }); }
    avance();
  }
  C.limpiar.push(() => { panel?.cerrar(); puntos.forEach(p => p.pt.quitar()); Object.values(etqs).forEach(e => e.quitar()); extra.forEach(e => e.quitar()); din.destruir(); ver.destruir(); esc.fant.visible = false; esc.muestra.visible = false; if (fase === 'orden') { S.hechas = []; S.min = 0; S.cambios = 0; S.temp = null; S.orden = []; nodos.forEach(n => n.mat.color.set(0x8a8f96)); } });
  C.x = { visitar: k => visitar(nodos.find(n => n.c.n === k)), nodos, S, efectos };
}
