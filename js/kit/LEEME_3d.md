# Kit 3D de la academia

Con este kit se arma una planta nueva sin volver a escribir motor, luces ni personajes. La sala de pruebas `kit.html` usa todo lo que hay aquí: ábranla primero y lean su `<script>` como ejemplo completo (unas 320 líneas).

| Archivo | Qué da |
|---|---|
| `motor.js` | `crearMundo()`: render, escena, cámara, posprocesado, bucle, calidad adaptativa, selección con rayo, animaciones con promesa |
| `nave.js` | `crearNave()`: edificio paramétrico, luces, haces, polvo y los tres turnos |
| `materiales.js` | Paleta, texturas dibujadas en lienzo y fábricas de materiales compartidos |
| `piezas.js` | Primitivas, pintura de piso, rótulos y mobiliario con partes móviles (banda, prensa, carrito, andon, torre…) |
| `personajes.js` | `crearActor()`: personajes recoloreados por rol, animaciones, rutas, mirada y gestos |
| `camara.js` | La cámara que ya viene en `mundo.cam`: órbita, vistas con nombre, vuelo, caminar, sacudida |
| `cine.js` | `crearCine()`: secuencias con cámara, diálogo, rótulos y decisiones. No toca el DOM |
| `sonido.js` | `crearSonido()`: ambiente de planta y efectos sintetizados, sin archivos |
| `voz.js` | `crearVoz()`: voz del sistema por personaje, con fila y respaldo por subtítulo |

Ningún módulo depende del DOM de `kit.html`. Dependencias entre ellos: `motor` importa `camara`; `nave` y `personajes` importan `piezas` y `materiales`; `cine`, `sonido` y `voz` no importan nada del kit.

Convenciones: metros, Y hacia arriba, piso en `y = 0`, los personajes miran a `+z`. Los puntos se pasan como `[x, y, z]` o `THREE.Vector3`; las rutas de piso como `[x, z]`.

## 1. Una planta mínima

```html
<link rel="stylesheet" href="css/tokens.css">
<style> #escena { position: fixed; inset: 0; width: 100%; height: 100%; display: block; } </style>
<canvas id="escena" tabindex="0"></canvas>
<script type="importmap">
{ "imports": { "three": "./lib/three/three.module.js", "three/addons/": "./lib/three/addons/" } }
</script>
<script type="module">
import { crearMundo } from './js/kit/motor.js';
import { crearNave } from './js/kit/nave.js';
import * as P from './js/kit/piezas.js';
import { crearActor } from './js/kit/personajes.js';

const mundo = crearMundo({ lienzo: '#escena', camara: { p: [3, 4.5, 12], t: [0, 1.1, 0] } });
const nave = crearNave(mundo, {
  ancho: 48, fondo: 34, zonaActiva: { x0: -10, x1: 10, z0: -3, z1: 6 },
  columnas: { cada: 16, desfase: -4 },          // muévanlas hasta que ninguna tape sus vistas
  zonas: [{ x0: -2, z0: -1.7, x1: 2.6, z1: 1.4, rotulo: '20' }],
  letreros: [{ num: '20', nombre: 'Prensa', sub: 'Formado', x: 0, z: 0, y: 4.4, activo: true }]
});

const planta = P.grupo('planta', mundo.scene);
const banda = mundo.agregar(P.banda({ largo: 4 }), planta); banda.position.set(-3.4, 0, 0);
const prensa = mundo.agregar(P.prensa(), planta);

const ana = await crearActor(mundo, { modelo: 'female-e', rol: 'operador', nombre: 'Operadora', x: -6, z: -1.2 });
await nave.listo;                 // termina de cargar el relleno Kenney de la nave
P.fusionarEstaticos(planta);      // junta lo que no se mueve: menos llamadas de dibujo
mundo.cam.definir('prensa', { p: [2.4, 2.3, 4.3], t: [0, 1.3, 0] });
mundo.listo();                    // desde aquí el motor empieza a medir y a adaptar la calidad
</script>
```

## 2. `motor.js`

`crearMundo(opciones)` → `mundo`

