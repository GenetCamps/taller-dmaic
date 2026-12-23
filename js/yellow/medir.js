/* Yellow, definir y medir: el Pareto en tres niveles con su meta, el acuerdo entre inspectores y las burbujas por turno.
   Guarda en adh (parMax, resp, estr), meta y medir. */
import { h, boton, segmentos } from '../kit/hud.js';
import { crearGrafica } from '../kit/graficas.js';
import { kappaTabla } from '../kit/estad.js';
import { C, ADH, QS, adh, num, limpio, lectura, bloque, cifra, pregunta, falta, campo } from './comun.js';

/* ───────────── 1. En qué trabajar: Pareto y meta ───────────── */
const nivel = n => ADH.PAR[n].L.map(l => ({ nombre: limpio(l[0]), valor: l[2], resto: /^(Resto|Otras)/.test(l[0]) }));
function arbol() {
  const n1 = nivel(1), n2 = nivel(2); n2[0].hijos = nivel(3); delete n2[0].valor; n1[0].hijos = n2; delete n1[0].valor;
  return { nombre: 'Planta 3', hijos: n1 };
}
const SOLUCION = /\b(instal\w*|capacit\w*|cambiar|comprar|poner|temporizador|proveedor|inspecci\w+)\b/i;
export function leerMeta(m) {
  const l = [], de = +m.de, a = +m.a;
  if (!m.que || m.que.trim().length < 12) l.push(['alerta', 'Falta qué y dónde', 'Digan el defecto, la parte y la línea. Otra persona debe entenderlo sin preguntarles.']);
  else if (SOLUCION.test(m.que)) l.push(['alerta', 'La meta ya trae una solución', 'Una meta dice qué cambia en el resultado, no cómo lo van a lograr. Eso lo decide la evidencia.']);
  if (!(de > 0)) l.push(['alerta', 'Falta de cuánto parten', 'Está en el tercer nivel del Pareto.']);
  else if (Math.abs(de - 11) > .15) l.push(['alerta', 'El punto de partida no es el del foco', `Escribieron ${num(de)}. Sumen las dos barras del DP-220 en el tercer nivel.`]);
  if (!(a >= 0) || m.a === '' || m.a == null) l.push(['alerta', 'Falta a cuánto quieren llegar', 'En la misma unidad y para el mismo periodo.']);
  else if (de > 0 && a >= de) l.push(['mal', 'La meta no baja el problema', 'Debe ser menor que el punto de partida.']);
  else if (de > 0 && a < de * .2) l.push(['info', `Bajar ${num(100 * (1 - a / de), 0)}% es mucho`, 'Puede ser, pero digan con qué base creen que se puede.']);
  if (!m.fecha) l.push(['alerta', 'Falta la fecha', 'Sin fecha no se puede revisar.']);
  const bien = !l.some(x => x[0] !== 'info');
  if (bien) l.unshift(['ok', `Bajar ${num(100 * (1 - a / de), 0)}%, de ${num(de)} a ${num(a)} mil USD`, `Son ${num(de * 10, 0)} mil USD al año en juego: 35 días son 25 hábiles y el año tiene 250.`]);
  return { bien, l };
}
export function trabajoPareto(K) {
  const { S } = K;
  return {
    id: 'pareto', etapa: 'dm', titulo: 'Dónde se pierde el dinero', sobre: 'Definir', nota: 'Pareto en tres niveles y la meta del proyecto',
    estado: () => { const a = S().adh || {}, m = S().meta || {}; const n = a.parMax || 0; return { hecho: n >= 3 && !!m.bien && a.resp?.a1 !== undefined, texto: !K.exp.tiene('E02') ? 'Pendiente' : n < 3 ? `Nivel ${Math.max(1, n)} de 3` : m.bien ? (a.resp?.a1 === undefined ? 'Falta una pregunta' : 'Listo') : 'Falta la meta' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont); let g = null;
      function pedir() {
        cont.replaceChildren(h('p', { class: 'y-nota', text: 'Villarreal habla de burbujas. Salazar habla de dinero. Antes de escoger en qué trabajar, vean dónde se pierde más.' }),
          h('div', { class: 'y-pide' }, h('h3', { text: 'Contabilidad tiene el scrap de los últimos 35 días' }), h('p', { text: 'Está por centro de trabajo, en miles de dólares.' }), boton({ texto: 'Pedir los datos a Contabilidad', tipo: 'prim', al: async () => { await K.ganar('E02', 'al pedir el scrap por centro'); adh(S).parMax = Math.max(1, adh(S).parMax || 0); K.guardar(); K.pintar(); tablero(); } })));
      }
      function tablero() {
        const zona = h('div', { class: 'y-graf' }), emb = h('div', { class: 'y-embudo', 'aria-label': 'Cómo se fue cerrando el foco' }), abajo = h('div', { class: 'y-trab' });
        const pintaEmbudo = () => { const n = adh(S).parMax || 1, E = [['Toda la planta', 116], ['Línea L2', 41.6], ['Burbuja en L2', 14.6], ['DP-220 izquierdo y derecho', 11]]; emb.replaceChildren(...E.map(([t, v], i) => h('div', { data: { on: i <= n - 1 || i === 3 && n >= 3 ? '' : null, foco: i === 3 && n >= 3 ? '' : null }, style: { '--w': Math.max(16, 100 * v / 116) + '%' } }, h('b', { class: 'cifra', text: i <= n - 1 || n >= 3 ? num(v) : '?' }), h('span', { text: i <= n - 1 || n >= 3 ? t : `Nivel ${i + 1}` })))); };
        cont.replaceChildren(h('p', { class: 'y-nota', text: 'Toquen la barra más alta para abrirla y bajar de nivel. Los tres niveles usan los mismos 35 días.' }), h('div', { class: 'y-dos' }, zona, emb), abajo);
        g = crearGrafica('pareto', zona, { titulo: 'Scrap de los últimos 35 días', unidad: 'mil USD', decimales: 1, alto: 300, niveles: ['Centro de trabajo', 'Defecto', 'Parte'], datos: arbol() });
        g.alBajar(async ({ ruta }) => { const a = adh(S), n = ruta.length + 1, nuevo = n > (a.parMax || 1); if (nuevo) { a.parMax = n; K.guardar(); K.pintar(); } pintaEmbudo(); pie(); const e = n === 2 ? 'E03' : n === 3 ? 'E04' : null; if (e && !K.exp.tiene(e)) await K.ganar(e, 'al bajar un nivel en el Pareto'); if (n === 3) K.colgar('pareto'); });
        if ((adh(S).parMax || 1) >= 3) g.irA(['L2 Laminado puertas', 'Burbuja en vinil']);
        pintaEmbudo();
        function pie() {
          if ((adh(S).parMax || 1) < 3) { abajo.replaceChildren(); return; } if (abajo.childElementCount) return;
          const m = S().meta ??= {}, lec = h('div', { class: 'y-lectura', 'aria-live': 'polite' });
          const pon = k => v => { m[k] = v.trim(); m.bien = false; K.guardar(); lec.replaceChildren(); K.pintar(); };
          const F = { que: campo({ id: 'y-m-que', etiqueta: 'Qué van a bajar y dónde', valor: m.que, ayuda: 'El defecto, la parte y la línea', al: pon('que') }), de: campo({ id: 'y-m-de', etiqueta: 'De', tipo: 'number', step: .1, min: 0, valor: m.de, unidad: 'mil USD', al: pon('de') }), a: campo({ id: 'y-m-a', etiqueta: 'A', tipo: 'number', step: .1, min: 0, valor: m.a, unidad: 'mil USD', al: pon('a') }), fecha: campo({ id: 'y-m-f', etiqueta: 'Para cuándo', tipo: 'date', valor: m.fecha, al: pon('fecha') }) };
          const revisa = () => { for (const k in F) m[k] = F[k].e.value.trim(); const r = leerMeta(m); m.bien = r.bien; K.guardar(); K.pintar(); lec.replaceChildren(...r.l.map(x => lectura(...x))); K.sonar(r.bien ? 'bien' : 'clic'); };
          abajo.replaceChildren(bloque('Escriban su meta', 'Que cualquiera la pueda revisar dentro de unas semanas.', h('div', { class: 'y-meta' }, F.que.el, F.de.el, F.a.el, F.fecha.el), h('div', { class: 'y-fila' }, boton({ texto: 'Revisar nuestra meta', tipo: 'prim', al: revisa })), lec),
            bloque('Antes de seguir', null, pregunta(K, QS.a1)));
          if (m.bien) lec.replaceChildren(...leerMeta(m).l.map(x => lectura(...x)));
        }
        pie();
      }
      K.exp.tiene('E02') ? tablero() : pedir();
      return () => g?.destruir();
    }
  };
}

