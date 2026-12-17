/* Pictograma de defectos de la visera · caso «La visera que suena» (termoformado, cliente Aurora).
   El equipo marca dónde espera los defectos ANTES de ver los datos (predicción contra realidad),
   ve el mapa de calor por cuadrante, lo cruza con la brecha térmica real y lo explica con el Pareto de zonas.
   Los datos viven en pictograma.json (repositorio privado o carpeta «privado/»). Sin cifras reales en este archivo.
   El conteo por cuadrante del proyecto real no existe todavía: se usa un reparto «supuesto del curso» (se avisa en pantalla). */
(function () {
  var SY = window.DM_SYNC, app = null, el = null, CFG = null, TZ = null, msg = "";
  var P = {}, tab = "ctx", capa = "def", tipo = "todos", maq = "todas", selZ = null;
  var ZONAS = ["T1", "T2", "T3", "T4", "T5", "T6"];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s) { return el.querySelector(s); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function f0(v) { return Math.round(v); }
  function media(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }

  function leer(nombre, sub) {
    return SY.leerCaso("casos/termoformado-p1/" + (sub || "") + nombre).then(function (t) {
      if (t) return t;
      return fetch("privado/" + nombre, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
    });
  }
  function filas(txt) { var L = txt.trim().split(/\r?\n/), h = L[0].split(","); return L.slice(1).map(function (l) { var c = l.split(","), o = {}; h.forEach(function (k, i) { o[k] = c[i]; }); return o; }); }
  function cargar() {
    if (CFG) return Promise.resolve(true);
    return Promise.all([leer("pictograma.json"), leer("termicos_zonas.csv", "datos/")]).then(function (r) {
      if (!r[0]) { msg = "Los datos del caso no están disponibles. Abre el enlace de la sesión que te mandó el facilitador (los datos reales viven en un repositorio privado)."; return false; }
      try { CFG = JSON.parse(r[0]); } catch (e) { msg = "El archivo del pictograma está dañado."; return false; }
      TZ = r[1] ? filas(r[1]).map(function (o) { return { maq: o.maquina, zona: o.zona, d: +o.temp_C - +o.minimo_C }; }) : [];
      return true;
    });
  }
  function guardar() { if (app) { app.estado().pic = P; app.guardar(); } }

  /* ---------- Cálculos ---------- */
  function conteos() {   // defectos por zona según el tipo elegido (reparto supuesto del curso)
    var w = null; if (tipo !== "todos") w = CFG.tipos.filter(function (t) { return t.id === tipo; })[0].peso;
    var o = {}, tot = 0; CFG.zonas.forEach(function (z) { var v = z.defectos * (w ? w[z.id] : 1); o[z.id] = v; tot += v; });
    var p = {}; ZONAS.forEach(function (z) { p[z] = 100 * o[z] / tot; });
    return { n: o, pct: p, tot: tot };
  }
  function prediccion() {
    var tot = ZONAS.reduce(function (s, z) { return s + ((P.pred || {})[z] || 0); }, 0), p = {}; ZONAS.forEach(function (z) { p[z] = tot ? 100 * ((P.pred || {})[z] || 0) / tot : 0; });
    return { n: P.pred || {}, pct: p, tot: tot };
  }
  function brecha(z) {   // brecha térmica media (temp − mínimo) de la zona, para una máquina o el promedio de todas
    var v = TZ.filter(function (r) { return r.zona === z && (maq === "todas" || r.maq === maq); }).map(function (r) { return r.d; });
    return v.length ? media(v) : null;
  }
  function maquinas() { var s = {}; TZ.forEach(function (r) { s[r.maq] = 1; }); return Object.keys(s).sort(); }
  function coincidencia() { var a = conteos(), b = prediccion(), s = 0; ZONAS.forEach(function (z) { s += Math.min(a.pct[z], b.pct[z]); }); return s; }
  function top2(o) { return ZONAS.slice().sort(function (a, b) { return o.n[b] - o.n[a]; }).slice(0, 2).sort().join(); }

  /* ---------- Color ---------- */
  function mezcla(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function rgb(c) { return "rgb(" + c.join(",") + ")"; }
  function colorCalor(t) { t = Math.max(0, Math.min(1, t)); return rgb(t < .5 ? mezcla([255, 244, 214], [243, 195, 24], t * 2) : mezcla([243, 195, 24], [185, 28, 34], (t - .5) * 2)); }
  function colorBrecha(d) { if (d === null) return "#E4E8EC"; var t = Math.min(1, Math.abs(d) / 120); return rgb(d < 0 ? mezcla([240, 245, 250], [23, 79, 128], t) : mezcla([250, 240, 240], [212, 42, 47], Math.min(1, t * 1.6))); }
  function tinta(fondo) { var m = fondo.match(/\d+/g); if (!m) return "#1F2630"; return (m[0] * .3 + m[1] * .59 + m[2] * .11) < 140 ? "#fff" : "#1F2630"; }

  /* ---------- Visera (SVG) ---------- */
  var VB = { x0: 28, y0: 24, w: 180, h: 100 };   // cada celda 180 × 100
  function celda(z) { var c = CFG.zonas.filter(function (q) { return q.id === z; })[0]; return { x: VB.x0 + c.col * VB.w, y: VB.y0 + c.fila * VB.h }; }
  function punto(z, k) {    // posiciones deterministas de las fichas dentro de la celda
    var c = celda(z), a = k * 2.399963, r = 8 + 6 * Math.sqrt(k + 1) * 1.7; return { x: c.x + VB.w / 2 + Math.cos(a) * Math.min(r, 70), y: c.y + VB.h / 2 + Math.sin(a) * Math.min(r * .6, 36) };
  }
  function svgVisera(opts) {
    var s = '<svg viewBox="0 0 596 252" class="pic-svg" role="img" aria-label="Visera con seis cuadrantes"><defs><clipPath id="pic-clip"><path d="M28,56 Q318,-6 568,56 L568,200 Q318,262 28,200 Z"/></clipPath><linearGradient id="pic-brillo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
    s += '<path d="M28,56 Q318,-6 568,56 L568,200 Q318,262 28,200 Z" fill="#2A2F38" transform="translate(5 7)" opacity=".22"/><g clip-path="url(#pic-clip)">';
    ZONAS.forEach(function (z) {
      var c = celda(z), fill = opts.fill(z), sel = selZ === z;
      s += '<g class="pic-cel' + (sel ? " sel" : "") + (opts.click ? " clic" : "") + '" data-z="' + z + '"><rect x="' + c.x + '" y="' + c.y + '" width="' + VB.w + '" height="' + VB.h + '" fill="' + fill + '" stroke="#fff" stroke-width="3"/>';
      s += '<text x="' + (c.x + 12) + '" y="' + (c.y + 24) + '" class="pic-zn" fill="' + tinta(fill) + '">' + z + "</text>";
      if (opts.etq) s += '<text x="' + (c.x + VB.w / 2) + '" y="' + (c.y + VB.h / 2 + 12) + '" text-anchor="middle" class="pic-val" fill="' + tinta(fill) + '">' + opts.etq(z) + "</text>";
      if (opts.fichas) { var n = (P.pred || {})[z] || 0; for (var k = 0; k < n; k++) { var p = punto(z, k); s += '<circle class="pic-ficha" cx="' + p.x + '" cy="' + p.y + '" r="9" style="animation-delay:' + (k * 30) + 'ms"/>'; } }
      s += "</g>";
    });
    s += '</g><path d="M28,56 Q318,-6 568,56 L568,200 Q318,262 28,200 Z" fill="url(#pic-brillo)" pointer-events="none"/><path d="M28,56 Q318,-6 568,56 L568,200 Q318,262 28,200 Z" fill="none" stroke="#1F2630" stroke-width="5" stroke-linejoin="round" pointer-events="none"/>';
    s += '<rect x="548" y="118" width="26" height="22" rx="4" fill="#1F2630" pointer-events="none"/></svg>';
    return s;
  }

  /* ---------- Vistas ---------- */
  function fichasPuestas() { return ZONAS.reduce(function (s, z) { return s + ((P.pred || {})[z] || 0); }, 0); }
  function vCtx() {
    return '<div class="pic-ctx">' + CFG.ctx_html + '<p class="ayuda pic-sup">' + esc("Supuesto del curso: el conteo real por cuadrante del proyecto aún no existe. Los defectos por zona que verán son un reparto del curso que respeta la proporción real (T3 y T6 ≈ 75%).") + "</p>" +
      '<div class="acciones"><button class="btn prim his-grande" data-go="pre">Empezar: marcar mis fichas</button></div></div>';
  }
  function vPre() {
    var n = fichasPuestas(), tot = CFG.fichas;
    var h = '<h3>Antes de ver los datos: ¿dónde esperan los defectos?</h3><p>Tienen <b>' + tot + ' fichas</b>. Toquen un cuadrante para poner una ficha (con Mayús o clic derecho se quita). Repartan según lo que creen que pasa en planta.</p>';
    h += '<div class="pic-fichas"><b>' + n + "</b> / " + tot + " fichas</div>" + svgVisera({ fill: function (z) { var m = Math.min(1, (((P.pred || {})[z]) || 0) / 10); return colorCalor(m * .55); }, fichas: true, click: true, etq: function (z) { return ((P.pred || {})[z] || 0) + " fichas"; } });
    h += '<div class="acciones"><button class="btn" data-a="quitar">Quitar la última</button><button class="btn" data-a="limpiar">Empezar de nuevo</button><button class="btn prim" data-a="ver" ' + (n < tot ? "disabled" : "") + '>Ver los datos y comparar</button></div>';
    return h;
  }
  function opcionesCapa() {
    var L = [["def", "Defectos por zona (supuesto del curso)"], ["pred", "Mi predicción"], ["dif", "Predicción menos realidad"], ["term", "Brecha térmica real (°C contra el mínimo)"]];
    return '<label>Capa<select id="p-capa">' + L.map(function (o) { return '<option value="' + o[0] + '"' + (capa === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>";
  }
  function vReal() {
    var def = conteos(), pre = prediccion(), mx = Math.max.apply(null, ZONAS.map(function (z) { return def.pct[z]; })), opts;
    var h = '<h3>La realidad contra su predicción</h3><div class="pic-filtros">' + opcionesCapa();
    h += '<label>Tipo de defecto<select id="p-tipo">' + [["todos", "Todos"]].concat(CFG.tipos.map(function (t) { return [t.id, t.nom]; })).map(function (o) { return '<option value="' + o[0] + '"' + (tipo === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select></label>";
    h += '<label>Máquina (capa térmica)<select id="p-maq"><option value="todas">Promedio de las 6</option>' + maquinas().map(function (m) { return '<option value="' + m + '"' + (maq === m ? " selected" : "") + ">" + m + "</option>"; }).join("") + "</select></label></div>";
    if (capa === "def") opts = { fill: function (z) { return colorCalor(def.pct[z] / mx); }, etq: function (z) { return f0(def.pct[z]) + "%"; } };
    else if (capa === "pred") opts = { fill: function (z) { return colorCalor(pre.pct[z] / mx); }, etq: function (z) { return f0(pre.pct[z]) + "%"; }, fichas: true };
    else if (capa === "dif") opts = { fill: function (z) { var d = pre.pct[z] - def.pct[z]; return rgb(d < 0 ? mezcla([245, 245, 245], [212, 42, 47], Math.min(1, -d / 30)) : mezcla([245, 245, 245], [23, 79, 128], Math.min(1, d / 30))); }, etq: function (z) { var d = pre.pct[z] - def.pct[z]; return (d > 0 ? "+" : d < 0 ? "−" : "") + f0(Math.abs(d)) + " pts"; } };
    else opts = { fill: function (z) { return colorBrecha(brecha(z)); }, etq: function (z) { var b = brecha(z); return b === null ? "s/d" : (b > 0 ? "+" : "−") + f0(Math.abs(b)) + " °C"; } };
    opts.click = true; h += svgVisera(opts);
    h += leyenda();
    var co = coincidencia(), t2 = top2(def) === top2(pre);
    h += '<div class="pic-score"><div><b>' + f0(co) + '%</b><span>coincidencia entre su predicción y la realidad</span></div><div class="' + (t2 ? "ok" : "mal") + '"><b>' + (t2 ? "Sí" : "No") + '</b><span>acertaron las dos zonas críticas</span></div></div>';
    h += detalle(); return h;
  }
  function leyenda() {
    if (capa === "term") return '<div class="pic-ley"><i style="background:' + colorBrecha(-110) + '"></i> bajo el mínimo (riesgo de sub-fusión) <i style="background:#F0F5FA"></i> en el mínimo <i style="background:' + colorBrecha(40) + '"></i> sobre el mínimo</div>';
    if (capa === "dif") return '<div class="pic-ley"><i style="background:' + rgb(mezcla([245, 245, 245], [212, 42, 47], 1)) + '"></i> esperaban menos de lo real <i style="background:#f5f5f5"></i> coincide <i style="background:' + rgb(mezcla([245, 245, 245], [23, 79, 128], 1)) + '"></i> esperaban más de lo real</div>';
    return '<div class="pic-ley"><i style="background:' + colorCalor(0) + '"></i> pocos <i style="background:' + colorCalor(.5) + '"></i> <i style="background:' + colorCalor(1) + '"></i> muchos defectos</div>';
  }
  function detalle() {
    if (!selZ) return '<p class="ayuda">Toquen un cuadrante para ver su detalle.</p>';
    var d = conteos(), p = prediccion(), b = brecha(selZ), z = selZ;
    return '<div class="pic-det"><h4>Cuadrante ' + z + '</h4><p>Defectos (supuesto del curso): <b>' + f1(d.pct[z]) + "%</b> · su predicción: <b>" + f1(p.pct[z]) + "%</b>" + (b === null ? "" : " · brecha térmica " + (maq === "todas" ? "promedio" : maq) + ": <b>" + (b > 0 ? "+" : "−") + f0(Math.abs(b)) + " °C</b> frente al mínimo") + '.</p>' +
      (z === "T3" || z === "T6" ? '<p class="ok">Es una de las dos zonas críticas: ahí se concentra cerca del 75% de los defectos y la nervadura queda bajo el mínimo.</p>' : '<p class="ayuda">Zona de bajo aporte: no es donde se gana el proyecto.</p>') + "</div>";
  }
  function vPareto() {
    var d = conteos(), L = ZONAS.slice().sort(function (a, b) { return d.pct[b] - d.pct[a]; }), W = 640, H = 330, ml = 48, mr = 44, mt = 28, mb = 46, bw = (W - ml - mr) / L.length, ac = 0;
    var Y = function (p) { return mt + (H - mt - mb) * (1 - p / 100); }, pts = [], pre = prediccion();
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="pic-svg pic-par" role="img" aria-label="Pareto de zonas">';
    for (var i = 0; i <= 5; i++) s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(i * 20) + '" y2="' + Y(i * 20) + '" stroke="#E4E8EC"/><text x="' + (ml - 6) + '" y="' + (Y(i * 20) + 4) + '" text-anchor="end" font-size="11" fill="#6B727C">' + i * 20 + "%</text>";
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(80) + '" y2="' + Y(80) + '" stroke="#D42A2F" stroke-dasharray="6 5" stroke-width="2"/>';
    L.forEach(function (z, k) {
      var x = ml + k * bw + bw * .12, w = bw * .76, h = (H - mt - mb) * d.pct[z] / 100, crit = (z === "T3" || z === "T6"); ac += d.pct[z];
      s += '<rect class="pic-barra" data-z="' + z + '" x="' + x + '" y="' + (H - mb - h) + '" width="' + w + '" height="' + h + '" fill="' + (crit ? "#D42A2F" : "#8B929B") + '" style="animation-delay:' + (k * 80) + 'ms"/>';
      if (P.hecho && pre.tot) s += '<circle cx="' + (x + w / 2) + '" cy="' + Y(pre.pct[z]) + '" r="6" fill="#F3C318" stroke="#1F2630" stroke-width="2"/>';
      s += '<text x="' + (x + w / 2) + '" y="' + (H - mb - h - 6) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#1F2630">' + f0(d.pct[z]) + '%</text><text x="' + (x + w / 2) + '" y="' + (H - mb + 18) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#1F2630">' + z + "</text>";
      pts.push([x + w / 2, Y(ac)]);
    });
    s += '<polyline fill="none" stroke="#1F2630" stroke-width="3" points="' + pts.map(function (p) { return p.join(","); }).join(" ") + '"/>' + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#1F2630"/>'; }).join("");
    s += '<rect x="' + ml + '" y="' + (H - 16) + '" width="12" height="12" fill="#D42A2F"/><text x="' + (ml + 17) + '" y="' + (H - 6) + '" font-size="12">Zonas críticas</text><circle cx="' + (ml + 150) + '" cy="' + (H - 10) + '" r="6" fill="#F3C318" stroke="#1F2630" stroke-width="2"/><text x="' + (ml + 162) + '" y="' + (H - 6) + '" font-size="12">Su predicción</text></svg>';
    var dos = d.pct.T3 + d.pct.T6;
    return "<h3>Pareto de zonas</h3>" + s + '<div class="doe-resumen">Con solo dos de seis zonas (<b>T3 y T6</b>) se explica el <b>' + f0(dos) + '%</b> de los defectos (proporción real ≈ 75%; el reparto exacto es supuesto del curso). ' +
      "Eso es lo que hace al pictograma útil: el esfuerzo se concentra donde la nervadura queda por debajo del mínimo, no en toda la pieza.</div>" +
      (P.hecho ? "" : '<p class="ayuda">Mientras no hagan su predicción, los puntos amarillos no aparecen.</p>');
  }
  function vPre2() {
    var h = "<h3>Preguntas de comprensión</h3>", ok = 0, tot = 0;
    CFG.preguntas.forEach(function (q) {
      var r = (P.resp || {})[q.id]; tot++; if (r === q.c) ok++;
      h += '<div class="doe-q"><p><b>' + esc(q.t) + "</b></p>" + q.o.map(function (o, i) { return '<label class="opcion corta ' + (r !== undefined ? (i === q.c ? "bien" : (i === r ? "mal" : "")) : "") + '"><input type="radio" name="' + q.id + '" value="' + i + '"' + (r === i ? " checked" : "") + (r !== undefined ? " disabled" : "") + "> " + esc(o) + "</label>"; }).join("") + (r !== undefined ? '<p class="doe-exp ' + (r === q.c ? "ok" : "mal") + '">' + (r === q.c ? "✓ " : "✗ ") + esc(q.e) + "</p>" : "") + "</div>";
    });
    return h + '<p class="doe-resumen">' + ok + " de " + tot + " correctas</p>";
  }

  /* ---------- Interfaz ---------- */
  var TABS = [["ctx", "Contexto"], ["pre", "1 · Mi predicción"], ["real", "2 · La realidad"], ["par", "3 · Pareto de zonas"], ["q", "Preguntas"]];
  function render() {
    $(".pic-tabs").innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '"' + ((t[0] === "real") && !P.hecho ? ' title="Primero hagan su predicción"' : "") + ">" + t[1] + "</button>"; }).join("");
    el.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
    var c = $(".pic-cuerpo");
    if (tab === "ctx") c.innerHTML = vCtx();
    else if (tab === "pre") c.innerHTML = vPre();
    else if (tab === "real") c.innerHTML = P.hecho ? vReal() : '<div class="doe-aviso"><h3>Primero, su predicción</h3><p>La realidad se muestra después de que el equipo marque dónde espera los defectos. Así se mide cuánto de la intuición coincide con los datos.</p><div class="acciones"><button class="btn prim" data-go="pre">Ir a mi predicción</button></div></div>';
    else if (tab === "par") c.innerHTML = vPareto();
    else c.innerHTML = vPre2();
    enlazar();
  }
  function enlazar() {
    var c = $(".pic-cuerpo");
    c.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { tab = b.dataset.go; render(); }; });
    c.querySelectorAll(".pic-cel").forEach(function (g) {
      g.onclick = function (e) { var z = g.dataset.z; if (tab === "pre") { P.pred = P.pred || {}; if (e.shiftKey) P.pred[z] = Math.max(0, (P.pred[z] || 0) - 1); else if (fichasPuestas() < CFG.fichas) P.pred[z] = (P.pred[z] || 0) + 1; P.pila = P.pila || []; if (!e.shiftKey && P.pred[z]) P.pila.push(z); guardar(); render(); } else { selZ = z; render(); } };
      g.oncontextmenu = function (e) { e.preventDefault(); if (tab === "pre") { var z = g.dataset.z; P.pred = P.pred || {}; P.pred[z] = Math.max(0, (P.pred[z] || 0) - 1); guardar(); render(); } };
    });
    c.querySelectorAll(".pic-barra").forEach(function (g) { g.onclick = function () { selZ = g.dataset.z; tab = P.hecho ? "real" : tab; render(); }; });
    var q = c.querySelector('[data-a="quitar"]'); if (q) q.onclick = function () { var z = (P.pila || []).pop(); if (z && P.pred[z]) P.pred[z]--; guardar(); render(); };
    var l = c.querySelector('[data-a="limpiar"]'); if (l) l.onclick = function () { P.pred = {}; P.pila = []; P.hecho = false; guardar(); render(); };
    var v = c.querySelector('[data-a="ver"]'); if (v) v.onclick = function () {
      P.hecho = true; var d = conteos(), pr = prediccion(); P.top2 = top2(d) === top2(pr); P.coincidencia = f0(coincidencia()); P.pct = {}; ZONAS.forEach(function (z) { P.pct[z] = f0(pr.pct[z]); }); guardar(); tab = "real"; capa = "def"; render(); };
    var s1 = c.querySelector("#p-capa"); if (s1) s1.onchange = function () { capa = s1.value; render(); };
    var s2 = c.querySelector("#p-tipo"); if (s2) s2.onchange = function () { tipo = s2.value; render(); };
    var s3 = c.querySelector("#p-maq"); if (s3) s3.onchange = function () { maq = s3.value; if (capa !== "term") capa = "term"; render(); };
    c.querySelectorAll(".doe-q input").forEach(function (i) { i.onchange = function () { P.resp = P.resp || {}; P.aciertos = P.aciertos || {}; P.resp[i.name] = +i.value; var q2 = CFG.preguntas.filter(function (z) { return z.id === i.name; })[0]; P.aciertos[i.name] = !!q2 && +i.value === q2.c; guardar(); render(); }; });
  }
  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "pictograma"; el.className = "pic-root"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Pictograma de defectos");
    el.innerHTML = '<header class="his-barra"><img src="img/daimay_blanco.png" alt="DAIMAY" class="barra-logo"><b>Pictograma de defectos</b><span class="his-tag">Dónde falla la visera</span><div class="v-acc"><button class="btn chico" data-x="1">Cerrar</button></div></header><nav class="pic-tabs" aria-label="Pasos"></nav><div class="pic-cuerpo"></div>';
    document.body.appendChild(el);
    el.querySelector("[data-x]").onclick = cerrar;
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("abierto")) cerrar(); });
  }
  function abrir() {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-his");
    $(".pic-cuerpo").innerHTML = '<p class="v-vacio">Cargando el caso…</p>';
    cargar().then(function (ok) {
      if (!ok) { $(".pic-cuerpo").innerHTML = '<div class="doe-aviso"><h3>No se pudo abrir el pictograma</h3><p>' + esc(msg) + "</p></div>"; return; }
      var s = app ? app.estado() : {}; P = s.pic || {}; P.pred = P.pred || {}; tab = P.hecho ? "real" : "ctx"; render();
    });
  }
  function cerrar() { if (el) { el.classList.remove("abierto"); document.body.classList.remove("con-his"); } }

  window.DM_PIC = { abrir: abrir, cerrar: cerrar, conectar: function (a) { app = a; } };
})();