| Opción | Para qué | Si falta |
|---|---|---|
| `lienzo` | `<canvas>` o selector | crea uno que llena `contenedor` (o el body) |
| `calidad` | `'auto'`, `'alta'`, `'media'`, `'baja'` | `'auto'` |
| `camara` | opciones de la cámara: `{ p, t, fov, distancia: [min, max], polar: [min, max], caminar, teclado }` | órbita con clic para caminar y teclado |
| `fov`, `fondo`, `niebla: [cerca, lejos]`, `exposicion` | lo que dicen | `42`, noche, `[24, 80]`, `1` |
| `reducido` | fuerza movimiento reducido | sigue a `prefers-reduced-motion` |

Lo que más se usa de `mundo`:

```js
mundo.THREE, mundo.scene, mundo.camera, mundo.renderer, mundo.lienzo, mundo.cam, mundo.post
mundo.agregar(pieza, padre)                 // la agrega y pone a andar su userData.actualizar(dt, t, mundo)
const baja = mundo.alCuadro((dt, t) => {})  // cada cuadro; devuelve la función para darse de baja
await mundo.animar({ dur: 1, curva: 'io', paso: e => {} })   // e va de 0 a 1 con la curva aplicada
await mundo.mover(obj, [x, y, z], { dur: .7, arco: .25, ry: Math.PI / 2 })
await mundo.esperar(1.5)                    // segundos del mundo (se pausan con la pestaña)
mundo.proyectar(obj3D | [x, y, z])          // { x, y, visible, dist } en píxeles CSS, para anclar HTML
mundo.alClic(obj, ({ objeto, punto }) => {}, { cursor: 'pointer', sobre: dentro => {} })
mundo.alPiso(punto => {})                   // clic en el piso que no tocó ningún objeto registrado
mundo.volar({ p, t, dur })                  // igual que mundo.cam.volar
mundo.velocidad = 0                         // congela la simulación (la cámara sigue viva)
mundo.seleccion = false                     // apaga los clics sobre objetos
mundo.ponerCalidad('baja' | 'media' | 'alta' | 'auto'); mundo.alCalidad(c => {})
mundo.info()                                // { calls, triangles, pr, w, h, nivel, ms, fps }
mundo.bench(60)                             // ms reales por cuadro (CPU + GPU) dibujando 60 seguidos
mundo.destruir()
```

Orden de cada cuadro: cámara, animaciones (`animar`), piezas (`userData.actualizar`), sus `alCuadro`, dibujo. El bucle se pausa solo cuando la pestaña no se ve.

`mundo.post.u` son los uniformes del posprocesado. Los que sirven a una planta: `foco` y `oscuro` (los maneja `nave.enfocar`), `gris` (0 a 1, deja la escena sin color), `negro` (fundido), `barras` (franjas de cine), `tinte` y `velo` (los maneja el turno).

### Calidad

| | Alta | Media | Baja |
|---|---|---|---|
| Píxeles internos por cuadro | 2.6 M | 1.25 M | 0.72 M |
| Suavizado (MSAA) | 4 | 4 | 2 |
| Sombras | 2048, cada cuadro | 2048, cada 2 cuadros | 1024, cada 3 cuadros |
| Focos con sombra y cono | 6 | 4 | 2 |
| Haces de luz, rayos de sol, polvo | sí, 1400 motas | sí, 900 motas | no |
| Calima de calor y franja de color | sí | sí | no |
| Resplandor (bloom) | 2 pasadas | 2 pasadas | 1 pasada |

En `'auto'` una gráfica integrada arranca en media. Si un cuadro tarda más de 29 ms durante dos segundos seguidos, baja la resolución de a poco y, si no alcanza, baja un nivel. Nunca sube sola.

Medido en la laptop de referencia (Intel UHD, Edge, `mundo.bench`), con la sala de pruebas completa:

| | 1366 × 768 | 1920 × 1080 |
|---|---|---|
| Media | 20 ms | 23 ms |
| Baja | 13 ms | 15 ms |
| Alta | 23 ms | 33 ms |

