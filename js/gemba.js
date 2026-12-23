/* Gemba con evidencia que se gana (caso DP-220).
   El equipo observa antes de preguntar: 11 puntos inspeccionables (datos/hallazgos.js), con lupa y acercamiento.
   Cada inspección gana una tarjeta de hallazgo; algunas desbloquean evidencia del expediente (app.registrarEv).
   Estado: app.estado().gemba = { notas: [...], claves: [...], visitadas: [...],   ← los usa app/planta/evaluación (no cambian)
                                  vistos: ["G01", …], fichas: { G01: { tipo: "H|O|S", porque: "…" } }, cronos: [{ turno, seg, t }] }
   API: window.DM_GEMBA = { conectar(app), abrir({ turno }), cerrar(), inspeccionar(id, { turno }), resumen(estado), IDS } */
(function () {
  var H = window.DM_HALLAZGOS || {}, C = window.DM_CASO;
  var IDS = Object.keys(H).sort();
  var app = null, el = {}, guardarT = 0;
  var st = { abierto: false, turno: 2, actual: null, vb: [0, 0, 1000, 620], anim: 0, crono: null, revelar: false };
  /* Vista base: plano completo en pantallas anchas; en móvil, media línea con arrastre lateral. */
  function base() {
    if (window.innerWidth >= 760) return [0, 0, 1000, 620];
    var w = 540; st.panX = Math.max(0, Math.min(1000 - w, st.panX == null ? 0 : st.panX));
    return [st.panX, 0, w, 620];
  }
  var TURNO_TXT = { 1: "1.er turno", 2: "2.º turno", 3: "3.er turno" }, HORA = { 1: "10:00 a.m.", 2: "4:00 p.m.", 3: "11:00 p.m." }, TEMP = { 1: 22, 2: 29, 3: 24 };
  var EST = { e30: "Estación 30 · Adhesivo", e40: "Estación 40 · Reposo", e50: "Estación 50 · Laminado", e70: "Estación 70 · Inspección", bod: "Bodega y tablero" };
  /* Posición de cada punto en el plano (unidades del viewBox 1000×620) */
  var POS = { G01: [508, 206], G02: [440, 62], G03: [612, 58], G04: [722, 60], G05: [336, 60], G06: [118, 452], G07: [722, 458], G08: [318, 470], G09: [228, 226], G10: [652, 156], G11: [190, 148] };
  var TIPOS = { H: "Hecho", O: "Opinión", S: "Supuesto" };

  function reducido() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fac() { try { return !!(app && app.facilitador && app.facilitador()); } catch (e) { return false; } }
  function nombre(pid) { return (C && C.personajes[pid]) ? C.personajes[pid].nombre : pid; }
  function obsDe(h, t) { return h.obs[t] || h.obs["1"]; }

  /* ---------- Estado ---------- */
  function G() {
    var e = app.estado(); e.gemba = e.gemba || {};
    var g = e.gemba;
    g.notas = g.notas || []; g.claves = g.claves || []; g.visitadas = g.visitadas || [];
    g.vistos = g.vistos || []; g.fichas = g.fichas || {}; g.cronos = g.cronos || [];
    return g;
  }
  function agrega(lista, v) { if (v && lista.indexOf(v) < 0) { lista.push(v); return true; } return false; }
  function marcarVisto(id, t) {
    var h = H[id], g = G(), nuevo = agrega(g.vistos, id);
    agrega(g.notas, id + " · " + (EST[h.estacion] || h.estacion) + " (" + TURNO_TXT[t] + "): " + obsDe(h, t));
    (h.claves || []).forEach(function (k) { agrega(g.claves, k); });
    if (t === 2) (h.claves2 || []).forEach(function (k) { agrega(g.claves, k); });
    agrega(g.visitadas, h.estacion);
    app.guardar();
    if (h.desbloquea && h.desbloquea.length) app.registrarEv(h.desbloquea);
    if (window.DM_PLANTA && DM_PLANTA.refrescar) try { DM_PLANTA.refrescar(); } catch (e) {}
    return nuevo;
  }
  function guardarLuego() { clearTimeout(guardarT); guardarT = setTimeout(function () { app.guardar(); pintarBandeja(); }, 450); }

  function resumen(s) {
    if (window.DM_EVAL && DM_EVAL.gemba) return DM_EVAL.gemba(s);
    var g = (s && s.gemba) || {}, v = g.vistos || [], f = g.fichas || {}, r = { vistos: v.length, reales: 0, falsas: 0, clasificadas: 0, aciertos: 0, conPorque: 0, cronometro: false };
    v.forEach(function (id) { if (H[id]) { if (H[id].real) r.reales++; else r.falsas++; } });
    Object.keys(f).forEach(function (id) {
      if (!H[id] || !f[id].tipo) return; r.clasificadas++;
      if (f[id].tipo === H[id].tipo) r.aciertos++;
      if ((f[id].porque || "").trim().length >= 10) r.conPorque++;
    });
    r.cronometro = (g.cronos || []).some(function (c) { return c.turno === 2 && c.ok; });
    return r;
  }

  /* ---------- Plano (SVG) ---------- */
  function placa(x, y, num, nom, color) {
    var w = 46 + nom.length * 9.4;
    return '<g class="gm-placa" transform="translate(' + x + "," + y + ')"><path d="M0 0H' + (w - 10) + "L" + w + " 10V30H0Z\" fill=\"" + (color || "#D42A2F") + '"/>' +
      '<rect x="0" y="0" width="36" height="30" fill="rgba(0,0,0,.22)"/><text x="18" y="22" text-anchor="middle" class="gm-placa-n">' + num + '</text><text x="44" y="21" class="gm-placa-t">' + nom + "</text></g>";
  }
  function persona(id, x, y, camisa, etq) {
    return '<g class="gm-pj" id="' + id + '" transform="translate(' + x + "," + y + ')"><ellipse cx="0" cy="4" rx="22" ry="13" fill="' + camisa + '"/>' +
      '<circle r="10" fill="#C78D62"/><path d="M-10 -2a10 10 0 0 1 20 0z" fill="#231A16"/>' + (etq ? '<text y="34" text-anchor="middle" class="gm-pj-n">' + etq + "</text>" : "") + "</g>";
  }
  function carrito(x, y, id, cls) {
    var s = '<g class="gm-carr ' + (cls || "") + '"' + (id ? ' id="' + id + '"' : "") + ' transform="translate(' + x + "," + y + ')"><rect x="-34" y="-22" width="68" height="44" rx="4" fill="#59616D" stroke="#2A2F38" stroke-width="2"/>';
    for (var i = 0; i < 6; i++) s += '<rect x="' + (-28 + (i % 3) * 19) + '" y="' + (i < 3 ? -17 : 2) + '" width="16" height="15" rx="2" fill="#3A404A"/><rect x="' + (-26 + (i % 3) * 19) + '" y="' + (i < 3 ? -15 : 4) + '" width="12" height="11" fill="#E9C24A" opacity=".55"/>';
    return s + '<circle cx="-30" cy="24" r="3" fill="#22262D"/><circle cx="30" cy="24" r="3" fill="#22262D"/></g>';
  }
  function hotspot(id) {
    var p = POS[id];
    return '<g class="gm-hs" data-g="' + id + '" transform="translate(' + p[0] + "," + p[1] + ')" tabindex="0" role="button" aria-label="Punto de observación ' + id.slice(1) + '">' +
      '<circle class="gm-hs-onda" r="16"/><circle class="gm-hs-base" r="15"/>' +
      '<g class="gm-hs-lupa"><circle cx="-2" cy="-2" r="6.5" fill="none" stroke-width="2.6"/><path d="M3 3l5.5 5.5" stroke-width="3" stroke-linecap="round"/></g>' +
      '<path class="gm-hs-ok" d="M-6 0l4 4.5 8-9" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text class="gm-hs-n" y="31" text-anchor="middle">' + id + '</text><text class="gm-hs-flag" y="-22" text-anchor="middle"></text></g>';
  }
  function plano() {
    var s = '<svg class="gm-svg" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Plano de la línea L2 con puntos de observación">';
    s += '<defs><pattern id="gm-reja" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(255,255,255,.045)"/></pattern>' +
      '<pattern id="gm-rayas" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" fill="#F3C318"/><rect x="8" width="8" height="16" fill="#1F2630"/></pattern>' +
      '<radialGradient id="gm-calor" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#FF7A2E" stop-opacity=".34"/><stop offset="1" stop-color="#FF7A2E" stop-opacity="0"/></radialGradient>' +
      '<mask id="gm-mascara"><rect x="-500" y="-500" width="2000" height="1620" fill="#fff"/><circle id="gm-hueco" cx="-200" cy="-200" r="0" fill="#000"/></mask></defs>';
    s += '<g class="gm-mundo">';
    // Piso y muro
    s += '<rect width="1000" height="620" fill="#252C36"/><rect width="1000" height="620" fill="url(#gm-reja)"/>';
    s += '<rect x="0" y="0" width="1000" height="40" fill="#3A424D"/><rect x="0" y="40" width="1000" height="4" fill="#59616D"/>';
    // Zonas
    [[36, 92, 236, 190], [286, 92, 180, 190], [480, 92, 290, 190], [36, 372, 440, 222], [556, 372, 360, 222], [790, 92, 176, 190]].forEach(function (z) {
      s += '<rect x="' + z[0] + '" y="' + z[1] + '" width="' + z[2] + '" height="' + z[3] + '" class="gm-zona"/>';
    });
    // Pasillo
    s += '<rect x="0" y="300" width="1000" height="56" fill="#2E3641"/><rect x="0" y="300" width="1000" height="4" fill="#F3C318"/><rect x="0" y="352" width="1000" height="4" fill="#F3C318"/>';
    for (var i = 0; i < 9; i++) s += '<path d="M' + (60 + i * 110) + ' 328h40l-10 -8m10 8l-10 8" class="gm-flecha"/>';
    s += '<text x="980" y="333" text-anchor="end" class="gm-pasillo">PASILLO · FLUJO →</text>';
    // Placas
    s += placa(46, 100, "30", "ADHESIVO") + placa(296, 100, "40", "REPOSO") + placa(490, 100, "50", "LAMINADO") + placa(566, 380, "70", "INSPECCIÓN") + placa(46, 380, "B", "BODEGA", "#3E4652") + placa(800, 100, "60", "RECORTE", "#59616D");
    // ===== 30 Adhesivo
    s += '<rect x="60" y="150" width="150" height="66" rx="4" fill="#6B7480" stroke="#2A2F38" stroke-width="2"/><rect x="74" y="160" width="96" height="46" fill="#3A404A"/>';
    s += '<rect x="96" y="168" width="52" height="30" fill="#8C6A3A" opacity=".8"/><text x="122" y="187" text-anchor="middle" class="gm-mini">sustrato</text>';
    s += '<g transform="translate(190,150)"><rect x="-4" y="6" width="8" height="26" fill="#22262D"/><circle r="11" fill="#E9ECEF" stroke="#2A2F38" stroke-width="2.5"/><path d="M-8 3A9 9 0 0 1 8 3" fill="none" stroke="#2E9461" stroke-width="3"/><path class="gm-aguja" d="M0 0L5 -6" stroke="#D42A2F" stroke-width="2" stroke-linecap="round"/><circle r="1.6" fill="#2A2F38"/></g>';
    s += '<g transform="translate(244,128)"><circle r="16" fill="#2B5FA6" stroke="#1B3F70" stroke-width="2"/><text y="4" text-anchor="middle" class="gm-mini b">ADH v2</text></g>';
    s += persona("gm-beto", 228, 226, "#D8343A", "Beto");
    // ===== Muro sobre 30 · Extractor 30
    s += '<g transform="translate(150,22)"><circle r="15" fill="#E9ECEF" stroke="#59616D" stroke-width="3"/><g class="gm-aspas gm-a30">' + aspas() + '</g></g>';
    // ===== 40 Reposo
    s += carrito(330, 190) + carrito(420, 230);
    s += '<g class="gm-ods" transform="translate(312,6)"><rect width="50" height="34" fill="#fff" stroke="#D42A2F" stroke-width="3"/><text x="25" y="11" text-anchor="middle" class="gm-micro r">ODS-L2-014</text><text x="25" y="19" text-anchor="middle" class="gm-micro">Paso 5 · reposo</text><text x="25" y="30" text-anchor="middle" class="gm-micro b">5 – 8 min</text></g>';
    s += '<g transform="translate(440,22)"><circle r="13" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-dasharray="3 3"/><circle r="1.6" fill="#9AA3AE"/><text y="30" text-anchor="middle" class="gm-micro c">pared lisa</text></g>';
    // ===== 50 Laminado
    s += carrito(508, 206, "gm-carrito", "gm-carr-g01");
    s += '<rect x="570" y="150" width="160" height="84" rx="4" fill="#59616D" stroke="#2A2F38" stroke-width="2"/><rect x="584" y="160" width="100" height="64" fill="#2E333B"/><rect x="596" y="168" width="76" height="48" fill="#4B5260"/>';
    s += '<g class="gm-rodillo"><rect x="644" y="146" width="16" height="92" rx="7" fill="#9AA3AE" stroke="#2A2F38" stroke-width="2"/><rect x="648" y="176" width="8" height="30" rx="3" fill="#7B8592"/></g>';
    s += persona("gm-rosa", 600, 262, "#D8343A", "Rosa");
    s += '<g class="gm-termo" transform="translate(612,22)"><rect x="-24" y="-16" width="48" height="30" rx="4" fill="#12161C" stroke="#59616D" stroke-width="2"/><text id="gm-temp" y="5" text-anchor="middle" class="gm-temp">29 °C</text></g>';
    s += '<g transform="translate(560,22)"><rect x="-14" y="-15" width="28" height="30" fill="#F4F6F8"/><path d="M-9 -8h18M-9 -2h18M-9 4h12" stroke="#9AA3AE" stroke-width="2"/><text y="26" text-anchor="middle" class="gm-micro c">bitácora</text></g>';
    s += '<g transform="translate(722,22)"><circle r="16" fill="#E9ECEF" stroke="#59616D" stroke-width="3"/><g class="gm-aspas gm-a50">' + aspas() + '</g><g transform="translate(14,8) rotate(10)"><rect x="-14" y="-6" width="30" height="12" fill="#F3C318" stroke="#B08A00"/><text x="1" y="3" text-anchor="middle" class="gm-micro b">OT 4471</text></g></g>';
    s += '<rect class="gm-calor" x="300" y="44" width="560" height="256" fill="url(#gm-calor)"/>';
    // ===== 60 Recorte (contexto)
    s += '<rect x="820" y="160" width="120" height="70" rx="4" fill="#8C96A1" opacity=".5"/>';
    // ===== Bodega
    s += '<rect x="60" y="420" width="380" height="20" fill="#D45A1F" opacity=".85"/><rect x="60" y="548" width="380" height="14" fill="#D45A1F" opacity=".85"/>';
    s += '<g transform="translate(78,432)"><rect width="34" height="44" fill="#fff"/><rect width="34" height="6" fill="#2F5C8F"/><path d="M5 14h24M5 20h24M5 26h24M5 32h18" stroke="#9AA3AE" stroke-width="2"/><text x="17" y="56" text-anchor="middle" class="gm-micro c">ficha anterior</text></g>';
    s += '<g transform="translate(140,488)"><circle r="20" fill="#2E9461" stroke="#1E6B45" stroke-width="2.5"/><text y="4" text-anchor="middle" class="gm-mini b">ADH v2</text></g>';
    [[200, 496], [244, 500]].forEach(function (p) { s += '<g transform="translate(' + p[0] + "," + p[1] + ')"><circle r="18" fill="#2B5FA6" stroke="#1B3F70" stroke-width="2"/><text y="4" text-anchor="middle" class="gm-mini b">ADH v2</text></g>'; });
    for (var r = 0; r < 3; r++) s += '<g transform="translate(' + (300 + r * 40) + ',500)"><rect x="-16" y="-36" width="32" height="72" rx="16" fill="#3A404A" stroke="#22262D" stroke-width="2"/><rect x="-13" y="-6" width="26" height="12" fill="#fff"/><text y="3" text-anchor="middle" class="gm-micro b">4512</text></g>';
    s += '<g transform="translate(390,470)"><rect x="-6" y="-40" width="56" height="76" fill="#F4F6F8" stroke="#59616D" stroke-width="3"/><rect x="0" y="-32" width="14" height="16" fill="#F3C318"/><rect x="18" y="-32" width="14" height="16" fill="#F3C318"/><rect x="2" y="-8" width="14" height="16" fill="#E2C25A" transform="rotate(-6 9 0)"/><rect x="18" y="-8" width="14" height="16" fill="#F3C318"/><text x="22" y="28" text-anchor="middle" class="gm-micro c">tablero</text></g>';
    // ===== 70 Inspección
    s += '<rect x="620" y="420" width="220" height="80" rx="4" fill="#CDD3DA" stroke="#9AA3AE" stroke-width="2"/>';
    s += pieza(660, 440, true) + pieza(740, 440, false) + '<rect x="790" y="432" width="36" height="56" rx="3" fill="none" stroke="#D42A2F" stroke-width="2" stroke-dasharray="4 3"/><text x="808" y="463" text-anchor="middle" class="gm-micro r">¿límite?</text>';
    s += persona("gm-lupita", 690, 540, "#2E9461", "Lupita") + persona("gm-marcos", 780, 548, "#2D4E7E", "Marcos");
    s += '<text x="900" y="604" text-anchor="end" class="gm-pasillo">EMBARQUE →</text>';
    // Puntos
    s += '<rect class="gm-oscuro" x="-500" y="-500" width="2000" height="1620" mask="url(#gm-mascara)"/>';
    s += '<g class="gm-lupa-anillo"><circle id="gm-anillo" cx="-200" cy="-200" r="0"/><path id="gm-mango" d=""/></g>';
    IDS.forEach(function (id) { if (POS[id]) s += hotspot(id); });
    s += "</g></svg>";
    return s;
  }
  function aspas() { var s = ""; for (var i = 0; i < 5; i++) s += '<path transform="rotate(' + i * 72 + ')" d="M0 0Q5 -3 2 -13Q-3 -9 0 0Z" fill="#7B8592"/>'; return s + '<circle r="2.4" fill="#3E4652"/>'; }
  function pieza(x, y, burbuja) {
    return '<g transform="translate(' + x + "," + y + ')"><path d="M0 0h44v50q0 6 -6 6h-38z" fill="#4B5260" stroke="#2A2F38" stroke-width="1.5"/><rect x="28" y="36" width="10" height="5" rx="2" fill="#9AA3AE"/>' +
      (burbuja ? '<circle cx="27" cy="47" r="4" fill="#fff" opacity=".7"/>' : "") + "</g>";
  }

  /* ---------- Cámara: acercamiento con lupa ---------- */
  function ponerVB(v) { st.vb = v; el.svg.setAttribute("viewBox", v.map(function (n) { return n.toFixed(1); }).join(" ")); }
  function irA(dest, ms, alFin) {
    cancelAnimationFrame(st.anim);
    if (reducido() || !ms) { ponerVB(dest); if (alFin) alFin(); return; }
    var o = st.vb.slice(), t0 = performance.now(), tk = st.tk = (st.tk || 0) + 1, hecho = false;
    function fin() { if (hecho || tk !== st.tk) return; hecho = true; cancelAnimationFrame(st.anim); ponerVB(dest); if (alFin) alFin(); }
    setTimeout(fin, ms + 250); /* respaldo si la pestaña no pinta cuadros (oculta o en segundo plano) */
    (function paso(now) {
      if (hecho || tk !== st.tk) return;
      var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      ponerVB(o.map(function (a, i) { return a + (dest[i] - a) * e; }));
      if (k < 1) st.anim = requestAnimationFrame(paso); else fin();
    })(t0);
  }
  function vistaDe(id) {
    var p = POS[id], movil = window.innerWidth < 760, w = movil ? 300 : 520;
    var asp = el.svg && el.svg.clientWidth ? el.svg.clientHeight / el.svg.clientWidth : 0.62, h = movil ? w * asp : w * 0.62;
    /* móvil: la tarjeta sube desde abajo, así que el punto queda en el tercio superior de la escena */
    var cx = p[0] + (movil ? 0 : w * 0.17), cy = p[1] + (movil ? h * 0.36 : 0);
    var x = Math.max(-80, Math.min(1080 - w, cx - w / 2)), y = Math.max(-h, Math.min(680 - h, cy - h / 2));
    return [x, y, w, h];
  }
  function lupa(id) {
    var hueco = el.svg.querySelector("#gm-hueco"), an = el.svg.querySelector("#gm-anillo"), mg = el.svg.querySelector("#gm-mango");
    if (!id) { el.raiz.classList.remove("gm-enfocado"); hueco.setAttribute("r", 0); an.setAttribute("r", 0); mg.setAttribute("d", ""); return; }
    var p = POS[id], r = 46;
    hueco.setAttribute("cx", p[0]); hueco.setAttribute("cy", p[1]); hueco.setAttribute("r", r);
    an.setAttribute("cx", p[0]); an.setAttribute("cy", p[1]); an.setAttribute("r", r);
    var a = Math.PI / 4, x1 = p[0] + Math.cos(a) * r, y1 = p[1] + Math.sin(a) * r;
    mg.setAttribute("d", "M" + x1 + " " + y1 + "L" + (x1 + 30) + " " + (y1 + 30));
    el.raiz.classList.add("gm-enfocado");
  }

  /* ---------- Turno ---------- */
  function ponerTurno(n) {
    st.turno = n;
    if (!el.raiz) return;
    el.raiz.dataset.turno = n;
    el.raiz.querySelectorAll("[data-gm-turno]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.gmTurno === n ? "true" : "false"); });
    var t = el.raiz.querySelector("#gm-temp"); if (t) t.textContent = "~" + TEMP[n] + " °C";
    el.raiz.querySelector(".gm-reloj").innerHTML = "<b>" + HORA[n] + "</b><span>" + TURNO_TXT[n] + " · L2</span>";
    pararCrono(true);
    if (st.actual && el.ficha.classList.contains("gm-ver")) pintarFicha(st.actual);
  }

  /* ---------- Ficha (tarjeta de hallazgo) ---------- */
  function abrirFicha(id, t) {
    if (!H[id]) return;
    st.actual = id; if (t) st.turno = t;
    var nuevo = marcarVisto(id, st.turno);
    pintarFicha(id, nuevo);
    el.ficha.classList.add("gm-ver"); el.capa.classList.add("gm-ver");
    var f = el.ficha.querySelector(".gm-f-cerrar"); if (f) f.focus({ preventScroll: true });
    pintarTodo();
  }
  function pintarFicha(id, nuevo) {
    pararCrono(true);
    var h = H[id], t = st.turno, g = G(), mia = g.fichas[id] || {}, F = fac();
    var s = '<article class="gm-tarjeta' + (nuevo ? " gm-nueva" : "") + (F || st.revelar ? (h.real ? " gm-es-real" : " gm-es-falsa") : "") + '" aria-labelledby="gm-f-tit">';
    s += '<header class="gm-f-cab"><span class="gm-f-id">' + id + '</span><span class="gm-f-est">' + esc(EST[h.estacion] || h.estacion) + "</span>" +
      '<button class="gm-f-cerrar" aria-label="Cerrar tarjeta">×</button></header>';
    if (nuevo) s += '<div class="gm-sello" aria-hidden="true">HALLAZGO<br>GANADO</div>';
    s += '<h3 id="gm-f-tit">' + esc(h.titulo) + "</h3>";
    s += '<p class="gm-f-cuando">Observado en el ' + TURNO_TXT[t] + " · " + HORA[t] + "</p>";
    s += '<section class="gm-f-sec gm-f-obs"><h4>Lo que se ve</h4><p>' + esc(obsDe(h, t)) + "</p></section>";
    if (h.crono) s += cronoHTML();
    s += '<section class="gm-f-sec gm-f-medir"><h4>¿Qué medirías?</h4><p>' + esc(h.medir) + "</p></section>";
    if (h.desbloquea && h.desbloquea.length) s += '<p class="gm-f-ev">' + h.desbloquea.map(function (e) { return '<span class="gm-chip-ev">' + e + "</span> " + esc(C.evidencias[e].titulo); }).join("<br>") + " <em>· en su expediente</em></p>";
    s += '<section class="gm-f-sec gm-f-hos"><h4>Lo que se dice en la línea</h4><blockquote>«' + esc(h.dice.frase) + "»<cite>— " + esc(nombre(h.dice.quien)) + "</cite></blockquote>" +
      '<p class="gm-f-preg">¿Es hecho, opinión o supuesto? ¿Por qué?</p><div class="gm-hos" role="radiogroup" aria-label="Clasificación">' +
      ["H", "O", "S"].map(function (k) { return '<button role="radio" data-tipo="' + k + '" aria-checked="' + (mia.tipo === k) + '"><b>' + k + "</b>" + TIPOS[k] + "</button>"; }).join("") + "</div>" +
      '<label class="gm-porque"><span>Por qué (con qué dato lo sostienen o cómo lo volverían hecho)</span><textarea rows="3" maxlength="400" placeholder="Ej.: es hecho porque está medido con instrumento, hora y lugar…">' + esc(mia.porque || "") + "</textarea></label></section>";
    if (F || st.revelar) {
      s += '<section class="gm-f-clave"><h4>' + (F ? "Clave del facilitador" : "Revisión") + '</h4><p><span class="gm-badge ' + (h.real ? "gm-b-real" : "gm-b-falsa") + '">' + (h.real ? "REAL" : "PISTA FALSA") + "</span> " + esc(h.rol) + "</p>" +
        "<p><b>" + h.tipo + " · " + TIPOS[h.tipo] + ".</b> " + esc(h.porque) + "</p>" + (h.evidencia ? '<p class="gm-f-rel">Evidencia relacionada: ' + h.evidencia + " · " + esc(C.evidencias[h.evidencia].titulo) + "</p>" : "") + "</section>";
    }
    s += "</article>";
    el.ficha.innerHTML = s;
    el.ficha.querySelector(".gm-f-cerrar").onclick = cerrarFicha;
    el.ficha.querySelectorAll("[data-tipo]").forEach(function (b) {
      b.onclick = function () {
        var f = G().fichas[id] = G().fichas[id] || {}; f.tipo = b.dataset.tipo;
        el.ficha.querySelectorAll("[data-tipo]").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
        app.guardar(); pintarBandeja();
      };
    });
    el.ficha.querySelector("textarea").oninput = function () { var f = G().fichas[id] = G().fichas[id] || {}; f.porque = this.value; guardarLuego(); };
    if (h.crono) conectarCrono();
  }
  function cerrarFicha() {
    pararCrono(true);
    el.ficha.classList.remove("gm-ver"); el.capa.classList.remove("gm-ver");
    var prev = st.actual; st.actual = null;
    if (st.abierto) { lupa(null); irA(base(), 650); var hs = prev && el.svg.querySelector('[data-g="' + prev + '"]'); if (hs) hs.focus({ preventScroll: true }); }
  }

  /* ---------- Cronómetro del carrito (tiempo acelerado: 1 s real = 1 min) ---------- */
  function cronoHTML() {
    return '<section class="gm-crono" aria-label="Cronómetro del carrito"><div class="gm-crono-cab"><b>Cronómetro</b><span>tiempo acelerado · 1 s = 1 min</span></div>' +
      '<div class="gm-dial"><span class="gm-dig" aria-live="off">0:00</span><span class="gm-crono-est">Listo. Arranquen cuando el carrito sale de la 30.</span></div>' +
      '<div class="gm-crono-bot"><button class="gm-btn gm-prim" data-cr="ini">▶ Iniciar</button><button class="gm-btn" data-cr="fin" disabled>■ Detener</button></div>' +
      '<div class="gm-crono-res" aria-live="polite"></div><ol class="gm-crono-reg"></ol></section>';
  }
  function fmt(seg) { seg = Math.max(0, Math.round(seg)); return Math.floor(seg / 60) + ":" + ("0" + seg % 60).slice(-2); }
  function ventana(temp) {
    if (window.DM_PLANTA && DM_PLANTA.ventana) return DM_PLANTA.ventana(temp);
    var pts = [[20, 4, 8], [23, 3, 6], [26, 2.5, 5], [29, 2, 4], [32, 1.5, 3]];
    if (temp <= 20) return [4, 8]; if (temp >= 32) return [1.5, 3];
    for (var i = 0; i < pts.length - 1; i++) if (temp >= pts[i][0] && temp <= pts[i + 1][0]) { var k = (temp - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return [pts[i][1] + k * (pts[i + 1][1] - pts[i][1]), pts[i][2] + k * (pts[i + 1][2] - pts[i][2])]; }
  }
  function conectarCrono() {
    var caja = el.ficha.querySelector(".gm-crono"); if (!caja) return;
    pintarRegistros(caja);
    caja.querySelector('[data-cr="ini"]').onclick = function () { iniciarCrono(caja); };
    caja.querySelector('[data-cr="fin"]').onclick = function () { detenerCrono(caja); };
  }
  function iniciarCrono(caja) {
    pararCrono(true);
    var t = st.turno, espera = t === 2 ? 420 + Math.random() * 120 : 240 + Math.random() * 90;
    st.crono = { t0: performance.now(), espera: espera, turno: t, laminado: false, raf: 0, caja: caja };
    caja.classList.add("gm-corre"); caja.classList.remove("gm-lamina");
    caja.querySelector('[data-cr="ini"]').disabled = true; caja.querySelector('[data-cr="fin"]').disabled = false;
    caja.querySelector(".gm-crono-res").innerHTML = "";
    caja.querySelector(".gm-crono-est").textContent = "Carrito esperando junto a la 50…";
    if (el.raiz) el.raiz.classList.add("gm-carrito-espera");
    st.crono.raf = setInterval(function () {
      var c = st.crono; if (!c) return;
      var seg = (performance.now() - c.t0) / 1000 * 60;
      caja.querySelector(".gm-dig").textContent = fmt(seg);
      if (!c.laminado && seg >= c.espera) {
        c.laminado = true; caja.classList.add("gm-lamina");
        caja.querySelector(".gm-crono-est").textContent = (t === 2 ? "¡Rosa" : "¡El operador") + " toma el carrito y lamina! Deténganlo ya.";
        if (el.raiz) { el.raiz.classList.remove("gm-carrito-espera"); el.raiz.classList.add("gm-carrito-va"); }
      }
      if (seg > 900) detenerCrono(caja);
    }, 100);
  }
  function pararCrono(silencio) {
    var c = st.crono; if (!c) return;
    clearInterval(c.raf); st.crono = null;
    if (el.raiz) el.raiz.classList.remove("gm-carrito-espera", "gm-carrito-va");
    if (silencio && c.caja && c.caja.isConnected) { c.caja.classList.remove("gm-corre", "gm-lamina"); c.caja.querySelector('[data-cr="ini"]').disabled = false; c.caja.querySelector('[data-cr="fin"]').disabled = true; }
  }
  function detenerCrono(caja) {
    var c = st.crono; if (!c) return;
    var seg = Math.round((performance.now() - c.t0) / 1000 * 60), ok = c.laminado, t = c.turno;
    pararCrono(true);
    caja.querySelector(".gm-dig").textContent = fmt(seg);
    var g = G();
    g.cronos.push({ turno: t, seg: seg, ok: ok, t: Date.now() });
    var res = caja.querySelector(".gm-crono-res");
    if (!ok) {
      caja.querySelector(".gm-crono-est").textContent = "Lo detuvieron antes de que se laminara.";
      res.innerHTML = "<p>El carrito sigue esperando: esa medición no cuenta. Midan de la salida de la 30 hasta que el vinil se lamina.</p>";
    } else {
      caja.querySelector(".gm-crono-est").textContent = "Medición registrada.";
      agrega(g.notas, "G01 · Estación 50: un carrito del " + TURNO_TXT[t] + " esperó " + Math.floor(seg / 60) + " min " + seg % 60 + " s (cronómetro).");
      if (t === 2) agrega(g.claves, "40-crono");
      var tieneFicha = app.estado().expediente && app.estado().expediente.indexOf("E06") >= 0;
      var m = seg / 60, html = "<p>Midieron <b>" + fmt(seg) + "</b> de espera en el " + TURNO_TXT[t] + " (~" + TEMP[t] + " °C).</p>";
      if (tieneFicha) {
        var v = ventana(TEMP[t]), dentro = m >= v[0] && m <= v[1], esc10 = function (x) { return (Math.min(10, x) * 10).toFixed(1); };
        html += '<div class="gm-vent" role="img" aria-label="Ventana de ' + v[0].toFixed(1) + " a " + v[1].toFixed(1) + " minutos; medición " + m.toFixed(1) + ' minutos"><i class="gm-vent-v" style="left:' + esc10(v[0]) + "%;width:" + (esc10(v[1]) - esc10(v[0])) + '%"></i><i class="gm-vent-m" style="left:' + esc10(m) + '%"></i><span>0</span><span>10 min</span></div>' +
          "<p>Ventana de la ficha técnica a " + TEMP[t] + " °C: <b>" + v[0].toFixed(1) + "–" + v[1].toFixed(1) + " min</b>. Laminaron <b class=\"" + (dentro ? "gm-ok" : "gm-mal") + "\">" + (dentro ? "dentro" : (m > v[1] ? "fuera (tarde)" : "fuera (temprano)")) + "</b> de la ventana.</p>";
      } else html += '<p class="gm-f-nota">¿Cuánto tiempo hay para laminar? Busquen el documento que lo dice para comparar.</p>';
      res.innerHTML = html;
    }
    app.guardar(); pintarRegistros(caja);
    if (window.DM_PLANTA && DM_PLANTA.refrescar) try { DM_PLANTA.refrescar(); } catch (e) {}
  }
  function pintarRegistros(caja) {
    var l = G().cronos.filter(function (c) { return c.ok; }).slice(-5);
    caja.querySelector(".gm-crono-reg").innerHTML = l.map(function (c) { return "<li><b>" + fmt(c.seg) + "</b> · " + TURNO_TXT[c.turno] + "</li>"; }).join("");
  }

  /* ---------- Contador y bandeja ---------- */
  function pintarTodo() { pintarHS(); pintarContador(); pintarBandeja(); }
  function pintarHS() {
    if (!el.svg) return;
    var g = G(), F = fac() || st.revelar;
    el.svg.querySelectorAll(".gm-hs").forEach(function (n) {
      var id = n.dataset.g, v = g.vistos.indexOf(id) >= 0;
      n.classList.toggle("gm-visto", v); n.classList.toggle("gm-activo", id === st.actual);
      n.classList.toggle("gm-hs-real", F && H[id].real); n.classList.toggle("gm-hs-falsa", F && !H[id].real);
      n.querySelector(".gm-hs-flag").textContent = F ? (H[id].real ? "REAL" : "FALSA") : "";
      n.setAttribute("aria-label", "Punto de observación " + id + (v ? " · " + H[id].titulo + " (observado)" : " · sin observar"));
    });
  }
  function pintarContador() {
    var n = G().vistos.filter(function (id) { return H[id]; }).length, c = el.raiz.querySelector(".gm-cont");
    c.innerHTML = '<b><span class="gm-cont-n">' + n + "</span> de " + IDS.length + "</b><span>observados</span>" +
      '<span class="gm-segs" aria-hidden="true">' + IDS.map(function (id) { return '<i class="' + (G().vistos.indexOf(id) >= 0 ? "on" : "") + '"></i>'; }).join("") + "</span>";
    c.setAttribute("aria-label", n + " de " + IDS.length + " puntos observados");
  }
  function pintarBandeja() {
    if (!el.band) return;
    var g = G(), l = g.vistos.filter(function (id) { return H[id]; });
    var s = '<div class="gm-band-cab"><b>Tarjetas ganadas</b><span>' + l.length + " · " + Object.keys(g.fichas).filter(function (k) { return g.fichas[k].tipo; }).length + " clasificadas</span></div>";
    s += l.length ? '<ol class="gm-band-lista">' + l.map(function (id) {
      var f = g.fichas[id] || {};
      return '<li><button class="gm-mini-t" data-abre="' + id + '"><span class="gm-mini-id">' + id + "</span><span class=\"gm-mini-tit\">" + esc(H[id].titulo) + "</span>" +
        '<span class="gm-mini-hos' + (f.tipo ? " on" : "") + '">' + (f.tipo ? f.tipo : "¿H/O/S?") + "</span></button></li>";
    }).join("") + "</ol>" : '<p class="gm-band-vacia">Aún no ganan tarjetas. Toquen un punto con lupa y observen antes de preguntar.</p>';
    el.band.innerHTML = s;
    el.band.querySelectorAll("[data-abre]").forEach(function (b) { b.onclick = function () { inspeccionarMapa(b.dataset.abre); }; });
  }

  /* ---------- Construcción ---------- */
  function construir() {
    if (el.raiz) return;
    var d = document.createElement("div"); d.className = "gm"; d.id = "gemba"; d.dataset.turno = st.turno;
    d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Gemba: observar antes de preguntar");
    d.innerHTML = '<header class="gm-barra"><div class="gm-tit"><b>GEMBA · L2</b><span>Observen antes de preguntar</span></div>' +
      '<div class="gm-reloj"></div>' +
      '<div class="gm-turnos" role="group" aria-label="Turno"><button class="gm-btn" data-gm-turno="1">1.er turno</button><button class="gm-btn" data-gm-turno="2">2.º turno</button></div>' +
      '<div class="gm-cont" role="status"></div>' +
      '<div class="gm-acc"><button class="gm-btn gm-solo-fac" data-gm="revelar" aria-pressed="false">Revelar</button><button class="gm-btn gm-salir" data-gm="cerrar">Salir</button></div></header>' +
      '<div class="gm-escena">' + plano() + '<p class="gm-guia">Toquen un punto <span class="gm-guia-lupa" aria-hidden="true"></span> para inspeccionarlo. Ojo: no todo lo que se ve raro es causa.<span class="gm-guia-movil"> Deslicen el plano para ver toda la línea.</span></p></div>' +
      '<aside class="gm-band" aria-label="Bandeja de tarjetas"></aside>';
    document.body.appendChild(d);
    var capa = document.createElement("div"); capa.className = "gm-capa"; capa.innerHTML = '<div class="gm-velo"></div><div class="gm-ficha" role="dialog" aria-modal="true" aria-label="Tarjeta de hallazgo"></div>';
    document.body.appendChild(capa);
    el = { raiz: d, svg: d.querySelector(".gm-svg"), band: d.querySelector(".gm-band"), capa: capa, ficha: capa.querySelector(".gm-ficha") };
    capa.querySelector(".gm-velo").onclick = cerrarFicha;
    d.querySelectorAll("[data-gm-turno]").forEach(function (b) { b.onclick = function () { ponerTurno(+b.dataset.gmTurno); }; });
    d.querySelector('[data-gm="cerrar"]').onclick = cerrar;
    d.querySelector('[data-gm="revelar"]').onclick = function () { st.revelar = !st.revelar; this.setAttribute("aria-pressed", st.revelar); pintarHS(); if (st.actual) pintarFicha(st.actual); };
    el.svg.querySelectorAll(".gm-hs").forEach(function (n) {
      n.addEventListener("click", function () { if (!st.arrastro) inspeccionarMapa(n.dataset.g); });
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inspeccionarMapa(n.dataset.g); } });
    });
    window.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (el.capa.classList.contains("gm-ver")) { e.stopImmediatePropagation(); cerrarFicha(); }
      else if (st.abierto) { e.stopImmediatePropagation(); cerrar(); }
    }, true);
    window.addEventListener("resize", function () { if (st.abierto) ponerVB(st.actual ? vistaDe(st.actual) : base()); });
    /* Arrastrar para recorrer el plano (móvil); un arrastre no cuenta como toque en un punto */
    var arr = null;
    el.svg.addEventListener("pointerdown", function (e) { if (st.actual || window.innerWidth >= 760) return; arr = { x: e.clientX, px: st.panX || 0, mov: 0 }; });
    el.svg.addEventListener("pointermove", function (e) {
      if (!arr) return;
      var dx = e.clientX - arr.x; arr.mov = Math.max(arr.mov, Math.abs(dx));
      if (arr.mov > 6) { st.panX = arr.px - dx * (540 / el.svg.clientWidth); ponerVB(base()); }
    });
    window.addEventListener("pointerup", function () { if (arr) { st.arrastro = arr.mov > 6; arr = null; setTimeout(function () { st.arrastro = false; }, 0); } });
  }
  function inspeccionarMapa(id) {
    if (!H[id]) return;
    st.actual = id; pintarHS(); lupa(id);
    var primera = G().vistos.indexOf(id) < 0;
    irA(vistaDe(id), primera ? 900 : 600, function () { abrirFicha(id); });
  }

  function abrir(o) {
    o = o || {}; construir();
    st.turno = (o.turno || st.turno) === 2 ? 2 : 1;
    st.abierto = true; el.raiz.classList.add("gm-abierto"); document.body.classList.add("con-gemba");
    el.raiz.querySelector(".gm-solo-fac").hidden = !fac();
    ponerTurno(st.turno); ponerVB(base()); lupa(null); pintarTodo();
    if (!reducido()) { el.raiz.classList.remove("gm-entra"); void el.raiz.offsetWidth; el.raiz.classList.add("gm-entra"); }
    if (o.ir) inspeccionarMapa(o.ir);
    else setTimeout(function () { var p = el.svg.querySelector(".gm-hs:not(.gm-visto)") || el.svg.querySelector(".gm-hs"); if (p) p.focus({ preventScroll: true }); }, 50);
  }
  function cerrar() {
    if (!el.raiz) return;
    pararCrono(true);
    el.ficha.classList.remove("gm-ver"); el.capa.classList.remove("gm-ver"); st.actual = null;
    st.abierto = false; el.raiz.classList.remove("gm-abierto"); document.body.classList.remove("con-gemba");
    if (app && app.alCerrarPlanta && !document.body.classList.contains("con-planta")) app.alCerrarPlanta();
  }
  /* Desde la planta 3D: solo la tarjeta, encima de la planta, con el turno de la planta. */
  function inspeccionar(id, o) {
    o = o || {}; construir();
    if (o.turno) st.turno = o.turno;
    if (st.abierto) { inspeccionarMapa(id); return; }
    abrirFicha(id, st.turno);
  }

  window.DM_GEMBA = {
    IDS: IDS, conectar: function (a) { app = a; }, abrir: abrir, cerrar: cerrar, inspeccionar: inspeccionar, resumen: resumen,
    abierto: function () { return st.abierto; }, ventana: ventana
  };
})();
