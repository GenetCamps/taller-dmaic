/* Caso Green, «La visera que suena»: planta de termoformado.
   Arma la nave, las termoformadoras y el elenco. La mesa la camina con su avatar, junta los datos preguntando y trabaja en
   su mesa a media pantalla o completa. Parámetros: ?nuevo ?quieto ?mudo ?limpio ?escena=G04 ?calidad= ?votantes=Ana,Luis
   Todos los datos reales se leen de privado/ en tiempo de ejecución (ver datos.js). Aquí no hay cifras del caso. */
import * as THREE from 'three';
import { crearMundo, hayWebGL2 } from '../kit/motor.js';
import { crearNave } from '../kit/nave.js';
import * as P from '../kit/piezas.js';
import { plastico, mat } from '../kit/materiales.js';
import { crearActor } from '../kit/personajes.js';
import { crearSonido } from '../kit/sonido.js';
import { silencio as calla, silenciar } from '../kit/efectos.js';
import { crearVoz } from '../kit/voz.js';
import { crearHud, h, pulir, quieto, boton } from '../kit/hud.js';
import { termoformadora, viseraCerrada } from './maquina.js';
import { cargarDatos, fmt, dinero } from './datos.js';
import { crearAvatar, VISITANTES } from '../kit/avatar.js';
import { crearVistas } from '../kit/vistas.js';
import { crearRecorrido } from '../kit/recorrido.js';
import { crearFuentes, ESPERA, SITIO } from './fuentes.js';
import { hojaEscena, crearLado } from './hojas.js';
import { crearCamino } from '../kit/caminos.js';
import { ponerCMM } from './estudios.js';
import { preparar as prepararDoe } from './doe.js';
import { abrirLaboratorio } from '../kit/laboratorio.js';

const REG = () => window.DM_REG;
const q = new URLSearchParams(location.search);
const SELLOS = ['llamada', 'junta', 'gemba', 'dm', 'analyze', 'ic', 'cierre'];
const TITULO = 'La visera que suena';
const SALA = { x: 12.7 };
const LUGARES = {
  calidad: { id: 'calidad', nombre: 'Mesa de calidad', de: 'la mesa de calidad', ancla: [-3.5, 1.35, 6.1], pie: [-3.5, 7.35], texto: 'Aquí se miran, se cuentan y se califican las viseras.' },
  metro: { id: 'metro', nombre: 'Metrología', de: 'metrología', ancla: [5.8, 1.75, 6.1], pie: [5.9, 7.45], texto: 'La máquina de coordenadas mide el plato de carga punto por punto.' },
  doe: { id: 'doe', nombre: 'Experimento', de: 'el experimento', ancla: [-13.3, 2.15, .35], pie: [-13.3, 1.95], texto: 'Cada esquina de los cubos es una corrida. Primero se ordenan, luego se corren.' }
};
const ZONAS_MAPA = [{ id: 'doe', num: 'E', nombre: 'Experimento', tecla: 1, pie: [-13.3, 2.4] }, { id: 'tf', num: 'TF', nombre: 'Máquinas', tecla: 2, pie: [-5.2, 2.6] }, { id: 'calidad', num: 'C', nombre: 'Calidad', tecla: 3, pie: [-3.5, 7.4] }, { id: 'metro', num: 'M', nombre: 'Metrología', tecla: 4, pie: [6.4, 7.5] }, { id: 'sala', num: 'J', nombre: 'Sala', tecla: 5, pie: [12.2, 7.7] }, { id: 'nave', num: 'N', nombre: 'Toda la nave', tecla: 0, fuera: true }];
function pintaLlamada(x, w, hh) {
  x.fillStyle = '#14191F'; x.fillRect(0, 0, w, hh); x.fillStyle = '#2E9461'; x.fillRect(0, 0, w, 74); x.fillStyle = '#fff'; x.font = '600 40px Rajdhani, sans-serif'; x.fillText('Llamada en curso', 34, 52);
  x.fillStyle = '#3E4652'; x.beginPath(); x.arc(w * .5, hh * .5, 92, 0, 7); x.fill(); x.beginPath(); x.ellipse(w * .5, hh * .86, 170, 96, 0, Math.PI, 0); x.fill(); x.fillStyle = '#E4E8EC'; x.beginPath(); x.arc(w * .5, hh * .47, 58, 0, 7); x.fill();
  x.textAlign = 'center'; x.fillStyle = '#F3C318'; x.font = '600 46px Rajdhani, sans-serif'; x.fillText('Aurora, calidad', w * .5, hh - 26); x.textAlign = 'left';
}
/* herramienta del tablero de sombras (ids de HERRAMIENTAS.green del kit) que se domina al cerrar cada escena */
const HERR = { G04: 'cpk', G06: 'rr', G10: 'doe', G11: 'regresion', G12: 'imr' };
let recuperando = false; // llegó el avance de otra laptop: se vuelve a abrir la planta con eso y no se guarda lo de antes
try { REG()?.config({ caso: 'green', recuperado: () => { recuperando = true; location.reload(); } }); } catch (e) { console.warn(e); }

if (!hayWebGL2()) { document.body.append(h('p', { class: 'gr-sin', text: 'Este equipo no puede mostrar la planta en 3D. Abran la página en Edge o Chrome actualizado.' })); throw new Error('sin WebGL 2'); }

const mundo = crearMundo({ lienzo: '#escena', calidad: q.get('calidad') || 'auto', reducido: q.has('reducido') ? true : undefined, camara: { p: [-4, 7.5, 13.5], t: [-2.5, 1.2, -1], polar: [.2, 1.54], distancia: [.7, 30], teclado: false, caminar: false } });
const cam = mundo.cam;
const hud = crearHud(mundo, { nivel: 'green' });
const carga = hud.carga({ titulo: TITULO, pista: 'Leyendo el expediente del proyecto' });

const C = { THREE, mundo, cam, hud, q, P, maqs: {}, actores: {}, estado: null, activa: null, limpiar: [] };
window.__green = C; C.listo = false;

arrancar().catch(e => { console.error(e); C.error = String(e.message || e); try { carga.error({ detalle: String(e.message || e) }); } catch (_) { /* nada */ } });

