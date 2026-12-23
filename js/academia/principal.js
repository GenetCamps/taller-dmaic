/* Portal del Taller DMAIC. Lee y escribe el estado de la mesa con window.DM_REG (js/registro.js).
   Si el registro no cargó, usa un respaldo mínimo en este navegador para que la página no truene.

   Convención de herramientas (para las páginas de los casos):
     DM_REG.avance('herramientas', { pareto: { caso: <ms>, propia: <ms> } })
   «caso» se cuelga al usarla bien dentro del caso; «propia», al usarla con datos de su planta.
   También cuenta como «caso» la nota de bitácora con clave 'herr:<id>' que escribe hud.sombras().colgar(). */

import { NIVELES, HERRAMIENTAS, SELLOS, SELLO_CORTO, SELLO_NOMBRE, ESTADO_TXT, ACCESOS } from './datos.js?v=4';
import { crearFacilitador } from './facilitador.js?v=5';
import { abrirLaboratorio } from '../kit/laboratorio.js';

const $ = (s, r = document) => r.querySelector(s);
const SVG = 'http://www.w3.org/2000/svg';
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('quieto');

function h(tag, attrs, ...hijos) {
  const el = /^(svg|path|circle|rect|g|line)$/.test(tag) ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of hijos.flat()) if (c != null && c !== false) el.append(c);
  return el;
}

/* ───────────── Registro ───────────── */

/* Respaldo: mismas llamadas que usa el portal, guardadas en este navegador. */
function registroLocal() {
  const CLAVE = 'dm_academia_local_v1'; let caso = 'yellow', oyentes = [];
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } };
  const escribir = (d) => { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {} oyentes.forEach((f) => f({ motivo: 'local' })); };
  const r = () => { const d = leer(); return d[caso] || { mesa: { nombre: 'Mesa 1', personas: [] }, avance: {} }; };
  const api = {
    config(o) { if (o && o.caso) caso = o.caso; return api; },
    mesa: () => r().mesa,
    definirMesa(m) { const d = leer(), x = r(); x.mesa = { nombre: m.nombre || x.mesa.nombre, personas: (m.personas || []).filter((p) => p.nombre).map((p, i) => ({ id: p.id || 'p' + (i + 1), nombre: p.nombre, planta: p.planta || '' })) }; d[caso] = x; escribir(d); return x.mesa; },
    sellos: () => SELLOS.map((id) => ({ id, nombre: SELLO_NOMBRE[id], corto: SELLO_CORTO[id], estado: 'pendiente', estadoTxt: ESTADO_TXT.pendiente, explicaNombre: '', entrega: '' })),
    avance(k, v) { const d = leer(), x = r(); if (arguments.length < 2) return x.avance[k]; x.avance[k] = v; d[caso] = x; escribir(d); return v; },
    bitacora: () => [], evento() {}, etapa: () => '',
    alCambiar(f) { oyentes.push(f); return () => { oyentes = oyentes.filter((x) => x !== f); }; },
  };
  return api;
}
const REG = window.DM_REG || registroLocal();
const hayRegistro = !!window.DM_REG;
let casoBase = 'yellow', callado = 0;

/* El avance de Yellow vive aparte (dm_estudio_caso_v1). Desde el portal se manda completo a la sesión y, si la mesa
   cambió de laptop, se recupera del archivo que ya había guardado. */
const YELLOW = 'dm_estudio_caso_v1';
const leerYellow = () => { try { const d = JSON.parse(localStorage.getItem(YELLOW)); return d && d.equipos ? d : null; } catch (e) { return null; } };
function estadoYellow() { if (casoBase !== 'yellow') return null; const d = leerYellow(); return d ? d.equipos[d.actual] || null : null; }
function recuperarYellow(estado, caso) {
  if (caso !== 'yellow' || !estado || !estado.gemba) return;
  const d = leerYellow() || { equipos: {} }, n = REG.mesa().nombre; d.actual = n; d.equipos[n] = estado;
  try { localStorage.setItem(YELLOW, JSON.stringify(d)); avisar('Recuperamos el avance que ya tenía ' + n + '.'); } catch (e) { /* sin espacio */ }
}

/* Corre fn con el registro apuntando a un caso y lo regresa al caso en curso. */
function enCaso(caso, fn) {
  callado++;
  try { REG.config({ caso }); return fn(REG); }
  catch (e) { console.warn('Registro: no se pudo leer ' + caso, e); return null; }
  finally { try { REG.config({ caso: casoBase }); } catch (e) {} callado--; }
}

