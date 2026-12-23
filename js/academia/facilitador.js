/* Modo facilitador, dentro de la academia. Pide la clave, esconde el portal y monta aquí mismo el tablero (js/tablero/*).
   Se abre con cualquier botón [data-abre-fac], con academia.html#facilitador o con academia.html?fac.
   El tablero trae sus propios estilos: mientras está abierto se apagan los del portal, menos tokens.css, y al salir se regresan.
   Los nodos del portal no se tocan: con body.fac, css/tablero.css esconde todo lo que no lleve la clase fac-n, también lo que el portal agregue después.
   La clave es la del caso (datos/caso.js, meta.pin_facilitador). Mientras la pestaña siga abierta no se vuelve a pedir. */

const $ = (s, r = document) => r.querySelector(s);
const ABIERTO = 'dm_facilitador_abierto';
const recordada = () => { try { return sessionStorage.getItem(ABIERTO) === '1'; } catch (e) { return false; } };
const recordar = (on) => { try { on ? sessionStorage.setItem(ABIERTO, '1') : sessionStorage.removeItem(ABIERTO); } catch (e) { /* sin almacenamiento */ } };
const pedido = () => location.hash === '#facilitador' || new URLSearchParams(location.search).has('fac');

/* Los módulos del tablero se cargan una vez y en orden. sync.js y registro.js ya pueden estar en la página. */
const PIEZAS = [
  ['js/sync.js?v=22', () => window.DM_SYNC], ['datos/caso.js', () => window.DM_CASO], ['datos/hallazgos.js', () => window.DM_HALLAZGOS], ['js/evaluacion.js?v=21', () => window.DM_EVAL],
  ['js/puntos.js?v=1', () => window.DM_PUNTOS],
  ['js/tablero/base.js?v=3'], ['js/tablero/almacen.js?v=3'], ['js/tablero/xlsx.js?v=2'], ['datos/guia_facilitador.js', null, true], ['js/tablero/tablero.js?v=7'], ['js/tablero/guia.js?v=7'],
  ['js/tablero/seguimiento.js?v=3'], ['js/tablero/descargas.js?v=3'], ['js/tablero/caso.js?v=7'], ['js/tablero/comparar.js?v=1'], ['js/tablero/carpeta.js?v=2'], ['js/tablero/certifica.js?v=2'], ['js/tablero/maqueta.js?v=1'], ['js/tablero/ejemplo.js?v=3'],
  ['datos/guia_herramientas.js?v=1', null, true], ['js/tablero/herramientas.js?v=3'],
];
function pieza([src, ya, opcional]) {
  if (ya && ya()) return Promise.resolve();
  return new Promise((ok, mal) => {
    const s = document.createElement('script'); s.src = src; s.async = false; s.onload = () => ok();
    s.onerror = () => (opcional ? ok() : mal(new Error('No cargó ' + src))); document.head.append(s);
  });
}
function hojaDeEstilos(href) {
  return new Promise((ok, mal) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.fac = ''; l.onload = () => ok(l); l.onerror = () => mal(new Error('No cargó ' + href)); document.head.append(l); });
}

