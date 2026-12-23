/* Los sonidos de la interfaz: cortinas, portada, modo facilitador y sellos. Un solo audio y un solo silencio para toda la página.
   Lo carga js/kit/umbral.js en el portal y en las tres plantas. El silencio se guarda en este navegador (dm_silencio) y también vale
   para la planta y la ceremonia. ?mudo calla la página sin guardar nada.
     DM_SON.toca('sello', { vol: .8 })     DM_SON.silenciar(true)     <button data-son></button>  se pinta solo
   El navegador no deja sonar antes del primer clic o tecla: lo que llegue antes se omite, no se acumula. */
import { crearSonido } from './sonido.js';

const CLAVE = 'dm_silencio', q = new URLSearchParams(location.search);
let S = null;
export const silencio = () => { if (q.has('mudo')) return true; try { return localStorage.getItem(CLAVE) === '1'; } catch (e) { return false; } };
export function silenciar(on) {
  try { if (on) localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ }
  if (S) S.silencio = on; pinta(); dispatchEvent(new CustomEvent('dm-silencio', { detail: !!on }));
}

/* Deja el audio listo mientras la cortina está abajo: así la subida suena a tiempo aunque la planta siga cargando. */
export function prepara() { if (silencio()) return; S ??= crearSonido({ ambiente: false, auto: false, volumen: .85 }); S.activar(); }

/* intenta: true prueba aunque en esta página no haya habido un clic (al cruzar de una página a otra el navegador suele permitirlo). */
export async function toca(nombre, o = {}) {
  if (silencio() || document.hidden) return 0;
  const { intenta, ...op } = o;
  if (!S) {
    if (!intenta && navigator.userActivation && !navigator.userActivation.hasBeenActive) return 0;
    prepara();
  }
  if (!S.activar()) return 0;
  if (S.ctx.state !== 'running') { await Promise.race([S.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, intenta ? 700 : 300))]); if (S.ctx.state !== 'running') return 0; }
  return S.tocar(nombre, op);
}

/* ── El botón de sonido ── */
const ICONO = (on) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10v4h3.500l5 4V6l-5 4z"/><path d="' + (on ? 'M16 9.500a4 4 0 010 5M18.500 7a7.500 7.500 0 010 10' : 'M16.500 9.500l5 5M21.500 9.500l-5 5') + '"/></svg>';
export function pinta() {
  const on = !silencio();
  document.querySelectorAll('[data-son]').forEach((b) => { b.innerHTML = ICONO(on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', 'Sonido'); b.title = on ? 'Quitar el sonido' : 'Poner el sonido'; });
}

/* ── Clics del portal y del modo facilitador ── */
const PROPIO = /^(sellar|devolver|certificar|cert-devolver|proyectar)$/;   /* suenan por su cuenta, según lo que pase */
if (document.querySelector('script[data-portal]')) document.addEventListener('click', (e) => {
  const b = e.target.closest?.('button, a[href], summary, [role="tab"], [role="menuitem"]'); if (!b || b.disabled || !e.isTrusted) return;
  if ('son' in b.dataset) { const on = silencio(); silenciar(!on); if (on) toca('bien', { vol: .7 }); return; }
  if (PROPIO.test(b.dataset.a || '') || b.closest('.ce')) return;
  toca(b.matches('.ac-asoma') ? 'crece' : b.matches('.ac-herr') ? 'gancho' : 'clic', { vol: b.matches('.ac-asoma') ? .8 : .55 });
}, true);

/* ── Lo que oye la mesa: su petición salió, su sello llegó o regresó con una nota ── */
function oirRegistro() {
  const R = window.DM_REG; if (!R?.alCambiar) return; let ult = Date.now();
  R.alCambiar(({ motivo, registro }) => {
    if (window.DM_ACADEMIA?.fac?.dentro || !registro) return;
    const l = Object.values(registro.sellos || {});
    if (motivo === 'respuesta') { const r = l.map((s) => s.resp).filter(Boolean).sort((a, b) => b.t - a.t)[0]; if (r) toca(r.accion === 'sellar' ? 'sello' : 'devuelve'); }
    else if (motivo === 'sello') { const t = Math.max(0, ...l.filter((s) => s.estado === 'pidio').map((s) => s.pedido || 0)); if (t > ult) { ult = t; toca('pide', { vol: .8 }); } }
  });
}
if (document.readyState === 'complete') oirRegistro(); else addEventListener('load', oirRegistro, { once: true });

window.DM_SON = { toca, silenciar, pinta, get silencio() { return silencio(); } };
pinta(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pinta, { once: true });
