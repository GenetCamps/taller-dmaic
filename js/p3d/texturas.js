/* Prototipo 3D · texturas procedurales (canvas). Todo se genera en el navegador: sin imágenes externas. */
import * as THREE from 'three';

const DISP = 'Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
const TXT = '"Segoe UI", Arial, sans-serif';

function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, { srgb = true, rep = null, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = aniso;
  return t;
}

/* Ruido de valor con interpolación suave (tileable) */
function ruido(tam, celdas, semilla) {
  let s = semilla >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const g = new Float32Array(celdas * celdas); for (let i = 0; i < g.length; i++) g[i] = rnd();
  const out = new Float32Array(tam * tam); const k = celdas / tam;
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
  const r = new Float32Array(tam * tam); let amp = 0.5, tot = 0;
  for (const [c, a] of [[4, .5], [8, .25], [16, .14], [48, .07], [128, .04]]) {
    const n = ruido(tam, c, semilla + c * 7); for (let i = 0; i < r.length; i++) r[i] += n[i] * a; tot += a;
  }
  for (let i = 0; i < r.length; i++) r[i] /= tot;
  return r;
}

/* Concreto epóxico de nave: color + rugosidad. Juntas de dilatación cada 6 m (1 tile = 6 m). */
export function concreto() {
  const N = 1024, c = lienzo(N, N), x = c.getContext('2d'), img = x.createImageData(N, N);
  const c2 = lienzo(N, N), x2 = c2.getContext('2d'), img2 = x2.createImageData(N, N);
  const f = fbm(N, 11), m = fbm(N, 97), fino = ruido(N, 256, 5);
  for (let i = 0; i < N * N; i++) {
    const v = f[i], mancha = Math.max(0, m[i] - 0.56) * 2.4, grano = (fino[i] - 0.5) * 0.06;
    let b = 0.50 + (v - 0.5) * 0.24 + grano - mancha * 0.22;
    const r = b * 0.98, g = b * 0.985, bl = b * 1.0;
    img.data[i * 4] = Math.min(255, r * 255); img.data[i * 4 + 1] = Math.min(255, g * 255); img.data[i * 4 + 2] = Math.min(255, bl * 255); img.data[i * 4 + 3] = 255;
    const ro = 0.36 + (v - 0.5) * 0.4 + mancha * 0.25 + (fino[i] - 0.5) * 0.12;
    const rv = Math.max(0, Math.min(1, ro)) * 255;
    img2.data[i * 4] = rv; img2.data[i * 4 + 1] = rv; img2.data[i * 4 + 2] = rv; img2.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0); x2.putImageData(img2, 0, 0);
  // juntas
  for (const ctx of [x, x2]) {
    ctx.strokeStyle = ctx === x ? 'rgba(40,42,46,.55)' : 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 1.5); ctx.lineTo(N, 1.5); ctx.moveTo(1.5, 0); ctx.lineTo(1.5, N); ctx.stroke();
  }
  // marcas de llantas y desgaste
  x.globalAlpha = 0.05; x.strokeStyle = '#000';
  for (let i = 0; i < 14; i++) { x.lineWidth = 8 + Math.random() * 14; x.beginPath(); const y0 = Math.random() * N; x.moveTo(0, y0); x.bezierCurveTo(N * .3, y0 + 80 * Math.sin(i), N * .7, y0 - 60, N, y0 + 30); x.stroke(); }
  x.globalAlpha = 1;
  return { map: tex(c, { rep: [10, 7] }), rough: tex(c2, { srgb: false, rep: [10, 7] }) };
}

export function franjas(c1 = '#F3C318', c2 = '#1F2630', n = 8) {
  const c = lienzo(256, 256), x = c.getContext('2d');
  x.fillStyle = c1; x.fillRect(0, 0, 256, 256); x.fillStyle = c2;
  const w = 256 / n;
  for (let i = -n; i < n * 2; i += 2) { x.beginPath(); x.moveTo(i * w, 0); x.lineTo((i + 1) * w, 0); x.lineTo((i + 1) * w - 256, 256); x.lineTo(i * w - 256, 256); x.fill(); }
  return tex(c, { rep: [1, 1] });
}

