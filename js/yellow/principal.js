/* Yellow, «La burbuja del DP-220»: la planta 3D donde se vive el caso.
   El estado se comparte en localStorage «dm_estudio_caso_v1» y con el registro (DM_REG).
   Parámetros: ?hora=16:10  ?reloj=pausa|<escala>  ?fac (controles del facilitador)  ?calidad=  ?vista=  ?etapa=  ?limpio  ?reducido
   Teclas del facilitador: Alt + Mayús + P pausa, Alt + Mayús + . y , aceleran y frenan, Alt + Mayús + T salta al siguiente turno. */
import { crearMundo, hayWebGL2 } from '../kit/motor.js';
import { crearNave } from '../kit/nave.js';
import { crearCine } from '../kit/cine.js';
import { crearSonido } from '../kit/sonido.js';
import { silencio as calla, silenciar } from '../kit/efectos.js';
import { crearVoz } from '../kit/voz.js';
import { crearHud, h, pulir, boton } from '../kit/hud.js';
import { crearInstrumento } from '../kit/instrumentos.js';
import { crearReloj, TURNO_TXT, textoHora } from './reloj.js';
import { crearPlanta, ZONAS, zonaDeX } from './planta.js';
import { crearAvatar, retratos, VISITANTES } from '../kit/avatar.js';
import { crearVistas } from '../kit/vistas.js';
import { trabajoContencion, trabajoFrases, crearLado } from './mesa.js';
import { CZ, piezas } from './comun.js';
import { trabajoPareto, trabajoMedicion, trabajoTurnos } from './medir.js';
import { trabajoVentana, trabajoPruebas, trabajoCausas } from './analizar.js';
import { trabajoMejora, trabajoPiloto, trabajoControl } from './mejorar.js';
import { trabajoA3, trabajoFinal, textoFinal } from './cerrar.js';

const q = new URLSearchParams(location.search), C = window.DM_CASO, HAL = window.DM_HALLAZGOS, DIA = window.DM_DIALOGOS, MOTOR = window.DM_MOTOR, REG = () => window.DM_REG;
if (q.has('limpio')) document.body.classList.add('y-limpio');

/* ───────────── estado compartido con el cuaderno ───────────── */
const CLAVE = 'dm_estudio_caso_v1';
function nuevoEstado() { const s = MOTOR.estadoNuevo(); s.flags = {}; s.gemba = { notas: [], claves: [], visitadas: [] }; s.chats = {}; return s; }
function leerTodo() { let d = null; try { d = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* vacío */ } if (!d || !d.equipos) d = { actual: 'Mesa 1', equipos: {} }; if (!d.equipos[d.actual]) d.equipos[d.actual] = nuevoEstado(); return d; }
const datos = leerTodo();
/* El nombre de la mesa lo pone el portal, en el registro. Aquí se sigue ese nombre y el avance se queda con la mesa. */
(() => {
  let n = ''; try { n = JSON.parse(localStorage.getItem('dm_registro_v1'))?.actual?.yellow || ''; } catch (e) { /* sin registro */ }
  if (!n || n === datos.actual) return;
  if (!datos.equipos[n]) { datos.equipos[n] = datos.equipos[datos.actual]; delete datos.equipos[datos.actual]; }
  datos.actual = n; try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* sin espacio */ }
})();
function S() { const s = datos.equipos[datos.actual]; s.flags ??= {}; s.chats ??= {}; s.expediente ??= ['E01', 'E05']; const g = s.gemba ??= {}; for (const k of ['notas', 'claves', 'visitadas', 'vistos', 'cronos']) g[k] ??= []; g.fichas ??= {}; return s; }
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* sin espacio */ } try { REG()?.observar?.(); } catch (e) { console.error(e); } }
const agrega = (l, v) => { if (v && !l.includes(v)) { l.push(v); return true; } return false; };

let etapa = 'llamada';
REG()?.config({ caso: 'yellow', mesa: () => datos.actual, estado: S, etapa: () => etapa,
  /* La mesa siguió en otra laptop: se toma lo que ya había guardado en la sesión y se vuelve a abrir la planta con eso. */
  adoptar: (e, caso) => { if (caso !== 'yellow' || !((e.expediente || []).length > 2 || e.ej1 || e.criterio || e.contencion || e.gemba?.notas?.length)) return; datos.equipos[datos.actual] = e; try { localStorage.setItem(CLAVE, JSON.stringify(datos)); location.reload(); } catch (x) { /* sin espacio */ } } });
const AV = () => { try { return REG()?.avance('y3d') || {}; } catch (e) { return {}; } };
const avance = AV();
function guardarAvance(extra = {}) { Object.assign(avance, extra, { etapa, min: reloj ? Math.round(reloj.min) : avance.min }); try { REG()?.avance('y3d', avance); } catch (e) { /* opcional */ } }

/* ───────────── mundo, nave, HUD ───────────── */
let avisoPlanta = null, reloj = null, vistas = null, det = null, bajaDet = [], entrevistando = false, escuchando = false, midiendo = false;
const XO = -16.4, ZO = 7.2; /* oficina de línea, igual que en planta.js */
if (!hayWebGL2()) { document.body.append(h('p', { class: 'y-sinjs', text: 'Este equipo no puede mostrar la planta en 3D. Abran la página en Edge o Chrome actualizado.' })); throw new Error('sin WebGL 2'); }
const mundo = crearMundo({ lienzo: '#escena', calidad: q.get('calidad') || 'auto', reducido: q.has('reducido') ? true : undefined, camara: { p: [-1.5, 10.5, 21.5], t: [-1.5, .6, -1.2], polar: [.2, 1.5], distancia: [1.1, 30], teclado: false, caminar: false } });
const hud = crearHud(mundo, { nivel: 'yellow' });
const carga = hud.carga({ titulo: 'La burbuja del DP-220', pista: 'Abriendo la planta 3, línea L2' });

const hora0 = (() => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(q.get('hora') || ''); if (m) return +m[1] * 60 + +m[2]; return avance.min > 0 ? avance.min : 11 * 60 + 5; })();
reloj = crearReloj(mundo, { min: hora0, escala: +q.get('reloj') > 0 ? +q.get('reloj') : 30 });
if (q.get('reloj') === 'pausa') reloj.pausa = true;

const nave = crearNave(mundo, {
  ancho: 64, fondo: 40, centroZ: 3, turno: reloj.turno,
  zonaActiva: { x0: -12.5, x1: 11.5, z0: -3.4, z1: 5 },
  ventanas: { muros: ['fondo', 'izq', 'der'] }, columnas: { cada: 16, desfase: -6.6, filas: [-7.5, 22.4] }, relleno: { racks: true, linea: {}, tarimas: false, conos: false },
  portones: [{ muro: 'izq', pos: 3.3, ancho: 4.6, alto: 4.6, abierto: .7, rotulo: 'Andén 1' }, { muro: 'der', pos: 3.3, ancho: 4.6, alto: 4.6, abierto: .25, rotulo: 'Embarques' }],
  pasillos: [{ centro: 3.3, ancho: 2.2, de: -30, a: 30, color: '#2E9461', opacidad: .42 }],
  zonas: [
    { x0: -19.9, z0: -2.95, x1: -12.4, z1: 1.3, rotulo: 'B' }, { x0: -12, z0: -2.7, x1: -7.1, z1: .75, rotulo: '30' },
    { x0: -6.4, z0: -2.1, x1: -1.6, z1: -.4, rotulo: '40', achurado: { x0: -6.4, z0: -.7, x1: -1.6, z1: -.4 } },
    { x0: -.1, z0: -2.7, x1: 3.5, z1: .3, rotulo: '50' }, { x0: 7.6, z0: -2.7, x1: 10.9, z1: 1.0, rotulo: '70' },
    { x0: -1.4, z0: .7, x1: 1.1, z1: 1.6, color: 'blanco', opacidad: .5 }, { x0: -7.7, z0: .85, x1: -5.3, z1: 1.75, color: 'blanco', opacidad: .5 }
  ],
  letreros: [
    { num: '30', nombre: 'Adhesivo', sub: 'Una capa con pistola', x: -9.5, z: -.6, y: 4.2 }, { num: '40', nombre: 'Reposo', sub: 'Carritos en espera', x: -4, z: -1.2, y: 4.2 },
    { num: '50', nombre: 'Laminado', sub: 'Vinil con rodillo', x: 2.2, z: -.6, y: 4.2, activo: true }, { num: '70', nombre: 'Inspección', sub: 'Revisión final', x: 8.9, z: -.6, y: 4.2 }
  ]
});
const sonido = crearSonido({ volumen: .5, silencio: calla(), ambiente: { nave: .6, extractor: .4, banda: .35 } });
const voz = crearVoz({ personajes: Object.fromEntries(Object.entries(C.personajes).map(([id, p]) => [id, { genero: p.genero, tono: p.voz?.pitch, ritmo: p.voz?.rate }])) });
carga.avance(.35, 'Armando la línea');
const planta = await crearPlanta(mundo, nave, { reloj, sonido });
const { act, A } = planta, cam = mundo.cam;
carga.avance(.7, 'Entra el turno');
cam.limitar({ min: [-20.5, .4, -4], max: [15.5, 2.6, 10] });

/* ───────────── el avatar: la mesa camina la planta ───────────── */
const enCine = () => document.body.classList.contains('y-cine');
const pideAvatar = !avance.avatar && !q.has('limpio') && !(q.has('fac') && q.get('final'));
const av = await crearAvatar(mundo, { modelo: avance.avatar?.modelo || VISITANTES[0], nombre: avance.avatar?.quien || '', x: avance.pos?.[0] ?? -11.2, z: avance.pos?.[1] ?? 4.6,
  area: { x0: -21, x1: 15.6, z0: -3.1, z1: 10.4 }, personas: () => Object.values(act), moviles: () => planta.carros, permitido: () => !enCine() && !entrevistando && vistas?.vista !== 'mesa' && !document.querySelector('.k-capa--modal > *') });
carga.avance(.9, 'Les ponen el chaleco');

