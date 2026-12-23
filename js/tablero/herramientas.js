/* Herramientas: fichas cortas para el facilitador, para consultar de pie. Solo las ve él y no abren mientras proyecta.
   Lo general sale de datos/guia_herramientas.js (DM_HERR). Lo de «En este caso» sale de privado/guia_herramientas.json; si falta, la ficha sirve igual.
   Acción «herramientas»: abre el panel con las de la etapa en curso primero. Con data-h="<id>" abre directo esa ficha.
   Además pinta la guía corta (#tb-guias): el panel de la derecha con el resumen de las herramientas de la etapa. Recuerda si quedó abierto. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, T = D.T, esc = TB.esc, $ = TB.$, $$ = TB.$$;
  var NIV = { yellow: "Yellow", green: "Green", black: "Black" }, ORD = ["yellow", "green", "black"];
  var ORIGEN = { real: "Real", pendiente: "Pendiente", supuesto: "Supuesto del curso", cuenta: "Cuenta de esta guía", ficticio: "Caso ficticio" };
  var E = { nivel: "todas", id: "", q: "", etapa: "", abiertas: {}, ficha: false }, CASO = null, pedido = null, hoja = null;

  function lista() { return (window.DM_HERR && window.DM_HERR.lista) || []; }
  function de(id) { return lista().filter(function (x) { return x.id === id; })[0] || null; }
  function llano(t) { return String(t == null ? "" : t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function traerCaso() {
    if (!pedido) pedido = fetch("privado/guia_herramientas.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (j) { CASO = (j && j.fichas) || null; if (!CASO) pedido = null; return CASO; });
    return pedido;
  }
  function delCaso(id) {
    var L = (CASO && CASO[id]) || [];
    if (!NIV[E.nivel]) return L;
    return L.filter(function (x) { return x.n === E.nivel; }).concat(L.filter(function (x) { return x.n !== E.nivel; }));
  }
  /* Igual que la guía en vivo: si todavía no se marca etapa, cuenta la primera */
  function etapaEnCurso(c) { var g = D.guia; if (!g) return ""; var L = (g.etapas && g.etapas(c)) || [], id = g.etapaActual ? g.etapaActual() : ""; return L.some(function (e) { return e.id === id; }) ? id : (L[0] || {}).id || ""; }
  function enNivel(x) { return E.nivel === "todas" || !!x.en[E.nivel]; }
  function enEtapa(x) { var c = D.casoActual(); return !!E.etapa && E.nivel === c && (x.en[c] || []).indexOf(E.etapa) >= 0; }

  /* ---------- Buscador: cada palabra debe aparecer; pesa más el nombre ---------- */
  function palabras() { return llano(E.q).split(/\s+/).filter(Boolean); }
  function textos(x) { return { nombre: llano(x.nombre + " " + x.corto), otros: llano(x.otros), todo: llano(JSON.stringify([x.para, x.usala, x.no, x.di, x.devuelve, x.pasos, x.lee, x.error, x.datos, x.preguntas, delCaso(x.id).map(function (c) { return c.t; })])) }; }
  function puntos(x) {
    var t = textos(x), n = 0, P = palabras();
    for (var i = 0; i < P.length; i++) {
      var p = P[i], v = (" " + t.nombre).indexOf(" " + p) >= 0 ? 9 : t.nombre.indexOf(p) >= 0 ? 6 : (" " + t.otros).indexOf(" " + p) >= 0 ? 4 : t.otros.indexOf(p) >= 0 ? 2 : t.todo.indexOf(p) >= 0 ? 1 : 0;
      if (!v) return 0; n += v;
    }
    return n;
  }
  function grupos() {
    var L = lista();
    if (palabras().length) {
      L = L.map(function (x, i) { return { x: x, p: puntos(x), i: i }; }).filter(function (o) { return o.p; }).sort(function (a, b) { return b.p - a.p || a.i - b.i; }).map(function (o) { return o.x; });
      return [["Encontradas", L.filter(enNivel)], ["En otros niveles", L.filter(function (x) { return !enNivel(x); })]].filter(function (g) { return g[1].length; });
    }
    L = L.filter(enNivel);
    var a = L.filter(enEtapa), b = L.filter(function (x) { return !enEtapa(x); }), g = D.guia, c = D.casoActual(), et = g && g.etapa ? g.etapa(c, E.etapa) : null;
    return a.length ? [["En esta etapa" + (et && et.nombre ? ": " + et.nombre : ""), a], ["Las demás", b]] : [[E.nivel === "todas" ? "Todas" : "Todas las de " + NIV[E.nivel], b]];
  }

  /* ---------- Pintar ---------- */
  function chips(x) { return ORD.filter(function (n) { return x.en[n]; }).map(function (n) { return '<span class="tb-nivel ' + n + '">' + NIV[n] + "</span>"; }).join(""); }
  function puntosNivel(x) { return '<span class="hr-pts" aria-hidden="true">' + ORD.filter(function (n) { return x.en[n]; }).map(function (n) { return '<i class="' + n + '"></i>'; }).join("") + "</span>"; }
  function pintarLista() {
    var G = grupos();
    $("#hr-lista", hoja).innerHTML = G.length ? G.map(function (g) {
      return "<h3>" + esc(g[0]) + "<small>" + g[1].length + "</small></h3><ul>" + g[1].map(function (x) {
        return '<li><button type="button" class="hr-it" data-hr="' + x.id + '"' + (x.id === E.id ? ' aria-current="true"' : "") + ">" + esc(x.corto) + puntosNivel(x) + "</button></li>";
      }).join("") + "</ul>";
    }).join("") : '<p class="gr-vacio">Nada con «' + esc(E.q) + "». Prueba con una sola palabra.</p>";
    $$("[data-hn]", hoja).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-hn") === E.nivel); });
  }
  function ul(L, ord) { var t = ord ? "ol" : "ul"; return "<" + t + ">" + L.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</" + t + ">"; }
  function tablaLee(l) { return '<p class="hr-ojo"><b>Mira primero.</b> ' + esc(l.primero) + '</p><table class="hr-tabla"><thead><tr><th scope="col">Si ves</th><th scope="col">Quiere decir</th></tr></thead><tbody>' + l.tabla.map(function (f) { return '<tr><th scope="row">' + esc(f[0]) + "</th><td>" + esc(f[1]) + "</td></tr>"; }).join("") + "</tbody></table>"; }
  function casoHtml(L) {
    return L.map(function (c) { return '<div class="hr-caso ' + esc(c.o) + '"><p class="hr-de"><span class="tb-nivel ' + esc(c.n) + '">' + esc(NIV[c.n] || c.n) + "</span> <b>" + esc(c.d) + '</b> <span class="hr-marca">' + esc(ORIGEN[c.o] || c.o) + "</span></p><p>" + esc(c.t) + "</p></div>"; }).join("");
  }
  function secciones(x) {
    var c = delCaso(x.id), S = [
      ["lee", "Cómo se lee", "", tablaLee(x.lee)],
      ["preg", "Lo que te pueden preguntar", x.preguntas.length + " respuestas", '<dl class="hr-qa">' + x.preguntas.map(function (p) { return "<dt>" + esc(p[0]) + "</dt><dd>" + esc(p[1]) + "</dd>"; }).join("") + "</dl>"]];
    if (c.length) S.push(["caso", "En este caso", ORD.filter(function (n) { return c.some(function (y) { return y.n === n; }); }).map(function (n) { return NIV[n]; }).join(", "), casoHtml(c)]);
    S.push(["pasos", "Cómo se hace", x.pasos.length + " pasos", ul(x.pasos, true)],
      ["cuando", "Cuándo usarla y cuándo no", "", '<p><b>Úsala.</b> ' + esc(x.usala) + "</p><p><b>Aquí no.</b> " + esc(x.no) + "</p>"],
      ["error", "El error típico", "", "<p>" + esc(x.error.que) + "</p><p><b>Cómo se nota en la mesa.</b> " + esc(x.error.senal) + "</p>"],
      ["datos", "Datos interesantes", String(x.datos.length), ul(x.datos)]);
    return S;
  }
  function pintarFicha() {
    var x = de(E.id), f = $("#hr-ficha", hoja), P = palabras().filter(function (p) { return p.length > 2; });
    hoja.classList.toggle("hr-ve-ficha", E.ficha && !!x);
    if (!x) { f.innerHTML = '<p class="gr-vacio">Escoge una herramienta de la lista.</p>'; return; }
    f.innerHTML = '<button type="button" class="lnk hr-volver" data-hr-volver>Volver a la lista</button>' +
      '<header><h3 id="hr-nom" tabindex="-1">' + esc(x.nombre) + "</h3><div>" + chips(x) + "</div></header>" +
      '<p class="hr-para">' + esc(x.para) + "</p>" +
      '<section class="hr-di"><h4>Dilo así</h4><p>' + esc(x.di) + "</p></section>" +
      '<section class="hr-mesa"><h4>Pregúntale a la mesa</h4><p>' + esc(x.devuelve) + "</p></section>" +
      '<div class="cl hr-mas">' + secciones(x).map(function (s) {
        var t = P.length ? llano(s[3].replace(/<[^>]+>/g, " ")) : "", hay = P.length && P.every(function (p) { return t.indexOf(p) >= 0; });
        return '<details data-sec="' + s[0] + '"' + (E.abiertas[s[0]] || hay ? " open" : "") + "><summary>" + s[1] + (s[2] ? "<small>" + esc(s[2]) + "</small>" : "") + '</summary><div class="hr-in">' + s[3] + "</div></details>";
      }).join("") + "</div>" +
      (x.ver && x.ver.length ? '<p class="hr-ver">Va junto con ' + x.ver.map(function (id) { var y = de(id); return y ? '<button type="button" class="lnk" data-hr="' + id + '">' + esc(y.corto) + "</button>" : ""; }).join(" ") + "</p>" : "");
    f.scrollTop = 0;
  }
  function elegir(id, foco) {
    var x = de(id); if (!x) return;
    E.id = id; E.ficha = true; if (!enNivel(x) && !palabras().length) E.nivel = "todas";
    pintarLista(); pintarFicha();
    var it = $('.hr-it[aria-current="true"]', hoja), angosta = !$(".hr-lado", hoja).offsetParent;
    if (it && !angosta) it.scrollIntoView({ block: "nearest" });
    if (angosta || foco === "ficha") $("#hr-nom", hoja).focus(); else if (foco === "lista" && it) it.focus();
  }
  function mover(d) {
    var L = $$(".hr-it", hoja), i = L.indexOf(document.activeElement); if (!L.length) return;
    if (i + d < 0) { $("#hr-q", hoja).focus(); return; }
    L[Math.min(L.length - 1, i + d)].focus();
  }

  function abrir(id) {
    if (T.proyecta) { D.aviso("Deja de proyectar para ver las herramientas", "alerta"); return; }
    if (!lista().length) { D.aviso("No se encontró la guía de herramientas", "mal"); return; }
    var c = D.casoActual(), et = etapaEnCurso(c), x = id ? de(id) : null, otra = et !== E.etapa || c !== E.caso;
    E.q = ""; E.etapa = et; E.caso = c; E.ficha = !!x;
    E.nivel = NIV[c] ? c : "todas";
    if (x) { E.id = x.id; if (!enNivel(x)) E.nivel = "todas"; }
    else if (otra || !de(E.id) || !enNivel(de(E.id))) E.id = (grupos()[0] || [0, [{ id: "" }]])[1][0].id;
    D.abrirHoja({ clase: "centro ancha hr", titulo: "Herramientas",
      html: D.cabHoja("Herramientas", "Solo para ti. No se abre mientras proyectas.", '<div class="tb-vistas claro" role="group" aria-label="Nivel"><button type="button" data-hn="todas">Todas</button>' + ORD.map(function (n) { return '<button type="button" data-hn="' + n + '">' + NIV[n] + "</button>"; }).join("") + "</div>") +
        '<div class="hr-cuerpo"><div class="hr-lado"><label class="campo">Busca: 1.33, normales, muestra<input id="hr-q" type="search" autocomplete="off"' + (x ? "" : " autofocus") + '></label><div id="hr-lista"></div></div><article id="hr-ficha" aria-live="off"></article></div>',
      alAbrir: function (h) {
        hoja = h; pintarLista(); pintarFicha();
        if (x) { $("#hr-nom", h).setAttribute("autofocus", ""); var it = $('.hr-it[aria-current="true"]', h); if (it) it.scrollIntoView({ block: "nearest" }); }
        $("#hr-q", h).oninput = function () { E.q = this.value; var G = grupos(); if (palabras().length && G.length) E.id = G[0][1][0].id; pintarLista(); pintarFicha(); };
        h.onclick = function (e) {
          var b = e.target.closest("[data-hr],[data-hn],[data-hr-volver]"); if (!b) return;
          if (b.hasAttribute("data-hr")) elegir(b.getAttribute("data-hr"), b.classList.contains("hr-it") ? "lista" : "ficha");
          else if (b.hasAttribute("data-hn")) { E.nivel = b.getAttribute("data-hn"); E.ficha = false; var y = de(E.id); if ((!y || !enNivel(y)) && grupos().length) E.id = grupos()[0][1][0].id; pintarLista(); pintarFicha(); }
          else { E.ficha = false; pintarFicha(); $("#hr-q", h).focus(); }
        };
        h.addEventListener("toggle", function (e) { var s = e.target.getAttribute && e.target.getAttribute("data-sec"); if (s && !palabras().length) E.abiertas[s] = e.target.open; }, true);
        h.addEventListener("keydown", function (e) {
          var q = e.target.id === "hr-q", it = e.target.classList.contains("hr-it");
          if ((q || it) && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); if (q && e.key === "ArrowUp") return; mover(e.key === "ArrowDown" ? 1 : -1); }
          else if (q && e.key === "Enter" && E.id) { e.preventDefault(); elegir(E.id, "ficha"); }
        });
      },
      alCerrar: function () { hoja = null; } });
    var antes = !!CASO;
    traerCaso().then(function () { if (!antes && CASO && hoja) { var f = document.activeElement, enNom = f && f.id === "hr-nom", y = $("#hr-ficha", hoja).scrollTop; pintarFicha(); $("#hr-ficha", hoja).scrollTop = y; if (enNom) $("#hr-nom", hoja).focus(); } });
  }
  /* ---------- La guía corta ---------- */
  var GUARDA = "dm_fac_guias_v1", K = { id: "", etapa: null, caso: "", ver: null };
  function deEtapa(caso, etapa) { return lista().filter(function (x) { return (x.en[caso] || []).indexOf(etapa) >= 0; }).map(function (x) { return { id: x.id, corto: x.corto }; }); }
  function abierta() { if (K.ver == null) { var v = ""; try { v = localStorage.getItem(GUARDA) || ""; } catch (e) {} K.ver = v ? v === "1" : innerWidth >= 1200; } return K.ver; }
  function resumen(x) {
    return '<h2>' + esc(x.nombre) + '</h2><p class="gc-para">' + esc(x.para) + "</p>" +
      '<section><h3>Cómo se lee</h3><p>' + esc(x.lee.primero) + "</p>" + (x.lee.tabla.length ? "<dl>" + x.lee.tabla.slice(0, 2).map(function (f) { return "<dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd>"; }).join("") + "</dl>" : "") + "</section>" +
      "<section><h3>Pregúntale a la mesa</h3><p>" + esc(x.devuelve) + "</p></section>" +
      (x.preguntas.length ? "<section><h3>" + esc(x.preguntas[0][0]) + "</h3><p>" + esc(x.preguntas[0][1]) + "</p></section>" : "") +
      (x.datos.length ? "<section><h3>Para contarles</h3><p>" + esc(x.datos[0]) + "</p></section>" : "");
  }
  function corta() {
    var a = $("#tb-guias"); if (!a) return;
    var ver = T.vista === "sala" && !T.proyecta && lista().length > 0, si = ver && abierta(), c = D.casoActual(), et = etapaEnCurso(c), L = deEtapa(c, et), g = D.guia && D.guia.etapa ? D.guia.etapa(c, et) : null;
    a.hidden = !ver; a.classList.toggle("abierta", si); if (!ver) return;
    if (c !== K.caso || et !== K.etapa || !de(K.id)) { K.caso = c; K.etapa = et; K.id = (L[0] || {}).id || ""; }
    var x = de(K.id), h = '<button type="button" class="gc-asa" id="gc-asa" data-a="guia-asa" aria-expanded="' + si + '" aria-controls="gc-dentro">' + (si ? "Guardar" : "Guía corta") + "</button>";
    if (si) h += '<div class="gc-dentro" id="gc-dentro"><nav aria-label="Herramientas de ' + esc(g ? g.nombre : "la etapa") + '">' + L.map(function (y) { return '<button type="button" data-a="guia-corta" data-id="' + esc(y.id) + '" aria-pressed="' + (y.id === K.id) + '">' + esc(y.corto) + "</button>"; }).join("") + "</nav>" +
      '<div class="gc-rollo" id="gc-rollo" tabindex="0" role="region" aria-label="Guía corta">' + (x ? resumen(x) : "<h2>Sin herramientas en esta etapa</h2><p>Busca cualquiera de las " + lista().length + " fichas.</p>") + "</div>" +
      (x ? '<p class="gc-ojo"><b>Error común.</b> ' + esc(x.error.que) + "</p>" : "") +
      '<div class="gc-acc">' + (x ? '<button type="button" class="bt chico" data-a="herramientas" data-h="' + esc(x.id) + '">Ver la ficha completa</button>' : "") + '<button type="button" class="bt chico" data-a="herramientas">Buscar otra</button></div></div>';
    D.poner(a, h);
  }
  D.accion("guia-corta", function (b) { K.id = b.getAttribute("data-id"); corta(); var y = $("#gc-rollo"); if (y) y.scrollTop = 0; });
  D.accion("guia-asa", function () { K.ver = !abierta(); try { localStorage.setItem(GUARDA, K.ver ? "1" : "0"); } catch (e) {} corta(); D.maqueta.ajustar(); });

  D.accion("herramientas", function (b) { abrir(b && b.getAttribute ? b.getAttribute("data-h") : ""); });
  D.herramientas = { abrir: abrir, deEtapa: deEtapa, corta: corta };
})();