/* Muro de block pintado: mitad inferior gris, superior blanco hueso, franja roja corporativa */
export function muroBlock() {
  const W = 1024, H = 512, c = lienzo(W, H), x = c.getContext('2d');
  x.fillStyle = '#c7c2b8'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#5b636e'; x.fillRect(0, H * 0.62, W, H * 0.38);
  x.fillStyle = '#C8282E'; x.fillRect(0, H * 0.585, W, H * 0.035);
  x.strokeStyle = 'rgba(0,0,0,.10)'; x.lineWidth = 2;
  const bh = H / 14, bw = W / 8;
  for (let r = 0; r < 14; r++) { x.beginPath(); x.moveTo(0, r * bh); x.lineTo(W, r * bh); x.stroke(); for (let k = 0; k <= 8; k++) { const xx = k * bw + (r % 2 ? bw / 2 : 0); x.beginPath(); x.moveTo(xx, r * bh); x.lineTo(xx, (r + 1) * bh); x.stroke(); } }
  const n = ruido(256, 32, 3); const id = x.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const v = (n[(y % 256) * 256 + (xx % 256)] - .5) * 14; const i = (y * W + xx) * 4; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v; }
  x.putImageData(id, 0, 0);
  return tex(c, { rep: [1, 1] });
}

/* Lámina acanalada de los muros de la nave */
export function lamina() {
  const c = lienzo(256, 256), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 256, 0);
  for (let i = 0; i <= 8; i++) { g.addColorStop(i / 8, i % 2 ? '#8e98a3' : '#aeb7c0'); }
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 20 + Math.random() * 60);
  return tex(c, { rep: [30, 1] });
}

/* Letrero colgante de estación */
export function letrero(num, nombre, activo) {
  const c = lienzo(1024, 320), x = c.getContext('2d');
  x.fillStyle = activo ? '#D42A2F' : '#3E4652'; x.fillRect(0, 0, 1024, 320);
  x.fillStyle = '#fff'; x.fillRect(16, 16, 288, 288);
  x.fillStyle = activo ? '#D42A2F' : '#3E4652'; x.font = `700 200px ${DISP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(num, 160, 172);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `600 46px ${DISP}`; x.fillText('ESTACIÓN ' + num + ' · L2', 340, 92);
  x.font = `700 112px ${DISP}`; x.fillText(nombre.toUpperCase(), 336, 206);
  x.fillStyle = 'rgba(255,255,255,.6)'; x.font = `400 30px ${TXT}`; x.fillText('Panel de puerta DP-220 · vinil', 340, 280);
  return tex(c);
}

/* ODS-L2-014 rev. 2 · legible al acercarse */
export function ods() {
  const W = 900, H = 1200, c = lienzo(W, H), x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#D42A2F'; x.fillRect(0, 0, W, 120);
  x.fillStyle = '#fff'; x.font = `700 52px ${DISP}`; x.fillText('ODS-L2-014', 40, 76);
  x.font = `500 30px ${DISP}`; x.textAlign = 'right'; x.fillText('Rev. 2 · 14-mar', W - 40, 58); x.fillText('Hoja 1 de 1', W - 40, 96); x.textAlign = 'left';
  x.fillStyle = '#1F2630'; x.font = `700 40px ${DISP}`; x.fillText('Hoja de operación estándar', 40, 182);
  x.font = `400 28px ${TXT}`; x.fillStyle = '#4A525E'; x.fillText('Línea L2 · Laminado de vinil · Panel DP-220', 40, 224);
  x.strokeStyle = '#1F2630'; x.lineWidth = 2; x.strokeRect(40, 250, W - 80, 760);
  const pasos = [
    ['1', 'Verificar sustrato sin polvo ni grasa'],
    ['2', 'Colocar panel en el fijador de la est. 30'],
    ['3', 'Revisar presión de la pistola (franja verde)'],
    ['4', 'Aplicar adhesivo con pistola, 1 capa uniforme'],
    ['5', 'Dejar reposar de 5 a 8 minutos'],
    ['6', 'Laminar el vinil con rodillo, arriba → abajo'],
    ['7', 'Recortar excedente y pasar a la banda']
  ];
  pasos.forEach(([n, t], i) => {
    const y = 250 + i * 108;
    if (i) { x.strokeStyle = '#c9ccd1'; x.beginPath(); x.moveTo(40, y); x.lineTo(W - 40, y); x.stroke(); }
    x.fillStyle = '#1F2630'; x.beginPath(); x.arc(96, y + 54, 30, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = `700 34px ${DISP}`; x.textAlign = 'center'; x.fillText(n, 96, y + 66); x.textAlign = 'left';
    x.fillStyle = '#1F2630'; x.font = (n === '5' ? '600 ' : '400 ') + `33px ${TXT}`; x.fillText(t, 150, y + 66);
  });
  x.fillStyle = '#4A525E'; x.font = `400 24px ${TXT}`;
  x.fillText('Elaboró: Ing. de proceso      Aprobó: Producción', 40, 1060);
  x.fillText('Adhesivo: ver ficha técnica (vigente a la fecha de rev.)', 40, 1100);
  x.fillStyle = '#9aa0a8'; x.fillText('Control de cambios: —', 40, 1140);
  // cinta adhesiva en las esquinas
  x.fillStyle = 'rgba(235,225,180,.75)'; x.save(); x.translate(60, 10); x.rotate(-.5); x.fillRect(-50, -14, 110, 30); x.restore(); x.save(); x.translate(W - 60, 10); x.rotate(.5); x.fillRect(-60, -14, 110, 30); x.restore();
  return tex(c);
}

/* Carátula de termómetro de pared (0–50 °C, 270°) */
export function caratula() {
  const S = 512, c = lienzo(S, S), x = c.getContext('2d'), cx = S / 2;
  const g = x.createRadialGradient(cx, cx * .8, 20, cx, cx, cx); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e9eaec');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cx, cx - 4, 0, 7); x.fill();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = v => a0 + (a1 - a0) * v / 50;
  // zonas
  const zona = (v0, v1, col) => { x.strokeStyle = col; x.lineWidth = 26; x.beginPath(); x.arc(cx, cx, cx - 70, ang(v0), ang(v1)); x.stroke(); };
  zona(0, 18, '#8cb7e0'); zona(18, 26, '#7cc49a'); zona(26, 32, '#f3c318'); zona(32, 50, '#e0563c');
  x.strokeStyle = '#1F2630';
  for (let v = 0; v <= 50; v++) {
    const a = ang(v), L = v % 10 === 0 ? 34 : v % 5 === 0 ? 24 : 12;
    x.lineWidth = v % 10 === 0 ? 5 : v % 5 === 0 ? 3 : 1.6;
    x.beginPath(); x.moveTo(cx + Math.cos(a) * (cx - 40), cx + Math.sin(a) * (cx - 40)); x.lineTo(cx + Math.cos(a) * (cx - 40 - L), cx + Math.sin(a) * (cx - 40 - L)); x.stroke();
    if (v % 10 === 0) { x.fillStyle = '#1F2630'; x.font = `700 46px ${DISP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(v), cx + Math.cos(a) * (cx - 122), cx + Math.sin(a) * (cx - 122)); }
  }
  x.fillStyle = '#1F2630'; x.font = `700 64px ${DISP}`; x.fillText('°C', cx, cx + 120);
  x.font = `500 26px ${DISP}`; x.fillStyle = '#59616D'; x.fillText('AMBIENTE · L2', cx, cx + 172);
  x.strokeStyle = '#1F2630'; x.lineWidth = 10; x.beginPath(); x.arc(cx, cx, cx - 8, 0, 7); x.stroke();
  return tex(c);
}