async function arrancar() {
  const D = C.D = await cargarDatos();
  if (!D) { C.error = 'sin datos'; carga.error({ detalle: 'No se pudo leer privado/guion_green.json' }); return; }
  carga.avance(.25, 'Levantando la nave');

  /* ───────────── nave y distribución ───────────── */
  const X0 = -9.6, PASO = 2.9, ZM = -1;
  const xDe = i => X0 + i * PASO + (i >= 6 ? 1.3 : 0);
  const nave = C.nave = crearNave(mundo, {
    ancho: 58, fondo: 34, centroZ: 2, turno: +q.get('turno') || 1,
    zonaActiva: { x0: -16, x1: 18.5, z0: -3.4, z1: 8.6 },
    columnas: { cada: 14.5, desfase: -4.15, filas: [-5.6, 15.8] },
    ventanas: { muros: ['fondo', 'izq', 'der'] },
    pasillos: [{ centro: 3.35, ancho: 2.3, de: -27, a: 27, color: '#2E9461', opacidad: .42 }],
    zonas: [...D.maquinas.map((m, i) => ({ x0: xDe(i) - 1.25, z0: ZM - 1.45, x1: xDe(i) + 1.55, z1: ZM + 2.0 })),
      { x0: -15.2, z0: -1.2, x1: -11.3, z1: 1.9, rotulo: 'DOE' }, { x0: -5.4, z0: 5.0, x1: -1.6, z1: 7.2 }, { x0: 4.6, z0: 5.0, x1: 8.6, z1: 7.2 }, { x0: 10.6, z0: 4.7, x1: 14.9, z1: 7.4, color: 'blanco', opacidad: .5 }],
    letreros: [{ num: 'TF', nombre: 'Termoformado', sub: 'Viseras', x: xDe(2.5), z: ZM + .4, y: 4.5, activo: true }, { num: 'C', nombre: 'Calidad', sub: 'Mesa de inspección', x: -3.5, z: 6.1, y: 3.9 }, { num: 'M', nombre: 'Metrología', sub: 'Laboratorio', x: 6.6, z: 6.1, y: 3.9 }, { num: 'J', nombre: 'Sala', sub: 'Junta y llamadas', x: SALA.x, z: 5.6, y: 3.9 }],
    relleno: { racks: true, linea: { z: -9.5, x: 2 }, tarimas: false, conos: false }
  });
  const planta = C.planta = P.grupo('planta', mundo.scene);
  C.lugar = { calidad: [-3.5, 6.1], metrologia: [6.6, 6.1], doe: [-13.2, .3] };
  /* sala de juntas abierta: mesa y pantalla para las llamadas del cliente */
  const mj = P.mesa({ ancho: 2.3, fondo: .95, alto: .78, entrepano: false }); mj.position.set(SALA.x, 0, 6.15); planta.add(mj);
  const pant = P.monitor({ ancho: 1.7, alto: .96, pintar: pintaLlamada }); pant.position.set(SALA.x, 1.72, 5.0); planta.add(pant);
  for (const s of [-.6, .6]) P.caja(.06, 1.3, .06, mat.aceroOsc, SALA.x + s, .65, 4.96, planta); P.caja(1.5, .05, .5, mat.aceroOsc, SALA.x, .025, 4.96, planta);
  C.pantalla = new THREE.Object3D(); C.pantalla.position.set(SALA.x, 2.25, 5.05); planta.add(C.pantalla);

  /* ───────────── termoformadoras ───────────── */
  D.maquinas.forEach((d, i) => {
    const g = mundo.agregar(termoformadora(mundo, { id: d.id, rotulo: d.nombre }), planta), u = g.userData, x = xDe(i);
    g.position.set(x, 0, ZM);
    if (d.receta) u.pantalla('Receta', [['Melt', fmt(d.receta.melt, 1), 's'], ['Seal', fmt(d.receta.seal, 1), 's'], ['Temp.', fmt(d.receta.temp, 0), '°C']]);
    else u.pantalla('Receta', [['Sin dato', '', '']]);
    if (d.temps) u.calor(d.temps, { min: D.minimo, max: D.maximo, muertas: d.muertas, visible: false });
    const salida = P.mesa({ ancho: .62, fondo: .46, alto: .82, entrepano: false }); salida.position.set(x - 1.02, 0, ZM + .78); planta.add(salida);
    // sombras solo de lo grande: lo chico no se nota y cuesta una llamada de dibujo por pieza
    for (const k of ['tablero', 'torre', 'cepillo', 'sliders', 'bolsas']) u[k]?.traverse(o => { o.castShadow = false; });
    for (const k of ['plato', 'caliente']) { const ms = []; u[k]?.traverse(o => { if (o.isMesh) ms.push(o); }); ms.sort((p1, p2) => (p2.geometry.attributes.position?.count || 0) - (p1.geometry.attributes.position?.count || 0)).slice(2).forEach(o => { o.castShadow = false; }); }
    C.maqs[d.id] = { id: d.id, d, g, u, x, z: ZM, i, salidas: [] };
    cam.definir('tf:' + d.id, { p: [x + 2.45, 2.2, ZM + 2.2], t: [x + .28, 1.12, ZM + .1] });
    cam.definir('pieza:' + d.id, { p: [x + .5, 1.72, ZM + .92], t: [x - .04, 1.0, ZM + .14] });
    cam.definir('rx:' + d.id, { p: [x + 1.0, 2.0, ZM + .95], t: [x - .03, 1.08, ZM + .1] });
    cam.definir('bajo:' + d.id, { p: [x - .3, 1.04, ZM + .98], t: [x + .02, 1.27, ZM + .1] });
    cam.obstaculo(g);
  });
  // mesa de calidad con sus viseras y laboratorio de metrología
  const mesaCal = P.mesa({ ancho: 2.2, fondo: .9, alto: .86, lampara: true }); mesaCal.position.set(-3.5, 0, 6.1); planta.add(mesaCal);
  const mesaMet = P.mesa({ ancho: 1.5, fondo: .9, alto: .86 }); mesaMet.position.set(7.4, 0, 6.2); planta.add(mesaMet);
  C.mesaCalidad = { x: -3.5, y: .875, z: 6.1 }; C.metrologia = { x: 5.8, z: 6.1 };
  cam.definir('general', { p: [-4, 7.5, 13.5], t: [-2.5, 1.2, -1] });
  cam.definir('nave', { p: [-14.5, 4.6, 7.6], t: [3.5, 2.5, -1] });
  cam.definir('calidad', { p: [-3.5, 2.7, 2.9], t: [-3.5, 1.0, 6.1] });
  cam.definir('metrologia', { p: [7.6, 2.2, 8.6], t: [6.2, 1.0, 6.1] });
  cam.definir('doe', { p: [-12.2, 2.6, 6.2], t: [-13.3, 1.1, .35] });

  carga.avance(.5, 'Llamando al equipo');
  await nave.listo;
  P.fusionarEstaticos(planta);

  /* ───────────── elenco (rol real, nombre ficticio del guion) ───────────── */
  const mp = C.piloto();
  const reparto = [
    ['meche', 'female-e', 'operador', [mp.x, ZM + 1.22, Math.PI]], ['chuy', 'male-b', 'mantenimiento', [xDe(3) - 1.45, ZM + 3.1, .3]], ['tono', 'worker', 'mantenimiento', [xDe(5) + 1.4, 2.5, .2]],
    ['paty', 'female-a', 'ingenieria', [xDe(1) + 1.45, ZM + 3.2, -.35]], ['beto', 'male-a', 'visita', [xDe(5) - .4, ZM + 3.3, -.1]], ['lupita', 'female-c', 'calidad', [-5.1, 6.0, .9]], ['marcos', 'male-e', 'calidad', [-1.85, 6.0, -.8]],
    ['nacho', 'male-f', 'calidad', [8.75, 6.4, -.7]], ['salazar', 'male-g', 'gerencia', [SALA.x + 2.15, 5.7, -.35]]
  ];
  await Promise.all(reparto.map(async ([id, modelo, rol, [x, z, ry]]) => {
    const pj = D.elenco[id]; if (!pj) return;
    try { C.actores[id] = await crearActor(mundo, { modelo, rol, nombre: pj.nombre, id, x, z, ry }); C.actores[id].casa = [x, z, ry]; } catch (e) { console.warn('actor', id, e); }
  }));

  /* ───────────── sonido, voz y HUD ───────────── */
  C.sonido = crearSonido({ volumen: .5, silencio: calla(), ambiente: { nave: .6, extractor: .3 } });
  C.voz = crearVoz({ personajes: { beto: { genero: 'm', tono: 1.1 }, meche: { genero: 'f' }, chuy: { genero: 'm', tono: .85 }, paty: { genero: 'f' }, salazar: { genero: 'm', tono: .9 } } });
  if (q.has('mudo')) { C.sonido.silencio = true; C.voz.activa = false; }
  C.estado = leerEstado();
  C.barra = hud.barra({ caso: TITULO, lugar: 'Termoformado de viseras', expediente: false, mision: { sobre: '', texto: '' }, salirA: 'academia.html' });
  C.libreta = hud.libreta({ notas: C.estado.notas || [], alIr: p => { if (C.maqs[p?.id]) av.visitar('maq:' + p.id); }, alCambiar: n => { C.estado.notas = n.slice(-80); guardar(); C.vistas?.pintarLado(); } });
  C.sombras = hud.sombras({ dominadas: Object.keys(HERR).filter(id => C.estado.dec[id]).map(id => HERR[id]) });
  hud.pausa.config({ alPausar: on => mundo.pausar(on), salirA: 'academia.html', caso: 'Green, ' + TITULO.toLowerCase(), sonido: { valor: !C.sonido.silencio, al: on => { C.sonido.silencio = !on; silenciar(!on); } }, voz: { valor: C.voz.activa !== false, al: on => { C.voz.activa = on; } } });
  hud.sellos.config({ alPausar: on => mundo.pausar(on) });
  declararRegistro(D);
  hud.muelle.poner({ id: 'maquinas', icono: 'ubicacion', texto: 'Máquinas', al: abrirMaquinas });
  hud.muelle.poner({ id: 'equipo', icono: 'gente', texto: 'Equipo', al: abrirEquipo });
  hud.muelle.poner({ id: 'instr', icono: 'instrumento', texto: 'Instrumentos', al: () => modulo('medir').then(m => m.abrirCaja(C)) });
  hud.muelle.poner({ id: 'lab', icono: 'lupa', texto: 'Laboratorio', al: () => abrirLaboratorio({ caso: 'green', etapa: C.escena?.sello || 'llamada', pausar: on => mundo.pausar(on), evento: (txt, clave) => { try { REG()?.evento?.('nota', { txt, clave }); } catch (e) { console.warn(e); } } }) });
  C.fuentes = crearFuentes(D, id => id === 'aurora' || !!C.actores[id]);
  try { REG()?.avance('green.total', { escenas: D.escenas.length, datos: Object.values(C.fuentes.total).reduce((a, l) => a + l.length, 0), entregas: D.escenas.reduce((a, e) => a + (e.expediente || []).length, 0) }); } catch (e) { /* sin registro */ }
  carga.avance(.85, 'Les ponen el chaleco');
  const cmm = ponerCMM(C); prepararDoe(C);
  await ponerAvatar(cmm);
  ponerMesa();

  // un punto por máquina y por lugar: botón real, entra al orden de Tab. Tocarlo hace caminar al avatar
  const fijo = (o) => { const p = hud.punto({ rotulo: true, ...o }); p.el.dataset.fijo = ''; return p; };
  for (const M of Object.values(C.maqs)) { M.punto = fijo({ ancla: M.u.partes.tanque, titulo: M.d.nombre, estado: C.estado.vistas?.[M.id] ? 'visto' : 'nuevo', al: () => av.visitar('maq:' + M.id) }); mundo.alClic(M.g, () => av.visitar('maq:' + M.id)); }
  for (const L of Object.values(LUGARES)) { const a = new THREE.Object3D(); a.position.set(...L.ancla); mundo.scene.add(a); L.punto = fijo({ ancla: a, titulo: L.nombre, icono: 'instrumento', al: () => av.visitar(L.id) }); }
  fijo({ ancla: C.pantalla, titulo: 'Llamada de Aurora', icono: 'voz', estado: C.juntados('G01').length ? 'visto' : 'importante', al: () => av.visitar('p:aurora') });
  for (const [id, a] of Object.entries(C.actores)) mundo.alClic(a.g, () => av.visitar('p:' + id));
  C.actores.tono?.patrullar([[xDe(5) + 1.4, 2.5], [xDe(7) + 1.4, 2.5]], { pausa: 5 });

  carga.avance(.95, 'Encendiendo las máquinas');
  const p0 = av.posicion; cam.poner({ p: [p0.x, 4.6, p0.z + 7], t: [p0.x, 1.3, p0.z] });
  const pide = !C.estado.avatar && !q.has('limpio') && !q.has('libre'); if (!pide) av.seguir({ dur: 0 }); else cam.poner({ p: cam.vistas.nave.p, t: cam.vistas.nave.t });
  mundo.listo(); mundo.paso?.(2);
  await carga.lista();
  if (q.has('limpio')) document.body.classList.add('r-limpio', 'gr-limpio');
  C.pintar(); C.listo = true;
  const e0 = C.T[q.get('escena')]; if (e0) C.vistas.abrir(e0);
  if (pide) {
    await manejar(true); av.seguir({ dur: quieto() ? .01 : 2.2 });
    hud.aviso({ titulo: 'Están en el pasillo de termoformado', texto: 'Aurora está en la pantalla de la sala. Vayan ahí o recorran la planta primero.', tono: 'info', dur: 9000, accion: { texto: 'Caminar a la sala', al: () => av.visitar('p:aurora') } });
  }
}