/* ───────────── 2. ¿La medición sirve? Lupita y Marcos revisan las mismas 40 piezas ───────────── */
/* E11 y E12: ambos la rechazan, solo Lupita, solo Marcos, ambos la aceptan */
const RONDAS = { E11: [20, 5, 7, 8], E12: [23, 1, 2, 14] };
function juicios(cod) {
  const [a, b, c, d] = RONDAS[cod], l = [...Array(a).fill('NN'), ...Array(b).fill('NO'), ...Array(c).fill('ON'), ...Array(d).fill('OO')];
  let s = cod === 'E11' ? 77 : 41; for (let i = l.length - 1; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l;
}
const kappaDe = cod => { const [a, b, c, d] = RONDAS[cod]; return kappaTabla([[a, b], [c, d]]); };
export function trabajoMedicion(K) {
  const { S } = K, est = () => (S().medir ??= {});
  function tabla40(cod) {
    const l = juicios(cod), el = h('div', { class: 'y-msa', role: 'img', 'aria-label': `40 piezas revisadas por Lupita y por Marcos. Coinciden en ${l.filter(x => x[0] === x[1]).length}.` }, l.map((x, i) => h('i', { data: { l: x[0], m: x[1], no: x[0] !== x[1] ? '' : null }, title: `Pieza ${i + 1}. Lupita: ${x[0] === 'N' ? 'mala' : 'buena'}. Marcos: ${x[1] === 'N' ? 'mala' : 'buena'}` }, h('u'), h('u'))));
    return h('div', { class: 'y-msa__caja' }, h('p', { class: 'y-clave' }, h('span', { class: 'y-clave__p' }, h('u'), h('u')), 'Arriba juzga Lupita y abajo Marcos. ', h('b', { class: 'y-rojo', text: 'Rojo' }), ' es mala, ', h('b', { class: 'y-verde', text: 'verde' }), ' es buena.'), el);
  }
  function medidor(cod) { const r = kappaDe(cod); return h('div', { class: 'y-kappa', data: { ok: r.kappa >= .75 ? '' : null } }, cifra(num(100 * r.acuerdo, cod === 'E12' ? 1 : 0) + '%', 'de las piezas las juzgan igual'), h('div', null, h('p', null, h('b', { class: 'cifra', text: num(r.kappa, 2) }), ' de kappa: el acuerdo, quitando lo que saldría por pura suerte'), h('div', { class: 'y-regla', style: { '--v': Math.max(0, r.kappa) * 100 + '%', '--min': '75%' } }, h('i'), h('span', { text: 'Mínimo 0.75' })))); }
  const SIRVE = { id: 'm1', t: 'Con esta medición, ¿pueden decir qué turno saca más burbujas?', o: ['Sí, la hoja de verificación ya trae los números.', 'No. Parte de la diferencia sería quién revisó la pieza, no la pieza.', 'Sí, pero solo si cuenta Lupita.'], c: 1, e: 'Si dos personas ven la misma pieza y una la rechaza y la otra no, el conteo cambia con quien revise. Primero se arregla la medición y después se compara.' };
  const REMEDIO = [['otro', 'Poner a un tercer inspector', 'mal', 'Son tres criterios en lugar de dos. Sigue faltando contra qué comparar.'], ['cien', 'Revisar todas las piezas dos veces', 'mal', 'Repetir la misma duda no la quita. Cuesta el doble y siguen sin coincidir.'], ['muestra', 'Poner una muestra límite y escribir el criterio', 'ok', '']];
  return {
    id: 'medicion', etapa: 'dm', titulo: 'Si la medición sirve', sobre: 'Medir', nota: 'Lupita y Marcos revisan las mismas 40 piezas',
    estado: () => ({ hecho: K.exp.tiene('E12'), texto: K.exp.tiene('E12') ? 'Ya es confiable' : K.exp.tiene('E11') && est().v1 ? 'No es confiable' : 'Pendiente' }),
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont);
      function pinta() {
        const m = est(), nodos = [h('p', { class: 'y-nota', text: 'En la inspección final, Lupita y Marcos discuten por la misma pieza. Si ellos no coinciden, ningún conteo de burbujas es de fiar.' })];
        if (!m.v1) nodos.push(h('div', { class: 'y-pide' }, h('h3', { text: 'Pongan a los dos a revisar las mismas 40 piezas' }), h('p', { text: 'Cada quien por su lado, sin ver lo que dijo el otro.' }), boton({ texto: 'Hacer la prueba', tipo: 'prim', al: async () => { m.v1 = 1; K.guardar(); pinta(); K.pintar(); } })));
        else {
          const l1 = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), c = campo({ id: 'y-msa', etiqueta: '¿En cuántas de las 40 coinciden?', tipo: 'number', min: 0, max: 40, valor: m.coinciden ?? '' });
          const b1 = bloque('Primera vuelta, como trabajan hoy', 'Cada quien con su ojo, sin una pieza de referencia.', tabla40('E11'));
          if (m.coinciden !== 28) b1.append(h('div', { class: 'y-fila y-fila--campo' }, c.el, boton({ texto: 'Contar', tam: 'chico', tipo: 'prim', al: async () => { const v = +c.e.value; if (c.e.value === '') { c.e.focus(); return; } if (v !== 28) { l1.replaceChildren(lectura('alerta', `No son ${v}`, 'Cuenten las piezas que tienen los dos colores distintos y réstenlas de 40.')); return; } m.coinciden = 28; K.guardar(); K.sonar('bien'); pinta(); if (!K.exp.tiene('E11')) await K.ganar('E11', 'al comparar a los dos inspectores'); } })), l1);
          else { b1.append(medidor('E11'), pregunta(K, SIRVE, { alContestar: pinta })); }
          nodos.push(b1);
          if (m.coinciden === 28 && adh(S).resp.m1 !== undefined) {
            if (!m.v2) { const l2 = h('div', { class: 'y-lectura', 'aria-live': 'polite' }); nodos.push(bloque('¿Qué le ponen a la inspección para que coincidan?', null, h('div', { class: 'y-ops' }, REMEDIO.map(([id, t, tono, txt]) => h('button', { type: 'button', onclick: async () => { if (tono === 'mal') { m.fallos = (m.fallos || 0) + 1; K.guardar(); l2.replaceChildren(lectura('alerta', 'Eso no los pone de acuerdo', txt)); return; } m.v2 = 1; K.guardar(); K.sonar('bien'); pinta(); K.pintar(); K.colgar('kappa'); await K.ganar('E12', 'al repetir la prueba con muestra límite'); K.pintar(); } }, h('b', { text: t })))), l2)); }
            else nodos.push(bloque('Segunda vuelta, con muestra límite y criterio escrito', 'Las mismas 40 piezas: una buena, una mala y una en el límite a la vista.', tabla40('E12'), medidor('E12'), h('div', { class: 'y-lectura' }, lectura('ok', 'Ahora sí pueden comparar', 'Nadie trabajó mejor ni peor: cambió la referencia. La diferencia que vean desde aquí es de las piezas.'))));
          }
        }
        cont.replaceChildren(...nodos);
      }
      pinta();
    }
  };
}

