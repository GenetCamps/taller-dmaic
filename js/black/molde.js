/* Caso Black. El molde en corte, con la puerta dentro y sus seis ajustes.
   Geometría: X a lo ancho de la puerta, Y arriba, Z a lo largo. La cara de corte queda en z = 0 y mira a +z.
   Las medidas generales salen de la ficha interna de la máquina; los niveles de cada ajuste llegan del modelo
   (privado/). El movimiento de los ajustes se dibuja exagerado EX veces para que se vea desde la mesa. */
import * as THREE from 'three';
import * as P from '../kit/piezas.js';
import { mat, pintado, plastico, mate } from '../kit/materiales.js';

export const EX = 8;                      // exageración del movimiento de los ajustes
const L = 1.05;                           // largo de la rebanada de molde que se muestra
const ALZA = .24;                         // cuánto sube la tapa al abrir
const Y_TAPA = .391;                      // altura de cierre del tambor sobre la placa de moldes
const SEG = 14;                           // tramos del gasket a lo largo

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .25, ...o });
/* color de dibujo de cada ajuste: apagado en reposo, encendido al elegirlo */
export const TINTE = { platina: '#3fae5a', regleta: '#e2c21e', cercha: '#d8343a', panza: '#8fa3b8', gonogo: '#b06fd0', anchos: '#2aa39a' };