## 3. `nave.js`

`crearNave(mundo, opciones)` → `nave`

```js
const nave = crearNave(mundo, {
  ancho: 60, fondo: 38, centroZ: 2, alto: 11.2,
  zonaActiva: { x0: -11, x1: 11, z0: -3, z1: 6 },     // donde pasa la historia: ahí van lámparas con sombra, haces y polvo
  columnas: { cada: 16, desfase: -4, filas: [-6.2, 8.4] },   // o false. filas: las z de cada hilera
  ventanas: { muros: ['fondo', 'izq', 'der'] },        // o false
  portones: [{ muro: 'izq', pos: 3.3, ancho: 4.6, alto: 4.6, abierto: .8, rotulo: 'Andén 2' }],
  pasillos: [{ centro: 3.3, ancho: 2.6, de: -23, a: 23, color: '#2E9461', opacidad: .42 }],
  zonas: [{ x0, z0, x1, z1, rotulo: '10', achurado: { x0, z0, x1, z1 } }, { x0, z0, x1, z1, color: 'rojo', relleno: 'rojo', opacidad: .22 }],
  letreros: [{ num: '10', nombre: 'Carga', sub: 'Material', x: -6, z: 0, y: 3.95, activo: false }],
  relleno: { racks: true, linea: { z: -9, x: 0 }, tarimas: true, conos: true },   // o false: nave vacía
  turno: 1
});
await nave.listo;
```

```js
await nave.ponerTurno(2, { transicion: 2.4 });   // 1 frío y claro, 2 ámbar con sol y calima, 3 noche. transicion: 0 es inmediato
nave.alTurno((n, turno) => {});                  // para mover reloj, termómetro, extractor, sonido
nave.turnos[2].calima = .6;                      // cada planta puede afinar su copia de los turnos
nave.ponerTurno({ ...nave.turnos[2], hora: 18.5, id: 2 });   // o pasar un turno propio
nave.enfocar(obj | [x, y, z], { fuerza: 1.1, oscurecer: 1 }); nave.enfocar(null);   // acento sobre un punto
nave.pasillo({...}); nave.zona({...}); nave.letrero({...});   // agregar más después
nave.hora, nave.turno, nave.luces, nave.lamparas, nave.limites
```

Claves de un turno (`TURNOS` en `nave.js`): colores `lamp, cielo, suelo, key, sol, niebla, vent, exterior, haz, foco` y números `hora, lampI, hemiI, keyI, solI, ventI, exteriorI, hazF, polvo, focoI, env, calima, rayos, expo`, más `tinte` y `velo` (tres números cada uno).

## 4. `materiales.js`

```js
import { mat, pintado, metal, plastico, mate, emisivo, luz, vidrio, conTextura, pantalla, pintura, texturaLienzo, COLOR, DISP } from './js/kit/materiales.js';
mat.acero, mat.aceroOsc, mat.inox, mat.aluminio, mat.cromo, mat.amarillo, mat.rojo, mat.hule, mat.carton, mat.espuma, mat.tela…  // compartidos: no los modifiquen sin clonar
pintado('#35608f', { rugosidad: .45, metal: .35 })   // lámina pintada
plastico('#b9af9c', { rugosidad: .8 })               // piezas y charolas
emisivo('#ff3b30', 2.2, { base: '#3a1010' })         // pilotos y tiras de luz (hacen resplandor)
const t = texturaLienzo(512, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); });  t.repintar(fn);
```

## 5. `piezas.js`

Cada pieza es una función que devuelve un `THREE.Group` centrado en su origen y apoyado en el piso. Lo que se mueve vive en `grupo.userData`. Agréguenla con `mundo.agregar(pieza, padre)` para que se anime.

Primitivas: `grupo(nombre, padre, { din })`, `caja(w, h, d, material, x, y, z, padre)`, `cil(rArriba, rAbajo, h, material, x, y, z, padre, segmentos)`, `esfera`, `plano(w, h, material, x, y, z, ry, padre)`, `tubo(puntos, radio, material, padre)`, `extruir(formaRedonda(w, h, r), fondo, bisel)`, `contacto(w, d, x, z, padre, opacidad)` (sombra suave bajo un mueble), `instancias(geo, material, matrices)`, `fusionarEstaticos(raiz)`.

