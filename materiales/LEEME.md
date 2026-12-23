# La caja de mesa

Todo lo que se imprime para el taller sale de esta carpeta. Las páginas no tienen textos del caso escritos a mano: `caja.js` los lee de los datos del sitio al abrir la página, así la caja nunca se desfasa de la pantalla.

Para 12 personas en 3 mesas son 42 hojas carta y 3 tableros A3. De esas, 24 se consumen en cada generación (hoja personal y constancia). Lo demás regresa a la caja.

## Cómo se abre

La caja Yellow abre con doble clic en `materiales/index.html`, o con el sitio servido en local (en los ensayos, `http://127.0.0.1:8801/materiales/index.html`). Green y Black necesitan el sitio servido, porque leen su archivo de `privado/`. La portada dice qué imprimir, en qué papel y cuántas hojas salen. Cada página tiene dos botones: «Ver en blanco y negro» e «Imprimir estas hojas».

## Qué hay

| Página | Qué imprime | Papel | Páginas con 3 mesas |
|---|---|---|---|
| `cartulina.html` | Todo lo de cartulina en una sola impresión | Cartulina carta, dos caras | 32 |
| `evidencias.html` | 18 tarjetas de evidencia por mesa | Cartulina carta, dos caras | 18 |
| `piezas.html` | 6 piezas, 20 fichas y la muestra límite por mesa | Cartulina carta, dos caras | 6 |
| `actuar.html` | 4 tarjetas para actuar por mesa | Cartulina carta, dos caras | 6 |
| `finales.html` | Los 8 finales, para el juego del facilitador | Cartulina carta, dos caras | 2 |
| `facilitador.html` | Etiquetas de caja y de sobre, y la hoja del facilitador | Bond o adhesivo carta, una cara | 2 |
| `tablero.html` | Tablero de la mesa: 1x1 de un lado, Ishikawa del otro | A3, dos caras, enmicado | 6 |
| `hoja.html` | Hoja personal | Bond carta, una cara | 12 |
| `constancia.html` | Constancia (carta horizontal) | Opalina carta, una cara | 1 por persona |

`cartulina.html` ya incluye evidencias, piezas, tarjetas para actuar y finales. Las páginas sueltas sirven para reponer una sola cosa.

Archivos: `caja.js` genera las hojas, `materiales.css` las dibuja (los colores salen de `../css/tokens.css`), `casos/<caso>.js` dice de dónde salen los datos de cada caja.

## Hojas por mesa

Cada mesa lleva 5 hojas de cartulina carta impresas a dos caras, un tablero A3 a dos caras, 4 hojas personales y, al cierre, 4 constancias.

- 3 hojas de tarjetas de evidencia (6 tarjetas por hoja)
- 1 hoja con las 6 piezas, las 20 fichas y la muestra límite
- 1 hoja con las 4 tarjetas para actuar
- 1 tablero A3
- 4 hojas personales y 4 constancias, una por persona

El juego del facilitador es uno para todo el grupo: 1 hoja de finales, 1 hoja de etiquetas (alcanza para 3 mesas) y 1 hoja con la clave del juego.

## Parámetros de la dirección

| Parámetro | Qué hace | Valor por omisión |
|---|---|---|
| `?caso=` | Qué caja se arma: `yellow`, `green` o `black` | `yellow` |
| `?mesas=` | Cuántas mesas, de 1 a 8 | 3 |
| `?pormesa=` | Personas por mesa, de 1 a 8 | 4 |
| `?reversos=no` | Quita los reversos, para impresoras de una cara | con reversos |
| `?papel=tabloide` | El tablero en tabloide en vez de A3 | A3 |
| `?gris=1` | Abre la vista en blanco y negro | color |
| `?personas=` | Cuántas hojas personales o constancias en blanco | 12 hojas, 1 constancia |

## Cómo se imprime

