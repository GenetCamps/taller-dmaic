/* Caso Black. Revisiones automáticas de cada sello para el registro de la mesa y el tablero del facilitador.
   Los textos de entrega salen del guion (privado/); aquí solo están las reglas. */
export function declararRegistro(ctx) {
  const REG = ctx.REG, g = ctx.guion; if (!REG?.declarar) return;
  const E = g.escenas, sellosG = g.sellos || {};
  const ultima = s => E.filter(e => e.sello === s).pop(), hasta = s => (ultima(s) || {}).n || 0;
  const nPreg = st => Object.values(st.beto || {}).filter(k => k === 'pregunta').length;
  const base = (s, st) => { const es = E.filter(e => e.sello === s), hechas = es.filter(e => (st.escena || 0) >= e.n || st.decisiones?.[e.id] && st.beto?.[e.id]).length, hay = es.reduce((a, e) => a + (e.se_sabe || []).length, 0), junt = es.reduce((a, e) => a + (st.hechos?.[e.id] || []).length, 0), dec = es.filter(e => st.decisiones && st.decisiones[e.id]).length, reales = es.filter(e => st.decisiones && st.decisiones[e.id] && st.decisiones[e.id].ok).length, bt = es.filter(e => st.beto && st.beto[e.id]).length;
    return [{ txt: `${hechas} de ${es.length} escenas cerradas`, ok: hechas === es.length }, { txt: `${junt} de ${hay} datos juntados en la planta`, ok: junt >= hay * .7 }, { txt: `${dec} de ${es.length} decisiones tomadas, ${reales} como el equipo real`, ok: dec === es.length }, { txt: `${bt} de ${es.length} pláticas con Beto`, ok: bt === es.length }]; };
  const extra = {
    llamada: st => [{ txt: 'Abrieron la matriz de pérdidas', ok: (st.herramientas || []).includes('perdidas') }],
    gemba: st => [{ txt: 'Vieron el ciclo de la espumadora A', ok: !!(st.vistos && st.vistos.maquina) }, { txt: `${Object.keys(st.estaciones || {}).length} de 5 estaciones de la máquina visitadas`, ok: Object.keys(st.estaciones || {}).length >= 5 }, { txt: `${Object.keys(st.areas || {}).length} de 10 áreas de alrededor visitadas y ${Object.keys(st.lineas || {}).length} líneas de investigación abiertas`, ok: Object.keys(st.lineas || {}).length > 0 }, { txt: `Van en el día ${st.traza?.dia || 0} y revisaron ${Object.keys(st.revisadas || {}).length} líneas`, ok: null }],
    dm: st => [{ txt: 'Abrieron el molde en corte', ok: !!(st.vistos && st.vistos.molde) }, { txt: 'Hicieron el estudio de medición', ok: !!(st.exp && st.exp.mse >= 15) }],
    analyze: st => [{ txt: `${(st.exp && st.exp.pagadas) || 0} de 16 corridas pagadas`, ok: !!(st.exp && st.exp.pagadas >= 16) }, { txt: 'Encontraron un ajuste que pega el gasket y vieron lo que cuesta', ok: !!(st.vistos && (st.vistos.compromiso || st.vistos.optimo)) }],
    ic: st => [{ txt: 'Revisaron la detección y las 5 preguntas', ok: !!(st.finanzas && st.finanzas.control) }, { txt: 'Defendieron el beneficio separando duro y virtual', ok: !!(st.finanzas && st.finanzas.bc === 'ambos') }],
    cierre: st => [{ txt: `A Beto le hicieron la pregunta en ${nPreg(st)} de ${Object.keys(st.beto || {}).length} pláticas`, ok: nPreg(st) >= 7 }]
  };
  const sellos = {};
  for (const s of ['llamada', 'junta', 'gemba', 'dm', 'analyze', 'ic', 'cierre']) {
    const et = sellosG[s] || {}, u = ultima(s);
    sellos[s] = { entrega: u ? u.expediente.join(' ') : undefined, corrobora: et.corrobora, ahora: et.ahora,
      revisar: (estado) => { const st = estado || ctx.estado || {}; return [...base(s, st), ...((extra[s] || (() => []))(st))]; } };
  }
  REG.declarar('black', { nombre: 'El gasket que se mueve', sellos,
    ahora: (estado) => { const st = estado || ctx.estado || {}, e = E.find(x => x.id === st.actual) || E[Math.min(st.escena || 0, E.length - 1)]; return e ? 'Escena ' + e.n + ': ' + e.titulo : ''; },
    alertas: (estado) => { const st = estado || ctx.estado || {}, a = []; const reg = Object.values(st.beto || {}).filter(k => k === 'regano').length; if (reg >= 2) a.push({ n: 'alto', t: 'Regañaron a Beto ' + reg + ' veces' }); if (st.exp && st.exp.pagadas < 16 && ((st.escena || 0) >= 8 || st.decisiones?.B08)) a.push({ n: 'medio', t: 'Leen efectos sin pagar todas las corridas' }); return a; } });
}
