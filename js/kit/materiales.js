/* Kit 3D de la academia. Materiales y texturas.
   Todo se genera en el navegador con lienzos: no hay imágenes externas.
   Los materiales son únicos por clave (se comparten entre piezas) para que la fusión de estáticos
   los agrupe en pocas llamadas de dibujo. Si vas a cambiarle algo a un material, clónalo primero. */
import * as THREE from 'three';

export const DISP = 'Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
export const TXT = '"Segoe UI", Arial, sans-serif';

/* Colores de la identidad (los mismos de css/tokens.css) para pintar lienzos y materiales. */
export const COLOR = {
  rojo: '#D42A2F', rojoO: '#A91F24', tinta: '#1F2630', tintaS: '#4A525E', pizarra: '#3E4652', pizarraC: '#59616D',
  concreto: '#E4E8EC', papel: '#FFFFFF', noche: '#14191F', amarillo: '#F3C318', verde: '#2E9461', azul: '#2F5C8F',
  naranja: '#E06A1F', ambar: '#F5A623', gris: '#8A8F96', acero: '#55606C'
};
/* Acepta 'rojo', '#D42A2F', 0xd42a2f o THREE.Color y devuelve un THREE.Color nuevo. */
export function color(c) {
  if (c && c.isColor) return c.clone();
  if (typeof c === 'string' && COLOR[c]) return new THREE.Color(COLOR[c]);
  return new THREE.Color(c);
}
const hex = c => '#' + color(c).getHexString();

const memoria = new Map();
function memo(clave, crear) { if (!memoria.has(clave)) memoria.set(clave, crear()); return memoria.get(clave); }

/* ───────────────────────── Texturas de lienzo ───────────────────────── */
export function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* Textura a partir de un lienzo que pintas tú: pintar(ctx, w, h).
   Devuelve una CanvasTexture con .repintar(fn) para volver a dibujarla (tableros, andon, etiquetas vivas). */
