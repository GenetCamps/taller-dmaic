/* Caso Black. La historia sobre los siete pasos: la decisión de cada escena, la plática con Beto y dónde quedó el proyecto.
   Todo el texto sale de privado/guion_black.json. Lo que el guion marca como supuesto o pendiente se rotula así. */
import { h, pulir, quieto } from '../kit/hud.js';

const HERRAMIENTA = { B01: 'perdidas', B06: 'variacion', B07: 'fraccionado', B09: 'respuestas', B10: 'qfod', B11: 'bc' };

/* quita del texto las referencias a archivos de trabajo */
export const limpio = s => pulir(String(s ?? '').replace(/,? como dice privado\/[\w.]+\.json| hasta que el dueño conteste B\d+| \(B\d+\)/g, ''));
export const chip = o => h('span', { class: 'bk-origen', data: { o: o || 'supuesto' }, text: o === 'real' ? 'Del proyecto' : o === 'pendiente' ? 'Pendiente' : 'Del curso' });
export const dato = d => h('li', null, chip(d.origen), limpio(d.dato));

export function crearHistoria(C) {
  const { hud, guion, REG, mundo } = C, E = guion.escenas, S = C.estado, quita = s => String(s || '').replace(/^«|»$/g, '');
  let ocupado = false, sombras = null;
  try { sombras = hud.sombras({ dominadas: S.herramientas || [] }); } catch (e) { console.warn(e); }
  C.colgar = id => { if (!id || (S.herramientas || []).includes(id)) return; S.herramientas = [...(S.herramientas || []), id]; C.guardar(); try { sombras?.colgar(id); } catch (e) { console.warn(e); } };

  const consecuencia = (e, op) => { const a = e.decision.alternativas[+String(op).slice(3)]; return a ? limpio(a.que_habria_pasado) + ' Esto es un supuesto del curso: el equipo real hizo otra cosa.' : 'Comparen con lo que hizo el equipo real.'; };

  async function decidir(e) {
    if (ocupado || S.decisiones[e.id]) return; ocupado = true; C.cerrarActividad();
    const d = e.decision, gente = e.quienes.map(id => C.actores[id]).filter(Boolean);
    try {
      const ops = [{ id: 'real', titulo: limpio(d.real.que.dato), consecuencia: { titulo: 'Es lo que hizo el equipo', texto: limpio(d.real.por_que.dato), calidad: 'buena' } },
        ...d.alternativas.map((a, i) => ({ id: 'alt' + i, titulo: limpio(a.opcion), consecuencia: { titulo: 'No fue lo que pasó', texto: consecuencia(e, 'alt' + i), calidad: 'mala' } }))];
      const personas = REG?.mesa?.()?.personas || [], vot = C.q.get('votantes')?.split(',');
      gente.forEach(a => a.verA?.(mundo.camera));
      const r = await hud.decision({ id: 'black_' + e.id, sobre: `Decisión de la escena ${e.n}`, pregunta: limpio(d.pregunta), ...(vot ? { votantes: vot } : personas.length >= 2 ? {} : { voto: false }), opciones: C.azar(C.semilla() + e.id).barajar(ops), alPausar: on => mundo.pausar(on) });
      const op = r && (r.opcion?.id || r.opcion || r.id); if (!op) return;
      S.decisiones[e.id] = { opcion: op, ok: op === 'real' }; C.guardar(); C.colgar(HERRAMIENTA[e.id]); avisarSello(e);
      C.pintar(); C.vistas.abrir(C.T[e.id]);
      setTimeout(() => { const s = C.vistas.el.querySelector('[data-resultado]'); s?.scrollIntoView({ block: 'start', behavior: quieto() ? 'auto' : 'smooth' }); s?.focus({ preventScroll: true }); }, 520);
    } finally { ocupado = false; gente.forEach(a => a.verA?.(null)); }
  }

  function avisarSello(e) {
    if (!E.filter(x => x.sello === e.sello).every(C.cerrada) || S.vistos['sello' + e.sello]) return;
    S.vistos['sello' + e.sello] = true; C.guardar();
    hud.aviso({ titulo: 'Ya pueden pedir el sello', texto: 'Terminaron esta etapa. Elijan quién la explica.', tono: 'ok', dur: 6000, accion: { texto: 'Pedir sello', al: () => hud.sellos.pedir(e.sello) } });
  }

  /* ── Beto: trae una conclusión apresurada. La mesa le resuelve, lo regaña o le pregunta ── */
  function beto(e) {
    const b = e.beto, ya = S.beto[e.id], A = C.actores.beto;
    const SAL = { respuesta: ['Le dieron la respuesta', b.si_le_dan_la_respuesta, 'asentir'], regano: ['Lo regañaron', b.si_lo_reganan, 'bajarMirada'], pregunta: ['Le hicieron la pregunta', null, 'pensar'] };
    const resp = h('div', { class: 'r-resp', 'aria-live': 'polite' }), ops = h('div', { class: 'r-opciones', role: 'group', 'aria-label': 'Qué le responden a Beto' });
    const P = C.platicar('beto', { sobre: `Su aprendiz, sobre «${e.titulo}»`, titulo: quita(b.dice), nodo: h('div', null, resp, ops), cerrar: 'Terminar', alCerrar: () => { C.voz.cancelar?.(); if (S.beto[e.id]) avisarSello(e); } }); if (!P) return;
    const mostrar = k => { const [t, txt, g] = SAL[k]; A?.gesto?.(g);
      resp.replaceChildren(h('h4', { text: t }), ...(txt ? [h('p', { text: limpio(txt) })] : []), h('h4', { text: k === 'pregunta' ? 'Lo que descubre él solo' : 'Lo que Beto tenía que aprender' }), h('p', { text: limpio(b.aprende) }), ...(k !== 'pregunta' ? [h('p', null, h('b', { text: 'La pregunta que lo ayudaba: ' }), limpio(b.pregunta_que_lo_ayuda))] : []), h('p', { class: 'bk-nota' }, chip('supuesto'), 'Beto es un aprendiz del curso. No cambia ningún hecho del proyecto.'));
      ops.hidden = true; };
    if (ya) return mostrar(ya);
    resp.append(h('p', { class: 'bk-nota', text: limpio(b.papel) + ' El Black Belt se califica por cómo razona Beto después de la plática.' }));
    A?.hablar?.(3); C.voz.decir('beto', quita(b.dice)).catch(() => {});
    const L = C.azar(C.semilla() + 'beto' + e.id).barajar([{ k: 'respuesta', t: 'No, Beto. ' + limpio(b.aprende) }, { k: 'regano', t: 'Eso no se dice sin datos. Mejor haz lo que te digo.' }, { k: 'pregunta', t: limpio(b.pregunta_que_lo_ayuda) }]);
    ops.append(h('h4', { text: '¿Qué le responden?' }), ...L.map(o => h('button', { type: 'button', class: 'r-op', onclick: () => {
      C.voz.cancelar?.(); S.beto[e.id] = o.k; C.guardar(); C.sonido.tocar(o.k === 'pregunta' ? 'bien' : 'aviso');
      REG?.evento('entrevista', { con: 'Beto', pregunta: o.t, valor: SAL[o.k][0], sello: e.sello, clave: 'black:beto:' + e.id }); mostrar(o.k); C.pintar();
    } }, o.t)));
    requestAnimationFrame(() => ops.querySelector('button')?.focus({ preventScroll: true }));
  }

  /* ── dónde quedó el proyecto ── */
  const fin = { id: 'FIN', etapa: 'cierre', titulo: 'Dónde quedó el proyecto', sobre: 'El estado real', nota: 'Lo hecho, lo que falta y lo que no se sabe', estado: () => ({ hecho: !!S.vistos.final, texto: S.decisiones.B12 ? 'Lo hecho y lo que falta' : 'Se abre al decidir el cierre' }),
    montar(caja) {
      const c = h('div', { class: 'r-trab r-hoja' }); caja.append(c);
      if (!S.decisiones.B12) { c.append(h('div', { class: 'r-lectura' }, h('p', { data: { tono: 'info' } }, h('b', { text: 'Primero decidan si se puede cerrar' }), 'El estado real se compara con lo que ustedes decidieron.')), h('div', { class: 'r-fila' }, C.boton({ texto: 'Ir a esa decisión', tipo: 'prim', al: () => C.vistas.abrir(C.T.B12) }))); return; }
      S.vistos.final = true; C.guardar(); C.pintarLista();
      const F = guion.finales, real = F.find(f => f.id === 'real'), R = guion.estado_real;
      const nP = Object.values(S.beto).filter(k => k === 'pregunta').length, nB = Object.keys(S.beto).length;
      const suyo = C.camino.estado().final;
      c.append(h('section', { class: 'r-parte' }, h('h3', { text: limpio(real.titulo) }), h('ul', { class: 'bk-datos' }, h('li', null, chip('real'), limpio(real.texto)), h('li', null, chip('pendiente'), limpio(R.no_inventar)))),
        h('section', { class: 'r-parte' }, h('h3', { text: 'Lo que falta en el proyecto real' }), h('ul', { class: 'bk-datos' }, R.falta.map(dato))),
        h('section', { class: 'r-parte' }, h('h3', { text: 'A dónde los llevaron sus decisiones' }), h('ul', { class: 'bk-datos' }, h('li', null, chip('supuesto'), h('b', { text: suyo ? suyo.titulo + '. ' : 'Llegaron a donde llegó el equipo real. ' }), suyo ? suyo.texto : 'Sin desvíos pendientes de corregir.')), h('div', { class: 'r-fila' }, C.boton({ texto: 'Ver su camino', tam: 'chico', al: () => C.vistas.abrir(C.T.CAMINO) }))),
        h('section', { class: 'r-parte' }, h('h3', { text: 'Beto' }), h('p', null, h('b', { text: `Le hicieron la pregunta en ${nP} de ${nB} pláticas. ` }), nB && nP >= Math.ceil(nB * .6) ? 'Presenta él la página de estado.' : 'La presenta la mesa: Beto todavía no sabe explicarla.')),
        h('div', { class: 'r-fila' }, C.boton({ texto: 'Pedir el sello de cierre', icono: 'sello', tipo: 'prim', al: () => hud.sellos.pedir('cierre') })));
    } };

  return { decidir, consecuencia, beto, fin };
}