function leerEstado() {
  const E = { casos: {}, herr: {}, abierto: {}, mesa: { nombre: 'Mesa 1', personas: [] } };
  for (const n of NIVELES) {
    E.casos[n.id] = enCaso(n.id, (R) => {
      const av = R.avance('herramientas') || {}, bit = (R.bitacora ? R.bitacora() : []) || [];
      const notas = bit.filter((e) => e && e.d && typeof e.d.clave === 'string' && e.d.clave.startsWith('herr:')).map((e) => ({ id: e.d.clave.slice(5), t: e.t }));
      return { mesa: R.mesa() || { nombre: 'Mesa 1', personas: [] }, sellos: R.sellos() || [], av, notas, etapa: R.etapa ? R.etapa() : '' };
    }) || { mesa: { nombre: 'Mesa 1', personas: [] }, sellos: [], av: {}, notas: [], etapa: '' };
  }
  /* Herramientas: unión de lo que diga cualquiera de los tres registros. */
  for (const n of NIVELES) {
    const c = E.casos[n.id];
    for (const x of c.notas) (E.herr[x.id] = E.herr[x.id] || {}).caso = E.herr[x.id].caso || x.t || 1;
    for (const [id, v] of Object.entries(c.av)) {
      if (!v) continue; const o = (E.herr[id] = E.herr[id] || {});
      if (v === true || v.caso) o.caso = o.caso || v.caso || 1;
      if (v.propia) o.propia = o.propia || v.propia;
    }
  }
  /* Un nivel está abierto si el anterior cerró sus siete sellos, o si la mesa ya trabajó en él. */
  const sellados = (id) => E.casos[id].sellos.filter((s) => s.estado === 'sellado').length;
  const movido = (id) => !!E.casos[id].etapa || E.casos[id].sellos.some((s) => s.estado !== 'pendiente');
  E.sellados = { yellow: sellados('yellow'), green: sellados('green'), black: sellados('black') };
  E.abierto.yellow = true;
  E.abierto.green = E.sellados.yellow === 7 || movido('green');
  E.abierto.black = (E.abierto.green && E.sellados.green === 7) || movido('black');
  /* La maqueta toma color al ganarse el nivel, no por asomarse a la planta. */
  const trabajado = (id) => E.casos[id].sellos.some((s) => /^(pidio|devuelto|sellado)$/.test(s.estado));
  E.color = { yellow: true, green: E.sellados.yellow === 7 || trabajado('green'), black: E.sellados.green === 7 || trabajado('black') };
  E.actual = E.abierto.black ? 'black' : E.abierto.green ? 'green' : 'yellow';
  /* La mesa: la del caso en curso; si está vacía, la primera que tenga personas. */
  const conGente = [E.actual, 'yellow', 'green', 'black'].find((id) => E.casos[id].mesa.personas.length);
  E.mesa = E.casos[conGente || E.actual].mesa;
  return E;
}

let E = leerEstado();
casoBase = E.actual; try { REG.config({ caso: casoBase, estado: estadoYellow, adoptar: recuperarYellow }); } catch (e) {}

function estadoHerr(id) { const x = E.herr[id] || {}; return x.caso ? (x.propia ? 2 : 1) : 0; }
const nivelDe = (id) => NIVELES.find((n) => HERRAMIENTAS[n.id].some((t) => t.id === id));
const herr = (id) => Object.values(HERRAMIENTAS).flat().find((t) => t.id === id);

/* Cuelga o descuelga. cual: 'caso' | 'propia'. Se guarda en el registro del nivel de la herramienta. */
function colgar(id, cual = 'caso', on = true) {
  const n = nivelDe(id), t = herr(id); if (!n || !t) return false;
  enCaso(n.id, (R) => {
    const av = { ...(R.avance('herramientas') || {}) }, o = { ...(av[id] && typeof av[id] === 'object' ? av[id] : {}) };
    if (on) o[cual] = Date.now(); else delete o[cual];
    if (Object.keys(o).length) av[id] = o; else delete av[id];
    R.avance('herramientas', av);
    if (on && R.evento) R.evento('nota', { txt: (cual === 'propia' ? 'Herramienta usada con datos propios: ' : 'Herramienta dominada: ') + t.nombre, clave: 'herr' + (cual === 'propia' ? 'p' : '') + ':' + id });
  });
  refrescar({ cuelga: on ? id : null });
  return true;
}

/* ───────────── Las tres maquetas ───────────── */

const elNiveles = $('#ac-niveles'), sec = $('#carrera'), campos = [], UM = () => window.DM_UMBRAL;
let camino = null, foco = -1, cruzando = false;

