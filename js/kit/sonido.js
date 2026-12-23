/* Kit 3D de la academia. Sonido de planta generado con Web Audio, sin archivos.
   Ambiente por capas (nave, extractor, banda, aire) y efectos sueltos (prensa, golpe, neumático, bien, mal, clic, tic...).
   El navegador solo deja sonar después de un gesto del usuario: con auto: true se activa solo en el primer clic o tecla.

     const sonido = crearSonido({ volumen: .6 });
     sonido.ambiente('extractor', .8, { seg: 2 });     // sube la capa del extractor en 2 s
     sonido.tocar('prensa', { bajar: .9, sostener: 1.2, subir: .9 });
     sonido.silencio = true;                           // mudo
   No depende de ningún otro módulo del kit ni del DOM de la página. */

const TAU = Math.PI * 2;
const bufs = new WeakMap();
function ruido(ctx, tipo = 'blanco') {
  let m = bufs.get(ctx); if (!m) bufs.set(ctx, m = {});
  if (m[tipo]) return m[tipo];
  const n = Math.floor(ctx.sampleRate * 2.5), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let s = 22222, ult = 0, b0 = 0, b1 = 0, b2 = 0; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) {
    const w = r();
    if (tipo === 'cafe') { ult = (ult + .02 * w) / 1.02; d[i] = ult * 3.5; }
    else if (tipo === 'rosa') { b0 = .99765 * b0 + w * .0990460; b1 = .96300 * b1 + w * .2965164; b2 = .57000 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .22; }
    else d[i] = w;
  }
  // empalme suave para que el bucle no truene
  const f = Math.floor(ctx.sampleRate * .05); for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
  return (m[tipo] = b);
}
const fuente = (ctx, tipo, bucle = true) => { const s = ctx.createBufferSource(); s.buffer = ruido(ctx, tipo); s.loop = bucle; return s; };
const gan = (ctx, v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
const filtro = (ctx, tipo, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; };
const osc = (ctx, tipo, f) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; return o; };
/* Envolvente: lista de [tiempo relativo, valor] */
function env(p, t0, pts) { p.cancelScheduledValues(t0); p.setValueAtTime(Math.max(1e-4, pts[0][1]), t0 + pts[0][0]); for (let i = 1; i < pts.length; i++) p.exponentialRampToValueAtTime(Math.max(1e-4, pts[i][1]), t0 + pts[i][0]); }
function tono(ctx, d, t, { tipo = 'sine', f = 440, f1 = null, dur = .1, vol = .3, ataque = .004, fl = null }) {
  const o = osc(ctx, tipo, f), g = gan(ctx, 0); if (f1) { o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); }
  env(g.gain, t, [[0, 1e-4], [ataque, vol], [dur, 1e-4]]);
  if (fl) { const b = filtro(ctx, 'lowpass', fl); o.connect(b); b.connect(g); } else o.connect(g);
  g.connect(d); o.start(t); o.stop(t + dur + .03);
}
function soplo(ctx, d, t, { tipo = 'blanco', filtroTipo = 'bandpass', f = 1500, f1 = null, q = 1, dur = .3, vol = .3, ataque = .006 }) {
  const s = fuente(ctx, tipo), b = filtro(ctx, filtroTipo, f, q), g = gan(ctx, 0);
  if (f1) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); }
  env(g.gain, t, [[0, 1e-4], [ataque, vol], [dur, 1e-4]]);
  s.connect(b); b.connect(g); g.connect(d); s.start(t, (t * 1.37) % 2); s.stop(t + dur + .05);
}

