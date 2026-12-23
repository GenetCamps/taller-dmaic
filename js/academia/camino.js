/* El portal en 3D: tres maquetas sobre tres campos de color, en un solo lienzo y un solo contexto WebGL.
   Cada nivel tiene su escena; se dibuja dentro del rectángulo de su campo (los <li> de la carrera).
   La que falta se ve en blanco, sin pintar, y se pinta de un barrido cuando se desbloquea.
   Cuida el equipo: solo redibuja el campo que cambió, 30 cuadros por segundo en reposo, baja la resolución si va lento
   y, si aun así no alcanza, deja las maquetas quietas. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as M from './maquetas.js';
import { fusionarEstaticos } from '../kit/piezas.js';

const TONO = ['#F3C318', '#2E9461', '#E9EDF1'];
const FOV = 20, T2 = Math.tan(FOV * Math.PI / 360), AZ = .62, EL = .5;
const { ANCHO: W, FONDO: D, ALTO: H } = M;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, io = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* La pintura: un frente que cruza la maqueta en diagonal. Antes del frente, yeso; después, su color. Vale para todos los
   materiales porque cada maqueta se dibuja por separado y el valor se pone justo antes. */
const U = { uP: { value: 1 }, uTono: { value: new THREE.Color() } };
const YESO = 'vec3(.60,.615,.635)';
function pintable(m) {
  if (!m || m.userData.pintable || !(m.isMeshStandardMaterial || (m.isMeshBasicMaterial && m.map))) return;
  m.userData.pintable = true; const std = m.isMeshStandardMaterial;
  m.onBeforeCompile = (s) => {
    s.uniforms.uP = U.uP; s.uniforms.uTono = U.uTono;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMq;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.); \n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vMq = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMq; uniform float uP; uniform vec3 uTono;
      float mqN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 h = fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float mqD = (vMq.x + ${(W / 2).toFixed(2)}) / ${(W * 1.35).toFixed(2)} + (vMq.y + .6) / 14. + (mqN(vMq.xz * 1.7 + vMq.y) - .5) * .06;
      float mqF = uP * 1.24 - .1 - mqD, mqK = uP >= 1. ? 1. : uP <= 0. ? 0. : smoothstep(0., .012, mqF), mqB = uP >= 1. || uP <= 0. ? 0. : smoothstep(-.02, 0., mqF) * (1. - smoothstep(0., .07, mqF));
      diffuseColor.rgb = mix(${YESO}${std ? '' : ' * .8'}, diffuseColor.rgb, mqK);`);
    if (std) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.95, roughnessFactor, mqK);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= mqK;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = totalEmissiveRadiance * mqK + uTono * mqB * .85;');
  };
  m.needsUpdate = true;
}

export const sinTarjeta = () => { try { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'nada'; const e = gl.getExtension('WEBGL_debug_renderer_info'), n = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; gl.getExtension('WEBGL_lose_context')?.loseContext(); return /SwiftShader|llvmpipe|Basic Render|Software/i.test(n) ? 'lenta' : ''; } catch (e) { return 'nada'; } };

/* Sombra de contacto suave: la del kit está hecha para verse de cerca y aquí se le nota la orilla. */
const sombras = new Map(); let tHalo = null;
function sombraDe(op) {
  if (!tHalo) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createRadialGradient(64, 64, 0, 64, 64, 63); for (let i = 0; i <= 10; i++) { const u = i / 10, v = Math.round(255 * Math.pow(1 - u, 1.7) * (1 - u * .2)); d.addColorStop(u, `rgb(${v},${v},${v})`); } x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.fillStyle = d; x.fillRect(0, 0, 128, 128); tHalo = new THREE.CanvasTexture(c); tHalo.generateMipmaps = true; }
  const k = op.toFixed(2); if (!sombras.has(k)) sombras.set(k, new THREE.MeshBasicMaterial({ color: 0x0c1016, alphaMap: tHalo, transparent: true, opacity: Math.min(1, op * 1.25), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); return sombras.get(k);
}

/* campos: los tres <li>. area(i) → qué parte del campo queda libre de letras, en píxeles: { x, y, w, h }. */
export async function crearCamino(lienzo, { campos, area, pintado = [1, 0, 0], quieto = false, alPerder = () => {} }) {
  const R = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'default', stencil: false });
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
  R.autoClear = false; R.setScissorTest(true); R.setClearColor(0, 0);
  const pm = new THREE.PMREMGenerator(R), env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const mq = [M.yellow, M.green, M.black].map((arma, i) => {
    const scene = new THREE.Scene(), raiz = new THREE.Group(); scene.add(raiz); scene.environment = env; scene.environmentIntensity = .5;
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9bec4, .75));
    const key = new THREE.DirectionalLight(0xfff3e2, 2.5); key.position.set(-5.6, 14, 7.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0005; key.shadow.normalBias = .025; key.shadow.radius = 3;
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7.5, bottom: -7.5, near: 2, far: 28 }); scene.add(key, key.target);
    const mesa = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: i === 2 ? .5 : .28 })); mesa.position.y = -.66; mesa.receiveShadow = true; scene.add(mesa);
    const o = arma(raiz); raiz.traverse((x) => { if (x.userData.contacto) x.material = sombraDe(x.material.opacity); }); fusionarEstaticos(raiz); raiz.traverse((x) => { for (const m of Array.isArray(x.material) ? x.material : [x.material]) pintable(m); });
    const vivos = []; raiz.traverse((x) => { if (typeof x.userData.actualizar === 'function') vivos.push(x.userData); });
    const cam = new THREE.PerspectiveCamera(FOV, 1, 1, 90);
    return { scene, raiz, o, vivos, cam, p: pintado[i], sucio: true, sombra: true, z: 0, giro: 0, giroM: 0, cerca: 0, cercaM: 0, tono: new THREE.Color(TONO[i]), rect: null };
  });

  /* Encuadre: la distancia a la que la maqueta entera cabe en su área, y el corrimiento para centrarla ahí. */
  const esq = []; for (const x of [-W / 2 - .17, W / 2 + .17]) for (const z of [-D / 2 - .17, D / 2 + .17]) esq.push([x, -.64, z]); for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, 0]]) esq.push([x, H + .05, z]);
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3();
  function encuadra(m, i) {
    const { w, h } = m.rect, a = area(i, m.rect), e = io(m.z), az = AZ + m.giro * (1 - e) - .1 * e, el = lerp(EL, .3, e);
    _f.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); _r.set(Math.cos(az), 0, -Math.sin(az)); _u.crossVectors(_f, _r);
    let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; const q = esq.map((c) => { _p.fromArray(c); const x = _p.dot(_r), y = _p.dot(_u), z = _p.dot(_f); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); return [x, y, z]; });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, tv = T2 * a.h / h, th = T2 * a.w / h; let dist = 0; for (const [x, y, z] of q) dist = Math.max(dist, z + Math.abs(x - cx) / th, z + Math.abs(y - cy) / tv);
    dist *= 1 - .045 * m.cerca; const s = 1 - e, foco = _p.fromArray(m.o.foco);
    _c.set(0, 0, 0).addScaledVector(_r, cx).addScaledVector(_u, cy).lerp(foco, e); dist = lerp(dist, 7.4, e);
    m.cam.aspect = w / h; m.cam.near = Math.max(1, dist - 14); m.cam.far = dist + 40; m.cam.position.copy(_c).addScaledVector(_f, dist); m.cam.up.set(0, 1, 0); m.cam.lookAt(_c);
    m.cam.setViewOffset(w, h, -(a.x + a.w / 2 - w / 2) * s, -(a.y + a.h / 2 - h / 2) * s, w, h);
  }

  let PR = 1, alto = 1, ancho = 1, quietas = quieto, vueltas = 0; const tope = Math.min(devicePixelRatio || 1, 1.5);
  const medidas = () => { const r = lienzo.getBoundingClientRect(); ancho = Math.max(1, Math.round(r.width)); alto = Math.max(1, Math.round(r.height)); R.setPixelRatio(PR * tope); R.setSize(ancho, alto, false); for (const m of mq) m.sucio = true; };
  /* Si un campo cambió de lugar se borra todo y se dibujan los tres: el lienzo conserva lo anterior y quedarían pedazos. */
  function rects() { let cambio = false; const b = lienzo.getBoundingClientRect(); mq.forEach((m, i) => { const r = campos[i].getBoundingClientRect(), n = { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }; if (!m.rect || Math.abs(n.x - m.rect.x) + Math.abs(n.w - m.rect.w) + Math.abs(n.y - m.rect.y) + Math.abs(n.h - m.rect.h) > .3) { m.rect = n; cambio = true; } }); if (cambio) { R.setScissorTest(false); R.clear(); R.setScissorTest(true); for (const m of mq) m.sucio = true; } }
  function dibuja(m, i) {
    const { x, y, w, h } = m.rect; if (w < 8 || h < 8) return; encuadra(m, i);
    const X = Math.round(x), X2 = Math.round(x + w), Y = Math.round(alto - y - h), Y2 = Math.round(alto - y);
    R.setViewport(X, Y, X2 - X, Y2 - Y); R.setScissor(X, Y, X2 - X, Y2 - Y); R.clear(); U.uP.value = m.p; U.uTono.value.copy(m.tono);
    R.shadowMap.needsUpdate = m.sombra; m.sombra = false; R.render(m.scene, m.cam); m.sucio = false;
  }

  /* ── bucle ── */
  let raf = 0, antes = 0, activo = true, animHasta = 0, foco = 0, lentos = 0, nT = 0, sT = 0, tt = 0; const tareas = new Set();
  const anima = (dur, f) => new Promise((ok) => { if (dur <= 0) { f(1); ok(); return; } tareas.add({ t: 0, dur, f, ok }); });
  function cuadro(now) {
    raf = requestAnimationFrame(cuadro); const real = Math.max(0, now - antes), agitado = now < animHasta || tareas.size > 0;
    if (!agitado && real < 31) return; antes = now; const dt = Math.min(real / 1000, .07); tt += dt;
    if (agitado) rects();
    for (const k of [...tareas]) { k.t = Math.min(k.dur, k.t + dt); k.f(k.t / k.dur); if (k.t >= k.dur) { tareas.delete(k); k.ok(); } }
    mq.forEach((m, i) => {
      for (const [k, s] of [['giro', 4], ['cerca', 5]]) { const d = m[k + 'M'] - m[k]; if (Math.abs(d) > .0008) { m[k] += d * Math.min(1, dt * s); m.sucio = true; } }
      if (!quietas && i === foco && m.p >= 1) { m.o.paso(dt); for (const u of m.vivos) u.actualizar(dt, tt); m.sucio = true; m.sombra = vueltas++ % 2 === 0; }
      if (m.sucio) dibuja(m, i);
    });
    /* si no alcanza, primero menos píxeles y luego maquetas quietas */
    if (!agitado && !quietas && real < 400) { sT += real; if (++nT >= 45) { if (sT / nT > 52) { if (++lentos >= 2) { lentos = 0; if (PR > .65) { PR -= .17; medidas(); } else quietas = true; } } else lentos = 0; nT = sT = 0; } }
  }
  const alVer = () => { cancelAnimationFrame(raf); raf = 0; if (activo && document.visibilityState === 'visible') { antes = performance.now(); nT = sT = 0; raf = requestAnimationFrame(cuadro); } };
  document.addEventListener('visibilitychange', alVer);
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); activo = false; alVer(); alPerder(); });
  const ro = new ResizeObserver(() => { if (!lienzo.clientWidth) return; medidas(); rects(); animHasta = Math.max(animHasta, performance.now() + 200); }); ro.observe(lienzo);
  const rc = new ResizeObserver(() => { animHasta = Math.max(animHasta, performance.now() + 200); }); campos.forEach((c) => rc.observe(c));
  /* compila sin trabar la página y dibuja el primer cuadro */
  medidas(); rects(); for (const m of mq) { encuadra(m, mq.indexOf(m)); try { await R.compileAsync(m.scene, m.cam); } catch (e) { R.compile(m.scene, m.cam); } }
  mq.forEach(dibuja); alVer();

  const agita = (ms = 760) => { animHasta = Math.max(animHasta, performance.now() + ms); };
  return {
    mundo: { pausar(on = true) { activo = !on; alVer(); }, get pausado() { return !activo; }, get activo() { return activo; } },
    /* qué campo está abierto: ese trabaja, los demás descansan */
    foco(i) { foco = i; agita(); },
    asomar(i, on) { if (mq[i]) mq[i].cercaM = on ? 1 : 0; },
    mirar(i, k) { if (!quieto && mq[i]) mq[i].giroM = clamp(k, -1, 1) * .075; },
    agita,
    valor: (i) => mq[i].p,
    pintar(i, dur = 2.4) { const m = mq[i], de = m.p >= 1 ? 0 : m.p; if (quieto) dur = 0; return anima(dur, (u) => { m.p = u >= 1 ? 1 : de + (1 - de) * (u * u * (3 - 2 * u)); m.sucio = true; m.sombra = true; }); },
    blanco(i) { mq[i].p = 0; mq[i].sucio = true; },
    /* la cámara entra a la maqueta i (o sale de ella) */
    entrar(i, dur = 1.15) { const m = mq[i], de = m.z; agita(dur * 1000 + 300); return anima(quieto ? 0 : dur, (u) => { m.z = de + (1 - de) * u; m.sucio = true; }); },
    salir(i, dur = 1.1) { const m = mq[i]; m.z = 1; agita(dur * 1000 + 300); return anima(quieto ? 0 : dur, (u) => { m.z = 1 - u; m.sucio = true; }); },
    dentro(i) { mq[i].z = 1; mq[i].sucio = true; },
    /* imagen con fondo transparente, para el respaldo sin WebGL */
    foto(i, w = 1100, h = 900, p = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; const m = mq[i], r = m.rect, a = [ancho, alto, PR]; activo = false; alVer(); R.setPixelRatio(1); R.setSize(w, h, false); alto = h; m.rect = { x: 0, y: 0, w, h }; const p0 = m.p; m.p = p; const ar = area; area = () => ({ x: 0, y: 0, w, h }); m.sombra = true; dibuja(m, i); c.getContext('2d').drawImage(lienzo, 0, 0); area = ar; m.p = p0; m.rect = r; [ancho, alto, PR] = a; medidas(); activo = true; alVer(); return c.toDataURL('image/webp', .9); },
    info: () => ({ pr: PR * tope, quietas, foco, ...R.info.render }),
    destruir() { activo = false; alVer(); ro.disconnect(); rc.disconnect(); R.dispose(); },
  };
}
