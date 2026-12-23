/* Kit 3D de la academia. Piezas para armar plantas.
   Primitivas, sombras de contacto, instancias, fusión de estáticos, props Kenney con caché
   y mobiliario de planta con partes que se mueven.

   Convenciones:
   - Metros. Y hacia arriba. El piso está en y = 0. Cada pieza nace centrada en su origen, apoyada en el piso.
   - Cada pieza es una función que devuelve un THREE.Group. Lo que la anima vive en grupo.userData:
       userData.actualizar(dt, t, mundo)  la llama el motor en cada cuadro si agregas la pieza con mundo.agregar()
       userData.din = true                marca lo que se mueve: fusionarEstaticos() no lo toca
   - Los materiales se comparten (ver materiales.js). No los modifiques sin clonar. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  mat, TX, pintado, metal, plastico, mate, emisivo, luz, vidrio, conTextura, pantalla as matPantalla, pintura, color, azar,
  texturaLienzo, texEtiqueta, texLetrero, texRotuloPiso, texCaratula, texAndon, DISP, COLOR
} from './materiales.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const PI = Math.PI;

/* ───────────────────────── Primitivas ───────────────────────── */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* Acepta Vector3, [x, y, z] u {x, y, z} y devuelve un Vector3 nuevo */
export function vec(p) { if (!p) return new THREE.Vector3(); if (p.isVector3) return p.clone(); if (Array.isArray(p)) return new THREE.Vector3(p[0], p[1], p[2]); return new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0); }
/* Matriz de posición, giro en Y y escala: para instancias */
export function M(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
  return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
}
export function grupo(nombre = '', padre = null, { din = false } = {}) { const g = new THREE.Group(); g.name = nombre; if (din) g.userData.din = true; if (padre) padre.add(g); return g; }
function listo(m, x, y, z, padre, sombra, recibe) { m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = recibe; if (padre) padre.add(m); return m; }

export function caja(w, h, d, material, x = 0, y = 0, z = 0, padre = null, { sombra = true, recibe = true } = {}) {
  return listo(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material), x, y, z, padre, sombra, recibe);
}
/* Cilindro vertical (rt radio arriba, rb abajo). Para acostarlo: .rotation.z o .rotation.x = Math.PI / 2 */
export function cil(rt, rb, h, material, x = 0, y = 0, z = 0, padre = null, seg = 20, { sombra = true, recibe = true } = {}) {
  return listo(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material), x, y, z, padre, sombra, recibe);
}
export function esfera(r, material, x = 0, y = 0, z = 0, padre = null, seg = 20, { sombra = true } = {}) {
  return listo(new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .66)), material), x, y, z, padre, sombra, true);
}
/* Plano vertical que mira a +z (gíralo con ry). No proyecta sombra. */
export function plano(w, h, material, x = 0, y = 0, z = 0, ry = 0, padre = null) {
  const m = listo(new THREE.Mesh(new THREE.PlaneGeometry(w, h), material), x, y, z, padre, false, true); m.rotation.y = ry; return m;
}
/* Cualquier geometría con su material */
export function malla(geo, material, x = 0, y = 0, z = 0, padre = null, sombra = true) {
  return listo(new THREE.Mesh(geo, material), x, y, z, padre, sombra, true);
}
/* Tubo o manguera que pasa por una lista de puntos */
export function tubo(puntos, radio, material, padre = null, { tramos = 40, lados = 8, cerrado = false, tension = .5 } = {}) {
  const curva = new THREE.CatmullRomCurve3(puntos.map(vec), cerrado, 'catmullrom', tension);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curva, tramos, radio, lados, cerrado), material);
  m.castShadow = true; m.receiveShadow = true; m.userData.curva = curva; if (padre) padre.add(m); return m;
}
/* Formas 2D para extruir: rectángulo redondeado y marco hueco */
export function formaRedonda(w, h, r = .03) {
  const s = new THREE.Shape(); r = Math.min(r, w / 2, h / 2);
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
export function formaMarco(w, h, r, grosor) {
  const s = formaRedonda(w, h, r), i = formaRedonda(w - grosor * 2, h - grosor * 2, Math.max(.01, r - grosor));
  s.holes.push(new THREE.Path(i.getPoints(14).reverse())); return s;
}
/* Extruye una forma. La forma está en XY y crece hacia +Z: para acostarla usa .rotation.x = -Math.PI / 2 */
export function extruir(forma, fondo, bisel = .012, curvas = 14) {
  return new THREE.ExtrudeGeometry(forma, { depth: fondo, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 3, curveSegments: curvas });
}
/* Placa acostada (forma extruida hacia arriba), lista para usar */
export function placa(forma, grosor, material, x = 0, y = 0, z = 0, padre = null, bisel = .01) {
  const m = malla(extruir(forma, grosor, bisel), material, x, y, z, padre); m.rotation.x = -PI / 2; return m;
}

/* Sombra de contacto: mancha oscura bajo muebles, máquinas y personas. Barata y da mucho peso visual. */
const geoContacto = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
const matsContacto = new Map();
export function contacto(w, d, x = 0, z = 0, padre = null, op = .55) {
  const k = Math.round(op * 100);
  if (!matsContacto.has(k)) matsContacto.set(k, new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: TX.halo(), transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const m = new THREE.Mesh(geoContacto, matsContacto.get(k));
  m.scale.set(w, 1, d); m.position.set(x, .007, z); m.renderOrder = 1; m.userData.contacto = true; if (padre) padre.add(m); return m;
}

/* Muchas copias de una geometría en una sola llamada de dibujo. matrices: lista de M(...) */
export function instancias(geo, material, matrices, { sombra = false, recibe = true, padre = null } = {}) {
  const m = new THREE.InstancedMesh(geo, material, matrices.length);
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  m.castShadow = sombra; m.receiveShadow = recibe; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.computeBoundingBox();
  if (padre) padre.add(m); return m;
}
/* Une varias geometrías (ya colocadas con .applyMatrix4 o .translate) en una */
export function unir(geos) {
  const gs = geos.map(g => { const x = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(a)) x.deleteAttribute(a); if (!x.attributes.uv) x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); x.clearGroups(); return x; });
  return gs.length > 1 ? mergeGeometries(gs) : gs[0];
}
const cajaEn = (w, h, d, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const cilEn = (r, h, x, y, z, seg = 12, eje = 'y') => { const g = new THREE.CylinderGeometry(r, r, h, seg); if (eje === 'x') g.rotateZ(PI / 2); if (eje === 'z') g.rotateX(PI / 2); return g.translate(x, y, z); };

/* Fusiona todo lo que no se mueve, por material: de cientos de llamadas de dibujo a unas decenas.
   Llámala cuando termines de armar la planta (y antes de crear los actores).
   No toca: lo marcado con userData.din (ni sus hijos), instancias, transparentes, mallas con varios materiales. */
export function fusionarEstaticos(raiz) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert(), tmp = new THREE.Matrix4();
  const grupos = new Map(), quitar = [];
  const fusible = m => m && !Array.isArray(m) && (m.isMeshStandardMaterial || m.isMeshBasicMaterial) && !m.transparent && !(m.clippingPlanes && m.clippingPlanes.length);
  const visita = o => {
    if (o.userData.din || o.userData.fusion) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.renderOrder === 0 && fusible(o.material)) {
      const k = o.material.uuid + (o.castShadow ? 's' : 'n') + (o.receiveShadow ? 'r' : 'x');
      if (!grupos.has(k)) grupos.set(k, { mat: o.material, sombra: o.castShadow, recibe: o.receiveShadow, gs: [] });
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(tmp.multiplyMatrices(inv, o.matrixWorld)); g.clearGroups();
      grupos.get(k).gs.push(g); quitar.push(o);
    }
    for (const c of o.children.slice()) visita(c);
  };
  visita(raiz);
  for (const o of quitar) { if (o.children.length) { const h = new THREE.Group(); h.name = o.name; h.position.copy(o.position); h.quaternion.copy(o.quaternion); h.scale.copy(o.scale); h.userData = o.userData; o.parent.add(h); for (const c of o.children.slice()) h.add(c); } o.removeFromParent(); }
  let n = 0;
  for (const { mat: m, sombra, recibe, gs } of grupos.values()) {
    const g = mergeGeometries(gs); if (!g) continue;
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = sombra; mesh.receiveShadow = recibe; mesh.matrixAutoUpdate = false; mesh.userData.fusion = true; mesh.name = 'fusion';
    raiz.add(mesh); n++;
  }
  return { antes: quitar.length, despues: n };
}

