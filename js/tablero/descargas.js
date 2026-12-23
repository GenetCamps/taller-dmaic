/* Descargas del tablero: Excel con todo el registro (sin librerías, vía DM_XLSX) y expedientes para imprimir o guardar en PDF,
   por mesa y por persona. Nada sale a internet: son archivos que se generan en esta página. Se cuelga de DM_TAB.desc. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, RG = window.DM_REG, XL = window.DM_XLSX, SY = window.DM_SYNC, T = D.T, esc = TB.esc, $ = TB.$;
  var NIVEL = { yellow: "Yellow", green: "Green", black: "Black" }, ENT = {}, abridor = null, tituloAntes = "";
  TB.ENTREGAS.forEach(function (x) { ENT[x.id] = x; });
  function sesion() { var s = SY.sesion(); return s ? s.s : "sin-sesion"; }
  function fechaX(t) { return t ? new Date(Math.round(t / 1000) * 1000) : ""; }
  function pruebas() { return (T.fac && T.fac.pruebas) || { clave: "", personas: {} }; }
  function nota(resp, clave) { return resp && clave && clave.length === 10 ? D.aciertos(resp, clave) : ""; }
  function explico(m, p) { return m.sellos.filter(function (s) { return s.explica === p.id && s.estado === "sellado"; }); }
  function conSeguimiento() { return D.seg ? Promise.resolve(D.seg.cargar()).then(function () { return D.seg.filas(); }) : Promise.resolve([]); }
  function fila1x1(F, nombre, planta) { var k = TB.idPersona(nombre, planta); return F.filter(function (f) { return TB.idPersona(f.p.nombre, f.p.planta) === k; })[0] || null; }
  function textoEntrega(x, e) { return x.campos.map(function (c) { return e.datos[c.id] ? c.n + ": " + e.datos[c.id] : ""; }).filter(Boolean).join("\n"); }

  /* ---------- Excel ---------- */
  function hojas(F) {
    var P = pruebas(), G = D.guia, f = T.fac || { etapas: {} };
    var sellos = [], personas = [], bit = [], med = [], rev = [], seg = [];
    T.mesas.forEach(function (m) {
      m.sellos.forEach(function (s) {
        var r = s.resp || {}, ok = s.rev.filter(function (v) { return v.ok === true; }).length;
        sellos.push([m.nombre, NIVEL[m.caso] || m.caso, RG.NOMBRES[s.id], RG.ESTADOS[s.estado], s.explicaNombre, s.explicaPlanta, fechaX(s.pedido), fechaX(r.t), r.por || "", r.nota || "", s.intento, ok, s.rev.length, s.pedido && r.t && r.t > s.pedido ? Math.round((r.t - s.pedido) / 6000) / 10 : ""]);
        s.rev.forEach(function (v) { rev.push([m.nombre, RG.NOMBRES[s.id], v.txt, s.estado === "pendiente" ? "Aún no llegan a este sello" : v.ok === true ? "Cumple" : v.ok === false ? "No cumple" : "Sin dato"]); });
      });
      m.personas.forEach(function (p) {
        var q = P.personas[m.arch + "/" + p.id] || {}, a = nota(q.inicial, P.clave), b = nota(q.final, P.clave), ex = explico(m, p);
        personas.push([m.nombre, p.nombre, p.planta, ex.length, ex.map(function (s) { return RG.CORTOS[s.id]; }).join(", "), a, b, a !== "" && b !== "" ? b - a : "", q.inicial || "", q.final || ""]);
      });
      ((m.reg && m.reg.bitacora) || []).forEach(function (e) {
        var d = e.d || {};
        bit.push([m.nombre, fechaX(e.t), RG.NOMBRES[e.sello] || e.sello || "", RG.TIPOS[e.tipo] || e.tipo, RG.texto(e), d.quien || ""]);
        if (e.tipo === "medicion") med.push([m.nombre, fechaX(e.t), d.instrumento || "", d.objetivo || d.que || "", typeof d.valor === "number" ? d.valor : (d.valor == null ? "" : String(d.valor)), d.unidad || "", d.quien || ""]);
      });
    });
    var etapas = (G ? G.etapas(D.casoActual()) : []).map(function (e) {
      var t = f.etapas[e.id] || {}, real = t.inicio ? Math.round(((t.fin || Date.now()) - t.inicio) / 6000) / 10 : "";
      return [e.nombre, e.min || "", fechaX(t.inicio), fechaX(t.fin), real, real !== "" && e.min ? Math.round((real - e.min) * 10) / 10 : ""];
    });
    F.forEach(function (x) {
      var R = ((D.seg.respuestas()[x.p.id] || {}).entregas) || {};
      x.r.celdas.forEach(function (c) {
        var r = R[c.id] && R[c.id].v === c.e.v ? R[c.id] : {};
        seg.push([x.p.nombre, x.p.planta, x.p.mesa || "", ENT[c.id].n, c.tarde ? "Atrasada" : TB.ESTADO_1X1[c.estado], fechaX(c.e.enviada), c.e.enviada ? TB.diaDe(x.a.inicio, c.e.enviada) : "", r.accion ? (r.accion === "aprobar" ? "Aprobada" : "Pidió más evidencia") : "", fechaX(r.t), r.por || "", r.nota || "", textoEntrega(ENT[c.id], c.e), c.e.fotos.length]);
      });
    });
    function C(l) { return l.map(function (x) { return { t: x[0], w: x[1] }; }); }
    return [
      { nombre: "Taller DMAIC", columnas: C([["Taller DMAIC", 26], ["Dato", 40]]), filas: [["Sesión", sesion()], ["Nivel", NIVEL[D.casoActual()] || D.casoActual()], ["Generado", fechaX(Date.now())], ["Facilitador", T.nombre || ""], ["Mesas", T.mesas.length], ["Mesas certificadas", T.mesas.filter(function (m) { return D.cert.certificada(m); }).map(function (m) { return m.nombre + ", " + D.cert.cinta(m); }).join(". ")]] },
      { nombre: "Sellos", columnas: C([["Mesa", 12], ["Nivel", 9], ["Sello", 22], ["Estado", 18], ["Quién lo explicó", 18], ["Planta", 12], ["Pedido", 18], ["Respondido", 18], ["Sellado o devuelto por", 22], ["Nota", 50], ["Veces que lo pidió", 12], ["Revisiones que cumple", 12], ["Revisiones en total", 12], ["Minutos de espera", 12]]), filas: sellos },
      { nombre: "Personas", columnas: C([["Mesa", 12], ["Persona", 20], ["Planta", 12], ["Sellos que explicó", 12], ["Cuáles", 28], ["Prueba inicial, aciertos", 14], ["Prueba final, aciertos", 14], ["Diferencia", 11], ["Respuestas de la inicial", 18], ["Respuestas de la final", 18]]), filas: personas },
      { nombre: "Bitácora", columnas: C([["Mesa", 12], ["Fecha y hora", 18], ["Sello", 22], ["Tipo", 13], ["Registro", 90], ["Quién", 16]]), filas: bit },
      { nombre: "Mediciones", columnas: C([["Mesa", 12], ["Fecha y hora", 18], ["Instrumento", 18], ["Qué midió", 44], ["Valor", 10], ["Unidad", 10], ["Quién", 16]]), filas: med },
      { nombre: "Revisiones", columnas: C([["Mesa", 12], ["Sello", 22], ["Revisión automática", 80], ["Resultado", 12]]), filas: rev },
      { nombre: "Etapas", columnas: C([["Etapa", 24], ["Minutos de la guía", 12], ["Inicio", 18], ["Fin", 18], ["Minutos reales", 12], ["Diferencia", 11]]), filas: etapas },
      { nombre: "Seguimiento", columnas: C([["Persona", 20], ["Planta", 12], ["Mesa", 12], ["Entrega", 20], ["Estado", 20], ["Enviada", 18], ["Día en que la envió", 10], ["Respuesta", 20], ["Respondida", 18], ["Por", 16], ["Nota", 44], ["Lo que escribió", 80], ["Fotos", 8]]), filas: seg }
    ];
  }
  function excel() {
    return conSeguimiento().then(function (F) {
      var H = hojas(F), blob = XL.libro(H), nombre = "taller-dmaic-registro-" + sesion() + "-" + TB.hoyISO() + ".xlsx";
      TB.descargar(nombre, blob, XL.TIPO); D.aviso("Descargaste " + nombre); return { nombre: nombre, hojas: H };
    }).catch(function (e) { D.aviso("No se pudo armar el Excel", "mal"); throw e; });
  }
  function respaldo() {
    var nombre = "taller-dmaic-respaldo-" + sesion() + "-" + TB.hoyISO() + ".json", fac = JSON.parse(JSON.stringify(T.fac || {}));
    TB.descargar(nombre, JSON.stringify({ tipo: "dm-sala", esquema: 1, creado: Date.now(), taller: "Taller DMAIC", sesion: SY.sesion() ? { c: SY.sesion().c, s: SY.sesion().s } : null, equipos: T.cache, respuestas: T.resp, facilitador: fac }), "application/json");
    D.aviso("Descargaste " + nombre);
  }

  /* ---------- Expedientes ---------- */
  function cab(titulo, sub) {
    return '<header><div><p class="exp-marca"><img src="img/taller.svg" alt="">Taller DMAIC</p><h1>' + esc(titulo) + "</h1><p>" + esc(sub) + '</p></div><div class="exp-der"><p>Sesión ' + esc(sesion()) + "</p><p>Generado el " + esc(TB.fechaHora(Date.now())) + "</p>" + (T.nombre ? "<p>Facilitador: " + esc(T.nombre) + "</p>" : "") + "</div></header>";
  }
  function selloTxt(s) { return '<span class="exp-sello">' + RG.icono(s.estado) + esc(RG.ESTADOS[s.estado]) + "</span>"; }
  function firmas(a, b) { return '<div class="exp-firma"><div>' + esc(a) + "</div><div>" + esc(b) + '</div></div><p class="exp-nota">El registro digital manda: lo que no está en el registro, no cuenta.</p>'; }
  function docMesa(m) {
    var reg = m.reg || {}, B = reg.bitacora || [], P = reg.puntos, foto = ((T.fac || {}).fotos || {})[m.arch], pl = {}, h = "";
    m.personas.forEach(function (p) { if (p.planta) pl[p.planta] = 1; });
    h += '<article class="exp-doc">' + cab(m.nombre, "Expediente de la mesa. Nivel " + (NIVEL[m.caso] || m.caso) + ". " + D.plural(m.personas.length, "persona", "personas") + ", " + D.plural(Object.keys(pl).length, "planta", "plantas") + "." + (D.cert.certificada(m) ? " Certificada como " + D.cert.cinta(m) + "." : ""));
    h += '<h2>Personas</h2><div class="exp-gente">' + m.personas.map(function (p) { var ex = explico(m, p); return "<div><b>" + esc(p.nombre) + "</b><span>" + esc(p.planta || "Sin planta") + "</span><span>" + (ex.length ? "Explicó " + esc(ex.map(function (s) { return RG.CORTOS[s.id]; }).join(", ")) : "No explicó ningún sello") + "</span></div>"; }).join("") + "</div>";
    h += '<h2>Avance</h2><div class="exp-cifras"><div><b>' + m.sellos.filter(function (s) { return s.estado === "sellado"; }).length + " de 7</b><span>sellos</span></div><div><b>" + (B.length + (reg.recortadas || 0)) + "</b><span>registros en la bitácora</span></div><div><b>" + (reg.evidencias || []).length + "</b><span>evidencias</span></div>" +
      "<div><b>" + B.filter(function (e) { return e.tipo === "medicion"; }).length + "</b><span>mediciones</span></div>" + (P ? "<div><b>" + P.total + " de " + P.max + "</b><span>puntos</span></div>" : "") + "</div>";
    h += "<h2>Los siete sellos</h2><table><thead><tr><th>Sello</th><th>Estado</th><th>Quién lo explicó</th><th>Hora y firma</th><th>Lo que se revisó solo y la nota</th></tr></thead><tbody>" + m.sellos.map(function (s) {
      var r = s.resp;
      return "<tr><td><b>" + esc(RG.NOMBRES[s.id]) + "</b></td><td>" + selloTxt(s) + "</td><td>" + esc(s.explicaNombre || "") + (s.explicaPlanta ? "<br>" + esc(s.explicaPlanta) : "") + '</td><td class="hora">' + (r ? esc(TB.hora(r.t)) + "<br>" + esc(r.por || "") : "") + "</td><td>" +
        (r && r.nota ? "<p><b>Nota:</b> " + esc(r.nota) + "</p>" : "") + s.hist.filter(function (e) { return e.accion === "devolver" && !(r && r.t === e.t); }).map(function (e) { return "<p>Regresó a las " + esc(TB.hora(e.t)) + " con nota de " + esc(e.por || "") + ": " + esc(e.nota || "sin nota escrita") + "</p>"; }).join("") + (s.rev.length && s.estado !== "pendiente" ? '<ul class="exp-rev">' + s.rev.map(function (v) { return "<li>" + RG.palomita(v.ok) + "<span>" + esc(v.txt) + "</span></li>"; }).join("") + "</ul>" : "") + "</td></tr>";
    }).join("") + "</tbody></table>";
    if (foto && foto.img) h += '<h2>Foto del tablero físico</h2><img class="exp-foto" src="' + foto.img + '" alt="Tablero físico de ' + esc(m.nombre) + '"><p class="exp-nota">Tomada a las ' + esc(TB.hora(foto.t)) + ".</p>";
    h += "<h2>Bitácora</h2>" + (B.length ? "<table><thead><tr><th>Hora</th><th>Sello</th><th>Tipo</th><th>Registro</th></tr></thead><tbody>" + B.map(function (e) { return '<tr><td class="hora">' + esc(TB.hora(e.t)) + "</td><td>" + esc(RG.CORTOS[e.sello] || "") + "</td><td>" + esc(RG.TIPOS[e.tipo] || e.tipo) + "</td><td>" + esc(RG.texto(e)) + "</td></tr>"; }).join("") + "</tbody></table>" +
      (reg.recortadas ? '<p class="exp-nota">La bitácora guarda los últimos registros. Se recortaron ' + reg.recortadas + " de los más viejos.</p>" : "") : '<p class="exp-nota">Sin registros.</p>');
    return h + firmas("Firma del facilitador", "Firma de la mesa") + "</article>";
  }
  function doc1x1(x) {
    if (!x) return "";
    var R = ((D.seg.respuestas()[x.p.id] || {}).entregas) || {}, h = "<h2>Seguimiento en planta: día " + Math.max(0, Math.min(x.r.dia, 99)) + " de " + TB.DIAS + "</h2>";
    h += "<table><thead><tr><th>Entrega</th><th>Estado</th><th>Lo que entregó</th><th>Tu respuesta</th></tr></thead><tbody>" + x.r.celdas.map(function (c) {
      var X = ENT[c.id], r = R[c.id] && R[c.id].v === c.e.v ? R[c.id] : null, est = c.estado === "aprobada" ? "sellado" : c.estado === "enviada" ? "pidio" : c.estado === "devuelta" ? "devuelto" : "pendiente";
      return "<tr><td><b>" + esc(X.n) + '</b><br><span class="hora">Antes del día ' + X.dia + '</span></td><td><span class="exp-sello">' + RG.icono(est) + esc(c.tarde ? "Atrasada" : TB.ESTADO_1X1[c.estado]) + "</span>" + (c.e.enviada ? '<br><span class="hora">' + esc(TB.fecha(c.e.enviada)) + "</span>" : "") + "</td><td>" +
        X.campos.map(function (k) { return c.e.datos[k.id] ? "<p><b>" + esc(k.n) + "</b><br>" + esc(c.e.datos[k.id]).replace(/\n/g, "<br>") + "</p>" : ""; }).join("") + (c.e.fotos.length ? '<div class="exp-fotos">' + c.e.fotos.map(function (f) { return '<img src="' + f.img + '" alt="Foto de ' + esc(X.n) + '">'; }).join("") + "</div>" : "") + "</td><td>" +
        (r ? "<b>" + (r.accion === "aprobar" ? "Aprobada" : "Pediste más evidencia") + '</b><br><span class="hora">' + esc(TB.fecha(r.t)) + ", " + esc(r.por || "") + "</span>" + (r.nota ? "<p>" + esc(r.nota) + "</p>" : "") : "") + "</td></tr>";
    }).join("") + "</tbody></table>";
    return h;
  }
  function docPersona(m, p, F) {
    var P = pruebas(), q = m ? P.personas[m.arch + "/" + p.id] || {} : {}, a = nota(q.inicial, P.clave), b = nota(q.final, P.clave), ex = m ? explico(m, p) : [], x = fila1x1(F, p.nombre, p.planta), h = "";
    h += '<article class="exp-doc">' + cab(p.nombre, "Expediente personal. " + [p.planta, m ? m.nombre : p.mesa, m ? "Nivel " + (NIVEL[m.caso] || m.caso) : ""].filter(Boolean).join(". ") + ".");
    if (m) {
      h += '<h2>En la sala</h2><div class="exp-cifras"><div><b>' + ex.length + "</b><span>" + (ex.length === 1 ? "sello que explicó" : "sellos que explicó") + "</span></div>" + (a !== "" ? "<div><b>" + a + " de 10</b><span>prueba inicial</span></div>" : q.inicial ? "<div><b>Capturada</b><span>prueba inicial</span></div>" : "") +
        (b !== "" ? "<div><b>" + b + " de 10</b><span>prueba final</span></div>" : q.final ? "<div><b>Capturada</b><span>prueba final</span></div>" : "") + (a !== "" && b !== "" ? "<div><b>" + (b - a > 0 ? "+" : "") + (b - a) + "</b><span>diferencia</span></div>" : "") + "</div>";
      h += "<table><thead><tr><th>Sello de su mesa</th><th>Estado</th><th>Quién lo explicó</th><th>Hora y firma</th></tr></thead><tbody>" + m.sellos.map(function (s) {
        return "<tr><td>" + (s.explica === p.id ? "<b>" + esc(RG.NOMBRES[s.id]) + "</b>" : esc(RG.NOMBRES[s.id])) + "</td><td>" + selloTxt(s) + "</td><td>" + esc(s.explicaNombre || "") + '</td><td class="hora">' + (s.resp ? esc(TB.hora(s.resp.t)) + ", " + esc(s.resp.por || "") : "") + "</td></tr>";
      }).join("") + "</tbody></table>";
    }
    h += doc1x1(x) || (m ? '<h2>Seguimiento en planta</h2><p class="exp-nota">Todavía no está en el seguimiento de 30 días.</p>' : "");
    return h + firmas("Firma del facilitador", "Firma de " + p.nombre) + "</article>";
  }
  function abrir(titulo, docs) {
    var v = $("#tb-exp"); abridor = document.activeElement; D.cerrarMenu();
    v.innerHTML = '<div class="exp-barra"><h2>' + esc(titulo) + '</h2><button class="bt prim" data-a="exp-imprimir">Imprimir o guardar en PDF</button><button class="bt oscuro" data-a="exp-cerrar">Cerrar</button></div><div class="exp-rollo" tabindex="0">' + (docs || '<article class="exp-doc"><p>No hay nada que mostrar todavía.</p></article>') + "</div>";
    v.classList.add("ver"); v.setAttribute("data-titulo", titulo); $("[data-a=exp-imprimir]", v).focus();
  }
  function cerrar() { var v = $("#tb-exp"); v.classList.remove("ver"); v.innerHTML = ""; if (abridor && document.contains(abridor)) try { abridor.focus(); } catch (e) {} }
  function imprimir() { tituloAntes = document.title; document.title = "Taller DMAIC, " + ($("#tb-exp").getAttribute("data-titulo") || "Expediente").toLowerCase() + " " + sesion(); window.print(); }
  window.addEventListener("afterprint", function () { if (tituloAntes) { document.title = tituloAntes; tituloAntes = ""; } });

  function expMesas(arch) { var L = T.mesas.filter(function (m) { return !arch || m.arch === arch; }); abrir(arch && L[0] ? "Expediente de " + L[0].nombre : "Expediente de cada mesa", L.map(docMesa).join("")); }
  function expPersonas(arch, pid) {
    return conSeguimiento().then(function (F) {
      var docs = [], usados = {};
      T.mesas.forEach(function (m) { if (arch && m.arch !== arch) return; m.personas.forEach(function (p) { if (pid && p.id !== pid) return; var x = fila1x1(F, p.nombre, p.planta); if (x) usados[x.p.id] = 1; docs.push(docPersona(m, p, F)); }); });
      if (!arch) F.forEach(function (x) { if (!usados[x.p.id]) docs.push(docPersona(null, x.p, F)); });
      abrir(docs.length === 1 ? "Expediente personal" : "Expediente de cada persona", docs.join(""));
    });
  }
  function exp1x1(id) {
    return conSeguimiento().then(function (F) {
      var x = F.filter(function (f) { return f.p.id === id; })[0]; if (!x) return;
      var k = TB.idPersona(x.p.nombre, x.p.planta), m = null, p = null;
      T.mesas.forEach(function (mm) { mm.personas.forEach(function (pp) { if (!m && TB.idPersona(pp.nombre, pp.planta) === k) { m = mm; p = pp; } }); });
      abrir("Expediente personal", docPersona(m, p || x.p, F));
    });
  }

  D.accion("descargas", function (b) {
    if (T.menu && T.menuDe === b) { D.cerrarMenu(true); return; }
    D.menu('<button role="menuitem" data-a="bajar-excel">Excel con todo el registro<small>Sellos, personas, bitácora, mediciones, etapas y seguimiento</small></button><hr>' +
      '<button role="menuitem" data-a="exp-mesas">Expediente de cada mesa<small>Para imprimir o guardar en PDF</small></button><button role="menuitem" data-a="exp-personas">Expediente de cada persona<small>Sala, pruebas y seguimiento en planta</small></button><hr>' +
      '<button role="menuitem" data-a="bajar-respaldo">Respaldo de la sala<small>Un archivo con todo, por si hay que revisarlo después</small></button>', b);
  });
  D.accion("bajar-excel", function () { excel(); });
  D.accion("bajar-respaldo", respaldo);
  D.accion("exp-mesas", function () { expMesas(); });
  D.accion("exp-personas", function () { expPersonas(); });
  D.accion("exp-mesa", function (b) { expMesas(b.getAttribute("data-mesa")); });
  D.accion("exp-persona", function (b) { expPersonas(b.getAttribute("data-mesa"), b.getAttribute("data-persona")); });
  D.accion("exp-1x1", function (b) { exp1x1(b.getAttribute("data-p")); });
  D.accion("exp-imprimir", imprimir);
  D.accion("exp-cerrar", cerrar);

  D.desc = { excel: excel, hojas: hojas, expMesas: expMesas, expPersonas: expPersonas, exp1x1: exp1x1, cerrar: cerrar, respaldo: respaldo };
})();
