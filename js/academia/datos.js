/* Portal del Taller DMAIC: niveles, herramientas y accesos. Aquí no va ningún dato de los casos reales:
   solo títulos, preguntas y nombres de herramientas. `saben` son las tres cosas que se dicen en la certificación. */

export const NIVELES = [
  { id: 'yellow', nombre: 'Yellow', caso: 'La burbuja del DP-220', proceso: 'Laminado de panel de puerta',
    pregunta: '¿Qué está pasando y cómo lo sé?', practica: 'Observar, preguntar sin culpar y probar con datos simples.',
    saben: ['Observar el proceso y separar los hechos de las opiniones', 'Preguntar sin culpar hasta llegar a la causa', 'Probar con datos simples si una diferencia es real'], pagina: 'yellow.html' },
  { id: 'green', nombre: 'Green', caso: 'La visera que suena', proceso: 'Termoformado de visera',
    pregunta: '¿Qué variables lo mueven y cuánto?', practica: 'Validar la medición, experimentar, confirmar y controlar.',
    saben: ['Validar la medición antes de creerle', 'Experimentar para saber qué variables mueven el resultado', 'Confirmar la mejora y controlarla para que se quede'], pagina: 'green.html' },
  { id: 'black', nombre: 'Black', caso: 'El gasket que se mueve', proceso: 'Espumado de puertas de refrigerador',
    pregunta: '¿Cómo cambio el sistema y formo a otros?', practica: 'Diseñar experimentos con presupuesto, equilibrar varias respuestas y enseñar.',
    saben: ['Diseñar experimentos con pocas corridas y un presupuesto', 'Equilibrar varias respuestas en un solo ajuste', 'Enseñar el método a otras personas'], pagina: 'black.html' },
];

/* Cada herramienta: id (el mismo que usa el tablero del HUD), nombre, la pregunta que responde y su dibujo de trazo en 64×64. */
export const HERRAMIENTAS = {
  yellow: [
    { id: 'hechos', nombre: 'Hechos u opiniones', pregunta: '¿Esto lo vimos o lo estamos suponiendo?', d: 'M26 10a16 16 0 100 32 16 16 0 000-32zM38 38l16 16' },
    { id: 'pareto', nombre: 'Pareto de 3 niveles', pregunta: '¿Dónde se concentra el problema?', d: 'M11 54V10h10v44M27 54V24h10v30M43 54V38h10v16' },
    { id: 'ishikawa', nombre: 'Ishikawa y 5 porqués', pregunta: '¿Por qué pasa, hasta llegar a la causa?', d: 'M6 32h46M44 22l10 10-10 10M16 14l9 18M16 50l9-18M31 14l9 18M31 50l9-18' },
    { id: 'kappa', nombre: 'Kappa', pregunta: '¿Dos personas califican igual la misma pieza?', d: 'M23 16a16 16 0 100 32 16 16 0 000-32zM41 16a16 16 0 100 32 16 16 0 000-32z' },
    { id: 'fisher', nombre: 'Fisher', pregunta: '¿La diferencia entre dos grupos es real o es azar?', d: 'M10 10h44v44H10zM32 10v44M10 32h44' },
    { id: 'pugh', nombre: 'Pugh', pregunta: '¿Qué solución conviene contra la que ya tenemos?', d: 'M32 8v46M20 54h24M10 18h44M10 18L4 34h12zM54 18l-6 16h12z' },
  ],
  green: [
    { id: 'rr', nombre: 'R&R', pregunta: '¿Le puedo creer a mi medición?', d: 'M6 10h52v10H6zM18 20v26l8 8V20M38 20v34l8-8V20' },
    { id: 'cpk', nombre: 'Cp y Cpk', pregunta: '¿El proceso cabe en la especificación?', d: 'M10 8v48M54 8v48M12 52c11 0 10-38 20-38s9 38 20 38' },
    { id: 'imr', nombre: 'Carta I-MR', pregunta: '¿El proceso cambió o es su variación de siempre?', d: 'M8 12h48M8 52h48M8 38l10-12 9 12 10-16 9 12 10-8' },
    { id: 'regresion', nombre: 'Regresión', pregunta: '¿Cuánto se mueve el resultado si muevo una variable?', d: 'M10 8v46h46M22 42h.01M30 36h.01M38 28h.01M46 22h.01M16 48l36-32' },
    { id: 'doe', nombre: 'DOE completo', pregunta: '¿Qué factores importan y cómo se combinan?', d: 'M8 22L22 8h34v34L42 56H8zM8 22h34v34M42 22L56 8' },
    { id: 'fmea', nombre: 'FMEA', pregunta: '¿Qué puede fallar y qué atiendo primero?', d: 'M32 8l26 46H6zM32 24v14M32 46v.5' },
  ],
  black: [
    { id: 'perdidas', nombre: 'Matriz de pérdidas', pregunta: '¿Dónde pierde más la planta y qué proyecto vale la pena?', d: 'M8 8h48v48H8zM20 20h.01M32 20h.01M44 20h.01M20 32h.01M32 32h.01M44 32h.01M20 44h.01M32 44h.01M44 44h.01' },
    { id: 'variacion', nombre: 'Componentes de variación', pregunta: '¿De dónde viene la variación?', d: 'M32 6v14M12 34V20h40v14M32 20v14M6 34h12v14H6zM26 34h12v14H26zM46 34h12v14H46z' },
    { id: 'fraccionado', nombre: 'DOE fraccionado', pregunta: '¿Cómo pruebo muchos factores con pocas corridas?', d: 'M12 14h40L32 54zM12 14h.01M52 14h.01M32 54h.01' },
    { id: 'respuestas', nombre: 'Varias respuestas', pregunta: '¿Qué ajuste cumple todas las respuestas a la vez?', d: 'M32 12a20 20 0 100 40 20 20 0 000-40zM32 24a8 8 0 100 16 8 8 0 000-16zM32 4v10M32 50v10M4 32h10M50 32h10' },
    { id: 'qfod', nombre: '5QF0D', pregunta: '¿El control asegura cero defectos en la estación?', d: 'M32 6l26 19-10 31H16L6 25zM32 22l11 8-4 13H25l-4-13z' },
    { id: 'bc', nombre: 'Beneficio contra costo, duro y virtual', corto: 'Beneficio contra costo', pregunta: '¿Cuánto del beneficio llega al estado de resultados?', d: 'M10 16c0-5 10-9 22-9s22 4 22 9-10 9-22 9-22-4-22-9zM10 16v32c0 5 10 9 22 9s22-4 22-9V16M10 32c0 5 10 9 22 9s22-4 22-9' },
  ],
};

