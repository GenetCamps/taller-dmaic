/* Caso Black, «El gasket que se mueve»: planta de espumado de puertas.
   La mesa la camina con su avatar, junta los datos preguntando y trabaja en su mesa a media pantalla o completa.
   Parámetros: ?nuevo ?mudo ?limpio ?libre ?escena=B04 ?vista= ?calidad= ?votantes=Ana,Luis
   Todo dato del caso se lee de privado/ al arrancar. Aquí no hay cifras ni nombres reales. */
import * as THREE from 'three';
import { crearMundo, hayWebGL2 } from '../kit/motor.js';
import { crearNave } from '../kit/nave.js';
import * as P from '../kit/piezas.js';
import { mat, pintado, DISP } from '../kit/materiales.js';
import { crearActor } from '../kit/personajes.js';
import { crearSonido } from '../kit/sonido.js';
import { silencio as calla, silenciar } from '../kit/efectos.js';
import { crearVoz } from '../kit/voz.js';
import { crearHud, h, boton, quieto, pulir } from '../kit/hud.js';
import { leerPrivadoJSON, leerPrivadoCSV, azar } from '../kit/datos.js';
import { crearAvatar, VISITANTES } from '../kit/avatar.js';
import { crearVistas } from '../kit/vistas.js';
import { crearRecorrido } from '../kit/recorrido.js';
import { crearModelo, fmt } from './modelo.js';
import { crearMolde } from './molde.js';
import { crearMaquina, ruedaLejos } from './maquina.js';
import { crearBanco } from './banco.js';
import { crearHistoria, chip, dato, limpio } from './historia.js';
import { crearFuentes, ESPERA } from './fuentes.js';
import { hojaEscena, crearLado } from './hojas.js';
import { crearCamino } from '../kit/caminos.js';
import { crearExperimento } from './experimento.js';
import { crearFinanzas } from './finanzas.js';
import { AREAS, crearAreas, brazo as armaBrazo } from './areas.js';
import { crearLineas } from './lineas.js';
import { crearTraza } from './traza.js';
import { crearDoe, abrirPlanos } from './doe.js';
import { abrirLaboratorio } from '../kit/laboratorio.js';
import { declararRegistro } from './registro_black.js';

const q = new URLSearchParams(location.search), PI = Math.PI;
const REG = window.DM_REG;
let recuperando = false; // llegó el avance de otra laptop: se vuelve a abrir la planta con eso y no se guarda lo de antes
REG?.config({ caso: 'black', etapa: () => ctx.estado?.sello || 'llamada', estado: () => ctx.estado, recuperado: () => { recuperando = true; location.reload(); } });

const ctx = { q, estado: null };
window.__black = ctx;

if (!hayWebGL2()) { document.body.append(h('p', { class: 'bk-sin', text: 'Este equipo no puede mostrar la planta en 3D. Abran la página en Edge o Chrome actualizado.' })); throw new Error('sin WebGL 2'); }

/* ───────────── mundo, HUD y datos ───────────── */
const mundo = crearMundo({ lienzo: '#escena', calidad: q.get('calidad') || 'auto', reducido: q.has('reducido') ? true : undefined,
  camara: { p: [1.5, 10.2, 24.2], t: [-.6, .4, 3.2], polar: [.2, 1.53], distancia: [.45, 40], teclado: false, caminar: false } });
const cam = mundo.cam;
const hud = crearHud(mundo, { nivel: 'black' });
const carga = hud.carga({ titulo: 'El gasket que se mueve', pista: 'Abriendo la planta' });

const [guion, cfg, doe, mse, lineasD, planosD, trazaD] = await Promise.all([
  leerPrivadoJSON('guion_black.json', 'privado/guion_black.json'), leerPrivadoJSON('ak_config.json', 'privado/ak_config.json'),
  leerPrivadoCSV('ak_doe.csv', 'privado/ak_doe.csv'), leerPrivadoCSV('ak_mse.csv', 'privado/ak_mse.csv'), leerPrivadoJSON('black_lineas.json', 'privado/black_lineas.json'), leerPrivadoJSON('black_planos.json', 'privado/black_planos.json'), leerPrivadoJSON('black_traza.json', 'privado/black_traza.json')]);
if (!guion || !cfg || !doe || doe.length < 16) { carga.error({ sinLlave: 'Black' }); throw new Error('sin datos del caso'); }
const modelo = crearModelo(cfg, doe, guion);
carga.avance(.25, 'Levantando la nave');

/* ───────────── nave ───────────── */
const MC = new THREE.Vector3(-4.6, 0, -3.4);            // centro de la espumadora A
const BANCO = new THREE.Vector3(7.4, 0, 3.4);           // banco del molde
const FARO = new THREE.Vector3(-18.2, 0, -.7);          // área del brazo Faro de calidad: entre el termoformado y la espumadora
const nave = crearNave(mundo, {
  ancho: 72, fondo: 46, centroZ: 2, turno: +q.get('turno') || 1,
  zonaActiva: { x0: -21.5, x1: 21.5, z0: -9.5, z1: 14.5 },
  lamparas: { zs: [-16, -3.9, 2.2, 14.6] },
  columnas: { cada: 21.6, desfase: 10.8, filas: [-10.6, 10.4] },
  ventanas: { muros: ['fondo', 'izq', 'der'] },
  portones: [{ muro: 'izq', pos: 6, ancho: 4.6, alto: 4.6, abierto: .6, rotulo: 'Andén 1' }],
  pasillos: [{ centro: 7.6, ancho: 2.4, de: -30, a: 30, color: '#2E9461', opacidad: .4 }],
  zonas: [
    { x0: MC.x - 5.2, z0: MC.z - 2.4, x1: MC.x + 3.9, z1: MC.z + 4.8, rotulo: 'A' },
    { x0: BANCO.x - 1.6, z0: BANCO.z - 1.9, x1: BANCO.x + 2.2, z1: BANCO.z + 1.5, rotulo: 'Moldes' },
    { x0: 9.75, z0: 1.5, x1: 12.1, z1: 4.9, rotulo: 'DOE' },
    { x0: FARO.x - 2.2, z0: FARO.z - 1.5, x1: FARO.x + 2.4, z1: FARO.z + 2.2, color: 'rojo', rotulo: 'Brazo Faro' },
    { x0: 9.6, z0: -6.4, x1: 15.2, z1: -2.2, color: 'rojo', rotulo: 'Calidad' },
    ...AREAS.map(a => ({ x0: a.zona[0], z0: a.zona[1], x1: a.zona[2], z1: a.zona[3], rotulo: a.corto }))
  ],
  letreros: [
    { num: 'A', nombre: 'Espumadora A', sub: 'Revólver de 8 tambores', x: MC.x, z: MC.z - 2.6, y: 7.9, activo: true },
    { num: 'M', nombre: 'Banco de moldes', sub: 'Molde en corte', x: BANCO.x + .4, z: BANCO.z - .6, y: 4.2 },
    { num: 'DE', nombre: 'Análisis de experimentos', sub: '', x: 10.9, z: 1.7, y: 4.2 }, { num: 'BF', nombre: 'Medición con brazo Faro', sub: '', x: FARO.x, z: FARO.z - 1.4, y: 4.4 },
    ...AREAS.map(a => ({ num: a.num, nombre: a.nombre, sub: '', x: a.x, z: a.zona[1], y: 4.6 }))
  ],
  relleno: { racks: true, linea: false, tarimas: false, conos: false }
});
const sonido = crearSonido({ volumen: .5, silencio: calla(), ambiente: { nave: .6, extractor: .3 } });
const voz = crearVoz({ personajes: { beto: { genero: 'm', tono: 1.08 }, rosa: { genero: 'f', tono: .95 }, tomas: { genero: 'm', tono: .9 } } });
if (q.has('mudo')) { sonido.silencio = true; voz.activa = false; }