Props Kenney (`modelos/fabrica/`): `await cargarProps(['machine', 'box-large'])`, luego `prop('machine', { x, z, ry, escala: 1.8 }, { padre })`. Miden cerca de 1 m: con escala 1.6 a 2 quedan a tamaño de planta.

Piso y rótulos: `zonaPiso`, `lineaPiso`, `achuradoPiso`, `rotuloPiso(texto, x, z)`, `pasillo`, `etiqueta(['Lote', 'A-12'], { ancho: .3, padre, x, y, z })`, `letrero`, `poste({ texto, sub })`, `marcador({ color, tam })` (rombo que flota sobre algo).

| Pieza | Opciones principales | `userData` |
|---|---|---|
| `banda` | `largo, ancho, alto, vel` | `vel`, `poner(obj, x)`, `quitar(obj)`, `tope(x, fn)`, `sensor(x, fn)`, `alFinal(obj)`, `cargas` |
| `prensa` | `ancho, fondo, alto, carrera, color, rotulo, manometro, hidraulica, guarda` | `ciclo({ bajar, sostener, subir })` → promesa, `abrir(k)`, `alCerrar`, `alAbrir`, `platina`, `cama`, `herramental`, `manometro`, `presion`, `cortina` |
| `carrito` | `tipo: 'peine' \| 'charolas' \| 'plataforma'`, `ranuras, niveles` | `poner(obj, i)`, `sacar()`, `ranuras`, `cargas` |
| `mesa` | `ancho, fondo, alto, tapete, lampara, respaldo` | |
| `andon` | `ancho, titulo, filas: [[texto, valor, color]], cuelga` | `poner({ titulo, filas, franja })` |
| `torre` | `alto, colores` | `poner('verde' \| 'ambar' \| 'rojo' \| [..], { parpadeo })` |
| `tablero` | `pilotos, pintar, paro, giro` | `piloto(nombre, on, { parpadeo })`, `pantalla(fn)` |
| `monitor` | `ancho, alto, pintar, brillo, marco` | `pintar((x, w, h) => {})` |
| `caratula` | `r, min, max, paso, unidad, titulo, zonas, valor` | `poner(valor)`, `temblor` |
| `reloj` | `r, hora` | `poner(horasDecimales)` |
| `extractor` | `tam, ducto, vel, encendido, bamboleo` | `encender(on)`, `vel`, `bamboleo` |
| `contenedor` | `ancho, fondo, alto, etiqueta, nivel` | `nivel(0..1)` |
| `rack`, `anaquel`, `tarima`, `tambo`, `barandal`, `muroBlock` | medidas y `semilla` | `muroBlock`: `frente` (z de la cara buena) |

### Línea con banda, tope y prensa

```js
const banda = mundo.agregar(P.banda({ largo: 3.8, alto: .86, vel: .42 }), planta); banda.position.set(-3.4, 0, 0);
const prensa = mundo.agregar(P.prensa({ rotulo: 'Prensa 20' }), planta);
let ocupada = false;
const tope = banda.userData.tope(3.8 / 2 - .42, alimentar);    // las piezas hacen fila en el tope
async function alimentar() {
  if (ocupada || !tope.obj) return;
  ocupada = true;
  const p = tope.obj; banda.userData.quitar(p); mundo.scene.attach(p);
  await mundo.mover(p, [0, .89, 0], { dur: .7, arco: .24 });
  prensa.userData.alCerrar = () => mundo.cam.sacudir(.014, .3);
  await prensa.userData.ciclo({ bajar: .8, sostener: 1, subir: .8 });
  p.removeFromParent(); ocupada = false; alimentar();
}
const pieza = P.caja(.5, .03, .34, mat.carton); banda.userData.poner(pieza, -1.5);   // mat viene de materiales.js
```

### Una máquina propia