export const SELLOS = ['llamada', 'junta', 'gemba', 'dm', 'analyze', 'ic', 'cierre'];
export const SELLO_CORTO = { llamada: 'Llamada', junta: 'Junta', gemba: 'Gemba', dm: 'Medir', analyze: 'Causa', ic: 'Mejora', cierre: 'Cierre' };
export const SELLO_NOMBRE = { llamada: 'La llamada', junta: 'La junta', gemba: 'Gemba', dm: 'Definir y medir', analyze: 'Analizar', ic: 'Mejorar y controlar', cierre: 'Cierre' };
export const ESTADO_TXT = { pendiente: 'Pendiente', curso: 'En curso', pidio: 'Pidió sello', sellado: 'Sellado', devuelto: 'Devuelto con nota' };

export const ACCESOS = [
  { id: 'carpeta', titulo: 'Nuestra carpeta', texto: 'Los formatos en blanco de cada fase. Los llenan ustedes conforme avanzan.', boton: 'Abrir la carpeta',
    d: 'M8 8h38l10 10v38H8zM20 8v48M30 22h16M30 32h16M30 42h10M14 18h.1M14 32h.1M14 46h.1' },
  { id: 'caja', titulo: 'La caja de mesa', texto: 'Lo poco que va en papel: tablero, tarjetas y hojas para imprimir.', boton: 'Abrir la caja de mesa', href: 'materiales/index.html',
    d: 'M6 22l26-12 26 12v24L32 58 6 46zM6 22l26 12 26-12M32 34v24M19 16l26 12' },
  { id: '1x1', titulo: 'Mi 1x1', texto: 'El problema de su propia zona: cuatro entregas en 30 días.', boton: 'Abrir mi 1x1', href: 'mi1x1.html',
    d: 'M22 10a9 9 0 100 18 9 9 0 000-18zM6 54c0-11 7-18 16-18s16 7 16 18M40 24h18M40 34h18M44 44h14' },
  { id: 'laboratorio', titulo: 'El laboratorio de datos', texto: 'Los análisis completos de Green y Black: Pareto, mapas, experimentos y desgaste.', boton: 'Abrir el laboratorio', href: 'laboratorio.html',
    d: 'M24 6h16M27 6v18L10 52a5 5 0 004 7h36a5 5 0 004-7L37 24V6M18 42h28' },
  { id: 'facilitador', titulo: 'El modo facilitador', texto: 'Corroborar a cada mesa, llevar el tiempo y ver las respuestas. Pide clave.', boton: 'Abrir el modo facilitador', facilitador: true,
    d: 'M6 10h52v36H6zM6 22h52M22 10v36M40 10v36M24 58h16M32 46v12' },
];
