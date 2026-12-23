/* Abre el laboratorio de datos encima de la planta y la deja en pausa mientras tanto.
   abrirLaboratorio({ caso: 'green', etapa: 'dm', libre: false, pausar: on => mundo.pausar(on), evento: (txt, clave) => … }) */
let abierto = null;
export function abrirLaboratorio({ caso, etapa, ver, libre, pausar, evento }) {
  if (abierto) return;
  const f = document.createElement('iframe'), antes = document.activeElement;
  f.title = 'Laboratorio de datos'; f.src = `laboratorio.html?${new URLSearchParams({ caso, ...(etapa ? { etapa } : {}), ...(ver ? { ver } : {}), ...(libre ? { libre: 1 } : {}) })}`;
  Object.assign(f.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0', zIndex: 'calc(var(--z-cine) + 5)', background: 'var(--concreto)' });
  const oir = (e) => {
    if (e.source !== f.contentWindow || e.origin !== location.origin || !e.data?.dmLab) return;
    if (e.data.que === 'cerrar') cerrar(); else if (e.data.que === 'guardo') window.DM_REG?.sincronizar?.(); else if (e.data.que === 'trabajo') evento?.(e.data.txt, 'lab:' + e.data.id);
  };
  const cerrar = () => { removeEventListener('message', oir); f.remove(); abierto = null; window.DM_REG?.sincronizar?.(true); pausar?.(false); antes?.focus?.({ preventScroll: true }); };
  addEventListener('message', oir); f.onload = () => f.contentWindow.focus(); pausar?.(true); document.body.append(f);
  abierto = { cerrar, marco: f }; return abierto;
}
