/* Kit 3D de la academia. Personajes.
   Actores Kenney (CC0) recoloreados por rol, con animaciones, caminata por ruta, mirada y gestos para entrevistas.
   El esqueleto Kenney tiene 7 huesos (root, piernas, torso, brazos, cabeza): no hay codos, manos ni boca.
   Los gestos se suman encima de la animación base, así que se pueden usar mientras el actor trabaja o habla. */
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { cargarGLB, contacto } from './piezas.js';

const PI = Math.PI, clamp = THREE.MathUtils.clamp;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V3 = p => p.isVector3 ? p.clone() : Array.isArray(p) ? (p.length === 2 ? new THREE.Vector3(p[0], 0, p[1]) : new THREE.Vector3(p[0], p[1], p[2])) : new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0);

/* Modelos disponibles en modelos/personajes/character-<modelo>.glb */
export const MODELOS = ['female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f', 'male-a', 'male-b', 'male-c', 'male-d', 'male-e', 'male-f', 'male-g', 'worker'];
/* Color de camisa por rol (el mismo criterio en los tres casos) */
export const ROL = { operador: '#D8343A', calidad: '#2E9461', mantenimiento: '#2F5C8F', supervisor: '#2D4E7E', ingenieria: '#6B7480', gerencia: '#3E4652', almacen: '#F08A24', visita: '#8556A8' };
/* Nombres en español para las animaciones Kenney. También puedes usar el nombre original ('interact-right'). */
export const ANIM = { reposo: 'idle', caminar: 'walk', correr: 'sprint', trabajar: 'interact-right', trabajarIzq: 'interact-left', cargar: 'holding-both', caminarCargando: 'carga', sostener: 'holding-right', recoger: 'pick-up', sentado: 'sit', agachado: 'crouch', si: 'emote-yes', no: 'emote-no' };

/* Gestos: cada uno escribe desplazamientos (radianes) sobre cabeza (c), torso (t), brazo derecho (d) e izquierdo (i).
   u va de 0 a 1 a lo largo del gesto; p es la envolvente (entra, sostiene, sale). */
const env = u => ss(0, .18, u) * (1 - ss(.78, 1, u));
export const GESTOS = {
  asentir: { dur: 1.2, f: (o, u, p) => { o.c.x += (Math.sin(u * PI * 5 - .4) * .2 + .08) * p; o.t.x += .03 * p; } },
  negar: { dur: 1.4, f: (o, u, p) => { o.c.y += Math.sin(u * PI * 4.5) * .36 * p; o.c.x += .05 * p; } },
  hombros: { dur: 1.6, f: (o, u, p) => { o.d.z -= .5 * p; o.i.z += .5 * p; o.d.x -= .32 * p; o.i.x -= .32 * p; o.c.z += .14 * p; o.c.x -= .06 * p; o.t.x -= .04 * p; } },
  senalar: { dur: 2.2, f: (o, u, p, g) => { o.d.x -= (PI / 2 - (g.elev || 0)) * p; o.d.y += (g.giro || 0) * p; o.c.y += (g.giro || 0) * .6 * p; o.t.y += (g.giro || 0) * .25 * p; } },
  bajarMirada: { dur: 2.4, f: (o, u, p) => { o.c.x += .42 * p; o.t.x += .1 * p; o.c.y += .12 * p; } },
  pensar: { dur: 2.2, f: (o, u, p) => { o.c.z += .2 * p; o.c.x -= .14 * p; o.c.y -= .2 * p; o.d.x -= .5 * p; o.d.z += .35 * p; } },
  saludar: { dur: 1.8, f: (o, u, p) => { o.d.z -= (2.3 + Math.sin(u * PI * 6) * .28) * p; o.c.z -= .08 * p; } },
  sorpresa: { dur: 1.0, f: (o, u, p) => { o.t.x -= .14 * p; o.c.x -= .18 * p; o.d.z -= .5 * p; o.i.z += .5 * p; } },
  explicar: { dur: 2.0, f: (o, u, p) => { o.d.x -= (.75 + Math.sin(u * PI * 4) * .18) * p; o.i.x -= (.55 + Math.sin(u * PI * 4 + 1.6) * .18) * p; o.d.z -= .18 * p; o.i.z += .18 * p; } },
  brazosCruzados: { dur: 2.4, f: (o, u, p) => { o.d.x -= .9 * p; o.i.x -= .9 * p; o.d.z += .55 * p; o.i.z -= .55 * p; o.t.x -= .05 * p; } }
};