1. Tamaño real, al 100%. Sin «ajustar a la página»: las piezas y la regla de la muestra límite perderían su medida.
2. Sin encabezados ni pies de página del navegador.
3. Cartulina a dos caras, volteando por el borde largo. El tablero A3 se voltea por el borde corto.
4. Antes de imprimir todo, una hoja de prueba vista a contraluz: el código del reverso debe caer sobre su tarjeta.
5. Blanco y negro también sirve. Los códigos, las formas y los textos no dependen del color.

## Cómo se arma

1. Corta con guillotina, de marca a marca. Las tarjetas llevan 5 mm entre una y otra. Las fichas van pegadas: un corte sirve a dos.
2. Enmica el tablero siempre. Las tarjetas y las piezas, si la caja va a servir para varias generaciones.
3. Mete la última tarjeta de evidencia en un sobre, ciérralo y pégale su etiqueta. Entra a la caja desde el inicio.
4. La etiqueta de la mesa va en la tapa. La de contenido, por dentro: con ella la mesa cuenta que todo regresó.
5. Los finales y la hoja del facilitador se quedan contigo. No llegan a las mesas.

La caja no lleva la clave de respuestas de la prueba. La hoja personal solo tiene los círculos para contestar.

## Hoja personal y constancia con datos

Sin datos salen en blanco, para llenar a mano. Con datos salen llenas. Hay cuatro maneras de darlos:

1. Pegar un JSON en el panel «Llenar con datos del registro» de la página.
2. Desde el registro del avance: guardar el JSON en `localStorage["dm_caja_datos"]` y abrir `hoja.html?desde=registro` o `constancia.html?desde=registro`.
3. Desde otro script de la misma página: `DM_CAJA.llenar(datos)`.
4. En la dirección, para una sola persona: `?nombre=…&planta=…&mesa=2&sellos=todos&explico=gemba,ic&inicial=6&final=9&x1=corroborado&x1tema=…&fecha=…&folio=…`. La dirección se queda en el historial del navegador: para nombres reales conviene el panel o el registro.

Forma del JSON (una persona, una lista o un grupo con `personas`):

```json
{
  "fecha": "15 de enero de 2027",
  "facilitador": "",
  "gerente": "",
  "personas": [
    {
      "nombre": "Paola Ejemplo",
      "planta": "Planta 4",
      "mesa": 2,
      "sellos": ["llamada", "junta", "gemba", "dm", "analyze", "ic", "cierre"],
      "explico": ["gemba", "ic"],
      "inicial": 6,
      "final": 9,
      "respInicial": "bcbadabcab",
      "respFinal": "bbbbbabcab",
      "x1": { "estado": "corroborado", "tema": "Rebaba en la tapa", "dias": 30 },
      "folio": "Y-001"
    }
  ]
}
```

- `sellos` acepta la lista, un texto separado por comas o `"todos"`. Los ids son los del registro: `llamada`, `junta`, `gemba`, `dm`, `analyze`, `ic`, `cierre`.
- `explico` son los sellos que la persona explicó frente al facilitador.
- `x1.estado` es `corroborado`, `pendiente` o vacío. La constancia solo pone palomita cuando dice `corroborado`.
- La constancia enlista lo que la persona demostró. Lo que no se demostró sale sin palomita y la hoja lo dice.

## Las cajas Green y Black

Las mismas páginas arman otra caja con `?caso=green` o `?caso=black`. Esos casos son reales, así que sus cifras, textos y nombres no viven en esta carpeta ni en git: `casos/green.js` y `casos/black.js` solo traen el nivel, el título público y la ruta del archivo privado.

Para generar una de esas cajas hace falta un archivo:

- `privado/caja_green.json`
- `privado/caja_black.json`

Si el archivo no está, la página lo dice y no inventa nada. Lo que llega al papel sale tal cual del archivo, así que el archivo ya debe venir sin nombres reales de empresas, clientes, plataformas ni personas.

Forma del archivo. Los valores de este ejemplo son inventados:

