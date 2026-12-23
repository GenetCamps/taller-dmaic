# Taller DMAIC

Tres casos en planta 3D (Yellow, Green y Black), laboratorio de datos y modo facilitador, todo desde una sola página: `academia.html`.
No usa internet, salvo la sesión en vivo entre computadoras.

## Cómo abrirlo

1. Copia la carpeta `Estudio_del_Caso` completa.
2. Enciende el servidor local: `python herramientas/servidor.py`.
3. Abre `http://127.0.0.1:8765/academia.html` en Chrome o Edge. `index.html` y `tablero.html` llevan ahí mismo. Con doble clic (sin servidor) el taller no abre.

## Qué hay en el taller

| Parte | Página | Qué hace |
|---|---|---|
| Portal | `academia.html` | Los tres niveles, la mesa, los sellos y los accesos |
| Yellow, Green y Black | `yellow.html`, `green.html`, `black.html` | Cada caso en su planta, con avatar, entrevistas, evidencias y mesa de trabajo |
| Carpeta de formatos | botón «Carpeta» en la planta y «Nuestra carpeta» en el portal | Los formatos del curso en blanco (1x1, 5G, Ishikawa, cinco porqués, A3 y demás): 25 hojas en Yellow, 30 en Green y 32 en Black. Los llena la mesa a mano |
| Experimentos y planos de Black | botones «Experimentos» y «Planos» en su planta | Análisis del experimento (Pareto, interacciones, contorno, superficie y optimizador) y siete planos con cotas. Los resultados se abren al pagar las 16 corridas. Usan `privado/black_lineas.json` y `privado/black_planos.json` |
| Líneas y hoja de registro de Black | en su mesa de trabajo, etapa de gemba | La mesa tiene 30 días para revisar condiciones y decide qué anota de cada puerta. Los datos son supuestos del curso y se cambian en `privado/black_lineas.json` y `privado/black_traza.json` |
| Laboratorio de datos | `laboratorio.html` | Análisis completos de Green (Pareto, mapa térmico, pictograma, desgaste, experimento, decisiones) y Black (diseño de experimentos y los siete pasos). Dentro de una planta cada herramienta se abre al llegar a su etapa; desde Accesos y desde el modo facilitador están todas abiertas |
| Modo facilitador | botón de la barra, o `academia.html?fac` | Corroborar sellos, guía con tiempos, ranking, evidencias, pruebas, carpeta guía, talleres, descargas y sesión |
| Caja de mesa | `materiales/index.html` | Lo poco que va en papel |

## Descubrir y escribir

- **La planta no da pistas.** Nada flota sobre las estaciones, ni números ni nombres. Al acercarse a algo que se puede revisar sale «Mirar de cerca». Tampoco se dice cuántas cosas hay ni cuáles faltan.
- **La carpeta no se llena sola.** Lo que la mesa ve, mide o pregunta no pasa a ningún formato: ella decide qué escribir y dónde. Se guarda con el avance de la mesa y se puede imprimir, una hoja carta horizontal por formato.
- **Las pistas las das tú.** En el modo facilitador, **Mesas** y **Mandar una pista**: le sale en la pantalla a la mesa que escojas y se queda en su carpeta. La mesa la recibe si ya escribió quiénes son.
- Los formatos están en `datos/formatos.js`, la guía y el ejemplo de Yellow en `datos/carpeta_guia.js`, y los ejemplos de Green y Black en `privado/carpeta_ejemplos.json`.

## Entrada, caminos y certificación

- **Entrada:** el logotipo sale una vez por pestaña (se salta con clic o tecla). Al escoger una maqueta baja una cortina con el nombre del nivel y sube con la planta a pantalla completa. La maqueta de un nivel cerrado está en blanco y se pinta al ganarlo.
- **Caminos:** Yellow tiene 8 finales. Green y Black tienen 11 desvíos cada uno, más el final del equipo real. El último desvío sin corregir define el final. Los textos son supuestos del curso y están en `js/kit/finales.js`.
- **Corregir el rumbo:** la mesa escribe qué haría distinto (20 letras o más) y su final cambia. La primera decisión queda registrada y sus puntos no cambian.
- **Certificación:** sale en la pantalla de la mesa cuando el facilitador pone el séptimo sello, una vez por nivel. Queda junto a la maqueta para verla de nuevo. Para proyectarla: `academia.html?certificar=yellow&mesa=Mesa%202`, o el botón del modo facilitador.
- **Sonido:** la cortina, la portada y los sellos suenan en la laptop de cada mesa: su petición salió, su sello llegó o regresó con una nota. En el modo facilitador suena cuando una mesa pide un sello, al sellar o devolver, al cambiar de etapa y cuando se acerca o se acaba el tiempo. El botón de la bocina lo quita y se queda así en esa laptop; en la planta está en Pausa. Para abrir sin sonido: `?mudo`. El navegador no deja sonar nada antes del primer clic, así que el logotipo de entrada casi siempre sale callado. Los sonidos se generan en `js/kit/sonido.js`, sin archivos de audio.
- **Sin nombre de empresa:** el taller no muestra empresa ni logotipo. La marca está en `img/taller.svg`.