Sigan el patrón de `prensa()` en `piezas.js`: un grupo, geometría fija unida con `unir()` o cajas sueltas, las partes móviles en subgrupos con `{ din: true }` y un `userData.actualizar(dt, t)` que las mueve hacia un objetivo. Así la máquina funciona con `fusionarEstaticos`, con `mundo.velocidad` y con el salto de escenas.

```js
export function miMaquina({ ancho = 2 } = {}) {
  const g = P.grupo('miMaquina'), u = g.userData;
  P.contacto(ancho + 1, 2, 0, 0, g, .6);
  P.caja(ancho, .8, 1.2, pintado('#35608f'), 0, .4, 0, g);
  const tapa = P.grupo('tapa', g, { din: true }); tapa.position.set(0, .8, -.6);
  P.caja(ancho, .06, 1.2, mat.aluminio, 0, .03, .6, tapa);
  u.k = 0; u.kObj = 0;                                  // 0 cerrada, 1 abierta
  u.abrir = k => { u.kObj = k; };
  u.actualizar = dt => { u.k += Math.max(-dt, Math.min(dt, u.kObj - u.k)); tapa.rotation.x = -u.k * 1.2; };
  return g;
}
```

## 6. `personajes.js`

```js
const rosa = await crearActor(mundo, { modelo: 'female-e', rol: 'operador', nombre: 'Operadora', id: 'rosa', x: -6, z: -1.3, ry: 0 });
rosa.anim('trabajar');                                // reposo, caminar, correr, trabajar, trabajarIzq, cargar, sostener, recoger, sentado, agachado, si, no
await rosa.caminar([[-4, 2], [0, 2.7]], { vel: 1.4 }); // ruta por el piso; la promesa se cumple al llegar
rosa.patrullar([[-8, 2.7], [8, 2.7]], { pausa: 3 });  rosa.detener();
rosa.mirar(otroActor | [x, z] | angulo | null);       // gira el cuerpo
rosa.verA(mundo.camera | otroActor | [x, y, z] | null);   // solo la cabeza
await rosa.gesto('senalar', { hacia: prensa });       // asentir, negar, hombros, senalar, bajarMirada, pensar, saludar, sorpresa, explicar, brazosCruzados
rosa.gesto('brazosCruzados', { mantener: true });  rosa.soltarGesto('brazosCruzados');
rosa.hablar(2.5);                                     // mueve cabeza y manos mientras «habla» (no hay boca)
rosa.llevar(pieza);  rosa.soltar(planta);             // carga con las dos manos
rosa.ancla, rosa.pecho, rosa.cabeza                   // Object3D para mundo.proyectar (etiqueta, globo, marcador)
```

Colores de camisa por rol (`ROL`): operador rojo, calidad verde, mantenimiento y supervisor azules, ingeniería gris, gerencia grafito, almacén naranja, visita morado. También aceptan `color: '#hex'` y `pantalon: '#hex'`.

Modelos (`MODELOS`): `female-a` a `female-f`, `male-a` a `male-g` y `worker`. Los que mejor quedan de operador son `female-e`, `female-a`, `male-b` y `worker`. `male-c` trae gorra de policía y `male-d` traje: úsenlos solo si el personaje lo pide. Los gestos se suman a la animación base, así que funcionan mientras el actor trabaja.

## 7. `camara.js` (`mundo.cam`)

```js
const cam = mundo.cam;
cam.definir('prensa', { p: [2.4, 2.3, 4.3], t: [0, 1.3, 0], fov: 40 });
await cam.ir('prensa', { dur: 1.9 });                 // vuelo curvo; devuelve false si se canceló
await cam.volar({ p, t, dur: 2.4, alza: 1.2, curva: 'io', via: [[x, y, z]] });
cam.poner({ p, t });                                  // corte directo
cam.obstaculo(prensa);                                // el vuelo y la caminata la rodean
cam.limitar({ min: [-20, 0, -12], max: [20, 9, 14], distancia: [1.2, 17], polar: [.25, 1.5] });
cam.sacudir(.014, .3);  cam.seguir(actor.g, { suave: 4, altura: 1.2 });  cam.seguir(null);
cam.bloquear(true);                                   // el usuario no mueve la cámara (lo usa el cine)
```

