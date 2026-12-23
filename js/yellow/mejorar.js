/* Yellow, mejorar y controlar: comparar y elegir la contramedida, probarla con dos pilotos y sostenerla ocho semanas.
   Las decisiones pasan por js/causa.js (mismos medidores y mismo final que el cuaderno). Además guarda pugh, criterio, pil, blindaje, plan y adh.semanas. */
import { h, boton } from '../kit/hud.js';
import { crearGrafica } from '../kit/graficas.js';
import { C, ADH, CZ, QS, adh, num, limpio, lectura, bloque, cifra, pregunta, falta, piezas, campo } from './comun.js';

const z = () => CZ.estado(), dec = () => z().decisiones;

/* Los cuatro medidores del caso, sobre papel */
const MED = [['dinero', 'Gasto', 40, v => `${num(v)} mil USD`, v => v > 20], ['dias', 'Días del 8D', 15, v => `${num(v, 0)} de 15`, v => v > 15], ['conf', 'Confianza del cliente', 100, v => num(v, 0) + '%', v => v < 35], ['riesgo', 'Riesgo de que regrese', 100, v => num(v, 0) + '%', v => v > 60]];
export function medidoresPapel() {
  const m = CZ.medidores(z());
  return h('div', { class: 'y-medidores' }, MED.map(([k, n, max, f, malo]) => h('div', { data: { malo: malo(m[k]) ? '' : null } }, h('span', { text: n }), h('b', { class: 'cifra', text: f(m[k]) }), h('i', { style: { '--v': Math.min(100, 100 * m[k] / max) + '%' } }))));
}
const fichas = fx => h('span', { class: 'y-fx' }, [fx.dinero ? `Cuesta ${num(fx.dinero)} mil USD` : 'Sin costo directo', fx.dias ? `${fx.dias} ${fx.dias === 1 ? 'día' : 'días'}` : 'De inmediato'].map(t => h('em', { text: t })));

