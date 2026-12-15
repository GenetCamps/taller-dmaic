# Estudio del caso · Taller DMAIC

Videos interactivos, planta virtual en 3D y entrevistas con los personajes del caso DP-220.
Funciona sin internet y sin instalar nada.

## Cómo abrirlo

1. Copia la carpeta `Estudio_del_Caso` completa (no solo el `index.html`).
2. Haz doble clic en `index.html`. Se abre en Chrome o Edge. Firefox y Safari también sirven, pero Chrome y Edge son los recomendados.
3. Para proyectar, usa pantalla completa (F11).

## Cómo se usa en el curso

El sitio **no sustituye el material impreso**: lo complementa. Sustituye los archivos de video y vuelve el gemba recorrible. Lo que los equipos escriben, calculan y entregan sigue en papel.

| Lo hace el sitio | Sigue en papel |
|---|---|
| Los 6 videos (V1–V6) proyectados | Cuaderno del participante: ejercicios, cuentas, apuntes |
| Planta virtual: recorrer, medir, observar | Expediente: tarjetas E01–E18, fichas de Fisher, pasaporte |
| Entrevistas a los personajes y coach | Hojas 1x1, escalamiento y A3 |
| Ejercicio 1 calificado en pantalla | Pósters de las estaciones (respaldo del gemba) |
| Ruta de cada equipo y final sugerido | Prueba PRE/POST y certificado |

**Equipo necesario:**
- **Proyector:** tu computadora, con el sitio abierto en Edge y en pantalla completa (F11). Edge trae voces naturales en español.
- **Una laptop o tablet por mesa, si se puede:** cada equipo abre el enlace y elige su nombre con el botón «Equipo» para recorrer la planta y entrevistar.
- **Sin dispositivos por mesa:** proyecta la planta y maneja tú; los equipos te dicen a dónde ir y qué preguntar, y su vocero dicta la pregunta.
- **Modo facilitador:** ábrelo en tu celular o en otra pestaña que no se proyecte, para ver claves y rutas sin que los equipos las vean.

**Las evidencias (E01–E18):** no se sube nada a ningún lado; el sitio no tiene servidor.
- Cuando un equipo «recibe» una evidencia en la app (por preguntar bien o por tocar la ficha técnica), le entregas la tarjeta impresa, igual que antes.
- Con el botón «Entregar» del modo facilitador marcas en la app las tarjetas que repartes a mano.
- Así la app y el papel van parejos.

**Lo que entregan los equipos:** el cuaderno, la hoja 1x1, el A3 y el pasaporte con sus DaiPuntos, en papel. Como respaldo digital opcional, en la etapa Cierre está «Resumen del equipo»: con «Imprimir → Guardar como PDF» queda su bitácora, lo que dijeron los personajes, sus evidencias y su ruta, y lo pueden mandar por correo o Teams.

**El día, paso a paso:**

| Hora | Bloque | En pantalla | En papel |
|---|---|---|---|
| 0:00 | Apertura | V1 y la contención | Prueba PRE, cuaderno p. 6 |
| 0:20 | Cómo se hace un 1x1 | Coach (chips de la etapa) | Cuaderno pp. 7–8 |
| 0:35 | Junta caótica | V4 + Ejercicio 1 | Cuaderno p. 9 |
| 0:50 | Gemba | V2, planta y entrevistas (V3 Rosa) | Bitácora p. 10, hoja 1x1, tarjetas E06, E09 y E10 |
| 1:35 | Compuerta | Coach | Cuaderno p. 12, hoja de escalamiento |
| 2:00 | Define y Measure | Evidencias E02–E04, E08, E11 y E12, coach | Cuaderno pp. 13–18 |
| 4:00 | Analyze | E13 y E14 (Marcos y Salazar cambian de postura) | Cuaderno pp. 19–24, fichas |
| 5:30 | Improve y Control | V5 (criterio antes del piloto), E15–E17 | Cuaderno pp. 25–30 |
| 6:40 | Cierre | V6 con el final de cada ruta, resumen del equipo | A3 p. 31, prueba POST, 30/60/90 |

La teoría corta de cada bloque se explica con el cuaderno y los pósters. El sitio sirve de guía visual del día: las flechas siguen la agenda.

## Sesión en vivo (equipos conectados al facilitador)

Cada equipo trabaja en su laptop y el facilitador ve el avance de todos en tiempo casi real (5 a 15 segundos).
Los datos se guardan en el repositorio **privado** `taller-dmaic-datos`.

**Antes del taller (una vez por sesión):**
1. En GitHub: Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
   - Repository access: solo `taller-dmaic-datos`.
   - Permissions → Repository → **Contents: Read and write**.
   - Vencimiento: **1 día**.
2. Abre el sitio, entra al **Modo facilitador** (clave 0457) → **Sesión en vivo**.
3. Escribe el nombre de la sesión, pega la llave y pulsa **Crear sesión**. Te da un **enlace de sesión**.
4. Mándales ese enlace a los equipos (Teams o proyectado). La llave no se escribe en ningún lado: va dentro del enlace y la app la borra de la barra de direcciones.

