# Interfaz sobre la escena (HUD)

Lo que flota sobre la planta 3D de los tres casos: barra, paneles, puntos, etiquetas, decisión, entrevista, cine, evidencias, libreta, sellos, avisos y controles.

| Archivo | Qué trae |
| --- | --- |
| `css/kit.css` | Todos los estilos. Solo usa los tokens de `css/tokens.css`. |
| `js/kit/hud.js` | Módulo ES. `crearHud(mundo)` y los controles sueltos. |
| `js/kit/datos.js` | `leerPrivado`, lector de CSV y azar con semilla. |
| `kit_hud.html` | Galería viva. Ábranla para ver cada componente y copiar su uso. |

La galería se abre en `kit_hud.html`. Parámetros: `?demo=<id>`, `?nivel=green|black`, `?limpio=1` (sin el menú), `?quieto=1` (sin movimiento), `?registro=1` (carga el registro real en una mesa de ensayo y al salir regresa el almacenamiento a como estaba).

## 1. Esqueleto de una página de caso

```html
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/kit.css">
<canvas id="escena" tabindex="0"></canvas>
<script src="js/registro.js"></script>
<script type="module">
import { crearMundo } from './js/kit/motor.js';
import { crearHud } from './js/kit/hud.js';
import { leerPrivadoJSON } from './js/kit/datos.js';

DM_REG.config({ caso: 'green' });
const mundo = crearMundo({ lienzo: '#escena' });
const hud = crearHud(mundo, { nivel: 'green' });

const carga = hud.carga({ titulo: 'La visera que suena', pista: 'Abriendo la planta' });
const historia = await leerPrivadoJSON('historia_green.json');
if (!historia) { carga.error(); throw new Error('sin datos'); }   // «No hay datos del caso. Abran el enlace de la sesión»
carga.avance(0.6, 'Repartiendo el expediente');

const barra = hud.barra({ caso: historia.titulo, lugar: 'Gemba', reloj: { hora: '16:12' },
  mision: { sobre: 'Misión', texto: 'Caminen la planta y revisen los 6 puntos', hecho: 0, total: 6 } });
const exp = hud.expediente({ evidencias: historia.evidencias, caja: 'Green' });
const lib = hud.libreta({ alIr: (punto) => camara.ir(punto.id) });
const som = hud.sombras({});
const med = hud.medidoresCaso({ cliente: 'el cliente', valores: { gasto: 0, dias: 0, confianza: 60, riesgo: 40 } });
hud.pausa.config({ alPausar: (on) => mundo.pausar(on), salirA: 'academia.html', caso: historia.titulo });
hud.sellos.config({ alPausar: (on) => mundo.pausar(on) });
await carga.lista();
</script>
```

- `crearHud(mundo, { nivel, raiz, pagina })`. `mundo` puede ser `null` en páginas sin 3D. Del motor solo se usan `proyectar`, `alCuadro` y `lienzo`.
- `pagina: false` evita que el HUD toque `<html>` (tamaño de letra, fondo, sin scroll). Úsenlo si su página ya tiene su propio marco.
- La barra, la mesa, los sellos y las evidencias se llenan solos desde `DM_REG` si está cargado.
- `hud.destruir()` quita todo y suelta los oyentes.

## 2. Reglas que ya resuelve el HUD

- Teclado: Tab recorre barra, puntos y botones; Enter o espacio activan; Esc cierra lo de arriba o abre la pausa; flechas en grupos (opciones, personas, menú, rejilla del expediente); A, B, C, D eligen en una decisión. El foco se ve en amarillo y regresa a donde estaba al cerrar.
- Movimiento reducido: con `prefers-reduced-motion` o el interruptor «Reducir movimiento» de la pausa (`html.k-quieto`) no hay recorridos, pulsos ni esperas largas. `quieto()` lo dice a su código.
- Redacción: los textos del HUD ya hablan de «ustedes» a la mesa. `pulir(texto, { corto })` limpia « · », rayas largas y mayúsculas sostenidas de textos de datos.
- Capas: la escena queda visible. Los paneles van en zonas del borde; lo que pausa la escena avisa con `alPausar(true|false)`.
- Lectores de pantalla: `hud.decir(texto)` anuncia en una región viva. Los componentes ya lo llaman.

## 3. Barra del caso

