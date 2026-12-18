/* Prototipo 3D · Gemba L2 · Estación 50 (caso DP-220).
   Escena Three.js r187 sin build: nave, línea L2 (30 → 40 → 50 → 70), personajes Kenney animados,
   hallazgos G01–G11 como hotspots, cambio de turno animado y una mini cinemática con decisión.
   Datos: window.DM_CASO (datos/caso.js) y window.DM_HALLAZGOS (datos/hallazgos.js). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './texturas.js';
import { Post } from './post.js';

const CASO = window.DM_CASO || { personajes: {} };
const HALL = window.DM_HALLAZGOS || {};
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FAC = /[?&]fac=1/.test(location.search);
const $ = s => document.querySelector(s);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const suave = t => t * t * (3 - 2 * t);
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
THREE.Cache.enabled = true;

/* ───────────────────────── Render, escena, cámara ───────────────────────── */
const lienzo = $('#p3d-lienzo');
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; // en r187 PCFShadowMap ya es el filtro suave (disco de Vogel)
renderer.localClippingEnabled = true;
const PR_MAX = Math.min(window.devicePixelRatio || 1, 1.75);
const GPU = (() => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { return ''; } })();
const INTEGRADA = /Intel|UHD|Iris|Mali|Adreno|Apple GPU|PowerVR/i.test(GPU) || /Mobi|Android/i.test(navigator.userAgent);
const PRESUPUESTO = INTEGRADA ? 1.25e6 : 2.6e6; // píxeles internos por cuadro
const prPara = () => clamp(Math.min(PR_MAX, Math.sqrt(PRESUPUESTO / (innerWidth * innerHeight))), .7, PR_MAX);
let PR = prPara(), prManual = false;
const post = new Post(renderer, { msaa: 4 });

const scene = new THREE.Scene();
const FOG = new THREE.Color(0x343b45);
scene.background = FOG.clone();
scene.fog = new THREE.Fog(FOG.clone(), 24, 80);
const camera = new THREE.PerspectiveCamera(42, 1, 0.08, 120);
camera.position.set(3.6, 2.3, 4.4);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.38;

const controls = new OrbitControls(camera, lienzo);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 1.2; controls.maxDistance = 17;
controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.48;
controls.screenSpacePanning = false; controls.panSpeed = 0.7; controls.rotateSpeed = 0.55;
controls.target.set(-0.6, 1.0, -1.2);
controls.enabled = false;
const LIM = new THREE.Box3(V(-14, 0.4, -6), V(11.5, 2.6, 7));

/* ───────────────────────── Materiales base ───────────────────────── */
const mat = {
  acero: new THREE.MeshStandardMaterial({ color: 0x55606c, roughness: .45, metalness: .75 }),
  aceroOsc: new THREE.MeshStandardMaterial({ color: 0x2b3139, roughness: .5, metalness: .6 }),
  aceroAzul: new THREE.MeshStandardMaterial({ color: 0x3d5875, roughness: .5, metalness: .55 }),
  inox: new THREE.MeshStandardMaterial({ color: 0xb9c0c7, roughness: .28, metalness: .9 }),
  amarillo: new THREE.MeshStandardMaterial({ color: 0xf3c318, roughness: .5, metalness: .1 }),
  naranja: new THREE.MeshStandardMaterial({ color: 0xe06a1f, roughness: .55, metalness: .3 }),
  rojo: new THREE.MeshStandardMaterial({ color: 0xc8282e, roughness: .5, metalness: .1 }),
  hule: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: .82 }),
  gris: new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: .8 }),
  sustrato: new THREE.MeshStandardMaterial({ color: 0x74787e, roughness: .95 }),
  adhesivo: new THREE.MeshPhysicalMaterial({ color: 0xc9a24a, roughness: .12, metalness: 0, transparent: true, opacity: .62, clearcoat: 1, clearcoatRoughness: .05 }),
  techo: new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: .9 }),
  madera: new THREE.MeshStandardMaterial({ color: 0x9c7a4f, roughness: .85 }),
  papel: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }),
  lampara: new THREE.MeshStandardMaterial({ color: 0x31363d, roughness: .4, metalness: .7 }),
  luz: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(9), toneMapped: false, fog: false }),
  ventana: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xcfe2ff).multiplyScalar(2.2), toneMapped: false })
};
const texVinil = TX.vinil();
mat.vinil = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, map: texVinil, roughness: .48, metalness: .05 });
const planoCorte = new THREE.Plane(V(-1, 0, 0), 0);
mat.vinilMesa = mat.vinil.clone(); mat.vinilMesa.clippingPlanes = [planoCorte];

/* ───────────────────────── Utilidades de construcción ───────────────────────── */
function M(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
  return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
}
function instancias(geo, material, mats, { sombra = false, recibe = true } = {}) {
  const m = new THREE.InstancedMesh(geo, material, mats.length);
  mats.forEach((x, i) => m.setMatrixAt(i, x));
  m.castShadow = sombra; m.receiveShadow = recibe; m.computeBoundingSphere();
  scene.add(m); return m;
}
function caja(w, h, d, material, x, y, z, padre = scene, { sombra = true, recibe = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = recibe; padre.add(m); return m;
}
function cil(rt, rb, h, material, x, y, z, padre = scene, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; padre.add(m); return m;
}
function plano(w, h, material, x, y, z, ry = 0, padre = scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; padre.add(m); return m;
}
const matTex = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: .85, ...o });
/* Sombra de contacto (oclusión falsa) bajo objetos y personas: barata y muy efectiva */
const texHalo = TX.halo();
const matContacto = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: texHalo, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const geoContacto = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function contacto(w, d, x, z, padre = scene, op = .55) {
  const m = new THREE.Mesh(geoContacto, op === .55 ? matContacto : Object.assign(matContacto.clone(), { opacity: op }));
  m.scale.set(w, 1, d); m.position.set(x, .007, z); m.renderOrder = 1; padre.add(m); return m;
}

/* ───────────────────────── Nave ───────────────────────── */
function construirNave() {
  const c = TX.concreto();
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 42), new THREE.MeshStandardMaterial({ map: c.map, roughnessMap: c.rough, roughness: 1, metalness: 0, envMapIntensity: .8 }));
  piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0, 0); piso.receiveShadow = true; piso.name = 'piso';
  scene.add(piso);

  // Muros perimetrales de lámina y ventanales altos
  const lam = TX.lamina();
  const mLam = matTex(lam, { roughness: .6, metalness: .35 });
  const fondo = plano(60, 11, mLam, 0, 5.5, -17);
  const izq = plano(34, 11, mLam.clone(), -30, 5.5, 0, Math.PI / 2); izq.material.map = lam.clone(); izq.material.map.repeat.set(17, 1); izq.material.map.needsUpdate = true;
  const der = plano(34, 11, izq.material, 30, 5.5, 0, -Math.PI / 2);
  plano(60, 11, mLam, 0, 5.5, 21, Math.PI);
  // zoclo de concreto
  caja(60, 1.1, .3, mat.gris, 0, .55, -16.9, scene, { sombra: false });
  // ventanales (emisivos: dan bloom y sensación de luz de día)
  const vents = [];
  for (let i = 0; i < 12; i++) vents.push(M(-27.5 + i * 5, 8.6, -16.93));
  scene.userData.ventanas = instancias(new THREE.PlaneGeometry(4.2, 1.5), mat.ventana, vents);
  const marcos = []; for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) marcos.push(M(-29.6 + i * 5 + k * 1.4, 8.6, -16.9, 0, 1));
  instancias(new THREE.BoxGeometry(.08, 1.5, .06), mat.aceroOsc, marcos);

  // Techo y armaduras
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(60, 42), mat.techo);
  techo.rotation.x = Math.PI / 2; techo.position.y = 11.2; scene.add(techo);
  const armX = [-24, -16, -8, 0, 8, 16, 24];
  const gArm = (() => {
    const gs = [];
    const add = (g, m) => { g.applyMatrix4(m); gs.push(g); };
    add(new THREE.BoxGeometry(.18, .18, 40), M(0, 9.6, 0)); add(new THREE.BoxGeometry(.14, .14, 40), M(0, 10.8, 0));
    for (let z = -19; z < 19; z += 1.6) {
      add(new THREE.BoxGeometry(.06, 1.35, .06), M(0, 10.2, z, 0, 1, 1, 1, .9));
      add(new THREE.BoxGeometry(.06, 1.2, .06), M(0, 10.2, z + .8, 0, 1));
    }
    return mergeGeometries(gs);
  })();
  instancias(gArm, mat.aceroOsc, armX.map(x => M(x + 4, 0, 0)));
  const largueros = []; for (let z = -16; z <= 20; z += 4) largueros.push(M(0, 10.85, z));
  instancias(new THREE.BoxGeometry(60, .12, .1), mat.aceroOsc, largueros);

  // Columnas I con protector amarillo/negro
  const gCol = mergeGeometries([
    new THREE.BoxGeometry(.36, 11, .04).translate(0, 5.5, .17), new THREE.BoxGeometry(.36, 11, .04).translate(0, 5.5, -.17),
    new THREE.BoxGeometry(.04, 11, .34).translate(0, 5.5, 0)]);
  const cols = []; for (const x of [-20, -12, -4, 4, 12, 20]) for (const z of [-6.5, 6]) cols.push(M(x, 0, z));
  instancias(gCol, mat.aceroAzul, cols, { sombra: true });
  const tf = TX.franjas(); tf.repeat.set(2, 2);
  instancias(new THREE.BoxGeometry(.5, 1.3, .5), new THREE.MeshStandardMaterial({ map: tf, roughness: .6 }), cols.map(m => m.clone().multiply(M(0, .65, 0))), { sombra: true });

  // Lámparas tipo campana (high-bay)
  scene.userData.lamparas = [];
  const lampPos = [];
  for (const x of [-12.6, -8.1, -3.6, .9, 5.4, 9.9]) for (const z of [-.9, 5.2, -9.5]) lampPos.push(V(x, 7.6, z));
  const gCampana = new THREE.CylinderGeometry(.22, .5, .42, 24, 1, true).translate(0, .21, 0);
  const mCampana = mat.lampara.clone(); mCampana.side = THREE.DoubleSide;
  instancias(gCampana, mCampana, lampPos.map(p => M(p.x, p.y, p.z)));
  instancias(new THREE.CylinderGeometry(.015, .015, 3.2, 6), mat.aceroOsc, lampPos.map(p => M(p.x, p.y + 2.0, p.z)));
  instancias(new THREE.CircleGeometry(.46, 24).rotateX(Math.PI / 2), mat.luz, lampPos.map(p => M(p.x, p.y + .02, p.z)));
  scene.userData.lampPos = lampPos;

  // Ductos y tubería en el techo (dan escala)
  for (const z of [-4.2, 11.5]) { const d = cil(.38, .38, 58, mat.inox, 0, 9.4, z); d.rotation.z = Math.PI / 2; d.castShadow = false; }
  const t1 = cil(.06, .06, 58, mat.amarillo, 0, 8.6, -3.6); t1.rotation.z = Math.PI / 2; t1.castShadow = false;
  const t2 = cil(.05, .05, 58, mat.rojo, 0, 8.4, -3.4); t2.rotation.z = Math.PI / 2; t2.castShadow = false;
}

/* Líneas de seguridad en el piso */
function construirPiso() {
  const mLin = new THREE.MeshStandardMaterial({ color: 0xf0c020, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2 });
  const mBlanca = new THREE.MeshStandardMaterial({ color: 0xe8ebee, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 });
  const segs = [];
  const linea = (x0, z0, x1, z1, w = .1) => { const L = Math.hypot(x1 - x0, z1 - z0); segs.push(M((x0 + x1) / 2, .004, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), 1).multiply(new THREE.Matrix4().makeScale(L, 1, w))); };
  // pasillo peatonal
  linea(-26, .95, 26, .95); linea(-26, 3.75, 26, 3.75);
  // zonas de estación (rectángulos)
  const rect = (x0, z0, x1, z1) => { linea(x0, z0, x1, z0, .06); linea(x0, z1, x1, z1, .06); linea(x0, z0, x0, z1, .06); linea(x1, z0, x1, z1, .06); };
  rect(-9.6, -2.5, -6.6, .8); rect(-3.4, -2.4, -1.3, -.4); rect(-1.1, -2.4, 2.4, .8); rect(8.6, -2.3, 10.9, .8); rect(-13.6, -3.9, -10.2, -.3);
  const gSeg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  instancias(gSeg, mLin, segs);
  // flechas/pasos peatonales blancos
  const ped = []; for (let x = -24; x < 24; x += 2.2) ped.push(M(x, .004, 2.35, 0, 1).multiply(new THREE.Matrix4().makeScale(.9, 1, .12)));
  instancias(gSeg, mBlanca, ped);
  // zona achurada de reposo (40)
  const tz = TX.franjas('#F3C318', '#2a2e35', 10); tz.wrapS = tz.wrapT = THREE.RepeatWrapping; tz.repeat.set(2, 1);
  const ach = new THREE.Mesh(new THREE.PlaneGeometry(2.0, .35).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tz, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
  ach.position.set(-2.35, .005, -.6); ach.receiveShadow = true; scene.add(ach);
  const r40 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: TX.rotuloPiso('40'), transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -3 }));
  r40.position.set(-1.9, .006, -2.05); r40.receiveShadow = true; scene.add(r40);
}