function textoEstado(n) {
  const s = E.sellados[n.id], i = NIVELES.indexOf(n);
  if (!E.abierto[n.id]) return 'Se abre al cerrar ' + NIVELES[i - 1].nombre;
  if (s === 7) return 'Cerrado con sus 7 sellos';
  const c = E.casos[n.id].sellos.find((x) => x.estado !== 'sellado');
  if (!s && (!c || c.estado === 'pendiente')) return 'Abierto. Empieza con la llamada';
  return s + ' de 7 sellos. Van en ' + (c ? (SELLO_NOMBRE[c.id] || c.nombre).toLowerCase().replace('gemba', 'Gemba') : 'el cierre');
}
const LAZO = 'M2 12C22 6 40 7 56 13M110 12C90 6 72 7 56 13M50 14C44 22 38 30 30 38M62 14C68 22 74 30 82 38';
/* Se arman una vez y después solo se actualizan: así no se corta el movimiento ni se pierde el foco del teclado. */
function armarNiveles() {
  elNiveles.replaceChildren(...NIVELES.map((n, i) => {
    const o = {};
    o.li = h('li', { class: 'ac-nivel', 'data-nivel': n.id, style: `--i:${i}` },
      h('div', { class: 'ac-nivel__tit' }, h('h2', { text: n.nombre }), h('p', { class: 'ac-nivel__preg', text: n.pregunta })),
      h('div', { class: 'ac-nivel__maq', 'aria-hidden': 'true' }, o.img = h('img', { alt: '', draggable: 'false' })),
      o.pie = h('div', { class: 'ac-nivel__pie' },
        h('div', { class: 'ac-nivel__datos' }, h('p', { class: 'ac-nivel__caso', text: n.caso }), h('p', { class: 'ac-nivel__prac', text: n.practica }), o.est = h('p', { class: 'ac-nivel__est' }), o.sel = h('span', { class: 'ac-nivel__sel', 'aria-hidden': 'true' }, SELLOS.map(() => h('i')))),
        h('div', { class: 'ac-nivel__acc' },
          o.cinta = h('button', { type: 'button', class: 'ac-cinta', hidden: true, 'aria-label': 'Ver la certificación de ' + n.nombre + ' Belt', onclick: () => window.DM_CERT?.ver(n.id) }, h('svg', { viewBox: '0 0 112 44', 'aria-hidden': 'true', focusable: 'false' }, h('path', { class: 'ac-cinta__o', d: LAZO }), h('path', { class: 'ac-cinta__c', d: LAZO }), h('rect', { x: 47, y: 5, width: 18, height: 16, rx: 3 })), h('span', { text: 'Ver la certificación' })),
          o.entra = h('a', { class: 'ac-entra', href: n.pagina, 'data-verifica': n.nombre }),
          o.asoma = h('button', { type: 'button', class: 'ac-asoma', text: 'Asomarse a ' + n.nombre, onclick: () => { enfocar(i); o.entra.focus({ preventScroll: true }); } }))));
    o.li.addEventListener('pointerenter', () => camino?.asomar(i, true)); o.li.addEventListener('pointerleave', () => { camino?.asomar(i, false); camino?.mirar(i, 0); });
    o.li.addEventListener('pointermove', (e) => { const r = o.li.getBoundingClientRect(); camino?.mirar(i, ((e.clientX - r.left) / r.width - .5) * 2); });
    campos[i] = o; return o.li;
  }));
}
function enfocar(i) {
  if (i === foco || i < 0) return; foco = i;
  campos.forEach((o, k) => { const on = k === i; o.li.toggleAttribute('data-foco', on); o.asoma.hidden = on; o.entra.hidden = !on; });
  camino?.foco(i);
}
function pintarNiveles() {
  if (!campos.length) armarNiveles();
  NIVELES.forEach((n, i) => {
    const o = campos[i], ab = E.abierto[n.id], s = E.sellados[n.id], c = E.casos[n.id].sellos.find((x) => x.estado !== 'sellado'), empezo = s > 0 || (c && c.estado !== 'pendiente');
    o.li.toggleAttribute('data-abierto', ab); o.li.toggleAttribute('data-actual', E.actual === n.id); o.est.textContent = textoEstado(n);
    o.entra.href = n.pagina + sesion(); o.entra.textContent = !ab ? 'Entrar a ' + n.nombre + ' de todos modos' : (empezo ? 'Seguir en ' : 'Entrar a ') + n.nombre; o.entra.classList.toggle('ac-entra--sec', !ab);
    [...o.sel.children].forEach((x, k) => x.toggleAttribute('data-ok', k < s)); o.sel.hidden = !ab; o.cinta.hidden = !(s === 7 && E.mesa.personas.length);
    if (!camino) o.img.src = 'img/maquetas/' + n.id + (yaPintado(n.id) ? '' : '_blanco') + '.webp';
  });
  if (foco < 0) { const v = NIVELES.findIndex((n) => n.id === UM()?.viene); enfocar(v >= 0 ? v : NIVELES.findIndex((n) => n.id === E.actual)); }
}
const sesion = () => (/^#s=/.test(location.hash) ? location.hash : '');
/* La llave sale de la barra de direcciones en cuanto se usa: desde ahí la sesión vive en la pestaña. */
const enSesion = () => { if (sesion()) return true; try { return JSON.parse(sessionStorage.getItem('dm_sesion_v1') || 'null')?.rol === 'equipo'; } catch (e) { return false; } };

/* Qué maquetas ya se vieron pintarse. Así, si Green se abrió estando en la planta, al volver se ve el momento. */
const PINTADO = 'dm_pintado_v1', mesaDe = () => (window.DM_REG?.slug ? DM_REG.slug(E.mesa.nombre) : 'mesa');
const pintados = () => { try { return JSON.parse(localStorage.getItem(PINTADO)) || {}; } catch (e) { return {}; } };
const yaPintado = (id) => id === 'yellow' || (E.color[id] && !!(pintados()[mesaDe()] || {})[id]);
function apuntaPintado(id) { const p = pintados(); (p[mesaDe()] = p[mesaDe()] || {})[id] = Date.now(); try { localStorage.setItem(PINTADO, JSON.stringify(p)); } catch (e) { /* sin espacio */ } }
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let cola = Promise.resolve();
function ponerAlDia() {
  cola = cola.then(async () => {
    for (const [i, n] of NIVELES.entries()) {
      if (!E.color[n.id]) { if (camino && camino.valor(i) > 0) camino.blanco(i); continue; }
      if (yaPintado(n.id)) { if (camino && camino.valor(i) < 1) await camino.pintar(i, 0); continue; }
      if (fac.dentro || sec.dataset.lista == null || document.querySelector('dialog[open]')) continue; /* se verá cuando el portal esté a la vista */
      scrollTo({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); enfocar(i); await espera(quieto() ? 0 : 900); apuntaPintado(n.id);
      avisar(n.nombre + ' está abierto. Su maqueta ya tiene color.'); suena('pinta', { dur: 2.4 }); if (camino) await camino.pintar(i, 2.8); else { campos[i].img.src = 'img/maquetas/' + n.id + '.webp'; }
    }
  }).catch((e) => console.warn('La maqueta no se pudo pintar.', e));
  return cola;
}

/* La parte de cada campo que queda libre entre el título y los datos. */
function area(i, r) {
  if (sec.dataset.cruza != null && i !== foco) return { x: (r.w - 260) / 2, y: r.h * .24, w: 260, h: r.h * .44 }; /* al cruzar, los otros campos se recogen sin encoger su maqueta */
  const o = campos[i], b = o.li.getBoundingClientRect(), t = o.li.firstChild.getBoundingClientRect(), p = o.pie.getBoundingClientRect(), y = t.bottom - b.top + 4, m = Math.min(26, r.w * .04);
  const w = Math.max(40, r.w - m * 2);
  return { x: (r.w - w) / 2, y, w, h: Math.max(60, p.top - b.top - 6 - y + p.height * (r.w > 520 ? .42 : .08)) };
}
async function montarCamino() {
  try {
    const { crearCamino, sinTarjeta } = await import('./camino.js?v=4'), falta = new URLSearchParams(location.search).has('sin3d') ? 'nada' : sinTarjeta();
    if (falta) throw new Error(falta === 'lenta' ? 'sin tarjeta de video' : 'sin WebGL');
    camino = await crearCamino($('#ac-escena'), { campos: campos.map((o) => o.li), area, pintado: NIVELES.map((n) => (yaPintado(n.id) ? 1 : 0)), quieto: quieto(), alPerder: () => { sec.dataset.escena = 'plana'; camino = null; delete window.DM_ACADEMIA.camino; pintarNiveles(); } });
    window.DM_ACADEMIA.camino = camino; camino.foco(foco); sec.dataset.escena = '3d';
    /* la escena descansa cuando las maquetas no están a la vista */
    new IntersectionObserver(([x]) => camino?.mundo.pausar(!x.isIntersecting || fac.dentro), { threshold: .02 }).observe(sec);
  } catch (e) { console.info('El portal se muestra con imágenes: ' + e.message); sec.dataset.escena = 'plana'; }
}
/* Llegada: se abre la cortina si vienen de una planta, termina la intro y, si toca, se pinta la maqueta que se abrió. */
async function llegar() {
  const viene = UM()?.viene, v = NIVELES.findIndex((n) => n.id === viene);
  if (viene) { UM().viene = null; if (camino && v >= 0) { camino.salir(v, 1.3); camino.agita(2400); } UM().abrir({ rapido: true }); await espera(quieto() ? 0 : 260); delete sec.dataset.cruza; await espera(quieto() ? 100 : 700); }
  await intro; sec.dataset.lista = ''; dispatchEvent(new Event('ac-lista'));
  let ab = null; try { ab = JSON.parse(sessionStorage.getItem('dm_abre')); sessionStorage.removeItem('dm_abre'); } catch (e) { /* nada */ }
  await ponerAlDia(); if (ab && Date.now() - ab.t < 60000) enfocar(NIVELES.findIndex((n) => n.id === ab.nivel));
  const q = new URLSearchParams(location.search), c = q.get('certificar');
  if (c && !fac.dentro) { history.replaceState(null, '', location.pathname + location.hash); if (!NIVELES.some((n) => n.id === c) || !(await window.DM_CERT?.proyectar(c, q.get('mesa') || E.mesa.nombre))) avisar('Esa mesa todavía no tiene los siete sellos de ese nivel, o esta computadora no está en su sesión.', true); }
}

/* ───────────── Intro ───────────── */

/* Los sonidos viven en js/kit/efectos.js, que carga la cortina. */
function suena(nombre, op) { import('../kit/efectos.js').then((k) => k.toca(nombre, op)).catch(() => {}); }

const intro = new Promise((ok) => {
  const el = $('#ac-intro'), html = document.documentElement; if (!('intro' in html.dataset)) { el.remove(); ok(); return; }
  if (!quieto()) for (let i = 0; i < 5; i++) suena('escalon', { paso: i, en: .05 + i * .19, intenta: true });
  const paneles = h('div', { class: 'ac-intro__pan' }, Array.from({ length: 5 }, (_, i) => h('i', { style: '--i:' + i }))); el.prepend(paneles); let ya = false;
  const fin = () => { if (ya) return; ya = true; clearTimeout(t); removeEventListener('keydown', salta, true); removeEventListener('pointerdown', salta, true); html.dataset.intro = 'sale'; ok(); setTimeout(() => { el.remove(); delete html.dataset.intro; }, quieto() ? 260 : 950); };
  const salta = (e) => { if (e.type === 'keydown') { if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; if (e.key !== 'Tab') e.preventDefault(); } fin(); };
  addEventListener('keydown', salta, true); addEventListener('pointerdown', salta, true); const t = setTimeout(fin, quieto() ? 1100 : 2700);
});

/* ───────────── Cruzar a la planta ───────────── */

async function cruzar(a, i) {
  if (cruzando) return; cruzando = true; const n = NIVELES[i], U = UM();
  if (!U) { location.href = a.href; return; }
  const cerca = sec.getBoundingClientRect().bottom > innerHeight * .4 && camino && !quieto();
  if (cerca) { enfocar(i); sec.dataset.cruza = ''; camino.entrar(i, 1.5); await espera(620); }
  await U.cerrar(n.id); camino?.mundo.pausar(true); U.pasa(n.id); location.href = a.href;
  setTimeout(() => { cruzando = false; delete sec.dataset.cruza; camino?.mundo.pausar(false); camino?.salir(i); U.abrir({ rapido: true }); avisar('La planta no respondió. Revisen la conexión y vuelvan a intentar.', true); }, 8000);
}

/* ───────────── Tablero de sombras ───────────── */

const elPeg = $('#ac-pegboard'), elFicha = $('#ac-ficha');
let elegida = null;

function dibujo(t) {
  return h('svg', { viewBox: '0 0 64 64', class: 'ac-herr__dib', 'aria-hidden': 'true', focusable: 'false' },
    h('path', { class: 'ac-herr__som', d: t.d }), h('path', { class: 'ac-herr__f', d: t.d }), h('path', { class: 'ac-herr__c', d: t.d }));
}
const etiqueta = () => h('svg', { viewBox: '0 0 30 40', class: 'ac-herr__etq', 'aria-hidden': 'true', focusable: 'false' },
  h('path', { class: 'ac-herr__hilo', d: 'M15 0v8' }), h('path', { class: 'ac-herr__tarj', d: 'M8 8h14l5 6v23H3V14z' }), h('circle', { class: 'ac-herr__ojo', cx: 15, cy: 15, r: 2.4 }), h('path', { class: 'ac-herr__palo', d: 'M9 26l4.5 4.5L21 22' }));
const TXT_E = ['falta usarla en el caso', 'colgada, falta usarla con sus datos', 'colgada y con etiqueta de datos propios'];

function pintarTablero(cuelga) {
  elPeg.replaceChildren(...NIVELES.map((n) => {
    const lista = HERRAMIENTAS[n.id], hechas = lista.filter((t) => estadoHerr(t.id) > 0).length;
    return h('div', { class: 'ac-fila', 'data-nivel': n.id, role: 'group', 'aria-label': 'Herramientas de ' + n.nombre },
      h('div', { class: 'ac-fila__nivel' }, h('b', { text: n.nombre }), h('span', { text: hechas + ' de ' + lista.length })),
      h('div', { class: 'ac-fila__herr' }, lista.map((t) => {
        const e = estadoHerr(t.id);
        return h('button', { type: 'button', class: 'ac-herr', 'data-id': t.id, 'data-e': e, 'data-cuelga': cuelga === t.id, 'aria-pressed': elegida === t.id ? 'true' : 'false', 'aria-label': t.nombre + ': ' + TXT_E[e], onclick: () => elegir(t.id, true) },
          h('span', { class: 'ac-herr__gancho', 'aria-hidden': 'true' }), h('span', { class: 'ac-herr__cuelga' }, dibujo(t), etiqueta()), h('span', { class: 'ac-herr__nom', text: t.corto || t.nombre }));
      })));
  }));
}
function elegir(id, foco) {
  elegida = id;
  elPeg.querySelectorAll('.ac-herr').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false'));
  pintarFicha();
  if (foco && matchMedia('(max-width: 900px)').matches) elFicha.scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' });
}
function pintarFicha() {
  const t = herr(elegida), n = nivelDe(elegida), e = estadoHerr(elegida);
  const linea = (ok, si, no) => h('li', { 'data-ok': ok }, h('span', { class: 'ac-ficha__marca', 'aria-hidden': 'true' }), h('span', { text: ok ? si : no }));
  elFicha.dataset.nivel = n.id;
  elFicha.replaceChildren(...[
    h('p', { class: 'ac-ficha__nivel', text: 'Herramienta de ' + n.nombre }),
    h('h3', { text: t.nombre }),
    h('p', { class: 'ac-ficha__sobre', text: 'La pregunta que responde' }),
    h('p', { class: 'ac-ficha__preg', text: t.pregunta }),
    h('ul', { class: 'ac-ficha__lista' },
      linea(e > 0, 'Colgada: la usaron bien en ' + n.caso + '.', 'Falta usarla en el caso. Se cuelga sola cuando la usan bien en ' + n.caso + '.'),
      linea(e > 1, 'Con etiqueta: ya la usaron con datos de su planta.', 'Falta usarla con sus propios datos, en su 1x1 o en su proyecto.')),
    e === 1 ? h('button', { type: 'button', class: 'ac-bot ac-bot--prim', text: 'Colgar la etiqueta de datos propios', onclick: () => colgar(t.id, 'propia', true) }) : null,
    e === 2 ? h('button', { type: 'button', class: 'ac-bot', text: 'Quitar la etiqueta', onclick: () => colgar(t.id, 'propia', false) }) : null,
    e === 1 ? h('p', { class: 'ac-ficha__nota', text: 'Cuélguenla cuando la hayan usado en su zona. El facilitador la corrobora con su 1x1.' }) : null].filter(Boolean));
}

/* ───────────── La mesa ───────────── */

const elGente = $('#ac-gente'), elSellos = $('#ac-sellos');
let editando = false;

function pintarMesa() {
  const m = E.mesa, hay = m.personas.length > 0, n = NIVELES.find((x) => x.id === E.actual);
  $('#ac-mesa-sub').textContent = hay ? 'Así los ve el registro y el tablero del facilitador.' : 'Antes de entrar al caso, digan quiénes son. Se captura una sola vez.';
  $('#ac-chip').replaceChildren(h('b', { text: hay || !enSesion() ? m.nombre : 'Su mesa' }), h('span', { text: hay ? m.personas.map((p) => p.nombre.split(' ')[0]).join(', ') : 'Capturen a su mesa' }));
  $('#ac-chip').dataset.vacia = hay ? '' : '1';

  if (!hay || editando) elGente.replaceChildren(formaMesa(m));
  else elGente.replaceChildren(
    h('div', { class: 'ac-gafetes' }, m.personas.map((p) => h('div', { class: 'ac-gafete' },
      h('span', { class: 'ac-gafete__clip', 'aria-hidden': 'true' }), h('span', { class: 'ac-gafete__mesa', text: m.nombre }),
      h('b', { text: p.nombre }), h('span', { class: 'ac-gafete__planta', text: p.planta || 'Planta sin capturar' })))),
    h('button', { type: 'button', class: 'ac-bot', id: 'ac-editar', text: 'Cambiar a las personas', onclick: () => { editando = true; pintarMesa(); $('#ac-f-mesa').focus(); } }));

  const S = E.casos[E.actual].sellos, van = S.find((s) => s.estado !== 'sellado');
  elSellos.dataset.nivel = n.id;
  elSellos.replaceChildren(...[
    h('p', { class: 'ac-sellos__sobre' }, h('b', { text: n.nombre }), h('span', { text: n.caso })),
    h('h3', { text: !van ? 'Los 7 sellos están puestos' : van.estado === 'pendiente' && !E.sellados[n.id] ? 'Todavía no empiezan el caso' : 'Van en ' + (SELLO_NOMBRE[van.id] || van.nombre).replace(/^La /, 'la ').replace(/^(Definir|Analizar|Mejorar|Cierre)/, (x) => x.toLowerCase()) }),
    h('ol', { class: 'ac-tira' }, S.map((s, i) => h('li', { 'data-estado': s.estado, 'data-van': van && van.id === s.id },
      h('span', { class: 'ac-sello', 'aria-hidden': 'true' }, h('span', { text: String(i + 1) })),
      h('b', { text: SELLO_CORTO[s.id] || s.corto }), h('small', { text: s.estado === 'pendiente' ? '' : (ESTADO_TXT[s.estado] || s.estadoTxt) + (s.explicaNombre ? ': ' + s.explicaNombre : '') }),
      h('span', { class: 'k-sr', text: (SELLO_NOMBRE[s.id] || s.nombre) + ', ' + (ESTADO_TXT[s.estado] || '') })))),
    van && van.entrega ? h('p', { class: 'ac-sellos__entrega' }, h('b', { text: 'Para este sello entregan: ' }), van.entrega) : null,
    h('p', { class: 'ac-sellos__nota', text: 'El sello lo pone el facilitador cuando una persona de la mesa le explica la entrega.' }),
    h('a', { class: 'ac-bot ac-bot--prim', href: n.pagina + sesion(), 'data-verifica': n.nombre, text: (E.sellados[n.id] || (van && van.estado !== 'pendiente') ? 'Seguir en ' : 'Entrar a ') + n.nombre })].filter(Boolean));
}

function formaMesa(m) {
  const filas = Math.max(4, m.personas.length);
  const fila = (p, i) => h('div', { class: 'ac-forma__fila' },
    h('span', { class: 'ac-forma__n', 'aria-hidden': 'true', text: String(i + 1) }),
    h('label', {}, h('span', { text: 'Nombre' }), h('input', { name: 'nombre', maxlength: 40, autocomplete: 'off', value: p ? p.nombre : '', 'data-id': p ? p.id : '' })),
    h('label', {}, h('span', { text: 'Planta' }), h('input', { name: 'planta', maxlength: 40, autocomplete: 'off', list: 'ac-plantas', value: p ? p.planta : '' })));
  const cuerpo = h('div', { class: 'ac-forma__filas' }, Array.from({ length: filas }, (_, i) => fila(m.personas[i], i)));
  const f = h('form', { class: 'ac-forma', novalidate: true, onsubmit: (ev) => { ev.preventDefault(); guardarMesa(f); } },
    h('label', { class: 'ac-forma__mesa' }, h('span', { text: 'Nombre de la mesa' }), h('input', { id: 'ac-f-mesa', name: 'mesa', maxlength: 30, autocomplete: 'off', value: !m.personas.length && enSesion() ? '' : m.nombre, placeholder: 'Por ejemplo, Mesa 2' })),
    cuerpo,
    h('datalist', { id: 'ac-plantas' }, Array.from({ length: 8 }, (_, i) => h('option', { value: 'Planta ' + (i + 1) }))),
    h('p', { class: 'ac-forma__error', role: 'alert', hidden: true }),
    h('div', { class: 'ac-forma__pie' },
      h('button', { type: 'submit', class: 'ac-bot ac-bot--prim', text: 'Guardar la mesa' }),
      h('button', { type: 'button', class: 'ac-bot', text: 'Agregar a otra persona', onclick: (ev) => { const k = cuerpo.children.length; if (k >= 6) { ev.currentTarget.disabled = true; return; } cuerpo.append(fila(null, k)); cuerpo.lastChild.querySelector('input').focus(); if (k + 1 >= 6) ev.currentTarget.disabled = true; } }),
      editando ? h('button', { type: 'button', class: 'ac-bot', text: 'Dejarla como estaba', onclick: () => { editando = false; pintarMesa(); } }) : null,
      h('span', { class: 'ac-forma__donde', text: enSesion() ? 'Se guarda en el registro de la sesión.' : 'Sin sesión en vivo: se guarda en este navegador.' })));
  return f;
}
function guardarMesa(f) {
  const personas = [...f.querySelectorAll('.ac-forma__fila')].map((r) => ({ id: r.querySelector('[name=nombre]').dataset.id || undefined, nombre: r.querySelector('[name=nombre]').value.trim(), planta: r.querySelector('[name=planta]').value.trim() })).filter((p) => p.nombre);
  const nombre = f.querySelector('[name=mesa]').value.trim() || (enSesion() ? '' : 'Mesa 1'), err = f.querySelector('.ac-forma__error');
  if (!nombre) { err.textContent = 'Escriban el nombre de su mesa. Con él los ve el facilitador, y no se puede repetir.'; err.hidden = false; f.querySelector('[name=mesa]').focus(); return; }
  if (!personas.length) { err.textContent = 'Escriban al menos el nombre de una persona.'; err.hidden = false; f.querySelector('[name=nombre]').focus(); return; }
  /* La misma mesa en los tres casos: la carrera es una sola. */
  for (const n of NIVELES) enCaso(n.id, (R) => R.definirMesa({ nombre, personas }));
  editando = false; refrescar(); suena('bien', { vol: .7 });
  avisar('Mesa guardada: ' + personas.length + (personas.length === 1 ? ' persona' : ' personas') + '.');
  const b = $('#ac-editar'); if (b) b.focus();
}

/* ───────────── Accesos ───────────── */

function pintarAccesos() {
  $('#ac-accesos').replaceChildren(...ACCESOS.map((a) => h('li', { class: 'ac-acceso', 'data-fac': a.facilitador },
    h('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: a.d })),
    h('h3', { text: a.titulo }), h('p', { text: a.texto }),
    a.href ? h('a', { class: 'ac-bot ac-bot--luz', href: a.href, 'data-verifica': a.titulo, text: a.boton })
      : h('button', { type: 'button', class: 'ac-bot ac-bot--luz', 'data-abre-fac': a.facilitador || null, 'data-carpeta': a.id === 'carpeta' || null, text: a.boton }))));
  $('#ac-pie').textContent = (hayRegistro ? '' : 'El registro no cargó: lo que capturen aquí se queda solo en esta página. ') + (enSesion() ? 'Sesión en vivo abierta: el avance viaja al tablero del facilitador.' : 'Sin sesión en vivo: el avance se guarda en este navegador.');
}

/* Antes de salir, revisa que la página exista. Si no, lo dice y se queda aquí. */
document.addEventListener('click', async (ev) => {
  const a = ev.target.closest && ev.target.closest('a[data-verifica]');
  if (!a || ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || !/^https?:$/.test(location.protocol)) return;
  ev.preventDefault();
  /* En sesión en vivo cada mesa guarda en su propio archivo: sin nombre ni personas se pisarían unas a otras. */
  if (a.matches('.ac-nivel a, .ac-sellos a') && enSesion() && !E.mesa.personas.length) { $('#mesa').scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth' }); avisar('Antes de entrar, escriban el nombre de su mesa y quiénes son.', true); $('#ac-f-mesa')?.focus({ preventScroll: true }); return; }
  /* El laboratorio se abre encima del portal: así lo que contesten viaja a la sesión en ese momento. */
  if (/laboratorio\.html$/.test(a.getAttribute('href'))) {
    if (enSesion() && !E.mesa.personas.length) { $('#mesa').scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth' }); avisar('Antes de entrar, escriban el nombre de su mesa y quiénes son.', true); return; }
    abrirLaboratorio({ caso: casoBase === 'black' ? 'black' : 'green', libre: true, pausar: (on) => camino?.mundo.pausar(on), evento: (txt, clave) => REG.evento('nota', { txt, clave }) }); return;
  }
  if (cruzando) return; let ok = true;
  try { ok = (await fetch(a.href.split('#')[0], { method: 'HEAD', cache: 'no-store' })).ok; } catch (e) { avisar('No hay conexión con la computadora del facilitador. Revisen la red y vuelvan a intentar.', true); return; }
  if (ok) { window.DM_REG?.evento('nota', { txt: 'Del portal a ' + a.dataset.verifica }); const i = NIVELES.findIndex((n) => n.nombre === a.dataset.verifica); if (i >= 0) cruzar(a, i); else location.href = a.href; }
  else { a.dataset.falta = ''; avisar(a.dataset.verifica + ' todavía no está en esta computadora. Avísenle al facilitador.', true); }
});

let tAviso = 0;
function avisar(txt, mal) {
  if (mal) suena('mal', { vol: .6 });
  const el = $('#ac-aviso'); el.textContent = txt; el.dataset.mal = mal ? '1' : ''; el.dataset.ve = '1';
  clearTimeout(tAviso); tAviso = setTimeout(() => { el.dataset.ve = ''; }, 5200);
}

/* ───────────── Todo junto ───────────── */

function refrescar({ cuelga = null } = {}) {
  E = leerEstado(); casoBase = E.actual; try { callado++; REG.config({ caso: casoBase }); } catch (e) {} finally { callado--; }
  if (!elegida) elegida = (Object.values(HERRAMIENTAS).flat().find((t) => estadoHerr(t.id) < 2) || HERRAMIENTAS.yellow[0]).id;
  pintarNiveles(); pintarTablero(cuelga); pintarFicha(); pintarAccesos();
  if (!editando || !elGente.querySelector('form')) pintarMesa();
  if (sec.dataset.lista != null) ponerAlDia();
  if (cuelga) { suena('gancho', { vol: 1.2 }); const t = herr(cuelga); avisar((estadoHerr(cuelga) === 2 ? 'Etiqueta colgada: ' : 'Herramienta colgada: ') + t.nombre + '.'); elPeg.querySelector(`[data-id="${cuelga}"]`)?.focus(); }
}

let pendiente = 0;
REG.alCambiar && REG.alCambiar(() => { if (callado) return; clearTimeout(pendiente); pendiente = setTimeout(() => refrescar(), 60); });
let otraPestana = false;
addEventListener('storage', (ev) => { if (ev.key !== 'dm_registro_v1' || elGente.querySelector('form')) return; if (fac.dentro) otraPestana = true; else location.reload(); });

/* ───────────── Modo facilitador ───────────── */
let pedidoCamino = false;
const ponerCamino = () => { if (!pedidoCamino) { pedidoCamino = true; montarCamino().then(llegar); } };
const fac = crearFacilitador({ pausar: (on) => camino?.mundo.pausar(on), alSalir: () => { if (otraPestana) { location.reload(); return; } ponerCamino(); refrescar(); camino?.mundo.pausar(false); camino?.agita(400); } });
document.addEventListener('click', (ev) => {
  if (!ev.target.closest) return;
  if (ev.target.closest('[data-abre-fac]')) fac.pedir();
  if (ev.target.closest('[data-carpeta]')) {
    if (enSesion() && !E.mesa.personas.length) { $('#mesa').scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth' }); avisar('Antes de abrir su carpeta, escriban el nombre de su mesa y quiénes son.', true); return; }
    window.DM_CARPETA.abrir({ caso: E.actual, niveles: NIVELES.filter((n) => E.abierto[n.id]).map((n) => n.id) });
  }
});

window.DM_ACADEMIA = { fac, colgar, estado: () => JSON.parse(JSON.stringify({ actual: E.actual, abierto: E.abierto, sellados: E.sellados, mesa: E.mesa, herramientas: E.herr })), refrescar,
  /* la llama la certificación al oprimir «Abrir Green» */
  alAbrir(id) { const i = NIVELES.findIndex((n) => n.id === id); ponerAlDia().then(() => { enfocar(i >= 0 ? i : NIVELES.findIndex((n) => n.id === E.actual)); (i >= 0 ? campos[i].entra : campos[foco].cinta).focus({ preventScroll: true }); }); } };

refrescar();
if (UM()?.viene && !quieto() && !fac.pedido()) sec.dataset.cruza = ''; /* vienen de una planta: se empieza de cerca y se abre a las tres */
addEventListener('dm-umbral-sola', () => { delete sec.dataset.cruza; });
document.documentElement.dataset.acLista = '';
if (fac.pedido()) await fac.pedir();
if (!fac.dentro) ponerCamino(); else UM()?.quitar(); /* si entraron directo al modo facilitador, la escena espera a que salgan */