```js
const barra = hud.barra({
  caso: 'La visera que suena', lugar: 'Gemba, línea 2',
  reloj: { hora: '16:12' },          // o minutos desde las 0:00
  turnos: [6, 14, 22],               // hora de inicio de cada turno (supuesto por omisión)
  mision: { sobre: 'Misión', texto: 'Revisen los 6 puntos', hecho: 2, total: 6 },
  mesa: { nombre: 'Mesa 2', personas: [{ nombre: 'Ana' }] },   // si falta, DM_REG.mesa()
  salirA: 'academia.html',           // o alSalir()
  alExpediente, alPedirSello, alPausa, expediente: false       // todos opcionales
});
barra.reloj('22:05');                // al cruzar de turno cambia de color y lo anuncia
barra.reloj(14 * 60 + 30, 2);        // minutos y turno forzado
barra.mision({ hecho: 3 });          // avanza; barra.mision(null) la quita
barra.mesa({ nombre, personas });
barra.expediente(4, 18, true);       // cuenta del botón; true hace el destello de premio
```

La tira de siete sellos de la barra abre el detalle de sellos. La hora del reloj de planta es la que fecha las notas de la libreta.

## 4. Paneles, tarjeta de hallazgo y detalle lateral

Zonas: `izq-arriba`, `izq-abajo`, `centro-arriba`, `centro-abajo`, `der-arriba`, `der-abajo`.

```js
const p = hud.panel({ zona: 'izq-arriba', sobre: 'Pista del coach', titulo: 'Busquen qué cambia en el 2.º turno',
  texto: 'Cada punto guarda algo que se ve y algo que alguien dice.', acento: 'amarillo', cerrable: true,
  cifra: { valor: '25.2 %', tono: 'mal' }, avance: 0.4, nodo: miNodo,
  acciones: [{ texto: 'Ver el punto', al: () => {} }], superficie: 'vidrio' /* o 'papel' */ });
p.poner({ titulo, texto, cifra, avance });  p.golpe();  p.cerrar();

const d = hud.detalle({ lado: 'der', alto: 'auto' /* o 'lleno' */, sobre: 'Estación 50', titulo: 'Laminadora 2',
  nodo, acciones: [{ texto: 'Seguir en la planta', al: () => d.cerrar() }], alCerrar });
d.titulo('Otro');  d.acciones([...]);  d.abierto();  d.cerrar();  d.cuerpo;   // nodo para pintar

const r = await hud.hallazgo({ n: 3, lugar: 'estación 50', titulo: 'Laminadora 2',
  observacion: 'El rodillo pasa una vez por pieza. No hay reloj a la vista.',
  dice: { quien: 'Operadora', texto: 'Yo lamino cuando siento que ya está listo.' },
  correcta: 'opinion', porque: { opinion: '«Sentir» no se puede medir.', hecho: 'Es lo que ella cree, no un dato.' },
  punto: { id: 'lam2', nombre: 'Laminadora 2' } });
// r = { respuesta: 'hecho'|'opinion'|null, acierto: true|false|null }
```

`hallazgo` pregunta «¿Es un hecho o una opinión?», da la retroalimentación y ofrece «Anotar en la libreta» (si hay libreta, la nota queda ligada al punto). Registra el hallazgo en la bitácora.

## 5. Puntos de la escena y etiquetas ancladas

`ancla` acepta lo mismo que `mundo.proyectar`: un `Object3D`, un `Vector3` o `[x, y, z]`.

```js
const pt = hud.punto({ ancla: prensa, n: 1, titulo: 'Prensa', estado: 'nuevo',   // 'nuevo' | 'visto' | 'importante'
  rotulo: false, al: (ctrl) => abrir(ctrl), alEnfocar: (ctrl) => camara.mirar(prensa) });
pt.estado('visto');  pt.titulo('Prensa 2');  pt.ancla(otro);  pt.enfocar();  pt.quitar();

const e = hud.etiqueta({ ancla: rosa.cabeza, texto: '61 °C', sub: 'Laminadora 2', cifra: true,
  tono: 'tinta' /* 'rojo' | 'amarillo' | 'verde' | 'papel' */, lado: 'auto', dist: 88, linea: true });
e.texto('63 °C', 'Laminadora 2');  e.tono('rojo');  e.golpe();  e.quitar();

hud.anclar(miNodo, { ancla, lado: 'arriba', dist: 44 });   // cualquier nodo propio, con el mismo acomodo
```

