/* Laboratorio de datos: los análisis completos de Green y Black (tf, pictograma, doe, desgaste, historia, ak) en una sola pantalla.
   laboratorio.html?caso=green|black&ver=<herramienta>&etapa=<sello>. Con &etapa, lo que contaría el final antes de tiempo se queda cerrado.
   Los módulos son los mismos del cuaderno: solo piden app.estado(), app.guardar() y app.nombre(). Aquí se les da un estado propio por
   mesa y por caso (dm_laboratorio_v1) y su encabezado viejo se esconde con css/laboratorio.css.
   Dentro de una planta se abre como marco (js/kit/laboratorio.js) y se avisa con postMessage. */

const $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search), CLAVE = 'dm_laboratorio_v1';
const enMarco = window.parent !== window, ORDEN = ['llamada', 'junta', 'gemba', 'dm', 'analyze', 'ic', 'cierre'];
const ETAPA = { dm: 'Definir y medir', analyze: 'Analizar', ic: 'Mejorar y controlar', cierre: 'Cierre' };
const CASOS = {
  green: { nombre: 'Green', titulo: 'La visera que suena', ver: [
    { id: 'datos', t: 'Datos de la planta', s: 'Pareto, mapa térmico, relación y capacidad', m: 'DM_TF', desde: 'dm' },
    { id: 'pictograma', t: 'Pictograma de defectos', s: 'Predigan dónde falla y compárenlo', m: 'DM_PIC', desde: 'dm' },
    { id: 'desgaste', t: 'Desgaste del plato', s: 'Cuándo toca darle mantenimiento', m: 'DM_DES', desde: 'analyze' },
    { id: 'experimento', t: 'Análisis del experimento', s: 'Efectos, interacciones y mejor combinación', m: 'DM_DOE', desde: 'ic' },
    { id: 'historia', t: 'Decisiones con consecuencia', s: 'Ocho decisiones, nueve finales', m: 'DM_HIS', desde: 'cierre' } ] },
  black: { nombre: 'Black', titulo: 'El gasket que se mueve', ver: [
    { id: 'disenar', t: 'Diseñar un experimento', s: 'Practiquen con los datos de la visera', m: 'DM_DOE', desde: 'analyze' },
    { id: 'pasos', t: 'Los siete pasos con datos', s: 'El proyecto completo, análisis por análisis', m: 'DM_AK', desde: 'ic' } ] },
};
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };

const REG = leer('dm_registro_v1');
let caso = CASOS[q.get('caso')] ? q.get('caso') : (REG?.caso === 'black' ? 'black' : 'green'), ver = null;
const mesa = REG?.actual?.[caso] || REG?.actual?.yellow || 'Mesa 1';
const todo = leer(CLAVE) || {}; todo[mesa] ??= previo();
/* Lo que la mesa ya había trabajado en el cuaderno se trae una sola vez. */
function previo() {
  const v = leer('dm_estudio_caso_v1')?.equipos?.[mesa] || {}, r = { green: {}, black: {} };
  for (const k of ['tf', 'his', 'pic', 'des']) if (v[k]) r.green[k] = v[k];
  if (v.ak) r.black.ak = v.ak; if (v.doe) r[v.doe.modo === 'bb' ? 'black' : 'green'].doe = v.doe;
  return r;
}
const avisar = (d) => { if (enMarco) parent.postMessage({ dmLab: true, ...d }, location.origin); };
const trabajadas = new Set();
const estado = () => { const e = (todo[mesa][caso] ??= {}); (e.doe ??= {}).modo = caso === 'black' ? 'bb' : 'gb'; return e; };
let abriendo = false;
/* La primera respuesta es la que cuenta: los módulos dejan corregir después de leer la explicación. */
const HERR_K = ['tf', 'pic', 'des', 'doe', 'ak'];
function primeras(e) {
  const p = (e.prim ??= {});
  for (const k of HERR_K) for (const [id, bien] of Object.entries(e[k]?.aciertos || {})) if (!(id in (p[k] ??= {}))) p[k][id] = !!bien;
}
let avisado = 0;
const app = {
  estado, nombre: () => mesa,
  guardar() {
    if (!abriendo) { primeras(estado()); todo[mesa].t = Date.now(); }
    try { localStorage.setItem(CLAVE, JSON.stringify(todo)); } catch (e) { /* sin espacio */ }
    if (!abriendo) { clearTimeout(avisado); avisado = setTimeout(() => avisar({ que: 'guardo' }), 400); }
    if (abriendo || !ver || trabajadas.has(ver.id)) return; trabajadas.add(ver.id); avisar({ que: 'trabajo', id: ver.id, txt: `Trabajaron en el laboratorio: ${ver.t.toLowerCase()}` });
  },
};
const MODULOS = ['DM_TF', 'DM_PIC', 'DM_DES', 'DM_DOE', 'DM_HIS', 'DM_AK'];
window.DM_SYNC.iniciarDesdeEnlace(); // solo para leer el caso privado en una sesión en vivo; aquí no se envía nada
MODULOS.forEach((m) => window[m].conectar(app));