/* ───────────── el avatar y con qué puede interactuar de cerca ───────────── */
let av = null, R = null, hablando = null, regresaA = null, tomada = 0;
/* hacia dónde voltea cada quien para platicar: siempre al pasillo, un paso al lado del avatar */
const cara = id => id === 'meche' ? .15 : C.actores[id].caminando || id === 'tono' ? 0 : C.actores[id].casa[2];
const enActividad = () => C.limpiar.length > 0;
async function ponerAvatar(cmm) {
  const s = C.estado;
  av = C.av = await crearAvatar(mundo, { modelo: s.avatar?.modelo || VISITANTES[0], nombre: s.avatar?.quien || '', x: s.pos?.[0] ?? 1.7, z: s.pos?.[1] ?? 3.4, area: { x0: -16.2, x1: 16.8, z0: -3, z1: 8.8 },
    personas: () => Object.values(C.actores), moviles: () => [cmm], permitido: () => !hablando && !enActividad() && C.vistas?.vista !== 'mesa' && !document.querySelector('.k-capa--modal > *') });
  cam.limitar({ min: [-16.4, .4, -4], max: [17, 2.6, 9.5] });
  const V = { quien: (id) => C.D.elenco[id].nombre };
  for (const M of Object.values(C.maqs)) av.objetivo({ id: 'maq:' + M.id, nombre: 'la ' + M.d.nombre, verbo: 'Revisar', lugar: () => ({ x: M.x + .95, z: M.z + 1.85 }), mira: () => ({ x: M.x, z: M.z }), alcance: 1.25, peso: 1.25, al: () => irMaquina(M.id) });
  for (const L of Object.values(LUGARES)) av.objetivo({ id: L.id, nombre: L.de, verbo: 'Trabajar en', lugar: () => ({ x: L.pie[0], z: L.pie[1] }), mira: () => ({ x: L.ancla[0], z: L.ancla[2] }), alcance: 1.2, peso: 1.2, al: () => abrirLugar(L) });
  for (const [id, a] of Object.entries(C.actores)) av.objetivo({ id: 'p:' + id, nombre: V.quien(id), verbo: 'Hablar con', movil: true, peso: .8, alcance: 1.2, mira: () => a.posicion, activo: () => a.visible,
    lugar: () => { const r = cara(id), s = Math.sin(r), c = Math.cos(r); return av.piso.cercano(a.posicion.x + s * 1.3 - c * 1.1, a.posicion.z + c * 1.3 + s * 1.1) || a.posicion; }, al: () => hablar(id) });
  av.objetivo({ id: 'p:aurora', nombre: 'la llamada de Aurora', verbo: 'Contestar', lugar: () => ({ x: SALA.x - .5, z: 7.45 }), mira: () => ({ x: SALA.x, z: 5 }), alcance: 1.2, al: () => hablar('aurora') });
  /* Escape cierra primero la ficha abierta; la pausa queda para cuando no hay nada encima */
  document.documentElement.addEventListener('keydown', ev => { if (ev.key === 'Escape' && ficha && !document.querySelector('.k-capa--modal > *')) { ev.preventDefault(); ev.stopImmediatePropagation(); cerrarFicha(); mundo.lienzo.focus({ preventScroll: true }); } }, true);
  av.alMover(p => { if (ficha && Math.hypot(ficha.x - p.x, ficha.z - p.z) > 2.4) cerrarFicha(); });
  setInterval(() => { C.estado.pos = [+av.posicion.x.toFixed(2), +av.posicion.z.toFixed(2)]; guardar(); }, 4000);
  R = C.R = crearRecorrido(mundo, hud, av, {
    etiquetaMapa: 'Mapa de termoformado', libre: () => !hablando && !document.body.classList.contains('gr-limpio'), alSaltar: irZona, zonas: ZONAS_MAPA,
    zonaDe: p => { if (!p) return mundo.camera.position.y > 4 && !enActividad() ? 'nave' : C.zona; const z = p.z > 4.3 ? (p.x < 1.5 ? 'calidad' : p.x < 9.8 ? 'metro' : 'sala') : p.x < -11 ? 'doe' : 'tf'; C.zona = z; return z; }
  });
  R.botonManeja(() => manejar(false)); if (s.avatar?.quien) R.nombrar(s.avatar.quien);
}
const manejar = primera => R.quienManeja({ primera, personas: (() => { try { return REG()?.mesa?.()?.personas || []; } catch (e) { return []; } })(), teclas: [['0 a 5', 'saltar de zona']],
  guardar: (v, cambio) => { C.estado.avatar = v; guardar(); if (v.quien && cambio) C.evento('nota', 'Lleva el control de la planta: ' + v.quien, 'maneja:' + v.quien); } });
C.pasear = (x, z, mx, mz) => setTimeout(() => { av.ocultar(false); av.ir({ x, z }).then(() => av.mirar({ x: mx, z: mz })); }, 0);   // después de mover la cámara, que cancela lo que iba caminando

function irZona(z) {
  cerrarFicha(); if (enActividad()) { regresaA = null; cerrarActividad(); } if (C.vistas.vista === 'mesa') C.vistas.poner('mitad');
  C.sonido?.tocar('vuelo', { vol: .4 }); mundo.lienzo.focus({ preventScroll: true });
  if (!z.pie) { setTimeout(() => { av.cancelar(); av.soltarCamara(); av.ocultar(false); const v = cam.vistas.nave; quieto() ? cam.poner({ p: v.p, t: v.t }) : cam.ir('nave', { dur: 1.7 }); }, 80); return; }
  av.saltar({ x: z.pie[0], z: z.pie[1] }, Math.PI, { dur: quieto() ? .01 : 1.4 });
}