Teclado con el lienzo enfocado (pónganle `tabindex="0"`): flechas o WASD caminan, Q y E giran, más y menos acercan. Con ratón: arrastrar gira, rueda acerca, clic en el piso camina.

## 8. `cine.js`

Una secuencia es una lista de pasos. Todas las claves de un paso corren a la vez y el paso termina cuando termina la más larga. El cine no dibuja nada: ustedes pintan rótulo, subtítulo y decisión en sus manejadores (`kit.html` trae un ejemplo con trampa de foco).

```js
const cine = crearCine(mundo, {
  actores: { rosa, beto }, voz, sonido,
  alInicio() { document.body.classList.add('en-cine'); },
  alFin(r) { document.body.classList.remove('en-cine'); },
  alRotulo(r) { /* r = { titulo, sub } o null */ },
  alLinea(l) { /* l = { quien, nombre, texto, actor, ancla } o null */ },
  alDecision(d) { return new Promise(ok => { /* pinten d.pregunta y d.opciones; al elegir: ok(opcion.id) */ }); }
});

const r = await cine.reproducir([
  { camara: { de: 'general', a: 'prensa', dur: 3 }, rotulo: { titulo: 'Paro en la prensa', sub: 'Tercera pieza marcada', dur: 3 }, sonido: 'alarma' },
  { caminar: { quien: 'beto', ruta: [[5.9, 2.7], [6.4, 1.1]], mirar: 'rosa' }, mirar: { quien: 'rosa', a: 'beto', cabeza: true } },
  { linea: { quien: 'rosa', texto: 'Ya van tres en esta hora.', gesto: 'senalar', hacia: [6, .9, 0] } },
  { camara: { a: 'carga', corte: true }, linea: ['beto', '¿Qué cambió desde la última buena?'] },
  { decision: { id: 'primer_paso', pregunta: '¿Qué hacen primero?', opciones: [
      { id: 'medir', texto: 'Medir diez ciclos', nota: 'Deja un dato', pasos: [{ linea: ['beto', 'Midamos antes de mover nada.'] }] },
      { id: 'ajustar', texto: 'Subir la presión', pasos: [{ rotulo: { titulo: 'Ajustar sin medir es adivinar', dur: 3 } }] } ] } },
  { accion: ctx => reanudarLinea(), camara: { a: 'general', dur: 2.5 } }
], { id: 'paro' });
// r = { id, terminada, saltada, abortada, decisiones: { primer_paso: 'medir' } }
cine.saltar();    // adelanta hasta la siguiente decisión o hasta el final (las acciones sí corren, con ctx.saltando = true)
cine.detener();   // aborta
```

Claves: `camara { de, a, dur, curva, alza, via, corte, fundido }`, `linea { quien, texto, gesto, hacia, mirar, verA, dur, voz: false }`, `rotulo { titulo, sub, dur, queda }`, `gesto`, `anim { quien, anim }`, `mirar { quien, a, cabeza }`, `caminar { quien, ruta, vel, mirar, espera }`, `sonido`, `accion(ctx)`, `espera`, `fundido { a, dur }`, `barras`, `decision`, `si(ctx)` con `pasos` y `sino`, `fondo: true` (no detiene a los siguientes). `gesto`, `anim`, `mirar` y `caminar` aceptan una lista.

Mientras corre, el cine pone franjas, bloquea la cámara y apaga la selección; al terminar lo regresa todo. En una decisión deja la escena a media saturación.

## 9. `sonido.js`

```js
const sonido = crearSonido({ volumen: .6, ambiente: { nave: .7, extractor: .5, banda: .5 } });  // se activa solo con el primer clic o tecla
sonido.tocar('bien');  sonido.tocar('prensa', { bajar: .8, sostener: 1, subir: .8 });  sonido.tocar('alarma', { veces: 2 });
sonido.ambiente('extractor', .8, { seg: 2, tono: 1.2 });   // capas: nave, extractor, banda, aire. nivel 0 la apaga
sonido.cronometro(true);  sonido.volumen = .4;  sonido.silencio = true;  sonido.alCambiar(s => {});
```

