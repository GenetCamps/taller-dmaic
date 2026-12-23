/* Kit 3D de la academia. Recorrido: lo que rodea al avatar cuando la mesa camina una planta a su voluntad.
   Mapa para saltar de zona, aviso de lo que se puede hacer desde donde están parados, lista de lo que falta por etapa
   y quién maneja. Los estilos están en css/recorrido.css. La planta pone las zonas, las etapas y los pendientes.

   const R = crearRecorrido(mundo, hud, av, { zonas, alSaltar(zona), zonaDe(pos), libre(), etiquetaMapa });
   R.lista({ etapas, pendientes, etapa, alEtapa, pie })    la tarjeta «Su trabajo». R.pintar() la vuelve a dibujar
   await R.quienManeja({ primera, guardar({ modelo, quien }), personas, teclas })                                        */
import { h, boton } from './hud.js';
import { retratos, VISITANTES, MIA } from './avatar.js';

export const quietoYa = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('k-quieto');

export function crearRecorrido(mundo, hud, av, { zonas = [], alSaltar = () => {}, zonaDe = () => null, libre = () => true, etiquetaMapa = 'Mapa de la planta' } = {}) {
  /* ── mapa ── */
  const mapa = h('nav', { class: 'r-mapa', 'aria-label': etiquetaMapa, 'data-sin-avatar': '' }), bot = {};
  for (const z of zonas) {
    const cuenta = h('i'), b = h('button', { type: 'button', class: z.fuera ? 'r-fuera' : '', title: `Ir a ${z.nombre.toLowerCase()}` + (z.tecla == null ? '' : ` (tecla ${z.tecla})`), onclick: () => alSaltar(z) }, h('b', { text: z.num }), h('span', { text: z.nombre }), cuenta);
    bot[z.id] = { b, cuenta, z }; mapa.append(b);
  }
  document.body.append(mapa);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !libre() || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('.k-capa--modal *, [aria-modal="true"]')) return;
    const z = zonas.find(x => x.tecla != null && String(x.tecla) === e.key); if (z) { e.preventDefault(); alSaltar(z); }
  });
  setInterval(() => { const id = zonaDe(av.siguiendo ? av.posicion : null); for (const k in bot) bot[k].b.setAttribute('aria-current', String(k === id)); }, 400);

  /* ── qué se puede hacer desde aquí ── */
  const cerca = h('button', { type: 'button', class: 'r-cerca', hidden: true, onclick: () => { const o = av.enfoque; mundo.lienzo.focus({ preventScroll: true }); if (o) av.visitar(o.id); } }); document.body.append(cerca);
  av.alCercar(o => { cerca.hidden = !o; if (o) cerca.replaceChildren(h('kbd', { text: 'Enter' }), h('span', { text: /^(Mirar|Revisar)$/.test(o.verbo) ? 'Mirar de cerca' : `${o.verbo} ${o.nombre}` })); });

  /* ── lo que falta, por etapa y en cualquier orden ── */
  let L = null, abierta = null; const tarjeta = h('section', { class: 'r-etapa', 'aria-label': 'Su trabajo', 'data-sin-avatar': '' });
  function pintar() {
    if (!L) return; const P = L.pendientes(), ul = h('ul', { class: 'r-pend' });
    for (const E of L.etapas) {
      const l = P.filter(t => t.etapa === E.id), n = l.filter(t => t.hecho).length, on = E.id === abierta;
      ul.append(h('li', { class: 'r-pend__e', data: { hecho: l.length && n === l.length ? '' : null } },
        h('button', { type: 'button', 'aria-expanded': String(on), onclick: () => { abierta = on ? null : E.id; pintar(); tarjeta.querySelectorAll('.r-pend__e > button')[L.etapas.indexOf(E)]?.focus(); } }, h('b', { text: E.n }), h('em', { text: l.length && n === l.length ? 'Lista' : '' })),
        on && h('ul', null, l.map(t => h('li', null, h('button', { type: 'button', data: { hecho: t.hecho ? '' : null }, onclick: () => { L.alEtapa?.(E.id); t.al(); } }, h('i', { 'aria-hidden': 'true' }), h('span', null, h('b', { text: t.titulo }), h('small', { text: t.nota }))))))));
    }
    tarjeta.replaceChildren(h('h2', { text: 'Su trabajo' }), h('p', { text: 'En el orden que quieran' }), ul, h('div', { class: 'r-acc' }, (L.pie || []).map(p => boton({ tam: 'chico', tipo: 'plano', ...p }))));
  }
  function lista(o) { L = o; abierta = o.etapa || o.etapas[0].id; document.body.append(tarjeta); pintar(); }

  /* ── quién maneja: personaje y nombre ── */
  let etq = null, fotos = null, bManeja = null;
  function nombrar(quien) {
    av.nombre = quien; etq?.quitar(); etq = quien ? hud.etiqueta({ ancla: av.ancla, texto: quien, lado: 'encima', tono: MIA.tono }) : null; etq?.el.classList.add('r-yo');
    const t = bManeja?.el.querySelector('.k-btn__txt'); if (t) t.textContent = quien ? 'Maneja ' + quien : 'Quién maneja';
  }
  async function quienManeja({ primera = false, personas = [], guardar = () => {}, teclas = [] } = {}) {
    fotos ??= await retratos().catch(e => { console.error(e); return VISITANTES.map(m => ({ modelo: m, src: '' })); });
    let modelo = av.modelo || VISITANTES[0]; const antes = av.nombre || '';
    const campo = h('input', { id: 'r-quien', class: 'k-campo', type: 'text', maxlength: 24, autocomplete: 'off', placeholder: 'Nombre de quien lleva el control' }); campo.value = primera ? personas[0]?.nombre || '' : antes;
    const rej = h('div', { class: 'r-elenco', role: 'group', 'aria-label': 'Personaje' });
    fotos.forEach((f, i) => { const b = h('button', { type: 'button', 'aria-pressed': String(f.modelo === modelo), 'aria-label': 'Personaje ' + (i + 1), onclick: () => { modelo = f.modelo; for (const x of rej.children) x.setAttribute('aria-pressed', String(x === b)); } }, f.src && h('img', { src: f.src, alt: '', width: 110, height: 135 })); rej.append(b); });
    const nodo = h('div', { class: 'r-trab' }, h('p', { class: 'r-nota', text: 'Su ropa lleva el color de su nivel. Una persona camina y las otras tres miran y anotan. Cambien de manos cuando quieran.' }), rej, h('label', { class: 'r-preg', for: 'r-quien', text: '¿Quién maneja?' }), campo,
      personas.length ? h('div', { class: 'r-fila' }, personas.map(p => boton({ texto: p.nombre, tam: 'chico', al: () => { campo.value = p.nombre; } }))) : null,
      primera && h('ul', { class: 'r-teclas' }, [['Flechas o W A S D', 'caminar'], ['Clic en el piso', 'ir ahí'], ['Mayús', 'correr'], ['Enter', 'mirar o hablar de cerca'], ['Q y E', 'girar la cámara'], ...teclas].map(([k, t]) => h('li', null, h('kbd', { text: k }), t))));
    const m = hud.modal({ titulo: primera ? '¿Quién entra a la planta?' : 'Pasar el control', ancho: 720, cerrable: !primera, nodo, acciones: [{ texto: primera ? 'Entrar a la planta' : 'Listo', tipo: 'prim', valor: true }] });
    campo.addEventListener('keydown', e => { if (e.key === 'Enter') m.cerrar(true); });
    if (!(await m.fin)) return false;
    const quien = campo.value.trim(); if (modelo !== av.modelo) await av.vestir(modelo);
    guardar({ modelo, quien }, quien !== antes); nombrar(quien); mundo.lienzo.focus({ preventScroll: true }); return true;
  }
  const botonManeja = al => { bManeja = hud.muelle.poner({ id: 'maneja', icono: 'persona', texto: 'Quién maneja', al }); return bManeja; };

  return { mapa, cerca, tarjeta, lista, pintar, nombrar, quienManeja, botonManeja, cuenta: (id, n) => { if (bot[id]) bot[id].cuenta.textContent = n || ''; }, abrirEtapa: id => { abierta = id; pintar(); } };
}
