/* Kit 3D de la academia. Vistas: la planta, mitad y mitad, o la mesa de trabajo.
   planta   la escena ocupa todo.
   mitad    la escena a la izquierda (sigue viva) y la mesa de trabajo a la derecha.
   mesa     la mesa de trabajo ocupa todo, con las evidencias a un lado. La escena deja de dibujarse.

   const vistas = crearVistas(mundo, hud, { alCambiar(vista, antes) {}, lateral: () => nodo, inicio: () => [trabajos] });
   vistas.poner('mitad');  vistas.abrir(trabajo);  vistas.pintar();
   trabajo: { id, titulo, sobre, estado: () => ({ texto, hecho }), montar(caja, vistas) → baja, alAbrir(), grupo } */
import { h, boton, segmentos } from './hud.js';

export function crearVistas(mundo, hud, { alCambiar = null, lateral = null, inicio = () => [], pieInicio = null, titulo = 'Mesa de trabajo' } = {}) {
  let vista = 'planta', actual = null, baja = null, tPausa = 0;
  const raiz = document.documentElement;
  const seg = segmentos({ etiqueta: 'Qué ver', valor: vista, opciones: [{ id: 'planta', texto: 'Planta' }, { id: 'mitad', texto: 'Mitad y mitad' }, { id: 'mesa', texto: 'Mesa de trabajo' }], al: id => poner(id) });
  const barra = h('div', { class: 'k-vistas', 'data-sin-avatar': '' }, seg.el);
  const sobre = h('small'), tit = h('h2', { tabindex: -1 }), bAtras = boton({ texto: 'Trabajos', icono: 'atras', tam: 'chico', al: () => abrir(null) });
  const bLado = boton({ texto: 'Evidencias', icono: 'expediente', tam: 'chico', al: () => { taller.dataset.panel = taller.dataset.panel === 'lado' ? 'trabajo' : 'lado'; bLado.setAttribute('aria-pressed', String(taller.dataset.panel === 'lado')); pintarLado(); } });
  const cuerpo = h('div', { class: 'k-taller__cuerpo' }), lado = h('aside', { class: 'k-taller__lado', 'aria-label': 'Evidencias a la vista' });
  const taller = h('section', { class: 'k-taller k-papel', 'aria-label': titulo, 'data-sin-avatar': '', data: { panel: 'trabajo' } },
    h('header', { class: 'k-taller__cab' }, h('div', null, sobre, tit), h('div', { class: 'k-taller__acc' }, bAtras, lateral && bLado)), h('div', { class: 'k-taller__area' }, cuerpo, lado));
  taller.inert = true; document.body.append(taller, barra);

  /* La carpeta de formatos de la mesa (js/carpeta.js). La llenan ellos: el taller solo se la pone enfrente. */
  const CARPETA = { id: 'carpeta', titulo: 'Nuestra carpeta', sobre: 'La llenan ustedes, a su ritmo', montar: caja => window.DM_CARPETA.montar(caja, { caso: document.querySelector('script[data-nivel]')?.dataset.nivel || 'yellow' }) };
  if (window.DM_CARPETA) hud.muelle.poner({ id: 'carpeta', icono: 'carpeta', texto: 'Carpeta', primero: true, al: () => abrir(CARPETA) });

  function pintarLado() { if (lateral) lado.replaceChildren(lateral()); }
  function pintar() {
    baja?.(); baja = null; bAtras.hidden = !actual; cuerpo.scrollTop = 0; cuerpo.replaceChildren(); taller.dataset.panel = 'trabajo'; taller.toggleAttribute('data-carpeta', actual === CARPETA); bLado.setAttribute('aria-pressed', 'false');
    sobre.textContent = actual ? actual.sobre || '' : 'Lo que hacen aquí queda guardado'; tit.textContent = actual ? actual.titulo : titulo; pintarLado();
    if (actual) { baja = actual.montar(cuerpo, vistas) || null; return; }
    const ul = h('ul', { class: 'k-trabajos' });
    let grupo = null;
    for (const t of inicio()) { const e = t.estado?.() || {}; if (t.grupo && t.grupo !== grupo) { grupo = t.grupo; ul.append(h('li', { class: 'k-trabajos__g' }, h('h3', { text: grupo }))); } ul.append(h('li', null, h('button', { type: 'button', data: { hecho: e.hecho ? '' : null }, onclick: () => (t.al ? t.al() : abrir(t)) }, h('i', { 'aria-hidden': 'true' }), h('span', null, h('b', { text: t.titulo }), h('small', { text: t.nota || '' })), h('em', { text: e.texto || '' })))); }
    cuerpo.append(ul); if (pieInicio) cuerpo.append(pieInicio());
  }
  function abrir(t) { actual = t; t?.alAbrir?.(); if (vista === 'planta') poner('mitad'); else pintar(); if (t) requestAnimationFrame(() => tit.focus({ preventScroll: true })); }
  function poner(v) {
    if (v === vista) return; const antes = vista; vista = v; seg.poner(v); raiz.dataset.vista = v; taller.inert = v === 'planta';
    clearTimeout(tPausa); if (v === 'mesa') tPausa = setTimeout(() => mundo.pausar(true), 420); else if (antes === 'mesa') mundo.pausar(false);
    if (antes === 'planta' || v !== 'planta' && !cuerpo.childElementCount) pintar(); else pintarLado();
    /* el HUD y la cámara vuelven a medir cuando termina de correrse la división */
    dispatchEvent(new Event('resize')); setTimeout(() => dispatchEvent(new Event('resize')), 460);
    alCambiar?.(v, antes); hud.decir?.({ planta: 'Vista de planta completa', mitad: 'Planta y mesa de trabajo, mitad y mitad', mesa: 'Mesa de trabajo completa' }[v]);
    if (v === 'planta') mundo.lienzo.focus({ preventScroll: true });
  }
  raiz.dataset.vista = vista;
  const vistas = { el: taller, barra, poner, abrir, pintar, pintarLado, get vista() { return vista; }, get actual() { return actual; } };
  return vistas;
}
