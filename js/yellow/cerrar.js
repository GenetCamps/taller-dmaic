/* Yellow, cierre: el A3 que se arma solo con lo que registró la mesa y lo que pasó de verdad según su ruta. */
import { h, boton, vacio } from '../kit/hud.js';
import { C, CAUSA, CZ, num, limpio, lectura, bloque, campo } from './comun.js';
import { FRENTES, blindado, medidoresPapel } from './mejorar.js';

const YOKO = [['hermana', 'La planta 5, con la misma línea', 'Pierde 4.0 mil USD por semana'], ['l1', 'La línea L1, laminado de consola', 'Pierde 3.1 mil USD por semana'], ['l4', 'La línea L4', 'Pierde 1.2 mil USD por semana']];
const personas = () => { try { return (window.DM_REG?.mesa?.()?.personas || []).map(p => p.nombre || p).filter(Boolean); } catch (e) { return []; } };
const CORR = { ods: 'ODS con ventana por temperatura, temporizador con alarma, extractor reparado y una persona a cargo del control de cambios', temporizador: 'Temporizador fijo a 6 minutos', vinil: 'Cambiar de proveedor de vinil', capacitar: 'Recapacitar y amonestar', insp100: 'Inspección al 100% permanente' };

export function trabajoA3(K) {
  const { S } = K;
  const comp = () => S().compromisos ??= {};
  return {
    id: 'a3', etapa: 'cierre', titulo: 'El A3 de la mesa', sobre: 'Cierre', nota: 'Se arma solo con lo que ya decidieron. Ustedes lo explican',
    estado: () => { const n = Object.values(S().compromisos || {}).filter(t => (t || '').length >= 10).length, p = Math.max(1, personas().length); return { hecho: !!S().yokoten && n >= p, texto: n ? `${Math.min(n, p)} de ${p} compromisos` : 'Pendiente' }; },
    montar(caja) {
      const s = S(), z = CZ.estado(), t = z.tablero, d = z.decisiones, m = s.meta || {}, a = s.adh || {}, v = z.validado && z.validado.firma === CZ.firma(t) ? z.validado : null, nada = (id, txt) => h('p', { class: 'y-a3__v' }, txt + ' ', h('button', { type: 'button', onclick: () => K.abrir(id) }, 'Hacerlo ahora'));
      const cad = CZ.ESL.map((e, i) => Object.keys(t).find(k => t[k].loc === 'slot:' + i)).filter(Boolean), caso = (n, tit, ...x) => h('section', null, h('h4', null, h('i', { text: n }), tit), ...x.filter(Boolean));
      const pil = s.pil || {}, n = a.semanas || 0, des = [1.0, .9, 1.1, 1.0, 1.5, 1.3, .9, .8].slice(0, n), prom = n ? des.reduce((x, y) => x + y, 0) / n : 0;
      const hoja = h('article', { class: 'y-a3' }, h('header', null, h('h3', { text: 'Burbuja en el vinil del panel DP-220' }), h('p', { text: [K.mesa(), personas().join(', ')].filter(Boolean).join('. ') })),
        caso(1, 'El problema', h('p', { text: 'Tres devoluciones en tres semanas, diez piezas con burbuja junto a la manija. El cliente pidió contención en 24 horas y causa raíz en 15 días.' }), a.parMax >= 3 && h('p', { text: 'El foco pierde 11.0 mil USD cada 35 días, cerca de 110 mil al año.' })),
        caso(2, 'La meta', m.bien ? h('p', { text: `${m.que}. De ${num(+m.de)} a ${num(+m.a)} mil USD para el ${new Date(m.fecha + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}.` }) : nada('pareto', 'Todavía no está completa.')),
        caso(3, 'La causa', cad.length ? h('ol', null, cad.map(k => h('li', null, limpio(CAUSA.CARTAS[k].t), h('small', { text: (t[k].sop || []).join(', ') || 'sin evidencia' })))) : nada('causas', 'El tablero de causas está vacío.'), v && !v.raiz && h('p', { class: 'y-crit', text: 'Todavía no llega a la causa raíz.' })),
        caso(4, 'La contramedida', d.correctiva ? h('p', { text: CORR[d.correctiva] + '.' }) : nada('mejora', 'Falta elegirla.'), pil.p1 && h('p', { text: `Criterio escrito antes: menos de ${num(s.criterio.pct, s.criterio.pct % 1 ? 1 : 0)}%. Piloto 1, 9.0%.${pil.p2 ? ' Piloto 2, 3.5%.' : ''}` })),
        caso(5, 'El resultado', n ? h('p', { text: `De 2.20 a ${num(prom, 2)} mil USD por semana en ${n} ${n === 1 ? 'semana' : 'semanas'}, ${num(100 * (1 - prom / 2.2), 0)}% menos.${s.ganancia?.ok ? ' Son 56.9 mil USD al año contra 5.7 de costo.' : ''}` }) : nada('control', 'Todavía no hay semanas de control.')),
        caso(6, 'Para que se quede', blindado(s) ? h('ul', null, FRENTES.filter(([id, , , o]) => o[(s.blindaje || {})[id]]?.[1]).map(([id, nom, quien, o]) => h('li', null, o[s.blindaje[id]][0], h('small', { text: `${nom}, ${quien}` })))) : nada('control', 'Falta blindar los cuatro frentes.'), s.plan?.senal && h('p', { text: `Si pasa esto: ${s.plan.senal}. Hacemos esto: ${s.plan.accion || 'falta escribirlo'}.` })));
      /* Lo que lo respalda: sale en la impresión y en pantalla se abre si lo quieren ver. */
      const oidos = Object.entries(s.gemba?.fichas || {}).filter(([id, f]) => f.tipo && window.DM_HALLAZGOS?.[id]?.dice), habl = Object.keys(s.chats || {}).filter(p => p !== 'coach' && s.chats[p].some(m => m.de === 'yo'));
      const anexo = h('details', { class: 'y-anexo' }, h('summary', { text: 'Lo que lo respalda: evidencias, planta y entrevistas' }),
        h('h4', { text: `Evidencias, ${s.expediente.length} de 18` }), h('ul', null, s.expediente.map(e => h('li', { text: `${e}. ${limpio(C.evidencias[e]?.titulo || '')}` }))),
        h('h4', { text: 'Lo que vieron en la planta' }), s.gemba?.notas?.length ? h('ul', null, s.gemba.notas.slice(-14).map(t => h('li', { text: limpio(t) }))) : h('p', { text: 'Todavía sin notas.' }),
        oidos.length ? [h('h4', { text: 'Lo que oyeron' }), h('ul', null, oidos.map(([id, f]) => h('li', { text: `«${limpio(window.DM_HALLAZGOS[id].dice.frase)}» ${({ H: 'Hecho', O: 'Opinión', S: 'Supuesto' })[f.tipo]}${f.porque ? ': ' + f.porque : ''}` })))] : null,
        habl.length ? [h('h4', { text: 'Con quién hablaron' }), h('p', { text: habl.map(p => C.personajes[p].nombre).join(', ') + '.' })] : null);
      const ly = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), ops = h('div', { class: 'y-ops' }, YOKO.map(([id, t1, t2]) => h('button', { type: 'button', 'aria-pressed': String(s.yokoten === id), onclick: e => { s.yokoten = id; K.guardar(); K.pintar(); for (const b of ops.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); leeY(); } }, h('b', { text: t1 }), h('span', { text: t2 }))));
      const leeY = () => ly.replaceChildren(s.yokoten ? (s.yokoten === 'hermana' ? lectura('ok', 'Es donde más regresa', 'Misma línea y mismo adhesivo. Pónganle dueño y fecha.') : lectura('info', 'También sirve', 'La planta 5 pierde más y tiene la misma línea. ¿Por qué empezarían por aquí?')) : ''); leeY();
      const gente = personas().length ? personas() : ['Nuestra mesa'];
      caja.append(h('div', { class: 'y-trab' }, h('p', { class: 'y-nota', text: 'Prueba de los sesenta segundos: si otra mesa lo lee y no lo entiende, vuelvan a la parte que falló.' }), hoja, anexo, h('div', { class: 'y-fila' }, boton({ texto: 'Imprimir el A3', tam: 'chico', al: () => { anexo.open = true; window.print(); } })),
        bloque('¿A dónde lo llevan primero?', 'La misma burbuja sale en otros lugares.', ops, ly), bloque('Mi compromiso', 'Una cosa que cada quien va a hacer en su planta, con fecha.', h('div', { class: 'y-plan' }, gente.map((p, i) => campo({ id: 'y-com-' + i, etiqueta: p, valor: comp()[p], ayuda: 'Qué, dónde y para cuándo', al: x => { comp()[p] = x.trim(); K.guardar(); K.pintar(); } }).el))),
        h('div', { class: 'y-fila' }, boton({ texto: 'Ver qué pasó en la planta', al: () => K.abrir('final') }), boton({ texto: 'Pedir el sello del cierre', icono: 'sello', tipo: 'prim', al: () => K.sello('cierre') }))));
    }
  };
}