/* ───────────── barra, expediente, libreta, sellos, pausa ───────────── */
const ETAPAS = [
  { id: 'llamada', n: 'La llamada', mision: 'Escuchen al cliente y decidan cómo lo protegen hoy' },
  { id: 'junta', n: 'La junta', mision: 'Escuchen la junta y separen hechos de opiniones' },
  { id: 'gemba', n: 'Gemba', mision: 'Recorran la línea: miren, midan y pregunten' },
  { id: 'dm', n: 'Definir y medir', mision: 'Definan el problema con datos y arreglen la medición' },
  { id: 'analyze', n: 'Analizar', mision: 'Demuestren cada causa con evidencia' },
  { id: 'ic', n: 'Mejorar y controlar', mision: 'Elijan la contramedida, prueben y sostengan' },
  { id: 'cierre', n: 'Cierre', mision: 'Vean su final y expliquen su A3' }
];
const PUNTOS = [
  { id: 'G06', nombre: 'Tambos de adhesivo', ancla: 'tambo', vista: 'cerca_tambo', zona: 'bod' },
  { id: 'G08', nombre: 'Rollos de vinil', ancla: 'vinil', vista: 'cerca_vinil', zona: 'bod' },
  { id: 'X01', nombre: 'Tablero de mantenimiento', ancla: 'tablero', vista: 'cerca_tablero', zona: 'bod', persona: 'donchuy' },
  { id: 'G09', nombre: 'Puesto de adhesivo', ancla: 'e30', vista: 'e30', zona: 'e30', puesto: 'p30', ins: ['termo'] },
  { id: 'G11', nombre: 'Manómetro de la pistola', ancla: 'manometro', vista: 'cerca_manometro', zona: 'e30', ins: ['mano'] },
  { id: 'G01', nombre: 'Carritos en reposo', ancla: 'reposo', vista: 'cerca_reposo', zona: 'e40', ins: ['crono', 'termo'] },
  { id: 'G02', nombre: 'Pared del reposo', ancla: 'pared', vista: 'cerca_pared', zona: 'e40' },
  { id: 'G05', nombre: 'Hoja pegada en el reposo', ancla: 'ods', vista: 'cerca_ods', zona: 'e40' },
  { id: 'G04', nombre: 'Extractor', ancla: 'extractor', vista: 'cerca_extractor', zona: 'e50' },
  { id: 'G10', nombre: 'Rodillo laminador', ancla: 'rodillo', vista: 'cerca_rodillo', zona: 'e50', puesto: 'p50' },
  { id: 'G03', nombre: 'Termómetro de pared', ancla: 'termo', vista: 'cerca_termo', zona: 'e50', ins: ['termo'] },
  { id: 'G07', nombre: 'Mesa de inspección', ancla: 'muestra', vista: 'cerca_muestra', zona: 'e70', puesto: 'p70' },
  { id: 'X02', nombre: 'Retén de calidad', ancla: 'reten', vista: 'cerca_reten', zona: 'ret' }
];
const NOMBRE_ZONA = Object.fromEntries(ZONAS.map(z => [z.id, z.num === 'B' || z.num === 'R' ? z.nombre : `Estación ${z.num}, ${z.nombre.toLowerCase()}`]));
const vistos = () => S().gemba.vistos.concat(avance.extra || []);
const misionDe = () => { const E = ETAPAS.find(e => e.id === etapa), i = ETAPAS.indexOf(E); return { sobre: `Etapa ${i + 1} de 7, ${E.n.toLowerCase()}`, texto: E.mision, ...(etapa === 'gemba' ? { hecho: PUNTOS.filter(p => vistos().includes(p.id)).length, total: PUNTOS.length } : {}) }; };

const barra = hud.barra({ caso: 'La burbuja del DP-220', lugar: 'Planta 3, línea L2', reloj: Math.floor(reloj.min % 1440), mision: { sobre: '', texto: '' }, salirA: 'academia.html' });
const exp = hud.expediente({ evidencias: C.evidencias, ganadas: S().expediente.slice(), caja: 'Yellow' });
const lib = hud.libreta({ notas: avance.notas || [], alIr: p => { if (PUNTOS.some(x => x.id === p?.id)) av.visitar(p.id); }, alCambiar: notas => guardarAvance({ notas: notas.slice(-80) }) });
const som = hud.sombras({ dominadas: avance.dominadas || [] });
hud.pausa.config({ alPausar: on => { mundo.velocidad = on ? 0 : 1; relojPausaHud(on); }, salirA: 'academia.html', caso: 'Yellow, la burbuja del DP-220',
  sonido: { valor: !sonido.silencio, al: on => { sonido.silencio = !on; silenciar(!on); } }, voz: { valor: true, al: on => { voz.activa = on; if (!on) voz.cancelar(); } } });
hud.sellos.config({ alPausar: on => { mundo.velocidad = on ? 0 : 1; relojPausaHud(on); } });
let pausaFac = reloj.pausa, pausaMesa = false; function relojPausaHud(on) { reloj.pausar(on || pausaFac || pausaMesa); }

