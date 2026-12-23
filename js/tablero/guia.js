/* Guía en vivo del facilitador. Es lo primero que mira: arriba el cronómetro contra los minutos de la guía (#tb-reloj),
   abajo qué sigue ahora y cuándo cortar (#tb-guia). La respuesta del caso vive detrás del botón «Ver la respuesta», para poder proyectar el tablero.
   Lee window.DM_GUIA[caso] (datos/guia_facilitador.js). Para Green y Black lee privado/guia_<caso>.json, que la planta de las mesas no carga.
   Si no hay guía, el tablero sigue funcionando: cronómetro y etapas con los nombres de los sellos. Se cuelga de DM_TAB.guia. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, RG = window.DM_REG, T = D.T, esc = TB.esc, $ = TB.$, $$ = TB.$$;
  var extra = {}, pedidas = {}, vista = "etapa", busca = "";

  /* ---------- De dónde sale la guía ---------- */
  function guia(caso) {
    var g = (window.DM_GUIA && window.DM_GUIA[caso]) || extra[caso] || null;
    if (!g && !pedidas[caso] && caso !== "yellow" && window.DM_SYNC.puedePrivado()) {
      pedidas[caso] = 1;
      try {
        window.DM_SYNC.leerPrivado("guia_" + caso + ".json").then(function (j) { return j && j.guia ? j : window.DM_SYNC.leerPrivado("guion_" + caso + ".json"); /* datos de antes de separar la guía */ }).then(function (j) { if (j && j.guia && j.guia.etapas) { extra[caso] = j.guia; D.T.html = {}; D.pintar(); } }).catch(function () {});
      } catch (e) {}
    }
    return g && Array.isArray(g.etapas) ? g : null;
  }
  function etapas(caso) {
    var g = guia(caso);
    if (g) return g.etapas.map(function (e) { var id = e.sello || e.id; return Object.assign({}, e, { id: id, nombre: e.nombre || RG.NOMBRES[id] || id }); });
    return RG.SELLOS.map(function (id) { return { id: id, nombre: RG.NOMBRES[id], sinGuia: true }; });
  }
  function etapa(caso, id) { return etapas(caso).filter(function (e) { return e.id === id; })[0] || null; }
  function prueba(caso) { var g = guia(caso); return g ? (g.prueba || (g.verdad && g.verdad.prueba) || null) : null; }
  function F() { return T.fac || { etapa: "", etapas: {} }; }
  function etapaActual() { return F().etapa || ""; }

  /* ---------- Cronómetro ---------- */
  function mmss(ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = ("0" + (s % 60)).slice(-2); return h ? h + ":" + ("0" + m).slice(-2) + ":" + x : m + ":" + x; }
  function reloj() {
    var f = F(), L = etapas(D.casoActual()), e = L.filter(function (x) { return x.id === f.etapa; })[0], t = e && f.etapas[e.id];
    if (!e || !t || !t.inicio) return { corre: false, ms: 0, min: (e || L[0] || {}).min || 0 };
    return { corre: !t.fin, ms: (t.fin || Date.now()) - t.inicio, min: e.min || 0 };
  }
  /* Suena al entrar a los últimos minutos y al acabarse, una vez por etapa. Si la etapa ya venía así al abrir, no suena. */
  var antes = { id: "", n: 0 };
  function oirTiempo(n) {
    var id = etapaActual() + "|" + ((F().etapas[etapaActual()] || {}).inicio || 0);
    if (antes.id === id && n > antes.n && window.DM_SON && !$("#tb").hidden) DM_SON.toca(n === 2 ? "campana" : "aviso", { vol: n === 2 ? 1 : .8 });
    antes = { id: id, n: n };
  }
  function tic() {
    var caja = $("#gv-reloj"); if (!caja) return;
    var r = reloj(), lim = r.min * 60000, pasa = lim && r.ms > lim, cerca = lim && !pasa && (lim - r.ms <= Math.min(5 * 60000, lim * 0.2));
    if (r.corre) oirTiempo(pasa ? 2 : cerca ? 1 : 0); $("#gv-cifra").textContent = mmss(r.ms);
    caja.classList.toggle("pasado", !!pasa); caja.classList.toggle("cerca", !!cerca); caja.classList.toggle("parado", !r.corre);
    $("#gv-barra").style.setProperty("--p", lim ? Math.min(1, r.ms / lim).toFixed(3) : 0);
    var falta = Math.ceil((lim - r.ms) / 60000), sobra = Math.floor((r.ms - lim) / 60000), txt;
    if (!r.corre && !r.ms) txt = r.min ? "La guía le da " + r.min + " min" : "Sin iniciar";
    else if (!r.corre) txt = "Terminado";
    else if (!lim) txt = "Sin minutos en la guía";
    else if (pasa) txt = sobra < 1 ? "Se acabó el tiempo: corta" : "Te pasaste " + sobra + " min: corta";
    else txt = "De " + r.min + " min, " + (falta === 1 ? "queda 1" : "quedan " + falta);
    if ($("#gv-aviso").textContent !== txt) $("#gv-aviso").textContent = txt;
  }

  /* ---------- Lo que siempre está a la vista ---------- */
  /* Cambiar de etapa mueve el cronómetro de toda la sala: primero se pide y luego se confirma, en el mismo lugar. */
  var pide = null, tPide = null;
  function pedir(que, id) { pide = { que: que, id: id || "" }; clearTimeout(tPide); tPide = setTimeout(function () { if (pide) { pide = null; D.pintar(); } }, 15000); D.pintar(); var b = $('#tb-reloj [data-a="etapa-no"]'); if (b) b.focus(); }
  function cancelar() { if (!pide) return false; pide = null; clearTimeout(tPide); D.pintar(); return true; }
  function uno(v) { return Array.isArray(v) ? v : v ? [v] : []; }
  function pintar() {
    var caso = D.casoActual(), L = etapas(caso), f = F(), i = Math.max(0, L.map(function (e) { return e.id; }).indexOf(f.etapa)), e = L[i], sig = L[i + 1], iniciada = !!(f.etapa && f.etapas[f.etapa] && f.etapas[f.etapa].inicio), fin = iniciada && f.etapas[f.etapa].fin, h = "", k = "";
    var adel = T.mesas.filter(function (m) { return RG.SELLOS.indexOf(m.etapa) > RG.SELLOS.indexOf(e.id); }).length, otra = pide && L.filter(function (x) { return x.id === pide.id; })[0];
    k += '<div class="gv-reloj" id="gv-reloj" role="timer" aria-label="Cronómetro de la etapa"><b class="cifra" id="gv-cifra">0:00</b><p><b>' + esc(e.nombre) + '</b><span class="gv-aviso" id="gv-aviso"></span></p><div class="gv-barra" id="gv-barra" aria-hidden="true"><i></i></div></div>';
    k += '<ol class="gv-pasos" aria-label="Etapas del taller">' + L.map(function (x, n) { return '<li><button type="button" class="' + (n < i ? "hecha" : n === i ? "aqui" : "") + '" data-a="' + (n === i && iniciada ? "etapa-nada" : "etapa-pide") + '" data-etapa="' + esc(x.id) + '" title="' + esc(x.nombre) + '" aria-label="' + esc("Etapa " + (n + 1) + " de " + L.length + ", " + x.nombre) + '"' + (n === i ? ' aria-current="step"' : "") + (pide && pide.id === x.id ? ' data-pide=""' : "") + ">" + (n + 1) + "</button></li>"; }).join("") + "</ol>";
    k += '<div class="gv-mando" data-secreto>';
    if (pide && pide.que === "cero") k += "<p>¿Poner en cero el cronómetro?</p>" + '<button type="button" class="bt chico prim" data-a="etapa-cero">Sí, en cero</button><button type="button" class="bt chico oscuro" data-a="etapa-no">Dejarlo</button>';
    else if (otra) k += "<p>¿Pasar a " + esc(otra.nombre) + "?" + (iniciada && !fin ? " El tiempo de " + esc(e.nombre) + " se detiene." : "") + '</p><button type="button" class="bt chico prim" data-a="etapa-ir" data-etapa="' + esc(otra.id) + '">Pasar</button><button type="button" class="bt chico oscuro" data-a="etapa-no">Quedarme</button>';
    else if (!iniciada) k += '<button type="button" class="bt chico prim" data-a="etapa-ir" data-etapa="' + esc(e.id) + '">Empezar ' + esc(e.nombre) + "</button>";
    else k += (sig ? '<button type="button" class="bt chico oscuro" data-a="etapa-pide" data-etapa="' + esc(sig.id) + '">Empezar ' + esc(sig.nombre) + "</button>" : '<button type="button" class="bt chico oscuro" data-a="etapa-fin">' + (fin ? "Reanudar" : "Terminar el taller") + "</button>") + '<button type="button" class="bt chico oscuro" data-a="cero-pide">Poner en cero</button>';
    k += "</div>";
    if (D.poner("tb-reloj", k)) tic();
    if (e.sinGuia) {
      h += '<div class="gv-bloque"><h3>Lo que sigue ahora</h3><p class="gv-falta">No hay guía cargada para este caso. El cronómetro y los sellos funcionan igual.</p></div><div class="gv-bloque"><h3>Corta cuando</h3><p class="gv-falta">La mesa pida el sello de ' + esc(D.de(e.id)) + " y lo selles.</p></div>";
    } else if (T.proyecta) {
      /* Proyectado solo se ve lo que la mesa ya sabe: qué entrega para el sello y cómo lo pide. Ni pistas ni guion. */
      h += '<div class="gv-bloque"><h3>Para el sello de ' + esc(D.de(e.id)) + ", cada mesa entrega</h3><p>" + esc((e.sello_pide && e.sello_pide.entrega) || (RG.BASE[e.id] || {}).entrega || "") + "</p></div>" +
        '<div class="gv-bloque"><h3>Cómo se pide</h3><p>En su registro: elijan quién lo explica y pidan el sello.</p></div>';
    } else {
      var sigue = e.sigue || uno(e.hacen)[0] || e.objetivo || "", corta = e.corta_cuando || e.cierre || "";
      h += '<div class="gv-bloque"><h3>Lo que sigue ahora</h3>' + (sigue ? "<p>" + esc(sigue) + "</p>" : '<p class="gv-falta">La guía no dice qué sigue en esta etapa.</p>') + "</div>" +
        '<div class="gv-bloque"><h3>Corta cuando</h3>' + (corta ? "<p>" + esc(corta) + "</p>" : '<p class="gv-falta">La guía no dice cuándo cortar.</p>') +
        (e.pausa || sig ? '<p class="gv-despues">Después: ' + esc([e.pausa, sig ? sig.nombre : ""].filter(Boolean).join(". Luego, ")) + ".</p>" : "") + "</div>";
    }
    h = '<div class="gv-textos">' + h + "</div>" + '<div class="gv-acc secreto">' + (e.sinGuia ? "" : '<button type="button" class="bt prim" data-a="respuesta" title="Abre la respuesta del caso para esta etapa. No se ve al proyectar.">Ver la respuesta</button><button type="button" class="bt oscuro" data-a="que-decir">Qué decir</button>') +
      (D.herramientas && D.herramientas.deEtapa(caso, e.id).length ? '<button type="button" class="bt oscuro" data-a="herramientas">Herramientas</button>' : "") +
      (adel && sig && iniciada ? '<span class="gv-adel">' + (adel === 1 ? "1 mesa ya va" : adel + " mesas ya van") + " más adelante</span>" : "") + "</div>";
    D.poner("tb-guia", h);
  }

  /* ---------- Cambiar de etapa ---------- */
  function ir(id) {
    pide = null; clearTimeout(tPide);
    if (!T.fac) return; var f = T.fac, ahora = Date.now(), act = f.etapa && f.etapas[f.etapa];
    if (f.etapa === id && act && act.inicio) { D.pintar(); return; }
    if (act && act.inicio && !act.fin) act.fin = ahora;
    f.etapa = id; f.etapas[id] = f.etapas[id] || {}; if (!f.etapas[id].inicio) f.etapas[id].inicio = ahora; delete f.etapas[id].fin;
    D.guardarFac(); D.pintar(); if (window.DM_SON) DM_SON.toca("escalon", { paso: Math.min(4, Math.max(0, etapas(D.casoActual()).map(function (e) { return e.id; }).indexOf(id) % 5)) });
  }
  D.accion("etapa-ir", function (b) { ir(b.getAttribute("data-etapa")); });
  D.accion("etapa-pide", function (b) { pedir("ir", b.getAttribute("data-etapa")); });
  D.accion("etapa-nada", function () { cancelar(); });
  D.accion("etapa-no", function () { cancelar(); });
  D.accion("cero-pide", function () { pedir("cero"); });
  D.accion("etapa-cero", function () { pide = null; clearTimeout(tPide); var f = T.fac; if (!f || !f.etapa) return; f.etapas[f.etapa] = { inicio: Date.now() }; D.guardarFac(); D.pintar(); tic(); });
  D.accion("etapa-fin", function () { var f = T.fac, t = f && f.etapas[f.etapa]; if (!t) return; if (t.fin) delete t.fin; else t.fin = Date.now(); D.guardarFac(); D.pintar(); tic(); });

  /* ---------- Pintar cualquier forma de dato de la guía sin tronar ---------- */
  var ROTULO = { por_que_es_falsa: "Por qué es falsa", quien_la_empuja: "Quién la empuja", lleva_a: "Lleva a", se_dispara_si: "Se dispara si", que_pasa: "Qué pasa", como_se_evita: "Cómo se evita", no_demuestra: "No demuestra", que_decir: "Qué decir", se_revisa_solo: "Se revisa solo",
    en_corto: "La verdad en corto", historia: "La historia", linea_de_tiempo: "Línea de tiempo", cadena: "La cadena de causas", agravantes: "Agravantes", pistas_falsas: "Pistas falsas y por qué", pruebas: "Qué demuestra cada evidencia", finales: "Los finales", orden_de_finales: "Orden de los finales",
    cifras: "Cifras del caso", personajes: "Personajes", huecos_del_caso: "Huecos del caso", diferencias_con_el_cuaderno: "Diferencias con el cuaderno", cuando: "Cuándo", que: "Qué", eslabon: "Eslabón" };
  var TITULOS = ["titulo", "pista", "eslabon", "nombre", "dato", "hueco", "tema", "que", "cuando", "p", "id"];
  function rotulo(k) { if (ROTULO[k]) return ROTULO[k]; var t = String(k).replace(/_/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); }
  function plano(v) { return v == null ? "" : typeof v === "object" ? (Array.isArray(v) ? v.map(plano).join(". ") : Object.keys(v).map(function (k) { return plano(v[k]); }).join(". ")) : String(v); }
  function clave(t) { return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function item(v, clase) {
    if (v == null || v === "") return "";
    if (typeof v !== "object") return '<li data-t="' + esc(clave(v)) + '">' + esc(v) + "</li>";
    if (Array.isArray(v)) return '<li data-t="' + esc(clave(plano(v))) + '">' + esc(v.map(plano).join(", ")) + "</li>";
    var ks = Object.keys(v), kt = TITULOS.filter(function (k) { return v[k] != null && typeof v[k] !== "object"; })[0], h = '<li class="dato ' + (clase || "") + '" data-t="' + esc(clave(plano(v))) + '">';
    var idTxt = kt && kt !== "id" && v.id != null && typeof v.id !== "object" ? String(v.id) : "";
    if (kt) h += "<b>" + esc((idTxt ? idTxt + ". " : "") + v[kt]) + "</b>";
    ks.forEach(function (k) { if (k === kt || (k === "id" && idTxt) || v[k] == null || v[k] === "") return; h += '<div><span class="gr-clave">' + esc(rotulo(k)) + ":</span> " + esc(plano(v[k])) + "</div>"; });
    return h + "</li>";
  }
  function bloque(titulo, v, clase) {
    var l = uno(v).filter(function (x) { return x != null && x !== ""; }); if (!l.length) return "";
    if (l.length === 1 && typeof l[0] !== "object" && !Array.isArray(v)) return '<section data-bloque><h3>' + esc(titulo) + '</h3><p class="dato ' + (clase || "") + '" data-t="' + esc(clave(l[0])) + '">' + esc(l[0]) + "</p></section>";
    return "<section data-bloque><h3>" + esc(titulo) + '</h3><ul style="' + (typeof l[0] === "object" ? "list-style:none;padding:0" : "") + '">' + l.map(function (x) { return item(x, clase); }).join("") + "</ul></section>";
  }
  function qa(titulo, l) {
    l = uno(l).filter(function (x) { return x && (x.p || x.pregunta); }); if (!l.length) return "";
    return "<section data-bloque><h3>" + esc(titulo) + "<small>" + l.length + "</small></h3><dl>" + l.map(function (x) { var p = x.p || x.pregunta, r = x.r || x.respuesta || ""; return '<div data-t="' + esc(clave(p + " " + plano(r))) + '"><dt>' + esc(p) + "</dt><dd>" + esc(plano(r)) + "</dd></div>"; }).join("") + "</dl></section>";
  }
  function filtrar(raiz) {
    var q = clave(busca.trim());
    $$("[data-t]", raiz).forEach(function (n) { n.hidden = !!q && n.getAttribute("data-t").indexOf(q) < 0; });
    $$("[data-bloque]", raiz).forEach(function (s) { var l = $$("[data-t]", s); s.hidden = !!q && l.length > 0 && l.every(function (n) { return n.hidden; }); });
    var v = $("#gr-vacio", raiz); if (v) v.hidden = !q || $$("[data-t]", raiz).some(function (n) { return !n.hidden; });
  }

  /* ---------- «Ver la respuesta»: la verdad del caso para la etapa y «si te preguntan» ---------- */
  function cuerpoRespuesta() {
    var caso = D.casoActual(), g = guia(caso), L = etapas(caso), f = F(), e = L.filter(function (x) { return x.id === f.etapa; })[0] || L[0], V = (g && g.verdad) || {}, h = "";
    var sp = V.si_te_preguntan || V.preguntas || [];
    if (vista === "etapa") {
      h += '<div class="gr"><div>' + bloque("La respuesta de " + D.de(e.id), e.respuesta) + bloque("Lo que la mesa debe descubrir", e.descubren) + bloque("Resultados esperados", e.clave) + bloque("Errores comunes y cómo responder", e.errores, "falso") + bloque("Si se atoran", e.atorados) +
        (e.sello_pide && e.sello_pide.pregunta ? bloque("Pregunta para sellar", e.sello_pide.pregunta) : "") + (e.respuesta || e.descubren ? "" : '<p class="gr-vacio">La guía no trae la respuesta de esta etapa.</p>') + "</div><div>" +
        qa("Preguntas de esta etapa, con la respuesta esperada", e.preguntas) + qa("Si te preguntan, de todo el caso", sp) + '<p class="gr-vacio" id="gr-vacio" hidden>Nada coincide con lo que buscas.</p></div></div>';
    } else {
      var ks = Object.keys(V).filter(function (k) { return k !== "si_te_preguntan" && k !== "preguntas"; }), mitad = Math.ceil(ks.length / 2);
      function col(l) { return l.map(function (k) { return bloque(rotulo(k), V[k], k === "pistas_falsas" ? "falso" : ""); }).join(""); }
      h += ks.length ? '<div class="gr"><div>' + col(ks.slice(0, mitad)) + "</div><div>" + col(ks.slice(mitad)) + qa("Si te preguntan", sp) + '<p class="gr-vacio" id="gr-vacio" hidden>Nada coincide con lo que buscas.</p></div></div>' : '<p class="gr-vacio">La guía de este caso no trae la verdad completa.</p>';
    }
    return h;
  }
  function abrirRespuesta() {
    if (T.proyecta) return;
    var L = etapas(D.casoActual()), f = F(), e = L.filter(function (x) { return x.id === f.etapa; })[0] || L[0]; busca = "";
    function montar(hj) {
      $("#hj-resp", hj).innerHTML = cuerpoRespuesta(); filtrar(hj);
      $$("[data-gr]", hj).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-gr") === vista); });
    }
    D.abrirHoja({ clase: "centro ancha", titulo: "La respuesta",
      html: D.cabHoja("La respuesta: " + esc(e.nombre), "Solo para ti. No se abre mientras proyectas.", '<div class="tb-vistas claro" role="group" aria-label="Qué parte de la respuesta"><button data-gr="etapa">Esta etapa</button><button data-gr="caso">Todo el caso</button></div>') +
        '<div class="hoja-cuerpo"><div class="gr-busca"><label class="campo">Busca una palabra: lote, Beto, extractor, kappa<input id="gr-q" type="search" autocomplete="off" autofocus></label></div><div id="hj-resp"></div></div>',
      alAbrir: function (hj) {
        montar(hj);
        $("#gr-q", hj).oninput = function () { busca = this.value; filtrar(hj); };
        $$("[data-gr]", hj).forEach(function (b) { b.onclick = function () { vista = b.getAttribute("data-gr"); montar(hj); }; });
      } });
  }
  D.accion("respuesta", abrirRespuesta);

  /* ---------- «Qué decir»: el guion de la etapa ---------- */
  D.accion("que-decir", function () {
    if (T.proyecta) return;
    var L = etapas(D.casoActual()), f = F(), e = L.filter(function (x) { return x.id === f.etapa; })[0] || L[0], sp = e.sello_pide || {}, h = "";
    h += bloque("Para qué sirve esta etapa", e.objetivo);
    if (uno(e.tiempos).length) h += '<section><h3>Minuto a minuto<small>' + esc([e.inicio, e.fin].filter(Boolean).join(" a ")) + '</small></h3><ol class="linea-t">' + uno(e.tiempos).map(function (t) { return typeof t === "object" ? "<li><time>" + esc(t.de || "") + "</time>" + esc(t.que || plano(t)) + "</li>" : "<li>" + esc(t) + "</li>"; }).join("") + "</ol></section>";
    h += bloque("Antes de empezar", e.antes) + bloque("Di en voz alta", e.di) + bloque("Lo que hace la mesa", e.hacen) + bloque("Evidencias que entran y cómo se ganan", e.evidencia) + bloque("Videos", uno(e.videos).length ? uno(e.videos).join(", ") : "");
    if (sp.entrega || sp.corrobora) h += bloque("Para sellar", [sp.entrega && "La mesa entrega: " + sp.entrega, sp.se_revisa_solo && "Se revisa solo: " + sp.se_revisa_solo, sp.corrobora && "Tú corroboras: " + sp.corrobora, sp.pregunta && "Pregunta: " + sp.pregunta].filter(Boolean));
    h += bloque("Para cerrar la etapa", e.cierre) + bloque("Lo que sigue", e.pausa);
    D.abrirHoja({ titulo: "Qué decir", html: D.cabHoja("Qué decir en " + esc(e.nombre), "Guion de la etapa" + (e.min ? ", " + e.min + " min" : "")) + '<div class="hoja-cuerpo gr" style="display:flex">' + (h || '<p class="gr-vacio">La guía no trae guion para esta etapa.</p>') + "</div>" });
  });

  setInterval(tic, 1000);
  D.guia = { pintar: pintar, cancelar: cancelar, etapaActual: etapaActual, etapa: etapa, etapas: etapas, prueba: prueba, guia: guia, reloj: reloj, ir: ir, mmss: mmss };
})();
