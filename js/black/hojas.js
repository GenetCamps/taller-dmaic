/* Caso Black: la hoja de trabajo de cada escena, en la mesa. Junta lo que la mesa averiguó caminando, lo que se hace en la
   planta, la decisión, lo que pasó de verdad y la plática con Beto. Los entregables se escriben aquí o se marcan en papel. */
import { h, boton, pulir } from '../kit/hud.js';
import { chip, dato, limpio } from './historia.js';
import { ESPERA, SITIO } from './fuentes.js';

const lista = l => h('ul', { class: 'bk-datos' }, l.map(dato));

export function hojaEscena(C, e) {
  const S = C.estado, d = e.decision || {}, her = e.herramienta, E = C.guion.escenas, i = E.indexOf(e);
  const tiene = () => C.juntados(e.id), total = () => C.fuentes.total[e.id], dec = () => S.decisiones[e.id];
  const espera = () => { const x = ESPERA[e.id]; return x && !S.decisiones[x] ? C.esc[x] : null; };

  function faltantes() {
    const por = {}, F = C.fuentes; for (const k of total()) if (!tiene().includes(k)) { const id = F.de[e.id][k]; (por[id] ??= new Set()).add(F.P[id].find(q => q.h[e.id]?.includes(k))?.id); }
    const l = Object.entries(por); if (!l.length) return null;
    return h('ul', { class: 'r-lista' }, l.map(([id, qs]) => h('li', null, h('div', null, h('b', { text: C.nombreDe(id) }), h('span', { text: `Está ${SITIO[id] || 'en la planta'}. ${qs.size === 1 ? 'Falta una pregunta' : `Faltan ${qs.size} preguntas`}` })), boton({ texto: 'Caminar ahí', icono: 'ubicacion', tam: 'chico', al: () => C.irCon(id) }))));
  }
  const actos = () => h('ul', { class: 'r-lista' }, C.ACT[e.id].map(a => h('li', { data: { hecho: a.hecho() ? '' : null } }, h('div', null, h('b', { text: a.texto }), h('span', { text: a.hecho() ? 'Hecho. Se puede repetir' : a.nota })), boton({ texto: a.mesa ? 'Abrir' : 'Ir a hacerlo', tam: 'chico', al: () => C.hacer(a, e) }))));
  function entregables() {
    const g = (C.local.entregas ??= {})[e.id] ??= [];
    const guarda = () => { C.guardarLocal(); S.entregadas = Object.fromEntries(Object.entries(C.local.entregas).map(([k, v]) => [k, v.filter(x => x?.t || x?.papel).length])); C.guardar(); C.pintar(); };
    return h('ol', { class: 'r-entregas' }, e.expediente.map((x, k) => {
      const v = g[k] ??= {}, id = `bk-e-${e.id}-${k}`, ta = h('textarea', { id, class: 'k-campo', rows: 2, placeholder: 'Escríbanlo con sus palabras y sus cifras' }); ta.value = v.t || '';
      ta.addEventListener('change', () => { v.t = ta.value.trim(); guarda(); });
      const pap = h('input', { type: 'checkbox' }); pap.checked = !!v.papel; pap.addEventListener('change', () => { v.papel = pap.checked; guarda(); });
      return h('li', null, h('label', { for: id, text: limpio(x) }), ta, h('label', { class: 'r-papel' }, pap, 'Lo hicimos en papel'));
    }));
  }
  const medido = () => (e.medicion || []).map(m => h('div', { class: 'bk-med' }, h('b', { text: limpio(m.que) }), h('p', null, chip(m.origen), limpio([m.puntos, m.cuantas].filter(Boolean).join('. ') + '. ' + (m.resultado || ''))),
    (m.instrumento || []).length ? h('p', { class: 'bk-doc__ins', text: 'Con: ' + m.instrumento.map(id => (C.guion.instrumentos.find(x => x.id === id) || {}).nombre || id).join(', ') }) : null,
    (m.falta || []).length ? h('p', null, chip('pendiente'), limpio(m.falta.map(f => f.replace(/:\s*B[-\w, y]*$/, '')).join('. '))) : null));
  function platica() {
    const k = S.beto[e.id], b = e.beto, T = { pregunta: ['Le hicieron la pregunta', b.aprende, 'ok'], respuesta: ['Le dieron la respuesta', b.si_le_dan_la_respuesta, 'alerta'], regano: ['Lo regañaron', b.si_lo_reganan, 'mal'] }[k];
    if (T) return [h('div', { class: 'r-lectura' }, h('p', { data: { tono: T[2] } }, h('b', { text: T[0] }), limpio(T[1])))];
    return [h('p', { class: 'r-nota', text: 'Beto trae su propia conclusión de esta escena. En Black no la resuelven ustedes: se califica cómo razona él después de la plática.' }), h('div', { class: 'r-fila' }, boton({ texto: 'Caminar con Beto', icono: 'ubicacion', tipo: 'prim', al: () => C.conBeto(e) }))];
  }

  return {
    id: e.id, etapa: e.sello, titulo: e.titulo, sobre: `Escena ${e.n} de ${E.length}, ${limpio(e.fase).toLowerCase()}`, nota: limpio(d.pregunta),
    estado: () => { const x = espera(), t = `${tiene().length} de ${total().length} datos`; return { hecho: C.cerrada(e), texto: x ? 'Espera el experimento' : dec() ? (S.beto[e.id] ? `${t}, decidida` : `${t}, falta Beto`) : t }; },
    alAbrir: () => C.ponerEscena(e),
    montar(caja) {
      const x = espera(), c = h('div', { class: 'r-trab r-hoja' }); caja.append(c);
      if (x) { c.append(h('div', { class: 'r-lectura' }, h('p', { data: { tono: 'info' } }, h('b', { text: 'Todavía no hay resultados que ver' }), `Esto depende de lo que decidan en «${x.titulo}». Primero esa.`)), h('div', { class: 'r-fila' }, boton({ texto: `Ir a «${x.titulo}»`, tipo: 'prim', al: () => C.vistas.abrir(C.T[x.id]) }))); return; }
      const n = tiene(), m = total(), v = dec(), falta = faltantes(), parte = (t, ...k) => c.append(h('section', { class: 'r-parte' }, h('h3', { text: t }), ...k.filter(Boolean)));
      parte(n.length === m.length ? 'Ya juntaron todo lo que se sabe' : `Lo que ya saben: ${n.length} de ${m.length} datos`, n.length ? lista(n.map(k => e.se_sabe[k])) : h('p', { class: 'r-nota', text: 'Todavía nada. Los datos los tiene la gente: hay que ir a preguntar.' }), falta && h('h4', { text: 'Quién sabe lo que falta' }), falta);
      if (C.ACT[e.id]) parte('Lo que se hace en la planta', actos());
      parte('La decisión', h('p', { class: 'r-pregunta', text: limpio(d.pregunta) }),
        !v && n.length < m.length / 2 && h('p', { class: 'r-nota', text: `Van a decidir con ${n.length} de ${m.length} datos. Se puede, pero después comparen qué les faltó.` }),
        !v ? h('div', { class: 'r-fila' }, boton({ texto: 'Votar y decidir', tipo: 'prim', al: () => C.historia.decidir(e) }))
          : h('div', { class: 'r-lectura' }, h('p', { data: { tono: v.ok ? 'ok' : 'alerta' } }, h('b', { text: v.ok ? 'Eligieron lo mismo que el equipo real' : 'Eligieron otro camino' }), v.ok ? 'Abajo está por qué lo hicieron así.' : C.historia.consecuencia(e, v.opcion))), v && C.camino.aviso(e));
      if (v) {
        c.append(h('section', { class: 'r-parte', data: { resultado: '' }, tabindex: -1 }, h('h3', { text: 'Lo que pasó de verdad' }), lista([d.real.que, d.real.por_que]), ...(e.medicion?.length ? [h('h4', { text: 'Lo que se midió' }), ...medido()] : []),
          h('h4', { text: 'Herramienta: ' + limpio(her.nombre) }), h('p', { text: limpio(her.para_que) }), h('p', { class: 'r-nota', text: 'El error típico: ' + limpio(her.error_tipico) })));
        parte('Formar a Beto', ...platica());
        parte('Para su expediente', entregables());
      }
      const sig = E[i + 1], etapa = E.filter(z => z.sello === e.sello).every(C.cerrada);
      c.append(h('div', { class: 'r-fila' }, etapa && boton({ texto: 'Pedir el sello de esta etapa', icono: 'sello', al: () => C.hud.sellos.pedir(e.sello) }), v && sig && boton({ texto: `Seguir con «${sig.titulo}»`, tipo: S.beto[e.id] ? 'prim' : 'plano', al: () => C.vistas.abrir(C.T[sig.id]) }),
        v && !sig && boton({ texto: 'Ver dónde quedó el proyecto', tipo: 'prim', al: () => C.vistas.abrir(C.T.FIN) })),
        h('p', { class: 'r-nota', text: 'Del proyecto: sale de los documentos o lo contó el dueño. Pendiente: el documento no lo dice y está por confirmarse. Del curso: lo agregó el curso. Quién cuenta cada dato lo repartió el curso.' }));
    }
  };
}

