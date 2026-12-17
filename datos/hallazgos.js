/* Gemba con evidencia que se gana · catálogo FIJO de hallazgos G01–G11 (caso DP-220).
   real: true = observación que pertenece a la cadena causal (o la agrava); false = pista falsa.
   evidencia: E-id de caso.js relacionado · desbloquea: E-ids que se agregan al expediente al inspeccionarlo.
   claves: claves del ejercicio 2 (planta.js CLAVE_EJ2) que este hallazgo acredita; claves2 solo en el 2.º turno.
   dice: lo que se escucha en la línea; el equipo lo clasifica como H (hecho), O (opinión) o S (supuesto). tipo/porque son la clave del facilitador.
   obs por turno: "1" (10:00 a.m.), "2" (4:00 p.m.) y, si existe, "3" (11:00 p.m.); si falta un turno se usa "1". */
window.DM_HALLAZGOS = {
  "G01": {
    "apoya": ["K4"],
    "id": "G01", "titulo": "Carrito esperando junto a la estación 50", "estacion": "e50", "real": true, "rol": "Causa directa",
    "obs": {
      "1": "Un carrito con 6 paneles ya con adhesivo espera junto a la estación 50. El operador de la 50 lo toma pronto: en este turno la fila no se acumula.",
      "2": "Un carrito con 6 paneles ya con adhesivo espera junto a la estación 50 mientras Rosa termina otra pieza. Nadie sabe desde cuándo está ahí."
    },
    "medir": "Cronometra cuánto espera cada carrito desde que sale de la 30 hasta que se lamina en la 50, en los dos turnos (2.º turno: 7–9 min). Compáralo con la ventana de la ficha técnica a la temperatura del momento.",
    "evidencia": "E13", "desbloquea": [], "claves": ["40-carr"], "crono": true,
    "dice": {"quien": "marcos", "frase": "Aquí los carritos casi no esperan; se laminan en cuanto llegan."},
    "tipo": "O", "porque": "Opinión: nadie lo ha medido. El cronómetro dice 7–9 min en el 2.º turno, y a 29 °C la ventana es de 2–4 min (E06)."
  },
  "G02": {
    "apoya": ["K4"],
    "id": "G02", "titulo": "Sin reloj ni temporizador entre la 30 y la 50", "estacion": "e40", "real": true, "rol": "Por qué 1–2",
    "obs": {
      "1": "Entre la estación 30 (adhesivo) y la 50 (laminado) no hay reloj, temporizador ni marca de hora en los carritos. La pared del reposo está lisa.",
      "2": "Entre la estación 30 (adhesivo) y la 50 (laminado) no hay reloj, temporizador ni marca de hora en los carritos. La pared del reposo está lisa."
    },
    "medir": "Cuenta cuántos carritos llevan hora de salida de la 30 (hoy: ninguno). Pregunta a Rosa cómo sabe cuándo laminar y verifica su respuesta contra un cronómetro.",
    "evidencia": "E09", "desbloquea": [], "claves": ["40-reloj", "30-reloj"],
    "dice": {"quien": "marcos", "frase": "No hace falta reloj: los operadores ya saben cuándo laminar."},
    "tipo": "S", "porque": "Supuesto: da por hecho un control que nadie ha verificado. Se vuelve hecho cronometrando la espera real (G01)."
  },
  "G03": {
    "apoya": ["K8"],
    "id": "G03", "titulo": "Termómetro de pared de la estación 50", "estacion": "e50", "real": true, "rol": "Agravante",
    "obs": {
      "1": "Termómetro de pared: ~22 °C a las 10:00 a.m. (1.er turno). Junto a él cuelga la bitácora de temperatura de L2.",
      "2": "Termómetro de pared: ~29 °C a las 4:00 p.m. (2.º turno). Junto a él cuelga la bitácora de temperatura de L2: el 2.º turno siempre es el más caliente.",
      "3": "Termómetro de pared: ~24 °C a las 11:00 p.m. (3.er turno). Junto a él cuelga la bitácora de temperatura de L2."
    },
    "medir": "Registra la temperatura por turno y a la misma hora durante 10 días (promedios: 1.º 22.1 · 2.º 28.9 · 3.º 24.0 °C) y crúzala con las burbujas por turno (E08).",
    "evidencia": "E07", "desbloquea": ["E07"], "claves": [], "claves2": ["50-temp"],
    "dice": {"quien": "lupita", "frase": "Medí la nave a las 4 p.m.: 29 °C."},
    "tipo": "H", "porque": "Hecho: es una medición con instrumento, hora y lugar (frase #5 del ejercicio 1; E07)."
  },
  "G04": {
    "apoya": ["K9"],
    "id": "G04", "titulo": "Extractor de la estación 50 con etiqueta OT 4471", "estacion": "e50", "real": true, "rol": "Agravante",
    "obs": {
      "1": "El extractor gira lento y hace ruido. Tiene una etiqueta amarilla: «OT 4471 · pendiente».",
      "2": "El extractor está apagado. Tiene una etiqueta amarilla: «OT 4471 · pendiente». En el tablero de mantenimiento esa tarjeta lleva 6 semanas sin moverse.",
      "3": "El extractor gira lento y hace ruido. Tiene una etiqueta amarilla: «OT 4471 · pendiente»."
    },
    "medir": "Verifica si el extractor opera en cada turno y mide el caudal (o al menos encendido/apagado por hora). Revisa la antigüedad de la OT 4471 y quién la tiene.",
    "evidencia": "E10", "desbloquea": ["E10"], "claves": ["30-ot"], "claves2": ["50-ext"],
    "dice": {"quien": "donchuy", "frase": "En 2.º turno se apaga porque hace ruido."},
    "tipo": "H", "porque": "Hecho: lo dice quien lo opera y está escrito en la OT 4471 (E10). Agrava el 2.º turno: calor y solvente acumulado."
  },
  "G05": {
    "apoya": ["K5"],
    "id": "G05", "titulo": "ODS-L2-014 pegada en la estación", "estacion": "e40", "real": true, "rol": "Por qué 3",
    "obs": {
      "1": "ODS-L2-014 rev. 2 pegada en el reposo. Paso 5: «dejar reposar de 5 a 8 minutos». No dice nada de temperatura. La fecha de revisión es anterior al cambio de adhesivo.",
      "2": "ODS-L2-014 rev. 2 pegada en el reposo. Paso 5: «dejar reposar de 5 a 8 minutos». No dice nada de temperatura. La fecha de revisión es anterior al cambio de adhesivo."
    },
    "medir": "Compara el reposo de la ODS (5–8 min) contra la ventana de la ficha técnica a cada temperatura. Revisa la fecha de revisión y quién es el dueño del control de cambios.",
    "evidencia": "E09", "desbloquea": ["E09"], "claves": ["40-ods"],
    "dice": {"quien": "marcos", "frase": "La ODS dice 5 a 8 minutos de tiempo abierto."},
    "tipo": "H", "porque": "Hecho: está escrito en ODS-L2-014 (frase #10 del ejercicio 1; E09). Que sea correcto es otra pregunta."
  },
  "G06": {
    "apoya": ["K6", "K7"],
    "id": "G06", "titulo": "Tambo del adhesivo nuevo junto a la ficha del anterior", "estacion": "bod", "real": true, "rol": "Lleva a la causa raíz",
    "obs": {
      "1": "En la bodega, un tambo de adhesivo de otra marca («ADH v2», recibido hace 5 semanas) está junto a la ficha técnica del adhesivo ANTERIOR, que nadie retiró. La ficha del adhesivo nuevo viene en el tambo: su tiempo abierto cambia con la temperatura.",
      "2": "En la bodega, un tambo de adhesivo de otra marca («ADH v2», recibido hace 5 semanas) está junto a la ficha técnica del adhesivo ANTERIOR, que nadie retiró. La ficha del adhesivo nuevo viene en el tambo: su tiempo abierto cambia con la temperatura."
    },
    "medir": "Compara las dos fichas técnicas y la ODS. Pregunta quién aprobó el cambio de adhesivo (Compras, por precio) y quién debía actualizar la ODS: ¿hay dueño de control de cambios?",
    "evidencia": "E06", "desbloquea": ["E06"], "claves": ["30-adh", "bod-ficha"],
    "dice": {"quien": "salazar", "frase": "El adhesivo nuevo es malo; regresemos al anterior."},
    "tipo": "O", "porque": "Opinión (frase #4 del ejercicio 1). El adhesivo no es «malo»: tiene otra ventana. El problema es que se cambió sin dueño de control de cambios que actualizara la ODS."
  },
  "G07": {
    "apoya": ["K10"],
    "id": "G07", "titulo": "Mesa de inspección final sin muestra límite", "estacion": "e70", "real": true, "rol": "Agravante (medición)",
    "obs": {
      "1": "En la mesa de inspección final hay piezas DP-220 con y sin burbuja, pero no hay muestra límite ni criterio escrito de qué cuenta como «burbuja».",
      "2": "En la mesa de inspección final hay piezas DP-220 con y sin burbuja, pero no hay muestra límite ni criterio escrito de qué cuenta como «burbuja». Lupita y Marcos discuten una pieza."
    },
    "medir": "Antes de contar burbujas, haz un MSA por atributos: 2 inspectores, las mismas 40 piezas, kappa ≥ 0.75. Primero muestra límite y criterio escrito.",
    "evidencia": "E11", "desbloquea": [], "claves": ["70-muestra"],
    "dice": {"quien": "lupita", "frase": "Con inspección al 100% se acaba el problema."},
    "tipo": "O", "porque": "Opinión (frase #9). La inspección contiene, no elimina. Y sin muestra límite ni siquiera es confiable: κ = 0.342 (E11)."
  },
  "G08": {
    "id": "G08", "titulo": "Etiqueta de lote nuevo de vinil", "estacion": "bod", "real": false, "rol": "Pista falsa",
    "obs": {
      "1": "Rollos de vinil con etiqueta «LOTE 4512». Según el recibo, el lote cambió el día 3, cerca de cuando empezaron las quejas.",
      "2": "Rollos de vinil con etiqueta «LOTE 4512». Según el recibo, el lote cambió el día 3, cerca de cuando empezaron las quejas."
    },
    "medir": "Corre un A/B: mismo proceso, lote anterior contra lote nuevo, y compara la proporción con burbuja con una prueba de Fisher.",
    "evidencia": "E14", "desbloquea": [], "claves": [],
    "dice": {"quien": "ana", "frase": "El proveedor cambió el lote de vinil el día 3."},
    "tipo": "H", "porque": "Hecho verdadero que NO sirve (frase #8): el A/B de lote da 9/60 vs 8/60, p = 1.00 (E14). Coincidencia temporal; p = 1.0 es «sin evidencia», no «inocente demostrado»."
  },
  "G09": {
    "id": "G09", "titulo": "Beto, operador nuevo del 2.º turno", "estacion": "e30", "real": false, "rol": "Pista falsa (culpar a la persona)",
    "obs": {
      "1": "Beto no está: trabaja en el 2.º turno. Cambien de turno para verlo trabajar.",
      "2": "Beto lleva 3 semanas en el 2.º turno. Aplica el adhesivo siguiendo la ODS paso a paso; Rosa y él trabajan con el mismo método."
    },
    "medir": "Separa las burbujas del 2.º turno por operador (Beto vs Rosa) y revisa si ya había burbujas en las semanas antes de que llegara Beto (el Pareto cubre 35 días).",
    "evidencia": "E08", "desbloquea": [], "claves": [],
    "dice": {"quien": "salazar", "frase": "Beto es nuevo, por eso sale mal."},
    "tipo": "O", "porque": "Opinión (frase #3). El defecto ya existía antes de que llegara y sus piezas salen igual que las de Rosa. Culparlo oculta el sistema (consecuencia C2)."
  },
  "G10": {
    "id": "G10", "titulo": "Rodillo laminador con desgaste leve", "estacion": "e50", "real": false, "rol": "Pista falsa",
    "obs": {
      "1": "El hule del rodillo de la estación 50 tiene un desgaste leve y parejo en el centro. No tiene muescas ni cortes.",
      "2": "El hule del rodillo de la estación 50 tiene un desgaste leve y parejo en el centro. No tiene muescas ni cortes."
    },
    "medir": "Si el rodillo causara la burbuja, aparecería a lo largo de todo su recorrido y al instante. Compáralo con el croquis: la burbuja sale solo en la esquina de la manija y 2–6 h después (E05).",
    "evidencia": "E05", "desbloquea": [], "claves": [],
    "dice": {"quien": "marcos", "frase": "Ese rodillo ya está gastado; seguro de ahí salen las burbujas."},
    "tipo": "S", "porque": "Supuesto: suena lógico pero nadie lo verificó. El patrón del defecto (misma esquina, aparece horas después, más en el 2.º turno) no corresponde a un rodillo."
  },
  "G11": {
    "id": "G11", "titulo": "Manómetro de la pistola con pequeña fluctuación", "estacion": "e30", "real": false, "rol": "Pista falsa",
    "obs": {
      "1": "La aguja del manómetro de la pistola de adhesivo oscila un poco, siempre dentro de la franja verde. La capa sale uniforme.",
      "2": "La aguja del manómetro de la pistola de adhesivo oscila un poco, siempre dentro de la franja verde. La capa sale uniforme."
    },
    "medir": "Registra la presión y pesa la capa de adhesivo en varias piezas de ambos turnos. Si la variación es igual en todos los turnos, no explica que el 2.º turno saque 118 burbujas contra 42.",
    "evidencia": null, "desbloquea": [], "claves": [],
    "dice": {"quien": "beto", "frase": "Yo creo que la presión de la pistola anda mal; la aguja brinca."},
    "tipo": "S", "porque": "Supuesto: hay una variación real pero pequeña y dentro de rango, igual en todos los turnos. No explica la diferencia por turno (E08)."
  }
};