/* ───────────── planta ───────────── */
const planta = P.grupo('planta', mundo.scene);
const maquina = crearMaquina(mundo); maquina.g.position.copy(MC); mundo.agregar(maquina.g, planta);
cam.obstaculo?.(maquina.g);
/* los tambores giran y el mapa del piso no cuenta lo que se mueve: estas cajas invisibles los representan */
{ const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); P.caja(6.0, 1, 3.5, m, 0, .7, 0, maquina.g, { sombra: false }); P.caja(1.3, .8, 2.9, m, 0, .6, 2.7, maquina.g, { sombra: false }); }

// banco del molde: mesa de acero con el molde en corte encima
const banco3d = P.grupo('banco', planta); banco3d.position.copy(BANCO);
P.contacto(2.2, 2, 0, -.5, banco3d, .55);
P.caja(1.6, .06, 1.45, pintado('#3a4048', { rugosidad: .6, metal: .5 }), 0, .8, -.55, banco3d);
for (const [x, z] of [[-.72, -1.2], [.72, -1.2], [-.72, .1], [.72, .1]]) P.caja(.08, .78, .08, pintado('#2f5c8f'), x, .39, z, banco3d);
P.caja(1.5, .04, 1.3, pintado('#2f5c8f'), 0, .2, -.55, banco3d);
const molde = crearMolde(mundo, { modelo }); molde.g.position.set(BANCO.x, .85, BANCO.z); mundo.agregar(molde.g, planta);
// carro de herramienta junto al banco: lainas, llaves y vernier
const carro = P.grupo('carro', planta); carro.position.set(BANCO.x + 1.75, 0, BANCO.z - .3); carro.rotation.y = -.35;
P.caja(.7, .8, .5, pintado('#c8282e', { rugosidad: .45 }), 0, .45, 0, carro); P.caja(.74, .03, .54, mat.aceroOsc, 0, .865, 0, carro);
for (let i = 0; i < 5; i++) P.caja(.16, .004 + i * .002, .05, pintado('#7fb08a', { metal: .5 }), -.2 + i * .04, .885 + i * .003, .1 - i * .03, carro);
P.caja(.24, .012, .03, mat.inox, .15, .887, -.08, carro); P.caja(.012, .012, .09, mat.inox, .06, .887, -.05, carro);

// área del brazo Faro: la puerta parada en su soporte y el brazo sobre su columna
const metro = P.grupo('faro', planta); metro.position.copy(FARO);
P.caja(2.1, .14, 1.0, pintado('#23272c', { rugosidad: .25, metal: .1 }), .25, .83, 0, metro); P.caja(1.9, .76, .8, pintado('#59616d'), .25, .38, 0, metro);
const brazoF = armaBrazo(metro, n => P.grupo(n, metro, { din: true }), -.6, .9, -.2, 1.15); brazoF.vivo = false; mundo.animarPieza(metro);
/* cada lectura del estudio mueve el brazo a otro punto de la puerta */
ctx.palpar = i => { const k = Math.sin(i * 2.4); brazoF.pose = [.5 + k * .1, -1.95 - k * .14, -.95]; brazoF.giro = Math.cos(i * 1.7) * .4; };
P.caja(1.5, .09, .5, pintado('#dfe4e8', { metal: .8, rugosidad: .3 }), .5, .99, 0, metro); P.caja(1.4, .03, .4, pintado('#f6f7f5', { metal: 0, rugosidad: .35 }), .5, 1.05, 0, metro);
for (const s of [-.22, .22]) P.caja(1.46, .02, .025, pintado('#6d737b', { metal: 0, rugosidad: .85 }), .5, 1.06, s, metro); for (const x of [-.1, 1.1]) P.caja(.1, .08, .6, mat.aluminio, x, .93, 0, metro);
P.caja(.62, .04, .5, mat.aceroOsc, 1.85, .95, -.1, metro); P.caja(.06, .95, .06, mat.aceroOsc, 1.85, .47, -.1, metro); { const m = P.monitor({ ancho: .5, alto: .31, brillo: 1.1 }); m.position.set(1.85, 1.16, -.22); m.rotation.y = -.25; metro.add(m); }
P.caja(4.2, 2.1, .06, pintado('#dde2e6', { metal: 0, rugosidad: .8 }), .1, 1.05, -1.35, metro);

