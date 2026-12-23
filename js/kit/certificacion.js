/* La certificación de un nivel: la ceremonia a pantalla completa cuando el facilitador pone el séptimo sello.
   Sirve igual en las plantas y en el portal; solo hay que enlazar este módulo y css/certificacion.css.
     DM_CERT.ver('yellow')                    la de la mesa de esta laptop, si ya tiene sus siete sellos
     DM_CERT.probar('green', ['Ana', ...])    la muestra con esos nombres, sin guardar nada
     DM_CERT.lista('yellow')                  true si la mesa ya la ganó
   Sale sola una vez por nivel y mesa, y solo si el sello acaba de llegar del facilitador. Si la mesa recuperó su avance
   en otra laptop no la interrumpe: queda en el portal, en la cinta que está junto a la maqueta.
   academia.html?certificar=yellow&mesa=Mesa%202 la proyecta, siempre que esa mesa tenga sus siete sellos. */
import { NIVELES } from '../academia/datos.js?v=3';
import { pirotecnia } from './pirotecnia.js';

const VISTA = 'dm_cert_v1', REG = () => window.DM_REG, RAIZ = new URL('../../', import.meta.url).href;
const enPortal = () => !!window.DM_ACADEMIA, de = (id) => NIVELES.find((n) => n.id === id), sig = (id) => NIVELES[NIVELES.findIndex((n) => n.id === id) + 1];
const quieto = () => document.documentElement.classList.contains('k-quieto') || matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('quieto') || guardado('dm_kit_quieto') === '1';
function guardado(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
const TONOS = { yellow: ['#FFD23A', '#FFB020', '#FFF1C2'], green: ['#4FD18B', '#A8F0C6', '#FFE9A8'], black: ['#DCE6F2', '#FFCF6B', '#8FB4E0'] };
const PASOS = { yellow: '#F3C318', green: '#2E9461', black: '#0C0E11' };

function h(tag, a, ...hijos) { const e = document.createElement(tag); for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } e.append(...hijos.flat().filter((x) => x != null && x !== false)); return e; }

/* ───────── Qué mesas la ganaron ───────── */
const todo = () => { try { return JSON.parse(localStorage.getItem('dm_registro_v1'))?.mesas || {}; } catch (e) { return {}; } };
const siete = (r) => { const s = Object.values(r?.sellos || {}); return s.length === 7 && s.every((x) => x.estado === 'sellado'); };
const ultimo = (r) => Math.max(0, ...Object.values(r?.sellos || {}).map((x) => x.resp?.t || x.mov || 0));
function deLaMesa(nivel, mesa) {
  const R = REG(); if (!R) return null; const n = mesa || window.DM_ACADEMIA?.estado().mesa.nombre || R.mesa().nombre, r = todo()[nivel + '|' + R.slug(n)];
  return siete(r) ? { nivel, mesa: r.mesa.nombre, personas: r.mesa.personas.map((p) => p.nombre).filter(Boolean), t: ultimo(r), registro: r } : null;
}
const clave = (d) => d.nivel + '|' + REG().slug(d.mesa);
const vistas = () => { try { return JSON.parse(localStorage.getItem(VISTA)) || {}; } catch (e) { return {}; } };
const marcar = (d) => { try { localStorage.setItem(VISTA, JSON.stringify({ ...vistas(), [clave(d)]: Date.now() })); } catch (e) { /* sin espacio */ } };