/* Efectos: fn(ctx, destino, t0, opciones) → duración en segundos */
export const EFECTOS = {
  clic(ctx, d, t) { soplo(ctx, d, t, { filtroTipo: 'highpass', f: 2600, dur: .022, vol: .16, ataque: .001 }); tono(ctx, d, t, { f: 1700, f1: 1150, dur: .03, vol: .1, ataque: .001 }); return .05; },
  tic(ctx, d, t, { alto = true } = {}) { tono(ctx, d, t, { f: alto ? 2500 : 1900, dur: .014, vol: .16, ataque: .001 }); soplo(ctx, d, t, { f: 3400, q: 3, dur: .012, vol: .1, ataque: .001 }); return .03; },
  bien(ctx, d, t) { tono(ctx, d, t, { tipo: 'triangle', f: 660, dur: .13, vol: .2 }); tono(ctx, d, t + .11, { tipo: 'triangle', f: 990, dur: .22, vol: .2 }); return .36; },
  mal(ctx, d, t) { tono(ctx, d, t, { tipo: 'square', f: 196, dur: .3, vol: .11, fl: 900 }); tono(ctx, d, t, { tipo: 'square', f: 185, dur: .3, vol: .11, fl: 900 }); return .32; },
  aviso(ctx, d, t) { tono(ctx, d, t, { tipo: 'triangle', f: 784, dur: .16, vol: .16 }); tono(ctx, d, t + .2, { tipo: 'triangle', f: 784, dur: .16, vol: .16 }); return .4; },
  alarma(ctx, d, t, { veces = 3 } = {}) { for (let i = 0; i < veces; i++) { tono(ctx, d, t + i * .46, { tipo: 'square', f: 880, dur: .2, vol: .09, fl: 1800 }); tono(ctx, d, t + i * .46 + .22, { tipo: 'square', f: 660, dur: .2, vol: .09, fl: 1800 }); } return veces * .46; },
  campana(ctx, d, t) { [523.25, 659.25, 783.99].forEach((f, i) => { tono(ctx, d, t + i * .16, { f, dur: 1.5, vol: .13, ataque: .005 }); tono(ctx, d, t + i * .16, { f: f * 2.01, dur: .7, vol: .035, ataque: .005 }); }); return 1.9; },
  escaner(ctx, d, t) { tono(ctx, d, t, { f: 1320, dur: .075, vol: .14, ataque: .002 }); return .09; },
  pop(ctx, d, t) { tono(ctx, d, t, { f: 420, f1: 860, dur: .06, vol: .16, ataque: .002 }); return .07; },
  paso(ctx, d, t) { soplo(ctx, d, t, { tipo: 'cafe', filtroTipo: 'lowpass', f: 260, dur: .07, vol: .28, ataque: .003 }); return .08; },
  vuelo(ctx, d, t, { dur = .9 } = {}) { const s = fuente(ctx, 'rosa'), b = filtro(ctx, 'bandpass', 280, .9), g = gan(ctx, 0); b.frequency.setValueAtTime(280, t); b.frequency.exponentialRampToValueAtTime(1500, t + dur * .5); b.frequency.exponentialRampToValueAtTime(360, t + dur); env(g.gain, t, [[0, 1e-4], [dur * .45, .3], [dur, 1e-4]]); s.connect(b); b.connect(g); g.connect(d); s.start(t); s.stop(t + dur + .05); return dur; },
  /* Escape de aire de un cilindro */
  neumatico(ctx, d, t, { dur = .42, vol = .3 } = {}) { soplo(ctx, d, t, { filtroTipo: 'bandpass', f: 3200, f1: 900, q: .8, dur, vol, ataque: .005 }); soplo(ctx, d, t, { filtroTipo: 'highpass', f: 5200, dur: dur * .5, vol: vol * .35, ataque: .003 }); return dur; },
  /* Golpe de cierre: platina contra molde */
  golpe(ctx, d, t, { vol = .8 } = {}) {
    tono(ctx, d, t, { f: 92, f1: 36, dur: .26, vol: vol * .9, ataque: .003 });
    soplo(ctx, d, t, { tipo: 'cafe', filtroTipo: 'lowpass', f: 520, dur: .09, vol: vol * .6, ataque: .002 });
    tono(ctx, d, t, { f: 742, dur: .42, vol: vol * .035, ataque: .002 }); tono(ctx, d, t, { f: 1138, dur: .3, vol: vol * .022, ataque: .002 });
    return .45;
  },
  /* ── Interfaz ── */
  /* Una lama de acero que entra o sale del riel */
  lama(ctx, d, t, { vol = 1, f = 1 } = {}) { soplo(ctx, d, t, { filtroTipo: 'bandpass', f: 1750 * f, q: 2.4, dur: .05, vol: .5 * vol, ataque: .002 }); tono(ctx, d, t, { tipo: 'triangle', f: 410 * f, f1: 330 * f, dur: .06, vol: .12 * vol, ataque: .002 }); return .06; },
  /* Cortina de acero que baja: motor, lamas y golpe contra el piso. dur: segundos hasta tocar el piso */
  cortinaBaja(ctx, d, t, { dur = .84 } = {}) {
    const n = Math.max(6, Math.round(dur * 17));
    for (let i = 0; i < n; i++) EFECTOS.lama(ctx, d, t + dur * .96 * Math.pow(i / n, .82), { vol: .5 + .5 * i / n, f: .86 + ((i * 7) % 5) * .07 });
    tono(ctx, d, t, { tipo: 'sawtooth', f: 118, f1: 150, dur, vol: .13, ataque: .05, fl: 900 }); soplo(ctx, d, t, { tipo: 'rosa', f: 520, q: .7, dur, vol: .28, ataque: .08 });
    EFECTOS.golpe(ctx, d, t + dur, { vol: .8 }); [523, 811, 1246].forEach((f, i) => tono(ctx, d, t + dur, { tipo: 'triangle', f, dur: .34 - i * .07, vol: .07 - i * .015, ataque: .002 }));
    for (let i = 0; i < 5; i++) EFECTOS.lama(ctx, d, t + dur + .05 + i * .045, { vol: .55 - i * .1, f: .8 + i * .04 });
    return dur + .5;
  },
  /* Y que sube: se suelta el seguro, corre y topa arriba */
  cortinaSube(ctx, d, t, { dur = 1.2 } = {}) {
    EFECTOS.lama(ctx, d, t, { vol: 1, f: .7 }); tono(ctx, d, t, { f: 170, f1: 80, dur: .12, vol: .4, ataque: .003 }); EFECTOS.neumatico(ctx, d, t + .02, { dur: .26, vol: .13 });
    const n = Math.max(7, Math.round(dur * 15)); for (let i = 1; i < n; i++) EFECTOS.lama(ctx, d, t + .1 + (dur - .1) * Math.pow(i / n, 1.12), { vol: .9 - .55 * i / n, f: .9 + ((i * 7) % 5) * .07 });
    tono(ctx, d, t + .08, { tipo: 'sawtooth', f: 132, f1: 176, dur: dur * .95, vol: .12, ataque: .08, fl: 950 }); soplo(ctx, d, t + .06, { tipo: 'rosa', f: 480, f1: 900, q: .7, dur: dur * .95, vol: .22, ataque: .1 });
    EFECTOS.lama(ctx, d, t + dur, { vol: .7, f: .6 }); return dur + .1;
  },
  /* Un escalón del logotipo. paso: 0 a 4 */
  escalon(ctx, d, t, { paso = 0 } = {}) { const f = [196, 246.94, 293.66, 369.99, 440][paso] || 196, u = paso === 4; tono(ctx, d, t, { tipo: 'triangle', f, dur: u ? 1.2 : .38, vol: u ? .3 : .22, ataque: .006 }); tono(ctx, d, t, { f: f * 2, dur: u ? .9 : .24, vol: .08, ataque: .006 }); soplo(ctx, d, t, { tipo: 'cafe', filtroTipo: 'lowpass', f: 480, dur: .06, vol: .3, ataque: .002 }); return u ? 1.2 : .4; },
  /* Un campo que crece o una vista que cambia */
  crece(ctx, d, t) { soplo(ctx, d, t, { tipo: 'rosa', f: 360, f1: 1500, q: .9, dur: .42, vol: .38, ataque: .16 }); tono(ctx, d, t, { f: 220, f1: 330, dur: .34, vol: .12, ataque: .06 }); return .45; },
  /* El color que recorre la maqueta */
  pinta(ctx, d, t, { dur = 2.4 } = {}) { soplo(ctx, d, t, { tipo: 'rosa', f: 420, f1: 2600, q: 1.1, dur, vol: .26, ataque: dur * .45 }); [293.66, 369.99, 440, 587.33].forEach((f, i) => tono(ctx, d, t + dur * (.2 + i * .22), { tipo: 'triangle', f, dur: .7, vol: .15, ataque: .02 })); return dur + .5; },
  /* Herramienta en su gancho */
  gancho(ctx, d, t) { tono(ctx, d, t, { tipo: 'triangle', f: 1240, f1: 1180, dur: .16, vol: .13, ataque: .002 }); tono(ctx, d, t + .03, { f: 2090, dur: .1, vol: .05, ataque: .002 }); soplo(ctx, d, t, { f: 2600, q: 2, dur: .025, vol: .18, ataque: .001 }); return .2; },
  /* Una hoja de papel sobre la mesa */
  hoja(ctx, d, t) { soplo(ctx, d, t, { f: 2100, f1: 3800, q: .8, dur: .15, vol: .2, ataque: .03 }); soplo(ctx, d, t + .1, { tipo: 'cafe', filtroTipo: 'lowpass', f: 600, dur: .06, vol: .28, ataque: .003 }); return .2; },
  /* Alguien pide sello: dos notas de timbre, claras y sin prisa */
  pide(ctx, d, t) { [[659.25, 0], [880, .17]].forEach(([f, r]) => { tono(ctx, d, t + r, { f, dur: .55, vol: .24, ataque: .004 }); tono(ctx, d, t + r, { f: f * 2.76, dur: .16, vol: .05, ataque: .002 }); }); return .75; },
  /* El sello de goma cae sobre el papel y se confirma */
  sello(ctx, d, t) { tono(ctx, d, t, { f: 190, f1: 68, dur: .16, vol: .7, ataque: .002 }); soplo(ctx, d, t, { tipo: 'cafe', filtroTipo: 'lowpass', f: 1100, dur: .07, vol: .8, ataque: .002 }); soplo(ctx, d, t + .13, { f: 1800, q: 1.2, dur: .05, vol: .12, ataque: .004 }); [587.33, 880].forEach((f, i) => tono(ctx, d, t + .2 + i * .1, { tipo: 'triangle', f, dur: .36, vol: .17 })); return .7; },
  /* Regresa con una nota: baja, pero no regaña */
  devuelve(ctx, d, t) { soplo(ctx, d, t, { f: 2600, f1: 1200, q: .8, dur: .16, vol: .16, ataque: .02 }); tono(ctx, d, t + .06, { tipo: 'triangle', f: 493.88, dur: .22, vol: .19 }); tono(ctx, d, t + .22, { tipo: 'triangle', f: 369.99, dur: .34, vol: .19 }); return .6; },
  /* Motor o servo corto (carrito, actuador) */
  motor(ctx, d, t, { dur = .5, f = 110, vol = .1 } = {}) { const o = osc(ctx, 'sawtooth', f), b = filtro(ctx, 'lowpass', 700), g = gan(ctx, 0); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.5, t + dur * .3); o.frequency.linearRampToValueAtTime(f * 1.4, t + dur); env(g.gain, t, [[0, 1e-4], [.05, vol], [dur * .85, vol], [dur, 1e-4]]); o.connect(b); b.connect(g); g.connect(d); o.start(t); o.stop(t + dur + .05); return dur; },
  /* Ciclo completo de prensa, sincronizado con prensa.userData.ciclo({ bajar, sostener, subir }) */
  prensa(ctx, d, t, { bajar = .9, sostener = 1.2, subir = .9, vol = 1 } = {}) {
    const hid = (t0, dur, f0, f1, v) => { const o = osc(ctx, 'sawtooth', f0), o2 = osc(ctx, 'sawtooth', f0 * 1.5), b = filtro(ctx, 'lowpass', 520, 1.2), g = gan(ctx, 0); for (const x of [o, o2]) { x.frequency.setValueAtTime(x === o ? f0 : f0 * 1.5, t0); x.frequency.linearRampToValueAtTime(x === o ? f1 : f1 * 1.5, t0 + dur); x.connect(b); x.start(t0); x.stop(t0 + dur + .08); } env(g.gain, t0, [[0, 1e-4], [.07, v], [Math.max(.08, dur - .05), v], [dur + .05, 1e-4]]); b.connect(g); g.connect(d); };
    hid(t, bajar, 62, 96, .075 * vol);
    EFECTOS.golpe(ctx, d, t + bajar, { vol: .75 * vol });
    soplo(ctx, d, t + bajar + .05, { tipo: 'rosa', filtroTipo: 'lowpass', f: 420, dur: Math.max(.2, sostener - .1), vol: .05 * vol, ataque: .1 });
    EFECTOS.neumatico(ctx, d, t + bajar + sostener, { dur: .38, vol: .22 * vol });
    hid(t + bajar + sostener, subir, 96, 70, .06 * vol);
    return bajar + sostener + subir;
  }
};

