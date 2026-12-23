# Registro de la mesa, tablero del facilitador y seguimiento en plantas

Regla del producto: el registro digital manda. Si no está en el registro, no cuenta.

Este documento explica cómo usar `js/registro.js` desde la página de un caso, qué datos guarda, cómo viajan al tablero y cómo un caso nuevo (Green, Black) declara sus revisiones automáticas.

## Qué archivos hay

| Archivo | Qué hace |
| --- | --- |
| `js/registro.js` | `window.DM_REG`. Personas de la mesa, bitácora con hora, siete sellos y el panel «Registro» que ve la mesa. |
| `tablero.html`, `css/tablero.css` | Tablero del facilitador. |
| `js/tablero/base.js` | `window.DM_TB`. Utilidades, fotos reducidas y las cuatro entregas del seguimiento. |
| `js/tablero/almacen.js` | `window.DM_ALMACEN`. Dónde se guarda el seguimiento. Adaptadores intercambiables. |
| `js/tablero/xlsx.js` | `window.DM_XLSX`. Escribe el Excel sin bibliotecas. |
| `js/tablero/tablero.js` | `window.DM_TAB`. Matriz de mesas y sellos, placa «Por corroborar», detalle de mesa, pruebas, evidencias, sesión. |
| `js/tablero/guia.js` | Guía en vivo: etapa, cronómetro, qué sigue, cuándo cortar y «Ver la respuesta». |
| `js/tablero/seguimiento.js` | Vista «Plantas»: 12 personas, 4 entregas, 30 días. |
| `js/tablero/descargas.js` | Excel, expediente por mesa y por persona, respaldo. |
| `js/tablero/ejemplo.js` | Sala y seguimiento de ejemplo con nombres inventados. |
| `mi1x1.html`, `js/tablero/mi1x1.js` | Página de cada persona para subir sus cuatro entregas. |

No se usa ningún servicio externo nuevo. Las llaves, el PIN y la seguridad no se tocaron: la sesión en vivo se sigue abriendo donde siempre.

## Cómo se usa en la página de un caso

Carga el script y dile qué caso es. Con eso la mesa ya tiene registro, aunque no haya conexión.

```html
<script src="js/registro.js?v=1"></script>
<button data-dm-reg="abrir">Registro <span data-dm-reg="cuenta">0 de 7</span></button>
<script>
  DM_REG.config({ caso: "green" });
</script>
```

- Cualquier elemento con `data-dm-reg="abrir"` abre el panel del registro. Cualquier elemento con `data-dm-reg="cuenta"` muestra «N de 7».
- Si la página se abrió con el enlace de una sesión (`#s=...`), el registro carga `js/sync.js` y se conecta solo. Si tu página necesita `DM_SYNC` desde el arranque, cárgalo tú antes de `registro.js`.
- `index.html` (Yellow actual) usa `conectar: false` porque ahí la conexión ya la hace `js/app.js`.

### Opciones de `DM_REG.config`

| Opción | Qué es |
| --- | --- |
| `caso` | `"yellow"`, `"green"` o `"black"`. Cada caso tiene su propio registro por mesa. |
| `mesa` | Texto o función que devuelve el nombre de la mesa. Si no se da, el registro lo pregunta en su panel. |
| `estado` | Objeto o función que devuelve el estado del caso. Se pasa a las revisiones automáticas. |
| `etapa` | Función que devuelve la etapa que la mesa tiene en pantalla. Acepta `apertura` como `llamada`. |
| `conectar` | `false` si la página ya conecta la sesión por su cuenta. |

## Registrar lo que hace la mesa

La bitácora solo crece. Cada registro queda con número, hora y el sello al que pertenece.

```js
DM_REG.evento("decision", { que: "Contención", valor: "Aislar el lote 2214", quien: "Karla" });
DM_REG.evento("hallazgo", { txt: "El rollo se cambia sin purgar la línea", sello: "gemba" });
DM_REG.evento("entrevista", { con: "Operador del turno 2", pregunta: "¿Cuándo empezó?" });

DM_REG.medicion({ instrumento: "Cronómetro", objetivo: "Carrito entre estación 30 y 50",
                  valor: 8.2, unidad: "min", quien: "Mariana" });
```