/* Quien necesita la cámara la toma; al terminar, regresa detrás del avatar */
function tomarCamara(ocultar) { const n = ++tomada; av.cancelar(); av.soltarCamara(); av.ocultar(false); if (ocultar) setTimeout(() => { if (n === tomada && !av.siguiendo) av.ocultar(true); }, quieto() ? 0 : 420); }
function volver() {
  if (hablando || enActividad() || C.activa && C.maqs[C.activa].u.enCiclo || !av) return;
  document.body.classList.remove('r-act'); tomada++; if (!av.siguiendo) av.seguir({ dur: quieto() ? .01 : 1.1 }); else av.ocultar(false);
  if (regresaA) { const t = regresaA; regresaA = null; if (C.vistas.vista === 'planta') C.vistas.abrir(t); } C.pintar();
}
C.volver = () => setTimeout(volver, 80);

/* ───────────── lugares donde se trabaja ───────────── */
function abrirLugar(L) {
  cerrarFicha(); const l = Object.values(C.ACT).flat().filter(a => a.lugar === L.id && !(a.espera && !C.estado.dec[a.espera]));
  const p = hud.panel({ zona: 'der-arriba', titulo: L.nombre, texto: L.texto, cerrable: true, acciones: l.map(a => ({ texto: a.texto, al: () => { cerrarFicha(); a.al(); } })), alCerrar: () => { if (ficha?.p === p) { ficha = null; document.body.classList.remove('gr-ficha'); } } });
  ponFicha(p);
}
function cerrarFicha() { const f = ficha; ficha = null; document.body.classList.remove('gr-ficha'); f?.p.cerrar(); }
const ponFicha = p => { ficha = { p, x: av.posicion.x, z: av.posicion.z }; document.body.classList.add('gr-ficha'); };

/* Lleva a la mesa a hacer algo a la planta y la regresa a su hoja cuando termina */
C.hacer = async (a, e) => {
  cerrarFicha(); if (enActividad()) cerrarActividad(); if (a.mesa) return a.al();
  regresaA = e ? C.T[e.id] : null; C.vistas.poner('planta'); C.limpiar.length = 0;
  const l = typeof a.lugar === 'function' ? a.lugar() : a.lugar; if (!l) return a.al();
  if (!(await av.visitar(l, { al: () => a.al() }))) regresaA = null;
};
C.irCon = id => { if (C.vistas.vista === 'mesa') C.vistas.poner('mitad'); cerrarFicha(); if (enActividad()) cerrarActividad(); return av.visitar('p:' + id); };
/* Lo que se lee o se compara va a la mesa de trabajo, no a un cajón */
C.hoja = ({ titulo, sobre, nodo, acciones = [], alCerrar }) => {
  const antes = C.vistas.vista === 'planta' ? 'planta' : C.vistas.actual;
  const pie = h('div', { class: 'r-fila gr-pie' }, acciones.map(b => boton({ ...b, tipo: b.tipo || undefined })));
  const t = { id: 'hoja', titulo, sobre, montar: caja => { caja.append(h('div', { class: 'r-trab gr-hoja' }, nodo, pie)); } }; C.vistas.abrir(t);
  return { cuerpo: nodo, cerrar: () => { if (C.vistas.actual !== t) return; alCerrar?.(); if (antes === 'planta') { C.vistas.abrir(null); C.vistas.poner('planta'); } else C.vistas.abrir(antes); } };
};

/* ───────────── preguntar: cada quien entrega lo de su área ───────────── */
C.juntados = id => C.estado.hechos?.[id] || [];
function juntar(h1) {
  const H = C.estado.hechos ??= {}; let nuevos = 0; const llenas = [];
  for (const [e, r] of Object.entries(h1)) { const l = H[e] ??= [], n = l.length; for (const i of r) if (!l.includes(i)) l.push(i); l.sort((a, b) => a - b); nuevos += l.length - n; if (l.length > n && l.length === C.fuentes.total[e].length) llenas.push(e); }
  C.avance('juntados', Object.fromEntries(Object.entries(H).map(([k, v]) => [k, v.length]))); return { nuevos, llenas };
}
const abiertaQ = p => Object.keys(p.h).some(e => !ESPERA[e] || C.estado.dec[ESPERA[e]]);
const pendientesDe = id => (C.fuentes.P[id] || []).filter(p => abiertaQ(p) && Object.entries(p.h).some(([e, r]) => r.some(i => !C.juntados(e).includes(i))));
async function hablar(id) {
  if (hablando) return; if (id === 'beto') return hablarBeto(C.escena?.beto ? C.escena : C.D.escenas.find(e => e.beto && !C.estado['beto:' + e.id]) || C.D.escenas[0]);
  cerrarFicha(); const a = C.actores[id], pj = C.D.elenco[id], P = C.fuentes.P[id] || []; if (!P.length) return;
  hablando = id; document.body.classList.add('r-habla'); tomarCamara(false);
  if (a) {
    const ry = cara(id), sx = Math.sin(ry), sz = Math.cos(ry), x = a.posicion.x, z = a.posicion.z; a.atender(true, ry); av.mirar(a.posicion);
    C.volar({ p: [x + sx * 5 + sz * .8, 2.35, z + sz * 5 - sx * .8], t: [x + sz * .75, 1.2, z - sx * .75], dur: 1.5, suelta: false }); a.verA(mundo.camera); a.gesto('saludar');
  } else C.volar({ p: [SALA.x + .35, 3.1, 10.9], t: [SALA.x + .85, 1.5, 5], dur: 1.6, suelta: false });
  const resp = h('div', { class: 'gr-resp', 'aria-live': 'polite' }, h('p', { class: 'gr-nota', text: pulir(pj.en_el_taller || pj.rol) })), lista = h('div', { class: 'gr-pregs' });
  const llenas = new Set(); let juntos = 0;
  function pinta() {
    const vis = P.filter(abiertaQ), pend = pendientesDe(id);
    lista.replaceChildren(h('h4', { text: pend.length ? '¿Qué le preguntan?' : 'Ya les contó todo lo que tiene' }), ...vis.map(p => h('button', { type: 'button', class: 'gr-preg', data: { hecha: pend.includes(p) ? null : '' }, onclick: () => pregunta(p) }, p.t)),
      ...(vis.length < P.length ? [h('p', { class: 'gr-nota', text: 'Tendrá más que contar cuando corran el experimento.' })] : []));
  }
  function pregunta(p) {
    const es = Object.keys(p.h).filter(e => !ESPERA[e] || C.estado.dec[ESPERA[e]]), h1 = Object.fromEntries(es.map(e => [e, p.h[e]])), r = juntar(h1); juntos += r.nuevos; r.llenas.forEach(e => llenas.add(e));
    resp.replaceChildren(h('h4', { text: p.t }), C.listaHechos(es.flatMap(e => p.h[e].map(i => C.D.esc[e].se_sabe[i])))); resp.scrollTop = 0; C.sonido?.tocar('clic', { vol: .3 });
    if (a) { a.gesto(r.nuevos ? 'explicar' : 'asentir'); a.hablar(2.6); } if (r.nuevos) C.evento('entrevista', `Le preguntaron a ${pulir(pj.nombre)}: ${p.t}`, 'preg:' + p.id); pinta(); C.vistas.pintarLado();
  }
  pinta();
  const panel = hud.panel({ zona: 'der-arriba', clase: 'gr-charla', sobre: pulir(pj.rol).split('.')[0], titulo: pulir(pj.nombre), nodo: h('div', null, resp, lista), acciones: [{ texto: id === 'aurora' ? 'Colgar' : 'Despedirse', tipo: 'prim', al: () => fin() }] });
  const tecla = ev => { if (ev.key === 'Escape' && !document.querySelector('.k-capa--modal > *')) { ev.preventDefault(); ev.stopImmediatePropagation(); fin(); } }; document.documentElement.addEventListener('keydown', tecla, true); requestAnimationFrame(() => lista.querySelector('button')?.focus({ preventScroll: true }));
  function fin() {
    if (!hablando) return; document.documentElement.removeEventListener('keydown', tecla, true); panel.cerrar(); if (a) { a.verA(null); a.atender(false); a.gesto('asentir'); } hablando = null; document.body.classList.remove('r-habla'); mundo.lienzo.focus({ preventScroll: true }); C.volver();
    const e = [...llenas].map(k => C.D.esc[k])[0];
    if (e) hud.aviso({ titulo: `Ya tienen todo lo de «${e.titulo}»`, texto: 'Pueden decidir en la mesa de trabajo.', tono: 'ok', dur: 9000, accion: { texto: 'Abrir la hoja', al: () => C.vistas.abrir(C.T[e.id]) } });
    else if (juntos && C.vistas.vista !== 'planta') C.vistas.pintar();
  }
  C.charla = { fin, pregunta: k => pregunta(P[k]), P };
}
C.hablar = hablar;

