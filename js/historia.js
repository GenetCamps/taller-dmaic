/* Historia ramificada del caso «La visera que suena» (termoformado, cliente Aurora).
   «No es un videojuego»: ocho decisiones de planta (D1 a D8) que llevan a nueve finales (F1 a F9)
   según la calidad de lo decidido. Cada decisión pide el registro del papel: hipótesis, evidencia, decisión y porqué.
   Los textos, las consecuencias y las cifras viven en historia.json (repositorio privado o carpeta «privado/»).
   Este archivo no contiene cifras ni textos reales del caso. */
(function () {
  var SY = window.DM_SYNC, app = null, el = null, CFG = null, msg = "";
  var H = {}, fase = "intro", ultimaCons = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s) { return el.querySelector(s); }
  function estadoApp() { return (app && app.estado()) || {}; }

  /* ---------- Datos ---------- */
  function leer(nombre) {
    return SY.leerCaso("casos/termoformado-p1/" + nombre).then(function (t) {
      if (t) return t;
      return fetch("privado/" + nombre, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
    });
  }
  function cargar() {
    if (CFG) return Promise.resolve(true);
    return leer("historia.json").then(function (t) {
      if (!t) { msg = "La historia del caso no está disponible. Abre el enlace de la sesión que te mandó el facilitador (los textos reales viven en un repositorio privado)."; return false; }
      try { CFG = JSON.parse(t); } catch (e) { msg = "El archivo de la historia está dañado."; return false; }
      return true;
    });
  }

  /* ---------- Estado ---------- */
  function iniciar() { return { dec: {}, cal: {}, borr: {}, actual: "D1", final: null, nivel: null, reint: 0, med: 0, ini: Date.now() }; }
  function guardar() { if (app) { var s = app.estado(); s.his = H; app.guardar(); } }
  function ids() { return CFG.decisiones.map(function (d) { return d.id; }); }
  function porId(id) { return CFG.decisiones.filter(function (d) { return d.id === id; })[0]; }
  function opcion(d, oid) { return d.opciones.filter(function (o) { return o.id === oid; })[0]; }
  function recursos() {
    var r = JSON.parse(JSON.stringify(CFG.recursos_inicio));
    Object.keys(H.dec).forEach(function (id) { var o = opcion(porId(id), H.dec[id].op); if (!o) return; var e = o.efectos; r.dinero += e.dinero || 0; r.dias += e.dias || 0; r.conf += e.conf || 0; r.riesgo += e.riesgo || 0; });
    r.conf = Math.max(0, Math.min(100, r.conf)); r.riesgo = Math.max(0, Math.min(100, r.riesgo));
    return r;
  }
  function medias() { return Object.keys(H.cal).filter(function (k) { return H.cal[k] === "media"; }).length; }

  /* Pistas: dependen de lo que el equipo ya hizo en los laboratorios. Cada condición es una ruta en el estado
     («doe.conf»), con «!» para negar y «==» para comparar. Hay valores calculados: doe.bladder90, his.med, des.hecho, pic.hecho. */
  function valor(ruta) {
    var s = estadoApp(), neg = false, cmp = null;
    if (ruta.charAt(0) === "!") { neg = true; ruta = ruta.slice(1); }
    if (ruta.indexOf("==") > 0) { var p = ruta.split("=="); ruta = p[0]; cmp = p[1]; }
    var v;
    if (ruta === "doe.bladder90") v = !!(s.doe && s.doe.x && s.doe.x[4] > 0);
    else if (ruta === "his.med") v = medias() > 0;
    else if (ruta === "des.hecho") v = !!(s.des && s.des.hecho);
    else if (ruta === "pic.hecho") v = !!(s.pic && s.pic.hecho);
    else { v = s; ruta.split(".").forEach(function (k) { v = (v === undefined || v === null) ? undefined : v[k]; }); }
    if (cmp !== null) v = String(v) === cmp; else v = !!v && !(typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);
    return neg ? !v : v;
  }
  function cumple(lista) { return (lista || []).every(valor); }
  function pistas(d) { return (d.pistas || []).filter(function (p) { return (!p.si || cumple(p.si)) && (!p.no || p.no.every(function (r) { return !valor(r); })); }); }

  /* ---------- Vistas ---------- */
  function medidores() {
    var r = recursos(), E = CFG.etiquetas;
    function m(k, v, pct, cls, sufijo) { return '<div class="his-med ' + cls + '"><span>' + esc(E[k]) + '</span><b>' + v + (sufijo || "") + '</b><i><u style="width:' + pct + '%"></u></i></div>'; }
    return '<div class="his-hud" aria-label="Estado del caso">' + m("dinero", r.dinero, Math.min(100, r.dinero), "d", "K") + m("dias", r.dias, Math.min(100, r.dias * 1.2), "t") + m("conf", r.conf, r.conf, "c", "") + m("riesgo", r.riesgo, r.riesgo, "r", "") + "</div>";
  }
  function barraRuta() {
    return ids().map(function (id) {
      var d = H.dec[id], q = H.cal[id], cls = "his-paso" + (d ? " hecho q-" + q : "") + (id === H.actual && !H.final ? " actual" : "");
      return '<span class="' + cls + '" title="' + esc(porId(id).titulo) + '">' + id + "</span>";
    }).join('<em class="his-lin"></em>') + (H.final ? '<em class="his-lin"></em><span class="his-paso fin ' + CFG.finales[H.final].tipo + '">' + H.final + "</span>" : "");
  }
  function vIntro() {
    return '<section class="his-intro"><p class="his-sobre">Caso real · cliente Aurora</p><h2>' + esc(CFG.titulo) + "</h2>" + CFG.intro_html +
      '<p class="ayuda his-sup">' + esc("Las cifras de dinero, días, confianza y riesgo de cada opción son estimaciones del curso (supuesto). Son reales: el scrap, la meta, los efectos del DOE y la brecha térmica.") + "</p>" +
      '<div class="acciones"><button class="btn prim his-grande" data-a="empezar">' + (Object.keys(H.dec).length ? "Seguir con la decisión " + H.actual : "Empezar con la decisión D1") + "</button></div></section>";
  }
  function vDecision(d) {
    var b = (H.borr || {})[d.id] || {}, ps = pistas(d), n = ids().indexOf(d.id) + 1;
    var h = '<section class="his-dec" data-d="' + d.id + '"><header class="his-cab"><span class="his-num">' + d.id + '</span><div><small>' + esc(d.fase) + " · decisión " + n + " de " + ids().length + "</small><h2>" + esc(d.titulo) + "</h2></div></header>";
    h += '<div class="his-escena">' + d.escena_html + "</div>";
    h += '<div class="his-pistas"><h4>Lo que ya saben (según sus laboratorios)</h4>' + (ps.length ? ps.map(function (p) { return '<p class="his-pista"><i aria-hidden="true">i</i>' + esc(p.txt) + "</p>"; }).join("") : '<p class="ayuda">Todavía no hay pistas de sus laboratorios para esta decisión.</p>') + "</div>";
    h += '<div class="his-registro"><h4>Registro de la decisión (como en el papel)</h4>';
    h += '<label class="his-campo"><span>' + esc(CFG.plantilla_registro[0]) + '</span><textarea data-c="hip" rows="2" placeholder="Qué creemos que pasa…">' + esc(b.hip || "") + "</textarea></label>";
    h += '<label class="his-campo"><span>' + esc(CFG.plantilla_registro[1]) + '</span><textarea data-c="evi" rows="2" placeholder="Qué dato, prueba o laboratorio lo respalda…">' + esc(b.evi || "") + "</textarea></label>";
    h += '<fieldset class="his-ops"><legend>' + esc(CFG.plantilla_registro[2]) + "</legend>" + d.opciones.map(function (o) {
      return '<label class="opcion his-op"><input type="radio" name="his-op" value="' + o.id + '"' + (b.op === o.id ? " checked" : "") + '><span><b>' + o.id.toUpperCase() + ".</b> " + esc(o.txt) + "</span></label>";
    }).join("") + "</fieldset>";
    h += '<label class="his-campo"><span>' + esc(CFG.plantilla_registro[3]) + '</span><textarea data-c="por" rows="2" placeholder="Por qué esta y no otra…">' + esc(b.por || "") + "</textarea></label>";
    h += '<div class="acciones"><button class="btn prim his-grande" data-a="decidir" disabled>Tomar la decisión</button><span class="ayuda" id="his-falta"></span></div></div></section>';
    return h;
  }
  function chip(txt, cls) { return '<span class="his-chip ' + cls + '">' + txt + "</span>"; }
  function deltas(e) {
    var o = "";
    if (e.dinero) o += chip((e.dinero > 0 ? "+" : "−") + "$" + Math.abs(e.dinero) + "K", e.dinero > 0 ? "mal" : "ok");
    if (e.dias) o += chip((e.dias > 0 ? "+" : "−") + Math.abs(e.dias) + " días", e.dias > 0 ? "mal" : "ok");
    if (e.conf) o += chip((e.conf > 0 ? "+" : "−") + Math.abs(e.conf) + " confianza", e.conf > 0 ? "ok" : "mal");
    if (e.riesgo) o += chip((e.riesgo > 0 ? "+" : "−") + Math.abs(e.riesgo) + " riesgo", e.riesgo > 0 ? "mal" : "ok");
    return o;
  }
  function vCons() {
    var c = ultimaCons, d = porId(c.id), o = opcion(d, c.op), etq = { buena: "Decisión sólida", media: "Decisión a medias", mala: "Decisión que cierra la historia" };
    return '<section class="his-cons q-' + o.q + '"><p class="his-sobre">' + c.id + " · " + esc(d.titulo) + '</p><h2>' + etq[o.q] + '</h2><blockquote>' + esc(o.txt) + '</blockquote><p class="his-cons-txt">' + esc(o.cons) + '</p><div class="his-deltas">' + deltas(o.efectos) + "</div>" +
      '<div class="acciones"><button class="btn prim his-grande" data-a="sigue">' + (o.q === "mala" ? "Ver el final" : (c.id === ids()[ids().length - 1] ? "Ver el final" : "Siguiente decisión")) + "</button></div></section>";
  }
  function vFinal() {
    var F = CFG.finales[H.final], r = recursos(), buenos = Object.keys(H.cal).filter(function (k) { return H.cal[k] === "buena"; }).length;
    var h = '<section class="his-final ' + F.tipo + '"><p class="his-sobre">Final ' + H.final + (H.nivel ? " · " + H.nivel.toUpperCase() : "") + "</p><h2>" + esc(F.titulo) + "</h2>" + F.texto_html;
    if (H.nivel && F.niveles) h += '<p class="his-nivel ' + H.nivel + '">' + esc(F.niveles[H.nivel]) + "</p>";
    h += '<div class="his-leccion"><h4>Lección aprendida</h4><p>' + esc(F.leccion) + "</p></div>";
    h += '<div class="his-resumen"><div><b>' + r.dinero + 'K</b><span>gasto (supuesto)</span></div><div><b>' + r.dias + '</b><span>días</span></div><div><b>' + r.conf + '</b><span>confianza de Aurora</span></div><div><b>' + r.riesgo + '</b><span>riesgo de que regrese</span></div><div><b>' + buenos + "/" + ids().length + '</b><span>decisiones sólidas a la primera</span></div></div>';
    h += '<h4>Registro del equipo</h4><div class="tabla-scroll"><table class="t his-tabla"><thead><tr><th>#</th><th>Hipótesis</th><th>Evidencia</th><th>Decisión</th><th>Por qué</th><th>Calidad</th></tr></thead><tbody>';
    ids().forEach(function (id) { var x = H.dec[id]; if (!x) return; var d = porId(id), o = opcion(d, x.op); h += "<tr><th>" + id + "</th><td>" + esc(x.hip) + "</td><td>" + esc(x.evi) + "</td><td>" + esc(o.id.toUpperCase() + ". " + o.txt) + "</td><td>" + esc(x.por) + '</td><td><span class="his-q q-' + (H.cal[id] || o.q) + '">' + (H.cal[id] || o.q) + "</span></td></tr>"; });
    h += "</tbody></table></div>";
    h += '<div class="acciones">';
    if (F.tipo === "mal") h += '<button class="btn prim" data-a="volver">Volver a la decisión ' + ultimoId() + "</button>";
    h += '<button class="btn" data-a="reiniciar">Recorrer la historia desde el inicio</button><button class="btn" data-a="x">Cerrar</button></div></section>';
    return h;
  }
  function ultimoId() { var l = ids().filter(function (i) { return H.dec[i]; }); return l[l.length - 1] || "D1"; }

  function render() {
    $(".his-ruta").innerHTML = barraRuta(); var c = $(".his-cuerpo");
    $(".his-hudbox").innerHTML = medidores();
    if (fase === "intro") c.innerHTML = vIntro();
    else if (fase === "dec") c.innerHTML = vDecision(porId(H.actual));
    else if (fase === "cons") c.innerHTML = vCons();
    else c.innerHTML = vFinal();
    c.scrollTop = 0; enlazar();
    requestAnimationFrame(function () { c.classList.add("ent"); });
    c.classList.remove("ent"); setTimeout(function () { c.classList.add("ent"); }, 20);
  }

  /* ---------- Acciones ---------- */
  function validar() {
    var b = el.querySelector(".his-dec"); if (!b) return;
    var hip = b.querySelector('[data-c="hip"]').value.trim(), evi = b.querySelector('[data-c="evi"]').value.trim(), por = b.querySelector('[data-c="por"]').value.trim(), op = b.querySelector('input[name="his-op"]:checked');
    var falta = []; if (hip.length < 5) falta.push("hipótesis"); if (evi.length < 5) falta.push("evidencia"); if (!op) falta.push("decisión"); if (por.length < 5) falta.push("porqué");
    b.querySelector('[data-a="decidir"]').disabled = falta.length > 0;
    b.querySelector("#his-falta").textContent = falta.length ? "Falta: " + falta.join(", ") + "." : "";
    var id = b.dataset.d; H.borr = H.borr || {}; H.borr[id] = { hip: hip, evi: evi, por: por, op: op ? op.value : null }; guardar();
  }
  function decidir() {
    var b = el.querySelector(".his-dec"), id = b.dataset.d, d = porId(id), br = H.borr[id], o = opcion(d, br.op);
    H.dec[id] = { op: o.id, hip: br.hip, evi: br.evi, por: br.por, q: o.q, t: Date.now() };
    if (!H.cal[id]) H.cal[id] = o.q;
    H.med = medias(); ultimaCons = { id: id, op: o.id }; H.ultima = ultimaCons;
    if (o.q === "mala") { H.final = o.final; H.nivel = null; }
    else if (id === ids()[ids().length - 1]) { H.final = "F9"; var m = medias(); H.nivel = m === 0 ? "oro" : (m <= 2 ? "plata" : "bronce"); }
    else H.actual = ids()[ids().indexOf(id) + 1];
    fase = "cons"; guardar(); render();
  }
  function enlazar() {
    var c = $(".his-cuerpo");
    c.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () {
      var a = b.dataset.a;
      if (a === "empezar") { fase = "dec"; render(); validar(); }
      else if (a === "decidir") decidir();
      else if (a === "sigue") { fase = H.final ? "fin" : "dec"; render(); validar(); }
      else if (a === "volver") { var id = ultimoId(); H.reint = (H.reint || 0) + 1; delete H.dec[id]; H.final = null; H.nivel = null; H.actual = id; fase = "dec"; guardar(); render(); validar(); }
      else if (a === "reiniciar") { var cal = H.cal, re = (H.reint || 0) + 1; H = iniciar(); H.cal = cal; H.reint = re; fase = "intro"; guardar(); render(); }
      else if (a === "x") cerrar();
    }; });
    c.querySelectorAll(".his-dec textarea, .his-dec input").forEach(function (i) { i.oninput = i.onchange = validar; });
  }

  /* ---------- Shell ---------- */
  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "historia"; el.className = "his-root"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Historia con decisiones");
    el.innerHTML = '<header class="his-barra"><img src="img/daimay_blanco.png" alt="DAIMAY" class="barra-logo"><b>La visera que suena</b><span class="his-tag">Historia con decisiones</span><div class="v-acc"><button class="btn chico" data-x="1">Cerrar</button></div></header>' +
      '<div class="his-ruta" aria-label="Ruta de decisiones"></div><div class="his-hudbox"></div><div class="his-cuerpo"></div>';
    document.body.appendChild(el);
    el.querySelector("[data-x]").onclick = cerrar;
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("abierto")) cerrar(); });
  }
  function abrir() {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-his");
    $(".his-cuerpo").innerHTML = '<p class="v-vacio">Cargando el caso…</p>';
    cargar().then(function (ok) {
      if (!ok) { $(".his-cuerpo").innerHTML = '<div class="doe-aviso"><h3>No se pudo abrir la historia</h3><p>' + esc(msg) + "</p></div>"; return; }
      var s = estadoApp(); H = s.his && s.his.dec ? s.his : iniciar(); if (!H.borr) H.borr = {}; if (!H.cal) H.cal = {};
      ultimaCons = H.ultima || null;
      fase = H.final ? "fin" : (Object.keys(H.dec).length ? "dec" : "intro");
      render(); if (fase === "dec") validar();
    });
  }
  function cerrar() { if (el) { el.classList.remove("abierto"); document.body.classList.remove("con-his"); } }

  window.DM_HIS = { abrir: abrir, cerrar: cerrar, conectar: function (a) { app = a; },
    _t: { valor: valor, estado: function () { return H; } } };
})();
