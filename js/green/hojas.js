/* Caso Green: la hoja de trabajo de cada escena, en la mesa. Junta lo que la mesa averiguó caminando, lo que se hace en la
   planta, la decisión y lo que pasó de verdad. Los entregables se escriben aquí o se marcan como hechos en papel. */
import { h, boton, pulir } from '../kit/hud.js';
import { ESPERA } from './fuentes.js';

export function hojaEscena(C, e) {
  const D = C.D, d = e.decision || {}, her = e.herramienta, i = D.escenas.indexOf(e);
  const E = () => C.estado, tiene = () => C.juntados(e.id), total = () => C.fuentes.total[e.id], dec = () => E().dec[e.id];
  const espera = () => { const x = ESPERA[e.id]; return x && !E().dec[x] ? D.esc[x] : null; };
  const nombre = id => pulir(D.elenco[id]?.nombre || id);

  function actos() {
    const l = C.ACT[e.id] || []; if (!l.length) return null;
    return h('ul', { class: 'r-lista' }, l.map(a => h('li', { data: { hecho: a.hecho?.() ? '' : null } }, h('div', null, h('b', { text: a.texto }), h('span', { text: a.hecho?.() ? 'Hecho. Se puede repetir' : a.nota || '' })), boton({ texto: a.mesa ? 'Abrir' : 'Ir a hacerlo', tam: 'chico', al: () => C.hacer(a, e) }))));
  }
  function entregables() {
    const l = e.expediente || []; if (!l.length) return null;
    const g = (E().entregas ??= {})[e.id] ??= [], guarda = () => { C.guardar(); C.avance('entregadas', Object.fromEntries(Object.entries(E().entregas).map(([k, v]) => [k, v.filter(x => x?.t || x?.papel).length]))); C.pintar(); };
    return h('ol', { class: 'gr-entregas' }, l.map((x, k) => {
      const v = g[k] ??= {}, id = `gr-e-${e.id}-${k}`, ta = h('textarea', { id, class: 'k-campo', rows: 2, placeholder: 'Escríbanlo con sus palabras y sus cifras' }); ta.value = v.t || '';
      ta.addEventListener('change', () => { v.t = ta.value.trim(); guarda(); });
      const pap = h('input', { type: 'checkbox' }); pap.checked = !!v.papel; pap.addEventListener('change', () => { v.papel = pap.checked; guarda(); });
      return h('li', null, h('label', { for: id, text: pulir(x) }), ta, h('label', { class: 'gr-papel' }, pap, 'Lo hicimos en papel'));
    }));
  }
  function medido() {
    return (e.medicion || []).map(m => h('div', { class: 'gr-med' }, h('b', { text: pulir(m.que) }), h('span', { text: 'Con: ' + (m.instrumento || []).map(k => D.instrumentos[k]?.nombre || k).join(', ') }),
      h('span', { text: `Dónde: ${pulir(m.puntos || '')}. Cuántas: ${pulir(m.cuantas || '')}` }), h('span', { text: 'Quién: ' + pulir(m.quien || 'Pendiente') }), h('span', { text: 'Qué salió: ' + pulir(m.resultado || '') }), ...(m.falta || []).map(f => h('em', { text: 'Falta: ' + pulir(f) }))));
  }

  return {
    id: e.id, etapa: e.sello, titulo: e.titulo, sobre: `Escena ${e.n} de ${D.escenas.length}, ${e.fase.toLowerCase()}`, nota: pulir(d.pregunta || ''),
    estado: () => { const n = tiene().length, x = espera(); return { hecho: !!dec(), texto: x ? 'Espera el experimento' : dec() ? 'Decidida' : n ? `${n} ${n === 1 ? 'dato' : 'datos'}` : 'Sin datos todavía' }; },
    alAbrir: () => C.ponerEscena(e),
    montar(caja) {
      const x = espera(), c = h('div', { class: 'r-trab gr-hoja' }); caja.append(c);
      if (x) { c.append(h('div', { class: 'r-lectura' }, h('p', { data: { tono: 'info' } }, h('b', { text: 'Todavía no hay resultados que ver' }), `Esto depende de lo que decidan en «${x.titulo}». Primero esa.`)), h('div', { class: 'r-fila' }, boton({ texto: `Ir a «${x.titulo}»`, tipo: 'prim', al: () => C.vistas.abrir(C.T[x.id]) }))); return; }
      const n = tiene(), m = total(), v = dec();
      c.append(h('section', { class: 'gr-parte' }, h('h3', { text: 'Lo que ya saben' }),
        n.length ? C.listaHechos(n.map(k => e.se_sabe[k])) : h('p', { class: 'r-nota', text: 'Todavía nada. Los datos los tiene la gente: hay que ir a preguntar.' })));
      const act = actos(); if (act) c.append(h('section', { class: 'gr-parte' }, h('h3', { text: 'Lo que se hace en la planta' }), act));
      if (d.pregunta) {
        const s = h('section', { class: 'gr-parte gr-decide' }, h('h3', { text: 'La decisión' }), h('p', { class: 'gr-pregunta', text: pulir(d.pregunta) })); c.append(s);
        if (!v) s.append(h('p', { class: 'r-nota', text: '¿Qué dato les daría más seguridad antes de votar? Si lo pueden conseguir, regresen a la planta.' }), h('div', { class: 'r-fila' }, boton({ texto: 'Votar y decidir', tipo: 'prim', al: () => C.decidir(e) })));
        else s.append(h('div', { class: 'r-lectura' }, h('p', { data: { tono: v.clave === 'real' ? 'ok' : 'alerta' } }, h('b', { text: v.clave === 'real' ? 'Eligieron lo mismo que el equipo real' : 'Eligieron otro camino' }), v.clave === 'real' ? 'Abajo está por qué lo hicieron así.' : C.consecuencia(e, v.clave)), h('p', { class: 'r-nota', text: n.length < m.length ? `Decidieron con ${n.length} de los ${m.length} datos que había en la planta.` : 'Decidieron con todos los datos que había en la planta.' })), C.camino.aviso(e));
      }
      if (v || !d.pregunta) {
        c.append(h('section', { class: 'gr-parte', data: { resultado: '' }, tabindex: -1 }, h('h3', { text: 'Lo que pasó de verdad' }), C.listaHechos([d.real?.que, d.real?.por_que].filter(Boolean)), ...(e.medicion?.length ? [h('h4', { text: 'Lo que se midió' }), ...medido()] : []),
          her && h('h4', { text: 'Herramienta: ' + pulir(her.nombre) }), her && h('p', { text: pulir(her.para_que) }), her && h('p', { class: 'r-nota', text: 'Error típico: ' + pulir(her.error_tipico) })));
        const en = entregables(); if (en) c.append(h('section', { class: 'gr-parte' }, h('h3', { text: 'Para su expediente' }), en));
      }
      const sig = D.escenas[i + 1], completo = D.escenas.filter(z => z.sello === e.sello).every(z => E().dec[z.id]);
      c.append(h('div', { class: 'r-fila gr-pie' }, completo && boton({ texto: 'Pedir el sello de esta etapa', icono: 'sello', al: () => C.hud.sellos.pedir(e.sello) }), v && sig && boton({ texto: `Seguir con «${sig.titulo}»`, tipo: 'prim', al: () => C.vistas.abrir(C.T[sig.id]) })),
        h('p', { class: 'r-nota', text: 'Real: sale de los documentos del proyecto. Pendiente: el documento no lo dice y está por confirmarse. Supuesto: lo agregó el curso. Quién cuenta cada dato lo repartió el curso.' }));
    }
  };
}