/* ───────────── la mesa de trabajo y lo que falta ───────────── */
const ETAPAS = [
  { id: 'llamada', n: 'La llamada', mision: 'Escuchen a Aurora y decidan qué abren' }, { id: 'junta', n: 'La junta', mision: 'Encuentren dónde duele más y fijen la meta' }, { id: 'gemba', n: 'Gemba', mision: 'Recorran las máquinas y junten hechos' },
  { id: 'dm', n: 'Medir', mision: 'Midan el calor, el defecto y su propia medición' }, { id: 'analyze', n: 'Analizar', mision: 'Encuentren las causas y diseñen el experimento' }, { id: 'ic', n: 'Mejorar y controlar', mision: 'Corran el experimento y sosténganlo' }, { id: 'cierre', n: 'Cierre', mision: 'Digan dónde quedó el proyecto de verdad' }
];
C.T = {};
function ponerMesa() {
  const D = C.D; for (const e of D.escenas) { C.T[e.id] = hojaEscena(C, e); C.T[e.id].grupo = ETAPAS.find(x => x.id === e.sello)?.n; }
  const alt = (e, k) => (e.decision?.alternativas || [])[+String(k).slice(3)] || {};
  C.camino = crearCamino({ caso: 'green', escenas: D.escenas, leer: id => C.estado.dec[id] || null, corregir: (id, t) => { C.estado.dec[id].corrige = t; guardar(); C.avance('corrige:' + id, t); },
    opcion: (e, k) => pulir(alt(e, k).opcion || ''), consecuencia: (e, k) => habria(alt(e, k)), abrir: e => C.vistas.abrir(C.T[e.id]), abrirCamino: () => C.vistas.abrir(C.T.CAMINO), pintar: () => C.pintar(),
    finalVisto: () => !!C.estado.finalVisto, alVerFinal: () => { const f = C.camino.estado().final?.titulo || 'Como el equipo real'; if (C.estado.finalVisto === f) return; C.estado.finalVisto = f; guardar(); C.avance('final', f); } });
  C.T.CAMINO = { ...C.camino.trabajo, grupo: 'Cierre' };
  C.vistas = crearVistas(mundo, hud, { lateral: crearLado(C), inicio: () => [...D.escenas.map(e => C.T[e.id]), C.T.CAMINO], alCambiar: v => { if (v === 'mesa') { cerrarFicha(); av.cancelar(); } } });
  C.escena = D.escenas[Math.min(C.estado.i || 0, D.escenas.length - 1)];
  R.lista({ etapas: ETAPAS, etapa: C.escena.sello, pendientes, alEtapa: id => { if (C.escena.sello !== id) ponerEscena(D.escenas.find(e => e.sello === id)); }, pie: [{ texto: 'Los siete sellos', al: () => hud.sellos.abrir() }] });
}
function pendientes() {
  const D = C.D, vis = Object.keys(C.estado.vistas || {}).length, n = Object.keys(C.maqs).length, l = [];
  for (const e of D.escenas) {
    if (e.id === 'G01') l.push({ etapa: 'llamada', titulo: 'Contestar la llamada', nota: 'Aurora está en la pantalla de la sala', hecho: !pendientesDe('aurora').length, al: () => C.irCon('aurora') });
    if (e.id === 'G03') l.push({ etapa: 'gemba', titulo: 'Visitar las máquinas', nota: `${vis} de ${n}, mínimo 3`, hecho: vis >= 3, al: abrirMaquinas });
    const s = C.T[e.id].estado(); l.push({ etapa: e.sello, titulo: e.titulo, nota: s.texto, hecho: s.hecho, al: () => C.vistas.abrir(C.T[e.id]) });
  }
  const k = C.T.CAMINO.estado(); l.push({ etapa: 'cierre', titulo: C.T.CAMINO.titulo, nota: k.texto, hecho: k.hecho, al: () => C.vistas.abrir(C.T.CAMINO) });
  return l;
}
function ponerEscena(e) { C.escena = e; C.estado.i = C.D.escenas.indexOf(e); guardar(); try { REG()?.etapa?.(e.sello); } catch (x) { /* opcional */ } R.abrirEtapa(e.sello); mision(); }
C.ponerEscena = ponerEscena;
function mision() { const E = ETAPAS.find(x => x.id === C.escena.sello); C.barra.mision({ sobre: `Etapa ${ETAPAS.indexOf(E) + 1} de 7, ${E.n.toLowerCase()}`, texto: E.mision, hecho: hechas().length, total: C.D.escenas.length }); }
C.pintar = () => { R?.pintar(); mision(); C.vistas?.pintarLado(); };

const idPiloto = D => String(D.exp?.maquina || '').replace(/[-\s]/g, '').toUpperCase();
C.piloto = () => C.maqs[idPiloto(C.D)] || Object.values(C.maqs)[0];

/* ───────────── estado guardado ───────────── */
const CLAVE = 'dm_green_planta_v1';
function leerEstado() { const base = { i: 0, dec: {}, vistas: {} }; if (q.has('nuevo')) return base; try { return { ...base, ...JSON.parse(localStorage.getItem(CLAVE) || '{}') }; } catch (e) { return base; } }
function guardar() { if (recuperando) return; try { localStorage.setItem(CLAVE, JSON.stringify(C.estado)); } catch (e) { /* sin almacenamiento */ } }
const hechas = () => Object.keys(C.estado?.dec || {});
C.avance = (clave, valor = true) => { if (recuperando) return; C.estado[clave] = valor; guardar(); try { REG()?.avance('green.' + clave, valor); } catch (e) { /* nada */ } };
C.guardar = guardar;
C.evento = (tipo, txt, clave) => { try { REG()?.evento(tipo, { txt, clave }); } catch (e) { /* nada */ } };
C.colgar = id => { try { if (id && !C.sombras.dominadas().includes(id)) C.sombras.colgar(id); } catch (e) { console.warn(e); } };
C.volar = ({ suelta = true, ...v }) => { if (suelta) { document.body.classList.add('r-act'); tomarCamara(true); } return quieto() || q.has('quieto') ? (cam.poner(v), Promise.resolve()) : cam.volar({ dur: 1.6, ...v }); };
C.irVista = (n, dur = 1.6) => { const v = cam.vistas[n]; if (!v) return; document.body.classList.add('r-act'); tomarCamara(!/^(nave|general|doe)/.test(n)); return quieto() || q.has('quieto') ? cam.poner({ p: v.p, t: v.t }) : cam.ir(n, { dur }); };

