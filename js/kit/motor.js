/* Kit 3D de la academia. Motor.
   crearMundo(opciones) arma render, escena, cámara, posprocesado y bucle, y devuelve el objeto `mundo`
   que usan todos los demás módulos (ver LEEME_3d.md).
   Incluye: presupuesto de píxeles adaptativo con tres niveles de calidad, pausa cuando la pestaña no se ve,
   movimiento reducido, selección con rayo (objetos y piso), animaciones con promesa y medición de milisegundos por cuadro. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearCamara, CURVAS, curva } from './camara.js';

export { CURVAS, curva };
const clamp = THREE.MathUtils.clamp;
const V3 = p => !p ? new THREE.Vector3() : p.isVector3 ? p.clone() : Array.isArray(p) ? new THREE.Vector3(p[0], p[1], p[2]) : new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0);

/* Qué recorta cada nivel. `presupuesto` son los píxeles internos por cuadro: de ahí sale la resolución. */
export const NIVELES = {
  alta: { presupuesto: 2.6e6, prMax: 1.75, msaa: 4, sombra: 2048, cadaSombra: 1, bloom: 2, calima: true, aberracion: true, grano: .035, polvo: 1400, haces: true, rayos: true, focos: 6 },
  media: { presupuesto: 1.25e6, prMax: 1.25, msaa: 4, sombra: 2048, cadaSombra: 2, bloom: 2, calima: true, aberracion: true, grano: .035, polvo: 900, haces: true, rayos: true, focos: 4 },
  baja: { presupuesto: .72e6, prMax: 1, msaa: 2, sombra: 1024, cadaSombra: 3, bloom: 1, calima: false, aberracion: false, grano: .02, polvo: 0, haces: false, rayos: false, focos: 2 }
};
const ORDEN = ['alta', 'media', 'baja'];