**Durante el taller:** cada equipo abre el enlace, elige su nombre de equipo y trabaja normal. Verás:
- El **ranking** (gana la evidencia, no la velocidad), con **Proyectar ranking** para mostrarlo en pantalla.
- Una tarjeta por equipo con su etapa, evidencias y **alertas** (culpó a alguien, quiere cambiar de proveedor, ajustó el piloto sobre la marcha, lleva rato sin actividad).
- Al tocar un equipo: sus puntos automáticos, su ruta sugerida (C1 a C8), lo que respondió contra la clave y lo que le preguntó a los personajes.
- **Entregar evidencias** a un equipo o a todos; les aparecen solas en su expediente.

Si un equipo cambia de laptop o recarga la página, recupera su avance. Si se cae el wifi, sigue trabajando y se guarda al volver la conexión.
Para ensayar sin internet elige **Solo esta computadora** al crear la sesión y abre el enlace en varias pestañas.

**Cuidado:** el enlace de sesión lleva la llave. Compártelo solo con los equipos del taller; vence con la llave (1 día).

## Caso termoformado (botón «Caso termoformado»)

Menú con **Pareto por máquina** (por mes, solo las 6 del estudio), **mapa térmico** (desviación contra 343 °C por máquina y zona, con aviso de pocas lecturas), **scrap contra temperatura** (Spearman) y 7 preguntas. Los datos y la configuración se leen del repositorio privado (`scrap_maquinas.csv`, `termicos_zonas.csv`, `tf_config.json`) o de `privado/` para ensayar.

## Laboratorio de DOE (casos Green Belt y Black Belt)

Botón **Laboratorio DOE** en la barra. Caso «La visera que suena» (cliente Aurora), con datos internos de Daimay.
- **Green Belt:** analiza las 16 corridas reales (efectos, interacciones, modelo, óptimo, confirmación de 30 piezas y preguntas).
- **Black Belt:** diseña el experimento (completo, ½ o ¼), elige piezas, orden y estabilización, lo corre en un simulador calibrado con los datos reales, lo analiza y confirma.
- **Los datos reales no están en el sitio.** Se leen del repositorio privado con la llave del enlace de sesión. Para ensayar en tu computadora, pon `doe_corridas.csv` y `config.json` en la carpeta `privado/` (no se sube a git).
- El resultado de la confirmación es un **valor simulado del curso**; se sustituye cuando exista la corrida real.
- Los puntos del laboratorio cuentan en el ranking del facilitador.

## Qué incluye

| Pieza | Dónde está | Qué hace |
|---|---|---|
| V1 La llamada | Apertura | Video, reloj de 24 h, registro de “qué necesitamos saber primero” y revisión de la contención. |
| V4 La junta caótica | Junta caótica | Las 12 frases con globos de diálogo y el Ejercicio 1 calificado con la clave. |
| V2 Recorrido al gemba | Gemba y 1x1 | Recorrido guiado en cámara subjetiva por la planta 3D, con los rótulos del guion. |
| Planta virtual | Gemba y 1x1 | Caminar (W A S D o flechas), mirar arrastrando, tocar objetos, cambiar de turno, cronometrar el carrito, leer el termómetro y comparar la espera con la ficha técnica. Todo lo observado se anota en la bitácora. |
| V3 Entrevista a Rosa | Gemba y 1x1 | El equipo escribe su pregunta y el motor decide si suena a culpa (versión A) o al método (versión B). |
| V5 El piloto | Improve y Control | Obliga a escribir el criterio antes de ver el resultado y pregunta qué hacer cuando el piloto 1 falla. |
| V6 Finales alternos | Cierre | Ocho finales (C1–C8). La app sugiere uno según las decisiones del equipo; el facilitador puede elegir otro. |
| Entrevistas | Cualquier personaje | Cada personaje responde con lo que sabe y según cómo le pregunten. El coach guía sin dar la respuesta. |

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

## Modo facilitador

- Botón **Modo facilitador**, clave **0457** (el número del 8D). Para cambiarla, edita `pin_facilitador` en `datos/caso.js`.
- Muestra la verdad oculta, las trampas, los números clave, las decisiones de versión oficial y la ruta de cada equipo.
- Permite entregar evidencias, forzar la versión A o B de Rosa, reproducir cualquier final y ver el razonamiento del motor.
- No lo proyectes frente a los equipos.

## Equipos

Cada mesa guarda su avance en la computadora donde trabaja: expediente, bitácora, decisiones y confianza de los personajes. Cambia de equipo con el botón **Equipo**. Si usas una sola computadora con proyector, crea un equipo por mesa.

## Respaldo en video

En modo facilitador, dentro de cualquier video, **Grabar respaldo** graba la pestaña con audio y descarga un `.webm`. Se reproduce en Chrome, Edge y VLC. Si necesitas `.mp4`, conviértelo con cualquier convertidor (por ejemplo HandBrake).

## Versión oficial del caso

Los documentos tenían 8 diferencias entre sí. La app usa esta versión (visible también en el panel del facilitador):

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
  index.html          ← abrir este
  css/estilo.css
  js/                 motor, voz, personajes, videos, planta y app
  datos/              caso, guiones y diálogos (editables)
  audio/              MP3 de ElevenLabs + manifest.js
  herramientas/       generar_voces.py y voces.json
```

*Caso ficticio. Interiores Sierra Madre y Automotores Aurora no existen.*