/* ───────────── módulos de actividad (se cargan cuando hacen falta) ───────────── */
const mods = {};
function modulo(n) { return mods[n] || (mods[n] = import(`./${n}.js`).catch(e => { console.error(e); delete mods[n]; hud.aviso({ titulo: 'Esta parte todavía no está lista', texto: 'Sigan con la escena.', tono: 'alerta' }); throw e; })); }
C.modulo = modulo;
const E_ = k => () => C.estado[k], mTermica = () => 'maq:' + (C.activa && C.maqs[C.activa].d.temps ? C.activa : Object.values(C.maqs).find(m => m.d.temps)?.id), mPiloto = () => 'maq:' + C.piloto().id;
/* lo que se hace en la planta por escena. lugar: a dónde hay que caminar; mesa: se abre en la mesa de trabajo */
const ACT = C.ACT = {
  G01: [{ texto: 'Ver las viseras devueltas', nota: 'En la mesa de calidad', lugar: 'calidad', hecho: E_('devueltas'), al: () => verDevueltas() }],
  G02: [{ texto: 'Levantar el scrap sobre la nave', nota: 'Una barra sobre cada máquina', hecho: E_('barras:scrap_usd'), al: () => modulo('gemba').then(m => m.barras(C, 'scrap')) }],
  G03: [{ texto: 'Correr un ciclo', nota: 'Frente a la máquina piloto', lugar: mPiloto, hecho: E_('ciclos'), al: () => { correrCiclo(C.piloto().id); } }, { texto: 'Ver la máquina por dentro', nota: 'El conjunto caliente se vuelve de cristal', lugar: mPiloto, hecho: E_('rayosx'), al: () => rayosX(C.piloto().id) },
    { texto: 'Levantar los paros sobre la nave', nota: 'De la bitácora de mantenimiento', hecho: E_('barras:paros_min'), al: () => modulo('gemba').then(m => m.barras(C, 'paros')) }, { texto: 'Comparar las máquinas', nota: 'Solo salen las que ya visitaron', mesa: true, hecho: E_('comparar'), al: () => modulo('gemba').then(m => m.comparar(C)) }],
  G04: [{ texto: 'Medir la nervadura', nota: 'Primero predicen, luego miden', lugar: mTermica, hecho: E_('termico'), al: () => modulo('medir').then(m => m.estudioTermico(C)) }],
  G05: [{ texto: 'Marcar dónde cae el defecto', nota: 'En la mesa de calidad', lugar: 'calidad', hecho: E_('prediccion_picto'), al: () => modulo('medir').then(m => m.pictograma(C)) }],
  G06: [{ texto: 'Calificar las viseras', nota: 'Dos personas, sin verse', lugar: 'calidad', hecho: E_('msa'), al: () => modulo('estudios').then(m => m.estudioMedicion(C)) }],
  G07: [{ texto: 'Medir el plato en metrología', nota: 'Con la máquina de coordenadas', lugar: 'metro', hecho: E_('cmm'), al: () => modulo('estudios').then(m => m.metrologia(C)) }],
  G08: [{ texto: 'Ver el desgaste de la nervadura', nota: 'Junto a la máquina piloto', lugar: mPiloto, hecho: E_('desgaste'), al: () => modulo('estudios').then(m => m.desgaste(C)) }],
  G09: [{ texto: 'Ordenar las corridas', nota: 'Cambiar la temperatura cuesta tiempo', lugar: 'doe', hecho: E_('doe_orden'), al: () => modulo('doe').then(m => m.abrir(C, 'orden')) }],
  G10: [{ texto: 'Caminar el experimento', nota: '16 corridas, una por esquina', lugar: 'doe', espera: 'G09', hecho: () => (C.estado.doe_corridas || 0) >= 16, al: () => modulo('doe').then(m => m.abrir(C, 'correr')) }],
  G11: [{ texto: 'Ver el óptimo contra las corridas', nota: 'La esquina que nadie corrió', lugar: 'doe', espera: 'G10', hecho: E_('doe_optimo'), al: () => modulo('doe').then(m => m.abrir(C, 'optimo')) }],
  G12: [{ texto: 'Abrir el plan de control', nota: 'Con su carta y el orden de réplica', mesa: true, hecho: E_('control'), al: () => modulo('estudios').then(m => m.control(C)) }],
  G13: [{ texto: 'Ver dónde quedó el proyecto', nota: 'Lo hecho y lo que falta', mesa: true, hecho: E_('estado_real'), al: () => modulo('estudios').then(m => m.estadoReal(C)) }]
};
function cerrarActividad() { for (const f of C.limpiar.splice(0)) { try { f(); } catch (e) { console.warn(e); } } C.volver(); }
C.cerrarActividad = cerrarActividad;

function origenChip(o) { const t = o === 'real' ? 'real' : o === 'pendiente' ? 'pendiente' : 'supuesto'; return h('span', { class: 'gr-origen', data: { o: t }, text: t === 'real' ? 'Real' : t === 'pendiente' ? 'Pendiente' : 'Supuesto' }); }
C.origenChip = origenChip;
const liDato = s => h('li', null, origenChip(s.origen), h('p', { text: pulir(s.dato) }));
C.listaHechos = lista => h('ul', { class: 'gr-hechos' }, (lista || []).map(liDato));

/* ───────────── decisiones: junta de pie, voto secreto y lo que pasó de verdad ───────────── */
const partir = t => { const s = pulir(t || ''), k = s.search(/\.\s/); return k > 20 && k < 170 ? s.slice(0, k + 1) : (s.length > 170 ? s.slice(0, 167) + '…' : s); };
const habria = a => pulir(a.que_habria_pasado).replace(/\s*Es (?:el final F\d|la (?:opción \w de la )?decisión D\d) del curso\.?/g, '');
async function decidir(e) {
  const d = e.decision; if (!d) return;
  if (enActividad()) cerrarActividad();
  let ops = [{ clave: 'real', titulo: partir(d.real?.que?.dato), consecuencia: { titulo: 'Es lo que hizo el equipo', texto: pulir(d.real?.por_que?.dato || ''), calidad: 'buena' } },
    ...(d.alternativas || []).map((a, k) => ({ clave: 'alt' + k, titulo: pulir(a.opcion), consecuencia: { titulo: 'Lo que habría pasado', texto: habria(a) + ' Esto es un supuesto del curso: no ocurrió.', calidad: 'mala' } }))];
  ops = ops.slice(0, 4);
  const giro = e.n % ops.length; ops = ops.slice(giro).concat(ops.slice(0, giro));
  ops.forEach((o, k) => { o.id = 'abcd'[k]; });
  for (const id of e.quienes || []) C.actores[id]?.verA?.(mundo.camera);          // junta de pie: el elenco voltea a la mesa
  const quien = (e.quienes || []).map(id => C.D.elenco[id]).find(p => p && p.id !== 'mesa' && p.id !== 'beto');
  const r = await hud.decision({ id: e.id, sobre: `Decisión de la escena ${e.n}`, quien: quien ? { nombre: quien.nombre, linea: pulir(quien.rol) } : null, pregunta: pulir(d.pregunta), opciones: ops, alPausar: on => mundo.pausar(on), ...(q.get('votantes') ? { votantes: q.get('votantes').split(',') } : {}) });
  for (const id of e.quienes || []) C.actores[id]?.verA?.(null);
  const idEl = r && (r.opcion?.id || r.opcion); if (!idEl) return;
  const elegida = ops.find(o => o.id === idEl) || {};
  C.estado.dec[e.id] = { clave: elegida.clave, votos: r.conteo || null, unanime: !!r.unanime }; guardar();
  try { REG()?.avance('green.dec:' + e.id, elegida.clave === 'real' ? 'como el equipo real' : 'otro camino'); } catch (_) { /* nada */ }
  finEscena(e); C.pintar(); C.vistas.abrir(C.T[e.id]);
  setTimeout(() => { const s = C.vistas.el.querySelector('[data-resultado]'); s?.scrollIntoView({ block: 'start', behavior: quieto() ? 'auto' : 'smooth' }); s?.focus({ preventScroll: true }); }, 520);
}
C.decidir = decidir;
C.consecuencia = (e, clave) => { const a = (e.decision?.alternativas || [])[+String(clave).slice(3)]; return a ? `${habria(a)} Esto es un supuesto del curso: no ocurrió.` : 'Comparen con lo que hizo el equipo real.'; };
function finEscena(e) {
  C.colgar(HERR[e.id]);
  if (C.D.escenas.filter(x => x.sello === e.sello).every(x => C.estado.dec[x.id]) && !C.estado['aviso:' + e.sello]) {
    C.estado['aviso:' + e.sello] = true; guardar();
    hud.aviso({ titulo: 'Ya pueden pedir el sello', texto: 'Terminaron las decisiones de esta etapa. Elijan quién la explica.', tono: 'ok', dur: 6000, accion: { texto: 'Pedir sello', al: () => hud.sellos.pedir(e.sello) } });
  }
}

/* ───────────── Beto, el aprendiz (siempre supuesto). No se dice qué tipo de respuesta es mejor hasta que la mesa elige ───────────── */
async function hablarBeto(e) {
  const b = e.beto, A = C.actores.beto; if (!b || !A) return;
  A.verA?.(av.actor); A.hablar?.(3);
  C.voz?.decir('beto', pulir(b.dice).replace(/[«»]/g, ''));
  const r = await hud.modal({ titulo: 'Beto: ' + pulir(b.dice), texto: pulir(b.papel) + ' Beto es un personaje del curso: no cambia ningún hecho. ¿Qué hacen?', cerrable: true,
    acciones: [{ texto: 'Darle la respuesta', valor: 'respuesta' }, { texto: 'Hacerle una pregunta', valor: 'pregunta' }, { texto: 'Regañarlo', valor: 'regano' }] }).fin;
  A.verA?.(null); if (!r) return;
  const txt = { pregunta: `Le preguntan: «${pulir(b.pregunta_que_lo_ayuda)}» ${pulir(b.aprende)}`, respuesta: pulir(b.si_le_dan_la_respuesta), regano: pulir(b.si_lo_reganan) }[r];
  A.gesto?.(r === 'pregunta' ? 'pensar' : r === 'regano' ? 'bajarMirada' : 'asentir');
  C.evento('entrevista', `Con Beto en la escena ${e.n}: ${r === 'pregunta' ? 'le hicieron la pregunta' : r === 'respuesta' ? 'le dieron la respuesta' : 'lo regañaron'}`, 'beto:' + e.id);
  C.avance('beto:' + e.id, r);
  hud.aviso({ titulo: r === 'pregunta' ? 'Beto lo descubre solo' : r === 'respuesta' ? 'Beto lo apunta, sin entenderlo' : 'Beto se calla', texto: txt, tono: r === 'pregunta' ? 'ok' : r === 'regano' ? 'mal' : 'info', dur: 14000 });
}
C.hablarBeto = hablarBeto;

