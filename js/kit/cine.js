/* Kit 3D de la academia. Cine: motor de secuencias.
   Una secuencia es una lista de pasos. Cada paso es un objeto; todas sus claves corren a la vez y el paso
   termina cuando termina la más larga. No toca el DOM: avisa por los manejadores que recibe.

     const cine = crearCine(mundo, { actores: { ana, luis }, voz, sonido,
       alLinea(l) {},      // l = { quien, nombre, texto, actor, ancla } o null cuando termina la línea
       alRotulo(r) {},     // r = { titulo, sub } o null
       alDecision(d) {},   // debe devolver una promesa con el id de la opción elegida
       alInicio(sec) {}, alFin(resultado) {} });
     const r = await cine.reproducir(pasos);     // r = { terminada, saltada, abortada, decisiones: { id: opcion } }

   Claves de un paso:
     camara    { de, a, dur, curva, alza, via, corte, fundido }   de y a son { p, t, fov } o el nombre de una vista
     linea     { quien, texto, gesto, mirar, dur } o ['quien', 'texto']
     rotulo    { titulo, sub, dur } o 'texto'
     gesto     { quien, gesto, hacia, dur, espera } (o una lista)
     anim      { quien, anim } (o una lista)        mirar { quien, a } (o una lista)
     caminar   { quien, ruta, vel, mirar, espera }  (o una lista)
     sonido    'nombre' o { nombre, ...opciones }
     accion    fn(ctx)   puede devolver una promesa
     espera    segundos
     fundido   { a: 0..1, dur }      barras  true | false
     decision  { id, pregunta, opciones: [{ id, texto, nota, pasos }] }
     si        fn(ctx) → bool, con pasos: [...] y sino: [...]
     fondo     true: el paso corre sin detener a los siguientes
   Se puede saltar: cine.saltar() adelanta hasta la siguiente decisión o hasta el final. */

const esperaMs = ms => new Promise(r => setTimeout(r, ms));
/* Segundos que toma leer un texto en voz alta (para subtítulos sin voz) */
export const estimar = texto => Math.max(1.4, String(texto).trim().split(/\s+/).length * .38 + .5);
const lista = x => x == null ? [] : Array.isArray(x) ? x : [x];