/* ───────────── 1. Comparar y elegir ───────────── */
const OPC = [['A', 'Capacitar y recordar el tiempo de espera', 'Plática a los tres turnos y un letrero'], ['B', 'Temporizador con alarma y ventana por temperatura en la ODS', 'Con extractor reparado y alguien a cargo de los cambios'], ['C', 'Carrusel automático de reposo', 'La máquina controla el tiempo de cada pieza']];
const CRI = [['c', 'Costo', '5 es lo más barato', 1], ['t', 'Tiempo', '5 es lo más rápido', 1], ['e', 'Efectividad', '5 evita que nazca. Vale triple', 3], ['f', 'Facilidad', '5 es lo más fácil', 1]];
const total = r => CRI.reduce((a, [k, , , w]) => a + w * (r?.[k] || 0), 0), llena = r => CRI.every(([k]) => r?.[k]);
/* Lo que la mesa ve al decidir. No adelanta el resultado del piloto. */
const TXT = {
  aislar: ['ok', 'Protege al cliente mientras buscan la causa.'], insp100: ['alerta', 'Contiene, pero el defecto sigue naciendo.'], parar: ['alerta', 'Protege, pero cuesta mucho sin datos que lo justifiquen.'], culpable: ['mal', 'No contiene nada, y el segundo turno ya no les va a contar lo que sabe.'],
  msa: ['ok', 'Ya pueden comparar antes y después sin que cambie quién revisa.'], sinmsa: ['alerta', 'Si algo mejora, no van a saber si mejoró la pieza o cambió quién la revisó.'],
  ods: ['ok', 'Ataca lo que demostró su tablero. Falta probarla en chico antes de cambiar toda la línea.'], temporizador: ['info', 'Es rápido de poner. Escriban con qué número lo van a dar por bueno y pruébenlo.'], vinil: ['mal', 'Su propia prueba no encontró diferencia entre lotes. Costaría 22% más sin tocar la causa.'], capacitar: ['mal', 'La hoja que Beto sigue es la misma para todos. Con otra persona, el proceso sigue igual.']
};
const opTxt = o => limpio(o.t).replace(/\(kappa ≥ ([\d.]+)\)/, '(kappa de $1 o más)');
export function trabajoMejora(K) {
  const { S } = K;
  return {
    id: 'mejora', etapa: 'ic', titulo: 'Elegir la contramedida', sobre: 'Mejorar', nota: 'Compárenla con otras y decidan con lo que ya demostraron',
    estado: () => { const d = dec(); return { hecho: d.correctiva === 'ods', texto: d.correctiva ? { ods: 'ODS con ventana', temporizador: 'Solo temporizador', vinil: 'Cambiar vinil', capacitar: 'Recapacitar', insp100: 'Inspección al 100%' }[d.correctiva] : S().pugh_ok ? 'Falta decidir' : 'Pendiente' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }), arriba = h('div'), abajo = h('div', { class: 'y-trab' }); cont.append(h('p', { class: 'y-nota', text: 'Primero califiquen las tres ideas. Después decidan. Cada decisión mueve el gasto, los días y lo que piensa el cliente.' }), arriba, abajo); caja.append(cont);
      let elegida = null;
      function matriz() {
        const p = S().pugh ??= {}, lec = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), tot = {};
        const filas = OPC.map(([o, t, d]) => { const r = p[o] ??= {}; tot[o] = h('b', { class: 'cifra' });
          return h('article', { class: 'y-pugh__f' }, h('header', null, h('h4', { text: t }), h('p', { text: d }), h('div', { class: 'y-pugh__t' }, tot[o], h('span', { text: 'de 30' }))), h('div', { class: 'y-pugh__c' }, CRI.map(([k, n, ay]) => { const g = h('div', { role: 'group', 'aria-label': `${n} de ${t}` }, [1, 2, 3, 4, 5].map(v => h('button', { type: 'button', 'aria-pressed': String(r[k] === v), onclick: e => { r[k] = v; S().pugh_ok = false; K.guardar(); for (const b of g.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); lec.replaceChildren(); sumas(); } }, String(v)))); return h('div', null, h('span', { title: ay }, n, h('small', { text: ay })), g); }))); });
        function sumas() { const mx = Math.max(...OPC.map(([o]) => total(p[o]))); for (const [o] of OPC) { tot[o].textContent = total(p[o]) || 0; tot[o].closest('article').toggleAttribute('data-gana', mx > 0 && total(p[o]) === mx && llena(p[o])); } b.disabled = !OPC.every(([o]) => llena(p[o])); }
        const b = boton({ texto: 'Revisar la comparación', tipo: 'prim', al: () => revisar(true) });
        function revisar(nuevo) {
          const T = Object.fromEntries(OPC.map(([o]) => [o, total(p[o])])), g = OPC.map(o => o[0]).sort((a, c) => T[c] - T[a])[0], l = [];
          if (p.A.e >= 3) l.push(lectura('alerta', 'Revisen la efectividad de capacitar', 'La hoja vigente permite esperar de más. Si la gente la sigue al pie de la letra, ¿la burbuja deja de nacer?'));
          if (p.B.e <= 2) l.push(lectura('alerta', 'Revisen la efectividad del temporizador con ventana', '¿Qué dijo su prueba de dentro y fuera de la ventana?'));
          if (p.C.e < p.A.e) l.push(lectura('alerta', 'El carrusel quedó menos efectivo que una plática', '¿Cuál de los dos deja pasar menos piezas fuera de tiempo?'));
          if (p.C.c >= 4) l.push(lectura('alerta', 'El carrusel es equipo nuevo', '¿De verdad es de lo más barato?'));
          if (!l.length) l.push(g === 'B' ? lectura('ok', `Gana la opción que evita el defecto y se puede hacer ya, con ${T.B} de 30`, 'El carrusel es más fuerte, pero caro y lento: anótenlo como siguiente paso. Capacitar sola no evita nada; acompaña.') : g === 'C' ? lectura('info', `Ganó el carrusel, con ${T.C} de 30`, 'Es la más fuerte. ¿Llega dentro de los 15 días que dio el cliente? Puede quedar como siguiente paso.') : lectura('alerta', 'Ganó solo capacitar', 'Es barata y rápida, pero depende de la memoria de cada persona.'));
          const ok = l.length === 1 && g === 'B'; if (nuevo) { S().pugh_ok = true; K.guardar(); K.sonar(ok ? 'bien' : 'clic'); if (ok) K.colgar('pugh'); K.pintar(); decide(); } lec.replaceChildren(...l);
        }
        arriba.replaceChildren(bloque('Comparen tres ideas', 'Califiquen del 1 al 5. El total lo saca la mesa de trabajo.', h('div', { class: 'y-pugh' }, filas), h('div', { class: 'y-fila' }, b), lec)); sumas(); if (S().pugh_ok) revisar(false);
      }
      const deLlamada = () => { const c = S().contencion || []; return c.includes('culpable') ? 'culpable' : c.includes('aislar') && c.includes('responder') ? 'aislar' : c.includes('parar') ? 'parar' : c.includes('insp100') ? 'insp100' : null; };
      function decide() {
        if (!S().pugh_ok) { abajo.replaceChildren(); return; }
        const d = dec(), nx = CZ.siguiente(z()), hechas = ['contencion', 'medicion', 'correctiva'].filter(k => d[k]), nodos = [medidoresPapel()];
        if (hechas.length) nodos.push(h('ol', { class: 'y-hechas' }, hechas.map(k => { const o = CZ.DECS[k].ops.find(x => x.v === d[k]); return h('li', { data: { tono: TXT[d[k]][0] } }, h('b', { text: opTxt(o) }), h('span', { text: TXT[d[k]][1] })); })));
        if (nx === 'contencion' || nx === 'medicion' || nx === 'correctiva') {
          const D = CZ.DECS[nx], ya = nx === 'contencion' ? deLlamada() : nx === 'medicion' && K.exp.tiene('E12') ? 'msa' : null; elegida ??= ya;
          const Q = { contencion: ['Las primeras 24 horas', 'El cliente espera hoy el plan. ¿Con qué se quedan?'], medicion: ['Antes de comparar', 'Para saber si la mejora funciona van a contar burbujas. ¿Con qué miden?'], correctiva: ['La contramedida', '¿Qué cambian para que la burbuja no vuelva a nacer?'] }[nx];
          const ops = h('div', { class: 'y-ops y-ops--dec' }, D.ops.map(o => { const a = CZ.disponible(nx, o, z()), cerrada = a.e === 'bloq' || nx === 'correctiva' && a.e === 'debil', nota = !cerrada ? '' : o.v === 'ods' ? (z().validado?.raiz ? 'Su tablero ya llega a la causa raíz, pero no demuestra lo que la empeora. Esta opción incluye temperatura y extractor.' : 'Su tablero todavía no demuestra la causa raíz. Termínenlo para poder elegirla.') : 'Ya la probaron y no cumplió.'; return h('button', { type: 'button', disabled: cerrada, 'aria-pressed': String(elegida === o.v), onclick: () => { elegida = o.v; decide(); } }, h('b', { text: opTxt(o) }), cerrada ? h('span', { class: 'y-candado', text: nota }) : fichas(CZ.efecto(nx, o, z()))); }));
          nodos.push(bloque(Q[0], Q[1], ops, ya && h('p', { class: 'y-nota', text: nx === 'contencion' ? 'La marcada es lo más parecido a lo que decidieron en la llamada.' : 'La marcada es lo que ya hicieron con Lupita y Marcos.' }),
            h('div', { class: 'y-fila' }, boton({ texto: 'Decidir', tipo: 'prim', inactivo: !elegida, al: () => { const v = elegida; elegida = null; CZ.decidir(nx, v); K.sonar(TXT[v][0] === 'mal' ? 'clic' : 'bien'); K.pintar(); decide(); abajo.querySelector('.y-hechas')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }), nx === 'correctiva' && !z().validado?.agrav && boton({ texto: 'Ir al tablero de causas', al: () => K.abrir('causas') }))));
        } else nodos.push(h('div', { class: 'y-listo' }, h('h3', { text: ['ods', 'temporizador'].includes(d.correctiva) ? 'Ahora hay que probarla en chico' : 'Ya eligieron' }), h('p', { text: ['ods', 'temporizador'].includes(d.correctiva) ? 'Antes de cambiar toda la línea, escriban con qué número la van a dar por buena.' : 'Esta decisión tiene consecuencias. Las van a ver en el cierre.' }), h('div', { class: 'y-fila' }, ['ods', 'temporizador'].includes(d.correctiva) ? boton({ texto: 'Ir al piloto', tipo: 'prim', al: () => K.abrir('piloto') }) : boton({ texto: 'Ir al control', tipo: 'prim', al: () => K.abrir('control') }))));
        if ((d.hist || []).length) nodos.push(h('div', { class: 'y-fila' }, boton({ texto: 'Volver a decidir desde el principio', tam: 'chico', tipo: 'plano', al: () => { elegida = null; CZ.reiniciarDecisiones(); K.pintar(); decide(); } })));
        abajo.replaceChildren(...nodos);
      }
      matriz(); decide();
    }
  };
}