- Tipos: `decision`, `hallazgo`, `medicion`, `entrevista`, `evidencia`, `sello`, `etapa`, `nota`.
- `clave` evita repetidos: si ya existe un registro con esa `clave`, no se agrega otro. Úsala para lo que la página puede volver a disparar.
- `sello` es opcional. Si falta, se usa la etapa en curso.
- Cada registro admite hasta 900 caracteres de datos. La bitácora guarda los últimos 400 registros y cuenta los que se recortaron.

Otras llamadas útiles:

```js
DM_REG.etapa("gemba");                  // la mesa entra a una etapa: el sello pasa a «en curso»
DM_REG.avance("pareto", { nivel: 3 });  // guarda avance del caso por clave; con un argumento lo lee
DM_REG.registrarEv(["E02"], "caso");    // agrega evidencias al expediente de la mesa
DM_REG.definirMesa({ nombre: "Mesa 1", personas: [{ nombre: "Karla", planta: "Planta 1" }] });
DM_REG.bitacora();                      // copia de la bitácora
DM_REG.texto(evento);                   // una línea legible de un registro
var quitar = DM_REG.alCambiar(function (c) { /* c.motivo y c.registro: volver a pintar */ });
```

## Sellos

Los siete sellos, en orden: `llamada`, `junta`, `gemba`, `dm`, `analyze`, `ic`, `cierre`.

Estados: `pendiente`, `curso` (en curso), `pidio` (pidió sello), `sellado`, `devuelto` (devuelto con nota).

```js
DM_REG.pedirSello("gemba", { explica: "p3" });
// { ok: true, sello: "gemba", intento: 1, explica: "p3" }
// Si falla: { ok: false, motivo: "personas" | "explica" | "sellado" | "sello" }

DM_REG.sugerirExplica("gemba");  // la persona con menos sellos explicados
DM_REG.explicaron();             // { p1: ["llamada"], p3: ["gemba"] }
DM_REG.retirarSello("gemba");    // solo mientras está pedido
DM_REG.sellos();                 // estado de los siete, con revisiones
```

- La mesa dice quién explica. Con siete sellos y cuatro personas, a todos les toca explicar al menos uno.
- Cada vez que la mesa vuelve a pedir un sello devuelto sube `intento`. La respuesta del facilitador solo aplica si su `n` coincide con ese intento, así una respuesta vieja no pisa una petición nueva.
- Pedir un sello, definir a las personas y recibir la respuesta se envían al momento. Lo demás sale con el ritmo normal de la sincronización (entre 3 y 15 segundos).
- La mesa no puede sellarse a sí misma: `sellado` y `devuelto` solo llegan por `DM_REG.recibir`, que alimenta la sincronización.

## Cómo declara un caso sus revisiones automáticas

Yellow ya viene declarado dentro de `registro.js` y toma sus reglas de `js/evaluacion.js`. Green y Black se declaran desde su propia página:

```js
DM_REG.declarar("green", {
  nombre: "Nombre del caso",
  sellos: {
    gemba: {
      entrega: "Bitácora de la línea y tres mediciones",   // lo que la mesa entrega
      corrobora: "Que cada hecho tenga evidencia",          // lo que tú revisas en persona
      ahora: "Mide la temperatura de la lámina",            // texto corto de «qué hacen ahora»
      revisar: function (estado, reg) {
        var med = reg.bitacora.filter(function (e) { return e.tipo === "medicion"; });
        return [
          { txt: med.length + " de 3 mediciones registradas", ok: med.length >= 3 },
          { txt: "Entrevistaron a los dos turnos", ok: (reg.avance.turnos || []).length === 2 }
        ];
      }
    }
  },
  alertas: function (estado, reg) { return [{ n: "alto", t: "Culparon al operador" }]; },
  ahora: function (estado, reg) { return "Arma el Pareto"; },
  puntos: function (estado, reg) { return { total: 22, max: 100 }; },
  evidencias: { E01: { titulo: "Reporte del cliente" } },
  observar: function (estado, huellaAnterior, reg) {
    return { huella: { notas: estado.notas.length },
             eventos: [{ tipo: "hallazgo", datos: { txt: "Nota nueva", clave: "nota:7" } }] };
  }
});
```