/* ───────────────────────── Geometría de la pieza: panel de puerta DP-220 ───────────────────────── */
const GEO = {};
function geosPanel() {
  const s = new THREE.Shape();
  s.moveTo(-.47, -.29); s.lineTo(.47, -.29); s.lineTo(.47, .10); s.quadraticCurveTo(.46, .29, .28, .29);
  s.lineTo(-.22, .29); s.quadraticCurveTo(-.40, .26, -.47, .06); s.closePath();
  GEO.panel = new THREE.ExtrudeGeometry(s, { depth: .026, bevelEnabled: true, bevelThickness: .006, bevelSize: .008, bevelSegments: 2, curveSegments: 8 });
  GEO.capa = new THREE.ShapeGeometry(s, 8).translate(0, 0, .034);
  GEO.capa.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 1.6; });
  GEO.descansa = new THREE.BoxGeometry(.44, .07, .06, 2, 1, 1).translate(.05, -.05, .055);
  GEO.manija = new THREE.BoxGeometry(.16, .045, .02).translate(.30, -.17, .04);
  const ni = g => { const x = g.index ? g.toNonIndexed() : g.clone(); x.clearGroups(); return x; };
  GEO.cuerpo = mergeGeometries([ni(GEO.panel), ni(GEO.descansa)]);
  GEO.piel = mergeGeometries([ni(GEO.capa), ni(GEO.descansa.clone().scale(1.02, 1.08, 1.1).translate(.001, -.004, .003))]);
}
/* laminado: 0 = sustrato con adhesivo (aún sin vinil), 1 = laminado */
function crearPanel(laminado, vinilMat = mat.vinil) {
  const g = new THREE.Group(); g.userData.din = true;
  const base = new THREE.Mesh(GEO.cuerpo, mat.sustrato); base.castShadow = true; base.receiveShadow = true; g.add(base);
  const adh = new THREE.Mesh(GEO.capa, mat.adhesivo); g.add(adh);
  const vin = new THREE.Mesh(GEO.piel, vinilMat); vin.position.z = .002; vin.receiveShadow = true; g.add(vin);
  const man = new THREE.Mesh(GEO.manija, mat.aceroOsc); g.add(man);
  Object.assign(g.userData, { vin, adh });
  setLaminado(g, laminado, vinilMat);
  return g;
}
function setLaminado(g, on, vm = mat.vinil) {
  g.userData.vin.visible = on; g.userData.vin.material = vm; g.userData.adh.visible = !on;
}