/* ───────────── 2. El piloto ───────────── */
const A6 = { meta: 0, marcha: 1, analyze: 2, escalar: 3 };
const FB = { analyze: ['ok', 'No le muevan al piloto: regresen a analizar', 'Falta algo que el temporizador solo no cubre.'], marcha: ['mal', 'Cambiar varias cosas a la vez', 'Puede bajar el número, pero nadie va a saber qué funcionó ni si se queda.'], escalar: ['mal', 'Anunciar algo que no cumplió', 'Bajó, pero no llegó a lo que ustedes mismos escribieron.'], meta: ['mal', 'Mover la meta después de ver el dato', 'El número se escribió antes justo para no acomodarlo al resultado.'] };
export function trabajoPiloto(K) {
  const { S } = K, pil = () => (S().pil ??= {});
  return {
    id: 'piloto', etapa: 'ic', titulo: 'Probar en chico', sobre: 'Mejorar', nota: 'El criterio se escribe antes. Después se ve el piloto',
    estado: () => { const p = S().pil || {}; return { hecho: !!p.p2, texto: p.p2 ? 'Cumplió' : p.dec ? 'Falta el segundo piloto' : p.p1 ? 'Falta decidir' : S().criterio ? 'Falta correrlo' : 'Pendiente' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont);
      function pinta() {
        const d = dec(), p = pil(), nodos = [], prueba = ['ods', 'temporizador'].includes(d.correctiva) || p.p1;
        if (!prueba) { cont.replaceChildren(h('div', { class: 'y-falta' }, h('h3', { text: d.correctiva ? 'Esa contramedida no se probó en la línea' : 'Todavía no eligen qué probar' }), h('p', { text: d.correctiva ? 'Pueden volver a decidir, o seguir y ver a dónde los lleva.' : 'Comparen las ideas y elijan una. Aquí se prueba con 200 piezas.' }), h('div', { class: 'y-fila' }, boton({ texto: 'Elegir la contramedida', tipo: 'prim', tam: 'chico', al: () => K.abrir('mejora') })))); return; }
        const cr = S().criterio, lec = h('div', { class: 'y-lectura', 'aria-live': 'polite' });
        if (!p.p1) {
          const a = campo({ id: 'y-cp', etiqueta: 'Piezas con burbuja: menos de', tipo: 'number', min: 0, max: 100, step: .5, valor: cr?.pct ?? '', unidad: '%' }), b = campo({ id: 'y-cd', etiqueta: 'En cuántos días de producción', tipo: 'number', min: 1, max: 30, valor: cr?.dias ?? '', unidad: 'días' });
          nodos.push(bloque('¿Con qué número lo dan por bueno?', 'En su prueba, fuera de la ventana salió 18.75% con burbuja. Dentro, 5%. Una vez que vean el piloto, el criterio ya no se cambia.', h('div', { class: 'y-meta' }, a.el, b.el), h('div', { class: 'y-fila' }, boton({ texto: 'Guardar el criterio y ver el piloto 1', tipo: 'prim', al: async () => {
            const pc = +a.e.value, di = parseInt(b.e.value, 10); if (!(pc > 0) || !(di > 0)) { lec.replaceChildren(lectura('alerta', 'Falta un número', 'Escriban el porcentaje y los días.')); return; } if (pc >= 18.75) { lec.replaceChildren(lectura('alerta', 'Con eso no hay mejora', 'Así está la línea hoy. El criterio debe ser menor.')); return; }
            S().criterio = { pct: pc, dias: di }; K.guardar(); await K.verPiloto(1); p.p1 = 1; K.guardar(); K.pintar(); K.abrir('piloto'); await K.ganar('E15', 'al correr el primer piloto'); } })), lec), h('p', { class: 'y-nota', text: 'Se empieza por lo más sencillo: el temporizador solo, fijo a 6 minutos en los tres turnos.' }));
        } else {
          const g = (x, ok, t, sub) => { const q = piezas(x, 200, { col: 25 }); q.completo(); return h('article', { class: 'y-pil', data: { ok: ok ? '' : null } }, h('header', null, h('h3', { text: t }), h('p', { text: sub })), q.el, h('p', { class: 'y-pil__r' }, h('b', { class: 'cifra', text: num(x / 2) + '%' }), h('span', { text: `${x} de 200 con burbuja` }))); };
          nodos.push(h('p', { class: 'y-criterio' }, 'Su criterio: ', h('b', { text: `menos de ${num(cr.pct, cr.pct % 1 ? 1 : 0)}% en ${cr.dias} ${cr.dias === 1 ? 'día' : 'días'}` }), cr.pct === 6 ? '.' : '. En la planta se acordó menos de 6%.'), h('div', { class: 'y-ab__par' }, g(18, false, 'Piloto 1', 'Temporizador fijo a 6 min'), p.p2 && g(7, true, 'Piloto 2', 'Ventana por temperatura y extractor reparado')));
          if (!p.dec) {
            if (9 < cr.pct) nodos.push(h('div', { class: 'y-lectura' }, lectura('alerta', 'Con su criterio, este piloto pasaría', 'Pero casi una de cada diez piezas sigue saliendo con burbuja. La planta pidió menos de 6%.')));
            nodos.push(bloque('El piloto 1 no cumplió. ¿Qué hacen?', 'Cuenta la primera decisión.', h('div', { class: 'y-ops' }, [['escalar', 'Llevarlo a toda la línea', 'Ya bajó de 18.8% a 9%'], ['meta', 'Ajustar la meta', 'Que sea menos de 10%'], ['marcha', 'Ajustar sobre la marcha', 'Más tiempo, mover el ventilador y cambiar de turno'], ['analyze', 'Regresar a analizar', 'Buscar qué faltó']].map(([v, t, s]) => h('button', { type: 'button', onclick: () => {
              p.dec = v; if (d.correctiva === 'temporizador' && !d.piloto) CZ.decidir('piloto', v); else if (!S().pilotoDecision) S().pilotoDecision = v;
              const a = adh(S); if (a.resp.a6 === undefined) { a.resp.a6 = A6[v]; a.aciertos.a6 = v === 'analyze'; } K.guardar(); K.sonar(v === 'analyze' ? 'bien' : 'clic'); K.pintar(); pinta(); } }, h('b', { text: t }), h('span', { text: s })))), lec));
          } else {
            nodos.push(h('div', { class: 'y-lectura' }, lectura(...FB[p.dec])));
            if (!p.p2) {
              if (d.correctiva === 'ods') nodos.push(bloque('Lo que le faltó al primero', 'Seis minutos alcanzan a 23 °C. En el segundo turno, con casi 29 °C y sin extractor, ya es demasiado. El segundo piloto cambia el tiempo según la temperatura y trae el extractor reparado.', h('div', { class: 'y-fila' }, boton({ texto: 'Ver el piloto 2', tipo: 'prim', al: async () => { await K.verPiloto(2); p.p2 = 1; K.guardar(); K.pintar(); K.abrir('piloto'); await K.ganar('E16', 'al correr el segundo piloto'); } }))));
              else nodos.push(bloque('¿Qué le faltó al temporizador?', 'Vean otra vez la ventana del adhesivo en el segundo turno y elijan la contramedida completa.', h('div', { class: 'y-fila' }, boton({ texto: 'Ver la ventana del adhesivo', tam: 'chico', al: () => K.abrir('ventana') }), boton({ texto: d.correctiva ? 'Volver a decidir' : 'Elegir otra vez', tam: 'chico', tipo: 'prim', al: () => K.abrir('mejora') }), d.correctiva && boton({ texto: 'Seguir así', tam: 'chico', al: () => K.abrir('control') }))));
            } else nodos.push(h('div', { class: 'y-listo' }, h('h3', { text: 'El segundo piloto cumplió: 3.5%' }), h('p', { text: 'Funcionó cinco días. Ahora falta que siga funcionando cuando nadie esté mirando.' }), h('div', { class: 'y-fila' }, boton({ texto: 'Blindar y controlar', tipo: 'prim', al: () => K.abrir('control') }))));
          }
          if (p.p1) nodos.push(h('div', { class: 'y-fila' }, boton({ texto: 'Ver otra vez el piloto 1', tam: 'chico', tipo: 'plano', al: async () => { await K.verPiloto(1); K.abrir('piloto'); } }), p.p2 && boton({ texto: 'Ver otra vez el piloto 2', tam: 'chico', tipo: 'plano', al: async () => { await K.verPiloto(2); K.abrir('piloto'); } })));
        }
        cont.replaceChildren(...nodos.filter(Boolean));
      }
      pinta();
    }
  };
}

