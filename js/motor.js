/* Motor local de respuestas. Sin internet y sin IA externa.
   1) Lee la pregunta: temas, tono y TIPO de pregunta (cuánto, cuándo, quién, por qué, cómo, dónde, sí/no).
   2) Ajusta la confianza del personaje.
   3) Busca lo que sabe combinando temas + parecido con frases de ejemplo.
   4) Si no está seguro, pide aclaración; si preguntaste dos cosas, contesta las dos.
   5) Responde a lo que se preguntó (no solo al tema) y anota lo que no supo contestar. */
(function () {
  var D = window.DM_DIALOGOS, C = window.DM_CASO, X = window.DM_EXTRA || {};

  /* ---------- Texto ---------- */
  function normalizar(s) {
    return (" " + String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[¿¡?!.,;:"“”'()\[\]{}…]/g, " ").replace(/\s+/g, " ").trim() + " ");
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 9;
    var m = [], i, j;
    for (i = 0; i <= a.length; i++) m[i] = [i];
    for (j = 0; j <= b.length; j++) m[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }
  function coincide(norm, toks, pat) {
    if (pat.indexOf(" ") >= 0) return norm.indexOf(" " + pat + " ") >= 0 || (norm.indexOf(" " + pat) >= 0 && pat.length > 6);
    var pref = pat.charAt(pat.length - 1) === "*", p = pref ? pat.slice(0, -1) : pat;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (pref) { if (t.indexOf(p) === 0) return true; if (p.length >= 5 && t.length >= p.length && lev(t.slice(0, p.length), p) <= 1) return true; }
      else { if (t === p) return true; if (p.length >= 5 && lev(t, p) <= 1) return true; }
    }
    return false;
  }

  /* ---------- Parecido entre frases (palabras + trigramas, ponderado por rareza) ---------- */
  var VACIAS = " el la los las un una unos unas de del al a en y o que se es son lo le les me te nos su sus tu tus mi mis por para con sin como mas muy ya hay esta este esto eso esa ese pues bueno oye entonces usted ustedes tienes tiene ";
  function rasgos(txt) {
    var n = normalizar(txt), f = {}, w = n.trim().split(" ");
    w.forEach(function (p) {
      if (!p || VACIAS.indexOf(" " + p + " ") >= 0) return;
      var raiz = p.length > 5 ? p.slice(0, 5) : p;
      f["w:" + raiz] = (f["w:" + raiz] || 0) + 1;
      var q = " " + p + " ";
      for (var i = 0; i < q.length - 2; i++) { var g = "g:" + q.substr(i, 3); f[g] = (f[g] || 0) + 0.35; }
    });
    return f;
  }
  var IDF = {}, NDOC = 0;
  function vector(f) {
    var v = {}, norm = 0, k;
    for (k in f) { var w = f[k] * (IDF[k] || Math.log(1 + NDOC)); v[k] = w; norm += w * w; }
    v.__n = Math.sqrt(norm) || 1; return v;
  }
  function coseno(a, b) {
    var s = 0, k; for (k in a) if (k !== "__n" && b[k]) s += a[k] * b[k];
    return s / (a.__n * b.__n);
  }

  /* ---------- Fusión del conocimiento ampliado ---------- */
  function frag(pid, base, t, k) { return typeof t === "string" ? { id: pid + "_" + base + "_" + k, t: t } : t; }
  function fragsDe(pid, base, lista) { return (lista || []).map(function (t, i) { return frag(pid, base, t, i); }); }
  (function fusionar() {
    Object.keys(X).forEach(function (pid) {
      var P = D.personajes[pid]; if (!P) return;
      var E = X[pid];
      Object.keys(E.mejora || {}).forEach(function (id) {
        var it = P.items.filter(function (i) { return i.id === id; })[0]; if (!it) return;
        var m = E.mejora[id];
        if (m.etq) it.etq = m.etq;
        if (m.ej) it.ej = (it.ej || []).concat(m.ej);
        if (m.r) { it.r = it.r || {}; Object.keys(m.r).forEach(function (tp) { it.r[tp] = fragsDe(pid, id + "_" + tp, m.r[tp]); }); }
      });
      (E.nuevos || []).forEach(function (n) {
        var it = { id: n.id, temas: (n.temas || []).filter(function (x) { return D.temas[x]; }), min: n.min || 0, etq: n.etq, ej: n.ej, hecho: n.hecho, ev: n.ev, req: n.req, frases: n.frases };
        it.t = fragsDe(pid, n.id, n.t);
        if (n.r) { it.r = {}; Object.keys(n.r).forEach(function (tp) { it.r[tp] = fragsDe(pid, n.id + "_" + tp, n.r[tp]); }); }
        if (n.fuente) it.fuente = frag(pid, n.id, n.fuente, "f");
        P.items.push(it);
      });
    });
    // Opinión general de cada personaje
    var OP = window.DM_OPINION || {};
    Object.keys(OP).forEach(function (pid) {
      var P = D.personajes[pid], o = OP[pid]; if (!P) return;
      var it = { id: pid + "_opinion", temas: [], min: o.min, etq: "su opinión del problema", t: [frag(pid, "op", o.t, 0)],
        ej: ["que opinas del problema", "que crees que pasa", "por que crees que salen las burbujas", "por que salen las burbujas", "que esta pasando", "que sabes del problema", "cual crees que es la causa", "que piensas que lo provoca", "por que sale mal", "a que crees que se deba"] };
      if (o.si) it.cambia_si = { tiene: o.si, t: [frag(pid, "op2", o.t2, 0)] };
      P.items.push(it);
    });
    // Índice de parecido: frases de ejemplo + el propio texto de cada hecho
    var docs = [];
    Object.keys(D.personajes).forEach(function (pid) {
      D.personajes[pid].items.forEach(function (it) {
        it._ejF = (it.ej || []).map(rasgos);
        it._docF = rasgos([it.etq || "", it.hecho || "", (it.t || []).map(function (f) { return f.t; }).join(" ")].join(" "));
        docs = docs.concat(it._ejF, [it._docF]);
      });
    });
    NDOC = docs.length; var df = {};
    docs.forEach(function (f) { for (var k in f) df[k] = (df[k] || 0) + 1; });
    for (var k in df) IDF[k] = Math.log((NDOC + 1) / (df[k] + 0.5));
    Object.keys(D.personajes).forEach(function (pid) {
      D.personajes[pid].items.forEach(function (it) { it._ej = it._ejF.map(vector); it._doc = vector(it._docF); });
    });
  })();

  /* ---------- Análisis de la pregunta ---------- */
  var EXCLUYE = { "t_control": ["control de cambios"], "t_smart": ["meta de produccion"], "turno": ["buenas tardes", "buenas noches"] };
  /* Si no hay respuesta para el tipo exacto, prueba el siguiente de la cadena. */
  var CADENA = { desde: ["desde", "cuanto", "cuando"], cuanto: ["cuanto"], cuando: ["cuando", "desde"], quien: ["quien"], porque: ["porque"], como: ["como"], donde: ["donde"], que: ["que"], sino: ["sino"], fuente: ["fuente"] };
  var SALUDOS = /\b(hola|buenos dias|buenas tardes|buenas noches|buen dia|que tal|quihubo|saludos|ingeniera?|ing|don|senor|sr|rosa|marcos|lupita|chuy|paty|beto|ana|salazar|villarreal|coach|como estas|como esta)\b/g;
  function tipoPregunta(norm, tono) {
    if (tono && tono.evidencia) return "fuente";
    if (/ (desde cuando|hace cuanto|cuanto tiempo lleva|cuanto tiempo tiene|cuanto llevan?) /.test(norm)) return "desde";
    if (/ (por que|porque|para que|a que se debe|cual es la razon|motivo) /.test(norm)) return "porque";
    if (/ (cuanto|cuanta|cuantos|cuantas|que tanto|que tan|cuanto tiempo|que porcentaje) /.test(norm)) return "cuanto";
    if (/ (cuando|desde cuando|a que hora|que dia|hace cuanto) /.test(norm)) return "cuando";
    if (/ (quien|quienes|a quien|de quien|con quien) /.test(norm)) return "quien";
    if (/ (donde|en que parte|en que zona|en que estacion|en que lugar) /.test(norm)) return "donde";
    if (/ (como|de que forma|de que manera) /.test(norm)) return "como";
    if (/ (que|cual|cuales) /.test(norm)) return "que";
    return "sino";
  }
  function analizar(texto) {
    var norm = normalizar(texto), toks = norm.trim().split(" ");
    var temas = {}, nombre, i, n;
    for (nombre in D.temas) {
      n = 0; D.temas[nombre].forEach(function (p) { if (coincide(norm, toks, p)) n++; });
      if (n) temas[nombre] = n;
    }
    for (nombre in EXCLUYE) if (temas[nombre]) for (i = 0; i < EXCLUYE[nombre].length; i++) if (norm.indexOf(EXCLUYE[nombre][i]) >= 0) delete temas[nombre];
    var sinTranq = norm, tono = {};
    D.tonos.tranquiliza.forEach(function (p) { if (coincide(norm, toks, p)) { tono.tranquiliza = true; if (p.indexOf(" ") >= 0) sinTranq = sinTranq.split(p).join(" "); } });
    var toks2 = sinTranq.trim().split(" ");
    ["culpa", "regano", "respeto", "evidencia"].forEach(function (k) { D.tonos[k].forEach(function (p) { if (coincide(sinTranq, toks2, p)) tono[k] = true; }); });
    var abierta = / (que|como|cuando|donde|cuanto|cuanta|cuantos|cuantas|quien|quienes|cual|cuales|por que) /.test(norm) || /^ ?(me dices|nos dices|platica|cuenta)/.test(norm);
    var cerrada = /(es cierto que|verdad que|no es cierto|si o no|a poco)/.test(norm);
    if (cerrada) abierta = false;
    // ¿Solo cortesía? (saludo, nombre, "no buscamos culpables"…) sin una pregunta de contenido
    var resto = norm.replace(SALUDOS, " ");
    D.tonos.tranquiliza.concat(D.tonos.respeto).forEach(function (p) { if (p.indexOf(" ") >= 0) resto = resto.split(p).join(" "); });
    var contenido = resto.trim().split(" ").filter(function (w) { return w.length > 2 && VACIAS.indexOf(" " + w + " ") < 0; }).length;
    return {
      norm: norm, temas: temas, tono: tono, abierta: abierta, soloCortesia: contenido < 2, cerrada: cerrada, tipo: tipoPregunta(norm, tono), f: vector(rasgos(texto)),
      caso: /(del caso|el caso|en el caso|nuestro|nuestra|aqui|en la planta|la burbuja|dp 220|dp-220|sierra madre|cual es la|cual fue|cual seria|dime la|dinos la|digame la)/.test(norm),
      pideRespuesta: /(cual es la|cual fue|cual seria|dime la|dinos la|digame la|dame la|danos la|respuesta)/.test(norm),
      saludo: /^ ?(hola|buenos dias|buenas tardes|buenas noches|buen dia|que tal|quihubo)( |$)/.test(norm),
      quien: /(quien eres|quien es usted|que haces|a que te dedicas|cual es tu puesto|tu puesto|presentate|como te llamas|a que se dedica)/.test(norm),
      gracias: /(gracias|muy amable|te agradezco|le agradezco)/.test(norm)
    };
  }

  /* Divide "¿cuánto espera el carrito y hay reloj?" en dos preguntas. */
  function partes(texto) {
    var segs = String(texto).split(/[?¿]+|,?\s+y\s+(?=(?:que|qué|como|cómo|cuando|cuándo|desde cuando|desde cuándo|cuanto|cuánto|cuanta|cuánta|quien|quién|donde|dónde|por que|por qué|porque|en que|en qué|de que|de qué|a que|a qué|hay|tienen?|es|esta|está|sabes|saben)(?=[\s?¿,.]|$))|\s+tambien\s+|\s+también\s+|\s+ademas\s+|\s+además\s+/i)
      .map(function (s) { return s.trim(); }).filter(function (s) { return s.split(/\s+/).length >= 2 || /^(por ?qu[eé]|cu[aá]ndo|d[oó]nde|qui[eé]n|c[oó]mo|cu[aá]nto)$/i.test(s); });
    return segs.length > 1 ? segs.slice(0, 3) : [String(texto)];
  }

  function nombre(pid) { return (C.personajes[pid] || {}).nombre || pid; }
  function etiquetaTema(t) { return t.replace(/^t_/, "").replace(/_/g, " "); }
  function azar(arr, usados) {
    var libres = arr.filter(function (f) { return !usados[f.id]; });
    var lista = libres.length ? libres : arr;
    return lista[Math.floor(Math.random() * lista.length)];
  }
  var TIPO_TXT = { desde: "desde cuándo", cuanto: "cuánto", cuando: "cuándo", quien: "quién", porque: "por qué", como: "cómo", donde: "dónde", que: "qué", sino: "sí o no", fuente: "cómo lo sabe" };

  function estadoNuevo() {
    return { confianza: {}, usados: {}, ultimo: {}, reacciones: {}, expediente: ["E01", "E05"], bitacora: [], tonos: [], sinRespuesta: [] };
  }

  /* ---------- Ranking de lo que sabe ---------- */
  function rankear(P, a, st, pid) {
    var t = a.tono, lista = [];
    P.items.forEach(function (it) {
      var sim = 0;
      (it._ej || []).forEach(function (v) { sim = Math.max(sim, coseno(a.f, v)); });
      sim = Math.max(sim, 0.75 * coseno(a.f, it._doc));
      var okReq = !it.req || it.req.every(function (r) { return a.temas[r]; });
      var okFr = !it.frases || it.frases.some(function (f) { return a.norm.indexOf(f) >= 0; });
      var s = 0, m = 0, extra = 0;
      it.temas.forEach(function (x) { if (a.temas[x]) { s += 1 + 0.25 * Math.min(a.temas[x], 3); m++; if (!it.req || it.req.indexOf(x) < 0) extra++; } });
      if (it.req && !extra && it.temas.some(function (x) { return it.req.indexOf(x) < 0; })) okReq = false;
      if (m) { s += 0.6 * (m / it.temas.length); if (it.frases && okFr) s += 1.2; if (it.req && okReq) s += 0.3 * it.req.length; }
      // Requisitos: se pueden saltar solo si la frase se parece mucho a un ejemplo.
      if ((!okReq || !okFr) && sim < 0.5) return;
      if (!m && sim < 0.3) return;
      if (it.trampa && (t.culpa || a.cerrada || /cambi|regres|ya es|es culpa|inocente|basta|suficiente/.test(a.norm))) s += 0.8;
      if (it.r && (CADENA[a.tipo] || [a.tipo]).some(function (x) { return it.r[x]; })) s += 0.35;
      // "¿Qué crees / por qué sale…?" pide opinión, no un dato suelto.
      if (/_opinion$/.test(it.id) && /(crees|opinas|piensas|la causa|provoca|se deba|por que sale|por que salen|por que hay|que pasa|que esta pasando|que sabes del)/.test(a.norm)) s += 1.8;
      if (st.usados["item:" + it.id] && pid !== "coach") s -= 0.25;
      lista.push({ it: it, s: s + 3.2 * sim, ts: s, sim: sim });
    });
    return lista.sort(function (x, y) { return y.s - x.s; });
  }

  /* Texto según el tipo de pregunta. */
  function contestar(P, pid, it, a, st, piensa) {
    var lista = it.t;
    if (it.cambia_si && st.expediente.indexOf(it.cambia_si.tiene) >= 0) { lista = it.cambia_si.t; piensa.push("Ya tienen " + it.cambia_si.tiene + ": cambio de postura"); }
    else if (it.si_tiene && st.expediente.indexOf(it.si_tiene.ev) >= 0) { lista = it.si_tiene.t; piensa.push("Tienen " + it.si_tiene.ev + ": matizo"); }
    else if (a.tipo === "fuente" && it.fuente) { piensa.push("Preguntan cómo lo sé: doy la fuente"); return [it.fuente]; }
    else if (it.r) {
      var tp = (CADENA[a.tipo] || [a.tipo]).filter(function (x) { return it.r[x]; })[0];
      if (tp) { lista = it.r[tp]; piensa.push("Respondo al “" + TIPO_TXT[a.tipo] + "” de la pregunta"); }
    }
    var libres = lista.filter(function (f) { return !st.usados[f.id]; }), out = [];
    var el = libres.length ? libres[0] : lista[0];
    if (!libres.length && pid !== "coach") {
      if (it.fuente && !st.usados[it.fuente.id] && lista === it.t) { el = it.fuente; piensa.push("Ya lo dije: ahora explico de dónde lo sé"); }
      else if (P.repite.length) out.push(P.repite[0]);
    }
    out.push(el); st.usados[el.id] = 1;
    return out;
  }

  function responder(pid, texto, st, opts) {
    opts = opts || {};
    st.sinRespuesta = st.sinRespuesta || [];
    var P = D.personajes[pid], a = analizar(texto), piensa = [], frags = [], nuevas = [], hecho = null, lectura = null, sugerir = null;
    if (!P) return { frags: [], piensa: ["Personaje desconocido"], ev: [] };
    if (st.confianza[pid] == null) st.confianza[pid] = P.confianza;
    st.reacciones[pid] = st.reacciones[pid] || {};
    var conf0 = st.confianza[pid], temasL = Object.keys(a.temas);
    piensa.push("Leo: “" + texto.trim().slice(0, 90) + "”");
    piensa.push((temasL.length ? "Temas: " + temasL.map(etiquetaTema).join(", ") : "Sin tema claro: busco por parecido") + " · pregunta de tipo “" + TIPO_TXT[a.tipo] + "”");

    // 1. Tono y confianza
    var t = a.tono, delta = 0, tonoNombre = [];
    if (t.tranquiliza) { delta += 2; tonoNombre.push("tranquiliza"); }
    if (t.respeto) { delta += 1; tonoNombre.push("respetuosa"); }
    if (a.abierta && !t.culpa && !t.regano) { delta += (t.respeto || t.tranquiliza) ? 0 : 1; tonoNombre.push("abierta"); }
    if (a.cerrada) tonoNombre.push("cerrada");
    if (t.culpa) { delta -= 2; tonoNombre.push("busca culpable"); }
    if (t.regano) { delta -= (pid === "donchuy" ? 3 : 2); tonoNombre.push("regaño"); }
    var conf = Math.max(0, Math.min(4, conf0 + delta));
    st.confianza[pid] = conf;
    piensa.push("Tono: " + (tonoNombre.join(", ") || "neutral") + " · confianza " + conf0 + " → " + conf + " (necesita " + P.umbral + " para secretos)");
    st.tonos.push({ pid: pid, culpa: !!(t.culpa || t.regano), texto: texto });

    // 2. Reacción al tono
    var reac = null;
    if ((t.culpa || t.regano) && P.reaccion[t.culpa ? "culpa" : "regano"].length) reac = t.culpa ? "culpa" : "regano";
    else if (t.tranquiliza && P.reaccion.tranquiliza.length && !st.reacciones[pid].tranquiliza) reac = "tranquiliza";
    else if (t.respeto && P.reaccion.respeto.length && !st.reacciones[pid].respeto && !a.saludo && !a.gracias) reac = "respeto";
    if (reac) { var fr = azar(P.reaccion[reac], st.usados); frags.push(fr); st.usados[fr.id] = 1; st.reacciones[pid][reac] = true; piensa.push("Reacciona al tono (" + reac + ")"); }
    if (pid !== "coach") {
      if (t.culpa || t.regano) lectura = "La pregunta sonó a " + (t.culpa ? "culpa" : "regaño") + ": " + nombre(pid) + " se puso a la defensiva.";
      else if (a.abierta || t.respeto || t.tranquiliza) lectura = "Pregunta abierta y sin culpa: así se abre la gente.";
    }
    if ((t.culpa || t.regano) && pid !== "coach" && conf < P.umbral && pid !== "beto") { piensa.push("Confianza por debajo del umbral: no revela nada más"); return fin(); }

    // 3. "¿Cómo lo sabes?" sobre lo último que dijo
    if (t.evidencia && st.ultimo[pid] && temasL.length === 0) {
      var u = buscarItem(P, st.ultimo[pid]);
      if (u && u.fuente) { frags.push(u.fuente); piensa.push("Pide la fuente de lo último que dije: la doy"); return fin(); }
    }

    // 3b. Solo cortesía: saluda o agradece y espera la pregunta
    var rk0 = rankear(P, a, st, pid);
    var seguimiento = st.ultimo[pid] && a.tipo !== "sino" && a.norm.trim().split(" ").length <= 4;
    if (a.soloCortesia && !temasL.length && !seguimiento && (!rk0.length || rk0[0].sim < 0.4)) {
      var base0 = a.quien ? P.quien_soy : (a.gracias ? P.gracias : (frags.length ? [] : P.saludo));
      if (base0 && base0.length) { var f0 = azar(base0, st.usados); frags.push(f0); st.usados[f0.id] = 1; }
      piensa.push("Es saludo o cortesía, sin pregunta: respondo y espero la pregunta");
      return fin();
    }

    // 4. Una o varias preguntas
    var segs = partes(texto), elegidos = [];
    if (segs.length > 1) piensa.push("Detecto " + segs.length + " preguntas en una: contesto cada una");
    var unica = segs.length === 1;
    segs.forEach(function (sg, idx) {
      var as = unica ? a : analizar(sg);
      if (!unica) { as.tono = a.tono; }
      var rk = rankear(P, as, st, pid);
      // Seguimiento ("¿y por qué?", "¿desde cuándo?"): sin tema propio, se refiere a lo anterior.
      var previo = idx > 0 && elegidos.length && elegidos[elegidos.length - 1].it ? elegidos[elegidos.length - 1].it : buscarItem(P, st.ultimo[pid]);
      var corta = as.norm.trim().split(" ").length <= 4;
      var propios = Object.keys(as.temas).filter(function (x) { return ["inicio", "cuantas", "cuando_aparece", "operadores"].indexOf(x) < 0; });
      if (previo && corta && !propios.length && as.tipo !== "sino" && (!rk.length || rk[0].s < 2.5 || rk[0].it === previo)) {
        piensa.push("Pregunta de seguimiento: se refiere a “" + (previo.etq || previo.id) + "”");
        if (!elegidos.some(function (e) { return e.it === previo && e.a.tipo === as.tipo; })) elegidos.push({ it: previo, a: as });
        return;
      }
      if (!rk.length) return;
      var b = rk[0], s2 = rk[1];
      piensa.push((unica ? "" : "Pregunta " + (idx + 1) + ": ") + "mejor opción “" + (b.it.etq || b.it.id) + "” (puntaje " + b.s.toFixed(1) + ", parecido " + Math.round(b.sim * 100) + "%)");
      if (b.s < 0.95) return;
      // ¿Duda entre dos cosas distintas?
      if (unica && s2 && b.ts === 0 && s2.s >= b.s * 0.88 && b.s < 2.2 && (b.it.etq || b.it.id) !== (s2.it.etq || s2.it.id)) {
        elegidos.push({ aclarar: [b.it, s2.it] }); return;
      }
      if (!elegidos.some(function (e) { return e.it === b.it && e.a.tipo === as.tipo; })) elegidos.push({ it: b.it, a: as });
    });

    // 5. Charla, si no hubo tema
    if (!elegidos.length && (a.saludo || a.quien || a.gracias)) {
      var base = a.quien ? P.quien_soy : (a.gracias ? P.gracias : P.saludo);
      if (base && base.length) { var fb = azar(base, st.usados); frags.push(fb); st.usados[fb.id] = 1; piensa.push("Charla: saludo o presentación"); return fin(); }
    }

    // 6. No sabe
    if (!elegidos.length) {
      for (var i = 0; i < temasL.length; i++) { var d = D.duenos[temasL[i]]; if (d && d !== pid) { sugerir = d; break; } }
      if (P.no_se.length) frags.push(azar(P.no_se, st.usados));
      st.sinRespuesta.push({ pid: pid, texto: texto, cuando: Date.now() });
      piensa.push(sugerir ? "No lo sé; quien lo sabe es " + nombre(sugerir) : "No está en lo que sé: no invento (queda anotada para el facilitador)");
      return fin();
    }

    // 7. Pedir aclaración
    if (elegidos[0].aclarar) {
      var o = elegidos[0].aclarar;
      frags.push({ id: pid + "_aclara", t: (pid === "coach" ? "¿Te refieres a " : "No te entendí bien. ¿Me preguntas por ") + (o[0].etq || etiquetaTema(o[0].temas[0])) + " o por " + (o[1].etq || etiquetaTema(o[1].temas[0])) + "?" });
      st.sinRespuesta.push({ pid: pid, texto: texto, cuando: Date.now(), duda: true });
      piensa.push("Dos opciones muy parecidas: pido aclaración en vez de adivinar");
      return fin();
    }

    // 8. Contestar cada pregunta
    var esFac = !!opts.facilitador;
    elegidos.forEach(function (e) {
      var it = e.it, as = e.a;
      if (it.min > conf) {
        var cerr = P.cerrado.length ? azar(P.cerrado, st.usados) : null;
        if (cerr && frags.indexOf(cerr) < 0) frags.push(cerr);
        piensa.push("Sabe de “" + (it.etq || it.id) + "”, pero su confianza (" + conf + ") no alcanza (" + it.min + "): se lo guarda");
        if (!lectura || lectura.indexOf("abierta") >= 0) lectura = nombre(pid) + " todavía no confía. Pregunten por el proceso, no por la persona, y díganle que no buscan culpables.";
        return;
      }
      var soloCaso = pid === "coach" && it.caso && as.pideRespuesta;
      if (!soloCaso) contestar(P, pid, it, as, st, piensa).forEach(function (f) { frags.push(f); });
      if (pid === "coach" && it.caso && (as.caso || soloCaso)) {
        frags.push(esFac ? it.caso.f : it.caso.p);
        piensa.push(esFac ? "Modo facilitador: doy la respuesta del caso" : "Pregunta del caso: guío con una pregunta, no doy la respuesta");
      }
      st.usados["item:" + it.id] = 1; st.ultimo[pid] = it.id;
      if (it.ev && st.expediente.indexOf(it.ev) < 0) { st.expediente.push(it.ev); nuevas.push(it.ev); piensa.push("Entrega la evidencia " + it.ev); }
      if (it.hecho) {
        hecho = it.hecho;
        if (!st.bitacora.some(function (b) { return b.texto === it.hecho; })) st.bitacora.push({ quien: pid, texto: it.hecho, tipo: /\(opini|\(sesgo/.test(it.hecho) ? "O" : "H" });
      }
    });
    return fin();

    function fin() {
      return { frags: frags.filter(Boolean), piensa: piensa, ev: nuevas, hecho: hecho, lectura: lectura,
        sugerir: sugerir, confianza: st.confianza[pid], culpa: !!(t.culpa || t.regano) };
    }
  }

  function buscarItem(P, id) { for (var i = 0; i < P.items.length; i++) if (P.items[i].id === id) return P.items[i]; return null; }

  function clasificarPregunta(texto) {
    var a = analizar(texto);
    var culpa = a.tono.culpa || a.tono.regano || (a.temas.beto && a.cerrada) || /(fue beto|fue el nuevo|es culpa)/.test(a.norm);
    return { version: culpa ? "A" : "B", analisis: a,
      razon: culpa ? "La pregunta apunta a una persona o suena a culpa." : "La pregunta va por el método y no busca culpables." };
  }

  window.DM_MOTOR = { analizar: analizar, responder: responder, estadoNuevo: estadoNuevo, clasificarPregunta: clasificarPregunta, normalizar: normalizar };
})();