/* Etiqueta amarilla de mantenimiento OT 4471 */
export function etiquetaOT() {
  const c = lienzo(300, 520), x = c.getContext('2d');
  x.fillStyle = '#F3C318'; x.beginPath(); x.moveTo(40, 0); x.lineTo(260, 0); x.lineTo(300, 40); x.lineTo(300, 520); x.lineTo(0, 520); x.lineTo(0, 40); x.closePath(); x.fill();
  x.fillStyle = '#1F2630'; x.beginPath(); x.arc(150, 46, 18, 0, 7); x.fill(); x.fillStyle = '#F3C318'; x.beginPath(); x.arc(150, 46, 10, 0, 7); x.fill();
  x.fillStyle = '#1F2630'; x.textAlign = 'center';
  x.font = `700 34px ${DISP}`; x.fillText('MANTENIMIENTO', 150, 120);
  x.fillRect(24, 136, 252, 4);
  x.font = `700 96px ${DISP}`; x.fillText('OT', 150, 236); x.fillText('4471', 150, 330);
  x.fillStyle = '#D42A2F'; x.fillRect(20, 360, 260, 70); x.fillStyle = '#fff'; x.font = `700 44px ${DISP}`; x.fillText('PENDIENTE', 150, 412);
  x.fillStyle = '#1F2630'; x.font = `400 24px ${TXT}`; x.fillText('Extractor área adhesivo', 150, 466); x.fillText('Balero · caudal bajo', 150, 500);
  return tex(c);
}

export function etiqueta(lineas, { w = 512, h = 256, fondo = '#fff', tinta = '#1F2630', borde = null, tam = 56 } = {}) {
  const c = lienzo(w, h), x = c.getContext('2d');
  x.fillStyle = fondo; x.fillRect(0, 0, w, h);
  if (borde) { x.strokeStyle = borde; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); }
  x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle';
  lineas.forEach((l, i) => { x.font = `${i ? 500 : 700} ${i ? tam * .55 : tam}px ${DISP}`; x.fillText(l, w / 2, h / 2 + (i - (lineas.length - 1) / 2) * tam * 1.05); });
  return tex(c);
}