/* ───────────────────────── Línea L2 ───────────────────────── */
const L2 = {};
const P = {
  mesa: V(.3, 0, -.75), rosa: V(.3, 0, -1.62), carro: V(-2.3, 0, -1.35), rosaCarro: V(-1.42, 0, -1.55),
  bandaX0: 1.25, bandaX1: 8.7, bandaZ: -.75, alto: .8
};
function construirLinea() {
  // ── Mesa de laminado (50)
  const mesa = new THREE.Group(); mesa.position.copy(P.mesa); scene.add(mesa);
  contacto(2.6, 1.7, -.15, 0, mesa, .5);
  caja(1.7, .05, 1.0, new THREE.MeshStandardMaterial({ color: 0x6f7780, roughness: .55, metalness: .4 }), 0, P.alto - .025, 0, mesa);
  caja(1.66, .02, .96, new THREE.MeshStandardMaterial({ color: 0x2f3c4a, roughness: .9 }), 0, P.alto + .005, 0, mesa); // tapete
  for (const [x, z] of [[-.8, -.45], [.8, -.45], [-.8, .45], [.8, .45]]) caja(.05, P.alto - .05, .05, mat.acero, x, (P.alto - .05) / 2, z, mesa);
  caja(1.6, .04, .04, mat.acero, 0, .18, .45, mesa); caja(1.6, .04, .04, mat.acero, 0, .18, -.45, mesa);
  // portarrollo de vinil
  // desenrollador de vinil al extremo izquierdo de la mesa
  for (const z of [-.42, .42]) caja(.05, P.alto + .2, .05, mat.acero, -1.02, (P.alto + .2) / 2, z, mesa);
  caja(.05, .05, .9, mat.acero, -1.02, .12, 0, mesa);
  const rollo = cil(.12, .12, .82, mat.vinil, -1.02, P.alto + .16, 0, mesa, 28); rollo.rotation.x = Math.PI / 2;
  const eje2 = cil(.02, .02, .92, mat.inox, -1.02, P.alto + .16, 0, mesa, 8); eje2.rotation.x = Math.PI / 2;
  // rodillo laminador manual
  const rod = new THREE.Group();
  const cilR = cil(.045, .045, .3, mat.hule, 0, 0, 0, rod, 20); cilR.rotation.x = Math.PI / 2;
  const eje = cil(.012, .012, .34, mat.inox, 0, 0, 0, rod, 8); eje.rotation.x = Math.PI / 2;
  const brazo = caja(.02, .02, .3, mat.inox, .1, .08, 0, rod); brazo.rotation.z = .9;
  const mango = cil(.022, .022, .16, new THREE.MeshStandardMaterial({ color: 0xd8343a, roughness: .5 }), .2, .17, 0, rod, 12); mango.rotation.z = Math.PI / 2 - .9;
  rod.position.set(P.mesa.x - .5, P.alto + .07, P.mesa.z + .02);
  rod.userData.din = true; scene.add(rod); L2.rodillo = rod;
  // tapete de corte, cúter y una caja de pañuelos para dar vida
  caja(.18, .03, .12, mat.amarillo, P.mesa.x + .7, P.alto + .02, P.mesa.z + .35);

  // ── Banda transportadora 50 → 70
  const largo = P.bandaX1 - P.bandaX0, cx = (P.bandaX0 + P.bandaX1) / 2;
  const banda = new THREE.Group(); scene.add(banda);
  const tb = TX.banda(); tb.wrapS = tb.wrapT = THREE.RepeatWrapping; tb.repeat.set(1, largo / .5); tb.rotation = Math.PI / 2; tb.center.set(.5, .5);
  const mBanda = new THREE.MeshStandardMaterial({ map: tb, roughness: .85 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(largo, .03, .72), mBanda); top.position.set(cx, P.alto - .04, P.bandaZ); top.receiveShadow = true; banda.add(top);
  L2.texBanda = tb;
  for (const z of [-.4, .4]) { const r = caja(largo, .12, .05, mat.aceroAzul, cx, P.alto - .04, P.bandaZ + z, banda); r.receiveShadow = true; }
  const patas = []; for (let x = P.bandaX0 + .2; x < P.bandaX1; x += 1.4) for (const z of [-.36, .36]) patas.push(M(x, (P.alto - .1) / 2, P.bandaZ + z));
  instancias(new THREE.BoxGeometry(.06, P.alto - .1, .06), mat.acero, patas, { sombra: true });
  const trav = []; for (let x = P.bandaX0 + .2; x < P.bandaX1; x += 1.4) trav.push(M(x, .2, P.bandaZ));
  instancias(new THREE.BoxGeometry(.05, .05, .72), mat.acero, trav);
  contacto(largo + .6, 1.4, cx, P.bandaZ, scene, .4);
  // motor de la banda
  caja(.3, .25, .25, mat.aceroAzul, P.bandaX1 - .2, P.alto - .3, P.bandaZ + .5);

  // ── Inspección final (70)
  const m70 = new THREE.Group(); m70.position.set(9.75, 0, -.75); scene.add(m70);
  contacto(2.6, 1.7, 0, 0, m70, .45);
  caja(1.8, .05, 1.0, new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: .4 }), 0, P.alto, 0, m70);
  for (const [x, z] of [[-.85, -.45], [.85, -.45], [-.85, .45], [.85, .45]]) caja(.05, P.alto, .05, mat.acero, x, P.alto / 2, z, m70);
  for (const x of [-.85, .85]) caja(.04, 1.3, .04, mat.acero, x, P.alto + .65, -.45, m70);
  caja(1.74, .05, .12, mat.lampara, 0, P.alto + 1.3, -.2, m70);
  const tubo = caja(1.6, .025, .05, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(6), toneMapped: false }), 0, P.alto + 1.27, -.2, m70, { sombra: false });
  // piezas sobre la mesa (con y sin burbuja), sin muestra límite
  for (const [x, z, r] of [[-.45, .05, .1], [.15, -.12, -.06], [.5, .2, .2]]) {
    const p = crearPanel(true); p.rotation.x = -Math.PI / 2; p.rotation.z = r; p.position.set(x, P.alto + .03, z); p.scale.setScalar(.92); m70.add(p);
  }
  const burb = new THREE.Mesh(new THREE.SphereGeometry(.018, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .15 })); burb.scale.y = .4; burb.position.set(.43, P.alto + .075, .1); m70.add(burb);
  // contenedores de piezas OK / rechazo
  caja(.6, .4, .45, new THREE.MeshStandardMaterial({ color: 0x2e9461, roughness: .6 }), 1.3, .2, -.2, m70);
  caja(.6, .4, .45, new THREE.MeshStandardMaterial({ color: 0xc8282e, roughness: .6 }), 1.3, .2, .35, m70);

  // ── Cabina de adhesivo (30)
  const c30 = new THREE.Group(); c30.position.set(-8.1, 0, -1.4); scene.add(c30);
  contacto(3.2, 2.4, 0, 0, c30, .5);
  const mCab = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: .55, metalness: .5 });
  caja(2.4, 2.5, .06, mCab, 0, 1.25, -.8, c30); caja(.06, 2.5, 1.6, mCab, -1.2, 1.25, 0, c30); caja(.06, 2.5, 1.6, mCab, 1.2, 1.25, 0, c30);
  caja(2.46, .4, 1.66, mat.aceroAzul, 0, 2.7, 0, c30);
  const filtro = plano(2.2, 1.5, new THREE.MeshStandardMaterial({ color: 0xd6cba3, roughness: 1 }), 0, 1.45, -.76, 0, c30);
  const dctC = cil(.22, .22, 6, mat.inox, 0, 5.9, -.3, c30); dctC.castShadow = false;
  caja(1.2, .05, .8, mat.acero, 0, P.alto, .1, c30);
  for (const [x, z] of [[-.55, -.25], [.55, -.25], [-.55, .45], [.55, .45]]) caja(.04, P.alto, .04, mat.acero, x, P.alto / 2, z, c30);
  const pz = crearPanel(false); pz.rotation.x = -Math.PI / 2; pz.position.set(0, P.alto + .04, .1); c30.add(pz);
  // tanque a presión + manómetro (G11)
  const tq = cil(.2, .2, .55, new THREE.MeshStandardMaterial({ color: 0x2f5c8f, roughness: .4, metalness: .4 }), -1.6, .3, .6, c30, 24);
  cil(.2, .2, .04, mat.inox, -1.6, .6, .6, c30);
  const man = new THREE.Group(); man.position.set(-1.6, .78, .62); c30.add(man);
  cil(.015, .015, .16, mat.inox, 0, -.08, 0, man, 8);
  const cara = new THREE.Mesh(new THREE.CircleGeometry(.065, 28), new THREE.MeshStandardMaterial({ map: TX.caratula(), roughness: .3 }));
  cara.position.z = .012; man.add(cara); const aro = cil(.07, .07, .025, mat.inox, 0, 0, 0, man, 28); aro.rotation.x = Math.PI / 2;
  const agujaM = new THREE.Mesh(new THREE.BoxGeometry(.05, .004, .002).translate(.022, 0, 0), mat.rojo); agujaM.userData.din = true; agujaM.position.z = .016; man.add(agujaM);
  L2.agujaMan = agujaM;
  // manguera (curva) hacia la pistola
  const curva = new THREE.CatmullRomCurve3([V(-1.6, .62, .6), V(-1.3, .25, .9), V(-.6, .3, .9), V(-.25, .95, .55), V(-.1, 1.0, .35)]);
  const mang = new THREE.Mesh(new THREE.TubeGeometry(curva, 40, .014, 6), mat.hule); mang.castShadow = true; c30.add(mang);
  const pistola = new THREE.Group(); pistola.position.set(-.1, 1.0, .35); c30.add(pistola);
  caja(.04, .1, .03, mat.aceroOsc, 0, -.05, 0, pistola); caja(.14, .04, .035, new THREE.MeshStandardMaterial({ color: 0x2f5c8f, roughness: .4, metalness: .5 }), .05, 0, 0, pistola);

  // ── Muro de block detrás de la 40/50 con termómetro, extractor y ODS
  const muro = new THREE.Group(); scene.add(muro);
  const tm = TX.muroBlock(); tm.wrapS = THREE.RepeatWrapping; tm.repeat.set(3, 1);
  caja(10.5, 3.6, .22, [mat.gris, mat.gris, mat.gris, mat.gris, matTex(tm, { roughness: .92 }), mat.gris], -1.75, 1.8, -2.72, muro);
  caja(10.6, .08, .3, mat.aceroOsc, -1.75, 3.62, -2.72, muro);

  // termómetro de pared (G03)
  const term = new THREE.Group(); term.position.set(1.75, 1.72, -2.6); scene.add(term);
  const bisel = cil(.175, .175, .05, new THREE.MeshStandardMaterial({ color: 0x1f2630, roughness: .35, metalness: .6 }), 0, 0, 0, term, 40); bisel.rotation.x = Math.PI / 2;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(.16, 48), new THREE.MeshStandardMaterial({ map: TX.caratula(), roughness: .35 })); dial.position.z = .027; term.add(dial);
  const vidrio = new THREE.Mesh(new THREE.CircleGeometry(.16, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, metalness: 0, transparent: true, opacity: .12, clearcoat: 1 })); vidrio.position.z = .036; term.add(vidrio);
  const aguja = new THREE.Group(); aguja.position.z = .031; aguja.userData.din = true; term.add(aguja);
  const ag = new THREE.Mesh(new THREE.BoxGeometry(.13, .006, .003).translate(.05, 0, 0), new THREE.MeshStandardMaterial({ color: 0xd42a2f, roughness: .4 })); aguja.add(ag);
  const ag2 = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .006, 16).rotateX(Math.PI / 2), mat.aceroOsc); aguja.add(ag2);
  ag.castShadow = false;
  L2.aguja = aguja;
  // bitácora en tabla con clip
  const bit = new THREE.Group(); bit.position.set(2.28, 1.56, -2.6); scene.add(bit);
  caja(.31, .43, .012, mat.madera, 0, 0, 0, bit);
  plano(.27, .37, matTex(TX.bitacora(), { roughness: .9 }), 0, -.02, .008, 0, bit);
  caja(.1, .03, .02, mat.inox, 0, .2, .012, bit);

  // extractor de pared (G04): carcasa, rejilla, aspas que giran (turno 1) o paradas (turno 2)
  const ext = new THREE.Group(); ext.position.set(-.7, 2.62, -2.6); scene.add(ext);
  caja(.86, .86, .34, new THREE.MeshStandardMaterial({ color: 0x7c868f, roughness: .5, metalness: .6 }), 0, 0, .17, ext);
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(.36, .03, 10, 40), mat.aceroOsc); anillo.position.z = .35; ext.add(anillo);
  const hueco = new THREE.Mesh(new THREE.CircleGeometry(.36, 40), new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 1 })); hueco.position.z = .2; ext.add(hueco);
  const aspas = new THREE.Group(); aspas.position.z = .27; aspas.userData.din = true; ext.add(aspas);
  const gAspa = new THREE.BoxGeometry(.3, .1, .012).translate(.17, 0, 0);
  for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(gAspa, mat.inox); a.rotation.z = i * Math.PI * 2 / 5; a.rotation.x = .35; aspas.add(a); }
  cil(.06, .06, .08, mat.aceroOsc, 0, 0, 0, aspas, 16).rotation.x = Math.PI / 2;
  const rej = new THREE.Group(); rej.position.z = .36; ext.add(rej);
  for (let i = -3; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.008, .7 * Math.cos(Math.asin(Math.abs(i) / 3.6)), .008), mat.aceroOsc); b.position.x = i * .1; rej.add(b); }
  const dctE = cil(.2, .2, 7.6, mat.inox, 0, 4.2, .17, ext); dctE.castShadow = false;
  L2.aspas = aspas; L2.ext = ext;
  // etiqueta OT 4471 colgando con cordón
  const tag = new THREE.Group(); tag.position.set(-.32, 2.17, -2.22); tag.userData.din = true; scene.add(tag);
  const tagM = plano(.12, .21, new THREE.MeshStandardMaterial({ map: TX.etiquetaOT(), roughness: .7, side: THREE.DoubleSide }), 0, -.12, 0, 0, tag); tagM.castShadow = true;
  const cord = cil(.002, .002, .05, mat.hule, 0, 0, 0, tag, 4); cord.position.y = -.0;
  L2.tag = tag;

  // ODS-L2-014 (G05) en funda de plástico
  const ods = new THREE.Group(); ods.position.set(-3.35, 1.5, -2.6); scene.add(ods);
  plano(.42, .56, matTex(TX.ods(), { roughness: .55 }), 0, 0, .004, 0, ods);
  plano(.45, .6, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .1, transparent: true, opacity: .1, clearcoat: 1 }), 0, 0, .009, 0, ods);

  // Letreros colgantes de estación
  const letrero = (num, nom, act, x, z) => {
    const g = new THREE.Group(); g.position.set(x, 4.35, z); scene.add(g);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.9, .594, .03), [mat.aceroOsc, mat.aceroOsc, mat.aceroOsc, mat.aceroOsc, new THREE.MeshStandardMaterial({ map: TX.letrero(num, nom, act), roughness: .5 }), mat.aceroOsc]);
    g.add(m);
    for (const s of [-.8, .8]) { const c = cil(.004, .004, 3.4, mat.aceroOsc, s, 2.0, 0, g, 4); c.castShadow = false; }
    return g;
  };
  letrero('30', 'Adhesivo', false, -8.1, -.6);
  letrero('40', 'Reposo', false, -2.4, -.15);
  letrero('50', 'Laminado', true, .5, .05);
  letrero('70', 'Inspección', false, 9.75, -.1);

  // Pantalla andon
  const andon = new THREE.Group(); andon.position.set(4.6, 3.9, -1.2); scene.add(andon);
  caja(1.5, .78, .08, mat.aceroOsc, 0, 0, 0, andon);
  const pa = plano(1.42, .7, new THREE.MeshBasicMaterial({ map: TX.andon(), toneMapped: true, color: new THREE.Color(1.6, 1.6, 1.6) }), 0, 0, .045, 0, andon);
  for (const s of [-.6, .6]) cil(.004, .004, 4.0, mat.aceroOsc, s, 2.4, 0, andon, 4).castShadow = false;

  // Bodega (G06 tambo ADH v2 + ficha anterior · G08 rollos de vinil LOTE 4512)
  const bod = new THREE.Group(); bod.position.set(-11.9, 0, -2.1); scene.add(bod);
  const tambo = cil(.29, .29, .88, new THREE.MeshStandardMaterial({ color: 0x1f4e8c, roughness: .35, metalness: .5 }), .7, .44, -.4, bod, 28);
  for (const y of [.2, .68]) cil(.3, .3, .03, mat.aceroOsc, .7, y, -.4, bod, 28);
  const etqT = new THREE.Mesh(new THREE.PlaneGeometry(.34, .26), matTex(TX.etiqueta(['ADH v2', 'Recibido hace 5 sem.', 'Ficha técnica adjunta'], { fondo: '#fff', borde: '#D42A2F', tam: 64 }), { roughness: .7 }));
  etqT.position.set(.7, .5, -.106); etqT.rotation.y = 0; etqT.position.z = -.4 + .291; bod.add(etqT);
  // pallet bajo el tambo
  caja(1.1, .12, 1.0, mat.madera, .7, .06, -.4, bod); contacto(1.7, 1.6, .7, -.4, bod, .5);
  // tablero con la ficha anterior
  caja(.06, 1.8, .06, mat.acero, -.2, .9, -1.2, bod); caja(.06, 1.8, .06, mat.acero, .6, .9, -1.2, bod);
  caja(.9, .7, .03, new THREE.MeshStandardMaterial({ color: 0xc9b28a, roughness: 1 }), .2, 1.45, -1.18, bod);
  plano(.3, .4, matTex(TX.fichaAnterior()), .05, 1.45, -1.16, 0, bod);
  plano(.3, .2, matTex(TX.etiqueta(['MANTTO.', 'Tablero de OTs'], { fondo: '#F3C318', tam: 60 })), .45, 1.6, -1.16, 0, bod);
  // rack de rollos de vinil
  const rack = new THREE.Group(); rack.position.set(-1.0, 0, .9); bod.add(rack);
  for (const [x, z] of [[-.6, -.3], [.6, -.3], [-.6, .3], [.6, .3]]) caja(.05, 1.3, .05, mat.naranja, x, .65, z, rack);
  for (const y of [.35, .95]) { caja(1.25, .04, .05, mat.naranja, 0, y, -.3, rack); caja(1.25, .04, .05, mat.naranja, 0, y, .3, rack); }
  for (const [y, z] of [[.48, -.12], [.48, .14], [1.08, 0]]) { const r = cil(.12, .12, 1.15, mat.vinil, 0, y, z, rack, 24); r.rotation.z = Math.PI / 2; }
  const lote = plano(.26, .13, matTex(TX.etiqueta(['LOTE 4512', 'Vinil · recibo día 3'], { fondo: '#fff', borde: '#1F2630', tam: 60 })), .3, .48, .272, 0, rack);

  // Carrito de reposo (40)
  L2.carro = construirCarro();
}

function construirCarro() {
  const g = new THREE.Group(); g.position.copy(P.carro); g.userData.din = true; scene.add(g);
  const mC = new THREE.MeshStandardMaterial({ color: 0x3a6ea5, roughness: .45, metalness: .5 });
  caja(.7, .04, 1.1, mC, 0, .32, 0, g);
  contacto(1.2, 1.6, 0, 0, g, .5);
  for (const [x, z] of [[-.33, -.53], [.33, -.53], [-.33, .53], [.33, .53]]) caja(.035, .85, .035, mC, x, .72, z, g);
  caja(.7, .035, .035, mC, 0, 1.13, -.53, g); caja(.7, .035, .035, mC, 0, 1.13, .53, g);
  // separadores (peine) superiores
  const peine = []; for (let i = 0; i < 7; i++) peine.push(M(-.3 + i * .1, 1.08, 0));
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .06, 1.06), mat.hule, peine.length); peine.forEach((m, i) => pm.setMatrixAt(i, m)); g.add(pm);
  // asa hacia Rosa (+x)
  const asa = cil(.016, .016, .7, mat.inox, .42, 1.0, 0, g, 10); asa.rotation.x = Math.PI / 2;
  caja(.12, .03, .03, mat.inox, .38, 1.0, -.35, g); caja(.12, .03, .03, mat.inox, .38, 1.0, .35, g);
  // ruedas
  const ruedas = [];
  for (const [x, z] of [[-.3, -.48], [.3, -.48], [-.3, .48], [.3, .48]]) {
    const r = cil(.075, .075, .05, mat.hule, x, .075, z, g, 16); r.rotation.x = Math.PI / 2; ruedas.push(r);
    caja(.05, .17, .06, mat.acero, x, .2, z, g);
  }
  // paneles: de pie, en ranuras, con la cara de adhesivo hacia +x (brillo húmedo)
  const paneles = [];
  for (let i = 0; i < 6; i++) {
    const p = crearPanel(false); p.rotation.y = Math.PI / 2; p.position.set(-.25 + i * .1, .66, 0); g.add(p); paneles.push(p);
  }
  return { g, paneles, ruedas, t: 0, estado: 'listo', registro: [] };
}

