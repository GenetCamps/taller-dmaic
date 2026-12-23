/* Caso Green: la termoformadora de visera y la visera, construidas por partes.
   Ninguna cifra del caso vive aquí: tiempos de receta, temperaturas y rótulos llegan por parámetro desde privado/.
   Las medidas son proporciones de la ficha de la máquina (privado/ficha_termoformadora.md).
   Ejes de la máquina: X de izquierda a derecha visto por quien opera, Y arriba, Z hacia quien opera.
   Lo que el video no muestra (doblez de la visera, sliders y bolsas del bladder, recorrido del cepillo) está
   modelado como SUPUESTO y así se marca en u.supuestos para que la página lo diga. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat, pintado, plastico, mate, metal, emisivo, texturaLienzo, DISP } from '../kit/materiales.js';

const PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const ZONAS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
/* Zonas sobre la visera cerrada, vista por la cara del espejo con el codo arriba a la derecha:
   arriba T6, T4, T2 (junto a la bisagra); abajo T5, T3, T1 (el canto que se suelda). [x, z desde la bisagra] */
export const ZONA_XZ = { T6: [-.14, .04], T4: [0, .04], T2: [.14, .04], T5: [-.14, .12], T3: [0, .12], T1: [.14, .12] };
export const REJILLA = [['T6', 'T4', 'T2'], ['T5', 'T3', 'T1']];
export const VIS = { ancho: .42, alto: .16, grueso: .011 };

/* Geometría por lotes: una malla por material, para gastar pocas llamadas de dibujo */
class Lote {
  constructor() { this.m = new Map(); }
  geo(material, g) { if (!this.m.has(material)) this.m.set(material, []); this.m.get(material).push(g); return this; }
  caja(material, w, h, d, x, y, z, { rx = 0, ry = 0, rz = 0 } = {}) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return this.geo(material, g.translate(x, y, z)); }
  cil(material, r, largo, x, y, z, eje = 'y', seg = 14, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, largo, seg); if (eje === 'x') g.rotateZ(PI / 2); if (eje === 'z') g.rotateX(PI / 2); return this.geo(material, g.translate(x, y, z)); }
  placa(material, forma, grueso, x, y, z, bisel = .002) { return this.geo(material, P.extruir(forma, grueso, bisel, 8).rotateX(-PI / 2).translate(x, y, z)); }
  tubo(material, puntos, r, tramos = 24) { const c = new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))); return this.geo(material, new THREE.TubeGeometry(c, tramos, r, 6, false)); }
  en(padre, { sombra = true } = {}) { const out = []; for (const [material, gs] of this.m) { const me = new THREE.Mesh(P.unir(gs), material); me.castShadow = sombra; me.receiveShadow = true; padre.add(me); out.push(me); } return out; }
}

/* Color de una temperatura contra su ventana: frío azul, en rango ámbar, pasado rojo. Devuelve [r, g, b] 0..255 */
export function colorTemp(t, min, max = null) {
  if (t == null || !isFinite(t)) return [120, 124, 130];
  if (t < min) { const k = clamp((min - t) / 110, 0, 1); return [lerp(120, 28, k), lerp(170, 92, k), lerp(225, 214, k)].map(Math.round); }
  if (max != null && t > max) { const k = clamp((t - max) / 50, 0, 1); return [lerp(236, 214, k), lerp(96, 42, k), lerp(40, 47, k)].map(Math.round); }
  const k = max != null ? clamp((t - min) / Math.max(1, max - min), 0, 1) : clamp((t - min) / 60, 0, 1);
  return [245, Math.round(lerp(190, 130, k)), Math.round(lerp(60, 30, k))];
}
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;