- Los puntos son botones reales: entran al orden de Tab y, si quedan fuera de cuadro con el foco, se pegan al borde con una flecha.
- Las etiquetas no se enciman entre sí, esquivan paneles, misión y muelle, y no se salen de la pantalla. Los puntos siempre quedan encima de las etiquetas.
- Un punto que cae debajo de un panel queda tapado: acomoden la cámara o la zona del panel.

## 6. Medidores de recursos

```js
const med = hud.medidoresCaso({ cliente: 'Aurora', valores: { gasto: 12, dias: 3, confianza: 55, riesgo: 30 }, max: { gasto: 100 }, zona: 'der-arriba' });
med.cambiar({ gasto: +40, dias: +4, confianza: +2, riesgo: -20 });   // anima la barra y muestra el delta
med.valor('gasto');  med.valores();  med.poner('dias', 7);  med.cerrar();

hud.medidores({ titulo: 'Línea', items: [{ id: 'scrap', nombre: 'Scrap', valor: 8, max: 20, sube: 'mal', icono: 'riesgo', val: (v) => v + ' %' }] });
```

Durante una decisión el panel de medidores se muda solo a la decisión y regresa al cerrar.

## 7. Decisión de la mesa

```js
const r = await hud.decision({
  id: 'lote', sobre: 'Decisión 2 de 5', quien: { nombre: 'Ing. Salazar', linea: 'El cliente quiere respuesta hoy.', color: '#c33' },
  pregunta: '¿Qué hacen con el lote que ya está en el almacén?',
  opciones: [   // de 2 a 4
    { id: 'a', titulo: 'Inspeccionar todo el lote', texto: 'Dos inspectores revisan pieza por pieza.', costo: { gasto: 18, dias: 2, confianza: 6, riesgo: -10 },
      consecuencia: { titulo: 'Contienen, no resuelven', texto: 'El lote sale limpio. La causa sigue ahí.', calidad: 'media' } },
    { id: 'c', titulo: 'Detener y buscar la causa', costo: { gasto: 40, dias: 4 }, consecuencia: { titulo: 'Duele hoy, sirve mañana', texto: '...', calidad: 'buena' } },
  ],
  medidores: med,                         // aplica el costo de la opción elegida
  alPausar: (on) => mundo.pausar(on),
  // votantes: ['Ana', 'Beto'] (si falta, las personas de DM_REG.mesa()); voto: false para elegir sin voto
  // consecuencia: async (opcion, resumen) => ({ titulo, texto, calidad }); consecuencia: false si la escena la actúa
});
// r = { id, opcion, votos: { nombre: id }, conteo: { id: n }, unanime, empate, rondas }
```

Flujo: leer y discutir, voto secreto por turnos (el foco no delata el voto), revelación con las fichas volando a su opción, «Tomar esta decisión» o «Votar otra vez», empate que se resuelve platicando, y la consecuencia con el costo. La decisión queda en la bitácora con texto legible.

## 8. Entrevista

```js
const ent = hud.entrevista({
  personaje: { id: 'rosa', nombre: 'Rosa', rol: 'Operadora de laminado, 2.º turno', color: '#d33', ancla: rosa.cabeza },
  confianza: { valor: 1, max: 4, umbral: 3 },
  apertura: { titulo: 'Rosa está en su estación', texto: 'Si confía en ustedes, cuenta lo que ve.' },
  opciones: [{ id: 'q1', texto: '¿Cómo preparas el adhesivo al empezar el turno?', tipo: 'abierta' },
             { id: 'q3', texto: '¿Quién dejó pasar las piezas?', tipo: 'culpa' }],   // tipos: abierta, cerrada, culpa, evidencia
  libre: true, mostrarTipo: 'despues' /* por omisión; 'siempre' enseña el tipo antes de preguntar */,
  alPreguntar: async ({ id, texto, tipo, libre, n }) => ({
    lineas: ['Llego, reviso la mezcla y espero a que la máquina caliente.'],
    confianza: 2, lectura: { titulo: 'Se abrió', texto: 'Una pregunta abierta deja que cuente.', tono: 'ok' },
    evidencias: ['E07'], por: 'al pedirle a Rosa el registro' /* , opciones: nuevas, fin: true */ }),
  alDecir: (texto, pj) => voz.decir(pj.id, texto),      // opcional: voz del sistema
  alTerminar: (resumen) => {} });
const resumen = await ent.fin;   // { personaje, preguntas, rubrica: { abierta, sinCulpa, evidencia, seguimiento }, puntos (0 a 4), confianza }
```