export function crearCine(mundo, o = {}) {
  const cine = { actores: { ...(o.actores || {}) }, nombres: { ...(o.nombres || {}) }, voz: o.voz || null, sonido: o.sonido || null,
    alLinea: o.alLinea || null, alRotulo: o.alRotulo || null, alDecision: o.alDecision || null, alInicio: o.alInicio || null, alFin: o.alFin || null, alPaso: o.alPaso || null,
    activa: false, saltando: false, decidiendo: false, pausaEntreLineas: .22 };
  const post = mundo.post ? mundo.post.u : null;
  let sec = null;                                    // secuencia en curso
  const metas = { barras: 0, negro: 0, gris: 0 }, vel = { barras: 2.2, negro: 2.5, gris: 3 };

  // mezcla de franjas, fundido y gris en tiempo real (sigue aunque mundo.velocidad sea 0)
  const quitaCuadro = mundo.alCuadro((dt, t, dtR) => {
    if (!post) return;
    for (const k in metas) { const u = post[k], d = metas[k] - u.value; if (Math.abs(d) > 1e-4) u.value += Math.sign(d) * Math.min(Math.abs(d), vel[k] * dtR); }
    if (sec) for (const e of [...sec.esperas]) { e.t -= dtR; if (e.t <= 0) { sec.esperas.delete(e); e.ok(); } }
  }, 5);

  /* Espera en segundos reales. Si la secuencia se está saltando, no espera. */
  const esperar = seg => new Promise(ok => { if (!sec || sec.fuera || cine.saltando || seg <= 0) return ok(); sec.esperas.add({ t: seg, ok }); });
  const soltarEsperas = () => { if (!sec) return; for (const e of [...sec.esperas]) { sec.esperas.delete(e); e.ok(); } };
  /* Espera una promesa ajena (voz, vuelo, caminata, acción) pero la suelta si se salta o se corta la secuencia */
  const cortable = (promesa, alCortar = null) => new Promise(ok => {
    const s = sec, c = () => { if (alCortar) alCortar(); ok(false); }; s.cortes.add(c);
    Promise.resolve(promesa).then(v => { s.cortes.delete(c); ok(v); }, e => { s.cortes.delete(c); console.error('cine:', e); ok(false); });
  });
  const actor = q => q == null ? null : typeof q === 'object' ? q : cine.actores[q] || null;
  const vista = v => typeof v === 'string' ? (mundo.cam && mundo.cam.vistas[v]) || null : v || null;
  const ctx = () => ({ mundo, cine, actores: cine.actores, voz: cine.voz, sonido: cine.sonido, decisiones: sec ? sec.decisiones : {}, esperar, get saltando() { return cine.saltando; } });

  async function hacerCamara(c) {
    const cam = mundo.cam; if (!cam) return;
    const de = vista(c.de), a = vista(c.a) || (c.p || c.t ? c : null);
    if (cine.saltando) { if (a) cam.poner(a); else if (de) cam.poner(de); return; }
    if (c.fundido) { await fundir(1, c.fundido); if (de) cam.poner(de); else if (a && c.corte) cam.poner(a); fundir(0, c.fundido); }
    else if (de) cam.poner(de);
    if (!a) return;
    if (c.corte && !de) { cam.poner(a); return; }
    if (c.corte) return;
    await cortable(cam.volar({ p: a.p, t: a.t, fov: a.fov || undefined, dur: c.dur ?? 2.4, curva: c.curva || 'io', alza: c.alza ?? (de ? 0 : null), via: c.via || null }), () => cam.poner(a));
  }
  function fundir(a, dur = .5) { if (cine.saltando) { metas.negro = a; if (post) post.negro.value = a; return Promise.resolve(); } vel.negro = 1 / Math.max(.01, dur); metas.negro = a; return esperar(dur); }

  async function hacerLinea(l) {
    if (Array.isArray(l)) l = { quien: l[0], texto: l[1] };
    if (cine.saltando) return;
    const a = actor(l.quien), nombre = l.nombre || (a && a.nombre) || cine.nombres[l.quien] || (typeof l.quien === 'string' ? l.quien : '');
    if (a) { if (l.mirar !== undefined) a.mirar(l.mirar && cine.actores[l.mirar] ? cine.actores[l.mirar] : l.mirar); if (l.verA !== undefined) a.verA(cine.actores[l.verA] || l.verA); a.hablar(true, { manos: l.manos !== false }); if (l.gesto) a.gesto(l.gesto, { hacia: l.hacia ? (cine.actores[l.hacia] || l.hacia) : null }); }
    if (cine.alLinea) cine.alLinea({ quien: l.quien, nombre, texto: l.texto, actor: a, ancla: a ? a.ancla : null });
    const dur = l.dur ?? estimar(l.texto);
    if (cine.voz && l.voz !== false) await cortable(cine.voz.decir(l.quien, l.texto, l.vozOpc || {})); else await esperar(dur);
    if (a) a.hablar(false);
    if (!cine.saltando) await esperar(l.pausa ?? cine.pausaEntreLineas);
    if (cine.alLinea) cine.alLinea(null);
  }
  async function hacerRotulo(r) {
    if (typeof r === 'string') r = { titulo: r };
    if (cine.saltando) return;
    if (cine.alRotulo) cine.alRotulo({ titulo: r.titulo || '', sub: r.sub || '', estilo: r.estilo || null });
    await esperar(r.dur ?? 2.6);
    if (cine.alRotulo && !r.queda) cine.alRotulo(null);
  }
  async function hacerGesto(g) { const a = actor(g.quien); if (!a || cine.saltando) return; const p = a.gesto(g.gesto, { dur: g.dur || null, fuerza: g.fuerza ?? 1, hacia: g.hacia ? (cine.actores[g.hacia] || g.hacia) : null, mantener: !!g.mantener }); if (g.espera) await Promise.race([p, esperar((g.dur || 2) + .1)]); }
  async function hacerCaminar(c) {
    const a = actor(c.quien); if (!a) return;
    const ruta = Array.isArray(c.ruta[0]) ? c.ruta : [c.ruta], fin = ruta[ruta.length - 1];
    if (cine.saltando) { a.detener(); a.poner(fin[0], fin[fin.length - 1], typeof c.mirar === 'number' ? c.mirar : null); if (c.mirar != null && typeof c.mirar !== 'number') a.mirar(cine.actores[c.mirar] || c.mirar); return; }
    const p = a.caminar(ruta, { vel: c.vel || a.vel, mirar: c.mirar != null ? (cine.actores[c.mirar] || c.mirar) : null, alFinal: c.alFinal || null });
    if (c.espera !== false) await cortable(p, () => { a.detener(); a.poner(fin[0], fin[fin.length - 1]); });
  }
  async function hacerDecision(d) {
    cine.saltando = false; cine.decidiendo = true; metas.gris = d.gris ?? .35;
    if (cine.alLinea) cine.alLinea(null);
    let elegida = null;
    if (cine.alDecision) elegida = await Promise.race([Promise.resolve(cine.alDecision(d, ctx())), new Promise(ok => { sec.alAbortar = ok; })]);
    sec.alAbortar = null; cine.decidiendo = false; metas.gris = 0;
    if (sec.fuera) return;
    const op = d.opciones.find(x => x.id === elegida || x === elegida) || d.opciones[typeof elegida === 'number' ? elegida : 0];
    sec.decisiones[d.id || 'decision'] = op ? op.id : null;
    if (op && op.pasos) await correr(op.pasos);
  }

  async function paso(p) {
    if (cine.alPaso) cine.alPaso(p);
    if (p.si) { const ok = !!p.si(ctx()); const rama = ok ? p.pasos : p.sino; if (rama) await correr(rama); return; }
    const tareas = [];
    if (p.barras !== undefined) metas.barras = p.barras ? 1 : 0;
    if (p.fundido && !p.camara) tareas.push(fundir(p.fundido.a ?? 1, p.fundido.dur ?? .5));
    if (p.sonido && cine.sonido && !cine.saltando) { const s = typeof p.sonido === 'string' ? { nombre: p.sonido } : p.sonido; cine.sonido.tocar(s.nombre, s); }
    for (const a of lista(p.anim)) { const x = actor(a.quien); if (x) x.anim(a.anim, a); }
    for (const m of lista(p.mirar)) { const x = actor(m.quien); if (x) { if (m.cabeza) x.verA(cine.actores[m.a] || m.a); else x.mirar(cine.actores[m.a] || m.a); } }
    if (p.accion) { const r = p.accion(ctx()); if (r && r.then && !cine.saltando) tareas.push(cortable(r)); }
    if (p.camara) tareas.push(hacerCamara(p.camara));
    for (const g of lista(p.gesto)) tareas.push(hacerGesto(g));
    for (const c of lista(p.caminar)) tareas.push(hacerCaminar(c));
    if (p.rotulo) tareas.push(hacerRotulo(p.rotulo));
    if (p.linea) tareas.push(hacerLinea(p.linea));
    if (p.espera) tareas.push(esperar(p.espera));
    if (p.dur) tareas.push(esperar(p.dur));
    if (p.fondo) { Promise.all(tareas).catch(e => console.error(e)); return; }
    await Promise.all(tareas);
    if (p.decision && !sec.fuera) await hacerDecision(p.decision);
  }
  async function correr(pasos) { for (const p of pasos) { if (!sec || sec.fuera) return; await paso(p); } }

  /* Reproduce una secuencia. opciones: { id, barras: true, bloquear: true, alTerminar }. Devuelve una promesa con el resultado. */
  let enCurso = null;
  cine.reproducir = (pasos, opt = {}) => { const ant = enCurso; if (sec) cine.detener(); return (enCurso = (async () => { if (ant) await ant.catch(() => {}); return reproducir(pasos, opt); })()); };
  async function reproducir(pasos, { id = '', barras = true, bloquear = true } = {}) {
    const yo = sec = { id, esperas: new Set(), cortes: new Set(), decisiones: {}, fuera: false, saltada: false, alAbortar: null };
    cine.activa = true; cine.saltando = false; cine.id = id;
    const selAntes = mundo.seleccion; mundo.seleccion = false;
    if (bloquear && mundo.cam) mundo.cam.bloquear(true);
    if (barras) metas.barras = 1;
    if (cine.alInicio) cine.alInicio({ id });
    let error = null;
    try { await correr(pasos); } catch (e) { error = e; console.error('cine:', e); }
    const res = { id, terminada: !yo.fuera && !error, saltada: yo.saltada, abortada: yo.fuera, decisiones: yo.decisiones };
    if (bloquear && mundo.cam) mundo.cam.bloquear(false);
    if (sec === yo) {
      sec = null; cine.activa = false; cine.saltando = false; cine.decidiendo = false; mundo.seleccion = selAntes;
      metas.barras = 0; metas.negro = 0; metas.gris = 0;
      if (cine.alLinea) cine.alLinea(null); if (cine.alRotulo) cine.alRotulo(null);
      if (cine.alFin) cine.alFin(res);
    }
    return res;
  }
  /* Adelanta hasta la siguiente decisión o hasta el final. Las acciones se ejecutan (con ctx.saltando = true); líneas, rótulos y esperas no. */
  cine.saltar = () => {
    if (!sec || cine.decidiendo) return false;
    cine.saltando = true; sec.saltada = true;
    if (cine.voz) cine.voz.cancelar();
    if (cine.alLinea) cine.alLinea(null); if (cine.alRotulo) cine.alRotulo(null);
    for (const c of [...sec.cortes]) { sec.cortes.delete(c); c(); }
    soltarEsperas(); return true;
  };
  /* Corta la secuencia donde va */
  cine.detener = () => {
    if (!sec) return; const s = sec; s.fuera = true; cine.saltando = true;
    if (cine.voz) cine.voz.cancelar();
    for (const c of [...s.cortes]) { s.cortes.delete(c); c(); }
    soltarEsperas(); if (s.alAbortar) s.alAbortar(null);
  };
  cine.registrar = (id, a) => { cine.actores[id] = a; return cine; };
  /* Fundido a negro (1) o desde negro (0), fuera de una secuencia */
  cine.fundir = (a, dur = .5) => { vel.negro = 1 / Math.max(.01, dur); metas.negro = a; return esperaMs(dur * 1000); };
  cine.barras = on => { metas.barras = on ? 1 : 0; };
  cine.destruir = () => { cine.detener(); quitaCuadro(); if (post) { post.barras.value = 0; post.negro.value = 0; post.gris.value = 0; } };
  return cine;
}