// estación de análisis de experimentos: dos pantallas con las corridas y su superficie
const mesaDoe = P.mesa({ ancho: 2.0, fondo: .8, alto: .76, lampara: false }); mesaDoe.position.set(10.9, 0, 2.6); planta.add(mesaDoe);
const pantallas = [-.52, .52].map((x, i) => { const m = mundo.agregar(P.monitor({ ancho: .96, alto: .56, brillo: 1.05 }), planta); m.position.set(10.9 + x, 1.17, 2.42); m.rotation.y = i ? -.14 : .14; P.caja(.06, .2, .06, mat.negro, 10.9 + x, .82, 2.4, planta); return m; });
pantallas[0].userData.pintar((c, w, hh) => { c.fillStyle = '#f4f6f8'; c.fillRect(0, 0, w, hh); c.fillStyle = '#D42A2F'; c.fillRect(0, 0, w, hh * .025); const l = [.92, .8, .7, .52, .47, .34, .3, .22, .17, .12, .08]; l.forEach((v, i) => { c.fillStyle = i < 3 ? '#D42A2F' : '#59616D'; c.fillRect(w * .22, hh * (.12 + i * .072), w * .68 * v, hh * .046); c.fillStyle = '#aab2ba'; c.fillRect(w * .08, hh * (.13 + i * .072), w * .11, hh * .025); }); c.fillStyle = '#1F2630'; c.fillRect(w * .66, hh * .08, w * .004, hh * .84); });
pantallas[1].userData.pintar((c, w, hh) => { c.fillStyle = '#14191F'; c.fillRect(0, 0, w, hh); const n = 26, f = (a, b) => .5 * a * b + .32 * a - .28 * b, P2 = (a, b) => [w * (.5 + (a - b) * .27), hh * (.56 + (a + b) * .14 - f(a, b) * .3)]; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const a = -1 + i * 2 / n, b = -1 + k * 2 / n, d = 2 / n, v = (f(a, b) + 1) / 2; c.fillStyle = `hsl(${212 - v * 205} 62% ${46 + v * 10}%)`; c.beginPath(); [[a, b], [a + d, b], [a + d, b + d], [a, b + d]].forEach((q, j) => { const [X, Y] = P2(...q); j ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,25,31,.35)'; c.stroke(); } });
P.caja(.5, .02, .17, mat.negro, 10.5, .78, 2.8, planta);

// rincón de calidad: tablero de pérdidas y mesa de junta
const calidad = P.grupo('calidad', planta); calidad.position.set(12.4, 0, -5.6);
const pizarra = mundo.agregar(P.monitor({ ancho: 3.0, alto: 1.7, brillo: .95, marco: .05 }), calidad); pizarra.position.set(0, 1.75, 0);
for (const x of [-1.3, 1.3]) P.caja(.07, 1.0, .07, mat.aceroOsc, x, .5, -.04, calidad);
const mesaJ = P.mesa({ ancho: 2.2, fondo: 1.0, alto: .76, lampara: false }); mesaJ.position.set(0, 0, 1.9); calidad.add(mesaJ);

// mesa de reparación con una puerta esperando
const mesaR = P.mesa({ ancho: 1.7, fondo: .7, alto: .86, entrepano: false }); mesaR.position.set(-8.7, 0, 3.6); planta.add(mesaR);
P.caja(1.5, .08, .46, pintado('#dfe4e8', { metal: .8, rugosidad: .3 }), -8.7, .92, 3.6, planta); P.caja(1.4, .03, .36, pintado('#f6f7f5', { metal: 0, rugosidad: .35 }), -8.7, .975, 3.6, planta);

const areas3d = crearAreas(planta, mundo);

// las otras tres espumadoras, a lo lejos y sin detalle
for (const [letra, x, z] of [['B', 20, -11.5], ['C', 28.6, -11.5], ['D', 28.6, -1.5]]) { ruedaLejos(planta, maquina, x, z); nave.letrero({ num: letra, nombre: 'Espumadora ' + letra, sub: '', x, z: z + 2.4, y: 7.4 }); }

carga.avance(.55, 'Llamando al equipo');
/* ───────────── elenco (rol real, nombre ficticio del guion) ───────────── */
const nombreDe = id => lineasD?.personas?.[id] ? pulir(lineasD.personas[id].nombre) : AREAS.find(a => a.persona?.[0] === id)?.nombre || (id === 'carga' ? 'Asociada de carga' : pulir((guion.elenco.find(p => p.id === id) || {}).nombre || id));
const pRosa = { x: MC.x - 2.5, z: MC.z + 2.9 }, pCarga = { x: MC.x + 1.32, z: MC.z + 2.55 };
const actores = {};
/* hacia dónde voltea cada quien para platicar: siempre hacia donde hay paso */
const CARA = { beto: .1, rosa: .15, tomas: 0, carga: .35, metrologia: .15, saul: .2, mateo: .1, ivan: 0, auditor_descarga: .15, reparadores: .2, auditores: -.1, ...Object.fromEntries(AREAS.filter(a => a.persona).map(a => [a.persona[0], -.1])) };
const defs = [
  ['beto', 'worker', 'visita', 5.5, 5.5, .1], ['rosa', 'female-e', 'operador', pRosa.x, pRosa.z, 0], ['tomas', 'male-a', 'calidad', 14.4, -3.2, -.5], ['ivan', 'male-e', 'calidad', 10.5, -3.3, .4],
  ['saul', 'male-c', 'calidad', 4.1, 2.5, .1], ['mateo', 'male-g', 'calidad', 9.1, 4.7, .1], ['auditor_descarga', 'male-d', 'calidad', -10.5, .95, -1.2], ['reparadores', 'male-f', 'mantenimiento', -8.7, 4.5, PI],
  ['auditores', 'female-d', 'calidad', FARO.x + 1.9, FARO.z + 1.6, -.3], ['carga', 'female-a', 'operador', pCarga.x, pCarga.z, -PI / 2], ['metrologia', 'male-b', 'ingenieria', FARO.x - 1.35, FARO.z + .35, PI / 2 + .3],
  ...AREAS.filter(a => a.persona && lineasD).map(a => [...a.persona, ...a.gente, -.1])
];
await Promise.all(defs.map(async ([id, m, rol, x, z, ry]) => { try { actores[id] = await crearActor(mundo, { modelo: m, rol, x, z, ry, id, nombre: nombreDe(id) }); } catch (e) { console.warn('actor', id, e); } }));
const TRABAJA = { carga: 'trabajar', rosa: 'trabajar', reparadores: 'trabajar', metrologia: 'trabajarIzq' };
for (const id in TRABAJA) actores[id]?.anim(TRABAJA[id]);
await nave.listo;
P.fusionarEstaticos(planta);
carga.avance(.75, 'Abriendo el expediente');

/* ───────────── vistas ───────────── */
const vistasCam = {
  general: { p: [1.5, 10.2, 24.2], t: [-.6, .4, 3.2] },
  maquina: { p: [MC.x + 1.6, 3.7, MC.z + 11.2], t: [MC.x - .35, 3.15, MC.z] },
  carga: { p: [MC.x + 3.0, 2.5, MC.z + 6.6], t: [MC.x + .1, 1.35, MC.z + 1.9] },
  inyeccion: { p: [MC.x - 1.5, 3.9, MC.z + 6.6], t: [MC.x - 3.0, 3.35, MC.z + 1.2] },
  descarga: { p: [pRosa.x + 1.1, 2.15, pRosa.z + 3.5], t: [pRosa.x, .95, pRosa.z + .6] },
  molde: { p: [BANCO.x + .16, 1.3, BANCO.z + 1.72], t: [BANCO.x, 1.1, BANCO.z] },
  moldeLejos: { p: [BANCO.x - .5, 1.7, BANCO.z + 2.5], t: [BANCO.x + .05, 1.08, BANCO.z] },
  metrologia: { p: [FARO.x + .9, 1.95, FARO.z + 2.5], t: [FARO.x + .35, 1.1, FARO.z] },
  doe: { p: [10.9, 1.55, 4.5], t: [10.9, 1.12, 2.4] },
  junta: { p: [12.4, 2.1, -1.0], t: [12.4, 1.65, -5.6] },
  /* a media pantalla: el molde queda arriba a la derecha y las cuatro respuestas abajo a la izquierda */
  moldeMitad: { p: [BANCO.x - .85, 1.6, BANCO.z + 3.0], t: [BANCO.x - .62, .62, BANCO.z - .2] },
  expansion: { p: [8.2, 7.2, 4.2], t: [24.5, 2.4, -9.5] }
};
for (const a of AREAS) vistasCam['area-' + a.id] = { p: a.vista[0].map((v, i) => v + (i === 0 ? a.x : i === 2 ? a.z : 0)), t: a.vista[1].map((v, i) => v + (i === 0 ? a.x : i === 2 ? a.z : 0)) };
vistasCam['lab-mano'] = { p: [15.3, 1.75, 3.35], t: [15.35, .95, 1.4] }; vistasCam['lab-cmm'] = { p: [17.9, 1.95, 4.7], t: [19.5, 1.05, 2.3] }; vistasCam['lab-escaner'] = { p: [18.2, 1.9, 6.0], t: [19.3, .95, 4.7] };
for (const [k, v] of Object.entries(vistasCam)) cam.definir(k, v);

/* ───────────── estado de la mesa ───────────── */
/* al registro va lo que cuenta para los sellos; quién maneja, dónde están y lo que escriben se queda en esta laptop */
const guardado = REG?.avance?.('black'), CLAVE = 'dm_black_planta_v1';
const S = ctx.estado = Object.assign({ v: 1, escena: 0, sello: 'llamada', decisiones: {}, beto: {}, vistos: {}, hechos: {}, estaciones: {}, puertas: 0, ultima: null, exp: null, finanzas: {} }, guardado && guardado.v === 1 && !q.has('nuevo') ? guardado : {});
const local = ctx.local = (() => { try { return q.has('nuevo') ? {} : JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } })();
const guardarLocal = ctx.guardarLocal = () => { try { localStorage.setItem(CLAVE, JSON.stringify(local)); } catch (e) { /* sin almacenamiento */ } };
const escenas = guion.escenas, esc = Object.fromEntries(escenas.map(e => [e.id, e]));
const cerrada = e => !!(S.decisiones[e.id] && S.beto[e.id]);
/* quien ya había leído una escena en la versión anterior conserva sus datos */
for (const e of escenas) if (S.vistos['sabe' + e.id] && !S.hechos[e.id]) S.hechos[e.id] = e.se_sabe.map((_, i) => i);
const guardar = () => { if (recuperando) return; S.escena = escenas.filter(cerrada).length; try { REG?.avance?.('black', S); } catch (e) { console.warn(e); } };

Object.assign(ctx, { THREE, mundo, cam, hud, nave, sonido, voz, guion, cfg, doe, mse, modelo, molde, maquina, actores, guardar, REG, nombreDe, pizarra, MC, BANCO, azar, fmt, boton, esc, cerrada, T: {}, limpiar: [],
  semilla: () => 'black|' + (REG?.mesa?.()?.nombre || 'mesa') });
const evento = (tipo, txt, clave) => { try { REG?.evento(tipo, { txt, clave }); } catch (e) { console.warn(e); } };

/* ───────────── barra, pausa y sellos ───────────── */
declararRegistro(ctx);
if (REG && !REG.etapa?.()) REG.etapa?.(S.sello);   // la primera etapa queda en curso desde que entran
const barra = ctx.barra = hud.barra({ caso: 'El gasket que se mueve', lugar: 'Espumado de puertas', expediente: false, salirA: 'academia.html', mision: { sobre: '', texto: '' } });
hud.pausa.config({ alPausar: on => mundo.pausar(on), salirA: 'academia.html', caso: 'Black, el gasket que se mueve',
  sonido: { valor: !sonido.silencio, al: on => { sonido.silencio = !on; silenciar(!on); } }, voz: { valor: voz.activa !== false, al: on => { voz.activa = on; } } });
hud.sellos.config({ alPausar: on => mundo.pausar(on) });
ctx.libreta = hud.libreta({ notas: local.notas || [], alCambiar: n => { local.notas = n.slice(-80); guardarLocal(); ctx.vistas?.pintarLado(); } });
hud.muelle.poner({ id: 'equipo', icono: 'gente', texto: 'Equipo', al: abrirEquipo });
hud.muelle.poner({ id: 'doe', icono: 'evidencia', texto: 'Experimentos', al: () => ctx.doe.abrir() });
hud.muelle.poner({ id: 'planos', icono: 'instrumento', texto: 'Planos', al: () => abrirPlanos(ctx, planosD) });
hud.muelle.poner({ id: 'lab', icono: 'lupa', texto: 'Laboratorio', al: () => abrirLaboratorio({ caso: 'black', etapa: S.sello || 'llamada', pausar: on => mundo.pausar(on), evento: (txt, clave) => evento('nota', txt, clave) }) });

/* Largo de la puerta para convertir milímetros despegados en tramo dibujado: sale del despegado más grande del experimento. */
ctx.largoPuerta = () => Math.max(...modelo.corridas.map(c => c.y[modelo.R[0].id])) * 1.9;

/* ───────────── lugares y estaciones ───────────── */
const LUGARES = {
  calidad: { id: 'calidad', nombre: 'Tablero de pérdidas', de: 'el tablero de pérdidas', ancla: [12.4, 2.85, -5.5], pie: [12.4, -2.3], texto: 'Aquí se justifica el proyecto y al final se defiende lo que valió.' },
  molde: { id: 'molde', nombre: 'Banco de moldes', de: 'el banco de moldes', ancla: [BANCO.x, 1.75, BANCO.z - .4], pie: [BANCO.x - .1, BANCO.z + 1.35], texto: 'El molde está en corte. Sus seis ajustes se mueven con la mano.' },
  metro: { id: 'metro', nombre: 'Medición con brazo Faro', de: 'el área del brazo Faro', ancla: [FARO.x, 1.9, FARO.z], pie: [FARO.x + .3, FARO.z + 1.45], texto: 'El brazo palpa la puerta punto por punto. Antes de creerle hay que probarlo.' },
  doe: { id: 'doe', nombre: 'Análisis de experimentos', de: 'la estación de análisis', ancla: [10.9, 1.6, 2.4], pie: [10.9, 3.95], texto: 'Aquí se diseñan las corridas y se leen sus efectos. Las pantallas de la mesa son de adorno: sus datos salen de lo que ustedes paguen.' }
};
const ciclo = guion.maquinas.maquina.ciclo, pieza = guion.maquinas.pieza;
const ESTACION = {
  carga: { pie: [-3.5, 1.7], datos: [ciclo[0], ciclo[1], ciclo[2]], vista: 'carga' },
  horno: { pie: [-9.2, -4.4], datos: [ciclo[3]] },
  inyeccion: { pie: [-9.2, .5], datos: [ciclo[4]], vista: 'inyeccion' },
  curado: { pie: [-.5, -3.6], datos: [ciclo[5], ciclo[6]] },
  descarga: { pie: [-6.9, 1.6], datos: [pieza.buena, pieza.defecto, pieza.como_se_mide], vista: 'descarga' }
};
const ZONAS_MAPA = [['a', 'A', 'Espumadora', [-4.6, 4.2]], ['desc', 'DE', 'Descarga', [-7.1, 2.6]], ['molde', 'MO', 'Moldes', [7.2, 5.4]], ['metro', 'BF', 'Brazo Faro', [-17.9, 2.2]], ['calidad', 'CA', 'Calidad', [12.4, -1.4]],
  ['mat', 'MT', 'Materiales', [-11.6, 16.6]], ['arm', 'AP', 'Armado', [4.2, 1.3]], ['lab', 'ML', 'Laboratorio', [14, 7.4]]].map(([id, num, nombre, pie], i) => ({ id, num, nombre, tecla: i + 1, pie })).concat({ id: 'nave', num: 'N', nombre: 'Toda la nave', tecla: 0, fuera: true });

/* ───────────── el avatar y con qué puede interactuar de cerca ───────────── */
let ficha = null, hablando = null, regresaA = null, tomada = 0, terminando = false;
const enActividad = () => ctx.limpiar.length > 0;
const av = ctx.av = await crearAvatar(mundo, { modelo: local.avatar?.modelo || VISITANTES[0], nombre: local.avatar?.quien || '', x: local.pos?.[0] ?? 1.7, z: local.pos?.[1] ?? 7.4, area: { x0: -22, x1: 22, z0: -10, z1: 18.4 },
  personas: () => Object.values(actores), permitido: () => !hablando && !enActividad() && ctx.vistas?.vista !== 'mesa' && !document.querySelector('.k-capa--modal > *') });
cam.limitar({ min: [-22, .4, -10], max: [22, 2.8, 22.6] });
for (const [id, s] of Object.entries(ESTACION)) av.objetivo({ id: 'est:' + id, nombre: 'la estación de ' + nombreEst(id), verbo: 'Mirar', lugar: () => ({ x: s.pie[0], z: s.pie[1] }), mira: () => anclaDe(maquina.anclas[id]), alcance: 1.2, peso: 1.2, al: () => abrirEstacion(id) });
for (const L of Object.values(LUGARES)) av.objetivo({ id: L.id, nombre: L.de, verbo: 'Trabajar en', lugar: () => ({ x: L.pie[0], z: L.pie[1] }), mira: () => ({ x: L.ancla[0], z: L.ancla[2] }), alcance: 1.2, peso: 1.2, al: () => abrirLugar(L) });
for (const a of AREAS) av.objetivo({ id: 'area:' + a.id, nombre: a.de, verbo: 'Mirar', lugar: () => ({ x: a.pie[0], z: a.pie[1] }), mira: () => ({ x: a.x, z: a.z }), alcance: 1.3, peso: 1.1, al: () => abrirArea(a) });
for (const [id, a] of Object.entries(actores)) av.objetivo({ id: 'p:' + id, nombre: nombreDe(id), verbo: 'Hablar con', movil: true, peso: .8, alcance: 1.2, mira: () => a.posicion, activo: () => a.visible,
  lugar: () => { const r = CARA[id] || 0, s = Math.sin(r), c = Math.cos(r); return av.piso.cercano(a.posicion.x + s * 1.3 - c * 1.1, a.posicion.z + c * 1.3 + s * 1.1) || a.posicion; }, al: () => hablar(id) });
/* Escape cierra primero la ficha abierta; la pausa queda para cuando no hay nada encima */
document.documentElement.addEventListener('keydown', ev => { if (ev.key === 'Escape' && ficha && !document.querySelector('.k-capa--modal > *')) { ev.preventDefault(); ev.stopImmediatePropagation(); cerrarFicha(); mundo.lienzo.focus({ preventScroll: true }); } }, true);
av.alMover(p => { if (ficha && Math.hypot(ficha.x - p.x, ficha.z - p.z) > 2.4) cerrarFicha(); });
setInterval(() => { local.pos = [+av.posicion.x.toFixed(2), +av.posicion.z.toFixed(2)]; guardarLocal(); }, 4000);
let zona = 'a';
const R = ctx.R = crearRecorrido(mundo, hud, av, { etiquetaMapa: 'Mapa de espumado', libre: () => !hablando && !document.body.classList.contains('r-limpio'), alSaltar: irZona, zonas: ZONAS_MAPA,
  zonaDe: p => { if (!p) return mundo.camera.position.y > 5 && !enActividad() ? 'nave' : zona; if (p.z > 8.6) return zona = 'mat'; if (p.x > 12.4) return zona = p.z < 0 ? 'calidad' : 'lab'; if (p.x < -14.8) return zona = 'metro'; if (p.x < -5.8) return zona = 'desc'; if (p.x < -.8) return zona = 'a'; return zona = p.z < -2.6 && p.x > 8.8 ? 'calidad' : p.z > 1.8 && p.x > 5.4 ? 'molde' : 'arm'; } });
R.botonManeja(() => manejar(false)); if (local.avatar?.quien) R.nombrar(local.avatar.quien);
function manejar(primera) { return R.quienManeja({ primera, personas: REG?.mesa?.()?.personas || [], teclas: [['0 a 8', 'saltar de zona']], guardar: (v, cambio) => { local.avatar = v; guardarLocal(); if (v.quien && cambio) evento('nota', 'Lleva el control de la planta: ' + v.quien, 'maneja:' + v.quien); } }); }
function nombreEst(id) { return (maquina.estaciones.find(e => e.id === id)?.nombre || id).toLowerCase(); }
function anclaDe(o) { const v = o.getWorldPosition(new THREE.Vector3()); return { x: v.x, z: v.z }; }

function irZona(z) {
  cerrarFicha(); regresaA = null; terminar(); if (ctx.vistas.vista === 'mesa') ctx.vistas.poner('mitad');
  sonido.tocar('vuelo', { vol: .4 }); mundo.lienzo.focus({ preventScroll: true });
  if (!z.pie) { setTimeout(() => { av.cancelar(); av.soltarCamara(); av.ocultar(false); irVista('general', 1.7, false); }, 80); return; }
  av.saltar({ x: z.pie[0], z: z.pie[1] }, PI, { dur: quieto() ? .01 : 1.4 });
}

/* Quien necesita la cámara la toma; al terminar, regresa detrás del avatar */
function irVista(n, dur = 1.6, actividad = true) { const v = vistasCam[n]; if (!v) return; if (actividad) { document.body.classList.add('r-act'); tomarCamara(n !== 'expansion'); } return quieto() ? cam.poner(v) : cam.ir(n, { dur }); }
function tomarCamara(ocultar) { const n = ++tomada; av.cancelar(); av.soltarCamara(); av.ocultar(false); if (ocultar) setTimeout(() => { if (n === tomada && !av.siguiendo) av.ocultar(true); }, quieto() ? 0 : 420); }
function volver() {
  if (hablando || enActividad()) return;
  document.body.classList.remove('r-act'); tomada++; if (!av.siguiendo) av.seguir({ dur: quieto() ? .01 : 1.1 }); else av.ocultar(false);
  if (regresaA) { const t = regresaA; regresaA = null; if (ctx.vistas.vista === 'planta') ctx.vistas.abrir(t); } ctx.pintar();
}
/* quien quede pegado a la cámara se hace a un lado mientras dura */
function apartar([x, , z], radio, menos, mas = []) { const l = Object.values(actores).filter(o => o !== menos && o.visible && (mas.includes(o) || Math.hypot(o.posicion.x - x, o.posicion.z - z) < radio)); l.forEach(o => { o.visible = false; }); return () => l.forEach(o => { o.visible = true; }); }
const alRato = () => setTimeout(volver, 80);
ctx.irVista = irVista;

/* ───────────── actividades: toman la cámara, y al terminar regresan al avatar y a su hoja ───────────── */
const modos = ctx.modos = {};
function ir(id, o = {}) {
  terminar(); cerrarFicha(); const m = modos[id]; if (!m) return;
  if (!o.mesa) { irVista(o.vista || id, 1.6); barra.lugar?.(o.lugar || ''); }
  const vuelven = o.mesa ? null : apartar(vistasCam[o.vista || id].p, 2.4, null, /molde/.test(o.vista || id) ? [actores.saul] : []);   // Saúl queda justo detrás del corte
  ctx.limpiar.push(() => { m.salir(); vuelven?.(); barra.lugar?.('Espumado de puertas'); });
  return m.entrar(o);
}
ctx.ir = ir;
function terminar() { if (terminando) return; terminando = true; try { for (const f of ctx.limpiar.splice(0)) { try { f(); } catch (e) { console.warn(e); } } } finally { terminando = false; } }
ctx.cerrarActividad = () => { if (enActividad()) { terminar(); alRato(); } };

/* Lo que se lee o se compara va a la mesa de trabajo, no a un cajón */
let antesHoja = null;
ctx.hoja = ({ titulo, sobre, nodo, acciones = [] }) => {
  const V = ctx.vistas; if (V.actual?.id !== 'hoja') antesHoja = V.vista === 'planta' ? 'planta' : V.actual;
  const t = { id: 'hoja', titulo, sobre, montar(caja) { caja.append(h('div', { class: 'r-trab r-hoja' }, nodo, h('div', { class: 'r-fila' }, acciones.map(b => boton(b)))));
    /* si abren otro trabajo encima, la actividad termina sola */
    return () => setTimeout(() => { if (V.actual?.id !== 'hoja' && enActividad() && !terminando) { regresaA = null; ctx.cerrarActividad(); } }, 0); } };
  V.abrir(t);
  return { cerrar() { if (V.actual !== t) return; if (antesHoja === 'planta') { V.abrir(null); V.poner('planta'); } else V.abrir(antesHoja); } };
};
/* Lleva a la mesa a hacer algo a la planta y la regresa a su hoja cuando termina */
ctx.hacer = async (a, e) => {
  cerrarFicha(); terminar(); if (a.mesa) return a.al();
  regresaA = e ? ctx.T[e.id] : null; ctx.vistas.poner('planta');
  const l = typeof a.lugar === 'function' ? a.lugar() : a.lugar; if (!l) return a.al();
  if (!(await av.visitar(l, { al: () => a.al() }))) regresaA = null;
};
ctx.irCon = id => { if (ctx.vistas.vista === 'mesa') ctx.vistas.poner('mitad'); cerrarFicha(); regresaA = null; terminar(); return av.visitar('p:' + id); };

const visto = k => () => !!S.vistos[k], marca = k => { if (!S.vistos[k]) { S.vistos[k] = true; guardar(); } };
const faltaEst = () => Object.keys(ESTACION).find(id => !S.estaciones[id]);
/* lo que se hace por escena. lugar: a dónde hay que caminar; mesa: se abre en la mesa de trabajo */
const ACT = ctx.ACT = {
  B01: [{ texto: 'Abrir la matriz de pérdidas', nota: 'En el tablero de calidad', lugar: 'calidad', hecho: visto('actB01'), al: () => { marca('actB01'); ir('finanzas', { parte: 'portafolio', vista: 'junta', lugar: 'Calidad' }); } }],
  B03: [{ texto: 'Recorrer la espumadora', nota: 'De la carga a la descarga, a pie', lugar: () => 'est:carga', hecho: () => !faltaEst(), al: () => abrirEstacion('carga') },
    { texto: 'Ver el ciclo completo', nota: 'La espumadora de frente', lugar: 'est:carga', hecho: visto('maquina'), al: () => ir('maquina', { lugar: 'Espumadora A' }) }],
  B04: [{ texto: 'Abrir el molde', nota: 'En el banco de moldes, en corte', lugar: 'molde', hecho: visto('molde'), al: () => ir('molde', { lugar: 'Banco de moldes' }) }],
  B06: [{ texto: 'Hacer el estudio de medición', nota: 'Con el brazo Faro, entre termoformado y la espumadora', lugar: 'metro', hecho: () => (S.exp?.mse || 0) >= 15, al: () => ir('experimento', { parte: 'mse', vista: 'metrologia', lugar: 'Brazo Faro' }) }],
  B07: [{ texto: 'Pagar las corridas', nota: '16 corridas en el banco de moldes', lugar: 'molde', hecho: () => (S.exp?.pagadas || 0) >= 16, al: () => ir('experimento', { parte: 'plan', vista: 'moldeMitad', lugar: 'Experimento en el molde' }) }],
  B08: [{ texto: 'Leer los efectos', nota: 'Con las 16 corridas pagadas', mesa: true, hecho: visto('actB08'),  al: () => { if ((S.exp?.pagadas || 0) >= 16) marca('actB08'); ir('experimento', { parte: 'leer', mesa: true }); } }],
  B09: [{ texto: 'Buscar el ajuste en el molde', nota: 'Seis ajustes, cuatro respuestas', lugar: 'molde', hecho: () => !!(S.vistos.compromiso || S.vistos.optimo), al: () => ir('molde', { lugar: 'Banco de moldes' }) }],
  B10: [{ texto: 'Elegir cómo detectar', nota: 'Matriz de Pugh y las 5 preguntas', mesa: true, hecho: () => !!S.finanzas.control, al: () => ir('finanzas', { parte: 'control', mesa: true }) }],
  B11: [{ texto: 'Defender el beneficio', nota: 'Frente al tablero, como con Finanzas', lugar: 'calidad', hecho: () => !!S.finanzas.bc, al: () => ir('finanzas', { parte: 'bc', vista: 'junta', lugar: 'Calidad' }) }],
  B12: [{ texto: 'Ver la expansión', nota: 'Las otras tres espumadoras, desde arriba', hecho: visto('actB12'), al: () => { marca('actB12'); ir('finanzas', { parte: 'expansion', vista: 'expansion', lugar: 'Las cuatro espumadoras' }); } }]
};

/* ───────────── fichas de lugar y de estación ───────────── */
const ponFicha = p => { ficha = { p, x: av.posicion.x, z: av.posicion.z }; document.body.classList.add('r-ficha'); };
function cerrarFicha() { const f = ficha; ficha = null; document.body.classList.remove('r-ficha'); f?.p.cerrar(); }
function fichaNueva(o) { cerrarFicha(); const p = hud.panel({ zona: 'der-arriba', cerrable: true, ...o, alCerrar: () => { if (ficha?.p === p) { ficha = null; document.body.classList.remove('r-ficha'); } } }); ponFicha(p); }
function abrirLugar(L) {
  const l = Object.entries(ACT).flatMap(([k, as]) => as.filter(a => a.lugar === L.id && !(ESPERA[k] && !S.decisiones[ESPERA[k]])));
  const mas = L.id === 'doe' ? [{ texto: 'Abrir el análisis', al: () => { cerrarFicha(); ctx.doe.abrir(); } }] : L.id === 'molde' ? [{ texto: 'Ver los planos', al: () => { cerrarFicha(); abrirPlanos(ctx, planosD, 'molde'); } }] : [];
  fichaNueva({ titulo: L.nombre, texto: L.texto, nodo: ctx.lineas.ficha(L.id), acciones: [...mas, ...new Map(l.map(a => [a.texto, a])).values()].map(a => ({ texto: a.texto, al: () => { regresaA = null; a.al(); } })) });
}
function abrirArea(a) {
  if (!S.areas?.[a.id]) { (S.areas ??= {})[a.id] = 1; guardar(); evento('hallazgo', 'Visitaron ' + a.de, 'black:area:' + a.id); }
  fichaNueva({ titulo: a.nombre, texto: limpio(ctx.lineas.area(a.id).texto || ''), nodo: ctx.lineas.ficha(a.id), acciones: [...(a.id === 'inspeccion' && ctx.traza.hay ? [{ texto: 'Abrir la hoja de registro', al: () => { cerrarFicha(); ctx.vistas.abrir(ctx.T.TRAZA); } }] : []), { texto: 'Verlo de cerca', al: () => { regresaA = null; ir('area', { area: a, vista: 'area-' + a.id, lugar: a.nombre }); } }] }); ctx.pintar();
}
function abrirEstacion(id) {
  const s = ESTACION[id], nueva = !S.estaciones[id]; if (nueva) { S.estaciones[id] = 1; guardar(); evento('hallazgo', 'Visitaron la estación de ' + nombreEst(id), 'black:est:' + id); }
  if (id === 'descarga') pintaDefecto();
  fichaNueva({ sobre: 'Espumadora A', titulo: maquina.estaciones.find(e => e.id === id).nombre, nodo: h('div', { class: 'bk-hechos' }, h('ul', { class: 'bk-datos' }, s.datos.filter(Boolean).map(dato)), ctx.lineas.ficha(id)),
    acciones: [{ texto: 'Ver el ciclo completo', al: () => { regresaA = null; ir('maquina', { lugar: 'Espumadora A' }); } }] });
  ctx.pintar();
}
/* lo último que espumaron en el banco se ve en la mesa de descarga */
function pintaDefecto() { const y = S.ultima?.y || modelo.evaluar([0, 0, 0, 0, 0, 0]).y; maquina.ponerDefecto(Math.min(1, y[0] / ctx.largoPuerta())); return y; }

modos.area = (() => { let p = null, quien = null; return {
  entrar({ area }) { quien = actores[area.persona?.[0]] || null; if (quien) quien.visible = false; p = hud.panel({ zona: 'der-arriba', titulo: area.nombre, texto: limpio(ctx.lineas.area(area.id).texto || ''), acciones: [...(area.id === 'lab' ? [['Instrumentos de mano', 'lab-mano'], ['Máquina de coordenadas', 'lab-cmm'], ['Escáner', 'lab-escaner']].map(([texto, v]) => ({ texto, al: () => irVista(v, 1.3) })) : []), { texto: 'Terminar', tipo: 'prim', al: () => ctx.cerrarActividad() }] }); },
  salir() { p?.cerrar(); p = null; if (quien) quien.visible = true; quien = null; } }; })();

modos.maquina = (() => {
  let cosas = [];
  const texto = { carga: 'Liner con su gasket y encima la lámina', horno: 'El molde toma temperatura', inyeccion: 'El pedestal dispara isocianato con poliol y el tambor aprieta', curado: 'La espuma empuja. Aquí se mueve el gasket', descarga: 'Aquí se ve el defecto' };
  return {
    entrar() {
      const v = (t, n) => ({ texto: t, al: () => irVista(n, 1.5) });
      cosas.push(hud.panel({ zona: 'izq-arriba', sobre: 'Espumadora A', titulo: 'Un revólver de 8 tambores', acento: 'nivel',
        nodo: h('div', { class: 'bk-hechos' }, h('ol', { class: 'bk-ciclo' }, ciclo.map(c => h('li', { text: limpio(c.dato) }))), h('p', { class: 'bk-nota' }, chip('pendiente'), 'El revólver va parado, como la máquina real. Que se cargue y se descargue abajo, los tiempos y que el cabezal entre por la cabecera son supuestos para poder animar.')),
        acciones: [v('Ver la carga', 'carga'), v('Ver la inyección', 'inyeccion'), v('Ver la descarga', 'descarga'), { texto: 'Terminar', tipo: 'prim', al: () => ctx.cerrarActividad() }] }));
      for (const e of maquina.estaciones) cosas.push(hud.etiqueta({ ancla: maquina.anclas[e.id], texto: e.nombre, sub: texto[e.id], tono: e.id === 'curado' ? 'rojo' : 'tinta' }));
      if (S.ultima) { const y = pintaDefecto(), r = modelo.R[0]; cosas.push(hud.etiqueta({ ancla: maquina.anclas.mesaDescarga, texto: fmt(y[0], r.dec) + ' ' + r.unidad, sub: 'La última puerta que espumaron ustedes', cifra: true, tono: y[0] > r.hi ? 'rojo' : 'verde' })); }
      REG?.evento('etapa', { que: 'Máquina', valor: 'Vieron el ciclo de la espumadora A', clave: 'black:maquina' }); marca('maquina');
    },
    salir() { cosas.forEach(c => (c.cerrar || c.quitar)?.call(c)); cosas = []; }
  };
})();

/* ───────────── preguntar: cada quien entrega lo de su área ───────────── */
ctx.traza = crearTraza(ctx, trazaD);
ctx.lineas = crearLineas(ctx, lineasD, ctx.traza);
const fuentes = ctx.fuentes = crearFuentes(escenas, id => !!actores[id]);
S.total = { escenas: escenas.length, datos: Object.values(fuentes.total).reduce((a, l) => a + l.length, 0) };
ctx.juntados = id => S.hechos[id] || [];
const abiertaQ = p => Object.keys(p.h).every(e => !ESPERA[e] || S.decisiones[ESPERA[e]]);
const pendientesDe = id => (fuentes.P[id] || []).filter(p => abiertaQ(p) && Object.entries(p.h).some(([e, r]) => r.some(i => !ctx.juntados(e).includes(i))));
/* Encuadra a la persona y abre su panel. Lo usan las pláticas y Beto */
ctx.platicar = (id, { sobre, titulo, nodo, cerrar = 'Despedirse', alCerrar }) => {
  const a = actores[id]; if (hablando || !a) return null;
  cerrarFicha(); hablando = id; document.body.classList.add('r-habla'); tomarCamara(false);
  const ry = CARA[id] || 0, sx = Math.sin(ry), sz = Math.cos(ry), { x, z } = a.posicion; a.atender(true, ry); av.mirar(a.posicion);
  const v = { p: [x + sx * 5 + sz * .8, 2.35, z + sz * 5 - sx * .8], t: [x + sz * .75, 1.2, z - sx * .75] }; if (quieto()) cam.poner(v); else cam.volar({ ...v, dur: 1.5 }); a.verA(mundo.camera);
  const vuelven = apartar(v.p, 3.9, a);
  const panel = hud.panel({ zona: 'der-arriba', clase: 'r-charla', sobre, titulo, nodo, acciones: [{ texto: cerrar, tipo: 'prim', al: () => fin() }] });
  const tecla = ev => { if (ev.key === 'Escape' && !document.querySelector('.k-capa--modal > *')) { ev.preventDefault(); ev.stopImmediatePropagation(); fin(); } }; document.documentElement.addEventListener('keydown', tecla, true);
  function fin() {
    if (!hablando) return; document.documentElement.removeEventListener('keydown', tecla, true); panel.cerrar(); vuelven(); a.verA(null); a.atender(false); if (TRABAJA[id]) a.anim(TRABAJA[id]); hablando = null; document.body.classList.remove('r-habla'); mundo.lienzo.focus({ preventScroll: true }); alRato(); alCerrar?.();
  }
  return ctx.charla = { fin, actor: a };
};
function hablar(id) {
  if (hablando) return; if (id === 'beto') return hablarBeto();
  const a = actores[id], pj = ctx.lineas.persona(id) || guion.elenco.find(p => p.id === id) || {}, Q = fuentes.P[id] || []; let juntos = 0;
  const extra = id === 'carga' ? [{ id: 'carga0', t: '¿Qué pasa en cada vuelta?', h: {}, datos: [...ciclo, guion.maquinas.maquina.pendiente] }] : []; extra.push(...ctx.lineas.preguntas(id));
  const resp = h('div', { class: 'r-resp', 'aria-live': 'polite' }, h('p', { class: 'bk-nota', text: limpio(pj.en_el_taller || (pj.preguntas ? pj.rol + '.' : 'Alimenta la espumadora: liner con su gasket y encima la lámina.')) })), ops = h('div', { class: 'r-opciones' });
  function pinta() {
    const vis = Q.filter(abiertaQ), pend = pendientesDe(id);
    ops.replaceChildren(h('h4', { text: '¿Qué le preguntan?' }), ...[...vis, ...extra].map(p => h('button', { type: 'button', class: 'r-op', data: { hecha: p.datos || pend.includes(p) ? null : '' }, onclick: () => pregunta(p) }, p.t)),
      ...(vis.length < Q.length ? [h('p', { class: 'bk-nota', text: 'Tendrá más que contar cuando avance el experimento.' })] : []));
  }
  function pregunta(p) {
    let nuevos = 0; for (const [e, r] of Object.entries(p.h)) { const l = S.hechos[e] ??= [], n = l.length; for (const i of r) if (!l.includes(i)) l.push(i); l.sort((x, y) => x - y); nuevos += l.length - n; }
    juntos += nuevos; if (nuevos) guardar();
    resp.replaceChildren(h('h4', { text: p.t }), h('ul', { class: 'bk-datos' }, (p.datos || Object.entries(p.h).flatMap(([e, r]) => r.map(i => esc[e].se_sabe[i]))).map(dato))); sonido.tocar('clic', { vol: .3 });
    a.gesto(nuevos ? 'explicar' : 'asentir'); a.hablar(2.6); if (nuevos) evento('entrevista', `Le preguntaron a ${nombreDe(id)}: ${p.t}`, 'black:preg:' + p.id); pinta(); ctx.vistas.pintarLado();
  }
  const C = ctx.platicar(id, { sobre: limpio(pj.rol || 'Espumadora A').split('.')[0], titulo: nombreDe(id), nodo: h('div', null, resp, ops), alCerrar() {
    a.gesto('asentir');
    if (juntos && ctx.vistas.vista !== 'planta') ctx.vistas.pintar();
  } }); if (!C) return;
  a.gesto('saludar'); pinta(); requestAnimationFrame(() => ops.querySelector('button')?.focus({ preventScroll: true })); Object.assign(C, { pregunta: k => pregunta(Q[k]), P: Q });
}
ctx.hablar = hablar;
let temaBeto = null;
ctx.conBeto = e => { temaBeto = e; const r = ctx.irCon('beto'); r.then(ok => { if (!ok && !hablando) temaBeto = null; }); return r; };
function hablarBeto() {
  const e = temaBeto || (S.decisiones[ctx.escena?.id] && !S.beto[ctx.escena.id] ? ctx.escena : escenas.find(x => S.decisiones[x.id] && !S.beto[x.id])); temaBeto = null;
  if (e) return ctx.historia.beto(e);
  const sig = escenas.find(x => !S.decisiones[x.id]);
  hud.aviso({ titulo: 'Beto los está esperando', texto: sig ? 'Cuando decidan una escena, les dirá qué concluyó él.' : 'Ya platicaron con él de las doce escenas.', tono: 'info', dur: 7000, ...(sig ? { accion: { texto: 'Abrir la hoja', al: () => ctx.vistas.abrir(ctx.T[(S.decisiones[ctx.escena?.id] ? sig : ctx.escena).id]) } } : {}) });
}

/* ───────────── el elenco ───────────── */
function abrirEquipo() {
  const nodo = h('div', { class: 'bk-doc' }, guion.elenco.filter(p => p.id !== 'mesa').map(p => h('div', { class: 'bk-med' }, h('b', { text: nombreDe(p.id) }), h('span', { text: limpio(p.rol) }),
    actores[p.id] && h('div', { class: 'r-fila' }, boton({ texto: 'Caminar ahí', icono: 'ubicacion', tam: 'chico', al: () => { caj.cerrar(); ctx.irCon(p.id); } })))),
    h('p', { text: 'Los puestos son los del proyecto. Los nombres son inventados para el curso.' }));
  const caj = hud.detalle({ lado: 'izq', alto: 'lleno', sobre: 'Quién es quién en el taller', titulo: 'Equipo', nodo });
}

/* ───────────── la mesa de trabajo y lo que falta ───────────── */
const ETAPAS = [
  { id: 'llamada', n: 'La pérdida', mision: 'Justifiquen por qué este proyecto y no otro' }, { id: 'junta', n: 'La junta', mision: 'Pónganle cifra y fecha a la meta' }, { id: 'gemba', n: 'Gemba', mision: 'Recorran la espumadora y junten hechos' },
  { id: 'dm', n: 'Medir', mision: 'Revisen el molde, los mapas y su propia medición' }, { id: 'analyze', n: 'Analizar', mision: 'Paguen el experimento y lean las cuatro respuestas' }, { id: 'ic', n: 'Mejorar y controlar', mision: 'Sostengan el ajuste y defiendan lo que valió' }, { id: 'cierre', n: 'Cierre', mision: 'Digan dónde quedó el proyecto de verdad' }
];
modos.molde = crearBanco(ctx);
modos.experimento = crearExperimento(ctx);
modos.finanzas = crearFinanzas(ctx);
ctx.doe = crearDoe(ctx, { demo: q.has('doe') });
ctx.historia = crearHistoria(ctx);
for (const e of escenas) { ctx.T[e.id] = hojaEscena(ctx, e); ctx.T[e.id].grupo = ETAPAS.find(x => x.id === e.sello)?.n; }
const altB = (e, k) => e.decision.alternativas[+String(k).slice(3)] || {};
ctx.camino = crearCamino({ caso: 'black', escenas, leer: id => S.decisiones[id] ? { clave: S.decisiones[id].opcion, corrige: S.decisiones[id].corrige } : null, corregir: (id, t) => { S.decisiones[id].corrige = t; guardar(); },
  opcion: (e, k) => limpio(altB(e, k).opcion || ''), consecuencia: (e, k) => limpio(altB(e, k).que_habria_pasado || ''), abrir: e => ctx.vistas.abrir(ctx.T[e.id]), abrirCamino: () => ctx.vistas.abrir(ctx.T.CAMINO), pintar: () => ctx.pintarLista(),
  finalVisto: () => !!S.finalVisto, alVerFinal: () => { const f = ctx.camino.estado().final?.titulo || 'Como el equipo real'; if (S.finalVisto !== f) { S.finalVisto = f; guardar(); } } });
ctx.T.LINEAS = ctx.lineas.trabajo; ctx.T.TRAZA = ctx.traza.trabajo;
ctx.T.CAMINO = { ...ctx.camino.trabajo, grupo: 'Cierre' };
ctx.T.FIN = { ...ctx.historia.fin, grupo: 'Cierre' };
ctx.vistas = crearVistas(mundo, hud, { lateral: crearLado(ctx), inicio: () => [...escenas.flatMap(e => e.id === 'B03' && ctx.lineas.hay ? [ctx.T.B03, ctx.T.LINEAS, ...(ctx.traza.hay ? [ctx.T.TRAZA] : [])] : [ctx.T[e.id]]), ctx.T.CAMINO, ctx.T.FIN], alCambiar: v => { if (v === 'mesa') { cerrarFicha(); av.cancelar(); } } });
ctx.escena = esc[S.actual] || escenas.find(e => !cerrada(e)) || escenas.at(-1);
R.lista({ etapas: ETAPAS, etapa: ctx.escena.sello, pendientes, alEtapa: id => { if (ctx.escena.sello !== id) ctx.ponerEscena(escenas.find(e => e.sello === id)); }, pie: [{ texto: 'Los siete sellos', al: () => hud.sellos.abrir() }] });
function pendientes() {
  const l = []; for (const e of escenas) {
    if (e.id === 'B01') l.push({ etapa: 'llamada', titulo: 'Escuchar a Tomás', nota: 'Está en el rincón de calidad', hecho: ctx.juntados('B01').length > 0, al: () => ctx.irCon('tomas') });
    if (e.id === 'B03') l.push({ etapa: 'gemba', titulo: 'Recorrer las estaciones', nota: 'De la carga a la descarga', hecho: !!S.decisiones.B03, al: () => { if (ctx.vistas.vista === 'mesa') ctx.vistas.poner('mitad'); av.visitar('est:carga'); } });
    const s = ctx.T[e.id].estado(); l.push({ etapa: e.sello, titulo: e.titulo, nota: s.texto, hecho: s.hecho, al: () => ctx.vistas.abrir(ctx.T[e.id]) });
    if (e.id === 'B03' && ctx.lineas.hay) { const g = ctx.T.LINEAS.estado(); l.push({ etapa: 'gemba', titulo: ctx.T.LINEAS.titulo, nota: g.texto, hecho: g.hecho, al: () => ctx.vistas.abrir(ctx.T.LINEAS) }); if (ctx.traza.hay) { const t = ctx.T.TRAZA.estado(); l.push({ etapa: 'gemba', titulo: ctx.T.TRAZA.titulo, nota: t.texto, hecho: t.hecho, al: () => ctx.vistas.abrir(ctx.T.TRAZA) }); } }
  }
  const k = ctx.T.CAMINO.estado(); l.push({ etapa: 'cierre', titulo: ctx.T.CAMINO.titulo, nota: k.texto, hecho: k.hecho, al: () => ctx.vistas.abrir(ctx.T.CAMINO) });
  const f = ctx.T.FIN.estado(); l.push({ etapa: 'cierre', titulo: ctx.T.FIN.titulo, nota: f.texto, hecho: f.hecho, al: () => ctx.vistas.abrir(ctx.T.FIN) }); return l;
}
ctx.ponerEscena = e => { ctx.escena = e; S.actual = e.id; if (S.sello !== e.sello) { S.sello = e.sello; REG?.etapa?.(e.sello); } guardar(); ctx.pintarPizarra?.(e.id); R.abrirEtapa(e.sello); mision(); };
function mision() { const E = ETAPAS.find(x => x.id === ctx.escena.sello); barra.mision({ sobre: `Etapa ${ETAPAS.indexOf(E) + 1} de 7, ${E.n.toLowerCase()}`, texto: E.mision }); }
ctx.pintarLista = () => { R.pintar(); mision(); };
ctx.pintar = () => { ctx.pintarLista(); ctx.vistas.pintarLado(); };

/* ───────────── nada flota sobre la planta: ni números ni nombres. Tocar algo hace caminar al avatar ───────────── */
const estCerca = () => Object.entries(ESTACION).map(([id, s]) => [id, Math.hypot(s.pie[0] - av.posicion.x, s.pie[1] - av.posicion.z)]).sort((a, b) => a[1] - b[1])[0][0];
mundo.alClic(maquina.g, () => av.visitar('est:' + estCerca())); mundo.alClic(molde.g, () => av.visitar('molde')); mundo.alClic(pizarra, () => av.visitar('calidad'));
for (const a of AREAS) mundo.alClic(areas3d[a.id], () => av.visitar('area:' + a.id));
for (const [id, a] of Object.entries(actores)) mundo.alClic(a.g, () => av.visitar('p:' + id));
pintaDefecto(); ctx.pintarPizarra?.(ctx.escena.id);

/* ───────────── arranque ───────────── */
const pide = !local.avatar && !q.has('limpio') && !q.has('libre');
if (pide) cam.poner(vistasCam.general); else av.seguir({ dur: 0 });
mundo.listo(); carga.avance(1, 'Listo');
await carga.lista();
if (q.has('limpio')) document.body.classList.add('r-limpio');
if (q.get('vista')) { av.soltarCamara(); cam.poner(vistasCam[q.get('vista')] || vistasCam.general); }
ctx.pintar(); ctx.listo = true;
if (q.has('doe')) ctx.doe.abrir(q.get('doe') || 'pareto'); else if (q.has('planos')) abrirPlanos(ctx, planosD, q.get('planos') || 'ensamble');
if (ctx.T[q.get('escena')]) ctx.vistas.abrir(ctx.T[q.get('escena')]);
if (pide) {
  await manejar(true); av.seguir({ dur: quieto() ? .01 : 2.2 });
  hud.aviso({ titulo: 'Están en el pasillo de espumado', texto: 'Tomás tiene la pérdida que nadie ha tomado. Vayan con él o recorran la planta primero.', tono: 'info', dur: 9000, accion: { texto: 'Caminar con Tomás', al: () => ctx.irCon('tomas') } });
}