/** Título y texto de un final. El C4 del caso supone que nadie escribió un criterio; aquí la mesa sí lo escribió. */
export const textoFinal = (c, s) => c === 'C4' && s.criterio ? { titulo: 'Anunciaron un piloto que no cumplió', texto: `Salió 9% y ustedes habían escrito menos de ${num(s.criterio.pct, s.criterio.pct % 1 ? 1 : 0)}%. El gerente ya le anunció la mejora al cliente, y la burbuja sigue saliendo.` } : C.consecuencias[c];
/* Regresar a la decisión que los trajo a este final: escriben qué harían distinto y la historia toma otro camino. */
function corregir(r, K) {
  const { S } = K, [k, motivo] = r.razones[0], t = h('textarea', { id: 'y-corr', class: 'k-campo', rows: 2, maxlength: 400, placeholder: 'Qué harían distinto y con qué dato lo sostienen' }), falta = h('p', { class: 'r-nota', role: 'status' });
  const listo = () => { const v = t.value.trim(); if (v.length < 20) { falta.textContent = 'Escriban un poco más: qué harían y por qué.'; t.focus(); return; } (S().corrige ??= {})[k] = v; delete S().finalVisto; K.guardar(); K.pintar(); K.abrir('final'); };
  return h('div', { class: 'cm-aviso cm-aviso--y', data: { e: 'ramal' } }, h('div', { class: 'cm-form' }, h('label', { for: 'y-corr', text: 'Este no tiene que ser su final. Regresen a esa decisión: ¿qué harían distinto?' }), h('p', { class: 'r-nota', text: limpio(motivo) }), t, falta, h('div', { class: 'y-fila' }, boton({ texto: 'Corregir el rumbo', tipo: 'prim', tam: 'chico', al: listo }))));
}
function otrosFinales(suyo) {
  const l = Object.entries(C.consecuencias).filter(([k]) => k !== suyo);
  return h('details', { class: 'cm-otros' }, h('summary', { text: `Los otros ${l.length} finales que existían` }), h('ul', null, l.map(([, x]) => h('li', null, h('b', { text: limpio(x.titulo) }), h('span', { text: limpio(x.texto) })))));
}
export function trabajoFinal(K) {
  const { S } = K, listo = () => { const d = CZ.estado().decisiones; return !!d.control; };
  return {
    id: 'final', etapa: 'cierre', titulo: 'Lo que pasó en la planta', sobre: 'Cierre', nota: 'Unas semanas después, según lo que decidieron',
    estado: () => ({ hecho: !!S().finalVisto, texto: S().finalVisto ? 'Ya lo vieron' : listo() ? 'Listo para verse' : 'Se abre al cerrar el proyecto' }),
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont);
      if (!listo()) { const n = CZ.siguiente(CZ.estado()); cont.append(vacio({ icono: 'candado', titulo: 'Todavía no pasa', texto: 'Depende de lo que decidan. Se abre cuando cierren el proyecto.' }), h('div', { class: 'y-fila' }, boton({ texto: n === 'piloto' ? 'Ir al piloto' : n === 'control' ? 'Ir al control' : 'Elegir la contramedida', tipo: 'prim', al: () => K.abrir(n === 'piloto' ? 'piloto' : n === 'control' ? 'control' : 'mejora') }))); return; }
      const r = CAUSA.ruta(S()), F = textoFinal(r.final, S()), ver = async c => { await K.verFinal(c); if (c === r.final) { S().finalVisto = c; K.guardar(); } K.pintar(); K.abrir('final'); if (c === r.final) await K.ganar('E18', 'al ver lo que pasó en la planta'); };
      if (S().finalVisto !== r.final) { cont.append(h('div', { class: 'y-pide' }, h('h3', { text: r.final === 'C8' ? 'Pasaron ocho semanas' : 'Pasaron tres semanas' }), h('p', { text: 'Antes de verlo, díganlo en voz alta: ¿qué creen que pasó con la burbuja?' }), boton({ texto: 'Ver qué pasó', tipo: 'prim', al: () => ver(r.final) }))); return; }
      const bien = r.final === 'C8', pens = S().reflexion ??= {};
      cont.append(h('div', { class: 'y-final', data: { bien: bien ? '' : null } }, h('h3', { text: limpio(F.titulo) }), h('p', { text: limpio(F.texto) })), medidoresPapel(),
        bloque(bien ? 'Qué los trajo hasta aquí' : 'Las decisiones que los trajeron aquí', null, h('ul', { class: 'y-hechas' }, r.razones.map(([, t]) => h('li', { data: { tono: bien ? 'ok' : 'alerta' } }, h('b', { text: limpio(t).replace(/Improve/g, 'mejorar') }))))),
        bloque(bien ? '¿Cuál fue la decisión más difícil?' : '¿Qué harían distinto?', 'Escríbanlo para platicarlo con el grupo.', campo({ id: 'y-refl', etiqueta: 'Lo que dice la mesa', valor: pens.texto, filas: 3, al: v => { pens.texto = v.trim(); K.guardar(); } }).el),
        r.corregidas?.length ? bloque('Lo que ya corrigieron', null, h('ul', { class: 'y-hechas' }, r.corregidas.map(([k, t]) => h('li', null, h('b', { text: limpio(t) }), h('span', { text: S().corrige[k] }))))) : '',
        bien ? '' : corregir(r, K),
        otrosFinales(r.final),
        h('div', { class: 'y-fila' }, boton({ texto: 'Verlo otra vez', tam: 'chico', al: () => ver(r.final) }), !bien && boton({ texto: 'Ver el final de quien llegó a la causa raíz', tam: 'chico', al: () => ver('C8') }), boton({ texto: 'Ir al A3', tam: 'chico', tipo: 'prim', al: () => K.abrir('a3') })));
    }
  };
}