/* ───────────── 3. Las burbujas por turno ───────────── */
const TXT_T = { 1: '1.er turno', 2: '2.º turno', 3: '3.er turno' };
export function trabajoTurnos(K) {
  const { S } = K;
  return {
    id: 'turnos', etapa: 'dm', titulo: 'Cuándo salen las burbujas', sobre: 'Medir', nota: 'La hoja de verificación de 10 días, partida de cuatro maneras',
    estado: () => { const r = S().adh?.resp || {}, n = ['a3', 'c1'].filter(k => r[k] !== undefined).length; return { hecho: n === 2, texto: !K.exp.tiene('E08') ? 'Falta la hoja' : n ? `${n} de 2 preguntas` : 'Pendiente' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont); let g = null, vista = 'dia';
      const f = falta(K, ['E08'], { para: 'Para saber cuándo salen, alguien tiene que haberlas contado.', quien: ['marcos', 'lupita'] }); if (f) { cont.append(f); return; }
      const zona = h('div', { class: 'y-graf' }), lec = h('div', { class: 'y-lectura' }), D = ADH.DIAS, dias = ADH.NOM_DIA, tot = dias.map((_, i) => D[1].b[i] + D[2].b[i] + D[3].b[i]);
      const marcas = n => { const e = h('span', { class: 'y-palitos' }); for (let i = 0; i < n; i += 5) e.append(h('span', { data: { cinco: n - i >= 5 ? '' : null } }, Array.from({ length: Math.min(4, n - i) }, () => h('i')))); return e; };
      const barras = () => h('div', { class: 'y-pilas', role: 'img', 'aria-label': 'Burbujas de cada día, partidas por turno' }, dias.map((d, i) => h('div', null, h('b', { text: tot[i] }), h('div', { style: { height: tot[i] * 7 + 'px' } }, [3, 2, 1].map(t => h('i', { data: { t }, style: { flexGrow: D[t].b[i] }, title: `${TXT_T[t]}: ${D[t].b[i]}` }))), h('span', { text: d }))));
      const totales = () => h('div', { class: 'y-barras' }, [1, 2, 3].map(t => { const n = ADH.TURNOS[t].n; return h('div', null, h('span', { text: TXT_T[t] }), h('i', { data: { t }, style: { '--w': 100 * n / 118 + '%' } }), h('b', { class: 'cifra', text: n }), h('small', { text: num(100 * n / 215, 0) + '%' })); }));
      const LEE = { dia: ['info', 'Todos los días se parecen', 'Entre 18 y 24 por día. Visto así, parece que «siempre ha sido así».'], turno: ['info', 'Los mismos días, partidos por turno', 'El total casi no cambia. ¿Qué color ocupa más lugar todos los días?'], tot: ['info', 'Los diez días juntos', 'La hoja dice en qué turno buscar. No dice por qué, ni quién.'], disp: ['alerta', 'Los turnos calientes son los que más burbujas tienen', 'En esos mismos turnos el extractor está apagado y hay una persona nueva. ¿Cuál de las tres cosas es?'] };
      function pon(v) {
        vista = v; g?.destruir(); g = null; zona.replaceChildren(); const a = adh(S); (a.estr ??= {})[v] = true; K.guardar();
        if (v === 'dia') g = crearGrafica('corrida', zona, { titulo: 'Burbujas por día', unidad: 'burbujas', decimales: 0, centro: 'media', alto: 240, datos: tot.map((y, i) => ({ y, etiqueta: 'Día ' + (i + 1) })), sinTabla: true });
        else if (v === 'turno') zona.append(barras()); else if (v === 'tot') zona.append(totales());
        else { const no = falta(K, ['E07'], { para: 'Para cruzar burbujas con temperatura hace falta el registro del ambiente.', quien: ['lupita'] }); if (no) { zona.append(no); lec.replaceChildren(); pie(); return; }
          g = crearGrafica('dispersion', zona, { titulo: 'Cada punto es un turno de un día', ejeX: 'Temperatura', unidadX: '°C', ejeY: 'Burbujas', recta: false, alto: 280, sinTabla: true, hallazgo: 'Diez días por tres turnos: 30 puntos.', datos: [1, 2, 3].flatMap(t => D[t].b.map((y, i) => ({ x: D[t].t[i], y, etiqueta: `${TXT_T[t]}, día ${i + 1}` }))) }); }
        lec.replaceChildren(lectura(...LEE[v])); pie();
      }
      const abajo = h('div', { class: 'y-trab' }); let puestas = '';
      function pie() { const e = adh(S).estr || {}, a3 = !!e.tot, c1 = !!e.disp && K.exp.tiene('E07'), k = [a3, c1].join(); if (k === puestas) return; puestas = k; abajo.replaceChildren(...[a3 && pregunta(K, QS.a3), c1 && pregunta(K, QS.c1), !(a3 && c1) && h('p', { class: 'y-nota', text: 'Recorran las cuatro vistas. Las preguntas aparecen cuando ya vieron con qué contestarlas.' })].filter(Boolean)); }
      const seg = segmentos({ etiqueta: 'Cómo partir los datos', valor: vista, opciones: [{ id: 'dia', texto: 'Por día' }, { id: 'turno', texto: 'Por día y turno' }, { id: 'tot', texto: 'Por turno' }, { id: 'disp', texto: 'Contra la temperatura' }], al: pon });
      const hoja = h('details', { class: 'y-hoja' }, h('summary', { text: 'Ver la hoja de verificación' }), h('div', { class: 'y-desliza' }, h('table', null, h('thead', null, h('tr', null, h('th', { text: 'Turno' }), dias.map((_, i) => h('th', { text: i + 1 })), h('th', { text: 'Total' }))), h('tbody', null, [1, 2, 3].map(t => h('tr', null, h('th', { text: TXT_T[t] }), D[t].b.map(n => h('td', { 'aria-label': n }, marcas(n))), h('td', null, h('b', { text: ADH.TURNOS[t].n }))))))), h('p', { class: 'y-nota', text: 'Los totales por turno son los de la hoja. El reparto de cada día es un modelo del curso que suma lo mismo.' }));
      cont.append(h('div', { class: 'y-cifras' }, cifra('21.5', 'burbujas por día, en promedio'), cifra('10.75', 'por día es la mitad: la meta')), h('div', { class: 'y-seg' }, seg.el), zona, lec, hoja, abajo);
      pon('dia'); requestAnimationFrame(() => seg.poner('dia')); return () => g?.destruir();
    }
  };
}