/* ───────────────────────── Fondo: línea L1, racks, tarimas (modelos Kenney) ───────────────────────── */
let matKenney = null;
function geoDeModelo(gltf) {
  const gs = []; gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); gs.push(g); if (!matKenney) matKenney = o.material; } });
  return gs.length > 1 ? mergeGeometries(gs) : gs[0];
}
function prop(gltf, mats, opt) {
  const g = geoDeModelo(gltf);
  return instancias(g, matKenney, mats, { sombra: true, ...opt });
}
function construirFondo(F) {
  matKenney = null;
  geoDeModelo(F.machine);
  matKenney = new THREE.MeshStandardMaterial({ map: matKenney.map, roughness: .55, metalness: .25 });
  const S = 1.9, zL1 = -9.2;
  prop(F['machine'], [M(-14, 0, zL1, 0, S), M(2, 0, zL1, 0, S)]);
  prop(F['machine-window'], [M(-6, 0, zL1, 0, S), M(10, 0, zL1, 0, S)]);
  prop(F['robot-arm-a'], [M(-10, .4, zL1 + .2, .7, S), M(6, .4, zL1 + .2, -.4, S)]);
  prop(F['scanner-high'], [M(-2, 0, zL1, Math.PI / 2, S)]);
  prop(F['hopper-high-round'], [M(-18, 0, zL1 - .5, 0, S), M(14, 0, zL1 - .5, 0, S)]);
  const conv = []; for (let x = -16; x <= 12; x += 3.8) conv.push(M(x, 0, zL1 + .2, 0, S, S, S));
  prop(F['conveyor-long-stripe-sides'], conv);
  // racks al fondo
  const up = [], vig = [];
  for (let x = -26; x <= 26; x += 2.8) for (const z of [-15.9, -14.7]) up.push(M(x, 2.6, z));
  for (let x = -24.6; x <= 26; x += 2.8) for (const y of [.15, 1.8, 3.4, 5.0]) for (const z of [-15.9, -14.7]) vig.push(M(x, y, z));
  instancias(new THREE.BoxGeometry(.09, 5.2, .09), new THREE.MeshStandardMaterial({ color: 0x2f5c8f, roughness: .5, metalness: .5 }), up);
  instancias(new THREE.BoxGeometry(2.7, .12, .07), new THREE.MeshStandardMaterial({ color: 0xe06a1f, roughness: .5, metalness: .4 }), vig);
  const cajas = { 'box-large': [], 'box-wide': [], 'box-small': [] }, k = Object.keys(cajas);
  let s = 3; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let x = -24.6; x <= 26; x += 2.8) for (const y of [.21, 1.86, 3.46]) for (let j = 0; j < 2; j++) if (r() > .2) cajas[k[Math.floor(r() * 3)]].push(M(x - .6 + j * 1.2, y, -15.3, r() * .3 - .15, 1.6));
  for (const n of k) if (cajas[n].length) prop(F[n], cajas[n], { sombra: false });
  // tarimas con cajas al frente (dan primer plano)
  const tar = [M(-6.5, 0, 6.6, .1), M(-5.1, 0, 6.8, -.05), M(5.5, 0, 6.4, .02), M(13, 0, 6.6, 0)];
  instancias(new THREE.BoxGeometry(1.2, .14, 1.0), mat.madera, tar, { sombra: true });
  prop(F['box-large'], [M(-6.5, .14, 6.6, .1, 1.7), M(-6.5, 1.05, 6.6, .3, 1.5), M(-5.1, .14, 6.8, 0, 1.7), M(5.5, .14, 6.4, 0, 1.7), M(13, .14, 6.6, 0, 1.7)]);
  prop(F['cone'], [M(-1.6, 0, 1.25, 0, 1.0), M(3.4, 0, 1.25, 0, 1.0), M(-11.5, 0, 1.25, 0, 1.0)]);
  prop(F['warning-traffic'], [M(-14.2, 0, .9, 0, 1.6), M(11.6, 0, .9, 0, 1.6)]);
}

/* Agrupa la geometría estática por material: de ~360 a ~70 llamadas de dibujo (clave en gráficos integrados) */
function agruparEstaticos() {
  scene.updateMatrixWorld(true);
  const grupos = new Map(), quitar = [];
  const visita = (o, din) => {
    din = din || o.userData.din;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !din && !Array.isArray(o.material) && o.material.isMeshStandardMaterial && !o.material.transparent && o.renderOrder === 0) {
      const k = o.material.uuid + (o.castShadow ? 's' : 'n');
      if (!grupos.has(k)) grupos.set(k, { mat: o.material, sombra: o.castShadow, gs: [] });
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.applyMatrix4(o.matrixWorld); g.clearGroups();
      grupos.get(k).gs.push(g); quitar.push(o);
    }
    for (const c of o.children.slice()) visita(c, din);
  };
  visita(scene, false);
  for (const o of quitar) { o.removeFromParent(); }
  for (const { mat: m, sombra, gs } of grupos.values()) {
    const g = mergeGeometries(gs); if (!g) continue;
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = sombra; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh);
  }
}

/* ───────────────────────── Iluminación ───────────────────────── */
const LUZ = {};
function construirLuces() {
  LUZ.hemi = new THREE.HemisphereLight(0xdfe9f5, 0x4a4640, .85); scene.add(LUZ.hemi);
  const k = new THREE.DirectionalLight(0xf4f6ff, 1.6);
  k.position.set(5, 14, 7); k.target.position.set(-1, 0, -1);
  k.castShadow = true; k.shadow.mapSize.set(2048, 2048);
  Object.assign(k.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9, near: 2, far: 34 });
  k.shadow.bias = -0.0004; k.shadow.normalBias = .025; k.shadow.radius = 3.5;
  scene.add(k, k.target); LUZ.key = k;
  LUZ.spots = [];
  for (const x of [-8.1, -3.6, .9, 5.4]) {
    const s = new THREE.SpotLight(0xeaf2ff, 70, 14, .62, .75, 1.6);
    s.position.set(x, 7.55, -.9); s.target.position.set(x + .1, 0, -.9); scene.add(s, s.target); LUZ.spots.push(s);
  }
  // luz de acento para hallazgos (se dirige al objeto enfocado)
  LUZ.foco = new THREE.SpotLight(0xfff1d6, 0, 9, .32, .7, 1.4); scene.add(LUZ.foco, LUZ.foco.target);
  // sol de la tarde (2.º turno) entrando por los ventanales
  LUZ.sol = new THREE.DirectionalLight(0xffb060, 0); LUZ.sol.position.set(-8, 12, -20); LUZ.sol.target.position.set(2, 0, 2); scene.add(LUZ.sol, LUZ.sol.target);
}

