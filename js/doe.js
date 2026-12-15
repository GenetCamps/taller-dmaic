/* Laboratorio de DOE · caso «La visera que suena» (termoformado, cliente Aurora)
   Green Belt: analiza el experimento ya corrido (16 corridas reales).
   Black Belt: diseña el experimento, lo corre en un simulador calibrado con los datos reales y lo analiza.
   Los datos reales NO están en el sitio: se leen del repositorio privado con la llave de la sesión
   (o de la carpeta local «privado/» al ensayar en la computadora del facilitador). */
(function () {
  var SY = window.DM_SYNC, app = null, el = null;
  var FAC = [], CFG = null;   // se llenan con el archivo de configuración privado
  var PARES = ["TP", "TM", "TS", "TB", "PM", "PS", "PB", "MS", "MB", "SB"];
  var T975 = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228, 11: 2.201, 12: 2.179, 13: 2.16, 14: 2.145, 15: 2.131, 16: 2.12, 20: 2.086, 25: 2.06, 30: 2.042 };
  var LSL = 0, USL = 0, OBJ = 0, SIG_PIEZA = 1, SIG_BLOQUE = 0, PENAL_NO_CORRIDO = 0, MIN_PIEZA = 4, ESPERA_MIN = 20, TURNO_H = 10;
  var corridas = null, modelo = null, D = {}, tab = "ctx", modo = "gb", ds = null, cargaMsg = "";

  /* ---------- Matemática ---------- */
  function t975(df) { if (df < 1) return Infinity; var k = Object.keys(T975).map(Number).sort(function (a, b) { return a - b; }); for (var i = 0; i < k.length; i++) if (df <= k[i]) return T975[k[i]]; return 1.96; }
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
  function mediana(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function rng(sem) { var a = sem >>> 0; return function () { a += 0x6D2B79F5; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function acotada(r) { return Math.max(-1.5, Math.min(1.5, normal(r))); }
  function normal(r) { var u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function media(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  function desv(a) { var m = media(a); return Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (a.length - 1)); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nomT(t) { return t.length === 1 ? FAC[idx(t)].nom : FAC[idx(t[0])].cor + " × " + FAC[idx(t[1])].cor; }
  function idx(l) { return "TPMSB".indexOf(l); }
  function col(x, t) { var v = 1; for (var i = 0; i < t.length; i++) v *= x[idx(t[i])]; return v; }
  function fila(x, terms) { return [1].concat(terms.map(function (t) { return col(x, t); })); }

  /* Ajuste por mínimos cuadrados sobre factores codificados −1/+1 */
  function ajustar(rows, terms) {
    var p = terms.length + 1, N = rows.length, A = rows.map(function (r) { return fila(r.x, terms); }), y = rows.map(function (r) { return r.y; });
    var AtA = [], Aty = [], i, j, k;
    for (i = 0; i < p; i++) { AtA[i] = []; Aty[i] = 0; for (j = 0; j < p; j++) { var s = 0; for (k = 0; k < N; k++) s += A[k][i] * A[k][j]; AtA[i][j] = s + (i === j ? 1e-9 : 0); } for (k = 0; k < N; k++) Aty[i] += A[k][i] * y[k]; }
    var b = resolver(AtA, Aty), yh = A.map(function (r) { return r.reduce(function (s, v, q) { return s + v * b[q]; }, 0); });
    var sse = 0, sst = 0, ym = media(y); for (k = 0; k < N; k++) { sse += (y[k] - yh[k]) * (y[k] - yh[k]); sst += (y[k] - ym) * (y[k] - ym); }
    var df = N - p, r2 = sst ? 1 - sse / sst : 1, r2a = df > 0 && sst ? 1 - (sse / df) / (sst / (N - 1)) : null, s = df > 0 ? Math.sqrt(sse / df) : null;
    var ef = terms.map(function (t, q) { return { t: t, v: 2 * b[q + 1] }; });
    var sig = {}, umbral = null, metodo = "";
    if (df > 0) { var se = 2 * s / Math.sqrt(N), tc = t975(df); umbral = tc * se; metodo = "prueba t (" + df + " g.l.)"; ef.forEach(function (e) { e.sig = Math.abs(e.v) > umbral; }); }
    else if (ef.length >= 6) {
      var ab = ef.map(function (e) { return Math.abs(e.v); }), s0 = 1.5 * mediana(ab), pse = 1.5 * mediana(ab.filter(function (a) { return a < 2.5 * s0; })), d = Math.max(1, Math.round(ef.length / 3));
      umbral = t975(d) * pse; metodo = "método de Lenth (PSE " + f1(pse) + ")"; ef.forEach(function (e) { e.sig = Math.abs(e.v) > umbral; });
    }
    return { terms: terms, b: b, ef: ef, r2: r2, r2a: r2a, s: s, df: df, N: N, p: p, umbral: umbral, metodo: metodo,
      pred: function (x) { var f = fila(x, terms); return f.reduce(function (a, v, q) { return a + v * b[q]; }, 0); } };
  }

  /* ---------- Datos del caso ---------- */
  function codigo(v, f) { return v === f.hi ? 1 : -1; }
  function parsear(txt) {
    var L = txt.trim().split(/\r?\n/).slice(1), out = [];
    L.forEach(function (l) { var c = l.split(","); if (c.length < 8) return; var r = { n: +c[0], bloque: c[1], T: +c[2], P: +c[3], M: +c[4], S: +c[5], B: +c[6], y: +c[7] };
      r.x = FAC.map(function (f) { return codigo(r[f.id], f); }); out.push(r); });
    return out;
  }
  function construirModelo() {
    var terms = ["T", "P", "M", "S", "B"].concat(PARES), A = corridas.map(function (r) { return fila(r.x, terms); }), y = corridas.map(function (r) { return r.y; });
    var b = resolver(A.map(function (r, i) { return r.slice(); }), y);   // 16 corridas, 16 parámetros: modelo saturado
    modelo = { terms: terms, b: b };
  }
  /* «Realidad» del simulador. En las 16 combinaciones corridas coincide con los promedios reales;
     en las otras 16 (por ejemplo el óptimo a 70 PSI) el valor baja PENAL_NO_CORRIDO (supuesto del curso). */
  function verdad(x) { var f = fila(x, modelo.terms), v = f.reduce(function (a, q, i) { return a + q * modelo.b[i]; }, 0), pr = x[0] * x[1] * x[2] * x[3] * x[4]; return v - (pr === -1 ? PENAL_NO_CORRIDO : 0); }
  function leerPrivado(nombre) {
    return SY.leerCaso("casos/termoformado-p1/" + (nombre === "doe_corridas.csv" ? "datos/" : "") + nombre).then(function (t) { if (t) return t; return fetch("privado/" + nombre, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; }); });
  }
  function aplicarCfg(c) {
    CFG = c; FAC = c.fac; LSL = c.spec.lsl; USL = c.spec.usl; OBJ = c.spec.obj; SIG_PIEZA = c.ruido.pieza; SIG_BLOQUE = c.ruido.bloque; PENAL_NO_CORRIDO = c.ruido.penal_no_corrido;
    MIN_PIEZA = c.tiempos.min_pieza; ESPERA_MIN = c.tiempos.espera_min; TURNO_H = c.tiempos.turno_h;
  }
  function cargarDatos() {
    if (corridas && CFG) return Promise.resolve(true);
    return Promise.all([leerPrivado("config.json"), leerPrivado("doe_corridas.csv")]).then(function (r) {
      if (!r[0] || !r[1]) { cargaMsg = "Los datos del caso no están disponibles. Abre el enlace de la sesión que te mandó el facilitador (los datos reales viven en un repositorio privado)."; return false; }
      try { aplicarCfg(JSON.parse(r[0])); } catch (e) { cargaMsg = "El archivo de configuración del caso está dañado."; return false; }
      corridas = parsear(r[1]); if (corridas.length !== 16) { cargaMsg = "El archivo del caso está incompleto."; corridas = null; return false; }
      construirModelo(); return true;
    });
  }

  /* ---------- Diseños y simulación (Black Belt) ---------- */
  function todos() { var o = []; for (var i = 0; i < 32; i++) o.push([0, 1, 2, 3, 4].map(function (b) { return (i >> b & 1) ? 1 : -1; })); return o; }
  function disenoDe(tipo) {
    var t = todos();
    if (tipo === "half") return t.filter(function (x) { return x[0] * x[1] * x[2] * x[3] * x[4] === 1; });
    if (tipo === "quarter") return t.filter(function (x) { return x[0] * x[1] * x[2] === 1 && x[1] * x[3] * x[4] === 1; });
    return t;
  }
  var INFO_DIS = {
    full: { nom: "Factorial completo 2⁵", res: "Sin confusión", txt: "32 corridas. Estima todos los efectos sin mezclarlos. Es lo más caro." },
    half: { nom: "Fracción ½ · 2⁵⁻¹ (resolución V)", res: "V", txt: "16 corridas. Efectos principales mezclados solo con interacciones de 4 factores y las de 2 factores con las de 3. Es el diseño que se usó en planta." },
    quarter: { nom: "Fracción ¼ · 2⁵⁻² (resolución III)", res: "III", txt: "8 corridas. Los efectos principales quedan mezclados con interacciones de 2 factores. Barato, pero arriesgado." }
  };
  function semilla(extra) { var s = SY.sesion(); return hash((s ? s.s : "local") + "|" + (app ? app.nombre() : "equipo") + "|" + (extra || "")); }
  function correrExperimento(cfg) {
    var base = disenoDe(cfg.tipo), r = rng(semilla("exp" + (D.intentos || 0)));
    var orden = base.map(function (x) { return x.slice(); });
    for (var i = orden.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = orden[i]; orden[i] = orden[j]; orden[j] = t; }
    if (cfg.orden === "bloques") orden.sort(function (a, b) { return a[0] - b[0]; });
    var setup = 0, rows = [], prevT = null, cambios = 0, offs = {}, sesgo = !cfg.espera;
    orden.forEach(function (x, q) {
      if (prevT === null || x[0] !== prevT) { setup++; if (prevT !== null) cambios++; offs[setup] = acotada(r) * SIG_BLOQUE + (sesgo ? -4 + acotada(r) * 8 : 0); prevT = x[0]; }
      var mu = verdad(x), pz = []; for (var k = 0; k < cfg.piezas; k++) pz.push(mu + offs[setup] + normal(r) * SIG_PIEZA);
      rows.push({ x: x, y: media(pz), piezas: pz, setup: setup, n: q + 1 });
    });
    var horas = (rows.length * cfg.piezas * MIN_PIEZA + (cfg.espera ? (cambios + 1) * ESPERA_MIN : 0)) / 60;
    return { rows: rows, cambios: cambios, horas: horas, piezas: rows.length * cfg.piezas };
  }

  /* ---------- Gráficas SVG ---------- */
  var C_ROJO = "#D42A2F", C_GRIS = "#8B929B", C_TINTA = "#1A1C1F", C_AZUL = "#174F80";
  function svgPareto(ef, umbral, metodo) {
    var L = ef.slice().sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); }), W = 680, rh = 26, H = 40 + L.length * rh, ml = 170, mx = Math.max.apply(null, L.map(function (e) { return Math.abs(e.v); }).concat([umbral || 0])) * 1.1 || 1;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="doe-svg" role="img" aria-label="Pareto de efectos">';
    L.forEach(function (e, i) {
      var y = 30 + i * rh, w = (W - ml - 60) * Math.abs(e.v) / mx;
      s += '<text x="' + (ml - 8) + '" y="' + (y + 14) + '" text-anchor="end" font-size="13" fill="' + C_TINTA + '">' + esc(nomT(e.t)) + "</text>" +
        '<rect x="' + ml + '" y="' + y + '" width="' + w + '" height="18" rx="3" fill="' + (e.sig ? C_ROJO : "#CDD3DA") + '"/>' +
        '<text x="' + (ml + w + 6) + '" y="' + (y + 14) + '" font-size="12" fill="' + C_TINTA + '">' + (e.v > 0 ? "+" : "−") + f1(Math.abs(e.v)) + "</text>";
    });
    if (umbral) { var xu = ml + (W - ml - 60) * umbral / mx; s += '<line x1="' + xu + '" x2="' + xu + '" y1="22" y2="' + (H - 8) + '" stroke="' + C_ROJO + '" stroke-width="2" stroke-dasharray="6 5"/><text x="' + xu + '" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="' + C_ROJO + '">límite ' + f1(umbral) + " · " + esc(metodo) + "</text>"; }
    return s + "</svg>";
  }
  function svgPrincipales(rows) {
    var ys = rows.map(function (r) { return r.y; }), lo = Math.min.apply(null, ys) - 4, hi = Math.max.apply(null, ys) + 4, gm = media(ys), W = 130, H = 190, s = '<div class="doe-fila">';
    FAC.forEach(function (f, i) {
      var a = rows.filter(function (r) { return r.x[i] < 0; }).map(function (r) { return r.y; }), b = rows.filter(function (r) { return r.x[i] > 0; }).map(function (r) { return r.y; });
      var ma = media(a), mb = media(b), Y = function (v) { return 24 + (H - 70) * (1 - (v - lo) / (hi - lo)); };
      s += '<div class="doe-mini"><svg viewBox="0 0 ' + W + " " + H + '" class="doe-svg"><line x1="12" x2="' + (W - 10) + '" y1="' + Y(gm) + '" y2="' + Y(gm) + '" stroke="#CDD3DA" stroke-dasharray="4 4"/>' +
        '<line x1="34" y1="' + Y(ma) + '" x2="96" y2="' + Y(mb) + '" stroke="' + C_TINTA + '" stroke-width="3"/><circle cx="34" cy="' + Y(ma) + '" r="6" fill="' + C_AZUL + '"/><circle cx="96" cy="' + Y(mb) + '" r="6" fill="' + C_ROJO + '"/>' +
        '<text x="34" y="' + (Y(ma) - 11) + '" text-anchor="middle" font-size="12">' + f1(ma) + '</text><text x="96" y="' + (Y(mb) - 11) + '" text-anchor="middle" font-size="12">' + f1(mb) + "</text>" +
        '<text x="34" y="' + (H - 30) + '" text-anchor="middle" font-size="11" fill="' + C_GRIS + '">' + f.lo + '</text><text x="96" y="' + (H - 30) + '" text-anchor="middle" font-size="11" fill="' + C_GRIS + '">' + f.hi + "</text>" +
        '<text x="65" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="700">' + f.cor + " (" + f.u + ")</text></svg></div>";
    });
    return s + "</div>";
  }
  function svgInteraccion(rows, par) {
    var i = idx(par[0]), j = idx(par[1]), ys = rows.map(function (r) { return r.y; }), lo = Math.min.apply(null, ys) - 4, hi = Math.max.apply(null, ys) + 4, W = 420, H = 260;
    function cel(a, b) { var v = rows.filter(function (r) { return r.x[i] === a && r.x[j] === b; }).map(function (r) { return r.y; }); return v.length ? media(v) : null; }
    var Y = function (v) { return 20 + (H - 80) * (1 - (v - lo) / (hi - lo)); }, s = '<svg viewBox="0 0 ' + W + " " + H + '" class="doe-svg">';
    [[-1, C_AZUL], [1, C_ROJO]].forEach(function (q) {
      var a = cel(-1, q[0]), b = cel(1, q[0]); if (a === null || b === null) return;
      s += '<line x1="90" y1="' + Y(a) + '" x2="320" y2="' + Y(b) + '" stroke="' + q[1] + '" stroke-width="3"/><circle cx="90" cy="' + Y(a) + '" r="5" fill="' + q[1] + '"/><circle cx="320" cy="' + Y(b) + '" r="5" fill="' + q[1] + '"/>' +
        '<text x="' + (q[0] < 0 ? 340 : 340) + '" y="' + (Y(b) + 4) + '" font-size="12" fill="' + q[1] + '">' + FAC[j].cor + " " + (q[0] < 0 ? FAC[j].lo : FAC[j].hi) + "</text>";
    });
    s += '<text x="90" y="' + (H - 40) + '" text-anchor="middle" font-size="12">' + FAC[i].lo + '</text><text x="320" y="' + (H - 40) + '" text-anchor="middle" font-size="12">' + FAC[i].hi + '</text><text x="205" y="' + (H - 16) + '" text-anchor="middle" font-size="13" font-weight="700">' + FAC[i].nom + " (" + FAC[i].u + ")</text></svg>";
    return s;
  }
  function svgHist(v, media_) {
    var W = 520, H = 200, lo = Math.min.apply(null, v.concat([LSL - 5])), hi = Math.max.apply(null, v.concat([USL + 5])), nb = 14, bw = (hi - lo) / nb, cnt = []; for (var i = 0; i < nb; i++) cnt.push(0);
    v.forEach(function (a) { cnt[Math.min(nb - 1, Math.floor((a - lo) / bw))]++; });
    var mx = Math.max.apply(null, cnt), X = function (a) { return 20 + (W - 40) * (a - lo) / (hi - lo); }, s = '<svg viewBox="0 0 ' + W + " " + H + '" class="doe-svg">';
    cnt.forEach(function (c, k) { var h = (H - 60) * c / mx; s += '<rect x="' + (X(lo + k * bw) + 1) + '" y="' + (H - 30 - h) + '" width="' + ((W - 40) / nb - 2) + '" height="' + h + '" fill="' + C_GRIS + '"/>'; });
    [[LSL, "LSL " + LSL], [USL, "USL " + USL], [OBJ, "≥ " + OBJ]].forEach(function (q) { s += '<line x1="' + X(q[0]) + '" x2="' + X(q[0]) + '" y1="14" y2="' + (H - 30) + '" stroke="' + (q[0] === OBJ ? "#2E9461" : C_ROJO) + '" stroke-width="2" stroke-dasharray="5 4"/><text x="' + X(q[0]) + '" y="11" text-anchor="middle" font-size="11" fill="' + (q[0] === OBJ ? "#2E9461" : C_ROJO) + '">' + q[1] + "</text>"; });
    s += '<line x1="' + X(media_) + '" x2="' + X(media_) + '" y1="22" y2="' + (H - 30) + '" stroke="' + C_TINTA + '" stroke-width="3"/><text x="' + X(media_) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="12" font-weight="700">media ' + f1(media_) + " N</text>";
    return s + "</svg>";
  }

  /* ---------- Preguntas ---------- */
  function preguntas() {
    var q = (CFG && CFG.q ? CFG.q : []).slice();
    if (modo === "bb") {
      var res = INFO_DIS[D.dis ? D.dis.tipo : "half"].res;
      q.push({ id: "b1", t: "El diseño que elegiste tiene resolución…", o: ["Sin confusión (completo)", "V", "III", "II"], c: ["Sin confusión", "V", "III"].indexOf(res) < 0 ? 0 : (res === "Sin confusión" ? 0 : res === "V" ? 1 : 2), e: "Completo: sin confusión. Resolución V: efectos principales y de 2 factores no se mezclan entre sí. Resolución III: los principales se mezclan con los de 2 factores." },
        { id: "b2", t: "¿Por qué este experimento es un diseño split-plot?", o: ["Porque la temperatura es difícil de cambiar (hay que esperar ~20 min a que estabilice) y se agrupa en bloques", "Porque la presión es fija", "Porque las piezas son de dos lados (LH y RH)"], c: 0, e: "Un factor difícil de cambiar se agrupa y por eso hay dos fuentes de error: la del bloque de temperatura y la de cada pieza." },
        { id: "b3", t: "En una fracción de resolución III, un efecto principal puede estar confundido con…", o: ["Una interacción de dos factores", "Otro efecto principal", "Nada: nunca hay confusión"], c: 0, e: "Por eso, si el óptimo se decide con una resolución III, hay que confirmar o ampliar el diseño." });
    }
    return q;
  }

  /* ---------- Interfaz ---------- */
  function guardar() { if (app) { app.estado().doe = D; app.guardar(); } }
  function $(s) { return el.querySelector(s); }
  var TABS_GB = [["ctx", "Contexto"], ["dat", "Corridas"], ["efe", "Efectos"], ["int", "Interacciones"], ["opt", "Óptimo"], ["con", "Confirmación"], ["pre", "Preguntas"]];
  var TABS_BB = [["ctx", "Contexto"], ["dis", "Diseño"], ["dat", "Ejecución"], ["efe", "Efectos"], ["int", "Interacciones"], ["opt", "Modelo y óptimo"], ["con", "Confirmación"], ["pre", "Preguntas"]];
  function activos() { return modo === "bb" ? (ds ? ds.rows : null) : corridas; }
  function termsDe() { return (modo === "bb" && D.dis && D.dis.tipo === "quarter") ? ["T", "P", "M", "S", "B"] : ["T", "P", "M", "S", "B"].concat(PARES); }
  /* Modelo inicial: los efectos grandes (≥ 1/3 del mayor) y, por jerarquía, los factores que forman sus interacciones. */
  function reducido(aj) {
    var mx = Math.max.apply(null, aj.ef.map(function (e) { return Math.abs(e.v); })), r = {};
    aj.ef.forEach(function (e) { if (Math.abs(e.v) >= mx / 3 - 0.05) { r[e.t] = 1; e.t.split("").forEach(function (l) { r[l] = 1; }); } });
    var o = ["T", "P", "M", "S", "B"].concat(PARES).filter(function (t) { return r[t]; });
    return o.length ? o : ["M", "T", "S"];
  }

  function pintarTabs() {
    var T = modo === "bb" ? TABS_BB : TABS_GB;
    $(".doe-tabs").innerHTML = T.map(function (t) { return '<button data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + "</button>"; }).join("");
    el.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
  }
  function render() {
    pintarTabs(); var c = $(".doe-cuerpo"), rows = activos();
    if (tab === "ctx") c.innerHTML = vCtx();
    else if (tab === "dis") c.innerHTML = vDis();
    else if (!rows) c.innerHTML = '<div class="doe-aviso"><h3>Todavía no hay datos</h3><p>Primero diseña y corre el experimento en la pestaña «Diseño».</p></div>';
    else if (tab === "dat") c.innerHTML = vDat(rows);
    else if (tab === "efe") c.innerHTML = vEfe(rows);
    else if (tab === "int") c.innerHTML = vInt(rows);
    else if (tab === "opt") c.innerHTML = vOpt(rows);
    else if (tab === "con") c.innerHTML = vCon(rows);
    else if (tab === "pre") c.innerHTML = vPre();
    enlazar();
  }
  function vCtx() {
    return '<div class="doe-ctx">' + (CFG ? CFG.ctx_html : "") +
      '<table class="t"><thead><tr><th>Factor</th><th>Nivel bajo</th><th>Nivel alto</th></tr></thead><tbody>' + FAC.map(function (f) { return "<tr><th>" + f.nom + "</th><td>" + f.lo + " " + f.u + "</td><td>" + f.hi + " " + f.u + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<p class="ayuda">Es una simulación del curso calibrada con datos reales de Daimay. Donde el proyecto no tiene un dato (por ejemplo, el resultado de una corrida de confirmación), el simulador usa un valor supuesto y lo dice.</p>' +
      (modo === "gb" ? "<p><b>Tu reto (Green Belt):</b> interpretar las 16 corridas que ya se hicieron, decidir qué factores importan y qué combinación probar.</p>" : "<p><b>Tu reto (Black Belt):</b> diseñar el experimento con un presupuesto de tiempo, correrlo y analizarlo. Cuidado con la temperatura: cada cambio exige esperar a que estabilice.</p>") + "</div>";
  }
  function vDis() {
    var d = D.dis || { tipo: "half", piezas: 3, orden: "bloques", espera: true };
    var h = '<div class="doe-form"><h3>Diseña el experimento</h3><p class="ayuda">Tienes un turno de ' + TURNO_H + " h. Cada pieza toma " + MIN_PIEZA + " min y cada cambio de temperatura exige " + ESPERA_MIN + " min de estabilización.</p>";
    h += '<fieldset><legend>Tipo de diseño</legend>' + ["full", "half", "quarter"].map(function (t) { return '<label class="opcion"><input type="radio" name="d-tipo" value="' + t + '"' + (d.tipo === t ? " checked" : "") + "> <b>" + INFO_DIS[t].nom + "</b><small>" + INFO_DIS[t].txt + "</small></label>"; }).join("") + "</fieldset>";
    h += '<fieldset><legend>Piezas por corrida</legend>' + [1, 2, 3].map(function (n) { return '<label class="opcion corta"><input type="radio" name="d-pz" value="' + n + '"' + (d.piezas === n ? " checked" : "") + "> " + n + "</label>"; }).join("") + "</fieldset>";
    h += '<fieldset><legend>Orden de las corridas</legend><label class="opcion"><input type="radio" name="d-ord" value="bloques"' + (d.orden === "bloques" ? " checked" : "") + "> <b>Agrupar por temperatura</b> (split-plot)<small>Se cambia la temperatura una sola vez. El orden dentro de cada bloque es al azar.</small></label>" +
      '<label class="opcion"><input type="radio" name="d-ord" value="azar"' + (d.orden === "azar" ? " checked" : "") + "> <b>Todo al azar</b><small>Más «puro», pero la temperatura cambia muchas veces.</small></label></fieldset>";
    h += '<fieldset><legend>Estabilización</legend><label class="opcion"><input type="checkbox" id="d-esp"' + (d.espera ? " checked" : "") + "> <b>Esperar " + ESPERA_MIN + " min</b> tras cada cambio de temperatura<small>Si no esperas ahorras tiempo, pero la temperatura real de la nervadura no es la que crees.</small></label></fieldset>";
    var base = disenoDe(d.tipo), hrs = (base.length * d.piezas * MIN_PIEZA + (d.espera ? (d.orden === "bloques" ? 1 : Math.round(base.length / 2)) * ESPERA_MIN : 0)) / 60;
    h += '<div class="doe-resumen">' + base.length + " corridas · " + (base.length * d.piezas) + " piezas · ≈ " + f1(hrs) + " h " + (hrs > TURNO_H ? '<b class="mal">· no cabe en el turno</b>' : '<b class="ok">· cabe en el turno</b>') + '</div><div class="acciones"><button class="btn prim" id="d-run">' + (ds ? "Volver a correr" : "Correr el experimento") + "</button></div></div>";
    return h;
  }
  function vDat(rows) {
    var h = "<h3>" + (modo === "gb" ? "Las 16 corridas que se hicieron en planta" : "Tu experimento ejecutado") + "</h3>";
    if (modo === "bb" && ds) h += '<p class="doe-resumen">' + ds.rows.length + " corridas · " + ds.piezas + " piezas · " + f1(ds.horas) + " h · " + ds.cambios + (ds.cambios === 1 ? " cambio" : " cambios") + " de temperatura " + (ds.horas > TURNO_H ? '<b class="mal">· excede el turno de ' + TURNO_H + " h</b>" : "") + (D.dis && !D.dis.espera ? '<b class="mal"> · sin estabilización: la temperatura real no es confiable</b>' : "") + "</p>";
    h += '<div class="tabla-scroll"><table class="t doe-tabla"><thead><tr><th>#</th>' + FAC.map(function (f) { return "<th>" + f.cor + "<br><small>" + f.u + "</small></th>"; }).join("") + "<th>Resistencia (N)</th></tr></thead><tbody>";
    rows.forEach(function (r, i) { h += "<tr><td>" + (r.n || i + 1) + "</td>" + FAC.map(function (f, k) { return "<td>" + (r.x[k] > 0 ? f.hi : f.lo) + "</td>"; }).join("") + "<td><b>" + f1(r.y) + "</b></td></tr>"; });
    return h + "</tbody></table></div>";
  }
  function vEfe(rows) {
    var aj = ajustar(rows, termsDe()), h = "<h3>¿Qué factores mueven la resistencia?</h3>" + svgPareto(aj.ef, aj.umbral, aj.metodo);
    h += '<p class="ayuda">Barras rojas: el efecto supera el límite (' + esc(aj.metodo || "sin referencia de ruido") + "). Un efecto negativo significa que subir el factor baja la resistencia.</p><h4>Efectos principales</h4>" + svgPrincipales(rows);
    return h;
  }
  function vInt(rows) {
    var par = D.par || "PB", aj = ajustar(rows, termsDe()), h = "<h3>Interacciones</h3>";
    if (termsDe().length < 15) return h + '<div class="doe-aviso"><p>Este diseño (resolución III) no permite separar las interacciones: están mezcladas con los efectos principales.</p></div>';
    h += '<label class="campo">Elige un par de factores <select id="i-par">' + PARES.map(function (p) { return '<option value="' + p + '"' + (p === par ? " selected" : "") + ">" + nomT(p) + "</option>"; }).join("") + "</select></label>" + svgInteraccion(rows, par);
    var e = aj.ef.filter(function (x) { return x.t === par; })[0];
    h += '<p>Efecto de la interacción: <b>' + (e.v > 0 ? "+" : "−") + f1(Math.abs(e.v)) + " N</b> " + (e.sig ? "(supera el límite)" : "(no supera el límite: dentro del ruido)") + ".</p><p class='ayuda'>Líneas que se cruzan o no son paralelas indican interacción: el efecto de un factor depende del nivel del otro.</p>";
    return h;
  }
  function modeloActual(rows) { var base = ajustar(rows, termsDe()); var t = D.modelo && D.modelo.length ? D.modelo : reducido(base); var ok = t.filter(function (x) { return base.terms.indexOf(x) >= 0; }); return ajustar(rows, ok.length ? ok : ["M", "T", "S"]); }
  function mejor(aj) { var b = null; todos().forEach(function (x) { var v = aj.pred(x); if (!b || v > b.v + 0.5 || (Math.abs(v - b.v) <= 0.5 && x[4] < b.x[4] && v >= b.v - 0.5)) b = { x: x, v: v }; }); return b; }
  function piMitad(aj) { return aj.df > 0 ? t975(aj.df) * aj.s * Math.sqrt(1 + aj.p / aj.N) : 12; }
  function vOpt(rows) {
    var base = ajustar(rows, termsDe()), aj = modeloActual(rows), x = D.x || mejor(aj).x, v = aj.pred(x), pi = piMitad(aj), ymax = Math.max.apply(null, rows.map(function (r) { return r.y; }));
    var corrido = rows.some(function (r) { return r.x.join() === x.join(); }), extra = v > ymax + 1 && !corrido;
    var h = "<h3>Modelo y óptimo</h3><p class='ayuda'>Marca los términos que dejas en el modelo (reducirlo ayuda a no ajustar ruido).</p><div class='doe-terms'>" +
      base.terms.map(function (t) { var e = base.ef.filter(function (q) { return q.t === t; })[0]; return '<label class="chk"><input type="checkbox" data-term="' + t + '"' + (aj.terms.indexOf(t) >= 0 ? " checked" : "") + "> " + esc(nomT(t)) + " <small>" + (e.v > 0 ? "+" : "−") + f1(Math.abs(e.v)) + (e.sig ? " ●" : "") + "</small></label>"; }).join("") + "</div>";
    h += '<p class="doe-resumen">R² = ' + f1(aj.r2 * 100) + "%" + (aj.r2a !== null ? " · R² ajustado = " + f1(aj.r2a * 100) + "%" : "") + (aj.s ? " · s = " + f1(aj.s) + " N" : "") + "</p>";
    h += '<div class="doe-sel">' + FAC.map(function (f, i) { return '<label>' + f.nom + '<select data-f="' + i + '"><option value="-1"' + (x[i] < 0 ? " selected" : "") + ">" + f.lo + " " + f.u + '</option><option value="1"' + (x[i] > 0 ? " selected" : "") + ">" + f.hi + " " + f.u + "</option></select></label>"; }).join("") + "</div>";
    h += '<div class="doe-pred"><span>Predicción</span><b>' + f1(v) + ' N</b><small>intervalo ' + f1(v - pi) + " – " + f1(v + pi) + " N</small></div>";
    h += corrido ? '<p class="ok">Esta combinación sí se corrió en el experimento.</p>' : '<p class="mal"><b>Esta combinación nunca se corrió.</b> ' + (extra ? "Además la predicción (" + f1(v) + " N) supera lo mejor observado (" + f1(ymax) + " N): es una <b>extrapolación</b>." : "Es una predicción, no una medición.") + "</p>";
    h += '<div class="acciones"><button class="btn" id="o-mejor">Usar el óptimo del modelo</button><button class="btn prim" id="o-conf">Ir a confirmar con piezas reales</button></div>';
    return h;
  }
  function vCon(rows) {
    var aj = modeloActual(rows), x = D.x || mejor(aj).x, pi = piMitad(aj), v = aj.pred(x), r = D.conf;
    var h = "<h3>Corrida de confirmación (30 piezas)</h3><p>Se corre la combinación: " + FAC.map(function (f, i) { return "<b>" + f.cor + "</b> " + (x[i] > 0 ? f.hi : f.lo) + " " + f.u; }).join(" · ") + ".</p><p>Predicción: <b>" + f1(v) + " N</b> (intervalo " + f1(v - pi) + " – " + f1(v + pi) + " N).</p>";
    h += '<div class="acciones"><button class="btn prim" id="c-run">' + (r ? "Volver a correr" : "Correr 30 piezas") + "</button></div>";
    if (r && r.x.join() === x.join()) {
      var dentro = r.media >= v - pi && r.media <= v + pi, cpk = Math.min(USL - r.media, r.media - LSL) / (3 * r.sd);
      h += svgHist(r.v, r.media) + '<div class="doe-resumen">media ' + f1(r.media) + " N · desv. " + f1(r.sd) + " N · IC 95%: " + f1(r.ic[0]) + " – " + f1(r.ic[1]) + " N · Cpk = " + cpk.toFixed(2) + "</div><ul class='doe-ver'>" +
        "<li class='" + (r.media >= OBJ ? "ok" : "mal") + "'>" + (r.media >= OBJ ? "✓" : "✗") + " Resistencia media " + (r.media >= OBJ ? "cumple" : "NO cumple") + " el objetivo de ≥ " + OBJ + " N</li>" +
        "<li class='" + (dentro ? "ok" : "mal") + "'>" + (dentro ? "✓" : "✗") + " La media " + (dentro ? "cae" : "NO cae") + " dentro del intervalo de predicción</li>" +
        "<li class='" + (r.media < v - 3 ? "mal" : "ok") + "'>" + (r.media < v - 3 ? "• La predicción puntual fue optimista: la media real quedó " + f1(v - r.media) + " N abajo." : "• La predicción puntual estuvo cerca de lo real.") + "</li>" +
        "<li class='" + (cpk >= 1.33 ? "ok" : "mal") + "'>" + (cpk >= 1.33 ? "✓" : "✗") + " Capacidad (Cpk " + cpk.toFixed(2) + ") " + (cpk >= 1.33 ? "cumple" : "NO alcanza") + " el objetivo de 1.33" + (cpk < 1.33 && r.media >= OBJ ? ": la media está bien, falta reducir la variación" : "") + "</li></ul>" +
        '<p class="ayuda">Valor simulado del curso: la corrida de confirmación real del proyecto aún no existe. Cuando haya datos reales se sustituye este supuesto.</p>';
    }
    return h;
  }
  function vPre() {
    var h = "<h3>Preguntas de comprensión</h3>", ok = 0, tot = 0;
    preguntas().forEach(function (q) {
      var r = (D.resp || {})[q.id]; tot++; if (r === q.c) ok++;
      h += '<div class="doe-q"><p><b>' + esc(q.t) + "</b></p>" + q.o.map(function (o, i) { return '<label class="opcion corta ' + (r !== undefined ? (i === q.c ? "bien" : (i === r ? "mal" : "")) : "") + '"><input type="radio" name="' + q.id + '" value="' + i + '"' + (r === i ? " checked" : "") + (r !== undefined ? " disabled" : "") + "> " + esc(o) + "</label>"; }).join("") + (r !== undefined ? '<p class="doe-exp ' + (r === q.c ? "ok" : "mal") + '">' + (r === q.c ? "✓ " : "✗ ") + esc(q.e) + "</p>" : "") + "</div>";
    });
    return h + '<p class="doe-resumen">' + ok + " de " + tot + " correctas</p>";
  }

  function enlazar() {
    var c = $(".doe-cuerpo");
    c.querySelectorAll('input[name="d-tipo"],input[name="d-pz"],input[name="d-ord"],#d-esp').forEach(function (i) { i.onchange = function () {
      var d = D.dis || { tipo: "half", piezas: 3, orden: "bloques", espera: true };
      d.tipo = (c.querySelector('input[name="d-tipo"]:checked') || {}).value || d.tipo; d.piezas = +((c.querySelector('input[name="d-pz"]:checked') || {}).value || d.piezas);
      d.orden = (c.querySelector('input[name="d-ord"]:checked') || {}).value || d.orden; d.espera = c.querySelector("#d-esp").checked; D.dis = d; guardar(); render(); }; });
    var run = c.querySelector("#d-run"); if (run) run.onclick = function () { D.dis = D.dis || { tipo: "half", piezas: 3, orden: "bloques", espera: true }; D.intentos = (D.intentos || 0) + 1; ds = correrExperimento(D.dis); D.x = null; D.modelo = null; D.conf = null; D.resumen = { corridas: ds.rows.length, horas: f1(ds.horas), tipo: D.dis.tipo }; guardar(); tab = "dat"; render(); };
    var par = c.querySelector("#i-par"); if (par) par.onchange = function () { D.par = par.value; guardar(); render(); };
    c.querySelectorAll("[data-term]").forEach(function (i) { i.onchange = function () { var t = [].slice.call(c.querySelectorAll("[data-term]")).filter(function (q) { return q.checked; }).map(function (q) { return q.dataset.term; }); D.modelo = t; D.x = null; guardar(); render(); }; });
    c.querySelectorAll("[data-f]").forEach(function (s) { s.onchange = function () { var x = (D.x || mejor(modeloActual(activos())).x).slice(); x[+s.dataset.f] = +s.value; D.x = x; D.conf = null; guardar(); render(); }; });
    var om = c.querySelector("#o-mejor"); if (om) om.onclick = function () { D.x = mejor(modeloActual(activos())).x; D.conf = null; guardar(); render(); };
    var oc = c.querySelector("#o-conf"); if (oc) oc.onclick = function () { if (!D.x) D.x = mejor(modeloActual(activos())).x; tab = "con"; render(); };
    var cr = c.querySelector("#c-run"); if (cr) cr.onclick = function () {
      var x = D.x || mejor(modeloActual(activos())).x; D.nconf = (D.nconf || 0) + 1; var r = rng(semilla("conf" + D.nconf)), mu = verdad(x), off = acotada(r) * SIG_BLOQUE, v = []; for (var i = 0; i < 30; i++) v.push(mu + off + normal(r) * SIG_PIEZA);
      var m = media(v), sd = desv(v), h = t975(29) * sd / Math.sqrt(30); D.x = x; D.conf = { x: x, v: v, media: m, sd: sd, ic: [m - h, m + h] }; guardar(); render(); };
    c.querySelectorAll(".doe-q input").forEach(function (i) { i.onchange = function () { D.resp = D.resp || {}; D.aciertos = D.aciertos || {}; D.resp[i.name] = +i.value; var q = preguntas().filter(function (z) { return z.id === i.name; })[0]; D.aciertos[i.name] = !!q && +i.value === q.c; guardar(); render(); }; });
  }

  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "doe"; el.className = "doe"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Laboratorio de DOE");
    el.innerHTML = '<header class="doe-barra"><img src="img/daimay_blanco.png" alt="DAIMAY" class="barra-logo"><b>Laboratorio de DOE</b><span class="doe-modo"></span><div class="v-acc"><button class="btn chico" data-a="modo">Cambiar de nivel</button><button class="btn chico" data-a="x">Cerrar</button></div></header>' +
      '<nav class="doe-tabs" aria-label="Pasos"></nav><div class="doe-cuerpo"></div>';
    document.body.appendChild(el);
    $('[data-a="x"]').onclick = cerrar; $('[data-a="modo"]').onclick = elegir;
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("abierto")) cerrar(); });
  }
  function elegir() {
    $(".doe-tabs").innerHTML = ""; $(".doe-modo").textContent = "";
    $(".doe-cuerpo").innerHTML = '<div class="doe-elegir"><h2>¿Con qué nivel entras?</h2><button class="doe-card" data-m="gb"><b>Green Belt</b><span>Analiza el experimento que ya se corrió en planta: efectos, interacciones, óptimo y confirmación.</span></button><button class="doe-card" data-m="bb"><b>Black Belt</b><span>Diseña el experimento, córrelo con restricciones de tiempo y temperatura, analízalo y confirma.</span></button></div>';
    el.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { modo = b.dataset.m; D.modo = modo; tab = "ctx"; guardar(); $(".doe-modo").textContent = modo === "gb" ? "Green Belt" : "Black Belt"; render(); }; });
  }
  function abrir() {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-doe");
    D = (app && app.estado().doe) || {}; modo = D.modo || "gb"; ds = null;
    $(".doe-cuerpo").innerHTML = '<p class="v-vacio">Cargando el caso…</p>';
    cargarDatos().then(function (ok) {
      if (!ok) { $(".doe-cuerpo").innerHTML = '<div class="doe-aviso"><h3>No se pudo abrir el caso</h3><p>' + esc(cargaMsg) + "</p></div>"; return; }
      if (D.modo) { $(".doe-modo").textContent = modo === "gb" ? "Green Belt" : "Black Belt"; tab = "ctx"; render(); } else elegir();
    });
  }
  function cerrar() { if (el) { el.classList.remove("abierto"); document.body.classList.remove("con-doe"); } }

  window.DM_DOE = { abrir: abrir, cerrar: cerrar, conectar: function (a) { app = a; },
    _t: { ajustar: ajustar, parsear: parsear, correr: correrExperimento, setCorridas: function (t) { corridas = parsear(t); construirModelo(); }, verdad: verdad, disenoDe: disenoDe, rng: rng, mejor: mejor } };
})();
