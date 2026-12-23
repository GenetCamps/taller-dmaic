/* Las rutas de las mesas lado a lado, para la plática de cierre: qué revisaron, qué descartaron, qué decidieron, cuánto gastaron y cuánto tardaron.
   Se puede proyectar: la columna del equipo real no se ve hasta que el facilitador la pide. Se cuelga de DM_TAB.comparar. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, RG = window.DM_REG, T = D.T, esc = TB.esc, $ = TB.$, $$ = TB.$$, MIN = 60000, PAUSA = 45 * MIN;
  var vista = "ruta", real = false;
  var VER = { no: ["La descartaron", "se descarta"], duda: ["Quedó en duda", "queda en duda"], sigue: ["Llevó al experimento", "lleva al experimento"] }, EST = { fuera: "La descartan", sigue: "La siguen", abierta: "Abierta" };
  var COMO = { medir: "midiendo piezas", pares: "buenas contra malas", historial: "separando datos", regresion: "con regresión", prueba: "con una prueba", otra: "de otra manera" };
  var QUE = { malas: "Solo las malas", todas: "Todas", muestra: "Una de cada diez" };
  var COL = { hora: "hora", turno: "turno", cargo: "quién la cargó", maq: "espumadora", molde: "molde", modelo: "modelo", color: "color del gasket", lote: "lote", batalla: "cómo entró el gasket", liner: "color del liner", pulido: "pulido", lugar: "en qué parte se despegó" };
  function n(o) { return Object.keys(o || {}).length; }
  function falta(t) { return '<span class="cmp-nada">' + (t || "Nada todavía") + "</span>"; }
  function chico(t) { return t ? "<small>" + esc(t) + "</small>" : ""; }
  function plural(k, uno, varios) { return k + " " + (k === 1 ? uno : varios); }
  function mesas() { var c = D.casoActual(); return T.mesas.filter(function (m) { return m.caso === c; }); }

  /* ---------- Cuánto tardó cada etapa ----------
     Sale de la bitácora: desde que la mesa entró a la etapa hasta que se la sellaste. Las pausas de más de 45 minutos no cuentan (comida, otro día). */
  function tiempos(m) {
    var reg = m.reg || {}, b = reg.bitacora || [], r = {};
    RG.SELLOS.forEach(function (id, i) {
      var ent = b.filter(function (e) { return e.tipo === "etapa" && e.d && e.d.a === id; })[0] || (i ? null : b[0]); if (!ent) return;
      var s = m.sellos.filter(function (x) { return x.id === id; })[0] || {}, fin = s.estado === "sellado" && s.resp ? s.resp.t : 0, sig = 0;
      if (!fin) { var ot = b.filter(function (e) { return e.tipo === "etapa" && e.t > ent.t && e.d && RG.SELLOS.indexOf(e.d.a) > i; })[0]; sig = ot ? ot.t : m.actualizado || (b[b.length - 1] || ent).t; }
      var hasta = Math.max(ent.t, fin || sig), ts = b.map(function (e) { return e.t; }).filter(function (t) { return t > ent.t && t < hasta; }).concat(hasta).sort(function (a, c) { return a - c; }), ms = 0, p = ent.t;
      ts.forEach(function (t) { if (t - p <= PAUSA) ms += t - p; p = t; });
      r[id] = { min: Math.round(ms / MIN), sello: !!fin };
    });
    return r;
  }

  /* ---------- Las filas ---------- */
  /* Cada fila: { t: qué es, s: aclaración, c: [una celda por mesa], r: lo del equipo real }. Un grupo es { g: título }. */
  function fila(t, s, M, f, r) { return { t: t, s: s, c: M.map(function (m) { return f(m) || falta(); }), r: r || "" }; }
  function bl(m) { return ((m.reg || {}).avance || {}).black || {}; }
  function av(m, k) { return ((m.reg || {}).avance || {})["green." + k]; }
  function med(m) { return ((m.reg || {}).bitacora || []).filter(function (b) { return b.tipo === "medicion"; }).length; }
  function ent(m) { var o = {}; ((m.reg || {}).bitacora || []).forEach(function (b) { if (b.tipo === "entrevista" && b.d) o[b.d.con || "?"] = 1; }); return n(o); }
  function ruta(M, caso) {
    var F = [];
    if (caso === "black") {
      var L = D.traer("black_lineas"), G = D.traer("guia_black") || {}, V = G.lineas || {};
      F.push({ g: "Qué fueron a ver" });
      F.push(fila("Áreas visitadas", "", M, function (m) { var k = n(bl(m).areas); return k ? k + " de 10" : ""; }));
      F.push(fila("La hoja de registro", "Qué anotaron de las puertas", M, function (m) {
        var t = bl(m).traza || {}, h = (t.hojas || [])[(t.hojas || []).length - 1]; if (!h) return "";
        var pri = t.hojas[0]; return esc(QUE[h.que]) + chico(h.cols.map(function (c) { return COL[c] || c; }).join(", ")) + (t.hojas.length > 1 ? chico("La cambiaron " + plural(t.hojas.length - 1, "vez", "veces") + ". Empezaron con: " + QUE[pri.que].toLowerCase()) : "") + (h.que !== "malas" && h.cols.indexOf("lugar") >= 0 && t.div ? chico(t.div[0] * t.div[1] > 1 ? "Dividieron la puerta en " + t.div[0] * t.div[1] : "No dividieron la puerta") : "");
      }, (G.equipo_real || []).filter(function (x) { return /puertas|cuadrantes/.test(x.dato); }).map(function (x) { return "<p>" + esc(x.dato) + "</p>"; }).join("")));
      F.push({ g: "Qué hicieron con cada línea" });
      /* Primero las que alguna mesa abrió. Las demás van en un solo renglón, y completas al mostrar al equipo real. */
      var todas = (L && L.lineas) || [], abierta = function (l) { return M.some(function (m) { return (bl(m).lineas || {})[l.id]; }); }, cerradas = real ? [] : todas.filter(function (l) { return !abierta(l); }).map(function (l) { return l.titulo.charAt(0).toLowerCase() + l.titulo.slice(1); });
      todas.filter(abierta).concat(real ? todas.filter(function (l) { return !abierta(l); }) : []).forEach(function (l) {
        var v = V[l.id];
        F.push(fila(esc(l.titulo), "", M, function (m) { var s = bl(m), e = (s.lineas || {})[l.id], h = (s.revisadas || {})[l.id] || []; return e ? '<b class="cmp-e ' + e + '">' + EST[e] + "</b>" + chico(h.length ? "La revisaron " + h.map(function (x) { return COMO[x] || x; }).join(" y ") : "Sin revisar") : falta("No la abrieron"); },
          v ? "<b>" + (v.origen === "supuesto" ? "Supuesto del curso: " + VER[v.final][1] : VER[v.final][0]) + "</b>" + chico(v.porque) : ""));
      });
      if (cerradas.length) F.push(fila("Las que nadie abrió", "", M, function () { return " "; })), F[F.length - 1].junta = esc(cerradas.join(", ")) + ".";
      if (!L) F.push({ nota: "Para ver cada línea hace falta la llave de los casos en esta computadora." });
      F.push({ g: "Cuánto gastaron" });
      F.push(fila("Días del proyecto", "De 30", M, function (m) { var t = bl(m).traza; return t && t.dia ? '<b class="cifra">' + t.dia + "</b>" : ""; }));
      F.push(fila("Corridas del experimento", "De 16", M, function (m) { var x = bl(m).exp || {}, s = n(x.sep); return x.pagadas ? '<b class="cifra">' + x.pagadas + "</b>" + chico((x.conf ? "Con confirmación" : "Sin confirmar") + (s ? ". " + plural(s, "par separado", "pares separados") : "")) : ""; }, "<b>16 corridas</b>" + chico("48 puertas, cuatro respuestas en cada una")));
    } else if (caso === "green") {
      F.push({ g: "Qué fueron a ver" });
      F.push(fila("Máquinas visitadas", "", M, function (m) { var k = n(av(m, "vistas")); return k ? String(k) : ""; }));
      F.push(fila("Mediciones registradas", "", M, function (m) { return med(m) ? String(med(m)) : ""; }));
      F.push(fila("Personas entrevistadas", "", M, function (m) { return ent(m) ? String(ent(m)) : ""; }));
      F.push(fila("Estudio de medición", "", M, function (m) { return av(m, "msa") ? "Lo hicieron" : ""; }, "Lo hicieron"));
      F.push({ g: "Cuánto gastaron" });
      F.push(fila("Corridas del experimento", "De 16", M, function (m) { var k = av(m, "doe_corridas"); return k ? '<b class="cifra">' + k + "</b>" : ""; }, "<b>16 corridas</b>"));
    } else {
      F.push({ g: "Qué fueron a ver" });
      F.push(fila("Puntos de la planta", "De 11", M, function (m) { var k = (((m.estado || {}).gemba || {}).vistos || []).length; return k ? String(k) : ""; }));
      F.push(fila("Personas entrevistadas", "", M, function (m) { var c = (m.estado || {}).chats || {}, k = Object.keys(c).filter(function (p) { return (c[p] || []).some(function (x) { return x.de === "yo"; }); }).length || ent(m); return k ? String(k) : ""; }));
      F.push(fila("Mediciones registradas", "", M, function (m) { return med(m) ? String(med(m)) : ""; }));
    }
    F.push({ g: "A dónde llegaron" });
    F.push(fila("Su final", "", M, function (m) { var K = D.camino(m); return K && K.titulo ? "<b>" + esc(K.titulo) + "</b>" + chico(K.total && K.hechas < K.total ? "Hasta ahora, con " + K.hechas + " de " + K.total + " decisiones" : "") + chico(K.leccion || "") : ""; }));
    F.push(fila("Lo que corrigieron", "", M, function (m) { var K = D.camino(m), c = (K && K.corregidos) || []; return c.length ? c.map(function (x) { return "<p>" + esc(x.que) + "</p>"; }).join("") : ""; }));
    return F;
  }
  function decisiones(M, caso) {
    if (caso === "yellow") return [{ nota: "En Yellow las decisiones se ven en el final de cada mesa y al abrir su expediente." }];
    var G = D.traer("guion_" + caso); if (!G) return [{ nota: "Para ver las decisiones hace falta la llave de los casos en esta computadora." }];
    var por = M.map(function (m) { var o = {}; D.decisiones(m).forEach(function (x) { o[x.e.id] = x; }); return o; });
    return (G.escenas || []).map(function (e) {
      var q = (e.decision || {}).real || {};
      return { t: esc(e.titulo), s: D.quita((e.decision || {}).pregunta), r: esc(D.quita((q.que || {}).dato)), c: por.map(function (o) {
        var x = o[e.id]; if (!x || !x.op) return falta("Sin decidir");
        if (x.op === "real") return real ? '<b class="cmp-e sigue">Igual que el equipo</b>' : esc(D.quita((q.que || {}).dato));
        return esc(x.alt ? D.quita(x.alt.opcion) : "Otro camino") + (x.corrige ? chico("Después corrigieron: «" + x.corrige + "»") : "");
      }) };
    });
  }
  function tiempo(M, caso) {
    var E = D.guia.etapas(caso), X = M.map(tiempos), tot = M.map(function () { return 0; }), plan = 0;
    var F = E.map(function (e) {
      plan += e.min || 0;
      return { t: esc(e.nombre), s: e.min ? "Planeado: " + e.min + " min" : "", c: X.map(function (x, i) { var y = x[e.id]; if (!y) return falta("Sin empezar"); tot[i] += y.min; var d = e.min ? y.min - e.min : 0; return '<b class="cifra">' + y.min + "</b> min" + chico((y.sello ? "" : "Todavía sin sello. ") + (!e.min || Math.abs(d) < 3 ? "" : d > 0 ? d + " más de lo planeado" : y.sello ? -d + " menos de lo planeado" : "")); }) };
    });
    F.push({ t: "Total", s: plan ? "Planeado: " + plan + " min" : "", total: true, c: tot.map(function (t) { return '<b class="cifra">' + t + "</b> min"; }) });
    F.push({ nota: "Cuenta desde que la mesa entra a la etapa hasta que la sellas. No cuenta las pausas de más de 45 minutos." });
    return F;
  }

  function cuerpo() {
    var caso = D.casoActual(), M = mesas(), otras = T.mesas.length - M.length; if (!M.length) return '<p class="ayuda">Todavía no hay mesas en la sesión.</p>';
    var F = vista === "ruta" ? ruta(M, caso) : vista === "tiempo" ? tiempo(M, caso) : decisiones(M, caso), con = real && vista !== "tiempo", k = M.length + 1 + (con ? 1 : 0), notas = F.filter(function (f) { return f.nota; }), filas = F.filter(function (f) { return !f.nota; });
    return (filas.length ? '<div class="cmp-rueda"><table class="cmp"><thead><tr><td></td>' + M.map(function (m) { return '<th scope="col">' + esc(m.nombre) + chico(m.personas.map(function (p) { return p.nombre.split(" ")[0]; }).join(", ")) + "</th>"; }).join("") + (con ? '<th scope="col" class="cmp-real">El equipo real</th>' : "") + "</tr></thead><tbody>" +
      filas.map(function (f) { return f.g ? '<tr class="cmp-g"><th colspan="' + k + '" scope="colgroup">' + f.g + "</th></tr>" : "<tr" + (f.total ? ' class="cmp-total"' : "") + '><th scope="row">' + f.t + chico(f.s) + "</th>" + (f.junta ? '<td colspan="' + M.length + '">' + f.junta + "</td>" : f.c.map(function (c) { return "<td>" + c + "</td>"; }).join("")) + (con ? '<td class="cmp-real">' + (f.r || "") + "</td>" : "") + "</tr>"; }).join("") + "</tbody></table></div>" : "") +
      notas.map(function (f) { return '<p class="ayuda">' + f.nota + "</p>"; }).join("") + (otras ? '<p class="ayuda">' + (otras === 1 ? "Hay una mesa en otro nivel y no entra aquí." : "Hay " + otras + " mesas en otro nivel y no entran aquí.") + "</p>" : "");
  }
  D.accion("comparar", function () {
    var V = [["ruta", "Su ruta"], ["decisiones", "Sus decisiones"], ["tiempo", "Sus tiempos"]]; vista = "ruta"; real = false;
    D.abrirHoja({ clase: "centro ancha cmp-hoja", titulo: "Las mesas lado a lado", html: D.cabHoja("Las mesas lado a lado", "Se puede proyectar", '<div class="tb-vistas claro" role="group" aria-label="Qué comparar">' + V.map(function (v) { return '<button type="button" data-cmp="' + v[0] + '">' + v[1] + "</button>"; }).join("") + '</div><button type="button" class="bt chico" id="cmp-real" aria-pressed="false">Mostrar al equipo real</button><button type="button" class="bt chico" id="cmp-imp">Imprimir</button>') + '<div class="hoja-cuerpo" id="hj-cmp"></div>',
      alAbrir: function (h) {
        function pinta() { var c = $("#hj-cmp", h); c.innerHTML = cuerpo(); $$("[data-cmp]", h).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-cmp") === vista); }); var r = $("#cmp-real", h); r.setAttribute("aria-pressed", real); r.textContent = real ? "Ocultar al equipo real" : "Mostrar al equipo real"; r.hidden = vista === "tiempo" || D.casoActual() === "yellow"; }
        $$("[data-cmp]", h).forEach(function (b) { b.onclick = function () { vista = b.getAttribute("data-cmp"); pinta(); $("#hj-cmp", h).scrollTop = 0; }; });
        $("#cmp-real", h).onclick = function () { real = !real; pinta(); };
        $("#cmp-imp", h).onclick = function () { var b = document.body; b.classList.add("imp-cmp"); window.addEventListener("afterprint", function () { b.classList.remove("imp-cmp"); }, { once: true }); window.print(); };
        pinta();
      }, repintar: function () { D.poner("hj-cmp", cuerpo()); } });
  });
  D.comparar = { cuerpo: cuerpo, tiempos: tiempos };
})();
