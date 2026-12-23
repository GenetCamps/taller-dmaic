# Kit de medición

Instrumentos simulados, plan de medición, hoja de datos, estudios del sistema de medición, gráficas y estadística.
Todo se ve funcionando en `kit_medicion.html`.

```html
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/medicion.css">
```
```js
import { crearInstrumento, crearPlan, crearHoja, crearEstudio, fichaInstrumento, TIPOS_DE_INSTRUMENTO } from './js/kit/instrumentos.js';
import { crearGrafica, componentesDeRR, TIPOS_DE_GRAFICA } from './js/kit/graficas.js';
import * as E from './js/kit/estad.js';
```

Reglas que valen para todo el kit:

- **Ninguna cifra de los casos vive aquí.** Verdad de la pieza, tolerancias, sesgos, rangos y nombres llegan por parámetro, leídos de `privado/`. Los ejemplos de este archivo son inventados.
- Cada componente pone `data-med-tema="papel"` (claro) o `"vidrio"` (oscuro, sobre la escena 3D) en su raíz. Se elige con la opción `tema`.
- Los nombres de marca no están en el código. Se pasan con `nombre`: `crearInstrumento('brazo', { nombre: '...' })`.
- Todo se maneja con teclado y respeta `prefers-reduced-motion` (las animaciones saltan al estado final).

## 1. Instrumentos

```js
const ins = crearInstrumento('vernier', {
  nombre: 'Vernier',                 // opcional: cómo le dicen en la planta
  resolucion: 0.01, repetibilidad: 0.012, sesgo: 0, linealidad: 0, deriva: 0, rango: [0, 150], unidad: 'mm',
  operadores: [{ id: 'ana', nombre: 'Ana', sesgo: 0.02, ruido: 1 }, { id: 'luis', nombre: 'Luis', sesgo: -0.01, ruido: 1.3 }],
  operador: 'ana', condiciones: { fuerza: 3 }, semilla: 'estación 4'   // con semilla, la misma corrida da las mismas lecturas
});
ins.montar('#panel', { tema: 'vidrio', conControles: true, conAyuda: true });
const lec = await ins.medir({ nombre: 'Pieza 3', verdad: 31.46 }, { operador: 'luis' });
// lec = { valor, unidad, t, texto, verdad, crudo, error: { sesgo, deriva, operador, repetibilidad, uso, redondeo }, avisos: [], extra: {}, operador, objetivo }
```

El modelo es el mismo para todos: `lectura = verdad + sesgo + linealidad × verdad + deriva × n + sesgo de quien mide + ruido + error de uso`, y al final se redondea a la resolución. `sesgo` del operador va en la unidad del instrumento; `ruido` multiplica la repetibilidad.

### Métodos

| Método | Qué hace |
|---|---|
| `ins.medir(objetivo?, { operador, condiciones, velocidad, rapido, registrar })` | Mide con animación. Promesa con la lectura. Avisa a `window.DM_REG?.medicion({ instrumento, objetivo, valor, unidad, quien })`, salvo `registrar: false`. Las llamadas se forman en cola. |
| `ins.simular(objetivo?, opciones)` | Calcula una lectura sin animar ni registrar. |
| `ins.objetivo(o)` / `ins.operador(id)` / `ins.condiciones({...})` | Fijan qué mide, quién y cómo el botón de la tarjeta. |
| `ins.alMedir(fn)` | Avisa en cada lectura. Devuelve la función para darse de baja. |
| `ins.velocidad(v)` | 2, 4, 8 aceleran; `Infinity` salta la animación. |
| `ins.montar(contenedor, { tema, compacto, sinBoton, conControles, conAyuda, titulo, accion, mostrarAvisos, enVivo, escala })` | Dibuja la tarjeta. `enVivo` es para el cronómetro. |
| `ins.seguir(mundo, ancla, { capa, dx, dy, tema, accion })` | La tarjeta sigue un ancla de la escena. Devuelve la función para soltarla. |
| `ins.destruir()` | Quita todo. |
| `ins.historial`, `ins.ultima`, `ins.modelo`, `ins.controles`, `ins.el` | Lecturas hechas, la última, el modelo, los controles de uso y el elemento. |

El `objetivo` es un número (la verdad) o `{ id, nombre, verdad, ...extras }`. `verdad` puede ser una función `(c) => número`.