/* Precarga modelos para que crearActor no espere (opcional) */
export function cargarPersonajes(modelos = MODELOS) { return Promise.all(modelos.map(m => cargarGLB(`personajes/character-${m}.glb`))); }

/* Recolorea camisa (torso y brazos) y pantalón de un modelo Kenney.
   Los modelos pintan con una paleta de 16 × 4 celdas que comparten varias prendas, así que no se repinta la celda:
   se mueven las UV de los vértices de la prenda a celdas libres (fila 0) con el color nuevo.
   No toca piel, manos (o guantes), cabeza ni zapatos. Las prendas secundarias (cuello, cinturón) quedan en un tono vecino. */
function recolorear(modelo, camisa, pantalon) {
  let cuerpo = null, cabeza = null; modelo.traverse(o => { if (o.isSkinnedMesh) { if (/head/.test(o.name)) cabeza = cabeza || o; else cuerpo = cuerpo || o; } });
  if (!cuerpo || !cuerpo.material.map) return null;
  modelo.updateMatrixWorld(true);
  const img = cuerpo.material.map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const cw = c.width / 16, ch = c.height / 4, celda = (uv, i) => Math.min(15, Math.floor(uv.getX(i) * 16)) + Math.min(3, Math.floor(uv.getY(i) * 4)) * 16;
  const rgb = k => x.getImageData((k % 16 + .5) * cw, (Math.floor(k / 16) + .5) * ch, 1, 1).data, lum = k => { const d = rgb(k); return (.2126 * d[0] + .7152 * d[1] + .0722 * d[2]) / 255; };
  // piel: la celda de la cara (en todos los modelos Kenney son 220 vértices; si no, la más usada con tono de piel)
  const piel = new Set();
  if (cabeza) { const n = {}, uv = cabeza.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const k = celda(uv, i); n[k] = (n[k] || 0) + 1; }
    const tono = Object.keys(n).map(Number).filter(k => { const d = rgb(k); return d[0] > d[1] && d[1] > d[2] && d[0] > 120; }).sort((a, b) => (n[b] === 220) - (n[a] === 220) || n[b] - n[a]); if (tono.length) piel.add(tono[0]); }
  cuerpo.geometry = cuerpo.geometry.clone();
  const g = cuerpo.geometry, uv = g.attributes.uv, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position, huesos = cuerpo.skeleton.bones;
  const dueno = new Array(uv.count), v = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < uv.count; i++) { let m = 0, w = -1; for (let k = 0; k < 4; k++) { const q = sw.getComponent(i, k); if (q > w) { w = q; m = si.getComponent(i, k); } } dueno[i] = huesos[m] ? huesos[m].name : ''; }
  // mano de cada brazo: el grupo de vértices (por celda) más lejano al hombro
  const mano = {};
  for (const lado of ['arm-left', 'arm-right']) {
    const h = huesos.find(q => q.name === lado); if (!h) continue; h.getWorldPosition(b); const d = {};
    for (let i = 0; i < uv.count; i++) if (dueno[i] === lado) { const k = celda(uv, i); v.fromBufferAttribute(pos, i).applyMatrix4(cuerpo.matrixWorld); (d[k] = d[k] || [0, 0])[0] += v.distanceTo(b); d[k][1]++; }
    const ks = Object.keys(d); if (ks.length > 1) mano[lado] = +ks.sort((p, q) => d[q][0] / d[q][1] - d[p][0] / d[p][1])[0];
  }
  const grupos = { camisa: {}, pantalon: {} };
  for (let i = 0; i < uv.count; i++) {
    const k = celda(uv, i), d = dueno[i]; if (piel.has(k)) continue;
    if (d === 'torso' || ((d === 'arm-left' || d === 'arm-right') && mano[d] !== k)) (grupos.camisa[k] = grupos.camisa[k] || []).push(i);
    else if (d === 'leg-left' || d === 'leg-right') (grupos.pantalon[k] = grupos.pantalon[k] || []).push(i);
  }
  let libre = 0;
  const pintar = (gr, hex, soloMayor) => {
    const ks = Object.keys(gr).map(Number).sort((p, q) => gr[q].length - gr[p].length); if (!ks.length || !hex) return;
    const base = new THREE.Color(hex), l0 = lum(ks[0]);
    for (const k of soloMayor ? ks.slice(0, 1) : ks) {
      if (libre > 15) break;
      const col = base.clone().offsetHSL(0, 0, THREE.MathUtils.clamp((lum(k) - l0) * .45, -.16, .2));
      x.fillStyle = '#' + col.getHexString(); x.fillRect(libre * cw, 0, cw, ch);
      for (const i of gr[k]) uv.setXY(i, (libre + .5) / 16, .5 / 4);
      libre++;
    }
  };
  pintar(grupos.camisa, camisa, false); pintar(grupos.pantalon, pantalon, true);
  uv.needsUpdate = true;
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = cuerpo.material.map.magFilter; t.minFilter = cuerpo.material.map.minFilter; t.generateMipmaps = cuerpo.material.map.generateMipmaps;
  return t;
}
function subClip(clip, huesos, nombre) { const c = clip.clone(); c.name = nombre; c.tracks = c.tracks.filter(t => huesos.some(h => t.name.startsWith(h + '.'))); return c; }

