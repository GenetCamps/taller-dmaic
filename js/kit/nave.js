/* Kit 3D de la academia. Nave industrial paramétrica con turnos.
   crearNave(mundo, opciones) arma piso, muros de lámina, ventanales, techo con armaduras, columnas, lámparas,
   ductos, portones, pasillos, zonas, letreros, relleno de fondo (racks, otra línea, tarimas), luces, haces y polvo.
   nave.ponerTurno(1 | 2 | 3, { transicion }) anima color e intensidad de todo: frío y claro, ámbar, nocturno.

   Ejes: x a lo largo de la línea, z hacia la cámara, y arriba. La nave va de -ancho/2 a +ancho/2 en x. */
import * as THREE from 'three';
import { mat, TX, luz as matLuz, pintado, color } from './materiales.js';
import { V, M, caja, cil, plano, instancias, unir, grupo, letrero as piezaLetrero, zonaPiso, pasillo as piezaPasillo, cargarProps, prop, fusionarEstaticos, etiqueta } from './piezas.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, PI = Math.PI;
const suave = t => t * t * (3 - 2 * t);

/* Los tres turnos. Puedes editar nave.turnos[n] o pasar un objeto propio a ponerTurno(). */
export const TURNOS = {
  1: { nombre: 'Primer turno', hora: 10.0, lamp: '#eaf2ff', lampI: 74, cielo: '#dfe9f5', suelo: '#4a4640', hemiI: .54, key: '#f4f6ff', keyI: 2.3, sol: '#ffb060', solI: 0,
    niebla: '#343b45', vent: '#cfe2ff', ventI: 2.4, exterior: '#dfeaff', exteriorI: 2.6, haz: '#e6f2ff', hazF: .085, polvo: .8, foco: '#ffffff', focoI: 9, env: .36,
    tinte: [1, 1, 1.01], velo: [0, 0, 0], calima: 0, rayos: 0, expo: 1 },
  2: { nombre: 'Segundo turno', hora: 16.2, lamp: '#ffbb6e', lampI: 66, cielo: '#f2c68e', suelo: '#4d4238', hemiI: .5, key: '#ffc888', keyI: 1.9, sol: '#ffab58', solI: 1.25,
    niebla: '#43362a', vent: '#ffab52', ventI: 3, exterior: '#ffb866', exteriorI: 3, haz: '#ffcf88', hazF: .15, polvo: 1.4, foco: '#ffc47a', focoI: 9, env: .36,
    tinte: [1.1, .995, .8], velo: [.026, .014, .002], calima: 1, rayos: 1, expo: 1 },
  3: { nombre: 'Tercer turno', hora: 23.5, lamp: '#fff0d6', lampI: 105, cielo: '#5a6f9c', suelo: '#1a1d24', hemiI: .15, key: '#8aa0d6', keyI: .26, sol: '#ffb060', solI: 0,
    niebla: '#0d121a', vent: '#1d2e55', ventI: .8, exterior: '#1a2a4d', exteriorI: .7, haz: '#ffeacc', hazF: .17, polvo: 1.8, foco: '#fff0d6', focoI: 12, env: .11,
    tinte: [.92, .98, 1.11], velo: [0, .002, .01], calima: 0, rayos: 0, expo: 1.05 }
};
const CLAVES_COLOR = ['lamp', 'cielo', 'suelo', 'key', 'sol', 'niebla', 'vent', 'exterior', 'haz', 'foco'];
const CLAVES_NUM = ['hora', 'lampI', 'hemiI', 'keyI', 'solI', 'ventI', 'exteriorI', 'hazF', 'polvo', 'focoI', 'env', 'calima', 'rayos', 'expo'];
function aEstado(p) { const e = {}; for (const k of CLAVES_COLOR) e[k] = color(p[k]); for (const k of CLAVES_NUM) e[k] = p[k]; e.tinte = p.tinte.slice(); e.velo = p.velo.slice(); return e; }
function mezclar(sal, a, b, k) {
  for (const c of CLAVES_COLOR) sal[c].lerpColors(a[c], b[c], k);
  for (const c of CLAVES_NUM) sal[c] = lerp(a[c], b[c], k);
  for (let i = 0; i < 3; i++) { sal.tinte[i] = lerp(a.tinte[i], b.tinte[i], k); sal.velo[i] = lerp(a.velo[i], b.velo[i], k); }
}

