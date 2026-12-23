/* Planta Yellow: la línea L2 completa (bodega, estaciones 30, 40, 50 y 70, y el retén de calidad).
   Todo lo que la mesa debe descubrir ocurre aquí: el carrito que espera, la pared sin reloj, la hoja pegada,
   el termómetro que sube, el extractor que alguien apaga y la burbuja que nace horas después.
   El caso es ficticio. Las cifras salen de datos/caso.js y datos/hallazgos.js. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat, pintado, plastico, mate, emisivo, conTextura, texturaLienzo, DISP, TXT } from '../kit/materiales.js';
import { crearActor } from '../kit/personajes.js';
import { textoHora } from './reloj.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, ALTO = .86, ZL = -.6, ZM = -3.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;

export const ZONAS = [
  { id: 'bod', num: 'B', nombre: 'Bodega', x: -16.4 },
  { id: 'e30', num: '30', nombre: 'Adhesivo', x: -9.5 },
  { id: 'e40', num: '40', nombre: 'Reposo', x: -4 },
  { id: 'e50', num: '50', nombre: 'Laminado', x: 2.2 },
  { id: 'e70', num: '70', nombre: 'Inspección', x: 8.9 },
  { id: 'ret', num: 'R', nombre: 'Retén', x: 13.1 }
];
export const zonaDeX = x => x < -12.6 ? 'bod' : x < -6.6 ? 'e30' : x < -.6 ? 'e40' : x < 5.4 ? 'e50' : x < 10.9 ? 'e70' : 'ret';

/* Temperatura de la nave según la hora (promedios del caso: 22.1, 28.9 y 24.0 °C por turno) */
const CURVA_T = [[0, 24.1], [3, 23.4], [6, 21.6], [10, 22.1], [13, 23.2], [14.5, 27.2], [16, 29], [19, 29.3], [21, 27.6], [22.5, 25], [24, 24.1]];
export function temperatura(hora) { for (let i = 1; i < CURVA_T.length; i++) if (hora <= CURVA_T[i][0]) { const [a, va] = CURVA_T[i - 1], [b, vb] = CURVA_T[i]; return lerp(va, vb, (hora - a) / (b - a)); } return 24; }
/* Ventana de tiempo abierto del adhesivo nuevo según la ficha (E06) */
const FICHA = [[20, 4, 8], [23, 3, 6], [26, 2.5, 5], [29, 2, 4], [32, 1.5, 3]];
export function ventana(t) { t = clamp(t, 20, 32); for (let i = 1; i < FICHA.length; i++) if (t <= FICHA[i][0]) { const a = FICHA[i - 1], b = FICHA[i], k = (t - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; } return [1.5, 3]; }

function hoja(w, h, pintar, px = 720) { const t = texturaLienzo(px, Math.round(px * h / w), pintar); const m = P.plano(w, h, conTextura(t, { roughness: .82 }), 0, 0, 0, 0, null); m.userData.textura = t; return m; }
function papel(x, w, h, titulo, sub, banda = '#D42A2F') {
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h); x.fillStyle = banda; x.fillRect(0, 0, w, h * .13);
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `700 ${Math.round(h * .07)}px ${DISP}`; x.fillText(titulo, w * .05, h * .068);
  if (sub) { x.fillStyle = '#1F2630'; x.font = `600 ${Math.round(h * .034)}px ${DISP}`; x.fillText(sub, w * .05, h * .17); }
}

