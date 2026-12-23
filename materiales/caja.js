/* Taller DMAIC. La caja de mesa: genera las piezas que se imprimen a partir de los datos del caso.
   Script clásico (sin módulos) para que las páginas abran igual con doble clic que desde el servidor.

   Cada página de materiales/ declara qué pieza muestra con <body data-pieza="…"> y carga este archivo.
   El caso se elige con ?caso=yellow (por omisión). La configuración del caso vive en casos/<caso>.js y
   dice de dónde leer los datos: scripts del sitio (Yellow) o un JSON dentro de privado/ (Green y Black).

   Parámetros comunes: ?caso=  ?mesas=3  ?pormesa=4  ?reversos=no  ?papel=tabloide (solo el tablero)
   Hoja personal y constancia: ver LEEME.md (parámetros por persona, ?datos=JSON, o pegar el JSON en la página). */
(function () {
  "use strict";

  var Q = new URLSearchParams(location.search);
  var CASO = (Q.get("caso") || "yellow").toLowerCase().replace(/[^a-z0-9_-]/g, "") || "yellow";
  var MESAS = Math.max(1, Math.min(8, parseInt(Q.get("mesas"), 10) || 3));
  var POR_MESA = Math.max(1, Math.min(8, parseInt(Q.get("pormesa"), 10) || 4));
  var REVERSOS = !/^(no|0)$/i.test(Q.get("reversos") || "");
  var CARTA = { w: 215.9, h: 279.4 };
  var SELLOS = [   // ids fijos del contrato, iguales en los tres casos
    { id: "llamada", nombre: "La llamada" }, { id: "junta", nombre: "La junta" }, { id: "gemba", nombre: "Gemba" },
    { id: "dm", nombre: "Definir y medir" }, { id: "analyze", nombre: "Analizar" }, { id: "ic", nombre: "Mejorar y controlar" },
    { id: "cierre", nombre: "Cierre" }
  ];
  var RAMAS = ["Mano de obra", "Método", "Máquina", "Material", "Medición", "Medio ambiente"];
  var RUBRICA = [
    ["Pregunta abierta", "Pregunta cómo, qué pasa o desde cuándo. No se contesta con sí o no."],
    ["Sin buscar culpable", "Pregunta por el proceso, no por quién falló."],
    ["Pide evidencia", "Pide ver el dato, el documento o la pieza."],
    ["Da seguimiento", "Usa la respuesta para hacer la siguiente pregunta."]
  ];

  var registro = {}, M = null;   // M: modelo de la caja ya armado
  var API = window.DM_CAJA = {
    caso: CASO, mesas: MESAS, listo: false, modelo: null,
    registrar: function (id, cfg) { registro[id] = cfg; },
    partirTexto: bloques, origen: fmtOrigen, titulo: fmtTitulo, tarjeta: tjEvidencia, llenar: llenar
  };

  /* ───────── utilidades ───────── */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mm(n) { return (Math.round(n * 100) / 100) + "mm"; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function cargar(src) {
    return new Promise(function (ok, mal) {
      var s = document.createElement("script"); s.src = src; s.onload = ok;
      s.onerror = function () { mal(new Error("No se pudo cargar " + src)); };
      document.head.appendChild(s);
    });
  }
  function enSerie(lista) { return lista.reduce(function (p, src) { return p.then(function () { return cargar(src); }); }, Promise.resolve()); }
  function cap(s) { s = String(s).trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function lista(a) { a = a.slice(); if (a.length < 2) return a.join(""); var u = a.pop(); return a.join(", ") + " y " + u; }
  function url(pagina, extra) {
    var p = new URLSearchParams();
    if (CASO !== "yellow") p.set("caso", CASO);
    if (MESAS !== 3) p.set("mesas", MESAS);
    if (POR_MESA !== 4) p.set("pormesa", POR_MESA);
    if (!REVERSOS) p.set("reversos", "no");
    Object.keys(extra || {}).forEach(function (k) { p.set(k, extra[k]); });
    var q = p.toString(); return pagina + (q ? "?" + q : "");
  }

  /* ───────── redacción de las tarjetas: mismas reglas para papel y pantalla ─────────
     Los datos del caso unen cosas con « · » y gritan con MAYÚSCULAS. Aquí se vuelven renglones y énfasis. */
  var GRITOS = { PENDIENTE: "pendiente", DENTRO: "dentro", NO: "no", "SÍ": "sí", SOLO: "solo", ANTES: "antes", NUNCA: "nunca" };
  var LETRA = "A-Za-zÁÉÍÓÚÑÜáéíóúñü";
  var RE_GRITO = new RegExp("(^|[^" + LETRA + "])(" + Object.keys(GRITOS).join("|") + ")(?![" + LETRA + "])", "g");
  function comillas(s) { return String(s).replace(/[“"]([^“”"]*)[”"]/g, "«$1»").replace(/“/g, "«").replace(/”/g, "»"); }
  function sinGritos(s, marca) {
    return s.replace(RE_GRITO, function (todo, antes, pal, pos) {
      var w = GRITOS[pal]; if (pos === 0 && !antes) w = cap(w);
      return antes + (marca ? "<strong>" + w + "</strong>" : w);
    });
  }
  function fmtTitulo(t) { return comillas(t).replace(/\s+·\s+/g, ": "); }
  function fmtOrigen(o) {
    return comillas(o).split(/\s+·\s+/).map(function (p) { p = cap(sinGritos(p, false)); return /[.!?]$/.test(p) ? p : p + "."; }).join(" ");
  }
  function partirFrases(t) {
    var crudo = t.split(/(?<=[.!?»])\s+(?=[A-ZÁÉÍÓÚÑ«¿¡])/), out = [];
    crudo.forEach(function (p) {
      if (out.length && /(?:^|\s)(Sr|Sra|Ing|Lic|Dr|Dra|Núm|rev|aprox|etc|vs)\.$/.test(out[out.length - 1])) out[out.length - 1] += " " + p;
      else out.push(p);
    });
    return out;
  }
  function fila(s) {
    var m;
    if ((m = /^(.*?)\s+(−?[\d.,]+)\s+\((\d+(?:\.\d+)?)%\)$/.exec(s))) return { e: m[1], v: m[2], pct: +m[3] };
    if ((m = /^(.*?)\s*→\s*(.+)$/.exec(s))) return { e: m[1], v: m[2] };
    if ((m = /^(.*?)\s+(−?[\d.,]+(?:\s?(?:°C|%|min|h))?)$/.exec(s))) return { e: m[1], v: m[2] };
    return { e: s };
  }
  /* Devuelve [{tipo:'p', t}, {tipo:'filas', filas:[{e, v, pct}]}] a partir del texto de una evidencia. */
  function bloques(texto) {
    var out = [];
    partirFrases(comillas(texto)).forEach(function (f) {
      if (f.indexOf(" · ") < 0) { out.push({ tipo: "p", t: f }); return; }
      var items = f.replace(/\.$/, "").split(/\s+·\s+/), intro = null;
      if (items.length < 3) { out.push({ tipo: "p", t: items.join("; ") + "." }); return; }
      var m = /^([^:]{3,60}):\s+(.+)$/.exec(items[0]);
      if (m) { intro = m[1] + ":"; items[0] = m[2]; }
      if (intro) out.push({ tipo: "p", t: intro });
      out.push({ tipo: "filas", filas: items.map(fila) });
    });
    return out;
  }
  function parrafo(t) {
    var m = /^([^:«]{2,34}):\s+(.+)$/.exec(t), h;
    if (m && m[1].split(/\s+/).length <= 5 && m[1].indexOf(",") < 0) h = "<b>" + sinGritos(esc(m[1]), false) + ":</b> " + sinGritos(esc(m[2]), true);
    else h = sinGritos(esc(t), true);
    return "<p>" + h + "</p>";
  }
  function cuerpoHTML(texto) {
    return bloques(texto).map(function (b) {
      if (b.tipo === "p") return parrafo(b.t);
      var max = Math.max.apply(null, b.filas.map(function (f) { return f.pct || 0; }));
      return '<ul class="tj-filas' + (max ? " con-barra" : "") + '">' + b.filas.map(function (f) {
        return "<li" + (max && f.pct === max ? ' class="mayor"' : "") + "><span>" + esc(f.e) + "</span>" +
          (f.v != null ? "<b>" + esc(f.v) + (f.pct != null ? "<small>" + f.pct + "%</small>" : "") + "</b>" : "") +
          (max ? '<i style="--p:' + Math.round((f.pct || 0) / max * 100) + '%"></i>' : "") + "</li>";
      }).join("") + "</ul>";
    }).join("");
  }

  /* ───────── tarjeta de evidencia (anatomía del contrato) ───────── */
  function tjEvidencia(ev, i, n) {
    return '<article class="tj tj-ev" data-cod="' + esc(ev.codigo) + '">' +
      '<div class="tj-banda"><b class="tj-cod">' + esc(ev.codigo) + "</b></div>" +
      '<div class="tj-cuerpo"><h3 class="tj-tit">' + esc(fmtTitulo(ev.titulo)) + '</h3><p class="tj-ori">' + esc(fmtOrigen(ev.origen)) + "</p>" +
      '<div class="tj-txt">' + cuerpoHTML(ev.texto) + "</div></div>" +
      '<footer class="tj-pie">Caja ' + esc(M.nivel) + ", tarjeta " + (i + 1) + " de " + n + "</footer></article>";
  }
  function revEvidencia(ev, mesa) {
    return '<article class="tj tj-rev"><div class="rev-franja"></div>' +
      '<div class="rev-centro"><b class="rev-cod">' + esc(ev.codigo) + "</b><span>Evidencia</span></div>" +
      '<p class="rev-nota">Se voltea cuando la pantalla la pide.</p>' +
      '<footer class="rev-pie"><span>Caja ' + esc(M.nivel) + "</span><span>" + (mesa ? "Mesa " + mesa : "") + "</span></footer></article>";
  }

  /* ───────── piezas de cartón, muestra límite y fichas ───────── */
  function burbuja(x, y, d) {
    if (!d) return "";
    var r = d / 2;
    return '<g class="dib-burbuja"><circle class="dib-sombra" cx="' + (x + r * 0.22).toFixed(2) + '" cy="' + (y + r * 0.26).toFixed(2) + '" r="' + r + '"/><circle class="cuerpo" cx="' + x + '" cy="' + y + '" r="' + r + '"/>' +
      '<path class="dib-brillo" d="M' + (x - r * 0.55).toFixed(2) + "," + (y - r * 0.15).toFixed(2) + " A" + (r * 0.6).toFixed(2) + "," + (r * 0.6).toFixed(2) + " 0 0 1 " + (x - r * 0.05).toFixed(2) + "," + (y - r * 0.6).toFixed(2) + '"/></g>';
  }
  var DIBUJOS = {
    /* Esquina inferior del panel de puerta, junto a la manija, a escala real (1 unidad = 1 mm). */
    panel: function (p) {
      return '<svg class="dib" viewBox="0 0 61 46" aria-hidden="true">' +
        '<path class="dib-pieza" d="M2,1 L56,1 L58,37 Q58,44 51,44 L2,44 Z"/>' +
        '<path class="dib-corte" d="M2,1 L2,44 M2,1 L56,1"/>' +
        '<path class="dib-costura" d="M2,40 L50.5,40 Q54,40 53.9,36.5 L52,1"/>' +
        '<rect class="dib-manija" x="24" y="9" width="25" height="10.5" rx="4.5"/>' +
        '<rect class="dib-manija-f" x="27" y="11.6" width="19" height="5.3" rx="2.6"/>' +
        '<text class="dib-rot" x="36.5" y="15.2" text-anchor="middle">manija</text>' +
        burbuja(p.x || 0, (p.y || 0) - 14, p.d) + "</svg>";
    },
    /* Parche para la muestra límite: un trozo del mismo material con la burbuja de referencia. */
    parche: function (d) {
      return '<svg class="dib" viewBox="0 0 30 16" aria-hidden="true"><rect class="dib-pieza" x=".4" y=".4" width="29.2" height="15.2" rx="1.5"/>' + burbuja(23, 8, d) + "</svg>";
    }
  };
  function dibujoPieza(p) {
    if (p.svg) return p.svg;                                   // un caso puede traer su propio dibujo
    return (DIBUJOS[M.piezas.dibujo] || DIBUJOS.panel)(p);
  }
  function tjPieza(p) {
    return '<article class="pieza"><header><b>Pieza ' + esc(p.id) + "</b><span>" + esc(M.piezas.nombre) + "</span></header>" + dibujoPieza(p) + "</article>";
  }
  function revPieza(p, mesa) {
    return '<article class="pieza pieza-rev"><div class="rev-franja"></div><b>' + esc(p.id) + "</b><span>Pieza " + esc(M.piezas.nombre) + "</span>" +
      "<small>Caja " + esc(M.nivel) + (mesa ? ", mesa " + mesa : "") + "</small></article>";
  }
  function tjGalga() {
    var P = M.piezas, ref = P.referencias || [P.limite * 0.6, P.limite, P.limite * 1.6], regla = "", i;
    for (i = 0; i <= 100; i++) regla += '<line x1="0" x2="' + (i % 10 === 0 ? 4 : i % 5 === 0 ? 3 : 1.8) + '" y1="' + i + '" y2="' + i + '"/>' + (i % 10 === 0 ? '<text x="5" y="' + (i + 1) + '">' + (i / 10) + "</text>" : "");
    function par(d, etq, cl, k) { return '<div class="galga-par ' + cl + '">' + ((P.parches && P.parches[k]) || DIBUJOS.parche(d)) + "<span>" + etq + "</span></div>"; }   // un caso puede traer sus tres parches
    return '<article class="galga"><div class="rev-franja"></div>' +
      '<svg class="galga-regla" viewBox="0 -5 9 108" aria-hidden="true">' + regla + '<text x="0" y="-2.6" class="u">cm</text></svg>' +
      '<div class="galga-txt"><h3>Muestra límite</h3><p class="galga-sub">' + esc(P.nombre) + ". " + esc(cap(P.defecto || "defecto")) + ".</p>" +
      '<p class="galga-crit"><b>Criterio escrito.</b> Se pone junto a la pieza y se compara con la del centro.</p>' +
      par(ref[0], "Más chica: pasa", "ok", 0) + par(ref[1], "Límite: todavía pasa", "lim", 1) + par(ref[2], "Más grande: no pasa", "nok", 2) +
      '<p class="galga-nota">Se saca hasta el segundo intento.</p></div>' +
      '<footer>Caja ' + esc(M.nivel) + "</footer></article>";
  }
  function revGalga(mesa) {
    return '<article class="galga galga-rev"><div class="rev-franja"></div><b>Muestra límite</b><span>Sale en el segundo intento</span><small>Caja ' + esc(M.nivel) + (mesa ? ", mesa " + mesa : "") + "</small></article>";
  }
  function tjFicha(marcada) {
    return '<div class="ficha ' + (marcada ? "con" : "sin") + '"><svg viewBox="0 0 30 30" aria-hidden="true"><circle class="disco" cx="15" cy="15" r="11.5"/>' +
      (marcada ? '<circle class="marca" cx="15" cy="15" r="4.2"/><path class="marca" d="M12.6,14.2 A2.6,2.6 0 0 1 14.6,12.4"/>' : "") + "</svg></div>";
  }
  function ordenFichas() {      // marcadas revueltas en la hoja, sin patrón que se note
    var F = M.fichas, a = [], i, j, t, s = 7;
    for (i = 0; i < F.total; i++) a.push(i < F.marcadas);
    for (i = a.length - 1; i > 0; i--) { s = (s * 73 + 41) % 997; j = s % (i + 1); t = a[i]; a[i] = a[j]; a[j] = t; }   // siempre el mismo orden
    return a;
  }

  /* ───────── tarjetas para actuar ───────── */
  function art(g, f, m) { return g === "f" ? f : m; }
  function tjActuar(a, i, n) {
    var la = art(a.genero, "la", "lo");
    function ev(c) { return c ? ' <em class="ev">tarjeta ' + esc(c) + "</em>" : ""; }
    return '<article class="tj tj-rol"><div class="tj-banda rol"><span>Tarjeta para actuar</span><b class="tj-cod">' + esc(a.nombre) + "</b><i>" + esc(fmtOrigen(a.rol).replace(/\.$/, "")) + "</i></div>" +
      '<div class="tj-cuerpo"><div class="tj-txt">' +
      (a.saludo ? "<h4>Así recibe a quien llega</h4><p class=\"cita\">«" + esc(a.saludo) + "»</p>" : "") +
      "<h4>Lo cuenta a quien pregunte</h4><ul>" + a.abre.map(function (x) { return "<li>" + esc(x.texto) + ev(x.ev) + "</li>"; }).join("") + "</ul>" +
      '<div class="secreto"><h4>Solo si ' + la + " tratan con respeto y sin buscar culpable</h4>" +
      (a.seAbre ? '<p class="cita">«' + esc(a.seAbre) + "»</p>" : "") +
      "<ul>" + a.calla.map(function (x) { return "<li>«" + esc(x.texto) + "»" + ev(x.ev) + "</li>"; }).join("") + "</ul></div>" +
      (a.seCierra ? "<h4>Si " + la + " culpan o " + la + " regañan, se cierra</h4><p class=\"cita\">«" + esc(a.seCierra) + "»</p>" : "") +
      (a.prueba ? "<h4>Si le piden evidencia</h4><p class=\"cita\">«" + esc(a.prueba) + "»</p>" : "") +
      "</div></div>" +
      '<footer class="tj-pie">Caja ' + esc(M.nivel) + ", tarjeta para actuar " + (i + 1) + " de " + n + ". Esta cara solo la lee quien actúa.</footer></article>";
  }
  function revActuar(a, mesa) {
    return '<article class="tj tj-rol-rev"><div class="rev-franja"></div>' +
      '<div class="rol-quien"><span>Entrevista con</span><b>' + esc(a.nombre) + "</b><i>" + esc(fmtOrigen(a.rol).replace(/\.$/, "")) + "</i></div>" +
      '<div class="rol-rubrica"><h4>Quien observa revisa cuatro cosas</h4><ol>' +
      RUBRICA.map(function (r) { return "<li><b>" + r[0] + "</b><span>" + r[1] + "</span></li>"; }).join("") + "</ol></div>" +
      '<p class="rol-como">Tres minutos por ronda. Una persona actúa, otra entrevista, otra observa y otra lleva el tiempo. Después cambian de papel y de tarjeta.</p>' +
      '<footer class="rev-pie"><span>Caja ' + esc(M.nivel) + "</span><span>" + (mesa ? "Mesa " + mesa : "") + "</span></footer></article>";
  }

  /* ───────── finales ───────── */
  function tjFinal(f, i, n) {
    return '<article class="tj tj-fin' + (f.bueno ? " bueno" : "") + '"><div class="tj-banda fin"><b class="tj-cod">' + esc(f.codigo) + "</b><span>Lo que pasó después</span></div>" +
      '<div class="tj-cuerpo"><h3 class="tj-tit">' + esc(fmtTitulo(f.titulo)) + '</h3><div class="tj-txt">' + cuerpoHTML(f.texto) + "</div></div>" +
      '<footer class="tj-pie">Caja ' + esc(M.nivel) + ", final " + (i + 1) + " de " + n + "</footer></article>";
  }
  function revFinal() {
    return '<article class="tj tj-fin-rev"><div class="rev-franja"></div><b>Lo que pasó después</b><span>Lo abre el facilitador</span><small>Caja ' + esc(M.nivel) + "</small></article>";
  }

  /* ───────── motor de hojas: coloca piezas en milímetros, con sangre, marcas de corte y reverso en espejo ───────── */
  function hojaHTML(op, dentro) {
    return '<div class="hoja-marco m-' + op.papel + (op.gira ? " gira-" + op.gira : "") + '">' +
      '<section class="hoja hoja-' + op.papel + (op.clase ? " " + op.clase : "") + '" data-lado="' + (op.lado || "frente") + '"' + (op.nombre ? ' aria-label="' + esc(op.nombre) + '"' : "") + ">" + dentro +
      (op.nota ? '<p class="hoja-nota">' + esc(op.nota) + "</p>" : "") + "</section></div>";
  }
  /* b: {x, y, cols, filas, w, h, sx, sy, giro, items:[{f, r}], marcas:'trbl', fondo:'clase'} */
  function bloqueHTML(b, lado, W) {
    var fw = b.giro ? b.h : b.w, fh = b.giro ? b.w : b.h, out = "", rev = lado === "reverso";
    var ancho = b.cols * fw + (b.cols - 1) * b.sx, alto = b.filas * fh + (b.filas - 1) * b.sy;
    if (b.fondo && rev) out += '<div class="pz-fondo ' + b.fondo + '" style="left:' + mm(W - b.x - ancho - 2) + ";top:" + mm(b.y - 2) + ";width:" + mm(ancho + 4) + ";height:" + mm(alto + 4) + '"></div>';
    b.items.forEach(function (it, i) {
      var c = i % b.cols, r = Math.floor(i / b.cols);
      if (b.giro) { c = b.cols - 1 - Math.floor(i / b.filas); r = i % b.filas; }   // en pantalla la hoja se ve girada
      var x = b.x + c * (fw + b.sx), y = b.y + r * (fh + b.sy), html = rev ? it.r : it.f;
      if (rev) x = W - x - fw;
      if (html == null) return;
      var g = b.giro ? (rev ? -90 : 90) : 0;
      out += '<div class="pz" style="left:' + mm(x + (fw - b.w) / 2) + ";top:" + mm(y + (fh - b.h) / 2) + ";width:" + mm(b.w) + ";height:" + mm(b.h) + (g ? ";transform:rotate(" + g + "deg)" : "") + '">' + html + "</div>";
    });
    return out + marcasHTML(b, rev, W, fw, fh);
  }
  function marcasHTML(b, rev, W, fw, fh) {
    var xs = [], ys = [], i, lados = b.marcas == null ? "trbl" : b.marcas, out = "", D = 3, L = 4;
    for (i = 0; i < b.cols; i++) { xs.push(b.x + i * (fw + b.sx)); xs.push(b.x + i * (fw + b.sx) + fw); }
    for (i = 0; i < b.filas; i++) { ys.push(b.y + i * (fh + b.sy)); ys.push(b.y + i * (fh + b.sy) + fh); }
    if (rev) { xs = xs.map(function (x) { return W - x; }); lados = lados.replace("l", "#").replace("r", "l").replace("#", "r"); }
    function u(a) { return a.filter(function (v, k) { return a.findIndex(function (w) { return Math.abs(w - v) < 0.01; }) === k; }); }
    xs = u(xs); ys = u(ys);
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    xs.forEach(function (x) {
      if (lados.indexOf("t") >= 0) out += '<i class="mc mc-v" style="left:' + mm(x) + ";top:" + mm(y0 - D - L) + '"></i>';
      if (lados.indexOf("b") >= 0) out += '<i class="mc mc-v" style="left:' + mm(x) + ";top:" + mm(y1 + D) + '"></i>';
    });
    ys.forEach(function (y) {
      if (lados.indexOf("l") >= 0) out += '<i class="mc mc-h" style="top:' + mm(y) + ";left:" + mm(x0 - D - L) + '"></i>';
      if (lados.indexOf("r") >= 0) out += '<i class="mc mc-h" style="top:' + mm(y) + ";left:" + mm(x1 + D) + '"></i>';
    });
    return out;
  }
  /* Arma frente y reverso de una hoja carta con uno o más bloques. */
  function hojaDoble(bloquesHoja, op) {
    var f = bloquesHoja.map(function (b) { return bloqueHTML(b, "frente", CARTA.w); }).join("");
    var out = hojaHTML({ papel: "carta", gira: op.gira ? "f" : null, lado: "frente", clase: op.clase, nombre: op.nota + ", frente", nota: op.nota + ". Frente. Tamaño real (100%)." }, f);
    if (REVERSOS) {
      var r = bloquesHoja.map(function (b) { return bloqueHTML(b, "reverso", CARTA.w); }).join("");
      out += hojaHTML({ papel: "carta", gira: op.gira ? "r" : null, lado: "reverso", clase: op.clase, nombre: op.nota + ", reverso", nota: op.nota + ". Reverso. Voltear por el borde largo." }, r);
    }
    return out;
  }
  function trozos(a, n) { var o = [], i; for (i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }

  /* ───────── hojas de cada pieza ───────── */
  var T = { w: 82, h: 94, sep: 5 };     // tarjeta de evidencia; el resto de las hojas comparte sus líneas de corte
  var ANCHO = 2 * T.h + T.sep, ALTO = 3 * T.w + 2 * T.sep, X0 = (CARTA.w - ANCHO) / 2, Y0 = (CARTA.h - ALTO) / 2;

  function hojasEvidencias(mesa) {
    var ev = M.evidencias, grupos = trozos(ev, 6);
    return grupos.map(function (g, k) {
      var items = g.map(function (e) { return { f: tjEvidencia(e, ev.indexOf(e), ev.length), r: revEvidencia(e, mesa) }; });
      return hojaDoble([{ x: X0, y: Y0, cols: 2, filas: 3, w: T.w, h: T.h, sx: T.sep, sy: T.sep, giro: true, items: items }],
        { gira: true, clase: "h-evidencias", nota: "Caja " + M.nivel + ", mesa " + mesa + ". Evidencias, hoja " + (k + 1) + " de " + grupos.length });
    }).join("");
  }
  function hojaPiezas(mesa) {
    var P = M.piezas, F = M.fichas, pw = (ANCHO - 2 * T.sep) / 3, ph = 60, lado = 30, fc = 5, ff = Math.ceil(F.total / fc);
    var altoTotal = 2 * ph + T.sep + 6 + ff * lado, y = (CARTA.h - altoTotal) / 2, yf = y + 2 * ph + T.sep + 6;
    var orden = ordenFichas();
    return hojaDoble([
      { x: X0, y: y, cols: 3, filas: 2, w: pw, h: ph, sx: T.sep, sy: T.sep, marcas: "tlr", items: P.lista.map(function (p) { return { f: tjPieza(p), r: revPieza(p, mesa) }; }) },
      { x: X0, y: yf, cols: fc, filas: ff, w: lado, h: lado, sx: 0, sy: 0, marcas: "bl", fondo: "trama", items: orden.map(function (m) { return { f: tjFicha(m), r: '<div class="ficha rev"></div>' }; }) },
      { x: X0 + fc * lado + T.sep, y: yf, cols: 1, filas: 1, w: ANCHO - fc * lado - T.sep, h: ff * lado, sx: 0, sy: 0, marcas: "br", items: [{ f: tjGalga(), r: revGalga(mesa) }] }
    ], { clase: "h-piezas", nota: "Caja " + M.nivel + ", mesa " + mesa + ". Piezas, fichas y muestra límite" });
  }
  function hojaActuar(mesa) {
    var a = M.actuar, h = (ALTO - T.sep) / 2;
    return trozos(a, 4).map(function (g) {
      return hojaDoble([{ x: X0, y: Y0, cols: 2, filas: 2, w: T.h, h: h, sx: T.sep, sy: T.sep, items: g.map(function (x) { return { f: tjActuar(x, a.indexOf(x), a.length), r: revActuar(x, mesa) }; }) }],
        { clase: "h-actuar", nota: "Caja " + M.nivel + ", mesa " + mesa + ". Tarjetas para actuar" });
    }).join("");
  }
  function hojaFinales() {
    var f = M.finales, h = (ALTO - 3 * T.sep) / 4;
    return trozos(f, 8).map(function (g) {
      return hojaDoble([{ x: X0, y: Y0, cols: 2, filas: 4, w: T.h, h: h, sx: T.sep, sy: T.sep, items: g.map(function (x) { return { f: tjFinal(x, f.indexOf(x), f.length), r: revFinal() }; }) }],
        { clase: "h-finales", nota: "Caja " + M.nivel + ", juego del facilitador. Finales" });
    }).join("");
  }

  /* ───────── juego del facilitador: etiquetas y hoja guía ───────── */
  function inventario() {
    var P = M.piezas, F = M.fichas;
    return [
      [M.evidencias.length, "tarjetas de evidencia"], [P.lista.length, "piezas " + P.nombre], [1, "muestra límite"], [F.total, "fichas"],
      [M.actuar.length, "tarjetas para actuar"], [1, "tablero A3 enmicado"], [1, "sobre sellado"], [1, "plumón borrable"]
    ];
  }
  function hojaEtiquetas() {
    var w = T.h, h = 54, hi = 66, wi = (ANCHO - 2 * T.sep) / 3, alto = 3 * h + 2 * T.sep, y = (CARTA.h - (alto + 8 + hi)) / 2, mesas = [], i;
    var inv = inventario().map(function (x) { return "<li><b>" + x[0] + "</b> " + esc(x[1]) + "</li>"; }).join("");
    for (i = 1; i <= MESAS; i++) mesas.push(i);
    return trozos(mesas, 3).map(function (g) {
      var items = [], invs = [];
      g.forEach(function (n) {
        items.push({ f: '<article class="etq etq-caja"><div class="etq-placa"><span>' + esc(M.nivel) + ": " + esc(M.corto) + "</span><b>Mesa " + n + "</b></div><small>" + esc(M.titulo) + "</small></article>" });
        items.push({ f: '<article class="etq etq-sobre"><div class="rev-franja"></div><span>Sobre sellado</span><b>Lo que pasó después</b><p>El final que se ganó la mesa ' + n + ". Lo abre el facilitador.</p><small>Caja " + esc(M.nivel) + "</small></article>" });
        invs.push({ f: '<article class="etq etq-inv"><h4>Todo regresa a la caja</h4><ul>' + inv + "</ul><p>La hoja personal se la lleva cada quien.</p></article>" });
      });
      return hojaHTML({ papel: "carta", clase: "h-etiquetas", nombre: "Etiquetas", nota: "Caja " + M.nivel + ", juego del facilitador. Etiquetas de caja, de sobre y de contenido. Una cara, en papel adhesivo o bond. Tamaño real (100%)." },
        bloqueHTML({ x: X0, y: y, cols: 2, filas: g.length, w: w, h: h, sx: T.sep, sy: T.sep, marcas: "tlr", items: items }, "frente", CARTA.w) +
        bloqueHTML({ x: X0, y: y + alto + 8, cols: g.length, filas: 1, w: wi, h: hi, sx: T.sep, sy: 0, marcas: "blr", items: invs }, "frente", CARTA.w));
    }).join("");
  }
  function comb(n, k) { if (k < 0 || k > n) return 0; var r = 1, i; for (i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
  function hojaGuia() {
    var P = M.piezas, F = M.fichas, esp = F.marcadas * F.grupo / F.total, tot = comb(F.total, F.grupo), cola = 0, k;
    var lejos = Math.min(F.marcadas, F.grupo) - 1;       // p. ej. 7 de 8: tan desigual como se puede sin ser total
    for (k = 0; k <= Math.min(F.marcadas, F.grupo); k++) if (k >= lejos || k <= F.marcadas - lejos) cola += comb(F.marcadas, k) * comb(F.total - F.marcadas, F.grupo - k) / tot;
    var de100 = Math.max(1, Math.round(cola * 100));
    var finales = M.finales.map(function (f) { return '<tr' + (f.bueno ? ' class="bueno"' : "") + "><th>" + esc(f.codigo) + "</th><td><b>" + esc(fmtTitulo(f.titulo)) + "</b></td><td>" + esc(f.dispara || "Lo decides tú con lo que viste en la mesa.") + "</td></tr>"; }).join("");
    var orden = (M.ordenFinales || []).filter(function (c) { return !M.finales.some(function (f) { return f.codigo === c && f.bueno; }); });
    var clave = '<table class="guia-t clave"><thead><tr><th>Pieza</th>' + P.lista.map(function (p) { return "<th>" + esc(p.id) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      "<tr><th>" + esc(P.corto || "Defecto") + ", " + esc(P.unidad || "mm") + "</th>" + P.lista.map(function (p) { return "<td>" + (p.d || 0) + "</td>"; }).join("") + "</tr>" +
      "<tr><th>Resultado</th>" + P.lista.map(function (p) { var nok = p.d > P.limite; return '<td class="' + (nok ? "nok" : "ok") + '">' + (nok ? "NOK" : "OK") + "</td>"; }).join("") + "</tr></tbody></table>";
    var roles = M.actuar.map(function (a) {
      var evs = a.abre.concat(a.calla).map(function (x) { return x.ev; }).filter(Boolean);
      return "<li><b>" + esc(a.nombre) + ".</b> " + esc(fmtOrigen(a.rol)) + (evs.length ? " Lo que cuenta está en " + lista(evs) + "." : "") + "</li>";
    }).join("");
    /* Cuándo sale cada cosa: el horario y las tarjetas vienen de la guía del caso; lo físico, de la configuración de la caja. */
    var sale = M.sale || {}, conHora = !!(M.ruta && M.ruta.length), ruta = conHora ? M.ruta : SELLOS.map(function (s) { return { id: s.id, nombre: s.nombre }; });
    var cuando = ruta.map(function (e, i) {
      var cosas = sale[e.id] || [];
      return "<tr><th><i>" + (i + 1) + "</i>" + esc(e.nombre) + "</th>" + (conHora ? '<td class="h">' + esc(e.inicio || "") + " a " + esc(e.fin || "") + "</td><td>" + (e.tarjetas && e.tarjetas.length ? '<b class="cod">' + esc(e.tarjetas.join(", ")) + "</b>" : "Ninguna nueva") + "</td>" : "") +
        "<td>" + (cosas.length ? esc(cosas.join(". ") + ".") : "Nada nuevo.") + "</td></tr>";
    }).join("");
    var h = '<div class="guia"><header class="doc-cab"><div class="rev-franja"></div><div><h1>Juego del facilitador</h1><p>Caja ' + esc(M.nivel) + ": " + esc(M.titulo) + ". Esta hoja no llega a las mesas.</p></div></header>" +
      '<section class="guia-cuando"><h2>Cuándo sale cada cosa</h2><table class="guia-t"><thead><tr><th>Etapa</th>' + (conHora ? "<th>Hora del taller</th><th>Tarjetas nuevas</th>" : "") + "<th>Sale de la caja</th></tr></thead><tbody>" + cuando + "</tbody></table></section>" +
      '<div class="guia-cols"><div>' +
      "<section><h2>Piezas " + esc(P.nombre) + ": la clave</h2>" + clave +
      "<p>Intento 1: dos personas clasifican las " + P.lista.length + " piezas por separado, sin muestra, y comparan. Intento 2: igual, con la muestra límite sobre la mesa. El límite mide " + P.limite + " " + esc(P.unidad || "mm") + ". Más grande es NOK.</p></section>" +
      "<section><h2>Fichas: ¿fue suerte?</h2><p>" + F.total + " fichas, " + F.marcadas + " " + esc(F.marcada) + ". Se barajan boca abajo y se reparten " + F.grupo + " y " + (F.total - F.grupo) + ". Por pura suerte lo normal es que caigan " + esp + " de cada lado. Que " + lejos + " o más caigan del mismo lado pasa en " + de100 + " de cada 100 repartos. Eso es un valor p de " + cola.toFixed(2) + ".</p></section>" +
      "<section><h2>Tarjetas para actuar</h2><ul class=\"guia-l\">" + roles + "</ul><p>Tres minutos por ronda. Quien observa usa la rúbrica del reverso: " + lista(RUBRICA.map(function (r) { return r[0].toLowerCase(); })) + ".</p></section>" +
      "</div><div>" +
      '<section><h2>El sobre y los finales</h2><p>El sobre va cerrado en la caja desde el inicio, con la última tarjeta de evidencia adentro. En el cierre, tu tablero te dice qué final se ganó cada mesa. Saca esa tarjeta de tu juego, abre el sobre frente a la mesa y léela.</p>' +
      '<table class="guia-t"><thead><tr><th>Final</th><th>Qué pasó</th><th>Se lo gana la mesa que</th></tr></thead><tbody>' + finales + "</tbody></table>" +
      (orden.length > 1 ? "<p>Si una mesa cae en varios, manda el primero de esta lista: " + esc(orden.join(", ")) + ".</p>" : "") +
      '<p class="guia-nota">El contenido de cada caja está en su etiqueta «Todo regresa a la caja». Aparte van las hojas personales y tu juego: los ' + M.finales.length + " finales y esta hoja.</p></section>" +
      "</div></div>" +
      '<footer class="doc-pie"><span>Caja ' + esc(M.nivel) + ". Juego del facilitador</span><span>" + esc(M.aviso || "") + "</span></footer></div>";
    return hojaHTML({ papel: "carta", clase: "h-guia", nombre: "Hoja del facilitador" }, h);
  }

  /* ───────── tablero A3: 1x1 de un lado, Ishikawa del otro ───────── */
  function campo(etq, ancho, valor) { return '<div class="tb-campo" style="width:' + mm(ancho) + '"><span>' + etq + "</span><i>" + (valor != null ? esc(valor) : "") + "</i></div>"; }
  function caja1x1(t, pista, extra) { return '<div class="tb-caja' + (extra && extra.cl ? " " + extra.cl : "") + '"><h4>' + t + "</h4>" + (pista ? "<p>" + pista + "</p>" : "") + (extra && extra.html ? extra.html : "") + "</div>"; }
  function tableroA(mesa) {
    var ev = '<span class="tb-ev">Evidencia</span>';
    return '<div class="tb"><header class="tb-cab"><div class="rev-franja"></div><div class="tb-tit"><h1>1x1 de la mesa</h1><p>Comprender la situación, decidir en el gemba e investigar las causas. Se escribe con plumón borrable.</p></div>' +
      '<div class="tb-campos">' + campo("Mesa", 26, mesa) + campo("Fecha", 40) + campo("Proceso o gemba", 74) + "</div></header>" +
      '<div class="tb-cols"><section><h3><b>1</b>Comprender la situación</h3>' +
      caja1x1("Problema inicial o síntoma", "Vago, general. ¿Qué se dice?") +
      caja1x1("Impacto actual", "¿Qué le duele al cliente o a la planta? Con números.") +
      caja1x1("Problema real", "Una ocurrencia fuera del estándar, específica.") +
      caja1x1("Punto de causa", "Dónde y cuándo ocurre.") +
      '</section><section><h3><b>2</b>Decisión colaborativa en el gemba</h3>' +
      caja1x1("Causa directa", "Lo primero que salió mal.") +
      caja1x1("Contramedida", "Temporal o permanente, a la causa directa.") +
      caja1x1("Validación", "Cómo se mide que la contramedida funciona.") +
      caja1x1("Compuerta", "¿La zona controla el 100% de la causa directa?", { cl: "compuerta", html: '<div class="tb-op"><span><i></i>Sí: se resuelve en la zona</span><span><i></i>No: handshake y A3</span></div>' }) +
      '</section><section><h3><b>3</b>Investigar las causas: 5 porqués</h3>' +
      caja1x1("Causa directa en la zona", "", { cl: "pq", html: ev }) +
      [1, 2, 3, 4].map(function (n) { return caja1x1("Por qué " + n, "", { cl: "pq", html: ev }); }).join("") +
      caja1x1("Por qué 5: causa raíz", "La del sistema, no la de una persona.", { cl: "pq raiz", html: ev }) +
      '<p class="tb-nota">Cada porqué lleva el código de su evidencia. Si la causa raíz toca a varias áreas, la zona no puede sola: se escala con evidencia.</p>' +
      "</section></div>" +
      '<footer class="tb-pie"><span>Caja ' + esc(M.nivel) + ". Tablero de la mesa, cara 1 de 2</span><span>" + esc(M.aviso || "") + "</span></footer></div>";
  }
  function tableroB(mesa) {
    var ramas = M.ishikawa || RAMAS, xs = [110, 200, 290], s = "", i, k;
    function rama(x, arriba, nombre) {
      var y0 = arriba ? 16 : 184, ys = arriba ? [38, 59, 80] : [162, 141, 120], o = "";
      o += '<line class="ik-rama" x1="' + (x - 50) + '" y1="' + y0 + '" x2="' + x + '" y2="100"/>';
      ys.forEach(function (y) {
        var xb = x - 50 + 50 * Math.abs(y - y0) / 84;
        o += '<line class="ik-costilla" x1="' + (xb - 62).toFixed(1) + '" y1="' + y + '" x2="' + xb.toFixed(1) + '" y2="' + y + '"/>' +
          '<rect class="ik-ev" x="' + (xb - 62).toFixed(1) + '" y="' + (y - 8.2) + '" width="13" height="6.4" rx="1"/><text class="ik-e" x="' + (xb - 60.6).toFixed(1) + '" y="' + (y - 3.5) + '">E</text>';
      });
      o += '<path class="ik-placa" d="M' + (x - 96) + "," + (arriba ? 4 : 185) + " h70 l4,4 v7 h-74 z" + '"/><text class="ik-nombre" x="' + (x - 92) + '" y="' + (arriba ? 12 : 193) + '">' + esc(nombre) + "</text>";
      return o;
    }
    for (i = 0; i < 3; i++) { s += rama(xs[i], true, ramas[i] || ""); s += rama(xs[i], false, ramas[i + 3] || ""); }
    k = '<svg class="ik" viewBox="0 0 396 200" aria-hidden="true"><line class="ik-espina" x1="8" y1="100" x2="322" y2="100"/><polygon class="ik-flecha" points="320,87 343,100 320,113"/>' +
      '<rect class="ik-efecto" x="345" y="62" width="50.6" height="76" rx="1"/><text class="ik-nombre osc" x="349" y="71">Efecto</text><text class="ik-pista" x="349" y="77">El problema real</text>' + s + "</svg>";
    return '<div class="tb tb-ik"><header class="tb-cab"><div class="rev-franja"></div><div class="tb-tit"><h1>Ishikawa de la mesa</h1><p>Cada causa lleva el código de la tarjeta que la respalda. Una causa sin evidencia no cuenta.</p></div>' +
      '<div class="tb-campos">' + campo("Mesa", 26, mesa) + campo("Fecha", 40) + "</div></header>" + k +
      '<div class="tb-bajo">' + caja1x1("Descartadas con datos", "Qué pensábamos y qué dato lo descartó.") + caja1x1("Causa raíz que demostramos", "Con qué tarjetas.", { cl: "raiz" }) + "</div>" +
      '<footer class="tb-pie"><span>Caja ' + esc(M.nivel) + ". Tablero de la mesa, cara 2 de 2</span><span>" + esc(M.aviso || "") + "</span></footer></div>";
  }
  function hojasTablero() {
    var papel = /^tabloide$/i.test(Q.get("papel") || "") ? "tabloide" : "a3";
    return porMesa(function (m) {
      return hojaHTML({ papel: papel, clase: "h-tablero", nombre: "Tablero de la mesa " + m + ", 1x1" }, tableroA(m)) +
        hojaHTML({ papel: papel, clase: "h-tablero", lado: "reverso", nombre: "Tablero de la mesa " + m + ", Ishikawa" }, tableroB(m));
    });
  }

  /* ───────── personas: hoja personal y constancia ───────── */
  function csv(v) { return v ? String(v).split(/[,\s;]+/).filter(Boolean) : []; }
  function numero(v) { return v === "" || v == null || isNaN(+v) ? null : +v; }
  function persona(p, base) {
    p = p || {}; base = base || {};
    var todos = SELLOS.map(function (s) { return s.id; });
    var sellos = p.sellos === "todos" ? todos : (Array.isArray(p.sellos) ? p.sellos : csv(p.sellos));
    var x1 = p.x1 && typeof p.x1 === "object" ? p.x1 : { estado: p.x1 || "", tema: p.x1tema || "", dias: p.x1dias || "" };
    return {
      nombre: p.nombre || "", planta: p.planta || "", mesa: p.mesa || "", fecha: p.fecha || base.fecha || "",
      sellos: sellos.filter(function (s) { return todos.indexOf(s) >= 0; }),
      explico: (Array.isArray(p.explico) ? p.explico : csv(p.explico)).filter(function (s) { return todos.indexOf(s) >= 0; }),
      inicial: numero(p.inicial), fin: numero(p.final),
      ri: Array.isArray(p.respInicial) ? p.respInicial.join("") : (p.respInicial || p.ri || ""), rf: Array.isArray(p.respFinal) ? p.respFinal.join("") : (p.respFinal || p.rf || ""),
      x1: { estado: String(x1.estado || "").toLowerCase(), tema: x1.tema || "", dias: x1.dias || 30 },
      facilitador: p.facilitador || base.facilitador || "", gerente: p.gerente || base.gerente || "", folio: p.folio || "",
      lleno: !!(p.nombre || sellos.length || p.final != null)
    };
  }
  function personasDe(obj) {
    if (Array.isArray(obj)) obj = { personas: obj };
    if (obj && !obj.personas && obj.nombre) obj = { personas: [obj] };
    return ((obj && obj.personas) || []).map(function (p) { return persona(p, obj); });
  }
  function leerPersonas(blancos) {
    var crudo = Q.get("datos"), i, m, out = [];
    try {
      if (!crudo && /^registro$/i.test(Q.get("desde") || "")) crudo = localStorage.getItem("dm_caja_datos");
      if (crudo) { out = personasDe(JSON.parse(crudo)); if (out.length) return out; }
    } catch (e) { aviso("Los datos no se pudieron leer: revisa que el JSON esté completo."); }
    if (Q.get("nombre") || Q.get("sellos") || Q.get("final")) {
      var o = {}; Q.forEach(function (v, k) { o[k] = v; }); return [persona(o)];
    }
    if (Q.get("personas")) blancos = Math.max(1, Math.min(60, parseInt(Q.get("personas"), 10) || blancos));
    for (i = 0; i < blancos; i++) { m = Q.get("personas") ? "" : Math.floor(i / POR_MESA) + 1; out.push(persona({ mesa: m })); }
    return out;
  }
  function sello(s, p, chico) {
    var puesto = p.sellos.indexOf(s.id) >= 0, exp = p.explico.indexOf(s.id) >= 0;
    return '<li class="sello' + (puesto ? " puesto" : "") + (exp ? " explico" : "") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="aro" cx="12" cy="12" r="10.6"/>' +
      (exp ? '<circle class="aro2" cx="12" cy="12" r="8.6"/>' : "") + (puesto ? '<path class="palomita" d="M7.2,12.6 L10.6,15.8 L17,8.8"/>' : "") + "</svg>" +
      "<b>" + esc(s.nombre) + "</b>" + (chico ? "" : "<span>" + esc((M.sellos || {})[s.id] || "") + "</span>" +
        '<em>' + (exp ? "La explicó" : p.lleno ? "" : '<i></i>La expliqué yo') + "</em>") + "</li>";
  }
  function burbujas(resp, n, ops) {
    var out = "", i;
    for (i = 0; i < n; i++) {
      out += '<li><b>' + (i + 1) + "</b>" + ops.map(function (o) { return '<i' + (String(resp).charAt(i).toLowerCase() === o ? ' class="x"' : "") + ">" + o + "</i>"; }).join("") + "</li>";
    }
    return out;
  }
  function dato(v, ancho) { return v !== "" && v != null ? '<b class="dato">' + esc(v) + "</b>" : '<i class="raya" style="width:' + mm(ancho) + '"></i>'; }
  function hojaPersonal(p) {
    var pr = M.prueba || { preguntas: 10, opciones: ["a", "b", "c", "d"] }, mej = p.inicial != null && p.fin != null ? p.fin - p.inicial : null;
    var h = '<div class="hp"><div class="rev-franja"></div>' +
      '<header class="hp-cab"><div><h1>Hoja personal</h1><p>Caja ' + esc(M.nivel) + ": " + esc(M.titulo) + "</p></div>" +
      '<dl><div class="ancho"><dt>Nombre</dt><dd>' + dato(p.nombre, 62) + "</dd></div><div><dt>Planta</dt><dd>" + dato(p.planta, 30) + "</dd></div><div><dt>Mesa</dt><dd>" + dato(p.mesa, 10) + "</dd></div><div><dt>Fecha</dt><dd>" + dato(p.fecha, 24) + "</dd></div></dl></header>" +
      '<section class="hp-sec"><h2>Los 7 sellos del caso</h2><p class="hp-ayuda">El facilitador sella cuando la mesa demuestra la etapa. Cada quien marca el sello que explicó frente al facilitador.</p>' +
      '<ol class="sellos">' + SELLOS.map(function (s) { return sello(s, p); }).join("") + "</ol></section>" +
      '<section class="hp-sec"><h2>Respuestas de la prueba</h2><p class="hp-ayuda">Las preguntas salen en la pantalla. Se rellena un círculo por pregunta, con pluma. Sin consultar.</p>' +
      '<div class="hp-prueba">' + [["Prueba inicial", p.ri, p.inicial], ["Prueba final", p.rf, p.fin]].map(function (x) {
        return '<div class="hp-pr"><h3>' + x[0] + '</h3><ol class="burbujas">' + burbujas(x[1], pr.preguntas, pr.opciones) + '</ol><p class="hp-ac">Aciertos ' + (x[2] != null ? '<b class="cifra">' + x[2] + "</b>" : '<i class="cuadro"></i>') + " de " + pr.preguntas + "</p></div>";
      }).join("") +
      '<div class="hp-mejora"><span>Mejora</span>' + (mej != null ? '<b class="cifra">' + (mej > 0 ? "+" : "") + mej + "</b>" : '<i class="cuadro"></i>') + "<span>puntos</span><small>Final menos inicial. La meta es llegar a " + (pr.meta || 8) + " de " + pr.preguntas + ".</small></div></div></section>" +
      '<section class="hp-sec"><h2>Fórmulas</h2><div class="hp-form">' + (M.formulas || []).map(function (f) {
        return '<div><h3><i>' + esc(f.fase) + "</i>" + esc(f.titulo) + "</h3>" + f.lineas.map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("") + (f.nota ? "<small>" + esc(f.nota) + "</small>" : "") + "</div>";
      }).join("") + "</div></section>" +
      '<section class="hp-sec hp-llevo"><h2>Lo que me llevo</h2><p><span>Mi 1x1 será sobre</span><i></i></p><p><span>Lo primero que haré distinto</span><i></i></p></section>' +
      '<footer class="doc-pie"><span>Taller DMAIC, nivel ' + esc(M.nivel) + ". Esta hoja es lo único que se llevan de la caja.</span><span>" + esc(M.aviso || "") + "</span></footer></div>";
    return hojaHTML({ papel: "carta", clase: "h-personal", nombre: "Hoja personal" + (p.nombre ? " de " + p.nombre : "") }, h);
  }
  function palomita(si) { return '<svg class="chk' + (si ? " si" : "") + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6"/>' + (si ? '<path d="M7.2,12.6 L10.6,15.8 L17,8.8"/>' : "") + "</svg>"; }
  function constancia(p) {
    var pr = M.prueba || { preguntas: 10, meta: 8 }, n = p.sellos.length, tot = SELLOS.length, exp = SELLOS.filter(function (s) { return p.explico.indexOf(s.id) >= 0; }).map(function (s) { return s.nombre; });
    var okS = n === tot, okP = p.fin != null && p.fin >= (pr.meta || 8), okX = p.x1.estado === "corroborado";
    var l1 = p.lleno
      ? "<b>" + (okS ? "Los " + tot + " sellos del caso" : n + " de " + tot + " sellos del caso") + "</b><span>" + (exp.length ? "Explicó frente al facilitador: " + esc(lista(exp)) + "." : "Sellados por el facilitador, con hora y nombre en el registro.") + "</span>"
      : "<b><i class=\"raya c\"></i> de " + tot + " sellos del caso</b><span>Explicó frente al facilitador: <i class=\"raya l\"></i></span>";
    var l2 = p.fin != null
      ? "<b>Prueba final: " + p.fin + " de " + pr.preguntas + "</b><span>" + (p.inicial != null ? "Prueba inicial: " + p.inicial + " de " + pr.preguntas + ". " + (p.fin - p.inicial > 0 ? "Mejoró " + (p.fin - p.inicial) + " punto" + (p.fin - p.inicial === 1 ? "" : "s") + "." : "") : "La meta del nivel es " + (pr.meta || 8) + " de " + pr.preguntas + ".") + "</span>"
      : "<b>Prueba final: <i class=\"raya c\"></i> de " + pr.preguntas + "</b><span>Prueba inicial: <i class=\"raya c\"></i> de " + pr.preguntas + "</span>";
    var l3 = okX
      ? "<b>Su 1x1 en su línea, corroborado a " + esc(p.x1.dias) + " días</b><span>" + (p.x1.tema ? "Tema: " + esc(p.x1.tema) + ". " : "") + "Con hechos con foto, causa probada y resultado.</span>"
      : "<b>Su 1x1 en su línea</b><span>" + (p.lleno ? (p.x1.tema ? "Tema: " + esc(p.x1.tema) + ". " : "") + "En curso. Se corrobora a " + esc(p.x1.dias) + " días con fotos y datos." : "Tema: <i class=\"raya l\"></i> Corroborado a 30 días: <i class=\"raya c\"></i>") + "</span>";
    var todo = okS && okP && okX;
    var h = '<div class="ct"><header class="ct-cab"><img src="../img/taller_blanco.svg" alt=""><div><b>Taller DMAIC</b><span>Yellow, Green y Black Belt</span></div></header><div class="rev-franja"></div>' +
      '<div class="ct-cuerpo"><div class="ct-izq">' +
      '<div class="ct-tit"><h1>Constancia</h1><p class="ct-pre"><b>Nivel ' + esc(M.nivel) + "</b>Caso: " + esc(M.titulo) + "</p></div>" +
      '<div class="ct-quien"><p class="ct-a">Se otorga a</p><p class="ct-nombre">' + (p.nombre ? esc(p.nombre) : "&nbsp;") + '</p><p class="ct-planta">' + (p.planta ? esc(p.planta) : (p.lleno ? "&nbsp;" : 'Planta <i class="raya l"></i>')) + "</p></div>" +
      '<div class="ct-sellos"><p>Sellos del caso</p><ol class="sellos mini">' + SELLOS.map(function (s) { return sello(s, p, true); }).join("") + "</ol></div></div>" +
      '<div class="ct-der"><h2>Lo que demostró</h2><ul class="ct-lista"><li>' + palomita(p.lleno && okS) + "<div>" + l1 + "</div></li><li>" + palomita(okP) + "<div>" + l2 + "</div></li><li>" + palomita(okX) + "<div>" + l3 + "</div></li></ul>" +
      '<p class="ct-cumple' + (todo ? " si" : "") + '">' + (todo ? "Cumple lo que pide el nivel " + esc(M.nivel) + "." : "Lo que no tiene palomita sigue pendiente.") + "</p></div></div>" +
      '<div class="ct-firmas"><div><i></i><b>' + esc(p.facilitador || "") + "</b><span>Facilitador del taller</span></div><div><i></i><b>" + esc(p.gerente || "") + "</b><span>Patrocinador</span></div>" +
      '<dl><div><dt>Fecha</dt><dd>' + dato(p.fecha, 34) + "</dd></div>" + (p.folio ? "<div><dt>Folio</dt><dd>" + dato(p.folio, 20) + "</dd></div>" : "") + "</dl></div>" +
      '<footer class="doc-pie"><span>La constancia enlista lo que la persona demostró en el taller y en su línea.</span><span>Taller DMAIC, nivel ' + esc(M.nivel) + "</span></footer></div>";
    return hojaHTML({ papel: "apaisada", clase: "h-constancia", nombre: "Constancia" + (p.nombre ? " de " + p.nombre : "") }, h);
  }

  /* ───────── páginas ───────── */
  var PAGINAS = {
    evidencias: { t: "Tarjetas de evidencia", f: function () { return porMesa(hojasEvidencias); }, papel: "Cartulina carta, a dos caras", uso: "Las pistas del caso. La pantalla dice cuál sacar." },
    piezas: { t: "Piezas, fichas y muestra límite", f: function () { return porMesa(hojaPiezas); }, papel: "Cartulina carta, a dos caras", uso: "Dos personas clasifican las piezas por separado. Las fichas se barajan boca abajo." },
    actuar: { t: "Tarjetas para actuar", f: function () { return porMesa(hojaActuar); }, papel: "Cartulina carta, a dos caras", uso: "Una persona actúa, otra entrevista y otra observa con la rúbrica." },
    finales: { t: "Finales", f: hojaFinales, papel: "Cartulina carta, a dos caras", uso: "Van en tu juego. Sacas el que le toca a cada mesa." },
    cartulina: { t: "Todo lo de cartulina", f: function () { return porMesa(function (m) { return hojasEvidencias(m) + hojaPiezas(m) + hojaActuar(m); }) + hojaFinales(); }, papel: "Cartulina carta, a dos caras", uso: "Las cajas completas en una sola impresión." },
    facilitador: { t: "Etiquetas y hoja del facilitador", f: function () { return hojaEtiquetas() + hojaGuia(); }, papel: "Bond o adhesivo carta, a una cara", uso: "Etiquetas para la caja y el sobre, y la clave de tu juego." },
    tablero: { t: "Tablero A3", f: hojasTablero, papel: /^tabloide$/i.test(Q.get("papel") || "") ? "Tabloide a dos caras, enmicado" : "A3 a dos caras, enmicado", uso: "1x1 de un lado e Ishikawa del otro, con plumón borrable." },
    hoja: { t: "Hoja personal", f: function () { return leerPersonas(MESAS * POR_MESA).map(hojaPersonal).join(""); }, papel: "Bond carta, a una cara", uso: "Sellos, fórmulas y respuestas de la prueba. Es lo único de la caja que se llevan.", datos: true },
    constancia: { t: "Constancia", f: function () { return leerPersonas(1).map(constancia).join(""); }, papel: "Opalina carta, a una cara", uso: "Enlista lo que la persona demostró.", datos: true }
  };
  function porMesa(fn) { var o = "", i; for (i = 1; i <= MESAS; i++) o += fn(i); return o; }

  function cuentas() {
    var P = MESAS * POR_MESA, ev = Math.ceil(M.evidencias.length / 6), ac = Math.ceil(M.actuar.length / 4), fi = Math.ceil(M.finales.length / 8), c = REVERSOS ? 2 : 1;
    var filas = [
      { id: "evidencias", pieza: "Tarjetas de evidencia", cuantas: M.evidencias.length + " por mesa", hojas: ev * MESAS, caras: c, reusa: true },
      { id: "piezas", pieza: "Piezas " + M.piezas.nombre + ", muestra límite y fichas", cuantas: M.piezas.lista.length + " piezas y " + M.fichas.total + " fichas por mesa", hojas: MESAS, caras: c, reusa: true },
      { id: "actuar", pieza: "Tarjetas para actuar", cuantas: M.actuar.length + " por mesa", hojas: ac * MESAS, caras: c, reusa: true },
      { id: "finales", pieza: "Finales", cuantas: M.finales.length + " en tu juego", hojas: fi, caras: c, reusa: true },
      { id: "facilitador", pieza: "Etiquetas y hoja del facilitador", cuantas: "1 juego", hojas: Math.ceil(MESAS / 3) + 1, caras: 1, reusa: true },
      { id: "hoja", pieza: "Hoja personal", cuantas: "1 por persona", hojas: P, caras: 1, reusa: false },
      { id: "constancia", pieza: "Constancia", cuantas: "1 por persona", hojas: P, caras: 1, reusa: false },
      { id: "tablero", pieza: "Tablero 1x1 e Ishikawa", cuantas: "1 por mesa", hojas: MESAS, caras: 2, reusa: true, a3: true }
    ];
    var carta = filas.filter(function (f) { return !f.a3; });
    return {
      filas: filas, personas: P,
      hojasCarta: carta.reduce(function (s, f) { return s + f.hojas; }, 0),
      carasCarta: carta.reduce(function (s, f) { return s + f.hojas * f.caras; }, 0),
      consumo: carta.filter(function (f) { return !f.reusa; }).reduce(function (s, f) { return s + f.hojas; }, 0),
      a3: MESAS
    };
  }

  /* ───────── barra de pantalla (no se imprime) ───────── */
  function aviso(t) { var a = $(".mt-aviso") || document.body.appendChild(Object.assign(document.createElement("p"), { className: "mt-aviso" })); a.textContent = t; a.setAttribute("role", "alert"); }
  function barra(pieza) {
    var nav = [["index.html", "La caja", "indice"], ["evidencias.html", "Evidencias", "evidencias"], ["piezas.html", "Piezas y fichas", "piezas"], ["actuar.html", "Para actuar", "actuar"], ["finales.html", "Finales", "finales"],
      ["tablero.html", "Tablero A3", "tablero"], ["hoja.html", "Hoja personal", "hoja"], ["constancia.html", "Constancia", "constancia"], ["facilitador.html", "Facilitador", "facilitador"]];
    var b = document.createElement("header"); b.className = "mt-barra";
    b.innerHTML = '<a class="mt-salto" href="#mt-hojas">Ir a las hojas</a><div class="mt-marca"><img src="../img/taller_blanco.svg" alt=""><div><b>Caja ' + esc(M.nivel) + '</b><span>' + esc(M.titulo) + "</span></div></div>" +
      '<nav aria-label="Piezas de la caja">' + nav.map(function (n) { return '<a href="' + url(n[0]) + '"' + (n[2] === pieza || (pieza === "cartulina" && n[2] === "indice") ? ' aria-current="page"' : "") + ">" + n[1] + "</a>"; }).join("") + "</nav>";
    document.body.insertBefore(b, document.body.firstChild);
  }
  function tira(pieza, n) {
    var p = PAGINAS[pieza], d = document.createElement("div"); d.className = "mt-tira";
    var caras = $$(".hoja").length, porTabla = pieza === "hoja" || pieza === "constancia" || pieza === "finales" || pieza === "facilitador" ? "" : " para " + MESAS + " mesa" + (MESAS === 1 ? "" : "s");
    d.innerHTML = "<div><h1>" + esc(p.t) + "</h1><p>" + esc(p.uso) + '</p></div><dl><div><dt>Papel</dt><dd>' + esc(p.papel) + '</dd></div><div><dt>Se imprimen</dt><dd><span id="mt-cuenta">' + caras + " página" + (caras === 1 ? "" : "s") + "</span>" + porTabla + "</dd></div>" +
      "<div><dt>Ajuste</dt><dd>Tamaño real (100%)" + (pieza === "tablero" ? ", voltear por el borde corto" : /dos caras/.test(p.papel) ? ", voltear por el borde largo" : "") + "</dd></div></dl>" +
      '<div class="mt-acc"><button type="button" class="mt-btn" id="mt-gris" aria-pressed="false">Ver en blanco y negro</button><button type="button" class="mt-btn prim" id="mt-imprimir">Imprimir estas hojas</button></div>';
    n.parentNode.insertBefore(d, n);
    var g = $("#mt-gris"), im = $("#mt-imprimir");
    g.onclick = function () { var on = document.documentElement.classList.toggle("gris"); g.setAttribute("aria-pressed", on ? "true" : "false"); };
    im.onclick = function () { window.print(); };
    if (/^(1|si|sí)$/i.test(Q.get("gris") || "")) { document.documentElement.classList.add("gris"); g.setAttribute("aria-pressed", "true"); }
    if (p.datos) panelDatos(pieza, d);
  }
  function panelDatos(pieza, antes) {
    var d = document.createElement("details"); d.className = "mt-datos";
    var ej = { fecha: "15 de enero de 2027", facilitador: "", personas: [{ nombre: "Paola Ejemplo", planta: "Planta 4", mesa: 2, sellos: "todos", explico: ["gemba", "ic"], inicial: 6, final: 9, respInicial: "bcbadabcab", respFinal: "bbbbbabcab", x1: { estado: pieza === "constancia" ? "corroborado" : "pendiente", tema: "Rebaba en la tapa del carrusel", dias: 30 } }] };
    d.innerHTML = "<summary>Llenar con datos del registro</summary><div><p>Pega aquí el JSON que entrega el registro del avance, con una persona o con todo el grupo. También se puede pasar en la dirección: <code>?nombre=…&amp;planta=…&amp;sellos=todos&amp;explico=gemba,ic&amp;inicial=6&amp;final=9&amp;x1=corroborado</code>. Los nombres se quedan en esta computadora.</p>" +
      '<label for="mt-json">Datos en JSON</label><textarea id="mt-json" rows="7" spellcheck="false"></textarea>' +
      '<p class="mt-datos-acc"><button type="button" class="mt-btn prim" id="mt-llenar">Llenar las hojas con estos datos</button><button type="button" class="mt-btn" id="mt-ejemplo">Poner un ejemplo</button><button type="button" class="mt-btn" id="mt-vaciar">Volver a las hojas en blanco</button><span id="mt-datos-msj" role="status"></span></p></div>';
    antes.parentNode.insertBefore(d, antes.nextSibling);
    $("#mt-ejemplo").onclick = function () { $("#mt-json").value = JSON.stringify(ej, null, 1); };
    $("#mt-llenar").onclick = function () {
      try { var n = llenar(JSON.parse($("#mt-json").value)); $("#mt-datos-msj").textContent = n + " hoja" + (n === 1 ? "" : "s") + " con datos."; }
      catch (e) { $("#mt-datos-msj").textContent = "El JSON no se pudo leer. Revisa comas y comillas."; }
    };
    $("#mt-vaciar").onclick = function () { location.href = url(pieza + ".html"); };
  }
  /* Rellena hoja personal o constancia con datos. La usan el panel de la página y, más adelante, el registro. */
  function llenar(datos) {
    var pieza = document.body.dataset.pieza, ps = personasDe(datos), zona = $("#mt-hojas");
    if (!ps.length || !zona || (pieza !== "hoja" && pieza !== "constancia")) return 0;
    zona.innerHTML = ps.map(pieza === "hoja" ? hojaPersonal : constancia).join("");
    ajustar(); contar();
    return ps.length;
  }

  /* ───────── ajuste fino: ninguna tarjeta se desborda ───────── */
  function ajustar() {
    $$(".tj").forEach(function (t) {
      var c = $(".tj-cuerpo", t); if (!c) return;
      var e = 1; t.style.removeProperty("--e");
      while (c.scrollHeight > c.clientHeight + 1 && e > 0.74) { e -= 0.02; t.style.setProperty("--e", e.toFixed(2)); }
      if (e < 1) t.dataset.ajuste = e.toFixed(2);
      if (c.scrollHeight > c.clientHeight + 1) t.dataset.desborda = "1";
    });
  }
  function contar() {
    var s = $("#mt-cuenta"), n = $$(".hoja").length;
    if (s) s.textContent = n + " página" + (n === 1 ? "" : "s");
  }

  /* ───────── índice: qué imprimir y cuánto ───────── */
  function indice() {
    var c = cuentas(), tb = $("#mt-tabla tbody"), ev = M.evidencias;
    $$("[data-dato]").forEach(function (n) {
      var k = n.dataset.dato, v = { nivel: M.nivel, titulo: M.titulo, corto: M.corto, etiqueta: M.nivel + ": " + M.corto, mesas: MESAS, personas: c.personas, hojas: c.hojasCarta, caras: c.carasCarta, consumo: c.consumo, reusa: c.hojasCarta - c.consumo, a3: c.a3, pormesa: POR_MESA,
        evidencias: ev.length, piezas: M.piezas.lista.length, fichas: M.fichas.total, marcadas: M.fichas.marcadas, limpias: M.fichas.total - M.fichas.marcadas, marcada: M.fichas.marcada, limpia: M.fichas.limpia || "", grupo: M.fichas.grupo,
        actuar: M.actuar.length, finales: M.finales.length, pieza: M.piezas.nombre, aviso: M.aviso || "", antes: M.antes || "", sellado: (ev[ev.length - 1] || {}).codigo || "",
        cartulinaMesa: Math.ceil(ev.length / 6) + 1 + Math.ceil(M.actuar.length / 4), hojasEv: Math.ceil(ev.length / 6) }[k];
      if (v != null) n.textContent = v;
    });
    if (tb) tb.innerHTML = c.filas.map(function (f) {
      var p = PAGINAS[f.id];
      return "<tr><th scope=\"row\"><a href=\"" + url(f.id + ".html") + "\">" + esc(f.pieza) + "</a><span>" + esc(f.cuantas) + "</span></th><td>" + esc(p.papel) + '</td><td class="n">' + f.hojas + (f.a3 ? " A3" : "") + '</td><td class="n">' + f.hojas * f.caras + "</td><td>" + (f.reusa ? "Sí" : "No, se la llevan") + "</td></tr>";
    }).join("") + '<tr class="total"><th scope="row">Total en carta</th><td></td><td class="n">' + c.hojasCarta + '</td><td class="n">' + c.carasCarta + "</td><td>" + c.consumo + " se consumen</td></tr>";
    $$("a[data-ir]").forEach(function (a) { a.href = url(a.dataset.ir + ".html"); });
    var sm = $("#mt-mesas"); if (sm) { sm.value = MESAS; sm.onchange = function () { MESAS = +sm.value; API.mesas = MESAS; location.href = url("index.html"); }; }
    /* la caja en chico: piezas reales, reducidas */
    var e = $("#mt-abanico"), muestra = ["E01", "E05", "E06", "E08", "E10"].map(function (k) { return ev.filter(function (x) { return x.codigo === k; })[0]; }).filter(Boolean);
    if (e && muestra.length < 3) muestra = ev.slice(0, 5);
    if (e) e.innerHTML = muestra.map(function (x, i) { return '<div class="mini-tj" style="--i:' + i + ";--n:" + muestra.length + '">' + tjEvidencia(x, ev.indexOf(x), ev.length) + "</div>"; }).join("");
    var L = M.piezas.lista, conDefecto = L.filter(function (p) { return p.d; }).sort(function (a, b) { return b.d - a.d; });
    var pz = $("#mt-mini-piezas"); if (pz) pz.innerHTML = [conDefecto[0], L.filter(function (p) { return !p.d; })[0] || conDefecto[1]].filter(Boolean).map(function (p, i) { return '<div class="mini-pz" style="--i:' + i + '">' + tjPieza(p) + "</div>"; }).join("");
    var fi = $("#mt-mini-fichas"); if (fi) fi.innerHTML = [true, false, false, true, false].map(function (m, i) { return '<div class="mini-fi" style="--i:' + i + '">' + tjFicha(m) + "</div>"; }).join("");
    /* miniaturas de la lista: la misma pieza que se imprime, reducida */
    var MINI = {
      evidencia: function () { var x = ev.filter(function (v) { return v.codigo === "E10"; })[0] || ev[0]; return x ? tjEvidencia(x, ev.indexOf(x), ev.length) : ""; },
      pieza: function () { return conDefecto[0] ? tjPieza(conDefecto[0]) : ""; },
      fichas: function () { return tjFicha(true) + tjFicha(false) + tjFicha(false); },
      tablero: function () { return '<section class="hoja hoja-a3">' + tableroB() + "</section>"; },
      actuar: function () { return M.actuar[0] ? tjActuar(M.actuar[0], 0, M.actuar.length) : ""; },
      sobre: function () { return '<article class="etq etq-sobre"><div class="rev-franja"></div><span>Sobre sellado</span><b>Lo que pasó después</b><p>El final que se ganó la mesa 1. Lo abre el facilitador.</p><small>Caja ' + esc(M.nivel) + "</small></article>"; },
      hoja: function () { return hojaPersonal(persona({ sellos: SELLOS.slice(0, 3).map(function (x) { return x.id; }), explico: [SELLOS[2].id] })); },
      constancia: function () { return constancia(persona({ sellos: "todos", final: (M.prueba || {}).meta || 8 })); }
    };
    $$("[data-mini]").forEach(function (n) { var f = MINI[n.dataset.mini]; n.innerHTML = '<div class="mnt mnt-' + n.dataset.mini + '">' + (f ? f() : "") + "</div>"; });
    ajustar();
  }

  /* ───────── arranque ───────── */
  function faltan(cfg, e) {
    var ind = $(".mt-indice"); if (ind) ind.hidden = true;
    document.body.classList.add("mt"); document.body.dataset.nivel = (cfg && cfg.letra) || "y";
    var z = $("#mt-hojas") || document.body.appendChild(Object.assign(document.createElement("main"), { id: "mt-hojas" }));
    z.innerHTML = '<div class="mt-falta"><h1>Faltan los datos de la caja ' + esc((cfg && cfg.nivel) || CASO) + "</h1><p>" +
      (cfg && cfg.privado ? "Esta caja se arma con datos reales que viven fuera del repositorio. Se esperaba el archivo <code>" + esc(cfg.privado.replace("../", "")) + "</code> y no está, o no se pudo leer." : "No hay una configuración para el caso «" + esc(CASO) + "» en <code>materiales/casos/</code>.") +
      '</p><p>En <code>materiales/LEEME.md</code> está la forma que debe tener. <a href="index.html">Abrir la caja Yellow</a>.</p>' + (e ? "<pre>" + esc(e.message || e) + "</pre>" : "") + "</div>";
    document.documentElement.dataset.listo = "falta"; API.listo = true; API.falta = true;
  }
  function montar() {
    var pieza = document.body.dataset.pieza || "indice", cfg = registro[CASO];
    document.body.dataset.nivel = cfg.letra || "y"; document.body.classList.add("mt");
    document.title = (PAGINAS[pieza] ? PAGINAS[pieza].t : "La caja de mesa") + ". Caja " + M.nivel;
    barra(pieza);
    if (pieza === "indice") indice();
    else if (PAGINAS[pieza]) {
      var z = $("#mt-hojas") || document.body.appendChild(Object.assign(document.createElement("main"), { id: "mt-hojas" }));
      z.innerHTML = PAGINAS[pieza].f();
      tira(pieza, z);
      ajustar();
    }
    API.modelo = M; API.cuentas = cuentas; API.listo = true; document.documentElement.dataset.listo = "1";
  }
  function arrancar() {
    cargar("casos/" + CASO + ".js").then(function () {
      var cfg = registro[CASO]; if (!cfg) throw new Error("casos/" + CASO + ".js no registró el caso");
      var datos = cfg.privado
        ? fetch(cfg.privado, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(cfg.privado + ": " + r.status); return r.json(); })
        : enSerie(cfg.fuentes || []).then(function () {   // las opcionales enriquecen la hoja del facilitador; si faltan, la caja sale igual
          return Promise.all((cfg.opcionales || []).map(function (src) { return cargar(src).catch(function () { return null; }); }));
        }).then(function () { return null; });
      return datos.then(function (json) {
        var m = cfg.armar ? cfg.armar(cfg, json) : json;
        M = Object.assign({ ishikawa: RAMAS }, cfg, m || {});
        ["evidencias", "actuar", "finales"].forEach(function (k) { M[k] = M[k] || []; });
        M.piezas = M.piezas || { nombre: "", lista: [], limite: 0 }; M.fichas = M.fichas || { total: 20, marcadas: 8, grupo: 10, marcada: "marcadas" };
        montar();
      }).catch(function (e) { faltan(cfg, e); });
    }).catch(function (e) { faltan(null, e); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
