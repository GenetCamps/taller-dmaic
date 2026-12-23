/* Las tres maquetas del portal, como las de un despacho de ingeniería: base blanca, muros cortados, piso pintado,
   la máquina del caso trabajando y figuras a escala sin rasgos. Aquí solo se arma la geometría; js/academia/camino.js la dibuja.
   Cada constructor recibe (raiz) y devuelve { paso(dt, on), foco: [x, y, z] }: lo que se mueve y hacia dónde se acerca la cámara. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat, pintado, mate, metal, emisivo, plastico } from '../kit/materiales.js';

const PI = Math.PI;
export const ANCHO = 9.6, FONDO = 7, ALTO = 3.1, GRUESO = .34;

/* Figura a escala: alguien de pie, sin cara. Las piernas van aparte para que pueda caminar. */
const gP = new THREE.CapsuleGeometry(.075, .62, 3, 8).translate(0, -.36, 0);
const gT = P.unir([new THREE.CapsuleGeometry(.17, .36, 4, 12).scale(1, 1, .68).translate(0, 1.14, 0), new THREE.CapsuleGeometry(.055, .44, 3, 8).rotateZ(.1).translate(.25, 1.1, 0), new THREE.CapsuleGeometry(.055, .44, 3, 8).rotateZ(-.1).translate(-.25, 1.1, 0)]);
const gC = new THREE.SphereGeometry(.125, 18, 12).scale(.92, 1.12, 1).translate(0, 1.66, 0);
export function figura(padre, x, z, ry, tono = '#2B323C') {
  const g = P.grupo('figura', padre, { din: true }); g.position.set(x, 0, z); g.rotation.y = ry;
  const m = mate(tono, { rugosidad: .75 }), o = mate('#232932', { rugosidad: .8 });
  P.malla(gT, m, 0, 0, 0, g); P.malla(gC, mate('#C9A78B', { rugosidad: .8 }), 0, 0, 0, g);
  const pi = P.malla(gP, o, -.09, .84, 0, g), pd = P.malla(gP, o, .09, .84, 0, g);
  P.contacto(.8, .7, 0, 0, g, .4);
  let t = 0;
  g.userData.piernas = (dt) => { t += dt * 5.2; pi.rotation.x = Math.sin(t) * .42; pd.rotation.x = -pi.rotation.x; g.position.y = Math.abs(Math.cos(t)) * .02; };
  g.userData.quieta = () => { pi.rotation.x = pd.rotation.x = 0; g.position.y = 0; };
  return g;
}
/* Va y viene por el pasillo del frente, con una pausa en cada punta. */
function ronda(f, x0, x1, z, vel = .75) {
  let d = 1, espera = 1.4; f.position.set(x0, 0, z);
  return (dt) => {
    if (espera > 0) { espera -= dt; f.userData.quieta(); return; }
    f.position.x += d * vel * dt; f.rotation.y = d > 0 ? PI / 2 : -PI / 2; f.userData.piernas(dt);
    if ((d > 0 && f.position.x >= x1) || (d < 0 && f.position.x <= x0)) { d = -d; espera = 2.6; }
  };
}

/* Base, piso, pasillo y dos muros cortados. El corte va oscuro, como en un plano. */
function base(raiz, tono) {
  const g = P.grupo('base', raiz), W = ANCHO, D = FONDO, blanco = mate('#EEF0F1', { rugosidad: .85 }), corte = mate('#20262E', { rugosidad: .8 });
  P.caja(W, GRUESO, D, blanco, 0, -GRUESO / 2 - .02, 0, g);
  P.caja(W + .34, .3, D + .34, mate('#D9DDE1', { rugosidad: .85 }), 0, -GRUESO - .16, 0, g);
  P.caja(W + .06, .05, D + .06, mate(tono, { rugosidad: .6 }), 0, -GRUESO + .01, 0, g);
  P.caja(W - .2, .03, D - .2, mate('#AEB6BE', { rugosidad: .62 }), 0, -.015, 0, g);
  P.pasillo({ de: -W / 2 + .12, a: W / 2 - .12, centro: D / 2 - 1.0, ancho: 1.35, color: '#8FB3A2', opacidad: .8, borde: 'blanco', cebra: false, padre: g });
  const muro = (w, h, x, z, ry) => {
    const m = P.grupo('muro', g); m.position.set(x, 0, z); m.rotation.y = ry;
    P.caja(w, h, .16, mate('#E3E6E8', { rugosidad: .9 }), 0, h / 2, 0, m); P.caja(w, 1.05, .02, mate('#7E8995', { rugosidad: .8 }), 0, .525, .09, m);
    P.caja(w, .06, .024, mate(tono, { rugosidad: .6 }), 0, 1.08, .092, m); P.caja(w + .01, .05, .17, corte, 0, h + .025, 0, m); return m;
  };
  muro(W - .1, ALTO, 0, -D / 2 + .13, 0); muro(3.1, ALTO, -W / 2 + .13, -D / 2 + 1.6, PI / 2); muro(1.7, 1.25, -W / 2 + .13, -D / 2 + 4.0, PI / 2);
  return g;
}
const acero = () => mat.aceroOsc;