export function crearMolde(mundo, { modelo }) {
  const g = P.grupo('molde'), u = g.userData;
  const F = modelo.F, idx = id => modelo.idFactor(id);
  const medio = i => (F[i].bajo + F[i].alto) / 2;
  const valores = F.map((f, i) => medio(i));
  const vis = valores.slice();            // lo que se dibuja (persigue a valores)
  const M = {};                           // materiales propios de cada ajuste (se encienden)
  for (const id of Object.keys(TINTE)) M[id] = std(new THREE.Color(TINTE[id]).lerp(new THREE.Color('#9aa3ad'), .35), { roughness: .5, metalness: .3, emissive: TINTE[id], emissiveIntensity: 0 });
  const mAl = std('#c3c9cf', { metalness: .7, roughness: .38 }), mAcero = std('#8c949d', { metalness: .6, roughness: .45 }), mOsc = std('#4a5058', { metalness: .5, roughness: .5 });
  const mCuerpo = std('#aab1b8', { metalness: .35, roughness: .6 }), mBlock = std('#5f8f93', { metalness: .3, roughness: .55 }), mBot = std('#58b06a', { metalness: .3, roughness: .5 });
  const mMicarta = std('#7f7a45', { metalness: .05, roughness: .8 }), mNaranja = pintado('#d9692a', { rugosidad: .5, metal: .3 });
  const mLamina = std('#dfe4e8', { metalness: .85, roughness: .28 }), mLiner = std('#f6f7f5', { metalness: 0, roughness: .35 });
  const mGasket = std('#6d737b', { metalness: 0, roughness: .85 }), mGasketMal = std('#d8343a', { metalness: 0, roughness: .7, emissive: '#d8343a', emissiveIntensity: .55 });
  const mEspuma = std('#f0dfa2', { metalness: 0, roughness: .95 }), mFuga = std('#e9c95a', { metalness: 0, roughness: .9 });
  const mFlecha = new THREE.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: 0, depthTest: false });
  const mLaina = std('#7fb08a', { metalness: .4, roughness: .5 });

  const din = n => P.grupo(n, g, { din: true });
  const cz = -L / 2;                       // centro en z de todo lo que corre a lo largo
  const caja = (w, h, d, m, x, y, z, padre) => P.caja(w, h, d, m, x, y, z, padre);
  g.userData.din = true;

  /* ── banco y placa de moldes (lo fijo) ── */
  const fijo = P.grupo('fijo', g);
  caja(1.24, .02, L + .12, mAcero, 0, -.01, cz, fijo);                                   // placa de moldes
  for (const s of [-1, 1]) {
    caja(.2, .04, L, mCuerpo, s * .345, .02, cz, fijo);                                  // base inferior
    caja(.075, .225, L, mCuerpo, s * .2975, .1525, cz, fijo);                            // cuerpo lateral bajo la regleta
    for (const z of [-.14, -.52, -.9]) {                                                 // blocks con su guía
      caja(.085, .3, .1, mBlock, s * .392, .19, z, fijo);
      caja(.03, .05, .06, mOsc, s * .345, .3, z, fijo);                                  // activador (eslabón a la vista)
    }
    for (const z of [.02 - .06, -L + .04]) caja(.036, .267 + .13, .036, mAcero, s * .56, .1985, z, fijo);   // postes del pallet
  }
  caja(.5, .02, L, mCuerpo, 0, .01, cz, fijo);                                            // piso de la cavidad

  /* ── panza: el fondo central que sube o baja ── */
  const panza = din('panza');
  { const f = new THREE.Shape(); f.moveTo(-.165, 0); f.lineTo(.165, 0); f.lineTo(.15, .215); f.lineTo(-.15, .215); f.closePath();
    const geo = new THREE.ExtrudeGeometry(f, { depth: L, bevelEnabled: false }).translate(0, 0, -L);
    const m = new THREE.Mesh(geo, M.panza); m.castShadow = m.receiveShadow = true; panza.add(m); }
  const panzaLainas = caja(.3, .012, L, mLaina, 0, -.004, cz, panza);

  /* ── go no go: la pared que abre o cierra la cavidad del dique ── */
  const gng = [-1, 1].map(s => { const p = din('gonogo'); caja(.022, .14, L, M.gonogo, 0, .16, cz, p); p.userData.s = s; return p; });

  /* ── regleta con sus lainas ── */
  const reg = [-1, 1].map(s => { const p = din('regleta'); caja(.05, .022, L, M.regleta, 0, -.011, cz, p); p.userData.lainas = caja(.05, .02, L, mLaina, 0, -.032, cz, p); p.position.x = s * .2435; p.userData.s = s; return p; });

  /* ── cercha: entra o sale por sus ranuras ── */
  const cer = [-1, 1].map(s => { const p = din('cercha'); caja(.062, .011, L, M.cercha, 0, 0, cz, p);
    for (const z of [-.2, -.52, -.84]) caja(.016, .013, .05, mOsc, s * .012, .001, z, p);   // ranuras con su tornillo
    p.userData.s = s; return p; });

  /* ── brazo con micarta: el cierre de anchos ── */
  const bra = [-1, 1].map(s => { const p = din('anchos');
    caja(.03, .1, L, mOsc, s * .03, .05, cz, p); caja(.015, .082, L, mMicarta, s * .0075, .045, cz, p);
    caja(.012, .1, L, M.anchos, s * .051, .05, cz, p);                                     // tira de color para ubicar el ajuste
    p.userData.s = s; return p; });
  const bot = [];                                                                          // botadores: suben y bajan con la tapa
  for (const s of [-1, 1]) for (const z of [-.14, -.52, -.9]) { const b = din('botador'); P.cil(.014, .014, .07, mBot, 0, .035, 0, b, 12); P.cil(.026, .026, .014, mBot, 0, .075, 0, b, 14); b.position.set(s * .392, .34, z); bot.push(b); }

  /* ── tapa, lainas y platina ── */
  const tapa = din('tapa');
  caja(1.24, .022, L + .12, mOsc, 0, .011, cz, tapa);
  for (const z of [-.2, -.85]) caja(1.2, .05, .06, mNaranja, 0, .047, z, tapa);            // costillas del tambor
  const platina = P.grupo('platina', tapa, { din: true });
  caja(.5, .03, L - .06, M.platina, 0, .015, cz, platina);
  const lainas = [0, 1, 2, 3, 4, 5, 6, 7].map(i => caja(.44, .0034, L - .12, mLaina, 0, 0, cz, tapa));
  const suple = caja(.46, .02, L - .1, mAl, 0, 0, cz, tapa);                                // suplemento fijo entre tapa y lainas

  /* ── la puerta: lámina, espuma, liner y gasket ── */
  const lamina = din('lamina');
  caja(.5, .005, L, mLamina, 0, -.0025, cz, lamina);
  for (const s of [-1, 1]) { caja(.005, .046, L, mLamina, s * .2475, -.023, cz, lamina); caja(.022, .004, L, mLamina, s * .237, -.046, cz, lamina); }
  const liner = din('liner');
  const linerCentro = caja(.31, .006, L, mLiner, 0, 0, cz, liner);
  const dique = [-1, 1].map(s => { const d = P.grupo('dique', liner, { din: true });
    const pi = caja(.006, .1, L, mLiner, s * .158, 0, cz, d), fo = caja(.05, .006, L, mLiner, s * .18, 0, cz, d), pe = caja(.006, .1, L, mLiner, s * .204, 0, cz, d), al = caja(.034, .005, L, mLiner, s * .222, 0, cz, d);
    Object.assign(d.userData, { s, pi, fo, pe, al }); return d; });
  const espuma = din('espuma');
  const espCentro = caja(.488, 1, L - .004, mEspuma, 0, .5, cz, null); espCentro.geometry.translate(0, 0, 0); espuma.add(espCentro);
  const espDique = [-1, 1].map(s => { const m = caja(.04, 1, L - .004, mEspuma, s * .181, .5, cz, espuma); return m; });
  espuma.visible = false;
  const gasket = [-1, 1].map(s => { const p = din('gasket'); p.userData.s = s; p.userData.tramos = [];
    for (let i = 0; i < SEG; i++) { const t = P.grupo('tramo', p, { din: true }), z = -(i + .5) * L / SEG;
      const a = caja(.026, 1, L / SEG - .002, mGasket, 0, .5, 0, t), b = caja(.01, .6, L / SEG - .002, mGasket, s * .016, .45, 0, t);
      t.position.z = z; t.userData = { a, b, din: true, d: 0, dObj: 0 }; p.userData.tramos.push(t); }
    return p; });
  const fuga = [-1, 1].map(s => { const m = caja(.016, .02, 1, mFuga, 0, 0, 0, g); m.visible = false; m.userData.din = true; return m; });

  /* ── flechas de presión de la espuma ── */
  const flechas = din('flechas');
  const flecha = (x, y, rz, tam = 1) => { const f = P.grupo('f', flechas, { din: true });
    const a = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .05, 8).translate(0, .025, 0), mFlecha), b = new THREE.Mesh(new THREE.ConeGeometry(.016, .032, 10).translate(0, .066, 0), mFlecha);
    a.renderOrder = b.renderOrder = 20; f.add(a, b); f.position.set(x, y, .012); f.rotation.z = rz; f.userData.tam = tam; f.userData.din = true; return f; };
  const fl = { arriba: [flecha(-.1, .27, 0), flecha(.1, .27, 0)], abajo: [flecha(0, .27, Math.PI)], lados: [flecha(-.19, .285, Math.PI / 2), flecha(.19, .285, -Math.PI / 2)] };

  /* ── anclas para la interfaz ── */
  const ancla = n => { const o = new THREE.Object3D(); o.name = n; g.add(o); return o; };
  const A = { platina: ancla('platina'), regleta: ancla('regleta'), cercha: ancla('cercha'), panza: ancla('panza'), gonogo: ancla('gonogo'), anchos: ancla('anchos'),
    gasket: ancla('gasket'), lado: ancla('lado'), dique: ancla('dique'), espesor: ancla('espesor'), centro: ancla('centro') };
  A.centro.position.set(0, .2, 0);

  /* ── estado ── */
  const E = { k: 0, kObj: 0, f: 0, capas: 0, capasObj: 0, espumada: false, defecto: 0, defectoObj: 0, presion: 0, sel: null, malLado: 1 };
  const e = id => (vis[idx(id)] - medio(idx(id))) / 1000 * EX;         // desplazamiento dibujado, en metros
  const suave = (a, b, dt, v = 9) => a + (b - a) * Math.min(1, dt * v);

  function acomodar(dt, t) {
    for (let i = 0; i < vis.length; i++) vis[i] = Math.abs(valores[i] - vis[i]) < 1e-4 ? valores[i] : suave(vis[i], valores[i], dt, 10);
    E.k += Math.max(-dt * 1.15, Math.min(dt * 1.15, E.kObj - E.k));
    E.capas = suave(E.capas, E.capasObj, dt, 6); E.defecto = suave(E.defecto, E.defectoObj, dt, 3);
    const k = E.k, kk = k * k * (3 - 2 * k), abierto = 1 - kk, ePl = e('platina'), eRe = e('regleta'), eCe = e('cercha'), ePa = e('panza'), eGn = e('gonogo'), eAn = e('anchos') / 2;

    // tapa, lainas y platina
    const yTapa = Y_TAPA + ALZA * abierto; tapa.position.y = yTapa;
    const iPl = idx('platina'), nL = Math.round((vis[iPl] - F[iPl].bajo) / (F[iPl].alto - F[iPl].bajo) * 4) + 2, altoPl = .055 + ePl;      // de la tapa a la cara de la platina
    suple.position.y = -.01; platina.position.y = -altoPl;
    const hueco = altoPl - .03 - .02;
    lainas.forEach((m, i) => { m.visible = i < nL; m.position.y = -.02 - (i + .5) * hueco / nL; m.scale.y = Math.max(.3, hueco / nL / .0034 * .8); });
    const yPlatina = yTapa - altoPl;

    // regleta, panza, go no go
    const yR = .262 + eRe;
    reg.forEach(p => { p.position.y = yR; p.userData.lainas.scale.y = Math.max(.15, (.012 + eRe + .008) / .02); p.userData.lainas.position.y = -.022 - p.userData.lainas.scale.y * .01; });
    panza.position.y = .02 + ePa; panzaLainas.scale.y = Math.max(.2, 1 + ePa / .012); const yPanza = .235 + ePa;
    const anchoCav = .0145 * 2.6 + eGn;                                                    // cavidad del dique, dibujada
    gng.forEach(p => { p.position.x = p.userData.s * (.158 + anchoCav + .02); });

    // puerta
    const yReposo = yR + .03 + .005 + .046, yLam = Math.min(yReposo, yPlatina) + E.capas * .16 * abierto;
    lamina.position.y = yLam;
    const hG = Math.max(.012, Math.min(.03, (yLam - E.capas * .16 * abierto) - .046 - .005 - yR));
    const yAla = yR + hG + .0025;
    linerCentro.position.y = yPanza + .003;
    dique.forEach(d => { const { s, pi, fo, pe, al } = d.userData, yF = .178 + ePa * .4, xe = s * (.158 + anchoCav - .006);
      fo.position.set(s * (.158 + anchoCav / 2 - .003), yF, cz); fo.scale.x = Math.max(.3, anchoCav / .05);
      pi.position.y = (yF + yPanza) / 2; pi.scale.y = Math.max(.1, (yPanza - yF + .006) / .1);
      pe.position.set(xe, (yF + yAla) / 2, cz); pe.scale.y = Math.max(.1, (yAla - yF + .005) / .1);
      al.position.set((xe + s * .246) / 2, yAla, cz); al.scale.x = Math.abs(s * .246 - xe) / .034; });
    // espuma: crece desde el liner hasta la lámina
    espuma.visible = E.f > .01;
    if (espuma.visible) { const y0 = yPanza + .006, h = Math.max(.004, (yLam - .005 - y0) * E.f); espCentro.position.y = y0 + E.capas * .07 * abierto; espCentro.scale.y = h; espCentro.geometry.boundingSphere || espCentro.geometry.computeBoundingSphere();
      espCentro.position.y += h / 2 - .5 * 0; espCentro.position.y = y0 + h / 2 + E.capas * .07 * abierto;
      espDique.forEach((m, i) => { const s = i ? 1 : -1, yF = .181 + ePa * .4, hh = Math.max(.004, (y0 - yF + .01) * Math.min(1, E.f * 2)); m.scale.y = hh; m.position.set(s * (.158 + anchoCav / 2 - .003), yF + hh / 2 + E.capas * .07 * abierto, cz); m.scale.x = Math.max(.2, (anchoCav - .012) / .04); }); }

    // gasket: sentado en la regleta; donde el molde no contiene, la espuma lo saca
    gasket.forEach(p => { const s = p.userData.s; p.position.set(s * .232, yR, 0);
      p.userData.tramos.forEach((tr, i) => { const malo = s === E.malLado && i < Math.round(E.defecto * SEG) ? 1 : 0; tr.userData.d = suave(tr.userData.d, malo, dt, 5);
        const d = tr.userData.d; tr.scale.y = hG * (1 + d * .25); tr.position.x = s * d * .017; tr.position.y = d * .004; tr.rotation.z = -s * d * .22 * (1 + .25 * Math.sin(i * 1.7));
        const m = d > .5 ? mGasketMal : mGasket; if (tr.userData.a.material !== m) { tr.userData.a.material = m; tr.userData.b.material = m; } }); });
    fuga.forEach((m, i) => { const s = i ? 1 : -1, n = s === E.malLado ? Math.round(E.defecto * SEG) : 0; m.visible = n > 0 && E.f > .9; if (m.visible) { const largo = n * L / SEG; m.scale.z = largo; m.position.set(s * .262, yR + hG * .8, -largo / 2); } });

    // cercha y brazos
    cer.forEach(p => { const s = p.userData.s; p.position.set(s * (.285 - eCe - .004 * abierto * 0), yR + .012, 0); });
    bra.forEach(p => { const s = p.userData.s; p.position.set(s * (.252 + eAn + .03 * abierto), yR + .02, 0); });
    bot.forEach(b => { b.position.y = Math.min(.34, yTapa - .089); });

    // flechas de presión
    const pr = E.presion; mFlecha.opacity = pr * (.75 + .25 * Math.sin(t * 6));
    flechas.visible = pr > .02;
    if (flechas.visible) { const yM = (yPanza + yLam) / 2, pul = 1 + .12 * Math.sin(t * 6);
      fl.arriba.forEach(f => { f.position.y = yM + .005; f.scale.setScalar(pul); }); fl.abajo.forEach(f => { f.position.y = yM - .005; f.scale.setScalar(pul); });
      fl.lados.forEach((f, i) => { const s = i ? 1 : -1; f.position.set(s * .15, yAla - .018, .012); f.scale.setScalar(pul * (s === E.malLado ? 1 + E.defectoObj * .9 : 1)); }); }

    // anclas
    A.platina.position.set(-.2, yPlatina + .015, 0); A.regleta.position.set(-.2435, yR - .012, 0); A.cercha.position.set(.3, yR + .012, 0); A.panza.position.set(0, .12 + ePa, 0);
    A.gonogo.position.set(.158 + anchoCav + .02, .16, 0); A.anchos.position.set(-(.252 + eAn + .045 + .03 * abierto), yR + .07, 0);
    A.gasket.position.set(.238, yR + hG / 2, 0); A.lado.position.set(-.25, yLam - .023, 0); A.dique.position.set(-(.158 + anchoCav / 2), .2, 0); A.espesor.position.set(.08, (yPanza + yLam) / 2, 0);
  }
  u.actualizar = (dt, t) => acomodar(dt, t);
  acomodar(1, 0);

  /* ── lo que usa la página ── */
  const oyentes = new Set(), avisar = por => oyentes.forEach(fn => fn(api, por));
  const paso = i => { const r = F[i].alto - F[i].bajo; return r >= 4 ? 1 : r >= 3 ? .5 : .5; };
  const api = {
    g, anclas: A, valores, EX, L,
    get estado() { return E.k > .98 ? 'cerrado' : E.k < .02 ? 'abierto' : 'moviendo'; },
    get espumada() { return E.espumada; },
    paso,
    poner(i, v, { silencio = false } = {}) { const f = F[i]; v = Math.max(f.bajo, Math.min(f.alto, Math.round(v / .25) * .25)); if (v === valores[i]) return false; valores[i] = v; if (E.espumada) api.puertaNueva(); if (!silencio) avisar('ajuste'); return true; },
    ponerTodo(vs, o) { let c = false; vs.forEach((v, i) => { c = api.poner(i, v, { silencio: true }) || c; }); if (c && !(o && o.silencio)) avisar('ajuste'); },
    codificado: () => valores.map((v, i) => modelo.cod(i, v)),
    puertaNueva() { E.espumada = false; E.f = 0; E.defectoObj = 0; E.defecto = 0; E.presion = 0; avisar('puerta'); },
    resaltar(id) { E.sel = id; for (const k of Object.keys(M)) M[k].emissiveIntensity = k === id ? .85 : 0; },
    capas(on) { E.capasObj = on ? 1 : 0; },
    abrir() { E.kObj = 0; E.presion = 0; avisar('abrir'); return mundo.esperar(1); },
    /* Cierra, espuma y devuelve lo que predice el modelo para estos seis valores */
    async cerrar({ rapido = false, fraccion = null } = {}) {
      if (E.espumada) api.puertaNueva();
      const res = modelo.evaluar(api.codificado());
      E.capasObj = 0; E.kObj = 1; avisar('cerrando');
      await mundo.esperar(rapido ? .5 : 1.05);
      await mundo.animar({ dur: rapido ? .5 : 1.5, curva: 'io', paso: q => { E.f = q; E.presion = Math.sin(Math.PI * Math.min(1, q * 1.05)) * .6 + q * .4; } });
      E.espumada = true; E.defectoObj = fraccion != null ? fraccion : 0; E.malLado = 1;
      await mundo.esperar(rapido ? .25 : .7);
      await mundo.animar({ dur: .5, paso: q => { E.presion = 1 - q * .65; } });
      avisar('cerrado'); return res;
    },
    defecto(fr) { E.defectoObj = Math.max(0, Math.min(1, fr)); },
    alCambiar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
    /* piezas que se pueden tomar con la mano: [objeto, id del ajuste, eje, sentido] */
    asas: () => [[platina, 'platina', 'y', -1], ...reg.map(p => [p, 'regleta', 'y', 1]), ...cer.map(p => [p, 'cercha', 'x', -p.userData.s]), [panza, 'panza', 'y', 1], ...gng.map(p => [p, 'gonogo', 'x', p.userData.s]), ...bra.map(p => [p, 'anchos', 'x', p.userData.s])]
  };
  return api;
}
