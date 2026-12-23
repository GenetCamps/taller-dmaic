/* Los formatos de la carpeta. Aquí solo va la hoja en blanco: qué se llena y cómo está acomodada.
   Lo que cada mesa escribe vive en su registro (DM_REG.carpeta). La guía y el ejemplo resuelto son del facilitador: datos/carpeta_guia.js.
   Nada de lo que encuentran en la planta se acomoda aquí solo: la mesa decide qué escribir y dónde.

   Una hoja: { id, n: nombre, c: nombre corto, f: fase, s: sello de su etapa, en: niveles, h: ficha de la guía de herramientas, q: qué pregunta contesta, b: [bloques] }
   Bloques:
     campos   { s, col, f: [[clave, rótulo, ayuda, ancho en columnas, renglones]] }
     tabla    { k, s, c: [[clave, rótulo, peso]], n: renglones, fijas: [rótulos del primer campo], mas: máximo de renglones }
     pez      { s }             seis ramas y la cabeza
     porques  { k, s }          causa directa y cinco porqués con su evidencia
     marcas   { k, s, o: [[valor, texto]], varias }
     croquis  { k, s, a }       dibujo a mano
     barras   { de, s, v }      dibuja lo que ellos escribieron en la tabla «de», en el orden en que lo escribieron
     linea    { de, s, v, meta }
     texto    { x }                                                                                                        */
