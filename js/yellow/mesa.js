/* Yellow. Lo que se trabaja en la mesa sin salir de la planta: la contención de la llamada y las 12 frases de la junta.
   Guarda en el mismo estado que el cuaderno (contencion, saber, ej1), así que las dos páginas y el registro ven lo mismo. */
import { h, boton, pulir, tarjetaEvidencia, vacio } from '../kit/hud.js';

const C = window.DM_CASO, EV = window.DM_EVAL;
const nombre = id => C.personajes[id]?.nombre || id;

/* ───────────── contención ───────────── */
const OPS = [
  ['aislar', 'Aislar lo sospechoso', 'Separar las piezas dudosas y revisar almacén y tránsito'],
  ['responder', 'Responder al cliente', 'En 24 horas, con lo que sí sabemos'],
  ['insp100', 'Inspeccionar al 100%', 'Todas las piezas que siguen saliendo'],
  ['avisar', 'Avisar a las áreas', 'Producción, calidad y mantenimiento'],
  ['parar', 'Parar la línea', 'Hasta saber la causa'],
  ['culpable', 'Buscar al culpable', 'Para sancionarlo']
];
function lecturaContencion(sel) {
  const l = [], tiene = k => sel.includes(k);
  if (tiene('culpable')) l.push(['mal', 'Buscar al culpable no contiene nada', 'No protege al cliente y cierra la boca de la gente que sabe.']);
  if (!tiene('aislar')) l.push(['alerta', 'Falta aislar y revisar almacén y tránsito', 'Es lo primero que va a pedir el cliente.']);
  if (!tiene('responder')) l.push(['alerta', 'Falta responder al cliente en 24 horas', 'Con lo que sí saben, aunque todavía no tengan la causa.']);
  if (tiene('insp100') && sel.length === 1) l.push(['alerta', 'Solo inspección al 100%', 'Contiene, pero el defecto sigue naciendo. Si se quedan ahí, el cliente vuelve a llamar.']);
  if (tiene('parar')) l.push(['info', 'Parar la línea es discutible', 'Protege, pero cuesta. ¿Tienen datos para decidirlo?']);
  if (!l.some(x => x[0] !== 'info')) l.unshift(['ok', 'Buena contención', 'El cliente queda protegido hoy. Recuerden: contener no es resolver.']);
  return l;
}
export function trabajoContencion({ S, guardar, sello, alGuardar }) {
  return {
    id: 'contencion', titulo: 'Contención de la llamada', sobre: 'La llamada', nota: 'Qué hacen en la primera hora para proteger al cliente',
    estado: () => { const n = (S().contencion || []).length; return { hecho: n > 0, texto: n ? `${n} acciones` : 'Pendiente' }; },
    montar(caja) {
      const s = S(), sel = new Set(s.contencion || []), ta = h('textarea', { id: 'y-saber', class: 'k-campo', rows: 3, placeholder: 'Por ejemplo: qué piezas son, de qué fecha y dónde están.' }); ta.value = s.saber || '';
      const lec = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), rej = h('div', { class: 'y-ops', role: 'group', 'aria-label': 'Acciones de contención' });
      const invalida = () => lec.replaceChildren();
      for (const [id, t, d] of OPS) { const b = h('button', { type: 'button', 'aria-pressed': String(sel.has(id)), onclick: () => { sel.has(id) ? sel.delete(id) : sel.add(id); b.setAttribute('aria-pressed', String(sel.has(id))); invalida(); } }, h('b', { text: t }), h('span', { text: d })); rej.append(b); }
      const revisar = () => {
        if (!sel.size) { lec.replaceChildren(h('p', { data: { tono: 'alerta' } }, h('b', { text: 'Todavía no eligen ninguna acción' }), 'Marquen lo que harían en la primera hora.')); return; }
        const s1 = S(); s1.saber = ta.value.trim(); s1.contencion = OPS.map(o => o[0]).filter(k => sel.has(k)); guardar(); alGuardar?.();
        lec.replaceChildren(...lecturaContencion(s1.contencion).map(([tono, b, t]) => h('p', { data: { tono } }, h('b', { text: b }), t)), h('div', { class: 'y-fila' }, boton({ texto: 'Pedir el sello de la llamada', icono: 'sello', tam: 'chico', al: () => sello('llamada') })));
        lec.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      ta.addEventListener('change', () => { S().saber = ta.value.trim(); guardar(); });
      caja.append(h('div', { class: 'y-trab' },
        h('label', { class: 'y-preg', for: 'y-saber', text: '¿Qué necesitan saber primero?' }), ta,
        h('p', { class: 'y-preg', text: 'Marquen lo que harían ya' }), h('p', { class: 'y-nota', text: 'Una de estas no ayuda. Pónganse de acuerdo antes de revisar.' }), rej,
        h('div', { class: 'y-fila' }, boton({ texto: 'Revisar nuestra contención', tipo: 'prim', al: revisar })), lec));
      if (s.contencion?.length) revisar();
    }
  };
}