- `revisar` devuelve una lista de `{ txt, ok }`. `ok` puede ser `true`, `false` o `null` (no se pudo saber). Si la función truena, el sello muestra una sola línea que lo dice y nada más se rompe.
- `estado` es lo que devuelve `config({ estado })`. `reg` es el registro completo de la mesa: `bitacora`, `avance`, `sellos`, `mesa`, `evidencias`.
- Solo hace falta declarar lo que cambia. Lo que falte usa el texto base (`DM_REG.BASE`).
- El sello de cierre agrega siempre dos revisiones propias: cuántos de los seis sellos anteriores están sellados y cuántas personas explicaron al menos uno.
- `observar` es opcional. Sirve para casos con un estado único (como el Yellow actual): compara el estado con la huella anterior y devuelve los registros nuevos. Las páginas nuevas pueden llamar a `DM_REG.evento` directamente y no usarlo.

## Datos

### En el navegador de la mesa

`localStorage`, clave `dm_registro_v1`:

```json
{ "esquema": 1,
  "actual": { "yellow": "Mesa 1" },
  "mesas": { "yellow|mesa-1": { "...": "un registro por caso y mesa" } } }
```

Un registro:

```json
{ "esquema": 1, "caso": "yellow",
  "mesa": { "nombre": "Mesa 1", "personas": [{ "id": "p1", "nombre": "Karla", "planta": "Planta 1" }] },
  "etapa": "gemba",
  "sellos": { "gemba": {
      "estado": "pidio", "explica": "p3", "explicaNombre": "Mariana", "intento": 1, "pedido": 1797922000000,
      "resp": null,
      "rev": [{ "txt": "8 de 11 puntos de la planta observados", "ok": true }],
      "hist": [{ "t": 1797922000000, "accion": "pidio", "explica": "Mariana", "n": 1 }],
      "mov": 1797922000000 } },
  "bitacora": [{ "n": 6, "t": 1797921900000, "tipo": "medicion", "sello": "gemba",
                 "d": { "instrumento": "Cronómetro", "objetivo": "Carrito", "valor": 8.2, "unidad": "min", "quien": "Mariana" } }],
  "sec": 6, "recortadas": 0, "avance": {}, "evidencias": ["E01"], "creado": 0, "actualizado": 0 }
```

### Lo que viaja al tablero

El archivo de cada mesa en la sesión (`v1/<org>/<curso>/<sesion>/equipos/<mesa>.json`) conserva todo lo que ya llevaba y agrega dos claves:

```json
{ "esquema": 1, "equipo": "Mesa 1", "actualizado": 0, "etapa": "gemba", "estado": { "...": "igual que antes" },
  "caso": "yellow",
  "registro": { "esquema": 1, "caso": "yellow", "mesa": {}, "etapa": "gemba", "sellos": {},
                "textos": [{ "id": "gemba", "nombre": "Gemba", "corto": "Gemba", "de": "Gemba", "entrega": "", "corrobora": "" }],
                "bitacora": [], "recortadas": 0, "avance": {}, "evidencias": [], "catalogo": { "E01": "Título" },
                "alertas": [{ "n": "alto", "t": "" }], "ahora": "Camina la planta", "puntos": { "total": 22, "max": 100 },
                "actualizado": 0 } }
```

`DM_REG.paraSync()` arma esa clave. Las revisiones viajan ya calculadas, así el tablero no necesita las reglas del caso.

### La respuesta del facilitador

Va en `sesion.json`, el mismo archivo y el mismo canal por el que ya llegaban las entregas de evidencia:

```json
{ "entregas": { "*": ["E02"], "mesa-1": ["E05"] },
  "respuestas": { "mesa-1": { "gemba": {
      "accion": "sellar", "nota": "", "por": "Nombre del facilitador", "t": 1797922100000, "n": 1, "explica": "p3" } } } }
```

`accion` es `sellar` o `devolver`. `n` es el intento que se respondió. La mesa lo recibe en su siguiente revisión (cada 12 segundos, o al momento si el tablero está en otra pestaña del mismo navegador) y lo anota en su bitácora. El tablero vuelve a leer a las mesas cada 8 segundos.

### Datos del facilitador

`facilitador.json` en la carpeta de la sesión, y una copia en el almacén local con las fotos:

```json
{ "caso": "yellow", "etapa": "gemba",
  "etapas": { "gemba": { "inicio": 1797920000000, "fin": 0 } },
  "pruebas": { "clave": "ABDCABDCAB",
               "personas": { "mesa-1/p1": { "inicial": "ABDCABDCAB", "final": "ABDCABDCAA" } } },
  "fotos": { "mesa-1": { "t": 0, "kb": 88 } } }
```

