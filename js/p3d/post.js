/* Prototipo 3D · posproceso propio (sin EffectComposer):
   escena HDR (HalfFloat, MSAA) → brillo → desenfoque a 1/4 y 1/8 → composición con
   bloom, calima de calor, gradación por turno, viñeta, grano, oscurecido de foco y fundido a negro.
   La composición aplica ACES + sRGB con los chunks de three (toneMapped en ShaderMaterial). */
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export class Post {
  constructor(renderer, { msaa = 4 } = {}) {
    this.r = renderer;
    const opt = { type: THREE.HalfFloatType, depthBuffer: true, samples: msaa };
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, opt);
    const o2 = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rtA = new THREE.WebGLRenderTarget(4, 4, o2); this.rtB = new THREE.WebGLRenderTarget(4, 4, o2);
    this.rtC = new THREE.WebGLRenderTarget(4, 4, o2); this.rtD = new THREE.WebGLRenderTarget(4, 4, o2);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.escenaQuad = new THREE.Scene(); this.escenaQuad.add(this.quad);

    this.mBrillo = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, umbral: { value: 1.0 } }, vertexShader: VERT, toneMapped: false,
      fragmentShader: `uniform sampler2D t; uniform float umbral; varying vec2 vUv;
        void main(){ vec3 c = texture2D(t, vUv).rgb; float l = dot(c, vec3(.2126,.7152,.0722));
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
    this.u = {
      tEsc: { value: null }, tB1: { value: null }, tB2: { value: null },
      tiempo: { value: 0 }, calor: { value: 0 }, bloom: { value: .55 }, vineta: { value: .32 },
      oscuro: { value: 0 }, negro: { value: 0 }, grano: { value: .035 }, res: { value: new THREE.Vector2(1, 1) },
      foco: { value: new THREE.Vector2(.5, .5) }, cine: { value: 0 }
    };
    this.mComp = new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VERT, toneMapped: true,
      fragmentShader: `uniform sampler2D tEsc, tB1, tB2; uniform float tiempo, calor, bloom, vineta, oscuro, negro, grano, cine;
        uniform vec2 res, foco; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec2 uv = vUv;
          // calima: ondas que suben, más fuertes en la mitad baja y media del cuadro
          float m = calor * smoothstep(1.0, 0.15, uv.y) * 0.0032;
          vec2 q = vec2(uv.x * 9.0, uv.y * 5.0 - tiempo * 0.9);
          uv += m * vec2(n2(q) - .5, n2(q + 17.3) - .5) * 2.0;
          vec3 c = texture2D(tEsc, uv).rgb;
          // aberración cromática ligera en bordes
          vec2 d = (uv - .5); float r2 = dot(d, d);
          c.r = mix(c.r, texture2D(tEsc, uv - d * 0.004).r, clamp(r2 * 3.0, 0., 1.));
          c.b = mix(c.b, texture2D(tEsc, uv + d * 0.004).b, clamp(r2 * 3.0, 0., 1.));
          c += (texture2D(tB1, uv).rgb * .6 + texture2D(tB2, uv).rgb * .9) * bloom;
          // gradación: 2.º turno más cálido y con velo
          c *= mix(vec3(1.0), vec3(1.07, 1.0, .86), calor);
          c += vec3(.018, .011, .002) * calor;
          // oscurecido alrededor del foco (hallazgo abierto)
          float df = distance(vUv * vec2(res.x / res.y, 1.0), foco * vec2(res.x / res.y, 1.0));
          c *= 1.0 - oscuro * smoothstep(.18, .75, df) * .62;
          // viñeta
          float v = smoothstep(.95, .25, length(d * vec2(1.0, .85)) * (1.0 + cine * .25));
          c *= mix(1.0 - vineta, 1.0, v);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (h(vUv * res + fract(tiempo * 7.13)) - .5) * grano;
          gl_FragColor.rgb *= 1.0 - negro;
        }`
    });
  }
  setSize(w, h, pr) {
    const W = Math.max(1, Math.floor(w * pr)), H = Math.max(1, Math.floor(h * pr));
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
  render(scene, camera, t) {
    this.r.setRenderTarget(this.rtScene); this.r.render(scene, camera);
    this.mBrillo.uniforms.t.value = this.rtScene.texture; this.pase(this.mBrillo, this.rtA);
    this.blur(this.rtA, this.rtB, this.rtA);
    this.mBlur.uniforms.t.value = this.rtA.texture; this.mBlur.uniforms.dir.value.set(0, 0); this.pase(this.mBlur, this.rtC);
    this.blur(this.rtC, this.rtD, this.rtC);
    this.u.tEsc.value = this.rtScene.texture; this.u.tB1.value = this.rtA.texture; this.u.tB2.value = this.rtC.texture; this.u.tiempo.value = t;
    this.pase(this.mComp, null);
  }
}
