/* Kit 3D de la academia. Voz del sistema (speechSynthesis), sin servicios externos.
   Reparte una voz distinta a cada personaje (prefiere español de México y las voces «Natural» de Edge),
   varía tono y ritmo, hace fila de líneas y, si no hay voces o está apagada, espera el tiempo que tomaría leer el texto
   para que los subtítulos sigan su ritmo.

     const voz = crearVoz({ personajes: { ana: { genero: 'f' }, luis: { genero: 'm', tono: .9 } } });
     await voz.decir('ana', '¿Qué cambió desde la última pieza buena?');
     voz.cancelar();
   No depende de ningún otro módulo del kit ni del DOM de la página. */

const FEM = /(dalia|renata|larissa|marina|nuria|candela|beatriz|carlota|paloma|sabina|helena|laura|elvira|paulina|monica|mónica|lucia|lucía|camila|elena|ximena|abril|irene|triana|vera|estrella|teresa|yolanda|salome|salomé|catalina|sofia|sofía|valentina|andrea|belkys|karla|margarita|maria|maría|tania|female|mujer|google español)/i;
const MAS = /(jorge|cecilio|gerardo|liberto|luciano|pelayo|yago|raul|raúl|pablo|alvaro|álvaro|alonso|tomas|tomás|diego|juan|carlos|arnau|dario|darío|elias|elías|saul|saúl|teo|emilio|gonzalo|lorenzo|mateo|federico|rodrigo|sebastian|sebastián|manuel|alex|javier|luis|nil|enrique|david|male|hombre)/i;

/* Qué tan buena es una voz para la academia: natural y mexicana primero */
export function calidadDeVoz(v) {
  let s = 0; const n = v.name || '';
  if (/natural/i.test(n)) s += 6; else if (/online|neural|premium|enhanced|mejorad/i.test(n)) s += 3;
  if (/es[-_]MX/i.test(v.lang)) s += 4; else if (/es[-_](US|419)/i.test(v.lang)) s += 2.5; else if (/es[-_](CO|AR|CL|PE|VE|GT|CR|EC|BO|UY|PY|HN|SV|NI|PA|DO|PR|CU)/i.test(v.lang)) s += 1.5;
  if (/google/i.test(n)) s += 1;
  if (/desktop/i.test(n)) s -= 1;
  return s;
}
/* Milisegundos que toma decir un texto (para subtítulos y para el seguro de fin de línea) */
export const estimarMs = (texto, ritmo = 1) => Math.max(1400, String(texto).trim().split(/\s+/).length * 380 + 500) / Math.max(.5, ritmo);
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };
/* Parte un texto largo en oraciones: Chrome corta las locuciones largas a los 15 s */
function partir(texto, max = 190) {
  const frases = String(texto).replace(/[“”«»]/g, '').match(/[^.!?;…]+[.!?;…]*\s*/g) || [String(texto)], sal = []; let act = '';
  for (const f of frases) { if (act && (act + f).length > max) { sal.push(act.trim()); act = f; } else act += f; }
  if (act.trim()) sal.push(act.trim());
  return sal;
}

/* opciones: personajes { id: { genero: 'f' | 'm', tono: .8 a 1.25, ritmo: .9 a 1.1, voz: 'parte del nombre de una voz' } },
   activa true, volumen 1, idioma 'es', alHablar(quien | null) */