/* ───────────── recorrido: vistas, mapa de la línea, teclas ───────────── */
let vistaActual = 'general';
async function irA(nombre, dur = 1.7) { if (!cam.vistas?.[nombre] && !planta.VISTAS[nombre]) return; vistaActual = nombre; sonido.tocar('vuelo', { vol: .4 }); guardarAvance({ vista: nombre }); return cam.ir(nombre, { dur: hudQuieto() ? .01 : dur }); }
const hudQuieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('k-quieto') || q.has('reducido');
const mapa = h('nav', { class: 'y-mapa', 'aria-label': 'Mapa de la línea L2' });
const botonesMapa = {};
[...ZONAS.map((z, i) => ({ ...z, tecla: i + 1 })), { id: 'oficina', num: 'Of', nombre: 'Oficina', tecla: 7, fuera: true }, { id: 'general', num: 'L2', nombre: 'Toda la línea', tecla: 0, fuera: true }].forEach(z => {
  const cuenta = h('i'), b = h('button', { type: 'button', class: z.fuera ? 'y-fuera' : '', title: `Ir a ${z.nombre.toLowerCase()} (tecla ${z.tecla})`, onclick: () => irZona(z.id) }, h('b', { text: z.num }), h('span', { text: z.nombre }), cuenta);
  botonesMapa[z.id] = { b, cuenta, z }; mapa.append(b);
});
document.body.append(mapa);
addEventListener('keydown', e => {
  if (e.altKey && e.shiftKey) return teclaFac(e);
  if (e.target.closest?.('input, textarea, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey || document.body.classList.contains('y-cine')) return;
  const z = Object.values(botonesMapa).find(x => String(x.z.tecla) === e.key); if (z && !entrevistando && !document.querySelector('.k-capa--modal *, [aria-modal="true"]')) { irZona(z.z.id); e.preventDefault(); }
});
/* El mapa salta de estación: el avatar aparece ahí y la cámara vuela con él. «Toda la línea» solo levanta la vista. */
const PIE = { bod: [-14.6, 1.9], e30: [-9.5, 1.5], e40: [-4, .8], e50: [2.2, 1.3], e70: [8.9, 1.7], ret: [13.1, -.9], oficina: [XO + 1.4, 8.7, -2.4] };
function irZona(id) {
  cerrarPunto(); sonido.tocar('vuelo', { vol: .4 }); mundo.lienzo.focus({ preventScroll: true }); if (vistas.vista === 'mesa') vistas.poner('mitad');
  if (id === 'general') { av.cancelar(); av.soltarCamara(); av.ocultar(false); return irA('general'); }
  const p = PIE[id]; if (!p) return; vistaActual = id; guardarAvance({ vista: id }); return av.saltar({ x: p[0], z: p[1] }, p[2] ?? Math.PI, { dur: hudQuieto() ? .01 : 1.4 });
}
/* Al cerrar lo que estaban viendo, la cámara regresa detrás de ustedes */
function volver() { setTimeout(() => { if (!det && !entrevistando && !escuchando && !enCine() && !av.siguiendo) av.seguir({ dur: hudQuieto() ? .01 : 1.1 }); }, 40); }
let zonaCam = 'e50';
setInterval(() => {
  const x = av.siguiendo ? av.posicion.x : cam.estado().t.x, lejos = mundo.camera.position.y > 7;
  zonaCam = lejos ? 'general' : (av.siguiendo ? av.posicion.z > 5 : mundo.camera.position.z > 9) && x < -12 ? 'oficina' : zonaDeX(x);
  for (const [id, o] of Object.entries(botonesMapa)) o.b.setAttribute('aria-current', String(id === zonaCam));
  botonesMapa.e40.cuenta.textContent = planta.lugar.slots.filter(Boolean).length || '';
  barra.reloj(Math.floor(reloj.min % 1440));
}, 400);

/* ───────────── tarjeta de etapa ───────────── */
let abierta = null; /* la etapa que está desplegada en la lista */
const tarjeta = h('section', { class: 'y-etapa', 'aria-label': 'Qué toca ahora' }); document.body.append(tarjeta);
function pintarEtapa() {
  const ul = h('ul', { class: 'y-pend' });
  const P = pendientes();
  for (const E of ETAPAS) { const l = P.filter(t => t.etapa === E.id), n = l.filter(t => t.hecho).length, on = E.id === abierta;
    ul.append(h('li', { class: 'y-pend__e', data: { hecho: n === l.length ? '' : null } }, h('button', { type: 'button', 'aria-expanded': String(on), onclick: () => { abierta = on ? null : E.id; pintarEtapa(); [...tarjeta.querySelectorAll('.y-pend__e > button')][ETAPAS.indexOf(E)]?.focus(); } }, h('b', { text: E.n }), h('em', { text: `${n} de ${l.length}` })),
      on && h('ul', null, l.map(t => h('li', null, h('button', { type: 'button', data: { hecho: t.hecho ? '' : null }, onclick: () => { ponerEtapa(t.etapa, { silencio: true }); t.al(); } }, h('i', { 'aria-hidden': 'true' }), h('span', null, h('b', { text: t.titulo }), h('small', { text: t.nota }))))))));
  }
  tarjeta.replaceChildren(h('h2', { text: 'Lo que falta' }), h('p', { text: 'En el orden que quieran' }), ul, h('div', { class: 'y-acc' }, boton({ texto: 'Las siete etapas y sus sellos', tam: 'chico', tipo: 'plano', al: abrirEtapas })));
  barra.mision(misionDe());
}
/* Lista de pendientes: se puede tomar cualquiera. Lo que se ve en la planta se camina; lo que se piensa se hace en la mesa. */
const entrevistas = () => Object.keys(S().chats).filter(id => id !== 'coach' && S().chats[id].some(m => m.de === 'yo')).length;
function pendientes() {
  const vio = avance.vio || {}, con = T.contencion.estado(), fr = T.frases.estado(), n = PUNTOS.filter(p => vistos().includes(p.id)).length, k = entrevistas();
  const t = id => ({ etapa: T[id].etapa, titulo: T[id].titulo, nota: T[id].estado().texto, hecho: T[id].estado().hecho, al: () => vistas.abrir(T[id]) });
  return [
    { etapa: 'llamada', titulo: 'Contestar la llamada', nota: vio.llamada ? 'Ya la oyeron. Pueden repetirla' : 'Suena en la oficina de línea', hecho: !!vio.llamada, al: () => av.visitar('llamada') },
    { etapa: 'llamada', titulo: 'Decidir la contención', nota: con.texto, hecho: con.hecho, al: () => vistas.abrir(T.contencion) },
    { etapa: 'junta', titulo: 'Oír la junta', nota: vio.junta ? 'Ya la oyeron. Pueden repetirla' : 'Se juntan frente al tablero de la línea', hecho: !!vio.junta, al: () => av.visitar('junta') },
    { etapa: 'junta', titulo: 'Separar las 12 frases', nota: fr.texto, hecho: fr.hecho, al: () => vistas.abrir(T.frases) },
    { etapa: 'gemba', titulo: 'Mirar la línea', nota: `${n} de ${PUNTOS.length} puntos`, hecho: n === PUNTOS.length, al: abrirPuntos },
    { etapa: 'gemba', titulo: 'Hablar con la gente', nota: `${k} ${k === 1 ? 'persona' : 'personas'}, mínimo 3`, hecho: k >= 3, al: abrirPersonas },
    ...['pareto', 'medicion', 'turnos', 'ventana', 'pruebas', 'causas', 'mejora', 'piloto', 'control', 'final', 'a3'].map(t)
  ];
}
let detPuntos = null;
function abrirPuntos() {
  detPuntos?.cerrar(); const ul = h('ul', { class: 'y-lista' });
  PUNTOS.forEach((p, i) => ul.append(h('li', null, h('div', null, h('b', { text: `${i + 1}. ${p.nombre}` }), h('span', { text: NOMBRE_ZONA[p.zona] + (vistos().includes(p.id) ? '. Ya lo vieron' : '') })), boton({ texto: 'Caminar ahí', tam: 'chico', al: () => { detPuntos.cerrar(); av.visitar(p.id); } }))));
  detPuntos = hud.detalle({ lado: 'izq', sobre: 'Gemba', titulo: 'Puntos de la línea', nodo: ul, acciones: [{ texto: 'Seguir en la planta', al: () => detPuntos.cerrar() }] });
}
function ponerEtapa(id, { silencio = false } = {}) { if (!ETAPAS.some(e => e.id === id)) return; etapa = id; abierta = id; try { REG()?.etapa?.(id); } catch (e) { /* opcional */ } guardarAvance(); pintarEtapa(); if (!silencio) hud.decir?.('Etapa: ' + ETAPAS.find(e => e.id === id).n); }
let detEtapas = null;
function abrirEtapas() {
  detEtapas?.cerrar(); const ul = h('ul', { class: 'y-lista' });
  ETAPAS.forEach((E, i) => ul.append(h('li', { data: { actual: E.id === etapa ? '' : null } }, h('div', null, h('b', { text: `${i + 1}. ${E.n}` }), h('span', { text: E.mision })),
    boton({ texto: E.id === etapa ? 'Pedir sello' : 'Ir a esta etapa', tam: 'chico', tipo: E.id === etapa ? 'prim' : undefined, al: () => { detEtapas.cerrar(); if (E.id === etapa) hud.sellos.pedir(E.id); else ponerEtapa(E.id); } }))));
  detEtapas = hud.detalle({ lado: 'izq', sobre: 'Yellow, siete sellos', titulo: 'Las siete etapas', nodo: ul, acciones: [{ texto: 'Seguir en la planta', al: () => detEtapas.cerrar() }] });
}

/* ───────────── puntos de observación ───────────── */
const OPI = /\b(creo|creemos|seguro|seguramente|siempre|nunca|porque|por culpa|culpa|flojo|floja|mal hecho|no le importa|deber[ií]an?|parece que|a lo mejor|obvio|es normal|se nota que|no saben?|descuid\w+|yo digo|para m[ií])\b/i;
function pistaDe(txt) {
  if (!txt.trim()) return { tono: 'info', t: 'Anoten solo lo que ven desde aquí. La libreta pone la hora y el lugar.' };
  if (OPI.test(txt)) return { tono: 'alerta', t: 'Eso suena a explicación. ¿Qué vieron exactamente? Pueden guardarlo como opinión y volverlo hecho midiendo.' };
  if (/\d/.test(txt)) return { tono: 'ok', t: 'Trae un número. Con la hora y el lugar, otra persona lo puede comprobar.' };
  return { tono: 'info', t: 'Un hecho dice qué, dónde y cuándo. Si otra mesa viniera ahora, ¿vería lo mismo?' };
}
const ctrlPunto = {};
for (const [i, p] of PUNTOS.entries()) ctrlPunto[p.id] = hud.punto({ ancla: A[p.ancla], n: i + 1, titulo: p.nombre, estado: vistos().includes(p.id) ? 'visto' : 'nuevo', al: () => av.visitar(p.id), alEnfocar: () => {} });
function cerrarPunto() { document.body.classList.remove('y-det'); bajaDet.forEach(f => { try { f(); } catch (e) { /* ya no está */ } }); bajaDet = []; const d = det; det = null; midiendo = false; d?.cerrar(); if (d) volver(); }
function marcarVisto(p) {
  const s = S(), g = s.gemba, t = reloj.turno, hal = HAL[p.id], zonaEst = p.zona === 'ret' ? 'e70' : p.zona;
  let nuevo;
  if (hal) { nuevo = agrega(g.vistos, p.id); (hal.claves || []).forEach(k => agrega(g.claves, k)); if (t === 2) (hal.claves2 || []).forEach(k => agrega(g.claves, k)); }
  else { avance.extra ??= []; nuevo = agrega(avance.extra, p.id); if (nuevo) REG()?.evento?.('hallazgo', { que: 'Observaron en la planta', valor: p.nombre, codigo: p.id, sello: 'gemba', clave: 'vio:' + p.id }); }
  agrega(g.visitadas, zonaEst);
  if (nuevo) agrega(g.notas, `${p.id}, ${NOMBRE_ZONA[p.zona]} (${TURNO_TXT[t]}, ${reloj.texto}): lo vieron en la planta 3D.`);
  guardar(); guardarAvance(); ctrlPunto[p.id].estado('visto'); pintarEtapa();
  if (hal?.desbloquea?.length) for (const e of hal.desbloquea) if (!exp.tiene(e)) { agrega(s.expediente, e); guardar(); hud.evidencia.ganar(e, { por: 'al revisar ' + p.nombre.toLowerCase() }); }
}
/* Para quien no alcanza a distinguirlo en la pantalla: lo que hay en el punto a esta hora, sin la conclusión. */
function loQueSeVe(hal) {
  const obs = hal?.obs && (hal.obs[reloj.turno] || hal.obs[1]); if (!obs) return null;
  const d = h('details', { class: 'y-ve' }, h('summary', { text: 'No alcanzamos a verlo bien' }), h('p', { text: pulir(obs) }));
  return d;
}
async function abrirPunto(p) {
  cerrarPunto(); sonido.tocar('clic'); av.soltarCamara(); irA(p.vista, 1.5); marcarVisto(p);
  /* se asoman: el avatar se quita de en medio cuando la cámara ya va llegando */
  setTimeout(() => { if (det && !av.siguiendo) av.ocultar(true); }, hudQuieto() ? 0 : 650);
  const hal = HAL[p.id], t0 = reloj.min, llevan = h('b', { text: '0' }), ta = h('textarea', { 'aria-label': 'Lo que ven aquí', placeholder: 'Por ejemplo: a las 4:10 hay dos carritos formados.' }), pista = h('p', { class: 'y-pista', role: 'status' });
  const pinta = () => { const k = pistaDe(ta.value); pista.dataset.tono = k.tono; pista.textContent = k.t; }; ta.addEventListener('input', pinta); pinta();
  const anota = tipo => { const texto = ta.value.trim(); if (!texto) { ta.focus(); return; }
    lib.anotar({ texto: `${texto} (${reloj.texto}, ${TURNO_TXT[reloj.turno]})`, tipo, punto: { id: p.id, nombre: p.nombre } });
    if (tipo === 'hecho') REG()?.evento?.('hallazgo', { que: `Hecho visto en ${p.nombre.toLowerCase()}`, valor: texto, punto: p.id, hora: reloj.texto, turno: reloj.turno, sello: 'gemba' });
    ta.value = ''; pinta(); hud.aviso({ texto: tipo === 'hecho' ? 'Anotado como hecho, con hora y lugar' : 'Anotado como opinión. Busquen el dato que la vuelva hecho', tono: 'ok' }); sonido.tocar('bien', { vol: .3 }); };
  const nodo = h('div', { class: 'y-obs' },
    h('p', { class: 'y-aqui' }, 'Llevan ', llevan, ' min de planta mirando este punto. No pregunten todavía: miren.'),
    loQueSeVe(hal),
    h('div', null, h('h3', { text: 'Anoten lo que ven' }), ta, pista, h('div', { class: 'y-fila' }, boton({ texto: 'Anotar como hecho', tipo: 'prim', tam: 'chico', al: () => anota('hecho') }), boton({ texto: 'Anotar como opinión', tam: 'chico', al: () => anota('opinion') }))));
  const iv = setInterval(() => { llevan.textContent = Math.max(0, Math.round(reloj.min - t0)); }, 500); bajaDet.push(() => clearInterval(iv));
  if (p.ins) { const caja = h('div', { class: 'y-ins' }, h('h3', { text: 'Midan aquí' })); for (const k of p.ins) caja.append(montarInstrumento(k, p)); nodo.append(caja); }
  const acciones = [];
  if (hal?.dice) acciones.push({ texto: 'Escuchar lo que dicen aquí', al: () => escuchar(p, hal) });
  const quien = p.persona ? act[p.persona] : p.puesto ? planta.PUESTO[p.puesto].actor : null;
  if (quien && quien.visible && DIA.personajes[quien.id]) acciones.push({ texto: 'Hablar con ' + quien.nombre, al: () => { cerrarPunto(); buscar(quien.id); } });
  acciones.push({ texto: 'Seguir en la planta', al: cerrarPunto });
  document.body.classList.add('y-det');
  det = hud.detalle({ lado: 'der', sobre: `${NOMBRE_ZONA[p.zona]}. ${reloj.texto}, ${TURNO_TXT[reloj.turno]}`, titulo: p.nombre, nodo, acciones, alCerrar: () => { if (det) { det = null; cerrarPunto(); volver(); } } });
  det.punto = p.id;
}
let aciertos = avance.aciertos || 0;
async function escuchar(p, hal) {
  escuchando = true; cerrarPunto(); const pj = C.personajes[hal.dice.quien], correcta = hal.tipo === 'H' ? 'hecho' : 'opinion';
  /* hal.porque es la clave del facilitador (trae cifras de etapas que la mesa aún no vive): a la mesa se le da el criterio, no la respuesta */
  const porque = hal.tipo === 'H' ? 'Alguien lo midió o está escrito. Otra persona lo puede comprobar.' : 'Nadie lo ha medido todavía. ¿Qué dato lo volvería un hecho?', r = await hud.hallazgo({ n: PUNTOS.indexOf(p) + 1, lugar: NOMBRE_ZONA[p.zona].toLowerCase(), titulo: p.nombre, dice: { quien: pj.nombre, texto: hal.dice.frase },
    correcta, porque: { hecho: porque, opinion: hal.tipo === 'S' ? 'Es un supuesto: suena lógico, pero nadie lo ha comprobado. ¿Cómo lo probarían?' : porque }, punto: { id: p.id, nombre: p.nombre } });
  if (r?.respuesta) { const s = S(); (s.gemba.fichas[p.id] ??= {}).tipo = r.respuesta === 'hecho' ? 'H' : hal.tipo === 'S' ? 'S' : 'O'; guardar();
    if (r.acierto) { aciertos++; guardarAvance({ aciertos }); if (aciertos >= 5 && !som.dominadas().includes('hechos')) { som.colgar('hechos'); guardarAvance({ dominadas: som.dominadas() }); } } }
  if (r?.respuesta) await porQue(p.id, r.respuesta === 'hecho' ? 'un hecho' : 'una opinión');
  escuchando = false; pintarEtapa(); volver();
}
/* Decir por qué obliga a los cuatro a ponerse de acuerdo. Se puede dejar para después. */
async function porQue(id, que) {
  const f = S().gemba.fichas[id], ta = h('textarea', { id: 'y-porque', class: 'k-campo', rows: 3, maxlength: 240, placeholder: 'Por ejemplo: porque lo midieron con el cronómetro.' }); ta.value = f.porque || '';
  const m = hud.modal({ titulo: `¿Por qué dicen que es ${que}?`, ancho: 520, nodo: h('div', { class: 'y-trab' }, h('label', { class: 'y-nota', for: 'y-porque', text: 'En una frase, con sus palabras.' }), ta), acciones: [{ texto: 'Guardar', tipo: 'prim', valor: true }, { texto: 'Ahora no', valor: false }] }); requestAnimationFrame(() => ta.focus());
  if (await m.fin && ta.value.trim()) { f.porque = ta.value.trim(); guardar(); }
}

/* ───────────── instrumentos ───────────── */
const lecturas = [];
function dejarLectura(anclaObj, texto, sub) { const e = hud.etiqueta({ ancla: anclaObj, texto, sub, cifra: true, tono: 'tinta' }); e.golpe?.(); lecturas.push(e); setTimeout(() => { e.quitar(); lecturas.splice(lecturas.indexOf(e), 1); }, 26000); if (lecturas.length > 3) lecturas.shift().quitar(); }
function montarInstrumento(k, p) {
  const caja = h('div');
  if (k === 'termo') {
    const ins = crearInstrumento('termohigrometro', { nombre: 'Termohigrómetro', semilla: 'y' + p.id });
    ins.montar(caja, { tema: 'vidrio', compacto: true, sinBoton: true });
    caja.append(h('div', { class: 'y-fila' }, boton({ texto: 'Medir la temperatura aquí', tam: 'chico', al: async () => {
      const T = planta.temperatura() + (p.zona === 'e50' || p.zona === 'e40' ? .4 : 0), hum = planta.estado.extractor === 'apagado' ? 58 : 46;
      const lec = await ins.medir({ nombre: `${NOMBRE_ZONA[p.zona]}, ${reloj.texto}`, verdad: { temperatura: T, humedad: hum } }, { quien: datos.actual });
      dejarLectura(A[p.ancla], lec.texto || `${lec.valor} °C`, `${reloj.texto}, ${TURNO_TXT[reloj.turno]}`); if (reloj.turno === 2 && p.id === 'G03') { agrega(S().gemba.claves, '50-temp'); guardar(); } } })));
    bajaDet.push(() => ins.destruir());
  } else if (k === 'mano') {
    const ins = crearInstrumento('manometro', { nombre: 'Manómetro de la pistola', rango: [0, 6], unidad: 'bar', semilla: 'mano' });
    ins.montar(caja, { tema: 'vidrio', compacto: true, sinBoton: true });
    caja.append(h('div', { class: 'y-fila' }, boton({ texto: 'Leer la presión', tam: 'chico', al: async () => { const lec = await ins.medir({ nombre: `Pistola de adhesivo, ${reloj.texto}`, verdad: 3.2 + Math.sin(reloj.min * 2.1) * .12 }); dejarLectura(A.manometro, lec.texto || `${lec.valor} bar`, `${reloj.texto}, ${TURNO_TXT[reloj.turno]}`); } })));
    bajaDet.push(() => ins.destruir());
  } else if (k === 'crono') {
    const ins = crearInstrumento('cronometro', { nombre: 'Cronómetro', semilla: 'crono' }), est = h('p', { class: 'y-pista', role: 'status', text: 'Arranquen cuando un carrito salga de la 30. Deténganlo cuando lo empiecen a laminar en la 50.' });
    ins.montar(caja, { tema: 'vidrio', compacto: true, sinBoton: true, enVivo: true, escala: reloj.vel || 30 });
    let sigue = null, etq = null;
    const bIni = boton({ texto: 'Arrancar el cronómetro', tipo: 'prim', tam: 'chico', al: () => {
      const c = planta.ultimoQueSalio(); if (!c || reloj.pausa) return;
      const fresco = c.userData.lamina == null && reloj.min - c.userData.salio < 1.2;
      sigue = { carro: fresco ? c : null, t0: reloj.min, turno: reloj.turno }; ins.iniciar({ escala: reloj.vel, registrar: false }); midiendo = true;
      est.dataset.tono = fresco ? 'ok' : 'alerta'; est.textContent = fresco ? `Siguen al carrito ${c.userData.n}. No lo pierdan de vista.` : 'Arrancaron sin que saliera un carrito de la 30. Esperen al siguiente para que la medición cuente.';
      if (fresco) etq = hud.etiqueta({ ancla: c.userData.ancla, texto: 'Carrito ' + c.userData.n, sub: 'Lo están midiendo', tono: 'amarillo' });
      bIni.disabled = true; bFin.disabled = false; } });
    const bFin = boton({ texto: 'Detener', tam: 'chico', al: () => {
      if (!sigue) return; const lec = ins.detener({ registrar: false }), min = reloj.min - sigue.t0, c = sigue.carro, ok = !!(c && c.userData.lamina != null && Math.abs((c.userData.lamina - c.userData.salio) - min) < 1.3 && c.userData.salio >= sigue.t0 - 1.3);
      const turno = sigue.turno, g = S().gemba; g.cronos.push({ turno, seg: Math.round(min * 60), ok, t: Date.now() });
      if (ok) { agrega(g.notas, `G01, estación 50: el carrito ${c.userData.n} del ${TURNO_TXT[turno]} esperó ${Math.floor(min)} min ${Math.round(min % 1 * 60)} s (cronómetro, ${reloj.texto}).`); if (turno === 2) agrega(g.claves, '40-crono'); }
      guardar(); etq?.quitar(); etq = null;
      est.dataset.tono = ok ? 'ok' : 'alerta'; est.textContent = ok ? `Medición registrada: ${lec?.texto || min.toFixed(1) + ' min'} de espera, ${TURNO_TXT[turno]}. Compárenla con otro turno.` : 'Esa medición no cuenta: va de la salida de la 30 al momento en que empiezan a laminar ese mismo carrito.';
      if (ok) dejarLectura(c.userData.ancla, `${Math.floor(min)}:${String(Math.round(min % 1 * 60)).padStart(2, '0')}`, `Espera del carrito ${c.userData.n}`);
      sigue = null; midiendo = false; bIni.disabled = false; bFin.disabled = true; } });
    bFin.disabled = true; caja.append(est, h('div', { class: 'y-fila' }, bIni, bFin));
    bajaDet.push(() => { etq?.quitar(); ins.destruir(); });
  }
  return caja;
}

/* ───────────── entrevistas en la escena ───────────── */
const PREG = {
  rosa: [['¿Quién laminó las piezas que regresó el cliente?', 'culpa'], ['¿Me enseñas cómo laminas una pieza?', 'abierta'], ['¿Cuánto espera el carrito antes de que lo lamines?', 'abierta'], ['¿Dónde está escrito cuánto debe reposar?', 'evidencia']],
  beto: [['¿Tú echaste a perder las piezas?', 'culpa'], ['¿Cómo aprendiste a aplicar el adhesivo?', 'abierta'], ['¿Qué haces igual y qué haces distinto que Rosa?', 'abierta'], ['¿Me enseñas la hoja que sigues?', 'evidencia']],
  marcos: [['¿Por qué tu turno saca más burbujas?', 'culpa'], ['¿Qué cambia en la línea cuando entra el segundo turno?', 'abierta'], ['¿Cuánto esperan los carritos en el reposo?', 'abierta'], ['¿Dónde tienes el conteo de burbujas por turno?', 'evidencia']],
  lupita: [['¿Se te pasaron las piezas malas?', 'culpa'], ['¿Cómo decides si una pieza tiene burbuja?', 'abierta'], ['¿Cuándo aparece la burbuja?', 'abierta'], ['¿Me enseñas la hoja de verificación?', 'evidencia']],
  donchuy: [['¿Por qué no has arreglado el extractor?', 'culpa'], ['¿Qué pasa con el extractor?', 'abierta'], ['¿Qué necesitas para repararlo?', 'abierta'], ['¿Me enseñas la orden de trabajo?', 'evidencia']],
  paty: [['¿Quién escribió mal la ODS?', 'culpa'], ['¿De dónde salió el tiempo de reposo de la ODS?', 'abierta'], ['¿Qué pasa con la ODS cuando cambia un material?', 'abierta'], ['¿Me enseñas la ficha técnica del adhesivo?', 'evidencia']],
  ana: [['¿Compraste un adhesivo malo?', 'culpa'], ['¿Por qué cambiaron de adhesivo?', 'abierta'], ['¿A quién se le avisa cuando cambia un material?', 'abierta'], ['¿Tienes la ficha del adhesivo nuevo?', 'evidencia']],
  salazar: [['¿Es culpa de Beto?', 'culpa'], ['¿Qué crees que causa la burbuja?', 'abierta'], ['¿Qué dato te haría cambiar de opinión?', 'abierta'], ['¿Cuánto cuesta el scrap de la línea?', 'evidencia']]
};
const GESTO_TXT = { negar: 'niega con la cabeza y baja la mirada', asentir: 'asiente y suelta lo que traía en las manos', hombros: 'se encoge de hombros', explicar: 'se acerca y les explica con las manos', pensar: 'se queda pensando' };
/* Hay que llegar con la persona: si está lejos, el avatar camina hasta donde esté */
function buscar(id) {
  if (entrevistando || enCine()) return false;
  if (!act[id]?.visible || !planta.presente(id)) return entrevistar(id);
  if (etapa !== 'gemba' && etapa !== 'dm' && etapa !== 'analyze') ponerEtapa('gemba', { silencio: true });
  return av.visitar('p:' + id);
}
async function entrevistar(id) {
  const a = act[id], pj = C.personajes[id], P0 = DIA.personajes[id]; if (!a || !P0 || entrevistando) return;
  if (!a.visible || !planta.presente(id)) { hud.aviso({ titulo: `${pj.nombre} no está en la planta`, texto: 'Búsquenle en su turno. El reloj de planta sigue corriendo.', tono: 'alerta' }); return; }
  entrevistando = true; cerrarPunto(); document.body.classList.add('y-habla'); av.cancelar(); av.soltarCamara(); av.ocultar(false); av.mirar(a.posicion); const ry = a.caminando || id === 'marcos' ? deLado(frente(id)) : a.g.rotation.y; a.g.rotation.y = ry; a.atender(true, ry);
  const ganadas = [];
  const dx = Math.sin(ry), dz = Math.cos(ry), x = a.posicion.x, z = a.posicion.z;
  /* por encima del hombro del avatar, que quedó un paso al lado */
  cam.volar({ p: [x + dx * 5.0 + dz * .5, 2.35, z + dz * 5.0 - dx * .5], t: [x + dz * .35, 1.2, z - dx * .35], dur: hudQuieto() ? .01 : 1.8 });
  a.verA(mundo.camera); a.gesto('saludar');
  const s0 = S(); s0.confianza[id] ??= P0.confianza;
  const ent = hud.entrevista({
    personaje: { id, nombre: pj.nombre, rol: pulir(pj.rol), color: pj.look?.camisa, ancla: a.ancla },
    confianza: { valor: Math.min(5, s0.confianza[id]), max: 5, umbral: P0.umbral },
    apertura: { titulo: `${pj.nombre} los ve llegar`, texto: 'Primero contesta con un gesto. Fíjense en él antes de leer la respuesta.' },
    opciones: (PREG[id] || []).map(([texto, tipo], i) => ({ id: 'q' + i, texto, tipo })), libre: true, mostrarTipo: 'despues',
    alPreguntar: async ({ texto }) => {
      const s = S(), antes = s.confianza[id] ?? P0.confianza, r = MOTOR.responder(id, texto, s), ch = s.chats[id] ??= [];
      ch.push({ de: 'yo', t: texto }); r.frags.forEach(f => ch.push({ de: id, t: f.t })); senales(texto, r, s); guardar();
      const cerrado = r.frags.some(f => /cerr|culpa|regano/.test(f.id || '')), nose = r.frags.some(f => /nose/.test(f.id || ''));
      const g = r.culpa || cerrado ? 'negar' : nose ? 'hombros' : r.confianza > antes ? 'asentir' : r.frags.length ? 'explicar' : 'pensar';
      await a.gesto(g, { dur: 1.3 });
      return { lineas: r.frags.map(f => f.t), confianza: Math.min(5, r.confianza),
        lectura: { titulo: `${pj.nombre} ${GESTO_TXT[g]}`, texto: (r.lectura || (r.culpa ? 'La pregunta sonó a culpa. Así se cierra la gente.' : 'El gesto dice cómo cayó la pregunta.')) + penso(r), tono: r.culpa || cerrado ? 'mal' : 'ok' },
        /* la evidencia se entrega al despedirse, para que no tape a la persona mientras habla */
        ...guardaEv(r.ev, ganadas) };
    },
    alDecir: (texto) => { a.hablar(Math.max(1.5, texto.length * .06)); return voz.decir(id, texto); }
  });
  const res = await ent.fin; voz.cancelar();
  a.verA(null); a.atender(false); entrevistando = false; document.body.classList.remove('y-habla'); guardarAvance(); pintarEtapa(); vistas.pintarLado(); volver();
  for (const e of ganadas) if (!exp.tiene(e)) hud.evidencia.ganar(e, { por: 'al preguntarle a ' + pj.nombre });
  return res;
}
/* Solo con ?fac: cómo eligió su respuesta el personaje */
const penso = r => q.has('fac') && r.piensa?.length ? ' Cómo lo pensó: ' + pulir(r.piensa.join('. ')) + '.' : '';
/* Lo que se pregunta también deja huella en la ruta de la mesa (mismas reglas que el cuaderno) */
function senales(texto, r, s) {
  const a = MOTOR.analizar(texto);
  if (r.culpa && (a.temas.beto || /beto|operador|rosa/.test(a.norm))) s.flags.culpa = (s.flags.culpa || 0) + 1;
  if ((a.temas.vinil || a.temas.proveedor) && /cambi(ar|emos|amos|en\b)|regres(ar|emos|amos|en\b)|otro proveedor/.test(a.norm) && !/no cambi/.test(a.norm)) s.flags.vinil = (s.flags.vinil || 0) + 1;
}
/* El cliente por teléfono y el coach: no están en la línea, así que se habla con ellos desde donde estén */
const PREG_TEL = [['¿Dónde aparece la burbuja en la pieza?', 'abierta'], ['¿Cuántas piezas regresaron y cuándo?', 'evidencia'], ['¿Para cuándo necesita la respuesta?', 'abierta'], ['¿No será que ustedes las maltratan?', 'culpa']];
const PREG_COACH = {
  llamada: ['¿Por dónde empezamos?', '¿Qué es una contención?', '¿Qué es un 1x1?'], junta: ['¿Cómo distingo un hecho de una opinión?', '¿Hay algún hecho que no sirva?'],
  gemba: ['¿Cómo le pregunto a la gente sin culpar?', '¿Qué es el punto de causa?', '¿Qué diferencia hay entre causa directa y causa raíz?', '¿La zona controla el 100%?'],
  dm: ['¿Cómo hago un Pareto de 3 niveles?', '¿Qué lleva una meta SMART?', '¿Qué es kappa?', 'Si kappa sale bajo, ¿qué hago?'],
  analyze: ['¿Cómo armo el Ishikawa?', '¿Qué reglas tienen los 5 porqués?', '¿Qué significa el p-valor?', '¿Para qué sirve Fisher?'],
  ic: ['¿Cómo funciona la matriz de Pugh?', '¿Qué debe tener un piloto?', '¿Qué es el blindaje en 4 frentes?', '¿Por qué ocho semanas de control?'],
  cierre: ['¿Qué lleva el A3?', '¿Qué es Yokoten?', '¿Qué es el handshake?', '¿Cómo calculo el B/C?']
};
async function hablarLejos(id) {
  if (entrevistando || enCine()) return; const pj = C.personajes[id], P0 = DIA.personajes[id], esCoach = id === 'coach'; entrevistando = true; cerrarPunto(); av.cancelar(); if (vistas.vista === 'mesa') vistas.poner('mitad'); document.body.classList.add('y-habla', 'y-lejos');
  const s0 = S(), ganadas = []; s0.confianza[id] ??= P0.confianza;
  const ops = esCoach ? PREG_COACH[etapa].map((texto, i) => ({ id: 'q' + i, texto, tipo: 'abierta' })) : PREG_TEL.map(([texto, tipo], i) => ({ id: 'q' + i, texto, tipo }));
  const ent = hud.entrevista({ personaje: { id, nombre: pj.nombre, rol: pulir(pj.rol), color: pj.look?.camisa }, confianza: { valor: Math.min(5, s0.confianza[id]), max: 5, umbral: P0.umbral },
    apertura: esCoach ? { titulo: 'El coach los guía, no les da la respuesta', texto: 'Pregunten por una herramienta o por lo que los tiene atorados.' } : { titulo: 'El señor Villarreal está en la línea', texto: 'Está ocupado. Pregunten lo que necesitan para contener.' }, opciones: ops, libre: true, mostrarTipo: esCoach ? 'nunca' : 'despues',
    alPreguntar: async ({ texto }) => { const s = S(), r = MOTOR.responder(id, texto, s), ch = s.chats[id] ??= []; ch.push({ de: 'yo', t: texto }); r.frags.forEach(f => ch.push({ de: id, t: f.t })); if (!esCoach) senales(texto, r, s); guardar(); guardaEv(r.ev, ganadas);
      return { lineas: r.frags.map(f => f.t), confianza: Math.min(5, r.confianza), ...(esCoach ? {} : { lectura: { titulo: r.culpa ? 'Se le endurece la voz' : 'Contesta directo', texto: r.lectura || 'Es un cliente: quiere fechas y evidencia.', tono: r.culpa ? 'mal' : 'ok' } }) }; },
    alDecir: texto => voz.decir(id, texto) });
  const res = await ent.fin; voz.cancelar(); entrevistando = false; document.body.classList.remove('y-habla', 'y-lejos'); guardarAvance(); pintarEtapa(); vistas.pintarLado(); volver();
  for (const e of ganadas) if (!exp.tiene(e)) hud.evidencia.ganar(e, { por: 'al preguntarle a ' + pj.nombre });
  return res;
}
const guardaEv = (ev, lista) => { for (const e of ev || []) if (!exp.tiene(e)) agrega(lista, e); return {}; };
/* A quien va caminando se le habla de frente a donde esté el avatar. Quien está en su puesto se queda como está. */
const deLado = f => [f + .65, f - .65].sort((p, q) => Math.cos(q) - Math.cos(p))[0]; /* que el avatar quede a un lado del cuadro y la cámara del lado del pasillo */
function frente(id) { const a = act[id]; return a.caminando || id === 'marcos' ? Math.atan2(av.posicion.x - a.posicion.x, av.posicion.z - a.posicion.z) : a.g.rotation.y; }
let detPers = null;
const hablado = id => (S().chats[id] || []).some(m => m.de === 'yo');
/* Lo que ya les contestaron, tal como lo dijeron. Sirve para armar el tablero de causas sin volver a preguntar. */
function releer(id) {
  detPers?.cerrar(); const pj = C.personajes[id], dl = h('dl', { class: 'y-dicho' });
  for (const m of S().chats[id] || []) dl.append(m.de === 'yo' ? h('dt', { text: m.t }) : h('dd', { text: pulir(m.t) }));
  detPers = hud.detalle({ lado: 'izq', sobre: 'Lo que les dijo', titulo: pj.nombre, nodo: dl, acciones: [{ texto: 'Ver a las demás personas', al: () => abrirPersonas() }, { texto: 'Seguir en la planta', al: () => detPers.cerrar() }] });
}
/* La persona llega con su turno: la mesa puede esperarla y el reloj de planta avanza hasta ahí. */
function esperarA(id) {
  const t0 = reloj.turno;
  for (const [t, hora] of [[2, 14.05], [3, 22.05], [1, 6.05], [2, 14.05]].slice(t0 - 1)) {
    reloj.saltarA(hora); planta.ponerEnHora();
    if (planta.presente(id) && act[id].visible) { hud.aviso({ titulo: `Esperaron a ${C.personajes[id].nombre}`, texto: `Son las ${reloj.texto}, ${TURNO_TXT[t]}. Lo que vean aquí ya es de este turno.`, tono: 'info' }); REG()?.evento?.('nota', { txt: `Esperaron al ${TURNO_TXT[t]} para hablar con ${C.personajes[id].nombre}`, sello: 'gemba' }); pintarEtapa(); return; }
  }
}
function abrirPersonas() {
  detPers?.cerrar(); const ul = h('ul', { class: 'y-lista' });
  for (const id of Object.keys(PREG)) { const pj = C.personajes[id], on = act[id].visible && planta.presente(id), n = (S().chats[id] || []).filter(m => m.de === 'yo').length;
    ul.append(h('li', null, h('div', null, h('b', { text: pj.nombre }), h('span', { text: pulir(pj.rol) + (on ? '' : '. No está a esta hora') + (n ? `. ${n} ${n === 1 ? 'pregunta' : 'preguntas'}` : '') })),
      h('div', { class: 'y-lista__b' }, n ? boton({ texto: 'Releer', tam: 'chico', al: () => releer(id) }) : null,
        on ? boton({ texto: 'Ir a hablar', tam: 'chico', al: () => { detPers.cerrar(); buscar(id); } }) : boton({ texto: 'Esperar a su turno', tam: 'chico', al: () => { detPers.cerrar(); esperarA(id); } })))); }
  ul.append(h('li', null, h('div', null, h('b', { text: C.personajes.villarreal.nombre }), h('span', { text: 'El cliente, por teléfono' })), h('div', { class: 'y-lista__b' }, hablado('villarreal') ? boton({ texto: 'Releer', tam: 'chico', al: () => releer('villarreal') }) : null, boton({ texto: 'Llamarle', tam: 'chico', al: () => { detPers.cerrar(); hablarLejos('villarreal'); } }))));
  if (hablado('coach')) ul.append(h('li', null, h('div', null, h('b', { text: C.personajes.coach.nombre }), h('span', { text: 'Lo que ya le preguntaron' })), h('div', { class: 'y-lista__b' }, boton({ texto: 'Releer', tam: 'chico', al: () => releer('coach') }))));
  detPers = hud.detalle({ lado: 'izq', sobre: `${reloj.texto}, ${TURNO_TXT[reloj.turno]}`, titulo: 'Con quién hablar', nodo: ul, acciones: [{ texto: 'Seguir en la planta', al: () => detPers.cerrar() }] });
}
hud.muelle.poner({ id: 'personas', icono: 'voz', texto: 'Personas', al: abrirPersonas });
hud.muelle.poner({ id: 'coach', icono: 'info', texto: 'Coach', al: () => hablarLejos('coach') });
for (const id of Object.keys(PREG)) mundo.alClic(act[id].g, () => { if (!enCine()) buscar(id); }, { cursor: 'pointer' });

/* ───────────── la llamada y la junta, como escenas dentro de la planta ───────────── */
const COLORES = Object.fromEntries(Object.entries(C.personajes).map(([id, p]) => [id, p.look?.camisa]));
const cine = crearCine(mundo, { actores: act, voz, sonido, nombres: Object.fromEntries(Object.entries(C.personajes).map(([id, p]) => [id, p.nombre])),
  ...hud.cine.manejadores({ saltar: () => cine.saltar(), colores: COLORES, alInicio: () => { cerrarPunto(); vistaAntesCine = vistas.vista; vistas.poner('planta'); av.cancelar(); av.soltarCamara(); document.body.classList.add('y-cine'); relojPausaHud(true); }, alFin: () => { document.body.classList.remove('y-cine'); relojPausaHud(false); } }) });
let vistaAntesCine = 'planta';
function vio(k) { guardarAvance({ vio: { ...(avance.vio || {}), [k]: 1 } }); pintarEtapa(); }
const L = window.DM_GUIONES.lineas;
async function verLlamada() {
  if (cine.activa) return; sonido.activar?.(); ponerEtapa('llamada', { silencio: true }); av.ocultar(true);
  const r = await cine.reproducir([
    { accion: () => { planta.reunir(['salazar'], [-17, 5.95]); planta.estado.llamada = true; }, camara: { de: 'general', a: 'llamada', dur: 3.4 }, rotulo: { titulo: 'Oficina de línea', sub: 'Entra una llamada de Automotores Aurora', dur: 3.4 }, sonido: { nombre: 'campana' } },
    { linea: { quien: 'villarreal', texto: L.v1_01.texto }, gesto: { quien: 'salazar', gesto: 'pensar', dur: 2.5 } },
    { linea: { quien: 'villarreal', texto: L.v1_02.texto } },
    { linea: { quien: 'villarreal', texto: L.v1_03.texto }, gesto: { quien: 'salazar', gesto: 'bajarMirada', dur: 3 } },
    { linea: { quien: 'salazar', texto: L.v1_04.texto, gesto: 'asentir' } },
    { accion: () => { planta.estado.llamada = false; }, camara: { a: 'e50', dur: 3.2 }, rotulo: { titulo: 'Contención en 24 horas. Causa raíz en 15 días', sub: 'Reporte 8D-AUR-0457, panel DP-220', dur: 3.6 } },
    { accion: () => planta.soltar() }
  ], { id: 'llamada' });
  vistaActual = 'oficina'; av.ocultar(false); volver(); vio('llamada'); REG()?.evento?.('etapa', { que: 'Vieron la llamada del cliente', valor: r?.saltada ? 'la saltaron' : 'completa', sello: 'llamada', clave: 'vio:llamada' });
  for (const e of ['E01', 'E05']) if (!exp.tiene(e)) hud.evidencia.ganar(e, { por: 'con la llamada del cliente' });
  hud.aviso({ titulo: 'Ahora decidan su contención', texto: 'Aquí mismo, en la mesa de trabajo.', dur: 9000, accion: { texto: 'Abrir la mesa', al: () => vistas.abrir(T.contencion) } });
}
async function verJunta() {
  if (cine.activa) return; sonido.activar?.(); ponerEtapa('junta', { silencio: true }); av.cancelar(); av.soltarCamara(); av.ocultar(false); av.saltar({ x: 2.7, z: 2.5 }, 1.85, { camara: false });
  const ids = ['marcos', 'salazar', 'lupita', 'ana'], G = ['explicar', 'senalar', 'hombros', 'explicar'];
  const pasos = [{ accion: () => planta.reunir(ids, [5.4, 1.5]), camara: { de: 'general', a: 'junta', dur: 3.2 }, rotulo: { titulo: 'Junta de arranque', sub: 'Cuatro personas, doce frases', dur: 3.2 } }];
  Object.keys(L).filter(k => k.startsWith('v4_')).sort().forEach((k, i) => { const l = L[k]; pasos.push({ linea: { quien: l.quien, texto: l.texto, gesto: G[i % 4] }, rotulo: { titulo: 'Frase ' + (l.frase ?? i + 1), sub: C.personajes[l.quien]?.nombre || '', queda: true } }); });
  pasos.push({ camara: { a: 'general', dur: 3 }, rotulo: { titulo: 'Ahora sepárenlas en la mesa', sub: '¿Cuáles midió alguien y cuáles solo las cree?', dur: 3.4 } }, { accion: () => planta.soltar() });
  const r = await cine.reproducir(pasos, { id: 'junta' });
  volver(); vio('junta'); REG()?.evento?.('etapa', { que: 'Vieron la junta', valor: r?.saltada ? 'la saltaron' : 'completa', sello: 'junta', clave: 'vio:junta' });
  hud.aviso({ titulo: 'Clasifiquen las 12 frases', texto: 'Aquí mismo, en la mesa de trabajo.', dur: 9000, accion: { texto: 'Abrir la mesa', al: () => vistas.abrir(T.frases) } });
}

/* El piloto, corrido en la línea: 200 piezas que se cuentan una por una. Y lo que pasó después, según su ruta. */
async function escena(pasos, id, opc = {}) {
  if (cine.activa) return null; avisoPlanta?.cerrar(); sonido.activar?.(); av.cancelar(); av.soltarCamara(); av.ocultar(true); const ext = planta.estado.extractor;
  const r = await cine.reproducir(pasos, { id }); planta.soltar(); planta.ponerExtractor(ext); opc.fin?.(); av.ocultar(false); volver(); return r;
}
async function verPiloto(n) {
  const [mal, l1, l2, l3] = n === 1 ? [18, L.v5_01, L.v5_02, L.v5_03] : [7, L.v5_04, L.v5_05], cr = S().criterio || {}; ponerEtapa('ic', { silencio: true });
  const pz = piezas(mal, 200, { col: 20, dur: 4200 }), cta = h('b', { class: 'cifra', text: '0' }), de = h('span', { text: 'de 0 piezas' }), caja = h('aside', { class: 'y-conteo' }, h('h3', { text: 'Piloto ' + n }), h('p', { text: n === 1 ? 'Temporizador fijo a 6 min' : 'Ventana por temperatura y extractor reparado' }), pz.el, h('div', null, cta, de), cr.pct && h('p', { class: 'y-conteo__c', text: `Su criterio: menos de ${cr.pct}%` }));
  let etq = null; const cuenta = ctx => { document.body.append(caja); if (ctx.saltando) { pz.completo(); return null; } return pz.llenar((i, m) => { cta.textContent = m; de.textContent = `de ${i} piezas`; }); };
  await escena([
    { accion: () => { planta.ponerExtractor(n === 1 ? 'apagado' : 'normal'); etq = hud.etiqueta({ ancla: A.reposo, texto: n === 1 ? '6:00' : '2:00 a 4:00', sub: n === 1 ? 'Igual en los tres turnos' : 'A 29 °C, segundo turno', cifra: true, tono: 'amarillo' }); }, camara: { de: 'general', a: 'e40', dur: 3.2 }, rotulo: { titulo: 'Piloto ' + n, sub: n === 1 ? 'Semana 6, cinco días, línea L2' : 'Semana 8, cinco días, línea L2', dur: 3.2 } },
    { linea: { quien: l1.quien, texto: l1.texto }, camara: { a: n === 1 ? 'e50' : 'cerca_extractor', dur: 4 } },
    { accion: cuenta, camara: { a: 'e70', dur: 2.6 } }, { accion: () => { planta.reunir(['paty', 'lupita', 'marcos'], [4.2, 1.5]); }, espera: .6 },
    { camara: { a: 'junta', dur: 2.2 }, linea: { quien: l2.quien, texto: l2.texto } }, ...(l3 ? [{ linea: { quien: l3.quien, texto: l3.texto }, gesto: { quien: 'marcos', gesto: 'bajarMirada', dur: 2.5 } }] : [{ gesto: { quien: 'marcos', gesto: 'asentir', dur: 1.5 }, espera: 1.2 }])
  ], 'piloto' + n, { fin: () => { caja.remove(); etq?.quitar(); } });
  REG()?.evento?.('etapa', { que: 'Vieron el piloto ' + n, valor: mal / 2 + '%', sello: 'ic', clave: 'vio:piloto' + n });
}
const FINALES = { C1: ['c1_01'], C2: ['c2_01'], C3: ['c3_01'], C4: ['c4_01', 'c4_02'], C5: ['c5_01'], C6: ['c6_01'], C7: ['c7_01'], C8: ['c8_01'] };
async function verFinal(c) {
  const ls = FINALES[c].map(k => L[k]), tel = ls[0].quien === 'villarreal', K0 = textoFinal(c, S()); ponerEtapa('cierre', { silencio: true });
  const grupo = { C2: ['marcos', 'rosa'], C3: ['lupita', 'marcos'], C4: ['salazar', 'lupita'], C5: ['ana', 'paty'], C6: ['marcos', 'lupita'] }[c];
  await escena([
    { accion: () => { if (tel) { planta.reunir(['salazar'], [-17, 5.95]); planta.estado.llamada = true; } else planta.reunir(grupo, [5.4, 1.5]); }, camara: { de: 'general', a: tel ? 'llamada' : 'junta', dur: 3.6 }, rotulo: { titulo: c === 'C8' || c === 'C7' ? 'Ocho semanas después' : 'Tres semanas después', sub: tel ? 'Suena el teléfono de la oficina' : 'Línea L2, frente al tablero', dur: 3.6 }, ...(tel ? { sonido: { nombre: 'campana' } } : {}) },
    ...ls.map(l => ({ linea: { quien: l.quien, texto: l.texto }, ...(tel ? { gesto: { quien: 'salazar', gesto: c === 'C8' ? 'asentir' : 'bajarMirada', dur: 3 } } : {}) })),
    { camara: { a: 'general', dur: 4 }, rotulo: { titulo: pulir(K0.titulo), sub: '', dur: 3.6 } }
  ], 'final' + c);
}

/* ───────────── el reloj de planta manda la luz y avisa lo que pasó en otra parte ───────────── */
reloj.alTurno((t, salto) => { nave.ponerTurno(t, { transicion: salto || hudQuieto() ? 0 : 5 }); if (!salto) sonido.tocar('campana'); });
let ultAviso = 0;
planta.alEvento(ev => {
  if (ev.tipo === 'lamina' || document.body.classList.contains('y-cine') || entrevistando) return;
  REG()?.evento?.('nota', { txt: `Planta, ${textoHora(ev.min)}: ${ev.texto}`, clave: 'pl:' + ev.tipo + ':' + Math.floor(ev.min / 30) });
  const rutina = ev.tipo === 'sale30' || ev.tipo === 'reten', ahora = performance.now();
  if (ev.zona === zonaCam || zonaCam === 'general' || ahora - ultAviso < (rutina ? 70000 : 12000) || det || !avance.avatar) return;
  ultAviso = ahora; avisoPlanta?.cerrar(); avisoPlanta = hud.aviso({ titulo: 'Algo pasó mientras miraban aquí', texto: ev.texto + ' La planta no espera.', tono: 'alerta', dur: 7000, accion: { texto: 'Ir a ver', al: () => irZona(ev.zona) } });
});

/* ───────────── la mesa de trabajo y las tres vistas ───────────── */
const T = {
  contencion: trabajoContencion({ S, guardar, sello: id => hud.sellos.pedir(id), alGuardar: () => pintarEtapa() }),
  frases: trabajoFrases({ S, guardar, sello: id => hud.sellos.pedir(id), decir: (quien, t) => { voz.cancelar(); voz.decir(quien, t); }, sonar: n => sonido.tocar(n, { vol: .3 }), alCambiar: () => pintarEtapa(),
    alLograr: () => { if (!som.dominadas().includes('hechos')) { som.colgar('hechos'); guardarAvance({ dominadas: som.dominadas() }); } } })
};
const K = { S, guardar, exp, hud, mesa: () => datos.actual, sello: id => hud.sellos.pedir(id), sonar: n => sonido.tocar(n, { vol: .3 }), decir: (quien, t) => { voz.cancelar(); voz.decir(quien, t); },
  abrir: id => vistas.abrir(T[id]), pintar: () => pintarEtapa(), verPiloto, verFinal, irPersona: id => { if (vistas.vista === 'mesa') vistas.poner('mitad'); if (!act[id]?.visible || !planta.presente(id)) { buscar(id); abrirPersonas(); } else buscar(id); },
  colgar: id => { if (!som.dominadas().includes(id)) { som.colgar(id); guardarAvance({ dominadas: som.dominadas() }); } },
  ganar: async (e, por) => { if (exp.tiene(e)) return; agrega(S().expediente, e); guardar(); await hud.evidencia.ganar(e, { por }); vistas.pintarLado(); } };
window.DM_CAUSA.conectar({ estado: S, guardar });
for (const f of [trabajoPareto, trabajoMedicion, trabajoTurnos, trabajoVentana, trabajoPruebas, trabajoCausas, trabajoMejora, trabajoPiloto, trabajoControl, trabajoFinal, trabajoA3]) { const t = f(K); T[t.id] = t; t.alAbrir = () => { if (etapa !== t.etapa) ponerEtapa(t.etapa, { silencio: true }); }; }
Object.assign(T.contencion, { etapa: 'llamada' }); Object.assign(T.frases, { etapa: 'junta' }); for (const t of Object.values(T)) t.grupo = ETAPAS.find(e => e.id === t.etapa).n;
T.contencion.alAbrir = () => ponerEtapa('llamada', { silencio: true }); T.frases.alAbrir = () => ponerEtapa('junta', { silencio: true });
vistas = crearVistas(mundo, hud, {
  lateral: crearLado({ exp, lib }), inicio: () => ETAPAS.flatMap(e => Object.values(T).filter(t => t.etapa === e.id)),
  /* a media pantalla la planta sigue viva; con la mesa completa el reloj se detiene */
  alCambiar: v => { pausaMesa = v === 'mesa'; relojPausaHud(false); if (v === 'mesa') { avisoPlanta?.cerrar(); cerrarPunto(); av.cancelar(); } }
});

/* ───────────── con qué se puede interactuar de cerca ───────────── */
const posDe = o => { const v = new mundo.THREE.Vector3(); o.isObject3D ? o.getWorldPosition(v) : v.copy(o); return v; };
const pies = {};
for (const p of PUNTOS) {
  const a = posDe(A[p.ancla]), c = planta.VISTAS[p.vista].p, L = Math.hypot(c[0] - a.x, c[2] - a.z) || 1, pie = av.piso.cercano(a.x + (c[0] - a.x) / L * 1.05, a.z + (c[2] - a.z) / L * 1.05) || { x: c[0], z: c[2] };
  pies[p.id] = pie;
  av.objetivo({ id: p.id, nombre: p.nombre, verbo: 'Mirar', lugar: () => pie, mira: () => a, alcance: 1.2, al: () => { ponerEtapaGemba(); abrirPunto(p); } });
}
for (const id of Object.keys(PREG)) av.objetivo({ id: 'p:' + id, nombre: C.personajes[id].nombre, verbo: 'Hablar con', movil: true, peso: .8, alcance: 1.15, activo: () => act[id].visible && planta.presente(id), mira: () => act[id].posicion,
  /* un paso al lado, para que la cámara vea a los dos */
  lugar: () => { const a = act[id], r = frente(id), sx = Math.sin(r), sz = Math.cos(r); return av.piso.cercano(a.posicion.x + sx * 1.5 - sz * 1.15, a.posicion.z + sz * 1.5 + sx * 1.15) || a.posicion; }, al: () => entrevistar(id) });
av.objetivo({ id: 'llamada', nombre: 'la llamada del cliente', verbo: 'Contestar', lugar: () => ({ x: XO - .6, z: ZO + 1.0 }), mira: () => ({ x: XO - .6, z: ZO }), alcance: 1.2, peso: 1.3, al: verLlamada });
av.objetivo({ id: 'junta', nombre: 'la junta de arranque', verbo: 'Oír', lugar: () => ({ x: 5.4, z: 2.4 }), mira: () => ({ x: 5.4, z: -1.4 }), alcance: 1.2, peso: 1.6, al: verJunta });
function ponerEtapaGemba() { if (etapa === 'llamada' || etapa === 'junta') ponerEtapa('gemba', { silencio: true }); }

const aviso = h('button', { type: 'button', class: 'y-cerca', hidden: true, onclick: () => { const o = av.enfoque; mundo.lienzo.focus({ preventScroll: true }); if (o) av.visitar(o.id); } }); document.body.append(aviso);
av.alCercar(o => {
  for (const id in ctrlPunto) ctrlPunto[id].el.toggleAttribute('data-cerca', o?.id === id);
  aviso.hidden = !o; if (o) aviso.replaceChildren(h('kbd', { text: 'Enter' }), h('span', { text: `${o.verbo} ${/^[A-ZÁÉÍÓÚ]/.test(o.nombre) && o.verbo === 'Mirar' ? o.nombre[0].toLowerCase() + o.nombre.slice(1) : o.nombre}` }));
});
/* si se van caminando, el punto se cierra solo; con el cronómetro corriendo se queda abierto para seguir al carrito */
av.alMover(p => { if (det && !midiendo) { const o = pies[det.punto]; if (o && Math.hypot(o.x - p.x, o.z - p.z) > 2.2) cerrarPunto(); } });
setInterval(() => { avance.pos = [+av.posicion.x.toFixed(2), +av.posicion.z.toFixed(2)]; }, 1500);

/* ───────────── quién maneja: personaje y nombre ───────────── */
let etqNombre = null;
function ponerNombre(quien) { av.nombre = quien; etqNombre?.quitar(); etqNombre = quien ? hud.etiqueta({ ancla: av.ancla, texto: quien, lado: 'encima', tono: 'amarillo' }) : null; etqNombre?.el.classList.add('y-yo'); bManeja.el.querySelector('.k-btn__txt').textContent = quien ? 'Maneja ' + quien : 'Quién maneja'; }
let fotos = null;
async function elegirAvatar({ primera = false } = {}) {
  fotos ??= await retratos().catch(e => { console.error(e); return VISITANTES.map(m => ({ modelo: m, src: '' })); });
  const personas = (() => { try { return REG()?.mesa?.()?.personas || []; } catch (e) { return []; } })();
  let modelo = av.modelo || VISITANTES[0];
  const campo = h('input', { id: 'y-quien', class: 'k-campo', type: 'text', maxlength: 24, autocomplete: 'off', placeholder: 'Nombre de quien lleva el control' }); campo.value = primera ? personas[0]?.nombre || '' : av.nombre || '';
  const rej = h('div', { class: 'y-elenco', role: 'group', 'aria-label': 'Personaje' });
  fotos.forEach((f, i) => { const b = h('button', { type: 'button', 'aria-pressed': String(f.modelo === modelo), 'aria-label': 'Personaje ' + (i + 1), onclick: () => { modelo = f.modelo; for (const x of rej.children) x.setAttribute('aria-pressed', String(x === b)); } }, f.src && h('img', { src: f.src, alt: '', width: 110, height: 135 })); rej.append(b); });
  const nodo = h('div', { class: 'y-trab' }, h('p', { class: 'y-nota', text: 'Traen chaleco de visitante. Una persona camina y las otras tres miran y anotan. Cambien de manos cuando quieran.' }), rej, h('label', { class: 'y-preg', for: 'y-quien', text: '¿Quién maneja?' }), campo,
    personas.length ? h('div', { class: 'y-fila' }, personas.map(p => boton({ texto: p.nombre, tam: 'chico', al: () => { campo.value = p.nombre; } }))) : null,
    primera && h('ul', { class: 'y-teclas' }, [['Flechas o W A S D', 'caminar'], ['Clic en el piso', 'ir ahí'], ['Mayús', 'correr'], ['Enter', 'mirar o hablar de cerca'], ['Q y E', 'girar la cámara'], ['0 a 7', 'saltar de estación']].map(([k, t]) => h('li', null, h('kbd', { text: k }), t))));
  const m = hud.modal({ titulo: primera ? '¿Quién entra a la planta?' : 'Pasar el control', ancho: 720, cerrable: !primera, nodo, acciones: [{ texto: primera ? 'Entrar a la planta' : 'Listo', tipo: 'prim', valor: true }] });
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') m.cerrar(true); });
  if (!(await m.fin)) return;
  const quien = campo.value.trim(), cambio = quien !== (avance.avatar?.quien || ''); if (modelo !== av.modelo) await av.vestir(modelo);
  guardarAvance({ avatar: { modelo, quien } }); ponerNombre(quien); if (quien && cambio) REG()?.evento?.('nota', { txt: 'Lleva el control de la planta: ' + quien });
  mundo.lienzo.focus({ preventScroll: true });
}
const bManeja = hud.muelle.poner({ id: 'maneja', icono: 'gente', texto: 'Quién maneja', al: () => elegirAvatar() });
if (avance.avatar?.quien) ponerNombre(avance.avatar.quien);

/* ───────────── controles del facilitador ───────────── */
const fac = h('div', { class: 'y-fac', hidden: !q.has('fac'), role: 'group', 'aria-label': 'Reloj de planta, facilitador' });
const facOut = h('output');
fac.append(h('span', { text: 'Reloj de planta' }), facOut, h('button', { type: 'button', text: 'Pausar o seguir', onclick: () => facPausa() }), h('button', { type: 'button', text: 'Más lento', onclick: () => reloj.acelerar(reloj.escala / 2) }),
  h('button', { type: 'button', text: 'Más rápido', onclick: () => reloj.acelerar(reloj.escala * 2) }), h('button', { type: 'button', text: 'Siguiente turno', onclick: () => saltarTurno() }));
document.body.append(fac);
function facPausa(on = !pausaFac) { pausaFac = on; reloj.pausar(on); }
function saltarTurno() { const t = reloj.turno; reloj.saltarA(t === 1 ? 14.05 : t === 2 ? 22.05 : 6.05); planta.ponerEnHora(); hud.aviso({ texto: `El facilitador movió el reloj: ${reloj.texto}, ${TURNO_TXT[reloj.turno]}`, tono: 'info' }); }
function teclaFac(e) { const k = e.code; if (k === 'KeyP') facPausa(); else if (k === 'Period') reloj.acelerar(reloj.escala * 2); else if (k === 'Comma') reloj.acelerar(reloj.escala / 2); else if (k === 'KeyT') saltarTurno(); else if (k === 'KeyF') fac.hidden = !fac.hidden; else return; e.preventDefault(); pintaFac(); }
const pintaFac = () => { facOut.textContent = reloj.pausa ? 'En pausa' : `${reloj.escala} a 1`; }; reloj.alCambio(pintaFac); pintaFac();

/* ───────────── arranque ───────────── */
const etapaReg = (() => { try { return hud.sellos.actual?.(); } catch (e) { return null; } })();
etapa = ETAPAS.some(e => e.id === q.get('etapa')) ? q.get('etapa') : avance.etapa || etapaReg || 'llamada';
ponerEtapa(etapa, { silencio: true });
nave.ponerTurno(reloj.turno, { transicion: 0 });
const vista0 = q.get('vista'); if (planta.VISTAS[vista0]) { cam.poner(planta.VISTAS[vista0]); vistaActual = vista0; } else if (pideAvatar) cam.poner(planta.VISTAS.general); else { const p = av.posicion; cam.poner({ p: [p.x, 4.6, p.z + 7], t: [p.x, 1.3, p.z] }); av.seguir({ dur: 0 }); }
setInterval(() => guardarAvance(), 8000); addEventListener('pagehide', () => guardarAvance());
mundo.listo();
window.__yellow = { listo: true, av, vistas, T, irZona, buscar, elegirAvatar, verPiloto, verFinal, hablarLejos, abrirPersonas, K, CZ, mundo, nave, hud, reloj, planta, cam, cine, irA, abrirPunto: id => abrirPunto(PUNTOS.find(p => p.id === id)), entrevistar, verLlamada, verJunta, ponerEtapa, saltarTurno, facPausa, S, PUNTOS, lib, exp, get etapa() { return etapa; } };
await carga.lista();
if (pideAvatar && !q.has('vista')) { await elegirAvatar({ primera: true }); av.seguir({ dur: hudQuieto() ? .01 : 2.2 }); avisoPlanta = hud.aviso({ titulo: 'Están en el pasillo de la línea L2', texto: 'Suena un teléfono en la oficina. Vayan ahí o recorran la planta primero.', tono: 'info', dur: 9000, accion: { texto: 'Caminar al teléfono', al: () => av.visitar('llamada') } }); }
if (q.has('fac') && FINALES[q.get('final')]) await verFinal(q.get('final'));
else if (avance.min > 0 && !q.has('hora') && !pideAvatar) hud.aviso({ texto: `Regresaron a la planta. Son las ${reloj.texto}, ${TURNO_TXT[reloj.turno]}`, tono: 'info' });
