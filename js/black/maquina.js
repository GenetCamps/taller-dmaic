/* Caso Black. La espumadora de revólver con sus 8 tambores.
   El revólver va parado: gira como rueda, con el eje acostado. Lo dijo el dueño el 22 de diciembre de 2026.
   Lo que sigue siendo supuesto para poder animar (y así se avisa en pantalla): que se cargue y descargue abajo, los tiempos
   de cada estación y que el cabezal dispare por la cabecera con el molde sostenido. Ninguna cifra del caso vive aquí. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat, pintado } from '../kit/materiales.js';

const PI = Math.PI, N = 8, PASO = PI / 4;
export const EJE = 3.5, RM = 2.75;                 // altura del eje y distancia del eje a la mesa de los moldes
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .3, ...o });
const cajaG = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cilG = (r, h, x, y, z, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z);
const cilZ = (r, h, x, y, z, seg = 24) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(PI / 2).translate(x, y, z);
const giro = g => g.rotateY(PI / 2);               // las piezas se arman a lo largo de x y se acuestan a lo largo del eje

export const ESTACIONES = [
  { id: 'carga', pos: [0], nombre: 'Carga' },
  { id: 'horno', pos: [1], nombre: 'Horno' },
  { id: 'inyeccion', pos: [2], nombre: 'Inyección y cierre' },
  { id: 'curado', pos: [3, 4, 5, 6, 7], nombre: 'Curado con el molde cerrado' },
  { id: 'descarga', pos: [0], nombre: 'Descarga' }
];

/* La rueda: dos aros con sus rayos y el tambor central. Sirve para la espumadora A y para las que se ven a lo lejos */
function aros() {
  const gs = [];
  for (const z of [-1.3, 1.3]) {
    gs.push(new THREE.TorusGeometry(3.12, .075, 8, 64).toNonIndexed().translate(0, 0, z), new THREE.TorusGeometry(1.32, .09, 8, 40).toNonIndexed().translate(0, 0, z));
    for (let i = 0; i < N; i++) gs.push(new THREE.BoxGeometry(.13, 2.6, .1).toNonIndexed().translate(0, 1.8, z).rotateZ((i + .5) * PASO));
  }
  return gs;
}
/* Los dos caballetes en A que cargan el eje */
function caballetes(g, m, mOsc) {
  const largo = Math.hypot(2.7, EJE), inc = Math.atan2(2.7, EJE);
  for (const z of [-1.66, 1.66]) {
    for (const s of [-1, 1]) { const p = P.caja(.2, largo, .16, m, s * 1.35, EJE / 2, z, g); p.rotation.z = s * inc; P.caja(.6, .05, .44, mOsc, s * 2.7, .025, z, g); }
    P.caja(.62, .5, .2, m, 0, EJE - .02, z, g); P.cil(.27, .27, .3, mOsc, 0, EJE, z, g, 24).rotation.x = PI / 2; P.cil(.12, .12, .4, mat.cromo, 0, EJE, z, g, 18).rotation.x = PI / 2;
  }
}
/* Las otras espumadoras: la misma forma y los mismos colores, quietas. Se copian ya armadas y se juntan por material */
export function ruedaLejos(padre, maquina, x, z) {
  const copia = (o, p) => { let c; if (o.isMesh) { if (!o.visible || o.material.transparent || o.material.colorWrite === false) return; c = new THREE.Mesh(o.geometry, o.material); c.receiveShadow = true; } else if (o.isGroup) c = new THREE.Group(); else return; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); p.add(c); o.children.forEach(h => copia(h, c)); return c; };
  const g = P.grupo('ruedaLejos', padre); maquina.g.children.forEach(h => copia(h, g)); P.fusionarEstaticos(g); g.position.set(x, 0, z); return g;
}