## Modo facilitador

- Pide la clave `pin_facilitador` de `datos/caso.js`. No se vuelve a pedir mientras la pestaña siga abierta.
- La sala es una maqueta: cada mesa avanza por sus siete sellos. Al pedir un sello aparece la placa ámbar para sellar o devolver con nota. Antes del último sello se ve a qué final llegó la mesa y qué corrigió.
- **Proyectar** oculta revisiones, alertas y respuestas. **Ranking** sí se puede proyectar: cuentan primero los sellos, luego los puntos y al final la evidencia.
- Al tocar una mesa de Yellow se ve su trabajo **contra la clave**: final que le toca, puntos, contención, las 12 frases, lo que vio y lo que preguntó.
- En Green y Black, **contra la clave** muestra los puntos por parte, cada decisión frente a la del equipo real, cómo trataron a Beto, lo que escribieron y cada respuesta del laboratorio con la correcta. Necesita `privado/`; sin esa carpeta se ven los puntos, pero no la clave.
- Green y Black dan 100 puntos: decisiones, datos juntados, pláticas con Beto, trabajo en la planta, entregables o herramientas y laboratorio. En el laboratorio cuenta la **primera** respuesta. El reparto está en `js/puntos.js`.
- **Herramientas** abre 40 fichas cortas, solo para ti: cómo explicar cada una en un minuto, cómo se lee, errores típicos, datos interesantes y respuestas a preguntas. Salen primero las de la etapa en curso. El texto general está en `datos/guia_herramientas.js` y lo de «En este caso» en `privado/guia_herramientas.json`. No abre mientras proyectas.
- **Carpeta guía** trae cada formato resuelto. «Verla llenarse» lo escribe paso a paso con lo que conviene explicar en cada parte; también se puede ver completa, en blanco, proyectar o imprimir. Si el proyecto de Green o Black no documentó una hoja, lo dice y enseña la de Yellow.
- Al tocar una mesa, **Su carpeta** enseña lo que lleva escrito. Desde ahí le puedes abrir el ejemplo de una hoja para que lo compare con la suya.
- **Las mesas lado a lado**, en el menú Mesas, compara rutas, decisiones y tiempos de cada etapa. Se puede proyectar e imprimir. El equipo real no aparece hasta que lo pides.
- La guía de Green y Black está en `privado/guia_green.json` y `privado/guia_black.json`. Las plantas de las mesas no cargan esos archivos.
- **Talleres** abre los tres niveles para ti. En internet, Green y Black piden la llave una sola vez y dura lo que dure abierta la ventana.
- En el menú **Talleres** también se abre Yellow con el reloj en tus manos y con «cómo lo pensó» cada personaje, los ocho finales y las preguntas que nadie supo contestar.

## Sesión en vivo (mesas conectadas al facilitador)

Los datos se guardan en el repositorio **privado** `taller-dmaic-datos`.

1. En GitHub: Settings, Developer settings, Personal access tokens, **Fine-grained tokens**. Solo el repositorio `taller-dmaic-datos`, permiso **Contents: Read and write**, vencimiento de **1 día**.
2. En el modo facilitador, botón **Sesión**: escribe el nombre de la sesión, pega la llave y oprime **Abrir la sesión**.
3. Copia el enlace para las mesas y mándalo. Cada mesa lo abre y **escribe el nombre de su mesa y quiénes son** antes de entrar a un caso. Dos mesas no pueden llamarse igual.

Si una mesa cambia de laptop, abre el enlace, escribe el mismo nombre de mesa y recupera su avance en los tres niveles y en el laboratorio. Para ensayar sin llave elige **Solo en esta computadora**.

**Cuidado:** el enlace lleva la llave dentro. Compártelo solo con las mesas; vence con la llave.

## Datos de Green y Black

Las cifras no están en el sitio: se leen de `privado/` (que no se sube a git) o del repositorio privado durante una sesión. El resultado de la corrida de confirmación del laboratorio es un valor simulado del curso.