(function () {
  "use strict";
  var T = ["yellow", "green", "black"], GB = ["green", "black"];
  var FASES = [["pre", "Preparar"], ["d", "Definir"], ["m", "Medir"], ["a", "Analizar"], ["i", "Mejorar"], ["c", "Controlar"]];
  var L = [];
  function H(id, f, s, n, c, h, q, b, en) { L.push({ id: id, f: f, s: s, n: n, c: c, h: h, q: q, b: b, en: en || T }); }

  /* ---------- Preparar ---------- */
  H("charter", "pre", "junta", "Charter del proyecto", "Charter", "problema", "¿Qué vamos a resolver, con quién y hasta dónde?", [
    { t: "campos", s: "El proyecto", col: 2, f: [["prob", "Problema en una frase", "Qué, dónde y cuánto", 2, 2], ["cli", "Cliente afectado", "Externo e interno", 1, 2], ["spon", "Sponsor", "Quién libera recursos", 1, 2], ["den", "Alcance, adentro", "Línea, parte, turnos", 1, 2], ["fue", "Alcance, afuera", "Lo que no se toca", 1, 2], ["res", "Restricciones y supuestos", "", 2, 2]] },
    { t: "tabla", k: "eq", s: "Equipo y roles", c: [["r", "Rol", 3], ["n", "Nombre", 3], ["t", "Tiempo", 1.2]], n: 6, fijas: ["Líder", "Dueño del proceso", "Calidad", "Ingeniería", "Mantenimiento", "Sponsor"] },
    { t: "campos", s: "Compromiso de salida por fase", col: 5, f: [["fd", "Definir", "Fecha", 1], ["fm", "Medir", "Fecha", 1], ["fa", "Analizar", "Fecha", 1], ["fi", "Mejorar", "Fecha", 1], ["fc", "Controlar", "Fecha", 1]] }
  ]);
  H("cincog", "pre", "gemba", "Las 5G en el gemba", "5G", "condiciones", "¿Fuimos, tocamos y medimos, o nos lo contaron?", [
    { t: "campos", s: "Genba, el lugar real", col: 2, f: [["g1a", "Fecha, hora y turno", "Cuando ocurre el problema", 1], ["g1b", "Con quién fueron", "Nombre y puesto", 1]] },
    { t: "campos", s: "Genbutsu, la pieza real", col: 2, f: [["g2a", "Número de parte, ¿la tienen en la mano?", "", 1], ["g2b", "Lo que ven en una frase", "Tamaño, forma, posición", 1]] },
    { t: "campos", s: "Genjitsu, los hechos", col: 2, f: [["g3a", "Lo que vieron, contaron y midieron", "No lo que les contaron", 1, 3], ["g3b", "Lo que no pudieron comprobar", "También es un resultado", 1, 3]] },
    { t: "campos", s: "Genri, el principio", col: 2, f: [["g4a", "Cómo debería funcionar", "Según diseño y física", 1, 2], ["g4b", "De dónde lo sacaron", "Ficha técnica, manual, plano", 1, 2]] },
    { t: "campos", s: "Gensoku, la regla", col: 2, f: [["g5a", "Qué estándar aplica", "ODS, carta de parámetros, especificación", 1, 2], ["g5b", "¿Se cumple? ¿Cuál es la brecha?", "Con números", 1, 2]] },
    { t: "croquis", k: "bien", s: "Cómo debe ser", a: "Dibujen la pieza o la condición correcta", m: 1 },
    { t: "croquis", k: "mal", s: "Cómo está", a: "Dibujen lo que encontraron y dónde", m: 1 }
  ]);
  H("gemba", "pre", "gemba", "Bitácora de gemba", "Bitácora", "gemba", "¿Qué está pasando y qué debería estar pasando?", [
    { t: "tabla", k: "bit", s: "Estación por estación", c: [["e", "Estación", 1.3], ["v", "Qué vemos", 2.4], ["t", "Qué tocamos o medimos", 2.2], ["p", "A quién preguntamos", 1.5], ["d", "Evidencia", 1.2]], n: 5, mas: 9 },
    { t: "campos", s: "La brecha", col: 2, f: [["qrep", "Qué está pasando", "Con número y lugar", 1, 2], ["qdep", "Qué debería estar pasando", "Según qué estándar", 1, 2], ["pc", "Punto de causa", "¿Hasta dónde caminaron hacia atrás para que el defecto ya no esté?", 2, 2]] }
  ]);
  H("hechos", "pre", "junta", "Hechos y opiniones", "Hechos", "hechos", "¿Lo sabemos o lo creemos?", [
    { t: "tabla", k: "h", s: "Lo que se dijo", c: [["f", "Frase", 3], ["q", "Quién la dijo", 1.4], ["t", "Hecho, opinión o supuesto", 1.5], ["c", "Cómo la comprobamos", 2.4]], n: 6, mas: 14 }
  ]);
  H("unoxuno", "pre", "gemba", "Hoja 1x1, solución de problemas", "1x1", "gemba", "¿Podemos resolverlo en la zona, hoy?", [
    { t: "campos", col: 4, f: [["fecha", "Fecha", "", 1], ["depto", "Departamento", "", 1], ["inv", "Investigador", "", 1], ["proc", "Proceso o gemba", "", 1]] },
    { t: "campos", s: "Comprendiendo la situación", col: 2, f: [["sint", "Problema inicial o síntoma", "Vago, general: ¿qué se dice?", 1, 3], ["imp", "Impacto actual", "¿Qué le duele al cliente o a la planta? Con números", 1, 3], ["real", "Problema real", "Una ocurrencia fuera de estándar, específica", 1, 3], ["punto", "Punto de causa", "Dónde y cuándo ocurre", 1, 3]] },
    { t: "campos", s: "Decisión colaborativa en el gemba", col: 2, f: [["dir", "Causa directa", "Lo primero que salió mal", 1, 3], ["cont", "Contramedida temporal y permanente", "A la causa directa", 1, 3], ["val", "Validar la contramedida", "Cómo van a medir que funcionó", 1, 2], ["ctrl", "¿La zona controla el 100%?", "Si no, se escala con evidencia y pasa a un A3", 1, 2]] },
    { t: "porques", k: "p", s: "Investigando las causas, cinco porqués", sin: 1 }
  ]);
  H("escala", "pre", "gemba", "Escalamiento, del 1x1 al A3", "Escalar", "contencion", "¿Qué parte no está en nuestras manos?", [
    { t: "tabla", k: "z", s: "¿Cuánto controla la zona?", c: [["f", "Factor", 3], ["p", "% del problema", 1], ["q", "Quién lo controla", 1.6], ["e", "Evidencia", 1.6]], n: 6, mas: 9 },
    { t: "campos", s: "Lo que se entrega", col: 2, f: [["r1", "1. Qué resolvió la zona", "Contramedida temporal y su efecto", 1, 2], ["r2", "2. Qué no puede resolver y por qué", "Qué porcentaje controla", 1, 2], ["r3", "3. Evidencia que lo respalda", "Datos, fotos, tarjetas", 1, 2], ["r4", "4. Dueño que lo recibe", "Área y nombre", 1, 2], ["r5", "5. Qué se pide exactamente y para cuándo", "Decisión, recurso o cambio", 1, 2], ["r6", "6. Qué pasa si no se atiende", "Dinero al año, riesgo con el cliente", 1, 2], ["r7", "7. Acuse de quien recibe", "Acepta o rechaza con razón, y cuándo lo revisan juntos", 2, 2]] },
    { t: "campos", s: "Firmas", col: 3, f: [["s1", "Líder de zona", "", 1], ["s2", "Dueño que recibe", "", 1], ["s3", "Gerente de planta", "", 1]] }
  ]);

  /* ---------- Definir ---------- */
  H("pareto", "d", "dm", "Pareto en tres niveles", "Pareto", "pareto", "¿Dónde se va la mayor parte de la pérdida?", [
    { t: "tabla", k: "n1", s: "Nivel 1, centro de trabajo", c: [["x", "Centro", 3], ["v", "Pérdida", 1.2], ["p", "%", .9], ["a", "% acum.", 1]], n: 6, mas: 10, m: 1 },
    { t: "barras", de: "n1", v: "v", m: 1 },
    { t: "tabla", k: "n2", s: "Nivel 2, tipo de defecto", c: [["x", "Defecto", 3], ["v", "Pérdida", 1.2], ["p", "%", .9], ["a", "% acum.", 1]], n: 6, mas: 10, m: 1 },
    { t: "barras", de: "n2", v: "v", m: 1 },
    { t: "tabla", k: "n3", s: "Nivel 3, número de parte", c: [["x", "Parte", 3], ["v", "Pérdida", 1.2], ["p", "%", .9], ["a", "% acum.", 1]], n: 5, mas: 10, m: 1 },
    { t: "barras", de: "n3", v: "v", m: 1 },
    { t: "campos", s: "Un solo foco", col: 2, f: [["foco", "Foco elegido", "Centro, defecto y parte", 1, 2], ["porq", "Por qué este", "Dinero, frecuencia, cliente, seguridad, control", 1, 2]] }
  ]);
  H("smart", "d", "dm", "Objetivo SMART", "SMART", "smart", "¿Cómo vamos a saber que lo logramos?", [
    { t: "tabla", k: "s", s: "Parte por parte", c: [["l", "Pregunta", 2.4], ["r", "Respuesta", 4]], n: 6, fijas: ["Concreto. ¿Qué van a reducir?", "Dónde. ¿Línea, parte, turno?", "Medible. ¿De cuánto a cuánto?", "Alcanzable. ¿Cuánto y por qué se puede?", "Relevante. ¿Cuánto vale al año?", "Con fecha. ¿Antes de cuándo?"] },
    { t: "campos", s: "En una sola frase", col: 1, f: [["obj", "Nuestro objetivo", "Sin causa ni solución escondida", 1, 3]] },
    { t: "campos", s: "La cuenta al año", col: 3, f: [["pp", "Pérdida del periodo", "", 1], ["dias", "Días hábiles del año entre días del periodo", "", 1], ["anual", "Pérdida al año", "", 1]] }
  ]);
  H("fenomeno", "d", "dm", "El fenómeno, 5W+1H", "5W+1H", "problema", "¿Qué pasa exactamente, sin decir por qué?", [
    { t: "tabla", k: "w", s: "Con dato y fuente", c: [["l", "Pregunta", 1.7], ["r", "Lo que saben", 4], ["f", "Fuente", 1.5]], n: 6, fijas: ["Qué. ¿Qué defecto y cómo se ve?", "Dónde. ¿Estación y zona de la pieza?", "Cuándo. ¿Turno, día, momento?", "Quién. ¿Quién lo detecta?", "Cuánto. ¿Piezas y dinero?", "Cómo. ¿Cómo aparece?"] },
    { t: "croquis", k: "fen", s: "Croquis del fenómeno", a: "Dibujen la pieza y marquen dónde aparece" }
  ]);

  /* ---------- Medir ---------- */
  H("datos", "m", "dm", "Plan de recolección de datos", "Plan de datos", "hoja", "¿Qué dato necesitamos y quién lo toma?", [
    { t: "tabla", k: "d", s: "Lo que van a medir", c: [["q", "Qué medir", 2.2], ["t", "Tipo de dato", 1.3], ["i", "Instrumento", 1.7], ["r", "Quién", 1.3], ["c", "Cada cuándo", 1.3], ["n", "Muestra", 1.2], ["g", "Dónde se guarda", 1.6]], n: 4, mas: 8 },
    { t: "campos", s: "Antes de empezar", col: 2, f: [["def", "Definición del defecto", "Que dos personas cuenten igual", 1, 2], ["est", "Cómo lo van a separar", "Turno, lote, máquina, zona", 1, 2]] }
  ]);
  H("verifica", "m", "dm", "Hoja de verificación", "Verificación", "hoja", "¿Cuántas veces pasa, dónde y cuándo?", [
    { t: "campos", col: 3, f: [["lin", "Línea y parte", "", 1], ["per", "Periodo", "", 1], ["qui", "Quién registra", "", 1]] },
    { t: "campos", s: "Los tipos de defecto se definen antes", col: 5, f: [["d1", "Defecto 1", "", 1], ["d2", "Defecto 2", "", 1], ["d3", "Defecto 3", "", 1], ["d4", "Defecto 4", "", 1], ["d5", "Defecto 5", "", 1]] },
    { t: "tabla", k: "v", s: "Una raya por evento, en el momento", c: [["f", "Fecha", 1.2], ["t", "Turno", 1], ["a", "Def. 1", 1], ["b", "Def. 2", 1], ["c", "Def. 3", 1], ["d", "Def. 4", 1], ["e", "Def. 5", 1], ["s", "Total", 1]], n: 8, mas: 20 },
    { t: "campos", s: "Lo que se ve al separar", col: 1, f: [["lee", "¿Dónde se concentra?", "Turno, día o defecto, con su número", 1, 2]] }
  ]);
  H("kappa", "m", "dm", "Sistema de medición, kappa", "Kappa", "kappa", "¿Dos personas ven lo mismo en la misma pieza?", [
    { t: "campos", s: "El estudio", col: 3, f: [["que", "Qué se califica", "Defecto y criterio", 1, 2], ["ins", "Quiénes revisan", "", 1, 2], ["n", "Piezas y rondas", "Buenas, malas y dudosas", 1, 2]] },
    { t: "tabla", k: "x", s: "Cruce de los dos inspectores", c: [["l", "", 2], ["m", "B dice mala", 1.4], ["b", "B dice buena", 1.4], ["t", "Total", 1]], n: 3, fijas: ["A dice mala", "A dice buena", "Total"] },
    { t: "campos", s: "La cuenta", col: 3, f: [["po", "Acuerdo observado", "Coinciden entre el total", 1], ["pe", "Acuerdo por azar", "", 1], ["k", "Kappa", "(observado menos azar) entre (1 menos azar)", 1]] },
    { t: "campos", s: "La decisión", col: 2, f: [["dec", "¿Se puede usar el dato?", "", 1, 2], ["arr", "Si no, ¿qué corrigen antes de seguir?", "Muestra límite, luz, criterio", 1, 2]] }
  ]);
  H("rr", "m", "dm", "Estudio del instrumento, R&R", "R&R", "rr", "¿La variación es de la pieza o de quien mide?", [
    { t: "campos", s: "El estudio", col: 3, f: [["car", "Característica y unidad", "", 1, 2], ["ins", "Instrumento", "", 1, 2], ["dis", "Personas, piezas y repeticiones", "", 1, 2]] },
    { t: "tabla", k: "r", s: "De dónde viene la variación", c: [["l", "Fuente", 2], ["v", "Cuánto", 1.4], ["q", "Qué quiere decir", 3]], n: 4, fijas: ["Repetibilidad, el instrumento", "Reproducibilidad, las personas", "Pieza a pieza", "Total"] },
    { t: "campos", s: "Cómo se lee", col: 2, f: [["dis2", "Discriminación", "¿Cuántas categorías distingue?", 1, 2], ["ver", "¿Se le puede creer? ¿Para qué sí y para qué no?", "", 1, 2]] }
  ], GB);
  H("base", "m", "dm", "Línea base y brecha", "Línea base", "imr", "¿De dónde partimos?", [
    { t: "campos", col: 3, f: [["ind", "Indicador y unidad", "", 1], ["per", "Periodo y muestra", "", 1], ["fue", "Fuente", "", 1]] },
    { t: "tabla", k: "b", s: "La serie en el tiempo", c: [["x", "Día o semana", 2], ["v", "Valor", 1.4], ["n", "Qué pasó ese día", 3]], n: 8, mas: 16, m: 1 },
    { t: "linea", de: "b", v: "v", meta: "meta", m: 1 },
    { t: "campos", s: "La brecha", col: 4, f: [["act", "Línea base", "", 1], ["meta", "Meta", "", 1], ["gap", "Brecha", "", 1], ["est", "¿Estable?", "", 1]] }
  ]);
  H("condiciones", "m", "gemba", "Condiciones básicas", "Condiciones", "condiciones", "¿La máquina y el método están como deben?", [
    { t: "tabla", k: "c", s: "Parámetro contra estándar", c: [["p", "Condición o parámetro", 2.6], ["e", "Estándar", 1.4], ["r", "Real medido", 1.4], ["o", "Bien o mal", 1], ["a", "Acción y responsable", 2]], n: 8, mas: 14 },
    { t: "campos", s: "Qué concluyen", col: 1, f: [["con", "Si todo salió bien y el defecto sigue, ¿qué les dice eso?", "", 1, 2]] }
  ], GB);

  /* ---------- Analizar ---------- */
  H("ishikawa", "a", "analyze", "Diagrama de Ishikawa", "Ishikawa", "ishikawa", "¿Qué pudo causarlo? Todo, sin escoger todavía", [
    { t: "pez", s: "Causas posibles" },
    { t: "tabla", k: "i", s: "Las que vale la pena revisar", c: [["c", "Causa", 3], ["r", "Rama", 1.2], ["e", "Evidencia que ya tienen", 2.2], ["p", "¿Probable?", 1]], n: 5, mas: 10 }
  ]);
  H("porques", "a", "analyze", "Cinco porqués con evidencia", "5 porqués", "porques", "¿Por qué pasa, hasta llegar a lo que sí podemos cambiar?", [
    { t: "porques", k: "a", s: "Causa probable A" },
    { t: "porques", k: "b", s: "Causa probable B" },
    { t: "campos", s: "Léanla al revés", col: 1, f: [["rev", "De abajo hacia arriba con «y por eso»", "Si no se sostiene, falta un paso", 1, 2]] }
  ]);
  H("esnoes", "a", "analyze", "Es y no es", "Es y no es", "mejorpeor", "¿Qué tiene de distinto donde sí pasa?", [
    { t: "tabla", k: "e", s: "Lo que ocurre contra lo que podría ocurrir y no ocurre", c: [["l", "Dimensión", 1.7], ["s", "Es", 2.2], ["n", "No es", 2.2], ["d", "Qué es distinto", 2], ["c", "Qué cambió", 1.8]], n: 8, fijas: ["Qué, la pieza", "Qué, el defecto", "Dónde, en la pieza", "Dónde, en el proceso", "Cuándo, la primera vez", "Cuándo, el patrón", "Cuánto, la extensión", "Cuánto, la tendencia"] },
    { t: "campos", s: "La pista", col: 1, f: [["pis", "¿A qué causa apuntan las diferencias?", "", 1, 2]] }
  ]);
  H("prioriza", "a", "analyze", "Priorizar las causas", "Priorizar", "ishikawa", "¿Cuáles comprobamos primero?", [
    { t: "tabla", k: "m", s: "Del 1, bajo, al 5, alto", c: [["c", "Causa posible", 3.4], ["i", "Impacto", 1], ["e", "Evidencia", 1], ["f", "Fácil de probar", 1.1], ["t", "Total", .9], ["v", "¿Se verifica?", 1.1]], n: 6, mas: 12 },
    { t: "campos", s: "El corte", col: 1, f: [["cor", "¿Por qué dejan fuera a las demás?", "", 1, 2]] }
  ]);
  H("prueba", "a", "analyze", "Hipótesis y prueba", "Prueba", "fisher", "¿Es la causa o solo lo parece?", [
    { t: "tabla", k: "p", s: "Plan de verificación", c: [["c", "Causa", 1.8], ["h", "Si cambio esto, entonces", 2.4], ["p", "Prueba y muestra", 2], ["r", "Resultado", 1.8], ["v", "¿Se confirma?", 1.1]], n: 4, mas: 8 },
    { t: "tabla", k: "f", s: "La prueba de dos condiciones", c: [["l", "Condición", 2.4], ["m", "Con defecto", 1.2], ["b", "Sin defecto", 1.2], ["n", "Total", 1], ["p", "%", 1]], n: 2 },
    { t: "campos", s: "Lo que concluyen", col: 3, f: [["vp", "Valor p", "", 1], ["rai", "Causa confirmada", "", 1, 2], ["fis", "Evidencia física que la acompaña", "", 1, 2]] }
  ]);
  H("doe", "a", "analyze", "Plan del experimento", "Experimento", "doe", "¿Qué movemos, cuánto y en qué orden?", [
    { t: "campos", s: "El propósito", col: 3, f: [["obj", "Objetivo", "", 1, 2], ["res", "Respuestas y cómo se miden", "", 1, 2], ["dis", "Diseño, corridas y réplicas", "", 1, 2]] },
    { t: "tabla", k: "f", s: "Factores", c: [["x", "Factor", 1.8], ["b", "Nivel bajo", 1], ["a", "Nivel alto", 1], ["t", "Teoría: qué esperan y por qué", 3.4]], n: 6, mas: 8 },
    { t: "campos", s: "Lo que no se mueve", col: 2, f: [["rui", "Ruidos y cómo los controlan", "Turno, lote, máquina, operador", 1, 2], ["ale", "Orden de las corridas y restricciones", "Qué factor cuesta cambiar", 1, 2]] }
  ], GB);
  H("efectos", "a", "analyze", "Lectura del experimento", "Efectos", "efectos", "¿Qué manda, hacia dónde y qué tan seguros estamos?", [
    { t: "tabla", k: "e", s: "De mayor a menor", c: [["x", "Factor o interacción", 2.2], ["v", "Efecto", 1], ["s", "¿Significativo?", 1.2], ["q", "Qué quiere decir en la máquina", 3]], n: 6, mas: 10 },
    { t: "campos", s: "La receta", col: 2, f: [["opt", "Ajuste propuesto", "", 1, 2], ["pre", "Lo que se espera", "Con su intervalo", 1, 2], ["dud", "Lo que el modelo no puede asegurar", "Alias, extrapolación, grados de libertad", 1, 2], ["con", "Corrida de confirmación", "Cuántas piezas y con qué criterio", 1, 2]] }
  ], GB);
  H("respuestas", "a", "analyze", "Un ajuste para varias respuestas", "Compromiso", "respuestas", "¿Qué ganamos y qué cedemos con un solo ajuste?", [
    { t: "tabla", k: "r", s: "Las respuestas", c: [["x", "Respuesta", 1.8], ["m", "Meta", 1.2], ["l", "Límites", 1.4], ["p", "Previsto", 1.2], ["d", "Deseabilidad", 1.2], ["f", "Qué factor la mueve", 2]], n: 4, mas: 6 },
    { t: "campos", s: "El compromiso", col: 2, f: [["aju", "Ajuste elegido", "", 1, 2], ["ced", "Qué queda al límite y qué riesgo aceptan", "", 1, 2]] }
  ], ["black"]);

  /* ---------- Mejorar ---------- */
  H("pugh", "i", "ic", "Contramedidas y Pugh", "Pugh", "pugh", "¿Cuál conviene más y por qué?", [
    { t: "tabla", k: "j", s: "Ideas por jerarquía", c: [["l", "Tipo", 1.6], ["r", "Ideas contra la causa raíz", 5]], n: 4, fijas: ["Eliminar la causa", "Prevenir, a prueba de error", "Detectar, que no avance", "Mitigar el daño"] },
    { t: "tabla", k: "u", s: "Del 1, malo, al 5, muy bueno. La efectividad vale triple", c: [["o", "Opción", 3], ["c", "Costo", .9], ["t", "Tiempo", .9], ["e", "Efectividad", 1.1], ["f", "Facilidad", 1], ["s", "Total %", 1]], n: 3, mas: 6 },
    { t: "campos", s: "La decisión", col: 2, f: [["ele", "Opción elegida y por qué", "", 1, 3], ["no", "Qué hacen con las que no ganaron", "", 1, 3]] }
  ]);
  H("fmea", "i", "ic", "FMEA ligero", "FMEA", "fmea", "¿Qué puede salir mal con la contramedida?", [
    { t: "tabla", k: "m", s: "Severidad, ocurrencia y detección del 1 al 10. NPR es el producto", c: [["p", "Paso", 1.6], ["f", "Qué puede fallar", 1.8], ["e", "Efecto", 1.6], ["s", "S", .5], ["c", "Causa", 1.6], ["o", "O", .5], ["k", "Control actual", 1.5], ["d", "D", .5], ["n", "NPR", .7], ["a", "Acción y dueño", 2]], n: 4, mas: 9 }
  ]);
  H("plan", "i", "ic", "Plan de acción y piloto", "Piloto", "piloto", "¿Quién hace qué y cómo sabremos si funcionó?", [
    { t: "campos", s: "El criterio se escribe antes de arrancar", col: 4, f: [["don", "Dónde y cuánto dura", "", 1, 2], ["cri", "Criterio de éxito", "Con número y base", 1, 2], ["mid", "Quién mide y cómo", "", 1, 2], ["reg", "Si no cumple, ¿a dónde regresan?", "", 1, 2]] },
    { t: "tabla", k: "a", s: "Plan 5W+1H", c: [["q", "Qué", 2.4], ["r", "Quién", 1.2], ["c", "Cuándo", 1], ["d", "Dónde", 1.1], ["p", "Por qué", 1.7], ["o", "Cómo", 1.7], ["e", "Estatus", 1]], n: 5, mas: 10 },
    { t: "campos", s: "Resultado del piloto", col: 2, f: [["r1", "Qué salió, con número", "", 1, 2], ["r2", "¿Cumple? ¿Se escala?", "", 1, 2]] }
  ]);

  /* ---------- Controlar ---------- */
  H("control", "c", "ic", "Seguimiento y estandarización", "Seguimiento", "estandar", "¿Se sostiene cuando nadie está viendo?", [
    { t: "campos", col: 3, f: [["ind", "Indicador y unidad", "", 1], ["bas", "Línea base", "", 1], ["meta", "Meta", "", 1]] },
    { t: "tabla", k: "w", s: "Semana por semana", c: [["x", "Semana", 1], ["v", "Valor", 1.2], ["n", "Qué pasó y qué hicieron", 3.4]], n: 8, mas: 12, m: 1 },
    { t: "linea", de: "w", v: "v", meta: "meta", m: 1 },
    { t: "tabla", k: "b", s: "Blindaje en los cuatro frentes", c: [["l", "Frente", 1.4], ["r", "Qué cambió y dónde quedó escrito", 4], ["d", "Dueño", 1.4]], n: 4, fijas: ["Máquina", "Método", "Mano de obra", "Material"] }
  ]);
  H("plancontrol", "c", "ic", "Plan de control", "Plan de control", "plancontrol", "¿Qué vigilamos, con qué y quién reacciona?", [
    { t: "tabla", k: "k", s: "Características que se vigilan", c: [["x", "Característica", 1.8], ["e", "Especificación", 1.4], ["i", "Instrumento", 1.4], ["n", "Muestra", 1], ["f", "Frecuencia", 1.2], ["r", "Responsable", 1.3], ["a", "Si se sale", 2]], n: 5, mas: 10 }
  ], GB);
  H("reaccion", "c", "ic", "Tarjeta del plan de reacción", "Reacción", "plancontrol", "Si se sale, ¿qué hace el turno sin preguntar?", [
    { t: "campos", s: "Para pegarse en la línea", col: 1, f: [["d", "1. Disparador", "Qué valor y cuánto tiempo", 1, 2], ["q", "2. Qué se hace de inmediato", "", 1, 2], ["w", "3. Quién y a quién escala", "Con horas", 1, 2], ["c", "4. Dónde y cuándo se revisa", "", 1, 2], ["f", "5. Cómo se cierra", "", 1, 2]] }
  ]);
  H("qfod", "c", "ic", "Cinco preguntas de cero defectos", "Cero defectos", "qfod", "¿El control asegura cero defectos en la estación?", [
    { t: "tabla", k: "q", s: "Del 1 al 5, antes y después", c: [["l", "Pregunta", 3], ["a", "Antes", .8], ["d", "Después", .9], ["p", "Qué evidencia lo sostiene", 2.6]], n: 5, fijas: ["¿Están claros los ajustes para cero defectos?", "¿Son fáciles de poner?", "¿Se mantienen o varían fuera de rango?", "¿Se ve cuando la condición cambia?", "¿Es fácil regresar al ajuste?"] },
    { t: "campos", s: "La más baja manda", col: 1, f: [["sig", "¿Qué van a mejorar primero?", "", 1, 2]] }
  ], ["black"]);
  H("yokoten", "c", "cierre", "Beneficio, yokoten y lecciones", "Yokoten", "bc", "¿Cuánto valió y dónde más sirve?", [
    { t: "campos", s: "Beneficio contra costo", col: 4, f: [["b", "Beneficio al año", "", 1], ["c", "Costo", "", 1], ["n", "Ahorro neto", "", 1], ["r", "Relación B/C", "", 1], ["cta", "La cuenta, a la vista", "De dónde sale cada número", 3, 2], ["fin", "Quién lo validó", "", 1, 2]] },
    { t: "tabla", k: "y", s: "Dónde más aplica", c: [["x", "Línea o planta", 2.4], ["p", "Pérdida ahí", 1.2], ["r", "Responsable", 1.4], ["f", "Fecha", 1], ["o", "Qué hay que ajustar allá", 2.2]], n: 3, mas: 7 },
    { t: "campos", s: "Lecciones", col: 3, f: [["l1", "Qué funcionó", "", 1, 3], ["l2", "Qué harían distinto", "", 1, 3], ["l3", "Para otro equipo", "", 1, 3]] }
  ]);
  H("a3", "c", "cierre", "A3 del caso", "A3", "a3", "¿Se entiende el proyecto en 60 segundos?", [
    { t: "campos", s: "Resumen ejecutivo", col: 1, f: [["res", "De cuánto a cuánto, cuánto vale y cuál fue la causa raíz", "", 1, 2]] },
    { t: "campos", col: 5, a3: 1, f: [["d", "Definir. El problema", "Qué, dónde y cuánto. Pareto. SMART", 1, 9], ["m", "Medir. La línea base", "Fenómeno, línea base, sistema de medición", 1, 9], ["a", "Analizar. La causa raíz", "Causas probables, porqués, prueba", 1, 9], ["i", "Mejorar. La contramedida", "Pugh, piloto, blindaje", 1, 9], ["c", "Controlar. El resultado", "Seguimiento, reacción, yokoten", 1, 9]] },
    { t: "campos", s: "Datos duros del cierre", col: 6, f: [["x1", "Beneficio", "", 1], ["x2", "Costo", "", 1], ["x3", "Ahorro neto", "", 1], ["x4", "B/C", "", 1], ["x5", "Reducción", "", 1], ["x6", "Validó", "", 1]] }
  ]);

  window.DM_FORMATOS = { fases: FASES, lista: L, de: function (n) { return L.filter(function (x) { return x.en.indexOf(n) >= 0; }); }, uno: function (id) { return L.filter(function (x) { return x.id === id; })[0] || null; }, ramas: [["mo", "Mano de obra"], ["mq", "Máquina"], ["mt", "Material"], ["me", "Método"], ["md", "Medición"], ["ma", "Medio ambiente"]] };
})();
