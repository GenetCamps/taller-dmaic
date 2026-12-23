/* La sala como maqueta: un camino de siete losas por mesa, sobre su base, y un pedestal al final con el nombre del nivel.
   Los sólidos son SVG en proyección axonométrica; encima van botones de verdad con la misma inclinación, así que el teclado,
   el lector de pantalla y la letra funcionan como en cualquier página. Sin WebGL.
   Se actualiza losa por losa: no se vuelve a armar cuando llegan datos, y así no se pierde el foco ni la animación del equipo.
   Se cuelga de DM_TAB.maqueta. */
(function () {
  "use strict";
  var D = window.DM_TAB, TB = window.DM_TB, RG = window.DM_REG, T = D.T, esc = TB.esc, $ = TB.$, $$ = TB.$$;
  var U = 100, CX = 0.982, SX = 0.146, CZ = -0.191, SZ = 0.752, SY = -0.643; /* giro de 11 grados, vista a 50 */
  var ALTO = { pendiente: 0.05, curso: 0.16, sellado: 0.2, devuelto: 0.16, pidio: 0.3 }, NIVEL = { yellow: "Yellow", green: "Green", black: "Black" };
  var X0 = 0.1, PASO = 1.05, LOSA = 0.98, PX = X0 + 7 * PASO + 0.06, PED = 1.12, LARGO = PX + PED + 0.1, CARRIL = 0.52;
  var firma = "", filas = {}, encaje = "", foco = null, puesto = false, carril = "";

  function P(x, z, y) { return [(x * CX + z * CZ) * U, (x * SX + z * SZ + (y || 0) * SY) * U]; }
  function pts(l) { return l.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
  function matriz(x, z, y) { var p = P(x, z, y); return "matrix(" + [CX, SX, CZ, SZ, p[0].toFixed(1), p[1].toFixed(1)].join(",") + ")"; }
  /* Una caja: tapa, frente y costado derecho, que son las tres caras que se ven */
  function caja(x, z, y, w, d, h, c) {
    var a = y + h;
    return '<g class="' + c + '"><polygon class="fr" points="' + pts([P(x, z + d, a), P(x + w, z + d, a), P(x + w, z + d, y), P(x, z + d, y)]) + '"/><polygon class="co" points="' + pts([P(x + w, z, a), P(x + w, z + d, a), P(x + w, z + d, y), P(x + w, z, y)]) +
      '"/><polygon class="ta" points="' + pts([P(x, z, a), P(x + w, z, a), P(x + w, z + d, a), P(x, z + d, a)]) + '"/></g>';
  }
  function hueco(x, z, y, w, d) { return '<polygon class="hu" points="' + pts([P(x, z, y), P(x + w, z, y), P(x + w, z + d, y), P(x, z + d, y)]) + '"/>'; }
  /* Medidas de una fila. Con más de cuatro mesas las losas se hacen menos profundas para que quepan todas. */
  function medidas(n) { return n > 4 ? { d: 0.62, zp: 0.7, p: 0.32, b: 1.05, paso: 1.17, denso: true } : { d: 0.78, zp: 0.88, p: 0.36, b: 1.28, paso: 1.5 }; }

  /* ---------- El equipo: figuras de escala, una por persona ---------- */
  function figuras(n) {
    var L = [[0.13, 0.36], [0.3, 0.27], [0.44, 0.38], [0.6, 0.29], [0.22, 0.47], [0.52, 0.48]].slice(0, Math.max(1, Math.min(6, n || 1))), h = "";
    L.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) {
      var p = P(q[0], q[1], 0);
      h += '<g transform="translate(' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')"><ellipse class="so" cx="2" cy="0" rx="11" ry="4.5"/><path class="cu" d="M-7.5 -1Q-8.5 -20 -6.5 -25Q-5 -30 0 -30Q5 -30 6.5 -25Q8.5 -20 7.5 -1Q0 3 -7.5 -1Z"/><path class="lu" d="M-7.5 -1Q-8.5 -20 -6.5 -25Q-5 -30 0 -30Q-3 -26 -3 -18L-3 .6Q-5.5 .2 -7.5 -1Z"/><circle class="ca" cx="0" cy="-36.5" r="6.6"/></g>';
    });
    return h;
  }
  /* En qué losa está parada: su etapa si no está sellada; si no, lo que le falte; con los siete, en el pedestal. */
  function donde(m) {
    if (D.cert && D.cert.certificada(m)) return 7;
    var i = RG.SELLOS.indexOf(m.etapa), no = function (s) { return s.estado !== "sellado"; };
    if (i >= 0 && no(m.sellos[i])) return i;
    for (var k = 0; k < 7; k++) if (no(m.sellos[k])) return k;
    return 7;
  }
  var SIMBOLO = {
    sellado: '<path d="M5 16l7 7L26 8" fill="none" stroke="currentColor" stroke-width="5"/>',
    pidio: '<path d="M16 4v14" stroke="currentColor" stroke-width="5.4"/><circle cx="16" cy="26" r="3.3" fill="currentColor"/>',
    devuelto: '<path d="M7 25h12a7 7 0 000-14H8" fill="none" stroke="currentColor" stroke-width="4.4"/><path d="M13.5 4.5L6.5 11l7 6.5" fill="none" stroke="currentColor" stroke-width="4.4"/>',
    curso: '<circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="16" cy="16" r="3.6" fill="currentColor"/>'
  };
  function simbolo(e) { return SIMBOLO[e] ? '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' + SIMBOLO[e] + "</svg>" : ""; }

  /* ---------- Armar y actualizar ---------- */
  function fija(o, k, v, el, como) {
    if (o[k] === v) return; o[k] = v;
    if (como === "html") el.innerHTML = v; else if (como === "t") el.style.transform = v; else if (v === null) el.removeAttribute(como); else el.setAttribute(como === "clase" ? "class" : como, v);
  }
  function armar(L, M, fantasma) {
    var mq = $("#mq"); filas = {}; carril = "";
    mq.innerHTML = '<svg class="mq-s" aria-hidden="true"><g id="mq-carril"></g></svg><div class="mq-ahora" aria-hidden="true" hidden>Ahora</div>' + L.map(function (m, i) {
      var z = i * M.paso, a = esc(m.arch);
      var s = '<div class="mq-fila" role="group" aria-label="' + esc(m.nombre) + '"><svg class="mq-s" aria-hidden="true" focusable="false"><polygon class="sb" points="' + pts([P(0.05, z + 0.1), P(LARGO + 0.16, z + 0.1), P(LARGO + 0.16, z + M.b + 0.16), P(0.05, z + M.b + 0.16)]) + '"/>' +
        caja(0, z, 0, LARGO, M.b, 0.12, "ba " + (fantasma ? "gris" : esc(m.caso))) + [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { return '<g data-g="' + k + '"></g>'; }).join("") + "</svg>";
      if (fantasma) return s + "</div>";
      s += '<button type="button" class="mq-placa" data-a="mesa" data-mesa="' + a + '" data-col="-1" tabindex="-1" style="width:' + (LARGO - 0.3) * U + "px;height:" + M.p * U + "px;transform:" + matriz(0.15, z + M.zp, 0.12) + '"></button>';
      s += RG.SELLOS.map(function (id, k) { return '<button type="button" data-a="sello" data-mesa="' + a + '" data-sello="' + id + '" data-col="' + k + '" tabindex="-1" style="width:' + LOSA * U + "px;height:" + M.d * U + 'px"></button>'; }).join("");
      return s + '<div class="mq-ped" aria-hidden="true" style="width:' + PED * U + "px;height:" + M.d * U + 'px"></div><button type="button" class="mq-eq" data-a="mesa" data-mesa="' + a + '" tabindex="-1" aria-hidden="true"><svg class="mq-s" focusable="false"></svg></button></div>';
    }).join("");
    $$(".mq-fila", mq).forEach(function (el, i) { filas[L[i].arch] = { el: el, v: {} }; });
  }
  function pintarFila(m, i, M, fantasma) {
    var F = filas[m.arch], v = F.v, el = F.el, z = i * M.paso, ahora = Date.now(), nivel = NIVEL[m.caso] || m.caso, B = 0.12, k, x, zt = z + 0.07;
    var cert = !fantasma && !!D.cert && D.cert.certificada(m), aqui = fantasma ? -1 : donde(m), altoPed = cert ? 0.3 : 0.05;
    for (k = 0; k < 7; k++) {
      var g = $('[data-g="' + k + '"]', el); x = X0 + k * PASO;
      if (fantasma) { fija(v, "g" + k, caja(x, zt, B, LOSA, M.d, 0.05, "lo pendiente"), g, "html"); continue; }
      var s = m.sellos[k], h = ALTO[s.estado], sel = !!T.sel && T.sel.arch === m.arch && T.sel.sello === s.id, b = $('[data-col="' + k + '"]', el);
      var rec = T.recien[m.arch + "|" + s.id] && ahora - T.recien[m.arch + "|" + s.id] < 1600;
      fija(v, "g" + k, caja(x, zt, B, LOSA, M.d, h, "lo " + s.estado) + (s.estado === "pendiente" ? hueco(x + 0.08, zt + 0.08, B + h, LOSA - 0.16, M.d - 0.16) : ""), g, "html");
      fija(v, "gc" + k, rec ? "nuevo" : "", g, "clase");
      var et = m.nombre + ", " + RG.NOMBRES[s.id] + ": " + RG.ESTADOS[s.estado].toLowerCase() + (s.explicaNombre && s.estado !== "pendiente" && s.estado !== "curso" ? ". Lo explica " + s.explicaNombre : "") + (s.llega ? ". La mesa todavía no lo recibe" : "") + (k === aqui ? ". Aquí está la mesa" : "");
      fija(v, "t" + k, matriz(x, zt, B + h), b, "t");
      fija(v, "c" + k, "mq-losa " + s.estado + (sel ? " elegido" : "") + (s.llega ? " llega" : ""), b, "clase");
      fija(v, "a" + k, et, b, "aria-label");
      fija(v, "ti" + k, s.llega ? "Enviado. La mesa todavía no lo recibe" : RG.NOMBRES[s.id] + ": " + RG.ESTADOS[s.estado].toLowerCase(), b, "title");
      fija(v, "p" + k, sel ? "true" : null, b, "aria-current");
      fija(v, "h" + k, '<span class="mq-q">' + (s.estado === "sellado" && k !== aqui ? esc((s.explicaNombre || "").split(" ")[0]) : "") + "</span>" + simbolo(s.estado) + "<b>" + RG.CORTOS[s.id] + "</b>", b, "html");
    }
    /* El pedestal: en blanco hasta que la mesa se certifica */
    fija(v, "g7", caja(PX, zt, B, PED, M.d, altoPed, "pe " + (cert ? m.caso + " si" : "no")), $('[data-g="7"]', el), "html");
    if (fantasma) return;
    var pd = $(".mq-ped", el); fija(v, "pt", matriz(PX, zt, B + altoPed), pd, "t"); fija(v, "pc", "mq-ped " + (cert ? m.caso + " si" : ""), pd, "clase"); fija(v, "ph", "<b>" + esc(nivel) + "</b><span>Belt</span>", pd, "html");
    fija(v, "cl", "mq-fila" + (M.denso ? " denso" : "") + (cert ? " certificada" : ""), el, "clase");
    /* La placa del frente: nombre, qué hace, alertas y última actividad */
    var LM = D.lineaMesa(m), al = T.proyecta ? 0 : m.alertas.length, pl = $(".mq-placa", el), pers = m.personas.length;
    fija(v, "lh", "<b>" + esc(m.nombre) + '</b><span class="mq-l ' + (cert ? "ok" : LM.c) + '">' + esc(cert ? "Certificada: ya es " + nivel + " Belt" : LM.t) + "</span>" + (al ? "<em>" + D.plural(al, "alerta", "alertas") + "</em>" : "") + "<small>" + (m.actualizado ? esc(RG.hace(m.actualizado, ahora)) : "") + "</small>", pl, "html");
    fija(v, "la", m.nombre + ", " + nivel + ". " + (pers ? D.plural(pers, "persona", "personas") : "Sin personas registradas") + ". " + m.sellos.filter(function (s) { return s.estado === "sellado"; }).length + " de 7 sellos. " + (cert ? "Certificada. " : "") + LM.t + " Abrir su detalle", pl, "aria-label");
    /* El equipo, parado en su losa. Se mueve con una transición, por eso el elemento no se vuelve a crear. */
    var eq = $(".mq-eq", el), hy = aqui === 7 ? altoPed : ALTO[m.sellos[aqui].estado], p = P(aqui === 7 ? PX + 0.12 : X0 + aqui * PASO, z + (aqui === 7 ? -0.24 : M.denso ? 0 : 0.05), B + hy);
    fija(v, "et", "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px)", eq, "t"); fija(v, "eh", figuras(pers), $("svg", eq), "html"); fija(v, "ec", "mq-eq" + (cert && m.caso === "black" ? " clara" : ""), eq, "clase");
  }
  function pintar() {
    var c0 = $("#tb-matriz"); if (!c0) return;
    if (!$("#mq")) { c0.innerHTML = '<div class="mq" id="mq"></div>'; firma = ""; }
    var hay = T.mesas.length > 0, L = hay ? T.mesas : [0, 1, 2].map(function (i) { return { arch: "f" + i, nombre: "", caso: "yellow", sellos: [], personas: [], alertas: [] }; }), M = medidas(L.length);
    var f = (hay ? "" : "fantasma|") + L.map(function (m) { return m.arch + ":" + m.nombre + ":" + m.caso; }).join("|");
    if (f !== firma) {
      var a = document.activeElement, fa = a && c0.contains(a) ? [a.getAttribute("data-mesa"), a.getAttribute("data-col")] : null;
      firma = f; armar(L, M, !hay); encaje = ""; c0.classList.toggle("fantasma", !hay); if (hay) c0.removeAttribute("aria-hidden"); else c0.setAttribute("aria-hidden", "true");
      if (fa) { foco = fa; enfocar(); }
    }
    L.forEach(function (m, i) { pintarFila(m, i, M, !hay); });
    /* Carril de la etapa del taller: se ve de un vistazo quién va adelante y quién atrás */
    var k = hay && D.guia ? RG.SELLOS.indexOf(D.guia.etapaActual()) : -1, fin = (L.length - 1) * M.paso + M.b, x = X0 + k * PASO;
    var ch = k < 0 ? "" : '<polygon points="' + pts([P(x - 0.03, -CARRIL), P(x + LOSA + 0.03, -CARRIL), P(x + LOSA + 0.03, fin + 0.18), P(x - 0.03, fin + 0.18)]) + '"/>';
    if (ch !== carril) { carril = ch; $("#mq-carril").innerHTML = ch; var ah = $(".mq-ahora"); ah.hidden = k < 0; if (k >= 0) ah.style.transform = matriz(x, -CARRIL + 0.02, 0); }
    if (hay) rotar(); ajustar();
  }

  /* ---------- Teclado: una sola parada de tabulador, y flechas para moverse ---------- */
  function boton(arch, col) { return $$("#mq [data-col]").filter(function (b) { return b.getAttribute("data-mesa") === arch && b.getAttribute("data-col") === String(col); })[0] || null; }
  function rotar() {
    var b = foco && boton(foco[0], foco[1]); if (!b) { b = $("#mq .mq-placa"); foco = b ? [b.getAttribute("data-mesa"), "-1"] : null; }
    $$("#mq [data-col]").forEach(function (n) { var t = n === b ? "0" : "-1"; if (n.getAttribute("tabindex") !== t) n.setAttribute("tabindex", t); });
  }
  function enfocar() { var b = foco && boton(foco[0], foco[1]); if (b) { rotar(); b.focus({ preventScroll: true }); } }
  document.addEventListener("focusin", function (e) { var b = e.target.closest && e.target.closest("#mq [data-col]"); if (b) { foco = [b.getAttribute("data-mesa"), b.getAttribute("data-col")]; rotar(); } });
  document.addEventListener("keydown", function (e) {
    var b = e.target.closest && e.target.closest("#mq [data-col]"); if (!b || e.ctrlKey || e.altKey || e.metaKey) return;
    var r = T.mesas.map(function (m) { return m.arch; }).indexOf(b.getAttribute("data-mesa")), c = +b.getAttribute("data-col"), K = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (e.key === "Home") c = -1; else if (e.key === "End") c = 6; else if (K) { r += K[0]; c += K[1]; } else return;
    e.preventDefault(); if (!T.mesas[r] || c < -1 || c > 6) return; foco = [T.mesas[r].arch, String(c)]; enfocar();
  });

  /* ---------- Encaje: la maqueta toma el tamaño más grande que cabe sin tapar el reloj, la placa ni la guía ---------- */
  function envolvente(l) {
    l = l.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cruz(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    function media(q) { var r = []; q.forEach(function (p) { while (r.length > 1 && cruz(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); }); r.pop(); return r; }
    return media(l).concat(media(l.reverse()));
  }
  function choca(Q, r) { /* polígono convexo contra rectángulo, por ejes separadores */
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, i, j; for (i = 0; i < Q.length; i++) { x0 = Math.min(x0, Q[i][0]); x1 = Math.max(x1, Q[i][0]); y0 = Math.min(y0, Q[i][1]); y1 = Math.max(y1, Q[i][1]); }
    if (x1 <= r[0] || x0 >= r[2] || y1 <= r[1] || y0 >= r[3]) return false;
    var C = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
    for (i = 0; i < Q.length; i++) {
      var a = Q[i], b = Q[(i + 1) % Q.length], nx = b[1] - a[1], ny = a[0] - b[0], fuera = true;
      for (j = 0; j < 4; j++) if ((C[j][0] - a[0]) * nx + (C[j][1] - a[1]) * ny < 0) { fuera = false; break; }
      if (fuera) return false;
    }
    return true;
  }
  function ajustar() {
    var mt = $("#tb-matriz"), mq = $("#mq"); if (!mt || !mq || !mt.offsetParent) return;
    var n = T.mesas.length || 3, M = medidas(n), fin = (n - 1) * M.paso + M.b, ke = D.guia && T.mesas.length ? RG.SELLOS.indexOf(D.guia.etapaActual()) : -1, R = mt.getBoundingClientRect(), libre = getComputedStyle(mt).position === "absolute";
    var obs = libre ? ["tb-reloj", "tb-lado", "tb-guia", "tb-leyenda"].map(function (id) {
      var e = document.getElementById(id); if (!e || !e.offsetParent || !e.childElementCount) return null; var r = e.getBoundingClientRect();
      return r.height < 4 ? null : [r.left - R.left - 14, r.top - R.top - 10, r.right - R.left + 14, r.bottom - R.top + 8].map(Math.round);
    }).filter(Boolean) : [];
    var f = [n, ke, Math.round(R.width), libre ? Math.round(R.height) : 0, obs.join(";")].join("|"); if (f === encaje) return; encaje = f;
    var H = [P(0, 0, 0.55), P(LARGO, 0, 0.75), P(LARGO, 0, 0), P(LARGO + 0.14, fin + 0.12, 0), P(0, fin, 0), P(0, 0, 0)];
    if (ke >= 0) H.push(P(X0 + ke * PASO, -CARRIL, 0), P(X0 + ke * PASO + LOSA, -CARRIL, 0));
    H = envolvente(H);
    var xs = H.map(function (p) { return p[0]; }), ys = H.map(function (p) { return p[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), W = R.width, A = R.height, m = 16, k, i, j, mejor = null;
    if (!libre) { k = Math.min(1.5, Math.max(0.5, (W - 2 * m) / (x1 - x0))); mt.style.height = Math.ceil((y1 - y0) * k + 2 * m) + "px"; mejor = [k, Math.max(m, (W - (x1 - x0) * k) / 2) - x0 * k, m - y0 * k]; }
    else {
      mt.style.height = "";
      for (k = Math.min(1.9, (W - 2 * m) / (x1 - x0), (A - 2 * m) / (y1 - y0)); k > 0.34 && !mejor; k *= 0.975) {
        var hx = W - 2 * m - (x1 - x0) * k, hy = A - 2 * m - (y1 - y0) * k, nota = -1;
        for (i = 0; i <= 18; i++) for (j = 0; j <= 18; j++) {
          var ox = m + hx * i / 18 - x0 * k, oy = m + hy * j / 18 - y0 * k, Q = H.map(function (p) { return [p[0] * k + ox, p[1] * k + oy]; });
          if (obs.some(function (r) { return choca(Q, r); })) continue;
          var v = 1 - Math.abs(i / 18 - 0.5) - Math.abs(j / 18 - 0.5) * 0.6; if (v > nota) { nota = v; mejor = [k, ox, oy]; }
        }
      }
      if (!mejor) mejor = [0.4, m - x0 * 0.4, A / 2 - (y0 + y1) * 0.2];
    }
    mq.style.setProperty("--k", mejor[0].toFixed(3)); mq.classList.toggle("chica", mejor[0] < 0.73); /* la letra nunca baja de 13 px en pantalla */
    if (!puesto) mq.style.transition = "none";
    mq.style.transform = "translate(" + mejor[1].toFixed(1) + "px," + mejor[2].toFixed(1) + "px) scale(" + mejor[0].toFixed(4) + ")";
    if (!puesto) { puesto = true; requestAnimationFrame(function () { requestAnimationFrame(function () { mq.style.transition = ""; }); }); }
  }
  var vigila = null;
  function vigilar() {
    if (vigila || !window.ResizeObserver) return; var r = 0; vigila = new ResizeObserver(function () { cancelAnimationFrame(r); r = requestAnimationFrame(ajustar); });
    ["tb-campo", "tb-reloj", "tb-lado", "tb-guia"].forEach(function (id) { var e = document.getElementById(id); if (e) vigila.observe(e); });
  }

  D.maqueta = { pintar: function () { pintar(); vigilar(); }, ajustar: ajustar, donde: donde, simbolo: simbolo };
})();
