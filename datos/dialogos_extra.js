/* Conocimiento ampliado del motor.
   Para cada personaje:
   - mejora[idItem]: etq (cómo lo nombra al pedir aclaración), ej (formas de preguntarlo) y r (respuesta según el tipo de pregunta).
   - nuevos: hechos nuevos con el mismo formato que dialogos.js (temas, min, t, r, ej, etq, fuente, hecho, ev).
   Tipos de pregunta: cuanto, cuando, quien, porque, como, donde, que, sino (sí/no).
   Todo sale del material del caso: si algo no está en el material, el personaje dice que no lo sabe. */
/* Opinión general de cada personaje: responde a "¿qué opinas?", "¿por qué crees que pasa?". */
window.DM_OPINION = {
  rosa: { min: 2, t: "Lo que yo veo: en la tarde los carritos esperan mucho y hace calor. No sé si eso causa la burbuja, pero es lo que cambia en mi turno." },
  marcos: { min: 0, t: "Yo creo que es por Beto, que es nuevo, y porque los operadores no se fijan en el tiempo. Pero datos, no tengo.", si: "E13", t2: "Después del A/B, creo que es el tiempo abierto: cuando el carrito espera de más, sale burbuja. No era Beto." },
  lupita: { min: 1, t: "Yo sé dónde y cuándo aparece: en la esquina de la manija, horas después de laminar, y más en el segundo turno. La causa no la sé." },
  donchuy: { min: 1, t: "De proceso no sé. Lo mío: el extractor lleva seis semanas mal y en la tarde el área se calienta." },
  paty: { min: 2, t: "Sospecho que la ODS no está al día con el adhesivo nuevo. Habría que comparar su ficha técnica con lo que hacemos." },
  beto: { min: 0, t: "No sé, yo hago lo que me enseñaron. Ojalá no piensen que soy yo." },
  ana: { min: 1, t: "Yo solo sé lo de compras: el adhesivo se cambió por precio y el vinil cambió de lote el día tres." },
  salazar: { min: 0, t: "Para mí es el vinil y el operador nuevo. Si me demuestran otra cosa con datos, cambio de opinión.", si: "E14", t2: "Con el p igual a uno del lote, ya no creo que sea el vinil. Enséñenme qué sí lo explica." },
  villarreal: { min: 0, t: "Eso me lo tienen que decir ustedes, con datos y fechas. Yo solo sé lo que me llegó." }
};
window.DM_EXTRA = {

rosa: {
  mejora: {
    r_carrito: { etq: "cuánto espera el carrito", ej: ["cuanto espera el carrito", "cuanto tiempo pasa entre el adhesivo y el laminado", "cuanto reposa la pieza antes de laminar", "por que espera tanto el carrito", "quien mueve los carritos", "el carrito espera mucho", "cuanto tarda en llegarte la pieza", "cuanto tiempo se queda la pieza en el reposo"],
      r: { cuanto: ["En mi turno el carrito se queda de siete a nueve minutos antes de que yo lo lamine."],
           porque: ["Porque se juntan carritos y yo lamino uno por uno. Y como no hay reloj, nadie ve cuánto lleva esperando cada uno."],
           quien: ["El compañero del reposo me va pasando los carritos y yo lamino conforme llegan. Nadie mide el tiempo."],
           cuando: ["Pasa sobre todo en mi turno, el segundo, en la tarde."],
           sino: ["Sí, espera más de lo que dice la hoja: yo calculo de siete a nueve minutos."],
           como: ["Se aplica el adhesivo en la 30, el carrito se va al reposo, espera, y luego me lo pasan a laminar."] } },
    r_reloj: { etq: "el reloj del reposo", ej: ["hay reloj", "tienen temporizador", "como sabes cuanto tiempo lleva", "como controlas el tiempo", "como mides el tiempo de reposo", "hay alarma"],
      r: { sino: ["No. No hay reloj ni temporizador en el reposo."], como: ["No lo controlo: me guío a ojo, por lo que alcanzo a ver."], donde: ["En ningún lado. La pared del reposo está vacía."] } },
    r_ods: { etq: "lo que dice la ODS", ej: ["que dice la hoja", "que dice la ods", "cuanto debe reposar", "cual es el estandar", "que tiempo marca la instruccion"],
      r: { cuanto: ["La hoja dice de cinco a ocho minutos de reposo."], sino: ["Sí, hay una hoja: dice de cinco a ocho minutos. No habla de la temperatura."], donde: ["Está pegada en el reposo, en la estación 40."] } },
    r_temp: { etq: "la temperatura", ej: ["hace calor", "como esta la temperatura", "a que temperatura trabajas", "cuando hace mas calor", "se siente caliente la nave"],
      r: { cuando: ["En la tarde, en mi turno, es cuando más calor hace."], cuanto: ["No sé el número; hay un termómetro en la pared de laminado. En la tarde se siente mucho."], sino: ["Sí, en la tarde hace mucho calor aquí, y huele a solvente."], porque: ["Por la hora, y porque el extractor casi nunca está prendido en mi turno."] } },
    r_extr: { etq: "el extractor", ej: ["funciona el extractor", "esta prendido el extractor", "por que esta apagado el extractor", "quien apaga el extractor", "sirve el extractor"],
      r: { porque: ["Dicen que hace mucho ruido y lo apagan. Don Chuy sabe más."], sino: ["Casi nunca está prendido en mi turno."], quien: ["No sé quién lo apaga. Pregúntenle a Don Chuy."] } },
    r_lam: { etq: "cómo lamina", ej: ["como laminas", "en que orden laminas", "como pasas el rodillo", "que haces al laminar", "como es tu proceso", "que parte laminas al final"],
      r: { donde: ["La esquina de abajo, junto a la manija, es lo último que paso con el rodillo."], cuando: ["La esquina de la manija va al final, cuando ya pasé todo lo demás."] } },
    r_beto: { etq: "Beto", ej: ["beto lamina bien", "como trabaja beto", "quien entreno a beto", "beto hace algo diferente", "que opinas de beto"],
      r: { quien: ["Yo entrené a Beto. Lamina igual que yo."], cuando: ["Beto llegó hace como tres semanas, y la burbuja ya salía antes."], sino: ["No, Beto lo hace igual que yo. La burbuja ya salía antes de que él llegara."], como: ["Igual que yo: de arriba hacia abajo y la esquina al final."] } },
    r_burb: { etq: "cuándo sale la burbuja", ej: ["cuando aparece la burbuja", "ves la burbuja al laminar", "en que momento sale la burbuja", "donde sale la burbuja", "como es la burbuja"],
      r: { cuando: ["No sale al laminar. Aparece horas después; Lupita las encuentra en inspección."], sino: ["No, al laminar no se ve. Sale horas después."], donde: ["En la esquina de abajo, junto a la manija. Siempre ahí."] } },
    r_capac: { etq: "la capacitación", ej: ["te capacitaron", "te capacitaron con el adhesivo nuevo", "te entrenaron cuando cambio el adhesivo", "te dieron curso del adhesivo nuevo", "alguien te explico el nuevo adhesivo", "te dijeron cuanto tiempo", "recibiste entrenamiento", "te explicaron algo nuevo"],
      r: { sino: ["No. Nadie me dijo nada distinto cuando cambió el adhesivo."], quien: ["Nadie. Ni supervisión ni ingeniería nos explicaron nada nuevo."], cuando: ["Nunca. Ni cuando llegó el adhesivo nuevo."] } },
    r_adh: { etq: "el adhesivo nuevo", ej: ["cambiaron el adhesivo", "desde cuando usan el adhesivo nuevo", "el adhesivo nuevo es diferente", "quien cambio el adhesivo", "que adhesivo usan"],
      r: { cuando: ["Hace como un mes; más o menos cinco semanas."], sino: ["Sí, hace como un mes llegó adhesivo nuevo. Se aplica igual."], quien: ["Eso lo compra Compras, creo. A nosotros solo nos llega."], porque: ["No sé por qué lo cambiaron. Ana, de Compras, sabría."] } },
    r_vol: { etq: "la presión de volumen", ej: ["te presionan", "cuantas piezas tienes que sacar", "hay presion de produccion", "quien te pide volumen"],
      r: { quien: ["Marcos, el supervisor, nos pide sacar volumen."], cuanto: ["No sé el número exacto; Marcos lo trae en su tablero."] } }
  },
  nuevos: [
    { id: "r_turno", temas: ["turno"], min: 1, etq: "su turno", hecho: "Rosa: en la tarde (2.º turno) hace más calor y los carritos esperan más.",
      ej: ["en que turno trabajas", "el segundo turno es diferente", "por que el segundo turno saca mas", "que cambia en tu turno", "como es tu turno"],
      t: ["Trabajo en el segundo turno. En la tarde hace más calor y los carritos esperan más."],
      r: { porque: ["No sé bien. Lo que yo veo: más calor en la tarde, el extractor apagado y carritos esperando más."], que: ["En mi turno hace más calor, el extractor casi no prende y los carritos esperan más."] },
      fuente: "Lo vivo todos los días. Comparen con el primer turno." },
    { id: "r_vinil", temas: ["vinil", "proveedor"], min: 1, etq: "el vinil", ej: ["cambio el vinil", "el vinil nuevo es malo", "notas diferencia en el vinil", "el lote de vinil"],
      t: ["Oí que cambió el lote de vinil, pero yo no le noto diferencia al laminarlo."], fuente: "Es lo que siento al trabajarlo. Para saberlo de verdad habría que probar." },
    { id: "r_insp", temas: ["inspeccion", "msa"], min: 0, etq: "la inspección", ej: ["tu revisas las piezas", "quien inspecciona", "como se decide si es burbuja"],
      t: ["Eso lo ve Lupita en inspección. Yo no reviso las piezas terminadas."] }
  ]
},

marcos: {
  mejora: {
    m_beto: { etq: "Beto", ej: ["por que crees que es beto", "beto tiene la culpa", "beto lo hace mal", "que piensas de beto"],
      r: { porque: ["Porque llegó y empezó a salir más, eso pienso. Pero la verdad no lo he medido."], sino: ["Yo creo que sí, pero no tengo un dato que lo pruebe."] } },
    m_turno: { etq: "el 2.º turno", ej: ["el segundo turno saca mas", "que turno tiene mas burbujas", "cuantas burbujas por turno", "en que turno sale mas"],
      r: { cuanto: ["En diez días: 118 en el segundo, 42 en el primero y 55 en el tercero."], porque: ["No lo sé. En el segundo hace más calor y traemos más presión de volumen, pero no lo he probado."], sino: ["Sí, el segundo turno saca más: 118 contra 42 y 55."] } },
    m_ods: { etq: "la ODS", ej: ["que dice la ods", "cuanto debe reposar", "cual es el estandar de reposo", "quien hizo la ods"],
      r: { cuanto: ["De cinco a ocho minutos de reposo."], quien: ["La ODS es de la ingeniera Paty."], sino: ["Sí, la ODS dice cinco a ocho minutos. Eso pedimos."] } },
    m_vol: { etq: "el volumen", ej: ["te presionan con el volumen", "cuantas piezas tienen que sacar", "por que no esperan el tiempo correcto", "pueden parar la linea"],
      r: { porque: ["Porque si paro la línea a esperar, no salgo con la meta del turno."], sino: ["Parar no puedo: me piden el volumen."] } },
    m_carr: { etq: "el tiempo del carrito", ej: ["cuanto espera el carrito", "alguien mide el tiempo del carrito", "hay reloj en el reposo", "quien controla el reposo"],
      r: { cuanto: ["No sé exacto; nadie lo mide. Lupita cronometró uno el martes: nueve minutos."], quien: ["Nadie lo controla. Los carritos esperan lo que tengan que esperar."], sino: ["No hay reloj y nadie lo mide, la verdad."] } },
    m_insp: { etq: "el criterio de inspección", ej: ["tu tambien inspeccionas", "coinciden tu y lupita", "como decides si es burbuja", "hay pieza patron"],
      r: { sino: ["No siempre coincidimos con Lupita. No hay pieza patrón."], como: ["A ojo. Cada quien tiene su criterio de qué es burbuja."] } },
    m_temp: { etq: "el calor", ej: ["hace calor en tu turno", "la temperatura cambia por turno", "cuanto calor hace"],
      r: { cuanto: ["No traigo el número; Lupita lleva la bitácora. Se siente bastante en la tarde."], cuando: ["En la tarde, mi turno."] } },
    m_ubic: { etq: "dónde sale la burbuja", ej: ["donde salen las burbujas", "en que parte de la pieza", "siempre sale en el mismo lugar"],
      r: { donde: ["En la esquina de abajo, junto a la manija. Siempre ahí."], sino: ["Sí, siempre en el mismo lugar: la esquina de la manija."] } }
  },
  nuevos: [
    { id: "m_cambio", temas: ["cambio_adhesivo", "adhesivo"], min: 1, etq: "el adhesivo nuevo", ej: ["cambiaron el adhesivo", "el adhesivo nuevo es malo", "te avisaron del cambio de adhesivo"],
      t: ["Sí, llegó adhesivo nuevo hace como cinco semanas. A mí nadie me explicó si cambiaba algo."], r: { sino: ["Sí cambió, hace como cinco semanas. Nadie nos avisó de nada diferente."], quien: ["Lo compró Compras, con Ana."] },
      hecho: "Marcos: llegó adhesivo nuevo hace ~5 semanas; nadie explicó cambios." }
  ]
},

lupita: {
  mejora: {
    l_insp: { etq: "cómo inspecciona", ej: ["como inspeccionas", "como revisas las piezas", "que haces con las piezas malas", "usas algun instrumento"],
      r: { como: ["A simple vista, pieza por pieza. Si veo burbuja, la marco con cinta amarilla."], sino: ["No uso instrumento: es inspección visual."] } },
    l_crit: { etq: "el MSA", ej: ["hicieron msa", "cuanto salio kappa", "coinciden los inspectores", "se puede confiar en la inspeccion"],
      r: { cuanto: ["Kappa salió 0.34 en el primer intento; el mínimo es 0.75."], sino: ["No coincidimos lo suficiente: kappa 0.34. Así no se puede confiar en el dato."] } },
    l_muestra: { etq: "la muestra límite", ej: ["hay muestra limite", "hay criterio escrito", "como sabes que es burbuja", "tienen pieza patron"],
      r: { sino: ["No hay muestra límite ni criterio escrito."], como: ["Lo decido a ojo. Por eso Marcos y yo a veces no coincidimos."] } },
    l_temp: { etq: "la temperatura medida", ej: ["mediste la temperatura", "cuanto marca el termometro", "cual es la temperatura por turno", "a que hora mediste"],
      r: { cuanto: ["A las cuatro de la tarde medí veintinueve grados. En diez días, el promedio fue 22.1 en el primer turno, 28.9 en el segundo y 24.0 en el tercero."], cuando: ["La medí a las cuatro de la tarde, en el segundo turno, y llevo bitácora de diez días."], como: ["Con el termómetro de pared, anotando la hora."] } },
    l_burb: { etq: "dónde y cuándo aparece la burbuja", ej: ["cuando aparece la burbuja", "donde esta la burbuja", "como es la burbuja", "cuantas horas despues sale"],
      r: { cuando: ["De dos a seis horas después de laminar. No al instante."], donde: ["En la esquina inferior, a menos de cuatro centímetros de la manija. Nunca en el centro."], cuanto: ["Sale de dos a seis horas después; a menos de cuatro centímetros de la manija."] } },
    l_turno: { etq: "la hoja de verificación", ej: ["cuantas burbujas por turno", "tienes la hoja de verificacion", "en que turno salen mas", "cual es la linea base"],
      r: { cuanto: ["En diez días: 42 en el primero, 118 en el segundo y 55 en el tercero. Son 21.5 por día."], quien: ["Yo la llevo: una marca por pieza, en el momento."] } },
    l_crono: { etq: "el cronómetro del carrito", ej: ["cronometraste el carrito", "cuanto espero el carrito", "mediste el tiempo de reposo"],
      r: { cuanto: ["Nueve minutos, el martes, en el segundo turno. Fue una sola medición."], cuando: ["El martes, en el segundo turno."] } },
    l_cli: { etq: "las devoluciones", ej: ["cuantas piezas devolvio el cliente", "cuantas devoluciones hay", "que regreso aurora"],
      r: { cuanto: ["Tres devoluciones con diez piezas en total."], donde: ["Todas con la burbuja en la esquina de la manija."] } },
    l_100: { etq: "la inspección al 100%", ej: ["con inspeccion al 100 se acaba", "inspeccionar todo resuelve", "si revisamos todo"],
      r: { porque: ["Porque así no se le escapa nada al cliente… aunque la burbuja sale horas después, entonces podría escaparse."] } }
  },
  nuevos: [
    { id: "l_reclamo", temas: ["plazo", "contencion"], min: 0, etq: "la contención", ej: ["que hacemos con las piezas en almacen", "hay piezas en transito", "como contenemos"],
      t: ["Puedo separar y revisar lo que hay en almacén. Ojo: si la burbuja sale horas después, hay que revisar piezas que ya reposaron."] }
  ]
},

donchuy: {
  mejora: {
    c_ot: { etq: "el extractor y la OT 4471", ej: ["que pasa con el extractor", "por que no funciona el extractor", "cuanto tiempo lleva descompuesto", "que tiene el extractor", "cuando lo van a arreglar", "por que no lo han reparado"],
      r: { porque: ["Tiene el balero dañado y la refacción no llega. La pedí a Compras."], cuanto: ["Seis semanas lleva la OT 4471 abierta."],
           desde: ["Desde hace seis semanas. Levanté la OT 4471 y la refacción no ha llegado."], cuando: ["Cuando llegue la refacción. La pedí hace seis semanas."], que: ["Balero dañado y caudal bajo. Está en la OT 4471."] } },
    c_apagan: { etq: "quién apaga el extractor", ej: ["quien apaga el extractor", "por que lo apagan en el segundo turno", "esta prendido en la tarde"],
      r: { quien: ["El mismo turno lo apaga porque hace ruido."], porque: ["Porque con el balero dañado hace mucho ruido."], sino: ["En el segundo turno casi siempre está apagado."] } },
    c_ref: { etq: "la refacción", ej: ["quien tiene la refaccion", "por que no llega la refaccion", "a quien se la pediste"],
      r: { quien: ["La pedí a Compras, con Ana."], porque: ["Le pusieron prioridad media. No sé más."] } },
    c_tab: { etq: "el tablero", ej: ["que dice el tablero", "que es la tarjeta amarilla", "cuanto lleva la tarjeta"],
      r: { cuanto: ["Seis semanas sin moverse."] } }
  },
  nuevos: [
    { id: "c_impacto", temas: ["burbuja", "extractor"], req: ["burbuja", "extractor"], min: 2, etq: "si el extractor afecta la burbuja", ej: ["el extractor tiene que ver con la burbuja", "afecta el extractor al defecto"],
      t: ["Eso yo no lo sé, no soy de proceso. Lo que sí sé: sin extractor el área se calienta y se carga de solvente."] }
  ]
},

paty: {
  mejora: {
    p_ods: { etq: "la ODS", ej: ["nos ayudas con la ods", "que dice la ods", "cuanto debe reposar", "podemos ver la instruccion", "cual es el estandar"],
      r: { cuanto: ["El paso cinco dice reposar de cinco a ocho minutos."], sino: ["Sí, aquí está la ODS-L2-014. No tiene ventana por temperatura."] } },
    p_copia: { etq: "de dónde salió la ODS", ej: ["de donde salio la ods", "en que te basaste para la ods", "por que dice cinco a ocho", "cuando actualizaste la ods", "la ods esta actualizada"],
      r: { cuando: ["La revisión es anterior al cambio de adhesivo. No se actualizó."], porque: ["Porque se copió de la ficha del adhesivo anterior: tres a seis minutos a 23 grados."], sino: ["No está actualizada: es de antes del cambio de adhesivo."] } },
    p_ficha: { etq: "la ficha técnica", ej: ["tienes la ficha tecnica", "que dice la ficha del adhesivo", "donde esta la ficha"],
      r: { donde: ["Pegada en la bodega, junto al tablero."] } },
    p_vent: { etq: "la ventana por temperatura", ej: ["cuanto dura la ventana a 29 grados", "cual es el tiempo abierto", "cambia con la temperatura"],
      r: { cuanto: ["A 29 grados, de dos a cuatro minutos. A 23 grados, de tres a seis."], sino: ["Sí, cambia con la temperatura: entre más calor, menos tiempo."] } },
    p_cc: { etq: "el control de cambios", ej: ["te avisaron del cambio de adhesivo", "quien autorizo el cambio", "hay control de cambios", "quien es el dueno del cambio"],
      r: { quien: ["Compras lo cambió por precio. Nadie es dueño del control de cambios."], sino: ["No me avisaron. Me enteré después."], cuando: ["Me enteré después de que ya había llegado."] } }
  },
  nuevos: []
},

beto: {
  mejora: {
    b_lam: { etq: "cómo lamina", ej: ["como laminas", "quien te enseno", "haces algo diferente a rosa", "como pasas el rodillo"],
      r: { quien: ["Rosa me enseñó, y me revisó la primera semana."], sino: ["No, lo hago igual que Rosa."] } },
    b_lleg: { etq: "cuándo llegó", ej: ["cuando llegaste", "cuanto tiempo llevas", "ya salian burbujas antes de ti"],
      r: { cuanto: ["Tres semanas."], cuando: ["Hace tres semanas."], sino: ["Sí, me dijeron que la burbuja ya salía desde antes."] } }
  },
  nuevos: []
},

ana: {
  mejora: {
    a_cambio: { etq: "el cambio de adhesivo", ej: ["por que cambiaron el adhesivo", "cuando cambiaron de proveedor de adhesivo", "cuanto ahorraron", "quien decidio el cambio"],
      r: { porque: ["Por precio: salía más barato por kilo."], cuando: ["Hace como cinco semanas."], quien: ["Lo decidimos en Compras, por precio."] } },
    a_aviso: { etq: "si avisó a Proceso", ej: ["le avisaste a proceso", "alguien reviso el cambio", "hay control de cambios"],
      r: { sino: ["No le avisé a Proceso. Pensé que era el mismo producto."], porque: ["Nadie me pidió avisar; nunca nos han pedido una solicitud de cambio."] } },
    a_lote: { etq: "el lote de vinil", ej: ["cambio el lote de vinil", "cuando llego el vinil nuevo", "que lote es"],
      r: { cuando: ["El día tres."], que: ["El lote 4512."] } },
    a_ref: { etq: "la refacción del extractor", ej: ["donde esta la refaccion", "por que no ha llegado la refaccion", "cuando llega la refaccion"],
      r: { cuando: ["No tengo fecha; está en mi lista con prioridad media."], porque: ["Tenía prioridad media y se fue quedando."] } }
  },
  nuevos: []
},

salazar: {
  mejora: {
    s_vinil: { etq: "cambiar de proveedor de vinil", ej: ["cambiamos de proveedor de vinil", "es culpa del vinil", "por que quieres cambiar de proveedor"],
      r: { porque: ["Porque desde que llegó el lote nuevo, empezó todo. Coincide."] } },
    s_bc: { etq: "qué necesita para aprobar", ej: ["que necesitas para aprobar", "nos das presupuesto", "como te convencemos"],
      r: { que: ["El p-valor de la prueba y el beneficio contra el costo, validado por Finanzas."] } }
  },
  nuevos: [
    { id: "s_meta", temas: ["t_smart", "costo"], min: 0, etq: "la meta", ej: ["cual es la meta", "cuanto quieres bajar", "cuanto cuesta el problema"],
      t: ["Quiero ver cuánto nos cuesta y bajarlo a la mitad. Tráiganme el número."] }
  ]
},

villarreal: {
  mejora: {
    v_plazo: { etq: "el plazo", ej: ["cuanto tiempo tenemos", "para cuando quiere la respuesta", "que plazo nos da"],
      r: { cuanto: ["Veinticuatro horas para la contención y quince días para la causa raíz."], cuando: ["Contención en 24 horas; causa raíz en 15 días."] } },
    v_def: { etq: "el defecto", ej: ["que defecto encontro", "donde esta la burbuja", "en que piezas", "como es el defecto"],
      r: { donde: ["Esquina inferior, junto a la manija, en paneles LH y RH."] } },
    v_cuantas: { etq: "cuántas piezas", ej: ["cuantas piezas regresaron", "cuantas devoluciones", "desde cuando pasa"],
      r: { cuanto: ["Tres devoluciones en tres semanas; diez piezas en total."], cuando: ["Tres devoluciones en las últimas tres semanas."] } },
    v_conse: { etq: "la consecuencia", ej: ["que pasa si no cumplimos", "que va a hacer si sigue el problema"],
      r: { que: ["Si persiste, inspeccionaré su planta con cargo a ustedes."] } }
  },
  nuevos: []
}
};