### Sobre la escena 3D

```js
const suelta = ins.seguir(mundo, anclaDeLaPieza, { capa: '#hud', dx: 44, dy: -34 });
// mundo: { proyectar(ancla, sal) -> { x, y, visible, dist }, alCuadro(fn) -> baja, lienzo }
```
Si `capa` no es `document.body`, debe estar encimada exacta sobre el lienzo (`position: relative` o `absolute`).

### Catálogo

| Tipo | Nombre | Extras del objetivo y opciones | Errores de uso (controles) |
|---|---|---|---|
| `cronometro` | Cronómetro | `montar({ enVivo: true, escala })` da `ins.iniciar()` y `ins.detener()` con el reloj real | el dedo de cada quien (sesgo y ruido del operador) |
| `pirometro` | Pirómetro, el «de láser» | objetivo: `ancho` (mm de la zona), `fondo`, `ambiente`, `emisividad`; opciones: `optica`, `emisividad` | `distancia`, `angulo` |
| `termopar` (alias `termometro`) | Termómetro de contacto, el «de pantalla» | objetivo: `ambiente`; opciones: `tau`, `cargaTermica` | `espera` (segundos de contacto) |
| `termohigrometro` | Termohigrómetro | `verdad: { temperatura, humedad }`; opción `magnitud: 'temperatura' \| 'humedad'` | `espera` (minutos en el lugar) |
| `dinamometro` | Dinamómetro, la máquina de jalón | objetivo: `modo: 'abre' \| 'rompe'`, `modoTexto`; `lec.extra.curva` trae la curva de fuerza | `angulo`, `tiron` |
| `vernier` (alias `calibrador`) | Vernier | objetivo: `blandura`; opción `visual: [a, b]` (rango que se dibuja) | `fuerza`, `inclinacion` |
| `galgas` | Galgas de espesores | opción `hojas: [...]`, o `limites: { pasa, noPasa }` para calibre pasa y no pasa (la lectura es `'pasa'` o `'no pasa'`) | `fuerza` |
| `alturas` (alias `indicador`) | Medidor de alturas | opción `visual: [a, b]` | `suciedad`, `cero` |
| `manometro` | Manómetro de aguja | opciones `rango`, `unidad`, `zonaRoja: [a, b]` | `paralaje` |
| `flexometro` | Flexómetro | opción `visual: [a, b]` | `inclinacion`, `gancho` |
| `visual` | Juicio visual | `verdad` es la severidad de 0 a 1; opciones `limite`, `defecto: 'burbuja' \| 'abertura'`, `escala: [a, b]` para calificación en escala | `muestra` (muestra límite a la mano), `prisa` |
| `pantalla` | Pantalla de la máquina | opciones `titulo`, `parametros: [{ id, nombre, valor, unidad, decimales }]`, `muestra: 'consigna' \| 'real'`; objetivo `{ parametro, consigna, verdad }` | lee la consigna, no lo que le pasa a la pieza |
| `brazo` | Brazo de medición | objetivo `u` (0 a 1, dónde toca) | `toques`, `base` |
| `escaner` | Escáner 3D | `verdad`: función `(u, v) => desviación`, matriz o número; opciones `tolerancia`, `columnas`, `filas`; objetivo `punto: [u, v]`; `lec.extra.{ mapa, min, max, pctFuera }` | `corte` (sección), `mate` |

```js
// El mismo punto con los dos termómetros
const laser = crearInstrumento('pirometro', { nombre: 'Termómetro de láser' }), pant = crearInstrumento('termopar', { nombre: 'Termómetro de pantalla' });
const punto = { nombre: 'Zona 3', verdad: T, ancho: A, fondo: F, ambiente: 27 };   // T, A y F vienen de privado/
const [a, b] = await Promise.all([laser.medir(punto), pant.medir(punto)]);

// Escala visual con varios evaluadores (se valida con ICC, ver crearEstudio)
const ojo = crearInstrumento('visual', { nombre: 'Escala visual', escala: [1, 4], defecto: 'abertura' });

// Mapa de desviación contra el modelo
const esc = crearInstrumento('escaner', { tolerancia: TOL });
await esc.medir({ nombre: 'Tapa', verdad: (u, v) => desviacion(u, v) });
```

`fichaInstrumento(tipo)` devuelve nombre, unidad, resolución, repetibilidad, rango, acción, ayuda y controles por defecto.