/* Lo que llevan juntado, a un lado de la mesa */
export function crearLado(C) {
  let abierta = null;
  return function lado() {
    const D = C.D, lista = h('ul', { class: 'r-lado__ev' }), notas = C.libreta.notas().slice(-12).reverse(); let van = 0;
    for (const e of D.escenas) {
      const n = C.juntados(e.id); van += n.length; if (!n.length) continue;
      const li = h('li', null, h('button', { type: 'button', 'aria-pressed': String(abierta === e.id), onclick: () => { abierta = abierta === e.id ? null : e.id; C.vistas.pintarLado(); } }, h('b', { text: String(e.n) }), e.titulo));
      if (abierta === e.id) li.append(C.listaHechos(n.map(k => e.se_sabe[k]))); lista.append(li);
    }
    return h('div', { class: 'r-lado' }, h('h3', { text: 'Datos juntados' }), van ? lista : h('p', { class: 'r-nota', text: 'Lo que la gente les cuente en la planta aparece aquí.' }), h('h3', { text: 'Libreta de gemba' }),
      notas.length ? h('ul', { class: 'r-lado__notas' }, notas.map(n => h('li', { data: { tipo: n.tipo } }, h('b', { text: n.punto?.nombre || 'Nota' }), n.texto))) : h('p', { class: 'r-nota', text: 'Lo que anoten en la planta aparece aquí.' }));
  };
}