/* ── Yellow: laminado de panel de puerta ── */
export function yellow(raiz) {
  base(raiz, '#F3C318'); const piezas = [], ag = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; raiz.add(o); piezas.push(o); return o; };
  P.zonaPiso({ x0: -2.0, z0: -2.7, x1: 1.5, z1: .75, relleno: '#ffffff', opacidad: .2, padre: raiz }); P.zonaPiso({ x0: -4.3, z0: -.9, x1: -2.5, z1: .75, padre: raiz });
  /* mesa de laminado: el rodillo va y viene sobre el panel */
  const m = P.grupo('laminado', raiz); m.position.set(-.3, 0, -1.2);
  m.add(P.mesa({ ancho: 2.6, fondo: 1.35, alto: .84, tapete: '#2F3C4A' }));
  P.caja(1.95, .07, .92, pintado('#7B858F', { rugosidad: .7, metal: .05 }), 0, .9, 0, m); P.caja(1.3, .035, .32, pintado('#3E4652', { rugosidad: .8, metal: 0 }), -.1, .95, .14, m);
  for (const z of [-.8, .8]) P.caja(2.8, .08, .08, acero(), 0, 1.62, z, m);
  for (const x of [-1.36, 1.36]) for (const z of [-.8, .8]) P.caja(.08, 1.62, .08, acero(), x, .81, z, m);
  const carro = P.grupo('carro', m, { din: true }); P.caja(.26, .2, 1.76, pintado('#D42A2F', { rugosidad: .45, metal: .3 }), 0, 1.62, 0, carro);
  for (const z of [-.64, .64]) P.caja(.06, .5, .06, acero(), 0, 1.34, z, carro);
  const rod = P.cil(.13, .13, 1.18, metal('#C3C9D0', { rugosidad: .25 }), 0, 1.08, 0, carro, 24); rod.rotation.x = PI / 2;
  ag(P.torre({ alto: .42 }), 1.06, -2.0, 0, 1.66);
  /* rollos de tela, carrito en reposo, banda e inspección */
  const rk = P.grupo('rollos', raiz); rk.position.set(-3.45, 0, -2.6); for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) { const r = P.cil(.2, .2, 1.3, mate(['#8D877C', '#4F6B8C', '#A79F92'][(i + j) % 3]), 0, .3 + i * .36, -.42 + j * .42 + i * .21, rk, 22); r.rotation.z = PI / 2; }
  P.caja(1.1, .1, 1.35, mat.madera, 0, .05, 0, rk);
  const ca = ag(P.carrito({ color: '#2F5C8F', ranuras: 6 }), -3.4, 0, 0); for (let i = 0; i < 4; i++) ca.userData.poner(P.caja(.045, .62, .86, pintado('#7B858F', { rugosidad: .7, metal: .05 })), i);
  for (const p of ca.userData.cargas) p.position.y += .31;
  const bd = ag(P.banda({ largo: 2.3, ancho: .74, alto: .82, vel: .22 }), 2.75, -1.2);
  const panel = () => { const p = P.caja(.62, .06, .5, pintado('#7B858F', { rugosidad: .7, metal: .05 })); p.userData.largo = .62; return p; };
  bd.userData.alFinal = (o) => { bd.userData.poner(o, -1.0, { y: .03 }); }; bd.userData.poner(panel(), -.5, { y: .03 }); bd.userData.poner(panel(), .55, { y: .03 });
  ag(P.mesa({ ancho: 1.3, fondo: .95, alto: .84, cubierta: '#DDE2E6', lampara: true }), 3.75, .35, -PI / 2);
  ag(P.contenedor({ color: 'rojo', nivel: .4 }), 2.5, .55);
  ag(P.extractor({ ducto: 0 }), -.3, -3.24, 0, 2.35); ag(P.andon({ titulo: 'Línea', cuelga: 0, ancho: 1.3 }), 2.9, -3.2, 0, 2.3); ag(P.reloj({ hora: 11 }), 1.35, -3.26, 0, 2.4);
  figura(raiz, -.45, -.1, PI, '#B92A30'); figura(raiz, 2.9, .95, PI - .5, '#2E7D55'); const v = ronda(figura(raiz, 0, 0, 0, '#D9A900'), -3.6, 2.6, 2.55);
  let t = 0;
  return { foco: [-.2, 1.1, -1.1], piezas, paso(dt) { t += dt; carro.position.x = Math.sin(t * .8) * .86; rod.rotation.y += Math.cos(t * .8) * dt * 5; v(dt); } };
}