## 2. Plan de medición

La mesa decide dónde, con qué, cuántas piezas, cuántas veces, quién y en qué orden. Luego el plan se ejecuta medición por medición y enseña lo que dejó ver: qué tan seguro quedó el promedio, si midieron donde estaba el problema, si el instrumento distingue las piezas (regla 10 a 1), si el orden protegió la comparación y cuánto ruido mete el sistema de medición. Las fórmulas quedan dobladas en «Ver cómo se calcula» y la verdad del simulador en «Ver la verdad del simulador» (para ti, no para la mesa).

```js
const plan = crearPlan('#plan', {
  titulo: 'Plan de medición', pregunta: '¿El cabezal 2 deja la tapa más alta?', tema: 'papel', semilla: 'mesa 1',
  presupuestoMin: 25, cambioGrupoSeg: 40, cambioOperadorSeg: 0, maxPiezas: 15, maxRepeticiones: 3,
  operadores: [{ id: 'ana', nombre: 'Ana', sesgos: { vernier: -0.015, ojo: 0.14 }, ruido: 1 }, { id: 'luis', nombre: 'Luis', sesgos: { vernier: 0.02 }, ruido: 1.3 }],
  deriva: { porMedicion: 0.003, texto: 'El vernier se fue calentando en la mano.' },   // lo que cambia mientras miden
  instrumentos: {                                   // los que la mesa puede elegir
    vernier: { tipo: 'vernier', segundos: 18 },
    regla:   { tipo: 'flexometro', nombre: 'Regla de acero', opciones: { resolucion: 0.5, repetibilidad: 0.15 }, segundos: 8 },
    ojo:     { tipo: 'visual', nombre: 'A ojo', condiciones: { muestra: 0 }, segundos: 5, nota: 'Cada quien decide qué tanto es mucho.' }
  },
  caracteristicas: [
    { id: 'altura', nombre: 'Altura de la tapa', unidad: 'mm', tolerancia: { min: 31, max: 32 }, tecnica: 'Vernier sobre la tapa.',
      instrumentos: ['vernier', 'regla'],
      grupos: [{ id: 'c1', nombre: 'Cabezal 1', corto: '1' }, { id: 'c2', nombre: 'Cabezal 2', corto: '2' }], nombreGrupo: 'Cabezal',
      verdad: { media: 31.45, desvPieza: 0.07, porGrupo: { c1: 0, c2: 0.11 } } },
    { id: 'temp', nombre: 'Temperatura', unidad: '°C', tolerancia: { min: 140, max: 160 }, tecnica: 'Zona por zona.', instrumentos: ['vernier'],
      muestra: ['ciclo', 'ciclos', 'm'],            // cómo se llama cada unidad medida y su género
      puntos: [{ id: 'z1', nombre: 'Zona 1' }, { id: 'z2', nombre: 'Zona 2' }],
      verdad: { media: 151, desvPieza: 1.4, porPunto: { z1: 0, z2: -9 } }, objetivo: ({ pieza, punto, grupo }) => ({ ancho: 30 }) },
    { id: 'burbuja', nombre: 'Burbujas', tipo: 'atributo', tecnica: 'Contra la luz.', instrumentos: ['ojo'], verdad: ({ azar }) => azar.u() },
    { id: 'grado', nombre: 'Severidad', tipo: 'escala', instrumentos: ['ojo'], verdad: ({ azar }) => azar.u() }   // con 2 o más evaluadores sale el ICC
  ],
  inicial: { altura: { piezas: 5, orden: 'azar' } }
});
```

- `tipo` de la característica: `'variable'` (por defecto), `'atributo'` (pasa o no pasa) o `'escala'` (calificación ordinal).
- `verdad`: modelo `{ media, desvPieza, porGrupo, porPunto }` o función `({ pieza, punto, grupo, azar }) => valor`. En atributo y escala es la severidad de 0 a 1.
- `grupos` puede ir en el escenario o en cada característica. Con dos grupos sale la tarjeta del orden.
- El estudio que se puede hacer depende del plan: 2 o más personas y 2 o más veces da **R&R**; una persona y 2 o más veces da **discriminación**; en atributo, 2 personas dan **kappa**; en escala, 2 o más evaluadores dan **ICC**. Con una sola vez y una sola persona, el plan dice que no se puede saber.