/* ───────────────────────── Props Kenney (CC0) con caché ───────────────────────── */
const BASE = new URL('../../modelos/', import.meta.url).href;
const glbs = new Map(), props = new Map();
let matKenney = null;
/* Carga un .glb una sola vez. ruta relativa a modelos/: 'fabrica/machine.glb' */
export function cargarGLB(ruta) {
  if (!glbs.has(ruta)) glbs.set(ruta, new GLTFLoader().loadAsync(BASE + ruta));
  return glbs.get(ruta);
}
/* Carga props de modelos/fabrica/ y los deja listos para prop(). nombres sin extensión: ['machine', 'box-large'] */
export async function cargarProps(nombres) {
  await Promise.all(nombres.map(async n => {
    if (props.has(n)) return;
    const gltf = await cargarGLB(`fabrica/${n}.glb`), gs = []; let m0 = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); gs.push(g); m0 = m0 || o.material; } });
    if (!matKenney && m0) matKenney = new THREE.MeshStandardMaterial({ map: m0.map, roughness: .55, metalness: .25 });
    const geo = unir(gs); geo.computeBoundingBox();
    props.set(n, { geo, caja: geo.boundingBox.clone() });
  }));
  return props;
}
/* Coloca copias de un prop ya cargado. donde: una matriz M(...), una lista de matrices o { x, y, z, ry, escala }.
   Los modelos Kenney miden cerca de 1 m: escala 1.6 a 2 los lleva a tamaño de planta. */
export function prop(nombre, donde, { padre = null, sombra = true } = {}) {
  const p = props.get(nombre); if (!p) throw new Error(`prop('${nombre}'): primero await cargarProps(['${nombre}'])`);
  const ms = Array.isArray(donde) ? donde : donde && donde.isMatrix4 ? [donde] : [M(donde.x || 0, donde.y || 0, donde.z || 0, donde.ry || 0, donde.escala || 1)];
  return instancias(p.geo, matKenney, ms, { sombra, padre });
}
export const tamProp = nombre => { const p = props.get(nombre); return p ? p.caja.getSize(new THREE.Vector3()) : null; };

/* ───────────────────────── Pintura de piso ───────────────────────── */
const geoPiso = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
function parche(w, d, material, x, z, y, padre, ry = 0) {
  const m = new THREE.Mesh(geoPiso, material); m.scale.set(w, 1, d); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; if (padre) padre.add(m); return m;
}
/* Línea pintada de (x0, z0) a (x1, z1) */
export function lineaPiso(x0, z0, x1, z1, { ancho = .1, color: c = 'amarillo', padre = null } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  return parche(L, ancho, pintura(c), (x0 + x1) / 2, (z0 + z1) / 2, .004, padre, -Math.atan2(z1 - z0, x1 - x0));
}
/* Zona de estación: rectángulo con borde, relleno opcional, rótulo y franja achurada.
   rotulo: '40' o { texto, x, z, ancho, ry }. achurado: { x0, z0, x1, z1 } */
export function zonaPiso({ x0, z0, x1, z1, color: c = 'amarillo', grosor = .07, relleno = null, opacidad = .28, rotulo = null, achurado = null, padre = null } = {}) {
  const g = grupo('zona', padre);
  if (relleno) parche(Math.abs(x1 - x0), Math.abs(z1 - z0), pintura(relleno, { opacidad, capa: 1 }), (x0 + x1) / 2, (z0 + z1) / 2, .003, g);
  lineaPiso(x0, z0, x1, z0, { ancho: grosor, color: c, padre: g }); lineaPiso(x0, z1, x1, z1, { ancho: grosor, color: c, padre: g });
  lineaPiso(x0, z0, x0, z1, { ancho: grosor, color: c, padre: g }); lineaPiso(x1, z0, x1, z1, { ancho: grosor, color: c, padre: g });
  if (rotulo) { const r = typeof rotulo === 'object' ? rotulo : { texto: String(rotulo) }; rotuloPiso(r.texto, r.x ?? (Math.min(x0, x1) + .6), r.z ?? (Math.max(z0, z1) - .38), { ancho: r.ancho || 1, ry: r.ry || 0, tinta: color(c), padre: g }); }
  if (achurado) achuradoPiso({ ...achurado, padre: g });
  return g;
}
/* Franja amarilla y negra (zona de espera, no estorbar) */
export function achuradoPiso({ x0, z0, x1, z1, c1 = '#F3C318', c2 = '#2a2e35', padre = null } = {}) {
  const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), t = TX.franjas(c1, c2, 10); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / Math.max(d, .2) / 3)), 1);
  return parche(w, d, pintura('#ffffff', { mapa: t, capa: 2, alfa: false }), (x0 + x1) / 2, (z0 + z1) / 2, .005, padre);
}
/* Texto pintado en el piso. ancho en metros; se lee de frente desde +z */
export function rotuloPiso(texto, x, z, { ancho = 1, ry = 0, tinta = '#F3C318', padre = null } = {}) {
  return parche(ancho, ancho / 2, pintura('#ffffff', { mapa: texRotuloPiso(texto, { tinta }), capa: 3, rugosidad: .6 }), x, z, .006, padre, ry);
}
/* Pasillo peatonal a lo largo de x (o de z con eje: 'z'): dos bordes, relleno opcional y pasos de cebra */
export function pasillo({ de, a, centro, ancho = 2.8, eje = 'x', color: c = null, opacidad = .5, borde = 'amarillo', cebra = true, padre = null } = {}) {
  const g = grupo('pasillo', padre), L = Math.abs(a - de), m = (de + a) / 2;
  const P = (u, v) => eje === 'x' ? [u, v] : [v, u];
  if (c) { const [x, z] = P(m, centro); parche(eje === 'x' ? L : ancho, eje === 'x' ? ancho : L, pintura(c, { opacidad, capa: 1, rugosidad: .42 }), x, z, .003, g); }
  for (const s of [-1, 1]) { const [xa, za] = P(de, centro + s * ancho / 2), [xb, zb] = P(a, centro + s * ancho / 2); lineaPiso(xa, za, xb, zb, { color: borde, padre: g }); }
  if (cebra) { const ms = [], mB = pintura('#e8ebee', { capa: 2, rugosidad: .6 }); for (let u = Math.min(de, a) + 1.1; u < Math.max(de, a) - .5; u += 2.2) { const [x, z] = P(u, centro); ms.push(M(x, .0045, z, eje === 'x' ? 0 : PI / 2, 1).multiply(new THREE.Matrix4().makeScale(.9, 1, .12))); } if (ms.length) instancias(geoPiso, mB, ms, { padre: g }); }
  return g;
}

