/* Advanced Kaizen · Black Belt: caso «Gasket desalineado en el espumado de puertas» (empresa de línea blanca, anonimizado).
   Método de 7 pasos de calidad, con DOE fraccionado 2^(6-2) de cuatro respuestas, contornos, optimización de respuesta
   múltiple (deseabilidad), Pugh, 5 preguntas para cero defectos y B/C.
   Este archivo NO contiene cifras ni textos del caso: se leen del repositorio privado con la llave de la sesión
   (o de la carpeta local «privado/» al ensayar). La tabla de corridas y el estudio de medición son datos
   reconstruidos para el curso y así se rotulan en pantalla. */
(function () {
  var SY = window.DM_SYNC, app = null, el = null, CFG = null, RUNS = null, MSE = null, cargaMsg = "";
  var D = {}, tab = "p0", sub = "dis", cache = {};
  var LET = "ABCDEF", TERMS = ["A", "B", "C", "D", "E", "F", "AB", "AC", "AD", "AE", "AF", "BD", "BF", "ABD", "ABF"];
  var PALABRAS = ["ABCE", "BCDF", "ADEF"];
  var T90 = { 1: 3.078, 2: 1.886, 3: 1.638, 4: 1.533, 5: 1.476, 6: 1.44, 7: 1.415, 8: 1.397, 9: 1.383, 10: 1.372 };
  var C_ROJO = "#D42A2F", C_TINTA = "#1F2630", C_GRIS = "#8B929B", C_AZUL = "#2F5C8F", C_VERDE = "#2E9461", C_AMA = "#F3C318", C_CLARO = "#CDD3DA";

  /* ---------- Utilidades ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s) { return el.querySelector(s); }
  function $$(s) { return [].slice.call(el.querySelectorAll(s)); }
  function nf(v, d) { return (Math.round(v * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toLocaleString("es-MX", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function f1(v) { return nf(v, 1); } function f2(v) { return nf(v, 2); }
  function usd(v) { return "$" + nf(v, 0); }
  function media(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  function mediana(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function reducida() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function guardar() { if (app) { app.estado().ak = D; app.guardar(); } }
  function ok(id, bien) { D.aciertos = D.aciertos || {}; D.aciertos[id] = !!bien; }
  function resolver(A, b) {
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); }), i, j, k;
    for (i = 0; i < n; i++) {
      var p = i; for (j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      var t = M[i]; M[i] = M[p]; M[p] = t; var d = M[i][i] || 1e-12;
      for (j = i; j <= n; j++) M[i][j] /= d;
      for (k = 0; k < n; k++) if (k !== i) { var f = M[k][i]; if (f) for (j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
    }
    return M.map(function (r) { return r[n]; });
  }
  function invNorm(p) { /* Acklam */
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
      b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
      c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
      d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  /* ---------- Datos ---------- */
  function leer(nombre, sub2) {
    return SY.leerCaso("casos/ak-espumado/" + (sub2 || "") + nombre).then(function (t) {
      if (t) return t;
      return fetch("privado/" + nombre, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
    });
  }
  function csv(txt) { return txt.trim().split(/\r?\n/).filter(function (l) { return l && l.charAt(0) !== "#"; }).slice(1).map(function (l) { return l.split(",").map(Number); }); }
  function cargar() {
    if (CFG && RUNS && MSE) return Promise.resolve(true);
    return Promise.all([leer("ak_config.json"), leer("ak_doe.csv", "datos/"), leer("ak_mse.csv", "datos/")]).then(function (r) {
      if (!r[0] || !r[1] || !r[2]) { cargaMsg = "Los datos del caso no están disponibles. Abre el enlace de la sesión que te mandó el facilitador (los datos reales viven en un repositorio privado)."; return false; }
      try {
        CFG = JSON.parse(r[0]);
        var F = CFG.p4.factores;
        RUNS = csv(r[1]).map(function (c) {
          var o = { n: c[0], orden: c[1], v: c.slice(2, 8), y: { des: c[8], ang: c[9], dic: c[10], san: c[11] } };
          o.x = o.v.map(function (v, i) { return v >= (F[i].lo + F[i].hi) / 2 ? 1 : -1; }); return o;
        });
        MSE = csv(r[2]).map(function (c) { return c.slice(1); });
      } catch (e) { cargaMsg = "Los archivos del caso están dañados."; return false; }
      if (RUNS.length !== 16 || MSE.length < 5) { cargaMsg = "Los archivos del caso están incompletos."; return false; }
      cache = {}; return true;
    });
  }

  /* ---------- Diseño, efectos, alias, Lenth ---------- */
  function col(x, t) { var v = 1; for (var i = 0; i < t.length; i++) v *= x[LET.indexOf(t[i])]; return v; }
  function fila(x, terms) { return [1].concat(terms.map(function (t) { return col(x, t); })); }
  function mult(a, b) { var s = {}; (a + b).split("").forEach(function (c) { s[c] = !s[c]; }); return Object.keys(s).filter(function (c) { return s[c]; }).sort().join(""); }
  function alias(t) { return PALABRAS.map(function (w) { return mult(t, w); }).sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); }); }
  function nomF(l) { return CFG.p4.factores[LET.indexOf(l)].nom; }
  function nomT(t) { return t.split("").map(nomF).join(" × "); }
  function RESP() { return CFG.p4.respuestas; }
  function respDe(id) { return RESP().filter(function (r) { return r.id === id; })[0]; }
  function ys(id) { return RUNS.map(function (r) { return r.y[id]; }); }
  function efectos(id) {
    var y = ys(id), N = y.length;
    return TERMS.map(function (t) { var s = 0; RUNS.forEach(function (r, i) { s += col(r.x, t) * y[i]; }); return { t: t, v: s / (N / 2) }; });
  }
  function lenth(ef) {
    var ab = ef.map(function (e) { return Math.abs(e.v); }), s0 = 1.5 * mediana(ab), pse = 1.5 * mediana(ab.filter(function (a) { return a < 2.5 * s0; })),
      d = Math.max(1, Math.round(ef.length / 3)), me = (T90[d] || 1.4) * pse;
    return { pse: pse, me: me, d: d };
  }
  function analisis(id) {
    if (cache["a" + id]) return cache["a" + id];
    var ef = efectos(id), L = lenth(ef); ef.forEach(function (e) { e.sig = Math.abs(e.v) > L.me; });
    return (cache["a" + id] = { ef: ef, pse: L.pse, me: L.me });
  }
  function modeloTerms(id, modo) {
    if (modo !== "red") return TERMS.slice();
    var sel = {}; analisis(id).ef.forEach(function (e) { if (e.sig) { sel[e.t] = 1; e.t.split("").forEach(function (c) { sel[c] = 1; }); } });
    var o = TERMS.filter(function (t) { return sel[t]; }); return o.length ? o : ["A"];
  }
  /* Ajuste por mínimos cuadrados con los términos elegidos (factores codificados -1/+1). */
  function ajustar(id, terms) {
    var k = "m" + id + terms.join(""); if (cache[k]) return cache[k];
    var y = ys(id), A = RUNS.map(function (r) { return fila(r.x, terms); }), p = terms.length + 1, N = y.length, AtA = [], Aty = [], i, j, q;
    for (i = 0; i < p; i++) { AtA[i] = []; Aty[i] = 0; for (j = 0; j < p; j++) { var s = 0; for (q = 0; q < N; q++) s += A[q][i] * A[q][j]; AtA[i][j] = s + (i === j ? 1e-9 : 0); } for (q = 0; q < N; q++) Aty[i] += A[q][i] * y[q]; }
    var b = resolver(AtA, Aty), ym = media(y), sse = 0, sst = 0;
    A.forEach(function (r, q2) { var yh = r.reduce(function (a, v, z) { return a + v * b[z]; }, 0); sse += (y[q2] - yh) * (y[q2] - yh); sst += (y[q2] - ym) * (y[q2] - ym); });
    var m = { terms: terms, b: b, r2: sst ? 1 - sse / sst : 1, p: p };
    return (cache[k] = m);
  }
  function pred(id, x, modo) { var m = ajustar(id, modeloTerms(id, modo)), f = fila(x, m.terms); return f.reduce(function (a, v, i) { return a + v * m.b[i]; }, 0); }
  function des(r, y) {
    var t = r.t, lo = r.lo, hi = r.hi;
    if (r.meta === "min") return y <= t ? 1 : y >= hi ? 0 : (hi - y) / (hi - t);
    if (y < lo || y > hi) return 0; return y <= t ? (y - lo) / (t - lo) : (hi - y) / (hi - t);
  }
  function pesos() { var w = D.w || {}; return RESP().map(function (r) { return w[r.id] != null ? w[r.id] : 1; }); }
  function evalX(x, modo) {
    var W = pesos(), sw = W.reduce(function (a, b) { return a + b; }, 0), P = [], d = [], lg = 0;
    RESP().forEach(function (r, i) { var y = pred(r.id, x, modo), di = des(r, y); P.push(y); d.push(di); lg += (W[i] / sw) * Math.log(Math.max(di, 1e-9)); });
    var comp = d.some(function (v) { return v <= 0; }) ? 0 : Math.exp(lg);
    return { y: P, d: d, D: comp };
  }
  function buscarOptimo(modo) {
    var g = [-1, -0.5, 0, 0.5, 1], best = { D: -1, x: null }, x, i, it, v, y;
    for (var a = 0; a < 5; a++) for (var b = 0; b < 5; b++) for (var c = 0; c < 5; c++) for (var d = 0; d < 5; d++) for (var e = 0; e < 5; e++) for (var f = 0; f < 5; f++) {
      x = [g[a], g[b], g[c], g[d], g[e], g[f]]; v = evalX(x, modo).D; if (v > best.D) best = { D: v, x: x };
    }
    x = best.x.slice();
    for (it = 0; it < 4; it++) for (i = 0; i < 6; i++) for (var s = -1; s <= 1.0001; s += 0.02) { y = x.slice(); y[i] = Math.round(s * 100) / 100; v = evalX(y, modo).D; if (v > best.D + 1e-9) { best = { D: v, x: y }; x = y.slice(); } }
    return best;
  }
  function real(i, x) { var f = CFG.p4.factores[i]; return f.lo + (x + 1) / 2 * (f.hi - f.lo); }

  /* ---------- Gráficas ---------- */
  function svgPareto(id) {
    var A = analisis(id), L = A.ef.slice().sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }), W = 760, rh = 28, ml = 190, H = 54 + L.length * rh,
      mx = Math.max.apply(null, L.map(function (e) { return Math.abs(e.v); }).concat([A.me])) * 1.12, w = W - ml - 70, dec = respDe(id).dec + (respDe(id).dec ? 0 : 0);
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="ak-svg" role="img" aria-label="Pareto de efectos">';
    L.forEach(function (e, i) {
      var y = 36 + i * rh, ww = w * Math.abs(e.v) / mx, al = e.t.length > 1 ? alias(e.t) : [], dis = D.alias === e.t;
      s += '<g class="ak-barra' + (dis ? " ak-sel" : "") + '" data-t="' + e.t + '" tabindex="0" style="animation-delay:' + (i * 35) + 'ms">' +
        '<rect x="0" y="' + (y - 3) + '" width="' + W + '" height="' + (rh - 2) + '" fill="transparent"/>' +
        '<text x="' + (ml - 10) + '" y="' + (y + 14) + '" text-anchor="end" class="ak-t13' + (e.sig ? " ak-neg" : "") + '">' + e.t + " · " + (e.t.length > 2 ? "3 factores" : esc(nomT(e.t))) + "</text>" +
        '<rect class="ak-b' + (e.sig ? " ak-sigb" : "") + '" x="' + ml + '" y="' + y + '" width="' + ww + '" height="19" rx="3"/>' +
        '<text x="' + (ml + ww + 7) + '" y="' + (y + 14) + '" class="ak-t12">' + (e.v > 0 ? "+" : "−") + nf(Math.abs(e.v), respDe(id).dec + (id === "des" ? 0 : 1)) + (al.length && al[0].length === 2 ? "  = " + al[0] : "") + "</text></g>";
    });
    var xu = ml + w * A.me / mx;
    s += '<line x1="' + xu + '" x2="' + xu + '" y1="24" y2="' + (H - 6) + '" class="ak-lim"/><text x="' + xu + '" y="16" text-anchor="middle" class="ak-t12 ak-neg ak-b7">límite de Lenth ' + nf(A.me, respDe(id).dec + 1) + "</text></svg>";
    return s;
  }
  function svgNormal(id) {
    var A = analisis(id), L = A.ef.slice().sort(function (a, b) { return a.v - b.v; }), n = L.length, W = 520, H = 330, ml = 50, mb = 40, mx = Math.max.apply(null, L.map(function (e) { return Math.abs(e.v); })) * 1.15;
    var X = function (v) { return ml + (W - ml - 20) * (v + mx) / (2 * mx); }, zs = L.map(function (e, i) { return invNorm((i + 0.5) / n); }), zm = 2.2, Y = function (z) { return 16 + (H - 16 - mb) * (1 - (z + zm) / (2 * zm)); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="ak-svg" role="img" aria-label="Gráfica normal de efectos"><line x1="' + X(-zm * A.pse) + '" y1="' + Y(-zm) + '" x2="' + X(zm * A.pse) + '" y2="' + Y(zm) + '" class="ak-ref"/>';
    s += '<line x1="' + X(0) + '" x2="' + X(0) + '" y1="16" y2="' + (H - mb) + '" class="ak-eje"/>';
    L.forEach(function (e, i) { s += '<circle cx="' + X(e.v) + '" cy="' + Y(zs[i]) + '" r="' + (e.sig ? 7 : 5) + '" class="' + (e.sig ? "ak-pt-r" : "ak-pt-a") + '"/>' + (e.sig ? '<text x="' + (X(e.v) + (e.v > 0 ? -10 : 10)) + '" y="' + (Y(zs[i]) + 4) + '" text-anchor="' + (e.v > 0 ? "end" : "start") + '" class="ak-t12 ak-neg ak-b7">' + e.t + "</text>" : ""); });
    s += '<text x="' + (W / 2) + '" y="' + (H - 8) + '" text-anchor="middle" class="ak-t12">Efecto</text><text x="12" y="' + (H / 2) + '" class="ak-t12" transform="rotate(-90 12 ' + (H / 2) + ')" text-anchor="middle">Normal esperado</text></svg>';
    return s;
  }
  function svgPrincipales(id) {
    var y = ys(id), lo = Math.min.apply(null, y), hi = Math.max.apply(null, y), pad = (hi - lo) * 0.15, gm = media(y), W = 130, H = 170, out = '<div class="doe-fila ak-fila">', dec = respDe(id).dec + (id === "des" ? 0 : 1);
    CFG.p4.factores.forEach(function (f, i) {
      var a = media(RUNS.filter(function (r) { return r.x[i] < 0; }).map(function (r) { return r.y[id]; })), b = media(RUNS.filter(function (r) { return r.x[i] > 0; }).map(function (r) { return r.y[id]; })),
        Y = function (v) { return 20 + (H - 66) * (1 - (v - (lo - pad)) / (hi - lo + 2 * pad)); }, sig = analisis(id).ef.filter(function (e) { return e.t === f.l; })[0].sig;
      out += '<div class="doe-mini ak-mini' + (sig ? " ak-mini-sig" : "") + '"><svg viewBox="0 0 ' + W + " " + H + '" class="ak-svg"><line x1="10" x2="' + (W - 10) + '" y1="' + Y(gm) + '" y2="' + Y(gm) + '" class="ak-ref2"/>' +
        '<line x1="34" y1="' + Y(a) + '" x2="96" y2="' + Y(b) + '" class="ak-lin"/><circle cx="34" cy="' + Y(a) + '" r="6" fill="' + C_AZUL + '"/><circle cx="96" cy="' + Y(b) + '" r="6" fill="' + C_ROJO + '"/>' +
        '<text x="34" y="' + (Y(a) - 11) + '" text-anchor="middle" class="ak-t11">' + nf(a, dec) + '</text><text x="96" y="' + (Y(b) - 11) + '" text-anchor="middle" class="ak-t11">' + nf(b, dec) + "</text>" +
        '<text x="34" y="' + (H - 28) + '" text-anchor="middle" class="ak-t11 ak-gris">' + f.lo + '</text><text x="96" y="' + (H - 28) + '" text-anchor="middle" class="ak-t11 ak-gris">' + f.hi + '</text><text x="65" y="' + (H - 9) + '" text-anchor="middle" class="ak-t12 ak-b7">' + f.l + " · " + esc(f.nom) + "</text></svg></div>";
    });
    return out + "</div>";
  }
  function svgInter(id, par) {
    var i = LET.indexOf(par[0]), j = LET.indexOf(par[1]), y = ys(id), lo = Math.min.apply(null, y), hi = Math.max.apply(null, y), pad = (hi - lo) * 0.2, W = 460, H = 280;
    function cel(a, b) { return media(RUNS.filter(function (r) { return r.x[i] === a && r.x[j] === b; }).map(function (r) { return r.y[id]; })); }
    var Y = function (v) { return 20 + (H - 84) * (1 - (v - (lo - pad)) / (hi - lo + 2 * pad)); }, s = '<svg viewBox="0 0 ' + W + " " + H + '" class="ak-svg" role="img" aria-label="Gráfica de interacción">';
    [[-1, C_AZUL], [1, C_ROJO]].forEach(function (q) {
      var a = cel(-1, q[0]), b = cel(1, q[0]), F = CFG.p4.factores[j];
      s += '<line x1="100" y1="' + Y(a) + '" x2="330" y2="' + Y(b) + '" stroke="' + q[1] + '" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="' + Y(a) + '" r="6" fill="' + q[1] + '"/><circle cx="330" cy="' + Y(b) + '" r="6" fill="' + q[1] + '"/>' +
        '<text x="88" y="' + (Y(a) + 4) + '" text-anchor="end" class="ak-t11">' + nf(a, respDe(id).dec) + "</text>" +
        '<text x="346" y="' + (Y(b) + 4) + '" class="ak-t12 ak-b7" fill="' + q[1] + '">' + F.nom + " " + (q[0] < 0 ? F.lo : F.hi) + "</text>";
    });
    var F1 = CFG.p4.factores[i];
    return s + '<text x="100" y="' + (H - 40) + '" text-anchor="middle" class="ak-t12">' + F1.lo + '</text><text x="330" y="' + (H - 40) + '" text-anchor="middle" class="ak-t12">' + F1.hi + '</text><text x="215" y="' + (H - 14) + '" text-anchor="middle" class="ak-t13 ak-b7">' + esc(F1.nom) + " (" + F1.u + ")</text></svg>";
  }
  function svgRango(id, fi) {
    var L = RUNS.map(function (r) { return { y: r.y[id], x: r.x[fi], n: r.n }; }).sort(function (a, b) { return a.y - b.y; }), W = 640, H = 300, ml = 56, mb = 36, lo = L[0].y, hi = L[15].y, pad = (hi - lo) * 0.08;
    var X = function (k) { return ml + (W - ml - 20) * (k - 0.5) / 16; }, Y = function (v) { return 14 + (H - 14 - mb) * (1 - (v - (lo - pad)) / (hi - lo + 2 * pad)); };
    var gap = 0, gi = 0; for (var k = 0; k < 15; k++) if (L[k + 1].y - L[k].y > gap) { gap = L[k + 1].y - L[k].y; gi = k; }
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="ak-svg" role="img" aria-label="Gráfica de rangos">';
    s += '<line x1="' + X(gi + 1.5) + '" x2="' + X(gi + 1.5) + '" y1="10" y2="' + (H - mb) + '" class="ak-lim"/><text x="' + (X(gi + 1.5) + 6) + '" y="24" class="ak-t11 ak-neg">mayor salto entre rangos ' + (gi + 1) + " y " + (gi + 2) + "</text>";
    L.forEach(function (p, q) { s += '<circle cx="' + X(q + 1) + '" cy="' + Y(p.y) + '" r="7" fill="' + (p.x > 0 ? C_ROJO : C_AZUL) + '" class="ak-punto" style="animation-delay:' + (q * 30) + 'ms"><title>Corrida ' + p.n + ": " + p.y + "</title></circle>"; });
    s += '<text x="' + (W / 2) + '" y="' + (H - 8) + '" text-anchor="middle" class="ak-t12">Rango (de menor a mayor)</text><text x="' + ml + '" y="' + (H - mb + 16) + '" class="ak-t11 ak-gris">1</text><text x="' + (W - 22) + '" y="' + (H - mb + 16) + '" class="ak-t11 ak-gris">16</text>';
    s += '<text x="8" y="' + Y(hi) + '" class="ak-t11 ak-gris">' + nf(hi, respDe(id).dec) + '</text><text x="8" y="' + Y(lo) + '" class="ak-t11 ak-gris">' + nf(lo, respDe(id).dec) + "</text></svg>";
    return s;
  }
  var PAL = [[0, [47, 92, 143]], [0.25, [120, 170, 200]], [0.5, [236, 238, 232]], [0.75, [243, 195, 24]], [1, [212, 42, 47]]], PAL_D = [[0, [212, 42, 47]], [0.5, [243, 195, 24]], [1, [46, 148, 97]]];
  function color(pal, t) { t = clamp(t, 0, 1); for (var i = 1; i < pal.length; i++) if (t <= pal[i][0]) { var a = pal[i - 1], b = pal[i], u = (t - a[0]) / (b[0] - a[0]); return "rgb(" + [0, 1, 2].map(function (k) { return Math.round(a[1][k] + (b[1][k] - a[1][k]) * u); }).join(",") + ")"; } return "rgb(" + pal[pal.length - 1][1].join(",") + ")"; }
  function svgContorno(id, fi, fj, modo, verDes, zona) {
    var N = 30, W = 440, H = 440, ml = 58, mb = 44, S = (W - ml - 16) / N, r = respDe(id), x0 = (D.x || CFG.p4.optimo_equipo.x).slice(), vals = [], mn = Infinity, mxv = -Infinity, dmax = 0, i, j;
    for (j = 0; j < N; j++) { vals[j] = []; for (i = 0; i < N; i++) { var x = x0.slice(); x[fi] = -1 + 2 * (i + 0.5) / N; x[fj] = 1 - 2 * (j + 0.5) / N; var v = pred(id, x, modo); vals[j][i] = v; mn = Math.min(mn, v); mxv = Math.max(mxv, v); dmax = Math.max(dmax, des(respDe(id), v)); } }
    var s = '<svg viewBox="0 0 ' + W + " " + (H + 6) + '" class="ak-svg ak-cont" data-fi="' + fi + '" data-fj="' + fj + '" role="img" aria-label="Contorno">';
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var v2 = vals[j][i], di = des(r, v2), c = verDes ? color(PAL_D, di) : color(PAL, (v2 - mn) / ((mxv - mn) || 1));
      s += '<rect x="' + (ml + i * S) + '" y="' + (16 + j * S) + '" width="' + (S + 0.6) + '" height="' + (S + 0.6) + '" fill="' + c + '"' + (zona && di <= 0 ? ' opacity=".3"' : "") + "/>";
    }
    var px = ml + (x0[fi] + 1) / 2 * N * S, py = 16 + (1 - x0[fj]) / 2 * N * S;
    s += '<circle cx="' + px + '" cy="' + py + '" r="9" class="ak-cruz"/><circle cx="' + px + '" cy="' + py + '" r="3" fill="#fff"/>';
    var Fi = CFG.p4.factores[fi], Fj = CFG.p4.factores[fj];
    s += '<text x="' + (ml + N * S / 2) + '" y="' + (H - 6) + '" text-anchor="middle" class="ak-t13 ak-b7">' + esc(Fi.nom) + " (" + Fi.u + ')</text><text x="' + ml + '" y="' + (H - 24) + '" class="ak-t11">' + Fi.lo + '</text><text x="' + (ml + N * S) + '" y="' + (H - 24) + '" text-anchor="end" class="ak-t11">' + Fi.hi + "</text>" +
      '<text x="16" y="' + (16 + N * S / 2) + '" text-anchor="middle" class="ak-t13 ak-b7" transform="rotate(-90 16 ' + (16 + N * S / 2) + ')">' + esc(Fj.nom) + " (" + Fj.u + ')</text><text x="' + (ml - 5) + '" y="' + (16 + 12) + '" text-anchor="end" class="ak-t11">' + Fj.hi + '</text><text x="' + (ml - 5) + '" y="' + (16 + N * S) + '" text-anchor="end" class="ak-t11">' + Fj.lo + "</text></svg>";
    return { svg: s, mn: mn, mx: mxv, dmax: dmax };
  }
  function svgRadar(series, tam) {
    var n = 5, R = tam / 2 - 54, cx = tam / 2, cy = tam / 2 + 4, ang = function (i) { return -Math.PI / 2 + i * 2 * Math.PI / n; }, P = function (i, v) { var a = ang(i), r2 = R * v / 5; return [cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)]; };
    var s = '<svg viewBox="0 0 ' + tam + " " + (tam + 8) + '" class="ak-svg ak-radar" role="img" aria-label="Radar de las 5 preguntas">';
    [1, 2, 3, 4, 5].forEach(function (g) { s += '<polygon points="' + [0, 1, 2, 3, 4].map(function (i) { return P(i, g).join(","); }).join(" ") + '" class="ak-anillo' + (g === 5 ? " ak-meta" : "") + '"/>'; });
    for (var i = 0; i < n; i++) { var e = P(i, 5), l = P(i, 5.9); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0] + '" y2="' + e[1] + '" class="ak-radio"/><text x="' + l[0] + '" y="' + (l[1] + 5) + '" text-anchor="middle" class="ak-t14 ak-b7">P' + (i + 1) + "</text>"; }
    series.forEach(function (se, k) {
      if (!se.v) return; var pts = se.v.map(function (v, i) { return P(i, v).join(","); }).join(" ");
      s += '<polygon points="' + pts + '" class="ak-pol ak-pol' + se.c + '" style="animation-delay:' + (k * 140) + 'ms"/>' + se.v.map(function (v, i) { var p = P(i, v); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" class="ak-pun ak-pun' + se.c + '"/>'; }).join("");
    });
    return s + "</svg>";
  }
  function svgXR() {
    var n = MSE.length, m = MSE.map(media), r = MSE.map(function (v) { return Math.max.apply(null, v) - Math.min.apply(null, v); }), gm = media(m), rb = media(r), A2 = 1.023, D4 = 2.574, ucl = gm + A2 * rb, lcl = gm - A2 * rb, ur = D4 * rb;
    var W = 620, H1 = 190, H2 = 120, ml = 44;
    var X = function (k) { return ml + (W - ml - 16) * (k + 0.5) / n; }, mx = Math.max.apply(null, m.concat([ucl])) * 1.08, Y1 = function (v) { return 10 + (H1 - 24) * (1 - v / mx); }, Y2 = function (v) { return 8 + (H2 - 18) * (1 - v / (ur * 1.15)); };
    var s = '<svg viewBox="0 0 ' + W + " " + (H1 + H2 + 30) + '" class="ak-svg" role="img" aria-label="Cartas Xbar-R del estudio de medición">';
    s += '<text x="' + ml + '" y="9" class="ak-t11 ak-gris">Promedio por puerta</text>';
    [[ucl, "LCS"], [gm, "X̄"], [lcl, "LCI"]].forEach(function (q) { s += '<line x1="' + ml + '" x2="' + (W - 10) + '" y1="' + Y1(q[0]) + '" y2="' + Y1(q[0]) + '" class="' + (q[1] === "X̄" ? "ak-ref" : "ak-lim") + '"/><text x="4" y="' + (Y1(q[0]) + 4) + '" class="ak-t11">' + q[1] + "</text>"; });
    var pts = m.map(function (v, i) { return X(i) + "," + Y1(v); }).join(" ");
    s += '<polyline points="' + pts + '" class="ak-poli"/>' + m.map(function (v, i) { return '<circle cx="' + X(i) + '" cy="' + Y1(v) + '" r="5" class="' + (v > ucl || v < lcl ? "ak-pt-r" : "ak-pt-a") + '"/>'; }).join("");
    var o = H1 + 22;
    s += '<text x="' + ml + '" y="' + (o - 4) + '" class="ak-t11 ak-gris">Rango dentro de cada puerta</text>';
    [[ur, "LCS"], [rb, "R̄"]].forEach(function (q) { s += '<line x1="' + ml + '" x2="' + (W - 10) + '" y1="' + (o + Y2(q[0])) + '" y2="' + (o + Y2(q[0])) + '" class="' + (q[1] === "R̄" ? "ak-ref" : "ak-lim") + '"/><text x="4" y="' + (o + Y2(q[0]) + 4) + '" class="ak-t11">' + q[1] + "</text>"; });
    s += '<polyline points="' + r.map(function (v, i) { return X(i) + "," + (o + Y2(v)); }).join(" ") + '" class="ak-poli"/>' + r.map(function (v, i) { return '<circle cx="' + X(i) + '" cy="' + (o + Y2(v)) + '" r="4" class="ak-pt-a"/>'; }).join("") + "</svg>";
    return { svg: s, ur: ur, rb: rb, fuera: m.filter(function (v) { return v > ucl || v < lcl; }).length, n: n, gm: gm, ucl: ucl, lcl: lcl };
  }

  /* ---------- Preguntas, puntos y estado ---------- */
  function retoHtml(q) {
    var r = (D.resp || {})[q.id], h = '<div class="doe-q ak-q"><p><b>' + esc(q.t) + "</b></p>";
    q.o.forEach(function (o, i) { h += '<label class="opcion ' + (r !== undefined ? (i === q.c ? "bien" : (i === r ? "mal" : "")) : "") + '"><input type="radio" name="' + q.id + '" value="' + i + '"' + (r === i ? " checked" : "") + (r !== undefined ? " disabled" : "") + "> " + esc(o) + "</label>"; });
    return h + (r !== undefined ? '<p class="doe-exp ' + (r === q.c ? "ok" : "mal") + '">' + (r === q.c ? "✓ " : "✗ ") + esc(q.e) + "</p>" : "") + "</div>";
  }
  function retosDe(ids) { return ids.map(function (id) { return CFG.q.filter(function (q) { return q.id === id; })[0]; }).filter(Boolean).map(retoHtml).join(""); }
  function enlazarRetos(c) {
    c.querySelectorAll(".ak-q input").forEach(function (i) { i.onchange = function () {
      var q = CFG.q.filter(function (z) { return z.id === i.name; })[0]; D.resp = D.resp || {}; D.resp[i.name] = +i.value; ok(i.name, +i.value === q.c); guardar(); render(true); }; });
  }

  /* ---------- Vistas ---------- */
  function hero(num, etq, extra) { return '<div class="ak-hero ak-pop"><div class="ak-hero-n" data-count="' + num + '">' + usd(num) + '</div><div class="ak-hero-t">' + etq + "</div>" + (extra || "") + "</div>"; }
  function tit(n, t, sub2) { return '<div class="ak-tit ak-pop"><span class="ak-tit-n">' + n + '</span><div><h2>' + esc(t) + "</h2>" + (sub2 ? "<p>" + esc(sub2) + "</p>" : "") + "</div></div>"; }
  function recon() { return '<div class="ak-recon"><b>Datos reconstruidos para el curso.</b> La tabla de corridas se construyó para ser coherente con los hallazgos reportados; no son las mediciones originales.</div>'; }

  function vP0() {
    var c = CFG.p0, pct = D.meta != null ? D.meta : c.meta_pct, mx = Math.max.apply(null, c.paros_mes.map(function (p) { return p[1]; })), tot = c.paros_mes.reduce(function (s, p) { return s + p[1]; }, 0);
    var h = tit("0", "Justificar el proyecto", c.intro);
    h += '<div class="ak-grid2">' + hero(c.perdida_usd, "pérdida atacable en la matriz D<br><small>" + esc(c.clasif) + " · estado abierto</small>") +
      '<div class="ak-card ak-pop"><h3>Paros menores por mes (min)</h3><div class="ak-barras">' + c.paros_mes.map(function (p, i) { return '<div class="ak-bcol"><b>' + nf(p[1], 0) + '</b><i style="height:' + Math.max(3, 100 * p[1] / mx) + '%;animation-delay:' + (i * 90) + 'ms"></i><span>' + p[0] + "</span></div>"; }).join("") + '</div><p class="ayuda">' + esc(c.ctx_paros) + " Total: <b>" + nf(tot, 0) + " min</b>.</p></div></div>";
    h += '<div class="ak-card ak-pop"><h3>Meta SMART</h3><div class="ak-smart">' + c.smart.map(function (s, i) { return '<div class="ak-sm" style="animation-delay:' + (i * 70) + 'ms"><b>' + s[0] + "</b><span>" + esc(s[1]) + "</span><p>" + esc(s[2]) + "</p></div>"; }).join("") + "</div></div>";
    h += '<div class="ak-card ak-pop"><h3>¿Cuánto vale la meta?</h3><p class="ayuda">Mueve la reducción y mira el ahorro anual que se está comprometiendo, contra la pérdida de la matriz D.</p><label class="campo ak-slider">Reducción de la pérdida: <b id="ak-metav">' + pct + '%</b><input type="range" id="ak-meta" min="10" max="100" step="5" value="' + pct + '"></label>' +
      '<div class="ak-meta-barra"><i id="ak-metab" style="width:' + pct + '%"></i></div><div class="doe-resumen" id="ak-metar">Se compromete ahorrar ' + usd(c.perdida_usd * pct / 100) + " de " + usd(c.perdida_usd) + " en " + c.meses_meta + " meses.</div></div>";
    h += '<div class="ak-card ak-pop"><h3>5W + 1H del fenómeno</h3><div class="ak-w5">' + c.w5h1.map(function (w, i) { return '<div style="animation-delay:' + (i * 60) + 'ms"><b>' + esc(w[0]) + "</b><p>" + esc(w[1]) + "</p></div>"; }).join("") + '</div><p class="doe-resumen">' + esc(c.retos_justif) + "</p></div>";
    return h;
  }
  function vP1() {
    var c = CFG.p1, vis = D.cond || {}, nv = c.condiciones.filter(function (x, i) { return vis[i]; }).length, todas = nv === c.condiciones.length;
    var h = tit("1-2", "Condiciones básicas y kaizen", c.intro);
    h += '<div class="ak-card ak-pop"><h3>Las 5G</h3><div class="ak-5g">' + c.cinco_g.map(function (g, i) { return '<div style="animation-delay:' + (i * 70) + 'ms"><b>' + esc(g[0]) + "</b><p>" + esc(g[1]) + "</p></div>"; }).join("") + "</div></div>";
    h += '<div class="ak-card ak-pop"><h3>Verifica cada condición básica contra el estándar <small>(' + nv + " de " + c.condiciones.length + ")</small></h3><p class=\"ayuda\">Toca cada una para «ir a verla al lugar». <button class=\"btn chico\" id=\"ak-todas\">Verificar todas</button></p><div class=\"ak-cond\">" +
      c.condiciones.map(function (t, i) { return '<button class="ak-cn' + (vis[i] ? " ak-ok" : "") + '" data-c="' + i + '"><span>' + (i + 1) + "</span>" + esc(t) + "<em>" + (vis[i] ? "OK" : "por revisar") + "</em></button>"; }).join("") + "</div></div>";
    if (todas) {
      var g = D.gate;
      h += '<div class="ak-card ak-pop ak-gate"><h3>Compuerta de decisión</h3><p>' + esc(c.veredicto) + '</p><p><b>¿Qué sigue?</b></p>' +
        [["p2", "Paso 2: restaurar condiciones con kaizen y repetir la producción"], ["p3", "Paso 3: revelar parámetros desconocidos con PPA y DOE"], ["p0", "Cerrar: el defecto es aleatorio, no vale la pena seguir"]].map(function (o) {
          return '<label class="opcion ' + (g ? (o[0] === "p3" ? "bien" : (g === o[0] ? "mal" : "")) : "") + '"><input type="radio" name="ak-gate" value="' + o[0] + '"' + (g === o[0] ? " checked" : "") + (g ? " disabled" : "") + "> " + o[1] + "</label>"; }).join("") +
        (g ? '<p class="doe-exp ' + (g === "p3" ? "ok" : "mal") + '">' + (g === "p3" ? "✓ Correcto. " : "✗ ") + "Sin condiciones por restaurar no hay kaizen que hacer; el método manda a descubrir lo que no conocemos.</p>" : "") + "</div>" + retosDe(["q1"]);
    }
    return h;
  }
  function vP3() {
    var c = CFG.p3, pick = D.pick || [], ya = D.pickok, h = tit("3", "Descubrir parámetros", c.intro);
    h += '<div class="ak-grid2"><div class="ak-card ak-pop"><h3>Mapa de producto</h3><p><b>SOI:</b> ' + esc(c.soi) + '</p><h4>Ruidos del proceso</h4><ul class="ak-ul">' + c.ruidos.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></div>" +
      '<div class="ak-card ak-pop"><h3>Elige los 6 factores del experimento <small>(' + pick.length + "/6)</small></h3><p class=\"ayuda\">Hay doce candidatos. Elige hasta seis para correr un diseño de 16 corridas.</p><div class=\"ak-cand\">" +
      c.candidatos.map(function (k) { var s = pick.indexOf(k.id) >= 0; return '<label class="ak-ca' + (s ? " ak-on" : "") + (ya ? (k.real ? " ak-real" : (s ? " ak-falso" : "")) : "") + '"><input type="checkbox" data-p="' + k.id + '"' + (s ? " checked" : "") + (ya ? " disabled" : "") + "> <b>" + esc(k.nom) + "</b>" + (ya ? "<small>" + esc(k.teoria) + "</small>" : "") + "</label>"; }).join("") + "</div>" +
      '<div class="acciones"><button class="btn prim" id="ak-pick"' + (pick.length < 1 ? " disabled" : "") + (ya ? " hidden" : "") + ">Comparar con el equipo</button></div>" +
      (ya ? '<p class="doe-resumen">Coincidiste en ' + c.candidatos.filter(function (k) { return k.real && pick.indexOf(k.id) >= 0; }).length + " de 6. " + esc(c.veredicto_pick) + '</p><button class="btn chico" id="ak-repick">Intentar otra selección</button>' : "") + "</div></div>";
    var inc = D.inc != null ? D.inc : c.mse.incremento, X = svgXR(), Dd = X.ur / inc + 1;
    h += '<div class="ak-card ak-pop"><h3>Estudio de medición (MSE)</h3>' + recon() + "<p>" + esc(c.mse.intro) + "</p>" + X.svg +
      '<label class="campo ak-slider">Menor incremento del instrumento: <b id="ak-incv">' + inc + '</b><input type="range" id="ak-inc" min="0" max="40" value="' + Math.round(Math.log(inc / 0.001) / Math.log(1000) * 40) + '"></label>' +
      '<div class="ak-d" id="ak-dd"><span>Razón de discriminación D = LCS<sub>R</sub> / incremento + 1</span><b>' + nf(Dd, 1) + '</b><i class="' + (Dd >= 10 ? "ak-ok2" : "ak-mal2") + '">' + (Dd >= 10 ? "el sistema distingue entre piezas" : "el instrumento es demasiado burdo para este rango") + "</i></div>" +
      '<p class="doe-resumen">' + X.fuera + " de " + X.n + " promedios caen fuera de los límites de la carta de promedios: la variación está entre puertas. <b>Resultado reportado en el proyecto:</b> " + esc(c.mse.nota_real) + "</p></div>" + retosDe(["q2"]);
    return h;
  }
  function subtabs() {
    var T = [["dis", "Diseño"], ["efe", "Efectos"], ["int", "Interacciones"], ["ran", "Rangos"], ["con", "Contornos"], ["opt", "Optimización"]];
    return '<div class="ak-sub" role="tablist">' + T.map(function (t) { return '<button data-sub="' + t[0] + '" aria-pressed="' + (sub === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</div>";
  }
  function respSel(key) { var r = D[key] || "des"; return '<div class="ak-chips" data-k="' + key + '">' + RESP().map(function (q) { return '<button data-r="' + q.id + '" aria-pressed="' + (q.id === r) + '">' + esc(q.corto) + "</button>"; }).join("") + "</div>"; }
  function vP4() {
    var c = CFG.p4, h = tit("4", "Revelar parámetros desconocidos: PPA y DOE", c.intro) + recon() + subtabs();
    if (sub === "dis") {
      var modo = D.verReal ? "real" : "cod";
      h += '<div class="ak-card ak-pop"><h3>Los seis factores y sus teorías</h3><div class="ak-fac">' + c.factores.map(function (f) { return '<div><span class="ak-fl">' + f.l + "</span><b>" + esc(f.nom) + "</b><em>" + f.lo + " / " + f.hi + " " + f.u + "</em><p>" + esc(f.teoria) + "</p></div>"; }).join("") + "</div></div>";
      h += '<div class="ak-card ak-pop"><h3>Cuatro respuestas (Y) medidas en cada corrida</h3><div class="ak-resps">' + c.respuestas.map(function (r) { return "<div><b>" + esc(r.nom) + "</b><span>meta: " + (r.meta === "min" ? "minimizar (≤ " + r.t + ")" : "objetivo " + r.t + " (" + r.lo + " a " + r.hi + ")") + " " + r.u + "</span><small>" + esc(r.tec) + "</small></div>"; }).join("") + "</div></div>";
      h += '<div class="ak-card ak-pop"><h3>Diseño 2<sup>6-2</sup>: 16 corridas</h3><p>' + esc(c.diseno) + '</p><div class="ak-sw"><button class="btn chico" id="ak-real" aria-pressed="' + !!D.verReal + '">' + (D.verReal ? "Ver niveles codificados" : "Ver niveles reales") + '</button></div><div class="tabla-scroll"><table class="t doe-tabla ak-tabla"><thead><tr><th>#</th><th>Orden</th>' + c.factores.map(function (f) { return "<th>" + f.l + "<br><small>" + esc(f.nom) + "</small></th>"; }).join("") + RESP().map(function (r) { return "<th>" + esc(r.corto) + "<br><small>" + r.u + "</small></th>"; }).join("") + "</tr></thead><tbody>" +
        RUNS.map(function (r) { return "<tr><td>" + r.n + "</td><td>" + r.orden + "</td>" + r.x.map(function (x, i) { return '<td class="' + (x > 0 ? "ak-mas" : "ak-menos") + '">' + (modo === "real" ? r.v[i] : (x > 0 ? "+" : "−")) + "</td>"; }).join("") + RESP().map(function (q) { return "<td><b>" + nf(r.y[q.id], q.dec + (q.id === "des" ? 0 : 0)) + "</b></td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></div>";
      var sel = D.alias || "AB", al = alias(sel);
      h += '<div class="ak-card ak-pop"><h3>Confusión (alias): ¿quién se mezcla con quién?</h3><p>Con 16 corridas solo se pueden estimar 15 efectos, pero hay 6 + 15 interacciones de dos factores + más. Cada efecto estimado es en realidad una suma de varios. Elige un término:</p><div class="ak-chips ak-terms" data-k="alias">' +
        TERMS.map(function (t) { return '<button data-t="' + t + '" aria-pressed="' + (t === sel) + '">' + t + "</button>"; }).join("") + '</div><div class="ak-alias"><b>' + sel + "</b>" + al.map(function (a) { return "<span>= " + a + "</span>"; }).join("") + "</div><p class=\"ayuda\">" + (sel.length === 1 ? "Un efecto principal está mezclado solo con interacciones de tres factores o más: se puede interpretar con confianza." : sel.length === 2 ? "Una interacción de dos factores está mezclada con otra interacción de dos factores: " + nomT(sel).replace(/ × /g, "×") + " no se distingue de " + nomT(al[0]).replace(/ × /g, "×") + " sin más corridas o sin teoría de proceso." : "Una interacción de tres factores casi nunca es importante: se ignora en la práctica.") + "</p></div>";
    } else if (sub === "efe") {
      var id = D.rE || "des", r = respDe(id), A = analisis(id), sg = A.ef.filter(function (e) { return e.sig; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); });
      var dd = D.alias && D.alias.length > 1 && A.ef.some(function (e) { return e.t === D.alias; });
      h += '<div class="ak-card ak-pop">' + respSel("rE") + '<h3>Efectos sobre «' + esc(r.nom) + "»</h3><p class=\"ayuda\">Barras rojas: superan el límite de Lenth (α = 0.20) porque el diseño tiene 16 corridas sin réplica real para estimar el error. Toca una barra para ver su alias.</p>" + svgPareto(id) + "</div>";
      h += '<div class="ak-grid2"><div class="ak-card ak-pop"><h3>Gráfica normal de los efectos</h3>' + svgNormal(id) + '<p class="ayuda">Los efectos que se salen de la recta son los que no parecen ruido.</p></div><div class="ak-card ak-pop"><h3>Lectura</h3><p class="ak-lect">' + esc(r.lectura) + "</p><p>Significativos: <b>" + (sg.length ? sg.map(function (e) { return e.t; }).join(", ") : "ninguno") + "</b><br>PSE de Lenth = " + nf(A.pse, r.dec + 1) + " · límite = " + nf(A.me, r.dec + 1) + '</p><div class="ak-alias" id="ak-ali">' + (D.alias && D.alias.length ? "<b>" + D.alias + "</b>" + alias(D.alias).map(function (a) { return "<span>= " + a + "</span>"; }).join("") : "Toca una barra") + "</div></div></div>";
      h += '<div class="ak-card ak-pop"><h3>Efectos principales</h3>' + svgPrincipales(id) + "</div>" + retosDe(["q3", "q4"]);
    } else if (sub === "int") {
      var id2 = D.rI || "des", par = D.par || "AB", ef = analisis(id2).ef.filter(function (e) { return e.t === par; })[0], al2 = alias(par);
      h += '<div class="ak-card ak-pop">' + respSel("rI") + '<h3>Interacción entre dos factores</h3><div class="ak-chips ak-pares" data-k="par">' + TERMS.filter(function (t) { return t.length === 2; }).map(function (t) { return '<button data-t="' + t + '" aria-pressed="' + (t === par) + '">' + t[0] + "×" + t[1] + "</button>"; }).join("") + '</div><div class="ak-grid2">' + "<div>" + svgInter(id2, par) + '</div><div><p>Efecto de la interacción: <b>' + (ef.v > 0 ? "+" : "−") + nf(Math.abs(ef.v), respDe(id2).dec + 1) + "</b> " + (ef.sig ? '<b class="ak-neg">(significativo)</b>' : "(dentro del ruido)") + '.</p><div class="ak-alias"><b>' + par + "</b>" + al2.map(function (a) { return "<span>= " + a + "</span>"; }).join("") + '</div><p class="ayuda">Lo que ves como «' + esc(nomT(par)) + "» también podría ser «" + esc(nomT(al2[0])) + "». Si las líneas no son paralelas hay interacción, pero con resolución IV la teoría del proceso decide a cuál de las dos pertenece.</p></div></div></div>" + retosDe(["q5"]);
    } else if (sub === "ran") {
      var id3 = D.rR || "des", fi = D.fR != null ? D.fR : 0;
      h += '<div class="ak-card ak-pop">' + respSel("rR") + '<h3>Gráfica de rangos de «' + esc(respDe(id3).nom) + '»</h3><p class="ayuda">Las 16 corridas ordenadas de menor a mayor. Colorea por un factor para ver cuál separa las corridas buenas de las malas.</p><div class="ak-chips" data-k="fR">' + c.factores.map(function (f, i) { return '<button data-r="' + i + '" aria-pressed="' + (i === fi) + '">' + f.l + " " + esc(f.nom) + "</button>"; }).join("") + "</div>" + svgRango(id3, fi) +
        '<div class="ak-leyenda"><span class="ak-azul"></span>' + c.factores[fi].lo + " " + c.factores[fi].u + '<span class="ak-rojo"></span>' + c.factores[fi].hi + " " + c.factores[fi].u + '</div><p class="doe-resumen">' + esc(c.rangos_txt[id3]) + "</p></div>" + retosDe(["q7"]);
    } else if (sub === "con") {
      var id4 = D.rC || "des", fi2 = D.cx != null ? D.cx : 0, fj2 = D.cy != null ? D.cy : 1, modo2 = D.modo || "full", C = svgContorno(id4, fi2, fj2, modo2, !!D.cDes, !!D.zona), r4 = respDe(id4), opts = function (v) { return c.factores.map(function (f, i) { return '<option value="' + i + '"' + (i === v ? " selected" : "") + ">" + f.l + " " + esc(f.nom) + "</option>"; }).join(""); };
      h += '<div class="ak-card ak-pop">' + respSel("rC") + '<h3>Contorno de «' + esc(r4.nom) + '»</h3><p class="ayuda">Los otros cuatro factores se quedan donde los pusiste en «Optimización». <b>Toca el mapa</b> para mover la cruz.</p>' +
        '<div class="ak-selec"><label>Eje horizontal <select id="ak-cx">' + opts(fi2) + '</select></label><label>Eje vertical <select id="ak-cy">' + opts(fj2) + '</select></label><label class="chk"><input type="checkbox" id="ak-cd"' + (D.cDes ? " checked" : "") + '> Colorear por deseabilidad</label><label class="chk"><input type="checkbox" id="ak-cz"' + (!!D.zona ? " checked" : "") + "> Atenuar fuera de especificación</label></div>" +
        '<div class="ak-grid2 ak-cont-g"><div id="ak-cwrap">' + C.svg + '</div><div><div class="ak-escala"><i class="' + (D.cDes ? "ak-e2" : "ak-e1") + '"></i><span>' + (D.cDes ? "0 · mala" : nf(C.mn, r4.dec + 1)) + "</span><span>" + (D.cDes ? "1 · ideal" : nf(C.mx, r4.dec + 1)) + '</span></div><p class="ayuda">' + (C.dmax <= 0 ? "Ningún punto de este plano cumple la especificación con los otros factores donde están. Mueve los demás en «Optimización»." : "Mejor deseabilidad en este plano: " + nf(C.dmax, 2) + ".") + '</p><p class="doe-resumen">' + esc(c.contornos_txt) + "</p></div></div></div>";
    } else if (sub === "opt") {
      h += vOpt();
    }
    return h;
  }
  function vOpt() {
    var c = CFG.p4, x = D.x || c.optimo_equipo.x.slice(), modo = D.modo || "full", E = evalX(x, modo), W = pesos(), eq = c.optimo_equipo;
    var h = '<div class="ak-card ak-pop"><h3>Optimización de respuesta múltiple</h3><p>' + esc("Mueve los seis factores. Cada respuesta se convierte en una deseabilidad d entre 0 (inaceptable) y 1 (ideal); la deseabilidad compuesta D es la media geométrica ponderada: si una respuesta cae a 0, D cae a 0.") + "</p>";
    h += '<div class="ak-modo"><span>Modelo:</span><button data-modo="full" aria-pressed="' + (modo === "full") + '">Completo (15 términos)</button><button data-modo="red" aria-pressed="' + (modo === "red") + '">Reducido (solo significativos)</button></div>';
    h += '<div class="ak-opt"><div class="ak-sl">' + c.factores.map(function (f, i) { return '<label class="ak-fsl"><span><b>' + f.l + " · " + esc(f.nom) + '</b><em id="ak-v' + i + '">' + nf(real(i, x[i]), 2) + " " + f.u + '</em></span><input type="range" min="-100" max="100" step="2" value="' + Math.round(x[i] * 100) + '" data-fx="' + i + '"><small><i>' + f.lo + "</i><i>" + f.hi + "</i></small></label>"; }).join("") + "</div>" +
      '<div class="ak-pan"><div class="ak-gauge" id="ak-gauge">' + gauge(E.D) + '</div><div class="ak-ds" id="ak-ds">' + dsHtml(E, W) + "</div></div></div>";
    h += '<div class="acciones ak-acc"><button class="btn" id="ak-eq">Poner el óptimo del equipo</button><button class="btn prim" id="ak-cal">Calcular el mejor compromiso</button><button class="btn" id="ak-w">Pesos de importancia</button></div><div id="ak-wp" class="ak-wp"' + (D.verW ? "" : " hidden") + ">" +
      RESP().map(function (r, i) { return '<label class="ak-fsl"><span><b>' + esc(r.corto) + '</b><em id="ak-wv' + i + '">' + W[i] + '</em></span><input type="range" min="1" max="5" step="1" value="' + W[i] + '" data-w="' + r.id + '"></label>'; }).join("") + "</div>";
    h += '<div id="ak-cmp" class="doe-resumen">' + cmpHtml(x, E, modo) + "</div></div>";
    h += '<div class="ak-card ak-pop"><h3>Lo que decidió el equipo</h3><p>' + esc(eq.nota) + "</p>" + retosDe(["q6", "q12"]) + "</div>";
    return h;
  }
  function gauge(Dv) {
    var a = Math.PI * (1 - clamp(Dv, 0, 1)), r = 78, cx = 100, cy = 98, x = cx + r * Math.cos(a), y = cy - r * Math.sin(a), big = 0;
    return '<svg viewBox="0 0 200 128" class="ak-svg ak-g" role="img" aria-label="Deseabilidad compuesta"><path d="M22 98 A78 78 0 0 1 178 98" class="ak-gb"/><path d="M22 98 A78 78 0 0 1 ' + x + " " + y + '" class="ak-gf" style="stroke:' + color(PAL_D, Dv) + '"/><text x="100" y="92" text-anchor="middle" class="ak-gn">' + nf(Dv, 3) + '</text><text x="100" y="116" text-anchor="middle" class="ak-t12">deseabilidad compuesta D</text></svg>';
  }
  function dsHtml(E, W) {
    return RESP().map(function (r, i) {
      var y = E.y[i], lo = r.lo != null ? r.lo : r.t - (r.hi - r.t) * 0.6, hi = r.hi + (r.hi - lo) * 0.1, lo2 = lo - (hi - lo) * 0.06, pos = function (v) { return clamp(100 * (v - lo2) / (hi - lo2), 0, 100); };
      return '<div class="ak-dr"><div class="ak-dh"><b>' + esc(r.corto) + "</b><span>" + nf(y, r.dec + (r.id === "des" ? 0 : 0)) + " " + r.u + "</span><em style=\"color:" + (E.d[i] >= 0.5 ? C_VERDE : E.d[i] > 0 ? "#b88400" : C_ROJO) + '">d = ' + nf(E.d[i], 3) + '</em></div><div class="ak-rb"><u style="left:' + pos(r.t) + '%"></u>' + (r.lo != null ? '<s style="left:' + pos(r.lo) + '%"></s>' : "") + '<s style="left:' + pos(r.hi) + '%"></s><i style="left:' + pos(y) + '%;background:' + color(PAL_D, E.d[i]) + '"></i></div></div>';
    }).join("");
  }
  function cmpHtml(x, E, modo) {
    var eq = CFG.p4.optimo_equipo, Q = evalX(eq.x, modo), dist = x.reduce(function (s, v, i) { return s + Math.abs(v - eq.x[i]); }, 0);
    var ex = ""; if (modo === "red") ex = " Con el modelo reducido el mejor compromiso cambia: al quitar términos se ve «mejor», pero se confía en un modelo con menos información. Confírmalo con corridas antes de adoptarlo.";
    return "En este ajuste: D = <b>" + nf(E.D, 3) + "</b>. Con el óptimo del equipo y el mismo modelo: D = <b>" + nf(Q.D, 3) + "</b> (reportado: " + nf(eq.D, 3) + ")." + (dist < 0.05 ? " <b>Estás en el óptimo del equipo.</b>" : "") + ex;
  }
  function vP5() {
    var c = CFG.p5, P = c.pugh, w = D.pw || [1, 1, 1, 1, 1], tot = 0, sc = P.opciones.map(function (o) { var s = o.s.reduce(function (a, v, i) { return a + v * w[i]; }, 0); tot += s; return s; }), best = sc.indexOf(Math.max.apply(null, sc));
    var h = tit("5", "Plan de control: cero defectos", c.intro) + '<div class="ak-card ak-pop"><h3>Contramedidas</h3><p>' + esc(c.contramedidas) + '</p><div class="ak-ctm">' + CFG.p4.factores.map(function (f, i) { var v = real(i, CFG.p4.optimo_equipo.x[i]); return "<div><span>" + f.l + "</span><b>" + nf(v, f.l === "E" ? 2 : 0) + "</b><small>" + esc(f.nom) + " (" + f.u + ")</small></div>"; }).join("") + "</div></div>";
    h += '<div class="ak-card ak-pop"><h3>Matriz de Pugh: ¿cómo detectamos una desviación?</h3><p class="ayuda">' + esc(P.nota) + '</p><div class="ak-pw">' + P.criterios.map(function (k, i) { return '<label class="ak-fsl"><span><b>' + esc(k) + '</b><em id="ak-pv' + i + '">×' + nf(w[i], 1) + '</em></span><input type="range" min="0" max="3" step="0.1" value="' + w[i] + '" data-pw="' + i + '"></label>'; }).join("") + "</div>" +
      '<div class="tabla-scroll"><table class="t ak-pugh"><thead><tr><th>Opción</th>' + P.criterios.map(function (k) { return "<th>" + esc(k) + "</th>"; }).join("") + "<th>Valor relativo</th></tr></thead><tbody id=\"ak-pb\">" + pughRows(P, w, sc, tot, best) + "</tbody></table></div></div>" + retosDe(["q8"]);
    var est = D.q5e || [], listo = est.filter(function (v) { return v; }).length === 5, rev = D.q5r;
    h += '<div class="ak-card ak-pop"><h3>5 preguntas para cero defectos (5QF0D): estado inicial</h3><p class="ayuda">Antes de ver el resultado, califica tú la máquina al arranque del proyecto: sin ajustes definidos y sin forma de detectar la desviación.</p><div class="ak-grid2"><div class="ak-5q">' +
      c.q5.map(function (q, i) { return '<div class="ak-q5"><b>P' + q.id + ". " + esc(q.q) + "</b>" + [1, 3, 5].map(function (n, k) { var cl = rev ? (n === q.antes ? "bien" : (est[i] === n ? "mal" : "")) : ""; return '<label class="opcion corta ' + cl + '"><input type="radio" name="e' + i + '" value="' + n + '"' + (est[i] === n ? " checked" : "") + (rev ? " disabled" : "") + "> <b>" + n + "</b> " + esc(q.niv[k]) + "</label>"; }).join("") + "</div>"; }).join("") +
      '<div class="acciones"><button class="btn prim" id="ak-q5r"' + (!listo || rev ? " disabled" : "") + (rev ? " hidden" : "") + ">Ver el resultado real</button></div></div><div>" + svgRadar([{ v: rev ? c.q5.map(function (q) { return q.antes; }) : null, c: 1 }, { v: est.filter(function (v) { return v; }).length === 5 ? est : null, c: 3 }], 360) +
      '<div class="ak-leyenda"><span class="ak-amarillo"></span>tu estimación<span class="ak-gris2"></span>real, fase 0</div>' + (rev ? '<p class="doe-resumen">Acertaste ' + c.q5.filter(function (q, i) { return est[i] === q.antes; }).length + " de 5. Puntaje real del proyecto en la fase 0: " + c.q5.map(function (q) { return q.antes; }).join(", ") + ".</p>" : "") + "</div></div></div>";
    return h;
  }
  function pughRows(P, w, sc, tot, best) {
    return P.opciones.map(function (o, i) { return "<tr" + (i === best ? ' class="ak-gana"' : "") + "><th>" + esc(o.nom) + "</th>" + o.s.map(function (v, k) { return "<td>" + nf(v * w[k], 2) + "</td>"; }).join("") + '<td class="ak-rel"><b>' + nf(100 * sc[i] / (tot || 1), 0) + '%</b><i style="width:' + (100 * sc[i] / (tot || 1)) + '%"></i></td></tr>'; }).join("");
  }
  function vP6() {
    var c = CFG.p6, b = c.bc, v = D.bcv != null ? D.bcv : 100, k = D.bck != null ? D.bck : 1, ben = b.duro + b.virtual * v / 100, cos = b.costo * k, bc = ben / cos, q = CFG.p5.q5;
    var h = tit("6", "Verificar resultados", c.intro);
    h += '<div class="ak-grid2"><div class="ak-card ak-pop"><h3>5QF0D: después</h3>' + svgRadar([{ v: q.map(function (z) { return z.antes; }), c: 1 }, { v: q.map(function (z) { return z.despues; }), c: 2 }], 360) + '<div class="ak-leyenda"><span class="ak-gris2"></span>antes<span class="ak-rojo"></span>después<span class="ak-meta-l"></span>meta: 5 en todo</div>' +
      '<table class="t ak-5t"><tbody>' + q.map(function (z) { return "<tr><th>P" + z.id + "</th><td>" + z.antes + " → <b>" + z.despues + "</b></td><td><i style=\"width:" + (z.despues * 20) + '%"></i></td></tr>'; }).join("") + '</tbody></table><p class="doe-resumen">Suma: ' + q.reduce(function (s, z) { return s + z.antes; }, 0) + " → <b>" + q.reduce(function (s, z) { return s + z.despues; }, 0) + "</b> de 25.</p></div>";
    h += '<div class="ak-card ak-pop"><h3>B/C: beneficio contra costo</h3><div class="ak-bc"><div class="ak-bcn" id="ak-bcn">' + nf(bc, 1) + '<small>B/C</small></div><div class="ak-bcb"><div class="ak-stk"><i class="ak-hard" id="ak-sh" style="width:' + (100 * b.duro / (b.duro + b.virtual)) + '%"></i><i class="ak-virt" id="ak-sv" style="width:' + (100 * b.virtual * (v / 100) / (b.duro + b.virtual)) + '%"></i></div><div class="ak-bcl"><span><u class="ak-hard"></u>Duro ' + usd(b.duro) + '</span><span><u class="ak-virt"></u>Virtual ' + usd(b.virtual) + "</span></div></div></div>" +
      '<label class="campo ak-slider">Cuánto del ahorro virtual cuentas: <b id="ak-bcvv">' + v + '%</b><input type="range" id="ak-bcv" min="0" max="100" step="5" value="' + v + '"></label><label class="campo ak-slider">Multiplicador del costo: <b id="ak-bckv">×' + k + '</b><input type="range" id="ak-bck" min="1" max="10" step="1" value="' + k + '"></label>' +
      '<div class="doe-resumen" id="ak-bcr">Beneficio ' + usd(ben) + " · costo " + usd(cos) + " · B/C = <b>" + nf(bc, 1) + "</b>. Ahorro anual total reportado: " + usd(b.ahorro_anual) + ". Rubro: " + esc(b.rubro) + ", KPI " + esc(b.kpi) + ".</div></div></div>";
    h += '<div class="ak-card ak-pop"><h3>Tendencia del indicador</h3><p>' + esc(c.kpi_txt) + "</p></div>" + retosDe(["q10"]);
    return h;
  }
  function vP7() {
    var c = CFG.p7, std = D.std || {}, ex = D.exp || {}, REQ = [["same", "Las máquinas destino usan el mismo molde y las mismas piezas del DOE", true], ["conf", "Confirmar el óptimo con corridas antes de estandarizar", true], ["med", "Validar el sistema de medición en cada máquina", true], ["cap", "Capacitar a operadores y reparadores en los nuevos valores", true], ["ign", "Copiar los valores sin revisar las condiciones básicas", false], ["pre", "Esperar a tener el B/C de todas las máquinas para empezar", false]];
    var h = tit("7", "Estandarizar y expandir", c.intro);
    h += '<div class="ak-card ak-pop"><h3>Estandarización <small>(' + c.estandar.filter(function (e) { return std[e.id]; }).length + "/" + c.estandar.length + ")</small></h3><div class=\"ak-std\">" + c.estandar.map(function (e) { return '<label class="ak-sd' + (std[e.id] ? " ak-on" : "") + '"><input type="checkbox" data-s="' + e.id + '"' + (std[e.id] ? " checked" : "") + "><span><b>" + esc(e.nom) + "</b><small>" + esc(e.txt) + "</small></span></label>"; }).join("") + "</div></div>";
    h += '<div class="ak-card ak-pop"><h3>Plan de expansión</h3><div class="ak-exp">' + c.expansion.map(function (e, i) { return '<div class="ak-en ' + (e.estado === "En curso" ? "ak-curso" : "") + '" style="animation-delay:' + (i * 100) + 'ms"><span>' + (i + 1) + "</span><b>" + esc(e.nom) + "</b><em>" + esc(e.estado) + "</em><p>" + esc(e.txt) + "</p></div>"; }).join('<i class="ak-flecha"></i>') + "</div></div>";
    h += '<div class="ak-card ak-pop"><h3>Antes de expandir: ¿qué sí harías?</h3><p class="ayuda">Marca lo que consideras necesario.</p>' + REQ.map(function (r) { var s = ex[r[0]]; return '<label class="chk ' + (D.exr ? (r[2] ? "ak-bien" : (s ? "ak-mal3" : "")) : "") + '"><input type="checkbox" data-e="' + r[0] + '"' + (s ? " checked" : "") + (D.exr ? " disabled" : "") + "> " + esc(r[1]) + "</label>"; }).join("") +
      '<div class="acciones"><button class="btn prim" id="ak-exr"' + (D.exr ? " hidden" : "") + '>Revisar</button></div>' + (D.exr ? '<p class="doe-resumen">' + (D.exok ? "Muy bien: " : "Revisa: ") + "expandir es repetir el método, no copiar valores. " + esc(c.brecha) + "</p>" : "") + "</div>" + retosDe(["q9", "q11"]);
    return h;
  }
  function vQ() {
    var qs = CFG.q, h = tit("", "Retos", "Todas las preguntas del caso."), ok2 = 0;
    qs.forEach(function (q) { if (((D.resp || {})[q.id]) === q.c) ok2++; });
    return h + qs.map(retoHtml).join("") + '<p class="doe-resumen">' + ok2 + " de " + qs.length + " correctas</p>";
  }

  /* ---------- Render y eventos ---------- */
  var VISTAS = { p0: vP0, p1: vP1, p3: vP3, p4: vP4, p5: vP5, p6: vP6, p7: vP7, q: vQ };
  function pintarPasos() {
    var P = CFG.pasos, i0 = P.map(function (p) { return p.id; }).indexOf(tab);
    $(".doe-tabs").innerHTML = P.map(function (p, i) { return '<button data-tab="' + p.id + '" class="ak-paso' + (i < i0 ? " ak-hecho" : "") + '" aria-pressed="' + (p.id === tab) + '"><span>' + (p.n || "★") + "</span>" + esc(p.nom) + "</button>"; }).join("");
    $$("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; D.tab = tab; guardar(); render(); $(".doe-cuerpo").scrollTop = 0; }; });
  }
  function render(conservar) {
    var c = $(".doe-cuerpo"), st = conservar ? c.scrollTop : 0; pintarPasos();
    $(".ak-pregunta").textContent = CFG.pasos.filter(function (p) { return p.id === tab; })[0].pregunta;
    c.classList.toggle("ak-quieto", !!conservar); c.innerHTML = VISTAS[tab](); c.scrollTop = st; enlazar(c); animar(c);
  }
  function animar(c) {
    if (reducida()) { c.querySelectorAll("[data-count]").forEach(function (n) { n.textContent = usd(+n.dataset.count); }); return; }
    c.querySelectorAll("[data-count]").forEach(function (n) {
      var to = +n.dataset.count, t0 = null; function paso(t) { if (!t0) t0 = t; var u = Math.min(1, (t - t0) / 1100); n.textContent = usd(to * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(paso); } requestAnimationFrame(paso);
    });
  }
  function chips(c, key, fn) { c.querySelectorAll('.ak-chips[data-k="' + key + '"] button').forEach(function (b) { b.onclick = function () { fn(b); guardar(); render(true); }; }); }
  function enlazar(c) {
    enlazarRetos(c);
    c.querySelectorAll("[data-sub]").forEach(function (b) { b.onclick = function () { sub = b.dataset.sub; D.sub = sub; guardar(); render(); }; });
    if (tab === "p0") {
      var m = c.querySelector("#ak-meta"); if (m) m.oninput = function () { D.meta = +m.value; var p = CFG.p0; c.querySelector("#ak-metav").textContent = m.value + "%"; c.querySelector("#ak-metab").style.width = m.value + "%"; c.querySelector("#ak-metar").textContent = "Se compromete ahorrar " + usd(p.perdida_usd * m.value / 100) + " de " + usd(p.perdida_usd) + " en " + p.meses_meta + " meses."; }; if (m) m.onchange = guardar;
    }
    if (tab === "p1") {
      c.querySelectorAll("[data-c]").forEach(function (b) { b.onclick = function () { D.cond = D.cond || {}; D.cond[b.dataset.c] = true; guardar(); render(true); }; });
      var t = c.querySelector("#ak-todas"); if (t) t.onclick = function () { D.cond = D.cond || {}; CFG.p1.condiciones.forEach(function (x, i) { D.cond[i] = true; }); guardar(); render(true); };
      c.querySelectorAll('input[name="ak-gate"]').forEach(function (i) { i.onchange = function () { D.gate = i.value; ok("gate", i.value === "p3"); guardar(); render(true); }; });
    }
    if (tab === "p3") {
      c.querySelectorAll("[data-p]").forEach(function (i) { i.onchange = function () { D.pick = D.pick || []; var k = D.pick.indexOf(i.dataset.p); if (i.checked && k < 0) { if (D.pick.length >= 6) { i.checked = false; return; } D.pick.push(i.dataset.p); } else if (!i.checked && k >= 0) D.pick.splice(k, 1); guardar(); render(true); }; });
      var pk = c.querySelector("#ak-pick"); if (pk) pk.onclick = function () { D.pickok = true; var hit = CFG.p3.candidatos.filter(function (k) { return k.real && (D.pick || []).indexOf(k.id) >= 0; }).length; ok("pick", hit >= 5 && (D.pick || []).length <= 6); guardar(); render(true); };
      var rp = c.querySelector("#ak-repick"); if (rp) rp.onclick = function () { D.pickok = false; D.pick = []; guardar(); render(true); };
      var inc = c.querySelector("#ak-inc"); if (inc) inc.oninput = function () { var v = 0.001 * Math.pow(1000, +inc.value / 40); v = +v.toPrecision(2); D.inc = v; c.querySelector("#ak-incv").textContent = v; var X = svgXR(), Dd = X.ur / v + 1, e = c.querySelector("#ak-dd"); e.querySelector("b").textContent = nf(Dd, 1); var i2 = e.querySelector("i"); i2.className = Dd >= 10 ? "ak-ok2" : "ak-mal2"; i2.textContent = Dd >= 10 ? "el sistema distingue entre piezas" : "el instrumento es demasiado burdo para este rango"; }; if (inc) inc.onchange = guardar;
    }
    if (tab === "p4") enlazarP4(c);
    if (tab === "p5") {
      c.querySelectorAll("[data-pw]").forEach(function (s) { s.oninput = function () { D.pw = D.pw || [1, 1, 1, 1, 1]; D.pw[+s.dataset.pw] = +s.value; c.querySelector("#ak-pv" + s.dataset.pw).textContent = "×" + nf(+s.value, 1); var P = CFG.p5.pugh, w = D.pw, tot = 0, sc = P.opciones.map(function (o) { var z = o.s.reduce(function (a, v, i) { return a + v * w[i]; }, 0); tot += z; return z; }); c.querySelector("#ak-pb").innerHTML = pughRows(P, w, sc, tot, sc.indexOf(Math.max.apply(null, sc))); ok("pugh", true); }; s.onchange = guardar; });
      c.querySelectorAll(".ak-q5 input").forEach(function (i) { i.onchange = function () { D.q5e = D.q5e || []; D.q5e[+i.name.slice(1)] = +i.value; guardar(); render(true); }; });
      var r5 = c.querySelector("#ak-q5r"); if (r5) r5.onclick = function () { D.q5r = true; ok("q5est", CFG.p5.q5.filter(function (q, i) { return (D.q5e || [])[i] === q.antes; }).length >= 4); guardar(); render(true); };
    }
    if (tab === "p6") {
      var bv = c.querySelector("#ak-bcv"), bk = c.querySelector("#ak-bck"), up = function () { var b = CFG.p6.bc, v = +bv.value, k = +bk.value, ben = b.duro + b.virtual * v / 100, cos = b.costo * k, bc = ben / cos; D.bcv = v; D.bck = k; c.querySelector("#ak-bcvv").textContent = v + "%"; c.querySelector("#ak-bckv").textContent = "×" + k; c.querySelector("#ak-bcn").firstChild.nodeValue = nf(bc, 1); c.querySelector("#ak-sv").style.width = (100 * b.virtual * (v / 100) / (b.duro + b.virtual)) + "%"; c.querySelector("#ak-bcr").innerHTML = "Beneficio " + usd(ben) + " · costo " + usd(cos) + " · B/C = <b>" + nf(bc, 1) + "</b>. Ahorro anual total reportado: " + usd(b.ahorro_anual) + ". Rubro: " + esc(b.rubro) + ", KPI " + esc(b.kpi) + "."; if (v === 0) ok("bcduro", true); };
      if (bv) { bv.oninput = up; bk.oninput = up; bv.onchange = guardar; bk.onchange = guardar; }
    }
    if (tab === "p7") {
      c.querySelectorAll("[data-s]").forEach(function (i) { i.onchange = function () { D.std = D.std || {}; D.std[i.dataset.s] = i.checked; guardar(); render(true); }; });
      c.querySelectorAll("[data-e]").forEach(function (i) { i.onchange = function () { D.exp = D.exp || {}; D.exp[i.dataset.e] = i.checked; guardar(); }; });
      var ex = c.querySelector("#ak-exr"); if (ex) ex.onclick = function () { var e = D.exp || {}; D.exr = true; D.exok = !!(e.same && e.conf && e.med && e.cap && !e.ign && !e.pre); ok("expand", D.exok); guardar(); render(true); };
    }
  }
  function enlazarP4(c) {
    var botones = [["rE", "des"], ["rI", "des"], ["rR", "des"], ["rC", "des"]];
    botones.forEach(function (b) { chips(c, b[0], function (x) { D[b[0]] = x.dataset.r; }); });
    chips(c, "fR", function (x) { D.fR = +x.dataset.r; });
    chips(c, "par", function (x) { D.par = x.dataset.t; });
    chips(c, "alias", function (x) { D.alias = x.dataset.t; });
    c.querySelectorAll(".ak-barra").forEach(function (g) { var f = function () { D.alias = g.dataset.t; guardar(); render(true); }; g.onclick = f; g.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") f(); }; });
    var rl = c.querySelector("#ak-real"); if (rl) rl.onclick = function () { D.verReal = !D.verReal; guardar(); render(true); };
    var cx = c.querySelector("#ak-cx"), cy = c.querySelector("#ak-cy"), cd = c.querySelector("#ak-cd"), cz = c.querySelector("#ak-cz");
    if (cx) { cx.onchange = function () { D.cx = +cx.value; if (D.cy === D.cx) D.cy = (D.cx + 1) % 6; guardar(); render(true); }; cy.onchange = function () { D.cy = +cy.value; if (D.cx === D.cy) D.cx = (D.cy + 1) % 6; guardar(); render(true); }; cd.onchange = function () { D.cDes = cd.checked; guardar(); render(true); }; cz.onchange = function () { D.zona = cz.checked; guardar(); render(true); }; }
    var cs = c.querySelector(".ak-cont"); if (cs) cs.onclick = function (e) {
      var r = cs.getBoundingClientRect(), W = 440, ml = 58, N = 30, S = (W - ml - 16) / N, px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * (W + 6), fi = +cs.dataset.fi, fj = +cs.dataset.fj;
      var x = (D.x || CFG.p4.optimo_equipo.x).slice(); x[fi] = clamp(Math.round(((px - ml) / (N * S) * 2 - 1) * 50) / 50, -1, 1); x[fj] = clamp(Math.round((1 - (py - 16) / (N * S) * 2) * 50) / 50, -1, 1); D.x = x; guardar(); render(true);
    };
    c.querySelectorAll("[data-modo]").forEach(function (b) { b.onclick = function () { D.modo = b.dataset.modo; guardar(); render(true); }; });
    var upd = function () { var x = D.x, E = evalX(x, D.modo || "full"), W = pesos(); c.querySelector("#ak-gauge").innerHTML = gauge(E.D); c.querySelector("#ak-ds").innerHTML = dsHtml(E, W); c.querySelector("#ak-cmp").innerHTML = cmpHtml(x, E, D.modo || "full"); x.forEach(function (v, i) { c.querySelector("#ak-v" + i).textContent = nf(real(i, v), 2) + " " + CFG.p4.factores[i].u; });
      if (E.D >= 0.5 && !D.opt) { D.opt = true; ok("opt", true); guardar(); } };
    c.querySelectorAll("[data-fx]").forEach(function (s) { s.oninput = function () { D.x = (D.x || CFG.p4.optimo_equipo.x).slice(); D.x[+s.dataset.fx] = +s.value / 100; D.manual = true; upd(); }; s.onchange = guardar; });
    c.querySelectorAll("[data-w]").forEach(function (s) { s.oninput = function () { D.w = D.w || {}; D.w[s.dataset.w] = +s.value; c.querySelector("#ak-wv" + RESP().map(function (r) { return r.id; }).indexOf(s.dataset.w)).textContent = s.value; D.x = D.x || CFG.p4.optimo_equipo.x.slice(); upd(); }; s.onchange = guardar; });
    var eq = c.querySelector("#ak-eq"); if (eq) eq.onclick = function () { D.x = CFG.p4.optimo_equipo.x.slice(); guardar(); render(true); };
    var ca = c.querySelector("#ak-cal"); if (ca) ca.onclick = function () { ca.textContent = "Buscando…"; setTimeout(function () { var b = buscarOptimo(D.modo || "full"); D.x = b.x; ok("calc", true); guardar(); render(true); }, 30); };
    var wb = c.querySelector("#ak-w"); if (wb) wb.onclick = function () { D.verW = !D.verW; c.querySelector("#ak-wp").hidden = !D.verW; };
  }

  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "ak"; el.className = "doe ak-root"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Advanced Kaizen · Black Belt");
    el.innerHTML = '<header class="doe-barra"><img src="img/daimay_blanco.png" alt="DAIMAY" class="barra-logo"><b>Advanced Kaizen</b><span class="doe-modo">Black Belt</span><span class="ak-pregunta"></span><div class="v-acc"><button class="btn chico" data-a="x">Cerrar</button></div></header>' +
      '<nav class="doe-tabs ak-steps" aria-label="Pasos del método"></nav><div class="doe-cuerpo ak-cuerpo"></div>';
    document.body.appendChild(el);
    $('[data-a="x"]').onclick = cerrar;
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("abierto")) cerrar(); });
  }
  function abrir() {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-doe");
    D = (app && app.estado().ak) || {}; tab = D.tab || "p0"; sub = D.sub || "dis";
    $(".doe-tabs").innerHTML = ""; $(".ak-pregunta").textContent = "";
    $(".doe-cuerpo").innerHTML = '<p class="v-vacio">Cargando el caso…</p>';
    cargar().then(function (okc) {
      if (!okc) { $(".doe-cuerpo").innerHTML = '<div class="doe-aviso"><h3>No se pudo abrir el caso</h3><p>' + esc(cargaMsg) + "</p></div>"; return; }
      if (!D.aciertos) { D.aciertos = {}; } if (!VISTAS[tab]) tab = "p0";
      if (!D.visto) { D.visto = true; guardar(); } render();
    });
  }
  function cerrar() { if (el) { el.classList.remove("abierto"); document.body.classList.remove("con-doe"); } }

  window.DM_AK = { abrir: abrir, cerrar: cerrar, conectar: function (a) { app = a; },
    _t: { efectos: function (id) { return analisis(id); }, evalX: evalX, buscarOptimo: buscarOptimo, alias: alias, estado: function () { return D; }, cargar: cargar } };
})();