/* Lo que llevan juntado, a un lado de la mesa */
export function crearLado(C) {
  let abierta = null;
  return function lado() {
    const ul = h('ul', { class: 'r-lado__ev' }), notas = C.libreta.notas().slice(-12).reverse(); let van = 0, tot = 0;
    for (const e of C.guion.escenas) {
      const n = C.juntados(e.id), m = C.fuentes.total[e.id]; van += n.length; tot += m.length; if (!n.length) continue;
      const li = h('li', null, h('button', { type: 'button', 'aria-pressed': String(abierta === e.id), onclick: () => { abierta = abierta === e.id ? null : e.id; C.vistas.pintarLado(); } }, h('b', { text: String(e.n) }), `${e.titulo} (${n.length} de ${m.length})`));
      if (abierta === e.id) li.append(lista(n.map(k => e.se_sabe[k]))); ul.append(li);
    }
    return h('div', { class: 'r-lado' }, h('h3', { text: `Datos juntados, ${van} de ${tot}` }), van ? ul : h('p', { class: 'r-nota', text: 'Lo que la gente les cuente en la planta aparece aquí.' }), h('h3', { text: 'Libreta de gemba' }),
      notas.length ? h('ul', { class: 'r-lado__notas' }, notas.map(n => h('li', { data: { tipo: n.tipo } }, h('b', { text: n.punto?.nombre || 'Nota' }), n.texto))) : h('p', { class: 'r-nota', text: 'Lo que anoten en la planta aparece aquí.' }));
  };
}