| Método | Qué hace |
|---|---|
| `plan.ejecutar()` | Corre el plan actual. Promesa con el resultado. |
| `plan.elegir(id, { puntos, instrumento, piezas, repeticiones, operadores, orden: 'bloque' \| 'azar' })` | Cambia la selección por código. |
| `plan.resultado(id?)` | `{ datos, n, minutos, porGrupo, distintos, regla, diferencia, diferenciaReal, derivaEnDiferencia, estudio, resumen }` |
| `plan.formato()` | El formato del plan: `[{ caracteristica, tecnica, instrumento, puntos, piezas, repeticiones, quien, orden, medida }]` |
| `plan.estado()`, `plan.irA(paso)`, `plan.saltar()`, `plan.alTerminar(fn)`, `plan.destruir()` | Estado, navegación, saltar la animación, aviso al terminar. |

Al terminar avisa una vez a `window.DM_REG?.medicion(...)` con el resumen (las lecturas sueltas del plan no se registran una por una).

## 3. Hoja de datos

```js
const hoja = crearHoja('#hoja', { titulo: 'Hoja de datos', tolerancia: { min: 31, max: 32 }, decimales: 2, alto: 220,
  columnas: [{ id: 'n', nombre: 'N.º' }, { id: 'pieza', nombre: 'Pieza' }, { id: 'quien', nombre: 'Quién' }, { id: 'valor', nombre: 'Lectura, mm', num: true }] });
ins.alMedir((lec) => hoja.agregar({ pieza: lec.objetivo.nombre, quien: lec.operador, valor: lec.valor }));
hoja.valores(); hoja.filas(); hoja.csv(); hoja.limpiar();
```
Lo que sale de tolerancia se marca con color y con la palabra «bajo» o «alto». El pie lleva media, desviación, mínimo y máximo.

## 4. Estudios del sistema de medición

Veredicto en palabras («Sirve», «Sirve con reservas», «No sirve»), tres cifras, un dibujo y la cuenta doblada.

```js
crearEstudio('#e', { tipo: 'rr', datos: [{ pieza: 1, operador: 'Ana', valor: 31.44 } /* ... */], tolerancia: 1 });   // cruzado y balanceado
crearEstudio('#e', { tipo: 'kappa', juicios: { Ana: ['pasa', 'no pasa'], Luis: ['pasa', 'pasa'] }, patron: ['pasa', 'no pasa'] });
crearEstudio('#e', { tipo: 'icc', calificaciones: [[1, 1, 2], [3, 3, 3]], evaluadores: ['Ana', 'Luis', 'Eva'] });   // [pieza][evaluador]
crearEstudio('#e', { tipo: 'discriminacion', matriz: [[31.4, 31.5, 31.4], [31.7, 31.7, 31.6]], incremento: 0.01 }); // [pieza][repetición]
// opciones comunes: titulo, tema, compacto, decimales.  Devuelve { el, resultado, veredicto: { nivel: 'ok' | 'alerta' | 'mal', texto } }
```
- **Discriminación**: niveles = límite superior del rango / menor incremento + 1, y la carta de promedios con límites que salen solo del ruido de medición. Más de la mitad de los promedios fuera de los límites es buena señal.
- **ICC**: usa ICC(2,1), acuerdo absoluto. Es el estudio para calificaciones en escala con varios evaluadores.

## 5. Gráficas

```js
const g = crearGrafica('corrida', '#g', { tema: 'papel', titulo: 'Espera por pieza', unidad: 'min', lse: 4, nombres: { lse: 'Máximo' }, datos: [3.4, 5.1, 6.2] });
g.agregar(4.8); g.datos([...]); g.opciones({...}); g.repetir(); g.tema('vidrio'); g.hallazgo(); g.destruir();
```
Opciones comunes: `tema, titulo, subtitulo, unidad, decimales, alto, datos, hallazgo` (texto o función), `nombres` (renombra referencias), `sinTabla`, `plana` (sin fondo, para meterla en un panel), `animar`. Cada gráfica dice su hallazgo en una oración, trae tabla de respaldo y se recorre con las flechas.

