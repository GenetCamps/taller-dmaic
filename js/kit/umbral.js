/* El umbral: la cortina de acero rotulada que se cruza para entrar a un nivel. Se cierra en el portal y se abre en la planta
   cuando ya cargó, así que las dos páginas se sienten como una sola. Al salir pasa lo mismo al revés, más breve.
   Se carga como script normal al empezar <body>, para que esté puesta desde el primer cuadro:
     <script src="js/kit/umbral.js" data-nivel="yellow"></script>   en la planta
     <script src="js/kit/umbral.js" data-portal></script>           en el portal
   No toca las plantas: mira su pantalla de carga (.k-carga) para saber cuándo abrir.
   Nunca se queda cerrada: si la carga falla, se detiene o no empieza, se abre sola.
   window.DM_UMBRAL = { cerrar(nivel, { rapido }), abrir({ rapido }), quitar(), cerrada }  */
(function () {
  "use strict";
  var NIVEL = { yellow: ["Yellow Belt", "La burbuja del DP-220"], green: ["Green Belt", "La visera que suena"], black: ["Black Belt", "El gasket que se mueve"] };
  var yo = document.currentScript, mio = yo && yo.dataset.nivel, portal = !!(yo && "portal" in yo.dataset), base = yo ? yo.src.replace(/js\/kit\/umbral\.js.*$/, "") : "";
  var q = new URLSearchParams(location.search), raiz = document.documentElement, el = null, estado = "", relojes = [], sonido = null;
  var leer = function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } };
  var poner = function (k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  var quieto = function () { try { if (localStorage.getItem("dm_kit_quieto") === "1") return true; } catch (e) { /* nada */ } return matchMedia("(prefers-reduced-motion: reduce)").matches || q.has("quieto") || q.has("reducido"); };
  var luego = function (f, ms) { var t = setTimeout(f, ms); relojes.push(t); return t; };
  var soltarRelojes = function () { relojes.forEach(clearTimeout); relojes = []; };

  function armar(nivel, k) {
    quitar(); var N = NIVEL[nivel] || NIVEL.yellow;
    el = document.createElement("div"); el.className = "um"; el.dataset.nivel = nivel; el.dataset.k = k; if (quieto()) el.dataset.quieto = "";
    el.setAttribute("role", "status"); el.setAttribute("aria-label", N[0] + ", " + N[1]);
    /* si la hoja de estilos no llegara, no debe quedar un bloque suelto a media página */
    el.style.cssText = "position:fixed;inset:0;z-index:95;overflow:hidden";
    el.innerHTML = '<div class="um__cortina"><div class="um__hoja"><div class="um__rot"><b>' + N[0] + "</b><span>" + N[1] + '</span></div><div class="um__marca"><img alt="" src="' + base + "img/" + (nivel === "yellow" ? "taller" : "taller_blanco") + '.svg">Taller DMAIC</div><div class="um__lamas"></div></div><div class="um__barra"><i></i></div></div>' +
      '<div class="um__luz"></div><div class="um__riel"></div><div class="um__riel um__riel--d"></div><div class="um__caja"></div><div class="um__avance" hidden><span></span><i></i></div>';
    (document.body || raiz).appendChild(el); estado = k; raiz.dataset.umbral = k; return el;
  }
  function quitar() { soltarRelojes(); if (el) el.remove(); el = null; estado = ""; delete raiz.dataset.umbral; }

  /* Sonido: el del kit, solo si ya hubo un gesto en esta página y nadie lo silenció. */
  function sonar(f) {
    try { if (q.has("mudo") || sessionStorage.getItem("dm_silencio") === "1" || !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return; } catch (e) { return; }
    (sonido ? Promise.resolve(sonido) : import(base + "js/kit/sonido.js").then(function (m) { sonido = m.crearSonido({ ambiente: false, auto: false, volumen: .62 }); sonido.activar(); return sonido; })).then(function (s) { f(s); }).catch(function () { /* sin sonido */ });
  }

  /* Baja la cortina. La promesa se cumple cuando tocó el piso. */
  function cerrar(nivel, o) {
    o = o || {}; var dur = quieto() ? 160 : o.rapido ? 620 : 1050;
    armar(nivel, "baja"); el.style.setProperty("--um-t", dur + "ms"); el.getBoundingClientRect(); el.dataset.va = "";
    if (!quieto()) sonar(function (s) { s.tocar("motor", { dur: dur / 1000 * .8, f: 74, vol: .12 }); s.tocar("golpe", { en: dur / 1000 * .8, vol: .85 }); s.tocar("neumatico", { en: dur / 1000 * .86, vol: .07, dur: .3 }); });
    return new Promise(function (ok) { luego(function () { if (el) { el.dataset.k = estado = raiz.dataset.umbral = "cerrada"; delete el.dataset.va; } ok(); }, dur); });
  }
  /* La sube. Se quita sola al terminar. */
  function abrir(o) {
    if (!el || estado === "sube") return Promise.resolve(); o = o || {}; soltarRelojes();
    var dur = quieto() ? 200 : o.rapido ? 760 : 1320; el.style.setProperty("--um-t", dur + "ms"); el.dataset.k = estado = raiz.dataset.umbral = "sube";
    if (!quieto()) sonar(function (s) { s.tocar("neumatico", { vol: .12, dur: .3 }); s.tocar("motor", { en: .08, dur: dur / 1000 * .85, f: 82, vol: .09 }); });
    return new Promise(function (ok) { setTimeout(function () { quitar(); ok(); }, dur + 30); });
  }
  window.DM_UMBRAL = { cerrar: cerrar, abrir: abrir, quitar: quitar, pasa: function (nivel) { poner("dm_umbral", { nivel: nivel, t: Date.now() }); }, get cerrada() { return estado === "cerrada" || estado === "baja"; } };

  /* Al volver con el botón Atrás la página puede regresar tal como quedó, con la cortina abajo. */
  addEventListener("pageshow", function (e) { if (!e.persisted) return; if (portal) location.reload(); else quitar(); });

  /* ── Portal: si vienen saliendo de una planta, la cortina ya está abajo y se abre en cuanto el portal dibuja ── */
  if (portal) {
    var sale = leer("dm_umbral_sale"); poner("dm_umbral_sale", null);
    if (sale && NIVEL[sale.nivel] && Date.now() - sale.t < 15000) { armar(sale.nivel, "cerrada"); window.DM_UMBRAL.viene = sale.nivel; luego(function () { window.DM_UMBRAL.viene = null; dispatchEvent(new Event("dm-umbral-sola")); abrir({ rapido: true }); }, 7000); }
    return;
  }
  if (!mio) return;

  /* ── Planta: se ve al cruzar desde el portal o la primera vez que entran directo, no en cada recarga ── */
  var cruza = leer("dm_umbral"), vistos = leer("dm_umbral_visto") || {}; poner("dm_umbral", null);
  var fresca = cruza && cruza.nivel === mio && Date.now() - cruza.t < 40000;
  if ((fresca || !vistos[mio]) && !q.has("limpio") && !q.has("sinpuerta")) {
    vistos[mio] = 1; poner("dm_umbral_visto", vistos); armar(mio, "cerrada");
    var av = el.querySelector(".um__avance"), ultimo = "", vigia = 0, visto = false, listo = false, inicio = Date.now(), mira = null;
    var suelta = function (ms) { if (listo) return; listo = true; if (mira) mira.disconnect(); clearInterval(vigia); luego(function () { abrir(); if (!visto) falla(); }, ms || 0); };
    /* Detrás no hay nada que mostrar: se dice y se da salida. Si solo iba lenta, el aviso se quita en cuanto aparece la carga. */
    var falla = function () {
      if (document.querySelector(".k-carga, .k-estado, body > .y-sinjs, body > .gr-sin, body > .bk-sin") || window["__" + mio]) return;
      var f = document.createElement("div"); f.className = "um-falla"; f.setAttribute("role", "alert");
      f.innerHTML = "<b>La planta no terminó de cargar</b><p>Revisen que esta laptop siga conectada a la red y vuelvan a intentar. Lo que llevan está guardado.</p><p><button type=button>Volver a intentar</button><a href=academia.html>Regresar a las maquetas</a></p>";
      f.querySelector("button").onclick = function () { location.reload(); }; document.body.appendChild(f);
      var v = setInterval(function () { if (document.querySelector(".k-carga, .k-estado")) { clearInterval(v); f.remove(); } }, 400);
    };
    var revisa = function () {
      if (listo) return; var c = document.querySelector(".k-carga"), r = c && c.querySelector("[aria-valuenow]"), t = c && c.querySelector(".k-carga__pista");
      if (document.querySelector(".k-estado, body > .y-sinjs, body > .gr-sin, body > .bk-sin")) return suelta();
      if (!c) { if (visto) suelta(); return; }
      visto = true; var v = +(r && r.getAttribute("aria-valuenow")) || 0, s = v + (t ? t.textContent : "");
      if (s !== ultimo) { ultimo = s; inicio = Date.now(); av.hidden = false; av.firstChild.textContent = t ? t.textContent : ""; av.style.setProperty("--p", v / 100); }
      if (v >= 100 || c.dataset.k === "sale") suelta(60);
    };
    mira = new MutationObserver(revisa); mira.observe(raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-k", "aria-valuenow"] });
    /* Si en 9 segundos no avanza nada, se abre: abajo está la pantalla de carga de la planta, con su propio aviso. */
    vigia = setInterval(function () { revisa(); if (Date.now() - inicio > 9000) suelta(); }, 500);
    addEventListener("error", function (e) { if (e && e.target && e.target.tagName === "SCRIPT" && e.target.type === "module") suelta(300); }, true);
    addEventListener("error", function (e) { if (e && e.message) luego(function () { suelta(); }, 900); });
    addEventListener("unhandledrejection", function () { luego(function () { suelta(); }, 900); });
    /* La planta se vuelve a abrir sola si recuperó el avance de otra laptop: que siga cerrada. */
    addEventListener("pagehide", function () { if (estado === "cerrada") poner("dm_umbral", { nivel: mio, t: Date.now() }); });
  }

  /* Salida: antes de irse al portal baja la cortina. Con navegadores sin Navigation API se va directo y el portal solo la abre. */
  var alPortal = function (u) { try { u = new URL(u, location.href); return u.origin === location.origin && /\/(academia\.html|index\.html)?$/.test(u.pathname); } catch (e) { return false; } }, ya = false;
  if (window.navigation && navigation.addEventListener) navigation.addEventListener("navigate", function (e) {
    if (ya || !e.cancelable || e.hashChange || e.downloadRequest || (e.navigationType !== "push" && e.navigationType !== "replace") || !alPortal(e.destination.url)) return;
    var a = e.destination.url; ya = true; e.preventDefault();
    cerrar(mio, { rapido: true }).then(function () { poner("dm_umbral_sale", { nivel: mio, t: Date.now() }); location.href = a; luego(function () { ya = false; abrir({ rapido: true }); }, 6000); });
  });
  else document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[href]"); if (a && alPortal(a.href)) poner("dm_umbral_sale", { nivel: mio, t: Date.now() }); }, true);
})();
