/* Tablero en vivo del facilitador: ranking, tarjetas por equipo, detalle contra la clave, entrega de evidencias. */
(function () {
  var C = window.DM_CASO, EV = window.DM_EVAL, SY = window.DM_SYNC;
  var el = null, datos = {}, errorRed = "", seleccion = null, proyectar = false, tic = null;
  var NOM_ETAPA = { apertura: "Apertura", junta: "Junta", gemba: "Gemba", dm: "Define / Measure", analyze: "Analyze", ic: "Improve / Control", cierre: "Cierre" };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s, r) { return (r || el).querySelector(s); }
  function hace(ms) { var s = Math.round((Date.now() - ms) / 1000); return s < 60 ? "hace " + s + " s" : "hace " + Math.round(s / 60) + " min"; }

  function filas() {
    var ahora = Date.now();
    return Object.keys(datos).map(function (k) {
      var f = datos[k].datos || {}, s = f.estado || {};
      var p = EV.puntos(s), r = EV.ruta(s);
      return { arch: k.replace(/\.json$/, ""), nombre: f.equipo || k, actualizado: f.actualizado || 0, etapa: f.etapa || "apertura", s: s, p: p, ruta: r, alertas: EV.alertas(s, f.actualizado, ahora) };
    }).sort(function (a, b) { return (b.p.total - a.p.total) || (b.p.evidencia - a.p.evidencia) || a.nombre.localeCompare(b.nombre); });
  }

  /* ---------- Pintado ---------- */
  function pintar() {
    if (!el) return;
    var st = SY.estado(), F = filas();
    $(".v-estado").innerHTML = '<span class="v-punto ' + (st.red === "en vivo" ? "ok" : "mal") + '"></span>' + (st.modo === "local" ? "Modo local (esta computadora)" : "GitHub") + " · " + esc(st.red) + (errorRed ? " · " + esc(errorRed) : "") + " · " + F.length + (F.length === 1 ? " equipo" : " equipos");
    el.classList.toggle("proyectando", proyectar);
    var h = "";
    if (!F.length) h = '<p class="v-vacio">Todavía no hay equipos conectados. Mándales el enlace de la sesión; aparecerán aquí en cuanto abran el sitio.</p>';
    else {
      h += '<table class="v-rank"><thead><tr><th>#</th><th>Equipo</th><th>Puntos</th><th>Evidencia</th><th>Etapa</th><th>Final</th><th>Alertas</th><th>Última actividad</th></tr></thead><tbody>';
      F.forEach(function (f, i) {
        var pct = Math.round(100 * f.p.total / f.p.max), n = f.alertas.length;
        h += '<tr data-arch="' + esc(f.arch) + '" class="' + (seleccion === f.arch ? "sel" : "") + '"><td class="pos">' + (i + 1) + "</td><td><b>" + esc(f.nombre) + "</b></td>" +
          '<td><div class="v-prog"><i style="width:' + pct + '%"></i></div><span>' + f.p.total + " / " + f.p.max + "</span></td><td>" + f.p.evidencia + "</td>" +
          "<td>" + esc(NOM_ETAPA[f.etapa] || f.etapa) + "</td><td><span class='v-final " + (f.ruta.final === "C8" ? "bien" : "") + "'>" + f.ruta.final + "</span></td>" +
          "<td>" + (n ? '<span class="v-alerta ' + (f.alertas.some(function (a) { return a.n === "alto"; }) ? "alto" : "") + '">' + n + "</span>" : "—") + "</td><td>" + (f.actualizado ? hace(f.actualizado) : "—") + "</td></tr>";
      });
      h += "</tbody></table>";
      if (!proyectar) {
        h += '<div class="v-tarjetas">';
        F.forEach(function (f) {
          var idx = Math.max(0, EV.ETAPAS.indexOf(f.etapa));
          h += '<article class="v-card" data-arch="' + esc(f.arch) + '"><header><b>' + esc(f.nombre) + "</b><span>" + f.p.total + " pts</span></header>" +
            '<div class="v-pasos">' + EV.ETAPAS.map(function (e, i) { return '<i class="' + (i < idx ? "hecho" : i === idx ? "aqui" : "") + '"></i>'; }).join("") + "</div>" +
            "<p>" + esc(NOM_ETAPA[f.etapa] || f.etapa) + " · " + f.s.expediente.length + " evidencias</p>" +
            (f.alertas.length ? "<ul>" + f.alertas.slice(0, 3).map(function (a) { return '<li class="' + a.n + '">' + esc(a.t) + "</li>"; }).join("") + "</ul>" : '<p class="ok">Sin alertas</p>') + "</article>";
        });
        h += "</div>";
      }
    }
    $(".v-cuerpo").innerHTML = h;
    if (F.length) { if (el.dataset.ya) el.classList.add("pintado"); el.dataset.ya = "1"; } /* diseño: las barras crecen solo en el primer pintado */
    $$(".v-cuerpo [data-arch]").forEach(function (n) { n.onclick = function () { seleccion = n.dataset.arch; detalle(); pintar(); }; });
    if (seleccion && !proyectar) detalle(); else $(".v-detalle").classList.remove("ver");
  }
  function $$(s, r) { return [].slice.call((r || el).querySelectorAll(s)); }

  function detalle() {
    var f = filas().filter(function (x) { return x.arch === seleccion; })[0], cont = $(".v-detalle");
    if (!f) { cont.classList.remove("ver"); return; }
    var s = f.s, e1 = EV.ej1(s), con = s.contencion || [], g = s.gemba || { notas: [], claves: [], visitadas: [] };
    var h = '<button class="cerrar-x" data-x aria-label="Cerrar">×</button><h3>' + esc(f.nombre) + '</h3><p class="v-sub">Final sugerido <b>' + f.ruta.final + "</b> · " + esc(C.consecuencias[f.ruta.final].titulo) + "</p>";
    h += "<h4>Puntos automáticos (" + f.p.base + " + bonus " + f.p.bonus + ")</h4><ul class='v-check'>" + f.p.detalle.map(function (d) { return "<li class='" + (d.ok ? "ok" : "no") + "'>" + (d.ok ? "✓" : "○") + " <small>" + d.bloque + "</small> " + esc(d.txt) + "</li>"; }).join("") + "</ul>";
    if (f.alertas.length) h += "<h4>Alertas</h4><ul>" + f.alertas.map(function (a) { return '<li class="' + a.n + '">' + esc(a.t) + "</li>"; }).join("") + "</ul>";
    h += "<h4>Su razonamiento de la ruta</h4><ul>" + f.ruta.razones.map(function (r) { return "<li>" + esc(r[1]) + "</li>"; }).join("") + "</ul>";
    h += "<h4>Contención que eligieron</h4><p>" + (con.length ? esc(con.join(", ")) : "Aún no responden.") + "</p>" + (s.saber ? '<p class="v-cita">“' + esc(s.saber) + "”</p>" : "");
    h += "<h4>Ejercicio 1 · hechos y opiniones</h4>";
    if (e1.resp) h += '<table class="t v-e1"><tbody>' + C.clave_ej1.map(function (k) { var v = (s.ej1 || {})[k.n] || {}, ok = v.t === k.tipo; return "<tr class='" + (!v.t ? "" : ok ? "ok" : "no") + "'><td>" + k.n + "</td><td>" + esc(k.frase) + "</td><td>" + (v.t === "H" ? "Hecho" : v.t === "O" ? "Opinión" : "—") + (v.s ? (v.s === "si" ? " · sirve" : " · no sirve") : "") + "</td><td>clave: " + (k.tipo === "H" ? "Hecho" : "Opinión") + (k.sirve === false ? " · no sirve" : "") + "</td></tr>"; }).join("") + "</tbody></table>";
    else h += "<p>Aún no responden.</p>";
    h += "<h4>Gemba</h4><p>" + (g.visitadas || []).length + " de 5 estaciones · " + (g.claves || []).length + " de 13 hechos clave</p>" + (g.notas.length ? "<ul>" + g.notas.slice(-6).map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "");
    var pq = EV.preguntas(s, 8);
    h += "<h4>Lo que preguntaron</h4>" + (pq.length ? "<ul>" + pq.map(function (q) { return "<li><b>" + esc(C.personajes[q.pid].nombre) + "</b> · " + esc(q.t) + "</li>"; }).join("") + "</ul>" : "<p>Aún no preguntan nada.</p>");
    if (s.criterio) h += "<h4>Piloto</h4><p>Criterio: &lt; " + s.criterio.pct + "% en " + s.criterio.dias + " días · ante el piloto 1: " + esc({ analyze: "regresó a Analyze", marcha: "ajustó sobre la marcha", escalar: "escaló igual", meta: "ajustó la meta" }[s.pilotoDecision] || "pendiente") + "</p>";
    h += '<h4>Entregarle una evidencia</h4><div class="v-ev">' + Object.keys(C.evidencias).map(function (e) { var tiene = s.expediente.indexOf(e) >= 0; return '<button class="btn chico' + (tiene ? "" : " ") + '" data-ev="' + e + '" ' + (tiene ? "disabled" : "") + ">" + e + "</button>"; }).join("") + "</div>";
    cont.innerHTML = h; cont.classList.add("ver");
    $("[data-x]", cont).onclick = function () { seleccion = null; cont.classList.remove("ver"); pintar(); };
    $$("[data-ev]", cont).forEach(function (b) { b.onclick = function () { b.disabled = true; SY.entregar(f.arch, [b.dataset.ev]).then(function () { b.textContent = b.dataset.ev + " ✓"; }).catch(function () { b.disabled = false; b.textContent = b.dataset.ev + " ✗"; }); }; });
  }

  /* ---------- Creación de la sesión ---------- */
  function formulario() {
    var hoy = new Date().toISOString().slice(0, 10), hay = SY.sesion();
    var h = '<div class="v-form"><h2>Sesión en vivo</h2>' +
      "<p>Crea el enlace que les mandas a los equipos. Cada equipo lo abre en su laptop y aparece aquí en cuanto empieza.</p>" +
      '<label>Sesión <input id="vf-s" value="' + hoy + '-a"></label>' +
      '<label>Curso <input id="vf-c" value="dmaic-yb"></label>' +
      '<label>Organización <input id="vf-o" value="daimay"></label>' +
      '<label>Dónde guardar<select id="vf-m"><option value="gh">GitHub (en vivo entre computadoras)</option><option value="local">Solo esta computadora (para probar)</option></select></label>' +
      '<label id="vf-tl">Llave de un día <input id="vf-t" type="password" autocomplete="off" placeholder="github_pat_… (solo para esta sesión)"></label>' +
      '<p class="ayuda" id="vf-ay">La llave se crea en GitHub (Settings → Developer settings → Fine-grained tokens), solo para el repositorio <b>taller-dmaic-datos</b>, permiso <b>Contents: lectura y escritura</b>, con vencimiento de 1 día. No la compartas por correo ni la guardes: va dentro del enlace y solo vive en la pestaña de cada equipo.</p>' +
      '<div class="acciones"><button class="btn" data-cerrar-v>Cancelar</button><button class="btn prim" id="vf-ok">Crear sesión</button></div>' +
      (hay ? '<p><button class="btn peligro chico" id="vf-fin">Cerrar la sesión actual</button></p>' : "") + "</div>";
    $(".v-cuerpo").innerHTML = h; $(".v-detalle").classList.remove("ver");
    var m = $("#vf-m");
    m.onchange = function () { $("#vf-tl").style.display = m.value === "gh" ? "" : "none"; $("#vf-ay").style.display = m.value === "gh" ? "" : "none"; }; m.onchange();
    $("[data-cerrar-v]").onclick = cerrar;
    var fin = $("#vf-fin"); if (fin) fin.onclick = function () { SY.detenerAdmin(); SY.desconectar(); datos = {}; formulario(); };
    $("#vf-ok").onclick = function () {
      var cfg = { s: SY.slug($("#vf-s").value), c: SY.slug($("#vf-c").value), o: SY.slug($("#vf-o").value), m: m.value, r: "GenetCamps/taller-dmaic-datos", t: $("#vf-t").value.trim() };
      if (cfg.m === "gh" && !cfg.t) { $("#vf-t").focus(); return; }
      SY.configurar(cfg, "admin"); mostrarEnlace(cfg);
    };
  }
  function mostrarEnlace(cfg) {
    var url = SY.enlace(cfg, "academia.html");
    $(".v-cuerpo").innerHTML = '<div class="v-form"><h2>Sesión lista</h2><p>Mándales este enlace a los equipos (Teams o proyectado). Al abrirlo entran directo a la sesión <b>' + esc(cfg.s) + "</b>.</p>" +
      '<textarea id="vf-url" readonly rows="4">' + esc(url) + "</textarea>" +
      (cfg.m === "gh" ? '<p class="ayuda alto">Este enlace lleva la llave dentro. Compártelo solo con los equipos del taller; vence a la hora que pusiste en GitHub.</p>' : '<p class="ayuda">Modo local: sirve para probar con varias pestañas de esta misma computadora.</p>') +
      '<div class="acciones"><button class="btn" id="vf-cp">Copiar enlace</button><button class="btn prim" id="vf-ver">Ver el tablero</button></div></div>';
    $("#vf-cp").onclick = function () { try { navigator.clipboard.writeText(url); } catch (e) { $("#vf-url").select(); } this.textContent = "Copiado"; };
    $("#vf-ver").onclick = function () { arrancar(); };
  }
  function arrancar() {
    if (!SY.sesion()) { formulario(); return; }
    $(".v-cuerpo").innerHTML = '<p class="v-vacio">Conectando…</p>';
    SY.iniciarAdmin(function (cache, err) { datos = cache; errorRed = err || ""; pintar(); });
    clearInterval(tic); tic = setInterval(function () { if (el && el.classList.contains("abierto")) pintar(); }, 10000);
  }

  /* ---------- Abrir y cerrar ---------- */
  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "vivo"; el.className = "vivo"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Sesión en vivo");
    el.innerHTML = '<header class="v-barra"><img src="img/taller_blanco.svg" alt="" class="barra-logo"><b>Sesión en vivo</b><span class="v-estado"></span>' +
      '<div class="v-acc"><button class="btn chico" data-a="proy" aria-pressed="false">Proyectar ranking</button><button class="btn chico" data-a="tab">Tablero de sellos</button><button class="btn chico" data-a="todas">Evidencias a todos…</button><button class="btn chico" data-a="ses">Sesión</button><button class="btn chico" data-a="x">Cerrar</button></div></header>' +
      '<div class="v-cuerpo"></div><aside class="v-detalle"></aside>';
    document.body.appendChild(el);
    $('[data-a="x"]').onclick = cerrar;
    $('[data-a="ses"]').onclick = function () { formulario(); };
    $('[data-a="tab"]').onclick = function () { window.open("tablero.html", "dm_tablero"); }; /* la pestaña nueva hereda la sesión de esta */
    $('[data-a="proy"]').onclick = function () { proyectar = !proyectar; this.setAttribute("aria-pressed", proyectar); pintar(); };
    $('[data-a="todas"]').onclick = function () {
      if (!SY.sesion()) return;
      var e = prompt("¿Qué evidencias entregas a TODOS los equipos? Ej.: E06, E09", ""); if (!e) return;
      var l = e.toUpperCase().split(/[\s,]+/).filter(function (x) { return C.evidencias[x]; }); if (l.length) SY.entregar("*", l);
    };
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && el.classList.contains("abierto") && !document.getElementById("modal").classList.contains("ver")) cerrar(); });
  }
  function abrir() { construir(); el.classList.add("abierto"); document.body.classList.add("con-vivo"); if (SY.sesion() && SY.estado().rol === "admin") arrancar(); else formulario(); }
  function cerrar() { if (!el) return; el.classList.remove("abierto"); document.body.classList.remove("con-vivo"); clearInterval(tic); }

  window.DM_VIVO = { abrir: abrir, cerrar: cerrar };
})();