export class Actor {
  constructor(gltf, { color = null, pantalon = null, rol = null, nombre = '', id = '', escala = 2.25, sombra = true } = {}) {
    this.g = new THREE.Group(); this.g.userData.din = true; this.g.name = 'actor ' + (nombre || id);
    this.nombre = nombre; this.id = id || nombre.toLowerCase(); this.rol = rol; this.escala = escala;
    const m = SkeletonUtils.clone(gltf.scene); m.scale.setScalar(escala);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material = o.material.clone(); o.material.roughness = .62; o.material.metalness = 0; } } });
    const camisa = color || (rol && ROL[rol]) || null;
    if (camisa || pantalon) {
      const t = recolorear(m, camisa, pantalon);
      if (t) { let mt = null; m.traverse(o => { if (o.isSkinnedMesh) { if (!mt) { mt = o.material; mt.map = t; } else o.material = mt; } }); }
    }
    this.m = m; this.g.add(m);
    if (sombra) contacto(.95, .8, 0, 0, this.g, .5);
    this.mixer = new THREE.AnimationMixer(m);
    const clips = {}; gltf.animations.forEach(a => { clips[a.name] = a; });
    const piernas = ['leg-left', 'leg-right', 'root'], arriba = ['torso', 'arm-left', 'arm-right', 'head'];
    if (clips.walk && clips['holding-both']) { clips.carga = subClip(clips.walk, piernas, 'carga'); clips.carga.tracks.push(...subClip(clips['holding-both'], arriba, 'x').tracks); }
    this.clips = clips; this.acc = {}; this.cur = null; this.animActual = '';
    this.huesos = {}; m.traverse(o => { if (o.isBone) this.huesos[o.name] = o; });
    this.cabeza = this.huesos.head || null;
    this._reposo = Object.values(this.huesos).map(b => ({ b, q: b.quaternion.clone(), p: b.position.clone() }));
    /* ancla: punto sobre la cabeza para etiquetas y globos (úsala con mundo.proyectar) */
    this.ancla = new THREE.Object3D(); this.ancla.position.set(0, .8 * escala, 0); this.g.add(this.ancla);
    this.pecho = new THREE.Object3D(); this.pecho.position.set(0, .42 * escala, 0); this.g.add(this.pecho);
    this.vel = 1.15; this._ruta = null; this._ang = null; this._habla = 0; this._hablaObj = 0; this._manos = true;
    this._gestos = []; this._ver = null; this._verK = 0; this._verA = { y: 0, x: 0 }; this.carga = null; this._patrulla = null;
    this._o = { c: new THREE.Euler(), t: new THREE.Euler(), d: new THREE.Euler(), i: new THREE.Euler() }; this._q = new THREE.Quaternion();
    this.g.userData.actor = this; this.g.userData.actualizar = (dt, t) => this.actualizar(dt, t);
  }
  /* Coloca al actor: x, z y hacia dónde mira (ry en radianes; 0 mira a +z, hacia la cámara de frente) */
  poner(x, z, ry = null) { this.g.position.set(x, 0, z); if (ry != null) { this.g.rotation.y = ry; this._ang = ry; } return this; }
  get posicion() { return this.g.position; }
  set visible(v) { this.g.visible = v; } get visible() { return this.g.visible; }
  _restaurar() { for (const r of this._reposo) { r.b.quaternion.copy(r.q); r.b.position.copy(r.p); } }
  _accion(n) { if (!this.acc[n]) this.acc[n] = this.mixer.clipAction(this.clips[n]); return this.acc[n]; }
  /* Cambia la animación base. nombre: 'reposo', 'caminar', 'trabajar', 'trabajarIzq', 'cargar', 'recoger', 'sentado', 'si', 'no'...
     { una: true } la toca una vez y se queda en el último cuadro; vel cambia el ritmo. */
  anim(nombre, { una = false, fade = .3, vel = 1 } = {}) {
    if (this._atiende && nombre !== 'reposo') { this._luego = [nombre, { una, fade, vel }]; return this; }
    const n = ANIM[nombre] || nombre; if (!this.clips[n]) return this;
    const a = this._accion(n); this.animActual = nombre;
    if (this.cur === a && !una) { a.timeScale = vel; return this; }
    this._restaurar();
    a.reset(); a.timeScale = vel; a.setLoop(una ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = una; a.enabled = true;
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, false);
    a.play(); this.cur = a; return this;
  }
  /* Camina por una ruta de puntos [x, z] girando el cuerpo. Devuelve una promesa: true al llegar, false si se interrumpió.
     { vel, anim, alFinal: animación al llegar, mirar: ángulo o punto final } */
  caminar(puntos, { vel = this.vel, anim = null, alFinal = null, mirar = null, _ronda = false } = {}) {
    if (!_ronda && this._patrulla) { this._patrulla.parar(); this._patrulla = null; if (this._espera) { const e = this._espera; this._espera = null; e.r(); } }
    this.detener(false);
    const pts = (Array.isArray(puntos) && (Array.isArray(puntos[0]) || (puntos[0] && puntos[0].isVector3)) ? puntos : [puntos]).map(V3);
    const a = anim || (this.carga ? 'caminarCargando' : 'caminar');
    this.anim(a, { vel: clamp(vel / 1.15, .5, 1.8) });
    return new Promise(ok => { this._ruta = { pts, i: 0, vel, ok, alFinal: alFinal || (this.carga ? 'cargar' : 'reposo'), mirar }; });
  }
  /* Va y viene por una lista de puntos, con pausa en cada extremo (supervisor en el pasillo, montacarguista) */
  patrullar(puntos, { pausa = 2.5, vel = 1.05 } = {}) {
    const pts = puntos.map(V3); let i = 0, vivo = true; this._patrulla = { parar: () => { vivo = false; } };
    const sig = async () => { while (vivo) { i = (i + 1) % pts.length; const ok = await this.caminar(pts[i], { vel, _ronda: true }); if (!ok || !vivo) return; await new Promise(r => { this._espera = { t: pausa, r }; }); } };
    this.g.position.copy(pts[0]); sig(); return this;
  }
  detener(reposo = true) {
    if (this._patrulla && reposo) { this._patrulla.parar(); this._patrulla = null; }
    if (this._espera && reposo) { const e = this._espera; this._espera = null; e.r(); }
    if (this._ruta) { const r = this._ruta; this._ruta = null; r.ok(false); }
    if (reposo) this.anim(this.carga ? 'cargar' : 'reposo'); return this;
  }
  get caminando() { return !!this._ruta; }
  /* Gira el cuerpo: hacia un ángulo (radianes), un punto [x, z], un Vector3 u otro actor. null deja de girar. */
  /* Deja lo que hacía y se queda de frente a quien le habla. atender(false) lo regresa a su tarea donde la dejó. */
  atender(on, a = null) {
    if (on) { if (a) this.mirar(a); this._luego = this._ruta || this.animActual !== 'reposo' ? [this.animActual, { vel: this.cur?.timeScale || 1 }] : null; this.anim('reposo'); this._atiende = true; }
    else if (this._atiende) { this._atiende = false; const l = this._luego; this._luego = null; if (l && (this._ruta || !/^c(aminar|orrer|arga$)/.test(l[0]))) this.anim(...l); }
    return this;
  }
  mirar(a) { if (this._atiende) return this; this._ang = a == null ? null : typeof a === 'number' ? a : this._angA(a); return this; }
  _angA(a) { const p = a.g ? a.g.position : a.isObject3D ? a.getWorldPosition(new THREE.Vector3()) : V3(a); return Math.atan2(p.x - this.g.position.x, p.z - this.g.position.z); }
  /* Gira solo la cabeza para seguir un punto, un objeto, la cámara u otro actor (mientras no se le diga otra cosa). null la suelta. */
  verA(a) { this._ver = a || null; return this; }
  /* Habla: cabeceo y manos mientras dura. hablar(true), hablar(false) o hablar(segundos) */
  hablar(on = true, { manos = true } = {}) { this._manos = manos; if (typeof on === 'number') { this._hablaObj = 1; this._hablaFin = on; } else { this._hablaObj = on ? 1 : 0; this._hablaFin = null; } return this; }
  /* Gesto encima de la animación actual. Devuelve una promesa que se cumple al terminar.
     nombre: asentir, negar, hombros, senalar, bajarMirada, pensar, saludar, sorpresa, explicar, brazosCruzados
     { dur, fuerza, hacia: punto u objeto (para senalar), mantener: true lo sostiene hasta soltarGesto() } */
  gesto(nombre, { dur = null, fuerza = 1, hacia = null, mantener = false } = {}) {
    const def = GESTOS[nombre]; if (!def) return Promise.resolve(false);
    const g = { def, nombre, u: 0, dur: dur || def.dur, fuerza, mantener, elev: 0, giro: 0 };
    if (hacia) {
      const p = hacia.g ? hacia.pecho.getWorldPosition(new THREE.Vector3()) : hacia.isObject3D ? hacia.getWorldPosition(new THREE.Vector3()) : V3(hacia);
      const d = p.clone().sub(this.g.position), hombro = .29 * this.escala, plano = Math.hypot(d.x, d.z);
      let giro = Math.atan2(d.x, d.z) - this.g.rotation.y; giro = Math.atan2(Math.sin(giro), Math.cos(giro));
      if (Math.abs(giro) > 1.0) { this.mirar(Math.atan2(d.x, d.z) + (giro > 0 ? -.5 : .5)); giro = giro > 0 ? .5 : -.5; }
      g.giro = giro; g.elev = clamp(Math.atan2(p.y - hombro, plano), -.9, 1.0);
    }
    this._gestos = this._gestos.filter(x => x.nombre !== nombre); this._gestos.push(g);
    return new Promise(ok => { g.ok = ok; });
  }
  soltarGesto(nombre = null) { for (const g of this._gestos) if (!nombre || g.nombre === nombre) g.mantener = false; return this; }
  /* Toma un objeto con las dos manos (queda frente al pecho) y lo suelta. soltar() devuelve el objeto, ya fuera del actor. */
  llevar(obj, { y = .4, z = .18 } = {}) { this.g.add(obj); obj.position.set(0, y * this.escala, z * this.escala); obj.rotation.set(0, 0, 0); this.carga = obj; if (!this._ruta) this.anim('cargar'); return this; }
  soltar(padre = null) { const o = this.carga; this.carga = null; if (o) { const p = padre || this.g.parent; if (p) p.attach(o); else o.removeFromParent(); } if (!this._ruta) this.anim('reposo'); return o; }

  actualizar(dt, t) {
    const g = this.g;
    this._restaurar(); this.mixer.update(dt);
    if (this._espera) { this._espera.t -= dt; if (this._espera.t <= 0) { const e = this._espera; this._espera = null; e.r(); } }
    // ruta
    const r = this._ruta;
    if (r && !this._atiende) {
      const dest = r.pts[r.i], dx = dest.x - g.position.x, dz = dest.z - g.position.z, L = Math.hypot(dx, dz);
      if (L < .03) { g.position.x = dest.x; g.position.z = dest.z; if (++r.i >= r.pts.length) { this._ruta = null; this.anim(r.alFinal, { fade: .25 }); if (r.mirar != null) this.mirar(r.mirar); r.ok(true); } }
      else { const paso = Math.min(L, r.vel * dt); g.position.x += dx / L * paso; g.position.z += dz / L * paso; this._ang = Math.atan2(dx, dz); }
    }
    if (this._ang !== null) { let a = this._ang - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 7); }
    // capa de gestos, habla y mirada
    const o = this._o; o.c.set(0, 0, 0); o.t.set(0, 0, 0); o.d.set(0, 0, 0); o.i.set(0, 0, 0);
    if (this._hablaFin != null) { this._hablaFin -= dt; if (this._hablaFin <= 0) { this._hablaFin = null; this._hablaObj = 0; } }
    this._habla += (this._hablaObj - this._habla) * Math.min(1, dt * 6);
    const h = this._habla;
    if (h > .01) {
      const f = this._fase || (this._fase = Math.random() * 10), tt = t + f;
      o.c.x += (Math.sin(tt * 8.3) * .045 + Math.sin(tt * 3.1) * .03) * h; o.c.y += Math.sin(tt * 2.3) * .07 * h; o.c.z += Math.sin(tt * 1.7) * .03 * h;
      if (this._manos && !this.carga && !this._ruta) { const b = Math.max(0, Math.sin(tt * 2.6)) * h; o.d.x -= .28 * h + .3 * b; o.d.z -= .1 * h; o.i.x -= .16 * Math.max(0, Math.sin(tt * 2.6 + 2.2)) * h; }
    }
    for (let k = this._gestos.length - 1; k >= 0; k--) {
      const ge = this._gestos[k]; let u = ge.u + dt / ge.dur;
      if (ge.mantener && u > .5) u = .5;
      ge.u = u; ge.def.f(o, Math.min(1, u), env(Math.min(1, u)) * ge.fuerza, ge);
      if (u >= 1) { this._gestos.splice(k, 1); if (ge.ok) ge.ok(true); }
    }
    if (this._ver || this._verK > .001) {
      this._verK += ((this._ver ? 1 : 0) - this._verK) * Math.min(1, dt * 5);
      if (this._ver) {
        const a = this._ver, p = a.g ? a.ancla.getWorldPosition(_p).setY(_p.y - .22 * a.escala) : a.isCamera || a.isObject3D ? a.getWorldPosition(_p) : _p.copy(V3(a));
        const d = p.sub(_p2.set(g.position.x, .62 * this.escala, g.position.z)); let y = Math.atan2(d.x, d.z) - g.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y));
        const yy = clamp(y, -1.15, 1.15), xx = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.5, .55);
        this._verA.y += (yy - this._verA.y) * Math.min(1, dt * 6); this._verA.x += (xx - this._verA.x) * Math.min(1, dt * 6);
      }
      o.c.y += this._verA.y * this._verK * .8; o.c.x += this._verA.x * this._verK; o.t.y += this._verA.y * this._verK * .2;
    }
    const H = this.huesos;
    this._suma(H.head, o.c); this._suma(H.torso, o.t); this._suma(H['arm-right'], o.d); this._suma(H['arm-left'], o.i);
  }
  _suma(b, e) { if (!b || (!e.x && !e.y && !e.z)) return; b.quaternion.premultiply(this._q.setFromEuler(e)); }
  destruir() { this.detener(); this.mixer.stopAllAction(); this.g.removeFromParent(); }
}
const _p = new THREE.Vector3(), _p2 = new THREE.Vector3();

/* Crea un actor y lo agrega al mundo.
   { modelo: 'female-e', color: '#D8343A' o rol: 'operador', nombre, id, x, z, ry, anim, escala, pantalon, padre } */
export async function crearActor(mundo, { modelo = 'worker', x = 0, z = 0, ry = 0, anim = 'reposo', vel = 1, padre = null, ...opt } = {}) {
  const gltf = await cargarGLB(`personajes/character-${modelo}.glb`);
  const a = new Actor(gltf, opt); a.modelo = modelo;
  a.poner(x, z, ry); a.anim(anim, { vel }); a.mixer.update(Math.random() * 2);
  if (mundo) mundo.agregar(a.g, padre || mundo.scene);
  return a;
}
