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
    var f = s.flags || {}, r = [];
    var culpaBeto = (f.culpa || 0) > 0 || (s.contencion || []).indexOf("culpable") >= 0 || (s.ej1 && s.ej1[3] && s.ej1[3].t === "H");
    if (culpaBeto) r.push(["C2", "Buscaron culpable en una persona (Beto) en algún momento."]);
    if ((f.vinil || 0) > 0) r.push(["C5", "Propusieron cambiar de proveedor de vinil."]);
    if ((s.contencion || []).length === 1 && s.contencion[0] === "insp100") r.push(["C1", "La contención fue solo inspección al 100%."]);
    if (s.pilotoDecision === "marcha") r.push(["C6", "Ajustaron el piloto sobre la marcha."]);
    if (s.pilotoDecision === "escalar" || s.pilotoDecision === "meta") r.push(["C4", "Siguieron con un piloto que no cumplió el criterio."]);
    if (!r.length) {
      if (s.pilotoDecision === "analyze") r.push(["C8", "Regresaron a Analyze con el piloto fallido y no culparon a nadie."]);
      else r.push(["C1", "Todavía no llegan a Improve: si hoy se quedan en la contención, este es su final."]);
    }
    return { final: r[0][0], razones: r };
  }

  /* Alertas para el facilitador. ahora y actualizado en milisegundos. */
  function alertas(s, actualizado, ahora) {
    s = s || {}; var f = s.flags || {}, a = [];
    if ((f.culpa || 0) > 0 || (s.contencion || []).indexOf("culpable") >= 0) a.push({ n: "alto", t: "Buscó culpable en una persona" });
    if ((f.vinil || 0) > 0) a.push({ n: "medio", t: "Quiere cambiar de proveedor de vinil" });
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

  var ETAPAS = ["apertura", "junta", "gemba", "dm", "analyze", "ic", "cierre"];
  window.DM_EVAL = { puntos: puntos, ruta: ruta, alertas: alertas, preguntas: preguntas, ej1: ej1, ETAPAS: ETAPAS };
})();
