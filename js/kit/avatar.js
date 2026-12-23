/* Kit 3D de la academia. Avatar: el visitante que maneja la mesa.
   Camina con teclado (WASD o flechas, relativo a la cámara) o con clic en el piso, rodea máquinas y personas,
   la cámara lo sigue y solo se interactúa con lo que está cerca. Pensado para las tres plantas: el mapa de lo
   que estorba se calcula leyendo la geometría de la escena, no hay que dibujarlo a mano.

   const av = await crearAvatar(mundo, { modelo, nombre, x, z, area: { x0, x1, z0, z1 }, personas: () => [actores], moviles: () => [Object3D] });
   av.objetivo({ id, nombre, verbo, lugar: () => ({ x, z }), mira: () => ({ x, z }), alcance, al });
   av.visitar(id)            camina hasta el objetivo y lo abre (si ya está cerca, lo abre de una vez)
   av.ir({ x, z })           camina a un punto del piso. Promesa: true si llegó
   av.saltar({ x, z }, ry)   lo coloca ahí (mapa de la línea) y lleva la cámara
   av.control(on)            enciende o apaga el manejo (cinemáticas, mesa de trabajo) */
import * as THREE from 'three';
import { crearActor } from './personajes.js';

const PI = Math.PI, clamp = THREE.MathUtils.clamp;
/* La ropa dice el nivel: amarillo en Yellow, verde en Green y negro en Black. El aro del piso va en blanco en Black para que no se pierda. */
export const ROPA = { yellow: { camisa: '#F3C318', aro: 0xf3c318, tono: 'amarillo' }, green: { camisa: '#1FB268', aro: 0x35c981, tono: 'verde' }, black: { camisa: '#14181E', aro: 0xffffff, tono: 'negro' } };
export const NIVEL = document.querySelector('script[data-nivel]')?.dataset.nivel || 'yellow', MIA = ROPA[NIVEL] || ROPA.yellow;
/* Personajes que puede escoger la mesa */
export const VISITANTES = ['female-c', 'male-a', 'female-b', 'worker', 'female-d', 'male-d', 'female-f', 'male-f'];