/* ───────────── 3. Blindar y controlar ───────────── */
export const FRENTES = [
  ['maq', 'Máquina', 'Don Chuy', [['Temporizador con alarma y extractor en el mantenimiento preventivo', 1], ['Pedirle a cada turno que revise el extractor', 0], ['Comprar otro extractor de repuesto', 0]]],
  ['met', 'Método', 'Paty', [['Avisar el nuevo tiempo en la junta de arranque', 0], ['Nueva revisión de la ODS con la tabla de ventana por temperatura', 1], ['Pegar una hoja a mano junto al reposo', 0]]],
  ['mo', 'Gente', 'Marcos', [['Un curso anual de adhesivos', 0], ['Que Rosa le explique a Beto cuando tenga tiempo', 0], ['Hoja de una página con fotos y entrenamiento a los tres turnos', 1]]],
  ['mat', 'Material', 'Paty', [['Ficha técnica en el área y una persona a cargo del control de cambios', 1], ['Regresar al adhesivo anterior', 0], ['Pedirle a Compras que ya no cambie nada', 0]]]
];
export const blindado = s => FRENTES.filter(([id, , , o]) => o[(s.blindaje || {})[id]]?.[1]).length;
export function trabajoControl(K) {
  const { S } = K;
  return {
    id: 'control', etapa: 'ic', titulo: 'Blindar y controlar', sobre: 'Controlar', nota: 'Cuatro frentes, plan de reacción y las semanas que hagan falta',
    estado: () => { const a = S().adh || {}, b = blindado(S()); return { hecho: !!a.cierre?.ok, texto: a.cierre?.ok ? 'Cerrado con 8 semanas' : a.cierre ? `Cerraron en la semana ${a.cierre.sem}` : a.semanas ? `Semana ${a.semanas} de 8` : b ? `${b} de 4 frentes` : 'Pendiente' }; },
    montar(caja) {
      const cont = h('div', { class: 'y-trab' }); caja.append(cont); let g = null; const d = dec();
      if (d.correctiva !== 'ods' || !S().pil?.p2) {
        const puede = d.correctiva && d.correctiva !== 'ods';
        cont.append(h('div', { class: 'y-falta' }, h('h3', { text: puede ? 'Su contramedida no ha cumplido en un piloto' : 'Todavía no hay una mejora que controlar' }), h('p', { text: puede ? 'Pueden volver a decidir. O pueden cerrar así y ver qué pasa en la planta unas semanas después.' : 'Falta un piloto que cumpla el criterio.' }), h('div', { class: 'y-fila' }, boton({ texto: puede ? 'Volver a decidir' : d.correctiva ? 'Ir al piloto' : 'Elegir la contramedida', tipo: 'prim', tam: 'chico', al: () => K.abrir(d.correctiva === 'ods' ? 'piloto' : 'mejora') }), puede && !d.control && boton({ texto: 'Cerrar así', tam: 'chico', al: () => { CZ.decidir('control', 'semana'); K.pintar(); K.abrir('final'); } })))); return;
      }
      /* blindaje */
      const bl = S().blindaje ??= {}, lb = h('div', { class: 'y-lectura', 'aria-live': 'polite' });
      const fr = h('div', { class: 'y-frentes' }, FRENTES.map(([id, n, quien, ops]) => { const gr = h('div', { class: 'y-opciones', role: 'group', 'aria-label': n }, ops.map(([t], i) => h('button', { type: 'button', 'aria-pressed': String(bl[id] === i), onclick: e => { bl[id] = i; K.guardar(); K.pintar(); lb.replaceChildren(); for (const b of gr.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, h('span', { text: t })))); return h('section', null, h('h4', null, n, h('small', { text: 'Lo cuida ' + quien })), gr); }));
      const revBl = () => { const f = FRENTES.filter(([id]) => bl[id] === undefined), m = FRENTES.filter(([id, , , o]) => bl[id] !== undefined && !o[bl[id]][1]); lb.replaceChildren(f.length ? lectura('alerta', 'Falta un frente', `Todavía no eligen en ${f.map(x => x[1].toLowerCase()).join(' y ')}.`) : m.length ? lectura('alerta', `${4 - m.length} de 4 aguantan`, `Vuelvan a ver ${m.map(x => x[1].toLowerCase()).join(' y ')}: ¿eso sigue funcionando si la persona cambia o se le olvida?`) : lectura('ok', 'Los cuatro frentes aguantan', 'Ninguno depende de la memoria de una persona.')); K.sonar(m.length || f.length ? 'clic' : 'bien'); };
      cont.append(bloque('Blinden la mejora en cuatro frentes', 'Escojan en cada uno lo que seguiría funcionando aunque cambie la gente.', fr, h('div', { class: 'y-fila' }, boton({ texto: 'Revisar los cuatro frentes', al: revBl })), lb));
      /* plan de reacción */
      const pl = S().plan ??= {}, F = [['senal', '¿Qué señal lo activa?', 'Un número y cada cuánto se revisa'], ['accion', '¿Qué hacen ese mismo día?', 'Qué se revisa primero'], ['escala', 'Si no baja, ¿a quién le avisan y cuándo?', 'Puesto y plazo'], ['dueno', '¿Quién lo cuida?', 'Una persona, no un área']];
      cont.append(bloque('Escriban su plan de reacción', 'Para el día en que el número se salga. Más vale tenerlo antes.', h('div', { class: 'y-plan' }, F.map(([k, t, a]) => campo({ id: 'y-pl-' + k, etiqueta: t, valor: pl[k], ayuda: a, al: v => { pl[k] = v.trim(); K.guardar(); } }).el))));
      /* semanas */
      const zona = h('div', { class: 'y-graf' }), kp = h('div', { class: 'y-cifras' }), acc = h('div', { class: 'y-fila' }), lec = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), fin = h('div', { class: 'y-trab' });
      cont.append(bloque('Las semanas después del cambio', 'Scrap por burbuja en L2, en miles de dólares por semana. Antes del cambio andaba en 2.20 y la meta es 1.10.', zona, kp, acc, lec), fin);
      const A = ADH.ANTES, D = ADH.DESPUES, planListo = () => (pl.senal || '').length > 3 && (pl.accion || '').length > 3;
      function semanas(anima = false) {
        const a = adh(S), n = a.semanas || 0, ult = D[n - 1], prom = n ? D.slice(0, n).reduce((x, y) => x + y, 0) / n : 0, alta = n && ult > ADH.META, ok = a.cierre?.ok;
        const datos = [...A.map((y, i) => ({ y, etiqueta: 'Antes, semana ' + (i + 1) })), ...D.slice(0, n).map((y, i) => ({ y, etiqueta: 'Semana ' + (i + 1) }))];
        g?.destruir(); zona.replaceChildren(); g = crearGrafica('corrida', zona, { titulo: 'Scrap por burbuja, por semana', unidad: 'mil USD', decimales: 1, centro: false, objetivo: ADH.META, nEsperado: 13, alto: 250, sinTabla: true, animar: anima, datos, ...(n ? { fases: [{ desde: 1, nombre: 'Antes' }, { desde: 6, nombre: 'Después' }] } : {}) });
        kp.replaceChildren(cifra(n + ' de 8', 'semanas'), n && cifra(num(ult), 'la última', alta ? 'mal' : 'ok'), n && cifra(num(prom, 2), 'el promedio'));
        acc.replaceChildren(!ok && n < 8 && boton({ texto: n ? 'Ver la siguiente semana' : 'Ver la primera semana', tipo: 'prim', al: async () => { a.semanas = n + 1; if (a.cierre && !a.cierre.ok) a.cierre = null; K.guardar(); K.pintar(); semanas(true); if (a.semanas === 8) await K.ganar('E17', 'al completar las ocho semanas'); } }), !ok && n > 0 && boton({ texto: 'Cerrar el proyecto aquí', tipo: n === 8 ? 'prim' : undefined, al: cerrar }));
        const l = []; if (alta && !ok) l.push(planListo() ? lectura('info', `La semana ${n} se pasó de la meta. Toca su plan`, `Ustedes escribieron: ${pl.accion}`) : lectura('alerta', `La semana ${n} se pasó de la meta`, 'No hay plan de reacción escrito. ¿Quién se entera y qué hace?')); else if (n === 1 && !ok) l.push(lectura('info', 'La primera semana salió muy bien', '¿Con esto ya cierran?'));
        if (a.cierre && !ok) l.push(lectura('mal', `Cerraron en la semana ${a.cierre.sem}`, a.cierre.sem < 5 ? 'La semana 5 subió a 1.5 y ya nadie la estaba mirando.' : 'Faltaron semanas para saber si se sostiene. Vean las que siguen.'));
        lec.replaceChildren(...l); final();
      }
      function cerrar() {
        const a = adh(S), n = a.semanas, ok = n >= 8; if (ok && !planListo()) { lec.replaceChildren(lectura('alerta', 'Falta el plan de reacción', 'Escriban por lo menos la señal y lo que hacen ese día. Sin eso, la siguiente semana mala nadie la atiende.')); return; }
        a.cierre = { sem: n, ok }; if (a.resp.cierre === undefined) { a.resp.cierre = n; a.aciertos.cierre = ok; } else if (ok) a.aciertos.cierreFinal = true;
        const v = ok ? 'spc' : 'semana', dd = dec(); if (dd.control !== v) { dd.hist = (dd.hist || []).filter(x => x.id !== 'control'); CZ.decidir('control', v); } K.guardar(); K.sonar(ok ? 'bien' : 'clic'); K.pintar(); semanas();
      }
      let puesto = '';
      function final() {
        const a = adh(S), n = a.semanas || 0, k = [n >= 5, !!a.cierre?.ok].join(); if (k === puesto) return; puesto = k; const nodos = []; if (n >= 5) nodos.push(pregunta(K, QS.a7));
        if (a.cierre?.ok) {
          const m = S().ganancia ??= {}, r = h('div', { class: 'y-lectura', 'aria-live': 'polite' }), c = campo({ id: 'y-bc', etiqueta: 'Beneficio al año', tipo: 'number', step: .1, valor: m.ben ?? '', unidad: 'mil USD' });
          const ver = nuevo => { const v = +c.e.value; if (!c.e.value) { c.e.focus(); return; } m.ben = v; m.ok = Math.abs(v - 56.9) <= .6; K.guardar(); r.replaceChildren(m.ok ? lectura('ok', 'Por cada dólar regresan diez', 'Son 56.9 mil USD al año contra 5.7 de costo: quedan 51.2 mil. Finanzas lo tiene que validar.') : lectura('alerta', 'Revisen la cuenta', 'Línea base menos promedio después, por 50 semanas.')); if (nuevo) K.sonar(m.ok ? 'bien' : 'clic'); };
          nodos.push(bloque('¿Valió la pena?', 'Bajó de 2.20 a 1.06 por semana, 52% menos. El año tiene 50 semanas de producción y la contramedida costó 5.7 mil USD.', h('div', { class: 'y-fila y-fila--campo' }, c.el, boton({ texto: 'Revisar la cuenta', tam: 'chico', al: () => ver(true) })), r), h('div', { class: 'y-listo' }, h('h3', { text: 'Cerraron con evidencia' }), h('p', { text: 'Ocho semanas, dos de ellas arriba de la meta y atendidas con su plan.' }), h('div', { class: 'y-fila' }, boton({ texto: 'Pedir el sello de mejorar y controlar', icono: 'sello', tam: 'chico', al: () => K.sello('ic') }), boton({ texto: 'Armar el A3', tam: 'chico', tipo: 'prim', al: () => K.abrir('a3') })))); if (m.ben) ver(false);
        }
        fin.replaceChildren(...nodos);
      }
      semanas(true); return () => g?.destruir();
    }
  };
}
