/* Tablero de causa raíz (Ishikawa 6M + cadena de porqués) y decisiones con medidores.
   window.DM_CAUSA = { abrir, cerrar, conectar, ruta, validar }
   Estado: app.estado().causa = { tablero, validado, decisiones, final, marcas, medidores }
   Regla del tablero: una causa sin evidencia no cuenta. Se compara contra DM_CASO.biblia.cadena. */
(function () {
  var C = window.DM_CASO;
  var app = null, raiz = null, vista = "tablero", bandejaTab = "causas", sel = null, focoPrevio = null;
  var nuevo = {}, mostrados = null; // valores de los medidores que se ven ahora (para animar desde ahí)
  var RM = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s, r) { return (r || raiz).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || raiz).querySelectorAll(s)); }

  /* ---------- Canon del tablero ---------- */
  var RAMAS = [
    ["mano", "Mano de obra"], ["metodo", "Método"], ["maquina", "Máquina"],
    ["material", "Material"], ["medicion", "Medición"], ["ambiente", "Medio ambiente"]
  ];
  var RAMA_N = {}; RAMAS.forEach(function (r) { RAMA_N[r[0]] = r[1]; });
  var B = (C && C.biblia && C.biblia.cadena) || [];
  // Eslabones de la cadena (índices de biblia.cadena 0–6; el 7, agravantes, va en el Ishikawa)
  var ESL = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return { i: i, n: (B[i] || ["Eslabón " + i])[0], canon: (B[i] || ["", ""])[1] }; });
  var PREG = ["", "¿Dónde nace?", "¿Qué lo provoca directamente?", "¿Por qué?", "¿Por qué?", "¿Por qué?", "¿Por qué? (sistema)"];

  var CARTAS = {
    K1: { t: "Aurora devolvió 3 veces el DP-220 por burbuja (8D abierto).", slot: 0, ramas: [], ok: ["E01", "E05"] },
    K2: { t: "Estación 50: esquina inferior junto a la manija, sobre todo en el 2.º turno.", slot: 1, ramas: [], ok: ["E05", "E08", "E04"] },
    K3: { t: "Se lamina fuera de la ventana de tiempo abierto del adhesivo.", slot: 2, ramas: ["metodo"], ok: ["E13", "E06"] },
    K4: { t: "El carrito espera 7–9 min y nadie lo ve: no hay reloj ni temporizador.", slot: 3, ramas: ["metodo", "maquina"], ok: ["E08", "E13"] },
    K5: { t: "La ODS dice reposo de 5–8 min, sin ventana por temperatura.", slot: 4, ramas: ["metodo"], ok: ["E09", "E06"] },
    K6: { t: "La ODS se copió de la ficha del adhesivo anterior (3–6 min a 23 °C).", slot: 5, ramas: ["metodo", "material"], ok: ["E09", "E06"] },
    K7: { t: "Cambiaron de adhesivo por precio sin dueño de control de cambios que actualizara la ODS.", slot: 6, ramas: ["metodo", "material"], ok: ["E09"] },
    K8: { t: "2.º turno caliente (28.9 °C): la ventana se acorta a 2–4 min.", agr: true, ramas: ["ambiente"], ok: ["E07", "E06", "E08"] },
    K9: { t: "Extractor del área de adhesivo parado: OT 4471 pendiente 6 semanas.", agr: true, ramas: ["maquina", "ambiente"], ok: ["E10", "E07"] },
    K10: { t: "Inspección sin muestra límite: los inspectores no coinciden (κ = 0.342).", agr: true, ramas: ["medicion"], ok: ["E11", "E12"] },
    T1: { t: "Beto es nuevo y lamina mal.", trampa: "persona", ramas: ["mano"] },
    T2: { t: "El lote nuevo de vinil (4512) viene malo.", trampa: "vinil", ramas: ["material"] },
    T3: { t: "Los operadores no se fijan en el tiempo.", trampa: "persona", ramas: ["mano"] },
    T4: { t: "Es normal en esta línea: siempre ha pasado.", trampa: "opinion", ramas: [] },
    T5: { t: "Falta inspeccionar al 100%.", trampa: "contencion", ramas: ["medicion"] },
    T6: { t: "El rodillo de laminado está desgastado.", trampa: "falsa", ramas: ["maquina"] },
    T7: { t: "El manómetro de la pistola marca mal.", trampa: "falsa", ramas: ["medicion", "maquina"] }
  };
  // Orden revuelto (fijo) para que la bandeja no delate la cadena
  var ORDEN = ["K3", "T1", "K8", "K5", "T2", "K1", "K9", "T6", "K7", "T3", "K2", "K10", "T4", "K4", "T7", "K6", "T5"];
  var CORRECTA = {}; Object.keys(CARTAS).forEach(function (k) { if (CARTAS[k].slot != null) CORRECTA[CARTAS[k].slot] = k; });
  var FALSAS = ["G08", "G09", "G10", "G11"];
  var G_DEF = { G01: ["K3", "K4"], G02: ["K8"], G03: ["K5", "K6"], G04: ["K9"], G05: ["K6", "K7"], G06: ["K10"], G07: ["K2"] };
  var G_PISTA = { G08: "lote nuevo de vinil", G09: "culpar a Beto", G10: "el rodillo", G11: "el manómetro" };

  /* ---------- Hallazgos del Gemba (opcional: window.DM_HALLAZGOS) ---------- */
  function hallazgos() {
    var H = window.DM_HALLAZGOS, out = {};
    if (!H) return out;
    var lista = Array.isArray(H) ? H : (H.lista || H.hallazgos || H.items || null);
    if (!lista) lista = Object.keys(H).filter(function (k) { return /^G\d+$/.test(k); }).map(function (k) { var o = {}; for (var p in H[k]) o[p] = H[k][p]; o.id = o.id || k; return o; });
    (lista || []).forEach(function (h) { if (h && h.id) out[h.id] = h; });
    return out;
  }
  function hTitulo(h, id) { return (h && (h.titulo || h.nombre || h.t || h.corto)) || ("Hallazgo " + id); }
  function hTexto(h) { return (h && (h.texto || h.desc || h.detalle || h.dato || "")) || ""; }
  function hApoya(id) {
    if (FALSAS.indexOf(id) >= 0) return [];
    var h = hallazgos()[id];
    if (h && Array.isArray(h.apoya) && h.apoya.length) return h.apoya.filter(function (k) { return CARTAS[k]; });
    var txt = (hTitulo(h, id) + " " + hTexto(h)).toLowerCase(), r = [];
    if (h) {
      if (/carrito|cron[oó]metro|espera|reloj|temporizador/.test(txt)) r.push("K3", "K4");
      if (/°c|temperat|calor|term[oó]metro/.test(txt)) r.push("K8");
      if (/\bods\b|instrucci/.test(txt)) r.push("K5", "K6");
      if (/extractor|ot 4471|solvente/.test(txt)) r.push("K9");
      if (/adhesivo nuevo|cambio de adhesivo|compras|precio|control de cambios|ficha/.test(txt)) r.push("K6", "K7");
      if (/muestra l[ií]mite|kappa|κ|inspector/.test(txt)) r.push("K10");
      if (/manija|esquina/.test(txt)) r.push("K2");
    }
    if (!r.length) r = G_DEF[id] || [];
    return r.filter(function (k, i) { return r.indexOf(k) === i; });
  }
  function gVistos(s) {
    var v = (s.gemba && s.gemba.vistos) || [];
    if (!Array.isArray(v)) v = Object.keys(v).filter(function (k) { return v[k]; });
    v = v.map(function (x) { return typeof x === "string" ? x : (x && x.id); }).filter(function (x) { return /^G\d+$/.test(x || ""); });
    if (!window.DM_HALLAZGOS) return [];
    var H = hallazgos();
    return v.filter(function (x, i) { return v.indexOf(x) === i && (H[x] || /^G(0[1-9]|1[01])$/.test(x)); }).sort();
  }
  function evs(s) { return (s.expediente || []).filter(function (e) { return e !== "E18" && C.evidencias[e]; }).slice().sort(); }
  function tituloSop(id) { return /^G/.test(id) ? hTitulo(hallazgos()[id], id) : ((C.evidencias[id] || {}).titulo || id); }

  /* ---------- Estado ---------- */
  function cz() {
    var s = app.estado();
    s.causa = s.causa || {};
    var z = s.causa;
    z.tablero = z.tablero || {};
    z.decisiones = z.decisiones || { hist: [] };
    z.decisiones.hist = z.decisiones.hist || [];
    z.marcas = z.marcas || {};
    return z;
  }
  function firma(t) { return JSON.stringify(Object.keys(t).sort().map(function (k) { return [k, t[k].loc || "", (t[k].sop || []).slice().sort()]; })); }
  function guardar() { try { app.guardar(); } catch (e) {} }
  function decir(t) { if (!raiz) return; var v = $(".cz-sr"); if (v) { v.textContent = ""; setTimeout(function () { v.textContent = t; }, 30); } }

  /* ---------- Validación del tablero ---------- */
  function validar(tab) {
    tab = tab || {};
    var res = { eslabones: [], trampas: [], sinEvidencia: 0, ish: { ok: 0, total: 0, mal: [] }, agravantes: 0 };
    function sopValido(k, sid) {
      if (/^G/.test(sid)) return hApoya(sid).indexOf(k) >= 0;
      return (CARTAS[k].ok || []).indexOf(sid) >= 0;
    }
    function tramp(id, txt) { if (!res.trampas.some(function (x) { return x.id === id && x.txt === txt; })) res.trampas.push({ id: id, txt: txt }); }
    var enSlot = {};
    Object.keys(tab).forEach(function (k) {
      var c = tab[k], K = CARTAS[k]; if (!K || !c.loc) return;
      var sop = c.sop || [];
      if (!sop.length) res.sinEvidencia++;
      sop.forEach(function (sid) {
        if (FALSAS.indexOf(sid) >= 0) tramp(sid === "G09" ? "persona" : "falsa", "Usaron «" + tituloSop(sid) + "» como prueba: es una pista falsa (" + G_PISTA[sid] + ").");
      });
      if (k === "T2" && sop.indexOf("E14") >= 0) tramp("falsa", "E14 no prueba el lote de vinil: Fisher p = 1.00 significa «sin evidencia de diferencia».");
      if (K.trampa === "persona" && sop.indexOf("E08") >= 0) tramp("persona", "E08 muestra el turno, no a la persona: Rosa lamina igual y el defecto ya existía antes de Beto.");
      if (c.loc.indexOf("slot:") === 0) enSlot[+c.loc.slice(5)] = k;
      if (c.loc.indexOf("rama:") === 0) {
        var r = c.loc.slice(5);
        if (K.slot === 0 || K.slot === 1) res.ish.mal.push(k);
        else { res.ish.total++; if (K.ramas.indexOf(r) >= 0) res.ish.ok++; else res.ish.mal.push(k); }
        if (K.agr && K.ramas.indexOf(r) >= 0 && sop.some(function (x) { return sopValido(k, x); })) res.agravantes++;
      }
    });
    var personaEnCadena = false;
    ESL.forEach(function (e) {
      var k = enSlot[e.i], o = { i: e.i, n: e.n, carta: k || null, estado: "falta", nota: "" };
      if (!k) { o.nota = "Sin tarjeta."; }
      else if (k !== CORRECTA[e.i]) {
        o.estado = "equivocado";
        var K = CARTAS[k];
        if (K.trampa === "persona") { personaEnCadena = true; o.nota = "Culpar a una persona oculta el sistema."; tramp("persona", "Pusieron «" + K.t + "» en la cadena: es culpar a la persona."); }
        else if (K.trampa === "vinil") { o.nota = "El A/B del lote da p = 1.00: coincidencia."; tramp("falsa", "El lote de vinil en la cadena: coincidencia temporal (E14, p = 1.00)."); }
        else if (K.trampa === "opinion") { o.nota = "Es opinión; E08 dice 21.5 burbujas por día."; tramp("opinion", "«Es normal en esta línea» es opinión, no eslabón."); }
        else if (K.trampa === "contencion") { o.nota = "La inspección contiene, no elimina."; tramp("contencion", "La inspección al 100% es contención, no causa."); }
        else if (K.trampa === "falsa") { o.nota = "Pista falsa: no hay dato que la sostenga."; tramp("falsa", "«" + K.t + "» es pista falsa."); }
        else if (K.slot != null) o.nota = "Es un eslabón real, pero va en otro lugar de la cadena.";
        else o.nota = "Es un agravante: va en el Ishikawa, no en la cadena.";
      } else {
        var sop = (tab[k].sop || []), val = sop.filter(function (x) { return sopValido(k, x); });
        if (!sop.length) { o.estado = "sinev"; o.nota = "Una causa sin evidencia no cuenta."; }
        else if (!val.length) { o.estado = "debil"; o.nota = "La evidencia que pusieron no lo demuestra."; }
        else { o.estado = "ok"; o.nota = "Demostrado con " + val.join(", ") + "."; }
      }
      res.eslabones.push(o);
    });
    var es = function (i) { return res.eslabones[i].estado === "ok"; };
    var trampaEnCadena = res.eslabones.some(function (o) { return o.carta && CARTAS[o.carta].trampa; });
    res.directa = es(2);
    res.raiz = es(2) && es(4) && es(6) && !trampaEnCadena;
    res.agrav = res.agravantes >= 2;
    res.nivel = res.raiz ? "raiz" : res.directa ? "directa" : "nada";
    res.persona = personaEnCadena || res.trampas.some(function (x) { return x.id === "persona"; });
    res.personaEnCadena = personaEnCadena;
    res.pistaFalsa = res.trampas.some(function (x) { return x.id === "falsa"; });
    if (res.directa && !res.raiz) {
      var vacios = [3, 4, 5, 6].every(function (i) { return res.eslabones[i].estado === "falta"; });
      tramp("directa", vacios ? "Cerraron en la causa directa: la cadena se detiene en «fuera de ventana». ¿Por qué pasa eso?" : "La cadena no llega a una causa raíz demostrada (ODS y control de cambios).");
    }
    res.demostrados = res.eslabones.filter(function (o) { return o.estado === "ok"; }).length + (res.agrav ? 1 : 0);
    return res;
  }

  /* ---------- Decisiones ---------- */
  var INI = { dinero: 0, dias: 0, conf: 30, riesgo: 80 };
  var DECS = {
    contencion: {
      t: "Contención · primeras 24 h", q: "Aurora espera hoy el plan de contención. ¿Qué hacen?",
      ops: [
        { v: "aislar", t: "Aislar sospechosas (almacén y tránsito), inspección temporal con muestra límite y responder a Aurora con lo que sí saben", fx: { dinero: 3.5, dias: 1, conf: 15, riesgo: -15 }, fb: "Contiene y protege al cliente mientras buscan la causa." },
        { v: "insp100", t: "Solo inspeccionar al 100% lo que sigue saliendo", fx: { dinero: 2, dias: 1, conf: 5, riesgo: -5 }, fb: "Contiene, pero el defecto sigue naciendo." },
        { v: "parar", t: "Parar la línea L2 hasta tener la causa", fx: { dinero: 18, dias: 2, conf: 5, riesgo: -15 }, fb: "Protege, pero cuesta mucho sin datos que lo justifiquen." },
        { v: "culpable", t: "Separar a Beto de la línea y levantarle un acta", fx: { dinero: 0, dias: 1, conf: -15, riesgo: 15 }, fb: "No contiene nada y cierra la boca del 2.º turno.", culpa: true }
      ]
    },
    medicion: {
      t: "Medición · antes de comparar", q: "Para saber si la mejora funciona necesitan medir burbujas. ¿Con qué miden?",
      ops: [
        { v: "msa", t: "Repetir el MSA con muestra límite y criterio escrito (κ ≥ 0.75) antes de medir", fx: { dinero: 0.4, dias: 1, conf: 5, riesgo: -10 }, fb: "Con κ = 0.842 la medición es confiable." },
        { v: "sinmsa", t: "Medir ya con la inspección actual: no hay tiempo", fx: { dinero: 0, dias: 0, conf: 0, riesgo: 20 }, fb: "Con κ = 0.342 la «mejora» puede ser ruido." }
      ]
    },
    correctiva: {
      t: "Acción correctiva", q: "¿Qué cambian para que la burbuja no vuelva a nacer?",
      ops: [
        { v: "ods", t: "Actualizar la ODS-L2-014 con ventana por temperatura, temporizador, extractor reparado y dueño de control de cambios", fx: { dinero: 5.7, dias: 5, conf: 20, riesgo: -25 }, fb: "Piloto 2: 7 de 200 = 3.5 %. Pasa el criterio (< 6 %)." },
        { v: "temporizador", t: "Poner un temporizador fijo a 6 min en todos los turnos", fx: { dinero: 1.2, dias: 5, conf: -5, riesgo: 5 }, fb: "Piloto 1: 18 de 200 = 9 %. NO pasa el criterio (< 6 %)." },
        { v: "vinil", t: "Cambiar de proveedor de vinil", fx: { dinero: 24, dias: 6, conf: -10, riesgo: 20 }, fb: "Cuesta 22 % más y el defecto no cambia (E14, p = 1.00).", vinil: true },
        { v: "capacitar", t: "Recapacitar a Beto y amonestarlo por escrito", fx: { dinero: 0.5, dias: 2, conf: -10, riesgo: 15 }, fb: "La burbuja sigue igual con otro operador: el sistema no cambió.", culpa: true },
        { v: "insp100", t: "Dejar la inspección al 100% como solución permanente", fx: { dinero: 30, dias: 0, conf: -5, riesgo: 15 }, fb: "Contiene, no elimina: el cliente vuelve a llamar en 3 semanas." }
      ]
    },
    piloto: {
      t: "El piloto no cumplió", q: "El piloto 1 dio 9 % y su criterio era < 6 %. ¿Qué hacen?",
      ops: [
        { v: "analyze", t: "Regresar a Analyze a buscar la X que faltó", fx: { dinero: 0, dias: 3, conf: 0, riesgo: -5 }, fb: "Correcto: no se ajusta sobre la marcha." },
        { v: "marcha", t: "Ajustar sobre la marcha: subir tiempo, mover el ventilador y cambiar de turno", fx: { dinero: 1, dias: 2, conf: 5, riesgo: 25 }, fb: "Bajará algo, pero nadie sabrá qué funcionó." },
        { v: "escalar", t: "Escalar igual: ya bajó de 18.8 % a 9 %", fx: { dinero: 2, dias: 1, conf: 10, riesgo: 30 }, fb: "Anunciaron una mejora que no cumplió el criterio." },
        { v: "meta", t: "Ajustar la meta a < 10 %", fx: { dinero: 0, dias: 1, conf: -5, riesgo: 25 }, fb: "Mover la meta después del dato es acomodar el criterio." }
      ]
    },
    control: {
      t: "Control", q: "La primera semana salió en 1.0 mil USD (base 2.20). ¿Cómo cierran?",
      ops: [
        { v: "spc", t: "8 semanas de control con meta 1.10, plan de reacción y dueño", fx: { dinero: 0, dias: 2, conf: 15, riesgo: -15 }, fb: "S5 y S6 rebasan 1.10 y el plan de reacción lo atrapa a tiempo." },
        { v: "semana", t: "Cerrar el 8D con la buena semana: ya está", fx: { dinero: 0, dias: 0, conf: 10, riesgo: 30 }, fb: "La semana 5 sube a 1.5 y nadie lo ve." }
      ]
    }
  };
  var MAP_CON = { aislar: ["aislar", "insp100", "responder", "avisar"], insp100: ["insp100"], parar: ["parar", "responder"], culpable: ["culpable"] };

  function disponible(id, op, z) {
    var v = z.validado || {}, d = z.decisiones || {};
    if (id === "correctiva" && op.v === "ods") {
      if (!v.raiz) return { e: "bloq", n: v.directa ? "Bloqueada: el tablero solo demostró la causa directa. ¿Por qué la ODS permite laminar fuera de ventana?" : "Bloqueada: el tablero no demostró la causa raíz con evidencia." };
      if (!v.agrav) return { e: "debil", n: "Débil: no demostraron los agravantes (temperatura, extractor). Con ventana todavía queda ~5 % de burbuja." };
      return { e: "ok", n: "Respaldada por la cadena demostrada en el tablero." };
    }
    if (id === "correctiva" && op.v === "temporizador" && (d.hist || []).some(function (h) { return h.id === "piloto"; })) return { e: "bloq", n: "Ya lo probaron: 9 %. No pasa." };
    if (id === "medicion" && op.v === "msa" && !(v.eslabones && cartaOk(z, "K10"))) return { e: "ok", n: "Más fuerte si el tablero demuestra el problema de medición (E11/E12)." };
    return { e: "ok", n: "" };
  }
  function cartaOk(z, k) { var c = (z.tablero || {})[k]; if (!c || !c.loc) return false; return (c.sop || []).some(function (x) { return /^G/.test(x) ? hApoya(x).indexOf(k) >= 0 : (CARTAS[k].ok || []).indexOf(x) >= 0; }); }

  function siguiente(z) {
    var d = z.decisiones;
    if (!d.contencion) return "contencion";
    if (!d.medicion) return "medicion";
    if (!d.correctiva) return "correctiva";
    if (d.correctiva === "temporizador" && !d.piloto) return "piloto";
    if (!d.control) return "control";
    return null;
  }
  function medidores(z) {
    var m = { dinero: INI.dinero, dias: INI.dias, conf: INI.conf, riesgo: INI.riesgo };
    (z.decisiones.hist || []).forEach(function (h) {
      var fx = h.fx || {};
      Object.keys(m).forEach(function (k) { m[k] += fx[k] || 0; });
    });
    m.conf = Math.max(0, Math.min(100, m.conf)); m.riesgo = Math.max(0, Math.min(100, m.riesgo));
    Object.keys(m).forEach(function (k) { m[k] = Math.round(m[k] * 10) / 10; });
    return m;
  }
  function efecto(id, op, z) {
    var fx = {}; Object.keys(op.fx).forEach(function (k) { fx[k] = op.fx[k]; });
    var a = disponible(id, op, z);
    if (id === "correctiva" && op.v === "ods" && a.e === "debil") { fx.riesgo = -12; fx.conf = 10; }
    if (id === "medicion" && op.v === "msa" && cartaOk(z, "K10")) fx.riesgo -= 5;
    return fx;
  }
  function decidir(id, v) {
    var z = cz(), s = app.estado(), op = DECS[id].ops.filter(function (o) { return o.v === v; })[0];
    if (!op) return;
    var a = disponible(id, op, z); if (a.e === "bloq") { decir(a.n); return; }
    var d = z.decisiones, fx = efecto(id, op, z), fb = op.fb;
    if (id === "correctiva" && v === "ods" && a.e === "debil") fb = "Piloto 2 sin extractor: 10 de 200 = 5.0 %. Pasa por poco: hay otra X sin atender.";
    d[id] = v;
    d.hist.push({ id: id, v: v, fx: fx, fb: fb, ts: Date.now() });
    // Campos que también lee DM_EVAL.ruta (mismo final en el ranking del facilitador)
    s.flags = s.flags || {};
    if (op.culpa && !z.marcas["culpa_" + id]) { z.marcas["culpa_" + id] = true; s.flags.culpa = (s.flags.culpa || 0) + 1; }
    if (op.vinil && !z.marcas.vinil) { z.marcas.vinil = true; s.flags.vinil = (s.flags.vinil || 0) + 1; }
    if (id === "contencion" && !(s.contencion && s.contencion.length)) s.contencion = MAP_CON[v].slice();
    if (id === "piloto") {
      if (!s.pilotoDecision) s.pilotoDecision = v;
      if (v === "analyze") { d.correctiva = null; }
    }
    var nx = siguiente(z);
    if (!nx) { var r = ruta(s); z.final = r.final; z.razones = r.razones; z.terminado = Date.now(); }
    z.medidores = medidores(z);
    guardar();
    pintar();
    decir(DECS[id].t + ": " + op.t + ". " + fb);
  }
  function reiniciarDecisiones() {
    var z = cz();
    z.decisiones = { hist: [] }; z.final = null; z.razones = null; z.medidores = medidores(z);
    guardar(); pintar();
  }

  /* ---------- Ruta (misma lógica que el parche propuesto para DM_EVAL.ruta) ---------- */
  function rutaLocal(s) {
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
    return { final: r[0][0], razones: r };
  }
  function ruta(s) { return (window.DM_EVAL && window.DM_EVAL.conCausa) ? window.DM_EVAL.ruta(s) : rutaLocal(s); }

  /* ---------- Pintado general ---------- */
  function montar() {
    if (raiz) return;
    raiz = document.createElement("div");
    raiz.className = "cz"; raiz.setAttribute("role", "dialog"); raiz.setAttribute("aria-modal", "true"); raiz.setAttribute("aria-labelledby", "cz-tit");
    raiz.innerHTML = '<header class="cz-barra"><div class="cz-marca"><span class="cz-logo" aria-hidden="true"></span><div><b id="cz-tit">Causa raíz · DP-220</b><span>Una causa sin evidencia no cuenta</span></div></div>' +
      '<nav class="cz-tabs" role="tablist" aria-label="Partes"><button role="tab" class="cz-tab" data-cz-vista="tablero">1 · Tablero</button><button role="tab" class="cz-tab" data-cz-vista="decisiones">2 · Decisiones</button></nav>' +
      '<button class="cz-x" data-cz-cerrar aria-label="Cerrar el tablero">×</button></header>' +
      '<div class="cz-cuerpo" tabindex="-1"></div><p class="cz-sr" aria-live="polite"></p>';
    document.body.appendChild(raiz);
    raiz.addEventListener("click", alClic);
    raiz.addEventListener("keydown", alTecla);
    raiz.addEventListener("pointerdown", alPresionar);
  }
  function pintar() {
    if (!raiz) return;
    var cuerpo = $(".cz-cuerpo"), sy = cuerpo.scrollTop, band = $(".cz-lista"), bx = band ? band.scrollTop : 0, by = band ? band.scrollLeft : 0;
    $$(".cz-tab").forEach(function (b) { var on = b.dataset.czVista === vista; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    cuerpo.innerHTML = vista === "tablero" ? htmlTablero() : htmlDecisiones();
    cuerpo.scrollTop = sy;
    var nb = $(".cz-lista"); if (nb) { nb.scrollTop = bx; nb.scrollLeft = by; }
    raiz.classList.toggle("cz-seleccion", !!sel);
    raiz.dataset.selTipo = sel ? sel.tipo : "";
    if (vista === "decisiones") animarMedidores();
    nuevo = {};
  }

  /* ---------- Tablero ---------- */
  function tarjetaCausa(k, extra) {
    var K = CARTAS[k], seleccionada = sel && sel.id === k;
    return '<button type="button" class="cz-carta cz-k' + (extra || "") + (seleccionada ? " cz-sel" : "") + '" data-cz-carta="' + k + '" data-tipo="causa" aria-pressed="' + !!seleccionada + '">' +
      '<i class="cz-tag">Causa</i><span>' + esc(K.t) + "</span></button>";
  }
  function tarjetaSop(id, s) {
    var g = /^G/.test(id), seleccionada = sel && sel.id === id, E = C.evidencias[id];
    var tit = g ? hTitulo(hallazgos()[id], id) : E.titulo, sub = g ? hTexto(hallazgos()[id]) : E.origen;
    return '<button type="button" class="cz-carta ' + (g ? "cz-g" : "cz-e") + (seleccionada ? " cz-sel" : "") + '" data-cz-carta="' + id + '" data-tipo="ev" aria-pressed="' + !!seleccionada + '" title="' + esc(g ? sub : E.texto) + '">' +
      '<i class="cz-tag">' + id + "</i><span><b>" + esc(tit) + "</b><small>" + esc(String(sub).slice(0, 90)) + "</small></span></button>";
  }
  function puesta(k, z, v) {
    var c = z.tablero[k], sop = c.sop || [], est = "";
    if (v) {
      var eo = v.eslabones.filter(function (o) { return o.carta === k; })[0];
      if (eo) est = " cz-v-" + eo.estado;
    }
    var aqui = sel && sel.tipo === "ev" ? '<button type="button" class="cz-aqui" data-cz-colocar="sop:' + k + '">Usar ' + esc(sel.id) + " como evidencia</button>" : "";
    return '<div class="cz-puesta' + (sop.length ? "" : " cz-sin") + est + (nuevo.carta === k ? " cz-nueva" : "") + '" data-cz-drop="sop:' + k + '">' +
      '<button type="button" class="cz-puesta-t" data-cz-carta="' + k + '" data-tipo="causa" aria-pressed="' + !!(sel && sel.id === k) + '" aria-label="Mover: ' + esc(CARTAS[k].t) + '">' + esc(CARTAS[k].t) + "</button>" +
      '<button type="button" class="cz-quitar" data-cz-quitar="' + k + '" aria-label="Regresar a la bandeja">×</button>' +
      '<div class="cz-sops">' + (sop.length ? sop.map(function (x) {
        return '<span class="cz-chip' + (/^G/.test(x) ? " cz-chip-g" : "") + (nuevo.chip === k + "|" + x ? " cz-nueva" : "") + '">' + x + '<button type="button" data-cz-quitasop="' + k + "|" + x + '" aria-label="Quitar ' + x + '">×</button></span>';
      }).join("") : '<em class="cz-vacio">Sin evidencia · no cuenta</em>') + "</div>" + aqui + "</div>";
  }
  function htmlTablero() {
    var s = app.estado(), z = cz(), t = z.tablero, v = z.validado && z.validado.firma === firma(t) ? z.validado : null;
    var E = evs(s), G = gVistos(s);
    var enBandeja = ORDEN.filter(function (k) { return !(t[k] && t[k].loc); });
    var lista = bandejaTab === "causas" ? enBandeja.map(function (k) { return tarjetaCausa(k); }).join("") || '<p class="cz-nota">Todas las tarjetas de causa están en el tablero.</p>'
      : bandejaTab === "ev" ? (E.length ? E.map(function (e) { return tarjetaSop(e, s); }).join("") : '<p class="cz-nota">Aún no tienen evidencias en el expediente.</p>')
      : (G.length ? G.map(function (g) { return tarjetaSop(g, s); }).join("") : '<p class="cz-nota">' + (window.DM_HALLAZGOS ? "Aún no tienen hallazgos del Gemba. Caminen la planta." : "Los hallazgos del Gemba llegan al recorrer la planta.") + "</p>");
    var h = '<div class="cz-tablero' + (nuevo.res ? " cz-recien" : "") + '">';
    // Bandeja
    h += '<aside class="cz-bandeja" data-cz-drop="pool" aria-label="Bandeja de tarjetas"><div class="cz-btabs" role="tablist">' +
      [["causas", "Causas", enBandeja.length], ["ev", "Evidencias", E.length], ["gemba", "Gemba", G.length]].map(function (b) {
        return '<button role="tab" type="button" class="cz-btab" data-cz-bandeja="' + b[0] + '" aria-selected="' + (bandejaTab === b[0]) + '">' + b[1] + " <i>" + b[2] + "</i></button>";
      }).join("") + "</div>" +
      '<p class="cz-ayuda">' + (bandejaTab === "causas" ? "Arrastren una causa a una rama del Ishikawa o a la cadena. Con teclado: Enter para tomarla y luego «Colocar aquí»." : "Arrastren la evidencia sobre una causa ya colocada para sostenerla.") + "</p>" +
      (sel && sel.tipo === "causa" && t[sel.id] && t[sel.id].loc ? '<button type="button" class="cz-aqui" data-cz-colocar="pool">Regresar a la bandeja</button>' : "") +
      '<div class="cz-lista">' + lista + "</div></aside>";
    // Ishikawa
    h += '<section class="cz-ish" aria-labelledby="cz-ish-t"><h2 id="cz-ish-t" class="cz-h">Ishikawa <small>6M · hipótesis y agravantes</small></h2><div class="cz-pez">' +
      '<svg class="cz-espina" viewBox="0 0 1000 440" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="cz-trazo cz-t0" pathLength="1" d="M30 220 H860"/>' +
      [170, 440, 710].map(function (x, i) { return '<path class="cz-trazo cz-t' + (i + 1) + '" pathLength="1" d="M' + (x + 120) + ' 220 L' + x + ' 26"/><path class="cz-trazo cz-t' + (i + 4) + '" pathLength="1" d="M' + (x + 120) + ' 220 L' + x + ' 414"/>'; }).join("") +
      '<path class="cz-cabeza" d="M860 170 L990 220 L860 270 Z"/></svg>';
    var orden = ["mano", "metodo", "maquina", "material", "medicion", "ambiente"];
    orden.forEach(function (r, i) {
      var cartas = Object.keys(t).filter(function (k) { return t[k].loc === "rama:" + r; });
      h += '<div class="cz-rama cz-r' + i + '" data-cz-drop="rama:' + r + '" style="--i:' + i + '"><h3>' + RAMA_N[r] + (cartas.length ? " <i>" + cartas.length + "</i>" : "") + "</h3>" +
        cartas.map(function (k) { return puesta(k, z, v); }).join("") +
        (sel && sel.tipo === "causa" ? '<button type="button" class="cz-aqui" data-cz-colocar="rama:' + r + '">Colocar aquí</button>' : (cartas.length ? "" : '<p class="cz-hueco">Suelten aquí</p>')) + "</div>";
      if (i === 2) h += '<div class="cz-efecto"><b>Burbuja en vinil</b><span>DP-220 · junto a la manija</span></div>';
    });
    h += "</div></section>";
    // Cadena
    h += '<section class="cz-cadena" aria-labelledby="cz-cad-t"><h2 id="cz-cad-t" class="cz-h">Cadena causal <small>síntoma → causa raíz</small></h2><ol class="cz-eslabones">';
    ESL.forEach(function (e) {
      var k = Object.keys(t).filter(function (x) { return t[x].loc === "slot:" + e.i; })[0];
      var vo = v ? v.eslabones[e.i] : null;
      h += '<li class="cz-esl' + (e.i === 6 ? " cz-esl-raiz" : "") + (vo ? " cz-v-" + vo.estado : "") + '" data-cz-drop="slot:' + e.i + '" style="--i:' + e.i + '">' +
        (PREG[e.i] ? '<span class="cz-pq">' + PREG[e.i] + "</span>" : "") +
        '<div class="cz-esl-cab"><b>' + esc(e.n) + "</b>" + (vo ? '<span class="cz-sello">' + ({ ok: "Demostrado", falta: "Falta", equivocado: "No va aquí", sinev: "Sin evidencia", debil: "No lo prueba" }[vo.estado]) + "</span>" : "") + "</div>" +
        (k ? puesta(k, z, v) : (sel && sel.tipo === "causa" ? "" : '<p class="cz-hueco">Suelten una causa</p>')) +
        (sel && sel.tipo === "causa" ? '<button type="button" class="cz-aqui" data-cz-colocar="slot:' + e.i + '">Colocar aquí</button>' : "") +
        (vo && vo.estado !== "ok" ? '<p class="cz-esl-nota">' + esc(vo.nota) + "</p>" : "") + "</li>";
    });
    h += "</ol></section>";
    // Pie con validar
    var puestas = Object.keys(t).filter(function (k) { return t[k].loc; }).length;
    h += '<footer class="cz-pie"><div class="cz-pie-txt">' + (z.validado && !v ? '<span class="cz-pill cz-pill-a">Cambiaron el tablero: validen otra vez</span>' : "") +
      '<span>' + puestas + " causas colocadas · " + Object.keys(t).filter(function (k) { return t[k].loc && !(t[k].sop || []).length; }).length + " sin evidencia</span></div>" +
      '<button type="button" class="cz-btn cz-btn-p" data-cz-validar' + (puestas ? "" : " disabled") + ">Validar</button>" +
      (z.validado ? '<button type="button" class="cz-btn" data-cz-vista="decisiones">Ir a decisiones →</button>' : "") + "</footer>";
    if (v) h += htmlResultado(v);
    h += "</div>";
    return h;
  }
  function htmlResultado(v) {
    var titulo = v.raiz ? "Causa raíz demostrada" : v.directa ? "Solo la causa directa" : "Aún no hay causa demostrada";
    var h = '<section class="cz-res cz-res-' + v.nivel + (nuevo.res ? " cz-nueva" : "") + '" aria-labelledby="cz-res-t"><div class="cz-res-cab"><span class="cz-res-n">' + v.demostrados + "<small>/8</small></span><div><h2 id=\"cz-res-t\">" + titulo + "</h2><p>" +
      (v.raiz ? "La cadena llega al sistema: ODS sin ventana y sin dueño de control de cambios." : v.directa ? "Saben QUÉ pasa (fuera de ventana), no POR QUÉ el sistema lo permite." : "Coloquen causas en la cadena y sosténganlas con evidencia.") + "</p></div></div>";
    h += '<ol class="cz-res-lista">' + v.eslabones.map(function (o) {
      return '<li class="cz-v-' + o.estado + '"><b>' + esc(o.n) + "</b><span>" + esc(o.estado === "ok" ? o.nota : (o.estado === "falta" ? "Falta" : o.nota)) + "</span></li>";
    }).join("") + '<li class="cz-v-' + (v.agrav ? "ok" : (v.agravantes ? "debil" : "falta")) + '"><b>Agravantes</b><span>' + (v.agrav ? v.agravantes + " demostrados en el Ishikawa." : v.agravantes + " de 2 necesarios: temperatura, extractor o medición, en su rama y con evidencia.") + "</span></li></ol>";
    if (v.trampas.length) h += '<div class="cz-trampas"><h3>Trampas detectadas</h3><ul>' + v.trampas.map(function (x) { return '<li class="cz-tr-' + x.id + '">' + esc(x.txt) + "</li>"; }).join("") + "</ul></div>";
    h += '<p class="cz-res-pie">Ishikawa: ' + v.ish.ok + " de " + v.ish.total + " hipótesis en la rama correcta" + (v.sinEvidencia ? " · " + v.sinEvidencia + " causas sin evidencia (no cuentan)" : "") + '.</p><div class="cz-res-acc"><button type="button" class="cz-btn cz-btn-p" data-cz-vista="decisiones">Ir a decisiones →</button></div></section>';
    return h;
  }

  function colocar(id, dest) {
    var z = cz(), t = z.tablero;
    if (CARTAS[id]) {
      if (dest.indexOf("sop:") === 0) dest = t[dest.slice(4)] && t[dest.slice(4)].loc ? t[dest.slice(4)].loc : "pool";
      t[id] = t[id] || { sop: [] };
      var previo = t[id].loc || null;
      if (dest === "pool") { t[id].loc = null; decir("Regresó a la bandeja."); }
      else {
        if (dest.indexOf("slot:") === 0) {
          Object.keys(t).forEach(function (k) { if (k !== id && t[k].loc === dest) t[k].loc = previo; });
        }
        t[id].loc = dest; nuevo.carta = id;
        decir("Colocada en " + (dest.indexOf("rama:") === 0 ? "la rama " + RAMA_N[dest.slice(5)] : "el eslabón " + ESL[+dest.slice(5)].n) + ".");
      }
    } else if (dest.indexOf("sop:") === 0) {
      var k = dest.slice(4); if (!t[k] || !t[k].loc) return false;
      t[k].sop = t[k].sop || [];
      nuevo.chip = k + "|" + id;
      if (t[k].sop.indexOf(id) < 0) { if (t[k].sop.length >= 4) { decir("Máximo 4 evidencias por causa."); return false; } t[k].sop.push(id); }
      decir(id + " sostiene ahora: " + CARTAS[k].t);
    } else return false;
    sel = null; guardar(); pintar();
    if (!raiz) return true;
    var el = raiz.querySelector('[data-cz-drop="' + (CARTAS[id] ? (t[id].loc || "pool") : dest) + '"]');
    if (el && !RM.matches) { el.classList.add("cz-cae"); setTimeout(function () { el.classList.remove("cz-cae"); }, 520); }
    return true;
  }

  /* Valida lo que hay en el tablero y lo deja guardado con su firma. La usan el cuaderno y la planta 3D. */
  function registrarValidacion() {
    var z = cz(), s = app.estado(), v = validar(z.tablero);
    v.firma = firma(z.tablero); v.ts = Date.now();
    z.validado = v;
    z.intentos = (z.intentos || 0) + 1; nuevo.res = true;
    if (v.personaEnCadena && !z.marcas.culpa_tablero) { z.marcas.culpa_tablero = true; s.flags = s.flags || {}; s.flags.culpa = (s.flags.culpa || 0) + 1; }
    guardar(); pintar();
    return v;
  }
  function hacerValidar() {
    var v = registrarValidacion(), r = $(".cz-res"); if (r && r.scrollIntoView) r.scrollIntoView({ behavior: RM.matches ? "auto" : "smooth", block: "start" });
    decir((v.raiz ? "Causa raíz demostrada. " : v.directa ? "Solo la causa directa. " : "Aún no hay causa demostrada. ") + v.demostrados + " de 8 eslabones. " + v.trampas.length + " trampas.");
  }

  /* ---------- Decisiones (vista) ---------- */
  var MED = [
    { k: "dinero", n: "Gasto", max: 40, fmt: function (x) { return "$" + x.toFixed(1) + "K"; }, malo: function (x) { return x > 20; } },
    { k: "dias", n: "Días del 8D", max: 15, fmt: function (x) { return Math.round(x) + "/15"; }, malo: function (x) { return x > 15; } },
    { k: "conf", n: "Confianza de Aurora", max: 100, fmt: function (x) { return Math.round(x) + "%"; }, malo: function (x) { return x < 35; } },
    { k: "riesgo", n: "Riesgo de reincidencia", max: 100, fmt: function (x) { return Math.round(x) + "%"; }, malo: function (x) { return x > 60; } }
  ];
  function htmlDecisiones() {
    var z = cz(), v = z.validado, d = z.decisiones, nx = siguiente(z);
    var h = '<div class="cz-dec"><div class="cz-medidores">' + MED.map(function (m) {
      return '<figure class="cz-med cz-med-' + m.k + '" data-m="' + m.k + '"><svg viewBox="0 0 120 70" aria-hidden="true"><path class="cz-med-f" d="M10 62 A50 50 0 0 1 110 62" pathLength="100"/><path class="cz-med-a" d="M10 62 A50 50 0 0 1 110 62" pathLength="100"/></svg>' +
        '<b class="cz-med-v">–</b><figcaption>' + m.n + "</figcaption></figure>";
    }).join("") + "</div>";
    h += '<div class="cz-base cz-base-' + (v ? v.nivel : "no") + '"><span class="cz-pill">' + (!v ? "Tablero sin validar" : v.raiz ? "Causa raíz demostrada" : v.directa ? "Solo causa directa" : "Sin causa demostrada") + "</span>" +
      "<p>" + (!v ? "Las opciones dependen de lo que el tablero demuestre. Validen primero." : v.raiz ? "Pueden atacar el sistema: la ODS y el control de cambios." : "La acción sobre la causa raíz está bloqueada hasta que el tablero la demuestre.") + '</p><button type="button" class="cz-btn" data-cz-vista="tablero">← Tablero</button></div>';
    if (d.hist.length) h += '<ol class="cz-linea">' + d.hist.map(function (x, i) {
      var D = DECS[x.id], op = D.ops.filter(function (o) { return o.v === x.v; })[0];
      return '<li style="--i:' + i + '"><b>' + D.t + "</b><span>" + esc(op.t) + "</span><em>" + esc(x.fb) + "</em>" + chipsFx(x.fx) + "</li>";
    }).join("") + "</ol>";
    if (nx) {
      var D = DECS[nx], paso = ["contencion", "medicion", "correctiva", "piloto", "control"].indexOf(nx) + 1;
      var volver = nx === "correctiva" && d.piloto === "analyze" && !(v && v.raiz);
      if (volver) h += '<div class="cz-volver"><p><b>Regresaron a Analyze.</b> Con el piloto 1 descartado, la acción sobre el sistema sigue bloqueada: completen la cadena hasta la causa raíz en el tablero, sosténganla con evidencia y validen de nuevo.</p><button type="button" class="cz-btn cz-btn-p" data-cz-vista="tablero">Volver al tablero</button></div>';
      h += '<section class="cz-paso" aria-labelledby="cz-paso-t"><span class="cz-paso-n">' + paso + '</span><h2 id="cz-paso-t">' + D.t + "</h2><p>" + D.q + '</p><div class="cz-ops">' +
        D.ops.map(function (op) {
          var a = disponible(nx, op, z);
          return '<button type="button" class="cz-op cz-op-' + a.e + '" data-cz-decidir="' + nx + "|" + op.v + '"' + (a.e === "bloq" ? ' aria-disabled="true"' : "") + ">" +
            (a.e === "bloq" ? '<i class="cz-candado" aria-hidden="true"></i>' : "") + "<b>" + esc(op.t) + "</b>" +
            (a.n ? "<small>" + esc(a.n) + "</small>" : "") + "</button>"; // el efecto se revela al decidir
        }).join("") + "</div></section>";
    } else {
      var s = app.estado(), r = ruta(s), F = C.consecuencias[r.final];
      if (z.final !== r.final) { z.final = r.final; z.razones = r.razones; guardar(); }
      h += '<section class="cz-final cz-final-' + (r.final === "C8" ? "bien" : "mal") + '" aria-labelledby="cz-fin-t"><div class="cz-sello-g" aria-hidden="true">' + r.final + "</div>" +
        '<p class="cz-final-pre">Lo que pasó después</p><h2 id="cz-fin-t">' + r.final + " · " + esc(F.titulo) + "</h2><p class=\"cz-final-txt\">" + esc(F.texto) + "</p>" +
        "<ul>" + r.razones.map(function (x) { return "<li><b>" + x[0] + "</b> " + esc(x[1]) + "</li>"; }).join("") + "</ul>" +
        '<div class="cz-final-acc">' + (window.DM_CINE ? '<button type="button" class="cz-btn cz-btn-p" data-cz-video="' + r.final + '">Ver el final</button>' : "") +
        '<button type="button" class="cz-btn" data-cz-reiniciar>Volver a decidir</button><button type="button" class="cz-btn" data-cz-cerrar>Cerrar</button></div>' +
        '<p class="cz-nota">Lo que ya decidieron cuenta para el ranking: culpar a alguien o cambiar el vinil queda registrado aunque vuelvan a decidir.</p></section>';
    }
    return h + "</div>";
  }
  function chipsFx(fx, corto) {
    var n = { dinero: ["", "K", "$"], dias: ["", " d", ""], conf: ["Aurora ", "", ""], riesgo: ["Riesgo ", "", ""] };
    return '<span class="cz-fx">' + ["dinero", "dias", "conf", "riesgo"].filter(function (k) { return fx[k]; }).map(function (k) {
      var x = fx[k], bueno = k === "conf" ? x > 0 : x < 0;
      return '<i class="' + (bueno ? "cz-fx-b" : "cz-fx-m") + '">' + n[k][0] + (x > 0 ? "+" : "−") + n[k][2] + Math.abs(x) + n[k][1] + "</i>";
    }).join("") + "</span>";
  }
  var animTok = 0;
  function animarMedidores() {
    var z = cz(), m = medidores(z), de = {}, tok = ++animTok;
    var base = mostrados || { dinero: INI.dinero, dias: INI.dias, conf: INI.conf, riesgo: INI.riesgo };
    Object.keys(m).forEach(function (k) { de[k] = base[k]; });
    var t0 = null, dur = (RM.matches || document.hidden) ? 0 : 900;
    function pinta(p) {
      var e = 1 - Math.pow(1 - p, 3), act = {};
      MED.forEach(function (M) {
        var x = de[M.k] + (m[M.k] - de[M.k]) * e; act[M.k] = x;
        var f = raiz.querySelector('.cz-med[data-m="' + M.k + '"]'); if (!f) return;
        var pct = Math.max(0, Math.min(100, x / M.max * 100));
        f.querySelector(".cz-med-a").style.strokeDashoffset = 100 - pct;
        f.querySelector(".cz-med-v").textContent = M.fmt(x);
        f.classList.toggle("cz-med-malo", M.malo(x));
      });
      mostrados = act;
    }
    function paso(ts) {
      if (tok !== animTok) return;
      if (t0 == null) t0 = ts;
      var p = dur ? Math.min(1, (ts - t0) / dur) : 1;
      pinta(p);
      if (p < 1) requestAnimationFrame(paso);
    }
    pinta(0);
    if (dur) requestAnimationFrame(paso); else pinta(1);
    // Respaldo: si el navegador pausa los cuadros (pestaña oculta), deja el valor final.
    setTimeout(function () { if (tok === animTok) pinta(1); }, dur + 400);
    MED.forEach(function (M) { var f = raiz.querySelector('.cz-med[data-m="' + M.k + '"]'); if (f && de[M.k] !== m[M.k] && dur) { f.classList.remove("cz-pulso"); void f.offsetWidth; f.classList.add("cz-pulso"); } });
  }

  /* ---------- Eventos: clic y teclado ---------- */
  var ignorarClic = false;
  function alClic(e) {
    if (ignorarClic) { ignorarClic = false; e.preventDefault(); return; }
    var b = e.target.closest("button, [data-cz-drop]"); if (!b || !raiz.contains(b)) return;
    var ds = b.dataset;
    if (ds.czCerrar != null) return cerrar();
    if (ds.czVista) { vista = ds.czVista; sel = null; pintar(); var c = $(".cz-cuerpo"); c.scrollTop = 0; return; }
    if (ds.czBandeja) { bandejaTab = ds.czBandeja; pintar(); return; }
    if (ds.czValidar != null) return hacerValidar();
    if (ds.czReiniciar != null) return reiniciarDecisiones();
    if (ds.czVideo) { var f = ds.czVideo; cerrar(); try { window.DM_CINE.reproducir("V6", { final: f }); } catch (x) {} return; }
    if (ds.czDecidir) { var p = ds.czDecidir.split("|"); return decidir(p[0], p[1]); }
    if (ds.czQuitar) { colocar(ds.czQuitar, "pool"); return; }
    if (ds.czQuitasop) { var q = ds.czQuitasop.split("|"), z = cz(); z.tablero[q[0]].sop = (z.tablero[q[0]].sop || []).filter(function (x) { return x !== q[1]; }); guardar(); pintar(); decir("Quitaron " + q[1] + "."); return; }
    if (ds.czColocar && sel) { colocar(sel.id, ds.czColocar); return; }
    if (ds.czCarta) {
      if (sel && sel.id === ds.czCarta) sel = null;
      else if (sel && sel.tipo === "ev" && ds.tipo === "causa" && b.classList.contains("cz-puesta-t")) { colocar(sel.id, "sop:" + ds.czCarta); return; }
      else sel = { id: ds.czCarta, tipo: ds.tipo };
      pintar();
      if (sel) { decir("Tomaron " + (CARTAS[sel.id] ? "la causa" : sel.id) + ". Elijan dónde colocarla con «Colocar aquí» o Escape para soltar."); var a = $(".cz-aqui"); if (a && e.detail === 0) a.focus(); }
      else { var r = raiz.querySelector('[data-cz-carta="' + ds.czCarta + '"]'); if (r) r.focus(); }
      return;
    }
    if (ds.czDrop && sel && b === e.target.closest("[data-cz-drop]") && !e.target.closest("button")) {
      var dd = ds.czDrop;
      if (sel.tipo === "causa" && (/^(rama|slot):/.test(dd) || dd === "pool")) colocar(sel.id, dd);
      else if (sel.tipo === "ev" && /^sop:/.test(dd)) colocar(sel.id, dd);
    }
  }
  function alTecla(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (arr) { cancelarArrastre(); return; }
      if (sel) { var id = sel.id; sel = null; pintar(); var r = raiz.querySelector('[data-cz-carta="' + id + '"]'); if (r) r.focus(); decir("Soltaron la tarjeta."); return; }
      cerrar(); return;
    }
    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && e.target.classList.contains("cz-tab")) {
      vista = vista === "tablero" ? "decisiones" : "tablero"; pintar(); var t = raiz.querySelector('.cz-tab[aria-selected="true"]'); if (t) t.focus();
    }
    if (e.key === "Tab") {
      var f = $$('button:not([disabled]):not([tabindex="-1"])').filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var pri = f[0], ult = f[f.length - 1];
      if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
    }
  }

  /* ---------- Arrastrar y soltar (mouse, táctil, lápiz) con física ligera ---------- */
  var arr = null;
  function alPresionar(e) {
    if (e.button && e.button !== 0) return;
    var b = e.target.closest("[data-cz-carta]"); if (!b || vista !== "tablero") return;
    var r = b.getBoundingClientRect();
    arr = { el: b, id: b.dataset.czCarta, tipo: b.dataset.tipo, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, r: r, activo: false, pid: e.pointerId, tactil: e.pointerType === "touch", vx: 0, lx: e.clientX, lt: performance.now(), ang: 0 };
    if (arr.tactil) arr.timer = setTimeout(function () { if (arr && !arr.activo) iniciarArrastre(arr.x0, arr.y0); }, 220);
    document.addEventListener("pointermove", alMover, { passive: false });
    document.addEventListener("pointerup", alSoltar);
    document.addEventListener("pointercancel", alCancelarPtr);
  }
  function bloquearTouch(e) { if (arr && arr.activo) e.preventDefault(); }
  function iniciarArrastre(x, y) {
    if (!arr) return;
    arr.activo = true;
    var g = arr.el.cloneNode(true);
    g.classList.add("cz-fantasma"); g.removeAttribute("data-cz-carta"); g.setAttribute("aria-hidden", "true");
    g.style.width = arr.r.width + "px"; g.style.height = arr.r.height + "px";
    document.body.appendChild(g); arr.g = g;
    arr.el.classList.add("cz-origen");
    raiz.classList.add("cz-arrastrando"); raiz.dataset.selTipo = arr.tipo;
    if (navigator.vibrate && arr.tactil) try { navigator.vibrate(12); } catch (x) {}
    mover(x, y);
  }
  function alMover(e) {
    if (!arr || e.pointerId !== arr.pid) return;
    if (!arr.activo) {
      var dist = Math.abs(e.clientX - arr.x0) + Math.abs(e.clientY - arr.y0);
      if (arr.tactil) { if (dist > 10) limpiarArrastre(); return; }
      if (dist < 6) return;
      iniciarArrastre(e.clientX, e.clientY);
    }
    e.preventDefault();
    mover(e.clientX, e.clientY);
  }
  function destinoEn(x, y) {
    var el = document.elementFromPoint(x, y); if (!el) return null;
    var d = el.closest && el.closest("[data-cz-drop]"); if (!d || !raiz.contains(d)) return null;
    var k = d.dataset.czDrop;
    if (arr.tipo === "causa") {
      if (/^sop:/.test(k)) { var p = d.parentElement && d.parentElement.closest("[data-cz-drop]"); return p ? p : null; }
      return (/^(rama|slot):/.test(k) || k === "pool") ? d : null;
    }
    return /^sop:/.test(k) ? d : null;
  }
  function mover(x, y) {
    var now = performance.now(), dt = Math.max(8, now - arr.lt);
    arr.vx = arr.vx * 0.6 + ((x - arr.lx) / dt) * 0.4; arr.lx = x; arr.lt = now;
    var ang = RM.matches ? 0 : Math.max(-14, Math.min(14, arr.vx * 9));
    arr.ang = ang;
    arr.g.style.transform = "translate(" + (x - arr.dx) + "px," + (y - arr.dy) + "px) rotate(" + ang.toFixed(1) + "deg) scale(1.05)";
    var d = destinoEn(x, y);
    if (d !== arr.d) { if (arr.d) arr.d.classList.remove("cz-sobre"); if (d) d.classList.add("cz-sobre"); arr.d = d; }
    // Desplazamiento automático cerca de los bordes
    var c = $(".cz-cuerpo"), cr = c.getBoundingClientRect();
    if (y < cr.top + 50) c.scrollTop -= 12; else if (y > cr.bottom - 50) c.scrollTop += 12;
  }
  function alSoltar(e) {
    if (!arr || e.pointerId !== arr.pid) return;
    if (!arr.activo) { limpiarArrastre(); return; }
    ignorarClic = true; setTimeout(function () { ignorarClic = false; }, 0);
    var d = arr.d, id = arr.id, g = arr.g;
    if (d) {
      if (!RM.matches) { g.classList.add("cz-cae-g"); }
      limpiarArrastre(true);
      setTimeout(function () { g.remove(); }, RM.matches ? 0 : 160);
      sel = null;
      colocar(id, d.dataset.czDrop);
    } else regresar();
  }
  function regresar() {
    var g = arr.g, r = arr.r;
    limpiarArrastre(true);
    if (RM.matches) { g.remove(); return; }
    g.classList.add("cz-regresa");
    g.style.transform = "translate(" + r.left + "px," + r.top + "px) rotate(0deg) scale(1)";
    setTimeout(function () { g.remove(); }, 420);
    decir("Sin destino válido: la tarjeta regresó.");
  }
  function alCancelarPtr(e) { if (arr && e.pointerId === arr.pid) { if (arr.activo) regresar(); else limpiarArrastre(); } }
  function cancelarArrastre() { if (arr && arr.activo) regresar(); else limpiarArrastre(); }
  function limpiarArrastre(dejarFantasma) {
    if (!arr) return;
    clearTimeout(arr.timer);
    if (arr.d) arr.d.classList.remove("cz-sobre");
    if (arr.el) arr.el.classList.remove("cz-origen");
    if (arr.g && !dejarFantasma) arr.g.remove();
    raiz.classList.remove("cz-arrastrando"); raiz.dataset.selTipo = sel ? sel.tipo : "";
    document.removeEventListener("pointermove", alMover, { passive: false });
    document.removeEventListener("pointerup", alSoltar);
    document.removeEventListener("pointercancel", alCancelarPtr);
    arr = null;
  }
  document.addEventListener("touchmove", bloquearTouch, { passive: false });

  /* ---------- API ---------- */
  function abrir(op) {
    if (!app) { console.warn("DM_CAUSA: falta conectar(app)"); return; }
    op = op || {};
    montar();
    focoPrevio = document.activeElement;
    var z = cz();
    vista = op.vista || (z.validado && siguiente(z) !== "contencion" ? "decisiones" : vista || "tablero");
    if (op.vista) vista = op.vista;
    sel = null; mostrados = null;
    pintar();
    raiz.classList.add("cz-ver", "cz-intro");
    clearTimeout(abrir.t); abrir.t = setTimeout(function () { raiz.classList.remove("cz-intro"); }, 1400);
    document.documentElement.classList.add("cz-abierto");
    setTimeout(function () { var t = raiz.querySelector('.cz-tab[aria-selected="true"]'); if (t) t.focus(); }, 60);
  }
  function cerrar() {
    if (!raiz) return;
    limpiarArrastre();
    raiz.classList.remove("cz-ver");
    document.documentElement.classList.remove("cz-abierto");
    sel = null;
    if (focoPrevio && focoPrevio.focus) try { focoPrevio.focus(); } catch (e) {}
    if (app && app.alCerrarCausa) try { app.alCerrarCausa(); } catch (e) {}
  }
  function conectar(a) { app = a; }

  window.DM_CAUSA = { abrir: abrir, cerrar: cerrar, conectar: conectar, ruta: ruta, rutaLocal: rutaLocal, validar: validar, CARTAS: CARTAS,
    /* Reglas y datos sin pantalla, para la mesa de trabajo de la planta 3D (js/yellow/) */
    _t: { RAMAS: RAMAS, PREG: PREG, ESL: ESL, ORDEN: ORDEN, DECS: DECS, INI: INI, estado: cz, firma: firma, evs: evs, gVistos: gVistos, tituloSop: tituloSop, colocar: colocar, registrarValidacion: registrarValidacion,
      disponible: disponible, siguiente: siguiente, medidores: medidores, efecto: efecto, decidir: decidir, reiniciarDecisiones: reiniciarDecisiones } };
})();