## El motor de respuestas (local, sin IA externa)

Cada pregunta pasa por estos pasos (en modo facilitador se ven en “Cómo lo pensó”):

1. Detecta los temas (carrito, temperatura, ODS, extractor, lote…), con tolerancia a errores de dedo.
2. Lee el tono: abierta, respetuosa, tranquilizadora, busca culpable o regaña.
3. Ajusta la confianza del personaje. Rosa, Don Chuy y Paty guardan sus secretos hasta que se les pregunta bien.
4. Busca lo que ese personaje sabe. Si no lo sabe, no inventa y sugiere quién podría saberlo.
5. Arma la respuesta: reacción al tono, el hecho, la evidencia (E##) si corresponde, y la fuente si preguntan “¿cómo lo sabes?”.

Algunas posturas cambian con los datos: Marcos deja de culpar a Beto cuando el equipo ya tiene E13, y Salazar desiste del proveedor de vinil cuando ya tiene E14.

Para cambiar o agregar respuestas, edita `datos/dialogos.js`. Cada respuesta tiene un `id`, que es también el nombre de su audio.

## Voces con ElevenLabs

Sin audios, la app usa la voz del sistema, con tono distinto por personaje. Para generar las voces de ElevenLabs:

1. Instala Python 3, si no lo tienes.
2. En PowerShell, dentro de la carpeta `Estudio_del_Caso`:

```powershell
python herramientas\generar_voces.py --listar
```

Este paso solo cuenta caracteres: son unos 27 mil en total, así que caben en el plan Creator.

3. Pon tu llave de ElevenLabs y genera:

```powershell
$env:ELEVENLABS_API_KEY = "tu_llave"
```

```powershell
python herramientas\generar_voces.py
```

La primera vez, el script **elige las voces solo**:

- Busca en la Voice Library de ElevenLabs las voces en español y prefiere acento mexicano.
- A cada personaje le asigna la voz que mejor encaja con su perfil: género, edad y estilo. Por ejemplo, Don Chuy lleva voz mayor y rasposa, Lupita joven y animada, y Villarreal madura y formal.
- Agrega esas voces a tu cuenta.
- Guarda la elección en `herramientas\voces.json` y en `herramientas\voces_elegidas.txt`, este último con el enlace para escuchar la muestra de cada voz.

Después genera los audios en `audio\`, y la app los usa sola. Si se corta, vuelve a correrlo: solo genera los que falten.

**Requisito:** las voces de la Voice Library por API piden un plan de paga (Starter o superior). Cada plan tiene un límite de voces guardadas; aquí se usan 10.

Si una voz no te gusta, cambia su `voice_id` en `voces.json` y regenera solo ese personaje:

```powershell
python herramientas\generar_voces.py --solo rosa --forzar
```

Para que el script vuelva a elegir todas las voces:

```powershell
python herramientas\generar_voces.py --elegir-voces --forzar
```

## Versión oficial del caso

Los documentos tenían 8 diferencias entre sí. La app usa esta versión (visible en el modo facilitador, en Ver la respuesta, Todo el caso):

1. **Plazo:** contención en 24 h y causa raíz en 15 días. *Corregir el cuaderno pp. 5–6, que dice “A3 en 10 días”.*
2. **Amenaza:** inspección en la planta con cargo, no “embarque controlado”.
3. **Lote 4512:** es el lote de vinil (la coincidencia), no el lote de producto.
4. **Devoluciones:** 3 devoluciones con 10 piezas en total. “Fueron solo tres piezas” queda como opinión de Salazar.
5. **Horario:** el del cuaderno (cierre 6:40–7:00).
6. **Ishikawa:** 6 ramas (agrega Medición).
7. **V4:** incluye las 12 frases. La #7 la dice Lupita y la #10 Marcos.
8. **Piloto 1:** temporizador fijo a 6 min en todos los turnos, sin ajuste por temperatura.

## Estructura

```
Estudio_del_Caso/
  academia.html       portal y modo facilitador (index.html y tablero.html llevan aquí)
  yellow.html, green.html, black.html   los tres casos
  laboratorio.html    análisis completos de Green y Black
  css/, js/           js/academia, js/tablero, js/kit, js/yellow, js/green, js/black
  datos/              caso, guiones y diálogos (editables)
  audio/              MP3 de ElevenLabs + manifest.js
  herramientas/       generar_voces.py y voces.json
```

*Caso ficticio. Interiores Sierra Madre y Automotores Aurora no existen.*
