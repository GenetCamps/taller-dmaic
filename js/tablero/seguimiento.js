/* Seguimiento por planta: cada persona entrega cuatro cosas de su 1x1 real y el facilitador da el visto bueno.
   Los datos pasan por DM_ALMACEN (js/tablero/almacen.js), así que dónde se guardan se puede cambiar sin tocar esta vista.
   Claves: 1x1/_lista (personas y día 1), 1x1/<id>/avance (lo escribe la persona), 1x1/<id>/respuesta (lo escribe el facilitador).
   Se cuelga de DM_TAB.seg. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, RG = window.DM_REG, AL = window.DM_ALMACEN, T = D.T, esc = TB.esc, $ = TB.$, $$ = TB.$$;
  var G = { lista: null, av: {}, rs: {}, sel: null, manual: false, pidiendo: false, nota: "", listo: false, cargando: null };
  var ICONO = { aprobada: "sellado", enviada: "pidio", devuelta: "devuelto", borrador: "pendiente" }, DICE = { aprobada: "aprobada", enviada: "espera tu visto bueno", devuelta: "le pediste más evidencia", borrador: "sin enviar" };
  var ENT = {}; TB.ENTREGAS.forEach(function (x) { ENT[x.id] = x; });

  /* ---------- Datos ---------- */
  function cargar() {
    if (G.cargando) return G.cargando;
    G.cargando = AL.listar("1x1/").then(function (ks) { return Promise.all(ks.map(function (k) { return AL.leer(k).then(function (v) { return [k, v]; }); })); }).then(function (pares) {
      var av = {}, rs = {}, lista = null;
      pares.forEach(function (x) { var k = x[0], v = x[1], m = /^1x1\/([^/]+)\/(avance|respuesta)$/.exec(k); if (!v) return; if (k === "1x1/_lista") lista = v; else if (m && m[2] === "avance") av[m[1]] = TB.avanceNormal(v); else if (m) rs[m[1]] = v; });
      G.av = av; G.rs = rs; G.lista = lista || { esquema: 1, inicio: TB.hoyISO(), personas: [], fuera: [], actualizado: 0 };
      G.lista.personas = G.lista.personas || []; G.lista.fuera = G.lista.fuera || [];
      casar(); G.listo = true; G.cargando = null; if (T.vista === "plantas") D.pintar();
    }).catch(function () { G.cargando = null; G.listo = true; G.lista = G.lista || { esquema: 1, inicio: TB.hoyISO(), personas: [], fuera: [] }; D.aviso("No se pudo leer el seguimiento guardado", "mal"); });
    return G.cargando;
  }
  function guardarLista() { G.lista.actualizado = Date.now(); return AL.escribir("1x1/_lista", G.lista); }
  /* Un avance que llega con una clave que no está en la lista: se casa por nombre y planta con quien aún no tiene avance, o entra como persona nueva. */
  function casar() {
    var L = G.lista, cambio = false;
    Object.keys(G.av).forEach(function (id) {
      if (L.fuera.indexOf(id) >= 0 || L.personas.some(function (p) { return p.id === id; })) return;
      var a = G.av[id], per = a.persona || {}, k = TB.idPersona(per.nombre, per.planta), hueco = L.personas.filter(function (p) { return !G.av[p.id] && TB.idPersona(p.nombre, p.planta) === k; })[0];
      if (!L.personas.length && !L.actualizado && TB.deISO(a.inicio)) L.inicio = a.inicio; /* la primera persona trae la fecha del día 1 */
      if (hueco) hueco.id = id; else L.personas.push({ id: id, nombre: per.nombre || "Sin nombre", planta: per.planta || "", mesa: per.mesa || "", caso: per.caso || "yellow" });
      cambio = true;
    });
    if (cambio) guardarLista();
  }
  function filas() {
    var ahora = Date.now();
    return G.lista.personas.map(function (p) { var a = G.av[p.id] || TB.avanceNuevo(p, G.lista.inicio); return { p: p, a: a, tiene: !!G.av[p.id], r: TB.resumen1x1(a, (G.rs[p.id] || {}).entregas, ahora) }; });
  }
  function cola() {
    var l = []; filas().forEach(function (f) { f.r.celdas.forEach(function (c) { if (c.estado === "enviada") l.push({ f: f, c: c }); }); });
    return l.sort(function (a, b) { return a.c.e.enviada - b.c.e.enviada; });
  }
  function elegir(id, ent, manual) { G.sel = id ? { id: id, ent: ent } : null; G.manual = !!manual; G.pidiendo = false; G.nota = ""; }
  function elegido() { if (!G.sel) return null; var f = filas().filter(function (x) { return x.p.id === G.sel.id; })[0]; if (!f) return null; var c = f.r.celdas.filter(function (x) { return x.id === G.sel.ent; })[0]; return c ? { f: f, c: c } : null; }
  function dia() { return TB.diaDe(G.lista.inicio); }
  function enlace(p) { return new URL("mi1x1.html", location.href).href.split("#")[0] + "#c=" + p.id + "." + G.lista.inicio; }

  /* ---------- Pintado ---------- */
  function estadoHtml() {
    if (!G.listo) return "";
    var d = dia(), n = T.proyecta ? 0 : cola().length; /* proyectado no se cuenta quién espera */
    return (n ? "<span>" + (n === 1 ? "1 espera tu visto bueno" : n + " esperan tu visto bueno") + "</span>" : "") + '<span class="tb-dia">' + (d < 1 ? "Empieza el " + esc(TB.fecha(TB.deISO(G.lista.inicio))) : d > TB.DIAS ? "Día " + d + ". Ya pasaron los " + TB.DIAS : "Día " + d + " de " + TB.DIAS) + "</span>";
  }
  function tabla() {
    var F = filas(), h = "", al = AL.actual();
    h += '<div class="sg-util"><label>El día 1 fue el<input type="date" data-c="sg-inicio" value="' + esc(G.lista.inicio) + '"></label><label>Los avances llegan por<select data-c="sg-almacen">' +
      AL.lista().map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === al.id ? " selected" : "") + ">" + esc(a.id === "archivo" ? "Archivos que me mandan" : a.id === "local" ? "Este mismo navegador" : a.nombre) + "</option>"; }).join("") + "</select></label>" +
      '<button class="bt chico' + (al.transporta ? " prim" : "") + '" data-a="sg-importar">Importar avances</button><button class="bt chico" data-a="sg-personas">Personas y enlaces</button></div>';
    if (!F.length) {
      var hay = T.mesas.some(function (m) { return m.personas.length; });
      return h + '<div class="mz-vacio"><h2>Todavía no hay personas en el seguimiento</h2><p>Toma a las personas de la sala o escríbelas. Cada una recibe un enlace a su página, captura sus cuatro entregas y te manda su avance.</p><div class="acciones">' +
        (hay ? '<button class="bt prim" data-a="sg-de-sala">Tomar a las personas de la sala</button>' : "") + '<button class="bt' + (hay ? "" : " prim") + '" data-a="sg-personas">Escribir la lista</button><button class="bt" data-a="ejemplo-1x1">Ver un ejemplo</button></div></div>';
    }
    h += '<div class="sg-cab" aria-hidden="true"><span></span><span></span>' + TB.ENTREGAS.map(function (x) { return "<span>" + esc(x.n) + "</span>"; }).join("") + "<span></span></div><div class=\"sg-filas\" tabindex=\"-1\">";
    F.forEach(function (f) {
      h += '<div class="sg-fila" role="group" aria-label="' + esc(f.p.nombre + (f.p.planta ? ", " + f.p.planta : "")) + '"><b><button class="lnk" style="color:inherit;text-decoration:none;font:inherit" data-a="exp-1x1" data-p="' + esc(f.p.id) + '" title="Abrir su expediente">' + esc(f.p.nombre) + '</button></b><span class="sg-planta">' + esc(f.p.planta) + "</span>" +
        f.r.celdas.map(function (c, i) {
          var sel = G.sel && G.sel.id === f.p.id && G.sel.ent === c.id, lleva = c.estado === "borrador" && (Object.keys(c.e.datos).length || c.e.fotos.length);
          return '<button class="sg-celda c' + i + " " + c.estado + (sel ? " elegida" : "") + '" data-a="sg-celda" data-p="' + esc(f.p.id) + '" data-e="' + c.id + '" aria-label="' + esc(f.p.nombre + ", " + ENT[c.id].n + ": " + (c.tarde ? "atrasada, " : "") + DICE[c.estado]) + '"><span class="sg-marca">' + RG.icono(lleva ? "curso" : ICONO[c.estado]) + "</span></button>";
        }).join("") + '<span class="sg-nota ' + f.r.clase + '">' + esc(f.r.texto || (f.tiene ? "Va al día" : f.r.dia > 0 ? "Aún sin avance" : "")) + "</span></div>";
    });
    return h + '</div><ul class="mz-leyenda" aria-label="Qué significa cada marca"><li>' + RG.icono("sellado") + " Aprobada por ti</li><li>" + RG.icono("pidio") + " Espera tu visto bueno</li><li>" + RG.icono("devuelto") + " Pediste más evidencia</li><li>" + RG.icono("curso") + " La está capturando</li></ul>";
  }
  function campos(x, e) {
    return x.campos.map(function (c) { var v = e.datos[c.id]; return v ? '<div class="pc-campo"><span>' + esc(c.n) + "</span><p>" + esc(v) + "</p></div>" : ""; }).join("");
  }
  function placa() {
    var C = cola(), x, h = "";
    if (G.sel && !G.manual && !C.some(function (c) { return c.f.p.id === G.sel.id && c.c.id === G.sel.ent; })) elegir(null);
    if (!G.sel && C.length) elegir(C[0].f.p.id, C[0].c.id, false);
    x = elegido(); if (G.sel && !x) elegir(null);
    if (!x) {
      var tarde = filas().filter(function (f) { return f.r.clase === "mal"; }).sort(function (a, b) { return b.r.sin - a.r.sin; }).slice(0, 4);
      return '<section class="pc libre"><h2>' + (G.lista.personas.length ? "Nadie espera visto bueno" : "Aquí llegan las entregas") + '</h2><p class="pc-txt">Cuando una persona envía una entrega aparece aquí con su foto y sus datos. Tú apruebas o pides más evidencia.</p>' +
        (tarde.length ? '<p class="pc-txt"><b>Quién lleva más días sin entregar</b></p><ul class="pc-hist">' + tarde.map(function (f) { return "<li>" + esc(f.p.nombre) + (f.p.planta ? ", " + esc(f.p.planta) : "") + ": " + f.r.sin + " días</li>"; }).join("") + "</ul>" : "") + "</section>";
    }
    var f = x.f, c = x.c, e = c.e, X = ENT[c.id], r = ((G.rs[f.p.id] || {}).entregas || {})[c.id], i = C.map(function (q) { return q.f.p.id + "|" + q.c.id; }).indexOf(f.p.id + "|" + c.id), d = e.enviada ? TB.diaDe(f.a.inicio, e.enviada) : 0;
    h = '<section class="pc ' + ({ enviada: "pidio", aprobada: "sellado", devuelta: "devuelto" }[c.estado] || "") + '"><div class="pc-cab"><span class="pc-pre">' + (c.estado === "enviada" ? "Por corroborar" : c.estado === "aprobada" ? "Aprobada" : c.estado === "devuelta" ? "Pediste más evidencia" : "Sin enviar") + "</span>" +
      (C.length > 1 && i >= 0 ? '<span class="pc-pag"><button data-a="sg-cola" data-paso="-1" aria-label="Entrega anterior en espera">‹</button>' + (i + 1) + " de " + C.length + '<button data-a="sg-cola" data-paso="1" aria-label="Siguiente entrega en espera">›</button></span>' : c.estado !== "enviada" ? '<span class="pc-pag"><button data-a="sg-soltar" aria-label="Cerrar esta entrega">×</button></span>' : "") + "</div>";
    h += "<h2>" + esc(f.p.nombre) + (f.p.planta ? ", " + esc(f.p.planta) : "") + '</h2><p class="pc-txt"><b>' + esc(X.largo) + ".</b> " + (e.enviada ? "La envió " + TB.hace(e.enviada) + ", en su día " + d + " de " + TB.DIAS + "." : c.tarde ? "Tocaba antes del día " + X.dia + " y todavía no la envía." : "Todavía no la envía. Toca antes del día " + X.dia + ".") + "</p>";
    h += '<div class="pc-cuerpo">' + (e.fotos.length ? '<div class="pc-fotos">' + e.fotos.map(function (fo, k) { return '<img class="pc-foto" src="' + fo.img + '" alt="Foto ' + (k + 1) + " de " + esc(X.n) + '">'; }).join("") + "</div>" : X.fotoReq && e.enviada ? '<p class="pc-txt">Llegó sin foto.</p>' : "") + campos(X, e) + "</div>";
    if (r && r.v === e.v) h += '<p class="pc-txt"><b>' + (r.accion === "aprobar" ? "La aprobaste" : "Pediste más evidencia") + " el " + esc(TB.fechaHora(r.t)) + (r.nota ? ":</b> " + esc(r.nota) : ".</b>") + "</p>";
    if (G.pidiendo) h += '<div class="pc-nota"><label for="sg-nota">¿Qué evidencia le falta?</label><textarea id="sg-nota" data-c="sg-nota" maxlength="400" placeholder="Por ejemplo: la foto no deja ver el dato">' + esc(G.nota) + '</textarea></div><div class="pc-acc"><button class="bt" data-a="sg-pedir">Enviar la petición</button><button class="bt plano" data-a="sg-cancelar">Cancelar</button></div>';
    else if (c.estado === "enviada") h += '<div class="pc-acc"><button class="bt ok" data-a="sg-aprobar">Aprobar</button><button class="bt" data-a="sg-pedir">Pedir más evidencia</button></div>';
    else if (c.estado === "aprobada") h += '<div class="pc-acc"><button class="bt plano" data-a="sg-pedir">Reabrir y pedir más evidencia</button></div>';
    else if (c.estado === "devuelta") h += '<div class="pc-acc"><button class="bt plano" data-a="sg-aprobar">Aprobar de todos modos</button></div>';
    if (c.estado !== "borrador") h += '<p class="pc-pie">Queda con fecha y con tu nombre' + (T.nombre ? ", " + esc(T.nombre) : "") + "." + (AL.actual().transporta && G.rs[f.p.id] ? ' <button class="lnk" style="color:inherit" data-a="sg-bajar" data-p="' + esc(f.p.id) + '">Descargar la respuesta para ' + esc(f.p.nombre) + "</button>" : "") + "</p>";
    return h + "</section>";
  }
  function pintar() {
    $("#tb-titulo").textContent = "Modo facilitador, seguimiento por planta";
    if (!G.listo) { cargar(); D.poner("tb-plantas", '<div class="mz-vacio"><p>Leyendo el seguimiento</p></div>'); return; }
    D.poner("tb-plantas", '<section class="sg-tabla" aria-label="Avance de cada persona">' + tabla() + '</section><aside class="tb-lado" aria-label="Por corroborar">' + (T.proyecta ? "" : placa()) + "</aside>");
    D.poner("tb-estado", estadoHtml());
  }

  /* ---------- Responder ---------- */
  function responder(accion) {
    var x = elegido(); if (!x) return;
    if (accion === "pedir" && !G.pidiendo) { G.pidiendo = true; G.manual = true; pintar(); var t = $("#sg-nota"); if (t) t.focus(); return; }
    var nota = accion === "pedir" ? G.nota.trim() : "";
    if (accion === "pedir" && !nota) { var ta = $("#sg-nota"); if (ta) ta.focus(); D.aviso("Escribe qué evidencia falta", "alerta"); return; }
    if (!T.nombre) { pedirNombre(function () { responder(accion); }); return; }
    var id = x.f.p.id, R = G.rs[id] = G.rs[id] || { tipo: "dm-1x1-resp", esquema: 1, persona: id, entregas: {} };
    R.entregas[x.c.id] = { accion: accion, nota: nota, por: T.nombre, t: Date.now(), v: x.c.e.v }; R.actualizado = Date.now(); if (G.lista.ejemplo) R.ejemplo = true;
    elegir(id, x.c.id, true);
    AL.escribir("1x1/" + id + "/respuesta", R).then(function () { D.aviso(accion === "aprobar" ? "Aprobaste " + ENT[x.c.id].n.toLowerCase() + " de " + x.f.p.nombre : "Le pediste más evidencia a " + x.f.p.nombre); pintar(); })
      .catch(function () { D.aviso("No se pudo guardar tu respuesta", "mal"); });
  }
  function pedirNombre(luego) {
    D.abrirHoja({ clase: "centro", titulo: "Tu nombre", html: D.cabHoja("¿Con qué nombre firmas?", "Queda en cada visto bueno") + '<form class="hoja-cuerpo" id="f-nom"><label class="campo">Tu nombre<input name="n" maxlength="40" autocomplete="off" autofocus></label><div class="acciones"><button class="bt prim">Guardar mi nombre</button></div></form>',
      alAbrir: function (h) { $("#f-nom", h).onsubmit = function (e) { e.preventDefault(); var n = this.elements.n.value.trim(); if (!n) return; D.fijarNombre(n); D.cerrarHoja(); luego(); }; } });
  }
  function bajarRespuesta(id) {
    var p = G.lista.personas.filter(function (x) { return x.id === id; })[0]; if (!p || !G.rs[id]) return;
    AL.exportar(["1x1/" + id + "/respuesta"], "taller-dmaic-respuesta-1x1-" + TB.slug(p.nombre) + ".json", { para: id }).then(function () { D.aviso("Manda ese archivo a " + p.nombre + ". Lo carga en su página."); });
  }

  /* ---------- Importar avances que mandan las personas ---------- */
  function importar(archivos) {
    var n = 0, mal = 0;
    return [].slice.call(archivos).reduce(function (cad, a) {
      return cad.then(function () { return AL.importar(a, function (k) { return /^1x1\/[^/]+\/avance$/.test(k); }); }).then(function (l) { n += l.length; }, function () { mal++; });
    }, Promise.resolve()).then(function () { return cargar(); }).then(function () {
      D.aviso(n ? (n === 1 ? "Entró 1 avance" : "Entraron " + n + " avances") + (mal ? ". " + mal + " archivo no era del taller" : "") : mal ? "Ese archivo no es un avance del taller" : "Ya tenías la versión más reciente", n ? "" : "alerta"); pintar();
    });
  }
  function elegirArchivos() { var i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.multiple = true; i.onchange = function () { if (i.files.length) importar(i.files); }; i.click(); }

  /* ---------- Personas y enlaces ---------- */
  function nuevoId() { return "p" + Math.random().toString(36).slice(2, 8); }
  function deSala() {
    var n = 0;
    T.mesas.forEach(function (m) { m.personas.forEach(function (p) {
      var k = TB.idPersona(p.nombre, p.planta); if (!p.nombre || G.lista.personas.some(function (q) { return TB.idPersona(q.nombre, q.planta) === k; })) return;
      G.lista.personas.push({ id: nuevoId(), nombre: p.nombre, planta: p.planta || "", mesa: m.nombre, caso: m.caso }); n++;
    }); });
    if (n) guardarLista(); D.aviso(n ? "Entraron " + n + " personas de la sala" : "No hay personas nuevas en la sala", n ? "" : "alerta"); return n;
  }
  function hojaPersonas() {
    function cuerpo() {
      var L = G.lista.personas;
      return '<p class="ayuda">Manda a cada persona su enlace. El enlace no lleva su nombre: solo una clave y la fecha del día 1. La primera vez escribe su nombre y su planta.</p>' +
        (L.length ? '<ul class="sg-enlaces">' + L.map(function (p) {
          return '<li><input class="entrada" data-pn="' + esc(p.id) + '" value="' + esc(p.nombre) + '" aria-label="Nombre" placeholder="Nombre"><input class="entrada" data-pp="' + esc(p.id) + '" value="' + esc(p.planta) + '" list="sg-plantas" aria-label="Planta" placeholder="Planta"><input readonly value="' + esc(enlace(p)) + '" aria-label="Enlace de ' + esc(p.nombre) + '">' +
            '<span class="acciones"><button class="bt chico" data-copiar="' + esc(p.id) + '">Copiar el enlace</button>' + (G.rs[p.id] ? '<button class="bt chico" data-bajar="' + esc(p.id) + '">Su respuesta</button>' : "") + '<button class="lnk" data-quitar="' + esc(p.id) + '">Quitar</button></span></li>';
        }).join("") + "</ul>" : '<p class="ayuda">Todavía no hay nadie en la lista.</p>') +
        '<datalist id="sg-plantas">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<option value="Planta ' + n + '">'; }).join("") + "</datalist>" +
        '<div class="acciones"><button class="bt" data-mas>Agregar a una persona</button>' + (T.mesas.some(function (m) { return m.personas.length; }) ? '<button class="bt" data-sala>Tomar a las personas de la sala</button>' : "") +
        (G.lista.ejemplo ? '<button class="bt" data-a="quitar-ejemplo-1x1" style="margin-left:auto">Quitar el ejemplo</button>' : "") + "</div>";
    }
    function montar(h, foco) {
      var c = $("#hj-pers", h); c.innerHTML = cuerpo();
      function per(id) { return G.lista.personas.filter(function (p) { return p.id === id; })[0]; }
      $$("[data-pn]", c).forEach(function (i) { i.onchange = function () { per(i.getAttribute("data-pn")).nombre = i.value.trim(); guardarLista(); pintar(); }; });
      $$("[data-pp]", c).forEach(function (i) { i.onchange = function () { per(i.getAttribute("data-pp")).planta = i.value.trim(); guardarLista(); pintar(); }; });
      $$("[data-copiar]", c).forEach(function (b) { b.onclick = function () { var u = enlace(per(b.getAttribute("data-copiar"))), campo = b.closest("li").querySelector("input[readonly]"); try { navigator.clipboard.writeText(u).then(function () { b.textContent = "Copiado"; }, function () { campo.select(); }); } catch (e) { campo.select(); } }; });
      $$("[data-bajar]", c).forEach(function (b) { b.onclick = function () { bajarRespuesta(b.getAttribute("data-bajar")); }; });
      $$("[data-quitar]", c).forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-quitar"); G.lista.personas = G.lista.personas.filter(function (p) { return p.id !== id; }); if (G.av[id]) G.lista.fuera.push(id); guardarLista(); montar(h); pintar(); }; });
      $("[data-mas]", c).onclick = function () { var p = { id: nuevoId(), nombre: "", planta: "", mesa: "", caso: D.casoActual() }; G.lista.personas.push(p); guardarLista(); montar(h, p.id); pintar(); };
      var s = $("[data-sala]", c); if (s) s.onclick = function () { deSala(); montar(h); pintar(); };
      if (foco) { var n = $('[data-pn="' + foco + '"]', c); if (n) n.focus(); }
    }
    D.abrirHoja({ clase: "centro ancha", titulo: "Personas y enlaces", html: D.cabHoja("Personas y enlaces", "Quién está en el seguimiento de 30 días") + '<div class="hoja-cuerpo" id="hj-pers"></div>', alAbrir: function (h) { montar(h); } });
  }

  /* ---------- Acciones ---------- */
  D.accion("sg-celda", function (b) { elegir(b.getAttribute("data-p"), b.getAttribute("data-e"), true); pintar(); });
  D.accion("sg-cola", function (b) { var C = cola(), p = +b.getAttribute("data-paso"), i = G.sel ? C.map(function (q) { return q.f.p.id + "|" + q.c.id; }).indexOf(G.sel.id + "|" + G.sel.ent) : -1; if (!C.length) return; var n = (i + p + C.length) % C.length; elegir(C[n].f.p.id, C[n].c.id, false); pintar(); });
  D.accion("sg-soltar", function () { elegir(null); pintar(); });
  D.accion("sg-aprobar", function () { responder("aprobar"); });
  D.accion("sg-pedir", function () { responder("pedir"); });
  D.accion("sg-cancelar", function () { G.pidiendo = false; G.nota = ""; pintar(); });
  D.accion("sg-bajar", function (b) { bajarRespuesta(b.getAttribute("data-p")); });
  D.accion("sg-importar", elegirArchivos);
  D.accion("sg-personas", hojaPersonas);
  D.accion("sg-de-sala", function () { deSala(); pintar(); });
  document.addEventListener("input", function (e) { if (e.target.getAttribute && e.target.getAttribute("data-c") === "sg-nota") G.nota = e.target.value; });
  document.addEventListener("change", function (e) {
    var c = e.target.getAttribute && e.target.getAttribute("data-c");
    if (c === "sg-inicio" && TB.deISO(e.target.value)) { G.lista.inicio = e.target.value; guardarLista(); pintar(); }
    if (c === "sg-almacen") { AL.usar(e.target.value); pintar(); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.id === "sg-nota") { e.preventDefault(); responder("pedir"); } });
  /* Soltar los archivos de avance encima de la tabla también los importa. */
  document.addEventListener("dragover", function (e) { if (!!$("#tb") && !$("#tb").hidden && T.vista === "plantas" && e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], "Files") >= 0) e.preventDefault(); });
  document.addEventListener("drop", function (e) { if (!!$("#tb") && !$("#tb").hidden && T.vista === "plantas" && e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); importar(e.dataTransfer.files); } });
  var tCambio = null;
  AL.alCambiar(function (k, deOtraPestana) { if (deOtraPestana && k.indexOf("1x1/") === 0) { clearTimeout(tCambio); tCambio = setTimeout(cargar, 300); } });

  D.seg = { pintar: pintar, cargar: cargar, estadoHtml: estadoHtml, filas: function () { return G.listo ? filas() : []; }, lista: function () { return G.lista; }, respuestas: function () { return G.rs; }, importar: importar, enlace: enlace, G: G };
})();