Pinta la placa del personaje sobre su cabeza con su confianza, las opciones con su tipo, el texto libre (se clasifica con `clasificarPregunta` o con su `clasificar`), los subtítulos de la respuesta y, al terminar, la rúbrica: pregunta abierta, sin buscar culpable, pide evidencia, da seguimiento. Las evidencias que devuelva `alPreguntar` se ganan con su ceremonia.

## 9. Subtítulos y cine

```js
await hud.subtitulo({ quien: 'Rosa', texto: 'Ya van tres en esta hora.', color: '#d33' });   // la promesa acaba al terminar de leerse; clic la adelanta
hud.subtitulo(null);

hud.cine.entrar({ rotulo: 'Planta 3, línea 2', sub: 'Martes, 4:12 p.m.', alSaltar: () => saltar(), bandas: true });
await hud.cine.titulo({ sobre: 'Yellow', titulo: 'La burbuja del DP-220', sub: 'Tres devoluciones en tres semanas', dur: 3600 });
hud.cine.rotulo('Almacén', 'Lote 2214');   hud.cine.rotulo(null);
hud.cine.salir();   hud.cine.activo();
```

Con el cine del kit 3D (que no dibuja nada) basta con esto:

```js
const cine = crearCine(mundo, { actores, voz, sonido,
  ...hud.cine.manejadores({ saltar: () => cine.saltar(), colores: { rosa: '#d33' }, medidores: med }) });
```

`manejadores` devuelve `alInicio`, `alFin`, `alRotulo`, `alLinea` y `alDecision` ya conectados: esconde la barra, pone «Saltar la escena» (Esc), pinta rótulo y subtítulo, y abre la decisión del HUD con voto secreto (devuelve el `id` elegido). Por omisión las franjas las pinta el motor (`bandas: true` si las quieren del HUD) y la consecuencia la actúa la escena (`consecuencia` para mostrar la del HUD). Las opciones del cine `{ id, texto, nota }` se leen como título y texto; pueden agregarles `costo`.

## 10. Evidencias y expediente

```js
const exp = hud.expediente({ evidencias: { E10: { titulo, origen, texto } }, ganadas: ['E01'], caja: 'Green',
  grupos: [{ nombre: 'Definir y medir', ids: ['E01', 'E02'] }], alAbrir: (cod) => {}, alGanar: (cod) => {} });
exp.abrir();  exp.abrir('E10');  exp.cerrar();  exp.alternar();  exp.tiene('E10');  exp.ganadas();  exp.faltan();

await hud.evidencia.ganar('E10', { por: 'al preguntarle a mantenimiento por el extractor' });
// tarjeta que cae, «Ganaron la evidencia E10» y el aviso «Saquen la tarjeta E10 de su caja.»
hud.evidencia.tarjeta('E10', { tam: 'carta' });   // el nodo de la tarjeta, para usarlo en otro lado
```

- `ganar` guarda la evidencia con `DM_REG.registrarEv([cod], 'caso')`. No la registren otra vez desde el caso.
- Si el facilitador entrega una evidencia desde su tablero, la ceremonia sale sola en la mesa.
- La tarjeta de pantalla sigue la anatomía de la de papel: franja roja con el código, título, origen en gris, texto corto, esquina cortada y pie «Caja Green, tarjeta 10 de 18». `tarjetaEvidencia(d, { tam, crudo })` la arma suelta.
- La caja de mesa tiene sus propias reglas de texto en `materiales/caja.js` (`DM_CAJA.partirTexto`, `origen`, `titulo`). El HUD no las llama: usa `pulir`. Si quieren que pantalla y papel se lean idéntico, pasen los textos ya formados con `DM_CAJA` y `crudo: true`. Unificarlo queda pendiente (ver el reporte).

## 11. Libreta de gemba

```js
const lib = hud.libreta({ notas: [], alIr: (punto, nota) => camara.ir(punto.id), alCambiar: (notas) => guardar(notas) });
lib.anotar({ texto: 'La torreta del extractor está en rojo.', tipo: 'hecho', punto: { id: 'ext', nombre: 'Extractor' }, quien: 'Marta' });
lib.abrir();  lib.cerrar();  lib.alternar();  lib.notas();
```

Cada nota se marca como hecho u opinión, se liga a un punto («Ver en la planta») y se filtra. Lo que falte por clasificar se dice arriba. Las notas van a la bitácora como `nota`.

## 12. Sellos