/* Haces de luz volumétricos bajo las lámparas */
const matHaz = new THREE.ShaderMaterial({
  uniforms: { color: { value: new THREE.Color(1, .97, .9) }, fuerza: { value: .055 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV;
    void main(){ vH = uv.y; vec4 w = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 color; uniform float fuerza; varying float vH; varying vec3 vN; varying vec3 vV;
    void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = f * pow(vH, 1.6) * fuerza; gl_FragColor = vec4(color * a, 1.0); }`
});
function construirHaces() {
  const g = new THREE.ConeGeometry(2.6, 7.4, 40, 1, true).translate(0, -3.7, 0);
  const ps = scene.userData.lampPos.filter(p => p.z > -2 && p.z < 6 && p.x > -13 && p.x < 11);
  const m = instancias(g, matHaz, ps.map(p => M(p.x, p.y, p.z)), { sombra: false, recibe: false });
  m.renderOrder = 5; LUZ.haces = m;
}

/* Polvo suspendido en los haces */
let polvo = null;
function construirPolvo() {
  if (RM) return;
  const N = 1400, pos = new Float32Array(N * 3), fase = new Float32Array(N);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { pos[i * 3] = -12 + r() * 23; pos[i * 3 + 1] = .3 + r() * 7; pos[i * 3 + 2] = -3 + r() * 8.5; fase[i] = r() * 100; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
  const lamps = scene.userData.lampPos.filter(p => p.z > -2 && p.z < 6 && p.x > -13 && p.x < 11);
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, lamps: { value: lamps }, color: { value: new THREE.Color(1, .95, .85) }, k: { value: 1 }, px: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `uniform float t, px; uniform vec3 lamps[${lamps.length}]; attribute float fase; varying float vA;
      void main(){ vec3 p = position;
        p.x += sin(t * .13 + fase) * .35; p.z += cos(t * .11 + fase * 1.3) * .35; p.y = mod(p.y + t * .025 + sin(t*.2+fase)*.1, 7.0) + .3;
        float b = 0.06;
        for (int i = 0; i < ${lamps.length}; i++) { vec3 L = lamps[i]; float h = clamp((L.y - p.y) / 7.4, 0., 1.); float rr = length(p.xz - L.xz); b += smoothstep(2.6 * h + .05, .2 * h, rr) * .9; }
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = px * 2.6 * (6.0 / -mv.z); vA = b * smoothstep(.2, 1.2, -mv.z) * (.6 + .4 * sin(t * 1.7 + fase * 3.));
      }`,
    fragmentShader: `uniform vec3 color; uniform float k; varying float vA;
      void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .0, length(d)); gl_FragColor = vec4(color * a * vA * .9 * k, 1.); }`
  });
  polvo = new THREE.Points(g, m); polvo.frustumCulled = false; polvo.renderOrder = 6; scene.add(polvo);
}

/* ───────────────────────── Personajes ───────────────────────── */
function recolorear(modelo, hex) {
  // Busca la celda de la paleta Kenney que usa el torso (pesos del hueso "torso") y la repinta.
  modelo.traverse(o => {
    if (!o.isSkinnedMesh || !/body/.test(o.name)) return;
    const bi = o.skeleton.bones.findIndex(b => b.name === 'torso'); if (bi < 0) return;
    const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, uv = o.geometry.attributes.uv;
    const cuenta = {};
    for (let i = 0; i < si.count; i++) { for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi && sw.getComponent(i, k) > .9) { const key = Math.floor(uv.getX(i) * 16) + ',' + Math.floor(uv.getY(i) * 4); cuenta[key] = (cuenta[key] || 0) + 1; } }
    const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]; if (!top) return;
    const [cx, cy] = top[0].split(',').map(Number);
    const img = o.material.map.image; const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const w = img.width / 16, h = img.height / 4, col = new THREE.Color(hex);
    const gr = x.createLinearGradient(0, cy * h, 0, (cy + 1) * h);
    gr.addColorStop(0, '#' + col.clone().offsetHSL(0, 0, .06).getHexString()); gr.addColorStop(1, '#' + col.clone().offsetHSL(0, 0, -.12).getHexString());
    x.fillStyle = gr; x.fillRect(cx * w, cy * h, w, h);
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
    o.material = o.material.clone(); o.material.map = t;
    modelo.traverse(m => { if (m.isSkinnedMesh && m !== o && /head/.test(m.name)) { m.material = o.material; } });
  });
}
function subClip(clip, huesos, nombre) {
  const c = clip.clone(); c.name = nombre;
  c.tracks = c.tracks.filter(t => huesos.some(h => t.name.startsWith(h + '.')));
  return c;
}
class Actor {
  constructor(gltf, { color = null, escala = 2.25, nombre = '' } = {}) {
    this.g = new THREE.Group(); this.g.userData.din = true; this.nombre = nombre;
    const m = SkeletonUtils.clone(gltf.scene); m.scale.setScalar(escala);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.roughness = .62; o.material.metalness = 0; } } });
    if (color) recolorear(m, color);
    this.m = m; this.g.add(m); scene.add(this.g);
    contacto(.95, .8, 0, 0, this.g, .5);
    this.mixer = new THREE.AnimationMixer(m);
    const clips = {}; gltf.animations.forEach(a => { clips[a.name] = a; });
    const piernas = ['leg-left', 'leg-right', 'root'], arriba = ['torso', 'arm-left', 'arm-right', 'head'];
    if (clips.walk && clips['holding-both']) {
      clips['carga'] = subClip(clips.walk, piernas, 'carga');
      clips['carga'].tracks.push(...subClip(clips['holding-both'], arriba, 'x').tracks);
    }
    this.clips = clips; this.acc = {}; this.cur = null;
    this.head = null; m.traverse(o => { if (o.isBone && o.name === 'head') this.head = o; });
    this.dest = null; this.vel = 1.15; this.anguloObj = null; this.habla = 0; this.carga = null;
  }
  accion(n) { if (!this.acc[n]) this.acc[n] = this.mixer.clipAction(this.clips[n]); return this.acc[n]; }
  play(n, { una = false, fade = .3, vel = 1 } = {}) {
    if (!this.clips[n]) return;
    const a = this.accion(n);
    if (this.cur === a && !una) return;
    a.reset(); a.timeScale = vel; a.setLoop(una ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = una; a.enabled = true;
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, false);
    a.play(); this.cur = a;
  }
  ir(p, anim = 'walk') { this.dest = p.clone(); this.animMov = anim; this.play(anim); }
  mirar(ang) { this.anguloObj = ang; }
  get moviendo() { return !!this.dest; }
  update(dt, t) {
    this.mixer.update(dt);
    const g = this.g;
    if (this.dest) {
      const d = this.dest.clone().sub(g.position); d.y = 0; const L = d.length();
      if (L < .03) { g.position.copy(this.dest); this.dest = null; }
      else { const paso = Math.min(L, this.vel * dt); g.position.addScaledVector(d.normalize(), paso); this.anguloObj = Math.atan2(d.x, d.z); }
    }
    if (this.anguloObj !== null) {
      let a = this.anguloObj - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
      g.rotation.y += a * Math.min(1, dt * 7);
    }
    if (this.head && this.habla > 0) { this.head.rotation.x += Math.sin(t * 9.0) * .06 * this.habla; this.head.rotation.y += Math.sin(t * 2.3) * .08 * this.habla; }
  }
}

/* ───────────────────────── Estado de simulación ───────────────────────── */
const S = {
  turno: 2, k: 1, kObj: 1, modo: 'carga', simT: 16 * 3600 + 8 * 60, escala: 30, pausa: false,
  vistos: new Set(), clasif: {}, objetivo: 0, foco: null, t: 0
};
const VENT = [[20, 4, 8], [23, 3, 6], [26, 2.5, 5], [29, 2, 4], [32, 1.5, 3]];
function temp() { return lerp(22, 29, S.k); }
function ventana(T) {
  for (let i = 0; i < VENT.length - 1; i++) { const [a, a0, a1] = VENT[i], [b, b0, b1] = VENT[i + 1]; if (T <= b) { const u = clamp((T - a) / (b - a), 0, 1); return [lerp(a0, b0, u), lerp(a1, b1, u)]; } }
  return [VENT[VENT.length - 1][1], VENT[VENT.length - 1][2]];
}
function nuevoObjetivo() { S.objetivo = (S.turno === 2 ? 7 + Math.random() * 0.6 : 3.2 + Math.random() * .5) * 60; }
nuevoObjetivo();

/* ───────────────────────── Rutina del operador de la 50 (generadores) ───────────────────────── */
let op50, op50b, beto, op30, lupita, caminante;
let mesaPanel = null; const enBanda = [];
const ANG_MESA = 0, ANG_CARRO = -Math.PI / 2;
function* esperar(s) { let t = 0; while (t < s) t += yield; }
function* caminar(a, p, ang, anim = 'walk') { a.ir(p, anim); while (a.moviendo) yield; a.mirar(ang); a.play(a.carga ? 'holding-both' : 'idle', { fade: .25 }); yield* esperar(.25); }
function ponerEnMesa(p) {
  mesaPanel = p; scene.attach(p);
  p.position.set(P.mesa.x, P.alto + .045, P.mesa.z + .05); p.rotation.set(-Math.PI / 2, 0, 0); p.scale.setScalar(1);
}
function* laminar(seg) {
  const p = mesaPanel; if (!p) return;
  setLaminado(p, true, mat.vinilMesa);
  op50.play('interact-right', { vel: .9 });
  let t = 0; const x0 = P.mesa.x - .5, x1 = P.mesa.x + .5;
  while (t < seg) {
    const dt = yield; t += dt; const u = t / seg;
    const pasada = (u * 3) % 1, ida = Math.floor(u * 3) % 2 === 0;
    const xr = lerp(x0, x1, ida ? suave(pasada) : 1 - suave(pasada));
    const frente = lerp(x0, x1, Math.min(1, u * 1.6));
    L2.rodillo.position.x = Math.min(xr, frente + .02); L2.rodillo.position.z = P.mesa.z + .05 + Math.sin(u * 20) * .08;
    L2.rodillo.children[0].rotation.y += dt * 8;
    planoCorte.constant = frente + .02;
  }
  planoCorte.constant = 99; setLaminado(p, true, mat.vinil);
  L2.rodillo.position.set(P.mesa.x - .55, P.alto + .07, P.mesa.z + .02);
}
function* recortar(seg) { op50.play('interact-left', { vel: .7 }); yield* esperar(seg); }
function* aBanda() {
  const p = mesaPanel; if (!p) return; mesaPanel = null;
  op50.play('interact-left', { una: true });
  const a = p.position.clone(), b = V(P.bandaX0 + .45, P.alto + .02, P.bandaZ);
  let t = 0; while (t < .9) { t += yield; const u = suave(Math.min(1, t / .9)); p.position.lerpVectors(a, b, u); p.position.y += Math.sin(u * Math.PI) * .08; }
  enBanda.push(p);
}
const op = () => (S.turno === 2 ? op50 : op50b);
function* rutina50() {
  while (true) {
    S.escala = 30;
    // fase de espera: termina "otra pieza" mientras el carrito espera
    while (L2.carro.t < S.objetivo || L2.carro.estado !== 'listo') {
      if (mesaPanel) { yield* recortar(2.6); op50.play('idle'); yield* esperar(.8); }
      else { op50.play('idle'); yield* esperar(.5); }
    }
    yield* aBanda(); yield* esperar(.4);
    S.escala = 2;
    // toma panel por panel del carrito
    while (L2.carro.paneles.length) {
      yield* caminar(op50, P.rosaCarro, ANG_CARRO);
      op50.play('pick-up', { una: true, vel: 1.2 }); yield* esperar(.45);
      const p = L2.carro.paneles.pop(); registrarEspera();
      op().g.attach(p); p.position.set(0, .9, .4); p.rotation.set(0, 0, 0); p.scale.setScalar(1);
      op50.carga = p; yield* esperar(.35);
      op50.play('holding-both');
      yield* caminar(op50, P.rosa, ANG_MESA, 'carga');
      op50.carga = null;
      op50.play('interact-right', { una: true }); yield* esperar(.3);
      ponerEnMesa(p);
      yield* laminar(4.6);
      if (L2.carro.paneles.length) { yield* aBanda(); }
    }
    // carrito vacío: se va y llega el siguiente
    S.escala = 30; L2.carro.estado = 'cambio';
  }
}
/* El operador de la 50 es un "actor doble": Rosa (2.º turno) y otro operador (1.er turno) comparten posición y rutina */
function sincronizarOperadores() {
  op50b.g.position.copy(op50.g.position); op50b.g.rotation.copy(op50.g.rotation);
  const carga = op50.carga;
  op50.g.visible = S.turno === 2; op50b.g.visible = S.turno === 1;
  if (carga && carga.parent !== op().g) { op().g.attach(carga); }
}
// los dos reciben las mismas animaciones; op50 lleva la posición y op50b la copia
const proxyIr = () => { const pa = op50.play.bind(op50); op50.play = (n, o) => { pa(n, o); op50b.play(n, o); }; };

let gen50 = null;
function reiniciarRutina() {
  gen50 = rutina50(); gen50.next();
}
/* Cambio de turno o fin de escena: la estación se "re-encuadra" en otro momento del día */
function reiniciarEstacion(minCarro) {
  quitarCargas();
  for (const a of [op50, op50b]) { a.dest = null; a.g.position.copy(P.rosa); a.g.rotation.y = ANG_MESA; a.anguloObj = ANG_MESA; }
  const c = L2.carro;
  while (c.paneles.length < 6) { const p = crearPanel(false); p.rotation.y = Math.PI / 2; p.position.set(-.25 + c.paneles.length * .1, .66, 0); c.g.add(p); c.paneles.push(p); }
  c.g.position.x = P.carro.x; c.estado = 'listo'; c.anim = 0; c.t = minCarro * 60; nuevoObjetivo();
  if (!mesaPanel) ponerEnMesa(crearPanel(true));
  planoCorte.constant = 99; setLaminado(mesaPanel, true, mat.vinil);
  L2.rodillo.position.set(P.mesa.x - .55, P.alto + .07, P.mesa.z + .02);
  op50.play('idle');
  reiniciarRutina();
}
function registrarEspera() {
  const min = L2.carro.t / 60, [w0, w1] = ventana(temp());
  L2.carro.registro.unshift({ min, fuera: min > w1, corto: min < w0 });
  L2.carro.registro.length = Math.min(L2.carro.registro.length, 6);
  pintarRegistro();
}
function actualizarCarro(dt, sdt) {
  const c = L2.carro;
  if (c.estado === 'listo') c.t += sdt;
  else if (c.estado === 'cambio') {
    c.anim = (c.anim || 0) + dt;
    const u = c.anim;
    if (u < 1.6) { c.g.position.x = P.carro.x - easeIO(u / 1.6) * 5; }
    else if (u < 1.7) { for (let i = 0; i < 6; i++) { const p = crearPanel(false); p.rotation.y = Math.PI / 2; p.position.set(-.25 + i * .1, .66, 0); c.g.add(p); c.paneles.push(p); } }
    else if (u < 3.4) { c.g.position.x = P.carro.x - 5 + easeIO((u - 1.7) / 1.7) * 5; }
    else { c.g.position.x = P.carro.x; c.estado = 'listo'; c.t = 0; c.anim = 0; nuevoObjetivo(); }
    for (const r of c.ruedas) r.rotation.y += dt * 6 * (u < 1.6 ? -1 : 1);
  }
}
function actualizarBanda(dt) {
  L2.texBanda.offset.y -= dt * .35 / .5 * (1 / (L2.texBanda.repeat.y)) * L2.texBanda.repeat.y;
  for (let i = enBanda.length - 1; i >= 0; i--) {
    const p = enBanda[i]; p.position.x += dt * .35;
    if (p.position.x > P.bandaX1 - .5) { scene.remove(p); enBanda.splice(i, 1); }
  }
}

/* ───────────────────────── Hotspots (G01–G11) ───────────────────────── */
const HS = [
  { id: 'G01', p: V(-2.3, 1.38, -1.35), cam: [V(-1.45, 2.05, 1.45), V(-2.25, .8, -1.3)] },
  { id: 'G02', p: V(-4.5, 2.2, -2.55), cam: [V(-3.2, 1.9, .9), V(-4.5, 1.9, -2.6)] },
  { id: 'G03', p: V(1.75, 1.98, -2.55), cam: [V(2.05, 1.78, -1.25), V(1.98, 1.66, -2.6)] },
  { id: 'G04', p: V(-.7, 3.15, -2.3), cam: [V(.5, 2.05, -.3), V(-.62, 2.45, -2.5)] },
  { id: 'G05', p: V(-3.35, 1.86, -2.55), cam: [V(-3.28, 1.52, -1.72), V(-3.35, 1.47, -2.6)] },
  { id: 'G06', p: V(-11.2, 1.25, -2.5), cam: [V(-9.6, 1.9, .4), V(-11.3, .9, -2.6)] },
  { id: 'G07', p: V(9.75, 1.35, -.75), cam: [V(9.1, 2.25, 1.35), V(9.75, .85, -.8)] },
  { id: 'G08', p: V(-12.9, 1.55, -1.2), cam: [V(-11.4, 1.7, .9), V(-12.8, .9, -1.3)] },
  { id: 'G09', p: V(-8.1, 2.2, -.6), cam: [V(-6.4, 1.85, 1.7), V(-8.1, 1.1, -.6)] },
  { id: 'G10', p: V(-.25, 1.15, -.55), cam: [V(1.05, 1.62, .55), V(.2, .9, -.75)] },
  { id: 'G11', p: V(-9.7, 1.2, -.8), cam: [V(-8.9, 1.5, .5), V(-9.7, .95, -.85)] }
];
const matAnillo = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, color: { value: new THREE.Color(0xf3c318) } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float t; uniform vec3 color; varying vec2 vUv;
    void main(){ float r = length(vUv);
      float aro = smoothstep(.62, .68, r) * smoothstep(.80, .74, r);
      float pt = smoothstep(.26, .18, r);
      float ph = fract(t * .55); float onda = smoothstep(.04, 0., abs(r - mix(.5, 1.0, ph))) * (1. - ph);
      float a = aro + pt + onda * .9;
      gl_FragColor = vec4(color * 2.2, a * .95); }`
});
function construirHotspots() {
  const geo = new THREE.PlaneGeometry(.34, .34);
  const cont = $('#p3d-hot');
  for (const h of HS) {
    const d = HALL[h.id]; if (!d) continue;
    const m = new THREE.Mesh(geo, matAnillo.clone()); m.position.copy(h.p); m.renderOrder = 20; scene.add(m); h.mesh = m;
    const b = document.createElement('button'); b.className = 'p3d-hs'; b.type = 'button';
    b.innerHTML = `<span class="p3d-hs-n">${h.id}</span><span class="p3d-hs-t">${d.titulo}</span>`;
    b.setAttribute('aria-label', `${h.id}: ${d.titulo}`);
    b.addEventListener('click', () => abrirHallazgo(h));
    cont.appendChild(b); h.btn = b;
  }
}
const _v = new THREE.Vector3();
function actualizarHotspots(t) {
  const W = innerWidth, H = innerHeight, mostrar = S.modo === 'libre';
  for (const h of HS) {
    if (!h.mesh) continue;
    h.mesh.quaternion.copy(camera.quaternion);
    const visto = S.vistos.has(h.id);
    h.mesh.material.uniforms.t.value = t + h.p.x;
    h.mesh.material.uniforms.color.value.set(visto ? 0xbfc6cf : 0xf3c318);
    const dist = camera.position.distanceTo(h.p);
    h.mesh.scale.setScalar(clamp(dist / 6, .45, 1.6));
    h.mesh.visible = mostrar && dist < 22;
    _v.copy(h.p).project(camera);
    const dentro = _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 && dist < 22;
    if (!mostrar || !dentro) { h.btn.classList.add('fuera'); h.btn.tabIndex = mostrar ? 0 : -1; if (!mostrar) h.btn.tabIndex = -1; }
    else h.btn.classList.remove('fuera');
    if (mostrar) h.btn.tabIndex = 0;
    h.btn.classList.toggle('visto', visto);
    h.btn.style.transform = `translate(${(_v.x * .5 + .5) * W}px, ${(-_v.y * .5 + .5) * H}px)`;
  }
}