/* ───────────── hechos y opiniones de la junta ───────────── */
/* Criterios para volver a pensar la frase. No dan la respuesta de etapas que la mesa todavía no vive. */
const CRITERIO = {
  1: '¿Cualquiera puede ir a ver dónde sale la burbuja?', 2: '¿Alguien lo contó por turno, o es una impresión?', 3: 'Son dos ideas juntas: que es nuevo, y que por eso sale mal. ¿Quién comprobó la segunda?',
  4: '«Malo» no se mide. ¿Con qué prueba lo sabrían?', 5: '¿Trae lugar, hora y número?', 6: '«Siempre» y «normal», ¿de qué conteo salen?', 7: '¿Dice con qué se midió, qué día y cuánto?', 8: '¿Se puede comprobar con una fecha? Y si es cierto, ¿eso explica la burbuja?',
  9: 'Habla de lo que va a pasar. Inspeccionar, ¿evita que el defecto nazca?', 10: '¿Está escrito en un documento que pueden abrir?', 11: '¿Cómo sabe en qué se fijan? ¿Qué tendrían que observar para comprobarlo?', 12: '«Exagera» es un juicio. ¿Cuántas piezas y cuántos reclamos hay?'
};
const CLAVE = C.clave_ej1, de = n => CLAVE.find(k => k.n === n);
const bien = (k, v) => !!v && v.t === k.tipo && (k.tipo !== 'H' || (v.s === 'si') === !!k.sirve);

