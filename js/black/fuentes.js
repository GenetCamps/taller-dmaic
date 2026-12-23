/* Caso Black: quién sabe qué. Lo que el proyecto documentó se junta caminando: cada persona entrega lo de su área.
   Aquí solo hay preguntas y posiciones dentro del guion (escena y renglón). Los datos se leen de privado/ al momento.
   Repartir los datos entre la gente es del curso; los datos son los del proyecto. */

/* [pregunta, { escena: [renglones] }] */
export const PREGUNTAS = {
  tomas: [['¿Qué pérdida sigue abierta?', { B01: [0, 5] }], ['¿Cuánto se ha parado la espumadora A?', { B01: [1] }], ['¿Qué pide el método para arrancar un proyecto?', { B01: [2] }], ['¿Ya se había intentado antes?', { B01: [3, 4] }], ['¿Cuál es la meta?', { B02: [4, 5, 8] }], ['¿Por qué hay dos portadas?', { B02: [6, 7] }], ['¿Cuánto pega el defecto?', { B03: [2, 7] }], ['¿Qué números dio el estudio de medición?', { B06: [1, 2, 3] }], ['¿Cómo está diseñado el experimento?', { B07: [0, 4] }], ['¿Qué se confunde con qué?', { B07: [6, 7] }], ['¿Las interacciones están claras?', { B08: [4] }], ['¿Cómo separaron lo real del ruido?', { B08: [5, 6] }], ['¿Cuál es el óptimo de las cuatro juntas?', { B09: [2, 3] }], ['¿Qué tan bueno es ese óptimo?', { B09: [4, 5, 9] }], ['¿Qué concluyó el equipo?', { B09: [6] }], ['¿Bajó el defecto?', { B11: [0, 7] }], ['¿Cuánto se ganó y cuánto fue duro?', { B11: [1, 2, 3, 6] }], ['¿Qué dice la gráfica por mes?', { B11: [4, 8] }], ['¿En qué se gastó?', { B11: [5, 9, 10] }]],
  saul: [['¿Quiénes son el equipo?', { B02: [0, 1] }], ['¿Qué hay que ver en el piso?', { B03: [0, 1, 9] }], ['¿Por qué se mueve el gasket?', { B03: [8, 10] }], ['¿Cómo están las condiciones básicas?', { B04: [0, 1, 6] }], ['¿Qué sigue si todo está bien?', { B04: [4] }], ['¿Entre qué valores mueven cada ajuste?', { B07: [1, 8] }], ['¿Por qué creen que cada ajuste influye?', { B07: [2] }], ['¿Dónde y cómo se corrió?', { B07: [9, 10] }], ['¿Qué es el óptimo en milímetros?', { B09: [8, 10] }], ['¿Qué cambiaron en el molde?', { B10: [0, 1] }], ['¿Qué dejaron estandarizado?', { B12: [0, 1] }], ['¿Qué falta en la documentación?', { B12: [2, 3] }], ['¿A qué máquinas se llevó?', { B12: [4, 5, 6, 9] }], ['¿Ya cumplen el paso 7?', { B12: [7] }]],
  mateo: [['¿Cuál es el calendario?', { B02: [2] }], ['¿Qué herramientas van a usar?', { B02: [3] }], ['¿Qué revisa la matriz X?', { B04: [2, 3] }], ['¿Un OK siempre es un OK?', { B04: [5] }], ['¿Qué van a medir en cada puerta?', { B07: [3] }], ['¿Qué puede ensuciar el resultado?', { B07: [5] }], ['¿Qué mueve cada dimensión de la puerta?', { B08: [0, 1, 2] }], ['¿Qué mueve el despegado?', { B08: [3] }], ['¿Qué enseñan las gráficas de contorno?', { B09: [0, 1, 7] }], ['¿Cómo quedaron las 5 preguntas?', { B10: [3, 4, 5, 10] }]],
  ivan: [['¿Para qué son los mapas?', { B05: [0, 1] }], ['¿Qué piezas tienen el molde y el tambor?', { B05: [2, 3, 4] }], ['¿Qué ajustes salieron de los mapas?', { B05: [7] }], ['¿Dónde están los datos de las 16 corridas?', { B07: [11] }], ['¿Y la panza?', { B08: [7] }], ['¿Cómo se va a detectar si se mueve?', { B10: [6, 7, 8] }], ['¿Qué dice la carta de parámetros?', { B10: [2] }]],
  rosa: [['¿Cómo se ve cuando sale mal?', { B03: [11] }], ['¿Ya le pidieron revisarlo de otra forma?', { B10: [9] }]],
  auditor_descarga: [['¿Quién lo ve y en qué momento?', { B03: [6, 4] }]],
  reparadores: [['¿Qué reparan y de dónde viene?', { B03: [3, 5] }]],
  metrologia: [['¿Qué escanearon?', { B05: [5, 8] }], ['¿Qué salió fuera de plano?', { B05: [6] }], ['¿La regleta es igual en todos los moldes?', { B12: [8] }]],
  auditores: [['¿Cómo hicieron el estudio?', { B06: [0, 6, 7] }], ['¿Dónde está la variación?', { B06: [4, 5] }]]
};
/* Los resultados no existen hasta que alguien corre el experimento: esas preguntas esperan la decisión anterior */
export const ESPERA = { B08: 'B07', B09: 'B08', B10: 'B09', B11: 'B10', B12: 'B10' };

export const SITIO = { tomas: 'en el rincón de calidad', ivan: 'en el rincón de calidad', saul: 'entre la máquina y los moldes', mateo: 'junto al banco de moldes', rosa: 'en la mesa de descarga', auditor_descarga: 'en la descarga', reparadores: 'en la mesa de reparación', metrologia: 'en metrología', auditores: 'en metrología', beto: 'en el pasillo' };

/* Revisa que cada renglón del guion tenga quien lo diga. Lo que falte se le deja a la primera persona de la escena. */
export function crearFuentes(escenas, presente) {
  const esc = Object.fromEntries(escenas.map(e => [e.id, e])), de = {}, total = {};
  const P = Object.fromEntries(Object.entries(PREGUNTAS).filter(([id]) => presente(id)).map(([id, l]) => [id, l.map(([t, h], k) => ({ id: id + k, t, h: Object.fromEntries(Object.entries(h).map(([e, r]) => [e, r.filter(i => esc[e]?.se_sabe?.[i])])) }))]));
  for (const id in P) for (const q of P[id]) for (const e in q.h) for (const i of q.h[e]) (de[e] ??= {})[i] ??= id;
  for (const e of escenas) {
    total[e.id] = (e.se_sabe || []).map((_, i) => i);
    const sin = total[e.id].filter(i => !de[e.id]?.[i]); if (!sin.length) continue;
    const q = (e.quienes || []).find(x => P[x]) || Object.keys(P)[0]; if (!q) continue;
    console.warn('sin quien lo diga', e.id, sin); P[q].push({ id: q + 'x' + e.id, t: `¿Qué más hay de «${e.titulo.toLowerCase()}»?`, h: { [e.id]: sin } }); for (const i of sin) (de[e.id] ??= {})[i] = q;
  }
  return { P, de, total };
}