/* ── Green: termoformado de visera ── */
export function green(raiz) {
  base(raiz, '#2E9461'); const piezas = [], ag = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; raiz.add(o); piezas.push(o); return o; }, prensas = [];
  for (const [x, i] of [[-2.35, 0], [1.35, 1]]) {
    P.zonaPiso({ x0: x - 1.65, z0: -2.75, x1: x + 1.65, z1: .3, relleno: '#ffffff', opacidad: .2, padre: raiz });
    const p = ag(P.prensa({ ancho: 2.1, fondo: 1.2, alto: 2.45, color: '#35608F', rotulo: 'Termoformado ' + (i + 1), hidraulica: false }), x, -1.75);
    P.caja(1.1, .08, .55, mate('#C9BFAE'), 0, .92, 0, p); P.caja(.9, .06, .42, mat.aluminio, 0, -.03, 0, p.userData.herramental);
    ag(P.tablero({ giro: -.35 }), x + 1.42, -.65); prensas.push({ p, t: i * 2.6 + .4 });
  }
  /* carga, viseras terminadas y retrabajo */
  const vis = (padre, y, z) => { const f = P.formaRedonda(.62, .24, .1); return P.placa(f, .025, mate('#B7AA95'), 0, y, z, padre, .012); };
  const ms = ag(P.mesa({ ancho: 1.7, fondo: .85, alto: .82, tapete: '#2F3C4A' }), -.55, .85); for (let i = 0; i < 3; i++) vis(ms, .85, -.26 + i * .27).position.x = -.42 + i * .1;
  const ca = ag(P.carrito({ tipo: 'charolas', niveles: 3, color: '#2F5C8F' }), 3.85, -.1); for (let k = 0; k < 3; k++) for (const z of [-.3, .02, .32]) vis(ca, .36 + k * .4, z);
  ag(P.anaquel({ ancho: 1.7, alto: 1.75, niveles: 3 }), 3.8, -3.05); ag(P.reloj({ hora: 9 }), -.5, -3.26, 0, 2.45); ag(P.contenedor({ color: 'rojo', nivel: .35 }), -3.95, .75);
  figura(raiz, -2.5, -.1, PI, '#B92A30'); figura(raiz, 1.1, -.05, PI, '#B92A30'); figura(raiz, -.2, 1.55, PI + .2, '#6B7480'); const v = ronda(figura(raiz, 0, 0, 0, '#2E7D55'), -3.4, 3.2, 2.6);
  return { foco: [1.2, 1.25, -1.6], piezas, paso(dt) { for (const q of prensas) { if (!q.p.userData.enCiclo && (q.t -= dt) <= 0) { q.t = 3.4; q.p.userData.ciclo({ bajar: 1, sostener: 1.6, subir: 1.1 }); } } v(dt); } };
}

