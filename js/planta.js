/* Planta 3 virtual en CSS 3D (sin librerías). 1 m = 100 px.
   Mundo: x a la derecha, y hacia arriba, z hacia la entrada (la cámara arranca mirando a −z). */
(function () {
  var C = window.DM_CASO, A = window.DM_ARTE, G = window.DM_GUIONES;
  var M = 100, OJO = 1.6;
  var cam = { x: 0, z: 4.5, yaw: 0, pitch: -4 };
  var st = { abierto: false, turno: 2, modo: "libre", teclas: {}, sprites: [], sucio: true, persp: 700, raf: 0, tour: 0 };
  var el = {}, app = null;

  /* ---------- Constructores ---------- */
  function sombra(hex, f) { return A.oscurecer(hex, f); }
  function cara(w, h, tf, estilo, html, cls) {
    return '<div class="f' + (cls ? " " + cls : "") + '" style="width:' + w + 'px;height:' + h + 'px;margin:' + (-h / 2) + 'px 0 0 ' + (-w / 2) + 'px;transform:' + tf + ';' + (estilo || "") + '">' + (html || "") + '</div>';
  }
  function caja(o) {
    var X = o.x * M, Y = -(o.y + o.h / 2) * M, Z = o.z * M, W = o.w * M, H = o.h * M, D = o.d * M, c = o.c;
    var s = '<div class="o"' + (o.obj ? ' data-obj="' + o.obj + '"' : "") + '>';
    s += cara(W, H, "translate3d(" + X + "px," + Y + "px," + (Z + D / 2) + "px)", "background:" + (o.cf || c), o.frente);
    if (!o.sinAtras) s += cara(W, H, "translate3d(" + X + "px," + Y + "px," + (Z - D / 2) + "px) rotateY(180deg)", "background:" + sombra(c, 0.8));
    s += cara(D, H, "translate3d(" + (X + W / 2) + "px," + Y + "px," + Z + "px) rotateY(90deg)", "background:" + (o.cd || sombra(c, 0.86)), o.der);
    s += cara(D, H, "translate3d(" + (X - W / 2) + "px," + Y + "px," + Z + "px) rotateY(-90deg)", "background:" + (o.ci || sombra(c, 0.92)), o.izq);
    s += cara(W, D, "translate3d(" + X + "px," + (Y - H / 2) + "px," + Z + "px) rotateX(90deg)", "background:" + (o.ct || sombra(c, 1.08)), o.arriba);
    return s + "</div>";
  }
  function plano(o) {
    var tf = "translate3d(" + o.x * M + "px," + (-o.y * M) + "px," + o.z * M + "px)" + (o.ry ? " rotateY(" + o.ry + "deg)" : "") + (o.rx ? " rotateX(" + o.rx + "deg)" : "");
    var s = cara(o.w * M, o.h * M, tf, (o.c ? "background:" + o.c + ";" : "") + (o.estilo || ""), o.html, o.cls);
    return o.obj ? '<div class="o" data-obj="' + o.obj + '">' + s + "</div>" : s;
  }
  function sprite(o) {
    st.sprites.push(o);
    return '<div class="spr' + (o.cls ? " " + o.cls : "") + '" id="spr-' + o.id + '"' + (o.obj ? ' data-obj="' + o.obj + '"' : "") +
      ' style="width:' + o.w * M + 'px;height:' + o.h * M + 'px;margin:' + (-o.h * M / 2) + 'px 0 0 ' + (-o.w * M / 2) + 'px">' + o.html + "</div>";
  }
  function letreroHTML(t1, t2, color, chico) {
    return '<div class="p-letrero' + (chico ? " chico" : "") + '" style="--c:' + (color || "#D42A2F") + '"><b>' + t1 + "</b>" + (t2 ? "<span>" + t2 + "</span>" : "") + "</div>";
  }
  function tambo(id, x, z, etq, color) {
    return sprite({ id: id, x: x, z: z, w: 0.62, h: 0.9, obj: id.split("_")[0] + "_" + id.split("_")[1], html:
      '<svg viewBox="0 0 62 90"><rect x="2" y="4" width="58" height="84" rx="8" fill="' + (color || "#2B5FA6") + '"/><rect x="2" y="16" width="58" height="5" fill="rgba(0,0,0,.25)"/><rect x="2" y="70" width="58" height="5" fill="rgba(0,0,0,.25)"/><ellipse cx="31" cy="6" rx="29" ry="5" fill="rgba(255,255,255,.25)"/><rect x="12" y="34" width="38" height="22" rx="3" fill="#fff"/><text x="31" y="50" text-anchor="middle" font-size="12" font-weight="700" font-family="Bahnschrift,Arial" fill="#2A2F38">' + etq + "</text></svg>" });
  }
  function persona(pid, x, z, est) {
    return sprite({ id: "pj_" + pid, x: x, z: z, w: 0.86, h: 1.74, obj: "pj_" + pid, cls: "persona", est: est,
      html: '<svg viewBox="0 0 200 404">' + A.personaje(pid, { cuerpo: "completo" }) + "</svg>" + '<div class="p-nombre">' + C.personajes[pid].nombre + "</div>" });
  }
  function ventiladorHTML(id) {
    var s = '<svg viewBox="-60 -60 120 120" class="p-vent" id="' + id + '"><circle r="56" fill="#E9ECEF" stroke="#59616D" stroke-width="5"/><g class="aspas">';
    for (var i = 0; i < 5; i++) s += '<path transform="rotate(' + i * 72 + ')" d="M0 0 Q18 -12 8 -48 Q-10 -34 0 0 Z" fill="#7B8592"/>';
    return s + '</g><circle r="7" fill="#3E4652"/></svg>';
  }
  function carritoCaja(id, x, z, n) {
    var s = caja({ x: x, y: 0.15, z: z, w: 1.2, h: 0.05, d: 0.7, c: "#59616D", obj: id }) + caja({ x: x, y: 0.75, z: z, w: 1.2, h: 0.05, d: 0.7, c: "#59616D", obj: id });
    [[-0.58, -0.33], [0.58, -0.33], [-0.58, 0.33], [0.58, 0.33]].forEach(function (p) { s += caja({ x: x + p[0], y: 0.05, z: z + p[1], w: 0.05, h: 1.05, d: 0.05, c: "#4A515C", obj: id }); });
    for (var i = 0; i < n; i++) s += caja({ x: x - 0.35 + (i % 3) * 0.35, y: i < 3 ? 0.2 : 0.8, z: z, w: 0.3, h: 0.04 + 0.01 * (i % 2), d: 0.6, c: "#3A404A", obj: id });
    return s;
  }

  function construirMundo() {
    st.sprites = [];
    var s = "";
    // Piso, pasillo y franjas
    s += plano({ x: 0, y: 0, z: -14, w: 14, h: 42, rx: 90, cls: "p-piso" });
    s += plano({ x: -1.75, y: 0.01, z: -14, w: 0.1, h: 40, rx: 90, c: "#F3C318" }) + plano({ x: 1.75, y: 0.01, z: -14, w: 0.1, h: 40, rx: 90, c: "#F3C318" });
    // Muros
    s += plano({ x: 6.6, y: 2.6, z: -14, w: 42, h: 5.2, ry: -90, cls: "p-muro" });
    s += plano({ x: -6.6, y: 2.6, z: -14, w: 42, h: 5.2, ry: 90, cls: "p-muro" });
    s += plano({ x: 0, y: 2.6, z: -34.6, w: 13.2, h: 5.2, cls: "p-muro fondo", html: '<div class="p-rotulo-muro">Interiores Sierra Madre · Planta 3 · Línea L2 laminado de puertas</div>' });
    s += plano({ x: 0, y: 2.6, z: 6.4, w: 13.2, h: 5.2, ry: 180, cls: "p-muro" });
    // Estaciones 10, 20, 60, 80: contexto
    [["10", "Moldeo", -4.4, -1], ["20", "Rebabeo", -4.4, -6], ["60", "Recorte", 4.2, -16.2], ["80", "Empaque", 4.2, -24]].forEach(function (e) {
      s += caja({ x: e[2], y: 0, z: e[3], w: 2.2, h: 1.4, d: 1.6, c: "#8C96A1" });
      s += plano({ x: e[2], y: 3.2, z: e[3], w: 1.7, h: 0.5, html: letreroHTML(e[0] + " · " + e[1], "", "#3E4652", true) });
    });

    // ===== Estación 30 · Adhesivo
    s += plano({ x: 3.8, y: 3.3, z: -2, w: 2.4, h: 0.6, html: letreroHTML("30 · Adhesivo", "") });
    s += caja({ x: 3.6, y: 0, z: -2, w: 2.2, h: 0.92, d: 1.1, c: "#6B7480", obj: "e30_banco" });
    s += caja({ x: 3.5, y: 0.92, z: -2, w: 1.3, h: 0.04, d: 0.8, c: "#3A404A", obj: "e30_banco" });
    s += caja({ x: 4.35, y: 0.92, z: -1.75, w: 0.12, h: 0.28, d: 0.1, c: "#22262D", obj: "e30_pistola" });
    s += tambo("e30_tambos_1", 5.5, -0.9, "ADH v2") + tambo("e30_tambos_2", 5.6, -1.7, "ADH v2") + tambo("e30_tambos_3", 5.5, -2.5, "ADH v2");
    s += plano({ x: 6.55, y: 2.6, z: -3.2, w: 1.2, h: 1.2, ry: -90, obj: "e30_extractor", html: ventiladorHTML("vent30") + '<div class="p-tag">OT 4471</div>' });
    s += persona("beto", 3.0, -2.9, "e30");

    // ===== Estación 40 · Reposo
    s += plano({ x: 3.8, y: 3.3, z: -7, w: 2.4, h: 0.6, html: letreroHTML("40 · Reposo", "") });
    s += carritoCaja("e40_carrito", 3.1, -6.4, 3) + carritoCaja("e40_carrito", 4.6, -7.6, 6);
    s += plano({ x: 6.55, y: 1.9, z: -6.4, w: 1.3, h: 1.0, ry: -90, obj: "e40_ods", html: '<div class="p-ods"><b>ODS: ADHESIVO</b><span>TIEMPO ABIERTO</span><strong>5 – 8 min</strong></div>' });
    s += plano({ x: 6.56, y: 2.3, z: -8.4, w: 1.6, h: 1.8, ry: -90, obj: "e40_pared", cls: "p-pared-vacia" });
    s += persona("marcos", 2.3, -8.6, "e40");

    // ===== Estación 50 · Laminado
    s += plano({ x: 3.8, y: 3.3, z: -12, w: 2.4, h: 0.6, html: letreroHTML("50 · Laminado", "") });
    s += caja({ x: 3.7, y: 0, z: -12, w: 2.4, h: 0.9, d: 1.3, c: "#59616D", obj: "e50_mesa" });
    s += caja({ x: 3.6, y: 0.9, z: -12, w: 1.5, h: 0.03, d: 0.95, c: "#2E333B", obj: "e50_mesa" });
    s += caja({ x: 4.6, y: 0.95, z: -11.7, w: 0.2, h: 0.2, d: 0.9, c: "#9AA3AE", obj: "e50_mesa" });
    s += plano({ x: 6.55, y: 2.2, z: -10.6, w: 1.0, h: 0.5, ry: -90, obj: "e50_termo", html: '<div class="p-termo"><span id="p-temp">29 °C</span></div>' });
    s += plano({ x: 6.55, y: 2.7, z: -12.8, w: 1.1, h: 1.1, ry: -90, obj: "e50_extractor", html: ventiladorHTML("vent50") });
    s += persona("rosa", 2.75, -12.9, "e50");

    // ===== Ingeniería (Paty)
    s += caja({ x: -4.2, y: 0, z: -11, w: 1.8, h: 0.76, d: 0.9, c: "#9AA3AE" });
    s += caja({ x: -4.2, y: 0.76, z: -11.2, w: 0.7, h: 0.45, d: 0.05, c: "#22262D" });
    s += plano({ x: -4.2, y: 3.0, z: -11, w: 1.8, h: 0.5, html: letreroHTML("Ingeniería de proceso", "", "#2F5C8F", true) });
    s += persona("paty", -3.2, -11.8, "ing");

    // ===== Estación 70 · Inspección
    s += plano({ x: 3.8, y: 3.3, z: -20, w: 2.4, h: 0.6, html: letreroHTML("70 · Inspección", "") });
    s += caja({ x: 3.8, y: 0, z: -20, w: 2.4, h: 0.88, d: 1.2, c: "#CDD3DA", obj: "e70_piezas" });
    s += plano({ x: 3.3, y: 1.18, z: -20, w: 0.55, h: 0.62, ry: -70, obj: "e70_piezas", html: '<svg viewBox="0 0 182 220">' + A.panel({ burbuja: true }) + "</svg>" });
    s += plano({ x: 4.2, y: 1.18, z: -20, w: 0.55, h: 0.62, ry: -70, obj: "e70_piezas", html: '<svg viewBox="0 0 182 220">' + A.panel({}) + "</svg>" });
    s += plano({ x: 6.55, y: 2.1, z: -20.3, w: 1.8, h: 0.8, ry: -90, obj: "e70_letrero", html: '<div class="p-aviso">SIN MUESTRA LÍMITE</div>' });
    s += persona("lupita", 2.5, -21, "e70");

    // ===== Bodega y tablero
    s += plano({ x: -4.2, y: 3.4, z: -24, w: 2.8, h: 0.6, html: letreroHTML("Bodega y tablero", "", "#3E4652") });
    s += caja({ x: -4.8, y: 0, z: -27.5, w: 2.6, h: 0.08, d: 1.0, c: "#D45A1F", obj: "bod_tambos" }) + caja({ x: -4.8, y: 1.3, z: -27.5, w: 2.6, h: 0.08, d: 1.0, c: "#D45A1F", obj: "bod_vinil" });
    [[-6.05, -27.05], [-3.55, -27.05], [-6.05, -27.95], [-3.55, -27.95]].forEach(function (p) { s += caja({ x: p[0], y: 0, z: p[1], w: 0.08, h: 2.6, d: 0.08, c: "#B8481A" }); });
    s += tambo("bod_tambos_1", -5.6, -27.2, "ADH") + tambo("bod_tambos_2", -4.8, -27.2, "ADH") + tambo("bod_tambos_3", -4.0, -27.2, "ADH");
    for (var i = 0; i < 3; i++) s += caja({ x: -5.6 + i * 0.8, y: 1.38, z: -27.5, w: 0.7, h: 0.42, d: 0.42, c: "#3A404A", obj: "bod_vinil", frente: '<div class="p-etq">LOTE 4512</div>' });
    s += plano({ x: -6.55, y: 1.8, z: -24.6, w: 1.0, h: 1.3, ry: 90, obj: "bod_ficha", html: '<div class="p-ficha"><b>Ficha técnica · adhesivo</b><table><tr><td>20 °C</td><td>4–8 min</td></tr><tr><td>23 °C</td><td>3–6 min</td></tr><tr><td>26 °C</td><td>2.5–5 min</td></tr><tr><td>29 °C</td><td>2–4 min</td></tr><tr><td>32 °C</td><td>1.5–3 min</td></tr></table></div>' });
    s += plano({ x: -6.55, y: 1.9, z: -30.2, w: 2.0, h: 1.4, ry: 90, obj: "bod_tablero", html: '<div class="p-tablero"><b>Tablero de mantenimiento</b><div class="cards"><i></i><i></i><i class="vieja">OT 4471<br>extractor<br>sem. −6</i><i></i><i></i></div></div>' });
    s += persona("donchuy", -3.6, -30.6, "bod") + persona("ana", -2.9, -26.4, "bod");
    if (window.DM_HALLAZGOS) s += gembaMundo();
    return s;
  }

  /* ---------- Gemba: puntos con lupa (G01–G11, ver js/gemba.js) ---------- */
  var PINES = { G01: [4.35, -10.2, 1.75], G02: [6.25, -8.4, 3.2], G03: [6.3, -10.6, 2.95], G04: [6.3, -12.8, 3.75], G05: [6.25, -6.4, 2.95], G06: [-6.0, -25.4, 2.75],
    G07: [3.8, -20, 1.95], G08: [-4.8, -27.5, 2.45], G09: [3.0, -2.9, 2.4], G10: [4.6, -11.7, 1.6], G11: [4.35, -1.75, 1.75] };
  function gembaMundo() {
    var s = carritoCaja("gm_G01", 4.35, -10.2, 6) + tambo("gm_G06_1", -6.0, -25.4, "ADH v2", "#2E9461");
    Object.keys(PINES).forEach(function (id) {
      var p = PINES[id];
      s += sprite({ id: "pin_" + id, x: p[0], z: p[1], w: 0.5, h: p[2], cls: "gm-spr", html: '<div class="gm-pin" data-obj="gm_' + id + '" title="Punto de observación ' + id + '"><i></i></div>' });
    });
    return s;
  }
  function pintarPines() {
    if (!el.raiz || !app) return;
    var v = ((app.estado().gemba || {}).vistos) || [];
    el.raiz.querySelectorAll(".gm-pin").forEach(function (n) { n.classList.toggle("gm-visto", v.indexOf(n.dataset.obj.slice(3)) >= 0); });
    var b = el.raiz.querySelector('[data-p="gemba"]'); if (b && window.DM_HALLAZGOS) b.textContent = "Gemba · lupa (" + v.length + "/" + Object.keys(window.DM_HALLAZGOS).length + ")";
  }

  /* ---------- Objetos: qué se ve y qué se anota ---------- */
  function turnoTxt() { return ["1.er", "2.º", "3.er"][st.turno - 1] + " turno"; }
  var OBJ = {
    e30_banco: { est: "e30", t: "Mesa de aplicación", d: function () { return "El operador aplica el adhesivo de pie, sobre el sustrato. No hay reloj ni temporizador a la vista."; }, h: "Est. 30: sin reloj a la vista del operador.", k: "30-reloj" },
    e30_pistola: { est: "e30", t: "Pistola de adhesivo", d: function () { return "Boquilla limpia. Se aplica una capa uniforme, como dice la ODS en el paso 4."; }, h: "Est. 30: una capa con pistola." },
    e30_tambos: { est: "e30", t: "Tambos de adhesivo", d: function () { return "Etiqueta nueva: «ADH v2». Una hoja pegada dice: recibido hace 5 semanas."; }, h: "Est. 30: adhesivo nuevo desde hace 5 semanas.", k: "30-adh" },
    e30_extractor: { est: "e30", t: "Extractor del área de adhesivo", d: function () { return (st.turno === 2 ? "Está apagado." : "Gira lento y hace ruido.") + " Tiene una etiqueta amarilla: OT 4471."; }, h: "Est. 30: extractor con etiqueta OT 4471.", k: "30-ot" },
    e40_carrito: { est: "e40", t: "Carritos de reposo", d: function () { return "Un carrito con 3 sustratos y otro con 6, ya con adhesivo, esperando para laminar."; }, h: "Est. 40: carritos esperando antes de laminar.", k: "40-carr",
      acc: [{ l: "Cronometrar un carrito", f: cronometrar }] },
    e40_ods: { est: "e40", t: "Letrero de la ODS", d: function () { return "«ODS: ADHESIVO · TIEMPO ABIERTO 5–8 min». No menciona la temperatura. El documento completo lo tiene la Ing. Paty."; }, h: "Est. 40: la ODS a la vista dice 5–8 min, sin temperatura.", k: "40-ods" },
    e40_pared: { est: "e40", t: "Pared del reposo", d: function () { return "Pared lisa. No hay reloj ni temporizador."; }, h: "Est. 40: sin reloj ni temporizador.", k: "40-reloj" },
    e50_termo: { est: "e50", t: "Termómetro de pared", d: function () { return "Marca " + temperatura() + " °C · " + turnoTxt() + ", " + ["10:00 a.m.", "4:00 p.m.", "11:00 p.m."][st.turno - 1] + "."; },
      h: function () { return "Est. 50: " + temperatura() + " °C en el " + turnoTxt() + " (termómetro)."; }, k: function () { return st.turno === 2 ? "50-temp" : null; } },
    e50_extractor: { est: "e50", t: "Extractor del área", d: function () { return st.turno === 2 ? "Parado. En este turno no opera." : "Funciona, con ruido."; }, h: function () { return st.turno === 2 ? "Est. 50: extractor parado en el 2.º turno." : "Est. 50: extractor funcionando en el " + turnoTxt() + "."; }, k: function () { return st.turno === 2 ? "50-ext" : null; } },
    e50_mesa: { est: "e50", t: "Mesa de laminado", d: function () { return "Rodillo manual. Se lamina de arriba hacia abajo: la esquina de la manija se pasa al final."; }, h: "Est. 50: la esquina de la manija se lamina al final.", k: "50-orden",
      acc: [{ l: "Comparar espera contra la ficha", f: simulador, si: function () { return app.estado().expediente.indexOf("E06") >= 0; }, no: "Primero encuentren qué documento dice cuánto tiempo hay para laminar." }] },
    e70_piezas: { est: "e70", t: "Dos piezas DP-220", d: function () { return "Una con burbuja junto a la manija y otra sin ella. No hay pieza patrón: ¿dónde está el límite?"; }, h: "Est. 70: burbuja junto a la manija; sin pieza patrón." },
    e70_letrero: { est: "e70", t: "Cartel de inspección", d: function () { return "«SIN MUESTRA LÍMITE». No hay criterio escrito de qué es «burbuja»."; }, h: "Est. 70: sin muestra límite ni criterio escrito.", k: "70-muestra" },
    bod_ficha: { est: "bod", t: "Ficha técnica del adhesivo", d: function () { return "El tiempo abierto depende de la temperatura: 20 °C → 4–8 min · 23 °C → 3–6 min · 26 °C → 2.5–5 min · 29 °C → 2–4 min · 32 °C → 1.5–3 min."; }, h: "Bodega: ficha técnica: a 29 °C la ventana es de 2–4 min.", k: "bod-ficha", ev: "E06" },
    bod_tablero: { est: "bod", t: "Tablero de mantenimiento", d: function () { return "Tarjetas amarillas. Una dice «OT 4471 · extractor área adhesivo» y lleva seis semanas sin moverse."; }, h: "Bodega: tarjeta OT 4471 seis semanas sin moverse.", k: "bod-ot" },
    bod_vinil: { est: "bod", t: "Rollos de vinil", d: function () { return "Etiqueta: LOTE 4512. Según recibo, llegó el día 3."; }, h: "Bodega: lote de vinil 4512, llegó el día 3." },
    bod_tambos: { est: "bod", t: "Tambos de adhesivo", d: function () { return "Del proveedor nuevo. Ya no queda ningún tambo del adhesivo anterior."; }, h: "Bodega: solo hay adhesivo del proveedor nuevo." }
  };
  var CLAVE_EJ2 = [
    ["e30", "30-adh", "Adhesivo nuevo desde hace 5 semanas"], ["e30", "30-ot", "Extractor con etiqueta OT 4471"], ["e30", "30-reloj", "Sin reloj"],
    ["e40", "40-carr", "Carritos esperando"], ["e40", "40-reloj", "Sin reloj"], ["e40", "40-ods", "ODS 5–8 min a la vista"], ["e40", "40-crono", "Espera real 7–9 min en T2"],
    ["e50", "50-temp", "29 °C en T2"], ["e50", "50-ext", "Extractor parado"], ["e50", "50-orden", "Esquina de la manija al final"],
    ["e70", "70-muestra", "Sin muestra límite"],
    ["bod", "bod-ficha", "Ficha técnica (3–6 min a 23 °C; 2–4 a 29 °C)"], ["bod", "bod-ot", "Tarjeta OT 4471 sin moverse"]
  ];

  function temperatura() {
    var base = [22.1, 28.9, 24.0][st.turno - 1];
    st.lect = st.lect || {};
    if (st.lect[st.turno] == null) st.lect[st.turno] = (base + (Math.random() * 0.6 - 0.3)).toFixed(1);
    return st.lect[st.turno];
  }

  /* ---------- Bitácora ---------- */
  function anotar(obj) {
    var o = OBJ[obj]; if (!o) return;
    var e = app.estado(); e.gemba = e.gemba || { notas: [], claves: [], visitadas: [] };
    var h = typeof o.h === "function" ? o.h() : o.h, k = typeof o.k === "function" ? o.k() : o.k;
    if (e.gemba.notas.indexOf(h) < 0) e.gemba.notas.push(h);
    if (k && e.gemba.claves.indexOf(k) < 0) e.gemba.claves.push(k);
    if (o.ev) app.registrarEv([o.ev]);
    app.guardar(); pintarBitacora();
  }
  function pintarBitacora() {
    if (!el.bit) return;
    pintarPines();
    var e = app.estado(), g = e.gemba || { notas: [], claves: [], visitadas: [] }, fac = app.facilitador();
    var html = '<h4>Bitácora del gemba</h4><p class="ayuda">' + g.notas.length + " observaciones · " + g.visitadas.length + " de 5 estaciones</p>";
    html += g.notas.length ? "<ul>" + g.notas.map(function (n) { return "<li>" + n + "</li>"; }).join("") + "</ul>" : '<p class="vacio">Toquen lo que vean en la planta: lo que observen se anota aquí.</p>';
    if (fac) {
      html += '<h4>Clave del ejercicio 2 <small>(solo facilitador)</small></h4><ul class="clave">' + CLAVE_EJ2.map(function (c) {
        var ok = g.claves.indexOf(c[1]) >= 0; return '<li class="' + (ok ? "ok" : "") + '">' + (ok ? "✓ " : "○ ") + c[2] + "</li>";
      }).join("") + "</ul>";
    }
    el.bit.innerHTML = html;
  }

  /* ---------- Acciones ---------- */
  function cronometrar(caja) {
    if (st.turno !== 2) { caja.innerHTML = "<p>El expediente no tiene mediciones de espera en este turno. Cambien al 2.º turno, donde están las quejas.</p>"; return; }
    var seg = 420 + Math.floor(Math.random() * 120);
    caja.innerHTML = '<div class="crono"><span id="cr">0:00</span><small>cronómetro en el carrito · 2.º turno</small></div>';
    var t0 = performance.now(), dur = 2400;
    (function paso(now) {
      var k = Math.min(1, (now - t0) / dur), v = Math.round(seg * k);
      var x = caja.querySelector("#cr"); if (!x) return;
      x.textContent = Math.floor(v / 60) + ":" + ("0" + v % 60).slice(-2);
      if (k < 1) requestAnimationFrame(paso);
      else {
        caja.insertAdjacentHTML("beforeend", "<p>El carrito esperó <b>" + Math.floor(seg / 60) + " min " + seg % 60 + " s</b> antes de laminar.</p>");
        var e = app.estado(); e.gemba = e.gemba || { notas: [], claves: [], visitadas: [] };
        var h = "Est. 40: un carrito del 2.º turno esperó " + Math.floor(seg / 60) + " min " + seg % 60 + " s (cronómetro).";
        e.gemba.notas.push(h); if (e.gemba.claves.indexOf("40-crono") < 0) e.gemba.claves.push("40-crono");
        app.guardar(); pintarBitacora();
      }
    })(t0);
  }

  function ventana(temp) {
    var pts = [[20, 4, 8], [23, 3, 6], [26, 2.5, 5], [29, 2, 4], [32, 1.5, 3]];
    if (temp <= 20) return [4, 8]; if (temp >= 32) return [1.5, 3];
    for (var i = 0; i < pts.length - 1; i++) if (temp >= pts[i][0] && temp <= pts[i + 1][0]) {
      var k = (temp - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
      return [pts[i][1] + k * (pts[i + 1][1] - pts[i][1]), pts[i][2] + k * (pts[i + 1][2] - pts[i][2])];
    }
  }
  function simulador(caja) {
    caja.innerHTML = '<div class="sim"><label>Temperatura de la nave <output id="so-t">29 °C</output><input type="range" id="si-t" min="20" max="32" step="0.5" value="29"></label>' +
      '<label>Espera del carrito <output id="so-e">8 min</output><input type="range" id="si-e" min="1" max="10" step="0.5" value="8"></label>' +
      '<svg viewBox="0 0 320 70" class="sim-barra"><rect x="10" y="22" width="300" height="20" rx="4" fill="#E3E7EC"/><rect id="sb-v" y="22" height="20" fill="#2E9461"/><line id="sb-e" y1="12" y2="52" stroke="#D42A2F" stroke-width="4"/>' +
      '<text x="10" y="66" font-size="11" fill="#59616D">0</text><text x="306" y="66" font-size="11" fill="#59616D" text-anchor="end">10 min</text></svg><p id="sim-msg"></p>' +
      '<p class="ayuda">Ventana tomada de la ficha técnica (E06), interpolada entre sus renglones. Es ilustrativa.</p></div>';
    function pinta() {
      var tt = +caja.querySelector("#si-t").value, ee = +caja.querySelector("#si-e").value, v = ventana(tt);
      caja.querySelector("#so-t").textContent = tt + " °C"; caja.querySelector("#so-e").textContent = ee + " min";
      var r = caja.querySelector("#sb-v"); r.setAttribute("x", 10 + v[0] * 30); r.setAttribute("width", (v[1] - v[0]) * 30);
      var l = caja.querySelector("#sb-e"); l.setAttribute("x1", 10 + ee * 30); l.setAttribute("x2", 10 + ee * 30);
      var dentro = ee >= v[0] && ee <= v[1];
      caja.querySelector("#sim-msg").innerHTML = "Ventana: <b>" + v[0].toFixed(1) + "–" + v[1].toFixed(1) + " min</b>. Con " + ee + " min de espera, el laminado queda <b class='" + (dentro ? "ok" : "mal") + "'>" + (dentro ? "dentro" : (ee > v[1] ? "fuera (tarde)" : "fuera (temprano)")) + "</b> de la ventana.";
    }
    caja.querySelectorAll("input").forEach(function (i) { i.oninput = pinta; }); pinta();
  }

  function abrirDetalle(id) {
    if (id.indexOf("gm_") === 0) { if (window.DM_GEMBA) { el.det.classList.remove("ver"); window.DM_GEMBA.inspeccionar(id.slice(3), { turno: st.turno }); } return; }
    if (id.indexOf("pj_") === 0) {
      var pid = id.slice(3), turnoPj = { rosa: 2, beto: 2, marcos: 2 }[pid];
      if (turnoPj && st.turno !== turnoPj) { detalle(C.personajes[pid].nombre, "<p>" + C.personajes[pid].nombre + " trabaja en el 2.º turno. Cambien de turno para entrevistarle.</p>"); return; }
      app.abrirChat(pid); return;
    }
    var o = OBJ[id]; if (!o) return;
    visitar(o.est);
    var html = "<p>" + o.d() + "</p>";
    if (o.ev) html += '<p class="ayuda">Recibieron la evidencia ' + o.ev + " (" + C.evidencias[o.ev].titulo + ").</p>";
    (o.acc || []).forEach(function (a, i) { html += '<button class="btn" data-acc="' + i + '">' + a.l + "</button>"; });
    html += '<div class="acc-res"></div>';
    detalle(o.t, html);
    (o.acc || []).forEach(function (a, i) {
      el.det.querySelector('[data-acc="' + i + '"]').onclick = function () {
        var res = el.det.querySelector(".acc-res");
        if (a.si && !a.si()) { res.innerHTML = "<p>" + a.no + "</p>"; return; }
        a.f(res);
      };
    });
    anotar(id);
  }
  function detalle(titulo, html) {
    el.det.innerHTML = '<button class="cerrar-x" aria-label="Cerrar">×</button><h3>' + titulo + "</h3>" + html;
    el.det.classList.add("ver");
    el.det.querySelector(".cerrar-x").onclick = function () { el.det.classList.remove("ver"); };
  }
  function visitar(est) {
    var e = app.estado(); e.gemba = e.gemba || { notas: [], claves: [], visitadas: [] };
    if (est && ["e30", "e40", "e50", "e70", "bod"].indexOf(est) >= 0 && e.gemba.visitadas.indexOf(est) < 0) { e.gemba.visitadas.push(est); app.guardar(); }
  }

  /* ---------- Turno ---------- */
  function ponerTurno(n) {
    st.turno = n;
    el.raiz.dataset.turno = n;
    el.raiz.querySelectorAll("[data-turno-b]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.turnoB === n); });
    var t = el.raiz.querySelector("#p-temp"); if (t) t.textContent = temperatura() + " °C";
    el.raiz.querySelector("#vent30").classList.toggle("gira", n !== 2);
    el.raiz.querySelector("#vent30").classList.add("lento");
    el.raiz.querySelector("#vent50").classList.toggle("gira", n !== 2);
    ["rosa", "beto", "marcos"].forEach(function (p) { var s = el.raiz.querySelector("#spr-pj_" + p); if (s) s.classList.toggle("fuera", n !== 2); });
  }

  /* ---------- Cámara ---------- */
  function aplicarCamara() {
    el.mundo.style.transform = "translateZ(" + st.persp + "px) rotateX(" + cam.pitch + "deg) rotateY(" + cam.yaw + "deg) translate3d(" + (-cam.x * M) + "px," + (OJO * M) + "px," + (-cam.z * M) + "px)";
    for (var i = 0; i < st.sprites.length; i++) {
      var s = st.sprites[i], n = s.nodo || (s.nodo = document.getElementById("spr-" + s.id));
      if (n) n.style.transform = "translate3d(" + s.x * M + "px," + (-s.h / 2 * M) + "px," + s.z * M + "px) rotateY(" + (-cam.yaw) + "deg)";
    }
    pintarMapa();
  }
  function permitido(x, z) {
    if (z > 5.6 || z < -33) return false;
    if (x > 2.2 || x < -5.4) return false;
    if (x < -2.2 && z > -22.5 && !(z < -9.6 && z > -12.6 && x > -3.3)) return false;
    if (x < -3.3 && z < -26.6 && z > -28.4) return false;
    return true;
  }
  function bucle(ts) {
    if (!st.abierto) return;
    var k = st.teclas, v = (k.Shift ? 4.2 : 2.4) / 60, giro = 1.8;
    if (st.modo === "libre") {
      var f = 0, l = 0;
      if (k.w || k.ArrowUp) f += 1; if (k.s || k.ArrowDown) f -= 1;
      if (k.a) l -= 1; if (k.d) l += 1;
      if (k.ArrowLeft || k.q) cam.yaw -= giro; if (k.ArrowRight || k.e) cam.yaw += giro;
      if (f || l) {
        var r = cam.yaw * Math.PI / 180, nx = cam.x + (Math.sin(r) * f + Math.cos(r) * l) * v, nz = cam.z + (-Math.cos(r) * f + Math.sin(r) * l) * v;
        if (permitido(nx, cam.z)) cam.x = nx; if (permitido(cam.x, nz)) cam.z = nz;
        st.sucio = true; estacionCercana();
      }
      if (k.ArrowLeft || k.ArrowRight || k.q || k.e) st.sucio = true;
    }
    if (st.sucio) { aplicarCamara(); st.sucio = false; }
    st.raf = requestAnimationFrame(bucle);
  }
  var PARADAS = {
    e30: { x: 0.2, z: 0.6, yaw: 58, pitch: -7 }, e40: { x: 0.1, z: -4.4, yaw: 58, pitch: -7 }, e50: { x: 0.1, z: -9.4, yaw: 60, pitch: -6 },
    e70: { x: 0.1, z: -17.2, yaw: 58, pitch: -7 }, bod: { x: 0.4, z: -23.2, yaw: -58, pitch: -5 }, ing: { x: 0.4, z: -9.6, yaw: -64, pitch: -6 },
    inicio: { x: 0, z: 4.5, yaw: 0, pitch: -4 }
  };
  function volar(dest, ms) {
    return new Promise(function (ok) {
      var o = { x: cam.x, z: cam.z, yaw: cam.yaw, pitch: cam.pitch }, t0 = performance.now(), tk = ++st.tour;
      var dy = dest.yaw - o.yaw; while (dy > 180) dy -= 360; while (dy < -180) dy += 360;
      (function paso(now) {
        if (tk !== st.tour || !st.abierto) return ok(false);
        var k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        var bob = Math.sin(k * Math.PI * 8) * 0.6 * (1 - Math.abs(2 * k - 1));
        cam.x = o.x + (dest.x - o.x) * e; cam.z = o.z + (dest.z - o.z) * e;
        cam.yaw = o.yaw + dy * e; cam.pitch = o.pitch + (dest.pitch - o.pitch) * e + bob;
        st.sucio = true;
        if (k < 1) requestAnimationFrame(paso); else { estacionCercana(); ok(true); }
      })(t0);
    });
  }
  function estacionCercana() {
    var mejor = null, d = 99;
    C.estaciones.forEach(function (e) { var p = PARADAS[e.id], dd = Math.hypot(p.x - cam.x, p.z - cam.z); if (dd < d) { d = dd; mejor = e; } });
    if (mejor && d < 3.2) {
      if (st.estActual !== mejor.id) {
        st.estActual = mejor.id;
        el.hud.querySelector(".p-est").innerHTML = "<b>" + (mejor.num === "B" ? "" : "Estación " + mejor.num + " · ") + mejor.nombre + "</b><span>" + mejor.desc + "</span>" +
          (st.modo === "libre" ? '<em>Pregunta guía: ' + mejor.pregunta + "</em>" : "");
        el.hud.querySelector(".p-est").classList.add("ver");
        el.raiz.querySelectorAll("[data-ir]").forEach(function (b) { b.classList.toggle("aqui", b.dataset.ir === mejor.id); });
      }
    } else if (st.estActual) { st.estActual = null; el.hud.querySelector(".p-est").classList.remove("ver"); el.raiz.querySelectorAll("[data-ir]").forEach(function (b) { b.classList.remove("aqui"); }); }
  }

  async function recorrido() {
    st.modo = "tour"; el.raiz.classList.add("en-tour"); el.det.classList.remove("ver");
    ponerTurno(2);
    cam.x = 0; cam.z = 5.2; cam.yaw = 0; cam.pitch = -2; st.sucio = true;
    var tk0 = st.tour + 1, rot = el.raiz.querySelector(".p-rotulo-tour");
    rot.innerHTML = "<b>Lunes, 4:00 p.m. · 2.º turno</b><span>Planta 3 · Línea L2 de laminado de puertas</span>"; rot.classList.add("ver");
    await new Promise(function (r) { setTimeout(r, 2600); });
    var ids = ["e30", "e40", "e50", "e70", "bod"];
    for (var i = 0; i < ids.length; i++) {
      var ok = await volar(PARADAS[ids[i]], i === 0 ? 4200 : 3600);
      if (!ok || st.modo !== "tour") return;
      rot.innerHTML = "<span>" + G.v2_rotulos[i].texto + "</span>"; rot.classList.add("ver");
      var tk = st.tour, t0 = performance.now(), base = cam.yaw;
      while (performance.now() - t0 < 6800) {
        if (tk !== st.tour || st.modo !== "tour") return;
        cam.yaw = base + Math.sin((performance.now() - t0) / 6800 * Math.PI) * 14; st.sucio = true;
        await new Promise(function (r) { requestAnimationFrame(r); });
      }
      rot.classList.remove("ver");
    }
    rot.innerHTML = "<b>Ahora recórranla ustedes</b><span>Caminen, toquen y pregunten. Lo que observen se anota en la bitácora.</span>"; rot.classList.add("ver");
    setTimeout(function () { rot.classList.remove("ver"); }, 5000);
    terminarTour();
    if (tk0) {}
  }
  function terminarTour() { st.modo = "libre"; st.tour++; el.raiz.classList.remove("en-tour"); }

  /* ---------- Minimapa ---------- */
  function pintarMapa() {
    var p = el.mapa && el.mapa.querySelector("#yo"); if (!p) return;
    var x = 70 + cam.x * 9, y = 20 + (6 - cam.z) * 6.2;
    p.setAttribute("transform", "translate(" + x + "," + y + ") rotate(" + cam.yaw + ")");
  }
  function mapaSVG() {
    var s = '<svg viewBox="0 0 140 270"><rect x="10" y="20" width="120" height="250" rx="4" fill="#2A2F38"/><rect x="54" y="20" width="32" height="250" fill="#3E4652"/>';
    [["30", 104, 20 + 8 * 6.2], ["40", 104, 20 + 13 * 6.2], ["50", 104, 20 + 18 * 6.2], ["70", 104, 20 + 26 * 6.2], ["B", 28, 20 + 33.5 * 6.2], ["Ing", 30, 20 + 17 * 6.2]].forEach(function (e) {
      s += '<rect x="' + (e[1] - 13) + '" y="' + (e[2] - 9) + '" width="26" height="18" rx="3" fill="' + (e[0] === "Ing" ? "#2F5C8F" : "#D42A2F") + '"/><text x="' + e[1] + '" y="' + (e[2] + 4) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" font-family="Bahnschrift,Arial">' + e[0] + "</text>";
    });
    return s + '<g id="yo"><circle r="5" fill="#F3C318"/><path d="M0 -12 L5 -3 L-5 -3 Z" fill="#F3C318"/></g></svg>';
  }

  /* ---------- Apertura ---------- */
  function construir() {
    if (el.raiz) return;
    var d = document.createElement("div"); d.className = "planta"; d.id = "planta"; d.dataset.turno = 2;
    d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Planta virtual");
    d.innerHTML = '<div class="p-vista"><div class="p-mundo"></div><div class="p-calor"></div></div>' +
      '<div class="p-hud"><div class="p-arriba"><img src="img/daimay_blanco.png" alt="DAIMAY" class="barra-logo"><div class="p-titulo"><b>Planta 3 · Línea L2</b><span>Recorrido al gemba</span></div>' +
      '<div class="p-turnos" role="group" aria-label="Turno"><button class="btn chico" data-turno-b="1">1.er turno</button><button class="btn chico" data-turno-b="2" aria-pressed="true">2.º turno</button><button class="btn chico" data-turno-b="3">3.er turno</button></div>' +
      '<div class="p-acc"><button class="btn chico" data-p="tour">Ver recorrido guiado (V2)</button><button class="btn chico" data-p="bit">Bitácora</button>' + (window.DM_GEMBA ? '<button class="btn chico" data-p="gemba">Gemba · lupa</button>' : "") + '<button class="btn chico" data-p="coach">Coach</button><button class="btn chico" data-p="cerrar">Salir de la planta</button></div></div>' +
      '<div class="p-est"></div><div class="p-rotulo-tour"></div>' +
      '<nav class="p-ir" aria-label="Ir a estación">' + C.estaciones.map(function (e) { return '<button class="chev" data-ir="' + e.id + '"><b>' + e.num + "</b>" + e.nombre + "</button>"; }).join("") + '<button class="chev ing" data-ir="ing"><b>Ing</b>Ingeniería</button></nav>' +
      '<div class="p-mapa"></div><div class="p-ayuda">W A S D o flechas para caminar · arrastra para mirar · toca lo que veas</div>' +
      '<div class="p-tactil"><button data-k="w" aria-label="Avanzar">▲</button><button data-k="q" aria-label="Girar a la izquierda">◀</button><button data-k="s" aria-label="Retroceder">▼</button><button data-k="e" aria-label="Girar a la derecha">▶</button></div></div>' +
      '<aside class="p-det"></aside><aside class="p-bit"></aside>';
    document.body.appendChild(d);
    el = { raiz: d, vista: d.querySelector(".p-vista"), mundo: d.querySelector(".p-mundo"), hud: d.querySelector(".p-hud"), det: d.querySelector(".p-det"), bit: d.querySelector(".p-bit"), mapa: d.querySelector(".p-mapa") };
    el.mundo.innerHTML = construirMundo();
    el.mapa.innerHTML = mapaSVG();

    d.querySelectorAll("[data-turno-b]").forEach(function (b) { b.onclick = function () { ponerTurno(+b.dataset.turnoB); }; });
    d.querySelectorAll("[data-ir]").forEach(function (b) { b.onclick = function () { terminarTour(); volar(PARADAS[b.dataset.ir], 2200); visitar(b.dataset.ir); }; });
    d.querySelector('[data-p="tour"]').onclick = function () { recorrido(); };
    d.querySelector('[data-p="bit"]').onclick = function () { pintarBitacora(); el.bit.classList.toggle("ver"); };
    var bg = d.querySelector('[data-p="gemba"]'); if (bg) bg.onclick = function () { window.DM_GEMBA.abrir({ turno: st.turno }); };
    d.querySelector('[data-p="coach"]').onclick = function () { app.abrirChat("coach"); };
    d.querySelector('[data-p="cerrar"]').onclick = cerrar;
    d.querySelectorAll("[data-k]").forEach(function (b) {
      var k = b.dataset.k;
      b.onpointerdown = function (e) { e.preventDefault(); st.teclas[k] = true; };
      b.onpointerup = b.onpointerleave = function () { st.teclas[k] = false; };
    });

    // Mirar arrastrando; clic sin arrastre = tocar objeto
    var drag = null;
    el.vista.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY, mov: 0 }; el.vista.setPointerCapture(e.pointerId); });
    el.vista.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.mov += Math.abs(dx) + Math.abs(dy);
      if (drag.mov > 6) { if (st.modo === "tour") terminarTour(); cam.yaw += dx * 0.22; cam.pitch = Math.max(-38, Math.min(30, cam.pitch - dy * 0.18)); st.sucio = true; }
      drag.x = e.clientX; drag.y = e.clientY;
    });
    el.vista.addEventListener("pointerup", function (e) {
      var fue = drag && drag.mov <= 6; drag = null;
      try { el.vista.releasePointerCapture(e.pointerId); } catch (x) {}
      if (!fue) return;
      var t = document.elementFromPoint(e.clientX, e.clientY);
      var o = t && t.closest && t.closest("[data-obj]");
      if (o) abrirDetalle(o.dataset.obj);
    });
    window.addEventListener("keydown", function (e) {
      if (!st.abierto || /INPUT|TEXTAREA/.test(document.activeElement.tagName) || document.body.classList.contains("con-chat")) return;
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["w", "a", "s", "d", "q", "e", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Shift"].indexOf(k) >= 0) {
        st.teclas[k] = true; if (st.modo === "tour" && k !== "Shift") terminarTour(); if (k.indexOf("Arrow") === 0) e.preventDefault();
      }
      if (e.key === "Escape") { if (el.det.classList.contains("ver")) el.det.classList.remove("ver"); else cerrar(); }
    });
    window.addEventListener("keyup", function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; st.teclas[k] = false; });
    window.addEventListener("resize", medir);
  }
  function medir() { if (!el.vista) return; st.persp = Math.round(el.vista.clientHeight * 0.78); el.vista.style.perspective = st.persp + "px"; st.sucio = true; }

  function abrir(o) {
    o = o || {};
    construir();
    el.raiz.classList.add("abierto"); document.body.classList.add("con-planta");
    st.abierto = true; medir(); ponerTurno(st.turno);
    pintarBitacora(); aplicarCamara();
    cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(bucle);
    if (window.DM_VOZ) window.DM_VOZ.ambiente(true);
    if (o.tour) recorrido(); else if (o.ir) volar(PARADAS[o.ir], 1800);
  }
  function cerrar() {
    if (!el.raiz) return;
    st.abierto = false; terminarTour(); st.teclas = {};
    el.raiz.classList.remove("abierto"); document.body.classList.remove("con-planta");
    if (window.DM_VOZ) window.DM_VOZ.ambiente(false);
    if (app && app.alCerrarPlanta) app.alCerrarPlanta();
  }

  window.DM_PLANTA = { abrir: abrir, cerrar: cerrar, conectar: function (a) { app = a; }, refrescar: pintarBitacora, ventana: ventana, CLAVE_EJ2: CLAVE_EJ2 };
})();