/* ───────── Sonido: el sintetizador del kit, con dos efectos propios ───────── */
let S = null;
const callado = () => { try { if (localStorage.getItem('dm_silencio') === '1') return true; } catch (e) { /* nada */ } if (new URLSearchParams(location.search).has('mudo')) return true; const p = window.__green?.sonido || window.__black?.sonido; return !!p?.silencio; };
async function sonido() {
  if (S) return S;
  const k = await import('./sonido.js');
  const ruido = (ctx, dur) => { const b = ctx.createBuffer(1, ctx.sampleRate * dur | 0, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const n = ctx.createBufferSource(); n.buffer = b; return n; };
  /* trueno lejano: grave, con cola y sin chasquido */
  k.EFECTOS.trueno = (ctx, d, t, { vol = .4, pan = 0 } = {}) => {
    const p = ctx.createStereoPanner(), g = ctx.createGain(), f = ctx.createBiquadFilter(), n = ruido(ctx, 1.5); p.pan.value = pan; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + 1.1);
    g.gain.setValueAtTime(1e-4, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(1e-4, t + 1.4); n.connect(f); f.connect(g); g.connect(p); p.connect(d); n.start(t);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(30, t + .5); og.gain.setValueAtTime(vol * .9, t); og.gain.exponentialRampToValueAtTime(1e-4, t + .6); o.connect(og); og.connect(p); o.start(t); o.stop(t + .65); return 1.5;
  };
  /* acorde de metales suave que abre de abajo hacia arriba */
  k.EFECTOS.acorde = (ctx, d, t) => {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(2100, t + 1.1); f.frequency.linearRampToValueAtTime(700, t + 4.2); f.connect(d);
    [[146.83, 0], [220, .1], [293.66, .2], [369.99, .32], [440, .46], [587.33, .62]].forEach(([hz, r]) => [-3, 3].forEach((c) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = c; g.gain.setValueAtTime(1e-4, t + r); g.gain.exponentialRampToValueAtTime(.03, t + r + .35); g.gain.setValueAtTime(.03, t + 2.6); g.gain.exponentialRampToValueAtTime(1e-4, t + 4.6); o.connect(g); g.connect(f); o.start(t + r); o.stop(t + 4.7); })); return 4.7;
  };
  S = k.crearSonido({ ambiente: false, volumen: .6, silencio: callado() }); S.activar(); return S;
}

/* ───────── La cinta: un cinturón que entra por los lados y se amarra ───────── */
function cinta() {
  const izq = 'M-60 118C180 74 420 86 640 128C700 140 742 150 790 176', der = 'M1426 96C1190 60 940 92 722 130C664 141 622 152 574 178', p1 = 'M648 138C624 170 600 202 570 238', p2 = 'M718 138C744 170 770 200 804 230';
  const tira = (d, c, ancho = 58) => `<g class="ce-tira ${c}">` + [['a', ancho + 3], ['b', ancho], ['c', ancho - 9], ['b', ancho - 11.5], ['c', ancho - 22], ['b', ancho - 24.5], ['c', ancho - 35], ['b', ancho - 37.5], ['c', ancho - 48], ['b', ancho - 50.5]].map(([k, w]) => `<path pathLength="1" class="ce-${k}" d="${d}" stroke-width="${w}"/>`).join('') + '</g>';
  const caja = h('div', { class: 'ce-cinta', 'aria-hidden': 'true' });
  caja.innerHTML = '<svg viewBox="0 62 1366 196" preserveAspectRatio="xMidYMid slice"><g class="ce-telon">' + tira(izq, 'ce-t1') + tira(der, 'ce-t2') + tira(p1, 'ce-t3', 50) + tira(p2, 'ce-t4', 50) +
    '<g class="ce-nudo"><path class="ce-som" d="M632 104q52-22 104-2q14 34-2 74q-50 20-100 2q-16-38-2-74z"/><path class="ce-n" d="M634 100q50-20 100-2q14 34-2 72q-48 18-96 2q-16-38-2-72z"/><path class="ce-c1" d="M640 108q44-16 88-2M637 122q48-14 94-2M636 137q48-12 96-1M637 151q46-10 93 0"/></g></g></svg>';
  return caja;
}

