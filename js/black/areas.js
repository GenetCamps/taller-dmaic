/* Caso Black: lo que rodea a la espumadora, en el orden en que lo contó el dueño (22 de diciembre de 2026):
   termoformado de liner, estación de liner, gasket de proveedor, estación de gasket, perfilado y doblado de lámina, línea de armado
   de puerta, espumadora, inspección del gasket y medición con brazo Faro; aparte, el laboratorio de metrología.
   Aquí solo hay formas y lugares. Qué se revisó en cada área y qué se dice de eso se lee de privado/black_lineas.json.
   El acomodo en el piso es del curso: el proyecto no trae plano. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat, pintado, plastico, conTextura, emisivo, lienzo, azar, vidrio } from '../kit/materiales.js';

const PI = Math.PI, F = 12.6;
/* Fila de materiales: del otro lado del pasillo. Se camina por fuera y se miran de frente, con la espumadora al fondo */
const fila = a => ({ z: F, ry: PI, zona: [a.x - (a.w || 2.45), F - 2.5, a.x + (a.w || 2.45), F + 1.9], pie: [a.x - .2, 15.3], gente: [a.x + (a.w ? a.w - .4 : 1.85), 14.9], ...a });
export const AREAS = [
  fila({ id: 'liner', num: 'TL', nombre: 'Termoformado de liner', corto: 'Termoformado', de: 'termoformado de liner', x: -16.5, w: 5.4, gente: [-11.7, 14.9], pie: [-14.6, 15.4], vista: [[1.4, 2.9, 8.0], [.2, 1.25, -.8]], persona: ['pe_liner', 'female-f', 'operador'] }),
  fila({ id: 'estliner', num: 'LI', nombre: 'Estación de liner', corto: 'Liner', de: 'la estación de liner', x: -8.7, w: 2.25, vista: [[.2, 1.75, 3.0], [0, .95, .2]] }),
  fila({ id: 'recibo', num: 'PG', nombre: 'Gasket de proveedor', corto: 'Proveedor', de: 'la llegada del gasket', x: -4.1, w: 2.2, gente: [-2.3, 14.9], vista: [[.1, 1.9, 3.4], [0, .95, .5]], persona: ['pe_recibo', 'female-b', 'visita'] }),
  fila({ id: 'gasket', num: 'GA', nombre: 'Estación de gasket', corto: 'Gasket', de: 'la estación de gasket', x: .5, w: 2.25, gente: [2.3, 14.9], vista: [[.5, 2.2, 4.0], [.15, .95, -.4]], persona: ['pe_gasket', 'female-c', 'operador'] }),
  fila({ id: 'lamina', num: 'LA', nombre: 'Perfilado y doblado de lámina', corto: 'Lámina', de: 'perfilado y doblado de lámina', x: 12.3, w: 9.4, gente: [6.3, 14.9], pie: [8.1, 15.4], vista: [[-6.4, 3.3, 7.0], [.4, .8, -1.2]], persona: ['pe_lamina', 'male-c', 'operador'] }),
  { id: 'armado', num: 'AP', nombre: 'Línea de armado de puerta', corto: 'Armado de puerta', de: 'la línea de armado de puerta', x: 3.1, z: -.8, zona: [-2.3, -2.7, 8.7, .25], pie: [4.4, .95], gente: [1.6, .55], vista: [[.6, 2.3, 4.0], [-.5, .85, 0]], persona: ['pe_armado', 'male-g', 'operador'] },
  { id: 'quimicos', num: 'QU', nombre: 'Químicos y temperaturas', corto: 'Químicos', de: 'el cuarto de químicos', x: 3.4, z: -7.2, ry: PI, zona: [.9, -9.5, 5.9, -5.5], pie: [3.2, -4.5], gente: [5.2, -4.9], vista: [[0, 1.7, 2.5], [-.1, 1.15, .5]], persona: ['pe_quimicos', 'male-f', 'mantenimiento'] },
  { id: 'curado', num: 'CU', nombre: 'Curado y reposo', corto: 'Curado', de: 'el área de curado', x: -12.2, z: -7, ry: PI, zona: [-14.7, -9.4, -9.7, -5.2], pie: [-12.4, -4.3], vista: [[-.3, 1.8, 3.1], [-.1, 1, .5]] },
  { id: 'inspeccion', num: 'IN', nombre: 'Inspección de puerta', corto: 'Inspección', de: 'la inspección de puerta', x: -12.2, z: -.3, zona: [-14.7, -2.3, -9.8, 1.6], pie: [-12.4, 1.75], vista: [[.5, 1.95, 2.5], [0, .95, 0]] },
  { id: 'lab', num: 'ML', nombre: 'Laboratorio de metrología', corto: 'Metrología', de: 'el laboratorio de metrología', x: 17, z: 3.5, zona: [12.6, .8, 21.4, 6.2], pie: [16.7, 4.7], gente: [15.1, 2.75], vista: [[-.9, 2.15, 2.5], [.55, .95, -1.1]], persona: ['pe_lab', 'female-d', 'calidad'] }
];

