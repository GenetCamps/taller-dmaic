/* Caso Green: quién sabe qué. Lo que el proyecto documentó se junta caminando: cada persona entrega lo de su área.
   Aquí solo hay preguntas y posiciones dentro del guion (escena y renglón). Los datos se leen de privado/ al momento.
   Repartir los datos entre la gente es del curso; los datos son los del proyecto. */

/* [pregunta, { escena: [renglones] }] */
export const PREGUNTAS = {
  aurora: [['¿Qué están viendo en las viseras?', { G01: [0, 1] }], ['¿Cuántos reportes llevan y de qué líneas?', { G01: [2, 3] }], ['¿Qué nos han pedido hasta hoy?', { G01: [4, 7] }]],
  salazar: [['¿Cuánto nos cuesta la visera abierta?', { G02: [0, 1, 4] }], ['¿Qué meta tenemos?', { G02: [5, 6] }], ['¿Qué cifras no cuadran todavía?', { G02: [8, 9] }], ['¿Qué sigue después del experimento?', { G11: [4, 7] }], ['¿En qué orden se replica?', { G12: [5, 6, 7] }], ['¿Cómo va el proyecto hoy?', { G13: [0, 1, 2] }], ['¿Cuánto se podría ahorrar y qué falta saber?', { G13: [3, 4] }]],
  paty: [['¿Qué pendientes se abrieron por el ruido?', { G01: [6] }], ['¿Qué máquina pierde más?', { G02: [2, 3] }], ['¿De qué depende que una visera quede abierta?', { G03: [9] }], ['¿Cómo se hizo el estudio térmico?', { G04: [0, 1, 2, 12] }], ['¿Qué temperatura da cada máquina?', { G04: [3, 4] }], ['¿Dónde están las brechas más grandes?', { G04: [5, 6, 8] }], ['¿Qué tan capaz es la temperatura?', { G04: [9, 10] }], ['¿Cómo está el heat plate?', { G07: [4, 5] }], ['¿Qué causas quedaron en la mesa?', { G08: [0, 2, 3, 9] }], ['¿Cómo planearon el experimento?', { G09: [0, 1, 2] }], ['¿Qué cambió entre el plan y la corrida?', { G09: [6, 7] }], ['¿Qué movió la resistencia?', { G10: [1, 2, 3] }], ['¿Qué tan bueno es el modelo?', { G10: [4, 5, 10] }], ['¿Qué hace la presión del bladder?', { G10: [7] }], ['¿Qué promete el modelo?', { G11: [0, 1, 5, 6] }], ['¿Cómo se confirma?', { G11: [2, 3, 8] }]],
  chuy: [['¿Qué ha cambiado con los cepillos?', { G01: [5], G08: [7] }], ['¿A qué hora sale más scrap?', { G02: [7] }], ['¿Qué dice la bitácora de paros?', { G03: [1, 2, 4] }], ['¿Cuánto tiempo muerto llevan?', { G03: [10, 11] }], ['¿Cómo están las resistencias?', { G04: [7, 11], G08: [1] }], ['¿Cuánto dura una nervadura?', { G08: [5, 6, 8, 11] }], ['¿Cómo van a vigilar la temperatura?', { G12: [2] }]],
  tono: [['¿Qué haces cuando sale abierta?', { G03: [3, 6] }], ['¿Por qué le pones felpa?', { G07: [7] }], ['¿De qué acero es la nervadura?', { G08: [4, 10] }]],
  meche: [['¿Cómo está dividida la visera?', { G03: [0] }], ['¿Con qué receta corre cada máquina?', { G03: [5] }], ['¿Qué cuidaron al correr las piezas?', { G09: [3, 4] }], ['¿Qué revisas en cada arranque?', { G12: [1] }]],
  lupita: [['¿Qué traen las viseras devueltas?', { G01: [8, 9] }], ['¿Cómo se llena el pictograma?', { G05: [0, 1] }], ['¿En qué zona y de qué lado cae?', { G05: [2, 3] }], ['¿Con qué miden si una visera está mal?', { G06: [0, 1] }], ['¿Coinciden los dos evaluadores?', { G06: [2] }], ['¿Qué midieron de cada pieza del experimento?', { G09: [5], G10: [0, 11] }], ['¿Cómo se va a vigilar el sello?', { G12: [0, 4] }]],
  marcos: [['¿Qué salió en el Ishikawa del ruido?', { G03: [7, 8] }], ['¿Qué máquina lleva más marcas?', { G05: [4, 9] }], ['¿Qué tan completo está el pictograma?', { G05: [5, 6, 7, 8] }], ['¿Qué tan confiable es la calificación?', { G06: [3, 4] }], ['¿Y si se mide con vernier?', { G06: [5] }], ['¿Qué rompe el jalón de rutina?', { G06: [6, 7] }], ['¿Qué falta validar de la medición?', { G06: [8, 9, 10] }], ['¿Qué dato del experimento no cuadra?', { G10: [6, 9] }]],
  nacho: [['¿Cómo salieron los backers?', { G07: [0, 1, 2] }], ['¿Qué tan plano está el plato?', { G07: [3, 9] }], ['¿Eso coincide con la zona del defecto?', { G07: [6, 8] }], ['¿Cuándo hay que volver a medir?', { G12: [3] }]]
};
/* Renglones del guion que son notas para quien construye el curso */
const OMITIR = { G10: [8] };
/* Los resultados no existen hasta que alguien corre el experimento: esas preguntas esperan la decisión anterior */
export const ESPERA = { G10: 'G09', G11: 'G10', G12: 'G11', G13: 'G11' };

export const SITIO = { aurora: 'en la pantalla de la sala', salazar: 'en la sala de juntas', paty: 'junto a las máquinas', chuy: 'junto a las máquinas', tono: 'junto a las máquinas', meche: 'operando la máquina', lupita: 'en la mesa de calidad', marcos: 'en la mesa de calidad', nacho: 'en metrología' };

/* Revisa que cada renglón del guion tenga quien lo diga. Lo que falte se le deja a la primera persona de la escena. */
export function crearFuentes(D, presente) {
  const de = {}, P = Object.fromEntries(Object.entries(PREGUNTAS).filter(([id]) => presente(id)).map(([id, l]) => [id, l.map(([t, h], k) => ({ id: id + k, t, h: Object.fromEntries(Object.entries(h).map(([e, r]) => [e, r.filter(i => D.esc[e]?.se_sabe?.[i])])) }))]));
  for (const id in P) for (const q of P[id]) for (const e in q.h) for (const i of q.h[e]) (de[e] ??= {})[i] ??= id;
  const total = {};
  for (const e of D.escenas) {
    const om = OMITIR[e.id] || []; total[e.id] = (e.se_sabe || []).map((_, i) => i).filter(i => !om.includes(i));
    const sin = total[e.id].filter(i => !de[e.id]?.[i]); if (!sin.length) continue;
    const q = (e.quienes || []).find(x => P[x]) || Object.keys(P)[0]; if (!q) continue;
    console.warn('sin quien lo diga', e.id, sin); P[q].push({ id: q + 'x' + e.id, t: `¿Qué más hay de «${e.titulo.toLowerCase()}»?`, h: { [e.id]: sin } }); for (const i of sin) (de[e.id] ??= {})[i] = q;
  }
  return { P, de, total };
}
