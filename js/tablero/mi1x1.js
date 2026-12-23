/* Página de la persona (mi1x1.html): captura las cuatro entregas de su 1x1 real en 30 días, con fotos reducidas.
   Guarda por DM_ALMACEN en este navegador. Para que el facilitador lo vea, la persona descarga su avance en un archivo
   y carga la respuesta que le regresan. No llama a ningún servicio externo.
   El enlace que manda el facilitador no lleva el nombre: solo una clave y la fecha del día 1 (mi1x1.html#c=<clave>.<AAAA-MM-DD>). */
(function () {
  "use strict";
  var TB = window.DM_TB, AL = window.DM_ALMACEN, esc = TB.esc, $ = TB.$, $$ = TB.$$, YO = "dm_1x1_yo";
  var M = { id: "", inicio: "", a: null, r: null, ent: "", envio: false }, ENT = {}, tGuardar = null;
  TB.ENTREGAS.forEach(function (x) { ENT[x.id] = x; });
  var ICONO = { aprobada: "sellado", enviada: "pidio", devuelta: "devuelto", borrador: "pendiente" };

  function aviso(t, clase) { var a = document.createElement("div"); a.className = "aviso " + (clase || ""); a.textContent = t; $("#tb-avisos").appendChild(a); setTimeout(function () { a.classList.add("sale"); setTimeout(function () { a.remove(); }, 300); }, 4600); }
  function clave(q) { return "1x1/" + M.id + "/" + q; }
  function resp(id) { return ((M.r || {}).entregas || {})[id] || null; }
  function estado(id) { return TB.estadoEntrega(M.a.entregas[id], resp(id)); }
  function guardar(ya) {
    M.a.actualizado = Date.now(); clearTimeout(tGuardar);
    var f = function () { return AL.escribir(clave("avance"), M.a).catch(function () { aviso("No se pudo guardar en este navegador", "mal"); }); };
    if (ya) return f(); tGuardar = setTimeout(f, 400);
  }

  /* ---------- Quién soy ---------- */
  function pintarInicio() {
    $("#u").innerHTML = '<header class="u-barra"><div><h1>Mi 1x1 en planta</h1><p>Seguimiento de 30 días después de la sala</p></div></header><form class="u-inicio" id="f-yo"><h2>¿Quién eres?</h2>' +
      "<p>Aquí capturas las cuatro entregas de tu 1x1 real: el problema, los hechos con foto, la causa probada y el resultado a 30 días. Tu avance se guarda en este navegador.</p>" +
      '<label class="campo">Tu nombre<input name="n" maxlength="40" autocomplete="off" required autofocus></label><label class="campo">Tu planta<input name="p" maxlength="30" list="u-plantas" autocomplete="off" required></label>' +
      '<datalist id="u-plantas">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<option value="Planta ' + n + '">'; }).join("") + "</datalist>" +
      (M.inicio ? "" : '<label class="campo">¿Qué día fue la sala? Ese es tu día 1<input name="d" type="date" value="' + TB.hoyISO() + '" required></label>') +
      '<div class="acciones"><button class="bt prim">Empezar mi 1x1</button></div></form>';
    $("#f-yo").onsubmit = function (e) {
      e.preventDefault(); var n = this.elements.n.value.trim(), p = this.elements.p.value.trim(), d = M.inicio || this.elements.d.value; if (!n || !p || !TB.deISO(d)) return;
      M.id = M.id || "p" + Math.random().toString(36).slice(2, 8); try { localStorage.setItem(YO, M.id); } catch (x) {}
      M.a = TB.avanceNuevo({ id: M.id, nombre: n, planta: p }, d); M.r = null; guardar(true); elegirPrimera(); pintar();
    };
  }
  function elegirPrimera() { var p = TB.ENTREGAS.filter(function (x) { return estado(x.id) !== "aprobada"; })[0]; M.ent = (p || TB.ENTREGAS[3]).id; }

  /* ---------- La página ---------- */
  function pintar() {
    var a = M.a, d = TB.diaDe(a.inicio), R = TB.resumen1x1(a, (M.r || {}).entregas), X = ENT[M.ent], e = a.entregas[M.ent], est = estado(M.ent), r = resp(M.ent), toca = r && r.v === e.v, edita = est === "borrador" || est === "devuelta", h = "";
    h += '<header class="u-barra"><div><h1>Mi 1x1 en planta</h1><p>' + esc(a.persona.nombre) + (a.persona.planta ? ", " + esc(a.persona.planta) : "") + '</p></div><div class="u-dia"><b>' + (d < 1 ? "Empieza el " + esc(TB.fecha(TB.deISO(a.inicio))) : d > TB.DIAS ? "Día " + d : "Día " + d + " de " + TB.DIAS) + "</b><span>" +
      (R.hechas === 4 ? "Cerraste tu 1x1" : d < 1 ? "" : d > TB.DIAS ? "Ya pasaron los " + TB.DIAS + " días" : d === TB.DIAS ? "Hoy es el último día" : "Te quedan " + (TB.DIAS - d) + " días") + "</span></div></header>";
    h += '<main class="u-cuerpo"><ol class="u-ruta" aria-label="Tus cuatro entregas">' + R.celdas.map(function (c) {
      var x = ENT[c.id], lleva = c.estado === "borrador" && (Object.keys(c.e.datos).length || c.e.fotos.length);
      return '<li><button class="' + (c.tarde ? "tarde" : "") + '" data-ent="' + c.id + '"' + (c.id === M.ent ? ' aria-current="true"' : "") + '><span class="sg-marca">' + TB.icono(lleva ? "curso" : ICONO[c.estado]) + "</span><b>" + esc(x.n) + "</b><span>" +
        (c.estado === "aprobada" ? "Aprobada" : c.estado === "enviada" ? "Espera visto bueno" : c.estado === "devuelta" ? "Te piden más evidencia" : c.tarde ? "Tocaba antes del día " + x.dia : "Antes del día " + x.dia) + "</span></button></li>";
    }).join("") + "</ol>";
    h += '<section class="u-hoja" aria-labelledby="u-t"><header><h2 id="u-t">' + esc(X.largo) + '</h2><span class="pastilla ' + est + '">' + esc(TB.ESTADO_1X1[est]) + "</span><p>" + esc(X.pide) + "</p></header>";
    if (toca) h += '<div class="u-resp ' + (r.accion === "aprobar" ? "ok" : "") + '"><b>' + esc(r.por || "Tu facilitador") + ", " + esc(TB.fechaHora(r.t)) + "</b>" + (r.accion === "aprobar" ? "Aprobada." + (r.nota ? " " + esc(r.nota) : "") : esc(r.nota || "Te pide más evidencia.")) + "</div>";
    h += '<div class="u-campos">' + X.campos.map(function (c) {
      var v = e.datos[c.id] || "", at = ' data-campo="' + c.id + '"' + (edita ? "" : " disabled") + (c.req ? ' aria-required="true"' : "");
      return '<label class="campo' + (c.corto ? " corto" : "") + '">' + esc(c.n) + (c.req ? "" : " (si lo tienes)") + (c.tipo === "area" ? "<textarea" + at + ' maxlength="900">' + esc(v) + "</textarea>" : "<input" + at + ' maxlength="160" value="' + esc(v) + '" autocomplete="off">') + "</label>";
    }).join("") + "</div>";
    h += '<div><h3 style="font-size:var(--t0);margin-bottom:var(--e2)">Fotos' + (X.fotoReq ? ". Al menos una" : "") + '</h3><div class="u-fotos">' + e.fotos.map(function (f, i) {
      return '<div class="u-foto"><img src="' + f.img + '" alt="Foto ' + (i + 1) + '">' + (edita ? '<button data-quitar-foto="' + i + '" aria-label="Quitar la foto ' + (i + 1) + '">×</button>' : "") + "<small>" + f.kb + " KB</small></div>";
    }).join("") + (edita && e.fotos.length < X.fotos ? '<button class="u-masfoto" data-a="foto">Tomar o elegir una foto<small>Se guarda reducida</small></button>' : "") + (!e.fotos.length && !edita ? '<p class="ayuda">Sin fotos.</p>' : "") + "</div></div>";
    h += '<footer class="u-pie"><p class="ayuda">' + (est === "aprobada" ? "Esta entrega ya está aprobada." : est === "enviada" ? "Ya la enviaste. Si tu facilitador no ve tus archivos en línea, descarga tu avance y mándaselo." : "Se guarda sola en este navegador mientras escribes.") + "</p>" +
      (est === "enviada" ? '<button class="bt" data-a="corregir">Corregir antes de que la revisen</button>' : est === "aprobada" ? "" : '<button class="bt prim" data-a="enviar">' + (est === "devuelta" || e.v ? "Volver a enviar" : "Enviar a mi facilitador") + "</button>") + "</footer></section>";
    h += '<section class="u-caja"><h2>Mandar y recibir</h2><p>Tu avance vive en este navegador. Para que tu facilitador lo corrobore, descarga el archivo y mándaselo por el medio que usen en tu planta. Cuando te regrese su respuesta, cárgala aquí.</p>' +
      '<div class="acciones"><button class="bt' + (M.envio ? " prim" : "") + '" data-a="exportar">Descargar mi avance</button><button class="bt" data-a="importar">Cargar la respuesta de mi facilitador</button><button class="lnk" data-a="otro" style="margin-left:auto">No soy ' + esc(a.persona.nombre) + "</button></div></section></main>";
    $("#u").innerHTML = h;
  }
  function repintar(foco) { pintar(); var n = foco && $(foco); if (n) n.focus(); }

  /* ---------- Acciones ---------- */
  function enviar() {
    var X = ENT[M.ent], e = M.a.entregas[M.ent], falta = X.campos.filter(function (c) { return c.req && !String(e.datos[c.id] || "").trim(); })[0];
    if (falta) { aviso("Falta: " + falta.n.replace(/[¿?]/g, ""), "alerta"); var n = $('[data-campo="' + falta.id + '"]'); if (n) n.focus(); return; }
    if (X.fotoReq && !e.fotos.length) { aviso("Esta entrega pide al menos una foto", "alerta"); var b = $('[data-a="foto"]'); if (b) b.focus(); return; }
    e.v = (e.v || 0) + 1; e.estado = "enviada"; e.enviada = Date.now(); M.envio = true; guardar(true);
    aviso("Enviada. Descarga tu avance y mándaselo a tu facilitador."); repintar('[data-a="exportar"]');
  }
  function foto() {
    var i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
    i.onchange = function () { if (i.files[0]) ponerFoto(i.files[0]); }; i.click();
  }
  function ponerFoto(archivo) {
    var e = M.a.entregas[M.ent];
    return TB.reducirFoto(archivo, { lado: 960, kb: 60 }).then(function (r) { e.fotos.push({ img: r.img, kb: r.kb, t: Date.now() }); guardar(true); repintar('[data-a="foto"]'); aviso("Foto guardada: " + r.kb + " KB"); return r; }).catch(function () { aviso("No se pudo leer la imagen", "mal"); });
  }
  function exportar() {
    return Promise.resolve(guardar(true)).then(function () { return AL.exportar([clave("avance")], "mi-avance-1x1-" + (TB.slug(M.a.persona.nombre) || "persona") + ".json", { de: M.id }); }).then(function () { M.envio = false; aviso("Descargaste tu avance. Mándale ese archivo a tu facilitador."); });
  }
  function importar(archivo) {
    return AL.importar(archivo, function (k) { return k === clave("respuesta"); }).then(function (l) {
      if (!l.length) { aviso("Ese archivo no trae una respuesta nueva para ti", "alerta"); return; }
      return AL.leer(clave("respuesta")).then(function (r) { M.r = r; elegirPrimera(); pintar(); aviso("Llegó la respuesta de tu facilitador"); });
    }).catch(function (e) { aviso(e && e.message ? e.message : "No se pudo leer el archivo", "mal"); });
  }
  function eventos() {
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest("button"); if (!b || !M.a) return;
      var ent = b.getAttribute("data-ent"), q = b.getAttribute("data-quitar-foto"), a = b.getAttribute("data-a");
      if (ent) { M.ent = ent; repintar('[data-ent="' + ent + '"]'); }
      else if (q != null) { M.a.entregas[M.ent].fotos.splice(+q, 1); guardar(true); repintar('[data-a="foto"]'); }
      else if (a === "enviar") enviar();
      else if (a === "corregir") { M.a.entregas[M.ent].estado = "borrador"; guardar(true); repintar("[data-campo]"); }
      else if (a === "foto") foto();
      else if (a === "exportar") exportar();
      else if (a === "importar") { var i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = function () { if (i.files[0]) importar(i.files[0]); }; i.click(); }
      else if (a === "otro") { try { localStorage.removeItem(YO); } catch (x) {} M.id = ""; M.a = null; M.r = null; pintarInicio(); }
    });
    document.addEventListener("input", function (ev) {
      var c = ev.target.getAttribute && ev.target.getAttribute("data-campo"); if (!c || !M.a) return;
      var e = M.a.entregas[M.ent]; if (ev.target.value.trim()) e.datos[c] = ev.target.value; else delete e.datos[c]; guardar();
    });
    AL.alCambiar(function (k, deOtra) { if (deOtra && M.id && k === clave("respuesta")) AL.leer(k).then(function (r) { M.r = r; if (!document.activeElement || !document.activeElement.getAttribute("data-campo")) pintar(); }); });
    window.addEventListener("pagehide", function () { if (M.a && tGuardar) guardar(true); });
  }
  function iniciar() {
    var m = /^#c=([a-z0-9]{3,20})\.(\d{4}-\d{2}-\d{2})$/i.exec(location.hash || "");
    if (m) { M.id = m[1]; M.inicio = m[2]; try { localStorage.setItem(YO, M.id); history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
    else { try { M.id = localStorage.getItem(YO) || ""; } catch (e) {} }
    eventos();
    if (!M.id) { pintarInicio(); return; }
    Promise.all([AL.leer(clave("avance")), AL.leer(clave("respuesta"))]).then(function (v) {
      if (!v[0]) { pintarInicio(); return; }
      M.a = TB.avanceNormal(v[0]); M.r = v[1]; elegirPrimera(); pintar();
    }).catch(function () { pintarInicio(); });
  }

  window.DM_1X1 = { iniciar: iniciar, M: M, ponerFoto: ponerFoto, importar: importar, exportar: exportar, pintar: pintar };
})();
