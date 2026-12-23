/* Kit 3D de la academia. Cámara.
   Órbita con límites, caminar con clic en el piso, vistas con nombre, vuelo curvo entre ellas
   (sube y rodea: no cruza las máquinas registradas como obstáculo), seguimiento y sacudida.
   crearMundo() ya la crea y la deja en mundo.cam; solo impórtala si quieres las curvas o una cámara aparte. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* Curvas de movimiento: reciben y devuelven 0..1 */
export const CURVAS = {
  lineal: t => t,
  suave: t => t * t * (3 - 2 * t),
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  entrada: t => t * t * t,
  salida: t => 1 - Math.pow(1 - t, 3),
  rebote: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
};
export const curva = c => typeof c === 'function' ? c : CURVAS[c] || CURVAS.io;
const V3 = p => !p ? null : p.isVector3 ? p.clone() : Array.isArray(p) ? new THREE.Vector3(p[0], p[1], p[2]) : new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0);

export function crearCamara(mundo, o = {}) {
  const { camera, lienzo } = mundo, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
  const controls = new OrbitControls(camera, lienzo);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = (o.distancia || [1.2, 17])[0]; controls.maxDistance = (o.distancia || [1.2, 17])[1];
  controls.minPolarAngle = (o.polar || [.25, 1.48])[0]; controls.maxPolarAngle = (o.polar || [.25, 1.48])[1];
  controls.screenSpacePanning = false; controls.panSpeed = .7; controls.rotateSpeed = .55; controls.zoomSpeed = .9;

  const lim = new THREE.Box3(new THREE.Vector3(-14, .4, -6), new THREE.Vector3(11.5, 2.6, 7));
  const rig = { controls, vistas: {}, limites: lim, alturaMirada: 1.0, fov: o.fov || camera.fov, fovBase: o.fov || camera.fov, caminar: o.caminar !== false, teclado: o.teclado !== false, obstaculos: [] };
  let vuelo = null, bloqueos = 0, siguiendo = null;
  const sac = { off: new THREE.Vector3(), f: 0, dur: 0, t: 0 }, desp = { x: 0, y: 0, ox: 0, oy: 0 };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s0 = new THREE.Spherical(), _s1 = new THREE.Spherical();

  /* En pantallas verticales se abre el campo de visión para no perder la escena por los lados */
  const fovPara = b => { const a = camera.aspect; return a >= 1 ? b : Math.min(78, b / Math.sqrt(a)); };
  const aplicarFov = () => { camera.fov = fovPara(rig.fov); camera.updateProjectionMatrix(); };
  const habilita = () => { controls.enabled = !vuelo && bloqueos === 0; };

  /* Límites del punto que se mira (caja), de distancia y de inclinación */
  rig.limitar = ({ min, max, distancia, polar } = {}) => {
    if (min) lim.min.copy(V3(min)); if (max) lim.max.copy(V3(max));
    if (distancia) { controls.minDistance = distancia[0]; controls.maxDistance = distancia[1]; }
    if (polar) { controls.minPolarAngle = polar[0]; controls.maxPolarAngle = polar[1]; }
    return rig;
  };
  /* Coloca la cámara sin animación */
  rig.poner = ({ p, t, fov } = {}) => {
    terminar(false); if (p) camera.position.copy(V3(p)); if (t) controls.target.copy(V3(t)); if (fov) rig.fov = fov;
    aplicarFov(); camera.lookAt(controls.target); camera.updateMatrixWorld(); return rig;
  };
  rig.estado = () => ({ p: camera.position.clone().sub(sac.off), t: controls.target.clone(), fov: rig.fov });
  /* Vistas con nombre */
  rig.definir = (nombre, v) => { rig.vistas[nombre] = { p: V3(v.p), t: V3(v.t), fov: v.fov || null }; return rig; };
  rig.ir = (nombre, opt = {}) => { const v = rig.vistas[nombre]; if (!v) return Promise.resolve(false); return rig.volar({ p: v.p, t: v.t, fov: v.fov || rig.fovBase, ...opt }); };
  /* Las máquinas altas se registran como obstáculo: el vuelo sube lo necesario para no atravesarlas */
  rig.obstaculo = (obj, margen = .35) => { const b = obj.isBox3 ? obj.clone() : new THREE.Box3().setFromObject(obj); b.expandByScalar(margen); rig.obstaculos.push(b); return b; };
  rig.bloquear = on => { bloqueos = Math.max(0, bloqueos + (on ? 1 : -1)); habilita(); };
  Object.defineProperty(rig, 'volando', { get: () => !!vuelo });
  Object.defineProperty(rig, 'bloqueada', { get: () => bloqueos > 0 });

  function ruta(v, e) {
    // el punto mirado viaja en línea; la cámara gira alrededor de él (esférica) y sube a medio camino
    _a.lerpVectors(v.t0, v.t1, e);
    if (v.via) { _b.copy(v.via.getPoint(e)); }
    else {
      let d = v.s1.theta - v.s0.theta; d = Math.atan2(Math.sin(d), Math.cos(d));
      _s1.set(lerp(v.s0.radius, v.s1.radius, e), lerp(v.s0.phi, v.s1.phi, e), v.s0.theta + d * e);
      _b.setFromSpherical(_s1).add(_a);
    }
    _b.y += Math.sin(Math.PI * e) * v.alza; if (_b.y < .25) _b.y = .25;
    return _b;
  }
  /* Vuela a { p, t } en dur segundos. Devuelve una promesa (true si llegó, false si otro vuelo lo interrumpió).
     alza: metros que sube a medio camino (por omisión, según la distancia). via: puntos intermedios de la cámara. */
  rig.volar = ({ p = null, t = null, dur = 1.7, fov = null, alza = null, curva: cv = 'io', via = null, soltar = true } = {}) => {
    terminar(false);
    const p0 = camera.position.clone().sub(sac.off), t0 = controls.target.clone();
    const t1 = t ? V3(t) : t0.clone(), p1 = p ? V3(p) : p0.clone().add(t1.clone().sub(t0));
    const dist = p0.distanceTo(p1);
    const v = { u: 0, dur: mundo.reducido ? 0 : dur, p0, t0, p1, t1, s0: new THREE.Spherical().setFromVector3(p0.clone().sub(t0)), s1: new THREE.Spherical().setFromVector3(p1.clone().sub(t1)),
      alza: alza != null ? alza : Math.min(2.2, dist * .055), fov0: rig.fov, fov1: fov || rig.fov, cv: curva(cv), via: null, soltar };
    if (via && via.length) v.via = new THREE.CatmullRomCurve3([p0, ...via.map(V3), p1], false, 'centripetal');
    if (alza == null && rig.obstaculos.length && v.dur > 0) {
      // sube hasta que ninguna muestra del recorrido caiga dentro de un obstáculo
      for (let n = 0; n < 9; n++) { let choca = false; for (let i = 1; i < 14 && !choca; i++) { const q = ruta(v, i / 14); for (const b of rig.obstaculos) if (b.containsPoint(q)) { choca = true; break; } } if (!choca) break; v.alza += .5; }
    }
    vuelo = v; habilita();
    return new Promise(ok => { v.ok = ok; if (v.dur <= 0) avanzar(0); });
  };
  function terminar(llego) {
    if (!vuelo) return; const v = vuelo; vuelo = null;
    if (llego) { camera.position.copy(v.p1); controls.target.copy(v.t1); rig.fov = v.fov1; aplicarFov(); camera.lookAt(controls.target); }
    habilita(); if (v.ok) v.ok(llego);
  }
  function avanzar(dt) {
    const v = vuelo; v.u = v.dur > 0 ? Math.min(1, v.u + dt / v.dur) : 1;
    const e = v.cv(v.u);
    camera.position.copy(ruta(v, e)); controls.target.copy(_a);
    if (v.fov1 !== v.fov0) { rig.fov = lerp(v.fov0, v.fov1, e); aplicarFov(); }
    camera.lookAt(controls.target);
    if (v.u >= 1) terminar(true);
  }
  /* Camina: lleva el punto mirado a p (en el piso) conservando el ángulo de la cámara */
  rig.caminarA = (p, { dur = 1.1 } = {}) => {
    const d = V3(p); d.y = rig.alturaMirada; d.clamp(lim.min, lim.max);
    const delta = d.clone().sub(controls.target);
    pisar(p);
    return rig.volar({ p: camera.position.clone().sub(sac.off).add(delta), t: d, dur, alza: .08, curva: 'io' });
  };
  /* Sacudida leve: fuerza en metros, dur en segundos (golpe de prensa, cierre de molde) */
  rig.sacudir = (fuerza = .03, dur = .35) => { if (mundo.reducido) return; sac.f = Math.max(sac.f * (1 - sac.t / (sac.dur || 1)), fuerza); sac.dur = dur; sac.t = 0; };
  /* Sigue a un objeto (un actor, un carrito). null para soltar. */
  rig.seguir = (obj, { suave = 3, altura = null } = {}) => { siguiendo = obj ? { obj, suave, altura: altura ?? rig.alturaMirada } : null; };
  /* Corre el encuadre en píxeles (por ejemplo, cuando un panel tapa un lado de la pantalla) */
  rig.desplazar = (x = 0, y = 0) => { desp.ox = x; desp.oy = y; };

  // huella amarilla donde se hizo clic
  let pisada = null;
  function pisar(p) {
    if (mundo.reducido) return;
    if (!pisada) { pisada = new THREE.Mesh(new THREE.RingGeometry(.18, .24, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf3c318, transparent: true, toneMapped: false, depthWrite: false })); pisada.userData.din = true; pisada.renderOrder = 3; mundo.scene.add(pisada); }
    pisada.position.set(p.x, .012, p.z); pisada.visible = true; pisada.userData.t = 0;
  }

  // teclado: con el lienzo enfocado, flechas o WASD caminan, Q y E giran, + y - acercan
  const teclas = new Set();
  const alBajar = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'q', 'e', '+', '-', '='].includes(k)) { teclas.add(k); e.preventDefault(); } };
  const alSubir = e => { teclas.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); };
  const alPerder = () => teclas.clear();
  if (rig.teclado) {
    if (!lienzo.hasAttribute('tabindex')) lienzo.tabIndex = 0;
    lienzo.addEventListener('keydown', alBajar); lienzo.addEventListener('keyup', alSubir); lienzo.addEventListener('blur', alPerder);
  }
  function porTeclado(dt) {
    if (!teclas.size) return;
    const off = _a.copy(camera.position).sub(controls.target), az = Math.atan2(off.x, off.z);
    const ade = (teclas.has('ArrowUp') || teclas.has('w') ? 1 : 0) - (teclas.has('ArrowDown') || teclas.has('s') ? 1 : 0), lat = (teclas.has('ArrowRight') || teclas.has('d') ? 1 : 0) - (teclas.has('ArrowLeft') || teclas.has('a') ? 1 : 0);
    if (ade || lat) { const v = 3.2 * dt, dx = (-Math.sin(az) * ade + Math.cos(az) * lat) * v, dz = (-Math.cos(az) * ade - Math.sin(az) * lat) * v; controls.target.x += dx; controls.target.z += dz; camera.position.x += dx; camera.position.z += dz; }
    const giro = (teclas.has('q') ? 1 : 0) - (teclas.has('e') ? 1 : 0);
    if (giro) { off.copy(camera.position).sub(controls.target).applyAxisAngle(_b.set(0, 1, 0), giro * 1.2 * dt); camera.position.copy(controls.target).add(off); }
    const zoom = (teclas.has('-') ? 1 : 0) - (teclas.has('+') || teclas.has('=') ? 1 : 0);
    if (zoom) { off.copy(camera.position).sub(controls.target); const L = clamp(off.length() * (1 + zoom * 1.1 * dt), controls.minDistance, controls.maxDistance); camera.position.copy(controls.target).add(off.setLength(L)); }
  }

  let quitarPiso = null;
  if (rig.caminar && mundo.alPiso) quitarPiso = mundo.alPiso(p => { if (rig.caminar && !vuelo && bloqueos === 0) rig.caminarA(p); });

  /* La llama el motor en cada cuadro, con tiempo real */
  rig.actualizar = dt => {
    camera.position.sub(sac.off); sac.off.set(0, 0, 0);
    if (vuelo) avanzar(dt);
    else {
      if (siguiendo) { siguiendo.obj.getWorldPosition(_a); _a.y = siguiendo.altura; _b.copy(_a).sub(controls.target).multiplyScalar(Math.min(1, dt * siguiendo.suave)); controls.target.add(_b); camera.position.add(_b); }
      if (controls.enabled) {
        porTeclado(dt); controls.update();
        _a.copy(controls.target).clamp(lim.min, lim.max).sub(controls.target);
        if (_a.lengthSq() > 1e-10) { controls.target.add(_a); camera.position.add(_a); }
      }
    }
    if (sac.f > 0) {
      sac.t += dt; const k = 1 - sac.t / sac.dur;
      if (k <= 0) sac.f = 0; else { const a = sac.f * k * k, t = sac.t * 60; sac.off.set(Math.sin(t * 1.7) * a, Math.sin(t * 2.3 + 1) * a, Math.sin(t * 1.3 + 2) * a * .5); camera.position.add(sac.off); }
    }
    if (pisada && pisada.visible) { const u = (pisada.userData.t += dt); pisada.scale.setScalar(1 + u * 1.5); pisada.material.opacity = 1 - u; if (u > 1) pisada.visible = false; }
    desp.x += (desp.ox - desp.x) * Math.min(1, dt * 3.5); desp.y += (desp.oy - desp.y) * Math.min(1, dt * 3.5);
    const { w, h } = mundo.tam();
    if (Math.abs(desp.x) > .5 || Math.abs(desp.y) > .5) camera.setViewOffset(w, h, desp.x, desp.y, w, h); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
    camera.updateMatrixWorld();
  };
  rig.alRedimensionar = aplicarFov;
  rig.destruir = () => { terminar(false); controls.dispose(); if (quitarPiso) quitarPiso(); lienzo.removeEventListener('keydown', alBajar); lienzo.removeEventListener('keyup', alSubir); lienzo.removeEventListener('blur', alPerder); if (pisada) pisada.removeFromParent(); };

  if (o.p || o.t) { if (o.p) camera.position.copy(V3(o.p)); if (o.t) controls.target.copy(V3(o.t)); camera.lookAt(controls.target); }
  if (o.limites) rig.limitar(o.limites);
  if (o.vistas) for (const k in o.vistas) rig.definir(k, o.vistas[k]);
  habilita();
  return rig;
}
