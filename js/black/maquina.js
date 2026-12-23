/* Caso Black. La espumadora de revólver con sus 8 tambores.
   Lo que es supuesto para poder animar (y así se avisa en pantalla): el revólver como carrusel de eje vertical,
   los tiempos de cada estación y que el molde cierre después del disparo. Ninguna cifra del caso vive aquí. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat, pintado } from '../kit/materiales.js';

const PI = Math.PI, N = 8, PASO = PI / 4;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .3, ...o });
const cajaG = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cilG = (r, h, x, y, z, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z);

export const ESTACIONES = [
  { id: 'carga', pos: [0], nombre: 'Carga' },
  { id: 'horno', pos: [1, 2], nombre: 'Horno' },
  { id: 'inyeccion', pos: [3], nombre: 'Inyección y cierre' },
  { id: 'curado', pos: [4, 5, 6], nombre: 'Curado con el molde cerrado' },
  { id: 'descarga', pos: [7], nombre: 'Descarga' }
];

export function crearMaquina(mundo, { radio = 3.55, espera = 4.6, giro = 1.9 } = {}) {
  const g = P.grupo('espumadora'), u = g.userData;
  const mNar = pintado('#d9692a', { rugosidad: .5, metal: .3 }), mNarOsc = pintado('#a94f1e', { rugosidad: .55, metal: .3 }), mGris = std('#8f979f', { metalness: .55 }), mOsc = std('#454b53', { metalness: .5 });
  const mMolde = std('#b4bac0', { metalness: .4, roughness: .55 }), mBlock = std('#5f8f93'), mPlat = std('#6fb37f', { metalness: .4 }), mLam = std('#dfe4e8', { metalness: .85, roughness: .28 }), mLiner = std('#f6f7f5', { metalness: 0, roughness: .35 });
  const mGasket = std('#6d737b', { metalness: 0, roughness: .85 }), mEspuma = std('#f0dfa2', { metalness: 0, roughness: .95 }), mHorno = std('#9aa3ac', { metalness: .5, roughness: .5 });
  const mBrasa = new THREE.MeshStandardMaterial({ color: '#3a1a0a', emissive: '#ff7a1a', emissiveIntensity: 1.6 });

  /* ── base fija y columna ── */
  P.contacto(11, 11, 0, 0, g, .5);
  P.cil(4.75, 4.85, .1, mOsc, 0, .05, 0, g, 48);
  P.cil(.75, .95, .5, mNarOsc, 0, .35, 0, g, 24);
  const rotor = P.grupo('rotor', g, { din: true });
  { const gs = [cilG(4.55, .08, 0, .16, 0, 48)], gc = [cilG(.62, 2.5, 0, 1.45, 0, 24), cilG(.95, .12, 0, 2.72, 0, 24)];
    for (let i = 0; i < N; i++) { const a = i * PASO; gs.push(cajaG(.22, .16, radio - .9, 0, .3, (radio - .9) / 2 + .6).rotateY(a)); gs.push(cajaG(.1, .08, radio - .6, 0, 2.6, (radio - .6) / 2 + .5).rotateY(a)); }
    const m = new THREE.Mesh(P.unir(gs), std('#565d66', { metalness: .5 })); m.castShadow = m.receiveShadow = true; rotor.add(m);
    const c = new THREE.Mesh(P.unir(gc), pintado('#2f5c8f', { rugosidad: .5 })); c.castShadow = c.receiveShadow = true; rotor.add(c); }

  /* ── un tambor: geometría compartida por los ocho ── */
  const W = 2.3, D = 1.42, Y0 = .62;                // largo tangencial, fondo radial, altura de la mesa
  const xFC = -.33, xRC = .27;                      // las dos puertas, una junto a la otra (en el fondo radial)
  const gMarco = P.unir([cajaG(W, .2, D, 0, Y0 - .16, 0), cajaG(.14, Y0 - .26, .14, -W / 2 + .1, (Y0 - .26) / 2 + .2, -D / 2 + .1), cajaG(.14, Y0 - .26, .14, W / 2 - .1, (Y0 - .26) / 2 + .2, -D / 2 + .1), cajaG(.14, Y0 - .26, .14, -W / 2 + .1, (Y0 - .26) / 2 + .2, D / 2 - .1), cajaG(.14, Y0 - .26, .14, W / 2 - .1, (Y0 - .26) / 2 + .2, D / 2 - .1)]);
  const gGris = P.unir([cajaG(2.14, .03, 1.24, 0, Y0 - .03, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cilG(.045, 1.15, a * (W / 2 - .09), Y0 + .5, b * (D / 2 - .09)))]);
  const moldeG = (x, w) => [cajaG(1.72, .2, .07, 0, Y0 + .1, x - w / 2 - .035), cajaG(1.72, .2, .07, 0, Y0 + .1, x + w / 2 + .035), cajaG(1.72, .1, w, 0, Y0 + .05, x), cajaG(.06, .2, w + .14, -.89, Y0 + .1, x), cajaG(.06, .2, w + .14, .89, Y0 + .1, x)];
  const gMolde = P.unir([...moldeG(xFC, .39), ...moldeG(xRC, .5)]);
  const gBlock = P.unir([xFC - .27, xFC + .27, xRC - .325, xRC + .325].flatMap(z => [-.7, -.35, 0, .35, .7].map(x => cajaG(.08, .3, .06, x, Y0 + .15, z))));
  const gTapaMarco = P.unir([cajaG(W, .16, D, 0, .12, 0), ...[-.7, 0, .7].map(x => cajaG(.08, .12, D - .1, x, .26, 0)), ...[-.4, .4].map(z => cajaG(W - .1, .12, .08, 0, .26, z))]);
  const gTapa = cajaG(2.14, .03, 1.24, 0, .02, 0);
  const gPlat = P.unir([cajaG(1.7, .05, .38, 0, -.03, xFC), cajaG(1.7, .05, .5, 0, -.03, xRC)]);
  const gLam = P.unir([cajaG(1.66, .03, .385, 0, Y0 + .225, xFC), cajaG(1.66, .03, .495, 0, Y0 + .225, xRC)]);
  const gLiner = P.unir([cajaG(1.6, .1, .3, 0, Y0 + .15, xFC), cajaG(1.6, .1, .41, 0, Y0 + .15, xRC)]);
  const gGas = P.unir([xFC, xRC].flatMap((x, k) => { const w = k ? .46 : .35; return [cajaG(1.64, .02, .025, 0, Y0 + .205, x - w / 2), cajaG(1.64, .02, .025, 0, Y0 + .205, x + w / 2), cajaG(.025, .02, w, -.81, Y0 + .205, x), cajaG(.025, .02, w, .81, Y0 + .205, x)]; }));

  const tambores = [];
  for (let i = 0; i < N; i++) {
    const t = P.grupo('tambor' + i, rotor, { din: true }), a = i * PASO;
    t.position.set(Math.sin(a) * radio, .2, Math.cos(a) * radio); t.rotation.y = a;
    const pon = (geo, m, padre = t) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; padre.add(x); return x; };
    pon(gMarco, mNar); pon(gGris, mGris); pon(gMolde, mMolde); pon(gBlock, mBlock);
    const tapa = P.grupo('tapa', t, { din: true }); pon(gTapaMarco, mNar, tapa); pon(gTapa, mOsc, tapa); pon(gPlat, mPlat, tapa);
    const liner = pon(gLiner, mLiner), gas = pon(gGas, mGasket), lam = pon(gLam, mLam);
    const num = P.etiqueta([String(i + 1)], { ancho: .26, padre: t, x: 0, y: Y0 - .16, z: D / 2 + .012 });
    tambores.push({ g: t, tapa, liner, gas, lam, abre: 1, cargado: false, lamina: false, espumado: false, num });
  }
  const Y_ABIERTO = Y0 + .95, Y_CERRADO = Y0 + .3;

  /* ── horno: túnel sobre dos posiciones ── */
  const horno = P.grupo('horno', g);
  for (const p of [1, 2]) { const a = -p * PASO, h = P.grupo('h', horno); h.position.set(Math.sin(a) * radio, 0, Math.cos(a) * radio); h.rotation.y = a;
    P.caja(3.0, .08, 2.0, mHorno, 0, 2.55, .1, h); P.caja(3.0, 2.3, .08, mHorno, 0, 1.4, 1.08, h); P.caja(3.0, .5, .06, mHorno, 0, 2.3, -.86, h);
    P.caja(2.6, .05, .05, mBrasa, 0, 2.47, .4, h, { sombra: false }); P.caja(2.6, .05, .05, mBrasa, 0, 2.47, -.3, h, { sombra: false });
    P.caja(1.2, .5, .02, pintado('#2d3238'), 0, 1.5, 1.125, h); }
  { const a = -1.5 * PASO, d = P.grupo('ducto', horno); d.position.set(Math.sin(a) * (radio + 1.5), 0, Math.cos(a) * (radio + 1.5)); d.rotation.y = a; P.caja(.9, 2.2, .7, mHorno, 0, 1.1, 0, d); P.cil(.22, .22, 2.4, mGris, 0, 3.4, 0, d, 14); }

  /* ── pedestal de inyección con sus dos cabezales ── */
  const ped = P.grupo('pedestal', g); { const a = -3 * PASO; ped.position.set(Math.sin(a) * (radio + 1.75), 0, Math.cos(a) * (radio + 1.75)); ped.rotation.y = a + PI; }
  P.caja(.7, .12, .7, mOsc, 0, .06, 0, ped); P.caja(.34, 1.8, .34, pintado('#2f5c8f'), 0, 1.0, 0, ped); P.caja(.5, .3, .5, pintado('#2f5c8f'), 0, 1.95, 0, ped);
  const brazoIny = P.grupo('brazoIny', ped, { din: true }); brazoIny.position.set(0, 1.75, 0);
  for (const x of [-.3, .3]) { P.caja(.09, .09, 1.1, mGris, x, 0, .55, brazoIny); P.cil(.07, .05, .26, mOsc, x, -.16, 1.08, brazoIny, 12); P.cil(.025, .012, .1, mGris, x, -.34, 1.08, brazoIny, 10); }
  const chorro = [-.3, .3].map(x => { const c = P.cil(.012, .02, .5, mEspuma, x, -.62, 1.08, brazoIny, 8, { sombra: false }); c.visible = false; return c; });
  for (const [x, c] of [[-.55, '#1f4e8c'], [.55, '#8c5a1f']]) { const tq = P.tambo({ color: c }); tq.position.set(x, 0, -1.1); ped.add(tq); P.tubo([[x, .9, -1.1], [x * .7, 1.9, -.7], [x * .5, 2.2, -.1], [x * .55, 1.9, .3]], .025, mat.hule, ped, { tramos: 18, lados: 6 }); }

  /* ── mesa de descarga con la puerta acostada: liner arriba y gasket a la vista ── */
  const mesaD = P.grupo('mesaDescarga', g); { const a = -7 * PASO; mesaD.position.set(Math.sin(a) * (radio + 2.6), 0, Math.cos(a) * (radio + 2.6)); mesaD.rotation.y = a + PI / 2; }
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

  /* ── mesa de carga: liners con su gasket y láminas en espera ── */
  const mesaC = P.grupo('mesaCarga', g); mesaC.position.set(2.6, 0, radio + 2.3); mesaC.rotation.y = -.5;
  P.caja(1.9, .05, .7, mGris, 0, .8, 0, mesaC); for (const [x, z] of [[-.85, -.28], [.85, -.28], [-.85, .28], [.85, .28]]) P.caja(.05, .78, .05, mGris, x, .39, z, mesaC);
  for (let i = 0; i < 3; i++) { P.caja(1.6, .07, .42, mLiner, 0, .86 + i * .085, 0, mesaC); P.caja(1.64, .014, .46, mGasket, 0, .9 + i * .085, 0, mesaC); }
  const rackL = P.grupo('laminas', g); rackL.position.set(-2.7, 0, radio + 2.3); rackL.rotation.y = .5;
  P.caja(1.9, .08, .6, mOsc, 0, .2, 0, rackL); for (let i = 0; i < 5; i++) { const l = P.caja(1.68, .5, .03, mLam, 0, .5, -.2 + i * .1, rackL); l.rotation.x = .12; }

  /* ── ciclo ── */
  const E = { paso: 0, fase: 'espera', t: 0, corre: true, espera, giro };
  const oyentes = new Set();
  const estacionDe = p => ESTACIONES.find(e => e.pos.includes(p));
  const posDe = i => ((E.paso - i) % N + N) % N;
  function estado(tb, p, tau, quieto) {
    if (p === 0) { tb.abre = 1; tb.espumado = false; tb.cargado = quieto && tau > .3; tb.lamina = quieto && tau > .65; }
    else if (p === 1 || p === 2) { tb.abre = 1; tb.cargado = tb.lamina = true; tb.espumado = false; }
    else if (p === 3) { tb.cargado = tb.lamina = true; tb.abre = quieto && tau > .72 ? 0 : (quieto ? 1 : tb.abre); if (quieto && tau > .5) tb.espumado = true; if (!quieto) tb.abre = tb.espumado ? 0 : 1; }
    else if (p < 7) { tb.abre = 0; tb.cargado = tb.lamina = tb.espumado = true; }
    else { tb.abre = quieto && tau > .12 ? 1 : (quieto ? 0 : tb.abre); const fuera = quieto && tau > .6; tb.cargado = tb.lamina = !fuera; if (!quieto && tb.abre === 1) tb.cargado = tb.lamina = false; }
  }
  /* arranque: cada tambor ya en el estado de su posición */
  function sembrar() { tambores.forEach((tb, i) => { const p = posDe(i); tb.cargado = tb.lamina = p >= 1 && p <= 7; tb.espumado = p >= 4; tb.abre = (p >= 4 && p <= 7) ? 0 : 1; if (p === 0) tb.cargado = tb.lamina = false; tb.tapa.position.y = tb.abre ? Y_ABIERTO : Y_CERRADO; }); }
  sembrar();
  u.actualizar = dt => {
    if (E.corre) { E.t += dt;
      if (E.fase === 'espera' && E.t >= E.espera) { E.fase = 'giro'; E.t = 0; oyentes.forEach(f => f('giro', E)); }
      else if (E.fase === 'giro' && E.t >= E.giro) { E.fase = 'espera'; E.t = 0; E.paso++; oyentes.forEach(f => f('llega', E)); } }
    const q = E.fase === 'giro' ? Math.min(1, E.t / E.giro) : 0, s = q * q * (3 - 2 * q), tau = E.fase === 'espera' ? Math.min(1, E.t / E.espera) : 0;
    rotor.rotation.y = -(E.paso + s) * PASO;
    tambores.forEach((tb, i) => { const p = posDe(i); estado(tb, p, tau, E.fase === 'espera');
      const y = tb.abre ? Y_ABIERTO : Y_CERRADO; tb.tapa.position.y += Math.max(-dt * .9, Math.min(dt * .9, y - tb.tapa.position.y));
      tb.liner.visible = tb.gas.visible = tb.cargado; tb.lam.visible = tb.lamina; });
    const iny = E.fase === 'espera' && tau > .2 && tau < .62;
    brazoIny.position.z += Math.max(-dt * .9, Math.min(dt * .9, (E.fase === 'espera' && tau > .08 && tau < .7 ? .42 : 0) - brazoIny.position.z));
    chorro.forEach(c => { c.visible = iny && brazoIny.position.z > .38; });
  };

  /* ── anclas de estación para rótulos y cámara ── */
  const ancla = (p, r, y) => { const o = new THREE.Object3D(), a = -p * PASO; o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); g.add(o); return o; };
  const anclas = { carga: ancla(0, radio, 2.0), horno: ancla(1.5, radio + .6, 3.0), inyeccion: ancla(3, radio, 2.3), curado: ancla(5, radio, 2.2), descarga: ancla(7, radio, 2.0), mesaDescarga: anclaDefecto, centro: ancla(0, 0, 3.1) };

  return { g, rotor, tambores, anclas, estaciones: ESTACIONES, estacionDe, posDe, estadoCiclo: E, puerta,
    correr(on) { E.corre = on; }, alCiclo(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
    ponerDefecto: u.ponerDefecto,
    /* posición en el mundo de una estación, para volar la cámara */
    lugar(p, r = radio, y = 1.2) { const a = -p * PASO; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r).add(g.position); } };
}