const BOTON = (a, t, x = '') => `<button type="button" class="bt chico oscuro" data-a="${a}"${x}>${t}</button>`;
const RENGLON = (a, t, s) => `<button type="button" role="menuitem" data-a="${a}">${t}<small>${s}</small></button>`;
const MARCO = `
<div class="tb" id="tb">
  <header class="tb-barra">
    <span class="tb-marca"><img src="img/taller_blanco.svg" alt="" width="24" height="24">Taller DMAIC</span>
    <h1 class="oculto" id="tb-titulo">Modo facilitador</h1>
    <div class="tb-vistas" role="tablist" aria-label="Qué quieres ver">
      <button type="button" role="tab" id="tb-v-sala" aria-selected="true" aria-controls="tb-sala" data-a="vista" data-vista="sala">La sala</button>
      <button type="button" role="tab" id="tb-v-plantas" aria-selected="false" aria-controls="tb-plantas" data-a="vista" data-vista="plantas">Por planta</button>
    </div>
    <div class="tb-estado" id="tb-estado" aria-live="polite"></div>
    <div class="tb-utiles" id="tb-utiles">
      <div class="tb-grupo">${BOTON('grupo', 'Mesas', ' data-de="mesas" aria-haspopup="true" aria-expanded="false"')}
        <div class="tb-menu" role="menu" data-grupo="mesas" hidden>
          ${RENGLON('ranking', 'Ranking', 'Quién lleva más demostrado. Se puede proyectar')}
          ${RENGLON('comparar', 'Las mesas lado a lado', 'Qué revisaron, qué decidieron y cuánto tardaron. Se puede proyectar')}
          ${RENGLON('evidencias', 'Evidencias', 'Entregar tarjetas a una mesa o a todas')}
          ${RENGLON('pista', 'Pistas', 'Mandarle una pregunta a una mesa o a todas')}
          ${RENGLON('pruebas', 'Pruebas', 'Capturar la prueba inicial y la final')}
        </div></div>
      ${BOTON('carpeta-guia', 'Carpeta guía', ' data-secreto title="Cómo se llena cada formato, con el caso resuelto"')}
      <div class="tb-grupo">${BOTON('casos', 'Talleres', ' aria-haspopup="true" aria-expanded="false"')}</div>
      ${BOTON('herramientas', 'Herramientas', ' data-secreto title="Cómo explicar, usar y leer cada herramienta. No se ve al proyectar."')}
      <div class="tb-grupo">${BOTON('descargas', 'Descargas', ' aria-haspopup="true" aria-expanded="false"')}</div>
      ${BOTON('sesion', 'Sesión')}
      <button type="button" class="bt chico marco son" data-son aria-label="Sonido"></button>
      <button type="button" class="bt chico marco" data-a="proyectar" aria-pressed="false" title="Oculta las revisiones, las alertas y la respuesta para proyectar el tablero">Proyectar</button>
      <button type="button" class="bt chico marco" data-a="salir-fac">Salir</button>
    </div>
  </header>
  <main class="tb-cuerpo" id="tb-principal" tabindex="-1">
    <div class="tb-sala" id="tb-sala" role="tabpanel" aria-labelledby="tb-v-sala">
      <div class="cz" id="tb-campo">
        <div class="tb-izq">
          <section class="tb-reloj" id="tb-reloj" aria-label="Cronómetro y etapas"></section>
          <section class="gv" id="tb-guia" aria-label="Guía en vivo"></section>
        </div>
        <section class="tb-lado" id="tb-lado" aria-label="Por corroborar"></section>
        <section class="tb-matriz" id="tb-matriz" aria-label="Las mesas y sus sellos. Muévete con las flechas y abre con Entrar"></section>
        <ul class="tb-leyenda" id="tb-leyenda" aria-label="Qué significa cada losa"></ul>
      </div>
      <aside class="gc" id="tb-guias" aria-label="Guía corta de herramienta" hidden></aside>
    </div>
    <div class="sg" id="tb-plantas" role="tabpanel" aria-labelledby="tb-v-plantas" hidden></div>
  </main>
</div>
<div class="velo" id="tb-velo"></div>
<div class="exp-vista" id="tb-exp" aria-label="Expediente"></div>
<div class="avisos" id="tb-avisos" role="status" aria-live="polite"></div>`;