/* ── Black: espumadora de carrusel ── */
export function black(raiz) {
  base(raiz, '#59616D'); const piezas = [], ag = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; raiz.add(o); piezas.push(o); return o; };
  const N = 8, R = 1.95, g = P.grupo('carrusel', raiz); g.position.set(-.35, 0, -.72);
  const osc = pintado('#4A525C', { rugosidad: .5, metal: .5 }), azul = pintado('#2F5C8F', { rugosidad: .45, metal: .3 }), gris = metal('#AEB6BE', { rugosidad: .4 }), nar = pintado('#C8642A', { rugosidad: .5, metal: .2 });
  P.contacto(6.6, 6.6, 0, 0, g, .5); P.cil(2.72, 2.8, .12, osc, 0, .06, 0, g, 64);
  const rot = P.grupo('rotor', g, { din: true }); P.cil(.42, .55, 1.95, azul, 0, 1.1, 0, rot, 32); P.cil(.7, .7, .1, osc, 0, 2.1, 0, rot, 32);
  const tapas = [];
  for (let i = 0; i < N; i++) {
    const a = i * 2 * PI / N, b = P.grupo('brazo', rot); b.rotation.y = a;
    P.caja(.1, .08, R, osc, 0, 2.02, R / 2 + .2, b); const t = P.grupo('molde', b); t.position.z = R;
    P.caja(1.3, .5, 1.02, osc, 0, .42, 0, t); P.caja(1.22, .08, .94, gris, 0, .71, 0, t); P.caja(1.02, .06, .74, mate('#F0E3BC'), 0, .77, 0, t);
    const tp = P.grupo('tapa', t, { din: true }); P.caja(1.3, .12, 1.02, azul, 0, 0, 0, tp); P.caja(1.0, .1, .1, osc, 0, .1, -.22, tp); P.caja(1.0, .1, .1, osc, 0, .1, .22, tp); P.cil(.05, .05, .7, gris, 0, .42, 0, tp, 12); tapas.push(tp);
  }
  /* horno sobre dos estaciones y pedestal de inyección, fijos */
  const horno = P.grupo('horno', g); horno.rotation.y = PI * .86; P.caja(2.3, .82, 1.35, pintado('#8C96A1', { rugosidad: .5, metal: .3 }), 0, 1.86, R + .12, horno); P.caja(2.36, .08, 1.41, nar, 0, 1.42, R + .12, horno);
  for (const x of [-1.05, 1.05]) P.caja(.1, 1.42, .1, osc, x, .71, R + .74, horno); P.cil(.18, .18, 1.0, gris, .5, 2.75, R + .1, horno, 20);
  const iny = P.grupo('inyeccion', g); iny.rotation.y = PI / 2; P.caja(.6, 2.5, .5, nar, 0, 1.25, R + 1.15, iny); P.caja(.28, .26, 1.3, nar, 0, 2.32, R + .55, iny); P.cil(.07, .04, .5, gris, 0, 2.0, R, iny, 16);
  /* tanques, tablero, puertas terminadas */
  for (const [x, c] of [[3.0, '#C8642A'], [3.95, '#2F5C8F']]) { P.cil(.4, .4, 1.6, pintado(c, { rugosidad: .4, metal: .3 }), x, 1.05, -2.8, raiz, 32); P.esfera(.4, pintado(c, { rugosidad: .4, metal: .3 }), x, 1.85, -2.8, raiz, 24).scale.y = .4; P.cil(.44, .44, .1, osc, x, .2, -2.8, raiz, 32); }
  P.tubo([[3.0, 2.0, -2.8], [2.9, 2.75, -2.4], [2.86, 2.65, -1.2], [2.8, 2.5, -.75]], .045, acero(), raiz);
  ag(P.tablero({ giro: -.4 }), 3.3, .6); const rk = P.grupo('puertas', raiz); rk.position.set(-3.95, 0, .65); P.caja(.9, .08, 1.3, osc, 0, .1, 0, rk); for (let i = 0; i < 5; i++) P.caja(.07, 1.25, .95, plastico('#EDEFEF', { rugosidad: .35 }), -.32 + i * .16, .76, 0, rk);
  ag(P.andon({ titulo: 'Espumado', cuelga: 0, ancho: 1.3 }), -2.6, -3.2, 0, 2.35);
  figura(raiz, 3.25, 1.35, PI, '#6B7480'); figura(raiz, -.5, 1.98, PI, '#B92A30'); const v = ronda(figura(raiz, 0, 0, 0, '#E3E6E8'), -3.2, 3.0, 2.72);
  /* gira una estación, se detiene; la que queda al frente está abierta */
  let paso = 0, t = 0; const pinta = () => { const e = t < 1.7 ? t / 1.7 : 1, u = e * e * (3 - 2 * e); rot.rotation.y = (paso + u) * 2 * PI / N; tapas.forEach((tp, i) => { let a = (i * 2 * PI / N + rot.rotation.y) % (2 * PI); a = Math.min(a, 2 * PI - a); tp.position.y = .9 + Math.max(0, 1 - a / .95) * .72; }); };
  pinta();
  return { foco: [-.1, 1.2, .2], piezas, paso(dt) { t += dt; if (t > 4.4) { t = 0; paso++; } pinta(); v(dt); } };
}