/* ───────── La ceremonia ───────── */
let abierta = null;
const fecha = (t) => new Date(t || Date.now()).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
function mostrar(d, { prueba = false, proyecta = false } = {}) {
  if (abierta) return abierta; const N = de(d.nivel), S2 = sig(d.nivel), q = quieto(), uno = d.personas.length === 1, belt = N.nombre + ' Belt', antes = document.activeElement, tr = [];
  const luego = (f, ms) => tr.push(setTimeout(f, ms)); let F = null;
  const nombres = h('ul', { class: 'ce-nombres', 'data-n': d.personas.length }, d.personas.map((p, i) => h('li', { style: '--i:' + i, text: p })));
  const mudo = h('button', { type: 'button', class: 'ce-mudo', 'aria-pressed': 'false', text: 'Silenciar', onclick: () => { const on = mudo.getAttribute('aria-pressed') !== 'true'; ponMudo(on); window.DM_SON?.silenciar(on); if (S) S.silencio = on; else if (!on) sonido().catch(() => {}); } });
  const ponMudo = (on) => { mudo.setAttribute('aria-pressed', on); mudo.textContent = on ? 'Activar el sonido' : 'Silenciar'; };
  const lienzo = h('canvas', { class: 'ce-cielo', 'aria-hidden': 'true' });
  const dlg = h('dialog', { class: 'ce', 'data-nivel': N.id, 'data-quieto': q, 'aria-labelledby': 'ce-tit' },
    h('div', { class: 'ce-luces', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')), lienzo, h('div', { class: 'ce-destello', 'aria-hidden': 'true' }),
    h('div', { class: 'ce-cuerpo' },
      h('header', { class: 'ce-cab' }, h('span', { class: 'ce-marca' }, h('img', { src: RAIZ + 'img/taller_blanco.svg', alt: '', width: 24, height: 24 }), 'Taller DMAIC'), h('span', { text: d.mesa ? d.mesa + ', ' + fecha(d.t) : fecha(d.t) }), mudo),
      h('h1', { id: 'ce-tit', tabindex: '-1' }, (uno ? 'Ya eres ' : 'Ya son ') + belt),
      cinta(), nombres,
      h('div', { class: 'ce-saben' }, h('h2', { text: uno ? 'Lo que ya sabes hacer' : 'Lo que ya saben hacer' }), h('ul', {}, N.saben.map((x) => h('li', { text: x })))),
      N.id === 'black' ? h('p', { class: 'ce-nota', text: 'Certificación interna del Taller DMAIC. No sustituye la de un organismo externo.' }) : null,
      h('div', { class: 'ce-pie' },
        S2 ? h('button', { type: 'button', class: 'ce-bot ce-bot--prim', text: 'Abrir ' + S2.nombre, onclick: () => seguir(S2.id) }) : h('button', { type: 'button', class: 'ce-bot ce-bot--prim', text: 'Ver las tres maquetas', onclick: () => seguir(null) }),
        h('button', { type: 'button', class: 'ce-bot', text: uno ? 'Imprimir constancia' : 'Imprimir constancias', onclick: () => imprimir(d) }),
        h('button', { type: 'button', class: 'ce-bot', text: 'Seguir aquí', onclick: () => dlg.close() }))));

  /* la planta o el portal descansan mientras tanto */
  const mundo = window.__yellow?.mundo || window.__green?.mundo || window.__black?.mundo || window.DM_ACADEMIA?.camino?.mundo, andaba = mundo && mundo.activo !== false;
  function seguir(id) {
    if (prueba && !enPortal()) { dlg.close(); return; }
    try { if (id) sessionStorage.setItem('dm_abre', JSON.stringify({ nivel: id, t: Date.now() })); } catch (e) { /* nada */ }
    if (enPortal()) { dlg.close(); scrollTo({ top: 0 }); window.DM_ACADEMIA.alAbrir?.(id); } else { dlg.close(); location.href = 'academia.html'; }
  }
  for (const ev of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointermove', 'wheel', 'click']) dlg.addEventListener(ev, (e) => e.stopPropagation());
  dlg.addEventListener('close', () => { tr.forEach(clearTimeout); F?.destruir(); if (S) { S.silencio = true; } dlg.remove(); abierta = null; if (andaba) { try { mundo.pausar(false); } catch (e) { /* nada */ } } antes?.isConnected && antes.focus?.({ preventScroll: true }); });
  document.body.append(dlg); dlg.showModal(); abierta = dlg; dlg.querySelector('h1').focus({ preventScroll: true });
  if (andaba) { try { mundo.pausar(true); } catch (e) { /* nada */ } }
  if (!prueba && !proyecta) marcar(d);
  ponMudo(callado());
  if (!callado()) { if (S) S.silencio = false; else sonido().catch(() => {}); }
  const toca = (n, o) => { if (S && !S.silencio) S.tocar(n, o); };
  requestAnimationFrame(() => { dlg.dataset.va = ''; });
  if (q) return dlg;

  /* Guion: se cruza la cinta, se amarra, truena la primera salva y siguen varias hasta el cierre. */
  F = pirotecnia(lienzo, { tonos: TONOS[N.id], alTronar: (x) => toca('trueno', { vol: .2 + Math.random() * .16, pan: (x - .5) * 1.4 }), alSubir: () => {} });
  luego(() => toca('vuelo', { dur: 1.1, vol: .4 }), 350); luego(() => { toca('golpe', { vol: .5 }); toca('acorde'); dlg.dataset.nudo = ''; }, 1500);
  const s = (ms, ...l) => luego(() => { if (document.visibilityState === 'visible') l.forEach((o) => F.lanzar(o)); }, ms);
  s(420, { x: .14, y: .24, tipo: 'crisantemo' }, { x: .86, y: .2, tipo: 'crisantemo', espera: .12 }); s(1700, { x: .5, y: .16, tipo: 'anillo' }); s(2500, { x: .28, y: .2, tipo: 'crujido' }, { x: .72, y: .24, tipo: 'crujido', espera: .2 });
  s(4100, { x: .1, y: .3, tipo: 'anillo' }, { x: .9, y: .28, tipo: 'crisantemo', espera: .35 }); s(5700, { x: .38, y: .15, tipo: 'sauce' }); s(7000, { x: .8, y: .2, tipo: 'crujido' }, { x: .2, y: .22, tipo: 'crisantemo', espera: .3 }); s(8700, { x: .62, y: .14, tipo: 'sauce' }, { x: .08, y: .34, tipo: 'anillo', espera: .4 });
  s(10600, ...[.1, .26, .42, .58, .74, .9].map((x, i) => ({ x, y: .16 + (i % 2) * .1, tipo: i % 2 ? 'crisantemo' : 'crujido', espera: i * .13 }))); s(12300, { x: .24, y: .14, tipo: 'sauce' }, { x: .5, y: .1, tipo: 'sauce', espera: .18 }, { x: .76, y: .14, tipo: 'sauce', espera: .36 });
  luego(() => F.parar(), 14500);
  return dlg;
}

/* ───────── Constancias ───────── */
async function imprimir(d) {
  const N = de(d.nivel), f = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long' }).format(d.t || Date.now());
  const s = d.registro?.sellos || {}, quien = (n) => Object.entries(s).filter(([, x]) => x.resp && (x.explicaNombre === n || d.registro.mesa.personas.find((p) => p.nombre === n)?.id === x.explica)).map(([k]) => k);
  const datos = { fecha: f, personas: d.personas.map((n) => ({ nombre: n, planta: d.registro?.mesa.personas.find((p) => p.nombre === n)?.planta || '', mesa: (d.mesa || '').replace(/^Mesa\s+/i, ''), sellos: 'todos', explico: quien(n) })) };
  /* La caja de materiales arma la constancia completa si tiene la ficha de ese nivel; si no, sale esta hoja. */
  let hay = N.id === 'yellow'; if (!hay) { try { hay = (await fetch(RAIZ + 'privado/caja_' + N.id + '.json', { method: 'HEAD', cache: 'no-store' })).ok; } catch (e) { hay = false; } }
  if (hay) { try { localStorage.setItem('dm_caja_datos', JSON.stringify(datos)); const w = open(RAIZ + 'materiales/constancia.html?caso=' + N.id + '&desde=registro', '_blank'); if (w) return; } catch (e) { /* sigue con la hoja propia */ } }
  document.querySelector('.ce-hojas')?.remove();
  const hojas = h('div', { class: 'ce-hojas', 'data-nivel': N.id }, d.personas.map((n) => h('section', { class: 'ce-hoja' },
    h('header', {}, h('img', { src: RAIZ + 'img/taller.svg', alt: '' }), h('b', { text: 'Taller DMAIC' }), h('span', { text: f })),
    h('p', { class: 'ce-hoja__a', text: 'Constancia de ' + N.nombre + ' Belt para' }), h('h1', { text: n }), h('i', { class: 'ce-hoja__cinta' }),
    h('p', { text: 'Resolvió con su mesa el caso «' + N.caso + '» y el facilitador puso los siete sellos.' }), h('h2', { text: 'Lo que ya sabe hacer' }), h('ul', {}, N.saben.map((x) => h('li', { text: x }))),
    h('footer', {}, h('div', {}, h('i'), h('span', { text: 'Facilitador del taller' })), h('div', {}, h('i'), h('span', { text: 'Patrocinador' }))),
    h('small', { text: 'Certificación interna del Taller DMAIC.' + (N.id === 'black' ? ' No sustituye la de un organismo externo.' : '') }))));
  (abierta || document.body).append(hojas); document.documentElement.dataset.ceImprime = ''; const pag = h('style', { text: '@page { size: letter landscape; margin: 12mm; }' }); document.head.append(pag); const fin = () => { hojas.remove(); pag.remove(); delete document.documentElement.dataset.ceImprime; removeEventListener('afterprint', fin); };
  addEventListener('afterprint', fin); await Promise.all([...hojas.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); if (!window.__sinImprimir) print();
}

/* ───────── Cuándo sale ───────── */
let citada = 0;
function revisar({ motivo, registro } = {}) {
  if (motivo !== 'respuesta' || !siete(registro) || window.DM_ACADEMIA?.fac?.dentro) return;
  const nivel = registro.caso, d = deLaMesa(nivel, registro.mesa.nombre) || { nivel, mesa: registro.mesa.nombre, personas: registro.mesa.personas.map((p) => p.nombre), t: ultimo(registro), registro };
  if (!de(nivel) || !d.personas.length || vistas()[clave(d)] || Date.now() - d.t > 15 * 60e3) return;
  clearTimeout(citada); citada = setTimeout(function va() { if (vistas()[clave(d)] || abierta) return; if (window.DM_UMBRAL?.cerrada || document.visibilityState !== 'visible') { citada = setTimeout(va, 700); return; } mostrar(d); }, 1400);
}
if (REG()?.alCambiar) REG().alCambiar(revisar);

/* El facilitador la proyecta: solo si la sala (o esta laptop) tiene esa mesa con sus siete sellos. */
export async function proyectar(nivel, mesa) {
  let d = deLaMesa(nivel, mesa);
  /* con una sesión abierta en esta pestaña, registro.js trae sync.js por su cuenta: se le espera un momento */
  if (!d) { let hay = false; try { hay = !!sessionStorage.getItem('dm_sesion_v1'); } catch (e) { /* nada */ } for (let i = 0; hay && !window.DM_SYNC?.leerArchivo && i < 40; i++) await new Promise((r) => setTimeout(r, 100)); }
  if (!d && window.DM_SYNC?.leerArchivo && REG()) {
    try {
      const o = await window.DM_SYNC.leerArchivo('equipos/' + REG().slug(mesa) + '.json'), c = o?.registro, l = [c && { caso: o.caso, ...c }, ...(c?.lleva?.registros || [])].filter(Boolean), r = l.find((x) => x.caso === nivel && siete(x));
      if (r) { const m = r.mesa?.personas?.length ? r.mesa : c.mesa; d = { nivel, mesa: m?.nombre || mesa, personas: (m?.personas || []).map((p) => p.nombre).filter(Boolean), t: ultimo(r), registro: { ...r, mesa: m } }; }
    } catch (e) { /* sin sesión o sin red */ }
  }
  if (!d || !d.personas.length) return false; mostrar(d, { proyecta: true }); return true;
}
window.DM_CERT = {
  ver(nivel) { const d = deLaMesa(nivel); if (!d || !d.personas.length) return false; mostrar(d); return true; },
  probar(nivel = 'yellow', personas = ['Nombre de prueba']) { if (!de(nivel)) return false; mostrar({ nivel, mesa: 'Mesa de prueba', personas, t: Date.now() }, { prueba: true }); return true; },
  lista: (nivel) => !!deLaMesa(nivel), pendiente: (nivel) => { const d = deLaMesa(nivel); return !!d && !vistas()[clave(d)]; }, proyectar, get abierta() { return !!abierta; }, cerrar() { abierta?.close(); },
};
dispatchEvent(new Event('dm-cert'));