La imagen de la foto del tablero físico se queda en el navegador del facilitador (hasta 90 KB, 1100 px de lado). Al archivo de la sesión solo sube el dato de que existe.

## Tablero del facilitador

Se abre desde «Sesión en vivo» del sitio del caso con el botón «Tablero de sellos»: la pestaña nueva hereda la sesión. También se puede abrir `tablero.html` directamente para ver la sala de ejemplo o una sesión en esta computadora. El tablero nunca pide la llave.

- «Sellar» y «Devolver con nota» escriben la respuesta con tu nombre y la hora.
- «Proyectar» oculta la placa «Por corroborar», la respuesta del caso, «Qué decir» y el texto de las notas devueltas.
- «Descargas»: Excel con todo el registro, expediente de cada mesa, expediente de cada persona y respaldo de la sala.

### Guía en vivo

Lee `window.DM_GUIA[caso]` (para Yellow está en `datos/guia_facilitador.js`). Para otro caso intenta leer `privado/guion_<caso>.json`, clave `guia`, con la misma forma. Si no hay guía, el cronómetro y los sellos funcionan igual.

Campos que pinta, todos opcionales:

| Campo de la etapa | Dónde se ve |
| --- | --- |
| `id` o `sello`, `nombre`, `min` | Etapa en curso y cronómetro contra los minutos de la guía |
| `sigue` (si falta: `hacen[0]`, luego `objetivo`) | «Qué sigue ahora» |
| `corta_cuando` (si falta: `cierre`), `pausa` | «Corta cuando» y lo que viene después |
| `respuesta`, `preguntas`, `errores`, `atorados`, `descubren`, `clave` | Detrás de «Ver la respuesta», pestaña «Esta etapa» |
| `di`, `antes`, `tiempos` | «Qué decir» |
| `sello_pide.entrega`, `.corrobora`, `.pregunta` | Placa «Por corroborar» y modo de proyección |

`verdad` (historia, cadena, pistas falsas, `si_te_preguntan`, y lo demás que traiga) se pinta en la pestaña «Todo el caso», con buscador. El pintor acepta textos, listas y objetos, así que agregar un campo nuevo a la guía no rompe nada.

La clave de respuestas de la prueba (10 letras, la misma para la inicial y la final) se escribe en el diálogo «Pruebas». Si la guía trae `prueba: { clave: "ABDCABDCAB" }`, se toma de ahí cuando todavía no hay una escrita.

## Seguimiento en las 8 plantas

Cuatro entregas por persona en 30 días. El día de la sala es el día 1.

| Entrega | Día sugerido | Foto |
| --- | --- | --- |
| `problema` | 5 | opcional |
| `hechos` | 12 | obligatoria |
| `causa` | 21 | opcional |
| `resultado` | 30 | opcional |

Los días y los campos están en `DM_TB.ENTREGAS` (`js/tablero/base.js`).

### Cómo viaja

1. En el tablero, vista «Plantas», «Personas y enlaces» da un enlace por persona: `mi1x1.html#c=<código>.<AAAA-MM-DD>`. El enlace lleva un código y la fecha del día 1. No lleva el nombre.
2. La persona llena su entrega en `mi1x1.html` y pulsa «Enviar a mi facilitador». Luego «Descargar mi avance» le da un archivo `mi-avance-1x1-<nombre>.json` que manda por el medio que ya usa la planta.
3. El facilitador pulsa «Importar avances» (uno o varios archivos, también arrastrándolos). Aprueba o pide más evidencia con nota.
4. «Descargar la respuesta para <persona>» da un archivo que la persona carga en su página con «Cargar la respuesta de mi facilitador».

### Formatos

Avance de una persona (clave `1x1/<id>/avance`):

```json
{ "tipo": "dm-1x1", "esquema": 1,
  "persona": { "id": "abc123", "nombre": "Karla", "planta": "Planta 1", "mesa": "Mesa 1", "caso": "yellow" },
  "inicio": "2026-12-05",
  "entregas": { "hechos": { "datos": { "hechos": "..." }, "fotos": [{ "img": "data:image/jpeg;base64,...", "kb": 50, "t": 1797922000000 }],
                            "estado": "enviada", "v": 1, "enviada": 1797922000000, "resp": null } },
  "actualizado": 0 }
```

