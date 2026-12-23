/* Lo que el facilitador necesita del caso y que no cabe en la guía: el ranking para proyectar, el detalle de una mesa contra la clave,
   las preguntas que nadie supo contestar, los finales y las puertas a cada caso. Se cuelga de DM_TAB. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, RG = window.DM_REG, T = D.T, esc = TB.esc, $ = TB.$, $$ = TB.$$, C = window.DM_CASO, EV = window.DM_EVAL;
  function limpio(t) { return String(t == null ? "" : t).replace(/ · /g, ", ").replace(/ → /g, ", ").replace(/ — /g, ", ").replace(/[“”]/g, function (c) { return c === "“" ? "«" : "»"; }); }
  function nom(id) { return ((C.personajes || {})[id] || {}).nombre || id; }
  function lista(l, clase) { return "<ul" + (clase ? ' class="' + clase + '"' : "") + ">" + l.join("") + "</ul>"; }

  /* ---------- Ranking ---------- */
  /* Gana quien demostró más, no quien va más rápido: primero sellos puestos, luego puntos y al final evidencia. */
  function puestos() {
    var l = T.mesas.map(function (m) { var P = m.puntos || {}; return { m: m, sellos: m.sellos.filter(function (s) { return s.estado === "sellado"; }).length, puntos: P.total || 0, max: P.max || 0, evi: ((m.reg && m.reg.evidencias) || m.estado.expediente || []).length }; });
    l.sort(function (a, b) { return (b.sellos - a.sellos) || (b.puntos - a.puntos) || (b.evi - a.evi) || a.m.nombre.localeCompare(b.m.nombre, "es", { numeric: true }); });
    l.forEach(function (x, i) { var p = l[i - 1]; x.lugar = p && p.sellos === x.sellos && p.puntos === x.puntos && p.evi === x.evi ? p.lugar : i + 1; });
    return l;
  }
  function cuerpoRanking() {
    var l = puestos(); if (!l.length) return '<p class="ayuda">Todavía no hay mesas en la sesión.</p>';
    var conPuntos = l.some(function (x) { return x.max; });
    return '<ol class="rk">' + l.map(function (x) {
      return '<li class="rk-fila' + (x.lugar === 1 && x.sellos ? " primero" : "") + '"><b class="cifra rk-lugar">' + x.lugar + '</b><div class="rk-quien"><b>' + esc(x.m.nombre) + "</b><span>" + esc(x.m.personas.map(function (p) { return p.nombre.split(" ")[0]; }).join(", ") || "Sin personas registradas") + "</span></div>" +
        '<div class="rk-sellos" role="img" aria-label="' + x.sellos + ' de 7 sellos">' + x.m.sellos.map(function (s) { return "<i" + (s.estado === "sellado" ? ' class="si"' : "") + "></i>"; }).join("") + "<span>" + x.sellos + " de 7 sellos</span></div>" +
        (conPuntos ? '<div class="rk-num"><b class="cifra">' + x.puntos + "</b><span>de " + x.max + " puntos</span></div>" : "") + '<div class="rk-num"><b class="cifra">' + x.evi + "</b><span>evidencias</span></div></li>";
    }).join("") + '</ol><p class="ayuda">Cuentan primero los sellos, luego los puntos y al final la evidencia. La velocidad no suma.</p>';
  }
  D.accion("ranking", function () {
    D.abrirHoja({ clase: "centro ancha", titulo: "Ranking", html: D.cabHoja("Quién lleva más demostrado", "Se puede proyectar") + '<div class="hoja-cuerpo" id="hj-rk"></div>', alAbrir: function (h) { $("#hj-rk", h).innerHTML = cuerpoRanking(); }, repintar: function () { D.poner("hj-rk", cuerpoRanking()); } });
  });

  /* ---------- El camino que tomó la mesa: qué decidió distinto, qué corrigió y a qué final llega ---------- */
  /* Yellow sale de js/evaluacion.js (ruta). Green y Black, de sus decisiones y de js/kit/finales.js. Cada desvío: { que, final, corrige }.
     Regresa null si la mesa no ha mandado decisiones, y { falta: true } si no se puede leer el caso en esta computadora. */
  var FIN = null, RECTO = "Como el equipo real";
  import("../kit/finales.js").then(function (x) { FIN = x.FINALES; T.html = {}; D.pintar(); }).catch(function () {});
  function decisiones(m) {
    var caso = m.caso, reg = m.reg || {}, av = reg.avance || {}, G = traer("guion_" + caso), dg = ((reg.lleva || {}).green || {}).dec || {}, db = (av.black || {}).decisiones || {}, F = FIN && FIN[caso];
    return ((G && G.escenas) || []).map(function (e) {
      var x = caso === "black" ? db[e.id] || {} : dg[e.id] || {}, op = caso === "black" ? x.opcion : x.clave || (av["green.dec:" + e.id] ? (av["green.dec:" + e.id] === "como el equipo real" ? "real" : "otra") : "");
      var n = /^alt(\d)/.exec(op || ""), alt = n ? ((e.decision || {}).alternativas || [])[+n[1]] || null : null, des = n && F ? F.destino[e.id + "." + n[1]] : "";
      return { e: e, op: op || "", alt: alt, corrige: x.corrige || av["green.corrige:" + e.id] || "", final: des ? F.lista[des] : null };
    });
  }
  function camino(m) {
    if (m.caso === "yellow") {
      var s = m.estado || {}; if (!EV || !Object.keys(s).length) return null;
      var R = EV.ruta(s), c = s.corrige || {}, K = C.consecuencias || {}, tit = function (k) { return limpio((K[k] || {}).titulo || k); };
      var sin = R.razones.filter(function (x) { return x[0] !== "C8"; });
      return { recto: R.final === "C8", titulo: tit(R.final), texto: limpio((K[R.final] || {}).texto), leccion: "", hechas: 0, total: 0, tropiezos: [],
        vivos: sin.map(function (x) { return { que: limpio(x[1]), final: tit(x[0]) }; }), corregidos: (R.corregidas || []).map(function (x) { return { que: limpio(x[1]), final: tit(x[0]), corrige: c[x[0]] || "" }; }) };
    }
    if (!m.reg) return null;
    var L = decisiones(m), H = L.filter(function (x) { return x.op; }), falta = clave["guion_" + m.caso] === null || !FIN;
    if (!L.length) return falta ? { falta: true } : null; if (!H.length) return null;
    function uno(x) { return { que: x.e.titulo + ": " + (x.alt ? quita(x.alt.opcion) : "otro camino"), final: x.final ? x.final.titulo : "", corrige: x.corrige }; }
    var otros = H.filter(function (x) { return x.op !== "real"; }), cor = otros.filter(function (x) { return x.corrige; }), viv = otros.filter(function (x) { return !x.corrige && x.final; }), ult = viv[viv.length - 1];
    return { recto: !ult, titulo: ult ? ult.final.titulo : RECTO, texto: ult ? ult.final.texto : "", leccion: ult ? ult.final.leccion : "", hechas: H.length, total: L.length, falta: falta,
      vivos: viv.map(uno), corregidos: cor.map(uno), tropiezos: otros.filter(function (x) { return !x.corrige && !x.final; }).map(uno) };
  }
  /* El mismo contenido para «contra la clave» y para la hoja de certificación */
  function caminoHtml(K) {
    function l(t, L, f) { return L.length ? "<h4>" + t + "</h4>" + lista(L.map(f)) : ""; }
    return "<p><b>" + esc(K.titulo) + ".</b> " + esc(K.texto) + "</p>" + (K.leccion ? "<p><b>Lo que enseña.</b> " + esc(K.leccion) + "</p>" : "") + (K.total ? "<p>" + K.hechas + " de " + K.total + " decisiones tomadas.</p>" : "") +
      l("Desvíos sin corregir", K.vivos, function (x) { return "<li>" + esc(x.que) + (x.final ? "<small>Lleva a: " + esc(x.final) + "</small>" : "") + "</li>"; }) +
      l("Lo que corrigieron", K.corregidos, function (x) { return "<li>" + esc(x.que) + "<small>Escribieron: «" + esc(x.corrige) + "»</small></li>"; }) +
      l("Otro camino, sin cambiar el final", K.tropiezos, function (x) { return "<li>" + esc(x.que) + "</li>"; });
  }

  /* ---------- Una mesa contra la clave (Yellow) ---------- */
  var CONT = { aislar: "Aislar el material", insp100: "Inspección al 100%", responder: "Responder al cliente en 24 horas", avisar: "Avisar a las áreas", parar: "Parar la línea", culpable: "Buscar al culpable" };
  var PIL = { analyze: "regresaron a analizar", marcha: "ajustaron sobre la marcha", escalar: "escalaron igual", meta: "cambiaron la meta" };
  function contraClave(m) {
    if (m.caso !== "yellow") return claveProyecto(m);
    var s = m.estado || {}; if (!EV || !m.puntos) return "";
    var P = EV.puntos(s), R = EV.ruta(s), e1 = EV.ej1(s), con = s.contencion || [], g = s.gemba || {}, h = "", bloques = {}, F = (C.consecuencias || {})[R.final] || {};
    P.detalle.forEach(function (d) { (bloques[d.bloque] = bloques[d.bloque] || []).push(d); });
    function sec(t, sub, c) { h += '<details><summary>' + t + (sub ? "<small>" + sub + "</small>" : "") + '</summary><div class="cl-cont">' + c + "</div></details>"; }
    var K = camino(m); sec("El camino y su final", esc(limpio(F.titulo)), K ? caminoHtml(K) + (K.recto ? lista(R.razones.map(function (x) { return "<li>" + esc(limpio(x[1])) + "</li>"; })) : "") : "<p>La mesa todavía no decide nada.</p>");
    sec("Lo que ya demostró", P.base + " de " + P.detalle.length, Object.keys(bloques).map(function (b) { return "<h4>" + esc(b) + "</h4>" + lista(bloques[b].map(function (d) { return '<li class="' + (d.ok ? "si" : "no") + '">' + esc(limpio(d.txt)) + "</li>"; }), "cl-marcas"); }).join(""));
    sec("Contención", con.length ? con.length + (con.length === 1 ? " acción" : " acciones") : "Sin responder", con.length ? lista(con.map(function (c) { return '<li class="' + (c === "culpable" ? "no" : "") + '">' + esc(CONT[c] || c) + "</li>"; })) + (s.saber ? "<p>Lo que necesitan saber primero: «" + esc(s.saber) + "»</p>" : "") : "<p>La mesa todavía no la elige.</p>");
    sec("Hechos y opiniones de la junta", e1.resp ? e1.bien + " de 12 bien" : "Sin responder", e1.resp ? '<table class="cl-tabla"><thead><tr><th>Frase</th><th>La mesa</th><th>La clave</th></tr></thead><tbody>' + C.clave_ej1.map(function (k) {
      var v = (s.ej1 || {})[k.n] || {}, bien = v.t === k.tipo, T1 = { H: "Hecho", O: "Opinión" };
      return '<tr class="' + (!v.t ? "" : bien ? "si" : "no") + '"><td>' + k.n + ". " + esc(limpio(k.frase)) + "</td><td>" + (T1[v.t] || "Falta") + (v.s ? (v.s === "si" ? ", sirve" : ", no sirve") : "") + "</td><td>" + T1[k.tipo] + (k.sirve === false ? ", no sirve" : "") + "<small>" + esc(limpio(k.porque).replace(/^(Hecho|Opinión)[^.:]*[:.] ?/, "")) + "</small></td></tr>";
    }).join("") + "</tbody></table>" : "<p>La mesa todavía no clasifica las frases.</p>");
    var H = window.DM_HALLAZGOS || {}, fx = g.fichas || {}, vis = g.vistos || [];
    sec("Lo que vio en la planta", vis.length + " de " + (Object.keys(H).length || 11) + " puntos", (vis.length ? lista(vis.map(function (id) { var x = H[id] || {}, f = fx[id] || {}, T2 = { H: "hecho", O: "opinión", S: "supuesto" }; return "<li><b>" + esc(limpio(x.titulo || id)) + "</b>" + (x.real ? "" : ", pista falsa") + (f.tipo ? '. Lo que oyó lo marcó como <span class="' + (f.tipo === x.tipo ? "si" : "no") + '">' + T2[f.tipo] + "</span>" + (f.tipo === x.tipo ? "" : ", y es " + T2[x.tipo]) : "") + (f.porque ? ". «" + esc(f.porque) + "»" : "") + "</li>"; })) : "<p>Todavía no observa ningún punto.</p>"));
    var chats = s.chats || {}, quien = Object.keys(chats).filter(function (p) { return (chats[p] || []).some(function (x) { return x.de === "yo"; }); });
    sec("Lo que preguntó", quien.length ? quien.length + (quien.length === 1 ? " persona" : " personas") : "Nada todavía", quien.length ? quien.map(function (p) {
      var cf = (s.confianza || {})[p]; return "<h4>" + esc(nom(p)) + (cf != null && p !== "coach" ? "<small>confianza " + Math.min(5, Math.max(0, cf)) + " de 5</small>" : "") + "</h4>" + lista(chats[p].filter(function (x) { return x.de === "yo"; }).map(function (x) { return "<li>" + esc(x.t) + "</li>"; }));
    }).join("") : "<p>Todavía no entrevista a nadie.</p>");
    if (s.criterio) sec("Piloto", "", "<p>Su criterio: menos de " + esc(s.criterio.pct) + "% en " + esc(s.criterio.dias) + " días. Ante el piloto que no cumplió: " + (PIL[s.pilotoDecision] || "todavía no deciden") + ".</p>");
    return '<section class="cl"><h3>Contra la clave<small>Solo la ves tú</small></h3>' + h + "</section>";
  }

  /* ---------- Una mesa contra la clave (Green y Black) ---------- */
  /* La clave sale de privado/: el guion del caso y las preguntas del laboratorio. Se lee una vez y se vuelve a pintar. */
  var clave = {}, pedida = {}, LETRA = { real: "Como el equipo real" };
  var PREG = { tf: ["tf_config", "q"], pic: ["pictograma", "preguntas"], des: ["desgaste", "preguntas"], doe: ["config", "q"], ak: ["ak_config", "q"] };
  function traer(n) {
    if (clave[n] !== undefined) return clave[n];
    if (!pedida[n]) { pedida[n] = 1; fetch("privado/" + n + ".json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) { clave[n] = j; T.html = {}; D.pintar(); }); }
    return null;
  }
  function quita(t) { return limpio(String(t == null ? "" : t).replace(/<[^>]+>/g, "")); }
  function tabla(cab, filas) { return '<table class="cl-tabla"><thead><tr>' + cab.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>" + filas.map(function (f) { return '<tr class="' + (f.c || "") + '">' + f.t.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"; }
  function claveProyecto(m) {
    var P = m.puntos, reg = m.reg; if (!P || !P.partes || !reg) return "";
    var caso = m.caso, av = reg.avance || {}, L = reg.lleva || {}, G = traer("guion_" + caso), esc1 = (G && G.escenas) || [], lab = ((L.lab || {})[caso]) || {}, h = "", s = av.black || {}, g = L.green || {};
    function sec(t, sub, c) { h += "<details><summary>" + t + (sub ? "<small>" + sub + "</small>" : "") + '</summary><div class="cl-cont">' + c + "</div></details>"; }
    var DEC = {}; decisiones(m).forEach(function (x) { DEC[x.e.id] = x; });
    function decision(id) { return (DEC[id] || {}).op; }
    function beto(id) { return caso === "black" ? (s.beto || {})[id] : av["green.beto:" + id]; }
    sec("Puntos", P.total + " de " + P.max, '<ul class="cl-puntos">' + P.partes.map(function (x) { return "<li><span>" + esc(x.nombre) + "<small>" + Math.min(x.van, x.de) + " de " + x.de + " " + esc(x.nota) + '</small></span><b class="cifra">' + x.puntos + "</b><i>de " + x.vale + "</i></li>"; }).join("") + "</ul>");
    var K = camino(m); if (K && K.titulo) sec("El camino y su final", esc(K.titulo), caminoHtml(K));
    var haz = P.partes.filter(function (x) { return x.lista; })[0]; if (haz) sec("Trabajo en la planta", haz.van + " de " + haz.de, lista(haz.lista.map(function (x) { return '<li class="' + (x[1] ? "si" : "no") + '">' + esc(x[0]) + "</li>"; }), "cl-marcas"));
    var con = esc1.filter(function (e) { return decision(e.id); }), igual = con.filter(function (e) { return decision(e.id) === "real"; }).length;
    sec("Decisiones", con.length ? igual + " de " + con.length + " como el equipo real" : "Ninguna todavía", !G ? "<p>Para ver el detalle hace falta la carpeta privado/ en esta computadora.</p>" : !con.length ? "<p>La mesa todavía no decide nada.</p>" : tabla(["Escena", "La mesa", "El equipo real"], con.map(function (e) {
      var op = decision(e.id), a = DEC[e.id].alt, r = (e.decision || {}).real || {};
      return { c: op === "real" ? "si" : "no", t: [e.n + ". " + esc(quita((e.decision || {}).pregunta)), op === "real" ? LETRA.real : esc(quita(a ? a.opcion : "Otro camino")) + (a ? "<small>" + esc(quita(a.que_habria_pasado)) + "</small>" : "") + (DEC[e.id].corrige ? "<small>Corrigieron: «" + esc(DEC[e.id].corrige) + "»</small>" : ""), esc(quita((r.que || {}).dato)) + "<small>" + esc(quita((r.por_que || {}).dato)) + "</small>"] };
    })));
    var bt = esc1.filter(function (e) { return beto(e.id); }), NB = { pregunta: "Le preguntaron", respuesta: "Le dieron la respuesta", regano: "Lo regañaron" }, nb = bt.filter(function (e) { return beto(e.id) === "pregunta"; }).length;
    if (bt.length) sec("Con Beto", nb + " de " + bt.length + " con pregunta", tabla(["Lo que dijo Beto", "La mesa", "La pregunta que lo ayuda"], bt.map(function (e) { var k = beto(e.id); return { c: k === "pregunta" ? "si" : "no", t: [e.n + ". " + esc(quita(e.beto.dice)), NB[k] || esc(k), esc(quita(e.beto.pregunta_que_lo_ayuda))] }; })));
    if (caso === "green" && g.entregas) {
      var en = esc1.map(function (e) { var l = (g.entregas[e.id] || []).map(function (v, i) { return v && (v.t || v.papel) ? "<li>" + esc(quita((e.expediente || [])[i])) + "<small>" + (v.t ? "«" + esc(v.t) + "»" : "Lo hicieron en papel") + "</small></li>" : ""; }).join(""); return l ? "<h4>" + e.n + ". " + esc(e.titulo) + "</h4><ul>" + l + "</ul>" : ""; }).join("");
      if (en) sec("Lo que escribieron", "", en);
    }
    window.DM_PUNTOS.LAB[caso].forEach(function (x) {
      var k = x[0], d = lab[k] || {}, pr = window.DM_PUNTOS.primeras(L.lab, caso, k), resp = d.resp || {}, prim = ((lab.prim || {})[k]) || {}; if (!pr.dadas && !Object.keys(resp).length) return;
      var c = traer(PREG[k][0]), qs = (c && c[PREG[k][1]]) || [], con2 = qs.filter(function (q) { return resp[q.id] !== undefined; }), otras = Object.keys(prim).filter(function (id) { return !qs.some(function (q) { return q.id === id; }); });
      sec("Laboratorio: " + esc(x[1].charAt(0).toLowerCase() + x[1].slice(1)), pr.bien + " de " + pr.dadas + " a la primera", (con2.length ? tabla(["Pregunta", "La mesa", "La clave"], con2.map(function (q) { var v = resp[q.id], a1 = prim[q.id]; return { c: v === q.c ? "si" : "no", t: [esc(quita(q.t)), esc(quita(q.o[v])) + (v === q.c && a1 === false ? "<small>La corrigió después de leer la explicación</small>" : ""), v === q.c ? "Igual" : esc(quita(q.o[q.c])) + "<small>" + esc(quita(q.e)) + "</small>"] }; })) : "") +
        (otras.length ? "<p>" + otras.filter(function (id) { return prim[id]; }).length + " de " + otras.length + " ejercicios del recorrido bien a la primera.</p>" : ""));
    });
    var H = lab.his; if (H && Object.keys(H.dec || {}).length) {
      var J = traer("historia"), Q = { buena: "Buena", media: "A medias", mala: "Mala" };
      sec("Laboratorio: decisiones con consecuencia", H.final ? "Final " + esc(H.final) : Object.keys(H.dec).length + " de 8", !J ? "<p>Falta privado/historia.json para ver el detalle.</p>" : tabla(["Decisión", "La mesa", "Su porqué"], J.decisiones.filter(function (d) { return H.dec[d.id]; }).map(function (d) { var v = H.dec[d.id], o = d.opciones.filter(function (z) { return z.id === v.op; })[0] || {}; return { c: v.q === "mala" ? "no" : v.q === "buena" ? "si" : "", t: [esc(quita(d.titulo)), esc(quita(o.txt)) + "<small>" + (Q[v.q] || "") + "</small>", "«" + esc(v.por) + "»<small>Evidencia: " + esc(v.evi) + "</small>"] }; })));
    }
    return '<section class="cl"><h3>Contra la clave<small>Solo la ves tú</small></h3>' + h + "</section>";
  }

  /* ---------- Preguntas que nadie supo contestar ---------- */
  function sinRespuesta() { var l = []; T.mesas.forEach(function (m) { ((m.estado || {}).sinRespuesta || []).forEach(function (x) { l.push({ mesa: m.nombre, pid: x.pid, texto: x.texto, duda: x.duda }); }); }); return l; }
  D.accion("sin-respuesta", function () {
    var l = sinRespuesta(), h = l.length ? "<p>Las mesas las escribieron y el personaje no supo contestar o pidió que se la aclararan. Cópialas para agregar esas respuestas al caso.</p>" + '<ul class="sr">' + l.map(function (x) { return "<li><b>" + esc(nom(x.pid)) + "</b><span>" + esc(x.texto) + "</span><small>" + esc(x.mesa) + (x.duda ? ". Pidió aclaración" : "") + "</small></li>"; }).join("") + '</ul><div class="acciones"><button class="bt prim" id="sr-copiar">Copiar la lista</button></div>' : "<p>Ninguna por ahora. Aparecen aquí cuando una mesa de Yellow escribe una pregunta que el personaje no entiende.</p>";
    D.abrirHoja({ clase: "centro", titulo: "Preguntas sin respuesta", html: D.cabHoja("Preguntas sin respuesta", "Entrevistas de Yellow") + '<div class="hoja-cuerpo">' + h + "</div>", alAbrir: function (hj) {
      var b = $("#sr-copiar", hj); if (b) b.onclick = function () { var t = l.map(function (x) { return nom(x.pid) + ": " + x.texto; }).join("\n"); try { navigator.clipboard.writeText(t).then(function () { b.textContent = "Lista copiada"; }, function () { D.aviso("El navegador no dejó copiar. Selecciona la lista y usa Ctrl+C.", "alerta"); }); } catch (e) { D.aviso("El navegador no dejó copiar. Selecciona la lista y usa Ctrl+C.", "alerta"); } };
    } });
  });

  /* ---------- Los finales de los tres niveles ---------- */
  D.accion("finales", function () {
    if (T.proyecta) { D.aviso("Deja de proyectar para ver los finales", "alerta"); return; }
    var N = { yellow: "Yellow", green: "Green", black: "Black" }, niv = N[D.casoActual()] ? D.casoActual() : "yellow";
    function cuerpo() {
      var toca = {}; T.mesas.forEach(function (m) { if (m.caso !== niv) return; var K = camino(m); if (K && K.titulo) (toca[K.titulo] = toca[K.titulo] || []).push(m.nombre); });
      function li(t, x, l, pie, bien) { return "<li" + (bien ? ' class="bien"' : "") + "><h3>" + esc(t) + "</h3>" + (x ? "<p>" + esc(x) + "</p>" : "") + (l ? "<p><b>Lo que enseña.</b> " + esc(l) + "</p>" : "") + (toca[t] ? '<p class="fin-toca">Hoy le toca a ' + esc(toca[t].join(", ")) + "</p>" : "") + pie + "</li>"; }
      if (niv === "yellow") return '<ol class="fin">' + Object.keys(C.consecuencias).map(function (k) { var x = C.consecuencias[k]; return li(limpio(x.titulo), limpio(x.texto), "", '<a class="bt chico" href="yellow.html?fac&final=' + k + '" target="_blank" rel="opener">Pasarlo en la planta</a>', k === "C8"); }).join("") + "</ol>";
      if (!FIN) return "<p>No se pudieron leer los finales de este nivel.</p>";
      var L = FIN[niv].lista; return '<ol class="fin">' + li(RECTO, "La mesa llegó sin desvíos pendientes. Lo que se certifica es que lo sepan explicar.", "", "", true) + Object.keys(L).map(function (k) { return li(L[k].titulo, L[k].texto, L[k].leccion, "", false); }).join("") + '</ol><p class="ayuda">Son supuestos del curso, para enseñar. Ninguno ocurrió en el proyecto real.</p>';
    }
    D.abrirHoja({ clase: "centro ancha", titulo: "Los finales", html: D.cabHoja("Los finales", "Cada mesa llega al que le toca por sus decisiones, y puede corregir el rumbo", '<div class="tb-vistas claro" role="group" aria-label="Nivel">' + Object.keys(N).map(function (k) { return '<button type="button" data-fn="' + k + '">' + N[k] + "</button>"; }).join("") + "</div>") + '<div class="hoja-cuerpo" id="hj-fin"></div>', alAbrir: function (h) {
      function monta() { $("#hj-fin", h).innerHTML = cuerpo(); $$("[data-fn]", h).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-fn") === niv); }); }
      $$("[data-fn]", h).forEach(function (b) { b.onclick = function () { niv = b.getAttribute("data-fn"); monta(); }; }); monta();
    } });
  });

  /* ---------- Las puertas a cada caso ---------- */
  function puerta(href, t, s) { return '<a role="menuitem" href="' + href + '" target="_blank" rel="opener">' + t + "<small>" + s + "</small></a>"; }
  D.accion("casos", function (b) {
    if (T.menu && T.menuDe === b) { D.cerrarMenu(true); return; }
    var n = sinRespuesta().length;
    D.menu(puerta("yellow.html?fac", "Yellow, con el reloj en tus manos", "Pausa la planta, cambia de turno y mira cómo piensa cada persona") + puerta("green.html", "Green", "La visera que suena") + puerta("black.html", "Black", "El gasket que se mueve") + puerta("laboratorio.html", "El laboratorio de datos", "Los análisis completos de Green y Black") +
      '<hr><button role="menuitem" data-a="finales">Los finales<small>A dónde lleva cada camino, en los tres niveles</small></button><button role="menuitem" data-a="sin-respuesta">Preguntas sin respuesta<small>' + (n ? n + (n === 1 ? " pregunta" : " preguntas") + " de las mesas" : "Ninguna por ahora") + "</small></button><hr>" +
      puerta("cuaderno.html", "El cuaderno anterior", "Respaldo para una laptop que no pueda abrir la planta en 3D"), b);
  });

  D.contraClave = contraClave; D.camino = camino; D.caminoHtml = caminoHtml; D.ranking = puestos;
})();