export async function crearPlanta(mundo, nave, { reloj, sonido = null, semilla = 457 }) {
  let sem = semilla; const azar = () => ((sem = (sem * 16807) % 2147483647) / 2147483647), entre = (a, b) => a + (b - a) * azar();
  const planta = P.grupo('planta L2', mundo.scene);
  const pon = (obj, x, z, ry = 0, y = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; return mundo.agregar(obj, planta); };
  const ancla = (x, y, z, padre = planta) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.userData.din = true; padre.add(o); return o; };
  const oyentes = new Set(), emitir = (tipo, zona, texto, extra = {}) => { for (const fn of oyentes) { try { fn({ tipo, zona, texto, min: reloj.min, ...extra }); } catch (e) { console.error(e); } } };
  /* duración real de un movimiento: nunca más que la parte del reloj que le toca */
  const d = (base, minPlanta = .25) => Math.max(.05, Math.min(base, reloj.real(minPlanta) * .85));
  const velCam = () => 1.7 * clamp(reloj.escala / 30, 1, 8);
  const A = {};   // anclas para puntos, etiquetas e instrumentos

  /* ───────────── muro de respaldo y lo que cuelga de él ───────────── */
  const muro = pon(P.muroBlock({ largo: 35.6, alto: 3.9 }), -2.3, ZM);
  const zM = ZM + muro.userData.frente + .012;
  // bodega: ficha del adhesivo anterior, que nadie retiró
  pon(hoja(.5, .66, (x, w, h) => {
    papel(x, w, h, 'Ficha técnica', 'Adhesivo de contacto ADH (anterior)', '#3E4652');
    x.fillStyle = '#4A525E'; x.font = `500 ${h * .032}px ${TXT}`; ['Base solvente. Aplicar con pistola.', 'Una capa uniforme sobre el sustrato.'].forEach((t, i) => x.fillText(t, w * .05, h * (.25 + i * .05)));
    x.fillStyle = '#eef0f2'; x.fillRect(w * .05, h * .38, w * .9, h * .24); x.fillStyle = '#1F2630'; x.font = `600 ${h * .04}px ${DISP}`; x.fillText('Tiempo abierto', w * .09, h * .44);
    x.font = `700 ${h * .085}px ${DISP}`; x.fillText('3 a 6 min', w * .09, h * .53); x.font = `500 ${h * .034}px ${TXT}`; x.fillStyle = '#4A525E'; x.fillText('a 23 °C', w * .62, h * .54);
    x.font = `500 ${h * .028}px ${TXT}`; ['Almacenar entre 10 y 30 °C.', 'Usar con extracción de vapores.', 'Hoja 1 de 1. Proveedor anterior.'].forEach((t, i) => x.fillText(t, w * .05, h * (.7 + i * .05)));
  }), -16.75, zM, 0, 1.72);
  // bodega: tablero de mantenimiento con la OT 4471 sin moverse
  P.caja(1.5, 1.02, .03, mat.aceroOsc, -14.1, 1.75, zM - .005, planta);
  pon(hoja(1.44, .96, (x, w, h) => {
    x.fillStyle = '#f4f5f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#2F5C8F'; x.fillRect(0, 0, w, h * .15); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `700 ${h * .085}px ${DISP}`; x.fillText('Mantenimiento, órdenes de trabajo', w * .03, h * .078);
    const col = ['Pendiente', 'En proceso', 'Terminada']; x.font = `600 ${h * .058}px ${DISP}`;
    col.forEach((c, i) => { x.fillStyle = '#e4e8ec'; x.fillRect(w * (.03 + i * .325), h * .19, w * .3, h * .77); x.fillStyle = '#1F2630'; x.fillText(c, w * (.05 + i * .325), h * .245); });
    const tarjeta = (i, j, color, a, b, c) => { const X = w * (.045 + i * .325), Y = h * (.31 + j * .31); x.fillStyle = color; x.fillRect(X, Y, w * .27, h * .27); x.fillStyle = '#1F2630'; x.font = `700 ${h * .07}px ${DISP}`; x.fillText(a, X + w * .015, Y + h * .06); x.font = `500 ${h * .042}px ${TXT}`; x.fillText(b, X + w * .015, Y + h * .14); x.fillText(c, X + w * .015, Y + h * .21); };
    tarjeta(0, 0, '#F3C318', 'OT 4471', 'Extractor de adhesivo', 'Abierta el 27 de mayo'); tarjeta(1, 0, '#ffffff', 'OT 4498', 'Lámpara de la 70', 'Abierta el 4 de julio');
    tarjeta(2, 0, '#cfe6d8', 'OT 4502', 'Banda a la 70', 'Cerrada el 7 de julio'); tarjeta(2, 1, '#cfe6d8', 'OT 4489', 'Rueda de carrito', 'Cerrada el 2 de julio');
  }, 1024), -14.1, zM + .012, 0, 1.75);
  A.tablero = ancla(-14.1, 2.05, zM + .1);
  // reposo: la hoja de operación. La pared de al lado está lisa: no hay reloj.
  pon(hoja(.62, .84, (x, w, h) => {
    papel(x, w, h, 'ODS-L2-014', 'Instrucción de operación. Laminado DP-220');
    const pasos = ['Revisar que el sustrato esté limpio.', 'Colocar el sustrato en la mesa.', 'Revisar la presión de la pistola.', 'Aplicar adhesivo con pistola, 1 capa uniforme.', 'Dejar reposar de 5 a 8 minutos.', 'Laminar el vinil con rodillo.', 'Enviar a inspección final.'];
    pasos.forEach((t, i) => { const y = h * (.255 + i * .078); x.fillStyle = i === 4 ? '#fff3c4' : '#fbfaf6'; if (i === 4) x.fillRect(w * .04, y - h * .034, w * .92, h * .068);
      x.fillStyle = '#D42A2F'; x.beginPath(); x.arc(w * .085, y, h * .024, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `700 ${h * .03}px ${DISP}`; x.textAlign = 'center'; x.fillText(i + 1, w * .085, y + 1); x.textAlign = 'left';
      x.fillStyle = '#1F2630'; x.font = `${i === 4 ? 700 : 500} ${h * .031}px ${TXT}`; x.fillText(t, w * .14, y); });
    x.fillStyle = '#4A525E'; x.font = `500 ${h * .026}px ${TXT}`; x.fillText('Revisión 2. Fecha: 14 de enero.', w * .05, h * .84); x.fillText('Dueño del control de cambios:', w * .05, h * .89);
    x.strokeStyle = '#8b929b'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * .56, h * .9); x.lineTo(w * .94, h * .9); x.stroke(); x.fillText('Hoja 1 de 1', w * .05, h * .95);
  }, 900), -2.75, zM, 0, 1.6);
  A.ods = ancla(-2.75, 2.12, zM + .08); A.pared = ancla(-4.9, 2.2, zM + .08);
  // estación 50: termómetro de pared, bitácora y extractor con su etiqueta
  const termo = pon(P.caratula({ r: .2, titulo: 'Ambiente', valor: temperatura(reloj.hora), min: 10, max: 40, paso: 5, zonas: [[10, 18, '#8cb7e0'], [18, 26, '#7cc49a'], [26, 30, '#f3c318'], [30, 40, '#e0563c']] }), 4.35, zM + .02, 0, 1.78);
  pon(hoja(.34, .46, (x, w, h) => {
    papel(x, w, h, 'Bitácora', 'Temperatura de L2, 10 días', '#3E4652'); x.strokeStyle = '#cdd3da'; x.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const y = h * (.27 + i * .12); x.beginPath(); x.moveTo(w * .05, y); x.lineTo(w * .95, y); x.stroke(); }
    [['Turno', 'Promedio'], ['1.º', '22.1 °C'], ['2.º', '28.9 °C'], ['3.º', '24.0 °C']].forEach((f, i) => { x.fillStyle = i ? '#1F2630' : '#4A525E'; x.font = `${i ? 700 : 500} ${h * .06}px ${DISP}`; x.fillText(f[0], w * .08, h * (.33 + i * .12)); x.fillText(f[1], w * .45, h * (.33 + i * .12)); });
    x.fillStyle = '#4A525E'; x.font = `500 ${h * .04}px ${TXT}`; x.fillText('Lectura a media jornada.', w * .08, h * .9);
  }, 512), 4.95, zM, 0, 1.72);
  A.termo = ancla(4.35, 2.1, zM + .1);
  const extractor = pon(P.extractor({ ducto: 6.2, vel: 3.1, bamboleo: 2.6 }), .9, zM, 0, 2.95);
  P.cil(.003, .003, .22, mat.aceroOsc, 1.18, 2.42, zM + .3, planta, 4);
  const etqOT = P.etiqueta(['OT 4471', 'Pendiente'], { ancho: .2, alto: .26, tam: 70, fondo: '#F3C318', padre: planta, x: 1.18, y: 2.2, z: zM + .3 }); etqOT.userData.din = true;
  P.caja(.16, .24, .08, pintado('#59616D'), -.15, 1.45, zM + .04, planta);
  const mPilotoOn = emisivo('#3fd07f', 2.2), mPilotoOff = emisivo('#ff3b30', 2.2);
  const piloto = P.esfera(.022, mPilotoOn, -.15, 1.52, zM + .09, planta, 10, { sombra: false }); piloto.userData.din = true;
  A.extractor = ancla(.9, 2.35, zM + .45); A.interruptor = ancla(-.15, 1.5, zM + .1);
  // estación 70: tablero de muestra límite, vacío
  pon(hoja(.9, .6, (x, w, h) => {
    x.fillStyle = '#f4f5f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#2E9461'; x.fillRect(0, 0, w, h * .2); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `700 ${h * .11}px ${DISP}`; x.fillText('Muestra límite, DP-220', w * .04, h * .105);
    x.setLineDash([18, 12]); x.strokeStyle = '#8b929b'; x.lineWidth = 4; x.strokeRect(w * .06, h * .28, w * .4, h * .44); x.strokeRect(w * .54, h * .28, w * .4, h * .44); x.setLineDash([]);
    x.fillStyle = '#8b929b'; x.font = `500 ${h * .06}px ${TXT}`; x.fillText('Pasa', w * .2, h * .5); x.fillText('No pasa', w * .65, h * .5);
    x.fillStyle = '#4A525E'; x.fillText('Criterio escrito:', w * .06, h * .86); x.strokeStyle = '#8b929b'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * .36, h * .89); x.lineTo(w * .94, h * .89); x.stroke();
  }, 800), 8.2, zM, 0, 1.95);
  A.muestra = ancla(8.2, 2.4, zM + .08);
  const relojPared = pon(P.reloj({ r: .26, hora: reloj.hora }), 10.6, zM + .03, 0, 2.75);

  /* ───────────── bodega ───────────── */
  pon(P.anaquel({ ancho: 1.9, semilla: 7 }), -18.6, ZM + .45);
  const tamboNuevo = pon(P.tambo({ color: '#2e9461', etiqueta: ['ADH v2', 'Recibido 3 jun'] }), -16.2, -2.3);
  pon(P.tambo({ color: '#2e9461', etiqueta: ['ADH v2', 'Recibido 3 jun'] }), -15.5, -2.42, .4);
  pon(P.tambo({ color: '#1f4e8c', etiqueta: ['ADH', 'Vacío'] }), -17.35, -2.45, -.3);
  // la ficha del adhesivo nuevo viene en el tambo
  const fichaN = hoja(.2, .27, (x, w, h) => { papel(x, w, h, 'ADH v2', 'Ficha técnica', '#2E9461'); x.fillStyle = '#4A525E'; x.font = `500 ${h * .05}px ${TXT}`; ['Tiempo abierto', 'según temperatura.', 'Ver tabla.'].forEach((t, i) => x.fillText(t, w * .07, h * (.3 + i * .08))); x.fillStyle = '#e4e8ec'; for (let i = 0; i < 5; i++) x.fillRect(w * .07, h * (.56 + i * .075), w * .86, h * .05); }, 256);
  fichaN.rotation.x = -PI / 2; fichaN.rotation.z = .3; fichaN.position.set(-16.2, .887, -2.3); planta.add(fichaN);
  A.tambo = ancla(-16.2, 1.25, -2.25);
  // rollos de vinil
  const rackV = P.grupo('rollos', planta); rackV.position.set(-13.2, 0, .35);
  P.caja(1.5, .06, .9, mat.aceroOsc, 0, .3, 0, rackV); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.caja(.05, .3, .05, mat.aceroOsc, sx * .7, .15, sz * .4, rackV);
  const mVinil = pintado('#27425f', { rugosidad: .55, metal: .05 });
  [[-.22, .49, 0], [.22, .49, 0], [0, .86, 0]].forEach(([z, y]) => { const r = P.cil(.2, .2, 1.36, mVinil, 0, y, z, rackV, 20); r.rotation.z = PI / 2; const n = P.cil(.045, .045, 1.4, mat.carton, 0, y, z, rackV, 10); n.rotation.z = PI / 2; });
  P.etiqueta(['Lote 4512', 'Entró el 6 jun'], { ancho: .34, alto: .22, tam: 60, padre: rackV, x: .2, y: .86, z: .203 });
  P.contacto(2, 1.4, 0, 0, rackV, .5);
  A.vinil = ancla(-13.2, 1.3, .5);
  pon(P.tarima({ cajas: 3, semilla: 3 }), -18.9, .4, .1); pon(P.poste({ texto: 'Bodega L2', sub: 'Adhesivo y vinil' }), -19.9, 1.7);
  // carro con el tambo que llega a media tarde
  const carroTambo = pon(P.carrito({ tipo: 'plataforma', ancho: .8, largo: .8, alto: .95 }), -15.2, .7);
  const tamboCarro = P.tambo({ color: '#2e9461', etiqueta: ['ADH v2', 'Lote nuevo'] }); tamboCarro.position.set(0, .34, 0); tamboCarro.userData.din = true; carroTambo.add(tamboCarro);

  /* ───────────── estación 30: adhesivo ───────────── */
  const X30 = -9.5;
  pon(P.mesa({ ancho: 1.5, fondo: .9, alto: ALTO, tapete: '#3a3f46' }), X30, ZL);
  // olla de presión con manómetro y manguera
  const olla = P.grupo('olla', planta); olla.position.set(-11.05, 0, -1.25);
  P.cil(.21, .21, .5, pintado('#b9c0c7', { metal: .8, rugosidad: .3 }), 0, .43, 0, olla, 24); P.cil(.23, .23, .04, mat.aceroOsc, 0, .7, 0, olla, 24); P.caja(.5, .06, .5, mat.aceroOsc, 0, .15, 0, olla);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.cil(.045, .045, .04, mat.hule, sx * .2, .045, sz * .2, olla, 10).rotation.x = PI / 2;
  P.cil(.012, .012, .2, mat.acero, 0, .82, 0, olla, 8); P.contacto(.9, .9, 0, 0, olla, .5);
  const manometro = pon(P.caratula({ r: .1, min: 0, max: 6, paso: 1, unidad: 'bar', titulo: 'Pistola', valor: 3.2, temblor: .6, zonas: [[0, 2.4, '#e0563c'], [2.4, 4, '#7cc49a'], [4, 6, '#e0563c']] }), -11.05, -1.2, .35, .98);
  A.manometro = ancla(-11.05, 1.2, -1.15);
  P.tubo([[-11.05, .9, -1.25], [-10.9, 1.9, -1.2], [-10.1, 2.25, -.9], [X30, 2.3, ZL]], .014, mat.hule, planta);
  P.cil(.02, .02, 2.4, mat.aceroOsc, -10.45, 1.2, -1.2, planta, 8); P.caja(1.1, .04, .04, mat.aceroOsc, -9.95, 2.38, -1.2 + .3, planta).rotation.y = -.55;
  // pistola: cuelga de un balancín y barre la pieza mientras rocía
  const pistola = P.grupo('pistola', planta, { din: true }); pistola.position.set(X30, ALTO + .3, ZL);
  P.caja(.05, .1, .16, pintado('#c8282e', { metal: .5 }), 0, .05, 0, pistola); P.cil(.016, .022, .07, mat.inox, 0, -.02, 0, pistola, 10); P.cil(.03, .03, .08, mat.inox, 0, .14, -.02, pistola, 10);
  const cable = P.cil(.004, .004, 1, mat.aceroOsc, 0, .68, 0, pistola, 4, { sombra: false });
  const cono = new THREE.Mesh(new THREE.ConeGeometry(.17, .26, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#f1dcae', transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }));
  cono.position.y = -.17; cono.visible = false; pistola.add(cono);
  pistola.userData.rocia = false;
  pistola.userData.actualizar = (dt, t) => { const u = pistola.userData, k = u.rocia ? 1 : 0; u.k = (u.k || 0) + (k - (u.k || 0)) * Math.min(1, dt * 6);
    pistola.position.x = X30 + Math.sin(t * 5.2) * .2 * u.k + .5 * (1 - u.k); pistola.position.y = ALTO + .3 + .28 * (1 - u.k); pistola.position.z = ZL + Math.sin(t * 1.7) * .1 * u.k;
    cable.scale.y = (2.34 - pistola.position.y - .18); cable.position.y = .18 + cable.scale.y / 2; cono.visible = u.k > .5; cono.material.opacity = .16 + .08 * Math.sin(t * 40); };
  // sustratos crudos en una tarima baja
  const pila = P.grupo('pila', planta); pila.position.set(-11.35, 0, .25);
  P.caja(.9, .12, .7, mat.madera, 0, .06, 0, pila); P.contacto(1.3, 1.1, 0, 0, pila, .5);
  const mCruda = plastico('#b9af9c', { rugosidad: .82 });
  for (let i = 0; i < 14; i++) P.caja(.62, .022, .42, mCruda, (i % 3 - 1) * .008, .135 + i * .024, 0, pila, { sombra: i === 13 });
  pon(P.torre({ alto: .3 }), -8.72, -1.0, 0, ALTO + .02);
  A.e30 = ancla(X30, 1.9, ZL - .5);

  /* ───────────── estación 40: reposo ───────────── */
  const SLOT = [[-2.5, -1.25], [-4.0, -1.25], [-5.5, -1.25]];
  A.reposo = ancla(-4, 1.5, -1.2);

  /* ───────────── estación 50: laminado ───────────── */
  const X50 = 2.2, DOCK = [.55, -.95], VACIOS = [[.45, 1.15], [-.75, 1.15]];
  pon(P.mesa({ ancho: 1.7, fondo: 1.0, alto: ALTO, tapete: '#2f3c4a' }), X50, ZL);
  const lam = P.grupo('laminadora', planta); lam.position.set(X50, ALTO, ZL);
  for (const sz of [-1, 1]) { P.caja(1.6, .03, .035, mat.inox, 0, .05, sz * .46, lam); for (const sx of [-1, 1]) P.caja(.035, .07, .035, mat.aceroOsc, sx * .78, .035, sz * .46, lam); }
  const puente = P.grupo('puente', lam, { din: true });
  for (const sz of [-1, 1]) { P.caja(.11, .16, .06, pintado('#35608f', { metal: .5 }), 0, .14, sz * .46, puente); }
  const rodillo = P.cil(.062, .062, .84, mat.hule, 0, .1, 0, puente, 22); rodillo.rotation.x = PI / 2;
  P.cil(.014, .014, .98, mat.inox, 0, .1, 0, puente, 8).rotation.x = PI / 2; P.caja(.03, .03, .98, mat.aceroOsc, 0, .23, 0, puente);
  const manija = P.cil(.016, .016, .2, emisivo('#d8343a', .25, { base: '#d8343a' }), .07, .3, .2, puente, 8); manija.rotation.z = -.5;
  puente.position.x = -.68;
  lam.userData.pasar = async (dur) => { const baja = mundo.alCuadro(() => { rodillo.rotation.y = puente.position.x / .062; });
    await mundo.animar({ dur: dur * .55, curva: 'io', paso: e => { puente.position.x = lerp(-.68, .68, e); } }); await mundo.animar({ dur: dur * .45, curva: 'io', paso: e => { puente.position.x = lerp(.68, -.68, e); } }); baja(); };
  // portarrollos de vinil detrás de la mesa
  const porta = P.grupo('portarrollo', planta); porta.position.set(X50 + .2, 0, -2.55);
  for (const sx of [-1, 1]) P.caja(.05, 1.25, .3, mat.aceroOsc, sx * .62, .625, 0, porta); const rv = P.cil(.19, .19, 1.1, mVinil, 0, 1.1, 0, porta, 20); rv.rotation.z = PI / 2;
  P.cil(.02, .02, 1.3, mat.inox, 0, 1.1, 0, porta, 8).rotation.z = PI / 2; P.contacto(1.6, .7, 0, 0, porta, .5);
  const torre50 = pon(P.torre({ alto: .3 }), X50 + .78, -1.03, 0, ALTO + .02);
  A.rodillo = ancla(X50, 1.45, ZL); A.e50 = ancla(X50, 1.95, ZL - .6);

  /* ───────────── banda a la 70, inspección y retén ───────────── */
  const LB = 3.6, XB = 5.45;
  const banda = pon(P.banda({ largo: LB, alto: ALTO, vel: .5 }), XB, ZL);
  const X70 = 8.9;
  pon(P.mesa({ ancho: 1.7, fondo: .95, alto: ALTO, lampara: true, tapete: '#dfe3e7' }), X70, ZL);
  const scrap = pon(P.contenedor({ ancho: .72, fondo: .52, alto: .46, etiqueta: 'Scrap' }), 10.25, .5);
  const carroBuenas = pon(P.carrito({ tipo: 'plataforma', ancho: .8, largo: 1.0, alto: .9 }), 10.3, -1.45, PI / 2);
  A.e70 = ancla(X70, 1.55, ZL);
  // retén de calidad: una pieza de cada tanto se queda aquí con su hora
  const reten = P.grupo('retén', planta); reten.position.set(13.1, 0, ZM + .5);
  const N_COL = 5, N_FIL = 3, PASO_X = .74, Y_FIL = [.34, .92, 1.5];
  for (const sx of [-1, 1]) P.caja(.05, 2.05, .4, mat.aceroOsc, sx * (N_COL * PASO_X / 2 + .03), 1.025, 0, reten);
  Y_FIL.forEach(y => { P.caja(N_COL * PASO_X + .06, .035, .4, pintado('#c9772a', { metal: .4 }), 0, y - .03, 0, reten); });
  P.contacto(N_COL * PASO_X + .8, 1, 0, 0, reten, .5);
  pon(P.poste({ texto: 'Retén de calidad', sub: 'Una pieza cada media hora', ancho: 1.1 }), 15.25, -1.9);
  A.reten = ancla(13.1, 2.2, ZM + .7);
  const ranurasReten = [];
  for (let f = 0; f < N_FIL; f++) for (let c = 0; c < N_COL; c++) {
    const g = P.grupo('ranura', reten, { din: true }); g.position.set((c - (N_COL - 1) / 2) * PASO_X, Y_FIL[f], .05);
    const tx = texturaLienzo(256, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); });
    const tag = P.plano(.4, .1, conTextura(tx, { roughness: .8 }), 0, .475, .12, 0, g); tag.visible = false;
    ranurasReten.push({ g, tx, tag, pieza: null });
  }
  function rotular(r, min) { r.tx.repintar((x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#D42A2F'; x.fillRect(0, 0, 12, h); x.fillStyle = '#1F2630'; x.textBaseline = 'middle'; x.font = `700 38px ${DISP}`; x.fillText('Laminó ' + textoHora(min), 22, h / 2 + 2); }); r.tag.visible = true; }
  // alrededor
  pon(P.barandal({ largo: 3.2 }), 11.25, .9, PI / 2); pon(P.tarima({ cajas: 2, semilla: 5 }), 15.2, .6, .2);
  pon(P.anaquel({ ancho: 1.6, semilla: 9, colores: ['#2e9461', '#2f5c8f', '#f3c318'] }), -7.2, ZM + .45);
  const andon = pon(P.andon({ ancho: 1.9, titulo: 'L2, puertas DP-220', cuelga: 4.6, filas: [['Meta del turno', 400], ['Laminadas', 0, '#4fd18b'], ['Scrap', 0, '#ff6b62']] }), 5.4, -1.4, 0, 4.1);

  /* ───────────── oficina de línea ───────────── */
  const XO = -16.4, ZO = 7.2;
  const escr1 = pon(P.mesa({ ancho: 1.5, fondo: .75, alto: .76, tapete: '#e4e8ec', entrepano: false }), XO - 1.6, ZO);
  pon(P.mesa({ ancho: 1.5, fondo: .75, alto: .76, tapete: '#e4e8ec', entrepano: false }), XO + .4, ZO);
  const pintaPant = (x, w, h) => { x.fillStyle = '#10202c'; x.fillRect(0, 0, w, h); x.fillStyle = '#4fd18b'; for (let i = 0; i < 6; i++) x.fillRect(40 + i * 90, h - 60 - (i * 37 % 200), 60, (i * 37 % 200) + 20); x.fillStyle = '#fff'; x.font = `600 48px ${DISP}`; x.fillText('Scrap por centro', 40, 70); };
  pon(P.monitor({ ancho: .5, alto: .3, pintar: pintaPant }), XO - 1.6, ZO + .15, PI, 1.02); pon(P.monitor({ ancho: .5, alto: .3, pintar: pintaPant }), XO + .4, ZO + .15, PI, 1.02);
  const altavoz = P.grupo('altavoz', planta, { din: true }); altavoz.position.set(XO - .6, .78, ZO - .1); P.cil(.09, .11, .05, mat.negro, 0, .025, 0, altavoz, 16);
  const luzAlt = P.cil(.03, .03, .008, emisivo('#3fd07f', .1, { base: '#16321f' }), 0, .054, 0, altavoz, 12, { sombra: false });
  pon(P.barandal({ largo: 5.4 }), XO - .5, 5.3); pon(P.poste({ texto: 'Oficina de línea', sub: 'Ingeniería, compras y gerencia', ancho: 1.2 }), XO + 2.6, 5.5);
  A.oficina = ancla(XO - .6, 1.6, ZO); A.altavoz = ancla(XO - .6, 1.0, ZO - .1);

  /* ───────────── piezas ───────────── */
  const gBase = P.extruir(P.formaRedonda(.62, .42, .07), .022, .004).rotateX(-PI / 2).translate(0, .004, 0);
  const gPiel = P.extruir(P.formaRedonda(.6, .4, .065), .006, .003).rotateX(-PI / 2).translate(0, .033, 0);
  const gAdh = new THREE.BoxGeometry(.56, .003, .36).translate(0, .032, 0);
  const gHueco = new THREE.BoxGeometry(.17, .012, .05).translate(.15, .03, .1), gManija = new THREE.BoxGeometry(.18, .014, .06).translate(.15, .045, .1);
  const gBurb = new THREE.SphereGeometry(.05, 18, 10).scale(1, .22, .8).translate(.235, .04, .15);
  /* base con hueco y piel con manija van fusionadas con color por vértice: dos llamadas de dibujo por pieza */
  const tinta = (geo, c) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, col = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
  const gCruda = mergeGeometries([tinta(gBase, '#b9af9c'), tinta(gHueco, '#15181c')]), gVestida = mergeGeometries([tinta(gPiel, '#27425f'), tinta(gManija, '#15181c')]);
  const mCol = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .04 });
  const mPiel = pintado('#27425f', { rugosidad: .42, metal: .05 }), mAdh = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: .18, metalness: .1, transparent: true, opacity: .75 });
  const mManija = pintado('#15181c', { rugosidad: .35, metal: .4 }), mBurb = pintado('#6d93bf', { rugosidad: .16, metal: .15 });
  const piezas = P.grupo('piezas', mundo.scene, { din: true });
  let nPieza = 0;
  function nuevaPieza(laminada = false) {
    const g = P.grupo('pieza', piezas, { din: true }), mk = (geo, m, sombra = false) => { const x = new THREE.Mesh(geo, m); x.castShadow = sombra; x.receiveShadow = true; g.add(x); return x; };
    const u = g.userData; mk(gCruda, mCol, true);
    u.adh = mk(gAdh, mAdh); u.piel = mk(gVestida, mCol); u.manija = u.piel; u.burb = mk(gBurb, mBurb);
    u.adh.visible = false; u.piel.visible = laminada; u.burb.visible = false; u.n = ++nPieza; u.burbujaEn = null; u.largo = .66;
    return g;
  }

  /* ───────────── carritos ───────────── */
  const carros = [];
  for (let i = 0; i < 4; i++) {
    const c = mundo.agregar(P.carrito({ tipo: 'peine', ranuras: 6, ancho: .72, largo: .62, alto: 1.02 }), mundo.scene);
    P.etiqueta(['Carrito ' + (i + 1)], { ancho: .3, alto: .1, tam: 110, padre: c, x: 0, y: .3, z: .315, fondo: '#F3C318' });
    Object.assign(c.userData, { n: i + 1, estado: 'vacio', salio: null, lamina: null, piezasC: [] });
    c.userData.ancla = ancla(0, 1.25, 0, c); carros.push(c);
  }
  const LLENADO = [-8.0, -.55], BUFER = [[-7.05, 1.3], [-5.95, 1.3]];
  const lugar = { llenado: null, bufer: [null, null], slots: [null, null, null], dock: null, vacios: [null, null] };
  function meter(c, pz) { const u = c.userData, i = u.piezasC.length, r = u.ranuras[i]; c.add(pz); pz.position.set(r.x, r.y + .31, r.z); pz.rotation.set(0, 0, PI / 2); u.piezasC.push(pz); }
  const mundoDe = (c, i) => new THREE.Vector3(c.position.x + c.userData.ranuras[i].x, c.userData.ranuras[i].y + .31, c.position.z);

  /* ───────────── personajes ───────────── */
  const FICHAS = {
    rosa: { modelo: 'female-e', rol: 'operador', nombre: 'Rosa' }, beto: { modelo: 'male-b', rol: 'operador', nombre: 'Beto' },
    marcos: { modelo: 'male-a', rol: 'supervisor', nombre: 'Marcos' }, lupita: { modelo: 'female-c', rol: 'calidad', nombre: 'Lupita' },
    donchuy: { modelo: 'male-e', color: '#F08A24', nombre: 'Don Chuy' }, paty: { modelo: 'female-d', color: '#2F5C8F', nombre: 'Ing. Paty' },
    ana: { modelo: 'female-b', color: '#8556A8', nombre: 'Ana' }, salazar: { modelo: 'male-d', rol: 'gerencia', nombre: 'Ing. Salazar' },
    opA: { modelo: 'worker', rol: 'operador', nombre: 'Operador de adhesivo' }, opB: { modelo: 'male-f', rol: 'operador', nombre: 'Operador de laminado' },
    insp: { modelo: 'female-f', rol: 'calidad', nombre: 'Inspectora de noche' }, surtidor: { modelo: 'male-g', rol: 'almacen', nombre: 'Surtidor' }
  };
  const act = {};
  await Promise.all(Object.entries(FICHAS).map(async ([id, f]) => { act[id] = await crearActor(mundo, { id, ...f, x: 30, z: 12 }); act[id].visible = false; }));
  const FUERA = [17.5, 3.4];
  const PUESTO = { p30: { x: X30, z: -1.78, actor: null }, p50: { x: X50, z: -1.88, actor: null }, p70: { x: X70, z: -1.78, actor: null } };
  const ROL = { 1: { p30: 'opA', p50: 'opB', p70: 'lupita' }, 2: { p30: 'beto', p50: 'rosa', p70: 'lupita' }, 3: { p30: 'opA', p50: 'opB', p70: 'insp' } };
  const SITIO = { donchuy: [-13.6, -1.7, .3], paty: [XO - 1.6, ZO - .85, 0], ana: [XO + .4, ZO - .85, 0], salazar: [XO - .6, ZO - 1.25, 0], surtidor: [-6.3, 2.35, 0], marcos: [5.6, 1.6, 0] };
  const presente = id => { const h = reloj.hora, t = reloj.turno; if (id === 'surtidor') return true; if (id === 'marcos') return t === 2; if (id === 'donchuy') return h >= 6 && h < 22; if (id === 'paty' || id === 'ana' || id === 'salazar') return h >= 7 && h < 19; return Object.values(ROL[t]).includes(id); };
  function entrar(a, x, z, ry = 0, ya = false) { a.detener?.(); a.visible = true; if (ya) { a.poner(x, z, ry); a.anim('reposo'); return Promise.resolve(); } a.poner(FUERA[0], FUERA[1], -PI / 2); return a.caminar([[x + .4, 2.6], [x, z]], { vel: velCam() * 1.25 }).then(() => { a.mirar(ry); }); }
  function salir(a, ya = false) { if (!a.visible) return; a.detener?.(); if (ya) { a.visible = false; return; } a.caminar([[a.posicion.x + .4, 2.6], FUERA], { vel: velCam() * 1.25 }).then(ok => { if (ok !== false && !presente(a.id)) a.visible = false; }); }
  /* relevo de un puesto: el que sale termina su ciclo, camina a la salida, y entra el del turno */
  async function relevar(p, ya = false) {
    const quien = act[ROL[reloj.turno][p]], puesto = PUESTO[p]; if (puesto.actor === quien) return;
    const viejo = puesto.actor; puesto.actor = null; if (viejo && !Object.values(PUESTO).some(q => q.actor === viejo)) salir(viejo, ya);
    await entrar(quien, puesto.x, puesto.z, 0, ya); puesto.actor = quien;
  }
  function sitioFijo(id, ya = false) { const a = act[id], s = SITIO[id], on = presente(id); if (on && !a.visible) entrar(a, s[0], s[1], s[2], ya).then(() => { if (id === 'marcos') ronda(); if (id === 'paty' || id === 'ana') a.anim('trabajar'); }); else if (!on && a.visible) salir(a, ya); }
  function ronda() { if (presente('marcos') && !estado.discuten) act.marcos.patrullar([[-7.5, 2.5], [9.8, 2.5]], { pausa: 3, vel: velCam() * .7 }); }

  /* ───────────── estado visible de la planta ───────────── */
  const estado = { extractor: 'lento', laminadas: 0, scrap: 0, retenidas: 0, discuten: false, corre: true, ultimaEspera: null, esperas: [] };
  function ponerExtractor(modo) { estado.extractor = modo; etqOT.visible = modo !== 'normal'; extractor.userData.encender(modo !== 'apagado'); piloto.material = modo === 'apagado' ? mPilotoOff : mPilotoOn; sonido?.ambiente('extractor', modo === 'apagado' ? 0 : .5, { seg: 2, tono: .7 }); }
  const pintarAndon = () => andon.userData.poner({ titulo: 'L2, puertas DP-220', filas: [['Meta del turno', 400], ['Laminadas', estado.laminadas, '#4fd18b'], ['Scrap', estado.scrap, '#ff6b62']] });

  /* ───────────── flujo: estación 30 ───────────── */
  async function seguir(a, c, ruta, lado = .8) {
    await a.caminar([[c.position.x + lado, c.position.z]], { vel: velCam() });
    const baja = mundo.alCuadro(() => { c.position.x = a.posicion.x - lado; c.position.z = a.posicion.z; });
    await a.caminar(ruta.map(([x, z]) => [x + lado, z]), { vel: velCam() }); baja();
    const f = ruta[ruta.length - 1]; c.position.set(f[0], 0, f[1]);
  }
  async function vuelo(pz, a, b, dur, rz0, rz1, alza = .22) { await mundo.animar({ dur, curva: 'io', paso: e => { pz.position.lerpVectors(a, b, e); pz.position.y += Math.sin(PI * e) * alza; pz.rotation.z = lerp(rz0, rz1, e); } }); }
  const MESA30 = new THREE.Vector3(X30, ALTO + .004, ZL), MESA50 = new THREE.Vector3(X50, ALTO + .004, ZL), MESA70 = new THREE.Vector3(X70, ALTO + .004, ZL);
  async function ciclo30() {
    for (;;) {
      await relevar('p30'); const a = PUESTO.p30.actor, c = lugar.llenado;
      if (!a || !estado.corre || !c) { a?.anim('reposo'); await reloj.esperar(.25); continue; }
      if (c.userData.piezasC.length >= 6) {
        const s = lugar.slots.indexOf(null); if (s < 0) { a.anim('reposo'); await reloj.esperar(.25); continue; }
        lugar.llenado = null; lugar.slots[s] = c; c.userData.estado = 'viaja'; c.userData.salio = reloj.min; c.userData.lamina = null; c.userData.req = null;
        emitir('sale30', 'e30', `En la estación 30 salió el carrito ${c.userData.n} hacia el reposo.`, { carro: c.userData.n });
        await seguir(a, c, [SLOT[s]]); c.userData.estado = 'reposo'; sonido?.tocar('paso', { vol: .3 });
        await a.caminar([[-8.3, -1.72], [PUESTO.p30.x, PUESTO.p30.z]], { vel: velCam() }); a.mirar(0); continue;
      }
      const pz = nuevaPieza(), de = new THREE.Vector3(-11.35, .5, .25); pz.position.copy(de);
      a.anim('trabajarIzq'); await Promise.all([vuelo(pz, de, MESA30, d(.5, .2), 0, 0, .35), reloj.esperar(.2)]);
      a.anim('trabajar'); pistola.userData.rocia = true; sonido?.tocar('neumatico', { vol: .18 });
      await reloj.esperar(.6); pistola.userData.rocia = false; pz.userData.adh.visible = true; pz.userData.t30 = reloj.min;
      await Promise.all([vuelo(pz, MESA30, mundoDe(c, c.userData.piezasC.length), d(.5, .25), 0, PI / 2, .3), reloj.esperar(.25)]); meter(c, pz);
      await reloj.esperar(.1);
    }
  }
  /* ───────────── flujo: estación 50 ───────────── */
  const reposoDe = a => a === act.rosa ? entre(7.0, 8.3) : entre(3.8, 4.9);   // sin reloj a la vista, cada quien «siente» el reposo
  async function ciclo50() {
    for (;;) {
      await relevar('p50'); const a = PUESTO.p50.actor;
      if (!a || !estado.corre) { await reloj.esperar(.25); continue; }
      const enReposo = lugar.slots.filter(c => c && c.userData.estado === 'reposo').sort((p, q) => p.userData.salio - q.userData.salio), c = enReposo[0];
      if (!c || lugar.dock) { a.anim('reposo'); await reloj.esperar(.2); continue; }
      const u = c.userData; u.req ??= reposoDe(a);
      if (reloj.min - u.salio < u.req - 1.5) { a.anim('reposo'); await reloj.esperar(.15); continue; }
      lugar.slots[lugar.slots.indexOf(c)] = null; lugar.dock = c; u.estado = 'viaja';
      await seguir(a, c, [DOCK]);
      u.lamina = reloj.min; u.estado = 'lamina'; const espera = u.lamina - u.salio, T = temperatura(reloj.hora), [v0, v1] = ventana(T), fuera = espera > v1 || espera < v0;
      estado.ultimaEspera = { carro: u.n, espera, turno: reloj.turno, min: reloj.min, T, fuera }; estado.esperas.push(estado.ultimaEspera); if (estado.esperas.length > 40) estado.esperas.shift();
      emitir('lamina', 'e50', `En la estación 50 empezaron a laminar el carrito ${u.n}.`, { carro: u.n, espera });
      await a.caminar([[1.15, -1.8], [PUESTO.p50.x, PUESTO.p50.z]], { vel: velCam() }); a.mirar(0);
      while (u.piezasC.length) {
        const pz = u.piezasC.pop(), w = new THREE.Vector3(); pz.getWorldPosition(w); piezas.attach(pz); pz.position.copy(w);
        a.anim('trabajarIzq'); await Promise.all([vuelo(pz, w, MESA50, d(.45, .15), PI / 2, 0, .3), reloj.esperar(.15)]);
        const pu = pz.userData; pu.piel.visible = pu.manija.visible = true; pu.piel.position.y = pu.manija.position.y = .3; a.anim('trabajar');
        sonido?.tocar('motor', { vol: .12 });
        await Promise.all([mundo.animar({ dur: d(.25, .1), curva: 'io', paso: e => { pu.piel.position.y = .3 * (1 - e); } }).then(() => { pu.adh.visible = false; return lam.userData.pasar(d(.8, .34)); }), reloj.esperar(.45)]);
        Object.assign(pu, { laminada: reloj.min, espera, fuera, turno: reloj.turno }); if (azar() < (fuera ? .188 : .05)) pu.burbujaEn = reloj.min + entre(125, 350);
        estado.laminadas++;
        await Promise.all([mundo.mover(pz, [XB - LB / 2 + .42, ALTO, ZL], { dur: d(.45, .12), arco: .2 }), reloj.esperar(.12)]); banda.userData.poner(pz, -LB / 2 + .42);
        await reloj.esperar(.08);
      }
      pintarAndon(); a.anim('reposo');
      // empuja el carrito vacío al frente para que el surtidor lo recoja
      const v = lugar.vacios.indexOf(null) < 0 ? 0 : lugar.vacios.indexOf(null); lugar.dock = null; u.estado = 'vacio'; u.salio = null;
      await mundo.mover(c, [VACIOS[v][0], 0, VACIOS[v][1]], { dur: d(.9, .4) }); lugar.vacios[v] = c;
    }
  }
  /* ───────────── flujo: estación 70 ───────────── */
  const tope = banda.userData.tope(LB / 2 - .42, () => {});
  const buenas = []; let nInsp = 0, forzarDia = -1;
  function retener(pz) {
    let r = ranurasReten.find(x => !x.pieza); if (!r) { r = ranurasReten.reduce((a, b) => (a.pieza.userData.laminada < b.pieza.userData.laminada ? a : b)); r.pieza.removeFromParent(); r.pieza = null; }
    r.g.add(pz); pz.position.set(0, .21, 0); pz.rotation.set(PI / 2 - .12, 0, 0); r.pieza = pz; rotular(r, pz.userData.laminada); estado.retenidas++; return r;
  }
  async function ciclo70() {
    for (;;) {
      await relevar('p70'); const a = PUESTO.p70.actor, pz = tope.obj;
      if (!a || !pz) { await reloj.esperar(.12); continue; }
      banda.userData.quitar(pz); piezas.attach(pz); a.anim('trabajarIzq');
      await mundo.mover(pz, [MESA70.x, MESA70.y, MESA70.z], { dur: d(.45), arco: .2 }); a.anim('trabajar'); sonido?.tocar('escaner', { vol: .2 });
      await reloj.esperar(.3); while (estado.discuten) await reloj.esperar(.3);
      nInsp++; const pu = pz.userData;
      const toca = nInsp % 26 === 0 || (pu.fuera && reloj.hora > 15 && reloj.hora < 20 && forzarDia !== reloj.dia);
      if (toca) {
        if (pu.fuera && forzarDia !== reloj.dia && reloj.hora > 15) { forzarDia = reloj.dia; pu.burbujaEn = reloj.min + entre(128, 150); }   // el momento orquestado: esta burbuja nace a la vista
        const w = new THREE.Vector3(13.1, 1.6, ZM + 1.4); await mundo.mover(pz, [w.x, w.y, w.z], { dur: d(.8), arco: .5 }); retener(pz);
        emitir('reten', 'ret', 'En el retén de calidad dejaron otra pieza con su hora.');
      } else if (azar() < .03) {
        estado.scrap++; sonido?.tocar('mal', { vol: .3 }); await mundo.mover(pz, [10.25, .5, .5], { dur: d(.6), arco: .5 }); pz.removeFromParent(); scrap.userData.nivel(Math.min(1, estado.scrap * .05)); pintarAndon();
      } else {
        if (buenas.length >= 7) for (const v of buenas.splice(0)) v.removeFromParent();
        await mundo.mover(pz, [10.3, .345 + buenas.length * .04, -1.45], { dur: d(.6), arco: .45, ry: PI / 2 }); buenas.push(pz);
      }
      a.anim('reposo');
    }
  }
  /* ───────────── surtidor: regresa carritos vacíos y trae el tambo ───────────── */
  const tareas = [];
  async function cicloSurtidor() {
    const a = act.surtidor, casa = SITIO.surtidor;
    for (;;) {
      const t = tareas.shift(); if (t) { await t(a); continue; }
      const b = lugar.bufer.findIndex(c => c), v = lugar.vacios.findIndex(c => c), libreB = lugar.bufer.indexOf(null);
      if (!lugar.llenado && b >= 0) { const c = lugar.bufer[b]; lugar.bufer[b] = null; await seguir(a, c, [[-7.0, .6], LLENADO]); lugar.llenado = c; continue; }
      if (v >= 0 && (libreB >= 0 || !lugar.llenado)) {
        const c = lugar.vacios[v]; lugar.vacios[v] = null;
        if (!lugar.llenado && b < 0) { await seguir(a, c, [[c.position.x, 1.5], [-7.0, 1.5], [-7.0, .6], LLENADO]); lugar.llenado = c; }
        else { await seguir(a, c, [[c.position.x, 1.5], BUFER[libreB]]); lugar.bufer[libreB] = c; }
        continue;
      }
      if (Math.hypot(a.posicion.x - casa[0], a.posicion.z - casa[1]) > .4) { await a.caminar([[casa[0], casa[1]]], { vel: velCam() }); a.mirar(0); }
      a.anim('reposo'); await reloj.esperar(.25);
    }
  }
  reloj.cadaDia(15, () => tareas.push(async a => { emitir('material', 'e30', 'Llegó un tambo de adhesivo a la estación 30.'); await seguir(a, carroTambo, [[-15.2, 1.6], [-12.2, 1.6], [-12.1, -.9]]); sonido?.tocar('golpe', { vol: .3 }); }));
  reloj.cadaDia(21.2, () => tareas.push(async a => { await seguir(a, carroTambo, [[-12.2, 1.6], [-15.2, 1.6], [-15.2, .7]]); }));

  /* ───────────── cosas que pasan a cierta hora ───────────── */
  async function apagarExtractor() {
    const a = act.marcos; if (!a.visible) { ponerExtractor('apagado'); return; }
    a.detener(); await a.caminar([[-.15, -2.45]], { vel: velCam() }); a.mirar(PI); await a.gesto('senalar', { hacia: A.interruptor });
    ponerExtractor('apagado'); sonido?.tocar('clic'); emitir('extractor', 'e50', 'Alguien apagó el extractor junto a la estación 50.'); await reloj.esperar(.6); ronda();
  }
  async function discutir() {
    const m = act.marcos, l = PUESTO.p70.actor; if (!m.visible || l !== act.lupita || estado.discuten) return;
    estado.discuten = true; m.detener(); await m.caminar([[X70 + .2, .55]], { vel: velCam() }); m.mirar(l); l.mirar(m);
    emitir('discuten', 'e70', 'En la inspección, Lupita y Marcos discuten una pieza.');
    for (let i = 0; i < 4 && estado.discuten; i++) { l.gesto('senalar', { hacia: A.e70 }); l.hablar(2); await reloj.esperar(1.2); m.gesto(i % 2 ? 'hombros' : 'negar'); m.hablar(2); await reloj.esperar(1.2); }
    l.mirar(0); estado.discuten = false; ronda();
  }
  async function rondaChuy() {
    const a = act.donchuy, s = SITIO.donchuy; if (!a.visible) return;
    await a.caminar([[-13.6, 2.4], [.9, 2.4], [.9, -1.9]], { vel: velCam() }); a.mirar(PI); a.verA([.9, 2.95, ZM]); await a.gesto('pensar'); emitir('chuy', 'e50', 'Don Chuy vino a ver el extractor y se fue sin tocarlo.');
    await reloj.esperar(1.5); await a.gesto('hombros'); a.verA(null); await a.caminar([[.9, 2.4], [-13.6, 2.4], [s[0], s[1]]], { vel: velCam() }); a.mirar(s[2]);
  }
  reloj.cadaDia(14.2, apagarExtractor); reloj.cadaDia(22.15, () => { ponerExtractor('lento'); emitir('extractor', 'e50', 'Volvieron a prender el extractor. Gira lento y hace ruido.'); });
  reloj.cadaDia(16.05, discutir); reloj.cadaDia(19.3, discutir); reloj.cadaDia(10.1, rondaChuy); reloj.cadaDia(17.6, rondaChuy);
  function aplicarHora(ya = false) {
    for (const id of ['marcos', 'donchuy', 'paty', 'ana', 'salazar', 'surtidor']) sitioFijo(id, ya);
    for (const id of ['opA', 'opB', 'beto', 'rosa', 'lupita', 'insp']) if (act[id].visible && !presente(id) && !Object.values(PUESTO).some(p => p.actor === act[id])) salir(act[id], ya);
  }
  reloj.alTurno((t, salto) => { estado.laminadas = 0; estado.scrap = 0; pintarAndon(); emitir('turno', 'e50', 'Cambió el turno. Entró otra gente a la línea.', { turno: t }); if (salto) ponerEnHora(); });
  reloj.alMinuto(m => { if (m % 10 === 0) aplicarHora(); });
  function ponerEnHora() {
    const h = reloj.hora; ponerExtractor(h >= 14.2 && h < 22.15 ? 'apagado' : 'lento'); aplicarHora(true);
    for (const p of Object.keys(PUESTO)) relevar(p, true);
    carroTambo.position.set(...(h >= 15.2 && h < 21.2 ? [-12.1, 0, -.9] : [-15.2, 0, .7]));
  }

  /* ───────────── cada cuadro: reloj, termómetro, burbujas ───────────── */
  mundo.alCuadro(() => {
    const h = reloj.hora; termo.userData.poner(temperatura(h)); manometro.userData.poner(3.2 + Math.sin(reloj.min * 2.1) * .12);
    relojPared.userData.poner(reloj.min / 60);
    luzAlt.material.emissiveIntensity = estado.llamada ? 1.2 + Math.sin(performance.now() / 120) : .1;
    for (const r of ranurasReten) { const pz = r.pieza; if (!pz || pz.userData.burbujaEn == null) continue; const k = clamp((reloj.min - pz.userData.burbujaEn) / 22, 0, 1);
      if (k > 0 && !pz.userData.burb.visible) { pz.userData.burb.visible = true; emitir('burbuja', 'ret', 'En el retén de calidad, a una pieza le está saliendo algo.'); }
      if (pz.userData.burb.visible) pz.userData.burb.scale.setScalar(.15 + .85 * k * (1 + .04 * Math.sin(performance.now() / 300) * (k < 1 ? 1 : 0))); }
  });

  /* ───────────── estado inicial: la planta ya iba trabajando ───────────── */
  const [c1, c2, c3, c4] = carros;
  c1.position.set(LLENADO[0], 0, LLENADO[1]); lugar.llenado = c1; for (let i = 0; i < 2; i++) { const p = nuevaPieza(); p.userData.adh.visible = true; meter(c1, p); }
  c2.position.set(SLOT[0][0], 0, SLOT[0][1]); lugar.slots[0] = c2; c2.userData.estado = 'reposo'; c2.userData.salio = reloj.min - 2.2; for (let i = 0; i < 6; i++) { const p = nuevaPieza(); p.userData.adh.visible = true; meter(c2, p); }
  c3.position.set(BUFER[0][0], 0, BUFER[0][1]); lugar.bufer[0] = c3; c4.position.set(BUFER[1][0], 0, BUFER[1][1]); lugar.bufer[1] = c4;
  for (let i = 0; i < 9; i++) {   // piezas que ya estaban en el retén, con su hora
    const pz = nuevaPieza(true), u = pz.userData; u.laminada = reloj.min - 30 - (8 - i) * 38 - azar() * 12; const h = (u.laminada % 1440) / 60, t = h >= 14 && h < 22;
    if (i === 2 || (t && azar() < .3)) u.burbujaEn = u.laminada + entre(130, 300); retener(pz);
  }
  ponerEnHora(); pintarAndon();
  await nave.listo;
  P.fusionarEstaticos(planta);
  ciclo30(); ciclo50(); ciclo70(); cicloSurtidor();

  /* ───────────── vistas de cámara ───────────── */
  const VISTAS = {
    general: { p: [-1.5, 10.5, 21.5], t: [-1.5, .6, -1.2] },
    bod: { p: [-13.4, 2.7, 3.6], t: [-15.6, 1.15, -2.4] }, e30: { p: [-7.4, 2.5, 3.5], t: [-9.5, 1.1, -1.0] }, e40: { p: [-1.6, 2.5, 3.9], t: [-4, 1.05, -1.6] },
    e50: { p: [4.2, 2.45, 3.6], t: [2.0, 1.2, -1.2] }, e70: { p: [10.7, 2.35, 3.3], t: [8.7, 1.1, -1.0] }, ret: { p: [13.1, 1.9, 2.3], t: [13.1, 1.05, ZM] },
    oficina: { p: [XO - .2, 2.5, ZO + 4.2], t: [XO - .6, 1.05, ZO - .6] },
    cerca_ods: { p: [-2.75, 1.6, -1.75], t: [-2.75, 1.58, ZM] }, cerca_pared: { p: [-4.6, 1.9, .9], t: [-4.6, 1.75, ZM] }, cerca_termo: { p: [4.6, 1.75, -1.75], t: [4.6, 1.74, ZM] },
    cerca_extractor: { p: [.6, 1.9, .1], t: [.85, 2.5, ZM] }, cerca_tablero: { p: [-14.1, 1.75, -1.35], t: [-14.1, 1.75, ZM] }, cerca_tambo: { p: [-15.6, 1.6, -.55], t: [-16.45, 1.15, -2.6] },
    cerca_vinil: { p: [-12.6, 1.5, 2.3], t: [-13.1, .75, .4] }, cerca_manometro: { p: [-10.35, 1.35, .15], t: [-11.05, 1.0, -1.2] }, cerca_rodillo: { p: [3.2, 1.75, 1.0], t: [2.1, .95, -.6] },
    cerca_muestra: { p: [8.7, 1.9, .9], t: [8.4, 1.6, ZM] }, cerca_reposo: { p: [-2.2, 2.2, 2.6], t: [-3.6, .9, -1.2] }, cerca_reten: { p: [13.1, 1.6, 1.7], t: [13.1, 1.0, ZM] },
    junta: { p: [5.4, 2.2, 7.4], t: [5.4, 1.2, 1.4] }, llamada: { p: [XO + .5, 2.35, ZO + 4.4], t: [XO - .6, 1.1, ZO - .9] }
  };
  for (const [k, v] of Object.entries(VISTAS)) mundo.cam.definir(k, v);
  mundo.cam.obstaculo(muro);

  return {
    g: planta, A, act, carros, estado, lugar, PUESTO, VISTAS, banda, extractor, termo, ranurasReten, altavoz,
    presente, temperatura: () => temperatura(reloj.hora), ventana: () => ventana(temperatura(reloj.hora)),
    alEvento(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
    /* el carrito que más reposo lleva y cuánto lleva (minutos de planta) */
    carroEnReposo() { const l = carros.filter(c => c.userData.salio != null && c.userData.lamina == null && c.userData.estado !== 'vacio').sort((a, b) => a.userData.salio - b.userData.salio); return l[0] ? { carro: l[0], n: l[0].userData.n, lleva: reloj.min - l[0].userData.salio } : null; },
    ultimoQueSalio() { const l = carros.filter(c => c.userData.salio != null).sort((a, b) => b.userData.salio - a.userData.salio); return l[0] || null; },
    retenConBurbuja() { return ranurasReten.filter(r => r.pieza && r.pieza.userData.burb.visible).length; },
    ponerEnHora, ronda, ponerExtractor,
    /* junta y llamada: junta a la gente frente al andon y la regresa */
    reunir(ids, centro = [5.4, 1.5]) { estado.discuten = true; ids.forEach((id, i) => { const a = act[id]; a.detener(); a.visible = true; const k = (i - (ids.length - 1) / 2) * 1.3; a.poner(centro[0] + k, centro[1] - Math.abs(k) * .25, 0); a.anim('reposo'); a.mirar(0); }); },
    soltar() {
      estado.llamada = false; estado.discuten = false;
      for (const p of Object.values(PUESTO)) if (p.actor) { p.actor.poner(p.x, p.z, 0); p.actor.verA(null); }
      for (const id of Object.keys(SITIO)) { const a = act[id], s = SITIO[id]; a.detener(); a.verA(null); if (presente(id)) { a.visible = true; a.poner(s[0], s[1], s[2]); } else a.visible = false; }
      ronda();
    }
  };
}