Estados de una entrega: `borrador`, `enviada`, `aprobada`, `devuelta`. `v` sube cada vez que la persona vuelve a enviar.

Respuesta del facilitador (clave `1x1/<id>/respuesta`):

```json
{ "tipo": "dm-1x1-resp", "esquema": 1, "persona": "abc123",
  "entregas": { "hechos": { "accion": "pedir", "nota": "Falta la foto del punto de reabasto", "por": "Nombre", "t": 0, "v": 1 } },
  "actualizado": 0 }
```

`accion` es `aprobar` o `pedir`. Solo aplica a la versión `v` que se revisó.

Lista de personas (clave `1x1/_lista`):

```json
{ "esquema": 1, "inicio": "2026-12-05",
  "personas": [{ "id": "abc123", "nombre": "Karla", "planta": "Planta 1", "mesa": "Mesa 1", "caso": "yellow" }],
  "fuera": [], "actualizado": 0 }
```

Archivo que se descarga o se importa:

```json
{ "tipo": "dm-academia", "esquema": 1, "creado": 0, "items": { "1x1/abc123/avance": { "...": "..." } } }
```

Al importar gana el que tenga `actualizado` más reciente. Las fotos se reducen antes de guardarse (960 px de lado y 60 KB en la página de la persona).

### Dónde se guarda: adaptadores

`DM_ALMACEN` tiene dos adaptadores que funcionan hoy:

- `local`: todo se queda en este navegador (IndexedDB, y `localStorage` si no hay).
- `archivo`: igual, más exportar e importar archivos. Es el que viene elegido.

Para conectar después OneDrive, SharePoint u otro, se registra un adaptador con las mismas cuatro funciones, sin tocar el tablero ni la página de la persona:

```js
DM_ALMACEN.registrar("sharepoint", {
  nombre: "SharePoint", ayuda: "Carpeta del curso", transporta: false,
  leer: function (clave) { return Promise.resolve(objeto_o_null); },
  escribir: function (clave, objeto) { return Promise.resolve(); },
  listar: function (prefijo) { return Promise.resolve(["1x1/abc123/avance"]); },
  borrar: function (clave) { return Promise.resolve(); }
});
DM_ALMACEN.usar("sharepoint");
```

`transporta: true` indica que el adaptador mueve los datos con archivos y enciende los botones de importar y descargar.

## Cambios en archivos que ya existían

| Archivo | Cambio | Para qué |
| --- | --- | --- |
| `js/sync.js` | El archivo de la mesa agrega `registro` y `caso`. La huella de envío incluye el registro. | Que el registro viaje con la sincronización que ya existe. |
| `js/sync.js` | Al conectar adopta el registro que ya estaba guardado. Al revisar entregas pasa `respuestas` a `DM_REG.recibir`. | Recuperar tras recargar y recibir el sello o la nota. |
| `js/sync.js` | `enlace(cfg, pagina)` acepta una página. Nuevas: `revisar`, `refrescar`, `leerArchivo`, `editarArchivo`. | Que el tablero lea y escriba `sesion.json` y `facilitador.json` sin duplicar la conexión. |
| `js/app.js` | `DM_REG.config(...)` al arrancar, `DM_REG.observar()` al guardar y al cambiar de etapa, `DM_REG.reiniciar()` al borrar el equipo. | Que el Yellow actual alimente el registro sin cambiar su comportamiento. |
| `js/vivo.js` | Botón «Tablero de sellos» en «Sesión en vivo». | Abrir el tablero con la sesión ya abierta. |
| `index.html` | Botón «Registro» en la barra y la carga de `js/registro.js`. | Que la mesa vea su registro y pida sellos. |

Las llamadas de `sync.js` y `app.js` están protegidas con `if (window.DM_REG)`: si `registro.js` no carga, el sitio se comporta como antes y el botón «Registro» queda sin efecto.

## Límites que conviene conocer

- El registro vive en el navegador de la laptop de la mesa. Si se borran los datos del navegador sin haber tenido sesión, se pierde. Con sesión, se recupera del archivo de la mesa al volver a entrar.
- En modo archivo, el seguimiento depende de que cada persona mande su archivo. No hay aviso automático cuando alguien no entrega: el tablero lo marca como «Sin entrega hace N días».
- El modo local de la sala sirve para ensayar con varias pestañas del mismo navegador. Entre computadoras se usa la sesión en vivo de siempre.
