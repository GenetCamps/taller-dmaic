/* Motor local de respuestas. Sin internet y sin IA externa.
   Lee la pregunta, detecta temas y tono, actualiza la confianza del personaje,
   decide qué sabe y qué está dispuesto a decir, y arma la respuesta. */
(function () {
  var D = window.DM_DIALOGOS, C = window.DM_CASO;

  function normalizar(s) {
    return (" " + String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[¿¡?!.,;:"“”'()\[\]{}…]/g, " ").replace(/\s+/g, " ").trim() + " ");
  }

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 9;
    var m = [], i, j;
    for (i = 0; i <= a.length; i++) { m[i] = [i]; }
    for (j = 0; j <= b.length; j++) { m[0][j] = j; }
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }

  /* ¿El patrón aparece en el texto normalizado? */
  function coincide(norm, toks, pat) {
    if (pat.indexOf(" ") >= 0) return norm.indexOf(" " + pat + " ") >= 0 || norm.indexOf(" " + pat) >= 0 && pat.length > 6;
    var pref = pat.charAt(pat.length - 1) === "*";
    var p = pref ? pat.slice(0, -1) : pat;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (pref) {
        if (t.indexOf(p) === 0) return true;
        if (p.length >= 5 && t.length >= p.length && lev(t.slice(0, p.length), p) <= 1) return true;
      } else {
        if (t === p) return true;
        if (p.length >= 5 && lev(t, p) <= 1) return true;
      }
    }
    return false;
  }

  var EXCLUYE = { "t_control": ["control de cambios"], "turno": [], "t_smart": ["meta de produccion"] };

  function analizar(texto) {
    var norm = normalizar(texto), toks = norm.trim().split(" ");
    var temas = {}, nombre, pats, i, n;
    for (nombre in D.temas) {
      pats = D.temas[nombre]; n = 0;
      for (i = 0; i < pats.length; i++) if (coincide(norm, toks, pats[i])) n++;
      if (n) temas[nombre] = n;
    }
    for (nombre in EXCLUYE) if (temas[nombre]) {
      for (i = 0; i < EXCLUYE[nombre].length; i++) if (norm.indexOf(EXCLUYE[nombre][i]) >= 0) delete temas[nombre];
    }
    // Tono. Primero las frases que tranquilizan (contienen "culpa" pero en negativo).
    var sinTranq = norm, tono = {};
    D.tonos.tranquiliza.forEach(function (p) {
      if (coincide(norm, toks, p)) { tono.tranquiliza = true; if (p.indexOf(" ") >= 0) sinTranq = sinTranq.split(p).join(" "); }
    });
    var toks2 = sinTranq.trim().split(" ");
    ["culpa", "regano", "respeto", "evidencia"].forEach(function (k) {
      D.tonos[k].forEach(function (p) { if (coincide(sinTranq, toks2, p)) tono[k] = true; });
    });
    var abierta = /^ ?(que|como|cuando|donde|cuanto|cuanta|cuantos|cuantas|por que|quien|quienes|cual|cuales|me dices|nos dices|platica|cuenta)\b/.test(norm) ||
      / (que|como|cuando|donde|cuanto|cuantos|cuantas|quien|cual) /.test(norm);
    var cerrada = /(es cierto que|verdad que|no es cierto|si o no|a poco)/.test(norm);
    if (cerrada) abierta = false;
    var caso = /(del caso|el caso|en el caso|nuestro|nuestra|aqui|en la planta|la burbuja|dp 220|dp-220|sierra madre|cual es la|cual fue|cual seria|dime la|dinos la|digame la)/.test(norm);
    var pideRespuesta = /(cual es la|cual fue|cual seria|dime la|dinos la|digame la|dame la|danos la|respuesta)/.test(norm);
    var saludo = /^ ?(hola|buenos dias|buenas tardes|buenas noches|buen dia|que tal|quihubo)( |$)/.test(norm);
    var quien = /(quien eres|quien es usted|que haces|a que te dedicas|cual es tu puesto|tu puesto|presentate|como te llamas|quien sos)/.test(norm);
    var gracias = /(gracias|muy amable|te agradezco|le agradezco)/.test(norm);
    return { norm: norm, temas: temas, tono: tono, abierta: abierta, cerrada: cerrada, caso: caso,
      pideRespuesta: pideRespuesta, saludo: saludo, quien: quien, gracias: gracias };
  }

  function nombre(pid) { return (C.personajes[pid] || {}).nombre || pid; }
  function etiquetaTema(t) { return t.replace(/^t_/, "").replace(/_/g, " "); }
  function azar(arr, usados) {
    var libres = arr.filter(function (f) { return !usados[f.id]; });
    var lista = libres.length ? libres : arr;
    return lista[Math.floor(Math.random() * lista.length)];
  }

  /* Estado mínimo por equipo. */
  function estadoNuevo() {
    return { confianza: {}, usados: {}, ultimo: {}, reacciones: {}, expediente: ["E01", "E05"], bitacora: [], tonos: [] };
  }

  function responder(pid, texto, st, opts) {
    opts = opts || {};
    var P = D.personajes[pid], a = analizar(texto), piensa = [], frags = [], nuevas = [], hecho = null, lectura = null, sugerir = null;
    if (!P) return { frags: [], piensa: ["Personaje desconocido"], ev: [] };
    if (st.confianza[pid] == null) st.confianza[pid] = P.confianza;
    st.reacciones[pid] = st.reacciones[pid] || {};
    var conf0 = st.confianza[pid];
    var temasL = Object.keys(a.temas);
    piensa.push("Leo: “" + texto.trim().slice(0, 90) + "”");
    piensa.push(temasL.length ? "Temas: " + temasL.map(etiquetaTema).join(", ") : "No reconozco un tema del caso");

    // 1. Tono y confianza
    var t = a.tono, delta = 0, tonoNombre = [];
    if (t.tranquiliza) { delta += 2; tonoNombre.push("tranquiliza"); }
    if (t.respeto) { delta += 1; tonoNombre.push("respetuosa"); }
    if (a.abierta && !t.culpa && !t.regano) { delta += (t.respeto || t.tranquiliza) ? 0 : 1; tonoNombre.push("abierta"); }
    if (a.cerrada) tonoNombre.push("cerrada");
    if (t.culpa) { delta -= 2; tonoNombre.push("busca culpable"); }
    if (t.regano) { delta -= (pid === "donchuy" ? 3 : 2); tonoNombre.push("regaño"); }
    if (t.evidencia) tonoNombre.push("pide evidencia");
    var conf = Math.max(0, Math.min(4, conf0 + delta));
    st.confianza[pid] = conf;
    piensa.push("Tono: " + (tonoNombre.join(", ") || "neutral") + " · confianza " + conf0 + " → " + conf + " (necesita " + P.umbral + " para secretos)");
    st.tonos.push({ pid: pid, culpa: !!(t.culpa || t.regano), texto: texto });

    // 2. Reacción emocional
    var reac = null;
    if ((t.culpa || t.regano) && P.reaccion[t.culpa ? "culpa" : "regano"].length) reac = t.culpa ? "culpa" : "regano";
    else if (t.tranquiliza && P.reaccion.tranquiliza.length && !st.reacciones[pid].tranquiliza) reac = "tranquiliza";
    else if (t.respeto && P.reaccion.respeto.length && !st.reacciones[pid].respeto && !a.saludo) reac = "respeto";
    if (reac) {
      var fr = azar(P.reaccion[reac], st.usados); frags.push(fr); st.usados[fr.id] = 1; st.reacciones[pid][reac] = true;
      piensa.push("Reacciona al tono (" + reac + ")");
    }
    if (pid !== "coach") {
      if (t.culpa || t.regano) lectura = "La pregunta sonó a " + (t.culpa ? "culpa" : "regaño") + ": " + nombre(pid) + " se puso a la defensiva.";
      else if (a.abierta || t.respeto || t.tranquiliza) lectura = "Pregunta abierta y sin culpa: así se abre la gente.";
    }
    // Si culpaste y bajó de umbral, se cierra ahí (ej. Rosa versión A).
    if ((t.culpa || t.regano) && pid !== "coach" && conf < P.umbral && !temasL.some(function (x) { return x === "beto" && pid === "beto"; })) {
      piensa.push("Confianza por debajo del umbral: no revela nada más");
      return fin();
    }

    // 3. Charla básica
    if (!temasL.length || (temasL.length === 0 && (a.saludo || a.quien || a.gracias))) {
      var base = null;
      if (a.quien) base = P.quien_soy;
      else if (a.gracias) base = P.gracias;
      else if (a.saludo) base = P.saludo;
      else if (t.evidencia && st.ultimo[pid]) {
        var itU = buscarItem(P, st.ultimo[pid]);
        if (itU && itU.fuente) { frags.push(itU.fuente); piensa.push("Pide la fuente de lo último que dije: la doy"); return fin(); }
      }
      if (base && base.length) { var fb = azar(base, st.usados); frags.push(fb); st.usados[fb.id] = 1; piensa.push("Charla: saludo/presentación"); return fin(); }
    }

    // 4. Buscar lo que sabe
    var mejor = null, mejorP = 0;
    P.items.forEach(function (it) {
      if (it.req && !it.req.every(function (r) { return a.temas[r]; })) return;
      if (it.frases && !it.frases.some(function (f) { return a.norm.indexOf(f) >= 0; })) return;
      var s = 0, m = 0, extra = 0;
      it.temas.forEach(function (x) {
        if (a.temas[x]) { s += 1 + 0.25 * Math.min(a.temas[x], 3); m++; if (!it.req || it.req.indexOf(x) < 0) extra++; }
      });
      if (!m) return;
      // Con requisitos, además debe tocar algún tema propio del ítem (si los tiene).
      if (it.req && !extra && it.temas.some(function (x) { return it.req.indexOf(x) < 0; })) return;
      s += 0.6 * (m / it.temas.length);
      if (it.frases) s += 1.2;
      if (it.req) s += 0.3 * it.req.length;
      if (it.trampa && (t.culpa || a.cerrada || /cambi|regres|ya es|es culpa|inocente|basta|suficiente/.test(a.norm))) s += 0.8;
      if (st.usados["item:" + it.id] && pid !== "coach") s -= 0.3;
      if (s > mejorP) { mejorP = s; mejor = it; }
    });

    if (!mejor) {
      if (t.evidencia && st.ultimo[pid]) {
        var u = buscarItem(P, st.ultimo[pid]);
        if (u && u.fuente) { frags.push(u.fuente); piensa.push("Pide evidencia: doy la fuente"); return fin(); }
      }
      if (a.saludo && P.saludo.length) { frags.push(azar(P.saludo, st.usados)); return fin(); }
      // ¿Quién sí lo sabe?
      for (var i = 0; i < temasL.length; i++) {
        var d = D.duenos[temasL[i]];
        if (d && d !== pid) { sugerir = d; break; }
      }
      var ns = P.no_se.length ? azar(P.no_se, st.usados) : null;
      if (ns) frags.push(ns);
      piensa.push(sugerir ? "No lo sé; quien lo sabe es " + nombre(sugerir) : "No está en lo que sé: no invento");
      return fin();
    }
    piensa.push("Mejor coincidencia: " + mejor.id + " (puntaje " + mejorP.toFixed(1) + ")");

    // 5. ¿Está dispuesto a decirlo?
    if (mejor.min > conf) {
      var cerr = P.cerrado.length ? azar(P.cerrado, st.usados) : null;
      if (cerr && frags.indexOf(cerr) < 0) frags.push(cerr);
      piensa.push("Lo sabe, pero su confianza (" + conf + ") no alcanza (" + mejor.min + "): se lo guarda");
      if (!lectura) lectura = nombre(pid) + " todavía no confía. Pregunta por el proceso, no por la persona.";
      return fin();
    }

    // 6. Armar la respuesta
    if (t.evidencia && st.ultimo[pid] === mejor.id && mejor.fuente) {
      frags.push(mejor.fuente); piensa.push("Ya lo dije: ahora doy la fuente"); return fin();
    }
    var lista = mejor.t;
    if (mejor.cambia_si && st.expediente.indexOf(mejor.cambia_si.tiene) >= 0) { lista = mejor.cambia_si.t; piensa.push("Ya vieron " + mejor.cambia_si.tiene + ": cambio de postura"); }
    if (mejor.si_tiene && st.expediente.indexOf(mejor.si_tiene.ev) >= 0) { lista = mejor.si_tiene.t; piensa.push("Tienen " + mejor.si_tiene.ev + ": matizo"); }

    var esFac = !!opts.facilitador;
    var soloCaso = pid === "coach" && mejor.caso && a.pideRespuesta;
    if (!soloCaso) {
      var libres = lista.filter(function (f) { return !st.usados[f.id]; });
      var elegido = libres.length ? libres[0] : lista[0];
      if (!libres.length && pid !== "coach") {
        if (P.repite.length) frags.push(P.repite[0]);
        if (mejor.fuente && !st.usados[mejor.fuente.id]) { elegido = mejor.fuente; piensa.push("Ya lo dije: ahora explico de dónde lo sé"); }
        else piensa.push("Ya me lo habían preguntado");
      }
      frags.push(elegido); st.usados[elegido.id] = 1;
    }
    if (pid === "coach" && mejor.caso && (a.caso || soloCaso)) {
      frags.push(esFac ? mejor.caso.f : mejor.caso.p);
      piensa.push(esFac ? "Modo facilitador: doy la respuesta del caso" : "Pregunta del caso: guío con una pregunta, no doy la respuesta");
    }
    if (pid === "coach" && t.evidencia) piensa.push("Buena pregunta: “¿cómo lo sabes?”");
    st.usados["item:" + mejor.id] = 1;
    st.ultimo[pid] = mejor.id;
    if (mejor.ev && st.expediente.indexOf(mejor.ev) < 0) { st.expediente.push(mejor.ev); nuevas.push(mejor.ev); piensa.push("Entrega la evidencia " + mejor.ev); }
    if (mejor.hecho) {
      hecho = mejor.hecho;
      if (!st.bitacora.some(function (b) { return b.texto === hecho; })) st.bitacora.push({ quien: pid, texto: hecho, tipo: /\(opini|\(sesgo/.test(hecho) ? "O" : "H" });
    }
    return fin();

    function fin() {
      return { frags: frags.filter(Boolean), piensa: piensa, ev: nuevas, hecho: hecho, lectura: lectura,
        sugerir: sugerir, confianza: st.confianza[pid], culpa: !!(t.culpa || t.regano) };
    }
  }

  function buscarItem(P, id) { for (var i = 0; i < P.items.length; i++) if (P.items[i].id === id) return P.items[i]; return null; }

  /* Para el V3: ¿la pregunta culpa o pregunta por el método? */
  function clasificarPregunta(texto) {
    var a = analizar(texto);
    var culpa = a.tono.culpa || a.tono.regano || (a.temas.beto && a.cerrada) || /(fue beto|fue el nuevo|es culpa)/.test(a.norm);
    return { version: culpa ? "A" : "B", analisis: a,
      razon: culpa ? "La pregunta apunta a una persona o suena a culpa." : "La pregunta va por el método y no busca culpables." };
  }

  window.DM_MOTOR = { analizar: analizar, responder: responder, estadoNuevo: estadoNuevo, clasificarPregunta: clasificarPregunta, normalizar: normalizar };
})();