/* ─────────────────────────── La visera ─────────────────────────── */
const mNucleo = () => plastico('#6c7178', { rugosidad: .7 }), mMetal = () => mat.inox;
export function crearVisera({ tela = '#9a9ca0', mapa = true } = {}) {
  const g = P.grupo('visera', null, { din: true }), u = g.userData, G = VIS.grueso;
  const mTela = plastico(tela, { rugosidad: .96 }), mEsp = plastico('#7d8085', { rugosidad: .6 });
  const mSello = new THREE.MeshStandardMaterial({ color: 0x8d939b, roughness: .6, metalness: 0, emissive: new THREE.Color('#ff7a1a'), emissiveIntensity: 0 });
  const fTela = P.formaRedonda(VIS.ancho, VIS.alto, .036), fNuc = P.formaRedonda(VIS.ancho - .014, VIS.alto - .012, .03), fSello = P.formaMarco(VIS.ancho - .03, VIS.alto - .026, .026, .006);
  const mitad = (padre, zc, yBase) => {
    const L = new Lote();
    L.placa(mTela, fTela, .0025, 0, yBase + .0012, zc, .0012);
    L.placa(mNucleo(), fNuc, G - .006, 0, yBase + .005, zc, .001);
    L.placa(mSello, fSello, .0016, 0, yBase + G - .0008, zc, .0006);
    for (let i = -3; i <= 3; i++) L.caja(mNucleo(), .004, .003, VIS.alto - .05, i * .052, yBase + G, zc);      // costillas del núcleo
    return L;
  };
  // mitad A: la que queda abajo, del lado de quien opera
  const LA = mitad(g, VIS.alto / 2, 0);
  LA.cil(mMetal(), .0045, .34, .06, G + .002, .004, 'x', 8);                                         // brazo metálico a lo largo de la bisagra
  LA.caja(plastico('#4d5157'), .05, .022, .034, .205, G - .002, -.002).cil(mMetal(), .006, .05, .245, G + .002, -.002, 'x', 8);   // codo
  LA.caja(mat.amarillo, .012, .006, .03, .225, G + .01, .02);                                          // cable del conector
  LA.caja(mat.blanco, .022, .01, .016, -.175, G + .003, .006);                                         // clip
  LA.caja(mat.rojo, .26, .0025, .003, -.02, G + .0015, .07).caja(mat.rojo, .2, .0025, .003, -.04, G + .0015, .095);   // arnés
  LA.en(g);
  // mitad B: gira sobre la bisagra y cierra encima de la A
  const piv = P.grupo('mitadB', g, { din: true }); piv.position.set(0, G, 0);
  const LB = mitad(piv, -VIS.alto / 2, -G);
  LB.placa(mEsp, P.formaRedonda(.17, .08, .008), .0016, 0, -G - .0012, -VIS.alto / 2, .0006);        // tapa del espejo, por fuera
  LB.placa(plastico('#63666b'), P.formaMarco(.18, .09, .01, .005), .002, 0, -G - .0018, -VIS.alto / 2, .0006);
  LB.en(piv);
  // mapa de zonas: lienzo sobre la cara exterior de la mitad B, que queda arriba al cerrar
  let tex = null, plano = null;
  if (mapa) {
    tex = texturaLienzo(384, 148, (x, w, h) => x.clearRect(0, 0, w, h));
    plano = new THREE.Mesh(new THREE.PlaneGeometry(VIS.ancho - .012, VIS.alto - .01).rotateX(PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    plano.position.set(0, -G - .0034, -VIS.alto / 2); plano.visible = false; plano.renderOrder = 2; piv.add(plano);
  }
  u.anclas = {}; for (const z of ZONAS) { const a = new THREE.Object3D(); a.position.set(ZONA_XZ[z][0], G * 2 + .006, ZONA_XZ[z][1]); g.add(a); u.anclas[z] = a; }
  u.canto = new THREE.Object3D(); u.canto.position.set(0, G, VIS.alto); g.add(u.canto);              // el bisel de T3, donde se jala y se mide el gap
  Object.assign(u, { k: 0, gapMm: 0, mitadB: piv, mapa: plano, textura: tex });
  const coloca = () => { piv.rotation.x = u.k * (PI - Math.atan2(u.gapMm / 1000, VIS.alto)); };
  u.plegar = k => { u.k = clamp(k, 0, 1); coloca(); };
  u.gap = mm => { u.gapMm = Math.max(0, mm || 0); coloca(); };                                       // la visera «abierta» no termina de cerrar por el canto
  u.brillo = k => { mSello.emissiveIntensity = 2.4 * clamp(k, 0, 1); };
  /* Pinta el mapa de la pieza. celdas: { T1: { color: [r,g,b] | css, texto, marcas: n, anillo: bool } } */
  u.pintarMapa = (celdas, { visible = true } = {}) => {
    if (!tex) return; plano.visible = visible;
    tex.repintar((x, w, h) => {
      x.clearRect(0, 0, w, h); if (!celdas) return;
      const cw = w / 3, ch = h / 2;
      REJILLA.forEach((fila, r) => fila.forEach((z, c) => {
        const d = celdas[z]; if (!d) return; const cx = c * cw + cw / 2, cy = r * ch + ch / 2;
        if (d.color) { const col = Array.isArray(d.color) ? css(d.color) : d.color; const gr = x.createRadialGradient(cx, cy, 4, cx, cy, cw * .62); gr.addColorStop(0, col); gr.addColorStop(.55, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = d.alfa ?? .86; x.fillStyle = gr; x.fillRect(c * cw - 8, r * ch - 8, cw + 16, ch + 16); x.globalAlpha = 1; }
        if (d.marcas) { const rnd = semilla(z.charCodeAt(1) * 977 + d.marcas); x.fillStyle = '#D42A2F'; x.strokeStyle = '#fff'; x.lineWidth = 1.2; for (let i = 0; i < d.marcas; i++) { const px = c * cw + 10 + rnd() * (cw - 20), py = r * ch + 8 + rnd() * (ch - 16); x.beginPath(); x.arc(px, py, 4.2, 0, PI * 2); x.fill(); x.stroke(); } }
        if (d.anillo) { x.strokeStyle = '#F3C318'; x.lineWidth = 5; x.setLineDash([10, 7]); x.strokeRect(c * cw + 7, r * ch + 7, cw - 14, ch - 14); x.setLineDash([]); }
        if (d.texto) { x.font = `600 30px ${DISP}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = 'rgba(15,19,24,.85)'; x.strokeText(d.texto, cx, cy); x.fillStyle = '#fff'; x.fillText(d.texto, cx, cy); }
      }));
    });
  };
  return g;
}
function semilla(s) { let v = (s >>> 0) || 1; return () => ((v = (v * 16807) % 2147483647) / 2147483647); }

/* ─────────────────────────── La termoformadora ─────────────────────────── */
const YN = .95, YB = .99, ZN = .08, PIVZ = .36, YP = YB + .0235, ZPL = PIVZ - ZN;      // nido, backers, eje del plato
const Y_REP = 1.30, Y_FUS = YB + VIS.grueso + .002, Y_CEP = 1.205, Z_CEP0 = ZN - .5, Z_CEP1 = ZN + .1;
const R0 = 25 * PI / 180, R1 = -PI;                                                    // plato en reposo y volteado

let M = null;
function materiales() {
  if (M) return M;
  M = {
    azul: pintado('#1d4ea6', { rugosidad: .5, metal: .3 }), ocre: pintado('#b38b3a', { rugosidad: .55, metal: .45 }), dorado: pintado('#a98f4a', { rugosidad: .6, metal: .4 }),
    cafe: pintado('#4b3727', { rugosidad: .82, metal: .3 }), cafeOsc: pintado('#34281f', { rugosidad: .85, metal: .3 }), laton: metal('#c8a24c', { rugosidad: .38, metalico: .8 }),
    latonPlato: metal('#c9b37e', { rugosidad: .5, metalico: .55 }), backer: plastico('#ecebe4', { rugosidad: .6 }), fibra: plastico('#d6cfbf', { rugosidad: .9 }),
    fieltro: mate('#15161a'), alambre: mate('#1d1e21', { rugosidad: .75 }), rosa: plastico('#e0688c'), mangAzul: plastico('#2f6fd0'),
    fantasma: new THREE.MeshStandardMaterial({ color: 0x9fc3e8, transparent: true, opacity: .13, roughness: .2, metalness: 0, depthWrite: false })
  };
  return M;
}

export function termoformadora(mundo, { id = 'TF', rotulo = id, tablero = true } = {}) {
  const m = materiales(), g = P.grupo('tf-' + id), u = g.userData;
  P.contacto(2.1, 2.1, 0, 0, g, .6);

  /* ── Lo que no se mueve ── */
  const E = new Lote();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) E.caja(m.azul, .07, .9, .07, sx * .56, .45, sz * .5 - .02);
  for (const y of [.865, .2]) { for (const sz of [-1, 1]) E.caja(m.azul, 1.19, .07, .07, 0, y, sz * .5 - .02); for (const sx of [-1, 1]) E.caja(m.azul, .07, .07, 1.0, sx * .56, y, -.02); }
  E.caja(mat.aceroOsc, 1.04, .05, .64, 0, YN - .025, ZN - .05);                                        // mesa del nido
  E.caja(mat.fierro, 1.0, .5, .5, 0, .55, -.05);                                                        // gabinete bajo el nido
  for (const sz of [-1, 1]) E.placa(m.backer, P.formaRedonda(.43, .15, .03), YB - YN - .004, 0, YN + .002, ZN + sz * .085, .002);   // backers: dos mitades y canal central
  E.caja(m.fieltro, .43, .004, .012, 0, YN + .002, ZN);                                                 // felpa en el canal
  for (const sx of [-1, 1]) { E.caja(m.azul, .08, .78, .08, sx * .56, 1.29, -.36); E.caja(m.azul, .08, .78, .08, sx * .56, 1.29, .22); E.caja(m.ocre, .08, .1, .66, sx * .56, 1.71, -.07); }
  E.caja(m.ocre, 1.2, .14, .16, 0, 1.73, ZN);                                                           // puente superior
  E.caja(mat.inox, 1.1, .026, .018, 0, 1.69, ZN + .09);                                                  // riel lineal
  for (let i = 0; i < 12; i++) E.cil(mat.aceroOsc, .006, .006, -.5 + i * .091, 1.69, ZN + .101, 'z', 6);
  E.cil(m.dorado, .17, 2.2, .18, 1.12, -.86, 'y', 20).cil(mat.aceroOsc, .2, .04, .18, .02, -.86, 'y', 20);   // tanque trasero
  E.caja(mat.amarillo, .34, .2, .02, -.54, YN + .04, .5).caja(mat.aceroOsc, .04, .09, .04, -.54, .905, .5);  // guarda frontal izquierda
  E.caja(mat.acero, .04, .86, .04, .72, .43, .58).caja(mat.amarillo, .046, 1.0, .046, .72, 1.36, .58).caja(mat.negro, .02, .82, .004, .72, 1.36, .556);   // poste de la cortina
  // reductor del plato, a la derecha, sobre el eje de giro
  E.caja(mat.aceroOsc, .03, .2, .2, .455, YP, PIVZ).cil(m.azul, .09, .2, .57, YP, PIVZ, 'x', 20).cil(mat.aluminio, .082, .07, .705, YP, PIVZ, 'x', 20).cil(mat.aluminio, .05, .05, .765, YP, PIVZ, 'x', 14);
  E.caja(mat.aceroOsc, .3, .09, .16, .6, .905, PIVZ + .04);
  E.cil(mat.inox, .016, .86, .03, YP, PIVZ, 'x', 10);                                                   // eje del plato
  for (const sx of [-1, 1]) E.caja(mat.aceroOsc, .05, .1, .07, sx * .37, YP - .03, PIVZ);
  E.tubo(mat.amarillo, [[.62, .98, .47], [.68, .62, .6], [.52, .34, .56], [.3, .16, .42]], .013);
  E.tubo(mat.hule, [[.7, .98, .44], [.78, .7, .5], [.74, .42, .46], [.6, .2, .3]], .009);
  for (const sx of [-1, 1]) { E.caja(mat.inox, .02, .02, .86, sx * .47, 1.06, ZN - .16); E.caja(mat.aceroOsc, .03, .12, .03, sx * .47, 1.0, -.5); }   // rieles del carro del cepillo
  E.en(g);
  P.etiqueta([rotulo], { ancho: .3, alto: .075, padre: g, x: -.4, y: 1.758, z: ZN + .083, fondo: '#141a22', tinta: '#f3f1ea', w: 512, h: 150, tam: 96 });

  /* ── Plato de carga: gira 180° sobre el eje del reductor ── */
  const plato = P.grupo('plato', g, { din: true }); plato.position.set(0, YP, PIVZ); plato.rotation.x = R0;
  const LP = new Lote();
  LP.caja(m.latonPlato, .6, .02, .45, 0, 0, ZPL);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { LP.caja(mat.hueco, .12, .024, .08, sx * .11, 0, ZPL + sz * .075); LP.cil(mat.negro, .014, .034, sx * .11, 0, ZPL + sz * .075, 'y', 10); }   // ventanas y ventosas
  for (const sz of [-1, 1]) LP.caja(m.fieltro, .44, .005, .028, 0, .0125, ZPL + sz * .165); for (const sx of [-1, 1]) LP.caja(m.fieltro, .028, .005, .3, sx * .215, .0125, ZPL);   // felpa
  LP.caja(mat.acero, .05, .03, .04, -.25, .025, ZPL - .12).caja(mat.acero, .05, .03, .04, -.1, .025, ZPL + .2).caja(mat.blanco, .05, .03, .04, .262, .025, ZPL);   // topes y bloque del brazo
  LP.cil(mat.rojo, .006, .02, -.25, .05, ZPL + .1, 'y', 8).cil(mat.rojo, .006, .02, .2, .05, ZPL + .2, 'y', 8);
  for (const sx of [-1, 1]) LP.caja(mat.aceroOsc, .04, .03, .09, sx * .2, -.005, .035);
  LP.tubo(m.mangAzul, [[-.11, -.02, ZPL - .075], [-.05, -.06, ZPL], [.11, -.02, ZPL + .075]], .006, 12).tubo(mat.amarillo, [[.11, -.02, ZPL - .075], [.02, -.07, ZPL - .02], [-.11, -.02, ZPL + .075]], .006, 12);
  const partesPlato = LP.en(plato);

  /* ── Conjunto caliente: portaplaca, heat plate y nervadura. Sube y baja ── */
  const cal = P.grupo('caliente', g, { din: true }); cal.position.set(0, Y_REP, ZN);
  const mNerv = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: .6, metalness: .4, emissive: new THREE.Color('#ff5a14'), emissiveIntensity: .5 });
  const LN = new Lote();
  for (const sz of [-1, 1]) LN.placa(mNerv, P.formaMarco(.4, .138, .028, .008), .011, 0, .001, sz * .08, .0008);
  const nerv = LN.en(cal, { sombra: false })[0];
  const LC = new Lote();
  LC.caja(m.cafe, .5, .016, .38, 0, .02, 0);                                                            // heat plate
  LC.caja(m.fibra, .52, .02, .4, 0, .04, 0);                                                            // aislante
  LC.caja(m.cafeOsc, .94, .03, .44, 0, .065, -.02).caja(m.cafeOsc, .9, .2, .42, 0, .17, -.02);       // portaplaca
  LC.cil(m.laton, .022, .45, -.12, .17, .212, 'x', 12).cil(mat.inox, .007, .26, .23, .17, .212, 'x', 8); // cilindro horizontal
  LC.tubo(m.fibra, [[-.44, .06, .2], [-.2, .035, .215], [0, .05, .21], [.22, .03, .215], [.44, .06, .2]], .011, 20);   // cables de resistencia
  LC.tubo(mat.hule, [[-.3, .2, .2], [-.12, .3, .228], [.14, .12, .226], [.36, .22, .2]], .01, 20);
  for (const x of [-.2, -.16, -.12]) LC.caja(m.rosa, .012, .026, .026, x, .262 + (x + .2) * .5, .222);
  for (const sx of [-1, 1]) LC.cil(mat.negro, .025, .62, sx * .3, .58, -.02, 'y', 12); LC.cil(mat.negro, .05, .62, 0, .58, -.02, 'y', 14);   // postes guía y cilindro central
  const partesCal = LC.en(cal);
  // mapa de calor de las seis zonas, pintado bajo la placa (cada cuadrante cae en las dos mitades, en espejo: supuesto)
  const texCalor = texturaLienzo(192, 256, (x, w, h) => x.clearRect(0, 0, w, h));
  const mapaCalor = new THREE.Mesh(new THREE.PlaneGeometry(.44, .34).rotateX(PI / 2), new THREE.MeshBasicMaterial({ map: texCalor, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  mapaCalor.position.y = .0115; mapaCalor.visible = false; cal.add(mapaCalor);
  u.anclasPlaca = {}; for (const z of ZONAS) { const a = new THREE.Object3D(); a.position.set(ZONA_XZ[z][0], 0, ZONA_XZ[z][1]); cal.add(a); u.anclasPlaca[z] = a; }

  /* ── Cepillo de 17 cardas sobre su carro ── */
  const cep = P.grupo('cepillo', g, { din: true }); cep.position.set(0, Y_CEP - .075, Z_CEP0);
  const rod = P.grupo('rodillo', cep, { din: true });
  const LR = new Lote(); LR.cil(mat.aceroOsc, .03, .52, 0, 0, 0, 'x', 10);
  for (let i = 0; i < 17; i++) LR.cil(m.alambre, .075, .0245, -.2288 + i * .0286, 0, 0, 'x', 18);
  const cardas = LR.en(rod);
  const LK = new Lote(); LK.caja(mat.aceroOsc, .96, .03, .05, 0, -.085, -.02).caja(mat.acero, .54, .1, .13, 0, -.07, -.14);
  for (const sx of [-1, 1]) LK.caja(mat.aceroOsc, .03, .12, .08, sx * .275, -.03, 0);
  LK.en(cep);

  /* ── Nido: sliders y bolsas del bladder (supuesto) ── */
  const nido = P.grupo('nido', g, { din: true });
  const sl = P.grupo('sliders', g, { din: true }); sl.position.set(0, YB - .008, ZN + .08);
  const LS = new Lote(); LS.caja(mat.acero, .4, .012, .022, 0, 0, .112); for (const sx of [-1, 1]) LS.caja(mat.acero, .022, .012, .13, sx * .243, 0, 0); LS.en(sl);
  const bol = P.grupo('bolsas', g, { din: true }); bol.position.set(0, YB - .004, ZN + .08);
  const LBo = new Lote(); LBo.cil(mat.hule, .017, .38, 0, .017, .108, 'x', 12); for (const sx of [-1, 1]) LBo.cil(mat.hule, .017, .12, sx * .236, .017, 0, 'z', 12); LBo.en(bol);
  bol.scale.set(1, .35, 1);
  u.anclasNido = {}; for (const z of ZONAS) { const a = new THREE.Object3D(); a.position.set(ZONA_XZ[z][0], YB + .03, ZN + ZONA_XZ[z][1]); g.add(a); u.anclasNido[z] = a; }

  /* ── Tablero con pantalla y torre ── */
  let tab = null;
  if (tablero) { tab = mundo.agregar(P.tablero({ ancho: .5, alto: .4, pedestal: 1.2, giro: -.5 }), g); tab.position.set(1.12, 0, .5); }
  const torre = mundo.agregar(P.torre({ alto: .3 }), g); torre.position.set(.5, 1.8, ZN);

  /* ── Puntos con nombre para anclar etiquetas ── */
  const punto = (padre, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); padre.add(o); return o; };
  u.partes = {
    plato: punto(plato, 0, .03, ZPL), nervadura: punto(cal, -.2, 0, .12), caliente: punto(cal, 0, .2, .2), cepillo: punto(cep, .1, .08, 0), nido: punto(g, -.26, YB + .02, ZN),
    bladder: punto(g, .236, YB + .04, ZN + .08), reductor: punto(g, .6, YP + .1, PIVZ), pantalla: punto(g, 1.12, 1.45, .5), plataforma: punto(g, 0, 0, 1.2), salida: punto(g, -.95, .95, .55), tanque: punto(g, .18, 2.0, -.86)
  };
  u.supuestos = ['doblez', 'sliders', 'bladder', 'recorrido del cepillo', 'zonas sobre la placa'];
  Object.assign(u, { id, plato, caliente: cal, cepillo: cep, rodillo: rod, nido, bolsas: bol, sliders: sl, tablero: tab, torre, mapaCalor, nervadura: nerv, visera: null, enCiclo: false, fase: 'reposo', vel: 1, girando: false, alFase: null, calorNerv: .5 });

  /* Calor de la nervadura. temps: { T1: °C | null } ; muertas: lista de zonas sin corriente */
  u.calor = (temps, { min, max = null, muertas = [], visible = true } = {}) => {
    mapaCalor.visible = !!temps && visible;
    if (!temps) return;
    const vals = ZONAS.map(z => temps[z]).filter(v => v != null);
    const media = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    u.calorNerv = media == null ? .3 : clamp(.25 + (media - (min - 100)) / 160, .15, 1.6); mNerv.emissiveIntensity = u.calorNerv;
    texCalor.repintar((x, w, h) => {
      x.clearRect(0, 0, w, h); const filas = [REJILLA[1], REJILLA[0], REJILLA[0], REJILLA[1]], cw = w / 3, ch = h / 4;
      filas.forEach((f, r) => f.forEach((z, c) => {
        const t = temps[z]; if (t == null && !muertas.includes(z)) return;
        const col = muertas.includes(z) ? 'rgb(96,100,106)' : css(colorTemp(t, min, max)), cx = c * cw + cw / 2, cy = r * ch + ch / 2;
        const gr = x.createRadialGradient(cx, cy, 3, cx, cy, cw * .7); gr.addColorStop(0, col); gr.addColorStop(.6, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        x.globalAlpha = .92; x.fillStyle = gr; x.fillRect(c * cw - 6, r * ch - 6, cw + 12, ch + 12); x.globalAlpha = 1;
      }));
    });
  };
  /* Pantalla de la máquina: renglones [nombre, valor, unidad] */
  u.pantalla = (titulo, renglones = []) => { if (!tab) return; tab.userData.pantalla((x, w, h) => {
    x.fillStyle = '#0e1b26'; x.fillRect(0, 0, w, h); x.fillStyle = '#9fd4ff'; x.font = `600 46px ${DISP}`; x.textBaseline = 'alphabetic'; x.fillText(titulo, 28, 62);
    renglones.forEach((r, i) => { const y = 132 + i * 78; x.fillStyle = '#7f95a8'; x.font = `400 34px ${DISP}`; x.textAlign = 'left'; x.fillText(r[0], 28, y); x.fillStyle = '#ffffff'; x.font = `600 56px ${DISP}`; x.textAlign = 'right'; x.fillText(`${r[1]} ${r[2] || ''}`, w - 28, y + 4); x.textAlign = 'left'; });
  }); };

  /* Rayos X: el conjunto caliente y el plato se vuelven de cristal para ver nervadura, contacto y bolsas */
  let rx = false; const opacos = [...partesCal, ...partesPlato].map(me => [me, me.material]);
  u.rayosX = on => { rx = !!on; for (const [me, mo] of opacos) { me.material = rx ? m.fantasma : mo; me.castShadow = !rx; } return rx; };
  u.enRayosX = () => rx;

  /* Poses fijas, para estudiar un instante del ciclo */
  const ponPlato = k => { plato.rotation.x = lerp(R0, R1, k); };
  const ponBolsas = k => { bol.scale.set(1 - .035 * k, lerp(.35, 1.75, k), 1 - .05 * k); sl.scale.set(1 - .03 * k, 1, 1 - .04 * k); };
  u.pose = nombre => {
    ponPlato(0); cal.position.y = Y_REP; cep.position.z = Z_CEP0; ponBolsas(0); u.girando = false; mNerv.emissiveIntensity = u.calorNerv;
    const v = u.visera;
    if (nombre === 'volteo') ponPlato(1);
    if (nombre === 'fusion') { cal.position.y = Y_FUS; mNerv.emissiveIntensity = u.calorNerv * 2.2; }
    if (nombre === 'cepillo') { cal.position.y = Y_CEP; cep.position.z = lerp(Z_CEP0, Z_CEP1, .55); u.girando = true; }
    if (nombre === 'sellado') ponBolsas(1);
    if (v) {
      if (nombre === 'reposo' || nombre === 'volteo') { enPlato(v); v.userData.plegar(0); }
      else { enNido(v); v.userData.plegar(nombre === 'sellado' || nombre === 'cepillo' || nombre === 'libre' ? 1 : 0); }
    }
    u.fase = nombre; return g;
  };
  const enPlato = v => { plato.add(v); v.position.set(0, .0235, ZPL); v.rotation.set(PI, 0, 0); };
  const enNido = v => { nido.add(v); v.position.set(0, YB, ZN); v.rotation.set(0, 0, 0); };
  /* Pone una visera abierta sobre el plato, con la tela hacia arriba */
  u.cargar = (opciones = {}) => { if (u.visera) u.visera.removeFromParent(); const v = crearVisera(opciones); u.visera = v; enPlato(v); v.userData.plegar(0); return v; };
  u.soltar = () => { const v = u.visera; u.visera = null; return v; };

  /* El ciclo completo. receta: { melt, seal } en segundos (de privado/). Devuelve la visera cerrada.
     alFase(nombre, { supuesto }) avisa cada paso para que la página lo rotule. */
  u.ciclo = async ({ receta = {}, gapMm = 0, tela } = {}) => {
    if (u.enCiclo) return null; u.enCiclo = true;
    const fase = (n, d = {}) => { u.fase = n; if (u.alFase) u.alFase(n, d); };
    const A = (dur, paso, curva = 'io') => mundo.animar({ dur: dur / u.vel, curva, paso });
    const esp = s => mundo.esperar(s / u.vel);
    const melt = clamp(receta.melt || 1.2, .4, 3), seal = clamp(receta.seal || 3, 1, 6);
    try {
      const v = u.visera || u.cargar({ tela }); v.userData.gap(0); v.userData.plegar(0); v.userData.brillo(0);
      fase('carga'); await esp(.9);
      fase('giro'); await A(.8, e => ponPlato(e));
      enNido(v);
      fase('regreso'); await A(1.2, e => ponPlato(1 - e));
      fase('baja'); await A(1.2, e => { cal.position.y = lerp(Y_REP, Y_FUS, e); });
      fase('fusion', { seg: melt }); torre.userData.poner?.('ambar');
      await A(melt + .6, e => { const k = Math.sin(Math.min(1, e * 1.6) * PI / 2); mNerv.emissiveIntensity = u.calorNerv * (1 + 1.6 * k); v.userData.brillo(k); }, 'lineal');
      fase('sube'); await A(.8, e => { cal.position.y = lerp(Y_FUS, Y_REP, e); mNerv.emissiveIntensity = u.calorNerv * (2.6 - 1.6 * e); });
      const sello = (async () => {
        fase('cierre', { supuesto: true });
        await A(1.2, e => { v.userData.plegar(e); v.userData.brillo(1 - e * .6); sl.scale.set(1 - .03 * e, 1, 1 - .04 * e); });
        v.userData.gap(gapMm);
        fase('sellado', { seg: seal, supuesto: true });
        await A(.7, e => ponBolsas(e)); await A(seal, e => v.userData.brillo(.4 * (1 - e)), 'lineal'); await A(.6, e => ponBolsas(1 - e));
      })();
      const limpia = (async () => {
        await esp(.6); fase('cepillo');
        await A(.45, e => { cal.position.y = lerp(Y_REP, Y_CEP, e); }); u.girando = true;
        await A(2, e => { cep.position.z = lerp(Z_CEP0, Z_CEP1, e); }); await A(2, e => { cep.position.z = lerp(Z_CEP1, Z_CEP0, e); });
        u.girando = false; await A(.45, e => { cal.position.y = lerp(Y_CEP, Y_REP, e); });
      })();
      await Promise.all([sello, limpia]);
      torre.userData.poner?.('verde'); fase('libre', { supuesto: true });
      u.visera = null; return v;
    } finally { u.enCiclo = false; }
  };
  u.actualizar = dt => { if (u.girando) rod.rotation.x += 18.3 * dt * u.vel; };
  return g;
}

/* Tres viseras devueltas sobre una mesa: buena de referencia, abierta por el canto y cerrada con plástico suelto */
export function viseraCerrada({ tela, gapMm = 0 } = {}) { const v = crearVisera({ tela }); v.userData.plegar(1); v.userData.gap(gapMm); return v; }