/* ───────────────────────── Rótulos y señalización ───────────────────────── */
/* Etiqueta plana con texto (lote, orden de trabajo, ficha). Devuelve una malla que mira a +z. */
export function etiqueta(lineas, { ancho = .3, alto = null, padre = null, x = 0, y = 0, z = 0, ry = 0, ...opt } = {}) {
  const w = opt.w || 512, h = opt.h || 256, t = texEtiqueta(Array.isArray(lineas) ? lineas : [lineas], { w, h, ...opt });
  const m = plano(ancho, alto || ancho * h / w, conTextura(t, { roughness: .7 }), x, y, z, ry, padre); m.userData.textura = t; return m;
}
/* Letrero colgante de estación. Origen: centro de la placa. cuelga: metros de cable hacia arriba. */
export function letrero({ num = '', nombre = '', sub = '', linea = '', activo = false, fondo = null, ancho = 1.9, cuelga = 3.4, dosCaras = true } = {}) {
  const g = grupo('letrero'), alto = ancho * 320 / 1024, cara = conTextura(texLetrero({ num, nombre, sub, linea, activo, fondo }), { roughness: .5 }), o = mat.aceroOsc;
  const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, .03), [o, o, o, o, cara, dosCaras ? cara : o]); m.castShadow = true; g.add(m);
  if (cuelga > 0) for (const s of [-.42, .42]) cil(.004, .004, cuelga, o, s * ancho, alto / 2 + cuelga / 2, 0, g, 4, { sombra: false });
  g.userData.alto = alto; return g;
}
/* Poste con letrero (identificación de área, aviso). Origen: base del poste. */
export function poste({ alto = 2.2, texto = '', sub = '', fondo = 'pizarra', tinta = '#ffffff', ancho = .9, placaAlto = .34 } = {}) {
  const g = grupo('poste');
  cil(.03, .03, alto, mat.acero, 0, alto / 2, 0, g, 10); cil(.12, .14, .03, mat.aceroOsc, 0, .015, 0, g, 16);
  const t = texEtiqueta(sub ? [texto, sub] : [texto], { w: 512, h: Math.round(512 * placaAlto / ancho), fondo: color(fondo), tinta, tam: sub ? 62 : 78 });
  const o = mat.aceroOsc, cara = conTextura(t, { roughness: .55 });
  const p = new THREE.Mesh(new THREE.BoxGeometry(ancho, placaAlto, .025), [o, o, o, o, cara, cara]); p.position.set(0, alto - placaAlto / 2, .04); p.castShadow = true; g.add(p);
  return g;
}
/* Anillo que late: marca un punto de interés en la escena. Siempre mira a la cámara. */
export function marcador({ color: c = 'amarillo', tam = .34 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, color: { value: color(c) } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t; uniform vec3 color; varying vec2 vUv;
      void main(){ float r = length(vUv); float aro = smoothstep(.62, .68, r) * smoothstep(.80, .74, r); float pt = smoothstep(.26, .18, r);
        float ph = fract(t * .55); float onda = smoothstep(.04, 0., abs(r - mix(.5, 1.0, ph))) * (1. - ph);
        gl_FragColor = vec4(color * 2.2, (aro + pt + onda * .9) * .95); }`
  }));
  m.renderOrder = 20; m.userData.din = true; const fase = Math.random() * 3;
  m.userData.poner = col => m.material.uniforms.color.value.copy(color(col));
  m.userData.actualizar = (dt, t, mundo) => {
    m.material.uniforms.t.value = t + fase; if (!mundo) return;
    m.quaternion.copy(mundo.camera.quaternion); if (m.parent) { m.parent.getWorldQuaternion(_q).invert(); m.quaternion.premultiply(_q); }
    m.getWorldPosition(_v); m.scale.setScalar(clamp(mundo.camera.position.distanceTo(_v) / 6, .45, 1.6));
  };
  return m;
}
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();

/* ───────────────────────── Mobiliario de planta ───────────────────────── */

/* Banda transportadora. Corre a lo largo de x local, de -largo/2 a +largo/2.
   userData: vel (m/s, se puede cambiar o poner en 0), poner(obj, x), quitar(obj), sensor(x, fn), tope(x, fn), alFinal(obj), cargas, alto */
export function banda({ largo = 4, ancho = .72, alto = .8, vel = .35, color: c = null, guias = true, motor = true, separacion = .12 } = {}) {
  const g = grupo('banda'), u = g.userData, mLado = c ? pintado(c) : mat.aceroAzul;
  const tb = TX.banda(); tb.repeat.set(1, largo / .5); tb.rotation = PI / 2; tb.center.set(.5, .5);
  const cinta = new THREE.Mesh(new THREE.BoxGeometry(largo - .08, .03, ancho), new THREE.MeshStandardMaterial({ map: tb, roughness: .85 })); cinta.position.y = alto - .015; cinta.receiveShadow = true; g.add(cinta);
  for (const z of [-1, 1]) caja(largo, guias ? .12 : .07, .05, mLado, 0, alto - (guias ? .02 : .045), z * (ancho / 2 + .04), g);
  const patas = [], n = Math.max(2, Math.round(largo / 1.4) + 1), hp = alto - .08;
  for (let i = 0; i < n; i++) { const x = -largo / 2 + .2 + (largo - .4) * i / (n - 1); for (const z of [-1, 1]) patas.push(cajaEn(.06, hp, .06, x, hp / 2, z * (ancho / 2))); patas.push(cajaEn(.05, .05, ancho, x, .2, 0)); patas.push(cajaEn(.14, .02, .14, x, .01, -ancho / 2), cajaEn(.14, .02, .14, x, .01, ancho / 2)); }
  malla(unir(patas), mat.acero, 0, 0, 0, g);
  const rod = []; for (const s of [-1, 1]) { const r = cil(.045, .045, ancho + .02, mat.inox, s * (largo / 2 - .02), alto - .045, 0, g, 16); r.rotation.x = PI / 2; r.userData.din = true; rod.push(r); }
  if (motor) { caja(.3, .25, .25, mLado, largo / 2 - .25, alto - .3, ancho / 2 + .17, g); cil(.07, .07, .2, mat.aceroOsc, largo / 2 - .25, alto - .3, ancho / 2 + .37, g, 14).rotation.x = PI / 2; }
  contacto(largo + .6, ancho + .7, 0, 0, g, .4);
  Object.assign(u, { kit: 'banda', largo, ancho, alto, vel, cargas: [], sensores: [], topes: [], alFinal: null, cinta, separacion });
  u.poner = (obj, x = -largo / 2 + .3, { y = 0, z = 0 } = {}) => { g.add(obj); obj.position.set(x, alto + y, z); u.cargas.push(obj); return obj; };
  u.quitar = obj => { const i = u.cargas.indexOf(obj); if (i >= 0) u.cargas.splice(i, 1); for (const tp of u.topes) if (tp.obj === obj) tp.obj = null; obj.userData.detenido = false; return obj; };
  /* Tope: detiene en x la primera carga que llega; las demás hacen fila detrás. fn(obj) avisa al llegar.
     tope.obj es la carga que espera (o null); tope.soltar() la deja seguir; para tomarla usa quitar(tope.obj). */
  u.tope = (x, fn = null) => { const tp = { x, alLlegar: fn, obj: null, pasados: new WeakSet(), soltar() { const o = tp.obj; if (o) { tp.pasados.add(o); o.userData.detenido = false; tp.obj = null; } return o; }, quitar() { const i = u.topes.indexOf(tp); if (i >= 0) u.topes.splice(i, 1); if (tp.obj) tp.obj.userData.detenido = false; } }; u.topes.push(tp); return tp; };
  /* fn(obj) se llama una vez cuando una carga cruza x. Para detenerla: obj.userData.detenido = true */
  u.sensor = (x, fn) => { const s = { x, fn, vistos: new WeakSet() }; u.sensores.push(s); return () => { u.sensores.splice(u.sensores.indexOf(s), 1); }; };
  u.actualizar = dt => {
    const v = u.vel; tb.offset.y -= dt * v / .5; for (const r of rod) r.rotation.y -= dt * v / .045;
    const cs = u.cargas, avisos = []; cs.sort((a, b) => b.position.x - a.position.x);
    for (let i = 0; i < cs.length; i++) {
      const o = cs[i]; let x = o.position.x; const x0 = x;
      if (!o.userData.detenido) x += v * dt;
      if (i > 0 && cs[i - 1].parent === g) x = Math.min(x, cs[i - 1].position.x - ((o.userData.largo || .5) / 2 + (cs[i - 1].userData.largo || .5) / 2 + u.separacion));
      x = Math.max(x, x0 - .0001);
      for (const tp of u.topes) if (tp.obj !== o && !tp.pasados.has(o) && x0 <= tp.x && x >= tp.x) { x = tp.x; o.userData.detenido = true; tp.obj = o; if (tp.alLlegar) avisos.push([tp.alLlegar, o]); }
      o.position.x = x;
      for (const s of u.sensores) if (x0 < s.x && x >= s.x && !s.vistos.has(o)) { s.vistos.add(o); avisos.push([s.fn, o]); }
    }
    for (let i = cs.length - 1; i >= 0; i--) { const o = cs[i]; if (o.position.x >= largo / 2 - .12) { cs.splice(i, 1); avisos.push([u.alFinal || (x => x.removeFromParent()), o]); } }
    for (const [fn, o] of avisos) fn(o);
  };
  return g;
}

/* Carrito de planta. Rueda a lo largo de su x local (el asa queda en +x). Se mueve: todo el grupo va marcado din.
   tipo 'peine' (piezas de pie en ranuras), 'charolas' (entrepaños) o 'plataforma'.
   userData: ranuras (posiciones locales), cargas, poner(obj, i), sacar(), ruedas. Las ruedas giran solas al moverlo. */
export function carrito({ ancho = .7, largo = 1.1, alto = 1.15, tipo = 'peine', ranuras = 6, niveles = 2, color: c = '#3a6ea5', asa = true } = {}) {
  const g = grupo('carrito', null, { din: true }), u = g.userData, mC = pintado(c, { rugosidad: .45, metal: .5 }), hx = ancho / 2, hz = largo / 2;
  contacto(ancho + .5, largo + .5, 0, 0, g, .5);
  const partes = [cajaEn(ancho, .04, largo, 0, .32, 0)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) partes.push(cajaEn(.035, alto - .3, .035, sx * (hx - .02), .3 + (alto - .3) / 2, sz * (hz - .02)));
  u.ranuras = [];
  if (tipo === 'peine') {
    for (const sz of [-1, 1]) partes.push(cajaEn(ancho, .035, .035, 0, alto - .02, sz * (hz - .02)));
    const peine = []; for (let i = 0; i <= ranuras; i++) peine.push(cajaEn(.012, .06, largo - .04, -hx + .05 + (ancho - .1) * i / ranuras, alto - .07, 0));
    malla(unir(peine), mat.hule, 0, 0, 0, g);
    for (let i = 0; i < ranuras; i++) u.ranuras.push(V(-hx + .05 + (ancho - .1) * (i + .5) / ranuras, .34, 0));
  } else if (tipo === 'charolas') {
    for (let k = 1; k < niveles; k++) partes.push(cajaEn(ancho, .04, largo, 0, .32 + (alto - .36) * k / (niveles - 1 || 1), 0));
    for (let k = 0; k < niveles; k++) u.ranuras.push(V(0, .34 + (alto - .36) * k / (niveles - 1 || 1), 0));
  } else { u.ranuras.push(V(0, .34, 0)); }
  malla(unir(partes), mC, 0, 0, 0, g);
  if (asa) { const a = cil(.016, .016, largo * .64, mat.inox, hx + .07, alto - .15, 0, g, 10); a.rotation.x = PI / 2; for (const sz of [-1, 1]) caja(.12, .03, .03, mat.inox, hx + .03, alto - .15, sz * largo * .32, g); }
  u.ruedas = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const r = cil(.075, .075, .05, mat.hule, sx * (hx - .05), .075, sz * (hz - .07), g, 16); r.rotation.x = PI / 2; u.ruedas.push(r);
    caja(.05, .17, .06, mat.acero, sx * (hx - .05), .2, sz * (hz - .07), g);
  }
  Object.assign(u, { kit: 'carrito', tipo, cargas: [], alto });
  u.poner = (obj, i = u.cargas.length) => { const p = u.ranuras[Math.min(i, u.ranuras.length - 1)]; g.add(obj); obj.position.copy(p); u.cargas.push(obj); return obj; };
  u.sacar = () => u.cargas.pop() || null;
  const ant = new THREE.Vector3(); let primero = true;
  u.actualizar = () => {
    g.getWorldPosition(_v); if (primero) { ant.copy(_v); primero = false; return; }
    const d = _v.clone().sub(ant); ant.copy(_v); if (d.lengthSq() < 1e-10) return;
    const ejeX = new THREE.Vector3(1, 0, 0).transformDirection(g.matrixWorld), avance = d.dot(ejeX);
    for (const r of u.ruedas) r.rotation.y -= avance / .075;
  };
  return g;
}

/* Rack de tarimas: postes azules, largueros naranjas y cajas. Estático. */
export function rack({ modulos = 3, niveles = 3, ancho = 2.7, alto = 5.2, fondo = 1.2, cajas = .8, semilla = 3 } = {}) {
  const g = grupo('rack'), L = modulos * ancho, post = [], vig = [], cjs = [], r = azar(semilla * 7 + 1), paso = (alto - .4) / niveles;
  for (let i = 0; i <= modulos; i++) for (const z of [-1, 1]) post.push(cajaEn(.09, alto, .09, -L / 2 + i * ancho, alto / 2, z * fondo / 2));
  for (let i = 0; i <= modulos; i++) for (let y = .5; y < alto; y += 1.1) post.push(cajaEn(.03, .03, fondo, -L / 2 + i * ancho, y, 0));
  for (let i = 0; i < modulos; i++) for (let k = 0; k < niveles; k++) {
    const x = -L / 2 + (i + .5) * ancho, y = .15 + k * paso;
    for (const z of [-1, 1]) vig.push(cajaEn(ancho - .1, .12, .07, x, y, z * fondo / 2));
    for (let j = 0; j < 2; j++) if (r() < cajas) { const w = .85 + r() * .25, h = Math.min(paso - .35, .6 + r() * .5), d = .8 + r() * .2; cjs.push(cajaEn(w, h, d, x - ancho * .23 + j * ancho * .46, y + .06 + h / 2, 0, (r() - .5) * .25)); }
  }
  malla(unir(post), pintado('#2f5c8f', { metal: .5 }), 0, 0, 0, g); malla(unir(vig), pintado('#e06a1f', { metal: .4 }), 0, 0, 0, g, false);
  if (cjs.length) malla(unir(cjs), mat.carton, 0, 0, 0, g);
  contacto(L + .8, fondo + 1, 0, 0, g, .45);
  return g;
}

/* Mesa de trabajo de acero. cubierta y tapete son colores (tapete: null para no ponerlo).
   lampara: riel con tubo de luz encima (mesa de inspección). userData.alto = altura de trabajo. */
export function mesa({ ancho = 1.7, fondo = 1.0, alto = .8, cubierta = '#6f7780', tapete = '#2f3c4a', entrepano = true, lampara = false, respaldo = false } = {}) {
  const g = grupo('mesa'), hx = ancho / 2 - .05, hz = fondo / 2 - .05, est = [];
  contacto(ancho + .9, fondo + .7, 0, 0, g, .5);
  caja(ancho, .05, fondo, pintado(cubierta, { rugosidad: .55, metal: .4 }), 0, alto - .025 - (tapete ? .02 : 0), 0, g);
  if (tapete) caja(ancho - .04, .02, fondo - .04, mate(tapete), 0, alto - .01, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) est.push(cajaEn(.05, alto - .05, .05, sx * hx, (alto - .05) / 2, sz * hz));
  for (const sz of [-1, 1]) est.push(cajaEn(ancho - .1, .04, .04, 0, .18, sz * hz));
  for (const sx of [-1, 1]) est.push(cajaEn(.04, .04, fondo - .1, sx * hx, .18, 0));
  if (lampara) { for (const sx of [-1, 1]) est.push(cajaEn(.04, 1.3, .04, sx * hx, alto + .65, -hz)); }
  malla(unir(est), mat.acero, 0, 0, 0, g);
  if (entrepano) caja(ancho - .14, .02, fondo - .14, mat.aceroOsc, 0, .2, 0, g, { sombra: false });
  if (lampara) { caja(ancho - .06, .05, .12, mat.lampara, 0, alto + 1.3, -hz + .25, g); const t = caja(ancho - .2, .025, .05, luz('#ffffff', 6), 0, alto + 1.27, -hz + .25, g, { sombra: false }); g.userData.tubo = t; }
  if (respaldo) caja(ancho, .9, .03, mat.grisClaro, 0, alto + .45, -fondo / 2 + .015, g);
  g.userData.alto = alto; g.userData.kit = 'mesa';
  return g;
}

/* Pantalla andon colgante. Origen: centro de la pantalla, mira a +z.
   userData.poner({ titulo, filas: [[texto, valor, color], ...] }) la vuelve a pintar. */
export function andon({ ancho = 1.5, titulo = 'Línea', filas = [['Meta', 420], ['Real', 388, 'amarillo'], ['OEE', '81%', '#4fd18b']], cuelga = 3.4, brillo = 1.6 } = {}) {
  const g = grupo('andon'), alto = ancho * .52, t = texAndon({ titulo, filas });
  caja(ancho, alto, .08, mat.aceroOsc, 0, 0, 0, g);
  const p = plano(ancho - .08, alto - .08, matPantalla(t, brillo), 0, 0, .045, 0, g); p.userData.din = true;
  if (cuelga > 0) for (const s of [-.4, .4]) cil(.004, .004, cuelga, mat.aceroOsc, s * ancho, alto / 2 + cuelga / 2, 0, g, 4, { sombra: false });
  g.userData.kit = 'andon'; g.userData.poner = d => t.poner(d); g.userData.textura = t;
  return g;
}

/* Torre de luces (verde, ámbar, rojo). Origen: base del poste.
   userData.poner('verde' | 'ambar' | 'rojo' | null | ['rojo', 'ambar'], { parpadeo: true }) */
export function torre({ alto = .4, colores = ['rojo', 'ambar', 'verde'], r = .055, estado = 'verde' } = {}) {
  const g = grupo('torre'), u = g.userData, focos = {};
  cil(.022, .022, alto, mat.inox, 0, alto / 2, 0, g, 12); cil(.05, .06, .03, mat.aceroOsc, 0, .015, 0, g, 14);
  colores.slice().reverse().forEach((n, i) => {
    const m = emisivo(n === 'ambar' ? COLOR.ambar : n, .08, { rugosidad: .3 }); const f = cil(r, r, .085, m, 0, alto + .05 + i * .095, 0, g, 20); f.userData.din = true; focos[n] = { m, f, on: false };
    cil(r + .006, r + .006, .012, mat.aceroOsc, 0, alto + .1 + i * .095, 0, g, 20);
  });
  cil(r * .8, r + .006, .03, mat.aceroOsc, 0, alto + .012 + colores.length * .095, 0, g, 20);
  Object.assign(u, { kit: 'torre', estado: null, parpadeo: false, focos });
  u.poner = (e, { parpadeo = false } = {}) => { u.estado = e; u.parpadeo = parpadeo; const on = Array.isArray(e) ? e : e ? [e] : []; for (const n in focos) focos[n].on = on.includes(n); };
  u.actualizar = (dt, t) => { for (const n in focos) { const f = focos[n], k = f.on ? (u.parpadeo ? (Math.sin(t * 9) > 0 ? 1 : .08) : 1) : 0; f.m.emissiveIntensity += ((k ? 3.2 * k : .06) - f.m.emissiveIntensity) * Math.min(1, dt * 18); } };
  u.poner(estado);
  return g;
}

/* Extractor de pared con aspas que giran. Origen: centro de la carcasa, pegado al muro, mira a +z.
   userData.encender(true | false), userData.vel (rad/s deseados), userData.bamboleo (0 a 1: balero dañado), userData.giro (0 a 1) */
export function extractor({ tam = .86, ducto = 7.6, aspas = 5, vel = 7.5, encendido = true, bamboleo = 0 } = {}) {
  const g = grupo('extractor'), u = g.userData, r = tam * .42;
  caja(tam, tam, .34, pintado('#7c868f', { metal: .6 }), 0, 0, .17, g);
  const an = new THREE.Mesh(new THREE.TorusGeometry(r, .03, 10, 40), mat.aceroOsc); an.position.z = .35; an.castShadow = true; g.add(an);
  const hu = new THREE.Mesh(new THREE.CircleGeometry(r, 40), mat.hueco); hu.position.z = .2; g.add(hu);
  const rotor = grupo('aspas', g, { din: true }); rotor.position.z = .27;
  const gA = new THREE.BoxGeometry(r * .83, r * .28, .012).translate(r * .47, 0, 0);
  for (let i = 0; i < aspas; i++) { const a = new THREE.Mesh(gA, mat.inox); a.rotation.z = i * PI * 2 / aspas; a.rotation.x = .35; rotor.add(a); }
  cil(r * .17, r * .17, .08, mat.aceroOsc, 0, 0, 0, rotor, 16).rotation.x = PI / 2;
  const rej = []; for (let i = -3; i <= 3; i++) rej.push(cajaEn(.008, 2 * r * .97 * Math.cos(Math.asin(Math.abs(i) / 3.6)), .008, i * r * .28, 0, .36));
  malla(unir(rej), mat.aceroOsc, 0, 0, 0, g, false);
  if (ducto > 0) cil(.2, .2, ducto, mat.inox, 0, tam / 2 + ducto / 2, .17, g, 16, { sombra: false });
  Object.assign(u, { kit: 'extractor', vel, encendido, bamboleo, omega: encendido ? vel : 0, rotor });
  u.encender = on => { u.encendido = !!on; };
  Object.defineProperty(u, 'giro', { get: () => Math.min(1, Math.abs(u.omega) / (u.vel || 1)) });
  u.actualizar = (dt, t) => {
    const obj = u.encendido ? u.vel : 0; u.omega += (obj - u.omega) * Math.min(1, dt * (obj > u.omega ? .8 : .35));
    rotor.rotation.z -= u.omega * dt; rotor.position.x = Math.sin(t * 31) * .002 * u.bamboleo * u.giro;
  };
  return g;
}

/* Tablero de control en pedestal: pantalla, pilotos y paro de emergencia. Origen: base del pedestal, mira a +z.
   userData.piloto(i, true | false, { parpadeo }), userData.pantalla(pintar(ctx, w, h)), userData.pilotos */
export function tablero({ ancho = .62, alto = .46, pedestal = 1.25, pilotos = ['verde', 'ambar', 'rojo'], pintar = null, paro = true, giro = 0 } = {}) {
  const g = grupo('tablero'), u = g.userData;
  caja(.08, pedestal, .08, mat.acero, 0, pedestal / 2, 0, g); caja(.34, .03, .3, mat.aceroOsc, 0, .015, 0, g);
  const cab = grupo('cabeza', g); cab.position.set(0, pedestal + alto / 2 - .06, .02); cab.rotation.set(-.18, giro, 0);
  caja(ancho, alto, .12, mat.grisClaro, 0, 0, 0, cab);
  const defecto = (x, w, h) => { x.fillStyle = '#10202c'; x.fillRect(0, 0, w, h); x.fillStyle = '#9fd4ff'; x.font = `600 44px ${DISP}`; x.fillText('Ciclo', 28, 62); x.strokeStyle = '#2b4a60'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(28, 120 + i * 62); x.lineTo(w - 28, 120 + i * 62); x.stroke(); } x.strokeStyle = '#ffb13b'; x.lineWidth = 8; x.beginPath(); [0, 40, 70, 30, 110, 160, 120, 190].forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](28 + i * (w - 56) / 7, h - 40 - v)); x.stroke(); };
  const t = texturaLienzo(620, 380, pintar || defecto);
  const pw = ancho - .1, ph = alto * .62; const ps = plano(pw, ph, matPantalla(t, 1.5), 0, alto / 2 - ph / 2 - .04, .062, 0, cab); ps.userData.din = true;
  u.pilotos = [];
  pilotos.forEach((n, i) => { const m = emisivo(n === 'ambar' ? COLOR.ambar : n, .08, { rugosidad: .3 }); const p = cil(.022, .022, .02, m, -ancho / 2 + .07 + i * .07, -alto / 2 + .07, .066, cab, 14, { sombra: false }); p.rotation.x = PI / 2; p.userData.din = true; u.pilotos.push({ m, on: false, parpadeo: false, nombre: n }); });
  if (paro) { cil(.034, .034, .012, mat.amarillo, ancho / 2 - .08, -alto / 2 + .07, .066, cab, 16, { sombra: false }).rotation.x = PI / 2; cil(.026, .022, .03, mat.rojo, ancho / 2 - .08, -alto / 2 + .07, .085, cab, 16, { sombra: false }).rotation.x = PI / 2; }
  Object.assign(u, { kit: 'tablero', textura: t, cabeza: cab });
  u.piloto = (i, on, { parpadeo = false } = {}) => { const p = typeof i === 'number' ? u.pilotos[i] : u.pilotos.find(q => q.nombre === i); if (p) { p.on = !!on; p.parpadeo = parpadeo; } };
  u.pantalla = f => t.repintar(f);
  u.actualizar = (dt, tt) => { for (const p of u.pilotos) { const k = p.on ? (p.parpadeo ? (Math.sin(tt * 9) > 0 ? 1 : .05) : 1) : 0; p.m.emissiveIntensity += ((k ? 3 * k : .06) - p.m.emissiveIntensity) * Math.min(1, dt * 18); } };
  return g;
}

/* Contenedor de scrap o de piezas. etiqueta: texto en el frente. userData.nivel(0 a 1) sube el montón. */
export function contenedor({ ancho = .6, fondo = .45, alto = .4, color: c = 'rojo', etiqueta: txt = null, nivel = 0, relleno = '#5d6168' } = {}) {
  const g = grupo('contenedor'), m = plastico(c, { rugosidad: .6 }), e = .025, u = g.userData;
  const ps = [cajaEn(ancho, e, fondo, 0, e / 2, 0), cajaEn(ancho, alto, e, 0, alto / 2, fondo / 2 - e / 2), cajaEn(ancho, alto, e, 0, alto / 2, -fondo / 2 + e / 2), cajaEn(e, alto, fondo, ancho / 2 - e / 2, alto / 2, 0), cajaEn(e, alto, fondo, -ancho / 2 + e / 2, alto / 2, 0),
    cajaEn(ancho + .04, .03, .04, 0, alto - .015, fondo / 2), cajaEn(ancho + .04, .03, .04, 0, alto - .015, -fondo / 2), cajaEn(.04, .03, fondo + .04, ancho / 2, alto - .015, 0), cajaEn(.04, .03, fondo + .04, -ancho / 2, alto - .015, 0)];
  malla(unir(ps), m, 0, 0, 0, g);
  const pila = caja(ancho - e * 2 - .01, 1, fondo - e * 2 - .01, mate(relleno, { rugosidad: .8 }), 0, 0, 0, g, { sombra: false }); pila.userData.din = true;
  if (txt) etiqueta(Array.isArray(txt) ? txt : [txt], { ancho: Math.min(ancho * .8, .5), alto: Math.min(alto * .5, .2), w: 512, h: 205, tam: 84, padre: g, y: alto * .55, z: fondo / 2 + .003 });
  contacto(ancho + .4, fondo + .4, 0, 0, g, .45);
  u.kit = 'contenedor'; u.alto = alto;
  u.nivel = k => { k = clamp(k, 0, 1); u.k = k; const h = Math.max(.001, (alto - e - .02) * k); pila.scale.y = h; pila.position.y = e + h / 2; pila.visible = k > 0.005; };
  u.nivel(nivel);
  return g;
}

/* Anaquel con gavetas de colores (refacciones, herramental, materiales). Estático. */
export function anaquel({ ancho = 1.8, alto = 2.0, fondo = .5, niveles = 4, gavetas = 5, colores = ['#2f5c8f', '#c8282e', '#f3c318', '#2e9461'], semilla = 5 } = {}) {
  const g = grupo('anaquel'), est = [], r = azar(semilla), porColor = colores.map(() => []);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) est.push(cajaEn(.04, alto, .04, sx * (ancho / 2 - .02), alto / 2, sz * (fondo / 2 - .02)));
  for (let k = 0; k < niveles; k++) {
    const y = .12 + (alto - .3) * k / (niveles - 1 || 1); est.push(cajaEn(ancho, .025, fondo, 0, y, 0));
    const w = (ancho - .12) / gavetas;
    for (let i = 0; i < gavetas; i++) if (r() > .12) { const h = .16 + r() * .06; porColor[(k + Math.floor(r() * 2)) % colores.length].push(cajaEn(w - .03, h, fondo - .08, -ancho / 2 + .06 + (i + .5) * w, y + .0125 + h / 2, .01)); }
  }
  malla(unir(est), mat.acero, 0, 0, 0, g);
  porColor.forEach((gs, i) => { if (gs.length) malla(unir(gs), plastico(colores[i]), 0, 0, 0, g); });
  contacto(ancho + .5, fondo + .6, 0, 0, g, .45);
  return g;
}

/* Barandal de seguridad amarillo a lo largo de x. Estático. */
export function barandal({ largo = 3, alto = 1.05, color: c = 'amarillo' } = {}) {
  const g = grupo('barandal'), ps = [], n = Math.max(2, Math.round(largo / 1.5) + 1);
  for (let i = 0; i < n; i++) { const x = -largo / 2 + largo * i / (n - 1); ps.push(cilEn(.03, alto, x, alto / 2, 0, 10), cajaEn(.16, .015, .16, x, .0075, 0)); }
  for (const y of [alto, alto * .52]) ps.push(cilEn(.025, largo, 0, y, 0, 10, 'x'));
  malla(unir(ps), pintado(c, { rugosidad: .5, metal: .15 }), 0, 0, 0, g);
  return g;
}

/* Prensa de cuatro columnas con platina que sube y baja. Sirve de base para termoformadoras, laminadoras y moldes.
   Origen: centro en el piso. La cama queda a userData.yCama; ahí se apoya la pieza.
   userData: platina (grupo que se mueve), cama (grupo fijo para herramental inferior), herramental (grupo bajo la platina),
             abrir(k) 1 abierta, 0 cerrada; k (apertura actual); ciclo({ bajar, sostener, subir }) → promesa; alCerrar, alAbrir */
export function prensa({ ancho = 2.5, fondo = 1.35, alto = 2.75, carrera = .8, color: c = '#35608f', guarda = true, rotulo = 'Prensa hidráulica', manometro = true, hidraulica = true } = {}) {
  const g = grupo('prensa'), u = g.userData, mC = pintado(c, { rugosidad: .45, metal: .35 }), hx = ancho / 2 - .23, hz = fondo / 2 - .17, yCama = .86;
  contacto(ancho + 1.1, fondo + 1.05, 0, 0, g, .6);
  caja(ancho, .72, fondo, mC, 0, .4, 0, g); caja(ancho + .1, .06, fondo + .1, mat.aceroOsc, 0, .03, 0, g);
  caja(ancho - .2, .5, .02, mat.grisClaro, 0, .42, fondo / 2 + .011, g);
  const rej = []; for (const x of [-.29, 0, .29]) rej.push(cajaEn(ancho * .2, .3, .012, x * ancho, .42, fondo / 2 + .025)); malla(unir(rej), mat.aceroOsc, 0, 0, 0, g, false);
  caja(ancho - .4, .09, fondo - .2, mat.aluminio, 0, .805, 0, g);
  const col = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { col.push(cilEn(.055, alto - .85, sx * hx, .85 + (alto - .85) / 2, sz * hz, 20)); col.push(cilEn(.1, .1, sx * hx, .9, sz * hz, 20)); }
  malla(unir(col), mat.inox, 0, 0, 0, g);
  caja(ancho - .05, .26, fondo - .05, mC, 0, alto - .13, 0, g);
  cil(.2, .2, .5, mat.aluminio, 0, alto + .25, 0, g, 28);
  const cama = grupo('cama', g); cama.position.y = yCama;
  const pl = grupo('platina', g, { din: true });
  caja(ancho - .4, .13, fondo - .25, mat.aluminio, 0, .065, 0, pl);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cil(.085, .085, .16, mat.aceroOsc, sx * hx, .065, sz * hz, pl, 18);
  const herr = grupo('herramental', pl);
  const vast = cil(.075, .075, 1, mat.cromo, 0, 0, 0, g, 20); vast.userData.din = true;
  if (guarda) for (const x of [-ancho / 2 - .3, ancho / 2 + .17]) { caja(.07, 1.0, .07, mat.amarillo, x, .5, fondo / 2 + .32, g); caja(.1, .02, .1, mat.aceroOsc, x, .01, fondo / 2 + .32, g); }
  // cortina de luz entre los postes: dos emisores y un velo que solo se nota de cerca
  let cortina = null;
  if (guarda) {
    const mLed = emisivo('#ff3b30', 2.2, { base: '#3a1010' });
    for (const x of [-ancho / 2 - .3, ancho / 2 + .17]) caja(.018, .62, .012, mLed, x + (x < 0 ? .036 : -.036), .62, fondo / 2 + .32, g, { sombra: false });
    cortina = plano(ancho + .4, .62, new THREE.MeshBasicMaterial({ color: color('#ff3b30'), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), -.065, .62, fondo / 2 + .32, 0, g);
    cortina.castShadow = false; cortina.receiveShadow = false; cortina.userData.din = true; cortina.visible = false;   // enciéndanla (userData.cortina.visible = true) cuando alguien la interrumpe
  }
  // tuercas de las columnas, franja de seguridad en la platina y placa de la corona
  const tu = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { tu.push(cilEn(.095, .07, sx * hx, alto + .035, sz * hz, 6)); tu.push(cilEn(.045, .06, sx * hx, alto + .09, sz * hz, 12)); }
  malla(unir(tu), mat.aceroOsc, 0, 0, 0, g);
  const tF = TX.franjas(); tF.repeat.set(Math.max(4, Math.round((ancho - .4) / .07)), 1);
  plano(ancho - .4, .07, conTextura(tF, { roughness: .6 }), 0, .065, (fondo - .25) / 2 + .002, 0, pl);
  if (rotulo) etiqueta([rotulo], { ancho: Math.min(1.1, ancho * .42), alto: .15, padre: g, x: -ancho * .2, y: alto - .13, z: fondo / 2 - .025 + .003, fondo: '#141a22', tinta: '#f3f1ea', w: 1024, h: 146, tam: 84 });
  // manómetro en la corona: sube al cerrar
  let mano = null;
  if (manometro) { mano = caratula({ r: .1, min: 0, max: 250, paso: 50, unidad: 'bar', valor: 12, zonas: [[0, 180, '#2e9461'], [180, 220, '#f3c318'], [220, 250, '#d42a2f']] }); mano.position.set(ancho * .3, alto - .13, fondo / 2 - .025 + .026); g.add(mano); }
  // unidad hidráulica atrás, con motor y mangueras al cilindro
  if (hidraulica) {
    const zU = -fondo / 2 - .42, xU = ancho * .22;
    caja(.9, .62, .55, pintado('#2b3440', { rugosidad: .5, metal: .4 }), xU, .37, zU, g); caja(.96, .05, .61, mat.aceroOsc, xU, .03, zU, g);
    const mo = cil(.15, .15, .42, pintado(c, { rugosidad: .4, metal: .5 }), xU - .12, .9, zU, g, 24); const al = []; for (let i = 0; i < 7; i++) al.push(cilEn(.165, .012, xU - .12, .74 + i * .05, zU, 24)); malla(unir(al), mat.aceroOsc, 0, 0, 0, g, false);
    cil(.05, .05, .1, mat.aceroOsc, xU - .12, 1.16, zU, g, 16); cil(.06, .06, .16, mat.amarillo, xU + .26, .76, zU + .1, g, 16); mo.userData.motor = true;
    const mH = pintado('#15181d', { rugosidad: .55, metal: .1 });
    tubo([[xU + .05, .7, zU], [xU + .05, 1.5, zU + .02], [.16, alto + .2, -fondo / 2 - .1], [.1, alto + .46, -.08], [.07, alto + .5, 0]], .026, mH, g, { tramos: 36 });
    tubo([[xU + .2, .7, zU], [xU + .22, 1.7, zU + .05], [.34, alto + .1, -fondo / 2 - .06], [.2, alto + .3, -.14], [.19, alto + .3, -.02]], .026, mH, g, { tramos: 36 });
    contacto(1.3, .95, xU, zU, g, .5);
  }
  const yCerrada = yCama + .16, yAbierta = yCerrada + carrera, yTecho = alto - .26;
  Object.assign(u, { kit: 'prensa', platina: pl, cama, herramental: herr, manometro: mano, cortina, presion: 165, yCama, k: 1, kObj: 1, velK: 1.2, alCerrar: null, alAbrir: null, enCiclo: false, ancho, fondo, alto });
  const coloca = () => { const y = lerp(yCerrada, yAbierta, u.k); pl.position.y = y; const L = Math.max(.02, yTecho - (y + .13)); vast.scale.y = L; vast.position.y = y + .13 + L / 2; };
  u.abrir = (k, { seg = null } = {}) => { u.kObj = clamp(k, 0, 1); if (seg != null) u.velK = Math.abs(u.kObj - u.k) / Math.max(.01, seg); };
  let cola = null;
  /* Baja, sostiene y sube. Devuelve una promesa que se cumple al terminar de abrir. */
  u.ciclo = ({ bajar = .9, sostener = 1.2, subir = .9 } = {}) => new Promise(ok => { cola = { fase: 'bajar', t: 0, bajar, sostener, subir, ok }; u.enCiclo = true; u.abrir(0, { seg: bajar }); });
  u.actualizar = dt => {
    const d = u.kObj - u.k; if (Math.abs(d) > 1e-4) { u.k += clamp(d, -u.velK * dt, u.velK * dt); coloca(); }
    if (!cola) return;
    if (cola.fase === 'bajar' && Math.abs(u.kObj - u.k) < 1e-3) { cola.fase = 'sostener'; cola.t = 0; if (mano) mano.userData.poner(u.presion); if (u.alCerrar) u.alCerrar(); }
    else if (cola.fase === 'sostener') { cola.t += dt; if (cola.t >= cola.sostener) { cola.fase = 'subir'; if (mano) mano.userData.poner(12); u.abrir(1, { seg: cola.subir }); } }
    else if (cola.fase === 'subir' && Math.abs(u.kObj - u.k) < 1e-3) { const c0 = cola; cola = null; u.enCiclo = false; if (u.alAbrir) u.alAbrir(); c0.ok(); }
  };
  coloca();
  return g;
}

/* Instrumento de aguja de pared (termómetro, manómetro). Origen: centro, mira a +z.
   userData.poner(valor) mueve la aguja con inercia; userData.temblor (unidades) la hace vibrar. */
export function caratula({ r = .16, min = 0, max = 50, paso = 10, unidad = '°C', titulo = '', zonas, valor = 22, temblor = 0 } = {}) {
  const g = grupo('caratula'), u = g.userData;
  const bis = cil(r * 1.09, r * 1.09, .05, pintado('#1f2630', { rugosidad: .35, metal: .6 }), 0, 0, 0, g, 40); bis.rotation.x = PI / 2;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(r, 48), conTextura(texCaratula({ min, max, paso, unidad, titulo, ...(zonas ? { zonas } : {}) }), { roughness: .35 })); dial.position.z = .027; g.add(dial);
  const ag = grupo('aguja', g, { din: true }); ag.position.z = .031;
  const a1 = new THREE.Mesh(new THREE.BoxGeometry(r * .81, r * .038, .003).translate(r * .31, 0, 0), pintado('#d42a2f', { rugosidad: .4, metal: 0 })); ag.add(a1);
  ag.add(new THREE.Mesh(new THREE.CylinderGeometry(r * .075, r * .075, .006, 16).rotateX(PI / 2), mat.aceroOsc));
  const vd = new THREE.Mesh(new THREE.CircleGeometry(r, 48), vidrio({ opacidad: .12 })); vd.position.z = .036; g.add(vd);
  Object.assign(u, { kit: 'caratula', valor, objetivo: valor, temblor, min, max });
  const ang = v => -(PI * .75 + PI * 1.5 * (clamp(v, min, max) - min) / (max - min));
  u.poner = (v, { ya = false } = {}) => { u.objetivo = v; if (ya) { u.valor = v; ag.rotation.z = ang(v); } };
  u.actualizar = (dt, t) => { u.valor += (u.objetivo - u.valor) * Math.min(1, dt * 2.2); ag.rotation.z = ang(u.valor + (u.temblor ? (Math.sin(t * 3.3) * .7 + Math.sin(t * 7.1) * .3) * u.temblor : 0)); };
  ag.rotation.z = ang(valor);
  return g;
}

/* Reloj de pared. userData.poner(horas decimales): 16.2 son las 4:12 de la tarde. Las manecillas llegan girando. */
export function reloj({ r = .22, hora = 10 } = {}) {
  const g = grupo('reloj'), u = g.userData;
  cil(r * 1.08, r * 1.08, .05, mat.negro, 0, 0, 0, g, 40).rotation.x = PI / 2;
  const t = texturaLienzo(256, 256, (x, S) => { const c = S / 2; x.fillStyle = '#f6f6f3'; x.beginPath(); x.arc(c, c, c - 2, 0, 7); x.fill(); x.strokeStyle = '#1F2630'; for (let i = 0; i < 60; i++) { const a = i * PI / 30, L = i % 5 ? 6 : 16; x.lineWidth = i % 5 ? 2 : 6; x.beginPath(); x.moveTo(c + Math.cos(a) * (c - 12), c + Math.sin(a) * (c - 12)); x.lineTo(c + Math.cos(a) * (c - 12 - L), c + Math.sin(a) * (c - 12 - L)); x.stroke(); } });
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 40), conTextura(t, { roughness: .5 })); d.position.z = .027; g.add(d);
  const mk = (L, w, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, L, .004).translate(0, L * .4, 0), mate(col, { rugosidad: .5 })); m.userData.din = true; g.add(m); return m; };
  const h = mk(r * .55, r * .07, '#1F2630'), m = mk(r * .85, r * .045, '#1F2630'); h.position.z = .03; m.position.z = .034;
  Object.assign(u, { kit: 'reloj', hora, objetivo: hora });
  const pinta = () => { const hh = u.hora % 12; h.rotation.z = -hh / 12 * PI * 2; m.rotation.z = -(u.hora % 1) * PI * 2; };
  u.poner = (v, { ya = false } = {}) => { u.objetivo = v; if (ya) { u.hora = v; pinta(); } };
  u.actualizar = dt => { const dif = u.objetivo - u.hora; if (Math.abs(dif) > 1e-4) { u.hora += Math.abs(dif) < .002 ? dif : dif * Math.min(1, dt * 2.4); pinta(); } };
  pinta();
  return g;
}

/* Tambo de 200 litros con cinchos y etiqueta opcional */
export function tambo({ color: c = '#1f4e8c', etiqueta: txt = null, r = .29, alto = .88 } = {}) {
  const g = grupo('tambo');
  cil(r, r, alto, pintado(c, { rugosidad: .35, metal: .5 }), 0, alto / 2, 0, g, 28);
  malla(unir([cilEn(r + .01, .03, 0, alto * .25, 0, 28), cilEn(r + .01, .03, 0, alto * .75, 0, 28), cilEn(r + .005, .02, 0, alto - .01, 0, 28)]), mat.aceroOsc, 0, 0, 0, g, false);
  if (txt) etiqueta(Array.isArray(txt) ? txt : [txt], { ancho: .34, alto: .26, tam: 64, borde: COLOR.rojo, padre: g, y: alto * .55, z: r + .002 });
  contacto(r * 3.4, r * 3.4, 0, 0, g, .5);
  return g;
}
/* Tarima de madera, con cajas de cartón encima si cajas > 0 */
export function tarima({ ancho = 1.2, fondo = 1.0, cajas = 0, semilla = 1 } = {}) {
  const g = grupo('tarima'), ps = [], r = azar(semilla * 13 + 2);
  for (let i = 0; i < 5; i++) ps.push(cajaEn(ancho, .022, fondo * .16, 0, .129, -fondo / 2 + fondo * .08 + i * (fondo * .84) / 4));
  for (const x of [-1, 0, 1]) ps.push(cajaEn(.1, .09, fondo, x * (ancho / 2 - .05), .073, 0));
  for (let i = 0; i < 3; i++) ps.push(cajaEn(ancho, .022, fondo * .14, 0, .011, -fondo / 2 + fondo * .07 + i * (fondo * .86) / 2));
  malla(unir(ps), mat.madera, 0, 0, 0, g);
  if (cajas > 0) { const cs = []; let y = .14; for (let k = 0; k < cajas; k++) { const w = ancho * (.5 + r() * .4), h = .34 + r() * .25, d = fondo * (.55 + r() * .35); cs.push(cajaEn(w, h, d, (r() - .5) * (ancho - w) * .6, y + h / 2, (r() - .5) * (fondo - d) * .6, (r() - .5) * .3)); y += h; } malla(unir(cs), mat.carton, 0, 0, 0, g); }
  contacto(ancho + .5, fondo + .5, 0, 0, g, .5);
  return g;
}
/* Monitor o pantalla plana con contenido pintado. userData.pintar(fn) lo actualiza. Mira a +z. */
export function monitor({ ancho = .6, alto = .36, pintar = null, brillo = 1.5, marco = .02 } = {}) {
  const g = grupo('monitor'), t = texturaLienzo(Math.round(ancho / alto * 512), 512, pintar || ((x, w, h) => { x.fillStyle = '#10202c'; x.fillRect(0, 0, w, h); }));
  caja(ancho + marco * 2, alto + marco * 2, .03, mat.negro, 0, 0, 0, g);
  const p = plano(ancho, alto, matPantalla(t, brillo), 0, 0, .016, 0, g); p.userData.din = true;
  g.userData.kit = 'monitor'; g.userData.textura = t; g.userData.pintar = f => t.repintar(f);
  return g;
}
/* Muro interior de block pintado con franja de color (respaldo de estación). Origen: centro en el piso. La cara buena mira a +z. */
export function muroBlock({ largo = 10.5, alto = 3.6, grosor = .22, franja = '#C8282E', arriba = '#c7c2b8', abajo = '#5b636e' } = {}) {
  const g = grupo('muro'), t = TX.muroBlock({ arriba, abajo, franja }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(largo / 3.5)), 1);
  const cara = conTextura(t, { roughness: .92 }), o = mat.gris;
  const m = new THREE.Mesh(new THREE.BoxGeometry(largo, alto, grosor), [o, o, o, o, cara, o]); m.position.y = alto / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
  caja(largo + .1, .08, grosor + .08, mat.aceroOsc, 0, alto + .02, 0, g);
  g.userData.frente = grosor / 2;
  return g;
}
