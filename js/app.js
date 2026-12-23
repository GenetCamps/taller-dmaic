(function () {
  var C = window.DM_CASO, G = window.DM_GUIONES, D = window.DM_DIALOGOS, A = window.DM_ARTE, MO = window.DM_MOTOR, V = window.DM_VOZ;
  var CLAVE = "dm_estudio_caso_v1";
  var datos = cargar(), fac = false, etapa = "apertura", chatPid = null, ocupado = false;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Equipos y estado ---------- */
  function nuevoEstado() { var s = MO.estadoNuevo(); s.flags = {}; s.gemba = { notas: [], claves: [], visitadas: [] }; s.chats = {}; return s; }
  function cargar() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) {}
    if (!d || !d.equipos) d = { actual: "Mesa 1", equipos: {} };
    if (!d.equipos[d.actual]) d.equipos[d.actual] = nuevoEstado();
    return d;
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {} pintarEquipo(); if (window.DM_REG) DM_REG.observar(); if (window.DM_SYNC) DM_SYNC.cambio(); }
  function estado() { var s = datos.equipos[datos.actual]; if (!s) s = datos.equipos[datos.actual] = nuevoEstado(); s.flags = s.flags || {}; s.chats = s.chats || {}; return s; }

  function registrarEv(lista) {
    var s = estado(), nuevas = [];
    lista.forEach(function (e) { if (s.expediente.indexOf(e) < 0) { s.expediente.push(e); nuevas.push(e); } });
    if (nuevas.length) { guardar(); aviso("Nueva evidencia: " + nuevas.map(function (e) { return e + " · " + C.evidencias[e].titulo; }).join(", ")); }
  }

  function rutaSugerida(s) { return window.DM_EVAL.ruta(s || estado()); }

  /* ---------- Avisos ---------- */
  function aviso(t) {
    var a = document.createElement("div"); a.className = "toast"; a.setAttribute("role", "status");
    var m = /^Nueva evidencia: (.*)$/.exec(t);
    if (m) {
      a.className = "toast toast-ev";
      a.innerHTML = '<span class="toast-sello" aria-hidden="true"></span><span class="toast-txt"><b>Nueva evidencia en el expediente</b><span></span></span>';
      a.querySelector(".toast-txt span").textContent = m[1];
      var be = $("#btn-exp"); if (be) { be.classList.remove("premio"); void be.offsetWidth; be.classList.add("premio"); setTimeout(function () { be.classList.remove("premio"); }, 1600); }
    } else a.textContent = t;
    $("#toasts").appendChild(a); setTimeout(function () { a.classList.add("sale"); setTimeout(function () { a.remove(); }, 400); }, m ? 5200 : 4200);
  }

  /* ---------- Etapas del día ---------- */
  var ETAPAS = [
    { id: "apertura", n: "Apertura", h: "0:00" },
    { id: "junta", n: "Junta caótica", h: "0:20" },
    { id: "gemba", n: "Gemba y 1x1", h: "0:50" },
    { id: "dm", n: "Define y Measure", h: "2:00" },
    { id: "analyze", n: "Analyze", h: "4:00" },
    { id: "ic", n: "Improve y Control", h: "5:30" },
    { id: "cierre", n: "Cierre", h: "6:40" }
  ];
  var CHIPS = {
    dm: ["¿Cómo hago un Pareto de 3 niveles?", "¿Qué lleva una meta SMART?", "¿Cómo anualizo la pérdida?", "¿Qué es kappa?", "Si kappa sale bajo, ¿qué hago?", "¿Para qué sirve la hoja de verificación?"],
    analyze: ["¿Cómo armo el Ishikawa?", "¿Qué reglas tienen los 5 porqués?", "¿Qué significa el p-valor?", "¿Para qué sirve Fisher?", "¿Qué prueba uso si mido fuerza en dos grupos?", "Si p = 1.0 en el lote, ¿el lote es inocente?"],
    ic: ["¿Cómo funciona la matriz de Pugh?", "¿Qué debe tener un piloto?", "Si el piloto falla, ¿podemos ajustar la meta?", "¿Qué es el blindaje en 4 frentes?", "¿Por qué ocho semanas de control?", "¿Cómo calculo el B/C?"],
    gemba: ["¿Cómo le pregunto a la gente sin culpar?", "¿Qué es el punto de causa?", "¿La zona controla el 100%?", "¿Qué diferencia hay entre causa directa y causa raíz?"],
    apertura: ["¿Por dónde empezamos?", "¿Qué es una contención?", "¿Qué es un 1x1?"],
    junta: ["¿Cómo distingo un hecho de una opinión?", "¿Hay algún hecho que no sirva?"],
    cierre: ["¿Qué lleva el A3?", "¿Qué es Yokoten?", "¿Qué es el handshake?"]
  };
  var EVS = { dm: ["E02", "E03", "E04", "E08", "E11", "E12"], analyze: ["E06", "E07", "E09", "E10", "E13", "E14"], ic: ["E15", "E16", "E17"], cierre: ["E18"] };

  function fila(icono, titulo, sub, meta, accion, extra) {
    return '<li class="fila' + (extra ? " " + extra : "") + '"><button class="fila-btn" data-accion="' + accion + '"><span class="ico ico-' + icono + '" aria-hidden="true"></span>' +
      '<span class="fila-txt"><b>' + titulo + "</b><span>" + sub + "</span></span>" + (meta ? '<span class="fila-meta">' + meta + "</span>" : "") + "</button></li>";
  }
  function vid(id) { return G.videos.filter(function (v) { return v.id === id; })[0]; }

  /* Guía de cada etapa (solo presentación): qué hace el equipo ahora, qué entrega y cuál es el siguiente paso. */
  var GUIA = {
    apertura: { fase: "Antes de DMAIC", ahora: "Entiendan qué pide el cliente y qué todavía no saben.", entrega: "Lista de preguntas para el cliente", paso: "video:V1", pasoTxt: "Ver V1 · La llamada" },
    junta: { fase: "Antes de DMAIC", ahora: "Separen hechos de opiniones antes de buscar culpables.", entrega: "Ejercicio 1 resuelto", paso: "video:V4", pasoTxt: "Ver V4 · La junta caótica" },
    gemba: { fase: "Ir al lugar", ahora: "Caminen las estaciones y hablen uno a uno con la gente. Observen antes de opinar.", entrega: "Bitácora del gemba con observaciones", paso: "planta", pasoTxt: "Entrar a la planta" },
    dm: { fase: "Define · Measure", ahora: "Definan el problema con datos y comprueben que el sistema de medición sirve.", entrega: "Pareto de 3 niveles, meta SMART y kappa", paso: "adh:par", pasoTxt: "Laboratorio del adhesivo", _p: "Preguntar al coach por el Pareto" },
    analyze: { fase: "Analyze", ahora: "Prueben cada causa con datos y descarten la que no se sostenga.", entrega: "Ishikawa, 5 porqués y prueba estadística", paso: "causa:tablero", pasoTxt: "Tablero de causa raíz" },
    ic: { fase: "Improve · Control", ahora: "Escriban el criterio del piloto antes de verlo y blinden el proceso.", entrega: "Criterio del piloto y plan de control", paso: "video:V5", pasoTxt: "Ver V5 · El piloto" },
    cierre: { fase: "Cierre", ahora: "Vean a dónde los llevaron sus decisiones y armen el A3.", entrega: "A3 y resumen del equipo", paso: "resumen", pasoTxt: "Abrir el resumen del equipo" }
  };

  /* Tira D-M-A-I-C: qué letra trabaja el equipo en esta etapa y cuáles ya pasaron. */
  function dmaic(idx) {
    var fases = [["D", "Define", 3], ["M", "Measure", 3], ["A", "Analyze", 4], ["I", "Improve", 5], ["C", "Control", 5]];
    var g = GUIA[ETAPAS[idx].id] || {}, antes = idx < 3;
    return '<span class="dmaic" role="img" aria-label="' + (antes ? "Antes de DMAIC" : "Fase DMAIC: " + g.fase) + '">' + fases.map(function (f) {
      var c = idx === 6 || idx > f[2] ? "hecho" : idx === f[2] ? "on" : "";
      return '<i class="' + c + '" title="' + f[1] + '">' + f[0] + "</i>";
    }).join("") + (antes ? "<small>" + g.fase + "</small>" : "") + "</span>";
  }

  function pintarEtapa() {
    var idx = 0;
    ETAPAS.forEach(function (e, i) { if (e.id === etapa) idx = i; });
    $$(".dia .chev").forEach(function (b, i) {
      b.setAttribute("aria-current", b.dataset.etapa === etapa ? "step" : "false");
      b.classList.toggle("pasada", i < idx);
    });
    var dia = $(".dia");
    if (dia) {
      dia.style.setProperty("--avance", ((idx + 1) / ETAPAS.length).toFixed(3));
      var act = dia.querySelector('[aria-current="step"]');
      if (act && dia.scrollWidth > dia.clientWidth) dia.scrollLeft = Math.max(0, act.offsetLeft - 24);
    }
    var s = estado(), g = GUIA[etapa] || {}, E = ETAPAS[idx], sig = ETAPAS[idx + 1];
    var principal = "", lateral = "";
    function video(id) { var v = vid(id); return fila("play", v.id + " · " + v.titulo, v.desc, v.dur, "video:" + v.id); }
    if (etapa === "apertura") {
      principal += '<ul class="filas">' + video("V1") + fila("chat", "Hablar con el Sr. Villarreal", "Pregúntenle al cliente lo que necesiten saber. No acepta “fue el operador”.", "", "chat:villarreal") + "</ul>";
    } else if (etapa === "junta") {
      principal += '<ul class="filas">' + video("V4") + fila("lista", "Ejercicio 1 · hechos contra opiniones", "Clasifiquen las 12 frases de la junta. Se abre al terminar el video o desde aquí.", (s.ej1 ? "en curso" : ""), "ej1") + "</ul>";
    } else if (etapa === "gemba") {
      principal += '<ul class="filas">' + fila("planta", "Entrar a la planta", "Caminen las estaciones 30, 40, 50, 70 y la bodega. Toquen, midan y pregunten.", (s.gemba.visitadas.length) + " de 5 estaciones", "planta", "destacada") +
        video("V2") + video("V3") + "</ul>";
      principal += '<h3 class="sub">Personajes del caso <small>Toquen a alguien para entrevistarlo</small></h3><div class="elenco">' + ["rosa", "marcos", "lupita", "donchuy", "paty", "beto", "ana", "salazar"].map(function (p) {
        var P = C.personajes[p], conf = s.confianza[p] != null ? s.confianza[p] : D.personajes[p].confianza, hablaron = (s.chats[p] || []).length > 0;
        return '<button class="pj-btn' + (hablaron ? " hablado" : "") + '" data-accion="chat:' + p + '" style="--pj:' + P.look.camisa + '"><span class="pj-retrato"><svg viewBox="20 20 160 180" aria-hidden="true">' + A.personaje(p, { gafete: false }) + '</svg></span><b>' + P.nombre + "</b><span>" + P.rol + "</span>" +
          (hablaron ? '<em class="pj-estado">Ya hablaron</em>' : "") +
          (fac ? '<i class="conf" title="Confianza">' + "●".repeat(conf) + "○".repeat(Math.max(0, 4 - conf)) + "</i>" : "") + "</button>";
      }).join("") + "</div>";
    } else if (etapa === "dm") {
      principal += '<ul class="filas">' + fila("lista", "Laboratorio del adhesivo", "Pareto en cascada, ventana de tiempo abierto y estratificación por turno.", (s.adh && s.adh.visto ? "en curso" : ""), "adh:par", "destacada") + "</ul>";
    } else if (etapa === "analyze") {
      var cz = s.causa || {};
      principal += '<ul class="filas">' + fila("lista", "Tablero de causa raíz", "Ishikawa y 5 porqués armados con evidencia. Una causa sin evidencia no cuenta.", cz.validado ? (cz.validado.raiz ? "causa raíz demostrada" : "validado") : "", "causa:tablero", "destacada") +
        fila("lista", "Pruebas A/B del adhesivo", "¿Tiempo abierto o lote de vinil? Separen señal de ruido.", "", "adh:ab") + "</ul>";
    } else if (etapa === "ic") {
      var czf = (s.causa || {}).final;
      principal += '<ul class="filas">' + video("V5") + fila("lista", "Decisiones con medidores", "Contención, acción correctiva, piloto y control: cada opción mueve dinero, días, confianza de Aurora y riesgo.", czf ? "final " + czf : "", "causa:decisiones", "destacada") +
        fila("lista", "Piloto y semanas de control", "Revelen las semanas una por una. ¿Cuándo se puede cerrar?", "", "adh:pil") + "</ul>";
    } else if (etapa === "cierre") {
      var r = rutaSugerida();
      principal += '<ul class="filas">' + fila("play", "V6 · El final de su ruta", "Según sus decisiones de hoy, su final sugerido es " + r.final + ". El facilitador puede elegir otro.", "20 s", "final:" + r.final, "destacada") +
        fila("lista", "Resumen del equipo", "Lo que observaron, lo que decidieron y las evidencias que juntaron.", "", "resumen") + "</ul>";
      if (fac) principal += '<h3 class="sub">Otros finales <small>Solo facilitador</small></h3><div class="finales">' + ["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8"].map(function (c) { return '<button class="btn chico" data-accion="final:' + c + '">' + c + " · " + C.consecuencias[c].titulo + "</button>"; }).join("") + "</div>";
    }
    if (EVS[etapa]) {
      var n = EVS[etapa].filter(function (e) { return s.expediente.indexOf(e) >= 0; }).length;
      var evs = '<h3 class="sub">Evidencias de esta etapa <small>' + n + " de " + EVS[etapa].length + '</small></h3><div class="evs">' + EVS[etapa].map(function (e) {
        var tiene = s.expediente.indexOf(e) >= 0;
        return '<button class="ev-mini' + (tiene ? " tiene" : "") + '" data-accion="' + (tiene ? "ev:" + e : (fac ? "dar:" + e : "nada")) + '"' + (!tiene && !fac ? ' aria-disabled="true"' : "") + '><b>' + e + "</b><span>" + (tiene || fac ? C.evidencias[e].titulo : "La entrega el facilitador") + "</span>" + (!tiene && fac ? "<em>Entregar</em>" : "") + "</button>";
      }).join("") + "</div>";
      if (principal) lateral += evs; else principal += evs;
    }
    if (CHIPS[etapa]) lateral += '<h3 class="sub">Pregúntenle al coach</h3><div class="chips">' + CHIPS[etapa].map(function (q) { return '<button class="chip" data-accion="coach:' + esc(q) + '">' + esc(q) + "</button>"; }).join("") + "</div>";
    if (sig) principal += '<div class="etapa-sig"><span>Cuando terminen</span><button class="btn" type="button" onclick="var c=document.querySelector(\'.dia [data-etapa=&quot;' + sig.id + '&quot;]\');if(c){c.click();document.querySelector(\'.dia\').scrollIntoView({block:\'start\'});}">Seguir a ' + sig.h + " · " + sig.n + "</button></div>";
    var cab = '<header class="etapa-cab"><div class="etapa-id"><span class="etapa-num">Etapa ' + (idx + 1) + " de " + ETAPAS.length + " · " + E.h + "</span><h2>" + E.n + "</h2>" + dmaic(idx) + "</div>" +
      '<div class="etapa-ahora"><p class="ahora"><b>Ahora</b>' + (g.ahora || "") + "</p>" + (g.entrega ? '<p class="entrega"><b>Entregable</b>' + g.entrega + "</p>" : "") + "</div>" +
      (g.paso ? '<button class="btn prim etapa-paso" data-accion="' + esc(etapa === "cierre" ? "final:" + rutaSugerida().final : g.paso) + '"><small>Siguiente paso</small>' + (etapa === "cierre" ? "Ver su final · V6" : g.pasoTxt) + "</button>" : "") + "</header>";
    $("#etapa").innerHTML = cab + '<div class="etapa-cuerpo' + (lateral ? "" : " sin-lateral") + '"><div class="etapa-main">' + principal + "</div>" + (lateral ? '<aside class="etapa-lateral">' + lateral + "</aside>" : "") + "</div>";
  }

  /* ---------- Acciones ---------- */
  function accion(a) {
    var i = a.indexOf(":"), k = i < 0 ? a : a.slice(0, i), v = i < 0 ? "" : a.slice(i + 1);
    if (k === "video") { if (v === "V2") window.DM_PLANTA.abrir({ tour: true }); else window.DM_CINE.reproducir(v); }
    else if (k === "chat") abrirChat(v);
    else if (k === "coach") { abrirChat("coach"); setTimeout(function () { enviar(v); }, 350); }
    else if (k === "planta") window.DM_PLANTA.abrir({});
    else if (k === "gemba") window.DM_GEMBA.abrir({});
    else if (k === "adh") window.DM_ADH.abrir(v || undefined);
    else if (k === "causa") window.DM_CAUSA.abrir({ vista: v || "tablero" });
    else if (k === "ej1") { window.DM_CINE.reproducir("V4", { soloEjercicio: true }); }
    else if (k === "ev") verEvidencia(v);
    else if (k === "dar") { registrarEv([v]); pintarEtapa(); }
    else if (k === "final") window.DM_CINE.reproducir("V6", { final: v });
    else if (k === "resumen") resumen();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-accion]"); if (b) { e.preventDefault(); accion(b.dataset.accion); }
  });

  /* ---------- Expediente ---------- */
  /* Tablero de evidencias: una columna por momento del día en que se consiguen. */
  var EXP_GRUPOS = [
    { n: "Apertura y gemba", ids: null }, { n: "Define y Measure", ids: EVS.dm }, { n: "Analyze", ids: EVS.analyze },
    { n: "Improve y Control", ids: EVS.ic }, { n: "Cierre", ids: EVS.cierre }
  ];
  function pintarExpediente() {
    var s = estado(), todas = Object.keys(C.evidencias), usadas = [];
    EXP_GRUPOS.forEach(function (g) { if (g.ids) usadas = usadas.concat(g.ids); });
    var n = s.expediente.length, total = todas.length;
    var h = '<div class="exp-avance" style="--p:' + (n / total).toFixed(3) + '"><b>' + n + '<small> de ' + total + '</small></b><span>evidencias en el expediente</span><i aria-hidden="true"></i></div>';
    h += EXP_GRUPOS.map(function (g) {
      var ids = g.ids || todas.filter(function (e) { return usadas.indexOf(e) < 0; });
      var tienen = ids.filter(function (e) { return s.expediente.indexOf(e) >= 0; }).length;
      return '<section class="exp-grupo"><h3>' + g.n + "<small>" + tienen + " de " + ids.length + '</small></h3><div class="exp-cartas">' + ids.map(function (e) {
        var tiene = s.expediente.indexOf(e) >= 0, E = C.evidencias[e];
        return '<button class="ev-card' + (tiene ? "" : " bloq") + '" data-accion="' + (tiene ? "ev:" + e : (fac ? "dar:" + e : "nada")) + '"' + (!tiene && !fac ? ' aria-disabled="true"' : "") + "><b>" + e + "</b><span>" + (tiene || fac ? E.titulo : "Aún no la tienen") + "</span>" +
          (tiene ? '<small class="ev-origen">' + E.origen + "</small>" : (fac ? '<em>Entregar</em>' : "")) + "</button>";
      }).join("") + "</div></section>";
    }).join("");
    $("#exp-lista").innerHTML = h;
  }
  function verEvidencia(e) {
    var E = C.evidencias[e], k = Object.keys(C.evidencias).indexOf(e) + 1;
    modal('<article class="tarjeta-ev"><header><b>' + e + "</b><span>" + E.titulo + '</span><small>Evidencia ' + k + " de " + Object.keys(C.evidencias).length + "</small></header><p class='origen'><b>Origen</b>" + E.origen + '</p><div class="ev-cuerpo"><p>' + E.texto + "</p></div>" +
      '</article><div class="acciones"><button class="btn prim" data-cerrar>Cerrar</button></div>');
  }

  /* ---------- Modal ---------- */
  function modal(html, alMontar) {
    var m = $("#modal"); m.querySelector(".modal-caja").innerHTML = html; m.classList.add("ver");
    m.querySelectorAll("[data-cerrar]").forEach(function (b) { b.onclick = cerrarModal; });
    if (alMontar) alMontar(m.querySelector(".modal-caja"));
    var f = m.querySelector("input,textarea,button"); if (f) f.focus();
  }
  function cerrarModal() { $("#modal").classList.remove("ver"); }
  $("#modal").addEventListener("click", function (e) { if (e.target.id === "modal") cerrarModal(); });

  /* ---------- Chat ---------- */
  function abrirChat(pid) {
    var P = C.personajes[pid]; if (!P) return;
    chatPid = pid;
    var s = estado(); s.chats[pid] = s.chats[pid] || [];
    var ch = $("#chat"); ch.style.setProperty("--pj", P.look.camisa); ch.style.setProperty("--pj-nombre", JSON.stringify(P.nombre)); ch.classList.toggle("es-coach", pid === "coach");
    $("#chat-cab").innerHTML = '<span class="chat-retrato"><svg viewBox="20 20 160 180" class="chat-avatar" aria-hidden="true">' + A.personaje(pid, { gafete: false, expr: animo(pid) }) + '</svg></span><div class="chat-quien"><span class="chat-etq">' + (pid === "coach" ? "Coach" : "Entrevista 1x1") + "</span><b>" + P.nombre + "</b><span>" + P.rol + "</span>" +
      (pid !== "coach" ? '<i class="conf" id="chat-conf"></i>' : "") + '</div><button class="cerrar-x" data-cerrar-chat aria-label="Cerrar la entrevista">×</button>';
    $("#chat-cab [data-cerrar-chat]").onclick = cerrarChat;
    var log = $("#chat-log"); log.innerHTML = "";
    if (!s.chats[pid].length) {
      var pista = pid === "coach" ? "Pregúntenme de herramientas o del caso. Les voy a guiar, no a dar la respuesta." :
        "Escriban su pregunta como se la harían en planta. " + P.nombre + " responde según lo que sabe… y según cómo le pregunten.";
      log.innerHTML = '<div class="chat-intro"><b>' + (pid === "coach" ? "Su coach está lista" : "Empiecen la entrevista") + "</b><p>" + pista + "</p>" + (pid === "coach" ? "" : '<p class="chat-tip">Pregunten abierto, sin culpar: «¿Qué ve usted en su estación?» funciona mejor que «¿Fue el operador?».</p>') + "</div>";
    } else s.chats[pid].forEach(function (m) { burbujaChat(m.de, m.t, m.extra, true); });
    pintarConf();
    $("#chat").classList.add("ver"); document.body.classList.add("con-chat");
    $("#chat-in").value = ""; setTimeout(function () { $("#chat-in").focus(); }, 200);
    $("#chat-sug").innerHTML = pid === "coach" ? (CHIPS[etapa] || []).slice(0, 3).map(function (q) { return '<button class="chip" data-sug="' + esc(q) + '">' + esc(q) + "</button>"; }).join("") : "";
    $$("#chat-sug [data-sug]").forEach(function (b) { b.onclick = function () { enviar(b.dataset.sug); }; });
  }
  function cerrarChat() { V.detener(); $("#chat").classList.remove("ver"); document.body.classList.remove("con-chat"); chatPid = null; pintarEtapa(); }
  /* Estado de ánimo visible en el retrato: la confianza se nota en la cara, no en un número. */
  function animo(pid) {
    if (pid === "coach" || !D.personajes[pid]) return "neutral";
    var s = estado(), n = s.confianza[pid] != null ? s.confianza[pid] : D.personajes[pid].confianza;
    return n >= 3 ? "neutral" : n === 2 ? "serio" : "preocupado";
  }
  function pintarConf() {
    var c = $("#chat-conf"); if (!c || !chatPid) return;
    var s = estado(), n = s.confianza[chatPid] != null ? s.confianza[chatPid] : D.personajes[chatPid].confianza;
    var av = $(".chat-avatar"); if (av && !av.classList.contains("habla")) { var ex = animo(chatPid); if (av.getAttribute("data-expr") !== ex) { av.innerHTML = A.personaje(chatPid, { gafete: false, expr: ex }); av.setAttribute("data-expr", ex); } }
    c.innerHTML = fac ? "Confianza " + "●".repeat(n) + "○".repeat(Math.max(0, 4 - n)) : "";
  }
  function burbujaChat(de, t, extra, silencio) {
    var log = $("#chat-log"), intro = log.querySelector(".chat-intro"); if (intro) intro.remove();
    var d = document.createElement("div"); d.className = "msg " + (de === "yo" ? "yo" : "pj");
    if (de !== "yo" && C.personajes[de]) d.setAttribute("data-nombre", C.personajes[de].nombre);
    d.innerHTML = '<p>' + esc(t) + "</p>" + (extra || "");
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  async function enviar(texto) {
    texto = (texto || "").trim(); if (!texto || !chatPid || ocupado) return;
    ocupado = true; $("#chat-in").value = "";
    var pid = chatPid, s = estado();
    burbujaChat("yo", texto); s.chats[pid].push({ de: "yo", t: texto });
    var r = MO.responder(pid, texto, s, { facilitador: fac });
    // Señales de ruta
    var a = MO.analizar(texto);
    if (r.culpa && (a.temas.beto || /beto|operador|rosa/.test(a.norm))) s.flags.culpa = (s.flags.culpa || 0) + 1;
    if ((a.temas.vinil || a.temas.proveedor) && /cambi(ar|emos|amos|en\b)|regres(ar|emos|amos|en\b)|otro proveedor/.test(a.norm) && !/no cambi/.test(a.norm)) s.flags.vinil = (s.flags.vinil || 0) + 1;
    // Pensando…
    var log = $("#chat-log"), pz = document.createElement("div"); pz.className = "msg pj pensando";
    pz.innerHTML = '<span class="puntos"><i></i><i></i><i></i></span>' + (fac ? '<ol class="traza"></ol>' : "");
    log.appendChild(pz); log.scrollTop = log.scrollHeight;
    var ol = pz.querySelector(".traza");
    for (var i = 0; i < r.piensa.length; i++) {
      if (ol) { var li = document.createElement("li"); li.textContent = r.piensa[i]; ol.appendChild(li); log.scrollTop = log.scrollHeight; }
      await new Promise(function (ok) { setTimeout(ok, fac ? 380 : 240); });
    }
    await new Promise(function (ok) { setTimeout(ok, 300 + Math.min(900, texto.length * 8)); });
    var traza = fac ? '<details class="traza-d"><summary>Cómo lo pensó</summary><ol>' + r.piensa.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ol></details>" : "";
    pz.remove();
    var av = $(".chat-avatar");
    for (var j = 0; j < r.frags.length; j++) {
      var f = r.frags[j], extra = "";
      if (j === r.frags.length - 1) {
        if (r.ev.length) extra += '<p class="nota-ev">Les entregó ' + r.ev.map(function (e) { return '<button class="lnk" data-accion="ev:' + e + '">' + e + " · " + C.evidencias[e].titulo + "</button>"; }).join(", ") + "</p>";
        if (r.sugerir) extra += '<p class="nota-sug">Quizá lo sepa: <button class="lnk" data-accion="chat:' + r.sugerir + '">' + C.personajes[r.sugerir].nombre + "</button></p>";
        if (r.lectura) extra += '<p class="lectura">' + esc(r.lectura) + "</p>";
        extra += traza;
      }
      burbujaChat(pid, f.t, extra); s.chats[pid].push({ de: pid, t: f.t, extra: extra });
      if (av) av.classList.add("habla");
      await V.decir(f.id, f.t, pid);
      if (av) av.classList.remove("habla");
      if (chatPid !== pid) break;
    }
    if (!r.frags.length) { burbujaChat(pid, "…", traza); }
    if (r.ev.length) aviso("Nueva evidencia: " + r.ev.join(", "));
    guardar(); pintarConf(); ocupado = false;
    if (chatPid === pid) $("#chat-in").focus();
  }
  $("#chat-form").addEventListener("submit", function (e) { e.preventDefault(); enviar($("#chat-in").value); });

  /* ---------- Resumen ---------- */
  function resumen() {
    var s = estado(), r = rutaSugerida();
    var h = "<h2>Resumen · " + esc(datos.actual) + "</h2>";
    h += "<h3>Ruta sugerida: " + r.final + " · " + C.consecuencias[r.final].titulo + "</h3><ul>" + r.razones.map(function (x) { return "<li>" + x[1] + "</li>"; }).join("") + "</ul>";
    h += "<h3>Evidencias (" + s.expediente.length + " de 18)</h3><p>" + s.expediente.sort().join(" · ") + "</p>";
    h += "<h3>Bitácora del gemba</h3>" + (s.gemba.notas.length ? "<ul>" + s.gemba.notas.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "<p>Sin observaciones todavía.</p>");
    h += "<h3>Lo que dijeron los personajes</h3>" + (s.bitacora.length ? "<ul>" + s.bitacora.map(function (b) { return '<li><span class="tag ' + b.tipo + '">' + (b.tipo === "H" ? "Hecho" : "Opinión") + "</span> " + esc(b.texto) + "</li>"; }).join("") + "</ul>" : "<p>Aún no entrevistan a nadie.</p>");
    if (s.criterio) h += "<h3>Criterio del piloto</h3><p>&lt; " + s.criterio.pct + "% en " + s.criterio.dias + " días · decisión ante el piloto 1: " + ({ analyze: "regresar a Analyze", marcha: "ajustar sobre la marcha", escalar: "escalar igual", meta: "ajustar la meta" }[s.pilotoDecision] || "pendiente") + "</p>";
    modal('<div class="resumen">' + h + '</div><div class="acciones"><button class="btn" onclick="window.print()">Imprimir</button><button class="btn prim" data-cerrar>Cerrar</button></div>');
  }

  /* ---------- Equipo ---------- */
  function pintarEquipo() {
    var s = estado();
    $("#equipo-nombre").textContent = datos.actual;
    $("#equipo-ev").textContent = s.expediente.length + " de 18";
    var be = $("#btn-exp"); if (be) be.style.setProperty("--ev", (s.expediente.length / 18).toFixed(3));
    var aud = V.totalAudios();
    $("#voz-estado").textContent = aud ? "Voces de ElevenLabs (" + aud + " audios)" : V.describir();
    pintarExpediente();
  }
  function elegirEquipo() {
    var nombres = Object.keys(datos.equipos);
    modal("<h2>Equipo</h2><p>Cada mesa guarda su propio avance en esta computadora.</p><div class='equipos'>" + nombres.map(function (n) {
      return '<button class="btn' + (n === datos.actual ? " prim" : "") + '" data-eq="' + esc(n) + '">' + esc(n) + "</button>";
    }).join("") + '</div><form class="fila-form" id="eq-form"><input id="eq-nuevo" placeholder="Nombre de un equipo nuevo" maxlength="30"><button class="btn">Crear</button></form>' +
      (fac ? '<p><button class="btn peligro" id="eq-reset">Borrar el avance de ' + esc(datos.actual) + "</button></p>" : "") + '<div class="acciones"><button class="btn" data-cerrar>Cerrar</button></div>',
      function (m) {
        m.querySelectorAll("[data-eq]").forEach(function (b) { b.onclick = function () { datos.actual = b.dataset.eq; guardar(); pintarEtapa(); cerrarModal(); aviso("Equipo activo: " + datos.actual); }; });
        m.querySelector("#eq-form").onsubmit = function (e) {
          e.preventDefault(); var n = m.querySelector("#eq-nuevo").value.trim(); if (!n) return;
          if (!datos.equipos[n]) datos.equipos[n] = nuevoEstado(); datos.actual = n; guardar(); pintarEtapa(); cerrarModal(); aviso("Equipo activo: " + n);
        };
        var r = m.querySelector("#eq-reset"); if (r) r.onclick = function () {
          if (confirm("¿Borrar todo el avance de " + datos.actual + "? No se puede deshacer.")) { datos.equipos[datos.actual] = nuevoEstado(); if (window.DM_REG) DM_REG.reiniciar(); guardar(); pintarEtapa(); cerrarModal(); }
        };
      });
  }

  /* ---------- Facilitador ---------- */
  function modoFac() {
    if (fac) { panelFac(); return; }
    modal('<h2>Modo facilitador</h2><p>Muestra la verdad oculta del caso, las claves y cómo piensa cada personaje. No lo proyecten frente a los equipos.</p><form id="pin-f" class="fila-form"><input id="pin" type="password" inputmode="numeric" placeholder="Clave" autocomplete="off"><button class="btn prim">Entrar</button></form><p class="ayuda" id="pin-msg"></p>',
      function (m) {
        m.querySelector("#pin-f").onsubmit = function (e) {
          e.preventDefault();
          if (m.querySelector("#pin").value === C.meta.pin_facilitador) { fac = true; document.body.classList.add("fac"); cerrarModal(); pintarEtapa(); pintarEquipo(); aviso("Modo facilitador activo"); $("#btn-fac").textContent = "Facilitador"; }
          else m.querySelector("#pin-msg").textContent = "Clave incorrecta. Está en la guía del facilitador de esta app (LEEME).";
        };
      });
  }
  function panelFac() {
    var B = C.biblia;
    var h = "<h2>Panel del facilitador</h2><div class='tabs-fac'>";
    h += "<details open><summary>La cadena causal (verdad oculta)</summary><table class='t'>" + B.cadena.map(function (r) { return "<tr><th>" + r[0] + "</th><td>" + r[1] + "</td></tr>"; }).join("") + "</table></details>";
    h += "<details><summary>Pistas falsas y trampas</summary><table class='t'>" + B.trampas.map(function (r) { return "<tr><th>" + r[0] + "</th><td>" + r[1] + "</td></tr>"; }).join("") + "</table></details>";
    h += "<details><summary>Números clave</summary><table class='t'>" + B.numeros.map(function (r) { return "<tr><th>" + r[0] + "</th><td>" + r[1] + "</td></tr>"; }).join("") + "</table></details>";
    h += "<details><summary>Decisiones de versión oficial (inconsistencias resueltas)</summary><table class='t'>" + C.canon.map(function (r) { return "<tr><th>" + r.tema + "</th><td>" + r.decision + "<small>" + r.fuente + "</small></td></tr>"; }).join("") + "</table></details>";
    var s = estado(), r = rutaSugerida();
    h += "<details><summary>Ruta de " + esc(datos.actual) + "</summary><p>Final sugerido: <b>" + r.final + "</b></p><ul>" + r.razones.map(function (x) { return "<li>" + x[1] + "</li>"; }).join("") + "</ul>" +
      "<p>Confianza: " + Object.keys(s.confianza).map(function (p) { return C.personajes[p].nombre + " " + s.confianza[p]; }).join(" · ") + "</p></details>";
    var sr = [];
    Object.keys(datos.equipos).forEach(function (eq) { (datos.equipos[eq].sinRespuesta || []).forEach(function (x) { sr.push({ eq: eq, pid: x.pid, texto: x.texto, duda: x.duda }); }); });
    h += "<details><summary>Preguntas sin buena respuesta (" + sr.length + ")</summary>" +
      (sr.length ? "<p class='ayuda'>Lo que los equipos preguntaron y el motor no supo contestar o tuvo que pedir aclaración. Cópialas y mándalas para agregar esas respuestas.</p><ul id='sr-lista'>" +
        sr.map(function (x) { return "<li><b>" + esc(C.personajes[x.pid].nombre) + "</b> · " + esc(x.texto) + (x.duda ? " <small>(pidió aclaración)</small>" : "") + " <small>· " + esc(x.eq) + "</small></li>"; }).join("") +
        "</ul><button class='btn chico' id='sr-copiar'>Copiar la lista</button>" : "<p>Ninguna por ahora.</p>") + "</details>";
    h += "</div><div class='acciones'><button class='btn prim' id='fac-vivo'>Sesión en vivo</button><button class='btn' id='fac-todas'>Entregar todas las evidencias</button><button class='btn' id='fac-salir'>Salir del modo facilitador</button><button class='btn prim' data-cerrar>Cerrar</button></div>";
    modal(h, function (m) {
      m.querySelector("#fac-vivo").onclick = function () { cerrarModal(); window.DM_VIVO.abrir(); };
      m.querySelector("#fac-todas").onclick = function () { registrarEv(Object.keys(C.evidencias)); pintarEtapa(); };
      var cp = m.querySelector("#sr-copiar");
      if (cp) cp.onclick = function () {
        var txt = sr.map(function (x) { return C.personajes[x.pid].nombre + ": " + x.texto; }).join("\n");
        try { navigator.clipboard.writeText(txt).then(function () { aviso("Lista copiada"); }); } catch (e) { prompt("Copia la lista:", txt); }
      };
      m.querySelector("#fac-salir").onclick = function () { fac = false; document.body.classList.remove("fac"); $("#btn-fac").textContent = "Modo facilitador"; cerrarModal(); pintarEtapa(); pintarEquipo(); };
    });
  }

  /* ---------- Arranque ---------- */
  function iniciar() {
    $(".dia").innerHTML = ETAPAS.map(function (e, i) {
      return '<button class="chev" data-etapa="' + e.id + '" style="--i:' + i + '"><span class="chev-h">' + e.h + "</span><b>" + e.n + "</b></button>";
    }).join("");
    $$(".dia .chev").forEach(function (b) { b.onclick = function () { etapa = b.dataset.etapa; pintarEtapa(); if (window.DM_REG) DM_REG.observar(); if (window.DM_SYNC) DM_SYNC.cambio(); }; });
    $("#btn-equipo").onclick = elegirEquipo;
    $("#btn-fac").onclick = modoFac;
    $("#btn-exp").onclick = function () { pintarExpediente(); $("#exp").classList.toggle("ver"); };
    $("#exp-cerrar").onclick = function () { $("#exp").classList.remove("ver"); };
    $("#btn-voz").onclick = function () {
      V.ajustes.mudo = !V.ajustes.mudo; this.setAttribute("aria-pressed", !V.ajustes.mudo); this.textContent = V.ajustes.mudo ? "Voz apagada" : "Voz encendida";
      if (V.ajustes.mudo) V.detener();
    };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if ($("#modal").classList.contains("ver")) cerrarModal(); else if (chatPid) cerrarChat(); } });
    $("#hero-panel").innerHTML = '<svg viewBox="0 0 182 220" aria-hidden="true">' + A.panel({ burbuja: true }) + "</svg>";
    /* Llegada desde la planta 3D: yellow.html abre el cuaderno en cuaderno.html#etapa=<id> */
    var mh = /(?:^|[#&])etapa=([a-z]+)/.exec(location.hash || ""), vino = false;
    if (mh && ETAPAS.some(function (e) { return e.id === mh[1]; })) { etapa = mh[1]; vino = true; }
    try { if (vino) sessionStorage.setItem("dm_desde_planta", "1"); else vino = sessionStorage.getItem("dm_desde_planta") === "1"; } catch (e) {}
    var bp = document.getElementById("btn-planta"); if (bp && vino) bp.hidden = false;
    pintarEtapa(); pintarEquipo();
  }

  var API = {
    estado: estado, guardar: guardar, registrarEv: registrarEv, abrirChat: abrirChat, rutaSugerida: rutaSugerida,
    facilitador: function () { return fac; },
    nombre: function () { return datos.actual; },
    alCerrarCine: function () { pintarEtapa(); }, alCerrarCausa: function () { pintarEtapa(); }, alCerrarAdhesivo: function () { pintarEtapa(); }, alCerrarGemba: function () { pintarEtapa(); }, alCerrarPlanta: function () { pintarEtapa(); }
  };
  window.DM_CINE.conectar(API); window.DM_PLANTA.conectar(API); window.DM_DOE.conectar(API); window.DM_TF.conectar(API); window.DM_HIS.conectar(API); window.DM_PIC.conectar(API); window.DM_DES.conectar(API); window.DM_AK.conectar(API); window.DM_GEMBA.conectar(API); window.DM_ADH.conectar(API); window.DM_CAUSA.conectar(API);
  /* Sincronización en vivo con el facilitador (solo si abrieron un enlace de sesión) */
  function pintarSync(st) {
    var p = document.getElementById("sync-pill"); if (!p) return;
    if (!st.activa || st.rol === "admin") { p.hidden = true; return; }
    p.hidden = false;
    var txt = st.red === "en vivo" ? (st.pendiente ? "Guardando…" : "En vivo · guardado") : st.red === "conectando" ? "Conectando…" : "Sin conexión · se reintenta";
    p.textContent = txt; p.className = "sync-pill " + (st.red === "en vivo" ? "ok" : st.red === "conectando" ? "" : "mal"); p.title = st.error || ("Sesión " + st.sesion);
  }
  /* Registro de la mesa (personas, bitácora y sellos): viaja con la misma sincronización */
  if (window.DM_REG) DM_REG.config({ caso: "yellow", conectar: false, mesa: function () { return datos.actual; }, estado: estado, etapa: function () { return etapa; } });
  DM_SYNC.alCambiarEstado(pintarSync);
  DM_SYNC.iniciarDesdeEnlace();
  DM_SYNC.conectarApp({
    estado: estado, nombre: function () { return datos.actual; }, etapa: function () { return etapa; }, registrarEv: registrarEv,
    adoptar: function (e) { datos.equipos[datos.actual] = e; guardar(); pintarEtapa(); aviso("Recuperamos el avance de " + datos.actual); }
  });
  var bk = document.getElementById("btn-ak"); if (bk) bk.onclick = function () { window.DM_AK.abrir(); };
  var bd = document.getElementById("btn-doe"); if (bd) bd.onclick = function () { window.DM_TF.hub(); };
  var bv = document.getElementById("btn-vivo"); if (bv) bv.onclick = function () { window.DM_VIVO.abrir(); };
  window.DM_ALCAMBIAR_VOCES = function () { try { pintarEquipo(); } catch (e) {} };
  iniciar();
})();