/* ───────────── mapa del piso: qué celdas están libres ───────────── */
export function mapaPiso(raiz, { x0, x1, z0, z1, celda = .14, yMin = .16, yMax = 1.6, radio = .27, desde = null }) {
  const nx = Math.ceil((x1 - x0) / celda), nz = Math.ceil((z1 - z0) / celda), lleno = new Uint8Array(nx * nz);
  const ix = x => Math.floor((x - x0) / celda), iz = z => Math.floor((z - z0) / celda);
  const pon = (x, z) => { const i = ix(x), k = iz(z); if (i >= 0 && k >= 0 && i < nx && k < nz) lleno[k * nx + i] = 1; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), M = new THREE.Matrix4(), inst = new THREE.Matrix4();
  const linea = (p, q) => { const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / (celda * .5))); for (let i = 0; i <= n; i++) pon(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n); };
  function triangulo() {
    if (Math.min(a.y, b.y, c.y) > yMax || Math.max(a.y, b.y, c.y) < yMin) return;
    const mx = Math.min(a.x, b.x, c.x), Mx = Math.max(a.x, b.x, c.x), mz = Math.min(a.z, b.z, c.z), Mz = Math.max(a.z, b.z, c.z);
    if (Mx < x0 || mx > x1 || Mz < z0 || mz > z1) return;
    linea(a, b); linea(b, c); linea(c, a);
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(d) < 1e-6) return;
    for (let k = Math.max(0, iz(mz)); k <= Math.min(nz - 1, iz(Mz)); k++) for (let i = Math.max(0, ix(mx)); i <= Math.min(nx - 1, ix(Mx)); i++) {
      const x = x0 + (i + .5) * celda, z = z0 + (k + .5) * celda, u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) lleno[k * nx + i] = 1;
    }
  }
  function malla(o, mundoM) {
    const pos = o.geometry.attributes.position, id = o.geometry.index, n = id ? id.count : pos.count;
    for (let t = 0; t + 2 < n; t += 3) {
      a.fromBufferAttribute(pos, id ? id.getX(t) : t).applyMatrix4(mundoM); b.fromBufferAttribute(pos, id ? id.getX(t + 1) : t + 1).applyMatrix4(mundoM); c.fromBufferAttribute(pos, id ? id.getX(t + 2) : t + 2).applyMatrix4(mundoM);
      triangulo();
    }
  }
  /* lo que se mueve (din), la gente y lo translúcido no cuentan */
  (function ver(o) {
    if (!o.visible || o.userData.din || o.userData.actor) return;
    if (o.isMesh && !o.isSkinnedMesh && o.geometry?.attributes.position) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!(m?.transparent && (m.opacity < .9 || m.depthWrite === false))) {
        if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, inst); malla(o, M.multiplyMatrices(o.matrixWorld, inst)); }
        else malla(o, o.matrixWorld);
      }
    }
    for (const h of o.children) ver(h);
  })(raiz);
  /* se engorda lo ocupado con el radio del cuerpo */
  const no = new Uint8Array(nx * nz), R = Math.ceil(radio / celda), disco = [];
  for (let k = -R; k <= R; k++) for (let i = -R; i <= R; i++) if (Math.hypot(i, k) * celda <= radio + celda * .3) disco.push([i, k]);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (lleno[k * nx + i]) for (const [di, dk] of disco) { const p = i + di, q = k + dk; if (p >= 0 && q >= 0 && p < nx && q < nz) no[q * nx + p] = 1; }
  /* solo vale lo que se alcanza a pie desde el punto de partida */
  if (desde) {
    const s = cerca(ix(desde.x), iz(desde.z), 40);
    if (s) {
      const ok = new Uint8Array(nx * nz), cola = [s.k * nx + s.i]; ok[cola[0]] = 1;
      while (cola.length) { const n = cola.pop(), i = n % nx, k = (n - i) / nx; for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + di, q = k + dk, m = q * nx + p; if (p >= 0 && q >= 0 && p < nx && q < nz && !no[m] && !ok[m]) { ok[m] = 1; cola.push(m); } } }
      for (let n = 0; n < no.length; n++) if (!ok[n]) no[n] = 1;
    }
  }
  function cerca(i0, k0, max) {
    let mejor = null, md = 1e9;
    for (let r = 0; r <= max; r++) {
      for (let k = k0 - r; k <= k0 + r; k++) for (let i = i0 - r; i <= i0 + r; i++) {
        if (Math.max(Math.abs(i - i0), Math.abs(k - k0)) !== r || i < 0 || k < 0 || i >= nx || k >= nz || no[k * nx + i]) continue;
        const d = Math.hypot(i - i0, k - k0); if (d < md) { md = d; mejor = { i, k }; }
      }
      if (mejor && r > md) break;
    }
    return mejor;
  }
  const centro = c => ({ x: x0 + (c.i + .5) * celda, z: z0 + (c.k + .5) * celda });
  const libre = (x, z) => { const i = ix(x), k = iz(z); return i >= 0 && k >= 0 && i < nx && k < nz && !no[k * nx + i]; };
  const recto = (p, q) => { const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / (celda * .5))); for (let i = 0; i <= n; i++) if (!libre(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n)) return false; return true; };
  /* ruta más corta (A*) y luego se le quitan los quiebres que sobran */
  function ruta(p, q) {
    const s = cerca(ix(p.x), iz(p.z), 12), m = cerca(ix(q.x), iz(q.z), 60); if (!s || !m) return null;
    const fin = libre(q.x, q.z) ? { x: q.x, z: q.z } : centro(m); if (recto(p, fin)) return [fin];
    const N = nx * nz, g = new Float32Array(N).fill(1e9), de = new Int32Array(N).fill(-1), hecho = new Uint8Array(N), H = [];
    const est = (i, k) => { const di = Math.abs(i - m.i), dk = Math.abs(k - m.k); return Math.max(di, dk) + .414 * Math.min(di, dk); };
    const mete = (n, f) => { let j = H.push([f, n]) - 1; while (j) { const u = (j - 1) >> 1; if (H[u][0] <= H[j][0]) break; [H[u], H[j]] = [H[j], H[u]]; j = u; } };
    const saca = () => { const r = H[0], u = H.pop(); if (H.length) { H[0] = u; let j = 0; for (;;) { let e = j * 2 + 1; if (e >= H.length) break; if (e + 1 < H.length && H[e + 1][0] < H[e][0]) e++; if (H[j][0] <= H[e][0]) break; [H[j], H[e]] = [H[e], H[j]]; j = e; } } return r[1]; };
    const ini = s.k * nx + s.i, meta = m.k * nx + m.i; g[ini] = 0; mete(ini, est(s.i, s.k));
    while (H.length) {
      const n = saca(); if (hecho[n]) continue; hecho[n] = 1; if (n === meta) break;
      const i = n % nx, k = (n - i) / nx;
      for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
        if (!di && !dk) continue; const a1 = i + di, b1 = k + dk; if (a1 < 0 || b1 < 0 || a1 >= nx || b1 >= nz) continue;
        const v = b1 * nx + a1; if (no[v] || hecho[v] || (di && dk && (no[k * nx + a1] || no[b1 * nx + i]))) continue;
        const c1 = g[n] + (di && dk ? 1.414 : 1); if (c1 < g[v]) { g[v] = c1; de[v] = n; mete(v, c1 + est(a1, b1)); }
      }
    }
    if (de[meta] < 0 && meta !== ini) return null;
    const pts = []; for (let n = meta; n >= 0; n = de[n]) pts.push(centro({ i: n % nx, k: Math.floor(n / nx) })); pts.reverse(); pts[pts.length - 1] = fin;
    const sal = []; let act = p, j = 0;
    while (j < pts.length) { let u = j; for (let w = Math.min(pts.length - 1, j + 160); w > j; w--) if (recto(act, pts[w])) { u = w; break; } sal.push(pts[u]); act = pts[u]; j = u + 1; }
    return sal;
  }
  return { libre, ruta, cercano: (x, z, max = 40) => { if (libre(x, z)) return { x, z }; const c1 = cerca(ix(x), iz(z), max); return c1 ? centro(c1) : null; }, celda, nx, nz, x0, z0, ocupado: no };
}

