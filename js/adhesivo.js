/* Laboratorio del adhesivo · caso DP-220 (Yellow Belt)
   Pareto en cascada, ventana de tiempo abierto, estratificación, A/B, piloto y control, y preguntas.
   Las cifras salen del canon (datos/caso.js: E02–E08, E13–E17). Lo que el canon no da
   (curva entre los puntos de la ficha, efecto del extractor, desglose por día) es «modelo del curso»
   y así se marca en pantalla. Estado del equipo: app.estado().adh */
(function () {
  var C = window.DM_CASO, app = null, el = null, D = {}, tab = "par", nivel = 1, timers = [];
  var sim = { T: 28.9, espera: 8, ext: false, turno: 2 }, estr = "dia", semanas = 0;
  var REDUCIR = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  /* ---------- Canon (cifras de datos/caso.js) ---------- */
  var PAR = {
    1: { ev: "E02", titulo: "N1 · Scrap por centro", sub: "Contabilidad · 35 días · miles USD", total: 116.0, foco: [0],
      L: [["L2 Laminado puertas", "L2 Puertas", 41.6, 36], ["L1 Laminado consola", "L1 Consola", 22.9, 20], ["Moldeo 3", "Moldeo 3", 17.4, 15], ["Espumado", "Espumado", 12.1, 10], ["Corte de vinil", "Corte", 8.3, 7], ["Ensamble final", "Ensamble", 6.4, 6], ["Resto (14 centros)", "Resto", 7.3, 6]] },
    2: { ev: "E03", titulo: "N2 · Defectos en L2", sub: "Calidad L2 · mismos 35 días · miles USD", total: 41.6, foco: [0],
      L: [["Burbuja en vinil", "Burbuja", 14.6, 35], ["Arruga", "Arruga", 8.3, 20], ["Rayón", "Rayón", 6.2, 15], ["Mancha", "Mancha", 4.9, 12], ["Sustrato corto", "Sust. corto", 3.1, 7], ["Resto", "Resto", 4.5, 11]] },
    3: { ev: "E04", titulo: "N3 · Burbuja por parte", sub: "Calidad L2 · solo burbuja · miles USD", total: 14.6, foco: [0, 1],
      L: [["DP-220 LH", "DP-220 LH", 5.9, 40], ["DP-220 RH", "DP-220 RH", 5.1, 35], ["DP-231 LH", "DP-231 LH", 1.9, 13], ["DP-231 RH", "DP-231 RH", 1.0, 7], ["Otras 6 partes", "Otras 6", 0.7, 5]] }
  };
  var FICHA = [[20, 4, 8], [23, 3, 6], [26, 2.5, 5], [29, 2, 4], [32, 1.5, 3]];          // E06
  var TURNOS = { 1: { T: 22.1, ext: true, n: 42 }, 2: { T: 28.9, ext: false, n: 118 }, 3: { T: 24.0, ext: true, n: 55 } }; // E07 + E08
  var P_FUERA = 15 / 80, P_DENTRO = 4 / 80, P_PILOTO2 = 7 / 200;                          // E13 y E16
  var AB = {
    E13: { nom: "Tiempo abierto", g: ["Fuera de ventana", "Dentro de ventana"], x: [15, 4], n: [80, 80], p: "0.0128", clave: "senal" },
    E14: { nom: "Lote de vinil", g: ["Lote A (anterior)", "Lote B (nuevo)"], x: [9, 8], n: [60, 60], p: "1.00", clave: "ruido" }
  };
  var PILOTOS = [["E15", "Piloto 1 · solo temporizador a 6 min", 18, 200], ["E16", "Piloto 2 · ventana por temperatura + extractor", 7, 200]], CRITERIO = 6;
  var ANTES = [2.1, 2.3, 2.2, 2.3, 2.1], DESPUES = [1.0, 0.9, 1.1, 1.0, 1.5, 1.3, 0.9, 0.8], BASE = 2.20, META = 1.10;   // E17
  /* Modelo del curso: desglose por día que suma exactamente E08 y temperaturas que promedian E07 */
  var DIAS = {
    1: { b: [4, 5, 3, 4, 5, 4, 4, 5, 4, 4], t: [21.6, 22.4, 21.5, 22.0, 22.6, 22.1, 21.9, 22.5, 22.0, 22.3] },
    2: { b: [11, 13, 10, 12, 14, 11, 12, 13, 10, 12], t: [28.3, 29.4, 27.9, 28.9, 30.1, 28.5, 28.9, 29.6, 28.0, 29.4] },
    3: { b: [5, 6, 5, 6, 5, 6, 5, 5, 6, 6], t: [23.6, 24.3, 23.8, 24.4, 23.7, 24.2, 23.9, 23.8, 24.1, 24.2] }
  };
  var NOM_DIA = ["L1", "M1", "X1", "J1", "V1", "L2", "M2", "X2", "J2", "V2"];

  /* ---------- Utilidades ---------- */
  function $(s) { return el.querySelector(s); }
  function $$(s) { return [].slice.call(el.querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function pc(v) { return f1(100 * v) + "%"; }
  function suma(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
  function estrecho() { var c = el && $(".doe-cuerpo"); return (c ? c.clientWidth : window.innerWidth) < 620; }
  function modelo(t) { return '<span class="adh-modelo" title="Relación supuesta para el curso; no viene en las evidencias">modelo del curso' + (t ? " · " + t : "") + "</span>"; }
  function canon(e) { return '<span class="adh-ev">' + e + "</span>"; }
  function limpiar() { timers.forEach(clearTimeout); timers = []; }
  function luego(f, ms) { timers.push(setTimeout(f, REDUCIR.matches ? 0 : ms)); }
  function ctx(evs, txt) { return '<div class="doe-ctx adh-ctx"><div class="adh-evs">' + evs.map(canon).join("") + "</div><p>" + txt + "</p></div>"; }

  /* ---------- Estadística ---------- */
  function lnf(n) { var s = 0; for (var i = 2; i <= n; i++) s += Math.log(i); return s; }
  function hiper(a, r1, c1, N) { return Math.exp(lnf(r1) + lnf(N - r1) + lnf(c1) + lnf(N - c1) - lnf(N) - lnf(a) - lnf(r1 - a) - lnf(c1 - a) - lnf(N - r1 - c1 + a)); }
  function fisher(x1, n1, x2, n2) {   // bilateral, suma de tablas tan o menos probables que la observada
    var N = n1 + n2, c1 = x1 + x2, po = hiper(x1, n1, c1, N), p = 0, lo = Math.max(0, c1 - n2), hi = Math.min(n1, c1);
    for (var a = lo; a <= hi; a++) { var q = hiper(a, n1, c1, N); if (q <= po * (1 + 1e-7)) p += q; }
    return Math.min(1, p);
  }
  function dif(k) { var A = AB[k], p1 = A.x[0] / A.n[0], p2 = A.x[1] / A.n[1], d = p1 - p2, se = Math.sqrt(p1 * (1 - p1) / A.n[0] + p2 * (1 - p2) / A.n[1]); return { p1: p1, p2: p2, d: d, se: se, lo: d - 1.96 * se, hi: d + 1.96 * se }; }

  /* ---------- Modelo de la ventana de tiempo abierto ---------- */
  function ventanaFicha(T) {
    var F = FICHA, i = 0; if (T <= F[0][0]) i = 0; else if (T >= F[F.length - 1][0]) i = F.length - 2; else while (T > F[i + 1][0]) i++;
    var a = F[i], b = F[i + 1], u = (T - a[0]) / (b[0] - a[0]);
    return [a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2])];
  }
  function ventana(T, ext) { var v = ventanaFicha(T); return [v[0], ext ? v[1] : Math.max(v[0] + 0.3, v[1] * 0.8)]; }   // extractor apagado: techo −20% (modelo)
  function probBurbuja(T, esp, ext) {
    var v = ventana(T, ext), base = ext ? P_PILOTO2 : P_DENTRO, fuera = esp > v[1] ? esp - v[1] : esp < v[0] ? v[0] - esp : 0;
    return { v: v, fuera: fuera, p: fuera ? base + (P_FUERA - base) * Math.min(1, fuera / 2) : base };
  }

  /* ---------- 1. Pareto en cascada ---------- */
  function svgPareto(n) {
    var P = PAR[n], ch = estrecho(), W = ch ? 420 : 760, H = ch ? 330 : 380, ml = ch ? 34 : 50, mr = ch ? 34 : 46, mt = 30, mb = ch ? 58 : 52;
    var k = P.L.length, bw = (W - ml - mr) / k, max = P.L[0][2] * 1.18, ac = 0;
    var Y = function (v) { return mt + (H - mt - mb) * (1 - v / max); }, Yp = function (p) { return mt + (H - mt - mb) * (1 - p / 100); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg" role="img" aria-label="Pareto ' + esc(P.titulo) + '">';
    for (var i = 0; i <= 4; i++) { var v = max * i / 4; s += '<line class="adh-rejilla" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="adh-eje" x="' + (ml - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + f1(v) + '</text><text class="adh-eje" x="' + (W - mr + 6) + '" y="' + (Yp(i * 25) + 4) + '">' + (i * 25) + "%</text>"; }
    var pts = [];
    s += '<line class="adh-80" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Yp(80) + '" y2="' + Yp(80) + '"/><text class="adh-80t" x="' + (W - mr - 4) + '" y="' + (Yp(80) - 6) + '" text-anchor="end">80%</text>';
    P.L.forEach(function (r, q) {
      ac += r[2]; var x = ml + q * bw + bw * 0.13, w = bw * 0.74, foco = P.foco.indexOf(q) >= 0, ap = 100 * ac / P.total;
      s += '<g class="adh-bar' + (foco ? " adh-foco" : "") + '" data-bar="' + q + '" tabindex="0" role="button" aria-label="' + esc(r[0]) + ": " + f1(r[2]) + " mil USD, " + r[3] + '%" style="--d:' + (q * 0.07) + 's">' +
        '<rect x="' + x + '" y="' + Y(r[2]) + '" width="' + w + '" height="' + (Y(0) - Y(r[2])) + '" rx="2"/>' +
        '<text class="adh-val" x="' + (x + w / 2) + '" y="' + (Y(r[2]) - 6) + '" text-anchor="middle">' + f1(r[2]) + "</text>" +
        (ch ? "" : '<text class="adh-pct" x="' + (x + w / 2) + '" y="' + (Y(0) - 8) + '" text-anchor="middle">' + r[3] + "%</text>") + "</g>";
      var et = ch ? r[1] : r[0], lin = et.length > 13 && !ch ? [et.slice(0, et.lastIndexOf(" ", 14) > 0 ? et.lastIndexOf(" ", 14) : 13), et.slice(et.lastIndexOf(" ", 14) > 0 ? et.lastIndexOf(" ", 14) + 1 : 13)] : [et];
      if (ch) s += '<text class="adh-cat" transform="translate(' + (x + w / 2) + "," + (H - mb + 12) + ') rotate(35)">' + esc(et) + "</text>";
      else s += '<text class="adh-cat" x="' + (x + w / 2) + '" y="' + (H - mb + 18) + '" text-anchor="middle">' + lin.map(function (l, j) { return '<tspan x="' + (x + w / 2) + '" dy="' + (j ? 14 : 0) + '">' + esc(l) + "</tspan>"; }).join("") + "</text>";
      pts.push([x + w / 2, Yp(ap), ap]);
    });
    s += '<polyline class="adh-acum" pathLength="1" points="' + pts.map(function (p) { return p[0] + "," + p[1]; }).join(" ") + '"/>';
    pts.forEach(function (p, q) { s += '<circle class="adh-punto" cx="' + p[0] + '" cy="' + p[1] + '" r="4" style="--d:' + (0.5 + q * 0.08) + 's"/>' + (ch || !q ? "" : '<text class="adh-acumt" x="' + p[0] + '" y="' + (p[1] - 9) + '" text-anchor="middle" style="--d:' + (0.5 + q * 0.08) + 's">' + Math.round(p[2]) + "%</text>"); });
    return s + "</svg>";
  }
  function embudo() {
    var E = [["Planta", 116.0, "E02"], ["L2 Puertas", 41.6, "E02"], ["Burbuja en L2", 14.6, "E03"], ["DP-220 LH + RH", 11.0, "E04"]];
    return '<div class="adh-embudo" aria-label="Embudo del Pareto">' + E.map(function (e, i) {
      var on = i < nivel || (i === 3 && nivel >= 3);
      return '<div class="adh-emb' + (on ? " on" : "") + (i === 3 && nivel >= 3 ? " meta" : "") + '" style="--w:' + Math.max(18, 100 * e[1] / 116) + '%;--d:' + (i * 0.1) + 's"><b>' + f1(e[1]) + "</b><span>" + e[0] + "</span></div>";
    }).join("") + "</div>";
  }
  function vPar() {
    var P = PAR[nivel], h = ctx(["E02", "E03", "E04"], "Tres niveles de Pareto, del dinero de toda la planta a la parte. Toquen la barra del foco para bajar de nivel. La línea es el acumulado y la marca roja, el 80%.");
    h += '<nav class="adh-migas" aria-label="Nivel del Pareto">' + [1, 2, 3].map(function (n) { return '<button class="adh-miga" data-nivel="' + n + '"' + (n === nivel ? ' aria-current="step"' : "") + (n > (D.parMax || 1) ? " disabled" : "") + ">" + PAR[n].titulo + "</button>"; }).join('<span aria-hidden="true">›</span>') + "</nav>";
    h += '<div class="adh-dos"><div class="adh-graf"><h3 class="adh-gt">' + P.titulo + ' <small>' + P.sub + " · total " + f1(P.total) + " " + canon(P.ev) + "</small></h3>" + svgPareto(nivel) + '<p class="adh-msg" id="adh-par-msg" aria-live="polite">' +
      (nivel < 3 ? "Toquen la barra roja para bajar al nivel " + (nivel + 1) + "." : "") + "</p></div>" + embudo() + "</div>";
    if (nivel === 3) h += '<div class="adh-hallazgo"><div><b>11.0</b><span>mil USD en 35 días</span></div><div class="adh-flecha" aria-hidden="true">→</div><div><b>≈ 110</b><span>mil USD al año</span></div><p>DP-220 LH + RH es el 75% de la burbuja de L2, pero solo ≈ ' + f1(100 * 11 / 116) + "% del scrap de toda la planta. Cada porcentaje del Pareto es relativo a su nivel. " + canon("E04") + "</p></div>";
    return h;
  }
  function clicBarra(q) {
    var P = PAR[nivel], m = $("#adh-par-msg");
    if (P.foco.indexOf(q) >= 0 && nivel < 3) { nivel++; D.parMax = Math.max(D.parMax || 1, nivel); guardar(); render(); return; }
    if (P.foco.indexOf(q) >= 0) { if (m) m.textContent = "Este es el foco del proyecto: " + P.L[q][0] + ", " + f1(P.L[q][2]) + " mil USD (" + P.L[q][3] + "% de la burbuja)."; return; }
    if (m) m.textContent = P.L[q][0] + ": " + f1(P.L[q][2]) + " mil USD (" + P.L[q][3] + "%). También pierde, pero el Pareto dice empezar por la barra más alta.";
  }

  /* ---------- 2. Ventana de tiempo abierto ---------- */
  function svgLinea(r) {
    var ch = estrecho(), W = ch ? 420 : 760, H = 150, ml = 20, mr = 20, X = function (m) { return ml + (W - ml - mr) * m / 12; }, y0 = 58, alto = 34, v = r.v, fuera = r.fuera > 0;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg adh-quieto" role="img" aria-label="Ventana de ' + f1(v[0]) + " a " + f1(v[1]) + " minutos; el carrito espera " + f1(sim.espera) + ' minutos">';
    for (var m = 0; m <= 12; m++) s += '<line class="adh-rejilla" x1="' + X(m) + '" x2="' + X(m) + '" y1="' + (y0 - 6) + '" y2="' + (y0 + alto + 6) + '"/><text class="adh-eje" x="' + X(m) + '" y="' + (y0 + alto + 22) + '" text-anchor="middle">' + m + "</text>";
    s += '<rect class="adh-ods" x="' + X(5) + '" y="' + (y0 + alto + 30) + '" width="' + (X(8) - X(5)) + '" height="12"/><text class="adh-eje" x="' + (X(8) + 6) + '" y="' + (y0 + alto + 40) + '">' + (ch ? "ODS: 5–8 min" : "ODS-L2-014: reposo 5–8 min (E09)") + "</text>";
    s += '<rect class="adh-barra-t" x="' + X(0) + '" y="' + y0 + '" width="' + (X(12) - X(0)) + '" height="' + alto + '" rx="4"/>';
    s += '<rect class="adh-ventana" x="' + X(v[0]) + '" y="' + y0 + '" width="' + Math.max(2, X(v[1]) - X(v[0])) + '" height="' + alto + '" rx="4"/><text class="adh-vt" x="' + ((X(v[0]) + X(v[1])) / 2) + '" y="' + (y0 + 22) + '" text-anchor="middle">' + f1(v[0]) + "–" + f1(v[1]) + " min</text>";
    var xe = X(Math.min(12, sim.espera));
    s += '<g class="adh-carro' + (fuera ? " fuera" : "") + '"><line x1="' + xe + '" x2="' + xe + '" y1="' + (y0 - 30) + '" y2="' + (y0 + alto + 4) + '"/><rect x="' + (xe - 38) + '" y="' + (y0 - 50) + '" width="76" height="22" rx="11"/><text x="' + xe + '" y="' + (y0 - 35) + '" text-anchor="middle">' + f1(sim.espera) + " min</text></g>";
    s += '<text class="adh-eje" x="' + X(0) + '" y="16">Minutos entre aplicar el adhesivo y laminar</text>';
    return s + "</svg>";
  }
  function svgCurva() {
    var ch = estrecho(), W = ch ? 420 : 760, H = 260, ml = 44, mr = 18, mt = 22, mb = 40, X = function (t) { return ml + (W - ml - mr) * (t - 20) / 12; }, Y = function (m) { return mt + (H - mt - mb) * (1 - m / 10); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg adh-quieto" role="img" aria-label="Ventana de tiempo abierto contra temperatura">', up = [], lo = [], upOff = [];
    for (var m = 0; m <= 10; m += 2) s += '<line class="adh-rejilla" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(m) + '" y2="' + Y(m) + '"/><text class="adh-eje" x="' + (ml - 6) + '" y="' + (Y(m) + 4) + '" text-anchor="end">' + m + "</text>";
    for (var t = 20; t <= 32; t += 2) s += '<text class="adh-eje" x="' + X(t) + '" y="' + (H - mb + 18) + '" text-anchor="middle">' + t + " °C</text>";
    for (var T = 20; T <= 32.001; T += 0.25) { var v = ventanaFicha(T), w = ventana(T, false); up.push(X(T) + "," + Y(v[1])); lo.push(X(T) + "," + Y(v[0])); upOff.push(X(T) + "," + Y(w[1])); }
    s += '<polygon class="adh-banda" points="' + up.concat(lo.slice().reverse()).join(" ") + '"/>';
    if (!sim.ext) s += '<polygon class="adh-banda-off" points="' + upOff.concat(lo.slice().reverse()).join(" ") + '"/>';
    s += '<rect class="adh-ods" x="' + ml + '" y="' + Y(8) + '" width="' + (W - ml - mr) + '" height="' + (Y(5) - Y(8)) + '" opacity=".55"/>';
    FICHA.forEach(function (f) { s += '<line class="adh-ficha" x1="' + X(f[0]) + '" x2="' + X(f[0]) + '" y1="' + Y(f[2]) + '" y2="' + Y(f[1]) + '"/><circle class="adh-fp" cx="' + X(f[0]) + '" cy="' + Y(f[1]) + '" r="4"/><circle class="adh-fp" cx="' + X(f[0]) + '" cy="' + Y(f[2]) + '" r="4"/>'; });
    [1, 2, 3].forEach(function (k) { s += '<text class="adh-turno-t" x="' + X(TURNOS[k].T) + '" y="' + (mt + 2) + '" text-anchor="middle">' + k + ".º</text>"; });
    s += '<line class="adh-tact" x1="' + X(sim.T) + '" x2="' + X(sim.T) + '" y1="' + mt + '" y2="' + (H - mb) + '"/><circle class="adh-esp' + (probBurbuja(sim.T, sim.espera, sim.ext).fuera ? " fuera" : "") + '" cx="' + X(sim.T) + '" cy="' + Y(Math.min(10, sim.espera)) + '" r="7"/>';
    s += '<text class="adh-eje" x="' + ml + '" y="' + (H - 4) + '">' + (ch ? "Puntos = E06 · banda = modelo · gris = ODS" : "Puntos = ficha del adhesivo (E06) · banda entre puntos = modelo del curso · franja gris = ODS 5–8 min") + "</text>";
    s += '<text class="adh-eje" transform="translate(12 ' + (H / 2) + ') rotate(-90)" text-anchor="middle">min</text>';
    return s + "</svg>";
  }
  function svgPieza() {
    return '<svg viewBox="0 0 272 250" class="adh-pieza" role="img" aria-label="Panel DP-220 en laminado"><defs><clipPath id="adh-clip"><path d="M24 20 L164 14 Q178 14 180 28 L190 206 Q190 220 176 220 L32 224 Q20 224 20 210 Z"/></clipPath>' +
      '<linearGradient id="adh-vin" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4A515C"/><stop offset="1" stop-color="#2C3139"/></linearGradient></defs>' +
      '<path class="adh-sustrato" d="M24 20 L164 14 Q178 14 180 28 L190 206 Q190 220 176 220 L32 224 Q20 224 20 210 Z"/>' +
      '<g clip-path="url(#adh-clip)"><rect class="adh-pegamento" x="0" y="0" width="200" height="232"/><rect class="adh-vinil" x="0" y="0" width="200" height="232" fill="url(#adh-vin)"/>' +
      '<path d="M30 102 L172 96" stroke="#22262D" stroke-width="2" stroke-dasharray="6 5" class="adh-costura"/></g>' +
      '<rect class="adh-manija" x="112" y="148" width="56" height="24" rx="10"/><rect x="122" y="155" width="36" height="9" rx="4" fill="#5A626E" class="adh-manija"/>' +
      '<g class="adh-burbuja"><circle class="adh-aro" cx="104" cy="186" r="26"/><ellipse cx="104" cy="186" rx="15" ry="9"/><ellipse cx="99" cy="182" rx="5" ry="2.8" class="adh-brillo"/></g>' +
      '<rect class="adh-rodillo" x="10" y="0" width="190" height="14" rx="7"/>' +
      '<g class="adh-reloj" transform="translate(236 46)"><circle r="24" class="adh-reloj-f"/><text y="40" text-anchor="middle" class="adh-reloj-l">min</text><circle r="17" class="adh-reloj-v" pathLength="12" transform="rotate(-90)"/><circle r="17" class="adh-reloj-a" pathLength="12" transform="rotate(-90)"/><text y="5" text-anchor="middle" class="adh-reloj-t">0</text></g>' +
      '<text class="adh-etapa" x="136" y="244" text-anchor="middle"></text></svg>';
  }
  function gauge(r) {
    var p = r.p, cls = r.fuera ? "mal" : "ok";
    return '<div class="adh-gauge ' + cls + '"><div class="adh-g-num"><b>' + pc(p) + '</b><span>probabilidad de burbuja por pieza</span></div>' +
      '<div class="adh-g-barra"><u style="left:' + Math.min(100, p / 0.2 * 100) + '%"></u><em style="left:' + (P_DENTRO / 0.2 * 100) + '%" title="E13 dentro de ventana">5.0</em><em style="left:' + (P_FUERA / 0.2 * 100) + '%" title="E13 fuera de ventana">18.8</em></div>' +
      '<p class="adh-g-txt">' + (r.fuera ? "<b>Fuera de la ventana</b> por " + f1(r.fuera) + " min. " : "<b>Dentro de la ventana.</b> ") + "Ventana válida: " + f1(r.v[0]) + "–" + f1(r.v[1]) + " min a " + f1(sim.T) + " °C" + (sim.ext ? "" : " con el extractor apagado") + ".</p></div>";
  }
  function vVen() {
    var r = probBurbuja(sim.T, sim.espera, sim.ext);
    var h = ctx(["E06", "E07", "E09", "E13", "E16"], "El adhesivo solo pega bien si el vinil se lamina dentro de su <b>tiempo abierto</b>, y ese tiempo se acorta con el calor. Muevan la temperatura, la espera del carrito y el extractor; luego laminen.");
    h += '<div class="adh-dos adh-sim"><div class="adh-ctrl">';
    h += '<div class="adh-seg" role="group" aria-label="Turno">' + [1, 2, 3].map(function (k) { return '<button class="adh-segb" data-turno="' + k + '" aria-pressed="' + (sim.turno === k) + '"><b>' + k + '.º turno</b><span>' + f1(TURNOS[k].T) + " °C · " + (TURNOS[k].ext ? "extractor ON" : "extractor OFF") + "</span></button>"; }).join("") + "</div>";
    h += '<label class="adh-rango"><span>Temperatura ambiente <b id="adh-vT">' + f1(sim.T) + ' °C</b></span><input type="range" id="adh-T" min="20" max="32" step="0.1" value="' + sim.T + '"></label>';
    h += '<label class="adh-rango"><span>Espera del carrito (aplicar → laminar) <b id="adh-vE">' + f1(sim.espera) + ' min</b></span><input type="range" id="adh-E" min="0" max="12" step="0.5" value="' + sim.espera + '"></label>';
    h += '<label class="adh-switch"><input type="checkbox" id="adh-X"' + (sim.ext ? " checked" : "") + '><span class="adh-sw" aria-hidden="true"></span> Extractor del área de adhesivo encendido ' + modelo("apagado acorta el techo 20%") + "</label>";
    h += '<div id="adh-gauge">' + gauge(r) + "</div></div>";
    h += '<div class="adh-escena"><div id="adh-piezabox">' + svgPieza() + '</div><div class="adh-acc"><button class="btn prim" id="adh-lam">Laminar una pieza</button><button class="btn" id="adh-80">Correr 80 piezas</button></div><div id="adh-lote" aria-live="polite"></div></div></div>';
    h += '<h4>La ventana contra el tiempo real</h4><div id="adh-linea">' + svgLinea(r) + "</div>";
    h += '<h4>Tiempo abierto contra temperatura ' + canon("E06") + " " + modelo("interpolación lineal entre los puntos de la ficha") + '</h4><div id="adh-curva">' + svgCurva() + "</div>";
    h += '<p class="ayuda adh-nota">Probabilidad: dentro de la ventana 5.0% (E13) o 3.5% con extractor (E16); fuera de la ventana sube hasta 18.8% (E13) en los primeros 2 min. La rampa es ' + modelo() + ". Las burbujas aparecen 2–6 h después de laminar (E05).</p>";
    return h;
  }
  function actualizarVen() {
    var r = probBurbuja(sim.T, sim.espera, sim.ext);
    $("#adh-vT").textContent = f1(sim.T) + " °C"; $("#adh-vE").textContent = f1(sim.espera) + " min";
    $("#adh-gauge").innerHTML = gauge(r); $("#adh-linea").innerHTML = svgLinea(r); $("#adh-curva").innerHTML = svgCurva();
    $$("[data-turno]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.turno === sim.turno)); });
    D.sim = { T: sim.T, espera: sim.espera, ext: sim.ext, turno: sim.turno };
  }
  function laminar() {
    limpiar(); var g = $("#adh-piezabox"); if (!g) return;
    g.innerHTML = svgPieza(); var s = g.querySelector("svg"), r = probBurbuja(sim.T, sim.espera, sim.ext), sale = Math.random() < r.p, et = s.querySelector(".adh-etapa"), rt = s.querySelector(".adh-reloj-t");
    var vv = s.querySelector(".adh-reloj-v"), va = s.querySelector(".adh-reloj-a"), lim = Math.min(12, sim.espera);
    vv.style.strokeDasharray = (r.v[1] - r.v[0]) + " 12"; vv.style.strokeDashoffset = String(-r.v[0]);
    va.style.strokeDasharray = "0 12";
    s.classList.add("p1"); et.textContent = "1 · Aplicar adhesivo (estación 30)";
    luego(function () {
      s.classList.add("p2"); et.textContent = "2 · Reposo en el carrito (estación 40)";
      var t0 = performance.now(), dur = REDUCIR.matches ? 0 : 1600;
      (function paso() { var u = dur ? Math.min(1, (performance.now() - t0) / dur) : 1, m = u * lim; va.style.strokeDasharray = m + " 12"; rt.textContent = f1(m); s.classList.toggle("tarde", m > r.v[1] || (u === 1 && m < r.v[0])); if (u < 1) timers.push(setTimeout(paso, 30)); })();
    }, 700);
    luego(function () { s.classList.add("p3"); et.textContent = "3 · Laminar con rodillo (estación 50)"; }, 2500);
    luego(function () { s.classList.add("p4"); et.textContent = "4 · Dos a seis horas después…"; }, 3700);
    luego(function () {
      s.classList.add(sale ? "con-burbuja" : "sin-burbuja"); et.textContent = sale ? "Burbuja junto a la manija" : "Pieza OK";
      D.laminadas = (D.laminadas || 0) + 1; guardar();
    }, 4500);
  }
  function correr80() {
    var r = probBurbuja(sim.T, sim.espera, sim.ext), k = 0, cel = "";
    for (var i = 0; i < 80; i++) { var b = Math.random() < r.p; if (b) k++; cel += '<i class="' + (b ? "b" : "") + '" style="--d:' + (i * 0.012) + 's"></i>'; }
    D.lotes = (D.lotes || []).concat([{ T: sim.T, espera: sim.espera, ext: sim.ext, k: k }]).slice(-6); guardar();
    $("#adh-lote").innerHTML = '<div class="adh-rejilla80">' + cel + '</div><p class="adh-lote-r"><b>' + k + " de 80</b> con burbuja (" + pc(k / 80) + ") · esperado " + pc(r.p) + ". En E13: fuera de ventana 15/80, dentro 4/80. Corran otra vez: el azar mueve el resultado aunque la causa no cambie.</p>";
  }

  /* ---------- 3. Hoja de verificación y estratificación ---------- */
  var COL_T = { 1: "adh-t1", 2: "adh-t2", 3: "adh-t3" };
  function svgEstr() {
    var ch = estrecho(), W = ch ? 420 : 760, H = 320, ml = 40, mr = ch || estr === "disp" || estr === "tot" ? 16 : 92, mt = 26, mb = 44, s, i;
    var tot = NOM_DIA.map(function (d, j) { return DIAS[1].b[j] + DIAS[2].b[j] + DIAS[3].b[j]; });
    if (estr === "disp") {
      var X = function (t) { return ml + (W - ml - mr) * (t - 20) / 12; }, Yd = function (v) { return mt + (H - mt - mb) * (1 - v / 16); };
      s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg" role="img" aria-label="Temperatura contra burbujas por turno y día">';
      for (i = 0; i <= 16; i += 4) s += '<line class="adh-rejilla" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Yd(i) + '" y2="' + Yd(i) + '"/><text class="adh-eje" x="' + (ml - 6) + '" y="' + (Yd(i) + 4) + '" text-anchor="end">' + i + "</text>";
      for (i = 20; i <= 32; i += 2) s += '<text class="adh-eje" x="' + X(i) + '" y="' + (H - mb + 18) + '" text-anchor="middle">' + i + " °C</text>";
      [1, 2, 3].forEach(function (k) { DIAS[k].t.forEach(function (t, j) { s += '<circle class="adh-pd ' + COL_T[k] + '" cx="' + X(t) + '" cy="' + Yd(DIAS[k].b[j]) + '" r="7" style="--d:' + (0.2 + (k - 1) * 0.25 + j * 0.03) + 's"><title>' + k + ".º turno · " + NOM_DIA[j] + ": " + f1(t) + " °C, " + DIAS[k].b[j] + " burbujas</title></circle>"; }); });
      s += '<text class="adh-eje" x="' + (W / 2) + '" y="' + (H - 6) + '" text-anchor="middle">Temperatura del turno (°C) · cada punto es un turno-día</text>';
      s += '<text class="adh-nota-svg" x="' + X(ch ? 25.6 : 26.4) + '" y="' + Yd(15.2) + '" text-anchor="end">2.º turno: calor, extractor apagado' + (ch ? "" : " y operador nuevo") + ' →</text>';
      return s + leyendaT(W, mt) + "</svg>";
    }
    var cats = estr === "tot" ? ["1.º turno", "2.º turno", "3.º turno"] : NOM_DIA, n = cats.length, bw = (W - ml - mr) / n, max = estr === "tot" ? 140 : 28;
    var Y = function (v) { return mt + (H - mt - mb) * (1 - v / max); };
    s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg" role="img" aria-label="Burbujas ' + (estr === "tot" ? "por turno" : "por día") + '">';
    for (i = 0; i <= 4; i++) { var v = max * i / 4; s += '<line class="adh-rejilla" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="adh-eje" x="' + (ml - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + Math.round(v) + "</text>"; }
    cats.forEach(function (c, j) {
      var x = ml + j * bw + bw * 0.16, w = bw * 0.68, base = 0, d = "--d:" + (j * 0.05) + "s";
      if (estr === "tot") { var k = j + 1, val = TURNOS[k].n; s += '<g class="adh-bar ' + COL_T[k] + '" style="' + d + '"><rect x="' + x + '" y="' + Y(val) + '" width="' + w + '" height="' + (Y(0) - Y(val)) + '" rx="2"/><text class="adh-val" x="' + (x + w / 2) + '" y="' + (Y(val) - 6) + '" text-anchor="middle">' + val + " · " + Math.round(100 * val / 215) + "%</text></g>"; }
      else if (estr === "turno") { s += '<g class="adh-bar adh-pila" style="' + d + '">'; [1, 2, 3].forEach(function (k) { var b = DIAS[k].b[j]; s += '<rect class="' + COL_T[k] + '" x="' + x + '" y="' + Y(base + b) + '" width="' + w + '" height="' + (Y(base) - Y(base + b)) + '"/>'; base += b; }); s += '<text class="adh-val" x="' + (x + w / 2) + '" y="' + (Y(base) - 6) + '" text-anchor="middle">' + base + "</text></g>"; }
      else s += '<g class="adh-bar adh-neutra" style="' + d + '"><rect x="' + x + '" y="' + Y(tot[j]) + '" width="' + w + '" height="' + (Y(0) - Y(tot[j])) + '" rx="2"/><text class="adh-val" x="' + (x + w / 2) + '" y="' + (Y(tot[j]) - 6) + '" text-anchor="middle">' + tot[j] + "</text></g>";
      s += '<text class="adh-cat" x="' + (x + w / 2) + '" y="' + (H - mb + 18) + '" text-anchor="middle">' + c + "</text>";
    });
    if (estr !== "tot") {
      var xl = ch ? ml + 4 : W - mr + 6, an = ch ? "start" : "start";
      s += '<line class="adh-media" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(21.5) + '" y2="' + Y(21.5) + '"/><text class="adh-media-t" x="' + xl + '" y="' + (Y(21.5) + (ch ? -6 : 4)) + '" text-anchor="' + an + '">prom. 21.5' + (ch ? " / día" : "") + "</text>";
      s += '<line class="adh-meta" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(10.75) + '" y2="' + Y(10.75) + '"/><text class="adh-meta-t" x="' + xl + '" y="' + (Y(10.75) + (ch ? -6 : 4)) + '" text-anchor="' + an + '">meta 10.75</text>';
    }
    return s + (estr === "turno" ? leyendaT(W, 4) : "") + "</svg>";
  }
  function leyendaT(W, y) { return [1, 2, 3].map(function (k, i) { var x = 46 + i * 150; return '<rect class="' + COL_T[k] + '" x="' + x + '" y="' + (y + 2) + '" width="12" height="12" rx="2"/><text class="adh-eje" x="' + (x + 17) + '" y="' + (y + 12) + '">' + k + ".º · " + f1(TURNOS[k].T) + " °C</text>"; }).join(""); }
  function tablaHoja() {
    var h = '<div class="tabla-scroll"><table class="t adh-hoja"><thead><tr><th>Turno</th>' + NOM_DIA.map(function (d) { return "<th>" + d + "</th>"; }).join("") + "<th>Total</th><th>°C prom.</th></tr></thead><tbody>";
    [1, 2, 3].forEach(function (k) { h += '<tr class="' + COL_T[k] + '"><th>' + k + ".º</th>" + DIAS[k].b.map(function (b) { return "<td>" + "|".repeat(Math.min(b, 5)) + (b > 5 ? "<i>" + "|".repeat(b - 5) + "</i>" : "") + "<small>" + b + "</small></td>"; }).join("") + "<td><b>" + TURNOS[k].n + "</b></td><td>" + f1(TURNOS[k].T) + "</td></tr>"; });
    return h + "</tbody></table></div>";
  }
  var QC1 = { id: "c1", t: "Los turno-día más calientes tienen más burbujas. ¿Qué conclusión es correcta?",
    o: ["La temperatura causa la burbuja: enfriamos la nave y se acaba.", "Hay correlación. El calor acorta la ventana del adhesivo, pero el 2.º turno también tiene el extractor apagado y a Beto: hay que probar la causa con un A/B.", "Beto trabaja en el 2.º turno: él es la causa.", "No hay relación: son solo 10 días."],
    c: 1, e: "Estratificar y correlacionar dicen DÓNDE mirar. En el 2.º turno cambian varias cosas a la vez (temperatura, extractor, operador). La causa se demuestra con un A/B que cambie solo una X (E13)." };
  function vEst() {
    var h = ctx(["E07", "E08"], "Hoja de verificación de 10 días: <b>1.º 42 · 2.º 118 · 3.º 55</b> burbujas, 21.5 por día, meta 10.75. Cambien la forma de cortar los datos: el mismo total cuenta historias distintas.");
    h += '<div class="adh-seg adh-seg-chico" role="group" aria-label="Estratificar">' + [["dia", "Sin estratificar"], ["turno", "Por turno y día"], ["tot", "Total por turno"], ["disp", "Temperatura vs burbujas"]].map(function (m) { return '<button class="adh-segb" data-estr="' + m[0] + '" aria-pressed="' + (estr === m[0]) + '"><b>' + m[1] + "</b></button>"; }).join("") + "</div>";
    h += svgEstr();
    h += '<p class="ayuda adh-nota">Totales por turno, promedio y meta: ' + canon("E08") + " Temperatura promedio por turno: " + canon("E07") + " El reparto por día y la temperatura de cada día son " + modelo("suman exactamente E08 y promedian E07") + "</p>";
    h += '<h4>Hoja de verificación</h4>' + tablaHoja();
    h += pregunta(QC1);
    return h;
  }

  /* ---------- 4. A/B ---------- */
  function waffle(x, n, cls) {
    var col = 10, filas = Math.ceil(n / col), c = 14, g = 3, W = col * (c + g), H = filas * (c + g), s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-waffle ' + cls + '" role="img" aria-label="' + x + " de " + n + ' con burbuja">', marca = {};
    for (var i = 0; i < x; i++) marca[Math.floor((i + 0.5) * n / x)] = 1;
    for (var j = 0; j < n; j++) s += '<rect x="' + (j % col) * (c + g) + '" y="' + Math.floor(j / col) * (c + g) + '" width="' + c + '" height="' + c + '" rx="3" class="' + (marca[j] ? "b" : "") + '" style="--d:' + (j * 0.008) + 's"/>';
    return s + "</svg>";
  }
  function tarjetaAB(k) {
    var A = AB[k], r = dif(k), sel = (D.ab || {})[k];
    var h = '<article class="adh-ab"><header><span class="adh-ev">' + k + "</span><b>A/B · " + A.nom + "</b></header>";
    h += '<div class="adh-ab-w">' + [0, 1].map(function (i) { return '<figure><figcaption>' + A.g[i] + "</figcaption>" + waffle(A.x[i], A.n[i], i ? "g2" : "g1") + "<b>" + A.x[i] + "/" + A.n[i] + " = " + pc(A.x[i] / A.n[i]) + "</b></figure>"; }).join("") + "</div>";
    h += '<div class="tabla-scroll"><table class="t adh-2x2"><thead><tr><th></th><th>Con burbuja</th><th>Sin burbuja</th><th>Total</th></tr></thead><tbody>' + [0, 1].map(function (i) { return "<tr><th>" + A.g[i] + "</th><td>" + A.x[i] + "</td><td>" + (A.n[i] - A.x[i]) + "</td><td>" + A.n[i] + "</td></tr>"; }).join("") + "</tbody></table></div>";
    h += '<p class="adh-ab-num">Diferencia <b>' + (r.d >= 0 ? "+" : "−") + f1(Math.abs(100 * r.d)) + " pts</b> · IC 95% aprox. <b>[" + f1(100 * r.lo) + ", " + f1(100 * r.hi) + "]</b> · Fisher <b>p = " + A.p + "</b></p>";
    h += '<fieldset class="adh-sr"><legend>¿Qué es esta diferencia?</legend>' + [["senal", "Señal: el factor sí mueve la burbuja"], ["ruido", "Ruido: no hay evidencia de efecto"]].map(function (o) {
      var est = D.abOk || D.abRev ? (o[0] === A.clave ? " bien" : (sel === o[0] ? " mal" : "")) : "";
      return '<label class="opcion corta' + est + '"><input type="radio" name="ab-' + k + '" value="' + o[0] + '"' + (sel === o[0] ? " checked" : "") + (D.abOk ? " disabled" : "") + "> " + o[1] + "</label>"; }).join("") + "</fieldset>";
    return h + "</article>";
  }
  function svgIC() {
    var ch = estrecho(), W = ch ? 420 : 760, H = 170, ml = ch ? 92 : 150, mr = 20, lo = -15, hi = 30, X = function (v) { return ml + (W - ml - mr) * (v - lo) / (hi - lo); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg" role="img" aria-label="Intervalos de confianza de la diferencia">';
    for (var v = lo; v <= hi; v += 5) s += '<line class="adh-rejilla" x1="' + X(v) + '" x2="' + X(v) + '" y1="18" y2="' + (H - 34) + '"/><text class="adh-eje" x="' + X(v) + '" y="' + (H - 18) + '" text-anchor="middle">' + (v > 0 ? "+" : "") + v + "</text>";
    s += '<line class="adh-cero" x1="' + X(0) + '" x2="' + X(0) + '" y1="10" y2="' + (H - 34) + '"/><text class="adh-cero-t" x="' + (X(0) + 5) + '" y="16">0 = sin diferencia</text>';
    ["E13", "E14"].forEach(function (k, i) {
      var r = dif(k), y = 52 + i * 52, ok = r.lo > 0;
      s += '<text class="adh-cat" x="' + (ml - 10) + '" y="' + (y + 5) + '" text-anchor="end">' + k + " · " + (ch ? "" : AB[k].nom) + '</text><g class="adh-ic ' + (ok ? "senal" : "ruido") + '" style="--d:' + (i * 0.2) + 's"><line x1="' + X(100 * r.lo) + '" x2="' + X(100 * r.hi) + '" y1="' + y + '" y2="' + y + '"/><line x1="' + X(100 * r.lo) + '" x2="' + X(100 * r.lo) + '" y1="' + (y - 9) + '" y2="' + (y + 9) + '"/><line x1="' + X(100 * r.hi) + '" x2="' + X(100 * r.hi) + '" y1="' + (y - 9) + '" y2="' + (y + 9) + '"/><circle cx="' + X(100 * r.d) + '" cy="' + y + '" r="7"/></g>';
    });
    s += '<text class="adh-eje" x="' + ml + '" y="' + (H - 2) + '">' + (ch ? "Diferencia (puntos), IC 95% aprox." : "Diferencia de proporciones (puntos porcentuales), IC 95% aproximado (Wald)") + "</text>";
    return s + "</svg>";
  }
  var QAB = { id: "ab3", t: "El A/B del lote da p = 1.00. ¿Qué afirma correctamente el equipo?", o: ["El lote quedó demostrado inocente.", "No hay evidencia de que el lote cambie la burbuja; no justifica cambiar de proveedor.", "El lote nuevo es mejor porque 8 es menor que 9."], c: 1 };
  function vAB() {
    var h = ctx(["E13", "E14"], "Dos pruebas A/B con el sistema de medición ya confiable (E12, κ = 0.842). Una de las diferencias es señal y la otra es ruido. Lean la tabla 2×2, comparen proporciones y vean si el intervalo de la diferencia toca el cero.");
    h += '<div class="adh-dos adh-ab-par">' + tarjetaAB("E13") + tarjetaAB("E14") + "</div>";
    h += "<h4>Intervalo de la diferencia</h4>" + svgIC();
    var r3 = (D.ab || {}).q3;
    h += '<fieldset class="adh-sr adh-q3"><legend>' + QAB.t + "</legend>" + QAB.o.map(function (o, i) { var est = D.abOk || D.abRev ? (i === QAB.c ? " bien" : (r3 === i ? " mal" : "")) : ""; return '<label class="opcion corta' + est + '"><input type="radio" name="ab-q3" value="' + i + '"' + (r3 === i ? " checked" : "") + (D.abOk ? " disabled" : "") + "> " + esc(o) + "</label>"; }).join("") + "</fieldset>";
    if (D.abOk) h += '<div class="adh-veredicto ok"><b>Conclusión del equipo</b><p>El <b>tiempo abierto</b> es señal: 18.8% contra 5.0%, el intervalo [+4.0, +23.5] no toca el cero y Fisher da p = 0.0128. El <b>lote de vinil</b> es ruido: 15.0% contra 13.3%, el intervalo cruza el cero y p = 1.00. El cambio de lote del día 3 fue una coincidencia temporal; p = 1.0 es «sin evidencia», no «inocente demostrado».</p></div>';
    else h += '<div class="adh-acc"><button class="btn prim" id="adh-ab-ok">Revisar la conclusión</button><span class="adh-msg" id="adh-ab-msg" aria-live="polite">' + (D.abRev ? "Revisen las marcadas en rojo y vuelvan a intentar." : "") + "</span></div>";
    return h;
  }
  function revisarAB() {
    var a = D.ab || {};
    if (!a.E13 || !a.E14 || a.q3 === undefined) { $("#adh-ab-msg").textContent = "Respondan las tres partes antes de revisar."; return; }
    var ok = a.E13 === "senal" && a.E14 === "ruido" && a.q3 === QAB.c;
    D.aciertos = D.aciertos || {}; D.aciertos.ab = ok; D.resp = D.resp || {}; D.resp.ab = ok ? 1 : 0;
    if (ok) {
      D.abOk = true;
      if (app && app.registrarEv) { var exp = (app.estado().expediente || []), faltan = ["E13", "E14"].filter(function (e) { return exp.indexOf(e) < 0; }); if (faltan.length) app.registrarEv(faltan); }
    } else { D.abRev = true; D.abIntentos = (D.abIntentos || 0) + 1; }
    guardar(); render();
  }

  /* ---------- 5. Piloto y control ---------- */
  function svgPilotos() {
    var ch = estrecho(), W = ch ? 420 : 760, H = 170, ml = ch ? 120 : 280, mr = 60, X = function (v) { return ml + (W - ml - mr) * v / 12; };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg" role="img" aria-label="Pilotos contra el criterio de 6%">';
    for (var v = 0; v <= 12; v += 2) s += '<line class="adh-rejilla" x1="' + X(v) + '" x2="' + X(v) + '" y1="16" y2="' + (H - 30) + '"/><text class="adh-eje" x="' + X(v) + '" y="' + (H - 14) + '" text-anchor="middle">' + v + "%</text>";
    PILOTOS.forEach(function (p, i) {
      var pct = 100 * p[2] / p[3], y = 28 + i * 58, ok = pct < CRITERIO;
      s += '<text class="adh-cat" x="' + (ml - 10) + '" y="' + (y + 22) + '" text-anchor="end">' + p[0] + (ch ? "" : " · " + esc(p[1])) + '</text><g class="adh-hbar ' + (ok ? "ok" : "mal") + '" style="--d:' + (i * 0.2) + 's"><rect x="' + ml + '" y="' + y + '" width="' + (X(pct) - ml) + '" height="34" rx="3"/></g><text class="adh-val" x="' + (Math.max(X(pct), X(CRITERIO)) + 8) + '" y="' + (y + 23) + '">' + p[2] + "/" + p[3] + " = " + f1(pct) + "% " + (ok ? "✓" : "✗") + "</text>";
    });
    s += '<line class="adh-80" x1="' + X(CRITERIO) + '" x2="' + X(CRITERIO) + '" y1="10" y2="' + (H - 30) + '"/><text class="adh-80t" x="' + (X(CRITERIO) + 5) + '" y="14">criterio &lt; 6% (acordado antes)</text>';
    return s + "</svg>";
  }
  function svgCorrida() {
    var ch = estrecho(), W = ch ? 420 : 760, H = 330, ml = 44, mr = ch ? 16 : 110, mt = 24, mb = 44, todos = ANTES.concat(DESPUES), n = todos.length, vis = ANTES.length + semanas;
    var X = function (i) { return ml + (W - ml - mr) * (i + 0.5) / n; }, Y = function (v) { return mt + (H - mt - mb) * (1 - v / 2.6); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="adh-svg" role="img" aria-label="Gráfica de corrida del scrap de burbuja por semana">', i;
    for (i = 0; i <= 2.6; i += 0.5) s += '<line class="adh-rejilla" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(i) + '" y2="' + Y(i) + '"/><text class="adh-eje" x="' + (ml - 6) + '" y="' + (Y(i) + 4) + '" text-anchor="end">' + f1(i) + "</text>";
    var xm = (X(ANTES.length - 1) + X(ANTES.length)) / 2;
    s += '<rect class="adh-zona-d" x="' + xm + '" y="' + mt + '" width="' + (W - mr - xm) + '" height="' + (H - mt - mb) + '"/><line class="adh-corte" x1="' + xm + '" x2="' + xm + '" y1="' + mt + '" y2="' + (H - mb) + '"/><text class="adh-eje" x="' + (xm + 6) + '" y="' + (mt + 12) + '">mejora implementada</text>';
    s += '<line class="adh-base" x1="' + ml + '" x2="' + xm + '" y1="' + Y(BASE) + '" y2="' + Y(BASE) + '"/><text class="adh-base-t" x="' + (ml + 4) + '" y="' + (Y(BASE) - 18) + '">base 2.20</text>';
    s += '<line class="adh-meta" x1="' + xm + '" x2="' + (W - mr) + '" y1="' + Y(META) + '" y2="' + Y(META) + '"/><text class="adh-meta-t" x="' + (W - mr + 4) + '" y="' + (Y(META) + 4) + '">' + (ch ? "" : "meta 1.10") + "</text>";
    if (semanas >= DESPUES.length) s += '<line class="adh-media" x1="' + xm + '" x2="' + (W - mr) + '" y1="' + Y(1.0625) + '" y2="' + Y(1.0625) + '"/><text class="adh-media-t" x="' + (W - mr + 4) + '" y="' + (Y(1.0625) + 16) + '">' + (ch ? "" : "prom. 1.06") + "</text>";
    var pts = []; for (i = 0; i < vis; i++) pts.push(X(i) + "," + Y(todos[i]));
    s += '<polyline class="adh-acum" pathLength="1" points="' + pts.join(" ") + '"/>';
    for (i = 0; i < n; i++) {
      var v = todos[i], desp = i >= ANTES.length, alto = desp && v > META, cat = desp ? "S" + (i - ANTES.length + 1) : "A" + (i + 1);
      s += '<text class="adh-cat" x="' + X(i) + '" y="' + (H - mb + 18) + '" text-anchor="middle">' + cat + "</text>";
      if (i < vis) s += (alto ? '<circle class="adh-alerta" cx="' + X(i) + '" cy="' + Y(v) + '" r="13"/>' : "") + '<circle class="adh-punto' + (alto ? " alto" : "") + '" cx="' + X(i) + '" cy="' + Y(v) + '" r="5" style="--d:' + (0.15 + i * 0.05) + 's"/><text class="adh-val chico" x="' + X(i) + '" y="' + (Y(v) - 10) + '" text-anchor="middle">' + f1(v) + "</text>";
    }
    s += '<text class="adh-eje" x="' + ml + '" y="' + (H - 6) + '">Scrap de burbuja L2 · miles USD por semana (E17)</text>';
    return s + "</svg>";
  }
  function vPil() {
    var h = ctx(["E15", "E16", "E17"], "Criterio acordado ANTES del piloto: menos de 6% de burbuja en 200 piezas. Después, 8 semanas de control contra la meta de 1.10 mil USD por semana (−50% de la base 2.20).");
    h += "<h4>Pilotos contra el criterio</h4>" + svgPilotos();
    h += '<p class="ayuda adh-nota">El piloto 1 fijó 6 min en todos los turnos: a 28.9 °C el techo es ≈ 4 min, así que el 2.º turno siguió fuera de la ventana. No se ajusta sobre la marcha ni se baja la meta: se regresa a Analyze. ' + canon("E15") + " " + canon("E16") + "</p>";
    h += '<h4>Semanas de control · ¿cerramos con una buena semana?</h4><div class="adh-dos adh-ctl"><div>' + svgCorrida() + "</div>";
    var c = D.cierre, prom = semanas ? suma(DESPUES.slice(0, semanas)) / semanas : null;
    h += '<aside class="adh-tablero"><div class="adh-kpi"><b>' + (semanas ? "S" + semanas : "—") + '</b><span>semanas vistas de 8</span></div><div class="adh-kpi' + (semanas && DESPUES[semanas - 1] > META ? " mal" : "") + '"><b>' + (semanas ? f1(DESPUES[semanas - 1]) : "—") + '</b><span>última semana (meta 1.10)</span></div><div class="adh-kpi"><b>' + (prom === null ? "—" : f2(prom)) + "</b><span>promedio después</span></div>";
    h += '<div class="adh-acc"><button class="btn" id="adh-sig"' + (semanas >= DESPUES.length || (c && c.ok) ? " disabled" : "") + ">Ver la siguiente semana</button><button class=\"btn prim\" id=\"adh-cerrar\"" + (!semanas || (c && c.ok) ? " disabled" : "") + ">Cerrar el proyecto aquí</button></div>";
    if (semanas && DESPUES[semanas - 1] > META && !(c && c.ok)) h += '<p class="adh-reaccion">Semana sobre la meta: se activa el <b>plan de reacción</b> (revisar ventana, temporizador y extractor de ese turno).</p>';
    if (c) h += '<div class="adh-veredicto ' + (c.ok ? "ok" : "mal") + '"><b>' + (c.ok ? "Cierre con evidencia" : c.sem < 5 ? "C7 · Cerraron con una buena semana" : "Cierre prematuro") + "</b><p>" + (c.ok ? "8 semanas de control, promedio 1.06 (−52%). S5 y S6 pasaron la meta y el plan de reacción las atendió. Ahora sí: B/C ≈ 10:1 y el cliente cierra el 8D." : "Cerraron en la semana " + c.sem + ". " + (c.sem < 5 ? "La semana 5 subió a 1.5 y nadie la vio: no había plan de reacción." : "Faltaban " + (DESPUES.length - c.sem) + " semanas de control. S5 y S6 ya mostraron que, sin plan de reacción, el defecto regresa.") + " Sigan viendo semanas.") + "</p></div>";
    return h + "</aside></div>";
  }

  /* ---------- 6. Preguntas ---------- */
  var QS = [
    { id: "a1", t: "En el Pareto en cascada, ¿qué parte del scrap TOTAL de la planta es la burbuja del DP-220 (LH + RH)?", o: ["35%", "75%", "Cerca de 9.5%", "36%"], c: 2, e: "11.0 de 116.0 mil USD ≈ 9.5%. Cada porcentaje es relativo a su nivel: 36% es L2 en la planta, 35% la burbuja en L2 y 75% el DP-220 dentro de la burbuja. Aun así son ≈ 110 mil USD al año (E04)." },
    { id: "a2", t: "A 28.9 °C (2.º turno) el carrito espera 8 min. Según la ficha del adhesivo (E06), ¿cómo está?", o: ["Dentro: la ODS dice 5 a 8 min.", "Fuera: a 29 °C la ventana es de 2 a 4 min.", "Dentro: mientras más reposo, mejor pega.", "No se puede saber sin un DOE."], c: 1, e: "La ODS (E09) se copió del adhesivo anterior. A 29 °C la ventana es 2–4 min: 8 min está muy fuera. Ésa es la causa directa." },
    { id: "a3", t: "La hoja de verificación da 1.º 42 · 2.º 118 · 3.º 55. ¿Qué es lo correcto?", o: ["El 2.º turno trabaja mal.", "El 2.º turno concentra ≈ 55% de las burbujas: hay que buscar qué es distinto en ese turno antes de culpar a alguien.", "Poner inspección al 100% en el 2.º turno resuelve el problema.", "La diferencia entre turnos es ruido."], c: 1, e: "118 de 215 ≈ 55%. Estratificar dice dónde mirar, no a quién culpar. En el 2.º turno hay 28.9 °C y el extractor no opera (E07)." },
    { id: "a4", t: "El A/B de lote de vinil da 9/60 contra 8/60, p = 1.00. ¿Qué significa?", o: ["El lote es inocente, quedó demostrado.", "No hay evidencia de que el lote cambie la burbuja: no justifica cambiar de proveedor.", "El lote nuevo es mejor.", "Hay que repetirlo hasta que salga significativo."], c: 1, e: "p = 1.0 es «sin evidencia», no «inocente demostrado». Cambiar de proveedor costaría 22% más sin tocar la causa (C5)." },
    { id: "a5", t: "En E13 la diferencia es +13.8 puntos con intervalo ≈ [+4.0, +23.5]. ¿Por qué se considera señal?", o: ["Porque el intervalo no incluye el cero.", "Porque 13.8 es un número grande.", "Porque se probaron 160 piezas.", "Porque fuera de ventana hubo más de 10 burbujas."], c: 0, e: "Si el intervalo de la diferencia no toca el cero, la diferencia es poco probable por azar; Fisher lo confirma con p = 0.0128. En E14 el intervalo cruza el cero." },
    { id: "a6", t: "El piloto 1 (temporizador fijo a 6 min) dio 9.0% contra el criterio < 6%. ¿Qué hacen?", o: ["Bajar la meta a 10% para que pase.", "Ajustar sobre la marcha y seguir.", "Regresar a Analyze: falta otra X (temperatura y extractor).", "Escalar igual, porque ya bajó."], c: 2, e: "El criterio se acordó antes. 6 min sirve a 23 °C, no a 28.9 °C. Con ventana por temperatura y extractor reparado (piloto 2) se llegó a 3.5%." },
    { id: "a7", t: "En control, la semana 5 sale en 1.5 mil USD (meta 1.10). ¿Qué toca?", o: ["Nada: el promedio sigue debajo de la meta.", "Activar el plan de reacción y buscar la causa especial.", "Cerrar: ya hubo 4 semanas buenas.", "Borrar el punto por atípico."], c: 1, e: "Una semana sobre la meta dispara el plan de reacción. Por eso no se cierra con una buena semana: se sostienen 8 semanas de control (E17, C7)." }
  ];
  function pregunta(q) {
    var r = (D.resp || {})[q.id];
    return '<div class="doe-q adh-q"><p><b>' + esc(q.t) + "</b></p>" + q.o.map(function (o, i) { return '<label class="opcion corta ' + (r !== undefined ? (i === q.c ? "bien" : (i === r ? "mal" : "")) : "") + '"><input type="radio" data-q="' + q.id + '" name="adh-' + q.id + '" value="' + i + '"' + (r === i ? " checked" : "") + (r !== undefined ? " disabled" : "") + "> " + esc(o) + "</label>"; }).join("") +
      (r !== undefined ? '<p class="doe-exp ' + (r === q.c ? "ok" : "mal") + '">' + (r === q.c ? "✓ " : "✗ ") + esc(q.e) + "</p>" : "") + "</div>";
  }
  function vPre() {
    var ok = 0, resp = 0; QS.forEach(function (q) { var r = (D.resp || {})[q.id]; if (r !== undefined) resp++; if (r === q.c) ok++; });
    var h = '<div class="adh-marcador"><div><b>' + ok + "</b><span>de " + QS.length + " correctas</span></div><div class=\"adh-prog\"><i style=\"width:" + (100 * resp / QS.length) + '%"></i></div><span>' + resp + " respondidas</span></div>";
    return h + QS.map(pregunta).join("");
  }

  /* ---------- Marco y navegación ---------- */
  function guardar() { if (app) { app.estado().adh = D; app.guardar(); } }
  var TABS = [["par", "1 · Pareto en cascada"], ["ven", "2 · Ventana de tiempo abierto"], ["est", "3 · Estratificación"], ["ab", "4 · A/B"], ["pil", "5 · Piloto y control"], ["pre", "6 · Preguntas"]];
  function render() {
    limpiar();
    D.visto = D.visto || {}; if (!D.visto[tab]) { D.visto[tab] = true; guardar(); }
    $(".doe-tabs").innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '"' + (D.visto[t[0]] ? ' class="adh-visto"' : "") + ">" + t[1] + "</button>"; }).join("");
    $$("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); var c = $(".doe-cuerpo"); c.scrollTop = 0; }; });
    var c = $(".doe-cuerpo");
    c.innerHTML = tab === "par" ? vPar() : tab === "ven" ? vVen() : tab === "est" ? vEst() : tab === "ab" ? vAB() : tab === "pil" ? vPil() : vPre();
    c.classList.remove("adh-entra"); void c.offsetWidth; c.classList.add("adh-entra");
    enlazar(c);
  }
  function enlazar(c) {
    c.querySelectorAll("[data-bar]").forEach(function (b) { var f = function () { clicBarra(+b.dataset.bar); }; b.addEventListener("click", f); b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } }); });
    c.querySelectorAll("[data-nivel]").forEach(function (b) { b.onclick = function () { nivel = +b.dataset.nivel; render(); }; });
    c.querySelectorAll("[data-turno]").forEach(function (b) { b.onclick = function () { var k = +b.dataset.turno; sim.turno = k; sim.T = TURNOS[k].T; sim.ext = TURNOS[k].ext; $("#adh-T").value = sim.T; $("#adh-X").checked = sim.ext; actualizarVen(); guardar(); }; });
    var T = c.querySelector("#adh-T"); if (T) { T.oninput = function () { sim.T = +T.value; sim.turno = null; actualizarVen(true); }; T.onchange = function () { actualizarVen(); guardar(); }; }
    var E = c.querySelector("#adh-E"); if (E) { E.oninput = function () { sim.espera = +E.value; actualizarVen(true); }; E.onchange = function () { actualizarVen(); guardar(); }; }
    var X = c.querySelector("#adh-X"); if (X) X.onchange = function () { sim.ext = X.checked; sim.turno = null; actualizarVen(); guardar(); };
    var L = c.querySelector("#adh-lam"); if (L) L.onclick = laminar;
    var L8 = c.querySelector("#adh-80"); if (L8) L8.onclick = correr80;
    c.querySelectorAll("[data-estr]").forEach(function (b) { b.onclick = function () { estr = b.dataset.estr; D.estr = D.estr || {}; D.estr[estr] = true; guardar(); render(); }; });
    c.querySelectorAll('input[name^="ab-"]').forEach(function (i) { i.onchange = function () { D.ab = D.ab || {}; var k = i.name.slice(3); D.ab[k === "q3" ? "q3" : k] = k === "q3" ? +i.value : i.value; D.abRev = false; guardar(); }; });
    var R = c.querySelector("#adh-ab-ok"); if (R) R.onclick = revisarAB;
    var S = c.querySelector("#adh-sig"); if (S) S.onclick = function () { semanas = Math.min(DESPUES.length, semanas + 1); if (D.cierre && !D.cierre.ok) D.cierre = null; D.semanas = semanas; guardar(); render(); };
    var K = c.querySelector("#adh-cerrar"); if (K) K.onclick = function () { var ok = semanas >= DESPUES.length; D.cierre = { sem: semanas, ok: ok }; D.aciertos = D.aciertos || {}; D.resp = D.resp || {}; if (D.resp.cierre === undefined) { D.resp.cierre = semanas; D.aciertos.cierre = ok; } else if (ok) D.aciertos.cierreFinal = true; guardar(); render(); };
    c.querySelectorAll("input[data-q]").forEach(function (i) { i.onchange = function () { var q = QS.concat([QC1]).filter(function (z) { return z.id === i.dataset.q; })[0]; D.resp = D.resp || {}; D.aciertos = D.aciertos || {}; D.resp[q.id] = +i.value; D.aciertos[q.id] = +i.value === q.c; guardar(); render(); }; });
  }
  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "adh"; el.className = "doe adh-capa"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Laboratorio del adhesivo");
    el.innerHTML = '<header class="doe-barra"><img src="img/taller_blanco.svg" alt="" class="barra-logo"><b>Laboratorio del adhesivo</b><span class="doe-modo">Yellow Belt · DP-220</span><div class="v-acc"><button class="btn chico" data-a="x">Cerrar</button></div></header><nav class="doe-tabs" aria-label="Pasos"></nav><div class="doe-cuerpo"></div>';
    document.body.appendChild(el);
    $('[data-a="x"]').onclick = cerrar;
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("abierto")) cerrar(); });
    var t = null; window.addEventListener("resize", function () { if (!el.classList.contains("abierto")) return; clearTimeout(t); t = setTimeout(function () { if (tab !== "ven") render(); }, 250); });
  }
  function abrir(t) {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-doe");
    D = (app && app.estado().adh) || {};
    if (D.sim) sim = { T: D.sim.T, espera: D.sim.espera, ext: D.sim.ext, turno: D.sim.turno };
    nivel = Math.min(D.parMax || 1, 3); semanas = D.semanas || 0;
    tab = typeof t === "string" && TABS.some(function (x) { return x[0] === t; }) ? t : (D.ultima || "par");
    render(); var b = el.querySelector('.doe-tabs [aria-pressed="true"]'); if (b) b.focus();
  }
  function cerrar() { limpiar(); if (el) { D.ultima = tab; guardar(); el.classList.remove("abierto"); document.body.classList.remove("con-doe"); } if (app && app.alCerrarAdhesivo) app.alCerrarAdhesivo(); }

  window.DM_ADH = { abrir: abrir, cerrar: cerrar, conectar: function (a) { app = a; },
    _t: { fisher: fisher, dif: dif, ventana: ventana, ventanaFicha: ventanaFicha, prob: probBurbuja, DIAS: DIAS, PAR: PAR, QS: QS,
      QC1: QC1, FICHA: FICHA, TURNOS: TURNOS, AB: AB, ANTES: ANTES, DESPUES: DESPUES, BASE: BASE, META: META, NOM_DIA: NOM_DIA } };
})();