```json
{
  "aviso": "Texto del pie de página",
  "evidencias": [
    { "codigo": "E01", "titulo": "Título corto", "origen": "De dónde sale. Fecha", "texto": "Cuerpo corto. Una frase por idea." }
  ],
  "actuar": [
    {
      "id": "p1", "nombre": "Nombre del personaje", "rol": "Puesto", "genero": "f",
      "saludo": "Cómo recibe a quien llega",
      "abre": [{ "texto": "Lo que cuenta a quien pregunte", "ev": "E02" }],
      "calla": [{ "texto": "Lo que solo dice si la tratan con respeto", "ev": "E07" }],
      "seAbre": "Qué dice cuando se siente en confianza",
      "seCierra": "Qué dice si la culpan",
      "prueba": "Qué responde si le piden evidencia"
    }
  ],
  "finales": [
    { "codigo": "C1", "titulo": "Título", "texto": "Lo que pasó después.", "bueno": false, "dispara": "Qué hizo la mesa para ganárselo" }
  ],
  "ordenFinales": ["C2", "C1"],
  "piezas": {
    "nombre": "Nombre de la pieza", "defecto": "defecto que se juzga", "corto": "Defecto", "unidad": "mm",
    "limite": 3, "referencias": [2, 3, 5],
    "lista": [{ "id": "A", "d": 4, "x": 40, "y": 40 }, { "id": "B", "d": 0 }]
  },
  "fichas": { "total": 20, "marcadas": 8, "grupo": 10, "marcada": "marcadas", "limpia": "limpias" },
  "sale": { "llamada": ["Hoja personal"], "dm": ["Las piezas"], "cierre": ["Sobre sellado"] },
  "ruta": [{ "id": "llamada", "nombre": "La llamada", "inicio": "0:00", "fin": "0:20", "tarjetas": ["E01"] }],
  "sellos": { "llamada": "Qué demuestra la mesa en esa etapa" },
  "prueba": { "preguntas": 10, "opciones": ["a", "b", "c", "d"], "meta": 8 },
  "formulas": [{ "fase": "M", "titulo": "Nombre", "lineas": ["a = b ÷ c"], "nota": "Cuándo se usa" }],
  "ishikawa": ["Mano de obra", "Método", "Máquina", "Material", "Medición", "Medio ambiente"]
}
```

Notas sobre la forma:

- `evidencias`: la última de la lista es la que va en el sobre sellado. Seis tarjetas por hoja, así que 18 son 3 hojas y 12 son 2.
- `texto`: frases cortas que terminan en punto. Cada frase sale en su propio párrafo. Una frase con tres o más datos unidos por ` · `, como `Línea 1 41.6 (36%) · Línea 2 22.9 (20%) · Resto 7.3 (6%)`, se dibuja como renglones con barra.
- `actuar`: cuatro por hoja. `genero` es `f` o `m` y solo cambia «la tratan» por «lo tratan».
- `finales`: ocho por hoja. `bueno` pinta la franja de verde. `ordenFinales` dice cuál manda si una mesa cae en varios.
- `piezas.lista`: `d` es el tamaño del defecto, `x` y `y` lo ubican en el dibujo. Más grande que `limite` es NOK. El dibujo de fábrica es un panel de puerta. Para otra pieza, cada elemento puede traer su propio `svg` (61 × 46 mm) y `piezas.parches` puede traer los tres dibujos de la muestra límite.
- `fichas`: la hoja del facilitador calcula sola qué tan raro es el reparto.
- `ruta` es opcional. Sin ella, la hoja del facilitador enlista las etapas sin horario.
- `ishikawa` es opcional. Sin ella salen las 6M.

Lo que no cambia entre cajas: la anatomía de las tarjetas, el tablero, la hoja personal, la constancia y los siete sellos.

## Lo que falta

- `privado/caja_green.json` y `privado/caja_black.json` todavía no existen. Hasta entonces, `?caso=green` y `?caso=black` muestran el aviso de datos faltantes.
- La pieza de cartón de Green y de Black necesita su propio dibujo.