/* ───────────── avatar ───────────── */
export async function crearAvatar(mundo, { modelo = 'female-a', color = MIA.camisa, nombre = '', x = 0, z = 0, ry = PI, area, personas = () => [], moviles = () => [], alcance = 1.35, teclas = true, permitido = () => true, distancia = [0, 3.3, 7] } = {}) {
  const cam = mundo.cam, lienzo = mundo.lienzo;
  mundo.scene.updateMatrixWorld(true);
  const piso = mapaPiso(mundo.scene, { ...area, desde: { x, z } });
  const raiz = new THREE.Group(); raiz.name = 'avatar'; raiz.userData.din = true; mundo.scene.add(raiz);
  let actor = null, visible = true, manejo = true, ruta = null, siguiendo = false, enfoque = null, oyCerca = new Set(), oyMover = new Set(), oyLlega = new Set();
  /* aro en el piso: dice cuál de todos los que caminan son ustedes */
  const aro = new THREE.Mesh(new THREE.RingGeometry(.4, .47, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: MIA.aro, transparent: true, opacity: .85, toneMapped: false, depthWrite: false })); aro.position.y = .014; aro.renderOrder = 3; raiz.add(aro);
  const punta = new THREE.Mesh(new THREE.CircleGeometry(.1, 3).rotateX(-PI / 2).rotateY(PI / 6 * 5).translate(0, 0, .58), aro.material); punta.position.y = .014; punta.renderOrder = 3; raiz.add(punta);
  /* meta: aro donde van a llegar */
  const meta = new THREE.Mesh(new THREE.RingGeometry(.2, .27, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: MIA.aro, transparent: true, opacity: .9, toneMapped: false, depthWrite: false })); meta.position.y = .013; meta.visible = false; meta.renderOrder = 3; meta.userData.din = true; mundo.scene.add(meta);
  const ancla = new THREE.Object3D(); ancla.position.set(0, 2.02, 0); raiz.add(ancla);
  raiz.position.set(x, 0, z);

  async function vestir(m) {
    const nuevo = await crearActor(mundo, { modelo: m, color, nombre: 'Visitante', x: raiz.position.x, z: raiz.position.z, ry: actor ? actor.g.rotation.y : ry });
    nuevo.g.userData.din = true; nuevo.visible = visible;
    if (actor) { mundo.quitar(actor.g); }
    actor = nuevo; av.modelo = m; andando = '';
  }
  let andando = '';
  function paso(modo) { if (modo === andando) return; andando = modo; if (modo === 'correr') actor.anim('correr', { vel: .95, fade: .18 }); else if (modo === 'caminar') actor.anim('caminar', { vel: 1.75, fade: .18 }); else actor.anim('reposo', { fade: .22 }); }

  /* cuerpo a cuerpo: no se atraviesa a la gente ni a los carritos, pero siempre se puede salir */
  const _p = new THREE.Vector3();
  function estorba(nx, nz, px, pz) {
    for (const a of personas()) { if (!a.visible) continue; const q = a.posicion, d = Math.hypot(q.x - nx, q.z - nz); if (d < .58 && d < Math.hypot(q.x - px, q.z - pz)) return true; }
    for (const o of moviles()) { if (!o.visible) continue; o.getWorldPosition(_p); const d = Math.hypot(_p.x - nx, _p.z - nz); if (d < .62 && d < Math.hypot(_p.x - px, _p.z - pz)) return true; }
    return false;
  }
  function mover(dx, dz, cuerpos = true) {
    const p = raiz.position, prueba = (ax, az) => piso.libre(ax, az) && !(cuerpos && estorba(ax, az, p.x, p.z));
    if (prueba(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; }
    if (Math.abs(dx) > 1e-5 && prueba(p.x + dx, p.z)) { p.x += dx; return true; }
    if (Math.abs(dz) > 1e-5 && prueba(p.x, p.z + dz)) { p.z += dz; return true; }
    /* si algo lo dejó encerrado (un carrito que llegó), sale a la celda libre más cercana */
    if (!piso.libre(p.x, p.z)) { const c = piso.cercano(p.x, p.z); if (c) { p.x += clamp(c.x - p.x, -.05, .05); p.z += clamp(c.z - p.z, -.05, .05); return true; } }
    return false;
  }

  /* ── teclado ── */
  const abajo = new Set(), CAMINA = { w: 'n', arrowup: 'n', s: 's', arrowdown: 's', a: 'o', arrowleft: 'o', d: 'e', arrowright: 'e' }, GIRA = new Set(['q', 'e', '+', '-', '=']);
  const enTexto = t => !!t?.closest?.('input, textarea, select, [contenteditable], [role="radiogroup"], [role="listbox"], dialog');
  const enPanel = t => !!t?.closest?.('[role="dialog"], .k-panel, .k-cajon, .k-capa--modal, [data-sin-avatar]');
  function alBajar(e) {
    if (!teclas || !manejo || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !permitido() || enTexto(e.target)) return;
    const k = e.key.toLowerCase();
    if (CAMINA[k] && !(k.startsWith('arrow') && enPanel(e.target)) || GIRA.has(k)) { abajo.add(k); if (CAMINA[k]) { cancelar(); seguir(); } e.preventDefault(); return; }
    if ((k === 'enter' || k === ' ') && enfoque && (e.target === document.body || e.target === lienzo) && !e.repeat) { e.preventDefault(); enfoque.al(enfoque); }
  }
  const alSubir = e => abajo.delete(e.key.toLowerCase()), soltarTeclas = () => abajo.clear();
  addEventListener('keydown', alBajar); addEventListener('keyup', alSubir); addEventListener('blur', soltarTeclas);
  let corre = false; const alShift = e => { corre = e.shiftKey; }; addEventListener('keydown', alShift); addEventListener('keyup', alShift);

  /* ── cámara ── */
  const off = new THREE.Vector3(...distancia), ALT = 1.3;
  const guardaOff = () => { const e = cam.estado(), d = e.p.sub(e.t); if (siguiendo && !cam.volando && d.length() > 2.2 && d.length() < 13) off.copy(d); };
  function seguir({ dur = .9, reinicia = false } = {}) {
    if (siguiendo && !reinicia) return; if (reinicia) off.set(...distancia);
    siguiendo = true; ocultar(false); const t = new THREE.Vector3(raiz.position.x, ALT, raiz.position.z);
    cam.seguir(raiz, { suave: 7, altura: ALT }); return cam.volar({ p: t.clone().add(off), t, dur: mundo.reducido ? 0 : dur, alza: 0 });
  }
  function soltarCamara() { guardaOff(); siguiendo = false; cam.seguir(null); }
  function ocultar(on) { visible = !on; if (actor) actor.visible = visible; aro.visible = punta.visible = visible; }

  /* ── ir a un punto ── */
  function cancelar() { if (!ruta) return; const r = ruta; ruta = null; meta.visible = false; r.ok(false); }
  function ir(p, { correr = null, mirar = null, cuerpos = false } = {}) {
    cancelar(); const pts = piso.ruta({ x: raiz.position.x, z: raiz.position.z }, p); if (!pts) return Promise.resolve(false);
    let L = 0, a = raiz.position; for (const q of pts) { L += Math.hypot(q.x - a.x, q.z - a.z); a = q; }
    const f = pts[pts.length - 1]; meta.position.x = f.x; meta.position.z = f.z; meta.visible = L > .5;
    return new Promise(ok => { ruta = { pts, i: 0, ok, correr: correr ?? L > 6.5, mirar, cuerpos, t: 0 }; });
  }

  /* ── objetivos: puntos y personas con los que se interactúa de cerca ── */
  const objetivos = new Map();
  const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  const deCerca = o => { const l = o.lugar(); return l ? dist(raiz.position, l) : 99; };
  let turno = 0;
  async function visitar(id, { al = null } = {}) {
    const o = objetivos.get(id); if (!o || !permitido()) return false; const mio = ++turno, abre = al || o.al;
    for (let n = 0; n < 6; n++) {
      if (mio !== turno) return false;
      if (o.activo && !o.activo()) return false;
      if (deCerca(o) <= o.alcance) { const m = o.mira?.(); if (m) actor.mirar(Math.atan2(m.x - raiz.position.x, m.z - raiz.position.z)); abre(o); return true; }
      if (n === 0) seguir();
      const l = o.lugar(), llego = await ir(l);
      if (!llego) return false;
      if (n > 0 && deCerca(o) > o.alcance && !o.movil) break;
    }
    /* el lugar exacto no cabe a pie: basta con haber llegado a la celda libre más cercana */
    if (mio === turno && deCerca(o) < o.alcance + 1.6) { abre(o); return true; }
    return false;
  }

  /* clic en el piso: caminar */
  cam.caminar = false;
  const quitaPiso = mundo.alPiso(p => { if (!manejo || !permitido()) return; turno++; seguir(); ir({ x: p.x, z: p.z }); });

  let tCerca = 0;
  const baja = mundo.alCuadro((dt, t, dtR) => {
    if (!actor) return; const d = Math.min(dtR, .05), p = raiz.position; let modo = '';
    if (manejo && abajo.size) {
      let n = 0, e = 0; for (const k of abajo) { const c = CAMINA[k]; if (c === 'n') n++; else if (c === 's') n--; else if (c === 'e') e++; else if (c === 'o') e--; }
      const E = cam.estado(), az = Math.atan2(E.p.x - E.t.x, E.p.z - E.t.z);
      if (n || e) {
        n = clamp(n, -1, 1); e = clamp(e, -1, 1); const L = Math.hypot(n, e), v = (corre ? 4.6 : 2.6) * d / L, dx = (-Math.sin(az) * n + Math.cos(az) * e) * v, dz = (-Math.cos(az) * n - Math.sin(az) * e) * v;
        turno++; actor.mirar(Math.atan2(dx, dz)); modo = mover(dx, dz) ? (corre ? 'correr' : 'caminar') : '';
      }
      const giro = (abajo.has('q') ? 1 : 0) - (abajo.has('e') ? 1 : 0), zoom = (abajo.has('-') ? 1 : 0) - (abajo.has('+') || abajo.has('=') ? 1 : 0);
      if ((giro || zoom) && !cam.volando) { const o = mundo.camera.position.clone().sub(cam.controls.target); if (giro) o.applyAxisAngle(new THREE.Vector3(0, 1, 0), giro * 1.5 * d); if (zoom) o.setLength(clamp(o.length() * (1 + zoom * 1.2 * d), 2.4, 13)); mundo.camera.position.copy(cam.controls.target).add(o); }
    }
    if (!modo && ruta) {
      const r = ruta, q = r.pts[r.i], L = dist(p, q), v = (r.correr ? 4.6 : 2.6) * d;
      if (L <= v) { p.x = q.x; p.z = q.z; if (++r.i >= r.pts.length) { ruta = null; meta.visible = false; if (r.mirar != null) actor.mirar(r.mirar); r.ok(true); for (const f of oyLlega) f(); } else modo = r.correr ? 'correr' : 'caminar'; }
      else { p.x += (q.x - p.x) / L * v; p.z += (q.z - p.z) / L * v; actor.mirar(Math.atan2(q.x - p.x, q.z - p.z)); modo = r.correr ? 'correr' : 'caminar'; }
    }
    paso(modo); actor.g.position.copy(p); aro.material.opacity = .62 + Math.sin(t * 2.4) * .14; punta.rotation.y = actor.g.rotation.y;
    if (meta.visible) meta.scale.setScalar(1 + Math.sin(t * 6) * .12);
    if (modo) for (const f of oyMover) f(p);
    if ((tCerca += d) > .12) {
      tCerca = 0; let mejor = null, md = 1e9;
      if (manejo && visible) for (const o of objetivos.values()) { if (o.activo && !o.activo()) continue; const l = deCerca(o); if (l <= o.alcance && l * (o.peso || 1) < md) { md = l * (o.peso || 1); mejor = o; } }
      if (mejor !== enfoque) { enfoque = mejor; for (const f of oyCerca) f(mejor); }
    }
  });

  const av = {
    g: raiz, ancla, piso, nombre, modelo, get actor() { return actor; }, get enfoque() { return enfoque; }, get siguiendo() { return siguiendo; }, get caminando() { return !!ruta || andando !== ''; },
    get posicion() { return raiz.position; },
    vestir, ir, cancelar: () => { turno++; cancelar(); }, seguir, soltarCamara, ocultar, visitar,
    objetivo(o) { const x1 = { alcance, ...o }; objetivos.set(o.id, x1); return x1; },
    cerca: id => { const o = objetivos.get(id); return !!o && deCerca(o) <= o.alcance; },
    mirar(m) { if (m) actor.mirar(Math.atan2(m.x - raiz.position.x, m.z - raiz.position.z)); },
    alCercar(fn) { oyCerca.add(fn); return () => oyCerca.delete(fn); }, alMover(fn) { oyMover.add(fn); return () => oyMover.delete(fn); }, alLlegar(fn) { oyLlega.add(fn); return () => oyLlega.delete(fn); },
    /* salto por el mapa: aparece en la zona y la cámara vuela con él */
    saltar(p, giro = PI, { dur = 1.3, camara = true } = {}) { turno++; cancelar(); guardaOff(); const c = piso.cercano(p.x, p.z) || p; raiz.position.set(c.x, 0, c.z); actor.g.position.copy(raiz.position); actor.g.rotation.y = giro; actor.mirar(giro); if (camara) { siguiendo = false; return seguir({ dur, reinicia: true }); } },
    control(on) { manejo = on; if (!on) { abajo.clear(); turno++; cancelar(); } },
    destruir() { baja(); quitaPiso(); cancelar(); removeEventListener('keydown', alBajar); removeEventListener('keyup', alSubir); removeEventListener('blur', soltarTeclas); removeEventListener('keydown', alShift); removeEventListener('keyup', alShift); mundo.quitar(actor.g); raiz.removeFromParent(); meta.removeFromParent(); cam.seguir(null); }
  };
  await vestir(modelo);
  return av;
}

/* ───────────── retratos para escoger personaje ───────────── */
export async function retratos(modelos = VISITANTES, { color = MIA.camisa, w = 220, h = 270 } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.setPixelRatio(1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, w / h, .1, 30); c.position.set(.75, 1.35, 4.5); c.lookAt(0, .92, 0);
  s.add(new THREE.HemisphereLight(0xffffff, 0x59616d, 2.2)); const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(2.5, 4, 4); s.add(k); const b = new THREE.DirectionalLight(0xbfd4ff, 1.4); b.position.set(-3, 3, -3); s.add(b);
  const sal = [];
  for (const m of modelos) {
    const a = await crearActor(null, { modelo: m, color, ry: .28 }); s.add(a.g); a.mixer.setTime(.4); a.g.updateMatrixWorld(true);
    r.render(s, c); sal.push({ modelo: m, src: r.domElement.toDataURL('image/png') }); a.g.removeFromParent();
  }
  r.dispose(); r.forceContextLoss?.(); return sal;
}
