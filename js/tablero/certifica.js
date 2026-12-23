/* Certificar a una mesa. Una mesa está certificada cuando tiene los siete sellos de su nivel.
   Antes de poner el séptimo, o el del cierre, el facilitador ve en claro qué falta, a qué final llegó la mesa, qué desvíos siguen
   sin corregir y qué escribieron al corregir. Al sellarlo, el tablero lo anuncia. Se cuelga de DM_TAB.cert. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, RG = window.DM_REG, T = D.T, esc = TB.esc, $ = TB.$;
  var NIVEL = { yellow: "Yellow", green: "Green", black: "Black" }, ULTIMO = RG.SELLOS[RG.SELLOS.length - 1], reloj = null;
  function cinta(m) { return (NIVEL[m.caso] || m.caso) + " Belt"; }
  function certificada(m) { return m.sellos.length === 7 && m.sellos.every(function (s) { return s.estado === "sellado"; }); }
  function faltan(m, menos) { return m.sellos.filter(function (s) { return s.estado !== "sellado" && s.id !== menos; }); }
  /* Este sello pide revisar antes: es el que completa los siete, o es el del cierre */
  function toca(m, id) { return id === ULTIMO || !faltan(m, id).length; }
  function completa(m, id) { return !faltan(m, id).length; }
  function nombres(l) { var t = l.map(function (s) { return RG.CORTOS[s.id]; }); return t.length > 1 ? t.slice(0, -1).join(", ") + " y " + t[t.length - 1] : t[0] || ""; }

  /* Lo que se alcanza a leer en la placa, en una línea */
  function resumen(m, id) {
    var f = faltan(m, id), K = D.camino(m), n = K && K.vivos ? K.vivos.length : 0;
    return "<b>" + (f.length ? (f.length === 1 ? "Falta 1 sello: " : "Faltan " + f.length + " sellos: ") + esc(nombres(f)) + "." : "Los otros seis están sellados.") + "</b> " +
      (K && K.titulo ? "Final: " + esc(K.titulo) + "." + (n ? " " + (n === 1 ? "1 desvío sin corregir." : n + " desvíos sin corregir.") : K.corregidos.length ? " Corrigieron su rumbo." : "") : "Todavía no hay camino que mostrar.");
  }
  function cuerpo(arch, id) {
    var m = D.mesaDe(arch); if (!m) return '<p class="ayuda">Esta mesa ya no está en la sesión.</p>';
    var s = m.sellos.filter(function (x) { return x.id === id; })[0], f = faltan(m, id), K = D.camino(m), quien = T.explica || s.explica, p = m.personas.filter(function (x) { return x.id === quien; })[0], ya = s.estado === "sellado";
    var h = '<section><h3>Sus sellos</h3><ol class="ct-sellos">' + m.sellos.map(function (x) { return '<li class="' + x.estado + (x.id === id ? " este" : "") + '">' + D.maqueta.simbolo(x.id === id && !ya ? "pidio" : x.estado) + "<b>" + RG.CORTOS[x.id] + "</b><small>" + (x.id === id && !ya ? "El que vas a poner" : RG.ESTADOS[x.estado]) + "</small></li>"; }).join("") + "</ol>" +
      '<p class="ct-dice ' + (f.length ? "falta" : "ok") + '">' + (f.length ? (f.length === 1 ? "Falta el sello de " : "Faltan los sellos de ") + esc(nombres(f)) + ". Puedes sellar " + esc(RG.CORTOS[id].toLowerCase()) + ", pero la mesa se certifica hasta tener los siete." : "Los otros seis están sellados. Con este, la mesa ya es " + esc(cinta(m)) + ".") + "</p></section>";
    h += '<section class="cl"><h3>El camino que tomó<small>Solo lo ves tú</small></h3><div class="cl-cont ct-camino">' + (!K ? "<p>La mesa todavía no manda sus decisiones.</p>" : K.falta && !K.titulo ? "<p>Para ver el camino hace falta la carpeta privado/ en esta computadora.</p>" : D.caminoHtml(K) + (!K.vivos.length && !K.corregidos.length ? "<p>No tuvo desvíos.</p>" : "")) + "</div></section>";
    if (p) h += "<p><b>Lo explica " + esc(p.nombre) + (p.planta ? ", de " + esc(p.planta) : "") + ".</b> Queda con hora y con tu nombre" + (T.nombre ? ", " + esc(T.nombre) : "") + ".</p>";
    return h + '<div class="acciones ct-acc">' + (ya ? '<button type="button" class="bt" data-a="cerrar-hoja">Cerrar</button>' : '<button type="button" class="bt ok grande" data-a="certificar">' + (f.length ? "Sellar " + esc(RG.CORTOS[id].toLowerCase()) : "Certificar como " + esc(cinta(m))) + '</button><button type="button" class="bt" data-a="cert-devolver">Devolver con nota</button><button type="button" class="lnk" data-a="mesa" data-mesa="' + esc(arch) + '">Ver todo contra la clave</button>') + "</div>";
  }
  function abrir(arch, id) {
    var m = D.mesaDe(arch); if (!m || T.proyecta) return; var c = completa(m, id);
    T.sel = { arch: arch, sello: id }; T.selManual = true;
    D.abrirHoja({ clase: "centro", titulo: "Antes de certificar", html: D.cabHoja(c ? "¿Certificas a " + esc(m.nombre) + "?" : esc(m.nombre) + ", sello de " + esc(D.de(id)), "Nivel " + (NIVEL[m.caso] || esc(m.caso)) + ". Revísalo antes de sellar") + '<div class="hoja-cuerpo" id="hj-cert">' + cuerpo(arch, id) + "</div>",
      alAbrir: function (h) { T.html["hj-cert"] = cuerpo(arch, id); var b = $('[data-a="certificar"]', h); if (b) b.setAttribute("autofocus", ""); }, repintar: function () { D.poner("hj-cert", cuerpo(arch, id)); } });
  }
  D.accion("certificar", function () { D.cerrarHoja(true); D.responder("sellar", true); });
  D.accion("cert-devolver", function () { D.cerrarHoja(true); D.responder("devolver"); });

  /* ---------- El anuncio: una cinta del color del nivel cruza la sala. La ceremonia grande es en la pantalla de la mesa. ---------- */
  function cerrar() { clearTimeout(reloj); var f = $("#tb-fiesta"); if (!f) return false; f.remove(); return true; }
  function celebrar(m) {
    cerrar(); if (!$("#tb-campo")) return; var d = document.createElement("div"), luz = ""; d.id = "tb-fiesta"; d.className = "fs " + m.caso;
    for (var i = 0; i < 16; i++) luz += '<i style="--x:' + (3 + i * 6.2).toFixed(1) + "%;--r:" + (i * 137 % 900) + "ms;--y:" + (40 + i * 53 % 90) + 'px"></i>';
    d.innerHTML = '<div class="fs-luz" aria-hidden="true">' + luz + '</div><div class="fs-cinta"><div role="status"><h2>' + esc(m.nombre) + " ya es " + esc(cinta(m)) + "</h2><p>" + esc(m.personas.map(function (p) { return p.nombre.split(" ")[0]; }).join(", ")) + '</p></div><button type="button" class="bt" data-a="fiesta-ver" data-mesa="' + esc(m.nombre) + '" data-caso="' + esc(m.caso) + '">Proyectar la ceremonia</button><button type="button" class="bt" data-a="fiesta-cerrar">Seguir</button></div>';
    $("#tb-campo").appendChild(d); reloj = setTimeout(cerrar, 9000);
  }
  D.accion("fiesta-ver", function (b) { window.open("academia.html?certificar=" + encodeURIComponent(b.dataset.caso) + "&mesa=" + encodeURIComponent(b.dataset.mesa), "_blank"); });
  D.accion("fiesta-cerrar", function () { cerrar(); $("#tb-principal").focus({ preventScroll: true }); });

  D.cert = { certificada: certificada, faltan: faltan, toca: toca, completa: completa, resumen: resumen, abrir: abrir, celebrar: celebrar, cerrar: cerrar, cinta: cinta };
})();