/* Capas de ambiente: fn(ctx, destino) → { nivel: AudioParam, tono(k), parar() } */
export const CAPAS = {
  /* Zumbido de nave: ruido grave, 60 Hz y armónicos, aire */
  nave(ctx, d) {
    const sal = gan(ctx, 0), ns = [];
    const n = fuente(ctx, 'cafe'), f = filtro(ctx, 'lowpass', 230, .5), g = gan(ctx, .55); n.connect(f); f.connect(g); g.connect(sal); n.start(); ns.push(n);
    const lfo = osc(ctx, 'sine', .07), gl = gan(ctx, .09); lfo.connect(gl); gl.connect(g.gain); lfo.start(); ns.push(lfo);
    for (const [fr, v] of [[60, .05], [120, .022], [180, .008]]) { const o = osc(ctx, 'sine', fr), go = gan(ctx, v); o.connect(go); go.connect(sal); o.start(); ns.push(o); }
    const a = fuente(ctx, 'rosa'), fa = filtro(ctx, 'highpass', 2800, .5), ga = gan(ctx, .022); a.connect(fa); fa.connect(ga); ga.connect(sal); a.start(1.1); ns.push(a);
    sal.connect(d); return { nivel: sal.gain, parar: () => ns.forEach(x => { try { x.stop(); } catch (e) { /* ya parado */ } }) };
  },
  /* Extractor: ruido de aire con el batido de las aspas y el motor. tono(k) lo acelera o lo frena (0 a 1.3) */
  extractor(ctx, d) {
    const sal = gan(ctx, 0), ns = [];
    const n = fuente(ctx, 'rosa'), f = filtro(ctx, 'bandpass', 340, .7), g = gan(ctx, .5); n.connect(f); f.connect(g); g.connect(sal); n.start(.4); ns.push(n);
    const lfo = osc(ctx, 'sine', 11), gl = gan(ctx, .2); lfo.connect(gl); gl.connect(g.gain); lfo.start(); ns.push(lfo);
    const m = osc(ctx, 'triangle', 88), gm = gan(ctx, .045); m.connect(gm); gm.connect(sal); m.start(); ns.push(m);
    sal.connect(d);
    return { nivel: sal.gain, parar: () => ns.forEach(x => { try { x.stop(); } catch (e) { /* ya parado */ } }),
      tono(k, seg = .5) { const t = ctx.currentTime; lfo.frequency.setTargetAtTime(Math.max(.2, 11 * k), t, seg / 3); m.frequency.setTargetAtTime(Math.max(20, 88 * (.4 + .6 * k)), t, seg / 3); f.frequency.setTargetAtTime(180 + 160 * k, t, seg / 3); } };
  },
  /* Banda transportadora: rodillos y traqueteo */
  banda(ctx, d) {
    const sal = gan(ctx, 0), ns = [];
    const n = fuente(ctx, 'cafe'), f = filtro(ctx, 'bandpass', 150, 1.1), g = gan(ctx, .5); n.connect(f); f.connect(g); g.connect(sal); n.start(.9); ns.push(n);
    const n2 = fuente(ctx, 'blanco'), f2 = filtro(ctx, 'bandpass', 950, 3), g2 = gan(ctx, .035); n2.connect(f2); f2.connect(g2); g2.connect(sal); n2.start(.2); ns.push(n2);
    const lfo = osc(ctx, 'square', 3.6), gl = gan(ctx, .025); lfo.connect(gl); gl.connect(g2.gain); lfo.start(); ns.push(lfo);
    sal.connect(d); return { nivel: sal.gain, parar: () => ns.forEach(x => { try { x.stop(); } catch (e) { /* ya parado */ } }) };
  },
  /* Fuga o línea de aire comprimido */
  aire(ctx, d) {
    const sal = gan(ctx, 0), n = fuente(ctx, 'blanco'), f = filtro(ctx, 'highpass', 5200, .6), g = gan(ctx, .05); n.connect(f); f.connect(g); g.connect(sal); n.start(.6);
    sal.connect(d); return { nivel: sal.gain, parar: () => { try { n.stop(); } catch (e) { /* ya parado */ } } };
  }
};

