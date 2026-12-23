/* El camino de la mesa: qué decidió en cada punto, por dónde se desvió y a qué final la lleva.
   La vía recta es lo que hizo el equipo real. Una decisión distinta sale por un ramal hacia su consecuencia.
   El último ramal sin corregir es el que define el final. La mesa puede corregir el rumbo si escribe qué haría distinto;
   su primera decisión se queda en el registro y en los puntos.

   const camino = crearCamino({ caso: 'green', escenas, leer(id) → { clave, corrige } | null, corregir(id, texto), opcion(e, clave), consecuencia(e, clave), abrir(e), abrirCamino(), pintar() });
   camino.estado() → { hechas, total, ramales, vivos, final, actual }     camino.trabajo → para la mesa de trabajo
   camino.aviso(e) → nodo para la hoja de la escena, o null */
import { h, boton } from './hud.js';
import { FINALES } from './finales.js';

const MIN = 20;

export function crearCamino({ caso, escenas, leer, corregir, opcion, consecuencia, abrir, abrirCamino, pintar = () => {}, alVerFinal = () => {}, finalVisto = () => false }) {
  const F = FINALES[caso];
  const destino = (e, d) => { const k = /^alt(\d)$/.exec(d?.clave || ''); return k ? F.destino[e.id + '.' + k[1]] || null : null; };
  function estado() {
    const P = escenas.map(e => { const d = leer(e.id), otro = !!d && d.clave !== 'real'; return { e, d, otro, corregido: otro && !!d.corrige, destino: otro ? destino(e, d) : null }; });
    const hechas = P.filter(p => p.d), ramales = P.filter(p => p.otro), vivos = ramales.filter(p => !p.corregido && p.destino), ult = vivos.at(-1) || null;
    return { P, hechas: hechas.length, total: P.length, ramales, vivos, completo: hechas.length === P.length, final: ult ? F.lista[ult.destino] : null, por: ult, tropiezos: ramales.filter(p => !p.destino && !p.corregido).length, corregidos: ramales.filter(p => p.corregido).length };
  }

  function formulario(p, alListo) {
    const id = 'cm-' + p.e.id, t = h('textarea', { id, class: 'k-campo', rows: 2, maxlength: 400, placeholder: 'Qué harían distinto y con qué dato lo sostienen' }), falta = h('p', { class: 'r-nota', role: 'status' });
    const listo = () => { const v = t.value.trim(); if (v.length < MIN) { falta.textContent = 'Escriban un poco más: qué harían y por qué.'; t.focus(); return; } corregir(p.e.id, v); alListo(); };
    return h('div', { class: 'cm-form' }, h('label', { for: id, text: '¿Qué harían distinto ahora que saben esto?' }), t, falta, h('div', { class: 'r-fila' }, boton({ texto: 'Corregir el rumbo', tipo: 'prim', tam: 'chico', al: listo })));
  }

  function punto(p, i, repinta) {
    const { e, d } = p, li = h('li', { class: 'cm-p', data: { e: !d ? 'falta' : !p.otro ? 'recto' : p.corregido ? 'corregido' : p.destino ? 'ramal' : 'tropiezo' } });
    li.append(h('i', { 'aria-hidden': 'true', text: String(i + 1) }), h('div', { class: 'cm-p__t' }, h('b', { text: e.titulo }),
      h('span', { text: !d ? 'Todavía no lo deciden' : !p.otro ? 'Igual que el equipo real' : p.corregido ? 'Se desviaron y corrigieron el rumbo' : p.destino ? 'Tomaron otro camino' : 'Otro camino: cuesta tiempo, pero no cambia el final' })));
    if (!d) return li;
    if (p.otro) {
      const r = h('div', { class: 'cm-r' }, h('p', null, h('b', { text: 'Decidieron: ' }), opcion(e, d.clave)), h('p', null, h('b', { text: 'Lo que habría pasado: ' }), consecuencia(e, d.clave)));
      if (p.corregido) r.append(h('p', { class: 'cm-r__c' }, h('b', { text: 'Corrigieron: ' }), d.corrige));
      else { const b = boton({ texto: 'Repensar esta decisión', tam: 'chico', al: () => { b.replaceWith(formulario(p, repinta)); r.querySelector('textarea').focus(); } }); r.append(b); }
      li.append(r);
    }
    return li;
  }

  const trabajo = {
    id: 'CAMINO', etapa: 'cierre', titulo: 'El camino que tomaron', sobre: 'Sus decisiones', nota: 'Dónde se desviaron, a qué final van y cómo corregirlo',
    estado: () => { const E = estado(), n = E.vivos.length; return { hecho: E.completo && (!E.final || finalVisto()), texto: !E.hechas ? 'Empieza con la primera decisión' : n ? (n === 1 ? 'Un desvío sin corregir' : `${n} desvíos sin corregir`) : E.completo ? 'Llegaron por la vía recta' : 'Van por la vía recta' }; },
    montar(caja) {
      const c = h('div', { class: 'r-trab r-hoja cm' }); caja.append(c);
      const pinta = () => {
        const E = estado(), y = c.closest('.k-taller__cuerpo')?.scrollTop || 0; c.replaceChildren();
        if (!E.hechas) { c.append(h('div', { class: 'r-lectura' }, h('p', { data: { tono: 'info' } }, h('b', { text: 'Aquí se va a dibujar su camino' }), 'Cada decisión que tomen los lleva por la vía recta o por un desvío. Hay más de un final posible.')), h('div', { class: 'r-fila' }, boton({ texto: 'Ir a la primera decisión', tipo: 'prim', al: () => abrir(escenas[0]) }))); return; }
        if (E.final) c.append(h('section', { class: 'cm-fin', data: { mal: '' } }, h('small', { text: E.completo ? 'Así termina su proyecto' : 'Si siguen por aquí, su proyecto termina así' }), h('h3', { text: E.final.titulo }), h('p', { text: E.final.texto }), h('p', { class: 'cm-fin__l', text: E.final.leccion }),
          h('p', { class: 'cm-fin__p', text: `Los trajo aquí lo que decidieron en «${E.por.e.titulo}».${E.vivos.length === 2 ? ' Hay otro desvío sin corregir.' : E.vivos.length > 2 ? ` Hay otros ${E.vivos.length - 1} desvíos sin corregir.` : ''} Pueden regresar y corregir el rumbo.` })));
        else c.append(h('section', { class: 'cm-fin' }, h('small', { text: E.completo ? 'Así termina su proyecto' : 'Van bien' }), h('h3', { text: E.completo ? 'Llegaron a donde llegó el equipo real' : 'Van por la vía recta' }),
          h('p', { text: (E.corregidos ? `Se desviaron ${E.corregidos === 1 ? 'una vez' : E.corregidos + ' veces'} y corrigieron el rumbo. ` : '') + (E.tropiezos ? `${E.tropiezos === 1 ? 'Una decisión les costó' : E.tropiezos + ' decisiones les costaron'} tiempo, sin cambiar el final. ` : '') + (E.completo ? 'Ahora explíquenlo con sus palabras: eso es lo que se certifica.' : `Van ${E.hechas} de ${E.total} decisiones.`) })));
        if (E.completo) alVerFinal();
        c.append(h('section', { class: 'r-parte' }, h('h3', { text: 'Punto por punto' }), h('ol', { class: 'cm-via' }, E.P.map((p, i) => punto(p, i, () => { pintar(); pinta(); })))));
        if (E.completo) { const otros = Object.values(F.lista).filter(f => f !== E.final); c.append(h('details', { class: 'cm-otros' }, h('summary', { text: `Los otros ${otros.length} finales que existían` }), h('ul', null, otros.map(f => h('li', null, h('b', { text: f.titulo }), h('span', { text: f.leccion })))))); }
        c.append(h('p', { class: 'r-nota', text: 'Los finales son del curso, para aprender. Ninguno ocurrió en el proyecto real. Corregir el rumbo no borra su primera decisión: queda en su registro.' }));
        const s = c.closest('.k-taller__cuerpo'); if (s) s.scrollTop = y;
      };
      pinta();
    }
  };

  /* Para la hoja de la escena: qué pasa por haber tomado ese camino */
  function aviso(e) {
    const p = estado().P.find(x => x.e === e || x.e.id === e.id); if (!p?.otro) return null;
    const f = p.destino && F.lista[p.destino];
    return h('div', { class: 'cm-aviso', data: { e: p.corregido ? 'corregido' : f ? 'ramal' : 'tropiezo' } }, h('p', null, h('b', { text: p.corregido ? 'Corrigieron el rumbo. ' : f ? `Este camino lleva a: «${f.titulo}». ` : 'Este camino cuesta tiempo, pero no cambia el final. ' }), p.corregido ? p.d.corrige : f ? f.leccion : ''), boton({ texto: p.corregido || !f ? 'Ver su camino' : 'Ver su camino y corregirlo', tam: 'chico', al: () => abrirCamino() }));
  }
  return { estado, trabajo, aviso, finales: F };
}