```js
hud.sellos.config({ alPausar: (on) => mundo.pausar(on), alCambiar: (estados) => {}, alPedir: (id, explica) => {},
  requisitos: { gemba: [{ texto: 'Visitaron los 6 puntos', ok: true }] } });   // si faltan, las revisiones de DM_REG
hud.sellos.pedir();            // el sello en curso; o pedir('gemba')
hud.sellos.abrir('gemba');     // detalle sin pedir
hud.sellos.estado();           // { gemba: { estado, explica, nota, por, hora, revisiones }, ... }
hud.sellos.actual();           // id del sello en curso
```

- Orden: `llamada`, `junta`, `gemba`, `dm`, `analyze`, `ic`, `cierre`. Estados: `pendiente`, `curso`, `pidio`, `sellado`, `devuelto`.
- «Pedir sello» muestra lo que va a revisar el facilitador, pide elegir quién lo explica (sugiere a quien menos ha explicado, con `DM_REG.sugerirExplica`) y llama `DM_REG.pedirSello(id, { explica })`.
- El HUD escucha `DM_REG.alCambiar`: cuando el facilitador sella, cae el sello en pantalla; cuando lo devuelve, sale el aviso con «Ver la nota» y el botón cambia a «Volver a pedir».
- El registro manda. `hud.sellos.poner(id, estado, { explica, nota, por, hora, silencio })` fuerza un estado local: solo para ensayos o páginas sin registro.
- Con el HUD cargado, los avisos propios del registro (`.dmreg-aviso`) se ocultan para no decir lo mismo dos veces. El panel del registro se abre desde la pausa y desde el diálogo de sellos.

## 13. Avisos, modal, pausa, carga, vacío y error

```js
hud.aviso('Anotado en la libreta');
const a = hud.aviso({ titulo: 'Les quedan 10 minutos', texto: 'Faltan 4 puntos.', tono: 'alerta' /* ok | mal | info */, dur: 0, accion: { texto: 'Ver', al } });  a.cerrar();

const m = hud.modal({ titulo: '¿Cerrar el gemba?', texto: 'Les faltan 4 puntos.', cerrable: true,
  acciones: [{ texto: 'Seguir en la planta', tipo: 'prim', valor: false }, { texto: 'Cerrar el gemba', valor: true }] });
const cerrar = await m.fin;

hud.pausa.config({ alPausar, salirA: 'academia.html', caso: 'Green, la visera que suena',
  sonido: { valor: true, al: (on) => {} }, voz: { valor: true, al: (on) => {} }, extras: [{ texto: 'Repetir la escena', icono: 'reiniciar', al }] });
hud.pausa.abrir();  hud.pausa.cerrar();  hud.pausa.alternar();  hud.pausa.abierta();

const c = hud.carga({ titulo: 'La visera que suena', pista: 'Abriendo la planta' });
c.avance(0.5, 'Cargando la línea');  await c.lista();  c.error({ detalle: 'No se pudo leer privado/historia.json' });

hud.error();                              // «No hay datos del caso. Abran el enlace de la sesión»
hud.estado({ icono: 'info', titulo, texto, detalle, acciones: [...] });
vacio({ icono: 'libreta', titulo: 'La libreta está vacía', texto: 'Anoten lo que ven.', accion: { texto: 'Ir a la planta', al } });   // nodo
```

## 14. Tablero de sombras y muelle

```js
const som = hud.sombras({ dominadas: ['hechos'] });     // niveles: ['yellow', 'green', 'black'] para ver los tres
som.colgar('pareto');     // animación «Herramienta dominada», cuelga la silueta y lo anota en la bitácora
som.abrir();  som.dominadas();

hud.muelle.poner({ id: 'mapa', icono: 'ubicacion', texto: 'Mapa', cuenta: 2, al: () => {} });   // botón propio abajo a la izquierda
hud.muelle.quitar('mapa');
```

Las herramientas de cada nivel están en `HERRAMIENTAS` (exportado). Pueden pasar otras con `herramientas: { green: [{ id, nombre }] }`.

## 15. Controles sueltos

Se importan de `hud.js` o se toman de `hud.ctl`. Funcionan sobre vidrio y sobre papel (`class="k-vidrio"` o `class="k-papel"` en el contenedor).