/* Los textos del cuaderno traen adornos que la academia no usa. Se limpian al pintarse, también dentro de las gráficas. */
const CAMBIOS = [[/(\b[A-Za-z])\s·\s(?=[A-Za-z]\b)/g, '$1 × '], [/(\d[\d.,]*\s?%?)\s*→\s*(?=[\d$])/g, '$1 a '], [/\s+→\s+/g, ', '], [/→/g, ''], [/\s+[·—]\s+/g, ', '], [/^(\d) , /, '$1. '], [/^(\d), (?=[A-ZÁÉÍÓÚ])/, '$1. '], [/\b(Green|Black|Yellow) Belt\b/g, '$1'], [/\s*con datos internos de Daimay/g, ''], [/datos internos de Daimay/g, 'datos de planta'], [/datos reales de Daimay/g, 'datos reales de la planta'], [/^Tu reto/, 'Su reto'], [/Advanced Kaizen/g, 'Proyecto de mejora']];
function limpiar(n) {
  if (n.nodeType === 3) { let t = n.data; if (!/[·→—]|Belt|Daimay|Advanced|Tu reto/.test(t)) return; for (const [a, b] of CAMBIOS) t = t.replace(a, b); if (t !== n.data) n.data = t; return; }
  if (n.nodeType === 1 && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName)) n.childNodes.forEach(limpiar);
}
new MutationObserver((l) => l.forEach((m) => (m.type === 'characterData' ? limpiar(m.target) : m.addedNodes.forEach(limpiar)))).observe(document.body, { childList: true, subtree: true, characterData: true });

/* ── Riel, casos y salida ── */
const etapa = ORDEN.indexOf(q.get('etapa')), cerrada = (h) => etapa >= 0 && ORDEN.indexOf(h.desde) > etapa;
function boton(clase, t, s, alClic) { const b = document.createElement('button'); b.type = 'button'; b.className = clase; const x = document.createElement('b'); x.textContent = t; b.append(x); if (s) { const y = document.createElement('span'); y.textContent = s; b.append(y); } b.onclick = alClic; return b; }
function abrir(h) {
  ver = h; MODULOS.forEach((m) => window[m].cerrar()); abriendo = true;
  $('#lab-hueco').textContent = ''; window[h.m].abrir(); setTimeout(() => { abriendo = false; }, 1200);
  history.replaceState(null, '', `${location.pathname}?${new URLSearchParams({ caso, ver: h.id, ...(etapa >= 0 ? { etapa: q.get('etapa') } : {}), ...(q.has('libre') ? { libre: 1 } : {}) })}`);
  document.title = `${h.t}, laboratorio de datos`; pintar();
}
function pintar() {
  const c = CASOS[caso];
  $('#lab-riel').replaceChildren(...c.ver.map((h) => {
    const no = cerrada(h), b = boton('lab-her', h.t, no ? `Se abre en la etapa ${ETAPA[h.desde]}` : h.s, () => abrir(h));
    b.disabled = no; if (ver === h) b.setAttribute('aria-current', 'page'); return b;
  }));
  /* Dentro de una planta el caso ya está decidido */
  $('#lab-casos').replaceChildren(...(enMarco && !q.has('libre') ? [Object.assign(document.createElement('span'), { textContent: `${c.nombre}, ${c.titulo.toLowerCase()}` })] : Object.keys(CASOS).map((k) => { const b = boton('lab-caso', CASOS[k].nombre, '', () => { if (k !== caso) { caso = k; entrar(); } }); b.setAttribute('aria-pressed', String(k === caso)); return b; })));
}
function entrar(id) {
  const l = CASOS[caso].ver, h = l.find((x) => x.id === id && !cerrada(x)) || l.find((x) => !cerrada(x));
  if (h) { abrir(h); return; }
  ver = null; MODULOS.forEach((m) => window[m].cerrar()); pintar();
  $('#lab-hueco').textContent = `El laboratorio se abre en la etapa ${ETAPA[l[0].desde]}. Primero vean la planta y junten sus datos.`;
}
const salir = () => { clearTimeout(avisado); avisar({ que: 'guardo' }); if (enMarco) avisar({ que: 'cerrar' }); else location.href = 'academia.html'; };
$('#lab-salir').textContent = enMarco && !q.has('libre') ? 'Volver a la planta' : 'Volver al taller';
$('#lab-salir').onclick = salir;
/* Esc cerraba el módulo y dejaba la pantalla vacía: aquí Esc regresa a la planta. */
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; e.stopImmediatePropagation(); if (enMarco) salir(); }, true);
entrar(q.get('ver'));
window.__lab = { entrar, get ver() { return ver?.id; }, todo };
