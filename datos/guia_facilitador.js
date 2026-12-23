/* Guía del facilitador. Caso Yellow: la burbuja del DP-220.
   Caso ficticio: Interiores Sierra Madre y Automotores Aurora no existen.
   Expone window.DM_GUIA = { campos, yellow: { horario, verdad, etapas } }.
   Las cifras salen de datos/caso.js, datos/hallazgos.js, js/causa.js y js/evaluacion.js.
   Donde el cuaderno impreso dice otra cosa, manda el sitio (ver verdad.diferencias_con_el_cuaderno).
   La guía de Green y de Black lleva esta misma forma dentro de privado/guion_green.json y
   privado/guion_black.json (clave "guia"), porque tiene datos reales. */
(function () {
  "use strict";

  /* Qué significa cada campo. El tablero puede pintarlos en este orden. */
  var CAMPOS = {
    apertura_de_cada_etapa: "Tres líneas que se leen en cinco segundos y van hasta arriba: sigue, corta_cuando y respuesta.",
    sigue: "Qué sigue ahora, en una línea.",
    corta_cuando: "Cuánto dura la etapa y cuándo cortarla aunque no hayan terminado.",
    respuesta: "La respuesta del caso para esa etapa: qué es verdad, qué pista es falsa y por qué.",
    id: "Id del sello (llamada, junta, gemba, dm, analyze, ic, cierre).",
    sello: "El mismo id del sello, como pide el contrato.",
    etapa_app: "Id de la etapa en js/app.js. Solo cambia en la primera: apertura.",
    nombre: "Nombre de la etapa para mostrar.",
    inicio: "Hora del taller en que empieza (horas:minutos desde el arranque).",
    fin: "Hora en que termina el trabajo de la etapa.",
    pausa: "Descanso o comida que sigue a la etapa, si lo hay.",
    min: "Minutos de trabajo de la etapa, sin contar la pausa.",
    videos: "Videos del caso que se pasan en la etapa.",
    tiempos: "Minuto a minuto: de, a, que.",
    objetivo: "Para qué sirve la etapa.",
    antes: "Qué preparar antes de empezar.",
    di: "Frases para leer en voz alta. Están escritas para la mesa.",
    hacen: "Qué hace la mesa.",
    descubren: "Qué debe descubrir la mesa. Si no lo dicen ellos, no lo digas tú: pregunta.",
    preguntas: "Preguntas detonadoras (p) con la respuesta esperada (r).",
    atorados: "Qué hacer si se atoran.",
    errores: "Errores comunes y cómo responder sin dar la respuesta.",
    evidencia: "Qué evidencia o tarjeta entra y cómo se gana.",
    clave: "Resultados esperados de cada ejercicio, con sus números.",
    sello_pide: "Qué entrega la mesa, qué revisa solo el sitio, qué corroboras tú y una pregunta para sellar.",
    cierre: "Frase para cerrar la etapa y pasar a la siguiente.",
    verdad_si_te_preguntan: "Lista de preguntas probables de una mesa con su respuesta (p, r)."
  };

  var HORARIO = [
    { id: "llamada", nombre: "La llamada", inicio: "0:00", fin: "0:20" },
    { id: "junta", nombre: "La junta", inicio: "0:20", fin: "0:50" },
    { id: "gemba", nombre: "Gemba y 1x1", inicio: "0:50", fin: "1:50", pausa: "Descanso de 1:50 a 2:00" },
    { id: "dm", nombre: "Definir y medir", inicio: "2:00", fin: "3:20", pausa: "Comida de 3:20 a 4:00" },
    { id: "analyze", nombre: "Analizar", inicio: "4:00", fin: "5:20", pausa: "Descanso de 5:20 a 5:30" },
    { id: "ic", nombre: "Mejorar y controlar", inicio: "5:30", fin: "6:40" },
    { id: "cierre", nombre: "Cierre", inicio: "6:40", fin: "7:00" }
  ];

  /* ------------------------------------------------------------------ */
  /* La verdad del caso, en una página                                   */
  /* ------------------------------------------------------------------ */
  var VERDAD = {
    en_corto: [
      "Compras cambió de adhesivo por precio hace unas cinco semanas.",
      "Nadie actualizó la ODS-L2-014, porque nadie es dueño del control de cambios.",
      "La ODS pide reposar de 5 a 8 minutos y no habla de temperatura. El adhesivo nuevo tiene una ventana que se acorta con el calor: a 29 °C es de 2 a 4 minutos.",
      "En el 2.º turno la nave está a 28.9 °C, el extractor está apagado y el carrito espera de 7 a 9 minutos. Se lamina fuera de ventana.",
      "La burbuja aparece de 2 a 6 horas después, en la esquina inferior junto a la manija. Por eso la planta no la ve y el cliente sí."
    ],

    historia: [
      { titulo: "Qué pide el cliente",
        texto: "El Sr. Villarreal, de calidad de proveedores de Automotores Aurora, abre el reporte 8D-AUR-0457. En 3 semanas devolvieron 3 veces el panel DP-220, LH y RH, con burbuja en el vinil. Son 10 piezas en total. Pide plan de contención en 24 horas y causa raíz en 15 días. Si el defecto sigue, Aurora inspecciona en la planta con cargo a Sierra Madre." },
      { titulo: "Cuánto cuesta",
        texto: "En 35 días la planta tiró 116.0 mil USD de scrap. L2 Laminado puertas es el centro más caro: 41.6 mil, 36%. Dentro de L2, la burbuja es el defecto más caro: 14.6 mil, 35%. Dentro de la burbuja, el DP-220 LH y RH suma 11.0 mil, 75%. Eso es 2.20 mil por semana y cerca de 110 mil USD al año." },
      { titulo: "Dónde y cuándo nace",
        texto: "En la estación 50, laminado. La burbuja sale siempre en la esquina inferior, a menos de 4 cm de la manija, y aparece de 2 a 6 horas después de laminar. En 10 días hubo 215 burbujas: 42 en el 1.er turno, 118 en el 2.º y 55 en el 3.º. El 2.º turno concentra 55%." },
      { titulo: "Qué la provoca",
        texto: "El vinil se lamina fuera de la ventana de tiempo abierto del adhesivo. En el 2.º turno el carrito espera de 7 a 9 minutos entre la estación 30 y la 50, y a 29 °C la ventana es de 2 a 4 minutos. La prueba A/B lo confirma: fuera de ventana, 15 de 80 piezas con burbuja. Dentro, 4 de 80. Fisher da p = 0.0128." },
      { titulo: "Por qué el sistema lo permite",
        texto: "Nadie ve el tiempo: no hay reloj ni temporizador. La ODS-L2-014 rev. 2 pide reposar de 5 a 8 minutos, sin ventana por temperatura, y su revisión es anterior al cambio de adhesivo. Paty cuenta que se copió de la ficha del adhesivo anterior y que nadie le avisó del cambio. La causa raíz es un hueco del sistema: Compras cambió de adhesivo por precio y no había dueño de control de cambios que actualizara la ODS." },
      { titulo: "Qué lo empeora",
        texto: "Tres agravantes. El 2.º turno es el más caliente: 28.9 °C contra 22.1 y 24.0. El extractor del área de adhesivo no opera en el 2.º turno: la OT 4471 lleva 6 semanas pendiente. Y la inspección final no tiene muestra límite: Lupita y Marcos no coinciden, kappa de 0.342." },
      { titulo: "Qué lo arregla",
        texto: "El primer piloto, un temporizador fijo a 6 minutos en todos los turnos, da 18 de 200 piezas con burbuja, 9%. No cumple el criterio de menos de 6%. El equipo regresa a Analyze y encuentra la X que faltaba: temperatura y extractor. El segundo piloto, con ventana por temperatura en la ODS, temporizador con esa ventana y extractor reparado, da 7 de 200, 3.5%. Cumple." },
      { titulo: "Cómo se sostiene",
        texto: "Ocho semanas de control: 1.0, 0.9, 1.1, 1.0, 1.5, 1.3, 0.9 y 0.8 mil USD. Promedio 1.06 contra una base de 2.20: baja 52%. Las semanas 5 y 6 rebasan la meta de 1.10, el plan de reacción las atiende y las semanas 7 y 8 se recuperan. Beneficio anual 56.9 mil USD, costo 5.7 mil, B/C de 10 a 1, ahorro neto 51.2 mil. El cliente cierra el 8D." }
    ],

    linea_de_tiempo: [
      { cuando: "Hace 6 semanas", que: "Mantenimiento abre la OT 4471: extractor del área de adhesivo con balero dañado y caudal bajo. Sigue pendiente.", fuente: "E10" },
      { cuando: "Hace unas 5 semanas", que: "Compras cambia de adhesivo por precio. Llega el tambo «ADH v2». Nadie avisa a Ingeniería de proceso.", fuente: "Hallazgo G06 y entrevista a Paty" },
      { cuando: "Día 3", que: "El proveedor de vinil cambia de lote: llega el lote 4512. Es la coincidencia.", fuente: "Frase 8 de la junta y hallazgo G08" },
      { cuando: "Hace 3 semanas", que: "Beto entra como operador nuevo al 2.º turno.", fuente: "Personajes y hallazgo G09" },
      { cuando: "Últimas 3 semanas", que: "Aurora devuelve 3 veces el DP-220. Diez piezas.", fuente: "E01 y E05" },
      { cuando: "Hoy", que: "Llama Villarreal. Corren 24 horas para contener y 15 días para la causa raíz.", fuente: "E01 y video V1" },
      { cuando: "Semana 6", que: "Piloto 1: temporizador fijo a 6 minutos, lunes a viernes, todos los turnos. 9%.", fuente: "Video V5 y E15" },
      { cuando: "Semana 8", que: "Piloto 2: ventana por temperatura y extractor reparado, lunes a viernes. 3.5%.", fuente: "Video V5 y E16" },
      { cuando: "Después", que: "Ocho semanas de control.", fuente: "E17" },
      { cuando: "Dato para desarmar la culpa", que: "Las cinco semanas de la base están parejas: 2.1, 2.3, 2.2, 2.3 y 2.1 mil USD. El scrap no subió cuando llegó Beto.", fuente: "E17" }
    ],

    cadena: [
      { eslabon: "Síntoma", texto: "Aurora devolvió 3 veces el DP-220 por burbuja. 8D abierto.", prueba: "E01 o E05", tarjeta: "K1" },
      { eslabon: "Punto de causa", texto: "Estación 50, esquina inferior junto a la manija, sobre todo en el 2.º turno.", prueba: "E05, E08 o E04", tarjeta: "K2" },
      { eslabon: "Causa directa", texto: "Se lamina fuera de la ventana de tiempo abierto del adhesivo.", prueba: "E13 o E06", tarjeta: "K3" },
      { eslabon: "Por qué 1 y 2", texto: "El carrito espera de 7 a 9 minutos y nadie lo ve: no hay reloj ni temporizador.", prueba: "E08, E13 o los hallazgos del carrito y del reloj", tarjeta: "K4" },
      { eslabon: "Por qué 3", texto: "La ODS dice reposo de 5 a 8 minutos, sin ventana por temperatura.", prueba: "E09, E06 o el hallazgo de la ODS", tarjeta: "K5" },
      { eslabon: "Por qué 4", texto: "La ODS se copió de la ficha del adhesivo anterior (3 a 6 minutos a 23 °C).", prueba: "E09, E06 o el hallazgo del tambo", tarjeta: "K6" },
      { eslabon: "Causa raíz", texto: "Cambiaron de adhesivo por precio sin dueño de control de cambios que actualizara la ODS.", prueba: "E09 o el hallazgo del tambo", tarjeta: "K7" }
    ],

    agravantes: [
      { que: "2.º turno caliente: 28.9 °C. La ventana se acorta a 2 a 4 minutos.", prueba: "E07, E06 o E08", rama: "Medio ambiente", tarjeta: "K8" },
      { que: "Extractor del área de adhesivo parado. OT 4471 pendiente hace 6 semanas.", prueba: "E10 o E07", rama: "Máquina o medio ambiente", tarjeta: "K9" },
      { que: "Inspección sin muestra límite. Los inspectores no coinciden: kappa de 0.342.", prueba: "E11 o E12", rama: "Medición", tarjeta: "K10" }
    ],

    pistas_falsas: [
      { pista: "El lote nuevo de vinil, 4512", quien_la_empuja: "Ana lo dice como dato. Salazar quiere cambiar de proveedor.",
        por_que_es_falsa: "Coincide en el tiempo y nada más. Lote anterior 9 de 60 con burbuja, lote nuevo 8 de 60. Fisher da p = 1.00.",
        prueba: "E14", lleva_a: "C5 si proponen cambiar de proveedor. Costaría 22% más.",
        cuidado: "p = 1.00 significa sin evidencia de diferencia. No significa inocente demostrado." },
      { pista: "Beto, el operador nuevo", quien_la_empuja: "Salazar: «Beto es nuevo, por eso sale mal».",
        por_que_es_falsa: "Beto lleva 3 semanas y el scrap ya estaba en 2.20 mil por semana desde 5 semanas atrás. Trabaja con el mismo método que Rosa y sigue la ODS paso a paso.",
        prueba: "E17 (base pareja) y el hallazgo de Beto en la estación 30", lleva_a: "C2",
        cuidado: "E08 muestra el turno, no a la persona." },
      { pista: "«Los operadores no se fijan en el tiempo»", quien_la_empuja: "Marcos.",
        por_que_es_falsa: "No hay reloj, temporizador ni hora en los carritos. Nadie puede fijarse en algo que no se ve.",
        prueba: "Hallazgo de la pared sin reloj en la estación 40", lleva_a: "C2 si la ponen en la cadena",
        cuidado: "Es culpar a la persona con otras palabras." },
      { pista: "«El adhesivo nuevo es malo»", quien_la_empuja: "Salazar.",
        por_que_es_falsa: "El adhesivo no es malo: tiene otra ventana. Con la ventana correcta y el extractor, el piloto 2 da 3.5%.",
        prueba: "E06 y E16", lleva_a: "Ningún final propio. Distrae de la ODS.",
        cuidado: "Que cambió es un hecho. Que es malo es opinión." },
      { pista: "«Es normal en esta línea, siempre ha pasado»", quien_la_empuja: "Marcos.",
        por_que_es_falsa: "Es opinión. La hoja de verificación da 21.5 burbujas por día y el cliente ya devolvió 3 veces.",
        prueba: "E08 y E01", lleva_a: "Ningún final propio. Frena la investigación.",
        cuidado: "«Siempre» no es dato." },
      { pista: "Inspección al 100% como solución", quien_la_empuja: "Lupita.",
        por_que_es_falsa: "Contiene, no elimina. El defecto sigue naciendo. Además la burbuja aparece horas después y la inspección ni siquiera es confiable sin muestra límite.",
        prueba: "E05 y E11", lleva_a: "C1",
        cuidado: "Sí va en la contención, acompañada. Lo malo es dejarla sola o como solución permanente." },
      { pista: "El rodillo de laminado gastado", quien_la_empuja: "Marcos: «seguro de ahí salen las burbujas».",
        por_que_es_falsa: "El desgaste es leve y parejo. Si fuera el rodillo, la burbuja saldría a lo largo de todo su recorrido y al instante. Sale en una sola esquina y horas después.",
        prueba: "E05", lleva_a: "El tablero la marca como pista falsa.",
        cuidado: "Es un supuesto: suena lógico y nadie lo verificó." },
      { pista: "El manómetro de la pistola", quien_la_empuja: "Beto: «la aguja brinca».",
        por_que_es_falsa: "La aguja oscila poco, siempre en la franja verde, y la capa sale uniforme. Es igual en todos los turnos: no explica 118 contra 42.",
        prueba: "E08", lleva_a: "El tablero la marca como pista falsa.",
        cuidado: "Beto no miente. Supone." },
      { pista: "«Ya tenemos la causa raíz» al ver la prueba A/B", quien_la_empuja: "La propia mesa, con prisa.",
        por_que_es_falsa: "El tiempo abierto es la causa directa. Dentro de ventana todavía queda 5% de burbuja: hay otra X. Y falta explicar por qué el sistema deja laminar fuera de ventana.",
        prueba: "E13 y E15", lleva_a: "C1, o a elegir el temporizador fijo y verlo fallar.",
        cuidado: "El piloto 1 existe para que lo vivan." }
    ],

    pruebas: [
      { id: "E01", titulo: "Queja del cliente", demuestra: "Qué pide Aurora y para cuándo: 3 devoluciones en 3 semanas, contención en 24 horas, causa raíz en 15 días.", no_demuestra: "Ninguna causa." },
      { id: "E02", titulo: "Pareto N1, scrap por centro", demuestra: "L2 Laminado puertas es el centro más caro: 41.6 de 116.0 mil USD, 36%.", no_demuestra: "Qué defecto ni qué parte." },
      { id: "E03", titulo: "Pareto N2, defectos en L2", demuestra: "La burbuja es el defecto más caro de L2: 14.6 de 41.6, 35%.", no_demuestra: "En qué parte." },
      { id: "E04", titulo: "Pareto N3, burbuja por parte", demuestra: "El foco: DP-220 LH 5.9 y RH 5.1, 11.0 mil USD en 35 días, cerca de 110 mil al año.", no_demuestra: "La causa." },
      { id: "E05", titulo: "Croquis del defecto", demuestra: "Siempre la misma zona, a menos de 4 cm de la manija, y aparece de 2 a 6 horas después. Descarta el rodillo.", no_demuestra: "Por qué sale en esa esquina. El caso no lo explica." },
      { id: "E06", titulo: "Ficha técnica del adhesivo", demuestra: "La ventana depende de la temperatura: 20 °C de 4 a 8 minutos, 23 °C de 3 a 6, 26 °C de 2.5 a 5, 29 °C de 2 a 4 y 32 °C de 1.5 a 3.", no_demuestra: "Que el adhesivo sea malo." },
      { id: "E07", titulo: "Bitácora de temperatura", demuestra: "Promedio por turno: 22.1, 28.9 y 24.0 °C. El extractor del área de adhesivo no opera en el 2.º turno.", no_demuestra: "Que la temperatura sola cause la burbuja. Agrava." },
      { id: "E08", titulo: "Hoja de verificación", demuestra: "42, 118 y 55 burbujas por turno en 10 días. Línea base 21.5 por día. Meta 10.75.", no_demuestra: "Que la gente del 2.º turno trabaje mal." },
      { id: "E09", titulo: "ODS-L2-014 rev. 2", demuestra: "Paso 5: reposar de 5 a 8 minutos. Sin ventana por temperatura, sin dueño de control de cambios y con revisión anterior al cambio de adhesivo.", no_demuestra: "Que lo escrito sea correcto." },
      { id: "E10", titulo: "Orden de trabajo OT 4471", demuestra: "Extractor con balero dañado y caudal bajo, pendiente hace 6 semanas. En el 2.º turno se apaga porque hace ruido y el área se carga de solvente.", no_demuestra: "Que el extractor sea la causa raíz. Agrava." },
      { id: "E11", titulo: "MSA intento 1", demuestra: "Sin muestra límite, Lupita y Marcos coinciden en 28 de 40. Po = 0.70, kappa = 0.342. No confiable.", no_demuestra: "Que un inspector sea mejor que el otro." },
      { id: "E12", titulo: "MSA intento 2", demuestra: "Con muestra límite y criterio escrito coinciden en 37 de 40. Po = 0.925, kappa = 0.842. Confiable.", no_demuestra: "Nada sobre la causa. Habilita medir." },
      { id: "E13", titulo: "A/B del tiempo abierto", demuestra: "Fuera de ventana 15 de 80, 18.8%. Dentro 4 de 80, 5.0%. Fisher p = 0.0128. El tiempo abierto sí influye.", no_demuestra: "La causa raíz. Y queda 5% sin explicar." },
      { id: "E14", titulo: "A/B del lote de vinil", demuestra: "Lote A 9 de 60, 15.0%. Lote B 8 de 60, 13.3%. Fisher p = 1.00. Sin evidencia de diferencia.", no_demuestra: "Que el lote sea inocente. Solo que no hay razón para actuar sobre él." },
      { id: "E15", titulo: "Piloto 1, solo temporizador", demuestra: "Temporizador fijo a 6 minutos, sin ventana por temperatura y sin extractor: 18 de 200, 9.0%. No pasa el criterio de menos de 6%.", no_demuestra: "Que el temporizador no sirva. Sirve si lleva la ventana correcta." },
      { id: "E16", titulo: "Piloto 2, ventana y extractor", demuestra: "Ventana por temperatura en la ODS, temporizador con esa ventana y extractor reparado: 7 de 200, 3.5%. Pasa.", no_demuestra: "Cuánto aporta cada cambio por separado. Se hicieron juntos." },
      { id: "E17", titulo: "Semanas de control", demuestra: "Base 2.20. Después: 1.0, 0.9, 1.1, 1.0, 1.5, 1.3, 0.9 y 0.8. Promedio 1.06, baja 52%. Semanas 5 y 6 arriba de 1.10.", no_demuestra: "Por qué subieron las semanas 5 y 6. El caso no lo dice." },
      { id: "E18", titulo: "Lo que pasó después", demuestra: "Es el final de cada mesa. Está sellada y la abres tú.", no_demuestra: "Depende de la ruta de la mesa." }
    ],

    finales: [
      { id: "C8", titulo: "Llegaron a la causa raíz",
        se_dispara_si: "No hay ninguna razón de los otros finales, la acción correctiva fue actualizar la ODS con ventana por temperatura, temporizador, extractor y dueño de control de cambios, y el control fue de 8 semanas con plan de reacción. También sale si la mesa todavía no decide el control, regresó a Analyze con el piloto fallido y no culpó a nadie.",
        que_pasa: "ODS corregida, ventana por temperatura, extractor reparado y dueño de control de cambios. Ocho semanas de control y B/C de 10 a 1. El cliente cierra el 8D.",
        como_se_evita: "Es el final bueno." },
      { id: "C2", titulo: "Culparon a Beto",
        se_dispara_si: "Cualquiera de estas: marcaron la frase 3 como hecho en la junta, eligieron buscar al culpable en la contención, le preguntaron a Rosa en tono de culpa, hicieron una pregunta de culpa sobre Beto, Rosa o el operador en una entrevista, pusieron a una persona en la cadena del tablero, eligieron separar a Beto o recapacitarlo y amonestarlo.",
        que_pasa: "Beto renuncia. El 2.º turno ya no hace propuestas. Dos semanas después, el defecto sigue igual con otro operador.",
        como_se_evita: "Preguntando por el método y pidiendo el dato antes de nombrar a alguien." },
      { id: "C5", titulo: "Cambiaron de proveedor de vinil",
        se_dispara_si: "Eligieron cambiar de proveedor de vinil como acción correctiva, o en una entrevista hablaron de cambiar o regresar el vinil o el proveedor.",
        que_pasa: "Costó 22% más y el defecto no cambió. Se pagó un cambio que no tocaba la causa.",
        como_se_evita: "Probando la hipótesis con el A/B de lote antes de gastar." },
      { id: "C1", titulo: "Cerraron en la causa directa",
        se_dispara_si: "La contención fue solo inspección al 100%, dejaron la inspección al 100% como solución permanente, cerraron el control sin haber corregido la ODS, o todavía no llegan a Improve.",
        que_pasa: "Pusieron inspección al 100% y el scrap bajó 2 semanas. A la tercera, el cliente vuelve a llamar: el problema no se fue, solo se vio menos.",
        como_se_evita: "Preguntando por qué el sistema permite laminar fuera de ventana." },
      { id: "C3", titulo: "Se saltaron el MSA",
        se_dispara_si: "Eligieron medir ya con la inspección actual porque no hay tiempo.",
        que_pasa: "Midieron con un sistema que no se repite. La mejora era ruido: dos inspectores volvieron a discrepar. Hay que repetir todo.",
        como_se_evita: "Repitiendo el MSA con muestra límite y criterio escrito antes de comparar." },
      { id: "C6", titulo: "Ajustaron sobre la marcha",
        se_dispara_si: "Con el piloto 1 fallido eligieron ajustar sobre la marcha: subir tiempo, mover el ventilador y cambiar de turno.",
        que_pasa: "Cambiaron tres cosas a la vez. Bajó, pero nadie sabe cuál funcionó ni si volverá.",
        como_se_evita: "Regresando a Analyze a buscar la X que faltó." },
      { id: "C4", titulo: "Piloto sin criterio",
        se_dispara_si: "Con el piloto 1 fallido eligieron escalar igual porque ya bajó de 18.8% a 9%, o ajustar la meta a menos de 10%.",
        que_pasa: "Probaron cinco días y «se ve mejor». Nadie sabe si 9% es éxito o fracaso. El gerente ya anunció la mejora al cliente.",
        como_se_evita: "Respetando el criterio que escribieron antes de ver el dato." },
      { id: "C7", titulo: "Cerraron con una buena semana",
        se_dispara_si: "Eligieron cerrar el 8D con la primera semana buena.",
        que_pasa: "La semana 1 salió en 1.0. La semana 5 subió a 1.5 y nadie lo vio: no había plan de reacción.",
        como_se_evita: "Con 8 semanas de control, meta de 1.10, plan de reacción y dueño." }
    ],
    orden_de_finales: "Si una mesa junta varias razones, el sitio propone la primera en este orden: C2, C5, C1, C3, C6, C4, C7. Solo sale C8 si no hay ninguna. Las marcas de culpa y de vinil no se borran: una pregunta de culpa en el minuto 55 sigue contando en el cierre. Tú puedes elegir otro final desde tu tablero.",

    cifras: [
      { dato: "Devoluciones", valor: "3 en 3 semanas, 10 piezas. Reporte 8D-AUR-0457.", fuente: "E01 y E05" },
      { dato: "Plazos del cliente", valor: "Contención en 24 horas. Causa raíz en 15 días.", fuente: "E01" },
      { dato: "Pareto N1", valor: "Total 116.0 mil USD en 35 días. L2 Laminado puertas 41.6, 36%.", fuente: "E02" },
      { dato: "Pareto N2", valor: "Burbuja 14.6 de 41.6, 35%.", fuente: "E03" },
      { dato: "Pareto N3", valor: "DP-220 LH 5.9 más RH 5.1, 11.0 mil USD en 35 días. 75% de la burbuja. Cerca de 110 mil al año.", fuente: "E04" },
      { dato: "Peso del foco en la planta", valor: "11.0 de 116.0, cerca de 9.5% del scrap total.", fuente: "E02 y E04" },
      { dato: "Hoja de verificación", valor: "1.er turno 42, 2.º 118, 3.º 55. Total 215 en 10 días. 21.5 por día. Meta 10.75.", fuente: "E08" },
      { dato: "Temperatura por turno", valor: "22.1, 28.9 y 24.0 °C.", fuente: "E07" },
      { dato: "Ventana del adhesivo", valor: "20 °C de 4 a 8 minutos. 23 °C de 3 a 6. 26 °C de 2.5 a 5. 29 °C de 2 a 4. 32 °C de 1.5 a 3.", fuente: "E06" },
      { dato: "Espera del carrito en el 2.º turno", valor: "De 7 a 9 minutos.", fuente: "Cronómetro en el gemba" },
      { dato: "ODS", valor: "Reposar de 5 a 8 minutos. Sin temperatura.", fuente: "E09" },
      { dato: "Extractor", valor: "OT 4471, pendiente hace 6 semanas.", fuente: "E10" },
      { dato: "MSA", valor: "Intento 1: Po 0.70, kappa 0.342. Intento 2: Po 0.925, kappa 0.842. Mínimo 0.75.", fuente: "E11 y E12" },
      { dato: "A/B del tiempo abierto", valor: "15 de 80 (18.8%) contra 4 de 80 (5.0%). Fisher p = 0.0128. Baja 73%.", fuente: "E13" },
      { dato: "A/B del lote de vinil", valor: "9 de 60 (15.0%) contra 8 de 60 (13.3%). Fisher p = 1.00.", fuente: "E14" },
      { dato: "Pugh", valor: "A 18 de 30, 60%. B 23 de 30, 77%. C 20 de 30, 67%.", fuente: "Clave del ejercicio 7" },
      { dato: "Pilotos", valor: "Piloto 1: 18 de 200, 9.0%, no pasa. Piloto 2: 7 de 200, 3.5%, pasa. Criterio: menos de 6%.", fuente: "E15 y E16" },
      { dato: "Control", valor: "Base 2.20 mil USD por semana. Promedio de 8 semanas 1.0625. Baja 51.7%. Meta 1.10.", fuente: "E17" },
      { dato: "Dinero", valor: "Beneficio 56.9 mil USD al año. Costo 5.7 mil. B/C de 10 a 1. Ahorro neto 51.2 mil.", fuente: "E17 y clave del ejercicio 8" },
      { dato: "Compuerta", valor: "La zona controla cerca de 40%. No es 100%: handshake y A3.", fuente: "Clave del ejercicio 3" },
      { dato: "Cambiar de proveedor de vinil", valor: "Costaría 22% más.", fuente: "Entrevista a Ana" }
    ],

    personajes: [
      { id: "villarreal", nombre: "Sr. Villarreal", rol: "Calidad de proveedores, Automotores Aurora", sabe: "Plazos y consecuencia. Entrega E01.", cuidado: "No sabe nada de la planta." },
      { id: "salazar", nombre: "Ing. Salazar", rol: "Gerente de planta", sabe: "Poco. Opina mucho: Beto, el adhesivo es malo, cambiar de proveedor de vinil, «fueron solo tres piezas».", cuidado: "Cambia de postura cuando la mesa tiene E14." },
      { id: "rosa", nombre: "Rosa", rol: "Operadora de laminado, 2.º turno", sabe: "Con respeto dice: «Nadie me dijo cuánto era de más. El carrito se queda esperando, no hay reloj y la ODS dice entre 5 y 8».", cuidado: "Con tono de culpa se cierra: «Ya sé qué dirán, que fue Beto. Yo laminé igual que siempre»." },
      { id: "marcos", nombre: "Marcos", rol: "Supervisor, 2.º turno", sabe: "Dónde sale la burbuja, que el 2.º turno saca más y lo que dice la ODS. Entrega E08.", cuidado: "Mezcla hechos con opiniones: «siempre ha pasado», «los carritos casi no esperan», «ese rodillo ya está gastado». Cambia de postura con E13." },
      { id: "lupita", nombre: "Lupita", rol: "Calidad, inspección final", sabe: "29 °C a las 4 de la tarde, el carrito que esperó 9 minutos el martes, cuándo aparece la burbuja. Entrega E07, E08, E05 y E11.", cuidado: "Cree que con inspección al 100% se acaba el problema." },
      { id: "donchuy", nombre: "Don Chuy", rol: "Mantenimiento", sabe: "La OT 4471: balero dañado, sin refacción, extractor apagado en el 2.º turno. Entrega E10.", cuidado: "Necesita confianza. Suelta la OT después de una pregunta con respeto." },
      { id: "paty", nombre: "Ing. Paty", rol: "Ingeniería de proceso", sabe: "La ODS (E09), dónde está la ficha técnica (E06) y de dónde salió la ODS: se copió de la ficha del adhesivo anterior y nadie le avisó del cambio.", cuidado: "Lo de la copia solo lo dice con confianza y si le preguntan por la ODS." },
      { id: "beto", nombre: "Beto", rol: "Operador nuevo, 2.º turno, 3 semanas", sabe: "Sigue la ODS paso a paso. Cuando llegó también cambió el lote de vinil.", cuidado: "Supone que la pistola anda mal. Es pista falsa, no mentira." },
      { id: "ana", nombre: "Ana", rol: "Compras", sabe: "El lote de vinil cambió el día 3. Cambiar de proveedor de vinil costaría 22% más. Tiene el contacto del proveedor del adhesivo. Entrega E06.", cuidado: "Su dato del lote es verdadero y no sirve." },
      { id: "coach", nombre: "Coach del taller", rol: "Mejora Continua", sabe: "Explica cada herramienta sin dar la respuesta. En modo facilitador sí da la respuesta del caso.", cuidado: "Úsalo cuando una mesa pregunte por una herramienta y tú estés con otra mesa." }
    ],

    si_te_preguntan: [
      { p: "¿Cuál es la causa raíz?", r: "No la digas antes del cierre. Es esta: cambiaron de adhesivo por precio y nadie era dueño del control de cambios, así que la ODS quedó con 5 a 8 minutos y sin temperatura." },
      { p: "¿Fue Beto?", r: "No. Lleva 3 semanas y el scrap ya estaba en 2.20 mil por semana desde 5 semanas atrás. Trabaja con el mismo método que Rosa y sigue la ODS. Con otro operador el defecto sigue igual." },
      { p: "¿Rosa lamina mal?", r: "No. Sigue una ODS que la manda fuera de ventana y no tiene reloj." },
      { p: "¿Entonces fue Compras, o fue Paty?", r: "Tampoco es una persona. Compras compró por precio y Paty no fue avisada. Lo que falta es un dueño del control de cambios. Esa es la lección del caso." },
      { p: "¿El adhesivo nuevo es malo? ¿Regresamos al anterior?", r: "No es malo: tiene otra ventana. Con la ventana correcta y el extractor, el piloto 2 da 3.5%. Regresar no arregla el hueco: el siguiente cambio de material volvería a pasar sin dueño." },
      { p: "¿El lote de vinil 4512 tiene que ver?", r: "No hay evidencia. 9 de 60 contra 8 de 60, p = 1.00. Coincidió en el tiempo. No se cambia de proveedor." },
      { p: "p = 1.00, ¿el lote es inocente?", r: "No quedó demostrado inocente. Con 60 y 60 piezas no hay evidencia de diferencia. Por eso deja de ser foco." },
      { p: "¿Qué significa p = 0.0128?", r: "Si el tiempo abierto no importara, ver 15 contra 4 saldría por pura suerte cerca de 1 de cada 78 veces. Es tan raro que concluimos que sí importa." },
      { p: "¿Hay que calcular Fisher a mano?", r: "No. El p viene dado. La mesa calcula porcentajes y lo interpreta. Las 20 fichas sirven para sentirlo." },
      { p: "¿Qué es el tiempo abierto?", r: "Los minutos entre aplicar el adhesivo y laminar en los que el adhesivo pega bien. Tiene mínimo y máximo, y los dos cambian con la temperatura. La ODS lo llama reposo." },
      { p: "¿Cuál es la ventana a 28.9 °C?", r: "La ficha da puntos, no una fórmula. Se usa la de 29 °C: de 2 a 4 minutos." },
      { p: "¿Por qué la ODS dice 5 a 8 si la ficha anterior decía 3 a 6?", r: "El caso no lo explica, y es un hueco del material. Di lo que sí está: la ODS no tiene ventana por temperatura, su revisión es anterior al cambio de adhesivo y nadie debía actualizarla. Con cualquiera de los dos números, a 29 °C se lamina fuera de ventana." },
      { p: "¿Por qué el carrito espera más en el 2.º turno?", r: "El caso solo dice que se acumula mientras Rosa termina otra pieza. No hace falta más: aunque esperara lo que pide la ODS, de 5 a 8 minutos, ya estaría fuera de una ventana de 2 a 4." },
      { p: "¿Por qué hay burbuja también en el 1.er y el 3.er turno?", r: "El caso no da la espera de esos turnos. Da la temperatura: 22.1 y 24.0 °C. Con una ODS que pide de 5 a 8 minutos, cualquier turno puede quedar en el borde de la ventana. Es una lectura razonable, no un dato del caso." },
      { p: "¿Por qué la burbuja sale junto a la manija?", r: "El caso no da el mecanismo. Da el patrón: siempre esa esquina y de 2 a 6 horas después. Sirve para descartar el rodillo. No inventes una explicación." },
      { p: "¿El extractor causa la burbuja?", r: "Es agravante, no eslabón de la cadena. Apagado, el área queda más caliente y cargada de solvente. El piloto 1, sin extractor, falla. El piloto 2, con extractor, pasa." },
      { p: "¿Cuánto aporta la ventana y cuánto el extractor?", r: "El caso no lo separa: el piloto 2 cambió las dos cosas juntas. El sitio tiene un modelo del curso para la mesa que no demuestra los agravantes: 10 de 200, 5.0%, pasa por poco." },
      { p: "¿De dónde sale el criterio de menos de 6%?", r: "Lo escribe el equipo antes del piloto. La base es 18.75% y dentro de ventana la prueba A/B dio 5.0%. Menos de 6% es pedir lo que ya se vio que es posible." },
      { p: "El piloto bajó de 18.8% a 9%. ¿No es éxito?", r: "Bajó y no cumplió. El criterio se escribió antes para no discutirlo después. Se regresa a Analyze." },
      { p: "¿Por qué no llega a cero?", r: "La opción elegida previene, no elimina. Eliminar es el carrusel automático de reposo, que se guarda como siguiente paso." },
      { p: "¿Por qué kappa mínimo de 0.75?", r: "Es el mínimo que fija el caso. No abras el debate de normas: lo que importa es que 0.342 queda muy lejos y que se arregla con muestra límite." },
      { p: "¿Por qué 50 semanas y no 52?", r: "Es el supuesto del caso: año de 50 semanas hábiles. Con 52 sale 59.2 mil. Acepta las dos si la mesa dice qué supuso." },
      { p: "¿De dónde sale el costo de 5.7 mil USD?", r: "El caso lo da como total de la contramedida, sin desglose." },
      { p: "¿Por qué subieron las semanas 5 y 6?", r: "El caso no dice la causa. Dice que el plan de reacción las atendió y que las semanas 7 y 8 bajaron a 0.9 y 0.8. Pregunta qué revisarían primero: temporizador, extractor y ventana de ese turno." },
      { p: "¿Qué dispara el plan de reacción?", r: "Una semana arriba de la meta de 1.10. Se dispara en la semana 5." },
      { p: "¿Quién queda como dueño del control de cambios?", r: "El sitio no lo nombra. Acepta cualquier dueño con nombre, área y fecha. La clave del cuaderno se lo da a Ingeniería de proceso." },
      { p: "¿Son 3 piezas o 10?", r: "Tres devoluciones, diez piezas. «Fueron solo tres piezas» es opinión de Salazar." },
      { p: "¿Qué es el 4512 y qué es el 0457?", r: "4512 es el lote de vinil. 8D-AUR-0457 es el reporte de la queja." },
      { p: "¿Qué día es «el día 3»?", r: "El material dice «el día 3» y lo pone en la línea de tiempo de 35 días. No hace falta más precisión: lo que importa es que coincide en el tiempo y la prueba no lo sostiene." },
      { p: "¿Cuánto controla la zona?", r: "Cerca de 40%: operación del carrito, orden de laminado y uso del extractor. La ODS es de Proceso, la reparación del extractor de Mantenimiento, el adhesivo de Compras y el criterio de inspección de Calidad." },
      { p: "¿Por qué no hacemos un diseño de experimentos?", r: "Aquí hay una X con dos condiciones y la respuesta es pasa o no pasa. Un A/B con Fisher alcanza. El diseño de experimentos llega en Green." },
      { p: "¿Podemos ver ya el final?", r: "No. E18 está sellada y la abres tú en el cierre." }
    ],

    huecos_del_caso: [
      { hueco: "La ODS dice 5 a 8 minutos y se dice que se copió de una ficha que decía 3 a 6. El material no explica la diferencia.", que_decir: "Lo que está en si_te_preguntan. No inventes una explicación." },
      { hueco: "«El día 3» no dice de qué mes ni de qué conteo. El póster no fija el día de los demás eventos.", que_decir: "Usa «hace 5 semanas», «hace 3 semanas» y «el día 3» tal como vienen." },
      { hueco: "No hay mecanismo de por qué la burbuja sale junto a la manija ni por qué aparece horas después.", que_decir: "Es el patrón del defecto. Sirve para descartar, no para explicar." },
      { hueco: "No hay espera medida del carrito en el 1.er ni en el 3.er turno.", que_decir: "Solo está medida la del 2.º: de 7 a 9 minutos." },
      { hueco: "No se dice por qué subieron las semanas 5 y 6.", que_decir: "El plan de reacción las atendió. La causa queda abierta." },
      { hueco: "El costo de 5.7 mil USD no tiene desglose.", que_decir: "Es el total de la contramedida." }
    ],

    diferencias_con_el_cuaderno: [
      { tema: "Plazo del cliente", cuaderno: "A3 en 10 días.", sitio: "Contención en 24 horas y causa raíz en 15 días." },
      { tema: "Amenaza del cliente", cuaderno: "Embarque controlado.", sitio: "Inspección en la planta con cargo a Sierra Madre." },
      { tema: "Lote 4512", cuaderno: "Lote de producto: 3 piezas de 120. Contención: aislar el lote 4512.", sitio: "Es el lote de vinil, la coincidencia. La queja es el 8D-AUR-0457." },
      { tema: "Piezas devueltas", cuaderno: "3 piezas.", sitio: "3 devoluciones con 10 piezas. «Solo 3 piezas» es opinión de Salazar." },
      { tema: "Horario", cuaderno: "Cierre de 6:40 a 7:00.", sitio: "El del cuaderno. La guía impresa termina a las 7:10 y no se usa." },
      { tema: "Ishikawa", cuaderno: "4M más 1D, cinco ramas.", sitio: "Seis ramas: mano de obra, método, máquina, material, medición y medio ambiente." },
      { tema: "Junta caótica", cuaderno: "El guion impreso del video trae 10 frases.", sitio: "El video incluye las 12 frases, también la 7 y la 10." },
      { tema: "Piloto 1", cuaderno: "Temporizador con ventana fija de 3 a 6 minutos.", sitio: "Temporizador fijo a 6 minutos en todos los turnos, sin ventana por temperatura ni extractor." },
      { tema: "Meta SMART", cuaderno: "Ejemplo: de 11.0 a 5.5 mil USD por periodo de 35 días, a 12 semanas.", sitio: "De 2.20 a 1.10 mil USD por semana, en 8 semanas. Dueño: líder de L2." },
      { tema: "Plan de reacción", cuaderno: "Clave: más de 1.1 mil por semana, 2 semanas seguidas. Se dispara en la semana 6.", sitio: "Una semana arriba de la meta lo dispara. Se dispara en la semana 5." },
      { tema: "Mesas y papel", cuaderno: "La guía impresa supone 5 equipos de 4 a 5 personas y pósters en la pared.", sitio: "3 mesas de 4, una laptop y una caja por mesa." },
      { tema: "Entrega de E07 y E08", cuaderno: "La guía impresa las entrega al final del bloque del gemba.", sitio: "Se ganan en el gemba. Si no, las entregas tú: el sitio lista E08 en Definir y medir y E07 en Analizar." },
      { tema: "Criterio del piloto", cuaderno: "La clave lo escribe para el 2.º turno.", sitio: "El piloto corre en L2, todos los turnos, 5 días y 200 piezas." }
    ]
  };

  /* ------------------------------------------------------------------ */
  /* Las siete etapas                                                    */
  /* ------------------------------------------------------------------ */
  var ETAPAS = [
    /* ---------------------------- 1. La llamada ---------------------------- */
    {
      id: "llamada", sello: "llamada", etapa_app: "apertura", nombre: "La llamada",
      inicio: "0:00", fin: "0:20", min: 20, videos: ["V1"],
      sigue: "Aplica la prueba inicial, pasa el video de la llamada y pide a cada mesa su contención de 24 horas.",
      corta_cuando: "Dura 20 minutos. Corta en el minuto 20 aunque la contención no esté perfecta: se afina más adelante.",
      respuesta: "Buena contención: aislar las piezas sospechosas en almacén y tránsito, inspección temporal, avisar a las áreas y responder a Aurora con lo que sí se sabe. La opción que no ayuda es buscar al culpable. Parar la línea es discutible. Hoy nadie sabe la causa, y decirlo es parte de la respuesta.",
      objetivo: "Que la mesa entienda qué pide el cliente, proteja al cliente sin adivinar la causa y escriba qué necesita saber primero.",
      tiempos: [
        { de: "0:00", a: "0:10", que: "Bienvenida y prueba inicial: 10 preguntas, sin consultar." },
        { de: "0:10", a: "0:12", que: "Video V1, la llamada del cliente. Dura 45 segundos." },
        { de: "0:12", a: "0:20", que: "Cada mesa escribe qué necesita saber primero y marca su contención. El sitio la revisa." }
      ],
      antes: [
        "Abre el tablero del facilitador y confirma que las tres mesas aparecen con sus nombres.",
        "Ten la prueba inicial lista, una por persona.",
        "Revisa que el video V1 tenga sonido en la pantalla grande.",
        "Cada caja debe tener a la mano las tarjetas E01 y E05."
      ],
      di: [
        "Hoy no van a escuchar un curso. Van a resolver un problema de planta, en equipo y con evidencia.",
        "El caso es ficticio. La planta se llama Interiores Sierra Madre y el cliente, Automotores Aurora. Ninguno existe.",
        "Ustedes son el equipo de Kaizen de la Planta 3. Acaba de entrar una llamada del cliente. Véanla.",
        "Tienen 24 horas para contener y 15 días para la causa raíz. Antes de proponer nada, escriban qué necesitan saber primero.",
        "Ahora marquen su contención. Una de las opciones no ayuda. Y recuerden: hoy nadie sabe la causa."
      ],
      hacen: [
        "Contestan la prueba inicial.",
        "Ven el video V1.",
        "Escriben qué necesitan saber primero.",
        "Marcan su contención entre seis opciones y leen la revisión del sitio.",
        "Sacan de la caja las tarjetas E01 y E05."
      ],
      descubren: [
        "El cliente pide dos cosas con plazo distinto: contención en 24 horas y causa raíz en 15 días.",
        "Son 3 devoluciones en 3 semanas. El reporte es el 8D-AUR-0457.",
        "La burbuja sale siempre en el mismo lugar: esquina inferior, a menos de 4 cm de la manija.",
        "La burbuja aparece de 2 a 6 horas después de laminar. Por eso la planta no la ve al salir.",
        "Contener no es resolver."
      ],
      preguntas: [
        { p: "¿Qué pidió exactamente el cliente y para cuándo?", r: "Plan de contención en 24 horas y causa raíz en 15 días. Si el defecto sigue, Aurora inspecciona en la planta con cargo a Sierra Madre." },
        { p: "¿Qué saben hoy con certeza?", r: "La parte, el defecto, el lugar de la burbuja y que van 3 devoluciones en 3 semanas. Nada más." },
        { p: "¿Qué piezas están en riesgo en este momento?", r: "Las que están en almacén, en tránsito y con el cliente. Por eso se aíslan y se revisan." },
        { p: "¿Por qué la planta no detectó la burbuja al inspeccionar?", r: "Porque aparece de 2 a 6 horas después de laminar. Lo de la muestra límite lo descubren más adelante." },
        { p: "¿Qué le contestarían hoy a Villarreal?", r: "Lo que sí saben, lo que ya contuvieron y cuándo le dan el siguiente avance. Sin prometer causa." },
        { p: "¿Su contención evita que nazca la burbuja?", r: "No. Solo protege al cliente mientras buscan la causa." }
      ],
      atorados: [
        "Si no saben por dónde empezar, pregunta qué harían en su planta en la primera hora después de una queja.",
        "Si se quedan en blanco con la contención, diles que piensen en tres lugares: lo que ya salió, lo que está por salir y lo que se está fabricando.",
        "El coach de la pantalla responde «¿Por dónde empezamos?», «¿Qué es una contención?» y «¿Qué es un 1x1?»."
      ],
      errores: [
        "Dicen «fue Beto, sepárenlo». Pregunta: ¿qué dato tienen de Beto? Si marcan buscar al culpable, la mesa queda en el final C2.",
        "Marcan solo inspección al 100%. Pregunta: ¿eso evita que nazca la burbuja o solo la atrapa? Sola, lleva al final C1.",
        "Quieren parar toda la línea. Pregunta: ¿con qué dato justifican el paro? Protege, pero cuesta.",
        "Ya traen la causa («es el adhesivo»). Pregunta: ¿cómo lo saben? Pídeles que la guarden como hipótesis.",
        "Quieren prometerle la causa al cliente hoy. Recuérdales que el plazo de causa es de 15 días."
      ],
      evidencia: [
        "E01, queja del cliente. Entra sola al revisar la contención.",
        "E05, croquis del defecto. Entra sola al revisar la contención."
      ],
      clave: [
        "Prueba inicial: 1 b, 2 b, 3 b, 4 b, 5 b, 6 a, 7 b, 8 c, 9 a, 10 b. No la califiques en voz alta: se compara con la prueba final.",
        "Contención que el sitio da por buena: aislar y revisar almacén y tránsito, inspeccionar al 100% lo que sigue saliendo, responder al cliente en 24 horas con lo que sí se sabe y avisar a producción, calidad y mantenimiento.",
        "La que no ayuda: buscar al culpable para sancionarlo.",
        "Discutible: parar la línea hasta saber la causa.",
        "Puntos automáticos: contención sin culpables, y contención que incluye aislar y responder al cliente."
      ],
      sello_pide: {
        entrega: "Su contención y qué necesitan saber primero.",
        se_revisa_solo: "Que aíslen el material, respondan al cliente y no busquen culpable.",
        corrobora: "Que sepan explicar por qué.",
        pregunta: "¿Por qué su contención no resuelve el problema?"
      },
      cierre: "Tienen contención, no causa. Ahora van a escuchar a la planta opinar. Su trabajo será separar lo que alguien vio de lo que alguien cree."
    },

    /* ----------------------------- 2. La junta ----------------------------- */
    {
      id: "junta", sello: "junta", etapa_app: "junta", nombre: "La junta",
      inicio: "0:20", fin: "0:50", min: 30, videos: ["V4"],
      sigue: "Explica el 1x1 en 15 minutos, pasa el video de la junta y pide que separen las 12 frases en hechos y opiniones.",
      corta_cuando: "Dura 30 minutos: 15 del 1x1 y 15 de la junta. Corta cuando cada mesa tenga 10 de 12 o al minuto 50.",
      respuesta: "Hechos: frases 1, 2, 5, 7, 8 y 10. Opiniones: 3, 4, 6, 9, 11 y 12. La frase 8, el lote de vinil cambió el día 3, es un hecho verdadero que no sirve: es la pista falsa del vinil. La frase 3, Beto es nuevo, es opinión: marcarla como hecho deja a la mesa en el final C2.",
      objetivo: "Que la mesa aprenda a separar lo que alguien midió de lo que alguien cree, antes de ir a la planta.",
      tiempos: [
        { de: "0:20", a: "0:35", que: "Cómo se hace un 1x1: comprender la situación, investigar las causas y resolver. La compuerta." },
        { de: "0:35", a: "0:37", que: "Video V4, la junta. Dura 90 segundos." },
        { de: "0:37", a: "0:47", que: "Clasifican las 12 frases y marcan el hecho que no sirve." },
        { de: "0:47", a: "0:50", que: "Revisión con la clave del sitio. Una persona por mesa explica una frase." }
      ],
      antes: [
        "Ten a la vista la clave de las 12 frases.",
        "Saca el tablero enmicado de cada caja, del lado del 1x1.",
        "Decide quién explicará el sello en cada mesa: que no sea quien explicó el anterior."
      ],
      di: [
        "Antes de ir a la planta, una herramienta. El 1x1 es una hoja para resolver un problema en el lugar donde ocurre, uno a uno con quien hace el trabajo.",
        "Tiene tres partes: comprender la situación, investigar las causas y resolver. Y tiene una compuerta: si su zona no controla el 100% de la causa, el problema se escala a un A3.",
        "Ahora van a entrar a una junta. Todos hablan al mismo tiempo. Escuchen las 12 frases.",
        "Clasifiquen cada frase: hecho u opinión. Un hecho se puede contar, medir o ver sin interpretar. Si no pueden decir quién lo midió y cómo, es opinión.",
        "Ojo: hay un hecho verdadero que no sirve para el problema. Encuéntrenlo."
      ],
      hacen: [
        "Escuchan cómo se llena un 1x1.",
        "Ven el video V4.",
        "Clasifican las 12 frases en la pantalla.",
        "Marcan cuál hecho no sirve.",
        "Para cada opinión, dicen qué dato la volvería hecho."
      ],
      descubren: [
        "Una frase dicha con seguridad no es un hecho.",
        "El gerente también opina: tres de las seis opiniones son de Salazar.",
        "Un hecho puede ser verdadero y no servir.",
        "Las opiniones se vuelven hechos midiendo: cronómetro, termómetro y conteo por turno.",
        "Ya hay pistas medidas: el lugar de la burbuja, el 2.º turno, los 29 °C y un carrito que esperó 9 minutos."
      ],
      preguntas: [
        { p: "¿Eso lo vieron o lo suponen?", r: "Es la pregunta de toda la etapa. Hecho: alguien lo contó, lo midió o está escrito." },
        { p: "Frase 3, «Beto es nuevo, por eso sale mal». ¿Qué parte es hecho?", r: "Que Beto es nuevo. El «por eso» es opinión. Para probarla: ¿había burbuja antes de que llegara? ¿Las piezas de Rosa también salen con burbuja?" },
        { p: "Frase 8, el lote de vinil cambió el día 3. ¿Sirve?", r: "Es verdad y no sirve. No digas todavía por qué: lo van a probar en Analizar con la prueba A/B del lote." },
        { p: "Frase 6, «siempre ha pasado». ¿Cómo se vuelve hecho?", r: "Contando. La hoja de verificación dirá 21.5 burbujas por día. «Siempre» no es dato." },
        { p: "Frase 12, «fueron solo 3 piezas». ¿Cierto?", r: "No. Son 3 devoluciones con 10 piezas y un 8D abierto." },
        { p: "Frase 10, la ODS dice de 5 a 8 minutos. ¿Hecho?", r: "Sí: está escrito en la ODS-L2-014. Que el documento esté bien es otra pregunta." },
        { p: "Frase 4, «el adhesivo nuevo es malo». ¿Qué harían antes de regresar al anterior?", r: "Probarlo. Una opinión sobre un material se prueba con datos, no cambiando de proveedor." }
      ],
      atorados: [
        "Si discuten una frase más de un minuto, pregunta: ¿quién lo midió y con qué? Si no hay respuesta, es opinión.",
        "Si no encuentran el hecho que no sirve, pregunta: ¿cuál de los hechos no tiene relación probada con la burbuja?",
        "Si se acaba el tiempo, que califiquen con lo que llevan. El sitio muestra la clave frase por frase.",
        "El coach responde «¿Cómo distingo un hecho de una opinión?» y «¿Hay algún hecho que no sirva?»."
      ],
      errores: [
        "Marcan la frase 3 como hecho. Pregunta: ¿qué midió Salazar? Si queda como hecho, la mesa queda en el final C2 y ya no se borra.",
        "Marcan la 4 como hecho porque «sí cambió el adhesivo». Separa las dos mitades: que cambió es hecho, que es malo es opinión.",
        "Marcan la 8 como opinión porque huelen la trampa. Es un hecho, hay recibo. Lo falso sería la conclusión.",
        "Marcan la 7 como opinión. Tiene cronómetro, turno y día: es el hecho mejor medido de la junta.",
        "Marcan la 11, los operadores no se fijan en el tiempo, como hecho. Pregunta: ¿cómo podrían fijarse? No lo respondas: lo verán en la planta."
      ],
      evidencia: [
        "No entra ninguna tarjeta nueva. Trabajan con E01 y E05."
      ],
      clave: [
        "1. Marcos: las burbujas salen en la esquina inferior, junto a la manija. Hecho.",
        "2. Marcos: el 2.º turno saca más burbujas. Hecho.",
        "3. Salazar: Beto es nuevo, por eso sale mal. Opinión.",
        "4. Salazar: el adhesivo nuevo es malo, regresemos al anterior. Opinión.",
        "5. Lupita: medí la nave a las 4 p.m., 29 °C. Hecho.",
        "6. Marcos: siempre ha pasado, es normal en esta línea. Opinión.",
        "7. Lupita: el carrito del 2.º turno esperó 9 minutos el martes, con cronómetro. Hecho.",
        "8. Ana: el proveedor cambió el lote de vinil el día 3. Hecho verdadero que no sirve.",
        "9. Lupita: con inspección al 100% se acaba el problema. Opinión.",
        "10. Marcos: la ODS dice de 5 a 8 minutos de tiempo abierto. Hecho.",
        "11. Marcos: los operadores no se fijan en el tiempo. Opinión.",
        "12. Salazar: el cliente exagera, fueron solo 3 piezas. Opinión.",
        "Puntos automáticos: separar al menos 5 opiniones, encontrar el hecho que no sirve y 10 o más de 12 bien clasificadas."
      ],
      sello_pide: {
        entrega: "Las 12 frases separadas en hechos y opiniones.",
        se_revisa_solo: "10 de 12 bien clasificadas y el hecho que no sirve.",
        corrobora: "Cómo convertirían una opinión en hecho.",
        pregunta: "Elijan una opinión de la junta. ¿Qué medirían para volverla hecho?"
      },
      cierre: "Ya saben qué es hecho y qué es opinión. Ahora van a la planta a convertir opiniones en hechos. Regla del gemba: observar antes de preguntar y preguntar sin culpar."
    },

    /* ----------------------------- 3. Gemba ----------------------------- */
    {
      id: "gemba", sello: "gemba", etapa_app: "gemba", nombre: "Gemba y 1x1",
      inicio: "0:50", fin: "1:50", pausa: "Descanso de 1:50 a 2:00", min: 60, videos: ["V2", "V3"],
      sigue: "Pasa el video del recorrido y manda a las mesas a la planta a observar, medir y entrevistar. Cierra con la compuerta: ¿la zona controla el 100%?",
      corta_cuando: "Dura 60 minutos y luego 10 de descanso: 45 de gemba y 15 de compuerta. Corta el gemba a la 1:35 aunque falten hallazgos.",
      respuesta: "Siete hallazgos reales: carrito que espera de 7 a 9 minutos, pared sin reloj, termómetro a 29 °C, extractor con la OT 4471, ODS de 5 a 8 minutos, tambo del adhesivo nuevo junto a la ficha del anterior y mesa de inspección sin muestra límite. Cuatro pistas falsas: lote de vinil 4512, Beto, rodillo y manómetro. Causa directa: 7 a 9 minutos de espera contra una ventana de 2 a 4 a 29 °C. Compuerta: la zona controla cerca de 40%, así que se escala a A3.",
      objetivo: "Que la mesa convierta opiniones en hechos en el lugar, llegue a la causa directa y decida con número si puede resolverla sola.",
      tiempos: [
        { de: "0:50", a: "0:55", que: "La misión. Video V2, el recorrido. Cada mesa recibe una zona: adhesivo y reposo, laminado, o inspección y bodega." },
        { de: "0:55", a: "1:05", que: "Observar sin preguntar. Solo hechos, cada uno ligado a un punto de la planta. Medir y cambiar de turno." },
        { de: "1:05", a: "1:15", que: "Entrevistar a una persona de su zona." },
        { de: "1:15", a: "1:25", que: "Rotar. Cada mesa visita otra zona con lo que la mesa anterior dejó anotado." },
        { de: "1:25", a: "1:35", que: "Cruce. Cada mesa dice un hecho que las otras no vieron." },
        { de: "1:35", a: "1:50", que: "La compuerta: cuánto controla la zona. Handshake." },
        { de: "1:50", a: "2:00", que: "Descanso." }
      ],
      antes: [
        "Ten a la vista los 11 puntos de la planta y qué tarjeta desbloquea cada uno.",
        "Recuerda a las mesas dónde se cambia de turno: el carrito y el termómetro solo delatan el problema en el 2.º turno.",
        "Ten listas E07 y E08 para mandarlas desde tu tablero si una mesa no las gana.",
        "Reparte las zonas: mesa 1, estaciones 30 y 40. Mesa 2, estación 50. Mesa 3, estación 70 y bodega."
      ],
      di: [
        "Van a la planta. La línea L2 tiene cinco paradas: estación 30, adhesivo. Estación 40, reposo. Estación 50, laminado. Estación 70, inspección. Y la bodega con el tablero de mantenimiento.",
        "Primero observen sin preguntar. Anoten solo hechos, y cada hecho ligado a un punto de la planta.",
        "Midan. Hay cronómetro y hay termómetro. Lo que no se mide es opinión.",
        "Cambien de turno. La planta no se ve igual en la mañana que en la tarde.",
        "Cuando entrevisten, pregunten por el método, no por la persona. La gente contesta distinto según cómo le pregunten.",
        "Al final decidan con número: ¿su zona controla el 100% de lo que encontraron?"
      ],
      hacen: [
        "Ven el video V2.",
        "Recorren las estaciones y tocan los puntos de la planta.",
        "Cronometran el carrito en los dos turnos.",
        "Leen el termómetro en los tres turnos.",
        "Clasifican la frase de cada hallazgo como hecho, opinión o supuesto.",
        "Entrevistan al menos a tres personas. A Rosa le escriben su propia pregunta.",
        "Llenan la bitácora y el 1x1.",
        "Reparten 100% entre los factores, marcan quién controla cada uno y llenan el handshake."
      ],
      descubren: [
        "En el 2.º turno el carrito espera de 7 a 9 minutos entre la estación 30 y la 50. En el 1.er turno casi no espera.",
        "No hay reloj, temporizador ni hora anotada en los carritos. Nadie puede saber cuánto lleva esperando uno.",
        "El termómetro marca cerca de 22 °C en el 1.er turno, 29 °C en el 2.º y 24 °C en el 3.º.",
        "El extractor tiene la etiqueta OT 4471, pendiente hace 6 semanas. En el 2.º turno está apagado.",
        "La ODS-L2-014 rev. 2 dice reposar de 5 a 8 minutos. No habla de temperatura y su fecha es anterior al cambio de adhesivo.",
        "En la bodega hay un tambo de adhesivo de otra marca, recibido hace 5 semanas, junto a la ficha del adhesivo anterior. La ficha del nuevo dice que la ventana cambia con la temperatura.",
        "En la mesa de inspección no hay muestra límite ni criterio escrito. Lupita y Marcos discuten una pieza.",
        "El cruce que importa: de 7 a 9 minutos de espera contra una ventana de 2 a 4 minutos a 29 °C. Esa es la causa directa.",
        "Rosa y Beto trabajan con el mismo método.",
        "La zona no controla todo: la ODS, la reparación del extractor, el adhesivo y el criterio de inspección son de otras áreas."
      ],
      preguntas: [
        { p: "¿Cuánto espera cada carrito? ¿Cómo lo sabrían sin preguntar?", r: "Cronometrando. En el 2.º turno, de 7 a 9 minutos. Marcos dice que casi no esperan: es opinión, nadie lo había medido." },
        { p: "¿Qué cambia entre el 1.er turno y el 2.º en la estación 50?", r: "La temperatura, de 22 a 29 °C. El extractor, que está apagado. Y los carritos, que se acumulan." },
        { p: "¿Qué documento dice cuánto tiempo hay para laminar? ¿Coincide con lo que se hace?", r: "Hay dos y no coinciden. La ODS dice de 5 a 8 minutos. La ficha del adhesivo dice que depende de la temperatura: a 29 °C, de 2 a 4 minutos." },
        { p: "¿Qué cambió justo antes de que empezara el defecto?", r: "El adhesivo, hace unas 5 semanas. Lo compró Compras por precio. También cambió el lote de vinil, pero eso se prueba después y sale que no influye." },
        { p: "¿Dos inspectores clasificarían igual la misma pieza?", r: "Hoy no: no hay muestra límite. Lo van a medir en la siguiente etapa." },
        { p: "¿Cómo le preguntarían a Rosa sin culparla?", r: "Por el método: ¿cómo sabes cuándo laminar? Con respeto contesta: «Nadie me dijo cuánto era de más. El carrito se queda esperando, no hay reloj y la ODS dice entre 5 y 8»." },
        { p: "Si el rodillo causara la burbuja, ¿dónde saldría?", r: "A lo largo de todo su recorrido y al instante. La burbuja sale solo en la esquina de la manija y horas después. No es el rodillo." },
        { p: "¿Eso es de su zona o de otra?", r: "Carrito, orden de laminado y uso del extractor son de la zona. ODS, reparación del extractor, adhesivo y criterio de inspección, no." }
      ],
      atorados: [
        "Si nadie cronometra el carrito, pregunta: ¿cómo sabrían cuánto espera? Si siguen sin verlo, mándalos al reposo en el 2.º turno.",
        "Si solo recorren el 1.er turno, pregunta: ¿en qué turno salen más burbujas? La frase 2 de la junta ya lo dijo.",
        "Si un personaje no suelta nada, es el tono. Rosa, Don Chuy y Paty empiezan con poca confianza: hablan después de una pregunta con respeto o que pida el dato.",
        "Si no llegan al cruce de 7 a 9 contra 2 a 4, pídeles que pongan juntas la ficha del adhesivo y la lectura del termómetro.",
        "Si una mesa termina antes, que busque las pistas falsas y explique por qué no se sostienen.",
        "El coach responde «¿Cómo le pregunto a la gente sin culpar?», «¿Qué es el punto de causa?» y «¿La zona controla el 100%?»."
      ],
      errores: [
        "Culpan a Beto desde el minuto 5. Pregunta: ¿antes de que llegara Beto había defecto? Una pregunta de culpa en una entrevista deja a la mesa en el final C2 y ya no se borra.",
        "Piden cambiar de proveedor de vinil. Pregunta: ¿qué pasaría si tienen razón y no lo han probado? Proponerlo en una entrevista deja a la mesa en el final C5.",
        "Toman el rodillo o el manómetro como causa. Pregunta: ¿el patrón del defecto corresponde? Una sola esquina, horas después y más en el 2.º turno.",
        "Anotan «los operadores no se fijan en el tiempo». Pregunta: ¿con qué reloj?",
        "Toman como hecho la frase de Marcos, «los carritos casi no esperan». Pregunta: ¿quién lo midió?",
        "Dan la ODS por buena porque es documento oficial. Pregunta: ¿de cuándo es la revisión y qué cambió después?",
        "Dicen que sí controlan el 100% porque pueden poner un temporizador. Pregunta: ¿y la ODS, el extractor y el adhesivo?"
      ],
      evidencia: [
        "E07, bitácora de temperatura. La gana quien lee el termómetro de la estación 50 o le pregunta a Lupita por la temperatura.",
        "E10, orden de trabajo OT 4471. La gana quien revisa el extractor o le pregunta a Don Chuy con confianza.",
        "E09, ODS-L2-014. La gana quien lee la ODS pegada en el reposo o le pregunta a Paty.",
        "E06, ficha técnica del adhesivo. La gana quien revisa el tambo en la bodega o le pregunta por la ficha a Paty o a Ana.",
        "E08, hoja de verificación. La gana quien le pregunta por los turnos a Marcos o a Lupita.",
        "E11, MSA intento 1. La gana quien le pregunta a Lupita por el criterio de inspección.",
        "Si a la 1:35 una mesa no tiene E07 y E08, mándaselas desde tu tablero: las necesita para cerrar el 1x1."
      ],
      clave: [
        "Carrito esperando junto a la estación 50. Real, causa directa. Marcos: «aquí los carritos casi no esperan». Opinión.",
        "Sin reloj ni temporizador entre la 30 y la 50. Real. Marcos: «no hace falta reloj, los operadores ya saben cuándo laminar». Supuesto.",
        "Termómetro de pared de la estación 50. Real, agravante. Lupita: «medí la nave a las 4 p.m., 29 °C». Hecho.",
        "Extractor con etiqueta OT 4471. Real, agravante. Don Chuy: «en 2.º turno se apaga porque hace ruido». Hecho.",
        "ODS-L2-014 pegada en el reposo. Real. Marcos: «la ODS dice 5 a 8 minutos de tiempo abierto». Hecho.",
        "Tambo del adhesivo nuevo junto a la ficha del anterior. Real, lleva a la causa raíz. Salazar: «el adhesivo nuevo es malo, regresemos al anterior». Opinión.",
        "Mesa de inspección sin muestra límite. Real, agravante de medición. Lupita: «con inspección al 100% se acaba el problema». Opinión.",
        "Etiqueta del lote nuevo de vinil. Pista falsa. Ana: «el proveedor cambió el lote de vinil el día 3». Hecho que no sirve.",
        "Beto, operador nuevo. Pista falsa. Salazar: «Beto es nuevo, por eso sale mal». Opinión.",
        "Rodillo con desgaste leve. Pista falsa. Marcos: «ese rodillo ya está gastado, seguro de ahí salen las burbujas». Supuesto.",
        "Manómetro de la pistola. Pista falsa. Beto: «yo creo que la presión de la pistola anda mal, la aguja brinca». Supuesto.",
        "1x1 modelo. Problema real: burbuja en el vinil, esquina inferior a menos de 4 cm de la manija, DP-220 LH y RH, aparece de 2 a 6 horas después. Punto de causa: estación 50, 2.º turno. Causa directa: se lamina fuera de la ventana de tiempo abierto.",
        "Compuerta: la zona controla cerca de 40%. No es 100%. Decisión: escalar a A3.",
        "Handshake modelo: Paty por la ODS, Don Chuy por la OT 4471 y Ana por Compras. Se pide corregir la ODS con ventana por temperatura y cerrar la OT 4471.",
        "Puntos automáticos: 3 o más estaciones, 8 o más hechos clave, 3 o más personas entrevistadas, 8 de 11 puntos observados, los 7 hallazgos reales, 2 o más pistas falsas revisadas, carrito cronometrado en el 2.º turno y la frase de Beto como opinión."
      ],
      sello_pide: {
        entrega: "Bitácora de la planta y entrevistas.",
        se_revisa_solo: "8 de 11 puntos observados, los 7 hallazgos y 3 entrevistas.",
        corrobora: "Que cada hecho tenga evidencia.",
        pregunta: "Díganme un hecho de su bitácora, quién lo midió y con qué."
      },
      cierre: "Ya tienen la causa directa: se lamina fuera de la ventana. Todavía no saben por qué el sistema lo permite ni cuánto cuesta. Como su zona no controla todo, esto sube a un A3 y empieza DMAIC."
    },

    /* ------------------------- 4. Definir y medir ------------------------- */
    {
      id: "dm", sello: "dm", etapa_app: "dm", nombre: "Definir y medir",
      inicio: "2:00", fin: "3:20", pausa: "Comida de 3:20 a 4:00", min: 80, videos: [],
      sigue: "Pareto de 3 niveles, meta SMART, línea base y MSA. La mesa pone el problema en dinero y comprueba que su inspección sirve para medir.",
      corta_cuando: "Dura 80 minutos y luego 40 de comida. Corta a las 3:20. Si vas tarde, recorta las fórmulas de kappa, nunca el MSA.",
      respuesta: "Foco: burbuja en DP-220 LH y RH, 11.0 mil USD en 35 días, cerca de 110 mil al año. Meta: bajar 50% el scrap semanal de burbuja, de 2.20 a 1.10 mil USD, en 8 semanas, con el líder de L2 como dueño. Línea base: 21.5 burbujas por día. MSA: kappa de 0.342 sin muestra límite, no sirve. Con muestra límite y criterio escrito, 0.842. Lo falso: medir ya con la inspección actual. Lleva al final C3.",
      objetivo: "Que la mesa defina el problema con datos, escriba una meta con número, fecha y dueño, y arregle la medición antes de comparar.",
      tiempos: [
        { de: "2:00", a: "2:20", que: "Pareto de 3 niveles con E02, E03 y E04. Llevar el foco a un año." },
        { de: "2:20", a: "2:35", que: "Meta SMART." },
        { de: "2:35", a: "2:55", que: "5W+1H y hoja de verificación, E08. Línea base y meta por día." },
        { de: "2:55", a: "3:10", que: "MSA intento 1, E11. Calcular Po y kappa. Decidir." },
        { de: "3:10", a: "3:20", que: "MSA intento 2, E12. Pedir sello." },
        { de: "3:20", a: "4:00", que: "Comida." }
      ],
      antes: [
        "Entrega E02, E03 y E04 a las tres mesas desde tu tablero.",
        "Confirma que cada mesa tiene E08. Si no, mándala.",
        "Saca las 6 piezas DP-220 de cada caja para la clasificación entre dos personas.",
        "Ten a la mano los valores de la suerte para kappa: 0.544 en el intento 1 y 0.525 en el intento 2."
      ],
      di: [
        "Su zona no controla todo, así que esto ya es un proyecto. Primera pregunta de Definir: ¿cuánto cuesta y dónde está el foco?",
        "Tienen tres Paretos. Bajen de la planta a la línea, de la línea al defecto y del defecto a la parte. Párense cuando el foco sea algo que se pueda atacar.",
        "Lleven el foco a un año. A la gerencia se le habla en dinero anual.",
        "Escriban la meta con cinco cosas: qué, cuánto, desde qué base, para cuándo y quién es el dueño.",
        "Antes de medir la mejora, una pregunta incómoda: ¿dos inspectores ven lo mismo en la misma pieza?",
        "Si la medición no se repite, cualquier mejora que vean puede ser ruido. Primero se arregla la medición."
      ],
      hacen: [
        "Arman el Pareto en cascada con E02, E03 y E04.",
        "Calculan el foco y lo llevan a un año.",
        "Escriben la meta SMART.",
        "Con E08 calculan la línea base y la meta por día.",
        "Dos personas clasifican por separado las piezas de la caja y comparan.",
        "Con E11 calculan Po y kappa, y deciden qué le falta al sistema de medición.",
        "Con E12 recalculan y confirman que ya se puede medir."
      ],
      descubren: [
        "L2 Laminado puertas es el centro con más scrap: 41.6 de 116.0 mil USD, 36%.",
        "Dentro de L2, la burbuja es el defecto más caro: 14.6 de 41.6, 35%.",
        "Dentro de la burbuja, el DP-220 LH y RH suma 11.0 de 14.6: 75% con 2 de 10 partes.",
        "11.0 mil en 35 días son 2.20 mil por semana y cerca de 110 mil USD al año.",
        "El foco es apenas 9.5% del scrap de la planta y aun así vale 110 mil al año.",
        "El 2.º turno tiene 118 de 215 burbujas: 55%. Eso dice dónde mirar, no a quién culpar.",
        "Línea base: 215 burbujas en 10 días, 21.5 por día. Meta: 10.75.",
        "MSA intento 1: Lupita y Marcos coinciden en 28 de 40 piezas. Po de 0.70 y kappa de 0.342. El mínimo es 0.75.",
        "Falta muestra límite y criterio escrito. Con eso coinciden en 37 de 40: Po de 0.925 y kappa de 0.842."
      ],
      preguntas: [
        { p: "¿Dónde está el foco?", r: "L2, burbuja, DP-220 LH y RH: 11.0 mil USD en 35 días." },
        { p: "¿Cómo lo llevan a un año?", r: "35 días de calendario son 25 días hábiles. 11.0 por 250 entre 25 da 110 mil USD. También sale con 2.20 mil por semana por 50 semanas." },
        { p: "¿Por qué no atacar todo el scrap de L2?", r: "Porque arruga, rayón y mancha tienen otras causas. Un foco, una causa, una meta." },
        { p: "¿Qué le falta a «bajar la burbuja»?", r: "Cuánto, desde qué base, para cuándo y quién. Clave: bajar 50% el scrap semanal de burbuja en DP-220, de 2.20 a 1.10 mil USD, en 8 semanas. Dueño: líder de L2." },
        { p: "¿Qué les dice la hoja de verificación además del total?", r: "Que el 2.º turno concentra 55%. Hay que buscar qué es distinto en ese turno." },
        { p: "Kappa salió en 0.342. ¿Qué le falta al sistema de medición?", r: "Muestra límite y criterio escrito de qué cuenta como burbuja. No se cambia de inspector." },
        { p: "Coinciden en 70% de las piezas. ¿Por qué no basta?", r: "Porque parte de esa coincidencia es suerte. Aquí la suerte sola daría 54%. Kappa descuenta la suerte." },
        { p: "¿Qué pasa si miden el piloto con un kappa de 0.342?", r: "La mejora puede ser ruido y habría que repetir todo. Es el final C3." }
      ],
      atorados: [
        "Si se pierden en el Pareto, pregunta: ¿cuál barra es la más alta? Ábranla.",
        "Si no saben llevarlo a un año, dales la cuenta por semanas: 2.20 por 50.",
        "Si se atoran en kappa, que cuenten primero en cuántas de 40 coinciden. Luego dales el valor de la suerte y que solo apliquen: kappa es Po menos la suerte, entre 1 menos la suerte.",
        "Si una mesa termina antes, que responda las preguntas del laboratorio del adhesivo o complete el 5W+1H.",
        "El coach responde «¿Cómo hago un Pareto de 3 niveles?», «¿Qué lleva una meta SMART?», «¿Qué es kappa?» y «Si kappa sale bajo, ¿qué hago?»."
      ],
      errores: [
        "Dicen que el DP-220 es 36% del scrap o suman los tres porcentajes. Pregunta: cada porcentaje es de su nivel, ¿11.0 de cuánto?",
        "Escriben la meta en porcentaje, sin base ni dueño. Pregunta: ¿50% de qué número y quién lo revisa el lunes?",
        "Escriben la meta por periodo de 35 días, como el ejemplo del cuaderno. La cuenta no está mal. Pídeles pasarla a semanas para poder graficarla en Control: de 2.20 a 1.10 en 8 semanas.",
        "Concluyen que el 2.º turno trabaja mal. Pregunta: ¿qué es distinto en ese turno además de la gente?",
        "Leen kappa de 0.34 como 34% de defectos. Aclara: kappa mide acuerdo entre inspectores, no defectos.",
        "Quieren cambiar a Lupita o a Marcos. Pregunta: ¿qué tendrían que tener los dos enfrente para decidir igual?",
        "Quieren saltarse el MSA por tiempo. Que clasifiquen ellos las piezas de la caja por separado y comparen."
      ],
      evidencia: [
        "E02, E03 y E04, los tres Paretos. Entrégalas tú desde tu tablero al iniciar la etapa.",
        "E08, hoja de verificación. Si no la ganaron en el gemba, entrégala tú a las 2:35.",
        "E11, MSA intento 1. Si no la ganaron con Lupita, entrégala tú a las 2:55.",
        "E12, MSA intento 2. Entrégala tú cuando la mesa diga qué le falta al sistema de medición."
      ],
      clave: [
        "Pareto N1, miles USD en 35 días: L2 Laminado puertas 41.6 (36%), L1 Laminado consola 22.9 (20%), Moldeo 3 17.4 (15%), Espumado 12.1 (10%), Corte de vinil 8.3 (7%), Ensamble final 6.4 (6%), resto de 14 centros 7.3 (6%). Total 116.0.",
        "Pareto N2, defectos en L2: burbuja en vinil 14.6 (35%), arruga 8.3 (20%), rayón 6.2 (15%), mancha 4.9 (12%), sustrato corto 3.1 (7%), resto 4.5 (11%). Total 41.6.",
        "Pareto N3, burbuja por parte: DP-220 LH 5.9 (40%), DP-220 RH 5.1 (35%), DP-231 LH 1.9 (13%), DP-231 RH 1.0 (7%), otras 6 partes 0.7 (5%). Foco 11.0.",
        "Meta SMART: bajar 50% el scrap semanal de burbuja en DP-220, de 2.20 a 1.10 mil USD, en 8 semanas. Dueño: líder de L2.",
        "Línea base: 215 entre 10, 21.5 burbujas por día. Meta: 10.75.",
        "5W+1H. Qué: burbuja en el vinil. Cuál: DP-220 LH y RH. Dónde: esquina inferior a menos de 4 cm de la manija, estación 50. Cuándo: aparece de 2 a 6 horas después de laminar y más en el 2.º turno. Quién: no depende del operador. Cuánto: 21.5 por día.",
        "MSA intento 1, 40 piezas: ambos no pasa 20, Lupita no pasa y Marcos pasa 5, Lupita pasa y Marcos no pasa 7, ambos pasa 8. Po = 28 entre 40 = 0.70. Suerte 0.544. Kappa 0.342.",
        "MSA intento 2, mismas 40 piezas: 23, 1, 2 y 14. Po = 37 entre 40 = 0.925. Suerte 0.525. Kappa 0.842.",
        "La decisión de medición se captura después, en el tablero de decisiones: repetir el MSA con muestra límite y criterio escrito antes de medir."
      ],
      sello_pide: {
        entrega: "Pareto de 3 niveles, meta y sistema de medición.",
        se_revisa_solo: "El foco correcto y la medición arreglada antes de comparar.",
        corrobora: "Que la meta tenga número, fecha y dueño.",
        pregunta: "Léanme su meta. ¿Quién la revisa y cada cuándo?"
      },
      cierre: "Ya saben cuánto cuesta, dónde está y que pueden confiar en su medición. Después de comer van a probar las causas una por una. Ninguna cuenta sin evidencia."
    },

    /* ----------------------------- 5. Analizar ----------------------------- */
    {
      id: "analyze", sello: "analyze", etapa_app: "analyze", nombre: "Analizar",
      inicio: "4:00", fin: "5:20", pausa: "Descanso de 5:20 a 5:30", min: 80, videos: [],
      sigue: "Tablero de causa raíz: Ishikawa de 6 ramas, cadena de porqués con evidencia y dos pruebas A/B. Termina con las 20 fichas.",
      corta_cuando: "Dura 80 minutos y luego 10 de descanso. Corta a las 5:20. Si vas tarde, quita las fichas, no las pruebas A/B.",
      respuesta: "Causa directa: se lamina fuera de la ventana de tiempo abierto. Prueba: 15 de 80 contra 4 de 80, p = 0.0128. Causa raíz: cambiaron de adhesivo por precio y nadie era dueño del control de cambios, así que la ODS quedó con 5 a 8 minutos y sin temperatura. Agravantes: 28.9 °C en el 2.º turno, extractor parado e inspección sin muestra límite. Lo falso: el lote de vinil, 9 de 60 contra 8 de 60 con p = 1.00, y Beto.",
      objetivo: "Que la mesa demuestre cada causa con evidencia, llegue del qué pasa al por qué el sistema lo permite y descarte con datos lo que no se sostiene.",
      tiempos: [
        { de: "4:00", a: "4:20", que: "Ishikawa de 6 ramas en el tablero de causa raíz." },
        { de: "4:20", a: "4:40", que: "Cadena de porqués. Cada eslabón con la tarjeta o el hallazgo que lo demuestra." },
        { de: "4:40", a: "5:05", que: "Pruebas A/B: E13, tiempo abierto, y E14, lote de vinil. Leer el p en palabras de planta." },
        { de: "5:05", a: "5:15", que: "Las 20 fichas: repartir 10 veces y contar." },
        { de: "5:15", a: "5:20", que: "Validar el tablero y pedir sello." },
        { de: "5:20", a: "5:30", que: "Descanso." }
      ],
      antes: [
        "Saca las 20 fichas de cada caja: 8 manchadas y 12 buenas.",
        "Voltea el tablero enmicado al lado del Ishikawa.",
        "Confirma que cada mesa tiene E06, E07, E09 y E10. Si a alguna le faltan, entrégalas desde tu tablero.",
        "Ten a la vista qué tarjeta demuestra cada eslabón."
      ],
      di: [
        "Ya tienen sospechosos. En Analizar ninguno entra sin prueba. La regla del tablero es una: una causa sin evidencia no cuenta.",
        "Acomoden las tarjetas de causa en el Ishikawa: mano de obra, método, máquina, material, medición y medio ambiente.",
        "Ahora armen la cadena. Empiecen en el síntoma y pregunten por qué hasta llegar a algo del sistema. Cada eslabón lleva la tarjeta o el hallazgo que lo demuestra.",
        "Lean la cadena de abajo hacia arriba diciendo «y por eso». Si no suena lógica, les falta un eslabón.",
        "Hay dos hipótesis fuertes en la planta: el tiempo abierto y el lote de vinil. Las dos se prueban igual.",
        "El valor p contesta una sola pregunta: si no hubiera ninguna diferencia real, ¿qué tan seguido vería un resultado así de disparejo por pura suerte?",
        "Barajen las 20 fichas. Ocho están manchadas. Repartan 10 y 10, cuenten cuántas manchadas caen de un lado y repitan diez veces."
      ],
      hacen: [
        "Colocan las tarjetas de causa en las ramas del Ishikawa.",
        "Arman la cadena de 7 eslabones y le ponen evidencia a cada uno.",
        "Validan el tablero y corrigen lo que marca.",
        "Con E13 llenan la tabla, calculan porcentajes, diferencia y reducción, y leen el p.",
        "Con E14 hacen lo mismo y deciden qué hacer con la hipótesis del lote.",
        "Reparten las 20 fichas diez veces y anotan cuántas manchadas caen en el primer grupo.",
        "Contestan las tres preguntas trampa."
      ],
      descubren: [
        "Con el tiempo abierto sin control salen 15 de 80 con burbuja, 18.8%. Dentro de ventana, 4 de 80, 5.0%. Son 13.8 puntos menos: baja 73%.",
        "Fisher da p = 0.0128. Un resultado así saldría por suerte cerca de 1 de cada 78 veces. Es señal.",
        "Lote anterior: 9 de 60, 15.0%. Lote nuevo: 8 de 60, 13.3%. Fisher da p = 1.00. Es ruido.",
        "La causa directa no es la raíz: falta explicar por qué el sistema deja laminar fuera de ventana.",
        "La cadena termina en un hueco del sistema y no en una persona: nadie es dueño del control de cambios.",
        "Dentro de ventana todavía queda 5% de burbuja. Hay otra X: la temperatura y el extractor.",
        "En las fichas, que caigan 7 u 8 manchadas de un mismo lado casi nunca pasa: cerca de 2% de las veces."
      ],
      preguntas: [
        { p: "¿Qué tarjeta demuestra ese eslabón?", r: "Síntoma: E01 o E05. Punto de causa: E05, E08 o E04. Causa directa: E13 o E06. Carrito sin reloj: E08, E13 o el cronómetro del gemba. ODS de 5 a 8 minutos: E09 o E06. ODS copiada: E09 o E06. Causa raíz: E09 o el hallazgo del tambo." },
        { p: "Ya saben qué pasa. ¿Por qué el sistema lo permite?", r: "Porque la ODS pide de 5 a 8 minutos sin temperatura, porque viene de la ficha del adhesivo anterior y porque nadie debía actualizarla cuando Compras cambió de adhesivo." },
        { p: "¿Qué significa p = 0.0128 en palabras de planta?", r: "Si el tiempo abierto no importara, ver 15 contra 4 sería rarísimo: cerca de 1 de cada 78 veces. Entonces sí importa." },
        { p: "p = 1.00 en el lote. ¿El lote es inocente?", r: "No quedó demostrado inocente. Con 60 y 60 piezas no hay evidencia de diferencia, así que no se actúa sobre el lote ni se cambia de proveedor." },
        { p: "¿Ya pueden decir que el tiempo abierto es la causa raíz?", r: "No. Es la causa directa probada. La raíz es por qué se laminó fuera de ventana. Y con ventana todavía quedó 5%." },
        { p: "¿Dónde va Beto en el Ishikawa?", r: "En ningún lado como causa. Trabaja igual que Rosa y el defecto ya existía antes de que llegara. Si lo ponen en la cadena, el tablero lo marca como culpar a la persona." },
        { p: "¿En qué rama va cada agravante?", r: "Temperatura del 2.º turno: medio ambiente. Extractor parado: máquina o medio ambiente. Sin muestra límite: medición." },
        { p: "Si en vez de contar piezas buenas y malas midieran una fuerza en dos grupos, ¿qué prueba pedirían?", r: "t de 2 muestras, o Mann-Whitney si los datos no son normales." }
      ],
      atorados: [
        "Si la cadena se queda en «fuera de ventana», pregunta: ¿por qué pasa eso? El tablero también se los dice.",
        "Si no encuentran la raíz, pregunta: ¿qué cambió justo antes de que empezara el defecto y quién era el dueño de ese cambio?",
        "Si se atoran en estadística, saca las fichas. No hay fórmula, hay cartas.",
        "Si no ven por qué importa la temperatura, que pongan E06 junto a E07.",
        "Si el tablero bloquea la acción sobre el sistema, les falta demostrar con una tarjeta válida la causa directa, la ODS de 5 a 8 minutos o la causa raíz.",
        "Si una mesa resuelve todo en 20 minutos, pídele que escriba el criterio del piloto y pregunta: ¿y si falla?",
        "El coach responde «¿Qué reglas tienen los 5 porqués?», «¿Qué significa el p-valor?» y «Si p = 1.0 en el lote, ¿el lote es inocente?»."
      ],
      errores: [
        "Ponen a Beto o «los operadores no se fijan» en la cadena. Pregunta: ¿qué dato lo sostiene y qué pasaría con otro operador y el mismo método? Al validar, la mesa queda en el final C2.",
        "Ponen el lote de vinil y lo sostienen con E14. Pregunta: lean el p otra vez, ¿qué dice 1.00?",
        "Usan E08 para probar que es Beto. Aclara con una pregunta: ¿E08 separa por persona o por turno?",
        "Meten la inspección al 100% como causa. Pregunta: ¿eso hace nacer la burbuja o deja de atraparla?",
        "Usan el rodillo o el manómetro como prueba. Pregunta: ¿el patrón del defecto corresponde?",
        "Dicen «p = 0.0128, el defecto bajó 1.28%». Pregunta: ¿qué números dicen cuánto bajó? Son 18.8% y 5.0%.",
        "Dicen «p = 1.00, el lote nuevo es mejor». Pregunta: ¿qué pueden afirmar con 60 y 60 piezas?",
        "Declaran la causa raíz al ver E13. Pregunta: con ventana quedó 5%, ¿qué otra X hay?",
        "Ponen un agravante dentro de la cadena. Pregunta: ¿eso provoca la espera o la empeora?"
      ],
      evidencia: [
        "E13, A/B del tiempo abierto. La mesa la gana al leer bien las dos pruebas en el laboratorio del adhesivo. Si no, entrégala tú a las 4:40. Con ella, Marcos cambia de postura.",
        "E14, A/B del lote de vinil. Se gana junto con E13. Con ella, Salazar cambia de postura.",
        "E06, E07, E09 y E10. Si no las ganaron en el gemba, entrégalas tú al iniciar la etapa.",
        "Los hallazgos del gemba también sirven de prueba en el tablero. Los cuatro de pista falsa no."
      ],
      clave: [
        "Cadena: síntoma, punto de causa, causa directa, carrito sin reloj, ODS de 5 a 8 minutos, ODS copiada del adhesivo anterior y causa raíz. Está completa en la verdad del caso.",
        "Ishikawa verificado. Método: ODS sin ventana, E09. Máquina: extractor parado, E10. Medio ambiente: 29 °C, E07. Material: ficha técnica, E06. Medición: sin muestra límite, E11.",
        "Ishikawa rechazado. Material: lote de vinil, E14 con p = 1.00. Mano de obra: Beto.",
        "E13. Sin control: 15 con burbuja, 65 sin, 80 en total, 18.8%. Con ventana: 4, 76 y 80, 5.0%. Total: 19, 141 y 160, 11.9%. Diferencia 13.8 puntos. Reducción 73%. p = 0.0128, confirmada.",
        "E14. Lote anterior: 9 con burbuja, 51 sin, 60 en total, 15.0%. Lote nuevo: 8, 52 y 60, 13.3%. Total: 17, 103 y 120, 14.2%. p = 1.00, no confirmada.",
        "Fichas: lo esperado por suerte es 4 y 4. Que caigan 7 u 8 en un grupo tiene probabilidad cercana a 1%. Contando los dos lados, cerca de 2%. En 10 repartos lo normal es verlo 0 veces o 1.",
        "Para que el tablero dé la causa raíz por demostrada: causa directa, ODS de 5 a 8 minutos y causa raíz con evidencia válida, y ninguna pista falsa en la cadena.",
        "Para que la acción correctiva no salga débil: al menos 2 agravantes en su rama y con evidencia.",
        "Puntos automáticos: causa raíz demostrada, 2 o más agravantes, ninguna causa sin evidencia, ninguna pista falsa y ninguna persona en la cadena."
      ],
      sello_pide: {
        entrega: "Tablero de causas con evidencia y lectura de las pruebas.",
        se_revisa_solo: "Causa raíz demostrada, sin pistas falsas y sin culpar a una persona.",
        corrobora: "Que distingan señal de ruido con sus palabras.",
        pregunta: "Explíquenme con sus palabras por qué el tiempo abierto es señal y el lote es ruido."
      },
      cierre: "Tienen causa directa probada, causa raíz demostrada y dos pistas descartadas con datos. Falta lo difícil: cambiar el sistema y demostrar que el cambio se sostiene."
    },

    /* ------------------------ 6. Mejorar y controlar ------------------------ */
    {
      id: "ic", sello: "ic", etapa_app: "ic", nombre: "Mejorar y controlar",
      inicio: "5:30", fin: "6:40", min: 70, videos: ["V5"],
      sigue: "Jerarquía de contramedidas y Pugh, criterio del piloto escrito antes, video de los dos pilotos y 8 semanas de control con plan de reacción.",
      corta_cuando: "Dura 70 minutos. Corta a las 6:40. Si vas tarde, quita el Yokoten. Nunca cortes el piloto ni el control.",
      respuesta: "En Pugh gana la opción B: temporizador con alarma y ventana por temperatura en la ODS, 77%. Piloto 1, solo temporizador fijo a 6 minutos: 18 de 200, 9%. No cumple el criterio de menos de 6% y lo correcto es regresar a Analyze. Piloto 2, ventana por temperatura y extractor reparado: 7 de 200, 3.5%. Cumple. Control: de 2.20 a 1.06 mil USD por semana, baja 52%, B/C de 10 a 1. Lo falso: ajustar sobre la marcha, mover la meta, escalar igual o cerrar con una buena semana.",
      objetivo: "Que la mesa elija una contramedida que cambie el sistema, respete el criterio que escribió y demuestre que la mejora se sostiene.",
      tiempos: [
        { de: "5:30", a: "5:55", que: "Jerarquía de contramedidas, matriz de Pugh y criterio del piloto por escrito." },
        { de: "5:55", a: "6:15", que: "Video V5. Piloto 1, E15, y la decisión. Regreso a Analyze. Piloto 2, E16. Blindaje en 4 frentes." },
        { de: "6:15", a: "6:40", que: "Control: gráfica de 8 semanas con E17, cuentas, plan de reacción y Yokoten." }
      ],
      antes: [
        "No pases el video V5 hasta que cada mesa tenga su criterio escrito.",
        "Ten a la vista la suma de las 8 semanas: 8.5.",
        "Revisa en tu tablero qué mesas ya validaron la causa raíz: las que no, tienen bloqueada la acción sobre la ODS."
      ],
      di: [
        "Tienen la causa. Ahora elijan qué cambiar. No todas las contramedidas valen lo mismo: eliminar es mejor que prevenir, prevenir es mejor que detectar y detectar es mejor que mitigar.",
        "Califiquen las tres opciones con la matriz de Pugh. La efectividad pesa triple.",
        "Antes de ver el piloto, escriban su criterio de éxito con número y plazo. Si lo escriben después, ya no es criterio.",
        "El piloto dio 9% y su criterio era menos de 6%. Decidan qué hacen.",
        "Regresar a Analyze no es perder. Es lo que hace un equipo que respeta su propio criterio.",
        "Una buena semana no es un resultado. Grafiquen las ocho.",
        "Escriban el plan de reacción para que lo pueda usar el turno: señal, acción, a quién se escala y quién es el dueño."
      ],
      hacen: [
        "Clasifican las opciones A, B y C en la jerarquía.",
        "Llenan la matriz de Pugh y justifican su elección por escrito.",
        "Escriben el criterio de éxito del piloto antes de verlo.",
        "Ven el video V5 y deciden qué hacer con el piloto 1.",
        "Regresan a E06 y E07 para encontrar la X que faltó.",
        "Blindan los 4 frentes con dueño y fecha.",
        "Grafican las 8 semanas y calculan promedio, reducción, beneficio anual, B/C y ahorro neto.",
        "Escriben el plan de reacción y, si hay tiempo, el Yokoten."
      ],
      descubren: [
        "A, capacitar y recordar, es mitigar. B, temporizador con alarma y ventana por temperatura, es prevenir. C, carrusel automático de reposo, es eliminar.",
        "Pugh: A 18 de 30, 60%. B 23 de 30, 77%. C 20 de 30, 67%. Gana B y C se guarda como siguiente paso.",
        "El temporizador fijo a 6 minutos sirve a 23 °C. A 29 °C la ventana es de 2 a 4 minutos y se sigue laminando fuera.",
        "Faltaban la temperatura y el extractor. El handshake es con Mantenimiento, por la OT 4471.",
        "Ocho semanas: 1.0, 0.9, 1.1, 1.0, 1.5, 1.3, 0.9 y 0.8. Promedio 1.06 contra una base de 2.20.",
        "Las semanas 5 y 6 quedan arriba de la meta de 1.10. El plan de reacción las atiende y las semanas 7 y 8 se recuperan.",
        "Beneficio anual 56.9 mil USD, costo 5.7 mil, B/C de 10 a 1 y ahorro neto 51.2 mil."
      ],
      preguntas: [
        { p: "C es la más efectiva. ¿Por qué no gana?", r: "Pierde en costo, tiempo y facilidad: 67% contra 77%. Se guarda como siguiente paso." },
        { p: "¿Por qué capacitar nunca debe ser la única contramedida?", r: "Porque depende de que todos se acuerden todos los días y no toca la causa. Es mitigar." },
        { p: "¿Qué hacen con un piloto de 9% si su criterio era menos de 6%?", r: "Regresar a Analyze a buscar la X que faltó. No se ajusta sobre la marcha, no se mueve la meta y no se escala." },
        { p: "Bajó de 18.8% a 9%. ¿No es mejora?", r: "Bajó y no cumplió. Anunciarlo como éxito es el final C4." },
        { p: "¿Por qué falló el temporizador fijo?", r: "Porque 6 minutos es el techo de la ventana a 23 °C. En el 2.º turno hay 28.9 °C y la ventana es de 2 a 4 minutos. Además el extractor seguía apagado." },
        { p: "¿Qué cambia en cada frente para que no dependa de la memoria de nadie?", r: "Máquina: alarma, letrero de ventana y extractor reparado con mantenimiento preventivo. Método: ODS-L2-014 rev. 3 con tabla de ventana por temperatura. Mano de obra: lección de un punto con foto y entrenamiento a los 3 turnos. Material: ficha técnica en el área y dueño de control de cambios." },
        { p: "La semana 1 salió en 1.0. ¿Cierran?", r: "No. La semana 5 sube a 1.5. Cerrar con una buena semana es el final C7." },
        { p: "¿Qué dispara su plan de reacción?", r: "Una semana arriba de la meta de 1.10. Se dispara en la semana 5." },
        { p: "¿Cómo sale el B/C?", r: "Promedio: 8.5 entre 8, 1.06. Beneficio anual: 2.20 menos 1.0625, por 50 semanas, 56.9 mil. Entre el costo de 5.7 mil da 10 a 1." },
        { p: "¿Dónde más aplica esta mejora?", r: "Planta 5, con 4.0 mil de burbuja. L1 Laminado consola, con 3.1. L4 Laminado puertas, con 1.2. En ese orden." }
      ],
      atorados: [
        "Si no saben calificar Pugh, dales la escala de 1 a 5 y recuerda que solo la efectividad se multiplica por 3. El total se divide entre 30.",
        "Si no escriben criterio, no avances: el sitio tampoco los deja ver el piloto. Pregunta: ¿qué número, en cuántos días y quién lo mide?",
        "Si dudan qué hacer con el piloto fallido, pregunta: ¿qué dijeron ustedes mismos antes de empezar?",
        "Si no encuentran la X que faltó, que pongan E06 junto a E07.",
        "Si se atoran en las cuentas, dales la suma de las 8 semanas: 8.5.",
        "Si vas tarde, quita Yokoten y lecciones. Deja piloto, gráfica y plan de reacción.",
        "El coach responde «¿Cómo funciona la matriz de Pugh?», «Si el piloto falla, ¿podemos ajustar la meta?» y «¿Cómo calculo el B/C?»."
      ],
      errores: [
        "Eligen A porque es barata y rápida. Pregunta: ¿qué pasa el día que entra alguien nuevo al turno?",
        "Eligen C porque elimina. Pregunta: ¿cuánto cuesta, cuánto tarda y qué hacen mientras?",
        "Escriben el criterio como «que mejore». Pregunta: ¿qué número y en cuántos días?",
        "Escriben un criterio flojo, por ejemplo menos de 10%. Pregunta: dentro de ventana la prueba A/B dio 5%, ¿por qué conformarse con 10?",
        "Quieren ajustar sobre la marcha. Pregunta: si cambian tres cosas y baja, ¿cuál funcionó? Es el final C6.",
        "Quieren mover la meta a menos de 10%. Pregunta: ¿cuándo escribieron el criterio, antes o después del dato? Es el final C4.",
        "Quieren escalar igual. Pregunta: ¿qué le dirán al cliente cuando pregunte por el criterio? Es el final C4.",
        "Eligen el temporizador fijo como acción correctiva. Déjalos: lo van a ver fallar. Es el piloto 1.",
        "Eligen cambiar de proveedor de vinil. Pregunta: ¿qué dijo E14? Es el final C5.",
        "Eligen recapacitar y amonestar a Beto. Pregunta: ¿qué cambió en el sistema? Es el final C2.",
        "Cierran con la primera semana. Pregunta: ¿qué saben de la semana 5? Es el final C7.",
        "El plan de reacción dice «revisar el proceso». Pregunta: ¿quién, qué revisa primero y en cuántas horas?",
        "Calculan el beneficio con 52 semanas y les sale 59.2. No lo marques mal: pide que digan qué supusieron."
      ],
      evidencia: [
        "E15, piloto 1, y E16, piloto 2. Entran solas al terminar el video V5, después de escribir el criterio y decidir qué hacer con el piloto 1.",
        "E17, semanas de control. Entrégala tú a las 6:15 para la gráfica de control."
      ],
      clave: [
        "Pugh. A: costo 5, tiempo 5, efectividad 1, facilidad 5. Total 18, 60%. B: 4, 3, 4 y 4. Total 23, 77%. C: 2, 1, 5 y 2. Total 20, 67%. Fórmula: costo más tiempo más 3 por efectividad más facilidad, entre 30.",
        "Criterio modelo: menos de 6% de piezas con burbuja en 5 días de producción, en L2 y en todos los turnos, medido por Calidad con hoja de verificación. Base: 18.75% de la prueba A/B. Si cumple se escala. Si no cumple se regresa a Analyze.",
        "El sitio compara el 9% contra el criterio que escribió la mesa, no contra 6%. Si escribieron menos de 10%, les dirá que con su criterio pasaría.",
        "Piloto 1: 18 de 200, 9.0%. No cumple. Decisión correcta: regresar a Analyze.",
        "La X que faltaba: a 29 °C la ventana es de 2 a 4 minutos y el extractor estaba apagado.",
        "Piloto 2: 7 de 200, 3.5%. Cumple.",
        "Decisiones en el sitio, en este orden: contención, medición, acción correctiva, piloto si eligieron el temporizador fijo, y control. La acción sobre la ODS solo se abre si el tablero demostró la causa raíz.",
        "Control: suma 8.5, promedio 1.0625, baja 51.7%. Semanas 5 y 6 arriba de 1.10.",
        "Cuentas: beneficio anual 56.9 mil USD, costo 5.7 mil, B/C de 10 a 1, ahorro neto 51.2 mil.",
        "Plan de reacción modelo. Señal: una semana arriba de 1.10 mil USD. Acción: verificar temporizador, extractor, ventana por temperatura y hoja de verificación del turno. Escalamiento: líder de zona en 24 horas, Ingeniería de proceso en 48 y gerente en 72. Dónde se ve: tablero de L2. Si se repite 2 veces, se regresa a Analyze.",
        "Yokoten: Planta 5 con 4.0 mil, L1 Laminado consola con 3.1 y L4 Laminado puertas con 1.2. Cada destino con dueño y fecha.",
        "Puntos automáticos: criterio escrito antes del piloto, regreso a Analyze con el piloto fallido, acción correctiva sobre la ODS, MSA repetido y cierre con 8 semanas de control."
      ],
      sello_pide: {
        entrega: "Contramedida, criterio del piloto y plan de reacción.",
        se_revisa_solo: "Criterio escrito antes del piloto y regreso a Analyze cuando falla.",
        corrobora: "Que el plan de reacción lo pueda usar el turno.",
        pregunta: "Son las 4 de la tarde y la semana va arriba de la meta. ¿Qué hace Marcos primero?"
      },
      cierre: "Cambiaron el sistema, lo probaron con un criterio que ustedes escribieron y lo sostuvieron ocho semanas. Falta ver a dónde los llevaron sus decisiones."
    },

    /* ------------------------------ 7. Cierre ------------------------------ */
    {
      id: "cierre", sello: "cierre", etapa_app: "cierre", nombre: "Cierre",
      inicio: "6:40", fin: "7:00", min: 20, videos: ["V6"],
      sigue: "Abre el final de cada mesa, pide tres minutos de explicación con su A3, el compromiso personal y aplica la prueba final.",
      corta_cuando: "Dura 20 minutos: 10 de finales y 10 de prueba. Si vas tarde, el A3 se va de tarea. La prueba final no se corta.",
      respuesta: "El final bueno es el C8: causa raíz demostrada, ODS corregida con control de cambios y 8 semanas de control. El sitio propone el final de cada mesa según sus decisiones y tú puedes elegir otro. Si una mesa junta varias razones, gana la primera en este orden: C2, C5, C1, C3, C6, C4 y C7.",
      objetivo: "Que cada mesa vea la consecuencia de sus decisiones, explique su A3 y se lleve un compromiso real para su línea.",
      tiempos: [
        { de: "6:40", a: "6:50", que: "Final de cada mesa con el video V6 y tres minutos de explicación por mesa." },
        { de: "6:50", a: "7:00", que: "Prueba final y compromiso a 30, 60 y 90 días." }
      ],
      antes: [
        "Abre el resumen de cada mesa y revisa qué final propone el sitio y por qué.",
        "Si un final salió por una marca injusta, cámbialo antes de mostrarlo. El caso típico: una mesa que solo preguntó cuándo cambió el lote de vinil y quedó en C5.",
        "Ten la prueba final lista, una por persona.",
        "Ten el sobre sellado de cada caja."
      ],
      di: [
        "Cada decisión que tomaron hoy tuvo consecuencia. Vamos a ver cuál le tocó a cada mesa.",
        "Esto no es castigo. Es lo que habría pasado en la planta.",
        "Comparen su final con el de la causa raíz. ¿Qué decisión los separó?",
        "Su A3 tiene que entenderse en 60 segundos. Tienen tres minutos para explicarlo frente al grupo.",
        "Escriban un compromiso real: qué problema de su línea van a atacar, con quién y para cuándo.",
        "Prueba final. Diez preguntas, diez minutos, sin consultar."
      ],
      hacen: [
        "Abren el resumen del equipo.",
        "Ven su final y lo comparan con el C8.",
        "Una persona explica el A3 en tres minutos.",
        "Cada quien escribe su compromiso a 30, 60 y 90 días.",
        "Contestan la prueba final."
      ],
      descubren: [
        "El final depende de sus decisiones, no de sus cuentas.",
        "Los finales malos nacen de atajos conocidos: culpar, contener sin resolver, medir sin MSA, mover el criterio y cerrar pronto.",
        "La causa raíz fue un hueco del sistema y no una persona.",
        "Un Kaizen termina cuando alguien es dueño del cambio."
      ],
      preguntas: [
        { p: "¿Qué decisión los llevó a ese final?", r: "El resumen del equipo la muestra con su razón." },
        { p: "¿Cuál fue la causa raíz, en una frase?", r: "Cambiaron de adhesivo por precio y nadie era dueño de actualizar la ODS." },
        { p: "¿Qué habría pasado si culpan a Beto?", r: "Beto renuncia, el 2.º turno deja de proponer y dos semanas después el defecto sigue igual con otro operador." },
        { p: "¿Qué diferencia hay entre el 1x1 y el A3?", r: "El 1x1 contiene y descubre en la zona. El A3 resuelve lo que la zona no controla." },
        { p: "¿Qué harán distinto el lunes en su planta?", r: "Respuesta libre. Busca que nombren una herramienta y un problema real, con número." }
      ],
      atorados: [
        "Si una mesa no llegó a Improve, el sitio le da el final C1 con esa nota. Úsalo para hablar de qué les faltó, sin exhibirlos.",
        "Si discuten su final, abre el resumen y lean juntos la razón que marca el sitio.",
        "Si no da tiempo para el A3, muestra el A3 modelo y deja el suyo de tarea.",
        "Si falla el proyector, lee los finales en voz alta desde la verdad del caso."
      ],
      errores: [
        "Una mesa con final malo se desanima. Pregunta: ¿en qué momento del día habrían podido cambiarlo?",
        "Una mesa con C8 cree que ya domina DMAIC. Pregunta: ¿qué parte hicieron ustedes y qué parte les dio el caso?",
        "Escriben compromisos vagos, como «aplicar lo aprendido». Pregunta: ¿qué problema, de qué línea, con qué número y para qué fecha?",
        "Piden que les cambies el final. Tú decides. Si lo cambias, di por qué frente a todos."
      ],
      evidencia: [
        "E18, lo que pasó después. Está sellada. La abres tú y corresponde al final de la mesa."
      ],
      clave: [
        "A3 modelo. Definir: burbuja en DP-220, 11.0 mil USD en 35 días, meta de bajar 50% en 8 semanas. Medir: 21.5 burbujas por día, kappa de 0.34 a 0.84. Analizar: ODS copiada del adhesivo anterior y sin dueño de control de cambios, 15 de 80 contra 4 de 80 con p = 0.0128, lote descartado con p = 1.00. Mejorar: Pugh B con 77%, piloto 1 en 9% y piloto 2 en 3.5%. Controlar: promedio 1.06 contra 2.20, semanas 5 y 6 arriba de la meta, B/C de 10 a 1.",
        "Prueba final: 1 b, 2 b, 3 b, 4 b, 5 b, 6 a, 7 b, 8 c, 9 a, 10 b. Meta del grupo: promedio de 8 de 10 o más, y 3 puntos arriba de la prueba inicial.",
        "Compromiso bien escrito: qué problema, quién y cuándo, a 30, 60 y 90 días."
      ],
      sello_pide: {
        entrega: "A3 del caso, armado con lo registrado, y compromiso personal.",
        se_revisa_solo: "El final que le corresponde a la mesa.",
        corrobora: "Tres minutos de explicación frente al grupo.",
        pregunta: "Si pudieran regresar a una sola decisión del día, ¿cuál cambiarían?"
      },
      cierre: "El caso era ficticio. Lo que sigue no: en 30 días cada quien trae un 1x1 real de su línea, con fotos y datos."
    }
  ];

  window.DM_GUIA = window.DM_GUIA || {};
  window.DM_GUIA.campos = CAMPOS;
  window.DM_GUIA.yellow = {
    caso: "La burbuja del DP-220",
    aviso: "Caso ficticio. Interiores Sierra Madre y Automotores Aurora no existen.",
    horario: HORARIO,
    verdad: VERDAD,
    etapas: ETAPAS
  };
})();