/* ───────────── el elenco: rol real, nombre ficticio ───────────── */
function abrirEquipo() {
  const D = C.D, nodo = h('div', null, D.guion.elenco.filter(p => p.id !== 'mesa').map(p => h('div', { class: 'gr-med' }, h('b', { text: pulir(p.nombre) }), h('span', { text: pulir(p.rol) }), h('span', { text: pulir(p.en_el_taller || '') }),
    C.actores[p.id] ? h('div', null, h('button', { type: 'button', class: 'k-btn k-btn--chico', text: 'Caminar con ' + pulir(p.nombre), onclick: () => { caj.cerrar(); C.irCon(p.id); } }), C.fuentes.P[p.id] && h('small', { text: pendientesDe(p.id).length ? `Le faltan ${pendientesDe(p.id).length} por preguntar` : 'Ya les contó todo' })) : null)),
    h('p', { class: 'gr-nota', text: 'Los puestos son los del proyecto. Los nombres son inventados para el curso.' }));
  const caj = hud.detalle({ lado: 'izq', alto: 'lleno', sobre: 'Quién es quién en el taller', titulo: 'Equipo', nodo });
}

/* ───────────── máquinas: ir, ficha, ciclo y vista por dentro ───────────── */
let ficha = null, etqFase = null;
function activar(id, { silencio = false } = {}) {
  const M = C.maqs[id]; if (!M) return null;
  if (C.activa && C.activa !== id) { const ant = C.maqs[C.activa]; if (ant.u.enRayosX()) ant.u.rayosX(false); ant.u.mapaCalor.visible = false; }
  C.activa = id;
  if (!silencio) { M.punto?.estado('visto'); C.avance('vistas', { ...(C.estado.vistas || {}), [id]: true }); }
  return M;
}
C.activar = activar;
C.apartar = (M, on = true) => { const a = C.actores.meche; if (a && Math.abs(a.posicion.x - M.x) < 2.2) a.poner(M.x + (on ? -1.25 : -.42), M.z + (on ? 1.75 : 1.18), on ? 2.6 : Math.PI - .25); };

function filaDato(dl, nombre, valor, tono) { dl.append(h('dt', { text: nombre }), h('dd', { data: { t: tono || null }, text: valor })); }
function datosMaquina(M) {
  const d = M.d, D = C.D, dl = h('dl', { class: 'gr-datos' });
  if (d.papel) filaDato(dl, 'En el proyecto', pulir(d.papel, { corto: true }));
  filaDato(dl, 'Scrap por visera abierta', d.scrap_usd != null ? dinero(d.scrap_usd) : 'sin dato', d.scrap_usd == null ? 'pend' : null);
  if (d.piezas != null) filaDato(dl, 'Piezas de scrap', d.piezas.toLocaleString('es-MX'));
  if (d.temp_media != null) filaDato(dl, 'Nervadura, promedio', `${fmt(d.temp_media)} °C`, D.minimo != null && d.temp_media < D.minimo ? 'mal' : null);
  if (d.temp_desv != null) filaDato(dl, 'Cuánto se mueve (desviación)', `${fmt(d.temp_desv)} °C`);
  if (d.lecturas != null) filaDato(dl, `Lecturas abajo de ${D.minimo} °C`, `${d.abajo_de_343} de ${d.lecturas}`, d.abajo_de_343 / d.lecturas > .5 ? 'mal' : null);
  else filaDato(dl, 'Estudio térmico', 'fuera del estudio', 'pend');
  if (d.marcas_pictograma != null) filaDato(dl, 'Marcas en el pictograma', String(d.marcas_pictograma));
  if (d.paros_min != null) filaDato(dl, 'Paros por «abiertas»', `${d.paros_min} min`);
  if (d.tiempo_muerto != null) filaDato(dl, 'Tiempo muerto, unidad pendiente', fmt(d.tiempo_muerto, 2));
  if (d.reportes_cliente != null) filaDato(dl, 'Reportes de Aurora', String(d.reportes_cliente));
  if (d.receta) filaDato(dl, 'Receta: melt, seal, temp.', `${fmt(d.receta.melt)} s, ${fmt(d.receta.seal)} s, ${fmt(d.receta.temp, 0)} °C`);
  return dl;
}
C.datosMaquina = datosMaquina;

function irMaquina(id) {
  const M = activar(id); if (!M) return;
  cerrarFicha();
  const p = hud.panel({ zona: 'der-arriba', sobre: 'Termoformadora', titulo: M.d.nombre, nodo: datosMaquina(M), cerrable: true, alCerrar: () => { if (ficha?.p === p) { ficha = null; document.body.classList.remove('gr-ficha'); } },
    acciones: [{ texto: 'Correr un ciclo', al: () => { cerrarFicha(); correrCiclo(id); } }, { texto: 'Ver por dentro', al: () => { cerrarFicha(); rayosX(id); } }, M.d.temps ? { texto: 'Medir la nervadura', icono: 'instrumento', al: () => { cerrarFicha(); modulo('medir').then(m => m.estudioTermico(C, id)); } } : null].filter(Boolean) });
  ponFicha(p); C.pintar();
  C.evento('hallazgo', 'Visitaron la ' + M.d.nombre, 'maq:' + id);
}
C.irMaquina = irMaquina;

function abrirMaquinas() {
  const lista = Object.values(C.maqs);
  const nodo = h('div', null, h('p', { class: 'gr-nota', style: { marginTop: 0 }, text: pulir(C.D.guion.maquinas.cuantas_son?.mientras || '') }),
    h('ol', { class: 'gr-ruta' }, lista.map(M => h('li', null, h('button', { type: 'button', 'aria-current': C.activa === M.id ? 'true' : null, onclick: () => { caj.cerrar(); if (C.vistas.vista === 'mesa') C.vistas.poner('mitad'); av.visitar('maq:' + M.id); } }, h('b', { text: M.d.nombre.replace(/^TF-?/, '') }), h('span', { text: 'Termoformadora ' + M.d.nombre }), h('small', { text: C.estado.vistas?.[M.id] ? 'visitada' : (M.d.enEstudio ? 'en el estudio' : 'fuera del estudio') }))))),
    h('p', { class: 'gr-nota', text: 'Visítenlas y comparen: cuál pierde más dinero, cuál trabaja más fría, cuál se mueve más. La ficha de cada una sale al llegar.' }));
  const caj = hud.detalle({ lado: 'izq', alto: 'lleno', sobre: 'Gemba', titulo: 'Las termoformadoras', nodo, acciones: [{ texto: 'Ver toda la nave', al: () => { caj.cerrar(); irZona(ZONAS_MAPA.at(-1)); } }, { texto: 'Comparar las máquinas', tipo: 'prim', al: () => { caj.cerrar(); modulo('gemba').then(m => m.comparar(C)); } }] });
}

const FASES = {
  carga: ['plato', 'Carga: visera abierta, tela arriba'], giro: ['plato', 'El plato de carga gira 180 grados'], regreso: ['nido', 'La visera queda en el nido, núcleo arriba'],
  baja: ['caliente', 'Baja el conjunto caliente'], fusion: ['nervadura', 'Fusión: la nervadura toca el contorno'], sube: ['caliente', 'Sube el conjunto caliente'],
  cierre: ['nido', 'La visera se dobla y cierra'], sellado: ['bladder', 'Sellado: el bladder aprieta'], cepillo: ['cepillo', 'El cepillo limpia la cara caliente'], libre: ['nido', 'Sale la visera cerrada']
};
async function correrCiclo(id, { vistaCam = true, gapMm = 0, retirar = true } = {}) {
  const M = activar(id || C.piloto().id); if (!M || M.u.enCiclo) return null;
  const u = M.u, a = C.actores.meche, rec = M.d.receta || {}; if (a) a.poner(M.x - .42, M.z + 1.18, Math.PI - .25);
  if (vistaCam && !u.enRayosX()) C.irVista('tf:' + M.id, 1.2);
  u.vel = +q.get('vel') || (quieto() ? 3 : 1);
  u.alFase = (n, info) => {
    etqFase?.quitar(); const f = FASES[n]; if (!f) return;
    etqFase = hud.etiqueta({ ancla: u.partes[f[0]], texto: f[1] + (info.seg ? `, ${fmt(info.seg)} s` : ''), sub: info.supuesto ? 'Supuesto: el video no lo muestra' : (n === 'fusion' ? 'Melt time de esta máquina' : ''), tono: info.supuesto ? 'amarillo' : 'tinta', lado: 'auto', dist: 96 });
    if (n === 'giro') C.sonido?.tocar('neumatico'); if (n === 'baja') C.sonido?.tocar('motor'); if (n === 'fusion') C.sonido?.tocar('golpe'); if (n === 'libre') C.sonido?.tocar('bien');
    if (n === 'carga') a?.anim('trabajar'); if (n === 'giro') a?.anim('reposo');
  };
  u.cargar();
  const v = await u.ciclo({ receta: rec, gapMm });
  etqFase?.quitar(); etqFase = null;
  if (v && retirar) {
    C.planta.attach(v); const n = M.salidas.length;
    await mundo.mover(v, [M.x - 1.02, .835 + (n % 4) * .024, M.z + .7], { dur: .7 / u.vel, arco: .22 });
    M.salidas.push(v); if (M.salidas.length > 4) M.salidas.shift().removeFromParent();
  }
  if (v) { C.avance('ciclos', (C.estado.ciclos || 0) + 1); C.evento('hallazgo', 'Vieron un ciclo completo en la ' + M.d.nombre, 'ciclo:' + M.id + ':' + C.estado.ciclos); }
  if (!enActividad()) setTimeout(volver, 700);
  return v;
}
C.correrCiclo = correrCiclo;

