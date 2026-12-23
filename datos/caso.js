window.DM_CASO = {
"meta": {
  "planta": "Interiores Sierra Madre · Planta 3",
  "cliente": "Automotores Aurora",
  "parte": "DP-220 (panel de puerta LH y RH) · modelo Aurora Z",
  "defecto": "Burbuja en el vinil, esquina inferior junto a la manija",
  "aviso": "Caso ficticio. Interiores Sierra Madre y Automotores Aurora no existen.",
  "pin_facilitador": "0457"
},
"canon": [
  {"tema": "Plazo del cliente", "decision": "Contención en 24 h y causa raíz (8D) en 15 días.", "fuente": "E01, guía p. 6 y guion V1. El cuaderno (p. 5–6) dice “A3 en 10 días”: conviene corregirlo."},
  {"tema": "Amenaza del cliente", "decision": "Si persiste, Aurora inspecciona en la planta con cargo a Sierra Madre.", "fuente": "E01 y V1. El cuaderno dice “embarque controlado”."},
  {"tema": "Lote 4512", "decision": "Es el lote de VINIL que cambió el día 3 (la coincidencia). La queja se identifica con el reporte 8D-AUR-0457.", "fuente": "Póster de bodega y línea de tiempo. El cuaderno p. 5 lo usa como lote de producto."},
  {"tema": "Piezas devueltas", "decision": "3 devoluciones (eventos) en 3 semanas, con 10 piezas devueltas en total.", "fuente": "E01 + E05. “Fueron solo tres piezas” queda como opinión de Salazar (frase #12)."},
  {"tema": "Horario", "decision": "Se usa el horario del cuaderno (cierre 6:40–7:00). La guía termina a las 7:10.", "fuente": "Cuaderno p. 2."},
  {"tema": "Ishikawa", "decision": "6 ramas: mano de obra, método, máquina, material, medición y medio ambiente.", "fuente": "Póster Ishikawa y clave del ejercicio 6."},
  {"tema": "Junta caótica (V4)", "decision": "El video incluye las 12 frases del ejercicio 1, también la #7 y la #10.", "fuente": "Cuaderno p. 9."},
  {"tema": "Piloto 1", "decision": "Temporizador fijo a 6 min (techo de la ventana a 23 °C), igual en los tres turnos, sin ajuste por temperatura ni extractor.", "fuente": "Une E15, V5 y el cuaderno p. 27."}
],
"evidencias": {
  "E01": {"titulo": "Queja del cliente", "origen": "Automotores Aurora · Sr. Villarreal", "texto": "Reporte 8D-AUR-0457. En 3 semanas hemos recibido 3 devoluciones del panel DP-220 (LH y RH) por burbuja en el vinil, esquina inferior junto a la manija. Si el defecto persiste, Aurora exigirá inspección en su planta con cargo a Sierra Madre. Plazo: plan de contención en 24 h y causa raíz en 15 días."},
  "E02": {"titulo": "Pareto N1 · scrap por centro", "origen": "Contabilidad · últimos 35 días · miles USD", "texto": "L2 Laminado puertas 41.6 (36%) · L1 Laminado consola 22.9 (20%) · Moldeo 3 17.4 (15%) · Espumado 12.1 (10%) · Corte de vinil 8.3 (7%) · Ensamble final 6.4 (6%) · Resto (14 centros) 7.3 (6%). Total 116.0."},
  "E03": {"titulo": "Pareto N2 · defectos en L2", "origen": "Calidad L2 · mismos 35 días", "texto": "Burbuja en vinil 14.6 (35%) · Arruga 8.3 (20%) · Rayón 6.2 (15%) · Mancha 4.9 (12%) · Sustrato corto 3.1 (7%) · Resto 4.5 (11%). Total L2 41.6."},
  "E04": {"titulo": "Pareto N3 · burbuja por parte", "origen": "Calidad L2 · solo burbuja", "texto": "DP-220 LH 5.9 (40%) · DP-220 RH 5.1 (35%) · DP-231 LH 1.9 (13%) · DP-231 RH 1.0 (7%) · Otras 6 partes 0.7 (5%). Foco DP-220 LH+RH: 11.0 mil USD en 35 días ≈ 110 mil USD al año."},
  "E05": {"titulo": "Croquis del defecto", "origen": "Inspección final · 10 piezas devueltas", "texto": "En las 10 piezas devueltas la burbuja aparece en la misma zona: esquina inferior, a menos de 4 cm de la manija. Nunca en la zona alta ni en el centro. Las burbujas aparecen 2–6 h después de laminar, no al instante."},
  "E06": {"titulo": "Ficha técnica del adhesivo", "origen": "Proveedor del adhesivo (TDS) · versión vigente", "texto": "El tiempo abierto depende de la temperatura: 20 °C → 4–8 min · 23 °C → 3–6 min · 26 °C → 2.5–5 min · 29 °C → 2–4 min · 32 °C → 1.5–3 min. Aplicar, esperar el reposo y laminar DENTRO de la ventana."},
  "E07": {"titulo": "Bitácora de temperatura", "origen": "Ambiente de L2 · 10 días", "texto": "Promedio por turno: 1.º 22.1 °C · 2.º 28.9 °C · 3.º 24.0 °C. El extractor del área de adhesivo no opera en el 2.º turno."},
  "E08": {"titulo": "Hoja de verificación", "origen": "Burbujas por turno · 10 días", "texto": "1.º turno 42 · 2.º turno 118 · 3.º turno 55. Promedio 21.5 burbujas por día. Meta (−50%): 10.75 por día."},
  "E09": {"titulo": "ODS-L2-014 · instrucción de operación", "origen": "Documento vigente en L2 · rev. 2", "texto": "Paso 4: aplicar adhesivo con pistola, 1 capa uniforme. Paso 5: dejar reposar de 5 a 8 minutos. Paso 6: laminar el vinil con rodillo. Sin ventana por temperatura. Sin dueño de control de cambios. Fecha de revisión anterior al cambio de adhesivo."},
  "E10": {"titulo": "Orden de trabajo OT 4471", "origen": "Mantenimiento · PENDIENTE hace 6 semanas", "texto": "Falla: extractor del área de adhesivo, balero dañado, caudal bajo. Prioridad media. Refacción solicitada a Compras (Ana). Nota de Don Chuy: “En 2.º turno se apaga porque hace ruido, y con calor el área se carga de solvente.”"},
  "E11": {"titulo": "MSA intento 1", "origen": "Lupita vs Marcos · 40 piezas · sin muestra límite", "texto": "Ambos NOK 20 · Lupita NOK / Marcos OK 5 · Lupita OK / Marcos NOK 7 · Ambos OK 8. Po = 0.70, κ = 0.342 (mínimo 0.75). NO confiable."},
  "E12": {"titulo": "MSA intento 2", "origen": "Mismas 40 piezas · con muestra límite y criterio escrito", "texto": "Ambos NOK 23 · L NOK / M OK 1 · L OK / M NOK 2 · Ambos OK 14. Po = 0.925, κ = 0.842. El sistema de medición SÍ es confiable."},
  "E13": {"titulo": "A/B · tiempo abierto", "origen": "160 piezas · 80 fuera de ventana vs 80 dentro", "texto": "Fuera de ventana (tiempo actual): 15 de 80 con burbuja (18.8%). Dentro de ventana: 4 de 80 (5.0%). Prueba exacta de Fisher: p = 0.0128."},
  "E14": {"titulo": "A/B · lote de vinil", "origen": "120 piezas · lote anterior vs lote nuevo", "texto": "Lote A: 9 de 60 (15.0%). Lote B: 8 de 60 (13.3%). Fisher: p = 1.00 → no hay evidencia de diferencia."},
  "E15": {"titulo": "Piloto 1 · solo temporizador", "origen": "L2 · 5 días · 200 piezas", "texto": "Temporizador con alarma fijo a 6 min en todos los turnos, sin ventana por temperatura, sin extractor. Burbujas: 18 de 200 = 9.0%. Criterio acordado antes: < 6% → NO pasa."},
  "E16": {"titulo": "Piloto 2 · ventana + extractor", "origen": "L2 · 5 días · 200 piezas", "texto": "Ventana por temperatura (E06) en la ODS, temporizador con la ventana, extractor reparado. Burbujas: 7 de 200 = 3.5%. Criterio < 6% → pasa."},
  "E17": {"titulo": "Semanas de control", "origen": "Scrap de burbuja L2 · miles USD por semana", "texto": "Antes (5 sem): 2.1, 2.3, 2.2, 2.3, 2.1 · base 2.20. Después (8 sem): 1.0, 0.9, 1.1, 1.0, 1.5, 1.3, 0.9, 0.8. Promedio 1.06 (−52%). S5 y S6 > meta 1.10 → plan de reacción."},
  "E18": {"titulo": "Lo que pasó después", "origen": "Sellado · lo abre el facilitador", "texto": "Depende de la ruta de su equipo: cerrar en la causa directa, culpar a una persona o llegar a la causa raíz del sistema. El facilitador reproduce el final que les corresponde."}
},
"personajes": {
  "villarreal": {"nombre": "Sr. Villarreal", "rol": "Calidad de proveedores · Automotores Aurora", "genero": "m", "voz": {"pitch": 0.85, "rate": 0.95}, "look": {"piel": "#E2B48F", "pelo": "#3A2A20", "peinado": "corto", "camisa": "#2F3A56", "extras": ["lentes", "saco", "corbata"], "corbata": "#2A6CB0"}},
  "salazar": {"nombre": "Ing. Salazar", "rol": "Gerente de planta", "genero": "m", "voz": {"pitch": 0.8, "rate": 1.0}, "look": {"piel": "#E8BE98", "pelo": "#B9BCC2", "peinado": "canoso", "camisa": "#6B7480", "extras": ["saco", "corbata"], "corbata": "#C8282E"}},
  "rosa": {"nombre": "Rosa", "rol": "Operadora de laminado · 2.º turno", "genero": "f", "voz": {"pitch": 1.1, "rate": 0.95}, "look": {"piel": "#D9A47E", "pelo": "#231A16", "peinado": "largo", "camisa": "#D8343A", "extras": []}},
  "marcos": {"nombre": "Marcos", "rol": "Supervisor · 2.º turno", "genero": "m", "voz": {"pitch": 0.95, "rate": 1.08}, "look": {"piel": "#D29C72", "pelo": "#3B2B22", "peinado": "corto", "camisa": "#2D4E7E", "extras": ["bigote"]}},
  "lupita": {"nombre": "Lupita", "rol": "Calidad · inspección final", "genero": "f", "voz": {"pitch": 1.2, "rate": 1.02}, "look": {"piel": "#E6B791", "pelo": "#6A4128", "peinado": "largo", "camisa": "#2E9461", "extras": ["lentes"]}},
  "donchuy": {"nombre": "Don Chuy", "rol": "Mantenimiento", "genero": "m", "voz": {"pitch": 0.75, "rate": 0.9}, "look": {"piel": "#C98F65", "pelo": "#3A3330", "peinado": "corto", "camisa": "#F08A24", "extras": ["gorra", "bigote"]}},
  "paty": {"nombre": "Ing. Paty", "rol": "Ingeniería de proceso", "genero": "f", "voz": {"pitch": 1.05, "rate": 1.0}, "look": {"piel": "#E9C09C", "pelo": "#2A1E1A", "peinado": "chongo", "camisa": "#2F5C8F", "extras": ["lentes"]}},
  "beto": {"nombre": "Beto", "rol": "Operador nuevo · 2.º turno (3 semanas)", "genero": "m", "voz": {"pitch": 1.15, "rate": 1.05}, "look": {"piel": "#C78D62", "pelo": "#231A16", "peinado": "corto", "camisa": "#D8343A", "extras": ["casco"]}},
  "ana": {"nombre": "Ana", "rol": "Compras", "genero": "f", "voz": {"pitch": 1.0, "rate": 1.05}, "look": {"piel": "#E2B48F", "pelo": "#5A3A26", "peinado": "largo", "camisa": "#8556A8", "extras": []}},
  "coach": {"nombre": "Coach del taller", "rol": "Mejora Continua · te guía, no te da la respuesta", "genero": "f", "voz": {"pitch": 1.0, "rate": 1.0}, "look": {"piel": "#D9A47E", "pelo": "#2A1E1A", "peinado": "corto_f", "camisa": "#3E4652", "extras": ["lentes"]}}
},
"estaciones": [
  {"id": "e30", "num": "30", "nombre": "Adhesivo", "desc": "Aquí se aplica el adhesivo con pistola, una capa, sobre el sustrato.", "pregunta": "¿Qué tiene que pasar entre aplicar el adhesivo y laminar? ¿Quién lo sabe aquí?"},
  {"id": "e40", "num": "40", "nombre": "Reposo", "desc": "Los sustratos con adhesivo esperan en carritos antes de laminar.", "pregunta": "¿Cuánto espera cada carrito? ¿Cómo lo sabrías sin preguntar?"},
  {"id": "e50", "num": "50", "nombre": "Laminado", "desc": "Se coloca el vinil sobre el sustrato y se pasa el rodillo.", "pregunta": "¿Qué cambia entre el 1.er y el 2.º turno en esta estación?"},
  {"id": "e70", "num": "70", "nombre": "Inspección", "desc": "Inspección final visual antes de embarque.", "pregunta": "¿Dos inspectores clasificarían igual la misma pieza?"},
  {"id": "bod", "num": "B", "nombre": "Bodega y tablero", "desc": "Almacén de adhesivo y vinil, y tablero de mantenimiento.", "pregunta": "¿Qué documento dice cuánto tiempo hay para laminar? ¿Coincide con lo que se hace?"}
],
"clave_ej1": [
  {"n": 1, "quien": "marcos", "frase": "Las burbujas salen en la esquina inferior, junto a la manija.", "tipo": "H", "sirve": true, "porque": "Hecho: ubicación consistente de la burbuja (E05)."},
  {"n": 2, "quien": "marcos", "frase": "El 2.º turno saca más burbujas.", "tipo": "H", "sirve": true, "porque": "Hecho: la hoja de verificación da 118 contra 42 y 55 (E08)."},
  {"n": 3, "quien": "salazar", "frase": "Beto es nuevo, por eso sale mal.", "tipo": "O", "sirve": null, "porque": "Opinión. Para volverla hecho: ¿había defecto antes de que llegara Beto? ¿Las piezas de Rosa también salen con burbuja?"},
  {"n": 4, "quien": "salazar", "frase": "El adhesivo nuevo es malo; regresemos al anterior.", "tipo": "O", "sirve": null, "porque": "Opinión. Se prueba con un A/B, no cambiando de proveedor al azar."},
  {"n": 5, "quien": "lupita", "frase": "Medí la nave a las 4 p.m.: 29 °C.", "tipo": "H", "sirve": true, "porque": "Hecho: temperatura medida, con hora (E07)."},
  {"n": 6, "quien": "marcos", "frase": "Siempre ha pasado, es normal en esta línea.", "tipo": "O", "sirve": null, "porque": "Opinión. Los datos dicen 21.5 burbujas por día; “siempre” no es dato."},
  {"n": 7, "quien": "lupita", "frase": "El carrito del 2.º turno esperó 9 min el martes (cronómetro).", "tipo": "H", "sirve": true, "porque": "Hecho: medido con cronómetro, en el turno y día exactos."},
  {"n": 8, "quien": "ana", "frase": "El proveedor cambió el lote de vinil el día 3.", "tipo": "H", "sirve": false, "porque": "Hecho verdadero pero NO sirve: el A/B de lote da p = 1.0 (E14). Es coincidencia temporal."},
  {"n": 9, "quien": "lupita", "frase": "Con inspección al 100% se acaba el problema.", "tipo": "O", "sirve": null, "porque": "Opinión. La inspección contiene, no elimina: el defecto sigue naciendo."},
  {"n": 10, "quien": "marcos", "frase": "La ODS dice 5 a 8 minutos de tiempo abierto.", "tipo": "H", "sirve": true, "porque": "Hecho: está escrito en el documento ODS-L2-014 (E09)."},
  {"n": 11, "quien": "marcos", "frase": "Los operadores no se fijan en el tiempo.", "tipo": "O", "sirve": null, "porque": "Opinión. Se vuelve hecho observando al operador y registrando los tiempos reales."},
  {"n": 12, "quien": "salazar", "frase": "El cliente exagera; fueron solo 3 piezas.", "tipo": "O", "sirve": null, "porque": "Opinión. Son 3 devoluciones con un 8D abierto y 10 piezas devueltas."}
],
"consecuencias": {
  "C1": {"titulo": "Cerraron en la causa directa", "texto": "Pusieron inspección 100% y el scrap bajó 2 semanas. A la 3.ª, el cliente vuelve a llamar: el problema no se fue, solo se vio menos."},
  "C2": {"titulo": "Culparon a Beto", "texto": "Beto renuncia. El 2.º turno ya no hace propuestas. Dos semanas después, el defecto sigue igual con otro operador."},
  "C3": {"titulo": "Se saltaron el MSA", "texto": "Midieron con un sistema que no se repite. La “mejora” era ruido: dos inspectores volvieron a discrepar. Hay que repetir todo."},
  "C4": {"titulo": "Piloto sin criterio", "texto": "Probaron cinco días y “se ve mejor”. Nadie sabe si 9% es éxito o fracaso. El gerente ya anunció la mejora al cliente."},
  "C5": {"titulo": "Cambiaron de proveedor de vinil", "texto": "Costó 22% más y el defecto no cambió (p = 1.0 en E14). Se pagó un cambio que no tocaba la causa."},
  "C6": {"titulo": "Ajustaron “sobre la marcha”", "texto": "Cambiaron tres cosas a la vez. Bajó, pero nadie sabe cuál funcionó ni si volverá. Sin control, vuelve."},
  "C7": {"titulo": "Cerraron con una buena semana", "texto": "La semana 1 salió en 1.0. La semana 5 subió a 1.5 y nadie lo vio: no había plan de reacción."},
  "C8": {"titulo": "Llegaron a la causa raíz", "texto": "ODS corregida, ventana por temperatura, extractor reparado, dueño de control de cambios. 8 semanas de control y B/C ≈ 10:1. El cliente cierra el 8D."}
},
"biblia": {
  "cadena": [
    ["Síntoma", "Aurora devuelve DP-220 “con burbujas” (3 devoluciones en 3 semanas, 8D abierto)."],
    ["Punto de causa", "Estación 50, esquina inferior junto a la manija, sobre todo en el 2.º turno."],
    ["Causa directa", "El vinil se lamina fuera de la ventana de tiempo abierto del adhesivo (el carrito espera 7–9 min; a 29 °C la ventana es 2–4 min)."],
    ["Por qué 1–2", "El carrito del 2.º turno espera mucho y nadie lo ve: no hay reloj ni temporizador."],
    ["Por qué 3", "La ODS dice reposo de 5–8 min, sin ventana por temperatura."],
    ["Por qué 4", "La ODS se copió de la ficha del adhesivo anterior (3–6 min a 23 °C)."],
    ["Causa raíz", "Cambiaron de adhesivo (Compras, por precio) sin dueño de control de cambios que actualizara la ODS."],
    ["Agravantes", "2.º turno caliente (28.9 °C), extractor parado (OT 4471 pendiente 6 semanas), inspección sin muestra límite."]
  ],
  "trampas": [
    ["Lote de vinil (cambió el día 3)", "Fisher 9/60 vs 8/60, p = 1.00. Coincidencia temporal. Ojo: p = 1.0 es “sin evidencia”, no “inocente demostrado”."],
    ["Beto (operador nuevo)", "Lamina igual que Rosa; el defecto ya existía antes de que llegara. Culparlo oculta el sistema."],
    ["“Es normal en esta línea”", "Opinión. La hoja de verificación muestra 21.5 burbujas por día: no es ruido."],
    ["Inspección al 100%", "Contiene, no elimina. El cliente vuelve a llamar en 3 semanas (C1)."],
    ["MSA intento 1", "κ = 0.342: los inspectores no coinciden porque no hay muestra límite. Se arregla la medición antes de medir."],
    ["“Ya es LA causa raíz”", "Con ventana todavía quedó 5% de burbuja: hay otra X (temperatura/extractor). El piloto 1 lo confirma."],
    ["Piloto 1 fallido", "No se ajusta sobre la marcha ni se baja la meta: se regresa a Analyze."]
  ],
  "numeros": [
    ["Pareto N1", "Total 116.0 mil USD · L2 puertas 41.6 (36%)"],
    ["Pareto N2", "Burbuja 14.6 de 41.6 (35%)"],
    ["Pareto N3", "DP-220 LH 5.9 + RH 5.1 = 11.0 mil en 35 días → 110 mil al año"],
    ["Hoja de verificación", "1.º 42 · 2.º 118 · 3.º 55 → 21.5 por día · meta 10.75"],
    ["Temperatura", "1.º 22.1 · 2.º 28.9 · 3.º 24.0 °C"],
    ["MSA", "Intento 1 κ = 0.342 · intento 2 κ = 0.842 (≥ 0.75)"],
    ["A/B tiempo abierto", "15/80 vs 4/80, Fisher p = 0.0128"],
    ["A/B lote", "9/60 vs 8/60, Fisher p = 1.00"],
    ["Pugh (máx. 30)", "A 60% · B 77% · C 67%"],
    ["Pilotos", "1: 18/200 = 9% (falla) · 2: 7/200 = 3.5% (pasa, < 6%)"],
    ["Control", "Base 2.20 → promedio 1.0625 (−51.7%) · beneficio $56.9K · costo $5.7K · B/C ≈ 10:1 · neto ≈ $51.2K"],
    ["Compuerta", "La zona controla ~40% → NO → handshake y A3"]
  ]
}
};
