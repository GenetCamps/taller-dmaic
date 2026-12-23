/* Reglas de puntos, alertas y ruta. Funciones puras: reciben el estado de un equipo y devuelven resultados.
   Las usan el equipo (su propia pantalla) y el tablero en vivo del facilitador, para que siempre coincidan.
   Criterio del ranking (como pide la guía): gana la evidencia, no la velocidad. */
(function () {
  var C = window.DM_CASO;

  function ej1(s) {
    var ej = s.ej1 || {}, r = { resp: 0, bien: 0, ops: 0, h8: false };
    C.clave_ej1.forEach(function (k) {
      var v = ej[k.n] || {};
      if (v.t) r.resp++;
      var ok = v.t === k.tipo;
      if (k.tipo === "H" && ok) ok = (v.s === "si") === !!k.sirve || !v.s;
      if (v.t === "O" && k.tipo === "O") r.ops++;
      if (k.n === 8 && v.t === "H" && v.s === "no") r.h8 = true;
      if (ok) r.bien++;
    });
    return r;
  }

  function entrevistados(s) {
    var n = 0;
    Object.keys(s.chats || {}).forEach(function (p) {
      if (p !== "coach" && (s.chats[p] || []).some(function (m) { return m.de === "yo"; })) n++;
    });
    return n;
  }

  /* Puntos automáticos. Lo que no se puede calificar solo (texto libre) lo marca el facilitador. */
  function puntos(s) {
    s = s || {};
    var g = s.gemba || { notas: [], claves: [], visitadas: [] }, e1 = ej1(s), con = s.contencion || [], d = [];
    function it(bloque, txt, ok) { d.push({ bloque: bloque, txt: txt, ok: !!ok }); }
    it("Llamada", "Su contención no busca culpables", con.length && con.indexOf("culpable") < 0);
    it("Llamada", "Incluyó aislar y responder al cliente", con.indexOf("aislar") >= 0 && con.indexOf("responder") >= 0);
    it("Ej. 1", "Separó al menos 5 opiniones", e1.ops >= 5);
    it("Ej. 1", "Encontró el hecho que NO sirve (#8)", e1.h8);
    it("Ej. 1", "10 o más de las 12 frases bien clasificadas", e1.bien >= 10);
    it("Ej. 2", "Visitó al menos 3 estaciones", (g.visitadas || []).length >= 3);
    it("Ej. 2", "Encontró 8 o más hechos clave en la planta", (g.claves || []).length >= 8);
    it("Ej. 2", "Entrevistó al menos a 3 personajes", entrevistados(s) >= 3);
    it("Ej. 7", "Escribió el criterio del piloto antes de verlo", !!(s.criterio && s.criterio.pct > 0));
    it("Ej. 7", "Ante el piloto que falla, regresó a Analyze", s.pilotoDecision === "analyze");
    var dz = s.doe || {}, ac = dz.aciertos || {};
    if (dz.modo) {
      it("DOE", "Acertó la pregunta sobre el factor dominante", ac.q1);
      it("DOE", "Acertó la pregunta sobre la hipótesis de la presión", ac.q3);
      it("DOE", "Acertó la pregunta sobre qué hacer con un óptimo no corrido", ac.q4);
      it("DOE", "Corrió la confirmación de 30 piezas", !!dz.conf);
    }
    var tf = (s.tf && s.tf.aciertos) || {};
    if (s.tf && s.tf.resp) {
      it("Datos", "Acertó la máquina de mayor scrap en el Pareto", tf.p1);
      it("Datos", "Identificó la mayor desviación térmica del mapa", tf.m1);
      it("Datos", "Interpretó bien la asociación scrap-temperatura (no prueba causa)", tf.m3);
      it("Datos", "Entendió que el jalón de núcleo no mide el sellado", tf.i2);
    }
    var hs = s.his || {}, hc = hs.cal || {};
    if (hs.final || Object.keys(hc).length) {
      it("HIS", "Descartó la presión antes de gastar (D1)", hc.D1 === "buena");
      it("HIS", "Midió bien antes de analizar: MSA (D2)", hc.D2 === "buena");
      it("HIS", "Corrió el DOE con la temperatura estabilizada (D3)", hc.D3 === "buena");
      it("HIS", "Confirmó el óptimo antes de declararlo (D4)", hc.D4 === "buena");
      it("HIS", "Replicó de forma escalonada (D5)", hc.D5 === "buena");
      it("HIS", "Condicionó el gasto a evidencia (D6)", hc.D6 === "buena");
      it("HIS", "Optimizó varias respuestas, no solo la resistencia (D7)", hc.D7 === "buena");
      it("HIS", "Cerró con SPC, plan de reacción y control del desgaste (D8)", hc.D8 === "buena");
      it("HIS", "Llegó al final F9 (Aurora cierra el 8D)", hs.final === "F9");
      it("HIS", "Documentó hipótesis y evidencia en cada decisión", Object.keys(hs.dec || {}).length > 0 && Object.keys(hs.dec).every(function (k) { return (hs.dec[k].hip || "").length >= 5 && (hs.dec[k].evi || "").length >= 5; }));
    }
    var pc = s.pic || {};
    if (pc.hecho) {
      it("Pictograma", "Predijo T3 y T6 como las zonas críticas", pc.top2);
      it("Pictograma", "Acertó la pregunta del Pareto de zonas", (pc.aciertos || {}).z1);
      it("Pictograma", "Distinguió asociación de causa en el mapa térmico", (pc.aciertos || {}).z2);
    }
    var ds = s.des || {};
    if (ds.hecho) {
      it("Desgaste", "Propuso un intervalo de mantenimiento antes del punto crítico", ds.ok);
      it("Desgaste", "Entendió Archard: la fuerza y el desgaste son proporcionales", (ds.aciertos || {}).d1);
      it("Desgaste", "Vio que el TPM por calendario puede llegar tarde", (ds.aciertos || {}).d3);
    }
    var ak = (s.ak && s.ak.aciertos) || {};
    if (s.ak && s.ak.visto) {
      it("AK", "Decidió pasar al paso 3 cuando las 11 condiciones básicas estaban OK", ak.gate);
      it("AK", "Eligió 5 o más de los 6 factores geométricos del DOE", ak.pick);
      it("AK", "Interpretó bien el estudio de medición (D alto, variación entre piezas)", ak.q2);
      it("AK", "Identificó diseño 2^(6-2): 16 corridas, resolución IV", ak.q3);
      it("AK", "Identificó el único factor significativo del Dicke (Go / No Go)", ak.q4);
      it("AK", "Sabe qué hacer con la interacción confundida (AB = CE) antes de mover el molde", ak.q5);
      it("AK", "Entendió el compromiso de deseabilidad compuesta (el Sandwich sacrificado)", ak.q6);
      it("AK", "Interpretó el salto en la gráfica de rangos", ak.q7);
      it("AK", "Eligió la opción ganadora de Pugh con los pesos originales", ak.q8);
      it("AK", "Sabe qué falta para que la máquina comunique (5QF0D en 5)", ak.q9);
      it("AK", "Calculó que el B/C con solo ahorro duro es cercano a 11", ak.q10);
      it("AK", "Reconoce la evidencia de estandarización", ak.q11);
      it("AK", "Explica por qué se usó un diseño fraccionado", ak.q12);
      it("AK", "Encontró con los deslizadores un ajuste con D de 0.5 o más", ak.opt);
      it("AK", "Estimó bien al menos 4 de 5 puntajes del 5QF0D inicial", ak.q5est);
      it("AK", "Eligió bien los prerrequisitos antes de expandir", ak.expand);
    }
    var cz = s.causa || {}, czv = cz.validado, czd = cz.decisiones || {};
    if (czv) {
      it("Causa", "Demostró la causa raíz con evidencia en el tablero", czv.raiz);
      it("Causa", "Demostró al menos 2 agravantes en su rama del Ishikawa", czv.agrav);
      it("Causa", "Toda causa colocada tiene evidencia (una causa sin evidencia no cuenta)", czv.sinEvidencia === 0);
      it("Causa", "No usó pistas falsas como prueba", !czv.pistaFalsa);
      it("Causa", "No culpó a una persona en la cadena causal", !czv.persona);
      it("Causa", "Atacó la causa raíz: ODS con ventana y control de cambios", czd.correctiva === "ods");
      it("Causa", "Arregló la medición antes de comparar (MSA)", czd.medicion === "msa");
      it("Causa", "Cerró con 8 semanas de control y plan de reacción", czd.control === "spc");
    }
    var ad = s.adh || {}, aa = ad.aciertos || {};
    if (ad.resp) {
      it("Adhesivo", "Ubicó la burbuja del DP-220 en el scrap total (Pareto en cascada)", aa.a1);
      it("Adhesivo", "Leyó la ventana de tiempo abierto contra la temperatura (E06)", aa.a2);
      it("Adhesivo", "Distinguió correlación de causa al estratificar", aa.c1);
      it("Adhesivo", "Separó señal (E13) de ruido (E14) en los A/B", ad.abOk);
      it("Adhesivo", "Ante el piloto fallido, regresar a Analyze (pregunta)", aa.a6);
      it("Adhesivo", "No cerró el proyecto con una buena semana", !!(ad.cierre && ad.cierre.ok) && aa.cierre !== false);
    }
    var gr = window.DM_HALLAZGOS ? gemba(s) : null;
    if (gr && gr.vistos) {
      it("Gemba", "Observó al menos 8 de los 11 puntos antes de concluir", gr.vistos >= 8);
      it("Gemba", "Encontró los 7 hallazgos reales", gr.reales === 7);
      it("Gemba", "Inspeccionó al menos 2 pistas falsas (y no se quedó en ellas)", gr.falsas >= 2);
      it("Gemba", "Cronometró la espera del carrito en el 2.º turno", gr.cronometro);
      it("Gemba", "Clasificó bien (H/O/S) al menos 8 frases de la línea", gr.aciertos >= 8);
      it("Gemba", "Justificó por qué en al menos 6 tarjetas", gr.conPorque >= 6);
      it("Gemba", "No culpó a Beto: G09 marcado como opinión", ((g.fichas || {}).G09 || {}).tipo === "O");
    }
    var f = s.flags || {};
    // El bono premia decidir bien sin tarjeta de consecuencia; no se da a quien todavía no ha decidido nada.
    var hanDecidido = con.length > 0 || e1.resp > 0 || (g.visitadas || []).length > 0;
    var bonus = hanDecidido ? ((f.culpa || 0) === 0 ? 1 : 0) + ((f.vinil || 0) === 0 ? 1 : 0) : 0;
    var base = d.filter(function (x) { return x.ok; }).length;
    var evidencia = ((s.expediente || []).length) + (g.claves || []).length;
    return { base: base, bonus: bonus, total: base + bonus, max: d.length + 2, detalle: d, evidencia: evidencia };
  }

  function ruta(s) {
    s = s || {};
    var f = s.flags || {}, z = s.causa || {}, d = z.decisiones || {}, con = s.contencion || [], r = [];
    var culpaBeto = (f.culpa || 0) > 0 || con.indexOf("culpable") >= 0 || (s.ej1 && s.ej1[3] && s.ej1[3].t === "H");
    if (culpaBeto) r.push(["C2", "Buscaron culpable en una persona (Beto) en algún momento."]);
    if ((f.vinil || 0) > 0) r.push(["C5", "Propusieron cambiar de proveedor de vinil."]);
    if (con.length === 1 && con[0] === "insp100") r.push(["C1", "La contención fue solo inspección al 100%."]);
    if (d.correctiva === "insp100") r.push(["C1", "Dejaron la inspección al 100% como solución: contiene, no elimina."]);
    if (d.medicion === "sinmsa") r.push(["C3", "Midieron la mejora sin arreglar antes el sistema de medición (MSA)."]);
    if (s.pilotoDecision === "marcha" || d.piloto === "marcha") r.push(["C6", "Ajustaron el piloto sobre la marcha."]);
    if (["escalar", "meta"].indexOf(s.pilotoDecision) >= 0 || ["escalar", "meta"].indexOf(d.piloto) >= 0) r.push(["C4", "Siguieron con un piloto que no cumplió el criterio."]);
    if (d.control === "semana") r.push(["C7", "Cerraron con una buena semana, sin plan de reacción."]);
    if (!r.length) {
      if (d.control === "spc" && d.correctiva === "ods") r.push(["C8", "Demostraron la causa raíz con evidencia, corrigieron la ODS con control de cambios y cerraron con 8 semanas de control."]);
      else if (d.control && d.correctiva !== "ods") r.push(["C1", "Cerraron sin atacar la causa raíz demostrada."]);
      else if (s.pilotoDecision === "analyze") r.push(["C8", "Regresaron a Analyze con el piloto fallido y no culparon a nadie."]);
      else r.push(["C1", "Todavía no llegan a Improve: si hoy se quedan en la contención, este es su final."]);
    }
    /* La mesa puede regresar a corregir después de ver su final: escribe qué haría distinto y ese motivo deja de contar. */
    var cor = s.corrige || {}, vivas = r.filter(function (x) { return x[0] === "C8" || !cor[x[0]]; });
    if (!vivas.length) return { final: "C8", razones: [["C8", "Regresaron a corregir el rumbo y explicaron qué harían distinto."]], corregidas: r };
    return { final: vivas[0][0], razones: vivas, corregidas: r.filter(function (x) { return vivas.indexOf(x) < 0; }) };
  }

  /* Alertas para el facilitador. ahora y actualizado en milisegundos. */
  function alertas(s, actualizado, ahora) {
    s = s || {}; var f = s.flags || {}, a = [];
    if ((f.culpa || 0) > 0 || (s.contencion || []).indexOf("culpable") >= 0) a.push({ n: "alto", t: "Buscó culpable en una persona" });
    if ((f.vinil || 0) > 0) a.push({ n: "medio", t: "Quiere cambiar de proveedor de vinil" });
    if (s.causa && s.causa.validado && s.causa.validado.pistaFalsa) a.push({ n: "medio", t: "Usó una pista falsa como prueba" });
    if ((s.contencion || []).length === 1 && s.contencion[0] === "insp100") a.push({ n: "medio", t: "Contención solo con inspección al 100%" });
    if (s.pilotoDecision === "marcha") a.push({ n: "alto", t: "Ajustó el piloto sobre la marcha" });
    if (s.pilotoDecision === "escalar" || s.pilotoDecision === "meta") a.push({ n: "alto", t: "Siguió con un piloto que no cumplió" });
    var ult = actualizado ? (ahora || Date.now()) - actualizado : 0;
    if (actualizado && ult > 8 * 60 * 1000) a.push({ n: "medio", t: "Sin actividad hace " + Math.round(ult / 60000) + " min" });
    return a;
  }

  /* Últimas preguntas que el equipo le hizo a los personajes. */
  function preguntas(s, max) {
    var out = [];
    Object.keys((s && s.chats) || {}).forEach(function (p) {
      (s.chats[p] || []).forEach(function (m) { if (m.de === "yo") out.push({ pid: p, t: m.t }); });
    });
    return out.slice(-(max || 8));
  }

  /* Lo que vieron y clasificaron en la planta (catálogo de datos/hallazgos.js). Antes vivía en gemba.js; aquí lo comparten la planta 3D, el tablero y el cuaderno. */
  function gemba(s) {
    var H = window.DM_HALLAZGOS || {}, g = (s && s.gemba) || {}, v = g.vistos || [], f = g.fichas || {}, r = { vistos: 0, reales: 0, falsas: 0, clasificadas: 0, aciertos: 0, conPorque: 0, cronometro: false };
    v.forEach(function (id) { if (H[id]) { r.vistos++; if (H[id].real) r.reales++; else r.falsas++; } });
    Object.keys(f).forEach(function (id) {
      if (!H[id] || !f[id].tipo) return; r.clasificadas++;
      if (f[id].tipo === H[id].tipo) r.aciertos++;
      if (String(f[id].porque || "").trim().length >= 10) r.conPorque++;
    });
    r.cronometro = (g.cronos || []).some(function (c) { return c.turno === 2 && c.ok; });
    return r;
  }

  var ETAPAS = ["apertura", "junta", "gemba", "dm", "analyze", "ic", "cierre"];
  window.DM_EVAL = { conCausa: true, puntos: puntos, ruta: ruta, alertas: alertas, preguntas: preguntas, ej1: ej1, gemba: gemba, ETAPAS: ETAPAS };
})();