export function crearFacilitador({ pausar, alSalir }) {
  const dlg = $('#ac-clave');
  let nodos = null, css = null, dentro = false, montando = null, antes = null;

  async function montar() {
    css = await hojaDeEstilos('css/tablero.css?v=7'); css.disabled = true;
    await hojaDeEstilos('css/herramientas.css?v=2');
    for (const p of PIEZAS) await pieza(p);
    const caja = document.createElement('div'); caja.innerHTML = MARCO; nodos = [...caja.children];
    nodos.forEach((n) => { n.classList.add('fac-n'); if (n.id === 'tb') n.hidden = true; });
    document.body.append(...nodos);
    window.DM_TAB.accion('salir-fac', salir);
  }
  /* Los estilos del portal se leen al entrar, no antes: el portal arma parte de su pantalla al vuelo. */
  const esDelPortal = (l) => /^(LINK|STYLE)$/.test(l.nodeName) && (l.nodeName === 'STYLE' || l.rel === 'stylesheet') && !('fac' in l.dataset) && !/\/tokens\.css/.test(l.href || '');
  const vigia = new MutationObserver((L) => { if (dentro) L.forEach((m) => m.addedNodes.forEach((n) => { if (esDelPortal(n)) { n.disabled = true; antes.estilos.push(n); } })); });
  async function entrar() {
    if (dentro) return;
    montando ??= montar(); const nuevo = !nodos;
    try { await montando; } catch (e) { montando = null; console.error(e); throw e; }
    if (dentro) return;
    dentro = true; pausar?.(true);
    antes = { clase: document.body.className, titulo: document.title, y: scrollY, estilos: [...document.querySelectorAll('link, style')].filter((l) => esDelPortal(l) && !l.disabled) };
    vigia.observe(document.head, { childList: true });
    css.disabled = false; antes.estilos.forEach((h) => { h.disabled = true; });
    document.querySelectorAll('dialog[open]').forEach((d) => { if (d !== dlg) d.close(); });
    document.body.className = 'fac'; document.body.append(...nodos); $('#tb').hidden = false; scrollTo(0, 0); window.DM_SON?.pinta(); window.DM_SON?.toca('crece');
    if (location.hash !== '#facilitador' && !/^#s=/.test(location.hash)) history.replaceState(null, '', '#facilitador');
    if (nuevo) window.DM_TAB.iniciar(); else window.DM_TAB.pintar();
    if (!location.hash) history.replaceState(null, '', location.pathname + '#facilitador');
    $('#tb-principal').focus({ preventScroll: true });
  }
  /* Si esta laptop es de una mesa conectada, su registro se reconecta al volver a cargar el portal. */
  function salir() {
    const D = window.DM_TAB;
    D.cerrarHoja(true); D.cerrarMenu(); D.desc.cerrar(); D.cert.cerrar(); D.guia.cancelar(); D.T.proyecta = false;
    let deMesa = false; try { deMesa = JSON.parse(sessionStorage.getItem('dm_sesion_v1') || 'null')?.rol === 'equipo'; } catch (e) { /* nada */ }
    history.replaceState(null, '', location.pathname); recordar(false);
    if (deMesa) { location.reload(); return; }
    dentro = false; vigia.disconnect(); $('#tb').hidden = true; nodos.forEach((n) => n.remove()); /* fuera de la página: con los estilos del portal no se esconderían solos */
    antes.estilos.forEach((h) => { h.disabled = false; }); css.disabled = true;
    document.body.className = antes.clase; document.title = antes.titulo; scrollTo(0, antes.y);
    alSalir?.(); [...document.querySelectorAll('[data-abre-fac]')].find((b) => b.getClientRects().length)?.focus({ preventScroll: true });
  }

  /* ── La clave ── */
  const error = (t) => { const e = $('#ac-clave-error'); e.textContent = t || ''; e.hidden = !t; };
  async function pedir() {
    if (dentro) return;
    if (recordada()) { try { await entrar(); } catch (e) { error('No se pudo abrir el modo facilitador. Revisa que el servidor siga encendido y vuelve a intentar.'); dlg.showModal(); } return; }
    error(''); $('#ac-pin').value = ''; dlg.showModal(); $('#ac-pin').focus();
    if (!window.DM_CASO) pieza(['datos/caso.js']).catch(() => {});
  }
  $('#ac-clave-f').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const b = $('#ac-clave-ok'), pin = $('#ac-pin');
    try { if (!window.DM_CASO) await pieza(['datos/caso.js']); } catch (e) { error('No se pudo leer el caso. Revisa que el servidor siga encendido.'); return; }
    if (pin.value.trim() !== String(window.DM_CASO.meta.pin_facilitador)) { error('Esa clave no es. Vuelve a escribirla.'); window.DM_SON?.toca('mal', { vol: .6 }); pin.select(); return; }
    recordar(true); error(''); b.disabled = true; b.textContent = 'Abriendo';
    try { await entrar(); dlg.close(); } catch (e) { error('No se pudo abrir el modo facilitador. Revisa que el servidor siga encendido y vuelve a intentar.'); }
    b.disabled = false; b.textContent = 'Entrar';
  });
  $('#ac-clave-no').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { if (!dentro && pedido()) history.replaceState(null, '', location.pathname); });
  addEventListener('hashchange', () => { if (pedido() && !dentro) pedir(); });

  return { pedir, entrar, salir, get dentro() { return dentro; }, pedido };
}