/* ───────────────────────── Posprocesado propio (no hay EffectComposer en lib/three) ─────────────────────────
   escena HDR con MSAA → brillo → desenfoque a 1/4 y 1/8 → composición: bloom, calima, tinte por turno,
   viñeta, oscurecido alrededor de un foco, franjas de cine, grano y fundido a negro. */
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
class Post {
  constructor(renderer, { msaa = 4 } = {}) {
    this.r = renderer;
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, samples: msaa });
    const o2 = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rtA = new THREE.WebGLRenderTarget(4, 4, o2); this.rtB = new THREE.WebGLRenderTarget(4, 4, o2);
    this.rtC = new THREE.WebGLRenderTarget(4, 4, o2); this.rtD = new THREE.WebGLRenderTarget(4, 4, o2);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.escenaQuad = new THREE.Scene(); this.escenaQuad.add(this.quad);
    this.niveles = 2;
    this.mBrillo = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, umbral: { value: 1.0 } }, vertexShader: VERT, toneMapped: false,
      fragmentShader: `uniform sampler2D t; uniform float umbral; varying vec2 vUv;
        void main(){ vec3 c = texture2D(t, vUv).rgb; float l = dot(c, vec3(.2126,.7152,.0722));
        if (!(l >= 0.0 && l < 1.0e6)) { c = vec3(0.0); l = 0.0; }   // un píxel inválido de un shader ajeno no debe regarse por el bloom
        float k = smoothstep(umbral, umbral * 2.2, l); gl_FragColor = vec4(min(c * k, vec3(24.0)), 1.0); }`
    });
    this.mBlur = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VERT, toneMapped: false,
      fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
        void main(){ vec3 s = texture2D(t, vUv).rgb * .227;
        s += (texture2D(t, vUv + dir * 1.385).rgb + texture2D(t, vUv - dir * 1.385).rgb) * .316;
        s += (texture2D(t, vUv + dir * 3.231).rgb + texture2D(t, vUv - dir * 3.231).rgb) * .070;
        gl_FragColor = vec4(s, 1.0); }`
    });
    /* Uniformes públicos (mundo.post.u): cámbialos con .value */
    this.u = {
      tEsc: { value: null }, tB1: { value: null }, tB2: { value: null }, tiempo: { value: 0 }, res: { value: new THREE.Vector2(1, 1) },
      bloom: { value: .55 }, vineta: { value: .32 }, grano: { value: .035 },
      calima: { value: 0 },                              // 0..1 ondas de calor
      tinte: { value: new THREE.Vector3(1, 1, 1) },      // gradación: multiplica
      velo: { value: new THREE.Vector3(0, 0, 0) },       // gradación: suma
      oscuro: { value: 0 }, foco: { value: new THREE.Vector2(.5, .5) },   // oscurece todo menos alrededor de `foco` (0..1 de pantalla)
      gris: { value: 0 },                                // 0..1 quita color (pausa de decisión)
      barras: { value: 0 },                              // 0..1 franjas de cine arriba y abajo
      negro: { value: 0 }                                // 0..1 fundido a negro
    };
    this.mComp = new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VERT, toneMapped: true, defines: { CALIMA: 1, ABERRACION: 1, BLOOM2: 1 },
      fragmentShader: `uniform sampler2D tEsc, tB1, tB2; uniform float tiempo, calima, bloom, vineta, oscuro, negro, grano, barras, gris;
        uniform vec2 res, foco; uniform vec3 tinte, velo; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec2 uv = vUv;
          #ifdef CALIMA
          float m = calima * smoothstep(1.0, 0.15, uv.y) * 0.0032;
          vec2 q = vec2(uv.x * 9.0, uv.y * 5.0 - tiempo * 0.9);
          uv += m * vec2(n2(q) - .5, n2(q + 17.3) - .5) * 2.0;
          #endif
          vec3 c = texture2D(tEsc, uv).rgb;
          vec2 d = (uv - .5); float r2 = dot(d, d);
          #ifdef ABERRACION
          c.r = mix(c.r, texture2D(tEsc, uv - d * 0.004).r, clamp(r2 * 3.0, 0., 1.));
          c.b = mix(c.b, texture2D(tEsc, uv + d * 0.004).b, clamp(r2 * 3.0, 0., 1.));
          #endif
          #ifdef BLOOM2
          c += (texture2D(tB1, uv).rgb * .6 + texture2D(tB2, uv).rgb * .9) * bloom;
          #else
          c += texture2D(tB1, uv).rgb * 1.2 * bloom;
          #endif
          c = c * tinte + velo;
          c = mix(c, vec3(dot(c, vec3(.2126,.7152,.0722))), gris);
          float df = distance(vUv * vec2(res.x / res.y, 1.0), foco * vec2(res.x / res.y, 1.0));
          c *= 1.0 - oscuro * smoothstep(.18, .75, df) * .62;
          float v = smoothstep(.95, .25, length(d * vec2(1.0, .85)) * (1.0 + barras * .25));
          c *= mix(1.0 - vineta, 1.0, v);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (h(vUv * res + fract(tiempo * 7.13)) - .5) * grano;
          float bb = barras * .105; float px = 1.5 / res.y;
          gl_FragColor.rgb *= smoothstep(bb - px, bb + px, vUv.y) * smoothstep(bb - px, bb + px, 1.0 - vUv.y) * (1.0 - negro);
        }`
    });
  }
  ajustar({ msaa, bloom, calima, aberracion, grano }) {
    if (msaa != null && this.rtScene.samples !== msaa) { this.rtScene.samples = msaa; this.rtScene.dispose(); }
    this.niveles = bloom; this.u.grano.value = grano;
    const d = {}; if (calima) d.CALIMA = 1; if (aberracion) d.ABERRACION = 1; if (bloom > 1) d.BLOOM2 = 1;
    this.mComp.defines = d; this.mComp.needsUpdate = true;
  }
  setSize(w, h, pr) {
    const W = Math.max(8, Math.floor(w * pr)), H = Math.max(8, Math.floor(h * pr));
    this.rtScene.setSize(W, H);
    this.rtA.setSize(W >> 2, H >> 2); this.rtB.setSize(W >> 2, H >> 2);
    this.rtC.setSize(W >> 3, H >> 3); this.rtD.setSize(W >> 3, H >> 3);
    this.u.res.value.set(W, H);
  }
  pase(mat, destino) { this.quad.material = mat; this.r.setRenderTarget(destino); this.r.render(this.escenaQuad, this.cam); }
  blur(src, tmp, dst) {
    const w = src.width, h = src.height;
    this.mBlur.uniforms.t.value = src.texture; this.mBlur.uniforms.dir.value.set(1 / w, 0); this.pase(this.mBlur, tmp);
    this.mBlur.uniforms.t.value = tmp.texture; this.mBlur.uniforms.dir.value.set(0, 1 / h); this.pase(this.mBlur, dst);
  }
  render(scene, camera, t, alEscena) {
    this.r.setRenderTarget(this.rtScene); this.r.render(scene, camera); if (alEscena) alEscena();
    this.mBrillo.uniforms.t.value = this.rtScene.texture; this.pase(this.mBrillo, this.rtA);
    this.blur(this.rtA, this.rtB, this.rtA);
    if (this.niveles > 1) { this.mBlur.uniforms.t.value = this.rtA.texture; this.mBlur.uniforms.dir.value.set(0, 0); this.pase(this.mBlur, this.rtC); this.blur(this.rtC, this.rtD, this.rtC); }
    this.u.tEsc.value = this.rtScene.texture; this.u.tB1.value = this.rtA.texture; this.u.tB2.value = this.rtC.texture; this.u.tiempo.value = t;
    this.pase(this.mComp, null);
  }
  dispose() { for (const r of [this.rtScene, this.rtA, this.rtB, this.rtC, this.rtD]) r.dispose(); this.mBrillo.dispose(); this.mBlur.dispose(); this.mComp.dispose(); this.quad.geometry.dispose(); }
}

/* ¿Hay WebGL 2? Úsalo antes de crearMundo para mostrar un aviso propio. */
export function hayWebGL2() { try { const c = document.createElement('canvas'); return !!(window.WebGL2RenderingContext && c.getContext('webgl2')); } catch (e) { return false; } }

/* ───────────────────────── crearMundo ─────────────────────────
   opciones:
     lienzo      <canvas> o selector. Si falta, se crea uno que llena `contenedor` (o el body).
     calidad     'auto' (por omisión), 'alta', 'media' o 'baja'. Con 'auto' baja sola si el equipo no da 30 cuadros.
     fov         campo de visión base (42)
     fondo       color de fondo y de niebla ('#343b45'); niebla: [cerca, lejos] ([24, 80])
     camara      opciones de camara.js: { p, t, limites, distancia, polar, vistas, caminar, teclado }
     exposicion  1.0
     reducido    fuerza movimiento reducido (por omisión se lee de prefers-reduced-motion) */
export function crearMundo(o = {}) {
  THREE.Cache.enabled = true;
  let lienzo = typeof o.lienzo === 'string' ? document.querySelector(o.lienzo) : o.lienzo;
  let lienzoPropio = false;
  if (!lienzo) { lienzo = document.createElement('canvas'); lienzo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; (o.contenedor || document.body).appendChild(lienzo); lienzoPropio = true; }
  if (!lienzo.style.touchAction) lienzo.style.touchAction = 'none';
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposicion ?? 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true; renderer.info.autoReset = false;
  const GPU = (() => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { return ''; } })();
  const INTEGRADA = /Intel|UHD|Iris|Mali|Adreno|Apple GPU|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(GPU) || /Mobi|Android/i.test(navigator.userAgent);
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  const scene = new THREE.Scene();
  const colFondo = new THREE.Color(o.fondo || '#343b45');
  scene.background = colFondo.clone(); scene.fog = new THREE.Fog(colFondo.clone(), (o.niebla || [24, 80])[0], (o.niebla || [24, 80])[1]);
  const camera = new THREE.PerspectiveCamera(o.fov || 42, 1, .08, 160);
  camera.position.set(4.1, 3.0, 4.5);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), .04); scene.environment = env.texture; scene.environmentIntensity = .38; pmrem.dispose();

  const post = new Post(renderer, { msaa: 4 });
  const mundo = {
    THREE, scene, camera, renderer, lienzo, post, gpu: GPU, integrada: INTEGRADA, curvas: CURVAS,
    reducido: o.reducido ?? (mq ? mq.matches : false),
    t: 0, velocidad: 1, ms: 16.7, fps: 60, msCpu: 0, cuadro: 0, activo: true, visible: true, adaptar: true
  };
  const alRM = e => { if (o.reducido == null) mundo.reducido = e.matches; };
  if (mq && mq.addEventListener) mq.addEventListener('change', alRM);

  /* ── tamaño, resolución y calidad ── */
  let W = 1, H = 1, PR = 1, prManual = false, baja = 0, nivel = 'media';
  const calidadOpt = o.calidad && o.calidad !== 'auto' ? o.calidad : null;
  nivel = calidadOpt || (INTEGRADA ? 'media' : 'alta');
  mundo.adaptar = !calidadOpt;
  const oyentesCal = new Set();
  const prPara = () => { const n = NIVELES[nivel], tope = Math.min(Math.max(window.devicePixelRatio || 1, 1), n.prMax); return clamp(Math.min(tope, Math.sqrt(n.presupuesto / Math.max(1, W * H))), .7, Math.max(.7, tope)) - baja; };
  mundo.tam = () => ({ w: W, h: H, pr: PR });
  function redimensionar() {
    const r = lienzo.getBoundingClientRect(); W = Math.max(1, Math.round(r.width || lienzo.clientWidth || innerWidth)); H = Math.max(1, Math.round(r.height || lienzo.clientHeight || innerHeight));
    if (!prManual) PR = Math.max(.6, prPara());
    renderer.setPixelRatio(PR); renderer.setSize(W, H, false); post.setSize(W, H, PR);
    camera.aspect = W / H; camera.updateProjectionMatrix(); if (mundo.cam) mundo.cam.alRedimensionar();
    for (const f of oyentesTam) f(W, H, PR);
    sombraSucia = true;
  }
  const oyentesTam = new Set();
  mundo.alRedimensionar = f => { oyentesTam.add(f); return () => oyentesTam.delete(f); };
  const ro = window.ResizeObserver ? new ResizeObserver(() => redimensionar()) : null;
  if (ro) ro.observe(lienzo); addEventListener('resize', redimensionar);

  /* Calidad actual: { nivel, presupuesto, msaa, sombra, polvo, haces, focos... } */
  Object.defineProperty(mundo, 'calidad', { get: () => ({ nivel, ...NIVELES[nivel] }) });
  /* Cambia el nivel a mano ('alta', 'media', 'baja') o regresa a 'auto' */
  mundo.ponerCalidad = n => {
    if (n === 'auto') { mundo.adaptar = true; return mundo.calidad; }
    if (!NIVELES[n]) return mundo.calidad;
    mundo.adaptar = false; aplicarNivel(n); return mundo.calidad;
  };
  function aplicarNivel(n) {
    nivel = n; baja = 0; prManual = false; post.ajustar(NIVELES[n]); redimensionar();
    for (const f of oyentesCal) f(mundo.calidad);
  }
  /* Avísame cuando cambie la calidad (la nave ajusta polvo, haces, focos y sombras) */
  mundo.alCalidad = f => { oyentesCal.add(f); return () => oyentesCal.delete(f); };
  /* Fija la resolución interna a mano (para pruebas). Sin argumento devuelve la actual. */
  mundo.pr = v => { if (v) { PR = v; prManual = true; redimensionar(); } return PR; };

  /* ── sombras: el mapa se recalcula cada N cuadros según la calidad ── */
  let sombraSucia = true;
  mundo.sombras = { sucia: () => { sombraSucia = true; }, siempre: false };

  /* ── bucle ── */
  const oyentes = [];
  /* Registra fn(dt, t, dtReal) para cada cuadro. dt ya viene multiplicado por mundo.velocidad. Devuelve cómo darse de baja. */
  mundo.alCuadro = (fn, orden = 0) => { const e = { fn, orden }; oyentes.push(e); oyentes.sort((a, b) => a.orden - b.orden); return () => { const i = oyentes.indexOf(e); if (i >= 0) oyentes.splice(i, 1); }; };
  const vivos = new Set();
  /* Agrega un objeto a la escena (o a `padre`) y pone a andar sus partes móviles (userData.actualizar) */
  mundo.agregar = (obj, padre = scene) => { if (padre) padre.add(obj); mundo.animarPieza(obj); return obj; };
  mundo.animarPieza = obj => { obj.traverse(x => { if (typeof x.userData.actualizar === 'function') vivos.add(x); }); return obj; };
  mundo.quitar = obj => { obj.traverse(x => vivos.delete(x)); obj.removeFromParent(); return obj; };

  /* ── animaciones con promesa (corren con el tiempo del mundo: se pausan con él) ── */
  const tweens = new Set();
  /* animar({ dur, curva, paso(e, u) }) → promesa con .cancelar(). e es el avance ya con la curva aplicada. */
  mundo.animar = ({ dur = 1, curva: cv = 'io', paso, real = false } = {}) => {
    let tw; const p = new Promise(ok => { tw = { u: 0, dur: Math.max(0, dur), cv: curva(cv), paso, ok, real }; tweens.add(tw); });
    p.cancelar = () => { if (tweens.delete(tw)) tw.ok(false); };
    if (tw.dur === 0) { tweens.delete(tw); if (paso) paso(1, 1); tw.ok(true); }
    return p;
  };
  /* Mueve un objeto a una posición (en el espacio de su padre). arco: altura extra a medio camino. ry: giro final en Y. */
  mundo.mover = (obj, a, { dur = 1, curva: cv = 'io', arco = 0, ry = null } = {}) => {
    const p0 = obj.position.clone(), p1 = V3(a), r0 = obj.rotation.y;
    return mundo.animar({ dur, curva: cv, paso: e => { obj.position.lerpVectors(p0, p1, e); if (arco) obj.position.y += Math.sin(Math.PI * e) * arco; if (ry != null) obj.rotation.y = r0 + (ry - r0) * e; } });
  };
  /* Espera en segundos del mundo */
  mundo.esperar = (seg, { real = false } = {}) => mundo.animar({ dur: seg, curva: 'lineal', real });

  /* ── proyección a pantalla ── */
  const _v = new THREE.Vector3(), _c = new THREE.Vector3();
  /* Devuelve { x, y, visible, dist } en píxeles CSS relativos a la esquina del lienzo. Acepta Vector3, [x, y, z] u Object3D. */
  mundo.proyectar = (algo, sal = {}) => {
    if (algo && algo.isObject3D) algo.getWorldPosition(_v); else _v.copy(V3(algo));
    sal.dist = _v.distanceTo(camera.position);
    _c.copy(_v).applyMatrix4(camera.matrixWorldInverse); const delante = _c.z < 0;
    _v.project(camera);
    sal.x = (_v.x * .5 + .5) * W; sal.y = (-_v.y * .5 + .5) * H;
    sal.visible = delante && Math.abs(_v.x) <= 1.02 && Math.abs(_v.y) <= 1.02;
    return sal;
  };

  /* ── selección con rayo ── */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), planoPiso = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const clicables = new Map(), oyPiso = new Set();
  mundo.seleccion = true;
  /* Clic (o toque) sobre un objeto y sus hijos: fn({ objeto, punto, evento }). opciones: { cursor, sobre(dentro) } */
  mundo.alClic = (obj, fn, { cursor = 'pointer', sobre = null } = {}) => { clicables.set(obj, { fn, cursor, sobre }); return () => clicables.delete(obj); };
  /* Clic en el piso (y = 0) cuando no se tocó ningún objeto registrado: fn(punto, evento) */
  mundo.alPiso = fn => { oyPiso.add(fn); return () => oyPiso.delete(fn); };
  function apuntar(e) { const r = lienzo.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); }
  function tocado() {
    let mejor = null;
    for (const [obj, d] of clicables) { if (!visibleDeVerdad(obj)) continue; const h = ray.intersectObject(obj, true)[0]; if (h && (!mejor || h.distance < mejor.h.distance)) mejor = { obj, d, h }; }
    return mejor;
  }
  const visibleDeVerdad = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  /* Qué hay bajo un punto de la pantalla (coordenadas de cliente): { objeto, punto } o { piso: Vector3 } o null */
  mundo.rayo = (clientX, clientY) => { apuntar({ clientX, clientY }); const m = tocado(); if (m) return { objeto: m.obj, punto: m.h.point }; const p = ray.ray.intersectPlane(planoPiso, new THREE.Vector3()); return p ? { piso: p } : null; };
  let abajo = null, encima = null, moverPend = null;
  const alAbajo = e => { abajo = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const alArriba = e => {
    if (!abajo || !mundo.seleccion) { abajo = null; return; }
    const mov = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y), dt = performance.now() - abajo.t; abajo = null;
    if (mov > 6 || dt > 450) return;
    apuntar(e); const m = tocado();
    if (m) { m.d.fn({ objeto: m.obj, punto: m.h.point, evento: e }); return; }
    if (!oyPiso.size) return;
    const p = ray.ray.intersectPlane(planoPiso, new THREE.Vector3()); if (p && p.distanceTo(camera.position) < 60) for (const f of oyPiso) f(p, e);
  };
  const alMover = e => { if (e.buttons === 0) moverPend = e; };
  function sobrevolar() {
    if (!moverPend) return; const e = moverPend; moverPend = null;
    if (!clicables.size || !mundo.seleccion) { if (encima) { if (encima.d.sobre) encima.d.sobre(false); encima = null; lienzo.style.cursor = ''; } return; }
    apuntar(e); const m = tocado();
    if ((m && m.obj) !== (encima && encima.obj)) { if (encima && encima.d.sobre) encima.d.sobre(false); encima = m; if (m && m.d.sobre) m.d.sobre(true); lienzo.style.cursor = m ? m.d.cursor : ''; }
  }
  lienzo.addEventListener('pointerdown', alAbajo); lienzo.addEventListener('pointerup', alArriba); lienzo.addEventListener('pointermove', alMover);

  /* ── cámara ── */
  mundo.cam = crearCamara(mundo, { fov: o.fov || 42, ...(o.camara || {}) });
  /* Atajo del contrato: mundo.volar({ p, t, dur }) → promesa */
  mundo.volar = opt => mundo.cam.volar(opt);

  /* ── un cuadro ── */
  let infoEscena = { calls: 0, triangles: 0 };
  function paso(dtReal) {
    const t0 = performance.now(), dtR = Math.min(Math.max(dtReal, 0), 1 / 20), dt = dtR * mundo.velocidad;
    mundo.t += dt; mundo.cuadro++;
    sobrevolar();
    mundo.cam.actualizar(dtR);
    for (const tw of [...tweens]) {
      tw.u = tw.dur > 0 ? Math.min(1, tw.u + (tw.real ? dtR : dt) / tw.dur) : 1; if (tw.paso) tw.paso(tw.cv(tw.u), tw.u);
      if (tw.u >= 1 && tweens.delete(tw)) tw.ok(true);
    }
    if (dt > 0) for (const x of vivos) x.userData.actualizar(dt, mundo.t, mundo);
    for (const e of oyentes.slice()) e.fn(dt, mundo.t, dtR);
    const cada = mundo.sombras.siempre || mundo.cam.volando ? 1 : NIVELES[nivel].cadaSombra;
    renderer.shadowMap.needsUpdate = sombraSucia || mundo.cuadro % cada === 0; sombraSucia = false;
    renderer.info.reset();
    post.render(scene, camera, mundo.t, () => { infoEscena = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; });
    mundo.msCpu += (performance.now() - t0 - mundo.msCpu) * .1;
  }
  let raf = 0, tPrev = performance.now(), acumN = 0, acumT = 0, lentos = 0, listoEn = 0;
  function bucle(now) {
    raf = requestAnimationFrame(bucle);
    const dt = (now - tPrev) / 1000; tPrev = now;
    paso(dt);
    acumN++; acumT += dt;
    if (acumT >= 1) {
      mundo.fps = acumN / acumT; mundo.ms = 1000 * acumT / acumN; acumN = 0; acumT = 0;
      // adaptación: solo baja. Primero resolución, luego nivel de calidad.
      if (mundo.adaptar && !prManual && listoEn && now - listoEn > 2500 && document.visibilityState === 'visible' && mundo.ms > 29) {
        if (++lentos >= 2) {
          lentos = 0;
          if (PR > .7 + 1e-3) { baja += .15; redimensionar(); }
          else { const i = ORDEN.indexOf(nivel); if (i < ORDEN.length - 1) aplicarNivel(ORDEN[i + 1]); }
        }
      } else lentos = 0;
    }
  }
  const alVer = () => {
    mundo.visible = document.visibilityState === 'visible';
    cancelAnimationFrame(raf); raf = 0;
    if (mundo.visible && mundo.activo) { tPrev = performance.now(); acumN = 0; acumT = 0; raf = requestAnimationFrame(bucle); }
  };
  document.addEventListener('visibilitychange', alVer);
  /* Detiene o reanuda el bucle completo (la pestaña oculta ya lo pausa sola) */
  mundo.pausar = (on = true) => { mundo.activo = !on; alVer(); };
  /* Llama cuando la escena ya está armada: empieza a medir para adaptar la calidad */
  mundo.listo = () => { listoEn = performance.now(); sombraSucia = true; return mundo; };
  /* Avanza n cuadros a mano (capturas deterministas y pruebas) */
  mundo.paso = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) paso(dt); };
  /* Mide milisegundos por cuadro reales (CPU + GPU) dibujando n cuadros seguidos */
  mundo.bench = (n = 60) => { const gl = renderer.getContext(), px = new Uint8Array(4); paso(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) { paso(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t0) / n; };
  /* Llamadas de dibujo y triángulos del último cuadro (solo la escena, sin posprocesado) */
  mundo.info = () => ({ ...infoEscena, geometrias: renderer.info.memory.geometries, texturas: renderer.info.memory.textures, pr: PR, w: W, h: H, nivel, ms: mundo.ms, fps: mundo.fps, msCpu: mundo.msCpu });

  mundo.destruir = () => {
    cancelAnimationFrame(raf); mundo.activo = false;
    document.removeEventListener('visibilitychange', alVer); removeEventListener('resize', redimensionar); if (ro) ro.disconnect();
    if (mq && mq.removeEventListener) mq.removeEventListener('change', alRM);
    lienzo.removeEventListener('pointerdown', alAbajo); lienzo.removeEventListener('pointerup', alArriba); lienzo.removeEventListener('pointermove', alMover);
    for (const tw of tweens) tw.ok(false); tweens.clear(); oyentes.length = 0; vivos.clear(); clicables.clear(); oyPiso.clear();
    mundo.cam.destruir();
    scene.traverse(x => { if (x.geometry) x.geometry.dispose(); const ms = Array.isArray(x.material) ? x.material : x.material ? [x.material] : []; for (const m of ms) { for (const k of ['map', 'roughnessMap', 'alphaMap', 'emissiveMap']) if (m[k]) m[k].dispose(); m.dispose(); } });
    env.dispose(); post.dispose(); renderer.dispose();
    if (lienzoPropio) lienzo.remove();
  };

  post.ajustar(NIVELES[nivel]);
  redimensionar();
  if (o.arrancar !== false) alVer();
  return mundo;
}