/* Acero pulido: las rayas corren a lo ancho o a lo alto. Es lo que se compara en el área de lámina. */
function pulido(vertical) {
  const c = lienzo(256, 512), g = c.getContext('2d'), r = azar(vertical ? 7 : 11);
  g.fillStyle = '#b7bdc3'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 900; i++) { const v = 150 + r() * 95 | 0; g.fillStyle = `rgba(${v},${v + 3},${v + 7},${.12 + r() * .3})`; if (vertical) g.fillRect(r() * 256, r() * 160 - 80, .6 + r() * 1.4, 600); else g.fillRect(r() * 80 - 60, r() * 512, 400, .6 + r() * 1.4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return conTextura(t, { roughness: .34, metalness: .55 });
}
const blanco = () => pintado('#f6f7f5', { metal: 0, rugosidad: .3 }), hule = () => plastico('#8d9297', { rugosidad: .7 });

/* Liner: charola blanca con su dique y los relieves de los anaqueles. Acostado, con la panza hacia abajo */
function liner(padre, x, y, z, { ry = 0, gasket = false, color = null } = {}) {
  const g = P.grupo('liner', padre); g.position.set(x, y, z); g.rotation.y = ry; const m = color ? pintado(color, { metal: 0, rugosidad: .3 }) : blanco();
  P.caja(1.5, .02, .46, m, 0, 0, 0, g);
  for (const s of [-1, 1]) { P.caja(1.5, .05, .035, m, 0, .03, s * .2, g); P.caja(.035, .05, .4, m, s * .72, .03, 0, g); }
  for (const k of [-.42, 0, .42]) P.caja(.04, .03, .32, m, k, .02, 0, g);
  if (gasket) aro(g, 1.47, .44, .02, 0, .065, 0);
  return g;
}
/* Gasket: un aro de hule del tamaño de la puerta. De pie si va colgado. bn: el de blanco con negro */
function aro(padre, w, h, r, x, y, z, dePie = false, bn = false) {
  const g = P.grupo('gasket', padre); g.position.set(x, y, z);
  const uno = (w, h, r, H) => { const a = w / 2, b = h / 2;
    if (dePie) { P.caja(r * 2, h, r * 2, H, -a, 0, 0, g); P.caja(r * 2, h, r * 2, H, a, 0, 0, g); P.caja(w, r * 2, r * 2, H, 0, b, 0, g); P.caja(w, r * 2, r * 2, H, 0, -b, 0, g); }
    else { P.caja(w, r * 2, r * 2, H, 0, 0, -b, g); P.caja(w, r * 2, r * 2, H, 0, 0, b, g); P.caja(r * 2, r * 2, h, H, -a, 0, 0, g); P.caja(r * 2, r * 2, h, H, a, 0, 0, g); } };
  if (bn) { uno(w, h, r, plastico('#23262a', { rugosidad: .7 })); uno(w - r * 4, h - r * 4, r, blanco()); } else uno(w, h, r, hule());
  return g;
}
/* Carrito de gaskets: van colgados uno tras otro para que no se marquen */
function carroGasket(padre, x, z, ry = 0, { n = 9, bn = false } = {}) {
  const g = P.grupo('carroGasket', padre); g.position.set(x, 0, z); g.rotation.y = ry; P.contacto(1.1, 1.3, 0, 0, g, .4);
  P.caja(.8, .05, .96, mat.azul, 0, .17, 0, g); for (const a of [-.34, .34]) for (const b of [-.42, .42]) P.cil(.06, .06, .035, mat.negro, a, .06, b, g, 14).rotation.z = PI / 2;
  for (const b of [-.46, .46]) { P.caja(.045, 1.72, .045, mat.azul, 0, 1.04, b, g); P.caja(.66, .04, .04, mat.azul, 0, 1.88, b, g); } for (const a of [-.24, .24]) P.cil(.014, .014, .96, mat.cromo, a, 1.86, 0, g, 8).rotation.x = PI / 2; P.caja(.045, .045, .3, mat.negro, 0, 1.1, -.62, g);
  for (let i = 0; i < n; i++) aro(g, .58, 1.5, .013, 0, 1.09, -.38 + i * .76 / (n - 1), true, bn); return g;
}
/* Relieve del liner ya formado, en pareja: la chica (FC) y la grande (RC). u a lo largo de la hoja, v a lo ancho, de -1 a 1 */
const PAREJA = [[-.93, -.3], [-.2, .93]];
function relieve(u, v) {
  for (const [a, b] of PAREJA) if (u > a && u < b) { const p = (u - a) / (b - a) * 2 - 1, d = Math.min((1 - Math.abs(p)) * (b - a) * .525, (1 - Math.abs(v)) * .575 - .03);
    if (d < .035) return 0; if (d < .06) return .17 * (d - .035) / .025; if (d < .1) return .17; if (d < .125) return .17 - .1 * (d - .1) / .025; return .07 + .04 * (1 - p * p) * (1 - v * v) + ([-.45, 0, .45].some(k => Math.abs(v - k) < .035) ? .035 : 0); }
  return 0;
}
const hojaG = (nx = 84, nz = 52) => { const q = new THREE.PlaneGeometry(2.1, 1.15, nx, nz).rotateX(-PI / 2), p = q.attributes.position; q.userData.uv = Array.from({ length: p.count }, (_, i) => [p.getX(i) / 1.05, p.getZ(i) / .575]); return q; };
const dobla = (q, f) => { const p = q.attributes.position; q.userData.uv.forEach(([u, v], i) => p.setY(i, f(u, v))); p.needsUpdate = true; q.computeVertexNormals(); };
const mesa = (padre, x, z, o = {}) => { const m = P.mesa({ ancho: 1.8, fondo: .8, alto: .86, ...o }); m.position.set(x, 0, z); padre.add(m); return m; };
const pon = (o, padre, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; padre.add(o); return o; };

/* ───────────── instrumentos de medición ───────────── */
function calibrador(g, x, y, z, ry = 0, k = 1) { const c = P.grupo('vernier', g); c.position.set(x, y, z); c.rotation.y = ry; c.scale.setScalar(k); P.caja(.34, .012, .026, mat.inox, .04, 0, 0, c); P.caja(.014, .012, .09, mat.inox, -.12, 0, .035, c); P.caja(.014, .012, .09, mat.inox, -.04, 0, .035, c); P.caja(.012, .012, .04, mat.inox, -.12, 0, -.03, c); P.caja(.012, .012, .04, mat.inox, -.04, 0, -.03, c); P.caja(.08, .02, .05, mat.negro, .0, .004, 0, c); P.caja(.045, .004, .022, plastico('#b9c7b4'), .0, .016, 0, c); return c; }
function flexometro(g, x, y, z) { P.caja(.09, .08, .04, mat.amarillo, x, y + .04, z, g); P.caja(.62, .004, .022, mat.amarillo, x - .34, y + .006, z, g); }
function goniometro(g, x, y, z) { const c = P.grupo('goniometro', g); c.position.set(x, y, z); P.cil(.09, .09, .012, mat.inox, 0, .1, 0, c, 28).rotation.x = PI / 2; P.cil(.03, .03, .02, mat.negro, 0, .1, 0, c, 18).rotation.x = PI / 2; P.caja(.26, .016, .012, mat.inox, .06, .012, 0, c); const r = P.caja(.016, .3, .012, mat.inox, -.03, .16, .008, c); r.rotation.z = -.16; }
function espesores(g, x, y, z) { P.caja(.12, .22, .05, plastico('#2b3138'), x, y + .12, z - .1, g).rotation.x = -.25; P.caja(.085, .07, .006, plastico('#b9c7b4'), x, y + .17, z - .08, g).rotation.x = -.25; P.caja(.3, .012, .2, mat.inox, x + .02, y + .006, z + .1, g); P.cil(.02, .02, .05, mat.negro, x + .05, y + .04, z + .1, g, 16); P.tubo([[x + .05, y + .06, z + .1], [x + .13, y + .16, z + .05], [x + .1, y + .1, z - .08], [x + .02, y + .03, z - .1]], .006, mat.negro, g, { tramos: 18, lados: 5 }); }
function durometro(g, x, y, z) { P.caja(.24, .03, .22, mat.aceroOsc, x, y + .015, z, g); P.cil(.018, .018, .42, mat.cromo, x, y + .22, z - .07, g, 12); P.caja(.05, .05, .14, mat.aceroOsc, x, y + .34, z - .02, g); P.cil(.055, .055, .03, blanco(), x, y + .31, z + .05, g, 26).rotation.x = PI / 2; P.cil(.012, .006, .09, mat.inox, x, y + .21, z + .05, g, 10); P.caja(.12, .03, .05, hule(), x, y + .045, z + .05, g); }
function alturas(g, x, y, z) { P.caja(.14, .06, .2, mat.aceroOsc, x, y + .03, z, g); P.caja(.03, .56, .02, mat.inox, x, y + .33, z - .04, g); P.caja(.08, .1, .05, mat.negro, x, y + .26, z - .02, g); P.caja(.05, .03, .006, plastico('#b9c7b4'), x, y + .27, z + .008, g); P.caja(.02, .014, .12, mat.inox, x, y + .22, z + .07, g); }
function patrones(g, x, y, z) { P.caja(.4, .035, .2, pintado('#6b4a2c', { metal: 0, rugosidad: .6 }), x, y + .018, z, g); for (let i = 0; i < 9; i++) P.caja(.025, .04 + (i % 4) * .008, .09, mat.cromo, x - .16 + i * .04, y + .05, z, g); }
/* Brazo articulado con palpador: seis ejes en tres tramos. Se mueve solo de un punto a otro */
export function brazo(g, din, x, y, z, k = 1) {
  const b = din('brazo'); b.position.set(x, y, z); b.scale.setScalar(k); const mB = pintado('#eceff1', { metal: .1, rugosidad: .4 }), mN = mat.negro, mA = pintado('#2f5c8f');
  P.cil(.09, .11, .06, mat.aceroOsc, 0, .03, 0, b, 22); P.cil(.055, .06, .2, mB, 0, .16, 0, b, 20); const tramo = (p, l, r) => { const t = P.grupo('t', p, { din: true }); P.cil(r * 1.75, r * 1.75, r * 3.4, mN, 0, 0, 0, t, 18).rotation.x = PI / 2; P.cil(r, r, l, mB, 0, l / 2, 0, t, 16); P.cil(r * 1.12, r * 1.12, .04, mA, 0, l * .82, 0, t, 16); return t; };
  const a = tramo(b, .56, .036); a.position.y = .3; const c = tramo(a, .5, .029); c.position.y = .56; const d = tramo(c, .16, .024); d.position.y = .5; P.cil(.03, .024, .1, mN, 0, .19, .03, d, 12); P.cil(.006, .006, .1, mat.inox, 0, .26, 0, d, 8); P.esfera(.011, pintado('#d8343a'), 0, .315, 0, d, 12);
  const o = { g: b, a, c, d, pose: [.5, -1.95, -.95], giro: 0, vivo: true }; let t = x * 3;
  b.userData.actualizar = dt => { t += dt; const f = Math.min(1, dt * 5), k = o.vivo ? Math.floor(t / 2.2) : 0, s = o.vivo ? Math.sin(k * 2.4) : 0; a.rotation.z += (o.pose[0] + s * .09 - a.rotation.z) * f; c.rotation.z += (o.pose[1] - s * .12 - c.rotation.z) * f; d.rotation.z += (o.pose[2] - d.rotation.z) * f; b.rotation.y += ((o.vivo ? Math.cos(k * 1.7) * .3 : 0) + o.giro - b.rotation.y) * f; };
  a.rotation.z = o.pose[0]; c.rotation.z = o.pose[1]; d.rotation.z = o.pose[2]; return o;
}
/* Máquina de coordenadas: mesa de granito, puente que corre a lo largo y palpador que baja a tocar la pieza */
function cmm(g, din, x, z) {
  const gr = pintado('#23272c', { rugosidad: .22, metal: .1 }), mB = pintado('#eceff1', { metal: .1, rugosidad: .4 }), mA = pintado('#2f5c8f'); for (const [a, b] of [[-1, -.55], [1, -.55], [-1, .55], [1, .55]]) P.caja(.24, .55, .24, mat.aceroOsc, x + a, .275, z + b, g);
  P.caja(2.7, .28, 1.6, gr, x, .69, z, g); P.caja(2.7, .1, .1, mat.aluminio, x, .88, z - .72, g); liner(g, x - .05, .86, z + .1); for (const s of [-.6, .6]) P.caja(.08, .05, .5, mat.aluminio, x + s, .84, z + .1, g);
  const pu = din('puente'); for (const s of [-1, 1]) P.caja(.26, .95, .14, mB, 0, .47, s * .74, pu); P.caja(.3, .26, 1.68, mB, 0, 1.05, 0, pu); P.caja(.31, .05, 1.3, mA, 0, 1.05, 0, pu);
  const ca = P.grupo('carro', pu, { din: true }); P.caja(.36, .34, .26, mB, 0, 1.08, 0, ca); const pl = P.grupo('palpador', ca, { din: true }); P.caja(.09, .95, .09, mat.aluminio, 0, 1.25, 0, pl); P.cil(.035, .035, .08, mat.negro, 0, .74, 0, pl, 14); P.cil(.005, .005, .1, mat.inox, 0, .65, 0, pl, 8); P.esfera(.01, pintado('#d8343a'), 0, .6, 0, pl, 12); pu.position.set(x, .83, z);
  const pts = [[-.6, -.1], [-.2, -.1], [.25, -.1], [.6, -.1], [.6, .32], [.2, .32], [-.3, .32]]; let t = 0; pu.userData.actualizar = dt => { t += dt; const n = pts.length, k = Math.floor(t / 2.4) % n, q = (t % 2.4) / 2.4, m = Math.min(1, q / .45), s = m * m * (3 - 2 * m), A = pts[k], B = pts[(k + 1) % n]; pu.position.x = x + A[0] + (B[0] - A[0]) * s; ca.position.z = A[1] + (B[1] - A[1]) * s; pl.position.y = -.5 * Math.sin(PI * Math.max(0, Math.min(1, (q - .48) / .5))) + .02; };
  P.caja(.7, .74, .5, mat.aceroOsc, x - 1.95, .37, z - .5, g); const mo = P.monitor({ ancho: .56, alto: .36, brillo: 1.1, pintar: nube }); mo.position.set(x - 1.95, 1.0, z - .5); g.add(mo);
}
/* Escáner: la cámara doble en su trípode sigue los blancos y la cabeza de mano pinta la línea de luz sobre la pieza */
function escaner(g, din, x, z) {
  P.caja(1.7, .05, .8, mat.aceroOsc, x, .62, z, g); for (const [a, b] of [[-.75, -.32], [.75, -.32], [-.75, .32], [.75, .32]]) P.caja(.05, .6, .05, mat.aceroOsc, x + a, .3, z + b, g); P.caja(1.6, .03, .44, pintado('#a9b1b8', { metal: .5 }), x, .665, z, g); for (const s of [-1, 1]) P.caja(1.6, .16, .05, pintado('#8f979f', { metal: .5 }), x, .75, z + s * .22, g);
  for (let i = 0; i < 9; i++) P.cil(.013, .013, .004, i % 2 ? mat.negro : blanco(), x - .72 + i * .18, .834, z + (i % 3 - 1) * .22, g, 12, { sombra: false });
  const tx = x - 1.55, tz = z - .3; for (let i = 0; i < 3; i++) { const a = i * 2.09, p = P.cil(.018, .018, 1.35, mat.negro, tx + Math.cos(a) * .22, .65, tz + Math.sin(a) * .22, g, 8); p.rotation.set(-Math.sin(a) * .33, 0, Math.cos(a) * .33, 'XYZ'); } P.cil(.025, .025, .3, mat.negro, tx, 1.4, tz, g, 10);
  const cam = P.grupo('camaras', g); cam.position.set(tx, 1.58, tz); cam.rotation.y = 1.2; P.caja(.8, .09, .1, pintado('#eceff1', { metal: .1 }), 0, 0, 0, cam); for (const s of [-1, 1]) { P.cil(.045, .045, .05, mat.negro, s * .33, 0, .06, cam, 18).rotation.x = PI / 2; P.cil(.03, .03, .01, emisivo('#d8343a', 1.2), s * .33, 0, .09, cam, 16, { sombra: false }).rotation.x = PI / 2; }
  const m = din('mano'); P.esfera(.09, mat.negro, 0, 0, 0, m, 14); for (const s of [-1, 1]) P.caja(.16, .05, .05, mat.negro, s * .1, 0, 0, m); for (let i = 0; i < 7; i++) { const a = i * .9; P.esfera(.014, blanco(), Math.cos(a) * .1, Math.sin(a) * .09, .03, m, 8); }
  const l = P.caja(.012, .004, .46, new THREE.MeshBasicMaterial({ color: '#ff3b3b' }), 0, -.42, 0, m, { sombra: false }); l.userData.din = true; let t = 0; m.userData.actualizar = dt => { t += dt * .5; m.position.set(x + Math.sin(t) * .7, 1.26, z); };
}
/* Lo que se ve en las pantallas: la nube de puntos de una puerta. Sin cifras */
function nube(x, w, hh) { x.fillStyle = '#14191F'; x.fillRect(0, 0, w, hh); const r = azar(5); for (let i = 0; i < 1500; i++) { const u = r(), v = r(), b = Math.sin(u * 7) * Math.cos(v * 4); x.fillStyle = b > .4 ? '#d8343a' : b < -.4 ? '#4d86c4' : '#4fbf83'; x.fillRect(w * (.12 + u * .76), hh * (.22 + v * .5 + u * .08), w * .006, w * .006); } }

const ARMA = {
  liner(g, din) {
    /* termoformadora en línea: carga de la hoja, horno, formado y salida. La hoja se calienta, se infla como burbuja,
       cae sobre el molde, se enfría y sale en pareja: la chica (FC) y la grande (RC) */
    const mC = pintado('#4b5560'), mT = pintado('#c9ced3'), mA = mat.azulMaquina, Z = 1.0, Y = 1.24, cH = 2.0, cF = -.75;
    P.caja(10.2, .26, 1.9, mC, 0, .13, Z, g); for (const s of [-1, 1]) { P.caja(10.0, .14, .12, mA, 0, 1.12, Z + s * .72, g); P.caja(10.0, .03, .05, mat.cromo, 0, 1.205, Z + s * .7, g); }
    for (const x of [4.95, 3.2, -2.35, -4.95]) for (const s of [-1, 1]) P.caja(.14, .9, .14, mA, x, .66, Z + s * .72, g);
    // carga: las hojas apiladas y el marco de ventosas que las sube
    for (let i = 0; i < 16; i++) P.caja(2.0, .014, 1.12, blanco(), 4.0, .38 + i * .022, Z, g); for (const x of [3.2, 4.8]) for (const s of [-1, 1]) P.caja(.1, 1.3, .1, mA, x, 1.85, Z + s * .72, g); P.caja(1.7, .12, .12, mA, 4.0, 2.46, Z - .72, g); P.caja(1.7, .12, .12, mA, 4.0, 2.46, Z + .72, g); P.caja(.14, .14, 1.5, mA, 4.0, 2.46, Z, g);
    const vent = din('ventosas'); P.cil(.04, .04, .8, mat.cromo, 0, .42, 0, vent, 12); P.caja(1.5, .05, .8, mat.aluminio, 0, .06, 0, vent); for (const a of [-.65, 0, .65]) for (const b of [-.32, .32]) P.cil(.03, .055, .08, mat.negro, a, 0, b, vent, 14);
    // horno: banco de resistencias arriba y abajo
    const calor = new THREE.MeshStandardMaterial({ color: '#3a1a0a', emissive: '#ff6a1a', emissiveIntensity: 1.2 });
    for (const x of [.86, 3.12]) for (const s of [-1, 1]) P.caja(.16, 2.5, .16, mA, x, 1.5, Z + s * .84, g); P.caja(2.4, .5, 1.86, mT, cH, 2.28, Z, g); P.caja(2.1, .16, 1.5, mC, cH, 2.6, Z, g); P.caja(2.2, .34, 1.5, mT, cH, .62, Z, g);
    for (let i = 0; i < 9; i++) for (const y of [2.01, .81]) P.caja(.14, .035, 1.3, calor, cH - .92 + i * .23, y, Z, g, { sombra: false }); P.cil(.2, .2, 2.2, mT, cH, 3.7, Z + .3, g, 20);
    // formado: cuatro columnas, puente con cilindros y el molde que sube desde abajo
    for (const x of [-2.05, .55]) for (const s of [-1, 1]) { P.caja(.22, 3.3, .22, mA, x, 1.75, Z + s * .84, g); P.caja(.3, .08, .3, mat.amarillo, x, .3, Z + s * .84, g); } P.caja(2.9, .4, 1.95, mA, cF, 3.3, Z, g); for (const x of [-.7, .7]) P.cil(.11, .11, .7, mat.cromo, cF + x, 3.8, Z, g, 18); P.caja(2.2, .16, 1.25, mT, cF, 2.98, Z, g); P.caja(2.2, .3, 1.3, mC, cF, .42, Z, g);
    const molde = din('molde'), gm = hojaG(); dobla(gm, relieve); const mm = new THREE.Mesh(gm, pintado('#aeb6be', { metal: .75, rugosidad: .35 })); mm.castShadow = mm.receiveShadow = true; mm.position.y = -.012; molde.add(mm); P.caja(2.14, .14, 1.19, mat.aluminio, 0, -.085, 0, molde); for (const x of [-.7, .7]) P.cil(.07, .07, .7, mat.cromo, x, -.5, 0, molde, 16);
    // ventiladores que enfrían la hoja ya formada
    const asp = []; for (let i = 0; i < 4; i++) { const v = P.grupo('vent', g); v.position.set(cF - .96 + i * .64, 2.3, Z + 1.0); v.rotation.x = -.6; P.caja(.52, .52, .1, mT, 0, 0, 0, v); P.cil(.23, .23, .12, mat.negro, 0, 0, -.02, v, 24).rotation.x = PI / 2; const a = P.grupo('aspas', v, { din: true }); a.position.z = -.09; for (let k = 0; k < 4; k++) { const b = P.caja(.2, .07, .012, mat.aluminio, .11, 0, 0, P.grupo('p', a, { din: true }), { sombra: false }); b.rotation.x = .5; b.parent.rotation.z = k * PI / 2; } asp.push(a); }
    // salida de rodillos
    for (let i = 0; i < 12; i++) P.cil(.045, .045, 1.3, mat.cromo, -2.5 - i * .215, 1.17, Z, g, 12).rotation.x = PI / 2;
    const ho = din('hoja'), gh = hojaG(), mh = new THREE.MeshStandardMaterial({ color: '#f6f7f5', roughness: .3, emissive: '#ff7a3a', emissiveIntensity: 0, side: THREE.DoubleSide }), h3 = new THREE.Mesh(gh, mh); h3.castShadow = h3.receiveShadow = true; ho.add(h3); let t = 9, ult = '';
    const tr = (a, b) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
    g.userData.actualizar = dt => { t = (t + dt) % 19; const cal = tr(2, 5.5) * (1 - tr(9.6, 12.5)), bur = tr(7.2, 8.8) * (1 - tr(9, 9.7)), rel = tr(9, 9.7), x = 4.0 - (4.0 - cH) * tr(1, 2.2) - (cH - cF) * tr(5.6, 6.9) - (cF + 4.0) * tr(13.2, 15);
      ho.visible = t < 18; ho.position.set(x, .75 + (Y - .75) * tr(.1, .9), Z); vent.position.set(4.0, .82 + (Y - .75) * tr(.1, .9) + .5 * tr(1, 1.5) - .57 * tr(17.6, 18.8), Z); if (t > 18.8 || t < .1) vent.position.y = .82; mh.emissiveIntensity = cal * .55; calor.emissiveIntensity = .5 + 1.5 * tr(1.8, 2.6) * (1 - tr(5.4, 6.2)); molde.position.set(cF, .86 + (Y - .86) * tr(8.8, 9.3) * (1 - tr(12.4, 13)), Z); for (const a of asp) a.rotation.z += dt * (3 + 22 * tr(9.6, 10.2) * (1 - tr(12.6, 13.2)));
      const pan = cal * (1 - bur) * (1 - rel), k = [pan, bur, rel].map(q => q.toFixed(2)).join(); if (k !== ult) { ult = k; dobla(gh, (u, v) => { const c = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v); return relieve(u, v) * rel + (.78 * bur * c ** .5 - .07 * pan * c) * (1 - rel); }); } };
    // tres tamaños en espera: cada pareja junta, la chica y la grande
    [.78, .9, 1].forEach((k, j) => { const x = 3.9 - j * 1.75; P.caja(1.5, .14, 1.0, pintado('#a8743f', { metal: 0, rugosidad: .8 }), x, .08, -.75, g); for (let i = 0; i < 5 + j; i++) for (const [dx, w] of [[.42, .62], [-.3, 1]]) { const l = liner(g, x + dx * k, .2 + i * .075, -.75, { ry: PI / 2 }); l.scale.set(.6 * k, 1, 1.25 * k * w); }
      for (const [dx, n] of [[.42, 'FC'], [-.3, 'RC']]) P.etiqueta([n], { ancho: .2, padre: g, x: x + dx * k, y: .3, z: -.75 - .47 * k, ry: PI }); });
    // se inspecciona aquí mismo: mesa con luz, la pareja y sus instrumentos
    mesa(g, -3.0, -.85, { ancho: 2.5, fondo: .95 }); for (const [x, w] of [[-2.35, .62], [-3.1, 1]]) { const l = liner(g, x, .9, -.8, { ry: PI / 2 }); l.scale.set(.56, 1, 1.25 * w); } calibrador(g, -2.72, .97, -1.12, PI / 2); espesores(g, -3.85, .87, -.95); P.caja(.035, .008, .8, mat.amarillo, -3.52, .885, -.85, g);
    for (const x of [-4.2, -1.8]) P.caja(.05, 2.1, .05, mat.aceroOsc, x, 1.05, -.42, g); P.caja(2.45, .05, .05, mat.aceroOsc, -3.0, 2.1, -.42, g); P.caja(2.2, .05, .14, emisivo('#ffffff', 1.6), -3.0, 2.05, -.55, g, { sombra: false });
    pon(P.tablero({ giro: 0 }), g, .35, -.3, PI);
  },
  estliner(g, din) {
    // recorte: puente que corre sobre la mesa y suelta la orilla del liner
    P.caja(2.2, .78, 1.0, pintado('#4b5560'), -.9, .39, 1.1, g); P.caja(2.3, .04, 1.1, mat.aluminio, -.9, .8, 1.1, g); liner(g, -.9, .84, 1.1);
    const pu = din('puente'); for (const s of [-1, 1]) P.caja(.1, .62, .1, mat.aceroAzul, 0, .31, s * .56, pu); P.caja(.16, .16, 1.24, mat.aceroAzul, 0, .66, 0, pu);
    const ca = P.grupo('cabezal', pu, { din: true }); P.caja(.16, .3, .16, pintado('#d8a01f'), 0, .5, 0, ca); P.cil(.02, .008, .16, mat.inox, 0, .29, 0, ca, 10); let t = 0;
    g.userData.actualizar = dt => { t += dt * .35; pu.position.set(-.9 + Math.sin(t) * .82, .82, 1.1); ca.position.z = Math.max(-.3, Math.min(.3, Math.cos(t * 1.9) * .6)); };
    // el liner en la mesa, con el calibrador puesto en la ceja y una regla a lo largo
    mesa(g, -.6, -.75, { ancho: 1.9 }); liner(g, -.6, .89, -.75); calibrador(g, .02, .985, -1.02, PI / 2); P.caja(1.6, .008, .035, mat.amarillo, -.6, .88, -1.08, g);
    // carro con liners de canto
    for (const x of [1.0, 2.1]) for (const z of [.3, 1.8]) P.caja(.05, 1.5, .05, mat.azul, x, .8, z, g); for (const y of [.25, 1.5]) for (const x of [1.0, 2.1]) P.caja(.05, .05, 1.55, mat.azul, x, y, 1.05, g); P.caja(1.15, .04, 1.55, mat.azul, 1.55, .24, 1.05, g);
    for (let i = 0; i < 7; i++) { const l = P.grupo('canto', g); l.position.set(1.12 + i * .145, .52, 1.05); l.rotation.set(PI / 2, 0, PI / 2); liner(l, 0, 0, 0, { color: i === 5 ? '#c9ccd0' : null }); }
  },
  recibo(g) {
    for (const [x, z, s] of [[-1.5, 1.5, 3], [0, 1.6, 5], [1.5, 1.5, 8]]) pon(P.tarima({ cajas: 6, semilla: s }), g, x, z);
    // los gaskets se cuelgan en carritos: el gris y el blanco con negro
    carroGasket(g, -1.45, -.1, .15); carroGasket(g, -.35, -.25, -.1, { bn: true });
    mesa(g, .7, -.9, { ancho: 1.5 });
    for (let i = 0; i < 3; i++) { const t = P.grupo('muestra', g); t.position.set(.25 + i * .42, .9, -.9); P.caja(.3, .03 + i * .008, .05, hule(), 0, .02, 0, t); }
    P.cil(.035, .035, .09, mat.aceroOsc, 1.3, .95, -1.05, g, 16); P.cil(.05, .05, .03, blanco(), 1.3, 1.01, -1.05, g, 20);
  },
  gasket(g) {
    mesa(g, -.7, -.7, { ancho: 1.9 }); liner(g, -.7, .89, -.7, { gasket: true });
    // horno de precalentado, con la puerta de vidrio y gaskets adentro
    P.caja(1.1, 1.9, .9, mat.inox, .95, .98, 1.4, g); P.caja(.82, 1.2, .02, emisivo('#d8742c', .55), .95, 1.05, .94, g); P.caja(.05, .5, .05, mat.aceroOsc, 1.42, 1.1, .91, g);
    for (let i = 0; i < 3; i++) P.caja(.7, .03, .03, hule(), .95, .72 + i * .32, .92, g);
    pon(P.caratula({ r: .1, min: 0, max: 100, paso: 20, titulo: 'Horno', valor: 0 }), g, .95, .93, PI, 1.8);
    carroGasket(g, -.55, 1.45, .1); carroGasket(g, -1.65, 1.4, -.08, { bn: true });
  },
  lamina(g, din) {
    /* perfiladora larga: el rollo se desenrolla, se endereza, se punzona y pasa por los rodillos que le van cerrando los cantos;
       al final se corta y se dobla. La lámina corre hacia +x */
    const H = pulido(false), Ve = pulido(true), mV = pintado('#3f6f5a', { rugosidad: .5, metal: .3 }), mO = mat.aceroOsc, Z = 1.0, Y = .98;
    const rollo = (x, z, r) => { P.cil(r, r, .92, pintado('#c3c9cf', { metal: .8, rugosidad: .3 }), x, r + .5, z, g, 40).rotation.x = PI / 2; for (const s of [-1, 1]) { P.cil(r + .02, r + .02, .012, mat.inox, x, r + .5, z + s * .47, g, 40).rotation.x = PI / 2; P.cil(.24, .24, .02, mat.negro, x, r + .5, z + s * .485, g, 24).rotation.x = PI / 2; } };
    rollo(-8.45, Z, .66); for (const s of [-1, 1]) for (const a of [-1, 1]) { const b = P.caja(.14, 1.3, .12, mV, -8.45 + a * .32, .6, Z + s * .62, g); b.rotation.z = a * .42; } P.cil(.1, .1, 1.5, mat.cromo, -8.45, 1.16, Z, g, 16).rotation.x = PI / 2; P.caja(1.5, .1, 1.6, mO, -8.45, .05, Z, g); rollo(-8.3, -.9, .5); P.caja(1.0, .5, .9, pintado('#a8743f', { metal: 0, rugosidad: .8 }), -8.3, .25, -.9, g);
    const baja = P.caja(1.55, .012, .9, H, -7.55, 1.4, Z, g); baja.rotation.z = -Math.atan2(.84, 1.3); P.caja(3.0, .01, .9, H, -5.55, Y, Z, g);
    // enderezadora y prensa de punzonado
    P.caja(.95, .8, 1.3, mV, -6.6, .4, Z, g); for (const s of [-1, 1]) P.caja(.95, .55, .1, mV, -6.6, 1.05, Z + s * .6, g); for (let i = 0; i < 4; i++) for (const y of [.9, 1.065]) P.cil(.07, .07, 1.1, mat.cromo, -6.93 + i * .22 + (y > 1 ? .1 : 0), y, Z, g, 14).rotation.x = PI / 2;
    P.caja(1.2, .85, 1.5, mV, -5.2, .43, Z, g); for (const s of [-1, 1]) P.caja(1.1, 1.7, .2, mV, -5.2, 1.7, Z + s * .72, g); P.caja(1.2, .6, 1.64, mV, -5.2, 2.6, Z, g); const ar = din('ariete'); P.caja(.8, .34, 1.1, mat.inox, 0, .17, 0, ar); P.caja(.7, .5, .3, mO, 0, .55, 0, ar);
    // perfilado: veinte pares de rodillos sobre una sola bancada
    const x0 = -4.1, x1 = 4.0, NE = 20, dx = (x1 - x0) / (NE - 1), M = (x, y, z, rx = 0) => new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z), par = f => Array.from({ length: NE }, (_, i) => f(x0 + i * dx, i)).flat();
    P.caja(x1 - x0 + .7, .62, 1.6, mV, 0, .33, Z, g); P.caja(x1 - x0 + .74, .06, 1.66, mat.amarillo, 0, .67, Z, g); const op = { sombra: true, padre: g };
    P.instancias(new THREE.BoxGeometry(.2, .74, .16), mV, par(x => [M(x, 1.05, Z - .66), M(x, 1.05, Z + .66)]), op); P.instancias(new THREE.CylinderGeometry(.03, .03, 1.5, 10), mat.cromo, par(x => [M(x, .84, Z, PI / 2), M(x, 1.2, Z, PI / 2)]), op);
    P.instancias(new THREE.CylinderGeometry(.115, .115, .1, 18), mat.inox, par(x => [-.4, .4].flatMap(z => [M(x, .855, Z + z, PI / 2), M(x, 1.105, Z + z * .82, PI / 2)])), op); P.instancias(new THREE.CylinderGeometry(.045, .045, .2, 10), mat.cromo, par(x => [M(x, 1.5, Z - .66), M(x, 1.5, Z + .66)]), op);
    P.instancias(new THREE.BoxGeometry(.3, .4, .26), mat.azulMaquina, par((x, i) => i % 2 || Math.abs(x - 1.5) < .5 ? [] : [M(x, .92, Z + .9)]), op);
    // la lámina con sus cantos cerrándose poco a poco
    { const n = 60, ps = [], ix = []; for (let i = 0; i <= n; i++) { const q = i / n, a = Math.min(1, q / .62) * PI / 2, b = Math.max(0, (q - .5) / .5) * PI / 2, lad = s => { const z1 = .4 + .09 * Math.cos(a), y1 = .09 * Math.sin(a); return [[s * (z1 + .05 * Math.cos(a + b)), y1 + .05 * Math.sin(a + b)], [s * z1, y1], [s * .4, 0]]; }; for (const [z, y] of [...lad(-1), ...lad(1).reverse()]) ps.push(x0 - .1 + q * (x1 - x0 + .5), Y + y, Z + z); if (i) for (let k = 0; k < 5; k++) { const A = (i - 1) * 6 + k, B = i * 6 + k; ix.push(A, A + 1, B, B, A + 1, B + 1); } }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); q.setIndex(ix); q.computeVertexNormals(); const l = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#cfd5da', metalness: .75, roughness: .32, side: THREE.DoubleSide })); l.castShadow = l.receiveShadow = true; l.userData.din = true; g.add(l); }
    // corte
    P.caja(.6, .8, 1.5, mV, 4.85, .4, Z, g); for (const s of [-1, 1]) P.caja(.5, 1.3, .16, mV, 4.85, 1.4, Z + s * .7, g); P.caja(.55, .4, 1.56, mV, 4.85, 2.1, Z, g); const cu = din('cuchilla'); P.caja(.06, .4, 1.1, mat.inox, 0, .2, 0, cu); P.caja(.3, .3, .5, mO, 0, .5, 0, cu);
    // dobladora: cama, yunque y el punzón que baja
    P.caja(2.0, .78, .5, mat.azulMaquina, 6.6, .39, Z, g); P.caja(1.9, .14, .16, mO, 6.6, .85, Z, g); for (const x of [5.55, 7.65]) P.caja(.14, 2.5, 1.0, mat.azulMaquina, x, 1.25, Z + .15, g); P.caja(2.2, .55, .34, mat.azulMaquina, 6.6, 2.25, Z + .1, g);
    const pz = din('punzon'); P.caja(1.8, .45, .12, mat.azulMaquina, 0, .32, 0, pz); P.caja(1.75, .16, .03, mat.inox, 0, .05, 0, pz); const pasa = din('pasa'); P.caja(1.4, .012, .8, H, 0, 0, 0, pasa); for (const s of [-1, 1]) P.caja(1.4, .09, .012, H, 0, .045, s * .4, pasa);
    const ala = [-1, 1].map(s => { const a = din('ala'); P.caja(1.5, .012, .36, H, 0, 0, s * .18, a); a.position.set(6.6, .935, Z); return a; }); let t = 0;
    g.userData.actualizar = dt => { t = (t + dt) % 7; const b = Math.max(0, Math.min(1, t < 4 ? (t - 2.4) / .8 : 1 - (t - 4.6) / .7)), k = Math.max(0, b * 1.6 - .6); pz.position.set(6.6, 1.3 - .34 * b, Z); ala[0].rotation.x = .62 * k; ala[1].rotation.x = -.62 * k; const en = t > 2 && t < 5.4; ala.forEach(a => { a.visible = en; });
      pasa.visible = !en; pasa.position.set(t < 2 ? 5.0 + 1.6 * t / 2 : 6.6 + 1.9 * Math.min(1, (t - 5.4) / 1.3), Y, Z); ar.position.set(-5.2, 1.3 - .26 * Math.max(0, Math.sin(t * 2.7)) ** 6, Z); cu.position.set(4.85, 1.32 - .3 * Math.max(0, 1 - Math.abs(t - .25) * 5), Z); };
    // salida: charolas terminadas
    mesa(g, 8.6, Z, { ancho: 1.5, fondo: 1.0 }); for (let i = 0; i < 6; i++) { P.caja(1.4, .012, .8, i % 2 ? H : Ve, 8.6, .88 + i * .03, Z, g); for (const s of [-1, 1]) P.caja(1.4, .03, .012, H, 8.6, .895 + i * .03, Z + s * .4, g); }
    // las dos láminas paradas, una junto a la otra, para compararlas a la luz
    const at = P.grupo('atril', g); at.position.set(7.0, 0, -.7); at.rotation.y = -.25; P.caja(1.4, .08, .5, mO, 0, .3, 0, at); for (const x of [-.6, .6]) P.caja(.08, .3, .44, mO, x, .15, 0, at); for (const [x, m] of [[-.35, H], [.35, Ve]]) { const s = P.caja(.62, 1.5, .035, m, x, 1.1, .08, at); s.rotation.x = .12; }
    // mesa de ángulos: dos muestras del canto y el goniómetro que mide por dentro y por fuera
    mesa(g, 4.3, -.8, { ancho: 2.2 }); for (const [x, m, q] of [[3.7, H, 0], [4.6, Ve, .1]]) { P.caja(.46, .014, .4, m, x, .9, -.85, g); const c = P.caja(.46, .2, .014, m, x, .99, -1.05, g); c.rotation.x = q; P.caja(.46, .014, .07, m, x, 1.085, -1.02, g); } goniometro(g, 4.16, .9, -1.0); P.caja(.36, .012, .04, mat.inox, 5.15, .89, -.95, g);
  },
  armado(g, din) {
    // banda de armado: la puerta va tomando sus partes de derecha a izquierda, hasta la carga de la espumadora
    const b = P.banda({ largo: 10.4, ancho: .74, alto: .82, vel: .16, motor: false }); b.rotation.y = PI; g.add(b);
    const mL = pintado('#dfe4e8', { metal: .85, rugosidad: .28 }), mR = pintado('#c9a24a', { metal: .5 }), mE = plastico('#8a9097');
    const puerta = x => { const p = P.grupo('puerta', null, { din: true }), i = P.grupo('i', p, { din: true }); liner(i, 0, .05, 0, { gasket: true });
      const r = P.grupo('r', p, { din: true }); for (const s of [-1, 1]) { P.caja(.12, .05, .3, mR, s * .6, .12, 0, r); P.caja(.05, .035, .1, mat.acero, s * .6, .16, .1, r); } P.tubo([[-.55, .13, .1], [-.2, .13, .02], [.2, .13, .1], [.55, .13, 0]], .012, mat.negro, r, { tramos: 16, lados: 5 });
      const l = P.grupo('l', p, { din: true }); P.caja(1.62, .02, .52, mL, 0, .19, 0, l); for (const s of [-1, 1]) P.caja(1.62, .1, .012, mL, 0, .14, s * .255, l);
      const e = P.grupo('e', p, { din: true }); for (const s of [-1, 1]) P.caja(.05, .12, .52, mE, s * .83, .13, 0, e);
      for (const q of [i, r, l, e]) { q.userData.din = false; P.fusionarEstaticos(q); q.userData.din = true; }
      Object.assign(p.userData, { largo: 1.7, ver: v => { r.visible = v > -2.2; l.visible = v > .6; e.visible = v > 3.0; } }); b.userData.poner(p, x); p.userData.ver(x); return p; };
    const ps = [-4.4, -2.2, 0, 2.2].map(puerta); b.userData.alFinal = o => { b.userData.poner(o, -5.0); };
    const anima = b.userData.actualizar; g.userData.actualizar = dt => { anima(dt); ps.forEach(p => p.userData.ver(p.position.x)); }; b.userData.actualizar = null;
    // tres puestos: riel con luz, atornillador colgado y sus materiales detrás
    for (const x of [3.6, .3, -2.9]) { for (const s of [-1, 1]) P.caja(.07, 2.35, .07, mat.aceroAzul, x + s * 1.05, 1.175, -.72, g); P.caja(2.3, .08, .08, mat.aceroAzul, x, 2.34, -.72, g); for (const s of [-1, 1]) P.caja(.06, .06, .9, mat.aceroAzul, x + s * 1.05, 2.34, -.3, g);
      P.caja(1.9, .05, .16, emisivo('#fff4dc', 1.5), x, 2.3, .05, g, { sombra: false }); P.cil(.008, .008, .62, mat.negro, x + .4, 1.98, .02, g, 6); P.cil(.03, .022, .24, mat.azulMaquina, x + .4, 1.56, .02, g, 12); P.cil(.008, .008, .1, mat.inox, x + .4, 1.4, .02, g, 8); }
    pon(P.anaquel({ ancho: 1.9, alto: 1.7, semilla: 9 }), g, 3.6, -1.3); pon(P.anaquel({ ancho: 1.9, alto: 1.7, semilla: 4 }), g, -2.9, -1.3);
    P.caja(1.8, .1, .6, mat.aceroOsc, .3, .2, -1.3, g); for (let i = 0; i < 6; i++) { const l = P.caja(1.62, .52, .025, mL, .3, .52, -1.5 + i * .08, g); l.rotation.x = .1; }
  },
  quimicos(g) {
    // un tanque por componente, con su bomba y su tubería hacia el cruce del pasillo
    for (const [x, c, n] of [[-1.35, '#a8322f', 'Isocianato'], [.05, '#2f5c8f', 'Poliol']]) {
      const m = pintado(c, { rugosidad: .4, metal: .4 }); P.cil(.55, .55, 1.7, m, x, 1.25, 1.4, g, 32); P.esfera(.55, m, x, 2.1, 1.4, g, 26).scale.y = .4; for (const a of [0, 1, 2, 3]) P.cil(.04, .04, .45, mat.aceroOsc, x + Math.cos(a * PI / 2 + .8) * .42, .22, 1.4 + Math.sin(a * PI / 2 + .8) * .42, g, 8);
      P.cil(.16, .16, .4, mat.aceroOsc, x, .25, .65, g, 18).rotation.z = PI / 2; P.tubo([[x, .4, 1.0], [x, .25, .7], [x + .47, .5, .6], [x + .47, 2.9, .6], [x + .47, 3.3, .6]], .035, m, g, { tramos: 26 });
      const e = P.etiqueta([n], { ancho: .62, padre: g, x, y: 1.62, z: .84, ry: PI }); e.name = 'rotulo';
      pon(P.caratula({ r: .13, min: 0, max: 40, paso: 10, valor: 0 }), g, x, .83, PI, 1.24);
    }
    // boiler y chiller
    P.cil(.36, .36, 1.35, mat.inox, 1.25, .8, 1.5, g, 26); pon(P.caratula({ r: .11, min: 0, max: 80, paso: 20, titulo: 'Boiler', valor: 0 }), g, 1.25, 1.12, PI, 1.15);
    P.caja(.72, 1.1, .7, pintado('#d5dade'), 1.95, .57, .35, g); P.cil(.25, .25, .02, mat.aceroOsc, 1.95, .7, -.01, g, 26).rotation.x = PI / 2;
    P.caja(4.2, .12, .1, mat.amarillo, 0, .06, -.15, g);
  },
  curado(g) {
    // puertas de canto en su rack, esperando a que la espuma termine
    for (const x of [-1.9, 1.5]) for (const z of [.3, 1.9]) P.caja(.07, 1.95, .07, mat.azul, x, .98, z, g);
    for (const y of [.3, 1.9]) for (const z of [.3, 1.9]) P.caja(3.45, .06, .06, mat.azul, -.2, y, z, g);
    for (const y of [.35, 1.05]) for (const z of [.55, 1.65]) P.caja(3.4, .04, .05, mat.azul, -.2, y, z, g);
    for (let i = 0; i < 9; i++) { const x = -1.65 + i * .37; P.caja(.03, .5, 1.5, pintado('#dfe4e8', { metal: .8, rugosidad: .3 }), x, .62, 1.1, g); P.caja(.07, .46, 1.44, blanco(), x + .05, .62, 1.1, g); if (i % 4 !== 3) { P.caja(.03, .5, 1.5, pintado('#dfe4e8', { metal: .8, rugosidad: .3 }), x, 1.32, 1.1, g); P.caja(.07, .46, 1.44, blanco(), x + .05, 1.32, 1.1, g); } }
    pon(P.reloj({ r: .24, hora: 10 }), g, -.2, .24, PI, 2.2); mesa(g, .3, -.95, { ancho: 1.6, fondo: .6 });
    P.caja(1.4, .07, .44, pintado('#dfe4e8', { metal: .8, rugosidad: .3 }), .3, .92, -.95, g); P.caja(1.34, .03, .38, blanco(), .3, .97, -.95, g);
  },
  inspeccion(g) {
    const mL = pintado('#dfe4e8', { metal: .8, rugosidad: .3 }), tap = pintado('#33383f', { metal: 0, rugosidad: .95 });
    // cabina de luz pareja: la puerta acostada con el liner arriba para recorrer el gasket con la vista y con el flexómetro
    for (const x of [-1.5, 1.5]) for (const z of [-1.1, .8]) P.caja(.07, 2.45, .07, mat.aluminio, x, 1.225, z, g); for (const z of [-1.1, .8]) P.caja(3.07, .07, .07, mat.aluminio, 0, 2.45, z, g); for (const x of [-1.5, 1.5]) P.caja(.07, .07, 1.97, mat.aluminio, x, 2.45, -.15, g);
    for (const z of [-.7, -.15, .4]) P.caja(2.7, .04, .2, emisivo('#ffffff', 1.7), 0, 2.4, z, g, { sombra: false }); P.caja(3.0, 1.5, .03, blanco(), 0, 1.6, -1.12, g);
    P.caja(2.3, .06, .95, tap, 0, .88, 0, g); for (const x of [-1.05, 1.05]) for (const z of [-.4, .4]) P.caja(.07, .86, .07, mat.aluminio, x, .43, z, g);
    P.caja(1.68, .09, .5, mL, 0, .955, 0, g); liner(g, 0, 1.01, 0, { gasket: true }); flexometro(g, .95, .92, .32);
    // la misma pieza parada: se ve de canto la unión del gasket con la lámina
    P.caja(.7, .07, .6, mat.aceroOsc, 1.98, .035, .1, g); const v = P.grupo('parada', g); v.position.set(1.98, .9, .1); v.rotation.set(0, -.7, 0); P.caja(.09, 1.68, .5, mL, 0, 0, 0, v); P.caja(.03, 1.6, .42, blanco(), .06, 0, 0, v); for (const s of [-1, 1]) P.caja(.03, 1.64, .028, hule(), .062, 0, s * .23, v);
    // carro de puertas por revisar
    for (const x of [-2.3, -1.75]) for (const z of [-1.0, .55]) P.caja(.05, 1.25, .05, mat.azul, x, .65, z, g); P.caja(.62, .05, 1.6, mat.azul, -2.03, .22, -.22, g); for (let i = 0; i < 4; i++) { P.caja(.03, .5, 1.5, mL, -2.23 + i * .14, .52, -.22, g); P.caja(.05, .46, 1.44, blanco(), -2.19 + i * .14, .52, -.22, g); }
  },
  lab(g, din) {
    // cuarto con vidrio al frente y a un lado; la puerta queda abierta a la izquierda
    const mM = mat.aluminio, vd = vidrio({ tinte: '#cfe3ee', opacidad: .06 }), X0 = -4.4, X1 = 4.4, Z0 = -2.7, Z1 = 2.7;
    P.caja(8.8, .012, 5.4, pintado('#c9d2da', { metal: .05, rugosidad: .4 }), 0, .008, 0, g, { sombra: false }); P.caja(8.8, 2.7, .1, pintado('#e6eaee', { metal: 0, rugosidad: .8 }), 0, 1.35, Z0, g); P.caja(.1, 2.7, 5.4, pintado('#e6eaee', { metal: 0, rugosidad: .8 }), X1, 1.35, 0, g);
    const muro = (x0, x1, z) => { const w = x1 - x0, x = (x0 + x1) / 2; P.caja(w, .3, .08, mM, x, .15, z, g); P.caja(w, .06, .08, mM, x, 2.7, z, g); const n = Math.max(1, Math.round(w / 1.6)); for (let i = 0; i <= n; i++) P.caja(.06, 2.7, .08, mM, x0 + w * i / n, 1.35, z, g); P.caja(w, 2.4, .02, vd, x, 1.5, z, g, { sombra: false, recibe: false }); };
    muro(X0 + 1.9, X1, Z1); muro(X0, X0 + .4, Z1); P.caja(1.5, .1, .08, mM, X0 + 1.15, 2.65, Z1, g);
    P.caja(.08, .3, 5.4, mM, X0, .15, 0, g); P.caja(.08, .06, 5.4, mM, X0, 2.7, 0, g); for (const z of [Z0, -.9, .9]) P.caja(.08, 2.7, .06, mM, X0, 1.35, z, g); P.caja(.02, 2.4, 5.4, vd, X0, 1.5, 0, g, { sombra: false, recibe: false });
    for (const x of [-2.4, 1.4]) P.caja(3.0, .04, .22, emisivo('#ffffff', 1.4), x, 2.72, -.6, g, { sombra: false });
    cmm(g, din, 2.6, -1.1); escaner(g, din, 2.7, 1.45);
    // banco de instrumentos de mano, de izquierda a derecha: vernier, medidor de espesores, durómetro, altura y patrones
    P.caja(4.2, .06, .8, pintado('#23272c', { rugosidad: .3, metal: .1 }), -1.7, .9, -2.15, g); P.caja(4.0, .84, .7, pintado('#59616d'), -1.7, .44, -2.15, g); for (let i = 0; i < 5; i++) { P.caja(.72, .34, .02, pintado('#6b7480'), -3.3 + i * .8, .62, -1.79, g); P.caja(.2, .02, .03, mat.cromo, -3.3 + i * .8, .74, -1.77, g); }
    calibrador(g, -3.35, .945, -1.95, 0, 1.25); P.caja(.42, .02, .16, blanco(), -3.35, .94, -2.25, g);
    espesores(g, -2.55, .93, -2.0); durometro(g, -1.75, .93, -2.05); alturas(g, -.95, .93, -2.1); patrones(g, -.2, .93, -2.0);
    // brazo de medición sobre su base, con una rebanada de puerta
    P.caja(1.5, .1, .9, pintado('#23272c', { rugosidad: .25, metal: .1 }), -1.1, .85, .55, g); P.caja(1.2, .8, .7, pintado('#59616d'), -1.1, .4, .55, g); brazo(g, din, -1.6, .9, .5); P.caja(.55, .09, .5, pintado('#dfe4e8', { metal: .8, rugosidad: .3 }), -.8, .95, .55, g); P.caja(.48, .03, .4, blanco(), -.8, 1.01, .55, g);
    const mo = P.monitor({ ancho: .8, alto: .46, brillo: 1.1, pintar: nube }); mo.position.set(-3.3, 1.55, -2.62); g.add(mo); pon(P.reloj({ r: .18, hora: 10 }), g, .9, -2.62, 0, 2.2);
    pon(P.caratula({ r: .13, min: 10, max: 30, paso: 5, titulo: 'Sala', valor: 20 }), g, 1.5, -2.62, 0, 2.2);
  }
};

/* Arma las áreas. Devuelve los grupos para tocarlos con el ratón. */
export function crearAreas(padre, mundo) {
  const grupos = {};
  for (const a of AREAS) { const g = P.grupo('area-' + a.id, padre); g.position.set(a.x, 0, a.z); g.rotation.y = a.ry || 0; if (a.id !== 'lab' && a.id !== 'armado') P.contacto((a.w || 2.2) * 2 + .4, 3.8, 0, a.ry ? .5 : -.2, g, .3);
    ARMA[a.id](g, n => P.grupo(n, g, { din: true })); mundo.agregar(g, padre); grupos[a.id] = g; }
  return grupos;
}