export function crearVoz(o = {}) {
  const sint = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const V = { soportada: !!sint, activa: o.activa !== false, volumen: o.volumen ?? 1, alHablar: o.alHablar || null, hablando: null, personajes: {} };
  const idioma = new RegExp('^' + (o.idioma || 'es'), 'i');
  let voces = [], asignadas = null, turno = 0, cola = Promise.resolve(), actual = null;
  // las voces «en línea» de Edge necesitan red: sin internet se usan solo las instaladas en el equipo
  let soloLocales = o.soloLocales ?? (typeof navigator !== 'undefined' && navigator.onLine === false);
  const oyentes = new Set();

  function cargar() { try { voces = sint ? sint.getVoices().filter(v => idioma.test(v.lang) && (!soloLocales || v.localService !== false)).sort((a, b) => calidadDeVoz(b) - calidadDeVoz(a)) : []; } catch (e) { voces = []; } asignadas = null; for (const f of oyentes) f(V); }
  cargar();
  if (sint && sint.addEventListener) sint.addEventListener('voiceschanged', cargar);
  /* Promesa que se cumple cuando el navegador ya entregó su lista de voces (o tras 1.5 s si no hay) */
  V.lista = new Promise(ok => { if (!sint) return ok(V); if (voces.length) return ok(V); let hecho = false; const fin = () => { if (!hecho) { hecho = true; ok(V); } }; if (sint.addEventListener) sint.addEventListener('voiceschanged', fin, { once: true }); setTimeout(fin, 1500); });

  /* Da de alta o cambia un personaje */
  V.registrar = (id, d = {}) => { V.personajes[id] = { genero: d.genero || null, tono: d.tono ?? null, ritmo: d.ritmo ?? null, voz: d.voz || null }; asignadas = null; return V; };
  for (const id in (o.personajes || {})) V.registrar(id, o.personajes[id]);

  function repartir() {
    const r = {}; if (!voces.length) return r;
    const mejores = l => { if (!l.length) return voces; const top = calidadDeVoz(l[0]); const m = l.filter(v => calidadDeVoz(v) >= top - 2); return m.length ? m : l; };
    const fem = mejores(voces.filter(v => FEM.test(v.name))), mas = mejores(voces.filter(v => MAS.test(v.name) && !FEM.test(v.name)));
    let fi = 0, mi = 0, xi = 0;
    for (const id in V.personajes) {
      const p = V.personajes[id];
      const porNombre = p.voz ? voces.find(v => v.name.toLowerCase().includes(String(p.voz).toLowerCase())) : null;
      r[id] = porNombre || (p.genero === 'f' ? fem[fi++ % fem.length] : p.genero === 'm' ? mas[mi++ % mas.length] : voces[xi++ % voces.length]);
    }
    return r;
  }
  const vozDe = id => { if (!asignadas) asignadas = repartir(); if (!(id in asignadas) && voces.length) { if (!(id in V.personajes)) V.registrar(id, {}); asignadas = repartir(); } return asignadas[id] || null; };
  /* Tono y ritmo de un personaje: los suyos o unos estables sacados de su id, para que dos personajes con la misma voz no suenen igual */
  function matiz(id, v) {
    const p = V.personajes[id] || {}, natural = v && /natural/i.test(v.name);
    const tono = p.tono ?? (p.genero === 'm' ? .82 + hash(id + 't') * .3 : .95 + hash(id + 't') * .3), ritmo = p.ritmo ?? (.94 + hash(id + 'r') * .14);
    // las voces naturales ya suenan distintas entre sí: se les mueve poco para que no se oigan raras
    return { pitch: 1 + (tono - 1) * (natural ? .35 : 1), rate: 1 + (ritmo - 1) * (natural ? .6 : 1) };
  }

  Object.defineProperty(V, 'disponible', { get: () => !!sint && voces.length > 0 });
  /* true: usa solo las voces instaladas en el equipo (se activa sola si no hay red o si una voz en línea falla) */
  Object.defineProperty(V, 'soloLocales', { get: () => soloLocales, set: v => { v = !!v; if (v !== soloLocales) { soloLocales = v; cargar(); } } });
  /* Voces en el idioma, de mejor a peor: [{ nombre, idioma, calidad }] */
  V.voces = () => voces.map(v => ({ nombre: v.name, idioma: v.lang, calidad: calidadDeVoz(v) }));
  /* Nombre de la voz que le tocó a un personaje (o null) */
  V.vozDe = id => { const v = vozDe(id); return v ? v.name : null; };
  /* Una frase para mostrar al usuario qué voces hay */
  V.describir = () => { if (!V.disponible) return 'Sin voz del sistema: solo subtítulos'; return /natural/i.test(voces[0].name) ? `Voces naturales del sistema (${voces[0].lang})` : 'Voz básica del sistema. En Microsoft Edge se oyen mejor'; };
  V.estimar = (texto, quien = null) => estimarMs(texto, quien ? matiz(quien, vozDe(quien)).rate : 1);
  V.alCambiar = f => { oyentes.add(f); return () => oyentes.delete(f); };

  function unaLocucion(quien, texto, opt, ficha) {
    return new Promise(ok => {
      let hecho = false, guard = 0; const t0 = performance.now();
      const fin = dicho => { if (hecho) return; hecho = true; clearTimeout(guard); ficha.fin = null; ok(dicho); };
      ficha.fin = () => fin(false);
      // cierra la línea cuando ya pasó, al menos, «minimo» ms desde que empezó (para que el subtítulo alcance a leerse)
      const cerrar = (dicho, minimo) => { clearTimeout(guard); const falta = minimo - (performance.now() - t0); if (falta > 30) guard = setTimeout(() => fin(dicho), falta); else fin(dicho); };
      if (!V.activa || !V.disponible || opt.muda) return cerrar(false, estimarMs(texto, opt.ritmo || 1));
      const intentar = reintento => {
        try {
          const u = new SpeechSynthesisUtterance(texto), v = vozDe(quien), m = matiz(quien, v);
          if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-MX';
          u.pitch = opt.tono ?? m.pitch; u.rate = opt.ritmo ?? m.rate; u.volume = Math.min(1, Math.max(0, (opt.volumen ?? 1) * V.volumen));
          const lectura = estimarMs(texto, u.rate);
          clearTimeout(guard); guard = setTimeout(() => fin(true), lectura * 2.2 + 2000);
          u.onend = () => cerrar(true, lectura * .55);
          u.onerror = e => {
            if (hecho) return;
            // una voz en línea sin red: pasa a las voces instaladas y lo intenta una vez más
            if (!reintento && v && v.localService === false && /network|synthesis|voice-unavailable/.test(e.error || '')) { soloLocales = true; cargar(); if (V.disponible && V.activa) return intentar(true); }
            cerrar(false, lectura);
          };
          if (opt.alLimite) u.onboundary = e => opt.alLimite(e.charIndex, e);
          ficha.u = u; sint.speak(u);
        } catch (e) { cerrar(false, estimarMs(texto, opt.ritmo || 1)); }
      };
      intentar(false);
    });
  }
  /* Dice una línea. Devuelve una promesa que se cumple al terminar: { dicho, cancelada, ms }.
     Las líneas hacen fila; con { ya: true } corta lo que suena y habla de inmediato.
     opciones: { tono, ritmo, volumen, muda: true (solo espera el tiempo de lectura), alInicio, alLimite } */
  V.decir = (quien, texto, opt = {}) => {
    if (opt.ya) V.cancelar();
    const mio = turno, t0 = performance.now();
    const tarea = cola.then(async () => {
      if (mio !== turno) return { dicho: false, cancelada: true, ms: 0 };
      const ficha = { fin: null, u: null }; actual = ficha; V.hablando = quien;
      if (opt.alInicio) opt.alInicio(); if (V.alHablar) V.alHablar(quien);
      let dicho = true;
      for (const parte of partir(texto)) { if (mio !== turno) { dicho = false; break; } dicho = (await unaLocucion(quien, parte, opt, ficha)) && dicho; }
      if (actual === ficha) { actual = null; V.hablando = null; if (V.alHablar) V.alHablar(null); }
      return { dicho: dicho && mio === turno, cancelada: mio !== turno, ms: performance.now() - t0 };
    });
    cola = tarea.catch(() => {});
    return tarea;
  };
  /* Calla y vacía la fila. Las promesas pendientes se cumplen con cancelada: true */
  V.cancelar = () => { turno++; try { if (sint) sint.cancel(); } catch (e) { /* sin voz */ } const a = actual; actual = null; if (a && a.fin) a.fin(); if (V.hablando) { V.hablando = null; if (V.alHablar) V.alHablar(null); } };

  // Chrome deja la voz colgada si la pestaña se oculta a media frase
  const alVer = () => { if (document.visibilityState === 'hidden' && actual) V.cancelar(); };
  const sinRed = () => { V.soloLocales = true; }, conRed = () => { if (o.soloLocales == null) V.soloLocales = false; };
  if (typeof window !== 'undefined') { window.addEventListener('offline', sinRed); window.addEventListener('online', conRed); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', alVer);
  const alSalir = () => { try { if (sint) sint.cancel(); } catch (e) { /* sin voz */ } };
  if (typeof window !== 'undefined') addEventListener('pagehide', alSalir);
  V.destruir = () => { V.cancelar(); if (sint && sint.removeEventListener) sint.removeEventListener('voiceschanged', cargar); document.removeEventListener('visibilitychange', alVer); removeEventListener('pagehide', alSalir); removeEventListener('offline', sinRed); removeEventListener('online', conRed); };
  return V;
}