export function crearMaquina(mundo, { espera = 8.5, giro: tGiro = 2.2 } = {}) {
  const g = P.grupo('espumadora'), u = g.userData;
  const mNar = pintado('#d9692a', { rugosidad: .5, metal: .3 }), mNarOsc = pintado('#a94f1e', { rugosidad: .55, metal: .3 }), mGris = std('#8f979f', { metalness: .55 }), mOsc = std('#454b53', { metalness: .5 });
  const mMolde = std('#b4bac0', { metalness: .4, roughness: .55 }), mBlock = std('#5f8f93'), mPlat = std('#6fb37f', { metalness: .4 }), mLam = std('#dfe4e8', { metalness: .85, roughness: .28 }), mLiner = std('#f6f7f5', { metalness: 0, roughness: .35 });
  const mGasket = std('#6d737b', { metalness: 0, roughness: .85 }), mHorno = std('#aab2ba', { metalness: .5, roughness: .45 }), mAzul = pintado('#2f5c8f', { rugosidad: .5 }), mLaton = std('#b8953f', { metalness: .7, roughness: .4 });
  const mBrasa = new THREE.MeshStandardMaterial({ color: '#3a1a0a', emissive: '#ff7a1a', emissiveIntensity: 1.5 });
  const mDisparo = new THREE.MeshStandardMaterial({ color: '#2a2f35', emissive: '#ffb02e', emissiveIntensity: 0 });

  /* ── lo fijo: caballetes, motor y barandales ── */
  P.contacto(7.4, 4.6, 0, 0, g, .55); caballetes(g, mNar, mOsc);
  P.caja(.7, .5, .5, mAzul, 1.9, .3, -2.1, g); P.cil(.2, .2, .5, mOsc, 1.9, .72, -2.1, g, 18).rotation.z = PI / 2; P.caja(.12, 2.6, .1, mOsc, .95, 1.95, -2.05, g).rotation.z = .55;   // motor y su transmisión
  for (const s of [-1, 1]) { const b = P.barandal({ largo: 3.2 }); b.position.set(s * 3.55, 0, -.4); b.rotation.y = PI / 2; if (s > 0) g.add(b); }

  /* ── la rueda ── */
  const eje = P.grupo('eje', g); eje.position.y = EJE; const rotor = P.grupo('rotor', eje, { din: true });
  const pon0 = (geo, m, padre) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; padre.add(x); return x; };
  pon0(P.unir(aros()), mNarOsc, rotor);
  pon0(P.unir([cilZ(.95, 2.5, 0, 0, 0, 8).toNonIndexed().rotateZ(PASO / 2), cilZ(.3, 3.2, 0, 0, 0).toNonIndexed()]), mAzul, rotor);

  /* ── un tambor: geometría compartida por los ocho. y = 0 es la mesa; hacia arriba queda el eje ── */
  const W = 2.3, D = 1.32, xFC = -.33, xRC = .27;                      // las dos puertas, una junto a la otra
  const gMarco = giro(P.unir([cajaG(W, .1, .12, 0, -.13, -D / 2 + .06), cajaG(W, .1, .12, 0, -.13, D / 2 - .06), ...[-1.05, -.35, .35, 1.05].map(x => cajaG(.12, .1, D, x, -.13, 0)), ...[-1, 1].flatMap(s => [-1, 1].map(k => cajaG(.2, .3, .16, s * (W / 2 - .1), -.02, k * (D / 2 - .02))))]));
  const gGris = giro(P.unir([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cilG(.045, 1.3, a * (W / 2 - .1), .56, b * (D / 2 - .06)))));
  const gPista = giro(P.unir([-1, 1].map(s => cajaG(W, .04, .05, 0, -.05, s * (D / 2 - .1)))));
  const gMesa = giro(cajaG(2.1, .03, 1.16, 0, -.015, 0));
  const moldeG = (z, w) => [cajaG(1.72, .2, .06, 0, .1, z - w / 2 - .03), cajaG(1.72, .2, .06, 0, .1, z + w / 2 + .03), cajaG(1.72, .1, w, 0, .05, z), cajaG(.06, .2, w + .12, -.89, .1, z), cajaG(.06, .2, w + .12, .89, .1, z)];
  const gMolde = giro(P.unir([...moldeG(xFC, .39), ...moldeG(xRC, .5)]));
  const gBlock = giro(P.unir([xFC - .25, xFC + .26, xRC - .32, xRC + .31].flatMap(z => [-.7, -.35, 0, .35, .7].map(x => cajaG(.08, .27, .05, x, .135, z)))));
  const gTapaMarco = giro(P.unir([...[-.7, 0, .7].map(x => cajaG(.08, .16, D - .04, x, .16, 0)), ...[-.36, 0, .36].map(z => cajaG(W - .1, .14, .07, 0, .15, z)), ...[-1, 1].map(s => cajaG(W, .24, .08, 0, .16, s * (D / 2 - .04))), ...[-1, 1].map(s => cajaG(.24, .3, D, s * (W / 2 - .12), .19, 0))]));
  const gTapa = giro(cajaG(2.14, .04, 1.2, 0, .05, 0));
  const gGancho = giro(P.unir([-1, 1].map(s => cajaG(2.2, .07, .05, 0, .02, s * (D / 2 + .02)))));
  const gPlat = giro(P.unir([cajaG(1.7, .05, .38, 0, 0, xFC), cajaG(1.7, .05, .49, 0, 0, xRC)]));
  const gLam = giro(P.unir([cajaG(1.66, .03, .385, 0, .225, xFC), cajaG(1.66, .03, .49, 0, .225, xRC)]));
  const gLiner = giro(P.unir([cajaG(1.6, .1, .3, 0, .15, xFC), cajaG(1.6, .1, .41, 0, .15, xRC)]));
  const gGas = giro(P.unir([xFC, xRC].flatMap((z, k) => { const w = k ? .46 : .35; return [cajaG(1.64, .02, .025, 0, .205, z - w / 2), cajaG(1.64, .02, .025, 0, .205, z + w / 2), cajaG(.025, .02, w, -.81, .205, z), cajaG(.025, .02, w, .81, .205, z)]; })));

  const tambores = [];
  for (let i = 0; i < N; i++) {
    const t = P.grupo('tambor' + i, rotor, { din: true }), a = -i * PASO;
    t.position.set(-Math.sin(a) * RM, -Math.cos(a) * RM, 0); t.rotation.z = -a;
    pon0(gMarco, mNar, t); pon0(gGris, mGris, t); pon0(gPista, mLaton, t);
    const pallet = P.grupo('pallet', t, { din: true }); pon0(gMesa, mGris, pallet); pon0(gMolde, mMolde, pallet); pon0(gBlock, mBlock, pallet);
    const liner = pon0(gLiner, mLiner, pallet), gas = pon0(gGas, mGasket, pallet), lam = pon0(gLam, mLam, pallet);
    const tapa = P.grupo('tapa', t, { din: true }); pon0(gTapaMarco, mNar, tapa); pon0(gTapa, mOsc, tapa); pon0(gPlat, mPlat, tapa); pon0(gGancho, mGris, tapa);
    const num = P.etiqueta([String(i + 1)], { ancho: .2, padre: t, x: 0, y: -.13, z: W / 2 + .012 });
    tambores.push({ g: t, tapa, pallet, liner, gas, lam, alza: 0, saca: 0, cargado: false, lamina: false, num });
  }
  /* alza: 0 cerrado del todo, .06 sostenido antes de inyectar, .62 abierto. La tapa baja hacia los moldes */
  const Y_TAPA = .27, SOSTIENE = .06, ABRE = .62, SALE = 2.45;

  /* ── horno: un tramo de túnel sobre la primera posición de subida ── */
  const sector = (r0, r1, de, a) => { const s = new THREE.Shape(), f = v => -PI / 2 - v; s.absarc(0, 0, r1, f(de), f(a), true); s.absarc(0, 0, r0, f(a), f(de), false); s.closePath(); return s; };
  const horno = P.grupo('horno', g); horno.position.y = EJE;
  { const de = .44, a = 1.16, tapa = (r0, r1, z, g0, m) => { const x = new THREE.Mesh(new THREE.ExtrudeGeometry(sector(r0, r1, de, a), { depth: g0, bevelEnabled: false, curveSegments: 20 }), m); x.position.z = z; x.castShadow = x.receiveShadow = true; horno.add(x); return x; };
    tapa(3.24, 3.36, -1.52, 3.04, mHorno); tapa(1.72, 3.36, 1.44, .05, mHorno); tapa(1.72, 3.36, -1.52, .05, mHorno);
    const v = new THREE.Mesh(new THREE.ShapeGeometry(sector(2.05, 2.95, de + .1, a - .1), 20), mOsc); v.position.z = 1.496; horno.add(v);
    for (const r of [2.2, 2.42, 2.64, 2.86]) { const l = new THREE.Mesh(new THREE.ShapeGeometry(sector(r - .035, r + .035, de + .15, a - .15), 16), mBrasa); l.position.z = 1.5; horno.add(l); }
    for (const q of [.55, .8, 1.05]) { const b = P.caja(.05, .05, 2.8, mBrasa, -Math.sin(q) * 3.2, -Math.cos(q) * 3.2, 0, horno, { sombra: false }); b.rotation.z = -q; }
    for (const z of [-1.3, 1.3]) P.caja(.12, 1.15, .12, mOsc, -2.2, .575 - EJE, z, horno);
    P.tubo([[-2.9, 1.9 - EJE, -.8], [-3.6, 1.9 - EJE, -.8], [-3.7, 2.8 - EJE, -.8], [-3.7, 8.4 - EJE, -.8]], .17, mHorno, horno, { tramos: 30, lados: 12, tension: .2 }); }

  /* ── pedestal de inyección con sus dos cabezales: entran por la cabecera de cada molde ── */
  const ped = P.grupo('pedestal', g); ped.position.set(-4.15, 0, 1.95);
  P.caja(.9, .1, .9, mOsc, 0, .05, 0, ped); P.caja(.34, 3.7, .34, mAzul, 0, 1.95, 0, ped); P.caja(.5, .5, .5, mAzul, 0, 3.6, 0, ped);
  for (let i = 0; i < 8; i++) P.caja(.36, .03, .03, mat.amarillo, 0, .55 + i * .36, .24, ped, { sombra: false }); for (const x of [-.19, .19]) P.caja(.035, 3.0, .035, mat.amarillo, x, 1.75, .26, ped);   // escalera
  const brazoIny = P.grupo('brazoIny', ped, { din: true }); brazoIny.position.set(0, EJE, 0);
  P.caja(1.5, .13, .13, mGris, .75, 0, 0, brazoIny); P.caja(.12, .86, .12, mGris, 1.5, .03, 0, brazoIny);
  for (const y of [.33, -.27]) { P.cil(.1, .1, .34, mOsc, 1.52, y, -.16, brazoIny, 16).rotation.x = PI / 2; P.cil(.045, .03, .32, mGris, 1.52, y, -.46, brazoIny, 12).rotation.x = PI / 2; P.cil(.112, .112, .05, mDisparo, 1.52, y, -.05, brazoIny, 18, { sombra: false }).rotation.x = PI / 2; }
  for (const [x, c, z] of [[-.75, '#a8322f', -.35], [-.75, '#2f5c8f', .4]]) { const tq = P.tambo({ color: c }); tq.position.set(x, 0, z); ped.add(tq); P.tubo([[x, .9, z], [x * .8, 2.2, z * .8], [-.25, 3.4, z * .4], [.3, 3.75, z * .2], [1.1, 3.62, .02]], .03, mat.hule, ped, { tramos: 26, lados: 6 }); }

  /* ── mesa de elevación y rieles: por aquí sale y entra el pallet de abajo ── */
  const mesaE = P.grupo('mesaElevacion', g);
  for (const s of [-1, 1]) { P.caja(.09, .09, 2.75, mAzul, s * .5, EJE - RM - .1, 2.72, mesaE); for (let i = 0; i < 9; i++) P.cil(.035, .035, .1, mat.cromo, s * .5, EJE - RM - .055, 1.5 + i * .3, mesaE, 10, { sombra: false }).rotation.z = PI / 2; }
  for (const z of [1.5, 2.7, 3.95]) for (const s of [-1, 1]) P.caja(.08, .6, .08, mAzul, s * .5, .3, z, mesaE);
  P.caja(1.0, .06, .08, mAzul, 0, .3, 4.0, mesaE); P.caja(1.1, .07, 2.0, mOsc, 0, .05, 0, mesaE);
  for (const s of [-1, 1]) for (const k of [-1, 1]) { const b = P.caja(.05, .06, 1.5, mGris, k * .42, .28, 0, mesaE); b.rotation.x = s * .28; }

  /* ── mesa de descarga con la puerta acostada: liner arriba y gasket a la vista ── */
  const mesaD = P.grupo('mesaDescarga', g); mesaD.position.set(-2.55, 0, 3.75); mesaD.rotation.y = PI;
  P.caja(2.0, .06, .8, std('#3b4048', { metalness: 0, roughness: .95 }), 0, .86, 0, mesaD);
  for (const [x, z] of [[-.9, -.33], [.9, -.33], [-.9, .33], [.9, .33]]) P.caja(.06, .83, .06, mGris, x, .415, z, mesaD);
  const puerta = P.grupo('puerta', mesaD, { din: true }); puerta.position.y = .89;
  P.caja(1.68, .09, .5, mLam, 0, .045, 0, puerta); P.caja(1.56, .03, .38, mLiner, 0, .1, 0, puerta);
  for (const x of [-.45, 0, .45]) P.caja(.03, .05, .36, mLiner, x, .13, 0, puerta);
  const gasOK = P.grupo('gasOK', puerta, { din: true });
  P.caja(1.64, .022, .03, mGasket, 0, .1, .235, gasOK); P.caja(.03, .022, .5, mGasket, -.825, .1, 0, gasOK); P.caja(.03, .022, .5, mGasket, .825, .1, 0, gasOK);
  const SEG = 16, tramos = [];
  const mGasMal = new THREE.MeshStandardMaterial({ color: '#d8343a', emissive: '#d8343a', emissiveIntensity: .5, roughness: .7 });
  for (let i = 0; i < SEG; i++) { const t = P.caja(1.64 / SEG - .004, .022, .03, mGasket, -.82 + (i + .5) * 1.64 / SEG, .1, -.235, puerta); t.userData.din = true; tramos.push(t); }
  const fuga = P.caja(1, .014, .012, std('#e9c95a', { metalness: 0 }), 0, .092, -.255, puerta); fuga.visible = false; fuga.userData.din = true;
  const anclaDefecto = new THREE.Object3D(); puerta.add(anclaDefecto); anclaDefecto.position.set(-.5, .12, -.25);
  /* fr: fracción del canto con el gasket despegado (0 a 1) */
  u.ponerDefecto = fr => { const n = Math.round(Math.max(0, Math.min(1, fr)) * SEG);
    tramos.forEach((t, i) => { const m = i < n; t.material = m ? mGasMal : mGasket; t.position.z = m ? -.235 - .018 * (1 + .4 * Math.sin(i * 1.9)) : -.235; t.rotation.y = m ? .05 * Math.sin(i * 2.3) : 0; });
    fuga.visible = n > 0; if (n) { const l = n * 1.64 / SEG; fuga.scale.x = l; fuga.position.x = -.82 + l / 2; } anclaDefecto.position.x = -.82 + Math.max(1, n) * 1.64 / SEG / 2; };

  /* ── ciclo ── */
  const E = { paso: 0, fase: 'espera', t: 0, corre: true, espera, giro: tGiro };
  const oyentes = new Set();
  const estacionDe = p => ESTACIONES.find(e => e.pos.includes(p));
  const posDe = i => ((E.paso - i) % N + N) % N;
  /* qué debe estar haciendo un tambor según dónde está y cuánto lleva ahí */
  function meta(tb, p, tau, quieta) {
    if (p === 0 && quieta) {
      tb.a = tau > .03 && tau < .9 ? ABRE : tau >= .9 ? SOSTIENE : 0; tb.s = tau > .13 && tau < .74 ? SALE : 0;
      if (tau < .36) tb.cargado = tb.lamina = true; else if (tau < .46) tb.cargado = tb.lamina = false; else { tb.cargado = true; tb.lamina = tau > .6; }
    } else { tb.cargado = tb.lamina = true; tb.s = 0; tb.a = p === 0 || p === 1 || (p === 2 && !(quieta && tau > .6) && !tb.inyectado) ? SOSTIENE : 0; if (p === 2 && quieta && tau > .6) tb.inyectado = true; if (p !== 2) tb.inyectado = false; }
  }
  tambores.forEach((tb, i) => { meta(tb, posDe(i), 0, true); tb.alza = tb.a; tb.saca = tb.s; });
  const llega = (v, m, d) => v + Math.max(-d, Math.min(d, m - v));
  u.actualizar = dt => {
    if (E.corre) { E.t += dt;
      if (E.fase === 'espera' && E.t >= E.espera) { E.fase = 'giro'; E.t = 0; oyentes.forEach(f => f('giro', E)); }
      else if (E.fase === 'giro' && E.t >= E.giro) { E.fase = 'espera'; E.t = 0; E.paso++; oyentes.forEach(f => f('llega', E)); } }
    const q = E.fase === 'giro' ? Math.min(1, E.t / E.giro) : 0, s = q * q * (3 - 2 * q), quieta = E.fase === 'espera', tau = quieta ? Math.min(1, E.t / E.espera) : 0;
    rotor.rotation.z = -(E.paso + s) * PASO;
    tambores.forEach((tb, i) => { if (quieta) meta(tb, posDe(i), tau, true);
      tb.alza = llega(tb.alza, tb.a, dt * .9); tb.saca = llega(tb.saca, tb.s, dt * 2.6); tb.tapa.position.y = Y_TAPA + tb.alza; tb.pallet.position.z = tb.saca;
      tb.liner.visible = tb.gas.visible = tb.cargado; tb.lam.visible = tb.lamina; });
    const dentro = quieta && tau > .1 && tau < .62; brazoIny.position.z = llega(brazoIny.position.z, dentro ? -.42 : 0, dt * .5);
    mDisparo.emissiveIntensity = quieta && tau > .24 && tau < .56 ? 1.6 + Math.sin(E.t * 16) * .5 : 0;
  };

  /* ── anclas de estación para rótulos y cámara ── */
  const ancla = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); return o; }, en = (p, r, z = 1.3) => ancla(-Math.sin(p * PASO) * r, EJE - Math.cos(p * PASO) * r, z);
  const anclas = { carga: ancla(.35, 1.25, 2.9), horno: en(1, 2.9, 1.5), inyeccion: ancla(-2.6, EJE + .3, 1.7), curado: en(5, 2.7), descarga: ancla(-2.5, 1.2, 3.75), mesaDescarga: anclaDefecto, centro: ancla(0, EJE, 1.9) };

  return { g, rotor, tambores, anclas, estaciones: ESTACIONES, estacionDe, posDe, estadoCiclo: E, puerta,
    correr(on) { E.corre = on; }, alCiclo(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
    ponerDefecto: u.ponerDefecto };
}