```js
import { boton, segmentos, deslizador, perilla, interruptor, pasos, tiraSellos, tarjetaEvidencia, vacio, ico, h, pulir, quieto } from './js/kit/hud.js';

boton({ texto: 'Pedir sello', icono: 'sello', tipo: 'prim' /* ok | luz | plano */, tam: 'grande' /* chico */, tecla: 'Esc', cuenta: '4 de 18', al, href });
const s = segmentos({ etiqueta: 'Turno', opciones: [{ id: 1, texto: '1.er turno' }, { id: 2, texto: '2.º turno' }], valor: 2, al: (id) => {} });   // s.el, s.valor(), s.poner(id)
const d = deslizador({ etiqueta: 'Temperatura de platina', min: 40, max: 80, paso: 1, valor: 68, unidad: '°C', zona: { de: 58, a: 66 }, marcas: [40, 60, 80], al, alSoltar });
const p = perilla({ etiqueta: 'Presión del rodillo', min: 2, max: 6, paso: 0.1, valor: 4.8, unidad: 'bar', al });
const i = interruptor({ etiqueta: 'Extractor', sub: 'Área de adhesivo', valor: false, al: (on) => {} });
const f = pasos({ pasos: ['Ajustar', 'Correr', 'Medir', 'Decidir'], actual: 0 });   // f.ir(2), f.actual()
tiraSellos(hud.sellos.estado(), { grande: true });   // nodo
ico('libreta');                                       // SVG en trazo; nombres en ICONOS
h('div', { class: 'x', data: { tono: 'ok' }, onclick }, 'texto', otroNodo);   // creador de nodos
```

Clases útiles en su propio marcado: `k-chip` (`data-tono="ok|alerta|mal|info|neutro|nivel"`), `k-lista` (`li[data-ok="si|no"]`), `k-campo`, `k-btn`, `k-sr` (solo lectores de pantalla).

## 16. `js/kit/datos.js`

```js
import { leerPrivado, leerPrivadoJSON, leerPrivadoCSV, leerCSV, columna, azar } from './js/kit/datos.js';

const txt = await leerPrivado('mediciones.csv', 'privado/mediciones.csv');   // texto o null. Primero DM_SYNC.leerCaso, luego privado/
const historia = await leerPrivadoJSON('historia_green.json');               // objeto o null
const filas = await leerPrivadoCSV('mediciones.csv');                        // [{ col: valor }] o null
const t = leerCSV(texto, { numeros: true });   // separador , ; o tabulador; comentarios con #; comillas; coma decimal con ;
t.columnas;  t.comentarios;  columna(t, 'torque', { numeros: true });

const r = azar('mesa-2|corrida-3');            // misma semilla, mismos números
r.sig();  r.entre(2, 6);  r.entero(1, 10);  r.suerte(0.2);  r.normal(5, 2);  r.elegir(lista);  r.barajar(lista);  r.rama('ruido');
```

Si un dato no está en `privado/`, `leerPrivado` devuelve `null`: muestren `hud.error()` o marquen el dato como pendiente. No lo inventen.

## 17. Qué registra el HUD en la bitácora

| Qué | Tipo | Cuándo |
| --- | --- | --- |
| Decisión con opción y votos | `decision` | Al tomarla |
| Hallazgo clasificado | `hallazgo` | Al clasificar hecho u opinión |
| Preguntas y cierre de entrevista | `entrevista` | En cada pregunta y al terminar |
| Notas de la libreta y herramienta dominada | `nota` | Al anotar o colgar |
| Evidencia ganada | `evidencia` | Con `registrarEv` |

Las mediciones no las registra el HUD: son de `DM_REG.medicion` desde el kit de medición.

## 18. Decisiones de diseño y supuestos

- Sin `backdrop-filter`: el vidrio usa `--vidrio-f`. Rinde igual en las laptops de la sala.
- Las capas (`k-capa--anclas`, `hud`, `panel`, `modal`, `cine`, `aviso`) son fijas e independientes; el contenedor `.k-hud` no crea caja.
- Variables locales `--k-*` derivadas de los tokens con `color-mix` (tonos claros de rojo, verde y azul sobre vidrio, color de cada turno, velo). Están al inicio de `kit.css` por si conviene subirlas a `tokens.css`.
- El tamaño de letra de la página escala con el ancho (de 16 a 19 px) para que a 1920 no se vea vacío.
- Supuesto: turnos de 6 a 14, 14 a 22 y 22 a 6. Se cambia con `turnos` en la barra.
- Supuesto: las herramientas del tablero de sombras por nivel (`HERRAMIENTAS`) salen de la propuesta de la academia; confirmen la lista con el dueño.
- La galería usa el caso Yellow, que es ficticio, y nombres de mesa inventados.
