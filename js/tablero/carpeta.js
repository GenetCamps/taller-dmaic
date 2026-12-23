/* Las carpetas en el modo facilitador: la carpeta guía, la de cada mesa, los ejemplos que les abre y las pistas que les manda. Y la entrada a los tres talleres.
   Lo que manda viaja en sesion.json, clave «carpeta»: { «*» o archivo de la mesa: { pistas: [{ t, caso, txt }], ejemplos: { «nivel.hoja»: t } } }.
   La mesa lo recibe con js/registro.js (recibirFac). Nada de esto escribe en los formatos de la mesa. */
(function () {
  "use strict";
  var D = window.DM_TAB, SY = window.DM_SYNC, TB = window.DM_TB, RG = window.DM_REG, CP = window.DM_CARPETA, F = window.DM_FORMATOS, T = D.T, esc = TB.esc, $ = TB.$, $$ = TB.$$;
  var NIV = { yellow: "Yellow", green: "Green", black: "Black" };
  function nivel() { var c = D.casoActual(); return NIV[c] ? c : "yellow"; }
  function mandado(arch) { var o = T.carpeta || {}, a = o["*"] || {}, b = o[arch] || {}; return { pistas: (a.pistas || []).concat(b.pistas || []).sort(function (x, y) { return y.t - x.t; }), ejemplos: Object.assign({}, a.ejemplos, b.ejemplos) }; }
  function mandar(arch, cambiar) {
    return SY.editarArchivo("sesion.json", function (o) { o = o || { esquema: 1, creada: Date.now(), entregas: {} }; o.carpeta = o.carpeta || {}; var x = o.carpeta[arch] = o.carpeta[arch] || {}; x.pistas = x.pistas || []; x.ejemplos = x.ejemplos || {}; cambiar(x); return o; })
      .then(function (o) { T.carpeta = o.carpeta; delete T.html["hj-mesa"]; D.pintar(); return o; });
  }

  /* ---------- La carpeta guía ---------- */
  D.accion("carpeta-guia", function (b) {
    if (T.proyecta) { D.aviso("Deja de proyectar para abrir tu carpeta guía. Adentro puedes proyectar solo la hoja", "alerta"); return; }
    var c = nivel(), et = D.guia && D.guia.etapaActual ? D.guia.etapaActual() : "", id = b && b.getAttribute("data-f"), f = id ? F.uno(id) : F.de(c).filter(function (x) { return x.s === et; })[0];
    CP.guia({ caso: c, id: f ? f.id : undefined });
  });

  /* ---------- La carpeta de una mesa ---------- */
  D.carpetaMesa = function (m) {
    var L = CP.resumen(m.caso, (m.reg || {}).carpeta), con = L.filter(function (x) { return x.e !== "blanco"; }), env = mandado(m.arch), a = ' data-mesa="' + esc(m.arch) + '"';
    var h = '<section><h3>Su carpeta<small>' + (con.length ? con.length + (con.length === 1 ? " hoja" : " hojas") + " con algo escrito, de " + L.length : "Todavía no escriben en ninguna hoja") + "</small></h3>";
    if (con.length) h += '<div class="fichas">' + con.map(function (x) { return '<button class="ficha" data-a="carpeta-mesa"' + a + ' data-f="' + x.id + '">' + esc(x.c) + "<small>" + CP.TXT[x.e] + "</small></button>"; }).join("") + "</div>";
    h += '<div class="acciones" style="margin-top:var(--e3)"><button class="bt" data-a="carpeta-mesa"' + a + ">Abrir su carpeta</button><button class=\"bt\" data-a=\"pista\"" + a + ">Mandarle una pista</button></div>";
    if (env.pistas.length) h += '<p class="ayuda" style="margin-top:var(--e2)">Última pista, a las ' + TB.hora(env.pistas[0].t) + ": " + esc(env.pistas[0].txt) + "</p>";
    return h + "</section>";
  };
  D.accion("carpeta-mesa", function (b) {
    if (T.proyecta) { D.aviso("Deja de proyectar para abrir la carpeta de una mesa", "alerta"); return; }
    var arch = b.getAttribute("data-mesa"), m = D.mesaDe(arch); if (!m) return; var c = m.caso;
    CP.ver({ caso: c, mesa: m.nombre, valores: (m.reg || {}).carpeta || {}, id: b.getAttribute("data-f") || undefined,
      abierto: function (id) { return !!mandado(arch).ejemplos[c + "." + id]; },
      falta: function (id) { var f = F.uno(id), y = D.mesaDe(arch), s = y && y.sellos.filter(function (x) { return x.id === f.s; })[0]; return s && s.estado !== "sellado" ? (RG.CORTOS[f.s] || f.s) : ""; },
      abrirles: function (id) { return mandar(arch, function (x) { x.ejemplos[c + "." + id] = Date.now(); }).then(function () { D.aviso(m.nombre + " ya puede comparar su hoja con el ejemplo"); }, function (e) { D.aviso("No se pudo abrir el ejemplo. Revisa la conexión.", "mal"); throw e; }); } });
  });

  /* ---------- Pistas ----------
     Preguntas que los mueven sin decirles qué hay ni dónde. No llevan datos de los casos reales. */
  var PISTAS = {
    todas: ["¿Qué de lo que dicen lo vieron ustedes y qué se lo contaron?", "Vuelvan a la planta. ¿Con quién no han hablado?", "¿Ya fueron en otro turno?", "Midan antes de opinar. ¿Qué instrumento les sirve?", "Eso es una opinión. ¿Cómo la comprobarían?", "¿Dónde podría pasar y no pasa?", "Lean su cadena de porqués de abajo hacia arriba.", "¿Qué estándar aplica ahí? ¿Quién lo escribió y cuándo?"],
    yellow: ["Sigan una pieza de principio a fin, con reloj.", "Las piezas esperan. ¿Cuánto y por qué?", "Comparen lo que dice la hoja de la pared con lo que dice el fabricante."],
    green: ["No miren la máquina completa: vayan zona por zona.", "¿Qué puso ahí la gente para que funcione? ¿Qué está compensando?", "Una receta que nadie ha corrido, ¿es una mejora?"],
    black: ["Todo está marcado como bien. ¿Con qué número?", "Si mejora una respuesta, ¿cuál empeora?", "Escriban lo que van a descartar y con qué dato."]
  };
  D.accion("pista", function (b) {
    if (!SY.sesion()) { D.aviso("Primero abre una sesión", "alerta"); return; }
    var para = (b && b.getAttribute("data-mesa")) || "*", caso = function () { var m = D.mesaDe(para); return m ? m.caso : nivel(); };
    function lista() { return (PISTAS[caso()] || []).concat(PISTAS.todas).map(function (t) { return '<button type="button" class="ficha" data-pi="' + esc(t) + '">' + esc(t) + "</button>"; }).join(""); }
    function quien() { return '<button type="button" class="ficha" data-pp="*" aria-pressed="' + (para === "*") + '">Todas las mesas</button>' + T.mesas.map(function (m) { return '<button type="button" class="ficha" data-pp="' + esc(m.arch) + '" aria-pressed="' + (para === m.arch) + '">' + esc(m.nombre) + "</button>"; }).join(""); }
    D.abrirHoja({ clase: "centro", titulo: "Mandar una pista", html: D.cabHoja("Mandar una pista", "Les aparece en la pantalla y se queda en su carpeta") +
      '<form class="hoja-cuerpo" id="f-pista"><section><h3>¿A quién?</h3><div class="fichas" id="pi-q"></div></section><label class="campo">Tu pista<textarea name="t" rows="3" maxlength="280" placeholder="Una pregunta los mueve más que una respuesta"></textarea></label><div class="acciones"><button class="bt prim">Mandar la pista</button></div><section><h3>Para empezar</h3><div class="fichas" id="pi-l"></div></section></form>',
      alAbrir: function (h) {
        var f = $("#f-pista", h); function pinta() { $("#pi-q", h).innerHTML = quien(); $("#pi-l", h).innerHTML = lista(); } pinta(); f.elements.t.focus();
        h.addEventListener("click", function (e) { var x = e.target.closest("[data-pi],[data-pp]"); if (!x) return; if (x.hasAttribute("data-pi")) { f.elements.t.value = x.getAttribute("data-pi"); f.elements.t.focus(); } else { para = x.getAttribute("data-pp"); pinta(); var y = $('[data-pp="' + para + '"]', h); if (y) y.focus(); } });
        f.onsubmit = function (e) {
          e.preventDefault(); var t = f.elements.t.value.trim(), bt = $(".bt.prim", f); if (!t) { f.elements.t.focus(); return; } bt.disabled = true;
          var niveles = para === "*" ? T.mesas.map(function (m) { return m.caso; }).filter(function (c, i, l) { return l.indexOf(c) === i; }) : [caso()], ah = Date.now();
          mandar(para, function (x) { (niveles.length ? niveles : [nivel()]).forEach(function (c, i) { x.pistas.push({ t: ah + i, caso: c, txt: t }); }); x.pistas = x.pistas.slice(-30); })
            .then(function () { D.aviso("Pista enviada a " + (para === "*" ? "todas las mesas" : (D.mesaDe(para) || {}).nombre)); D.cerrarHoja(); }, function () { bt.disabled = false; D.aviso("No se pudo mandar. Revisa la conexión.", "mal"); });
        };
      } });
  });

  /* ---------- La entrada a los tres talleres ----------
     Green y Black llevan datos reales: en internet se leen del repositorio privado, con la llave. Se escribe una vez y dura lo que dure abierta la ventana. */
  var enLinea = /(^|\.)github\.io$/.test(location.hostname);
  function puedo(c) { var S = SY.sesion(); return c === "yellow" || !enLinea || !!(S && S.t) || SY.hayLlave(); }
  D.taller = function (c, clase, extra) {
    var t = (extra ? extra[0] : NIV[c]) + (extra ? "<small>" + extra[1] + "</small>" : ""), rol = extra ? ' role="menuitem"' : "";
    return puedo(c) ? '<a class="' + clase + '"' + rol + ' href="' + c + '.html?fac" target="_blank" rel="opener">' + t + "</a>" : '<button type="button" class="' + clase + '"' + rol + ' data-a="llave" data-nivel="' + c + '">' + t + "</button>";
  };
  D.accion("llave", function (b) {
    var c = (b && b.getAttribute("data-nivel")) || "green";
    function listo(h) {
      T.html = {}; D.pintar(); /* con llave ya se pueden leer la guía y la clave de Green y Black */
      $("#hj-llave", h).innerHTML = "<p>Llave aceptada. Puedes entrar a los dos mientras no cierres esta ventana.</p><div class=\"acciones\">" + ["green", "black"].sort(function (x) { return x === c ? -1 : 1; }).map(function (x, i) { return '<a class="bt' + (i ? "" : " prim") + '" href="' + x + '.html?fac" target="_blank" rel="opener">Entrar a ' + NIV[x] + "</a>"; }).join("") + "</div>"; $("a", $("#hj-llave", h)).focus(); D.pintar();
    }
    D.abrirHoja({ clase: "centro", titulo: "Abrir Green y Black", html: D.cabHoja("Abrir Green y Black", "Llevan datos reales de proyectos, por eso piden llave") +
      '<form class="hoja-cuerpo" id="hj-llave"><p>Los datos de estos dos niveles no están en la página pública: viven en tu repositorio privado y se leen con una llave. Escríbela una vez y abre los dos.</p><label class="campo">Tu llave<input name="t" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_"></label><p class="ayuda" id="ll-err" role="alert"></p><div class="acciones"><button class="bt prim">Usar esta llave</button></div>' +
      '<section><h3>Cómo se crea</h3><p class="ayuda">En GitHub: Settings, Developer settings, Fine-grained tokens. Que solo abra el repositorio taller-dmaic-datos, con permiso Contents de lectura y escritura, y que venza en 1 día.</p></section><section><h3>Y las mesas, ¿cómo entran?</h3><p class="ayuda">Ellas no escriben ninguna llave. Abre la sesión del día con «Entre computadoras» y mándales el enlace: ya la lleva dentro.</p></section></form>',
      alAbrir: function (h) {
        var f = $("#hj-llave", h); f.elements.t.focus();
        f.onsubmit = function (e) {
          e.preventDefault(); var t = f.elements.t.value.trim(), bt = $(".bt.prim", f), er = $("#ll-err", f); if (!t) { f.elements.t.focus(); return; } bt.disabled = true; bt.textContent = "Probando la llave"; er.textContent = "";
          SY.probarLlave(t).then(function (r) {
            if (r === "ok") { listo(h); return; } bt.disabled = false; bt.textContent = "Usar esta llave"; f.elements.t.select();
            er.textContent = r === "llave" ? "GitHub no reconoce esa llave. Puede estar vencida o incompleta." : r === "permiso" ? "La llave funciona, pero no abre el repositorio taller-dmaic-datos. Revisa el permiso Contents." : "No se pudo conectar con GitHub. Revisa tu internet.";
          });
        };
      } });
  });
})();