/* Ficha técnica (anterior) pegada en la bodega */
export function fichaAnterior() {
  const c = lienzo(600, 800), x = c.getContext('2d');
  x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, 600, 800);
  x.fillStyle = '#2F5C8F'; x.fillRect(0, 0, 600, 90);
  x.fillStyle = '#fff'; x.font = `700 38px ${DISP}`; x.fillText('FICHA TÉCNICA · ADH v1', 30, 58);
  x.fillStyle = '#1F2630'; x.font = `600 30px ${DISP}`; x.fillText('Tiempo abierto', 30, 150);
  x.font = `400 26px ${TXT}`; x.fillText('23 °C → 3–6 min', 30, 200); x.fillText('Reposo recomendado: 5–8 min', 30, 246);
  x.fillStyle = '#9aa0a8'; for (let i = 0; i < 12; i++) x.fillRect(30, 300 + i * 36, 380 + Math.random() * 140, 10);
  x.fillStyle = 'rgba(212,42,47,.0)';
  return tex(c);
}

/* Pantalla andon colgante */
export function andon() {
  const c = lienzo(1024, 512), x = c.getContext('2d');
  x.fillStyle = '#0d1116'; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = '#D42A2F'; x.fillRect(0, 0, 1024, 80);
  x.fillStyle = '#fff'; x.font = `700 48px ${DISP}`; x.fillText('L2 · LAMINADO DP-220', 30, 58);
  const f = (t, v, col, y) => { x.fillStyle = '#8a96a5'; x.font = `500 40px ${DISP}`; x.fillText(t, 40, y); x.fillStyle = col; x.font = `700 92px ${DISP}`; x.textAlign = 'right'; x.fillText(v, 990, y + 10); x.textAlign = 'left'; };
  f('META TURNO', '420', '#e6e9ee', 180); f('REAL', '388', '#F3C318', 300); f('OEE', '81%', '#4fd18b', 420);
  return tex(c);
}

/* Patrón de banda de hule (se desplaza con offset) */
export function banda() {
  const c = lienzo(128, 512), x = c.getContext('2d');
  x.fillStyle = '#26292e'; x.fillRect(0, 0, 128, 512);
  x.fillStyle = '#30343a'; for (let i = 0; i < 512; i += 32) x.fillRect(0, i, 128, 10);
  return tex(c, { rep: [1, 1] });
}

/* Textura del vinil: grano tipo piel */
export function vinil() {
  const N = 256, c = lienzo(N, N), x = c.getContext('2d'), id = x.createImageData(N, N), n = ruido(N, 64, 77), n2 = ruido(N, 128, 9);
  for (let i = 0; i < N * N; i++) { const v = 34 + (n[i] - .5) * 18 + (n2[i] - .5) * 12; id.data[i * 4] = v; id.data[i * 4 + 1] = v + 1; id.data[i * 4 + 2] = v + 4; id.data[i * 4 + 3] = 255; }
  x.putImageData(id, 0, 0);
  return tex(c, { rep: [3, 3] });
}

/* Halo radial suave (para lámparas, polvo y anillos) */
export function halo() {
  const c = lienzo(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return tex(c);
}

/* Rótulo pintado en el piso */
export function rotuloPiso(t) {
  const c = lienzo(512, 256), x = c.getContext('2d');
  x.fillStyle = '#F3C318'; x.font = `700 150px ${DISP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, 136);
  return tex(c);
}

/* Tablero vacío del reposo: pared lisa con la marca de donde podría ir un reloj */
export function bitacora() {
  const c = lienzo(400, 560), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 400, 560);
  x.fillStyle = '#1F2630'; x.font = `700 32px ${DISP}`; x.fillText('BITÁCORA TEMP. L2', 22, 50);
  x.font = `400 20px ${TXT}`;
  const filas = [['Lun', '22.0', '29.1', '24.2'], ['Mar', '22.3', '28.6', '23.8'], ['Mié', '21.8', '29.4', '24.1'], ['Jue', '22.4', '28.7', '24.0'], ['Vie', '22.1', '28.9', '23.9']];
  x.fillText('Día     1.º     2.º     3.º', 22, 100);
  filas.forEach((f, i) => { x.fillText(f.join('     '), 22, 140 + i * 40); });
  x.strokeStyle = '#c9ccd1'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(20, 112 + i * 40); x.lineTo(380, 112 + i * 40); x.stroke(); }
  return tex(c);
}