| Tipo | Datos | Opciones propias |
|---|---|---|
| `corrida` | `[n]` o `[{ y, etiqueta }]` | `lie, lse, objetivo, centro, nEsperado, fases` |
| `imr` | `[n]` | `nEsperado, base, reglas` (Nelson 1 y 2) |
| `promedios` | `[[rep, rep, ...], ...]` | `fueraEsBueno: true` para validar un sistema de medición |
| `histograma` | `[n]` | `lie, lse, objetivo, clases, curva` |
| `pareto` | árbol `{ nombre, hijos: [{ nombre, valor, hijos }] }` o `[{ nombre, valor }]` | `niveles: ['Máquina', 'Zona', 'Defecto'], maxBarras`; `g.irA(ruta)`, `g.ruta()`, `g.alBajar(fn)` |
| `dispersion` | `[{ x, y }]` | `ejeX, ejeY, unidadX, unidadY, recta` |
| `caja` | `[{ nombre, valores }]` | `lie, lse, puntos` |
| `efectos` | `[{ factor, bajo: { nivel, y }, alto: { nivel, y } }]` | |
| `interaccion` | `{ factorX, nivelesX, factorLineas, lineas: [{ nombre, y: [y1, y2] }] }` | |
| `cubo` | `{ factores, niveles, esquinas: [{ x: [±1, ±1, ±1], y }] }` | `mejor: 'max' \| 'min'`; `g.alElegir(fn)` |
| `calor` | `{ filas, columnas, valores }`; `agregar({ fila, columna, valor })` | `umbral, sentido, nombres: { mal, bien }` |
| `aguja` | número | `min, max, etiqueta, zonas: [{ hasta, nivel, texto }]` |
| `componentes` | `componentesDeRR(E.rrCruzado(datos))` | `ndc` |

No animen el ancho del contenedor de una gráfica: al cambiar de tamaño se redibuja sin animación.

## 6. Estadística (`estad.js`)

Funciones puras, sin DOM. Pruebas contra valores publicados: `node js/kit/estad.js` (o `E.pruebas()` en el navegador).

| Tema | Funciones |
|---|---|
| Azar con semilla | `crearAzar(semilla)` da `{ u, normal, entero, barajar, elegir }` |
| Descriptiva | `media, mediana, desv, varianza, minimo, maximo, rango, cuantil, resumen, caja, histograma, pareto, valoresDistintos` |
| Distribuciones | `normalCdf, normalInv, tCdf, tInv, chi2Cdf, chi2Inv, fCdf, fInv` |
| Intervalos y muestra | `icMedia, icDesv, icProporcion, icDiferenciaProporciones, tamanoMuestraMedia, tamanoMuestraProporcion, tamanoMuestraDosMedias, tamanoMuestraDosProporciones` |
| Control y capacidad | `cartaIMR, cartaXbarR, nelson, rangosMoviles, capacidad(a, { lie, lse })` |
| Sistema de medición | `kappaCohen, kappaTabla, kappaFleiss, icc, rrCruzado, discriminacion, regla10a1` |
| Hipótesis | `fisherExacta, fisherProporciones, tDosMuestras, tUnaMuestra, tPareada, anovaUnFactor, regresionLineal` |
| Experimentos | `disenoFactorial(k), disenoFraccionado(k, ['E=ABC', 'F=BCD']), efectos, lenth, mediasPorNivel, interaccion, cubo, ajustarModelo` |
| Optimización | `deseabilidad, deseabilidadCompuesta, buscarOptimo` |
| Veredictos en palabras | `veredictoKappa, veredictoICC, veredictoRR, veredictoDiscriminacion, veredictoCpk` dan `{ nivel, texto }` |

```js
const d = E.disenoFraccionado(6, ['E=ABC', 'F=BCD']);        // d.corridas, d.relacion, d.resolucion, d.alias('A')
const ef = E.efectos(d.corridas, y), l = E.lenth(ef);         // l.significativos
const rr = E.rrCruzado(datos, { tolerancia });                // rr.pctEstudio.rr, rr.ndc
const c = E.capacidad(lecturas, { lie, lse });                // c.cp, c.cpk, c.pp, c.ppk
const p = E.fisherProporciones(x1, n1, x2, n2).p;
```

## Nota del supervisor: la verdad del simulador

El desplegable «Ver la verdad del simulador» del plan de medición ya no sale en la pantalla de la mesa. Solo se ve si la página se abre con `?fac` (o si `<html>` lleva `data-fac`). Así la mesa no puede asomarse a la respuesta.
