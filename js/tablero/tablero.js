/* Tablero del facilitador: sesión, sellos por corroborar, detalle de mesa, entrega de evidencias, pruebas por persona y foto del
   tablero físico. Expone window.DM_TAB. La maqueta de la sala (maqueta.js), la guía en vivo (guia.js), certificar (certifica.js),
   el seguimiento por planta (seguimiento.js) y las descargas (descargas.js) se cuelgan de DM_TAB. */
(function () {
  "use strict";
  var TB = window.DM_TB, RG = window.DM_REG, SY = window.DM_SYNC, AL = window.DM_ALMACEN;
  var esc = TB.esc, $ = TB.$, $$ = TB.$$, ORDEN = RG.SELLOS, CLAVE_FAC = "dm_tablero_fac_v1", INACTIVA = 8 * 60000;
  var T = { mesas: [], cache: {}, resp: {}, fac: null, nombre: "", sel: null, selManual: false, vista: "sala", proyecta: false, error: "", listo: false,
    devolviendo: false, nota: "", explica: "", html: {}, recien: {}, hoja: null, menu: false };
  var acciones = {}, tFac = null, tRefresco = null;

  /* ---------- Piezas pequeñas ---------- */
  /* Cambia el contenido solo si es otro, y conserva el foco, lo que se está escribiendo, el desplazamiento y lo que estaba abierto. */
  function poner(el, html) {
    if (typeof el === "string") el = document.getElementById(el); if (!el) return false; if (T.html[el.id] === html) return false; T.html[el.id] = html;
    var a = document.activeElement, dentro = a && a !== el && el.contains(a), clave = null, ini, fin, rollos = [], abiertos = [];
    if (dentro) { clave = a.id ? "#" + a.id : a.getAttribute("data-a") ? [].map.call(a.attributes, function (t) { return /^data-/.test(t.name) && t.name !== "data-secreto" ? "[" + t.name + '="' + t.value.replace(/"/g, '\\"') + '"]' : ""; }).join("") : ""; try { ini = a.selectionStart; fin = a.selectionEnd; } catch (e) {} }
    $$("*", el).forEach(function (n, i) { if (n.scrollTop > 0) rollos.push([i, n.scrollTop]); }); $$("details", el).forEach(function (n) { if (n.open) abiertos.push(n.querySelector("summary").firstChild.textContent); });
    var arriba = el.scrollTop; el.innerHTML = html;
    if (abiertos.length) $$("details", el).forEach(function (n) { if (abiertos.indexOf(n.querySelector("summary").firstChild.textContent) >= 0) n.open = true; });
    if (rollos.length) { var L = $$("*", el); rollos.forEach(function (x) { if (L[x[0]]) L[x[0]].scrollTop = x[1]; }); } el.scrollTop = arriba;
    if (dentro) { var n = clave ? $(clave, el) : null; if (!n && !el.hasAttribute("data-sin-foco")) n = $("button, select, textarea, input", el); if (n) { n.focus({ preventScroll: true }); if (ini != null) try { n.setSelectionRange(ini, fin); } catch (e) {} } }
    return true;
  }
  function aviso(t, clase) {
    if (!$("#tb-avisos")) return;
    var a = document.createElement("div"); a.className = "aviso " + (clase || ""); a.textContent = t; $("#tb-avisos").appendChild(a);
    setTimeout(function () { a.classList.add("sale"); setTimeout(function () { a.remove(); }, 300); }, 4200);
  }
  function de(id) { return RG.DE[id] || id; }
  function mesaDe(arch) { return T.mesas.filter(function (m) { return m.arch === arch; })[0] || null; }
  function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
  function casoActual() {
    if (T.fac && T.fac.caso) return T.fac.caso;
    var c = {}, mejor = "yellow", max = 0; T.mesas.forEach(function (m) { c[m.caso] = (c[m.caso] || 0) + 1; if (c[m.caso] > max) { max = c[m.caso]; mejor = m.caso; } });
    return mejor;
  }

  /* ---------- Datos del facilitador en la sala: cronómetro de etapas, pruebas y fotos ---------- */
  function claveFac() { var s = SY.sesion(); return s ? "sala/" + s.o + "/" + s.c + "/" + s.s + "/facilitador" : "sala/sin-sesion/facilitador"; }
  function facNormal(f) {
    f = f || {}; f.esquema = 1; f.caso = f.caso || ""; f.etapa = f.etapa || ""; f.etapas = f.etapas || {}; f.pruebas = f.pruebas || {}; f.pruebas.clave = f.pruebas.clave || ""; f.pruebas.personas = f.pruebas.personas || {}; f.fotos = f.fotos || {};
    return f;
  }
  function cargarFac() {
    return AL.leer(claveFac()).catch(function () { return null; }).then(function (f) { return f || (SY.sesion() ? SY.leerArchivo("facilitador.json").catch(function () { return null; }) : null); }).then(function (f) { T.fac = facNormal(f); });
  }
  function guardarFac() {
    if (!T.fac) return; T.fac.actualizado = Date.now(); T.fac.nombre = T.nombre;
    AL.escribir(claveFac(), T.fac).catch(function () { aviso("No se pudo guardar en esta computadora", "mal"); });
    clearTimeout(tFac);
    tFac = setTimeout(function () {
      if (!SY.sesion()) return;
      /* A la sesión viaja todo menos las imágenes: las fotos se quedan en esta computadora y salen en el expediente. */
      var c = JSON.parse(JSON.stringify(T.fac)); Object.keys(c.fotos).forEach(function (k) { c.fotos[k] = { t: c.fotos[k].t, kb: c.fotos[k].kb }; });
      SY.editarArchivo("facilitador.json", function () { return c; }).catch(function () {});
    }, 4000);
  }

  /* ---------- De los archivos de las mesas al modelo del tablero ---------- */
  /* La respuesta lleva el nivel en su clave («green.llamada»): la de un caso no vale para otro. Sin nivel son las de sesiones viejas. */
  function respuestaDe(m, id) { var l = T.resp[m.arch] || {}, x = l[id]; return l[m.caso + "." + id] || (x && (!x.caso || x.caso === m.caso) ? x : null); }
  function selloEfectivo(m, id) {
    var s = (m.reg && m.reg.sellos && m.reg.sellos[id]) || {}, r = respuestaDe(m, id), estado = s.estado || "pendiente", resp = s.resp || null, llega = false;
    if (!m.reg && m.etapa === id) estado = "curso";
    if (r && (r.n || 0) === (s.intento || 0) && (!resp || resp.t < r.t)) { estado = r.accion === "sellar" ? "sellado" : "devuelto"; resp = r; llega = true; }
    var pid = (llega && r.explica) || s.explica || "", p = m.personas.filter(function (x) { return x.id === pid; })[0];
    return { id: id, estado: estado, llega: llega, intento: s.intento || 0, pedido: s.pedido || 0, resp: resp, rev: s.rev || [], hist: s.hist || [], explica: pid, explicaNombre: p ? p.nombre : (s.explicaNombre || ""), explicaPlanta: p ? p.planta : "" };
  }
  /* Suena una vez cuando una mesa pide un sello. La primera lectura solo cuenta lo que ya estaba esperando. */
  function suena(nombre, op) { if (window.DM_SON) window.DM_SON.toca(nombre, op); }
  var oidos = null;
  function oirCola() {
    var v = {}, nuevo = false; cola().forEach(function (c) { var k = c.m.arch + "|" + c.m.caso + "|" + c.s.id + "|" + c.s.pedido; v[k] = 1; if (oidos && !oidos[k]) nuevo = true; });
    if (T.mesas.length || oidos) oidos = v; if (nuevo && !fuera()) suena("pide", { vol: T.proyecta ? .5 : 1 });
  }
  function derivar() { leerMesas(); oirCola(); }
  function leerMesas() {
    var ahora = Date.now();
    T.mesas = Object.keys(T.cache).map(function (k) {
      var f = T.cache[k].datos || {}, reg = f.registro || null, arch = k.replace(/\.json$/, "");
      var m = { arch: arch, nombre: f.equipo || arch, actualizado: f.actualizado || 0, estado: f.estado || {}, reg: reg, caso: (reg && reg.caso) || f.caso || "yellow", etapa: (reg && reg.etapa) || (f.etapa === "apertura" ? "llamada" : f.etapa) || "", ejemplo: !!f.ejemplo };
      m.personas = (reg && reg.mesa && reg.mesa.personas) || [];
      m.sellos = ORDEN.map(function (id) { return selloEfectivo(m, id); });
      m.alertas = ((reg && reg.alertas) || []).slice();
      if (m.actualizado && !m.ejemplo && ahora - m.actualizado > INACTIVA) m.alertas.push({ n: "medio", t: "Sin actividad hace " + Math.round((ahora - m.actualizado) / 60000) + " min" });
      /* Los puntos de Yellow se calculan aquí con su estado: así coinciden aunque la mesa esté en el portal. */
      if (m.caso === "yellow" && window.DM_EVAL && (m.estado.contencion !== undefined || m.estado.ej1 !== undefined || ((m.estado.gemba || {}).visitadas || []).length > 0)) { try { var pt = DM_EVAL.puntos(m.estado); m.puntos = { total: pt.total, max: pt.max, evidencia: pt.evidencia, final: DM_EVAL.ruta(m.estado).final }; } catch (e) {} }
      if (m.caso !== "yellow" && reg && window.DM_PUNTOS) { try { m.puntos = DM_PUNTOS.calcular(reg, (reg.lleva || {}).lab); } catch (e) {} }
      m.puntos = m.puntos || (reg && reg.puntos) || null;
      m.textos = {}; ((reg && reg.textos) || []).forEach(function (x) { m.textos[x.id] = x; });
      return m;
    }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, "es", { numeric: true }); });
  }
  function cola() {
    var l = [];
    T.mesas.forEach(function (m) { m.sellos.forEach(function (s) { if (s.estado === "pidio") l.push({ m: m, s: s }); }); });
    return l.sort(function (a, b) { return a.s.pedido - b.s.pedido; });
  }
  function elegido() {
    if (!T.sel) return null; var m = mesaDe(T.sel.arch); if (!m) return null;
    var s = m.sellos.filter(function (x) { return x.id === T.sel.sello; })[0]; return s ? { m: m, s: s } : null;
  }
  function elegir(arch, sello, manual) { T.sel = arch ? { arch: arch, sello: sello } : null; T.selManual = !!manual; T.devolviendo = false; T.nota = ""; T.explica = ""; }

  /* ---------- Pintado ---------- */
  function pintarEstado() {
    if (T.vista === "plantas" && window.DM_TAB && window.DM_TAB.seg) { poner("tb-estado", window.DM_TAB.seg.estadoHtml()); return; }
    var st = SY.estado(), n = T.mesas.length, c = cola().length, caso = casoActual();
    var h = ""; if (T.proyecta) c = 0; /* proyectado no se cuenta quién te espera */
    if (st.activa) {
      h += '<span class="tb-nivel ' + esc(caso) + '">' + ({ yellow: "Yellow", green: "Green", black: "Black" }[caso] || esc(caso)) + "</span>";
      h += '<span class="tb-punto ' + (st.red === "en vivo" ? "ok" : st.red === "conectando" ? "" : "mal") + '" title="' + (st.modo === "local" ? "Sesión en esta computadora" : "Sesión en vivo entre computadoras") + '"></span><span>' + (st.red === "en vivo" ? plural(n, "mesa", "mesas") + (c ? ". " + (c === 1 ? "1 te espera" : c + " te esperan") : "") : st.red === "conectando" ? "Conectando" : "Sin conexión. Se reintenta solo") + "</span>";
    } else h = '<span class="tb-punto"></span><span>Sin sesión</span>';
    poner("tb-estado", h);
    if (!fuera()) document.title = (c ? "(" + c + ") " : "") + "Taller DMAIC, modo facilitador";
  }
  function lineaMesa(m) {
    var pid = m.sellos.filter(function (s) { return s.estado === "pidio"; }).sort(function (a, b) { return a.pedido - b.pedido; })[0];
    if (pid) return { c: "espera", t: "Pidió el sello de " + de(pid.id) + " " + RG.hace(pid.pedido) + "." + (pid.explicaNombre ? " Lo explica " + pid.explicaNombre + "." : "") };
    var dev = m.sellos.filter(function (s) { return s.estado === "devuelto" && s.resp; }).sort(function (a, b) { return b.resp.t - a.resp.t; })[0];
    if (dev) return { c: "mal", t: T.proyecta ? RG.CORTOS[dev.id] + " regresó con una nota. Está en su registro." : RG.CORTOS[dev.id] + " regresó con tu nota: " + (dev.resp.nota || "sin nota escrita") };
    var base = m.reg ? (m.reg.ahora || "Trabaja en el caso") : "Todavía sin registro", al = m.alertas;
    if (al.length && !T.proyecta) return { c: al.some(function (a) { return a.n === "alto"; }) ? "mal" : "", t: base + ". " + al[0].t + (al.length > 1 ? " y " + (al.length - 1) + " más" : "") + "." };
    return { c: "", t: base + (T.proyecta ? "." : ". Sin alertas.") };
  }
  function guiaSello(caso, id) { var G = window.DM_TAB.guia, e = G ? G.etapa(caso, id) : null; return (e && e.sello_pide) || {}; }
  /* Las mesas que pidieron sello, formadas por orden de llegada */
  function filaCola(C, x) {
    if (!C.length || (C.length === 1 && x && x.m.arch === C[0].m.arch && x.s.id === C[0].s.id)) return "";
    return '<div class="pc-cola" role="group" aria-label="Mesas que esperan sello">' + C.map(function (c, i) {
      var si = x && x.m.arch === c.m.arch && x.s.id === c.s.id;
      return '<button type="button" data-a="cola-ir" data-mesa="' + esc(c.m.arch) + '" data-sello="' + c.s.id + '" aria-pressed="' + !!si + '"><b>' + (i + 1) + ". " + esc(c.m.nombre) + "</b> " + esc(RG.CORTOS[c.s.id]) + "</button>";
    }).join("") + "</div>";
  }
  function pintarLado() {
    var C = cola(), x, h = "", lado = $("#tb-lado");
    if (T.proyecta) { poner(lado, ""); return; } /* las revisiones y las alertas nunca se proyectan */
    if (T.sel && !T.selManual && !C.some(function (c) { return c.m.arch === T.sel.arch && c.s.id === T.sel.sello; })) elegir(null);
    if (!T.sel && C.length) elegir(C[0].m.arch, C[0].s.id, false);
    x = elegido(); if (T.sel && !x) { elegir(null); }
    if (!SY.sesion()) h = '<section class="pc vacio"><h2>Abre una sesión para ver a las mesas</h2><p class="pc-txt">Crea la sesión del día o entra a una que ya existe. También puedes ver una sala de ejemplo.</p><div class="pc-acc"><button type="button" class="bt prim" data-a="sesion">Abrir una sesión</button><button type="button" class="bt" data-a="ejemplo">Ver una sala de ejemplo</button></div>' + (window.DM_TAB.taller ? '<div class="pc-tall"><p class="pc-txt">O recorre un taller tú primero</p><div class="pc-acc">' + ["yellow", "green", "black"].map(function (c) { return window.DM_TAB.taller(c, "bt nv-" + c); }).join("") + "</div></div>" : "") + "</section>";
    else if (!T.mesas.length) h = '<section class="pc vacio"><h2>' + (T.listo ? "Todavía no hay mesas conectadas" : "Conectando con la sesión") + '</h2><p class="pc-txt">' + (T.error ? esc(T.error) : "Manda a las mesas el enlace de la sesión. Aparecen aquí en cuanto abren el sitio.") + '</p><div class="pc-acc"><button type="button" class="bt prim" data-a="sesion">Ver el enlace de la sesión</button></div></section>';
    else if (!x) {
      var al = []; T.mesas.forEach(function (m) { m.alertas.forEach(function (a) { al.push({ m: m, a: a }); }); });
      h = '<section class="pc libre"><h2>Nadie espera sello</h2>' + (al.length ? '<ul class="pc-alertas" aria-label="Alertas">' + al.slice(0, 4).map(function (z) { return '<li class="' + z.a.n + '"><b>' + esc(z.m.nombre) + ".</b> " + esc(z.a.t) + "</li>"; }).join("") + (al.length > 4 ? "<li>Y " + (al.length - 4) + " más, en el detalle de cada mesa</li>" : "") + "</ul>" : '<p class="pc-txt">Cuando una mesa lo pida, aparece aquí. Toca cualquier losa para ver ese sello.</p>') + "</section>";
    } else {
      var m = x.m, s = x.s, tx = m.textos[s.id] || {}, gs = guiaSello(m.caso, s.id), toca = !!D().cert && D().cert.toca(m, s.id);
      h = filaCola(C, x) + '<section class="pc ' + s.estado + '"><div class="pc-cab"><h2>' + esc(m.nombre) + (s.estado === "pidio" ? " pidió el sello de " + esc(de(s.id)) + ' <small>' + RG.hace(s.pedido) + "</small>" : ", " + esc(de(s.id)) + " <small>" + RG.ESTADOS[s.estado].toLowerCase() + "</small>") + "</h2>" +
        (s.estado !== "pidio" || T.selManual ? '<button type="button" class="cerrar" data-a="soltar" aria-label="Cerrar este sello">×</button>' : "") + '</div><div class="pc-cuerpo" id="pc-cuerpo">';
      if (s.estado === "sellado" && s.resp) h += '<p class="pc-txt"><b>Sellado por ' + esc(s.resp.por) + " a las " + TB.hora(s.resp.t) + ".</b>" + (s.explicaNombre ? " Lo explicó " + esc(s.explicaNombre) + "." : "") + (s.llega ? " La mesa todavía no lo recibe." : "") + "</p>";
      if (s.estado === "devuelto" && s.resp) h += '<p class="pc-txt"><b>Lo devolviste a las ' + TB.hora(s.resp.t) + ":</b> " + esc(s.resp.nota || "sin nota escrita") + (s.llega ? " La mesa todavía no lo recibe." : "") + "</p>";
      if (s.rev.length) h += '<ul class="pc-rev" aria-label="Lo que el sitio ya revisó">' + s.rev.map(function (v) { return '<li class="' + (v.ok === true ? "si" : v.ok === false ? "no" : "") + '">' + RG.palomita(v.ok) + "<span>" + esc(v.txt) + '<span class="oculto">' + (v.ok === true ? " cumple" : v.ok === false ? " no cumple" : "") + "</span></span></li>"; }).join("") + "</ul>";
      else h += '<p class="pc-txt">' + (m.reg ? "Este sello no tiene revisiones automáticas." : "Esta mesa todavía no manda su registro.") + "</p>";
      if (toca && s.estado !== "sellado") h += '<p class="pc-cert">' + D().cert.resumen(m, s.id) + "</p>";
      var cor = gs.corrobora || tx.corrobora || (RG.BASE[s.id] || {}).corrobora;
      if (s.estado !== "sellado" && cor) h += '<p class="pc-txt"><b>Tú corroboras:</b> ' + esc(String(cor).replace(/\.$/, "")) + "." + (gs.pregunta ? " <b>Pregunta:</b> " + esc(gs.pregunta) : "") + "</p>";
      if (s.hist.length > 1) h += '<details class="pc-hist"><summary>Historia de este sello</summary><ul>' + s.hist.slice(-4).map(function (e) { return "<li>" + TB.hora(e.t) + ". " + esc(e.accion === "pidio" ? "Lo pidieron" + (e.explica ? ", explica " + e.explica : "") : e.accion === "sellar" ? "Sellado por " + (e.por || "") : e.accion === "devolver" ? "Devuelto: " + (e.nota || "sin nota") : "Retiraron la petición") + "</li>"; }).join("") + "</ul></details>";
      if (T.devolviendo) h += '<div class="pc-nota"><label for="pc-nota">' + (s.estado === "sellado" ? "¿Por qué lo reabres?" : "¿Qué le falta a la mesa?") + '</label><textarea id="pc-nota" data-c="nota" maxlength="400" placeholder="Por ejemplo: la meta no tiene fecha">' + esc(T.nota) + "</textarea></div>";
      h += '</div><div class="pc-acc">';
      if (T.devolviendo) h += '<button type="button" class="bt prim" data-a="devolver">Devolver a la mesa</button><button type="button" class="bt" data-a="cancelar-nota">Cancelar</button>';
      else if (s.estado === "sellado") h += '<button type="button" class="bt" data-a="devolver">Reabrir y devolver con nota</button>';
      else {
        var quien = T.explica || s.explica;
        if (m.personas.length) h += '<p class="pc-quien"><label for="pc-explica">' + (s.estado === "pidio" && s.explicaNombre ? "Lo explica" : "¿Quién lo explica?") + '</label><select id="pc-explica" data-c="explica">' + (quien ? "" : '<option value="">Elige a la persona</option>') +
          m.personas.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === quien ? " selected" : "") + ">" + esc(p.nombre) + (p.planta ? ", de " + esc(p.planta) : "") + "</option>"; }).join("") + "</select></p>";
        h += '<button type="button" class="bt" data-a="devolver">Devolver con nota</button><button type="button" class="bt ok" data-a="sellar" title="Queda con hora y con tu nombre' + (T.nombre ? ", " + esc(T.nombre) : "") + '">' + (toca && D().cert.completa(m, s.id) ? "Revisar y certificar" : "Sellar") + "</button>";
      }
      h += "</div></section>";
    }
    poner(lado, h);
  }
  function D() { return window.DM_TAB; }
  function fuera() { var tb = $("#tb"); return !tb || tb.hidden; } /* al salir, el tablero se quita de la página pero sus eventos siguen */
  var LEYENDA = [["sellado", "Sellado"], ["curso", "En curso"], ["pidio", "Pidió sello"], ["devuelto", "Devuelto"], ["pendiente", "Pendiente"]];
  function pintar() {
    var tb = $("#tb"); if (!tb || tb.hidden) return;
    ["#tb", "#tb-velo", "#tb-exp"].forEach(function (id) { $(id).classList.toggle("proyecta", T.proyecta); });
    $("#tb-sala").hidden = T.vista !== "sala"; $("#tb-plantas").hidden = T.vista !== "plantas";
    $$(".tb-vistas [data-vista]").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-vista") === T.vista); });
    $('[data-a="proyectar"]').setAttribute("aria-pressed", T.proyecta); $('[data-a="proyectar"]').textContent = T.proyecta ? "Dejar de proyectar" : "Proyectar";
    pintarEstado();
    var d = D();
    if (T.vista === "sala") {
      $("#tb-titulo").textContent = "Modo facilitador, la sala";
      poner("tb-leyenda", T.mesas.length ? LEYENDA.map(function (l) { return '<li class="' + l[0] + '"><i>' + d.maqueta.simbolo(l[0]) + "</i>" + l[1] + "</li>"; }).join("") : "");
      if (d.guia) d.guia.pintar(); pintarLado(); if (d.herramientas && d.herramientas.corta) d.herramientas.corta(); d.maqueta.pintar();
    } else if (d.seg) d.seg.pintar();
    if (T.hoja && T.hoja.repintar) T.hoja.repintar();
  }

  /* ---------- Sellar o devolver ---------- */
  function responder(accion, revisado) {
    var x = elegido(); if (!x) return;
    if (accion === "devolver" && !T.devolviendo) { T.devolviendo = true; T.selManual = true; pintarLado(); var t = $("#pc-nota"); if (t) t.focus(); return; }
    var nota = accion === "devolver" ? T.nota.trim() : "";
    if (accion === "devolver" && !nota) { var ta = $("#pc-nota"); if (ta) ta.focus(); aviso("Escribe qué falta, para que la mesa sepa qué corregir", "alerta"); return; }
    var explica = T.explica || x.s.explica || "";
    if (accion === "sellar" && !explica && x.m.personas.length) { var se = $("#pc-explica"); if (se) se.focus(); aviso("Elige quién lo explicó", "alerta"); return; }
    if (!T.nombre) { dialogoNombre(function () { responder(accion, revisado); }); return; }
    if (accion === "sellar" && !revisado && D().cert && D().cert.toca(x.m, x.s.id)) { D().cert.abrir(x.m.arch, x.s.id); return; }
    var arch = x.m.arch, id = x.s.id, k = x.m.caso + "." + id, antes = (T.resp[arch] || {})[k], r = { caso: x.m.caso, accion: accion, nota: nota, por: T.nombre, t: Date.now(), n: x.s.intento || 0, explica: explica };
    T.resp[arch] = T.resp[arch] || {}; T.resp[arch][k] = r; T.recien[arch + "|" + id] = Date.now();
    var seCertifica = accion === "sellar" && !!D().cert && D().cert.completa(x.m, id);
    suena(accion === "sellar" ? "sello" : "devuelve"); elegir(null); derivar(); pintar(); setTimeout(pintar, 1700); if (!$("#tb-lado").contains(document.activeElement)) { var fo = $("#tb-lado button") || $("#tb-principal"); if (fo) fo.focus({ preventScroll: true }); }
    var S = SY.sesion();
    SY.editarArchivo("sesion.json", function (o) {
      o = o || { esquema: 1, organizacion: S.o, curso: S.c, sesion: S.s, creada: Date.now(), entregas: {} };
      o.respuestas = o.respuestas || {}; o.respuestas[arch] = o.respuestas[arch] || {}; o.respuestas[arch][k] = r; return o;
    }).then(function () { if (seCertifica) { suena("campana"); D().cert.celebrar(mesaDe(arch) || x.m); return; } aviso(accion === "sellar" ? "Sellaste " + de(id) + " de " + x.m.nombre : "Devolviste " + de(id) + " a " + x.m.nombre + " con tu nota"); })
      .catch(function () { if (antes) T.resp[arch][k] = antes; else delete T.resp[arch][k]; derivar(); pintar(); suena("mal"); aviso("No se pudo enviar. Revisa la conexión y vuelve a intentar.", "mal"); });
  }

  /* ---------- Hojas: paneles de papel sobre el tablero ---------- */
  function abrirHoja(o) {
    cerrarHoja(true);
    var v = $("#tb-velo"); T.hoja = { abridor: document.activeElement, repintar: o.repintar || null, alCerrar: o.alCerrar || null };
    v.innerHTML = '<section class="hoja ' + (o.clase || "") + '" role="dialog" aria-modal="true" aria-label="' + esc(o.titulo || "") + '" tabindex="-1">' + o.html + "</section>"; v.classList.add("ver");
    if (o.alAbrir) o.alAbrir($(".hoja", v));
    var f = $("[autofocus]", v) || $(".hoja-cuerpo input, .hoja-cuerpo select, .hoja-cuerpo textarea, .hoja-cuerpo button", v) || $(".hoja", v); if (f) f.focus();
    return $(".hoja", v);
  }
  function cerrarHoja(callado) {
    var v = $("#tb-velo"); if (!T.hoja) return; var h = T.hoja; T.hoja = null;
    v.classList.remove("ver"); v.innerHTML = ""; Object.keys(T.html).forEach(function (k) { if (/^hj-/.test(k)) delete T.html[k]; });
    if (h.alCerrar) h.alCerrar();
    if (!callado && h.abridor && document.contains(h.abridor)) try { h.abridor.focus(); } catch (e) {}
  }
  function cabHoja(titulo, pre, extra) { return '<header class="hoja-cab"><div>' + (pre ? '<span class="pre">' + pre + "</span>" : "") + "<h2>" + titulo + "</h2></div>" + (extra ? '<div class="hoja-acc">' + extra + "</div>" : "") + '<button class="cerrar" data-a="cerrar-hoja" aria-label="Cerrar">×</button></header>'; }

  function dialogoNombre(alGuardar) {
    abrirHoja({ clase: "centro", titulo: "Tu nombre", html: cabHoja("¿Con qué nombre firmas?", "Queda en cada sello y en el expediente") +
      '<form class="hoja-cuerpo" id="f-nombre"><label class="campo">Tu nombre<input name="n" maxlength="40" value="' + esc(T.nombre) + '" autocomplete="off" autofocus></label><div class="acciones"><button class="bt prim">Guardar mi nombre</button></div></form>',
      alAbrir: function (h) { $("#f-nombre", h).onsubmit = function (e) { e.preventDefault(); var n = this.elements.n.value.trim(); if (!n) { this.elements.n.focus(); return; } fijarNombre(n); cerrarHoja(); if (alGuardar) alGuardar(); }; } });
  }
  function fijarNombre(n) { T.nombre = n; try { localStorage.setItem(CLAVE_FAC, n); } catch (e) {} delete T.html["tb-lado"]; }

  /* Sesión: dónde se junta el avance. Entre computadoras se guarda en el repositorio privado de datos, con una llave de un día que
     escribe el facilitador y que viaja solo dentro del enlace. En esta computadora no hace falta llave ni internet. */
  var REPO = "GenetCamps/taller-dmaic-datos", ORG = "daimay"; /* valor interno de la ruta: no se enseña; si cambia, las sesiones viejas dejan de encontrarse */
  function dialogoSesion() {
    var S = SY.sesion(), st = SY.estado(), hoy = TB.hoyISO(), h = cabHoja("Sesión", "Dónde se junta el avance de las mesas") + '<div class="hoja-cuerpo">';
    h += '<div class="rejilla2"><label class="campo">Tu nombre, para firmar los sellos<input id="ses-nombre" maxlength="40" value="' + esc(T.nombre) + '" autocomplete="off"></label>' +
      '<label class="campo">Nivel de esta sesión<select id="ses-caso"><option value="">El que traigan las mesas</option><option value="yellow">Yellow</option><option value="green">Green</option><option value="black">Black</option></select></label></div>';
    if (S) {
      h += '<section><h3>Sesión abierta</h3><p><b>' + esc(S.s) + "</b>, curso " + esc(S.c) + ". " + (S.m === "local" ? "Se guarda solo en esta computadora: las mesas se abren en otras pestañas de este navegador." : "Se guarda en el repositorio privado de datos.") + (st.error ? " " + esc(st.error) : "") + "</p></section>";
      h += '<section><h3>Enlace para las mesas</h3><label class="campo">Página que abren las mesas<input id="ses-pag" value="academia.html" list="ses-pags" autocomplete="off"></label><datalist id="ses-pags"><option value="academia.html"><option value="yellow.html"><option value="green.html"><option value="black.html"></datalist>' +
        '<label class="campo" style="margin-top:var(--e2)">Enlace<textarea id="ses-url" readonly rows="3"></textarea></label>' + (S.m === "local" ? "" : '<p class="ayuda">Este enlace lleva la llave dentro, y sirve hasta que venza. Compártelo solo con las mesas del taller.</p>') +
        '<div class="acciones" style="margin-top:var(--e2)"><button class="bt prim" id="ses-copiar">Copiar el enlace</button><button class="bt" data-a="cerrar-sesion">Salir de esta sesión</button></div></section>';
    } else {
      h += '<form id="f-sesion"><h3>Abrir la sesión del día</h3><div class="ses-donde" role="radiogroup" aria-label="Dónde se junta el avance">' +
        '<label><input type="radio" name="m" value="gh" checked><b>Entre computadoras</b><span>Cada mesa en su laptop. Necesita internet y una llave de un día.</span></label>' +
        '<label><input type="radio" name="m" value="local"><b>Solo en esta computadora</b><span>Para ensayar: las mesas se abren en otras pestañas de este navegador.</span></label></div>' +
        '<div class="rejilla2" style="margin-top:var(--e3)"><label class="campo todo">Nombre de la sesión<input name="s" value="' + hoy + '-a" autocomplete="off"></label><label class="campo">Curso<input name="c" value="dmaic-yb" autocomplete="off"></label><label class="campo">Organización, si aplica<input name="o" autocomplete="off"></label></div>' +
        '<div id="ses-llave" style="margin-top:var(--e3)"><label class="campo">Llave de un día<input name="t" type="password" autocomplete="off" spellcheck="false" placeholder="' + (SY.hayLlave() ? "Se usa la que ya escribiste" : "github_pat_") + '"></label>' +
        '<p class="ayuda" style="margin-top:var(--e1)">Se crea en GitHub, en Settings, Developer settings, Fine-grained tokens. Que solo abra el repositorio taller-dmaic-datos, con permiso Contents de lectura y escritura, y que venza en 1 día. No la guardes ni la mandes por correo.</p></div>' +
        '<div class="acciones" style="margin-top:var(--e4)"><button class="bt prim">Abrir la sesión</button><button type="button" class="bt" data-a="ejemplo">Ver una sala de ejemplo</button></div></form>';
    }
    h += "</div>";
    abrirHoja({ clase: "centro", titulo: "Sesión", html: h, alAbrir: function (hj) {
      $("#ses-nombre", hj).onchange = function () { var n = this.value.trim(); if (n) fijarNombre(n); };
      var sc = $("#ses-caso", hj); sc.value = (T.fac && T.fac.caso) || ""; sc.onchange = function () { if (!T.fac) return; T.fac.caso = this.value; guardarFac(); T.html = {}; pintar(); };
      var f = $("#f-sesion", hj);
      if (f) {
        var modo = function () { return f.elements.m.value; }, verLlave = function () { $("#ses-llave", hj).hidden = modo() !== "gh"; };
        $$('[name="m"]', f).forEach(function (x) { x.onchange = verLlave; }); verLlave();
        f.onsubmit = function (e) {
          e.preventDefault(); var n = $("#ses-nombre", hj).value.trim(), gh = modo() === "gh", llave = f.elements.t.value.trim(); if (n) fijarNombre(n);
          if (gh && !llave && !SY.hayLlave()) { f.elements.t.focus(); aviso("Escribe la llave de un día, o elige «Solo en esta computadora»", "alerta"); return; }
          var cfg = { s: SY.slug(f.elements.s.value), c: SY.slug(f.elements.c.value), o: SY.slug(f.elements.o.value || ORG), m: gh ? "gh" : "local", r: gh ? REPO : "", t: gh ? llave : "" }, caso = sc.value;
          SY.configurar(cfg, "admin"); cerrarHoja(); conectar().then(function () { if (caso && T.fac) { T.fac.caso = caso; guardarFac(); } dialogoSesion(); });
        };
      } else {
        var url = function () { var p = { r: S.r, o: S.o, c: S.c, s: S.s, m: S.m }; if (S.t) p.t = S.t; return SY.enlace(p, $("#ses-pag", hj).value.trim() || "academia.html"); };
        var pon = function () { $("#ses-url", hj).value = url(); }; pon(); $("#ses-pag", hj).oninput = pon;
        $("#ses-copiar", hj).onclick = function () { var b = this; try { navigator.clipboard.writeText(url()).then(function () { b.textContent = "Enlace copiado"; }, function () { $("#ses-url", hj).select(); }); } catch (e) { $("#ses-url", hj).select(); } };
      }
    } });
  }
  function conectar() {
    T.cache = {}; T.resp = {}; T.mesas = []; T.fac = null; T.html = {}; T.listo = false; elegir(null);
    return cargarFac().then(function () {
      SY.iniciarAdmin(function (cache, err) { T.cache = cache; T.error = err || ""; T.listo = true; derivar(); pintar(); });
      leerSesion(); pintar();
    });
  }
  function leerSesion() { return SY.leerArchivo("sesion.json").then(function (o) { T.resp = (o && o.respuestas) || {}; T.carpeta = (o && o.carpeta) || {}; derivar(); pintar(); }).catch(function () {}); }

  /* Detalle de una mesa: personas, alertas, foto del tablero físico, evidencias y bitácora en línea de tiempo. */
  function hojaMesa(arch) {
    function cuerpo() {
      var m = mesaDe(arch); if (!m) return '<p class="ayuda">Esta mesa ya no está en la sesión.</p>';
      var reg = m.reg || {}, h = "", pr = (T.fac || {}).pruebas || { personas: {} }, clave = pr.clave || "", foto = ((T.fac || {}).fotos || {})[arch];
      h += "<section><h3>Personas<small>" + (m.personas.length ? "" : "La mesa todavía no las escribe") + '</small></h3><ul class="md-gente">' + m.personas.map(function (p) {
        var ex = m.sellos.filter(function (s) { return s.explica === p.id && s.estado === "sellado"; }).map(function (s) { return RG.CORTOS[s.id]; }), q = pr.personas[arch + "/" + p.id] || {};
        var pts = ["inicial", "final"].filter(function (k) { return q[k]; }).map(function (k) { return (k === "inicial" ? "Prueba inicial " : "final ") + (clave ? aciertos(q[k], clave) + " de 10" : "capturada"); }).join(", ");
        if (T.proyecta) pts = "";
        return "<li><b>" + esc(p.nombre) + "</b><span>" + esc(p.planta || "Sin planta") + "</span><span>" + (ex.length ? "Explicó " + esc(ex.join(", ")) : "Aún no explica un sello") + "</span>" + (pts ? "<span>" + pts + "</span>" : "") + '<button class="lnk" data-a="exp-persona" data-mesa="' + esc(arch) + '" data-persona="' + esc(p.id) + '">Expediente de ' + esc(p.nombre) + "</button></li>";
      }).join("") + "</ul></section>";
      var P = m.puntos, sell = m.sellos.filter(function (s) { return s.estado === "sellado"; }).length;
      h += '<section class="md-cifras"><div><b class="cifra">' + sell + '</b><span>de 7 sellos</span></div><div><b class="cifra">' + ((reg.bitacora || []).length + (reg.recortadas || 0)) + "</b><span>registros en la bitácora</span></div>" +
        '<div><b class="cifra">' + (reg.evidencias || []).length + "</b><span>evidencias</span></div>" + (P && !T.proyecta ? '<div><b class="cifra">' + P.total + "</b><span>de " + P.max + " puntos</span></div>" + "" : "") + "</section>";
      if (m.alertas.length && !T.proyecta) h += '<section><h3>Alertas</h3><ul class="md-alertas">' + m.alertas.map(function (a) { return '<li class="' + a.n + '">' + esc(a.t) + "</li>"; }).join("") + "</ul></section>";
      if (!T.proyecta && window.DM_TAB.carpetaMesa) h += window.DM_TAB.carpetaMesa(m);
      h += '<section><h3>Foto del tablero físico</h3><div class="md-foto">' + (foto && foto.img ? '<img src="' + foto.img + '" alt="Tablero físico de ' + esc(m.nombre) + '">' : '<div class="md-sinfoto">Sin foto todavía</div>') +
        '<div><p class="ayuda">Toma la foto del A3 enmicado de la mesa. Se guarda reducida' + (foto && foto.kb ? ": pesa " + foto.kb + " KB" : "") + (foto ? ", tomada a las " + TB.hora(foto.t) : "") + '.</p><div class="acciones" style="margin-top:var(--e2)"><button class="bt" data-a="foto-mesa" data-mesa="' + esc(arch) + '">' + (foto ? "Cambiar la foto" : "Tomar o elegir la foto") + "</button>" + (foto ? '<button class="lnk" data-a="quitar-foto" data-mesa="' + esc(arch) + '">Quitar</button>' : "") + "</div></div></div></section>";
      if (T.proyecta) return h;
      var cat = reg.catalogo || {}, tiene = reg.evidencias || [], ks = Object.keys(cat);
      if (ks.length) h += "<section><h3>Entregarle una evidencia<small>" + tiene.length + " de " + ks.length + '</small></h3><div class="fichas">' + ks.map(function (e) { var t = tiene.indexOf(e) >= 0; return '<button class="ficha" data-a="dar-ev" data-mesa="' + esc(arch) + '" data-ev="' + esc(e) + '"' + (t ? ' disabled title="Ya la tienen"' : "") + ">" + esc(e) + "<small>" + esc(cat[e]) + "</small></button>"; }).join("") + "</div></section>";
      if (!T.proyecta && window.DM_TAB.contraClave) h += window.DM_TAB.contraClave(m);
      var B = (reg.bitacora || []).slice(), f = T.filtroBit || "", tipos = {}; B.forEach(function (e) { tipos[e.tipo] = (tipos[e.tipo] || 0) + 1; });
      h += "<section><h3>Bitácora<small>" + (B.length ? "De " + TB.hora(B[0].t) + " a " + TB.hora(B[B.length - 1].t) : "") + '</small></h3><div class="fichas" style="margin-bottom:var(--e3)"><button class="ficha" data-a="filtro-bit" data-tipo="" aria-pressed="' + (!f) + '">Todo</button>' +
        Object.keys(RG.TIPOS).filter(function (k) { return tipos[k]; }).map(function (k) { return '<button class="ficha" data-a="filtro-bit" data-tipo="' + k + '" aria-pressed="' + (f === k) + '">' + RG.TIPOS[k] + "<small>" + tipos[k] + "</small></button>"; }).join("") + "</div>";
      var L = B.filter(function (e) { return !f || e.tipo === f; }), ult = null;
      h += L.length ? '<ol class="linea-t">' + L.map(function (e) {
        var c = "", s = e.sello || ""; if (!f && s && s !== ult) { c = '<li class="corte"><b>' + esc(RG.NOMBRES[s] || s) + "</b></li>"; ult = s; }
        return c + '<li class="' + esc(e.tipo) + '"><time>' + TB.hora(e.t) + "</time><b>" + esc(RG.TIPOS[e.tipo] || e.tipo) + "</b>" + esc(RG.texto(e)) + "</li>";
      }).join("") + "</ol>" : '<p class="ayuda">Todavía no hay registros' + (f ? " de este tipo" : "") + ".</p>";
      return h + "</section>";
    }
    var m = mesaDe(arch); if (!m) return;
    abrirHoja({ titulo: m.nombre, html: cabHoja(esc(m.nombre), ({ yellow: "Yellow", green: "Green", black: "Black" }[m.caso] || esc(m.caso)) + (m.actualizado ? ". Última actividad " + RG.hace(m.actualizado) : ""), '<button class="bt chico" data-a="exp-mesa" data-mesa="' + esc(arch) + '">Expediente de la mesa</button>') + '<div class="hoja-cuerpo" id="hj-mesa">' + cuerpo() + "</div>",
      repintar: function () { poner("hj-mesa", cuerpo()); } });
    T.html["hj-mesa"] = cuerpo();
  }

  /* Entrega de evidencias a una mesa o a todas (la función ya existía en la sesión en vivo). */
  function dialogoEvidencias(archPre) {
    var para = archPre || "*", elegidas = {}, cat = {};
    T.mesas.forEach(function (m) { var c = (m.reg && m.reg.catalogo) || {}; Object.keys(c).forEach(function (k) { cat[k] = c[k]; }); });
    if (casoActual() === "yellow" && window.DM_CASO) Object.keys(DM_CASO.evidencias).forEach(function (k) { if (!cat[k]) cat[k] = DM_CASO.evidencias[k].titulo.replace(" · ", ", "); });
    function tienen(e) { var l = para === "*" ? T.mesas : T.mesas.filter(function (m) { return m.arch === para; }); return l.length && l.every(function (m) { return ((m.reg && m.reg.evidencias) || []).indexOf(e) >= 0; }); }
    function cuerpo() {
      var ks = Object.keys(cat), sel = Object.keys(elegidas).filter(function (k) { return elegidas[k]; }), dest = para === "*" ? "todas las mesas" : (mesaDe(para) || {}).nombre;
      return '<section><h3>¿A quién?</h3><div class="fichas"><button class="ficha" data-ev-para="*" aria-pressed="' + (para === "*") + '">Todas las mesas</button>' + T.mesas.map(function (m) { return '<button class="ficha" data-ev-para="' + esc(m.arch) + '" aria-pressed="' + (para === m.arch) + '">' + esc(m.nombre) + "</button>"; }).join("") + "</div></section>" +
        "<section><h3>¿Cuáles?<small>" + (ks.length ? "Las que ya tienen salen apagadas" : "") + "</small></h3>" + (ks.length ? '<div class="fichas">' + ks.map(function (e) { var t = tienen(e); return '<button class="ficha" data-ev-cod="' + esc(e) + '" aria-pressed="' + (!!elegidas[e] && !t) + '"' + (t ? " disabled" : "") + ">" + esc(e) + "<small>" + esc(cat[e]) + "</small></button>"; }).join("") + "</div>" :
          '<label class="campo">Claves de las evidencias, separadas por coma<input id="ev-libre" placeholder="E06, E09" autocomplete="off"></label><p class="ayuda">Todavía no hay mesas con registro, así que no conozco el catálogo de este caso.</p>') + "</section>" +
        '<div class="acciones">' + (ks.length ? '<button class="bt" id="ev-todas">Escoger todas</button>' : "") + '<button class="bt prim" id="ev-ok"' + (ks.length && !sel.length ? " disabled" : "") + ">" + (sel.length ? "Entregar " + (sel.length > 6 ? sel.length + " evidencias" : sel.join(", ")) + " a " + esc(dest) : "Entregar a " + esc(dest)) + "</button></div>";
    }
    function montar(h) {
      var c = $("#hj-ev", h); c.innerHTML = cuerpo();
      $$("[data-ev-para]", c).forEach(function (b) { b.onclick = function () { para = b.getAttribute("data-ev-para"); montar(h); var n = $('[data-ev-para="' + para + '"]', c); if (n) n.focus(); }; });
      $$("[data-ev-cod]", c).forEach(function (b) { b.onclick = function () { var e = b.getAttribute("data-ev-cod"); elegidas[e] = !elegidas[e]; montar(h); var n = $('[data-ev-cod="' + e + '"]', c); if (n) n.focus(); }; });
      var tod = $("#ev-todas", c); if (tod) tod.onclick = function () { Object.keys(cat).forEach(function (k) { if (!tienen(k)) elegidas[k] = true; }); montar(h); $("#ev-ok", c).focus(); };
      $("#ev-ok", c).onclick = function () {
        var l = Object.keys(elegidas).filter(function (k) { return elegidas[k] && !tienen(k); }), lib = $("#ev-libre", c);
        if (lib) l = lib.value.toUpperCase().split(/[\s,]+/).filter(Boolean);
        if (!l.length) return; this.disabled = true;
        SY.entregar(para, l).then(function () { aviso("Entregaste " + l.join(", ") + " a " + (para === "*" ? "todas las mesas" : (mesaDe(para) || {}).nombre)); cerrarHoja(); }).catch(function () { aviso("No se pudo entregar. Revisa la conexión.", "mal"); montar(h); });
      };
    }
    if (!SY.sesion()) { aviso("Primero abre una sesión", "alerta"); return; }
    abrirHoja({ clase: "centro", titulo: "Entregar evidencias", html: cabHoja("Entregar evidencias", "La mesa la recibe en su pantalla y saca la tarjeta de su caja") + '<div class="hoja-cuerpo" id="hj-ev"></div>', alAbrir: montar });
  }
  function darEvidencia(arch, ev, boton) {
    boton.disabled = true;
    SY.entregar(arch, [ev]).then(function () { aviso("Entregaste " + ev + " a " + (mesaDe(arch) || {}).nombre); }).catch(function () { boton.disabled = false; aviso("No se pudo entregar. Revisa la conexión.", "mal"); });
  }

  /* Pruebas inicial y final: 10 preguntas de opción múltiple, capturadas de la hoja de papel de cada persona. */
  function soloLetras(t) { return String(t || "").toUpperCase().replace(/[^A-D\-]/g, "").slice(0, 10); }
  function aciertos(resp, clave) { var n = 0; for (var i = 0; i < 10; i++) if (clave[i] && resp[i] === clave[i]) n++; return n; }
  function dialogoPruebas() {
    if (T.proyecta) { aviso("Deja de proyectar para capturar las pruebas", "alerta"); return; }
    if (!T.fac) return;
    var cual = "inicial", P = T.fac.pruebas, G = window.DM_TAB.guia, gp = G ? G.prueba(casoActual()) : null;
    if (!P.clave && gp && gp.clave) P.clave = soloLetras(Array.isArray(gp.clave) ? gp.clave.join("") : gp.clave);
    function marcas(resp) { var s = ""; for (var i = 0; i < 10; i++) s += '<i class="' + (!resp[i] || resp[i] === "-" || !P.clave[i] ? "" : resp[i] === P.clave[i] ? "si" : "no") + '"></i>'; return s; }
    function fila(m, p) {
      var k = m.arch + "/" + p.id, q = P.personas[k] || {}, v = q[cual] || "", otra = cual === "inicial" ? q.final : q.inicial;
      return "<tr><td><b>" + esc(p.nombre) + "</b></td><td>" + esc(p.planta || "") + '</td><td><input class="pr-in" data-pk="' + esc(k) + '" value="' + esc(v) + '" maxlength="10" autocomplete="off" spellcheck="false" aria-label="Respuestas de ' + esc(p.nombre) + ', prueba ' + cual + '"><div class="pr-marcas" data-secreto>' + marcas(v) + '</div></td><td class="pr-pts" data-pts="' + esc(k) + '">' + puntos(v) + '</td><td class="ayuda">' +
        (otra ? (cual === "inicial" ? "Final: " : "Inicial: ") + (P.clave ? aciertos(otra, P.clave) + " de 10" : "capturada") : "") + "</td></tr>";
    }
    function puntos(v) { return v.length < 10 ? (v.length ? v.length + " de 10 respuestas" : "") : P.clave.length === 10 ? aciertos(v, P.clave) + " de 10" : "Capturada"; }
    function cuerpo() {
      var n = 0, h = '<div class="pr-clave"><div class="tb-vistas claro" role="group" aria-label="Qué prueba capturas"><button data-pr="inicial" aria-selected="' + (cual === "inicial") + '">Prueba inicial</button><button data-pr="final" aria-selected="' + (cual === "final") + '">Prueba final</button></div>' +
        '<label class="campo" data-secreto style="flex:1;min-width:15em">Clave de respuestas, 10 letras<input class="pr-in" id="pr-clave" value="' + esc(P.clave) + '" maxlength="10" autocomplete="off" spellcheck="false"></label><p class="ayuda" style="flex-basis:100%">Escribe las 10 letras de corrido, por ejemplo ABDCABDCAB, y pasa a la siguiente persona con Tab. Usa guion para una pregunta sin contestar.</p></div>';
      h += '<table class="pr-tabla"><thead><tr><th>Persona</th><th>Planta</th><th>Respuestas de la prueba ' + cual + "</th><th>Aciertos</th><th></th></tr></thead><tbody>";
      T.mesas.forEach(function (m) { if (!m.personas.length) return; h += '<tr class="corte"><td colspan="5">' + esc(m.nombre) + "</td></tr>"; m.personas.forEach(function (p) { n++; h += fila(m, p); }); });
      h += "</tbody></table>" + (n ? "" : '<p class="ayuda">Las personas aparecen aquí cuando cada mesa escribe quiénes son en su registro.</p>');
      return h;
    }
    function montar(h) {
      var c = $("#hj-pr", h); c.innerHTML = cuerpo();
      $$("[data-pr]", c).forEach(function (b) { b.onclick = function () { cual = b.getAttribute("data-pr"); montar(h); var i = $("[data-pk]", c); if (i) i.focus(); }; });
      $("#pr-clave", c).oninput = function () { this.value = soloLetras(this.value).replace(/-/g, ""); P.clave = this.value; guardarFac(); $$("[data-pk]", c).forEach(function (i) { pintarFila(i); }); };
      function pintarFila(i) { var k = i.getAttribute("data-pk"), v = i.value; $('[data-pts="' + k + '"]', c).textContent = puntos(v); i.nextElementSibling.innerHTML = marcas(v); }
      $$("[data-pk]", c).forEach(function (i) {
        i.oninput = function () { var k = i.getAttribute("data-pk"); i.value = soloLetras(i.value); P.personas[k] = P.personas[k] || {}; P.personas[k][cual] = i.value; if (!i.value) delete P.personas[k][cual]; guardarFac(); pintarFila(i);
          if (i.value.length === 10) { var l = $$("[data-pk]", c), n = l[l.indexOf(i) + 1]; if (n && !n.value) n.focus(); } };
      });
    }
    abrirHoja({ clase: "centro ancha", titulo: "Pruebas por persona", html: cabHoja("Pruebas por persona", "Captura rápida desde la hoja de papel") + '<div class="hoja-cuerpo" id="hj-pr"></div>', alAbrir: montar, alCerrar: function () { delete T.html["hj-mesa"]; } });
  }

  /* Foto del tablero físico de una mesa: se reduce antes de guardarla. */
  function fotoMesa(arch) {
    var i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.setAttribute("capture", "environment");
    i.onchange = function () { if (i.files[0]) ponerFoto(arch, i.files[0]); }; i.click();
  }
  function ponerFoto(arch, archivo) {
    return TB.reducirFoto(archivo, { lado: 1100, kb: 90 }).then(function (r) { T.fac.fotos[arch] = { t: Date.now(), img: r.img, kb: r.kb }; guardarFac(); pintar(); aviso("Foto guardada: " + r.kb + " KB"); return r; })
      .catch(function () { aviso("No se pudo leer la imagen", "mal"); });
  }

  /* ---------- Eventos ---------- */
  function accion(nombre, fn) { acciones[nombre] = fn; }
  /* Los grupos de la barra: unos ya están en la página (data-grupo) y otros se llenan al abrir (menu) */
  function menu(html, boton) {
    cerrarMenu(); var d = document.createElement("div"), casa = (boton && boton.closest && boton.closest(".tb-grupo")) || $("#tb-utiles"); d.className = "tb-menu"; d.id = "tb-menu"; d.setAttribute("role", "menu"); d.innerHTML = html; casa.appendChild(d); mostrar(d, boton);
  }
  function mostrar(d, boton) { T.menu = true; T.menuDe = boton || null; if (boton) boton.setAttribute("aria-expanded", "true"); var b = $("a, button", d); if (b) b.focus(); }
  function cerrarMenu(regresa) {
    var d = $("#tb-menu"), de0 = T.menuDe; if (d) d.remove(); $$(".tb-menu[data-grupo]").forEach(function (x) { x.hidden = true; }); T.menu = false; T.menuDe = null;
    $$('#tb-utiles [aria-expanded="true"]').forEach(function (b) { b.setAttribute("aria-expanded", "false"); }); if (regresa && de0) de0.focus();
  }
  /* Lo que no se abre mientras proyectas: el enlace con la llave, los expedientes con sus resultados y las respuestas */
  var PRIVADO = /^(sesion|sin-respuesta|exp-(mesa|mesas|persona|personas|1x1)|sg-(celda|personas))$/;
  accion("grupo", function (b) { var ab = b.getAttribute("aria-expanded") === "true"; cerrarMenu(); if (ab) return; var d = $('.tb-menu[data-grupo="' + b.getAttribute("data-de") + '"]'); d.hidden = false; mostrar(d, b); });
  accion("vista", function (b) { T.vista = b.getAttribute("data-vista"); pintar(); });
  accion("proyectar", function () { T.proyecta = !T.proyecta; suena("crece", { vol: .8 }); if (T.proyecta) { cerrarHoja(true); elegir(null); if (window.DM_TAB.desc) window.DM_TAB.desc.cerrar(); $('[data-a="proyectar"]').focus(); } pintar(); });
  accion("evidencias", function () { dialogoEvidencias(); });
  accion("pruebas", dialogoPruebas);
  accion("sesion", dialogoSesion);
  accion("cerrar-sesion", function () { SY.detenerAdmin(); SY.desconectar(); T.cache = {}; T.mesas = []; T.resp = {}; T.fac = null; T.html = {}; T.listo = false; elegir(null); cerrarHoja(); cargarFac().then(pintar); });
  accion("sello", function (b) { if (T.proyecta) { aviso("Deja de proyectar para ver este sello", "alerta"); return; } elegir(b.getAttribute("data-mesa"), b.getAttribute("data-sello"), true); pintar(); });
  accion("mesa", function (b) { T.filtroBit = ""; hojaMesa(b.getAttribute("data-mesa")); });
  accion("sellar", function () { responder("sellar"); });
  accion("devolver", function () { responder("devolver"); });
  accion("cancelar-nota", function () { T.devolviendo = false; T.nota = ""; pintarLado(); var b = $('#tb-lado [data-a="devolver"]'); if (b) b.focus(); });
  accion("soltar", function () { elegir(null); pintar(); });
  accion("cola-ir", function (b) { elegir(b.getAttribute("data-mesa"), b.getAttribute("data-sello"), false); pintar(); });
  accion("cola", function (b) { var C = cola(), p = +b.getAttribute("data-paso"), i = T.sel ? C.map(function (c) { return c.m.arch + "|" + c.s.id; }).indexOf(T.sel.arch + "|" + T.sel.sello) : -1; if (!C.length) return; var n = p === 0 ? 0 : (i + p + C.length) % C.length; elegir(C[n].m.arch, C[n].s.id, false); pintar(); });
  accion("cerrar-hoja", function () { cerrarHoja(); });
  accion("foto-mesa", function (b) { fotoMesa(b.getAttribute("data-mesa")); });
  accion("quitar-foto", function (b) { delete T.fac.fotos[b.getAttribute("data-mesa")]; guardarFac(); pintar(); });
  accion("dar-ev", function (b) { darEvidencia(b.getAttribute("data-mesa"), b.getAttribute("data-ev"), b); });
  accion("filtro-bit", function (b) { T.filtroBit = b.getAttribute("data-tipo"); pintar(); var n = $('#hj-mesa [data-a="filtro-bit"][data-tipo="' + T.filtroBit + '"]'); if (n) n.focus(); });

  function eventos() {
    document.addEventListener("click", function (e) {
      if (fuera()) return; var b = e.target.closest("[data-a]");
      if (T.menu && !(b && b.closest(".tb-menu")) && !(b && b.getAttribute("aria-haspopup"))) cerrarMenu();
      if (!b) { if (e.target.id === "tb-velo") cerrarHoja(); return; }
      var f = acciones[b.getAttribute("data-a")]; if (f) { if (b.closest(".tb-menu")) cerrarMenu(true); if (T.proyecta && PRIVADO.test(b.getAttribute("data-a"))) { aviso("Deja de proyectar para abrirlo: tiene datos que la sala no debe ver", "alerta"); return; } f(b, e); }
    });
    document.addEventListener("input", function (e) { var c = e.target.getAttribute && e.target.getAttribute("data-c"); if (c === "nota") T.nota = e.target.value; });
    document.addEventListener("change", function (e) { var c = e.target.getAttribute && e.target.getAttribute("data-c"); if (c === "explica") { T.explica = e.target.value; T.selManual = true; } });
    document.addEventListener("keydown", function (e) {
      if (fuera()) return;
      if (T.menu && (e.key === "ArrowDown" || e.key === "ArrowUp")) { var ab = $$(".tb-menu a, .tb-menu button").filter(function (n) { return n.offsetParent; }), k = ab.indexOf(document.activeElement); if (ab.length) { e.preventDefault(); ab[(k + (e.key === "ArrowDown" ? 1 : -1) + ab.length) % ab.length].focus(); } return; }
      if (e.key === "Escape") { if (T.menu) { cerrarMenu(true); return; } if ($("#tb-exp").classList.contains("ver")) { if (window.DM_TAB.desc) window.DM_TAB.desc.cerrar(); return; } if (T.hoja) { cerrarHoja(); return; } if (D().cert && D().cert.cerrar()) return; if (D().guia && D().guia.cancelar()) return; if (T.devolviendo) { T.devolviendo = false; pintarLado(); var de1 = $('#tb-lado [data-a="devolver"]'); if (de1) de1.focus(); } else if (T.sel && T.selManual) { elegir(null); pintar(); } }
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.id === "pc-nota") { e.preventDefault(); responder("devolver"); }
      if (e.key === "Tab" && T.hoja && !$("#tb-exp").classList.contains("ver")) {
        var v = $("#tb-velo"), f = $$("button, input, select, textarea, a[href], [tabindex]", v).filter(function (n) { return !n.disabled && n.offsetParent !== null && n.getAttribute("tabindex") !== "-1"; }); if (!f.length) return;
        if (!v.contains(document.activeElement)) { e.preventDefault(); f[0].focus(); }
        else if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    /* Modo local: las mesas viven en otras pestañas de este navegador. Al cambiar su archivo se lee de inmediato. */
    window.addEventListener("storage", function (e) { if (e.key && e.key.indexOf("dm_loc:") === 0 && /\/equipos\//.test(e.key) && SY.sesion()) { clearTimeout(tRefresco); tRefresco = setTimeout(function () { SY.refrescar(); }, 200); } });
  }
  function iniciar() {
    try { T.nombre = localStorage.getItem(CLAVE_FAC) || ""; } catch (e) {}
    SY.alCambiarEstado(pintarEstado); eventos();
    SY.iniciarDesdeEnlace();
    if (SY.sesion()) conectar(); else cargarFac().then(pintar);
    setInterval(function () { if (SY.sesion() && !document.hidden) { derivar(); pintar(); } }, 20000);
  }

  window.DM_TAB = { T: T, iniciar: iniciar, pintar: pintar, derivar: derivar, poner: poner, aviso: aviso, accion: accion, menu: menu, cerrarMenu: cerrarMenu, abrirHoja: abrirHoja, cerrarHoja: cerrarHoja, cabHoja: cabHoja,
    guardarFac: guardarFac, casoActual: casoActual, mesaDe: mesaDe, cola: cola, lineaMesa: lineaMesa, responder: responder, conectar: conectar, hacer: function (n, b) { if (acciones[n]) acciones[n](b); }, leerSesion: leerSesion, aciertos: aciertos, ponerFoto: ponerFoto, de: de, plural: plural, dialogoEvidencias: dialogoEvidencias, fijarNombre: fijarNombre };
})();