/* ───────────────────────── Vuelos de cámara ───────────────────────── */
const vuelo = { on: false };
function volar(p, t, dur = 1.7, fin = null, alza = .35) {
  controls.enabled = false;
  if (RM) dur = .001;
  Object.assign(vuelo, { on: true, u: 0, dur, p0: camera.position.clone(), t0: controls.target.clone(), p1: p.clone(), t1: t.clone(), fin, alza });
}
function actualizarVuelo(dt) {
  if (!vuelo.on) return;
  vuelo.u = Math.min(1, vuelo.u + dt / vuelo.dur);
  const e = easeIO(vuelo.u);
  camera.position.lerpVectors(vuelo.p0, vuelo.p1, e); camera.position.y += Math.sin(Math.PI * e) * vuelo.alza * vuelo.p0.distanceTo(vuelo.p1) * .15;
  controls.target.lerpVectors(vuelo.t0, vuelo.t1, e);
  camera.lookAt(controls.target);
  if (vuelo.u >= 1) { vuelo.on = false; const f = vuelo.fin; vuelo.fin = null; if (f) f(); }
}

/* Intro: travelling desde la entrada de la nave hasta la estación 50 */
const VISTA = { p: V(4.1, 3.0, 4.5), t: V(-.6, .95, -1.35) };
const intro = { on: false };
function iniciarIntro() {
  S.modo = 'intro'; document.body.classList.add('en-intro');
  if (RM) { terminarIntro(); return; }
  intro.curva = new THREE.CatmullRomCurve3([V(-25, 6.8, 15), V(-17, 5.6, 8.5), V(-7, 3.4, 4.4), V(.8, 2.9, 5.0), VISTA.p.clone()], false, 'centripetal');
  intro.mira = new THREE.CatmullRomCurve3([V(-8, 2.0, -3), V(-5, 1.6, -2), V(-2.5, 1.2, -1.6), V(-1.2, 1.0, -1.4), VISTA.t.clone()], false, 'centripetal');
  Object.assign(intro, { on: true, u: 0, dur: 7.2 });
  $('#p3d-intro').hidden = false;
}
function terminarIntro() {
  intro.on = false; document.body.classList.remove('en-intro'); $('#p3d-intro').hidden = true;
  camera.position.copy(VISTA.p); controls.target.copy(VISTA.t); camera.lookAt(VISTA.t);
  S.modo = 'libre'; controls.enabled = true;
  post.u.negro.value = 0;
  anunciar('Recorrido libre. Arrastra para girar, rueda o pellizca para acercarte, clic en el piso para caminar. Los anillos amarillos son hallazgos.');
}
function actualizarIntro(dt) {
  if (!intro.on) return;
  if (!(dt >= 0) || !intro.curva) return;
  intro.u = Math.min(1, intro.u + dt / intro.dur);
  const e = easeIO(intro.u);
  camera.position.copy(intro.curva.getPoint(e)); const m = intro.mira.getPoint(e); controls.target.copy(m); camera.lookAt(m);
  post.u.negro.value = 1 - clamp(intro.u * 4, 0, 1);
  if (intro.u >= 1) terminarIntro();
}

