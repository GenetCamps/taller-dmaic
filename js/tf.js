/* Caso termoformado: menú del caso, Pareto por máquina, mapa térmico y asociación scrap-temperatura.
   Los datos y los textos del caso se leen del repositorio privado con la llave de la sesión
   (o de la carpeta local «privado/»). Este archivo no contiene cifras reales. */
(function () {
  var SY = window.DM_SYNC, app = null, el = null, CFG = null, SC = null, TZ = null, msg = "";
  var tab = "par", solo6 = false, mensual = false, selMaq = null, selCel = null, D = {};
  var ZONAS = ["T1", "T2", "T3", "T4", "T5", "T6"], MESES = ["Ene", "Feb", "Mar", "Abr"];
  var GRIS = "#5E656E", CLARO = "#CDD3DA", ROJO = "#D42A31", AZUL = "#174F80", TINTA = "#1A1C1F";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s) { return el.querySelector(s); }
  function f0(v) { return Math.round(v).toLocaleString("es-MX"); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function media(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  function desv(a) { if (a.length < 2) return null; var m = media(a); return Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (a.length - 1)); }

  /* ---------- Datos ---------- */
  function leer(nombre, sub) {
    return SY.leerCaso("casos/termoformado-p1/" + (sub || "") + nombre).then(function (t) {
      if (t) return t;
      return fetch("privado/" + nombre, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
    });
  }
  /* La configuración con los modelos sin nombre real está en privado/, igual que la que usa la planta de Green. */
  function leerConfig() { return SY.leerCaso("privado/tf_config.json").then(function (t) { return t || leer("tf_config.json"); }); }
  function filas(txt) { var L = txt.trim().split(/\r?\n/), h = L[0].split(","); return L.slice(1).map(function (l) { var c = l.split(","), o = {}; h.forEach(function (k, i) { o[k] = c[i]; }); return o; }); }
  function cargar() {
    if (CFG && SC && TZ) return Promise.resolve(true);
    return Promise.all([leerConfig(), leer("scrap_maquinas.csv", "datos/"), leer("termicos_zonas.csv", "datos/")]).then(function (r) {
      if (!r[0] || !r[1] || !r[2]) { msg = "Los datos del caso no están disponibles. Abre el enlace de la sesión que te mandó el facilitador (los datos reales viven en un repositorio privado)."; return false; }
      try {
        CFG = JSON.parse(r[0]);
        SC = filas(r[1]).map(function (o) { return { maq: o.maquina, mes: [+o.ene, +o.feb, +o.mar, +o.abr], total: +o.total_usd, est: o.en_estudio_termico === "si" }; });
        TZ = filas(r[2]).map(function (o) { return { maq: o.maquina, zona: o.zona, turno: o.turno, dia: o.dia, t: +o.temp_C, min: +o.minimo_C }; });
      } catch (e) { msg = "Los archivos del caso están dañados."; return false; }
      return true;
    });
  }
  var JAL = {}, JARCH = { lh31: "jalon_crv_lh_tf31.csv", rh25: "jalon_crv_rh_tf25.csv", hrv: "jalon_hrv_lh.csv" }, selJ = "lh31", excl = false;
  function cargarJalon(k) {
    if (JAL[k]) return Promise.resolve(JAL[k]);
    return leer(JARCH[k], "datos/").then(function (t) {
      if (!t) return null;
      var R = filas(t).reverse().map(function (o) { var p = [o.punto1_N, o.punto2_N, o.punto3_N].map(parseFloat).filter(function (v) { return !isNaN(v); }); return { f: o.fecha_hora, p: p, x: media(p) }; }).filter(function (r) { return r.p.length; });
      return (JAL[k] = R);
    });
  }
  function celdas() {
    var m = {};
    TZ.forEach(function (r) { var k = r.maq + "|" + r.zona; (m[k] = m[k] || []).push(r); });
    return m;
  }
  function desvMedia(maq, z) { var v = (celdas()[maq + "|" + z] || []).map(function (r) { return r.t - r.min; }); return v.length ? media(v) : null; }
  function maquinasTerm() { var s = {}; TZ.forEach(function (r) { s[r.maq] = 1; }); return Object.keys(s).sort(); }

  /* ---------- Pareto ---------- */
  function datosPareto() {
    var L = SC.filter(function (r) { return !solo6 || r.est; }).sort(function (a, b) { return b.total - a.total; }), tot = L.reduce(function (s, r) { return s + r.total; }, 0), ac = 0;
    L.forEach(function (r) { ac += r.total; r.pct = 100 * r.total / tot; r.acum = 100 * ac / tot; });
    return { L: L, tot: tot };
  }
  function svgPareto(P) {
    var W = 760, H = 380, ml = 56, mr = 50, mt = 24, mb = 54, n = P.L.length, bw = (W - ml - mr) / n, max = Math.max.apply(null, P.L.map(function (r) { return r.total; })) * 1.08;
    var Y = function (v) { return mt + (H - mt - mb) * (1 - v / max); }, Yp = function (p) { return mt + (H - mt - mb) * (1 - p / 100); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="doe-svg" role="img" aria-label="Pareto de scrap por máquina">';
    for (var i = 0; i <= 5; i++) { var v = max * i / 5; s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#EEF0F3"/><text x="' + (ml - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#8B929B">' + f1(v / 1000) + 'K</text><text x="' + (W - mr + 6) + '" y="' + (Yp(i * 20) + 4) + '" font-size="11" fill="#8B929B">' + (i * 20) + "%</text>"; }
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Yp(80) + '" y2="' + Yp(80) + '" stroke="' + ROJO + '" stroke-dasharray="6 5" stroke-width="2"/><text x="' + (ml + 6) + '" y="' + (Yp(80) - 5) + '" font-size="12" font-weight="700" fill="' + ROJO + '">80%</text>';
    var pts = [];
    P.L.forEach(function (r, k) {
      var x = ml + k * bw + bw * 0.14, w = bw * 0.72, sel = selMaq === r.maq;
      if (mensual) { var base = 0, sh = ["#2A2F38", "#5E656E", "#8B929B", "#CDD3DA"]; r.mes.forEach(function (v, q) { s += '<rect x="' + x + '" y="' + Y(base + v) + '" width="' + w + '" height="' + (Y(base) - Y(base + v)) + '" fill="' + sh[q] + '"/>'; base += v; }); }
      else s += '<rect data-maq="' + r.maq + '" x="' + x + '" y="' + Y(r.total) + '" width="' + w + '" height="' + (Y(0) - Y(r.total)) + '" fill="' + (sel ? ROJO : (r.est ? GRIS : CLARO)) + '" style="cursor:pointer"/>';
      if (mensual) s += '<rect data-maq="' + r.maq + '" x="' + x + '" y="' + Y(r.total) + '" width="' + w + '" height="' + (Y(0) - Y(r.total)) + '" fill="transparent" style="cursor:pointer"/>';
      s += '<text x="' + (x + w / 2) + '" y="' + (Y(r.total) - 5) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + TINTA + '">' + f1(r.total / 1000) + 'K</text><text x="' + (x + w / 2) + '" y="' + (H - mb + 16) + '" text-anchor="middle" font-size="12" fill="' + TINTA + '">' + esc(r.maq) + "</text>";
      pts.push([x + w / 2, Yp(r.acum)]);
    });
    s += '<polyline fill="none" stroke="' + TINTA + '" stroke-width="3" points="' + pts.map(function (p) { return p.join(","); }).join(" ") + '"/>' + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + TINTA + '"/>'; }).join("");
    if (mensual) s += ["Ene", "Feb", "Mar", "Abr"].map(function (m, q) { return '<rect x="' + (ml + q * 70) + '" y="' + (H - 18) + '" width="12" height="12" fill="' + ["#2A2F38", "#5E656E", "#8B929B", "#CDD3DA"][q] + '"/><text x="' + (ml + q * 70 + 17) + '" y="' + (H - 8) + '" font-size="12">' + m + "</text>"; }).join("");
    else s += '<rect x="' + ml + '" y="' + (H - 18) + '" width="12" height="12" fill="' + GRIS + '"/><text x="' + (ml + 17) + '" y="' + (H - 8) + '" font-size="12">En estudio térmico</text><rect x="' + (ml + 150) + '" y="' + (H - 18) + '" width="12" height="12" fill="' + CLARO + '"/><text x="' + (ml + 167) + '" y="' + (H - 8) + '" font-size="12">Fuera del estudio</text>';
    return s + "</svg>";
  }
  function vPar() {
    var P = datosPareto(), h = '<div class="doe-ctx">' + CFG.ctx_pareto + "</div>";
    h += '<div class="doe-opc"><label class="chk"><input type="checkbox" id="t-6"' + (solo6 ? " checked" : "") + '> Solo las máquinas del estudio térmico</label><label class="chk"><input type="checkbox" id="t-mes"' + (mensual ? " checked" : "") + "> Ver por mes</label></div>";
    h += svgPareto(P);
    if (selMaq) { var r = P.L.filter(function (x) { return x.maq === selMaq; })[0]; if (r) h += '<div class="doe-resumen"><b>' + esc(r.maq) + "</b>: $" + f0(r.total) + " (" + f1(r.pct) + "% · acumulado " + f1(r.acum) + "%) · " + MESES.map(function (m, i) { return m + " $" + f0(r.mes[i]); }).join(" · ") + (r.est ? "" : " · fuera del estudio térmico") + "</div>"; }
    else h += '<p class="ayuda">Toca una barra para ver su detalle por mes. Total del conjunto: $' + f0(P.tot) + ".</p>";
    h += '<div class="tabla-scroll"><table class="t doe-tabla"><thead><tr><th>Máquina</th><th>USD</th><th>%</th><th>% acum.</th></tr></thead><tbody>' + P.L.map(function (r) { return "<tr><td>" + esc(r.maq) + "</td><td>" + f0(r.total) + "</td><td>" + f1(r.pct) + "</td><td>" + f1(r.acum) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    return h;
  }

  /* ---------- Mapa térmico ---------- */
  function colorDev(v) {
    if (v === null) return ["#F1F3F5", TINTA];
    if (v <= -100) return [AZUL, "#fff"]; if (v <= -60) return ["#4F86B8", "#fff"]; if (v <= -30) return ["#A9C6E0", TINTA];
    if (v < 30) return ["#E6F4EC", TINTA]; if (v < 60) return ["#F7C9CB", TINTA]; return [ROJO, "#fff"];
  }
  function vMapa() {
    var C = celdas(), h = '<div class="doe-ctx">' + CFG.ctx_mapa + "</div>";
    h += '<div class="tabla-scroll"><table class="doe-mapa"><thead><tr><th>Máquina</th>' + ZONAS.map(function (z) { return "<th>" + z + "</th>"; }).join("") + "<th>|desv.| media</th></tr></thead><tbody>";
    maquinasTerm().forEach(function (m) {
      var vs = ZONAS.map(function (z) { return desvMedia(m, z); }), ab = vs.filter(function (v) { return v !== null; }).map(Math.abs);
      h += "<tr><th>" + esc(m) + "</th>" + vs.map(function (v, i) { var c = colorDev(v), sel = selCel && selCel[0] === m && selCel[1] === ZONAS[i]; return '<td><button class="celda' + (sel ? " sel" : "") + '" data-c="' + m + "|" + ZONAS[i] + '" style="background:' + c[0] + ";color:" + c[1] + '">' + (v === null ? "—" : (v > 0 ? "+" : "−") + Math.abs(Math.round(v))) + "</button></td>"; }).join("") + "<td>" + (ab.length ? f0(media(ab)) : "—") + " °C</td></tr>";
    });
    h += '</tbody></table></div><div class="doe-leyenda"><span style="background:' + AZUL + '"></span>≤ −100 <span style="background:#4F86B8"></span>−100 a −60 <span style="background:#A9C6E0"></span>−60 a −30 <span style="background:#E6F4EC"></span>±30 <span style="background:#F7C9CB"></span>+30 a +60 <span style="background:' + ROJO + '"></span>≥ +60 °C</div>';
    if (selCel) {
      var L = C[selCel[0] + "|" + selCel[1]] || [], t = L.map(function (r) { return r.t; }), sd = desv(t);
      h += '<div class="doe-resumen"><b>' + esc(selCel[0]) + " · " + selCel[1] + "</b>: " + L.length + (L.length === 1 ? " lectura" : " lecturas") + " · temperatura " + (t.length ? f0(media(t)) + " °C (mín " + f0(Math.min.apply(null, t)) + ", máx " + f0(Math.max.apply(null, t)) + ")" : "—") + (sd !== null ? " · desv. " + f1(sd) + " °C" : "") + (L.length < 3 ? ' · <b class="mal">pocas lecturas: no es concluyente</b>' : "") + "</div>";
    } else h += '<p class="ayuda">Toca una celda para ver sus lecturas.</p>';
    return h;
  }

  /* ---------- Asociación scrap contra temperatura ---------- */
  function rangos(a) { var o = a.map(function (v, i) { return [v, i]; }).sort(function (x, y) { return x[0] - y[0]; }), r = []; o.forEach(function (p, k) { r[p[1]] = k + 1; }); return r; }
  function spearman(x, y) { var a = rangos(x), b = rangos(y), n = x.length, d = 0; for (var i = 0; i < n; i++) d += (a[i] - b[i]) * (a[i] - b[i]); return 1 - 6 * d / (n * (n * n - 1)); }
  function vCorr() {
    var P = maquinasTerm().map(function (m) { var s = SC.filter(function (r) { return r.maq === m; })[0], ab = ZONAS.map(function (z) { return desvMedia(m, z); }).filter(function (v) { return v !== null; }).map(Math.abs); return { m: m, x: media(ab), y: s ? s.total : 0 }; });
    var rho = spearman(P.map(function (p) { return p.x; }), P.map(function (p) { return p.y; })), W = 560, H = 360, ml = 60, mb = 48, mt = 20, mr = 24, mx = Math.max.apply(null, P.map(function (p) { return p.x; })) * 1.15, my = Math.max.apply(null, P.map(function (p) { return p.y; })) * 1.15;
    var X = function (v) { return ml + (W - ml - mr) * v / mx; }, Y = function (v) { return mt + (H - mt - mb) * (1 - v / my); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="doe-svg" role="img" aria-label="Scrap contra desviación térmica">';
    for (var i = 0; i <= 4; i++) { s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(my * i / 4) + '" y2="' + Y(my * i / 4) + '" stroke="#EEF0F3"/><text x="' + (ml - 6) + '" y="' + (Y(my * i / 4) + 4) + '" text-anchor="end" font-size="11" fill="#8B929B">' + f1(my * i / 4000) + "K</text>"; }
    P.forEach(function (p) { s += '<circle cx="' + X(p.x) + '" cy="' + Y(p.y) + '" r="9" fill="' + GRIS + '" opacity=".85"/><text x="' + (X(p.x) + 13) + '" y="' + (Y(p.y) + 4) + '" font-size="12" font-weight="700">' + esc(p.m) + "</text>"; });
    s += '<text x="' + (W / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="13" font-weight="700">Desviación térmica media (|°C|)</text><text x="14" y="' + (H / 2) + '" font-size="13" font-weight="700" transform="rotate(-90 14 ' + (H / 2) + ')" text-anchor="middle">Scrap (USD)</text></svg>';
    return '<div class="doe-ctx">' + CFG.ctx_corr + "</div>" + s + '<div class="doe-resumen">Correlación de rangos de Spearman: <b>ρ = ' + rho.toFixed(2) + "</b> con " + P.length + " máquinas.</div><p class='ayuda'>Una asociación con 6 puntos orienta dónde investigar, pero no prueba que la temperatura cause el scrap. Eso se prueba con un experimento.</p>";
  }


  /* ---------- Capacidad e I-MR (Control) ---------- */
  function limites(R) {
    var x = R.map(function (r) { return r.x; }), mr = []; for (var i = 1; i < x.length; i++) mr.push(Math.abs(x[i] - x[i - 1]));
    var c = media(x), mrb = media(mr); return { c: c, mrb: mrb, ucl: c + 2.66 * mrb, lcl: c - 2.66 * mrb, mrucl: 3.267 * mrb, mr: mr };
  }
  function nelson(R, L) {
    var m = {}, run = 0, prev = 0; // regla 1: fuera de límites; regla 2: 9 seguidos del mismo lado
    R.forEach(function (r, i) {
      if (r.x > L.ucl || r.x < L.lcl) m[i] = "R1";
      var sg = r.x > L.c ? 1 : -1; run = sg === prev ? run + 1 : 1; prev = sg;
      if (run >= 9) for (var k = i - 8; k <= i; k++) if (!m[k]) m[k] = "R2";
    });
    return m;
  }
  function svgSerie(v, L, M, titulo, lim, esMR) {
    var W = 760, H = 210, ml = 50, mr = 14, mt = 22, mb = 22, n = v.length, lo = Math.min.apply(null, v.concat(lim.lo)), hi = Math.max.apply(null, v.concat(lim.hi)), pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    var X = function (i) { return ml + (W - ml - mr) * i / Math.max(1, n - 1); }, Y = function (y) { return mt + (H - mt - mb) * (1 - (y - lo) / (hi - lo)); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="doe-svg" role="img" aria-label="' + titulo + '"><text x="' + ml + '" y="14" font-size="12" font-weight="700">' + titulo + "</text>";
    L.forEach(function (l) { s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(l[0]) + '" y2="' + Y(l[0]) + '" stroke="' + l[1] + '" stroke-dasharray="' + (l[2] || "") + '" stroke-width="1.5"/><text x="' + (ml - 4) + '" y="' + (Y(l[0]) + 4) + '" text-anchor="end" font-size="10" fill="#5E656E">' + f0(l[0]) + "</text>"; });
    s += '<polyline fill="none" stroke="#8B929B" stroke-width="1" points="' + v.map(function (y, i) { return X(i) + "," + Y(y); }).join(" ") + '"/>';
    v.forEach(function (y, i) { var f = M[i]; s += '<circle cx="' + X(i) + '" cy="' + Y(y) + '" r="' + (f ? 4 : 2) + '" fill="' + (f ? ROJO : GRIS) + '"/>'; });
    return s + "</svg>";
  }
  function vImr() {
    var R = JAL[selJ], h = '<div class="doe-ctx">' + CFG.ctx_imr + "</div>";
    if (!R) return h + '<p class="v-vacio">Cargando…</p>';
    var base = R, L = limites(base), M = nelson(base, L);
    if (excl) { base = R.filter(function (r, i) { return !(M[i] === "R1"); }); L = limites(base); M = nelson(base, L); }
    var x = base.map(function (r) { return r.x; }), pts = []; base.forEach(function (r) { r.p.forEach(function (q) { pts.push(q); }); });
    var m = media(pts), sd = desv(pts), lsl = CFG.lsl_jalon, ppk = (m - lsl) / (3 * sd), nf = Object.keys(M).length, mrs = [0].concat(L.mr);
    var ex = { "lh31": "TF-31, modelo A izquierdo", "rh25": "TF-25, modelo A derecho", "hrv": "Modelo B izquierdo" };
    h += '<div class="doe-opc">' + Object.keys(JARCH).map(function (k) { return '<label class="chk"><input type="radio" name="t-j" value="' + k + '"' + (selJ === k ? " checked" : "") + "> " + ex[k] + "</label>"; }).join("") + '<label class="chk"><input type="checkbox" id="t-ex"' + (excl ? " checked" : "") + "> Recalcular límites sin los puntos fuera</label></div>";
    h += svgSerie(x, [[L.ucl, ROJO, "6 5"], [L.c, TINTA], [L.lcl, ROJO, "6 5"]], M, "Individuales (promedio de 3 puntos por captura)", { lo: [L.lcl], hi: [L.ucl] });
    h += svgSerie(mrs, [[L.mrucl, ROJO, "6 5"], [L.mrb, TINTA]], {}, "Rango móvil", { lo: [0], hi: [L.mrucl] }, true);
    h += '<div class="doe-resumen">' + base.length + " capturas · media " + f1(m) + " N · desv. " + f1(sd) + " N · límites " + f0(L.lcl) + " – " + f0(L.ucl) + " N · <b>" + nf + " señales</b> (fuera de límites o 9 seguidos del mismo lado) · <b>Ppk = " + ppk.toFixed(2) + "</b> contra LSL " + lsl + " N (objetivo " + CFG.cpk_obj + ")</div>";
    h += '<p class="ayuda">Los puntos rojos son señales. Que el proceso esté controlado no significa que sea capaz, ni al revés: mira los límites contra la especificación.</p>';
    return h;
  }

  /* ---------- Preguntas ---------- */
  function vPre() {
    var h = "<h3>Preguntas de comprensión</h3>", ok = 0, tot = 0;
    CFG.q.forEach(function (q) {
      var r = (D.resp || {})[q.id]; tot++; if (r === q.c) ok++;
      h += '<div class="doe-q"><p><b>' + esc(q.t) + "</b></p>" + q.o.map(function (o, i) { return '<label class="opcion corta ' + (r !== undefined ? (i === q.c ? "bien" : (i === r ? "mal" : "")) : "") + '"><input type="radio" name="' + q.id + '" value="' + i + '"' + (r === i ? " checked" : "") + (r !== undefined ? " disabled" : "") + "> " + esc(o) + "</label>"; }).join("") + (r !== undefined ? '<p class="doe-exp ' + (r === q.c ? "ok" : "mal") + '">' + (r === q.c ? "✓ " : "✗ ") + esc(q.e) + "</p>" : "") + "</div>";
    });
    return h + '<p class="doe-resumen">' + ok + " de " + tot + " correctas</p>";
  }

  /* ---------- Marco y navegación ---------- */
  function guardar() { if (app) { app.estado().tf = D; app.guardar(); } }
  var TABS = [["par", "Pareto por máquina"], ["map", "Mapa térmico"], ["cor", "Scrap y temperatura"], ["imr", "Capacidad e I-MR"], ["pre", "Preguntas"]];
  function render() {
    $(".doe-tabs").innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + "</button>"; }).join("");
    el.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
    var c = $(".doe-cuerpo"); c.innerHTML = tab === "par" ? vPar() : tab === "map" ? vMapa() : tab === "cor" ? vCorr() : tab === "imr" ? vImr() : vPre();
    c.querySelectorAll("[data-maq]").forEach(function (b) { b.onclick = function () { selMaq = b.dataset.maq; render(); }; });
    c.querySelectorAll("[data-c]").forEach(function (b) { b.onclick = function () { selCel = b.dataset.c.split("|"); render(); }; });
    c.querySelectorAll("input[name=t-j]").forEach(function (i) { i.onchange = function () { selJ = i.value; cargarJalon(selJ).then(render); render(); }; });
    var ex = c.querySelector("#t-ex"); if (ex) ex.onchange = function () { excl = ex.checked; render(); };
    if (tab === "imr" && !JAL[selJ]) cargarJalon(selJ).then(function () { if (tab === "imr") render(); });
    var a = c.querySelector("#t-6"); if (a) a.onchange = function () { solo6 = a.checked; render(); };
    var b = c.querySelector("#t-mes"); if (b) b.onchange = function () { mensual = b.checked; render(); };
    c.querySelectorAll(".doe-q input").forEach(function (i) { i.onchange = function () { D.resp = D.resp || {}; D.aciertos = D.aciertos || {}; D.resp[i.name] = +i.value; var q = CFG.q.filter(function (z) { return z.id === i.name; })[0]; D.aciertos[i.name] = !!q && +i.value === q.c; guardar(); render(); }; });
  }
  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "tf"; el.className = "doe"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Caso termoformado");
    el.innerHTML = '<header class="doe-barra"><img src="img/taller_blanco.svg" alt="" class="barra-logo"><b>Caso termoformado</b><span class="doe-modo">Datos del caso</span><div class="v-acc"><button class="btn chico" data-a="hub">Menú del caso</button><button class="btn chico" data-a="x">Cerrar</button></div></header><nav class="doe-tabs" aria-label="Pasos"></nav><div class="doe-cuerpo"></div>';
    document.body.appendChild(el);
    $('[data-a="x"]').onclick = cerrar; $('[data-a="hub"]').onclick = hub;
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("abierto")) cerrar(); });
  }
  function abrirPantallas(t) {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-doe"); $(".doe-modo").textContent = "Datos del caso";
    D = (app && app.estado().tf) || {}; tab = t || "par"; $(".doe-tabs").innerHTML = ""; $(".doe-cuerpo").innerHTML = '<p class="v-vacio">Cargando el caso…</p>';
    cargar().then(function (ok) { if (!ok) { $(".doe-cuerpo").innerHTML = '<div class="doe-aviso"><h3>No se pudo abrir el caso</h3><p>' + esc(msg) + "</p></div>"; return; } render(); });
  }
  function hub() {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-doe"); $(".doe-tabs").innerHTML = ""; $(".doe-modo").textContent = "Menú";
    $(".doe-cuerpo").innerHTML = '<div class="doe-elegir"><h2>La visera que suena</h2><p>Caso de termoformado con datos de planta. Recorre las herramientas en el orden del método.</p>' +
      '<button class="doe-card" data-h="par"><b>Pareto y mapa térmico</b><span>Define y Measure: dónde se pierde el dinero, dónde está frío o caliente el herramental, la asociación y la capacidad.</span></button>' +
      '<button class="doe-card" data-h="pic"><b>Pictograma de defectos</b><span>Predigan dónde fallan las viseras y compárenlo con la realidad por cuadrante.</span></button>' +
      '<button class="doe-card" data-h="doe"><b>Laboratorio de DOE</b><span>Analyze e Improve: analiza el experimento (Green Belt) o diséñalo y córrelo (Black Belt).</span></button>' +
      '<button class="doe-card" data-h="des"><b>Simulador de desgaste</b><span>Modelo de Archard: ¿cuándo toca mantenimiento y qué pasa con la temperatura y el defecto?</span></button>' +
      '<button class="doe-card" data-h="his"><b>La historia: decisiones con consecuencia</b><span>Ocho decisiones de planta que llevan a nueve finales. Registren hipótesis, evidencia y porqué. Conviene hacerla después de los laboratorios.</span></button>' +
      '</div>';
    el.querySelectorAll("[data-h]").forEach(function (b) { b.onclick = function () { var h = b.dataset.h, M = { doe: "DM_DOE", pic: "DM_PIC", des: "DM_DES", his: "DM_HIS" }; if (M[h]) { cerrar(); window[M[h]].abrir(); } else abrirPantallas("par"); }; });
  }
  function cerrar() { if (el) { el.classList.remove("abierto"); document.body.classList.remove("con-doe"); } }

  window.DM_TF = { hub: hub, abrir: abrirPantallas, cerrar: cerrar, conectar: function (a) { app = a; }, _t: { spearman: spearman } };
})();