Efectos: `clic, tic, bien, mal, aviso, alarma, campana, escaner, pop, paso, vuelo, neumatico, golpe, motor, prensa`. Todo se sintetiza con Web Audio: no hay archivos que cargar. Se suspende cuando la pestaña no se ve.

## 10. `voz.js`

```js
const voz = crearVoz({ personajes: { rosa: { genero: 'f' }, beto: { genero: 'm', tono: .9 } } });
await voz.decir('rosa', 'Nadie me dijo cuánto era de más.');   // → { dicho, cancelada, ms }
voz.cancelar();  voz.activa = false;  voz.volumen = .8;  voz.describir();  voz.vozDe('rosa');  voz.estimar(texto, 'rosa');
```

Reparte una voz distinta por personaje y prefiere español de México. En Edge salen las voces «Natural» (Dalia y Jorge), que necesitan internet: sin red, o si fallan, el módulo pasa solo a las voces instaladas en el equipo. Si no hay ninguna, o la voz está apagada, `decir` espera lo que tomaría leer la línea, así los subtítulos conservan su ritmo. Pásenla a `crearCine({ voz })` y el cine la usa en cada `linea`.

## 11. Receta para una planta nueva

1. Copien el esqueleto de la sección 1 y definan `zonaActiva` con las medidas reales de su línea.
2. Armen la línea dentro de un grupo `planta` con piezas del kit. Lo que no exista, háganlo como en «Una máquina propia».
3. Carguen a los actores con `crearActor`, esperen `nave.listo` y llamen `P.fusionarEstaticos(planta)`.
4. Definan sus vistas con `cam.definir` y registren las máquinas grandes con `cam.obstaculo`.
5. Escriban el flujo de la línea con funciones `async` que usan `mundo.mover`, `mundo.esperar` y los topes de las bandas.
6. Conecten `nave.alTurno` con lo que cambia por turno (reloj, temperatura, extractor, sonido).
7. Escriban sus escenas como listas de pasos y pinten rótulo, subtítulo y decisión con el HUD.
8. Llamen `mundo.listo()` al final y revisen `mundo.info()`: apunten a menos de 400 llamadas de dibujo.

## 12. Trampas conocidas

- **Shaders propios**: `pow(x, n)` con `x` negativo da NaN y el resplandor lo riega en manchas blancas. Usen `pow(clamp(x, 0., 1.), n)`.
- **Columnas**: revisen cada vista con nombre. Si una columna tapa una estación, muevan `columnas.desfase`.
- **`fusionarEstaticos`** va después de armar la planta y antes de animar. No toca lo marcado con `userData.din = true` ni lo que tenga `userData.actualizar`. Si una pieza deja de moverse, le faltó `din`.
- **Materiales compartidos**: `mat.*` es de todos. Para cambiar un color, pidan uno nuevo con `pintado()` o clonen.
- **Tiempo**: usen `mundo.esperar` y `mundo.animar`, no `setTimeout`, para que la simulación se pause con la pestaña y obedezca `mundo.velocidad`.
- **Capturas sin cabeza**: el reloj corre lento y las transiciones tardan más. Usen `transicion: 0` y `cam.poner` para capturas deterministas.
- **Datos reales**: el kit no trae cifras, nombres ni textos de ningún caso. Rótulos, andon y etiquetas reciben su contenido de ustedes.
- **Luz roja o velo sobre una máquina**: los planos aditivos (cortina de luz, haces) se ven como tinte si quedan encendidos. Prendan `prensa.userData.cortina.visible` solo al interrumpirla.

## 13. Ganchos de prueba de `kit.html`

`kit.html?calidad=media|alta|baja`, `?turno=2`, `?vista=prensa`, `?limpio` (sin interfaz), `?reducido`. En consola: `window.__kit` (`mundo, nave, cam, cine, sonido, voz, actores, prensa, banda1, banda2, cambiarTurno, verEscena, pararLinea, t`).