/* ───────────────────────── Tarjeta de hallazgo ───────────────────────── */
let volverA = null;
function nombre(q) { return (CASO.personajes[q] || {}).nombre || q; }
function abrirHallazgo(h) {
  if (S.modo !== 'libre' && S.modo !== 'foco') return;
  const d = HALL[h.id];
  if (S.modo === 'libre') volverA = { p: camera.position.clone(), t: controls.target.clone() };
  S.modo = 'foco'; S.foco = h; S.vistos.add(h.id); pintarContador();
  volar(h.cam[0], h.cam[1], 1.6);
  LUZ.foco.position.copy(h.cam[0]).lerp(h.cam[1], -.4).add(V(0, 1.6, 0)); LUZ.foco.target.position.copy(h.cam[1]);
  const tj = $('#p3d-tarjeta');
  const obs = d.obs[String(S.turno)] || d.obs['1'];
  const cl = S.clasif[h.id];
  tj.innerHTML = `
    <div class="p3d-tj-cab"><span class="p3d-chip">${h.id}</span><span class="p3d-tj-est">${estNombre(d.estacion)}</span>
      <button class="p3d-x" type="button" aria-label="Cerrar hallazgo" data-cerrar>×</button></div>
    <h2 id="p3d-tj-tit">${d.titulo}</h2>
    <p class="p3d-obs"><b>Lo que ves · ${S.turno === 2 ? '2.º turno, 4:00 p.m.' : '1.er turno, 10:00 a.m.'}</b>${obs}</p>
    <figure class="p3d-dice"><blockquote>«${d.dice.frase}»</blockquote><figcaption>— ${nombre(d.dice.quien)}</figcaption></figure>
    <p class="p3d-preg">Lo que dice ${nombre(d.dice.quien)}, ¿es hecho, opinión o supuesto?</p>
    <div class="p3d-hos" role="group" aria-label="Clasificar la frase">
      ${[['H', 'Hecho'], ['O', 'Opinión'], ['S', 'Supuesto']].map(([k, t]) => `<button type="button" class="p3d-b" data-hos="${k}" aria-pressed="${cl === k}">${k} · ${t}</button>`).join('')}
    </div>
    <p class="p3d-fb" aria-live="polite"></p>
    <details class="p3d-medir"><summary>¿Cómo lo medirías?</summary><p>${d.medir}</p></details>
    ${FAC ? `<p class="p3d-fac">Clave facilitador: <b>${d.real ? 'pertenece a la cadena' : 'pista falsa'}</b> · ${d.rol}</p>` : ''}
    <button type="button" class="p3d-b prim" data-cerrar>Volver al recorrido <kbd>Esc</kbd></button>`;
  tj.hidden = false; requestAnimationFrame(() => tj.classList.add('abierta'));
  tj.querySelectorAll('[data-cerrar]').forEach(b => b.addEventListener('click', cerrarHallazgo));
  tj.querySelectorAll('[data-hos]').forEach(b => b.addEventListener('click', () => clasificar(h.id, b.dataset.hos)));
  if (cl) mostrarFB(h.id, cl);
  tj.querySelector('h2').setAttribute('tabindex', '-1'); tj.querySelector('h2').focus({ preventScroll: true });
}
function clasificar(id, k) {
  S.clasif[id] = k;
  $('#p3d-tarjeta').querySelectorAll('[data-hos]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.hos === k)));
  mostrarFB(id, k);
}
function mostrarFB(id, k) {
  const d = HALL[id], ok = d.tipo === k, fb = $('#p3d-tarjeta .p3d-fb');
  fb.className = 'p3d-fb ' + (ok ? 'ok' : 'no');
  fb.innerHTML = `<b>${ok ? 'Correcto.' : 'Revisa:'}</b> ${d.porque}`;
}
function estNombre(e) { const x = (CASO.estaciones || []).find(s => s.id === e); return x ? (x.num === 'B' ? x.nombre : `Estación ${x.num} · ${x.nombre}`) : ''; }
function cerrarHallazgo() {
  const tj = $('#p3d-tarjeta'); tj.classList.remove('abierta'); setTimeout(() => { if (!S.foco) tj.hidden = true; }, 250);
  const h = S.foco; S.foco = null;
  const v = volverA || VISTA;
  volar(v.p, v.t, 1.4, () => { S.modo = 'libre'; controls.enabled = true; if (h && h.btn) h.btn.focus({ preventScroll: true }); });
  S.modo = 'volviendo';
}

/* ───────────────────────── Turno ───────────────────────── */
function setTurno(n) {
  if (S.turno === n || !beto) return;
  S.turno = n; S.kObj = n === 2 ? 1 : 0;
  S.simT = n === 2 ? 16 * 3600 + 8 * 60 : 10 * 3600 + 4 * 60;
  nuevoObjetivo();
  document.querySelectorAll('[data-turno]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.turno === n)));
  document.body.dataset.turno = n;
  beto.g.visible = n === 2; op30.g.visible = n === 1;
  L2.carro.registro = []; pintarRegistro();
  if (!CINE.on) reiniciarEstacion(n === 2 ? 4.5 : 1.2);
  sincronizarOperadores();
  anunciar(n === 2 ? 'Segundo turno, 4 de la tarde: 29 grados, extractor apagado.' : 'Primer turno, 10 de la mañana: 22 grados, extractor girando.');
  if (S.foco) abrirHallazgo(S.foco);
}
const C1 = { lamp: new THREE.Color(0xeaf2ff), sky: new THREE.Color(0xdfe9f5), key: new THREE.Color(0xf4f6ff), fog: new THREE.Color(0x343b45), vent: new THREE.Color(0xcfe2ff).multiplyScalar(2.4), haz: new THREE.Color(.9, .95, 1) };
const C2 = { lamp: new THREE.Color(0xffc477), sky: new THREE.Color(0xf0d2a4), key: new THREE.Color(0xffd29a), fog: new THREE.Color(0x40352b), vent: new THREE.Color(0xffb35c).multiplyScalar(2.8), haz: new THREE.Color(1, .82, .55) };
const _c = new THREE.Color();
let omega = 0;
function aplicarTurno(dt) {
  const vel = RM ? 100 : .55;
  S.k += clamp(S.kObj - S.k, -dt * vel, dt * vel);
  const k = suave(S.k);
  for (const s of LUZ.spots) { s.color.lerpColors(C1.lamp, C2.lamp, k); s.intensity = lerp(70, 62, k); }
  LUZ.hemi.color.lerpColors(C1.sky, C2.sky, k); LUZ.hemi.intensity = lerp(.6, .52, k);
  LUZ.key.color.lerpColors(C1.key, C2.key, k); LUZ.key.intensity = lerp(2.3, 1.9, k);
  LUZ.sol.intensity = lerp(0, 1.1, k);
  scene.fog.color.lerpColors(C1.fog, C2.fog, k); scene.background.copy(scene.fog.color);
  mat.ventana.color.lerpColors(C1.vent, C2.vent, k);
  matHaz.uniforms.color.value.lerpColors(C1.haz, C2.haz, k); matHaz.uniforms.fuerza.value = lerp(.07, .1, k);
  if (polvo) polvo.material.uniforms.k.value = lerp(.8, 1.35, k);
  mat.luz.color.copy(_c.lerpColors(new THREE.Color(1, 1, 1), new THREE.Color(1, .78, .5), k)).multiplyScalar(9);
  post.u.calor.value = RM ? 0 : k;
  // termómetro
  const T = temp(), a = Math.PI * .75 + Math.PI * 1.5 * T / 50;
  L2.aguja.rotation.z = -a;
  // extractor: gira lento con bamboleo (balero dañado) en 1.er turno, parado en 2.º
  const wObj = S.turno === 1 ? 7.5 : 0;
  omega += (wObj - omega) * Math.min(1, dt * (wObj > omega ? .8 : .35));
  L2.aspas.rotation.z -= omega * dt;
  L2.aspas.position.x = Math.sin(S.t * 31) * .002 * (omega / 7.5);
  L2.tag.rotation.z = Math.sin(S.t * 2.1) * .05 * (omega / 7.5 + .15);
  // manómetro (G11): oscila dentro de la franja verde
  L2.agujaMan.rotation.z = -(Math.PI * .75 + Math.PI * 1.5 * (22 + Math.sin(S.t * 3.3) * .9 + Math.sin(S.t * 7.1) * .4) / 50);
}

/* ───────────────────────── HUD ───────────────────────── */
const fmt = m => { const s = Math.max(0, Math.round(m * 60)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function hora(seg) { let h = Math.floor(seg / 3600) % 24, m = Math.floor(seg / 60) % 60; const pm = h >= 12; const h12 = ((h + 11) % 12) + 1; return `${h12}:${String(m).padStart(2, '0')} ${pm ? 'p.m.' : 'a.m.'}`; }
function pintarContador() { $('#p3d-cuenta').textContent = `${S.vistos.size}/${HS.length}`; }
function pintarRegistro() {
  const ul = $('#p3d-registro'); if (!ul) return;
  ul.innerHTML = L2.carro.registro.map(r => `<li class="${r.fuera ? 'fuera' : r.corto ? 'corto' : 'ok'}">${fmt(r.min)}</li>`).join('');
}
let ultHUD = 0;
function actualizarHUD(t) {
  if (t - ultHUD < .1) return; ultHUD = t;
  const min = L2.carro.t / 60, [w0, w1] = ventana(temp());
  const est = L2.carro.estado !== 'listo' ? 'cambio' : min > w1 ? 'fuera' : min < w0 ? 'corto' : 'ok';
  $('#p3d-crono').textContent = L2.carro.estado !== 'listo' ? '—:—' : fmt(min);
  $('#p3d-crono-box').dataset.estado = est;
  $('#p3d-ventana').textContent = `ventana ${w0.toFixed(1).replace('.0', '')}–${w1.toFixed(1).replace('.0', '')} min a ${Math.round(temp())} °C`;
  $('#p3d-hora').textContent = hora(S.simT);
  $('#p3d-escala').textContent = `×${S.escala}`;
  // etiqueta flotante sobre el carrito
  const tag = $('#p3d-tag-carro');
  _v.copy(L2.carro.g.position).add(V(0, .02, .75)).project(camera);
  const vis = S.modo === 'libre' && _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
  tag.classList.toggle('fuera', !vis); tag.dataset.estado = est;
  tag.style.transform = `translate(${(_v.x * .5 + .5) * innerWidth}px, ${(-_v.y * .5 + .5) * innerHeight}px)`;
  tag.querySelector('b').textContent = L2.carro.estado !== 'listo' ? 'llega carrito' : fmt(min);
  const ult = L2.carro.registro[0];
  tag.querySelector('span').textContent = `${L2.carro.paneles.length} paneles` + (ult ? ` · última ${fmt(ult.min)}` : '');
}
function anunciar(t) { const a = $('#p3d-aviso'); a.textContent = ''; setTimeout(() => { a.textContent = t; }, 30); }

/* ───────────────────────── Cinemática "Ver escena" ───────────────────────── */
const CINE = { on: false };
const ROSA_C = '#ff8f8f';
const PLANOS = [
  { dur: 5.2, de: [V(-8.5, 3.9, 4.2), V(-1.0, 1.1, -1.4)], a: [V(-3.6, 2.5, 3.4), V(-.3, 1.0, -1.4)], fov: 40, rot: 'L2 · 2.º turno · 4:12 p.m. · 29 °C', corte: 'fundido' },
  { dur: 6.8, de: [V(4.7, 1.6, -1.05), V(.3, 1.05, -1.8)], a: [V(4.05, 1.52, -1.15), V(.3, 1.1, -1.8)], fov: 34, sub: ['rosa', 'En la tarde sí hace mucho calor aquí. A veces huele fuerte a solvente.'], habla: true, corte: 'corte' },
  { dur: 5.6, de: [V(1.55, 1.62, -1.45), V(1.9, 1.66, -2.6)], a: [V(1.7, 1.68, -1.72), V(1.92, 1.68, -2.6)], fov: 32, sub: ['rosa', 'Hay un termómetro en la pared de laminado. Léanlo en mi turno.'], habla: true, corte: 'corte' },
  { dur: 7.2, de: [V(-.2, 1.3, 1.0), V(-2.1, .8, -1.35)], a: [V(-.7, 1.75, 1.45), V(-2.0, .8, -1.35)], fov: 40, sub: ['rosa', 'En mi turno el carrito se queda de siete a nueve minutos antes de que yo lo lamine. Nadie lo mide.'], habla: true, corte: 'fundido', carroMin: 7.6 }
];
const FINALES = {
  A: { de: [V(-4.0, 2.1, 1.0), V(-1.8, .9, -1.45)], a: [V(-3.6, 2.9, 1.9), V(-1.6, .85, -1.45)], sub: ['coach', 'Buena elección: la espera del carrito es la variable de la causa directa. Cronométrala: 7–9 min contra una ventana de 2–4 min a 29 °C (E06).'], carroMin: 8.3 },
  B: { de: [V(2.3, 1.8, -1.6), V(1.95, 1.66, -2.6)], a: [V(2.0, 1.7, -1.9), V(1.95, 1.65, -2.6)], sub: ['coach', 'Útil, pero es un agravante. La temperatura importa por lo que le hace a la ventana del adhesivo: ¿cuánto espera el carrito a 29 °C?'] },
  C: { de: [V(.95, 1.25, -.1), V(.3, .9, -.75)], a: [V(.7, 1.15, -.3), V(.2, .9, -.75)], sub: ['coach', 'Pista falsa: un rodillo gastado dejaría la burbuja a lo largo y al instante. Aquí sale en la esquina de la manija y horas después (G10).'] }
};
function iniciarCine() {
  if (S.modo === 'cine' || S.modo === 'carga') return;
  if (S.foco) { $('#p3d-tarjeta').hidden = true; S.foco = null; }
  volverA = { p: camera.position.clone(), t: controls.target.clone() };
  S.modo = 'cine'; controls.enabled = false; vuelo.on = false;
  setTurno(2); S.k = RM ? 1 : S.k;
  document.body.classList.add('en-cine');
  $('#p3d-decision').hidden = true;
  CINE.on = true; CINE.i = -1; CINE.u = 0; CINE.fin = null;
  // Rosa a la mesa, mirando a cámara
  gen50 = null; quitarCargas(); op50.g.position.copy(P.rosa); op50.g.rotation.y = ANG_MESA; op50.dest = null; op50.play('idle');
  if (!mesaPanel) { const p = crearPanel(true); ponerEnMesa(p); }
  siguientePlano();
}
function quitarCargas() {
  for (const a of [op50, op50b]) { a.carga = null; a.habla = 0; a.g.children.slice().forEach(c => { if (c.userData.vin) a.g.remove(c); }); }
}
function siguientePlano() {
  CINE.i++; CINE.u = 0;
  const pl = PLANOS[CINE.i];
  if (!pl) { mostrarDecision(); return; }
  aplicarPlano(pl);
}
function aplicarPlano(pl) {
  CINE.pl = pl;
  const fundido = pl.corte === 'fundido' && !RM;
  CINE.fundido = fundido ? .45 : 0;
  camera.fov = fovPara(pl.fov || 38); camera.updateProjectionMatrix();
  camera.position.copy(pl.de[0]); camera.lookAt(pl.de[1]); controls.target.copy(pl.de[1]);
  if (pl.carroMin) { L2.carro.t = pl.carroMin * 60; L2.carro.estado = 'listo'; }
  const sub = $('#p3d-subs'), rot = $('#p3d-rotulo');
  if (pl.sub) { const [q, t] = pl.sub; sub.innerHTML = `<b style="--c:${q === 'rosa' ? ROSA_C : '#F3C318'}">${nombre(q)}</b> ${t}`; sub.hidden = false; }
  else sub.hidden = true;
  if (pl.rot) { rot.textContent = pl.rot; rot.hidden = false; } else rot.hidden = true;
  op50.habla = pl.habla ? 1 : 0;
  if (pl.habla) { const dx = pl.de[0].x - op50.g.position.x, dz = pl.de[0].z - op50.g.position.z; op50.mirar(Math.atan2(dx, dz) * .7); op50.play(CINE.i === 1 ? 'idle' : 'interact-left', { vel: .6 }); }
  else { op50.mirar(ANG_MESA); op50.play('interact-right', { vel: .9 }); }
}
function actualizarCine(dt) {
  if (!CINE.on || S.pausa) return;
  const pl = CINE.pl; if (!pl) return;
  CINE.u += dt;
  const dur = pl.dur || 7;
  const e = RM ? 1 : easeIO(Math.min(1, CINE.u / dur));
  camera.position.lerpVectors(pl.de[0], pl.a[0], e); const t = new THREE.Vector3().lerpVectors(pl.de[1], pl.a[1], e); camera.lookAt(t); controls.target.copy(t);
  // fundidos de entrada/salida
  let n = 0; if (CINE.fundido) n = Math.max(0, 1 - CINE.u / CINE.fundido);
  const sig = CINE.fin ? null : PLANOS[CINE.i + 1];
  if (!RM && (CINE.fin || (sig && sig.corte === 'fundido') || !sig)) n = Math.max(n, clamp((CINE.u - (dur - .45)) / .45, 0, 1));
  post.u.negro.value = n;
  if (pl.carroMin) { const [w0, w1] = ventana(temp()); $('#p3d-rotulo').textContent = `⏱ Espera del carrito ${fmt(L2.carro.t / 60)} · ventana a ${Math.round(temp())} °C: ${w0}–${w1} min`; $('#p3d-rotulo').hidden = false; }
  if (CINE.u >= dur) { if (CINE.fin) terminarCine(); else siguientePlano(); }
}
function mostrarDecision() {
  S.pausa = true; post.u.negro.value = .45; $('#p3d-subs').hidden = true; $('#p3d-rotulo').hidden = true;
  const d = $('#p3d-decision'); d.hidden = false;
  d.querySelector('button').focus({ preventScroll: true });
}
function decidir(k) {
  $('#p3d-decision').hidden = true; S.pausa = false;
  const f = FINALES[k]; CINE.fin = k;
  aplicarPlano({ ...f, dur: 7.5, fov: 36, corte: 'fundido', habla: false });
  if (k === 'A') { S.objetivo = 0; reiniciarRutina(); } // Rosa toma el carrito en cuadro
}
function terminarCine() {
  CINE.on = false; S.pausa = false; document.body.classList.remove('en-cine');
  $('#p3d-subs').hidden = true; $('#p3d-rotulo').hidden = true; $('#p3d-decision').hidden = true;
  camera.fov = fovPara(42); camera.updateProjectionMatrix(); post.u.negro.value = 0;
  op50.habla = 0; reiniciarEstacion(4.5);
  const v = volverA || VISTA; camera.position.copy(v.p); controls.target.copy(v.t); camera.lookAt(v.t);
  S.modo = 'libre'; controls.enabled = true; $('#p3d-btn-cine').focus({ preventScroll: true });
}
function saltarCine() { if (!CINE.on) return; CINE.fin = CINE.fin || 'x'; terminarCine(); }

/* ───────────────────────── Caminar con clic en el piso ───────────────────────── */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let down = null;
lienzo.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
lienzo.addEventListener('pointerup', e => {
  if (!down || S.modo !== 'libre') return;
  const mov = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (mov > 6 || dt > 450) return;
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  // primero los anillos
  const hs = HS.filter(h => h.mesh && h.mesh.visible).map(h => h.mesh);
  const hit = ray.intersectObjects(hs, false)[0];
  if (hit) { abrirHallazgo(HS.find(h => h.mesh === hit.object)); return; }
  const p = ray.intersectObject(scene.getObjectByName('piso'), false)[0];
  if (!p) return;
  const dest = p.point.clone(); dest.y = 1.0; dest.clamp(LIM.min, LIM.max);
  const delta = dest.clone().sub(controls.target);
  volar(camera.position.clone().add(delta), dest, 1.1, () => { controls.enabled = true; S.modo = 'libre'; }, .1);
  S.modo = 'caminando';
  mostrarPisada(p.point);
});
const pisada = new THREE.Mesh(new THREE.RingGeometry(.18, .24, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf3c318, transparent: true, toneMapped: false, depthWrite: false }));
pisada.visible = false; pisada.userData.din = true; scene.add(pisada);
function mostrarPisada(p) { pisada.position.set(p.x, .01, p.z); pisada.visible = true; pisada.userData.t = 0; }

/* ───────────────────────── Bucle ───────────────────────── */
let offX = 0, offY = 0, cuadro = 0, tPrev = performance.now(), fpsN = 0, fpsT = 0, fps = 60, bajo = 0;
/* en vertical (móvil) se abre el campo de visión para no perder la estación por los lados */
const fovPara = b => { const a = innerWidth / innerHeight; return a >= 1 ? b : Math.min(78, b / Math.sqrt(a)); };
function resize() {
  const w = innerWidth, h = innerHeight;
  if (!prManual && !resize.bajado) PR = prPara();
  renderer.setPixelRatio(PR); renderer.setSize(w, h, false);
  post.setSize(w, h, PR);
  if (polvo) polvo.material.uniforms.px.value = PR * h / 900;
  camera.aspect = w / h; camera.fov = fovPara(CINE.on && CINE.pl ? CINE.pl.fov || 38 : 42); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

function paso(dtReal) {
  const dt = Math.min(dtReal, 1 / 20);
  S.t += dt;
  const sdt = S.pausa ? 0 : dt * S.escala;
  if (!S.pausa) S.simT += sdt;
  aplicarTurno(dt);
  actualizarIntro(dt); actualizarVuelo(dt); actualizarCine(dt);
  if (!S.pausa) {
    if (gen50) gen50.next(dt);
    sincronizarOperadores();
    for (const a of [op50, op50b, beto, op30, lupita, caminante]) a.update(dt, S.t);
    if (gen50 || CINE.on) actualizarCarro(dt, CINE.on ? (CINE.pl && CINE.pl.carroMin ? dt * 8 : 0) : sdt);
    actualizarBanda(dt); actualizarCaminante(dt);
  }
  if (controls.enabled && !vuelo.on) controls.update();
  if (controls.enabled) { controls.target.clamp(LIM.min, LIM.max); }
  if (polvo) polvo.material.uniforms.t.value = S.t;
  if (pisada.visible) { pisada.userData.t += dt; const u = pisada.userData.t; pisada.scale.setScalar(1 + u * 1.5); pisada.material.opacity = 1 - u; if (u > 1) pisada.visible = false; }
  // foco del hallazgo: luz de acento y oscurecido del resto
  const enFoco = S.modo === 'foco' && S.foco;
  post.u.oscuro.value += ((enFoco ? 1 : 0) - post.u.oscuro.value) * Math.min(1, dt * 4);
  const iFoco = enFoco ? 1.1 * Math.pow(LUZ.foco.position.distanceTo(LUZ.foco.target.position), 1.4) : 0;
  LUZ.foco.intensity += (iFoco - LUZ.foco.intensity) * Math.min(1, dt * 4);
  if (enFoco) { _v.copy(S.foco.cam[1]).project(camera); post.u.foco.value.set(_v.x * .5 + .5, _v.y * .5 + .5); }
  post.u.cine.value += ((CINE.on ? 1 : 0) - post.u.cine.value) * Math.min(1, dt * 3);
  // con la tarjeta abierta, el encuadre se corre a la izquierda para que el objeto no quede bajo la tarjeta
  const conTj = (S.modo === 'foco' || S.modo === 'volviendo') && S.foco, ancho = innerWidth > 900;
  const offObj = conTj && ancho ? Math.min(220, innerWidth * .17) : 0, offObjY = conTj && !ancho ? innerHeight * .2 : 0;
  offX += (offObj - offX) * Math.min(1, dt * 3.5); offY += (offObjY - offY) * Math.min(1, dt * 3.5);
  if (Math.abs(offX) > .5 || Math.abs(offY) > .5) camera.setViewOffset(innerWidth, innerHeight, offX, offY, innerWidth, innerHeight); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  actualizarHotspots(S.t); actualizarHUD(S.t);
  renderer.shadowMap.needsUpdate = (++cuadro % 2 === 0) || vuelo.on || CINE.on;
  post.render(scene, camera, S.t);
}
function bucle(now) {
  requestAnimationFrame(bucle);
  const dt = (now - tPrev) / 1000; tPrev = now;
  paso(dt);
  // medición de fps y resolución dinámica (solo baja)
  fpsN++; fpsT += dt;
  if (fpsT >= 1) {
    fps = fpsN / fpsT; fpsN = 0; fpsT = 0; window.__p3d.fps = fps;
    if (document.visibilityState === 'visible' && fps < 45 && S.modo !== 'carga') { if (++bajo >= 2 && PR > .7) { PR = Math.max(.7, PR - .15); resize.bajado = true; resize(); bajo = 0; } }
    else bajo = 0;
  }
}

/* Caminante del pasillo (Marcos, supervisor) */
const ruta = { i: 0, pausa: 0, pts: [V(-13, 0, 2.3), V(10, 0, 2.3)] };
function actualizarCaminante(dt) {
  const a = caminante;
  if (a.moviendo) return;
  if (ruta.pausa > 0) { ruta.pausa -= dt; if (ruta.pausa <= 0) { ruta.i = 1 - ruta.i; a.ir(ruta.pts[ruta.i]); } return; }
  ruta.pausa = 2.5; a.play(Math.random() < .5 ? 'idle' : 'emote-yes');
}

/* ───────────────────────── Arranque ───────────────────────── */
async function cargar() {
  const man = new THREE.LoadingManager();
  const barra = $('#p3d-carga-barra');
  man.onProgress = (u, n, total) => { barra.style.width = Math.round(n / total * 100) + '%'; };
  const L = new GLTFLoader(man);
  const fab = ['machine', 'machine-window', 'robot-arm-a', 'scanner-high', 'hopper-high-round', 'conveyor-long-stripe-sides', 'box-large', 'box-wide', 'box-small', 'cone', 'warning-traffic'];
  const per = ['female-e', 'female-f', 'male-b', 'male-e', 'worker', 'female-c'];
  const ps = [];
  const F = {}, C = {};
  fab.forEach(n => ps.push(L.loadAsync(`modelos/fabrica/${n}.glb`).then(g => { F[n] = g; })));
  per.forEach(n => ps.push(L.loadAsync(`modelos/personajes/character-${n}.glb`).then(g => { C[n] = g; })));
  await Promise.all(ps);
  return { F, C };
}
function anunciarError(e) {
  console.error(e);
  const f = $('#p3d-sin-webgl'); f.hidden = false; f.querySelector('p').textContent = 'No se pudo iniciar la escena 3D en este equipo.';
}
async function iniciar() {
  geosPanel();
  construirNave(); construirPiso(); construirLuces(); construirLinea(); agruparEstaticos(); construirHaces(); construirPolvo();
  resize();
  const { F, C } = await cargar();
  construirFondo(F);
  const look = q => (CASO.personajes[q] || {}).look || {};
  op50 = new Actor(C['female-e'], { color: look('rosa').camisa || '#D8343A', nombre: 'Rosa' });
  op50b = new Actor(C['male-b'], { color: '#3E6E9C', nombre: 'Operador 1.er turno' });
  beto = new Actor(C['worker'], { color: look('beto').camisa || '#D8343A', nombre: 'Beto' });
  op30 = new Actor(C['female-c'], { color: '#59616D', nombre: 'Operadora 1.er turno' });
  lupita = new Actor(C['female-f'], { color: look('lupita').camisa || '#2E9461', nombre: 'Lupita' });
  caminante = new Actor(C['male-e'], { color: look('marcos').camisa || '#2D4E7E', nombre: 'Marcos' });
  proxyIr();
  for (const a of [op50, op50b]) { a.g.position.copy(P.rosa); a.g.rotation.y = ANG_MESA; a.play('idle'); }
  for (const a of [beto, op30]) { a.g.position.set(-8.1, 0, -.55); a.g.rotation.y = Math.PI; a.play('interact-right', { vel: .8 }); }
  lupita.g.position.set(9.75, 0, -1.6); lupita.g.rotation.y = 0; lupita.play('interact-left', { vel: .6 });
  caminante.g.position.copy(ruta.pts[0]); caminante.vel = 1.05; caminante.ir(ruta.pts[1]);
  // estado inicial: una pieza laminada en la mesa, un par en la banda, el carrito ya esperando
  ponerEnMesa(crearPanel(true));
  for (const x of [2.6, 4.4, 6.7]) { const p = crearPanel(true); p.rotation.x = -Math.PI / 2; p.position.set(x, P.alto + .02, P.bandaZ); scene.add(p); enBanda.push(p); }
  L2.carro.t = 4.5 * 60;
  beto.g.visible = true; op30.g.visible = false;
  document.body.dataset.turno = 2;
  construirHotspots(); pintarContador(); pintarRegistro();
  reiniciarRutina();
  $('#p3d-carga').classList.add('lista'); setTimeout(() => { $('#p3d-carga').hidden = true; }, 600);
  window.__p3d.listo = true;
  iniciarIntro();
  tPrev = performance.now(); requestAnimationFrame(bucle);
}

/* ───────────────────────── Interfaz ───────────────────────── */
document.querySelectorAll('[data-turno]').forEach(b => b.addEventListener('click', () => setTurno(+b.dataset.turno)));
$('#p3d-btn-cine').addEventListener('click', iniciarCine);
$('#p3d-saltar').addEventListener('click', () => { if (intro.on) terminarIntro(); });
$('#p3d-saltar-cine').addEventListener('click', saltarCine);
$('#p3d-btn-vista').addEventListener('click', () => { if (S.modo === 'libre') volar(VISTA.p, VISTA.t, 1.6, () => { controls.enabled = true; S.modo = 'libre'; }); });
document.querySelectorAll('#p3d-decision [data-op]').forEach(b => b.addEventListener('click', () => decidir(b.dataset.op)));
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  if (e.key === 'Escape') { if (intro.on) terminarIntro(); else if (CINE.on && !S.pausa) saltarCine(); else if (S.modo === 'foco') cerrarHallazgo(); }
  else if (intro.on && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); terminarIntro(); }
  else if (e.key === 't' || e.key === 'T') { if (S.modo !== 'cine') setTurno(S.turno === 2 ? 1 : 2); }
  else if (e.key === 'v' || e.key === 'V') iniciarCine();
});
lienzo.addEventListener('click', () => { if (intro.on && intro.u > .08) terminarIntro(); });

/* API de prueba (capturas deterministas) */
window.__p3d = {
  fps: 0, listo: false, S, camera, controls, post, L2, scene, renderer, LUZ, get polvo() { return polvo; }, actores: () => ({ op50, op50b, beto, op30, lupita, caminante }),
  paso: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) paso(dt); },
  vista: (p, t) => { vuelo.on = false; camera.position.set(...p); controls.target.set(...t); camera.lookAt(controls.target); },
  turno: setTurno, cine: iniciarCine, decidir, abrir: id => abrirHallazgo(HS.find(h => h.id === id)), cerrar: cerrarHallazgo,
  saltarIntro: () => { if (intro.on) terminarIntro(); }, info: () => renderer.info.render,
  bench: (n = 60) => { const gl = renderer.getContext(), px = new Uint8Array(4); paso(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) { paso(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t0) / n; },
  pr: v => { if (v) { PR = v; prManual = true; resize(); } return PR; }, gpu: GPU,
  bench2: (n = 60) => { const gl = renderer.getContext(), px = new Uint8Array(4); paso(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) paso(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; }
};

iniciar().catch(anunciarError);