/* opciones: volumen 0..1 (.6), silencio false, auto true (se activa en el primer gesto), ambiente { nave: .6 } (capas que arrancan solas) */
export function crearSonido(o = {}) {
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  const S = { disponible: !!AC, activo: false, ctx: null };
  let vol = o.volumen ?? .6, mudo = !!o.silencio, maestro = null, bFx = null, bAmb = null;
  const capas = {}, pedidas = { ...(o.ambiente === false ? {} : o.ambiente || { nave: .6 }) }, oyentes = new Set();
  const avisar = () => { for (const f of oyentes) f(S); };
  const ganancia = () => mudo ? 0 : vol * vol;      // curva: el control se siente parejo

  /* Arranca el audio. Debe llamarse dentro de un gesto del usuario (clic, tecla). Con auto: true se llama sola. */
  S.activar = () => {
    if (!AC) return false;
    if (!S.ctx) {
      const ctx = S.ctx = new AC();
      maestro = gan(ctx, ganancia()); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2;
      maestro.connect(comp); comp.connect(ctx.destination);
      bFx = gan(ctx, 1); bFx.connect(maestro); bAmb = gan(ctx, 1); bAmb.connect(maestro);
      for (const n in pedidas) S.ambiente(n, pedidas[n], { seg: 1.5 });
    }
    if (S.ctx.state === 'suspended') S.ctx.resume().catch(() => {});
    if (!S.activo) { S.activo = true; avisar(); }
    return true;
  };
  const gesto = () => { S.activar(); quitarGesto(); };
  const quitarGesto = () => { removeEventListener('pointerdown', gesto, true); removeEventListener('keydown', gesto, true); };
  if (AC && o.auto !== false) { addEventListener('pointerdown', gesto, true); addEventListener('keydown', gesto, true); }

  /* Toca un efecto: 'clic', 'tic', 'bien', 'mal', 'aviso', 'alarma', 'campana', 'escaner', 'pop', 'paso', 'vuelo', 'neumatico', 'golpe', 'motor', 'prensa'.
     opciones: { vol: 1, en: segundos de retraso, ...las del efecto }. Devuelve la duración en segundos (0 si aún no hay audio). */
  S.tocar = (nombre, opt = {}) => {
    const f = EFECTOS[nombre]; if (!f || !S.ctx || !S.activo || S.ctx.state !== 'running') return 0;
    const ctx = S.ctx, t = ctx.currentTime + .01 + (opt.en || 0); let d = bFx;
    if (opt.vol != null && opt.vol !== 1 && nombre !== 'prensa' && nombre !== 'golpe' && nombre !== 'neumatico' && nombre !== 'motor') { d = gan(ctx, opt.vol); d.connect(bFx); setTimeout(() => d.disconnect(), 6000); }
    return f(ctx, d, t, opt);
  };
  /* Pone el nivel de una capa de ambiente: 'nave', 'extractor', 'banda', 'aire'. nivel 0..1; seg: cuánto tarda en llegar.
     tono (solo extractor): 0 a 1.3, qué tan rápido gira. */
  S.ambiente = (nombre, nivel = 1, { seg = .8, tono: k = null } = {}) => {
    pedidas[nombre] = nivel; if (!S.ctx || !CAPAS[nombre]) return S;
    let c = capas[nombre];
    if (!c) { if (nivel <= 0) return S; c = capas[nombre] = CAPAS[nombre](S.ctx, bAmb); }
    c.nivel.setTargetAtTime(Math.max(0, nivel) * (NIVEL_CAPA[nombre] || 1), S.ctx.currentTime, Math.max(.01, seg / 3));
    if (k != null && c.tono) c.tono(k, seg);
    return S;
  };
  /* Tic de cronómetro cada `cada` segundos mientras esté encendido: cronometro(true), cronometro(false) */
  let crono = 0, alto = true;
  S.cronometro = (on, { cada = 1 } = {}) => { clearInterval(crono); crono = 0; if (on) crono = setInterval(() => { S.tocar('tic', { alto }); alto = !alto; }, cada * 1000); return S; };

  Object.defineProperty(S, 'volumen', { get: () => vol, set: v => { vol = Math.min(1, Math.max(0, +v || 0)); if (maestro) maestro.gain.setTargetAtTime(ganancia(), S.ctx.currentTime, .03); avisar(); } });
  Object.defineProperty(S, 'silencio', { get: () => mudo, set: v => { mudo = !!v; if (maestro) maestro.gain.setTargetAtTime(ganancia(), S.ctx.currentTime, .03); avisar(); } });
  /* Avísame cuando cambie volumen, silencio o se active el audio */
  S.alCambiar = f => { oyentes.add(f); return () => oyentes.delete(f); };

  // pestaña oculta: se suspende el audio
  const alVer = () => { if (!S.ctx || !S.activo) return; if (document.visibilityState === 'hidden') S.ctx.suspend().catch(() => {}); else S.ctx.resume().catch(() => {}); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', alVer);

  /* Prueba sin bocinas: dibuja un efecto o una capa fuera de línea y devuelve { rms, pico, dur }. Sirve para confirmar que no sale mudo ni saturado. */
  S.medir = (nombre, opt = {}) => medir(nombre, opt);
  S.destruir = () => { quitarGesto(); clearInterval(crono); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', alVer); for (const n in capas) capas[n].parar(); if (S.ctx) S.ctx.close().catch(() => {}); S.ctx = null; S.activo = false; };
  return S;
}
const NIVEL_CAPA = { nave: .5, extractor: .32, banda: .3, aire: .5 };

/* Dibuja fuera de línea un efecto o capa y mide su nivel. No necesita gesto del usuario. */
export async function medir(nombre, opt = {}) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return null;
  const esCapa = !!CAPAS[nombre], seg = opt.seg || (esCapa ? 2 : 3.5), sr = 22050, ctx = new OAC(1, Math.ceil(sr * seg), sr);
  let dur = seg;
  if (esCapa) { const c = CAPAS[nombre](ctx, ctx.destination); c.nivel.value = NIVEL_CAPA[nombre] || 1; }
  else if (EFECTOS[nombre]) dur = EFECTOS[nombre](ctx, ctx.destination, .02, opt);
  else return null;
  const b = await ctx.startRendering(), d = b.getChannelData(0); let s2 = 0, pico = 0; const n = Math.min(d.length, Math.ceil(sr * Math.min(seg, dur + .1)));
  for (let i = 0; i < n; i++) { s2 += d[i] * d[i]; const a = Math.abs(d[i]); if (a > pico) pico = a; }
  return { nombre, dur: +dur.toFixed(3), rms: +Math.sqrt(s2 / n).toFixed(4), pico: +pico.toFixed(4) };
}