export function texturaLienzo(w, h, pintar, { srgb = true, rep = null, aniso = 8 } = {}) {
  const c = lienzo(w, h), x = c.getContext('2d');
  if (pintar) pintar(x, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = aniso;
  t.repintar = f => { x.clearRect(0, 0, w, h); f(x, w, h); t.needsUpdate = true; return t; };
  return t;
}

/* Ruido de valor con interpolación suave (se repite sin costura) */
function ruido(tam, celdas, semilla) {
  let s = semilla >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const g = new Float32Array(celdas * celdas); for (let i = 0; i < g.length; i++) g[i] = rnd();
  const out = new Float32Array(tam * tam), k = celdas / tam;
  for (let y = 0; y < tam; y++) {
    const fy = y * k, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % celdas;
    for (let x = 0; x < tam; x++) {
      const fx = x * k, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % celdas;
      const a = g[y0 * celdas + x0], b = g[y0 * celdas + x1], c = g[y1 * celdas + x0], d = g[y1 * celdas + x1];
      out[y * tam + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    }
  }
  return out;
}
function fbm(tam, semilla) {
  const r = new Float32Array(tam * tam); let tot = 0;
  for (const [c, a] of [[4, .5], [8, .25], [16, .14], [48, .07], [128, .04]]) {
    const n = ruido(tam, c, semilla + c * 7); for (let i = 0; i < r.length; i++) r[i] += n[i] * a; tot += a;
  }
  for (let i = 0; i < r.length; i++) r[i] /= tot;
  return r;
}
/* Generador con semilla: resultados iguales en cada carga (las capturas no cambian solas) */
export function azar(semilla = 1) { let s = semilla >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export const TX = {
  /* Piso de nave: color y rugosidad. Un mosaico mide 6 m y trae su junta de dilatación.
     tono: color base del piso ('#80868d' concreto, '#8e979f' epóxico gris, '#7f9a8b' epóxico verde). */
  piso({ tono = '#80858b', desgaste = 1, mosaicos = [10, 7] } = {}) {
    const base = memo('piso|' + tono + '|' + desgaste, () => {
      const N = 1024, c = lienzo(N, N), x = c.getContext('2d'), img = x.createImageData(N, N);
      const c2 = lienzo(N, N), x2 = c2.getContext('2d'), img2 = x2.createImageData(N, N);
      const f = fbm(N, 11), m = fbm(N, 97), fino = ruido(N, 256, 5), col = color(tono).convertLinearToSRGB();
      const rnd = azar(23);
      for (let i = 0; i < N * N; i++) {
        const v = f[i], mancha = Math.max(0, m[i] - .56) * 2.4 * desgaste, grano = (fino[i] - .5) * .06;
        const b = 1 + ((v - .5) * .48 + grano * 2 - mancha * .44);
        img.data[i * 4] = Math.min(255, col.r * b * 255); img.data[i * 4 + 1] = Math.min(255, col.g * b * 255); img.data[i * 4 + 2] = Math.min(255, col.b * b * 255); img.data[i * 4 + 3] = 255;
        const ro = .36 + (v - .5) * .4 + mancha * .25 + (fino[i] - .5) * .12, rv = Math.max(0, Math.min(1, ro)) * 255;
        img2.data[i * 4] = rv; img2.data[i * 4 + 1] = rv; img2.data[i * 4 + 2] = rv; img2.data[i * 4 + 3] = 255;
      }
      x.putImageData(img, 0, 0); x2.putImageData(img2, 0, 0);
      for (const ctx of [x, x2]) {
        ctx.strokeStyle = ctx === x ? 'rgba(40,42,46,.55)' : 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 1.5); ctx.lineTo(N, 1.5); ctx.moveTo(1.5, 0); ctx.lineTo(1.5, N); ctx.stroke();
      }
      x.globalAlpha = .05 * desgaste; x.strokeStyle = '#000';
      for (let i = 0; i < 14; i++) { x.lineWidth = 8 + rnd() * 14; x.beginPath(); const y0 = rnd() * N; x.moveTo(0, y0); x.bezierCurveTo(N * .3, y0 + 80 * Math.sin(i), N * .7, y0 - 60, N, y0 + 30); x.stroke(); }
      x.globalAlpha = 1;
      return { c, c2 };
    });
    const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(mosaicos[0], mosaicos[1]); t.anisotropy = 8; return t; };
    return { map: mk(base.c, true), rough: mk(base.c2, false) };
  },
  /* Franjas diagonales de seguridad */
  franjas(c1 = '#F3C318', c2 = '#1F2630', n = 8) {
    return texturaLienzo(256, 256, x => {
      x.fillStyle = hex(c1); x.fillRect(0, 0, 256, 256); x.fillStyle = hex(c2); const w = 256 / n;
      for (let i = -n; i < n * 2; i += 2) { x.beginPath(); x.moveTo(i * w, 0); x.lineTo((i + 1) * w, 0); x.lineTo((i + 1) * w - 256, 256); x.lineTo(i * w - 256, 256); x.fill(); }
    }, { rep: [1, 1] });
  },
  /* Muro de block pintado: gris abajo, hueso arriba y franja de color en medio */
  muroBlock({ arriba = '#c7c2b8', abajo = '#5b636e', franja = '#C8282E' } = {}) {
    return texturaLienzo(1024, 512, (x, W, H) => {
      x.fillStyle = hex(arriba); x.fillRect(0, 0, W, H);
      x.fillStyle = hex(abajo); x.fillRect(0, H * .62, W, H * .38);
      if (franja) { x.fillStyle = hex(franja); x.fillRect(0, H * .585, W, H * .035); }
      x.strokeStyle = 'rgba(0,0,0,.10)'; x.lineWidth = 2; const bh = H / 14, bw = W / 8;
      for (let r = 0; r < 14; r++) { x.beginPath(); x.moveTo(0, r * bh); x.lineTo(W, r * bh); x.stroke(); for (let k = 0; k <= 8; k++) { const xx = k * bw + (r % 2 ? bw / 2 : 0); x.beginPath(); x.moveTo(xx, r * bh); x.lineTo(xx, (r + 1) * bh); x.stroke(); } }
      const n = ruido(256, 32, 3), id = x.getImageData(0, 0, W, H);
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const v = (n[(y % 256) * 256 + (xx % 256)] - .5) * 14, i = (y * W + xx) * 4; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v; }
      x.putImageData(id, 0, 0);
    }, { rep: [1, 1] });
  },
  /* Lámina acanalada de los muros de la nave */
  lamina(c1 = '#aeb7c0', c2 = '#8e98a3') {
    return texturaLienzo(256, 256, x => {
      const g = x.createLinearGradient(0, 0, 256, 0), rnd = azar(41);
      for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? hex(c2) : hex(c1));
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      x.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 40; i++) x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 20 + rnd() * 60);
    }, { rep: [30, 1] });
  },
  /* Hule de banda transportadora (se desplaza con offset). Cada llamada da una textura propia. */
  banda() {
    const cv = memo('banda', () => { const c = lienzo(128, 512), x = c.getContext('2d'); x.fillStyle = '#26292e'; x.fillRect(0, 0, 128, 512); x.fillStyle = '#30343a'; for (let i = 0; i < 512; i += 32) x.fillRect(0, i, 128, 10); return c; });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  },
  /* Grano tipo piel (vinil) o tela: base es el gris medio 0–255 */
  grano({ base = 34, fuerza = 18, rep = [3, 3], tinte = [0, 1, 4] } = {}) {
    const N = 256;
    return texturaLienzo(N, N, x => {
      const id = x.createImageData(N, N), n = ruido(N, 64, 77), n2 = ruido(N, 128, 9);
      for (let i = 0; i < N * N; i++) { const v = base + (n[i] - .5) * fuerza + (n2[i] - .5) * fuerza * .66; id.data[i * 4] = v + tinte[0]; id.data[i * 4 + 1] = v + tinte[1]; id.data[i * 4 + 2] = v + tinte[2]; id.data[i * 4 + 3] = 255; }
      x.putImageData(id, 0, 0);
    }, { rep });
  },
  /* Halo radial suave: sombras de contacto, destellos */
  halo() {
    return memo('halo', () => texturaLienzo(128, 128, x => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }));
  },
  /* Cartón corrugado con cinta */
  carton() {
    return memo('carton', () => texturaLienzo(256, 256, x => {
      x.fillStyle = '#b98a57'; x.fillRect(0, 0, 256, 256);
      x.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 256; i += 6) x.fillRect(i, 0, 2, 256);
      x.fillStyle = '#d9c39a'; x.fillRect(0, 108, 256, 40);
      x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, 253, 253);
    }));
  }
};