let panelRx = null;
function rayosX(id) {
  const M = activar(id || C.activa || C.piloto().id), u = M.u, on = !u.enRayosX();
  u.rayosX(on); panelRx?.cerrar(); panelRx = null;
  if (!on) { if (!u.enCiclo) u.pose('reposo'); return; }
  C.irVista('rx:' + M.id, 1.4);
  const pose = p => { if (u.enCiclo) return; if (!u.visera) u.cargar(); u.pose(p); };
  pose('fusion');
  panelRx = hud.panel({ zona: 'der-abajo', sobre: 'Vista por dentro', titulo: 'Lo que normalmente no se ve', texto: 'El conjunto caliente y el plato se ven de cristal. La nervadura es el contorno que brilla: es lo único que toca el plástico.',
    nodo: h('p', { class: 'gr-nota', text: 'El doblez de la visera, los sliders y las bolsas del bladder son un supuesto del modelo: el video de la máquina no los muestra. Está en las preguntas abiertas.' }),
    acciones: [{ texto: 'Fusión', al: () => pose('fusion') }, { texto: 'Sellado', al: () => pose('sellado') }, { texto: 'Cepillo', al: () => pose('cepillo') }, { texto: 'Correr un ciclo', al: () => correrCiclo(M.id, { vistaCam: false }) }, { texto: 'Cerrar la vista', tipo: 'prim', al: () => cerrarActividad() }] });
  const p = panelRx; C.limpiar.push(() => { if (u.enRayosX()) { u.rayosX(false); if (!u.enCiclo) u.pose('reposo'); } p.cerrar(); if (panelRx === p) panelRx = null; });
  C.avance('rayosx');
}
C.rayosX = rayosX;

/* ───────────── escena 1: las viseras devueltas sobre la mesa de calidad ───────────── */
let devueltas = null;
function verDevueltas() {
  cerrarActividad();
  const m = C.mesaCalidad;
  if (!devueltas) {
    devueltas = [-.62, 0, .62].map((dx, k) => { const v = viseraCerrada({ tela: ['#9a9ca0', '#5b5e63', '#303236'][k], gapMm: k === 1 ? 9 : 0 }); v.position.set(m.x + dx, m.y + .004, m.z - .05); v.rotation.y = (k - 1) * .12; C.planta.add(v); return v; });
    const grumo = P.esfera(.012, plastico('#3a3d42'), m.x + .86, m.y + .012, m.z + .16, C.planta, 8); grumo.scale.set(1.7, .6, 1); devueltas.push(grumo);   // plástico suelto: el origen del ruido
  }
  devueltas.forEach(v => { v.visible = true; });
  C.volar({ p: [m.x + .15, 1.8, m.z + 1.3], t: [m.x, .9, m.z] });
  const fotos = (C.escena?.expediente || []).find(x => /foto/i.test(x));
  const etqs = [['Referencia: canto cerrado', 'Línea recta y continua', 'tinta'], ['Visera abierta', 'El canto no termina de cerrar', 'rojo'], ['Ruido al agitarla', 'Plástico suelto por dentro', 'rojo']].map(([t, s, tono], k) => hud.etiqueta({ ancla: devueltas[k].userData.canto, texto: t, sub: s, tono, dist: 64 + k * 14 }));
  const p = hud.panel({ zona: 'der-abajo', sobre: 'Sobre la mesa de calidad', titulo: 'Lo que regresó Aurora', texto: 'Miren cada pieza antes de leer la queja. Describan lo que ven, sin causa y sin solución.', nodo: fotos ? h('p', { class: 'gr-nota', text: pulir(fotos) }) : null, acciones: [{ texto: 'Terminar', tipo: 'prim', al: () => cerrarActividad() }] });
  C.limpiar.push(() => { etqs.forEach(x => x.quitar()); p.cerrar(); devueltas.forEach(v => { v.visible = false; }); });
  C.avance('devueltas');
}

/* ───────────── revisiones automáticas de cada sello ───────────── */
function declararRegistro(D) {
  const R = REG(); if (!R?.declarar) return;
  const sellos = {};
  for (const s of SELLOS) {
    const es = D.escenas.filter(e => e.sello === s); if (!es.length) continue;
    sellos[s] = {
      entrega: es.flatMap(e => e.expediente || []).map(x => pulir(x)).join(' '),
      corrobora: es.map(e => pulir(e.herramienta?.error_tipico || '')).filter(Boolean).map(x => 'Que no caigan en esto: ' + x).join(' '),
      ahora: es.map(e => e.titulo).join('. '),
      revisar: (estado, reg) => {
        const av = reg?.avance || {}, med = (reg?.bitacora || []).filter(b => b.tipo === 'medicion').length, n = k => av['green.' + k];
        const filas = es.map(e => ({ txt: `Escena ${e.n}, ${e.titulo}: decisión tomada${n('dec:' + e.id) ? ' (' + n('dec:' + e.id) + ')' : ''}`, ok: !!n('dec:' + e.id) }));
        for (const e of es) { const k = n('juntados')?.[e.id] || 0, m = C.fuentes?.total[e.id].length || (e.se_sabe || []).length, j = n('entregadas')?.[e.id] || 0, te = e.expediente?.length || 0; filas.push({ txt: `Escena ${e.n}: juntaron ${k} de ${m} datos en la planta`, ok: k >= m * .6 }); if (te) filas.push({ txt: `Escena ${e.n}: ${j} de ${te} entregables, escritos o en papel`, ok: j === te }); }
        const vis = Object.keys(n('vistas') || {}).length;
        if (s === 'gemba') filas.push({ txt: `Vieron ${n('ciclos') || 0} ciclos completos de la máquina`, ok: (n('ciclos') || 0) >= 1 }, { txt: 'Abrieron la vista por dentro', ok: !!n('rayosx') }, { txt: `Visitaron ${vis} máquinas`, ok: vis >= 3 });
        if (s === 'dm') filas.push({ txt: `${med} mediciones registradas`, ok: med >= 6 }, { txt: 'Predijeron antes de medir la nervadura', ok: !!n('prediccion_termica') }, { txt: 'Predijeron antes de ver el pictograma', ok: !!n('prediccion_picto') }, { txt: 'Hicieron el estudio de medición', ok: !!n('msa') });
        if (s === 'analyze') filas.push({ txt: 'Midieron el plato en metrología', ok: !!n('cmm') }, { txt: 'Ordenaron las corridas del experimento', ok: !!n('doe_orden') });
        if (s === 'ic') filas.push({ txt: `Corrieron ${n('doe_corridas') || 0} corridas del experimento`, ok: (n('doe_corridas') || 0) >= 8 }, { txt: 'Compararon el óptimo contra lo observado', ok: !!n('doe_optimo') }, { txt: 'Abrieron el plan de control', ok: !!n('control') });
        if (s === 'cierre') filas.push({ txt: 'Leyeron dónde quedó el proyecto de verdad', ok: !!n('estado_real') });
        return filas;
      }
    };
  }
  try { R.declarar('green', { nombre: TITULO, sellos, ahora: () => (C.escena ? `Escena ${C.escena.n}: ${C.escena.titulo}` : '') }); } catch (e) { console.warn('registro', e); }
}