export function trabajoFrases({ S, guardar, sello, decir, sonar, alCambiar, alLograr }) {
  const ej = () => (S().ej1 ??= {});
  const resp = () => CLAVE.filter(k => ej()[k.n]?.t).length;
  return {
    id: 'frases', titulo: 'Hechos y opiniones de la junta', sobre: 'La junta', nota: 'Separen las 12 frases que se dijeron',
    estado: () => { const n = resp(), r = EV.ej1(S()); return { hecho: n === 12 && r.bien >= 10, texto: n ? (n === 12 && S().ej1_rev ? `${r.bien} de 12 bien` : `${n} de 12`) : 'Pendiente' }; },
    montar(caja) {
      let actual = null, marcas = null;
      const zona = h('div', { class: 'y-frase' }), res = h('div', { class: 'y-lectura', 'aria-live': 'polite' });
      const bandeja = (t, titulo, sub) => { const ul = h('ul'), n = h('b', { class: 'cifra', text: '0' }), el = h('section', { class: 'y-bandeja', data: { t }, 'aria-label': titulo }, h('header', null, n, h('h3', { text: titulo }), h('p', { text: sub })), ul);
        el.addEventListener('dragover', e => { e.preventDefault(); el.dataset.sobre = ''; }); el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) delete el.dataset.sobre; });
        el.addEventListener('drop', e => { e.preventDefault(); delete el.dataset.sobre; const k = +e.dataTransfer.getData('text/plain'); if (k) clasificar(k, t); });
        return { el, ul, n }; };
      const B = { H: bandeja('H', 'Hechos', 'Alguien lo vio, lo contó o lo midió'), O: bandeja('O', 'Opiniones', 'Alguien lo cree. Falta comprobarlo') };
      const guarda = () => { S().ej1 = ej(); guardar(); alCambiar?.(); };

      function clasificar(n, t) {
        const v = (ej()[n] ??= {}), era = v.t, desde = zona.querySelector('.y-tarjeta')?.getBoundingClientRect(); v.t = t; if (t === 'O') delete v.s; marcas = null; res.replaceChildren(); guarda(); sonar?.('clic');
        actual = null; pinta();
        const li = B[t].ul.querySelector(`[data-n="${n}"]`);
        if (li && !document.documentElement.classList.contains('k-quieto') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const a = li.getBoundingClientRect();
          li.animate(desde && !era ? [{ transform: `translate(${desde.left - a.left}px, ${desde.top - a.top}px) scale(1.12)`, opacity: .2 }, { transform: 'none', opacity: 1 }] : [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' });
        }
      }
      function tarjeta() {
        const falta = CLAVE.filter(k => !ej()[k.n]?.t), k = actual ? de(actual) : falta[0];
        if (!k) { zona.replaceChildren(final()); return; }
        const pj = C.personajes[k.quien], el = h('article', { class: 'y-tarjeta', draggable: 'true', style: { '--pj': pj.look?.camisa }, ondragstart: e => { e.dataTransfer.setData('text/plain', String(k.n)); e.dataTransfer.effectAllowed = 'move'; el.dataset.lleva = ''; }, ondragend: () => { delete el.dataset.lleva; } },
          h('header', null, h('b', { text: pj.nombre }), h('span', { text: `Frase ${k.n} de 12` })), h('blockquote', { text: k.frase }));
        zona.replaceChildren(el, h('div', { class: 'y-decide' },
          boton({ texto: 'Es un hecho', icono: 'hecho', al: () => clasificar(k.n, 'H') }), boton({ texto: 'Es una opinión', icono: 'opinion', al: () => clasificar(k.n, 'O') }), boton({ texto: 'Oírla', icono: 'voz', tipo: 'plano', al: () => decir(k.quien, k.frase) })),
          h('p', { class: 'y-nota', text: 'También pueden arrastrarla a su lado. Un hecho lo puede comprobar otra persona.' }));
      }
      function final() {
        const sin = CLAVE.filter(k => ej()[k.n]?.t === 'H' && !ej()[k.n].s).length;
        return h('div', { class: 'y-listo' }, h('h3', { text: 'Ya están las 12 en su lugar' }),
          h('p', { text: sin ? `Falta decir si ${sin === 1 ? 'un hecho sirve' : sin + ' hechos sirven'} para explicar la burbuja. No todo lo cierto ayuda.` : 'Léanlas una vez más en voz alta. ¿Los cuatro están de acuerdo?' }),
          h('div', { class: 'y-fila' }, boton({ texto: 'Revisar con la mesa', tipo: 'prim', inactivo: sin > 0, al: revisar })));
      }
      function revisar() {
        const s = S(), r = EV.ej1(s), mal = CLAVE.filter(k => !bien(k, ej()[k.n])); s.ej1_rev = (s.ej1_rev || 0) + 1;
        if (ej()[3]?.t === 'H' && !s.flags.ej1culpa) { s.flags.ej1culpa = 1; s.flags.culpa = (s.flags.culpa || 0) + 1; }
        /* la primera vez solo se dice cuántas; las marcas salen a la segunda, para que antes lo discutan */
        marcas = !mal.length || s.ej1_rev > 1 ? new Set(mal.map(k => k.n)) : null; guarda(); sonar?.(mal.length ? 'clic' : 'bien'); if (r.bien >= 10) alLograr?.();
        const tono = !mal.length ? 'ok' : r.bien >= 10 ? 'ok' : 'alerta', l = [h('p', { data: { tono } }, h('b', { text: `${12 - mal.length} de 12` }), !mal.length ? 'Separaron todo. El hecho que no ayuda también es un hecho: por eso se comprueba antes de perseguirlo.' : marcas ? 'Las marcadas en amarillo traen una pregunta. Tóquenlas para moverlas.' : `Hay ${mal.length} que no ${mal.length === 1 ? 'coincide' : 'coinciden'}. Discutan cuáles cambiarían y vuelvan a revisar.`)];
        if (r.bien >= 10) l.push(h('div', { class: 'y-fila' }, boton({ texto: 'Pedir el sello de la junta', icono: 'sello', tam: 'chico', al: () => sello('junta') })));
        pinta(); res.replaceChildren(...l);
      }
      function pinta() {
        for (const t of ['H', 'O']) {
          const de1 = CLAVE.filter(k => ej()[k.n]?.t === t); B[t].n.textContent = de1.length;
          B[t].ul.replaceChildren(...de1.map(k => {
            const v = ej()[k.n], duda = marcas?.has(k.n), li = h('li', { draggable: 'true', data: { n: k.n, duda: duda ? '' : null, bien: marcas && !duda ? '' : null, actual: actual === k.n ? '' : null }, style: { '--pj': C.personajes[k.quien].look?.camisa }, ondragstart: e => e.dataTransfer.setData('text/plain', String(k.n)) },
              h('button', { type: 'button', class: 'y-mueve', title: 'Volver a pensarla', onclick: () => { actual = k.n; pinta(); zona.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, h('small', { text: nombre(k.quien) }), k.frase));
            if (t === 'H') li.append(h('div', { class: 'y-sirve', role: 'group', 'aria-label': '¿Sirve para explicar la burbuja?' }, h('span', { text: '¿Ayuda al caso?' }), ...[['si', 'Sí'], ['no', 'No']].map(([id, txt]) => h('button', { type: 'button', 'aria-pressed': String(v.s === id), onclick: () => { v.s = id; marcas = null; res.replaceChildren(); guarda(); pinta(); } }, txt))));
            if (duda) li.append(h('p', { class: 'y-crit', text: v.t === 'H' && k.tipo === 'H' ? 'Es un hecho. Pero, ¿explica dónde, cuándo o cuánto sale la burbuja?' : CRITERIO[k.n] }));
            return li;
          }));
        }
        tarjeta();
      }
      caja.append(h('div', { class: 'y-trab y-trab--frases' }, h('div', { class: 'y-frases-arriba' }, zona, res), h('div', { class: 'y-bandejas' }, B.H.el, B.O.el))); pinta();
    }
  };
}

/* ───────────── evidencias a un lado de la mesa ───────────── */
export function crearLado({ exp, lib }) {
  let abierta = null;
  return function lado() {
    const E = exp._datos, caja = h('div', { class: 'y-lado' }), claves = Object.keys(E), ver = h('div', { class: 'y-lado__ver' }), lista = h('ul', { class: 'y-lado__ev' });
    const g = claves.filter(c => exp.tiene(c));
    const abre = c => { abierta = c; for (const b of lista.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.c === c)); ver.replaceChildren(...(c ? [tarjetaEvidencia({ codigo: c, ...E[c], caja: 'Yellow', n: claves.indexOf(c) + 1, total: claves.length })] : [])); };
    for (const c of g) lista.append(h('li', null, h('button', { type: 'button', 'data-c': c, onclick: () => abre(abierta === c ? null : c) }, h('b', { text: c }), pulir(E[c].titulo, { corto: true }))));
    const notas = lib.notas().slice(-12).reverse();
    caja.append(h('h3', { text: `Evidencias, ${g.length} de ${claves.length}` }), g.length ? lista : vacio({ icono: 'expediente', titulo: 'Todavía no hay evidencias' }), ver, h('h3', { text: 'Libreta de gemba' }),
      notas.length ? h('ul', { class: 'y-lado__notas' }, notas.map(n => h('li', { data: { tipo: n.tipo } }, h('b', { text: n.punto?.nombre || 'Nota' }), n.texto))) : h('p', { class: 'y-nota', text: 'Lo que anoten en la planta aparece aquí.' }));
    abre(g.includes(abierta) ? abierta : null); return caja;
  };
}