/* ───────────────────────── Rótulos y etiquetas ───────────────────────── */
/* Etiqueta rectangular de texto. lineas: ['Lote 4512', 'Recibo día 3'] (la primera va más grande). */
export function texEtiqueta(lineas, { w = 512, h = 256, fondo = '#fff', tinta = '#1F2630', borde = null, tam = 56, alinear = 'center' } = {}) {
  return texturaLienzo(w, h, x => {
    x.fillStyle = hex(fondo); x.fillRect(0, 0, w, h);
    if (borde) { x.strokeStyle = hex(borde); x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); }
    x.fillStyle = hex(tinta); x.textAlign = alinear; x.textBaseline = 'middle';
    const px = alinear === 'left' ? 28 : alinear === 'right' ? w - 28 : w / 2;
    lineas.forEach((l, i) => { x.font = `${i ? 500 : 700} ${i ? tam * .55 : tam}px ${DISP}`; x.fillText(l, px, h / 2 + (i - (lineas.length - 1) / 2) * tam * 1.05 + (i ? tam * .12 : 0)); });
  });
}
/* Letrero colgante de estación: número grande, nombre y una línea de apoyo. */
export function texLetrero({ num = '', nombre = '', sub = '', linea = '', activo = false, fondo = null } = {}) {
  const f = fondo ? hex(fondo) : activo ? COLOR.rojo : COLOR.pizarra;
  return texturaLienzo(1024, 320, x => {
    x.fillStyle = f; x.fillRect(0, 0, 1024, 320);
    let x0 = 44;
    if (num !== '' && num != null) {
      x.fillStyle = '#fff'; x.fillRect(16, 16, 288, 288);
      x.fillStyle = f; x.textAlign = 'center'; x.textBaseline = 'middle';
      const s = String(num); x.font = `700 ${s.length > 2 ? 132 : 200}px ${DISP}`; x.fillText(s, 160, 172); x0 = 338;
    }
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    if (linea) { x.font = `600 46px ${DISP}`; x.fillText(linea, x0 + 2, 92); }
    let tam = 112; x.font = `700 ${tam}px ${DISP}`;
    while (x.measureText(nombre).width > 1024 - x0 - 30 && tam > 56) { tam -= 6; x.font = `700 ${tam}px ${DISP}`; }
    x.fillText(nombre, x0, linea ? 206 : sub ? 170 : 196);
    if (sub) { x.fillStyle = 'rgba(255,255,255,.72)'; x.font = `400 34px ${TXT}`; x.fillText(sub, x0 + 2, linea ? 280 : 244); }
  });
}
/* Rótulo pintado en el piso (texto amarillo o blanco sobre transparente) */
export function texRotuloPiso(texto, { tinta = '#F3C318', w = 512, h = 256 } = {}) {
  return texturaLienzo(w, h, x => {
    x.fillStyle = hex(tinta); x.textAlign = 'center'; x.textBaseline = 'middle';
    let tam = h * .6; x.font = `700 ${tam}px ${DISP}`;
    while (x.measureText(texto).width > w - 20 && tam > 20) { tam -= 4; x.font = `700 ${tam}px ${DISP}`; }
    x.fillText(texto, w / 2, h * .53);
  });
}
/* Carátula de instrumento de aguja (270°). zonas: [[desde, hasta, color], ...] */
export function texCaratula({ min = 0, max = 50, paso = 10, unidad = '°C', titulo = '', zonas = [[0, 18, '#8cb7e0'], [18, 26, '#7cc49a'], [26, 32, '#f3c318'], [32, 50, '#e0563c']] } = {}) {
  return texturaLienzo(512, 512, (x, S) => {
    const cx = S / 2, g = x.createRadialGradient(cx, cx * .8, 20, cx, cx, cx); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e9eaec');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cx, cx - 4, 0, 7); x.fill();
    const a0 = Math.PI * .75, a1 = Math.PI * 2.25, ang = v => a0 + (a1 - a0) * (v - min) / (max - min);
    for (const [v0, v1, col] of zonas) { x.strokeStyle = hex(col); x.lineWidth = 26; x.beginPath(); x.arc(cx, cx, cx - 70, ang(v0), ang(v1)); x.stroke(); }
    x.strokeStyle = '#1F2630'; const fino = paso / 10;
    for (let i = 0; i <= Math.round((max - min) / fino); i++) {
      const v = min + i * fino, a = ang(v), may = i % 10 === 0, med = i % 5 === 0, L = may ? 34 : med ? 24 : 12;
      x.lineWidth = may ? 5 : med ? 3 : 1.6;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * (cx - 40), cx + Math.sin(a) * (cx - 40)); x.lineTo(cx + Math.cos(a) * (cx - 40 - L), cx + Math.sin(a) * (cx - 40 - L)); x.stroke();
      if (may) { x.fillStyle = '#1F2630'; x.font = `700 46px ${DISP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.round(v * 100) / 100), cx + Math.cos(a) * (cx - 122), cx + Math.sin(a) * (cx - 122)); }
    }
    x.fillStyle = '#1F2630'; x.textAlign = 'center'; x.font = `700 64px ${DISP}`; x.fillText(unidad, cx, cx + 120);
    if (titulo) { x.font = `500 26px ${DISP}`; x.fillStyle = '#59616D'; x.fillText(titulo, cx, cx + 172); }
    x.strokeStyle = '#1F2630'; x.lineWidth = 10; x.beginPath(); x.arc(cx, cx, cx - 8, 0, 7); x.stroke();
  });
}
/* Pantalla andon: título y filas [texto, valor, color]. Devuelve textura con .poner({titulo, filas}). */
export function texAndon({ titulo = 'Línea', filas = [], franja = '#D42A2F' } = {}) {
  const pinta = (d) => (x, W, H) => {
    x.fillStyle = '#0d1116'; x.fillRect(0, 0, W, H);
    x.fillStyle = hex(d.franja || franja); x.fillRect(0, 0, W, 80);
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `700 48px ${DISP}`; x.fillText(d.titulo, 30, 58);
    const n = Math.max(1, d.filas.length), alto = (H - 100) / n;
    d.filas.forEach(([t, v, col], i) => {
      const y = 100 + alto * (i + .5);
      x.fillStyle = '#8a96a5'; x.font = `500 ${Math.min(42, alto * .34)}px ${DISP}`; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(t, 40, y);
      x.fillStyle = col ? hex(col) : '#e6e9ee'; x.font = `700 ${Math.min(96, alto * .74)}px ${DISP}`; x.textAlign = 'right'; x.fillText(String(v), W - 34, y + 4);
      if (i) { x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 100 + alto * i); x.lineTo(W - 30, 100 + alto * i); x.stroke(); }
    });
  };
  const dato = { titulo, filas, franja };
  const t = texturaLienzo(1024, 512, pinta(dato));
  t.poner = d => { Object.assign(dato, d); t.repintar(pinta(dato)); };
  return t;
}

/* ───────────────────────── Materiales ───────────────────────── */
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .1, ...o });

/* Acero o lámina pintada (máquinas, estructuras, carritos) */
export function pintado(c, { rugosidad = .5, metal = .35 } = {}) { const k = hex(c); return memo(`pint|${k}|${rugosidad}|${metal}`, () => std(k, { roughness: rugosidad, metalness: metal })); }
/* Metal desnudo: acero pulido, aluminio, cromo */
export function metal(c = '#b9c0c7', { rugosidad = .3, metalico = .88 } = {}) { const k = hex(c); return memo(`met|${k}|${rugosidad}|${metalico}`, () => std(k, { roughness: rugosidad, metalness: metalico })); }
/* Plástico: charolas, gavetas, carcasas, contenedores */
export function plastico(c, { rugosidad = .55 } = {}) { const k = hex(c); return memo(`pla|${k}|${rugosidad}`, () => std(k, { roughness: rugosidad, metalness: .02 })); }
/* Hule, espuma, tela: mates */
export function mate(c = '#18191b', { rugosidad = .9 } = {}) { const k = hex(c); return memo(`mate|${k}|${rugosidad}`, () => std(k, { roughness: rugosidad, metalness: 0 })); }
/* Superficie que brilla y dispara el bloom (pilotos, resistencias, piezas calientes).
   fuerza 0 apagado, 1 encendido suave, 3 muy brillante. No se comparte: cada llamada da un material propio. */
export function emisivo(c, fuerza = 1.6, { base = null, rugosidad = .45 } = {}) {
  const col = color(c);
  return new THREE.MeshStandardMaterial({ color: base ? color(base) : col.clone().multiplyScalar(.35), emissive: col, emissiveIntensity: fuerza, roughness: rugosidad, metalness: 0 });
}
/* Fuente de luz pura (tubos, lámparas, ventanas): no recibe sombras ni niebla. No se comparte. */
export function luz(c = '#ffffff', fuerza = 6, { niebla = false } = {}) {
  return new THREE.MeshBasicMaterial({ color: color(c).multiplyScalar(fuerza), toneMapped: false, fog: niebla });
}
/* Vidrio o acrílico: guardas, fundas de documentos, carátulas */
export function vidrio({ tinte = '#ffffff', opacidad = .16, rugosidad = .06 } = {}) {
  return memo(`vid|${hex(tinte)}|${opacidad}|${rugosidad}`, () => new THREE.MeshStandardMaterial({ color: color(tinte), roughness: rugosidad, metalness: 0, transparent: true, opacity: opacidad, depthWrite: false, envMapIntensity: 2.2 }));
}
/* Material con textura (rótulos, hojas, pantallas no emisivas) */
export function conTextura(tex, o = {}) { return new THREE.MeshStandardMaterial({ map: tex, roughness: .85, metalness: 0, ...o }); }
/* Pantalla encendida: se ve igual con poca luz (andon, tableros, monitores) */
export function pantalla(tex, brillo = 1.5) { return new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(brillo, brillo, brillo), toneMapped: true }); }
/* Pintura sobre el piso (líneas, rellenos, rótulos): no pelea en profundidad con el concreto */
export function pintura(c = 'amarillo', { opacidad = 1, capa = 2, rugosidad = .55, mapa = null, alfa = !!mapa } = {}) {
  const k = hex(c), tr = opacidad < 1 || alfa;
  const crear = () => new THREE.MeshStandardMaterial({ color: mapa ? 0xffffff : k, map: mapa, roughness: rugosidad, metalness: 0, transparent: tr, opacity: opacidad, depthWrite: !tr, polygonOffset: true, polygonOffsetFactor: -capa, polygonOffsetUnits: -capa });
  return mapa ? crear() : memo(`pin|${k}|${opacidad}|${capa}|${rugosidad}`, crear);
}

/* Biblioteca base. Se crean al primer uso y se comparten. */
const defs = {
  acero: () => std(0x55606c, { roughness: .45, metalness: .75 }),
  aceroOsc: () => std(0x2b3139, { roughness: .5, metalness: .6 }),
  aceroAzul: () => std(0x3d5875, { roughness: .5, metalness: .55 }),
  inox: () => std(0xb9c0c7, { roughness: .28, metalness: .9 }),
  aluminio: () => std(0xaab2ba, { roughness: .3, metalness: .85 }),
  cromo: () => std(0xdfe4e8, { roughness: .12, metalness: 1 }),
  fierro: () => std(0x3a3f46, { roughness: .7, metalness: .55 }),
  amarillo: () => std(0xf3c318, { roughness: .5, metalness: .1 }),
  naranja: () => std(0xe06a1f, { roughness: .55, metalness: .3 }),
  rojo: () => std(0xc8282e, { roughness: .5, metalness: .1 }),
  verde: () => std(0x2e9461, { roughness: .55, metalness: .1 }),
  azul: () => std(0x2f5c8f, { roughness: .45, metalness: .35 }),
  azulMaquina: () => std(0x35608f, { roughness: .42, metalness: .4 }),
  blanco: () => std(0xf2f3f1, { roughness: .4, metalness: .05 }),
  grisClaro: () => std(0xd9dde1, { roughness: .42, metalness: .25 }),
  gris: () => std(0x8a8f96, { roughness: .8, metalness: 0 }),
  negro: () => std(0x171b21, { roughness: .5, metalness: .2 }),
  hule: () => std(0x18191b, { roughness: .82, metalness: 0 }),
  madera: () => std(0x9c7a4f, { roughness: .85, metalness: 0 }),
  papel: () => std(0xffffff, { roughness: .9, metalness: 0 }),
  carton: () => new THREE.MeshStandardMaterial({ map: TX.carton(), roughness: .9, metalness: 0 }),
  espuma: () => std(0xf0dda6, { roughness: .95, metalness: 0 }),
  tela: () => std(0x8d877c, { roughness: .95, metalness: 0 }),
  concreto: () => std(0x8a8f96, { roughness: .9, metalness: 0 }),
  techo: () => std(0x23272d, { roughness: .9, metalness: 0 }),
  lampara: () => std(0x31363d, { roughness: .4, metalness: .7 }),
  vinil: () => new THREE.MeshStandardMaterial({ color: 0x9aa0a8, map: TX.grano(), roughness: .48, metalness: .05 }),
  hueco: () => std(0x0b0d10, { roughness: 1, metalness: 0 })
};
/* mat.acero, mat.inox, mat.amarillo... (ver la lista en LEEME_3d.md) */
export const mat = new Proxy({}, {
  get(_, k) { if (typeof k !== 'string') return undefined; if (!defs[k]) return undefined; return memo('mat|' + k, defs[k]); },
  has(_, k) { return k in defs; }, ownKeys() { return Object.keys(defs); },
  getOwnPropertyDescriptor(_, k) { return k in defs ? { enumerable: true, configurable: true } : undefined; }
});
