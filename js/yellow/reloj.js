/* Reloj de planta del caso Yellow.
   El turno avanza aunque nadie mire. Todo lo que pasa en la línea espera en minutos de planta, no en segundos reales,
   así que pausar o acelerar el reloj pausa o acelera la planta entera.
   min: minutos de planta desde las 0:00 del día 0 (solo crece). escala: segundos de planta por segundo real. */
export const TURNOS = [6, 14, 22];
export function turnoDe(hora) { return hora >= 6 && hora < 14 ? 1 : hora >= 14 && hora < 22 ? 2 : 3; }
export function textoHora(min) { const m = Math.floor(((min % 1440) + 1440) % 1440), h = Math.floor(m / 60); return `${h}:${String(m % 60).padStart(2, '0')}`; }
export const TURNO_TXT = { 1: '1.er turno', 2: '2.º turno', 3: '3.er turno' };

export function crearReloj(mundo, { min = 11 * 60, escala = 30 } = {}) {
  const esperas = [], oyentes = { minuto: new Set(), turno: new Set(), cambio: new Set() }, citas = [];
  const r = {
    min, escala, pausa: false,
    get hora() { return (r.min % 1440) / 60; },
    get dia() { return Math.floor(r.min / 1440); },
    get turno() { return turnoDe(r.hora); },
    get texto() { return textoHora(r.min); },
    get vel() { return r.pausa ? 0 : r.escala; },
    /* segundos reales que duran m minutos de planta con la escala de ahora */
    real(m) { return r.vel > 0 ? m * 60 / r.vel : Infinity; },
    /* promesa que se cumple cuando pasan m minutos de planta */
    esperar(m) { return new Promise(ok => esperas.push({ t: r.min + Math.max(0, m), ok })); },
    alMinuto(fn) { oyentes.minuto.add(fn); return () => oyentes.minuto.delete(fn); },
    alTurno(fn) { oyentes.turno.add(fn); return () => oyentes.turno.delete(fn); },
    alCambio(fn) { oyentes.cambio.add(fn); return () => oyentes.cambio.delete(fn); },
    /* fn se llama cada día a esa hora (decimal). Devuelve la baja. */
    cadaDia(hora, fn) { const c = { hora, fn, sig: proxima(hora) }; citas.push(c); return () => citas.splice(citas.indexOf(c), 1); },
    pausar(on = !r.pausa) { r.pausa = !!on; avisar('cambio'); },
    acelerar(k) { r.escala = Math.max(5, Math.min(960, k)); avisar('cambio'); },
    /* salta el reloj hacia adelante hasta la hora dada (decimal) sin correr la planta de por medio */
    saltarA(hora) { let d = hora * 60 - (r.min % 1440); if (d <= 0) d += 1440; r.min += d; for (const c of citas) c.sig = proxima(c.hora); revisar(true); avisar('cambio'); }
  };
  function proxima(hora) { const hoy = Math.floor(r.min / 1440) * 1440 + hora * 60; return hoy > r.min ? hoy : hoy + 1440; }
  function avisar(k, ...a) { for (const fn of oyentes[k]) { try { fn(...a); } catch (e) { console.error(e); } } }
  let ultMin = Math.floor(r.min), ultTurno = r.turno;
  function revisar(salto = false) {
    for (let i = esperas.length - 1; i >= 0; i--) if (esperas[i].t <= r.min) { const e = esperas[i]; esperas.splice(i, 1); e.ok(); }
    if (!salto) for (const c of citas) if (c.sig <= r.min) { c.sig += 1440; try { c.fn(); } catch (e) { console.error(e); } }
    const m = Math.floor(r.min); if (m !== ultMin) { ultMin = m; avisar('minuto', m); }
    const t = r.turno; if (t !== ultTurno) { ultTurno = t; avisar('turno', t, salto); }
  }
  mundo.alCuadro(dt => { if (r.pausa) return; r.min += Math.min(dt, .25) * r.escala / 60; revisar(); });
  return r;
}
