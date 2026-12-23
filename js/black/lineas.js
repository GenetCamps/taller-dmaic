/* Caso Black: líneas de investigación. La mesa decide qué revisar, cómo y qué la haría descartarlo; nadie le dice cuál es la buena.
   Lo que se puede revisar en cada área y lo que dice la gente sale de privado/black_lineas.json.
   Si una línea no trae «resultado», se dice que falta: aquí no se inventa. Lo que escriben se queda en esta laptop; al registro solo va el estado. */
import { h, boton } from '../kit/hud.js';
import { chip, dato, limpio } from './historia.js';

const COMO = [['medir', 'Medir y comparar contra el estándar'], ['pares', 'Comparar puertas buenas contra malas'], ['historial', 'Separar los datos por lote, modelo, máquina o turno'], ['regresion', 'Buscar relación con una regresión'], ['prueba', 'Hacer una prueba cambiando solo eso'], ['otra', 'De otra manera']];
const ESTADO = { abierta: 'Sigue abierta', sigue: 'La siguen a fondo', fuera: 'La descartan' };

export function crearLineas(C, datos) {
  const S = C.estado, D = datos || { areas: {}, personas: {}, extra: {}, lineas: [] }, de = Object.fromEntries(D.lineas.map(l => [l.id, l]));
  S.lineas ??= {}; const L = () => (C.local.lineas ??= {});
  const abiertas = () => Object.keys(S.lineas).filter(id => de[id]);
  const plan = id => { const v = L()[id] || {}; return !!(v.creen && v.como && v.descarta); };
  const pinta = () => { C.guardar(); C.pintar(); };
  let ver = null;

  function abrir(id) {
    const nueva = !S.lineas[id]; if (nueva) { S.lineas[id] = 'abierta'; C.REG?.evento('nota', { txt: 'Abrieron una línea: ' + de[id].titulo, clave: 'black:linea:' + id }); pinta(); }
    ver = id; C.vistas.abrir(trabajo);
  }
  /* Lo que se ve y lo que se puede revisar en un área. Va dentro de su ficha */
  function ficha(area) {
    const a = D.areas[area], l = D.lineas.filter(x => x.area === area); if (!a && !l.length) return null;
    return h('div', { class: 'bk-hechos' }, a?.datos?.length ? h('ul', { class: 'bk-datos' }, a.datos.map(dato)) : null,
      l.length ? h('div', { class: 'bk-revisar' }, h('h4', { text: 'Qué se puede revisar aquí' }), l.map(x => h('button', { type: 'button', class: 'r-op', data: { hecha: S.lineas[x.id] ? '' : null }, onclick: () => abrir(x.id) }, h('b', { text: x.titulo }), h('span', { text: S.lineas[x.id] ? 'Ya la abrieron' : x.que })))) : null);
  }

  function forma(id) {
    const l = de[id], v = L()[id] ??= {}, k = 'bk-l-' + id, sal = h('div', { class: 'bk-salio', 'aria-live': 'polite' });
    const campo = (n, t) => { const e = h('textarea', { id: k + n, class: 'k-campo', rows: 2 }); e.value = v[n] || ''; e.addEventListener('input', () => { v[n] = e.value.trim(); C.guardarLocal(); salio(); }); return h('div', { class: 'bk-campo' }, h('label', { for: k + n, text: t }), e); };
    const como = h('select', { id: k + 'como', class: 'k-campo' }, h('option', { value: '', text: 'Escojan una' }), COMO.map(([a, t]) => h('option', { value: a, text: t }))); como.value = v.como || '';
    como.addEventListener('change', () => { v.como = como.value; C.guardarLocal(); salio(); });
    function salio() {
      const r = l.resultado, listo = plan(id), clave = listo + ''; if (sal.dataset.k === clave) return; sal.dataset.k = clave;
      sal.replaceChildren(...(!listo ? [h('p', { class: 'r-nota', text: 'Primero contesten las tres preguntas de arriba. Decidir qué la descartaría antes de ver el resultado evita acomodarlo después.' })]
        : r ? [h('ul', { class: 'bk-datos' }, [].concat(r).map(dato))]
        : l.sigue_en && C.T[l.sigue_en] ? [h('p', { class: 'r-nota', text: 'Esto se revisa con las corridas en el banco de moldes.' }), h('div', { class: 'r-fila' }, boton({ texto: `Ir a «${C.T[l.sigue_en].titulo}»`, tam: 'chico', al: () => C.vistas.abrir(C.T[l.sigue_en]) }))]
        : [h('p', null, chip('pendiente'), 'El proyecto sí lo revisó, pero falta el dato de qué salió. Decidan con lo que tienen y digan qué pedirían.')]));
    }
    const est = h('div', { class: 'bk-estado', role: 'radiogroup', 'aria-label': 'Qué hacen con esta línea' }, Object.entries(ESTADO).map(([e, t]) => { const i = h('input', { type: 'radio', name: k + 'e', value: e }); i.checked = S.lineas[id] === e; i.addEventListener('change', () => { S.lineas[id] = e; C.guardar(); C.pintarLista(); cab.querySelector('span').textContent = t; }); return h('label', null, i, t); }));
    const cuerpo = h('div', { class: 'bk-linea__c', id: k + 'c' }, h('p', { class: 'r-nota', text: l.que }), campo('creen', '¿Por qué creen que esto movería el gasket?'), h('div', { class: 'bk-campo' }, h('label', { for: k + 'como', text: '¿Cómo lo revisarían?' }), como), campo('descarta', '¿Qué tendrían que ver para descartarlo?'),
      h('h4', { text: 'Lo que salió' }), sal, h('h4', { text: 'Qué hacen con esta línea' }), est, campo('razon', '¿En qué se basan?'));
    const cab = h('button', { type: 'button', class: 'bk-linea__t', 'aria-expanded': String(ver === id), 'aria-controls': k + 'c', onclick: () => { const ya = cuerpo.hidden; cuerpo.hidden = !ya; cab.setAttribute('aria-expanded', String(ya)); ver = ya ? id : null; } }, h('b', { text: l.titulo }), h('span', { text: ESTADO[S.lineas[id]] || ESTADO.abierta }));
    cuerpo.hidden = ver !== id; salio(); return h('section', { class: 'bk-linea', data: { linea: id } }, cab, cuerpo);
  }

  const trabajo = {
    id: 'LINEAS', titulo: 'Líneas de investigación', sobre: 'Lo que ustedes decidieron revisar', nota: '¿Qué puede estar moviendo el gasket?', grupo: 'Gemba',
    estado: () => { const n = abiertas(), f = n.filter(i => S.lineas[i] !== 'abierta').length; return { hecho: n.length > 0 && f === n.length, texto: n.length ? `${n.length} ${n.length === 1 ? 'abierta por ustedes' : 'abiertas por ustedes'}` : 'Ninguna todavía' }; },
    montar(caja) {
      const n = abiertas(), c = h('div', { class: 'r-trab r-hoja' }); caja.append(c);
      if (!n.length) { c.append(h('p', { class: 'r-nota', text: 'Todavía no abren ninguna. Recorran las áreas del otro lado del pasillo, pregunten y escojan qué vale la pena revisar.' }), h('div', { class: 'r-fila' }, boton({ texto: 'Volver a la planta', tipo: 'prim', al: () => { C.vistas.abrir(null); C.vistas.poner('planta'); } }))); return; }
      c.append(h('p', { class: 'r-nota', text: 'La gente opina distinto y puede equivocarse. Aquí no se califica cuál escogen: se revisa en qué se basan.' }), h('div', { class: 'bk-lineas' }, n.map(forma)));
      c.append(h('p', { class: 'r-nota', text: 'Del proyecto: lo contó el dueño o viene en sus documentos. Pendiente: falta confirmarlo. Del curso: lo agregó el curso.' }));
      if (ver) requestAnimationFrame(() => c.querySelector(`[data-linea="${ver}"]`)?.scrollIntoView({ block: 'nearest' }));
    }
  };
  const preguntas = id => (D.personas[id]?.preguntas || D.extra[id] || []).map(([t, datos], i) => ({ id: 'l' + id + i, t: limpio(t), h: {}, datos }));
  return { hay: D.lineas.length > 0, trabajo, abrir, tiene: id => D.lineas.some(l => l.id === id), ficha, preguntas, area: id => D.areas[id] || {}, persona: id => D.personas[id] };
}