/* opciones (todas tienen valor por omisión):
   ancho 60, fondo 38, centroZ 2, alto 11.2
   zonaActiva { x0, x1, z0, z1 }   donde está la línea: ahí van focos, haces, polvo y sombras
   piso { tono, desgaste }
   columnas { cada, desfase, filas: [z, ...] } | false
   lamparas { xs: [...], zs: [...], y } ; focos: [[x, z], ...] (luces reales; el resto son solo campanas)
   ventanas { cada, y, ancho, alto, muros: ['fondo', 'izq', 'der'] } | false
   portones [{ muro: 'izq' | 'der' | 'fondo', pos, ancho, alto, abierto: 0..1, rotulo }]
   pasillos [{ centro, ancho, de, a, eje, color, cebra }] ; zonas [{ x0, z0, x1, z1, rotulo, ... }] ; letreros [{ num, nombre, sub, x, z, y, activo }]
   ductos true | false
   relleno { racks: true, linea: { z } | false, tarimas: [[x, z, ry], ...] | false, conos: [[x, z], ...] | false } | false
   turno 1 | 2 | 3 */
export function crearNave(mundo, o = {}) {
  const { scene, post, renderer } = mundo;
  const A = o.ancho ?? 60, F = o.fondo ?? 38, cz = o.centroZ ?? 2, H = o.alto ?? 11.2;
  const x0 = -A / 2, x1 = A / 2, z0 = cz - F / 2, z1 = cz + F / 2;
  const za = { x0: -13, x1: 11, z0: -3, z1: 6, ...(o.zonaActiva || {}) };
  const zcx = (za.x0 + za.x1) / 2, zcz = (za.z0 + za.z1) / 2;
  const g = grupo('nave', scene), est = grupo('nave-estatico', g);
  const nave = { grupo: g, ancho: A, fondo: F, alto: H, x0, x1, z0, z1, zonaActiva: za, turnos: JSON.parse(JSON.stringify(TURNOS)), turno: o.turno || 1, luces: {}, lamparas: [] };

  /* ── piso ── */
  const tp = TX.piso({ tono: (o.piso && o.piso.tono) || '#80858b', desgaste: (o.piso && o.piso.desgaste) ?? 1, mosaicos: [A / 6, F / 6] });
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(A, F), new THREE.MeshStandardMaterial({ map: tp.map, roughnessMap: tp.rough, roughness: 1, metalness: 0, envMapIntensity: .8 }));
  piso.rotation.x = -PI / 2; piso.position.set(0, 0, cz); piso.receiveShadow = true; piso.name = 'piso'; piso.userData.din = true; g.add(piso); nave.piso = piso;

  /* ── muros de lámina, zoclo y techo ── */
  const lam = TX.lamina(); lam.repeat.set(A / 2, 1);
  const mLamX = new THREE.MeshStandardMaterial({ map: lam, roughness: .6, metalness: .35 });
  const lamZ = TX.lamina(); lamZ.repeat.set(F / 2, 1);
  const mLamZ = new THREE.MeshStandardMaterial({ map: lamZ, roughness: .6, metalness: .35 });
  plano(A, H, mLamX, 0, H / 2, z0, 0, est); plano(A, H, mLamX, 0, H / 2, z1, PI, est);
  plano(F, H, mLamZ, x0, H / 2, cz, PI / 2, est); plano(F, H, mLamZ, x1, H / 2, cz, -PI / 2, est);
  caja(A, 1.1, .3, mat.gris, 0, .55, z0 + .1, est, { sombra: false }); caja(.3, 1.1, F, mat.gris, x0 + .1, .55, cz, est, { sombra: false }); caja(.3, 1.1, F, mat.gris, x1 - .1, .55, cz, est, { sombra: false });
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(A, F), mat.techo); techo.rotation.x = PI / 2; techo.position.set(0, H, cz); est.add(techo);

  /* ── ventanales altos (emisivos: dan bloom y luz de día) ── */
  const mVent = matLuz('#cfe2ff', 2.4, { niebla: true }); nave.matVentana = mVent;
  const ven = o.ventanas === false ? null : { cada: 5, y: H - 2.6, ancho: 4.2, alto: 1.5, muros: ['fondo'], ...(o.ventanas || {}) };
  const ventFondo = [];
  if (ven) {
    const vs = [], mc = [];
    const pon = (px, pz, ry) => { vs.push(M(px, ven.y, pz, ry)); for (let k = 0; k < 4; k++) { const d = -ven.ancho / 2 + k * ven.ancho / 3; mc.push(M(px + Math.cos(ry) * d, ven.y, pz - Math.sin(ry) * d, ry)); } };
    if (ven.muros.includes('fondo')) for (let x = x0 + ven.cada / 2; x < x1; x += ven.cada) { pon(x, z0 + .07, 0); ventFondo.push(x); }
    if (ven.muros.includes('izq')) for (let z = z0 + ven.cada / 2; z < z1; z += ven.cada) pon(x0 + .07, z, PI / 2);
    if (ven.muros.includes('der')) for (let z = z0 + ven.cada / 2; z < z1; z += ven.cada) pon(x1 - .07, z, -PI / 2);
    instancias(new THREE.PlaneGeometry(ven.ancho, ven.alto), mVent, vs, { padre: g, recibe: false });
    instancias(new THREE.BoxGeometry(.08, ven.alto, .06), mat.aceroOsc, mc, { padre: g });
  }

  /* ── armaduras y largueros ── */
  const arm = { cada: 8, desfase: 4, ...(o.armaduras || {}) };
  {
    const gs = [], L = F + .4;
    gs.push(new THREE.BoxGeometry(.18, .18, L).translate(0, H - 1.6, 0), new THREE.BoxGeometry(.14, .14, L).translate(0, H - .4, 0));
    for (let z = -L / 2 + .6; z < L / 2 - .6; z += 1.6) { gs.push(new THREE.BoxGeometry(.06, 1.35, .06).rotateX(.9).translate(0, H - 1.0, z), new THREE.BoxGeometry(.06, 1.2, .06).translate(0, H - 1.0, z + .8)); }
    const xs = []; for (let x = Math.ceil((x0 - arm.desfase) / arm.cada) * arm.cada + arm.desfase; x < x1; x += arm.cada) xs.push(M(x, 0, cz));
    instancias(unir(gs), mat.aceroOsc, xs, { padre: g });
    const lg = []; for (let z = z0 + 1; z <= z1; z += 4) lg.push(M(0, H - .35, z));
    instancias(new THREE.BoxGeometry(A, .12, .1), mat.aceroOsc, lg, { padre: g });
  }

  /* ── columnas I con protector de franjas ── */
  nave.columnas = [];
  if (o.columnas !== false) {
    const c = { cada: 8, desfase: 4, filas: [za.z0 - 3.2, za.z1 + 2.4], ...(o.columnas || {}) };
    const gCol = unir([new THREE.BoxGeometry(.36, H, .04).translate(0, H / 2, .17), new THREE.BoxGeometry(.36, H, .04).translate(0, H / 2, -.17), new THREE.BoxGeometry(.04, H, .34).translate(0, H / 2, 0)]);
    const ms = []; for (let x = Math.ceil((x0 + 3 - c.desfase) / c.cada) * c.cada + c.desfase; x < x1 - 3; x += c.cada) for (const z of c.filas) { ms.push(M(x, 0, z)); nave.columnas.push(V(x, 0, z)); }
    instancias(gCol, mat.aceroAzul, ms, { sombra: true, padre: g });
    const tf = TX.franjas(); tf.repeat.set(2, 2);
    instancias(new THREE.BoxGeometry(.5, 1.3, .5), new THREE.MeshStandardMaterial({ map: tf, roughness: .6 }), ms.map(m => m.clone().multiply(M(0, .65, 0))), { sombra: true, padre: g });
  }

  /* ── lámparas de campana ── */
  const lp = { y: 7.6, ...(o.lamparas || {}) };
  if (!lp.xs) { lp.xs = []; for (let x = za.x0 + .4; x <= za.x1; x += 4.5) lp.xs.push(x); }
  if (!lp.zs) lp.zs = [za.z0 - 6.5, zcz - 2.4, zcz + 3.7];
  for (const x of lp.xs) for (const z of lp.zs) nave.lamparas.push(V(x, lp.y, z));
  const mFoco = matLuz('#ffffff', 9); nave.matFoco = mFoco;
  {
    const mCamp = mat.lampara.clone(); mCamp.side = THREE.DoubleSide;
    const ms = nave.lamparas.map(p => M(p.x, p.y, p.z));
    instancias(new THREE.CylinderGeometry(.22, .5, .42, 24, 1, true).translate(0, .21, 0), mCamp, ms, { padre: g });
    instancias(new THREE.CylinderGeometry(.015, .015, H - lp.y - .6, 6).translate(0, (H - lp.y - .6) / 2 + .4, 0), mat.aceroOsc, ms, { padre: g });
    instancias(new THREE.CircleGeometry(.46, 24).rotateX(PI / 2).translate(0, .02, 0), mFoco, ms, { padre: g, recibe: false });
  }

  /* ── ductos y tubería en el techo (dan escala) ── */
  if (o.ductos !== false) {
    for (const z of [zcz - 5.7, zcz + 10]) if (z > z0 + 1 && z < z1 - 1) cil(.38, .38, A - 2, mat.inox, 0, H - 1.8, z, est, 20, { sombra: false }).rotation.z = PI / 2;
    cil(.06, .06, A - 2, mat.amarillo, 0, H - 2.6, zcz - 5.1, est, 8, { sombra: false }).rotation.z = PI / 2;
    cil(.05, .05, A - 2, mat.rojo, 0, H - 2.8, zcz - 4.9, est, 8, { sombra: false }).rotation.z = PI / 2;
  }

  /* ── portones de andén ── */
  const mExt = matLuz('#dfeaff', 2.6, { niebla: true }); nave.matExterior = mExt;
  const mResp = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: TX.halo(), transparent: true, opacity: .0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  nave.portones = [];
  for (const p of o.portones || []) {
    const P = { muro: 'izq', pos: 0, ancho: 4.4, alto: 4.6, abierto: .7, rotulo: null, ...p }, gp = grupo('porton', g);
    if (P.muro === 'izq') { gp.position.set(x0 + .06, 0, P.pos); gp.rotation.y = PI / 2; } else if (P.muro === 'der') { gp.position.set(x1 - .06, 0, P.pos); gp.rotation.y = -PI / 2; } else { gp.position.set(P.pos, 0, z0 + .06); }
    const hueco = P.alto * P.abierto;
    if (hueco > .05) { const e = plano(P.ancho, hueco, mExt, 0, hueco / 2, .01, 0, gp); e.userData.din = true; }
    // cortina seccional: paneles que suben
    const nP = 6, hp = P.alto / nP, cort = [];
    for (let i = 0; i < nP; i++) { const y = hueco + hp * (i + .5); if (y - hp / 2 < P.alto - .01) { const h = Math.min(hp - .03, P.alto - (y - hp / 2) - .02); if (h > .05) cort.push(new THREE.BoxGeometry(P.ancho, h, .06).translate(0, y - hp / 2 + h / 2 + .015, .05)); } }
    if (cort.length) { const c = new THREE.Mesh(unir(cort), mat.grisClaro); c.castShadow = true; c.receiveShadow = true; gp.add(c); }
    const marco = [new THREE.BoxGeometry(.22, P.alto + .3, .22).translate(-P.ancho / 2 - .11, (P.alto + .3) / 2, .1), new THREE.BoxGeometry(.22, P.alto + .3, .22).translate(P.ancho / 2 + .11, (P.alto + .3) / 2, .1), new THREE.BoxGeometry(P.ancho + .44, .3, .22).translate(0, P.alto + .15, .1)];
    const mm = new THREE.Mesh(unir(marco), mat.aceroOsc); mm.castShadow = true; gp.add(mm);
    const tf = TX.franjas(); tf.repeat.set(1, 3);
    for (const s of [-1, 1]) { const b = cil(.09, .09, 1.1, new THREE.MeshStandardMaterial({ map: tf, roughness: .6 }), s * (P.ancho / 2 + .45), .55, .55, gp, 14); b.castShadow = true; }
    if (P.rotulo) { caja(1.7, .46, .04, mat.aceroOsc, 0, P.alto + .62, .1, gp, { sombra: false }); etiqueta([P.rotulo], { ancho: 1.62, alto: .38, w: 512, h: 120, tam: 78, fondo: '#1F2630', tinta: '#ffffff', padre: gp, y: P.alto + .62, z: .123 }); }
    if (hueco > .05) { const rs = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), mResp); rs.scale.set(P.ancho * 2.2, 1, 7 * P.abierto + 2); rs.position.set(0, .012, 2.2); rs.renderOrder = 2; rs.userData.din = true; gp.add(rs); }
    nave.portones.push(gp);
  }

  /* ── pintura de piso, letreros ── */
  const pinturaG = grupo('pintura', g);
  /* Agrega un pasillo, una zona o un letrero después de crear la nave (mismos parámetros que en piezas.js) */
  nave.pasillo = p => piezaPasillo({ de: x0 + 4, a: x1 - 4, ...p, padre: pinturaG });
  nave.zona = z => zonaPiso({ ...z, padre: pinturaG });
  nave.letrero = l => { const y = l.y ?? 4.35, s = piezaLetrero({ cuelga: Math.max(0, H - 1.6 - y - .3), ...l }); s.position.set(l.x || 0, y, l.z || 0); if (l.ry) s.rotation.y = l.ry; g.add(s); return s; };
  for (const p of o.pasillos || []) nave.pasillo(p);
  for (const z of o.zonas || []) nave.zona(z);
  for (const l of o.letreros || []) nave.letrero(l);

  /* ── luces ── */
  const L = nave.luces;
  L.hemi = new THREE.HemisphereLight(0xdfe9f5, 0x4a4640, .6); scene.add(L.hemi);
  L.key = new THREE.DirectionalLight(0xf4f6ff, 2.3);
  L.key.position.set(zcx + 6, 14, zcz + 5.5); L.key.target.position.set(zcx, 0, zcz - 2.5);
  L.key.castShadow = true; L.key.shadow.mapSize.set(mundo.calidad.sombra, mundo.calidad.sombra);
  const sx = (za.x1 - za.x0) / 2 + 1, sz = (za.z1 - za.z0) / 2 + 4.5;
  Object.assign(L.key.shadow.camera, { left: -sx, right: sx, top: sz, bottom: -sz, near: 2, far: 34 });
  L.key.shadow.bias = -.0004; L.key.shadow.normalBias = .025; L.key.shadow.radius = 3.5;
  scene.add(L.key, L.key.target);
  L.sol = new THREE.DirectionalLight(0xffb060, 0); L.sol.position.set(zcx - 7, 12, z0 - 3); L.sol.target.position.set(zcx + 3, 0, zcz + .5); scene.add(L.sol, L.sol.target);
  L.focos = [];
  {
    let pos = o.focos ? o.focos.map(([x, z]) => V(x, lp.y, z)) : nave.lamparas.filter(p => Math.abs(p.z - lp.zs[Math.min(1, lp.zs.length - 1)]) < .01).sort((a, b) => Math.abs(a.x - zcx) - Math.abs(b.x - zcx));
    pos = pos.slice(0, 6);
    for (const p of pos) { const s = new THREE.SpotLight(0xeaf2ff, 70, 14, .62, .75, 1.6); s.position.set(p.x, p.y - .05, p.z); s.target.position.set(p.x + .1, 0, p.z); scene.add(s, s.target); L.focos.push(s); }
  }
  L.acento = new THREE.SpotLight(0xfff1d6, 0, 9, .32, .7, 1.4); scene.add(L.acento, L.acento.target);

  /* ── haces de luz bajo las lámparas ── */
  const enZona = p => p.x > za.x0 - .5 && p.x < za.x1 + .5 && p.z > za.z0 - .5 && p.z < za.z1 + .5;
  const lampZona = nave.lamparas.filter(enZona).slice(0, 14);
  const matHaz = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(1, .97, .9) }, fuerza: { value: .07 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ vH = uv.y; vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        #endif
        vec4 w = modelMatrix * p; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 color; uniform float fuerza; varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.7); float h = clamp(vH, 0., 1.);
        float a = f * (.22 + .78 * pow(h, 1.5)) * smoothstep(0., .25, h) * fuerza; gl_FragColor = vec4(color * a, 1.0); }`
  });
  let haces = null;
  if (lampZona.length) { haces = instancias(new THREE.ConeGeometry(2.6, lp.y - .2, 40, 1, true).translate(0, -(lp.y - .2) / 2, 0), matHaz, lampZona.map(p => M(p.x, p.y, p.z)), { recibe: false, padre: g }); haces.renderOrder = 5; haces.frustumCulled = false; }
  nave.haces = haces;

  /* ── rayos de sol por los ventanales del fondo (segundo turno) ── */
  const matRayo = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(1, .72, .4) }, fuerza: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 color; uniform float fuerza; varying vec2 vUv;
      void main(){ float lado = sin(vUv.x * 3.14159); float a = lado * lado * smoothstep(0., .08, vUv.y) * pow(clamp(1. - vUv.y, 0., 1.), 1.3) * fuerza; gl_FragColor = vec4(color * a, 1.0); }`
  });
  let rayos = null, parches = null;
  if (ven && ventFondo.length && o.rayos !== false) {
    const dir = new THREE.Vector3(...(o.rayoDir || [4, -12, 6.5])).normalize(), tt = (ven.y) / -dir.y, dx = dir.x * tt, dz = dir.z * tt;
    const pos = [], uv = [], idx = [], pp = [], pu = [], pi = []; let n = 0, m = 0;
    for (const x of ventFondo) {
      if (x < za.x0 - 14 || x > za.x1 + 6) continue;
      const w = ven.ancho / 2, ya = ven.y + ven.alto / 2, yb = ven.y - ven.alto / 2, zz = z0 + .12;
      // hoja horizontal (del ancho de la ventana) y hoja vertical (del alto), cruzadas
      pos.push(x - w, ven.y, zz, x + w, ven.y, zz, x + w + dx, 0, zz + dz, x - w + dx, 0, zz + dz); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
      pos.push(x, ya, zz, x, yb, zz, x + dx * (yb / ven.y), 0, zz + dz * (yb / ven.y), x + dx * (ya / ven.y), 0, zz + dz * (ya / ven.y)); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
      // mancha de sol en el piso
      const za_ = zz + dz * (yb / ven.y), zb_ = zz + dz * (ya / ven.y), xa_ = dx * (yb / ven.y), xb_ = dx * (ya / ven.y);
      pp.push(x - w + xa_, .011, za_, x + w + xa_, .011, za_, x + w + xb_, .011, zb_, x - w + xb_, .011, zb_); pu.push(0, 0, 1, 0, 1, 1, 0, 1); pi.push(m, m + 2, m + 1, m, m + 3, m + 2); m += 4;
    }
    if (n) {
      const gr = new THREE.BufferGeometry(); gr.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gr.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gr.setIndex(idx);
      rayos = new THREE.Mesh(gr, matRayo); rayos.renderOrder = 4; rayos.frustumCulled = false; rayos.userData.din = true; g.add(rayos);
      const gp2 = new THREE.BufferGeometry(); gp2.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); gp2.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); gp2.setIndex(pi);
      parches = new THREE.Mesh(gp2, new THREE.ShaderMaterial({ uniforms: { color: matRayo.uniforms.color, fuerza: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform vec3 color; uniform float fuerza; varying vec2 vUv; void main(){ vec2 d = smoothstep(0., .12, vUv) * smoothstep(0., .12, 1. - vUv); gl_FragColor = vec4(color * d.x * d.y * fuerza, 1.0); }' }));
      parches.renderOrder = 2; parches.frustumCulled = false; parches.userData.din = true; g.add(parches);
    }
  }
  nave.rayos = rayos;

  /* ── polvo en suspensión dentro de los haces ── */
  let polvo = null;
  function armarPolvo(N) {
    if (polvo) { polvo.geometry.dispose(); polvo.material.dispose(); polvo.removeFromParent(); polvo = null; }
    if (!N || mundo.reducido || !lampZona.length) return;
    const pos = new Float32Array(N * 3), fase = new Float32Array(N); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const ax = za.x1 - za.x0 - 1, az = za.z1 - za.z0 - .5, alto = lp.y - .6;
    for (let i = 0; i < N; i++) { pos[i * 3] = za.x0 + 1 + r() * ax; pos[i * 3 + 1] = .3 + r() * alto; pos[i * 3 + 2] = za.z0 + r() * az; fase[i] = r() * 100; }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
    const n = lampZona.length;
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, lamps: { value: lampZona }, color: matHaz.uniforms.color, k: { value: 1 }, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `uniform float t, px; uniform vec3 lamps[${n}]; attribute float fase; varying float vA;
        void main(){ vec3 p = position;
          p.x += sin(t * .13 + fase) * .35; p.z += cos(t * .11 + fase * 1.3) * .35; p.y = mod(p.y + t * .025 + sin(t*.2+fase)*.1, ${alto.toFixed(2)}) + .3;
          float b = 0.06;
          for (int i = 0; i < ${n}; i++) { vec3 L = lamps[i]; float h = clamp((L.y - p.y) / ${(lp.y - .2).toFixed(2)}, 0., 1.); float rr = length(p.xz - L.xz); b += smoothstep(2.6 * h + .05, .2 * h, rr) * .9; }
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = px * 2.6 * (6.0 / -mv.z); vA = b * smoothstep(.2, 1.2, -mv.z) * (.6 + .4 * sin(t * 1.7 + fase * 3.));
        }`,
      fragmentShader: `uniform vec3 color; uniform float k; varying float vA;
        void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .0, length(d)); gl_FragColor = vec4(color * a * vA * .9 * k, 1.); }`
    });
    polvo = new THREE.Points(gg, m); polvo.frustumCulled = false; polvo.renderOrder = 6; polvo.userData.din = true; g.add(polvo);
    const { h, pr } = mundo.tam(); m.uniforms.px.value = pr * h / 900;
  }
  const quitaTam = mundo.alRedimensionar((w, h, pr) => { if (polvo) polvo.material.uniforms.px.value = pr * h / 900; });

  /* ── calidad: lo que la nave recorta ── */
  function aplicarCalidad(c) {
    L.focos.forEach((s, i) => { s.visible = i < c.focos; });
    if (haces) haces.visible = c.haces;
    if (rayos) rayos.visible = c.rayos;
    if (L.key.shadow.mapSize.x !== c.sombra) { L.key.shadow.mapSize.set(c.sombra, c.sombra); if (L.key.shadow.map) { L.key.shadow.map.dispose(); L.key.shadow.map = null; } mundo.sombras.sucia(); }
    if ((polvo ? polvo.geometry.attributes.position.count : 0) !== (mundo.reducido ? 0 : c.polvo)) armarPolvo(c.polvo);
  }
  const quitaCal = mundo.alCalidad(aplicarCalidad);
  aplicarCalidad(mundo.calidad);

  /* ── turnos ── */
  const E = aEstado(nave.turnos[nave.turno] || TURNOS[1]); let desde = null, hasta = null, uT = 1, durT = 0, finT = null;
  const oyTurno = new Set(); const _c = new THREE.Color();
  function pintar() {
    for (const s of L.focos) { s.color.copy(E.lamp); s.intensity = E.lampI; }
    L.hemi.color.copy(E.cielo); L.hemi.groundColor.copy(E.suelo); L.hemi.intensity = E.hemiI;
    L.key.color.copy(E.key); L.key.intensity = E.keyI; L.sol.color.copy(E.sol); L.sol.intensity = E.solI;
    scene.fog.color.copy(E.niebla); if (scene.background && scene.background.isColor) scene.background.copy(E.niebla);
    mVent.color.copy(E.vent).multiplyScalar(E.ventI); mExt.color.copy(E.exterior).multiplyScalar(E.exteriorI);
    mResp.color.copy(E.exterior); mResp.opacity = clamp(E.exteriorI * .1, 0, .4);
    matHaz.uniforms.color.value.copy(E.haz); matHaz.uniforms.fuerza.value = E.hazF;
    matRayo.uniforms.color.value.copy(E.sol); matRayo.uniforms.fuerza.value = E.rayos * .085; if (parches) { parches.material.uniforms.fuerza.value = E.rayos * .5; parches.visible = E.rayos > .01; } if (rayos) rayos.visible = E.rayos > .01 && mundo.calidad.rayos;
    if (polvo) polvo.material.uniforms.k.value = E.polvo;
    mFoco.color.copy(E.foco).multiplyScalar(E.focoI);
    scene.environmentIntensity = E.env; renderer.toneMappingExposure = (o.exposicion ?? 1) * E.expo;
    post.u.tinte.value.fromArray(E.tinte); post.u.velo.value.fromArray(E.velo); post.u.calima.value = mundo.reducido ? 0 : E.calima;
    nave.hora = E.hora; mundo.sombras.sucia();
  }
  /* Cambia de turno. n: 1, 2, 3 o un objeto con las mismas claves que TURNOS[n]. Devuelve una promesa que se cumple al terminar la transición. */
  nave.ponerTurno = (n, { transicion = 2.4 } = {}) => {
    const destino = typeof n === 'object' ? { ...TURNOS[1], ...n } : nave.turnos[n]; if (!destino) return Promise.resolve(false);
    if (finT) { finT(false); finT = null; }
    nave.turno = typeof n === 'object' ? (n.id ?? 0) : n; desde = aEstado({ ...destino }); mezclar(desde, E, E, 0); hasta = aEstado(destino);
    // la hora siempre avanza: del segundo turno al primero pasa por la noche
    if (hasta.hora < desde.hora - .01) hasta.hora += 24;
    uT = 0; durT = mundo.reducido ? 0 : transicion;
    for (const f of oyTurno) f(nave.turno, destino);
    return new Promise(ok => { finT = ok; if (durT <= 0) avanzarTurno(0); });
  };
  function avanzarTurno(dt) {
    if (uT >= 1 || !hasta) return;
    uT = durT > 0 ? Math.min(1, uT + dt / durT) : 1; mezclar(E, desde, hasta, suave(uT)); pintar();
    if (uT >= 1) { E.hora = E.hora % 24; nave.hora = E.hora; const f = finT; finT = null; if (f) f(true); }
  }
  /* Avísame al empezar un cambio de turno: fn(n, datos). Sirve para prender extractores, cambiar operadores, etc. */
  nave.alTurno = f => { oyTurno.add(f); return () => oyTurno.delete(f); };
  nave.estado = E;

  /* ── acento: ilumina un punto y oscurece lo demás (hallazgo abierto, pieza en revisión) ── */
  let foco = null, kFoco = 0; const _v = new THREE.Vector3(), _p = { x: 0, y: 0 };
  nave.enfocar = (objetivo, { desde: d = null, fuerza = 1.1, oscurecer = 1 } = {}) => {
    if (!objetivo) { foco = null; return; }
    const p = objetivo.isObject3D ? objetivo.getWorldPosition(new THREE.Vector3()) : Array.isArray(objetivo) ? new THREE.Vector3(...objetivo) : objetivo.clone();
    const cam = d ? (Array.isArray(d) ? new THREE.Vector3(...d) : d.clone()) : mundo.camera.position.clone();
    L.acento.position.copy(cam).lerp(p, -.4).add(V(0, 1.6, 0)); L.acento.target.position.copy(p);
    foco = { p, fuerza, oscurecer, obj: objetivo.isObject3D ? objetivo : null };
  };

  const quitaCuadro = mundo.alCuadro((dt, t, dtR) => {
    avanzarTurno(dtR);
    if (polvo) polvo.material.uniforms.t.value += dtR;
    kFoco += ((foco ? 1 : 0) - kFoco) * Math.min(1, dtR * 4);
    if (foco) { if (foco.obj) { foco.obj.getWorldPosition(foco.p); L.acento.target.position.copy(foco.p); } const q = mundo.proyectar(foco.p, _p), { w, h } = mundo.tam(); post.u.foco.value.set(q.x / w, 1 - q.y / h); nave._fI = foco.fuerza * Math.pow(L.acento.position.distanceTo(foco.p), 1.4); nave._fO = foco.oscurecer; }
    L.acento.intensity = (nave._fI || 0) * kFoco; post.u.oscuro.value = (nave._fO ?? 1) * kFoco;
  }, -10);

  /* ── relleno de fondo con modelos Kenney: otra línea, racks con cajas, tarimas ── */
  const rel = o.relleno === false ? null : { racks: true, linea: {}, tarimas: null, conos: null, ...(o.relleno || {}) };
  nave.listo = !rel ? Promise.resolve(nave) : (async () => {
    const nombres = ['machine', 'machine-window', 'robot-arm-a', 'scanner-high', 'hopper-high-round', 'conveyor-long-stripe-sides', 'box-large', 'box-wide', 'box-small', 'cone'];
    await cargarProps(nombres);
    const gr = grupo('relleno', g), S = 1.9;
    if (rel.linea) {
      const zL = rel.linea.z ?? (za.z0 - 6.2), cx = rel.linea.x ?? zcx + 1;
      prop('machine', [M(cx - 13, 0, zL, 0, S), M(cx + 3, 0, zL, 0, S)], { padre: gr });
      prop('machine-window', [M(cx - 5, 0, zL, 0, S), M(cx + 11, 0, zL, 0, S)], { padre: gr });
      prop('robot-arm-a', [M(cx - 9, .4, zL + .2, .7, S), M(cx + 7, .4, zL + .2, -.4, S)], { padre: gr });
      prop('scanner-high', [M(cx - 1, 0, zL, PI / 2, S)], { padre: gr });
      prop('hopper-high-round', [M(cx - 17, 0, zL - .5, 0, S), M(cx + 15, 0, zL - .5, 0, S)], { padre: gr });
      const conv = []; for (let x = cx - 15; x <= cx + 13; x += 3.8) conv.push(M(x, 0, zL + .2, 0, S)); prop('conveyor-long-stripe-sides', conv, { padre: gr });
    }
    if (rel.racks) {
      const up = [], vig = [], zs = [z0 + 1.1, z0 + 2.3];
      for (let x = x0 + 4; x <= x1 - 4; x += 2.8) for (const z of zs) up.push(M(x, 2.6, z));
      for (let x = x0 + 5.4; x <= x1 - 4; x += 2.8) for (const y of [.15, 1.8, 3.4, 5.0]) for (const z of zs) vig.push(M(x, y, z));
      instancias(new THREE.BoxGeometry(.09, 5.2, .09), pintado('#2f5c8f', { metal: .5 }), up, { padre: gr });
      instancias(new THREE.BoxGeometry(2.7, .12, .07), pintado('#e06a1f', { metal: .4 }), vig, { padre: gr });
      const cajas = { 'box-large': [], 'box-wide': [], 'box-small': [] }, k = Object.keys(cajas); let s = 3; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (let x = x0 + 5.4; x <= x1 - 4; x += 2.8) for (const y of [.21, 1.86, 3.46]) for (let j = 0; j < 2; j++) if (r() > .2) cajas[k[Math.floor(r() * 3)]].push(M(x - .6 + j * 1.2, y, z0 + 1.7, r() * .3 - .15, 1.6));
      for (const n of k) if (cajas[n].length) prop(n, cajas[n], { padre: gr, sombra: false });
    }
    const tar = Array.isArray(rel.tarimas) && rel.tarimas.length ? rel.tarimas : [[zcx - 5.5, za.z1 + .6, .1], [zcx - 4.1, za.z1 + .8, -.05], [zcx + 6.5, za.z1 + .4, .02], [zcx + 14, za.z1 + .6, 0]];
    if (rel.tarimas !== false) {
      instancias(new THREE.BoxGeometry(1.2, .14, 1.0), mat.madera, tar.map(([x, z, ry]) => M(x, .07, z, ry || 0)), { sombra: true, padre: gr });
      const bx = tar.map(([x, z, ry]) => M(x, .14, z, ry || 0, 1.7)); bx.push(M(tar[0][0], 1.05, tar[0][1], .3, 1.5)); prop('box-large', bx, { padre: gr });
    }
    if (Array.isArray(rel.conos)) prop('cone', rel.conos.map(([x, z]) => M(x, 0, z, 0, 1)), { padre: gr });
    mundo.sombras.sucia();
    return nave;
  })();

  /* Límites para la cámara: caja donde puede estar el punto mirado */
  nave.limites = { min: [za.x0 - 1, .4, za.z0 - 3], max: [za.x1 + .5, 2.6, za.z1 + 1] };
  if (mundo.cam && o.limitarCamara !== false) mundo.cam.limitar(nave.limites);
  /* Fusiona lo estático de la nave (también lo hace fusionarEstaticos(mundo.scene)) */
  fusionarEstaticos(est);
  nave.destruir = () => { quitaCuadro(); quitaCal(); quitaTam(); g.removeFromParent(); for (const k of ['hemi', 'key', 'sol', 'acento']) { scene.remove(L[k]); if (L[k].target) scene.remove(L[k].target); } for (const s of L.focos) scene.remove(s, s.target); };

  pintar();
  return nave;
}
