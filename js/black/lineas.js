/* Caso Black: líneas de investigación. La mesa decide qué revisar, cómo y qué la haría descartarlo; nadie le dice cuál es la buena.
   Lo que se puede revisar en cada área y lo que dice la gente sale de privado/black_lineas.json.
   Revisar cuesta días del proyecto y el resultado depende de cómo lo revisen. Separar datos solo sirve si su hoja de registro los trae.
   Lo que escriben se queda en esta laptop; al registro solo va el estado y con qué lo revisaron. */
import { h, boton } from '../kit/hud.js';
import { dato, limpio } from './historia.js';

const COMO = [['medir', 'Medir y comparar contra el estándar'], ['pares', 'Comparar puertas buenas contra malas'], ['historial', 'Separar los datos por lote, modelo, máquina o turno'], ['regresion', 'Buscar relación con una regresión'], ['prueba', 'Hacer una prueba cambiando solo eso'], ['otra', 'De otra manera']];
const ESTADO = { abierta: 'Sigue abierta', sigue: 'La siguen a fondo', fuera: 'La descartan' };

export function crearLineas(C, datos, traza) {
  const S = C.estado, D = datos || { areas: {}, personas: {}, extra: {}, lineas: [] }, de = Object.fromEntries(D.lineas.map(l => [l.id, l]));
  S.lineas ??= {}; S.revisadas ??= {}; const L = () => (C.local.lineas ??= {});
  const abiertas = () => Object.keys(S.lineas).filter(id => de[id]);
  const plan = id => { const v = L()[id] || {}; return !!(v.creen && v.como && v.descarta); };
  const pinta = () => { C.guardar(); C.pintar(); };
  let ver = null, caja3 = null;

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
    const M = D.metodos || {}, hechas = () => S.revisadas[id] || [];
    /* qué salió con una manera de revisar: un texto, su propia tabla o la puerta al experimento */
    function resultado(m) {
      const r = l.revision?.[m], t = h('h5', { text: COMO.find(c => c[0] === m)[1] });
      if (r?.columna) return [t, traza.anota(r.columna) ? [h('p', { class: 'r-nota', text: 'Esto sale de su propia hoja de registro.' }), traza.tabla([r.columna])] : null];
      if (r?.sigue && C.T[r.sigue]) return [t, h('p', { text: 'Aquí no basta con cambiar una cosa: hay seis ajustes. Se revisa con las corridas del banco de moldes.' }), h('div', { class: 'r-fila' }, boton({ texto: `Ir a «${C.T[r.sigue].titulo}»`, tam: 'chico', al: () => C.vistas.abrir(C.T[r.sigue]) }))];
      return [t, h('ul', { class: 'bk-datos' }, dato(r?.dato ? r : { dato: M[m]?.no || 'Con eso no pudieron saberlo.', origen: 'supuesto' }))];
    }
    function revisar() {
      const m = v.como, r = l.revision?.[m], n = r?.sigue ? 0 : M[m]?.dias ?? 0;
      if (n && !traza.avanzar(n)) return;
      S.revisadas[id] = [...hechas(), m]; C.REG?.evento('nota', { txt: `Revisaron «${l.titulo}»: ${COMO.find(c => c[0] === m)[1].toLowerCase()}` + (n ? `. Costó ${n} ${n === 1 ? 'día' : 'días'}` : ''), clave: 'black:revisa:' + id + m }); C.guardar(); C.pintar(); salio(true);
      caja3?.querySelector('.tz-dias')?.replaceWith(traza.tira());
    }
    function salio(ya) {
      const listo = plan(id), m = v.como, r = l.revision?.[m], n = r?.sigue ? 0 : M[m]?.dias ?? 0, hay = hechas(), sinDato = r?.columna && !traza.anota(r.columna), clave = [listo, m, hay.length, sinDato, traza.quedan() < n].join(); if (!ya && sal.dataset.k === clave) return; sal.dataset.k = clave;
      const pie = !listo ? h('p', { class: 'r-nota', text: 'Contesten las tres preguntas de arriba. Decidir qué la descartaría antes de ver el resultado evita acomodarlo después.' }) : hay.includes(m) ? null
        : sinDato ? [h('p', { text: 'Nadie anota ese dato por puerta. Para separarlo, primero tiene que estar en su hoja de registro.' }), h('div', { class: 'r-fila' }, boton({ texto: 'Abrir la hoja de registro', tam: 'chico', al: () => C.vistas.abrir(C.T.TRAZA) }))]
        : n > traza.quedan() ? h('p', { class: 'tz-ojo', text: `Cuesta ${n} ${n === 1 ? 'día' : 'días'} y les quedan ${traza.quedan()}. Decidan con lo que ya tienen.` })
        : h('div', { class: 'r-fila' }, boton({ texto: hay.length ? 'Revisarla también así' : 'Revisarla así', tipo: 'prim', al: revisar }), h('span', { class: 'r-nota', text: n ? `Cuesta ${n} ${n === 1 ? 'día' : 'días'}. Les quedan ${traza.quedan()}.` : 'No cuesta días.' }));
      sal.replaceChildren(...[...hay.map(resultado), pie].flat(3).filter(Boolean));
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
      caja3 = c; if (traza.hay) c.append(traza.tira());
      c.append(h('p', { class: 'r-nota', text: 'La gente opina distinto y puede equivocarse. Aquí no se califica cuál escogen: se revisa en qué se basan.' }), h('div', { class: 'bk-lineas' }, n.map(forma)));
      c.append(h('p', { class: 'r-nota', text: 'Del proyecto: lo contó el dueño o viene en sus documentos. Pendiente: falta confirmarlo. Del curso: lo agregó el curso.' }));
      if (ver) requestAnimationFrame(() => c.querySelector(`[data-linea="${ver}"]`)?.scrollIntoView({ block: 'nearest' }));
    }
  };
  const preguntas = id => (D.personas[id]?.preguntas || D.extra[id] || []).map(([t, datos], i) => ({ id: 'l' + id + i, t: limpio(t), h: {}, datos }));
  return { hay: D.lineas.length > 0, trabajo, abrir, tiene: id => D.lineas.some(l => l.id === id), ficha, preguntas, area: id => D.areas[id] || {}, persona: id => D.personas[id] };
}
