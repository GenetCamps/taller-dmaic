/* Reproductor de las piezas V1, V3, V4, V5 y V6 (V2 vive en la planta 3D).
   Cada pieza es una secuencia animada en SVG 1920×1080 con voz, subtítulos y pasos interactivos. */
(function () {
  var C = window.DM_CASO, G = window.DM_GUIONES, A = window.DM_ARTE, V = window.DM_VOZ;
  var STOP = { stop: true };
  var R = { token: 0, pausado: false, interrumpida: false, subs: true };
  var el = {}, app = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function vivo(t) { return t === R.token; }
  async function espera(ms, t) {
    var x = 0;
    while (x < ms) { if (!vivo(t)) throw STOP; await sleep(50); if (!R.pausado) x += 50; }
  }
  async function hastaReanudar(t) { while (R.pausado) { if (!vivo(t)) throw STOP; await sleep(80); } }

  /* ---------- Escenarios ---------- */
  function actor(pid, x, y, s, o) {
    return '<g class="actor" data-actor="' + pid + '" transform="translate(' + x + ',' + y + ') scale(' + s + ')">' + A.personaje(pid, o) + '</g>';
  }
  function piso(y, color) { return '<rect x="0" y="' + y + '" width="1920" height="' + (1080 - y) + '" fill="' + (color || "#AEB5BE") + '"/>'; }
  function franjaAmarilla(y) { return '<rect x="0" y="' + y + '" width="1920" height="14" fill="#F3C318"/>'; }
  function ventilador(x, y, r, gira, tag) {
    var s = '<g transform="translate(' + x + ',' + y + ')"><circle r="' + r + '" fill="#E9ECEF" stroke="#59616D" stroke-width="8"/>' +
      '<g class="aspas' + (gira ? ' gira' : '') + '">';
    for (var i = 0; i < 5; i++) s += '<path transform="rotate(' + (i * 72) + ')" d="M0 0 Q' + (r * 0.35) + ' ' + (-r * 0.25) + ' ' + (r * 0.15) + ' ' + (-r * 0.85) + ' Q' + (-r * 0.2) + ' ' + (-r * 0.6) + ' 0 0 Z" fill="#7B8592"/>';
    s += '</g><circle r="' + (r * 0.14) + '" fill="#3E4652"/>';
    if (tag) s += '<g transform="translate(' + (r * 0.55) + ',' + (r * 0.55) + ') rotate(8)"><rect width="150" height="64" rx="6" fill="#F3C318" stroke="#B08A00" stroke-width="3"/><text x="75" y="42" text-anchor="middle" class="svgt" font-size="30" font-weight="700" fill="#2A2F38">OT 4471</text></g>';
    return s + '</g>';
  }
  function termometro(x, y, valor) {
    return '<g transform="translate(' + x + ',' + y + ')"><rect width="230" height="110" rx="12" fill="#2A2F38"/><rect x="10" y="10" width="210" height="90" rx="6" fill="#151A20"/>' +
      '<text x="115" y="80" text-anchor="middle" class="svgt digit" font-size="66" fill="#FF4B4B">' + valor + '</text></g>';
  }
  function carrito(x, y, n) {
    var s = '<g transform="translate(' + x + ',' + y + ')"><rect x="0" y="0" width="260" height="14" fill="#59616D"/><rect x="0" y="120" width="260" height="14" fill="#59616D"/>' +
      '<rect x="6" y="0" width="10" height="190" fill="#59616D"/><rect x="244" y="0" width="10" height="190" fill="#59616D"/>' +
      '<circle cx="24" cy="200" r="14" fill="#2A2F38"/><circle cx="236" cy="200" r="14" fill="#2A2F38"/>';
    for (var i = 0; i < n; i++) s += '<rect x="' + (22 + (i % 3) * 76) + '" y="' + (i < 3 ? 70 : -50 + 60) + '" width="66" height="' + (i < 3 ? 48 : 20) + '" rx="4" fill="#3E4652" stroke="#262B33" stroke-width="2"/>';
    return s + '</g>';
  }
  function letrero(x, y, w, h, titulo, cuerpo, color) {
    return '<g transform="translate(' + x + ',' + y + ')"><rect width="' + w + '" height="' + h + '" rx="8" fill="#fff" stroke="' + (color || "#D42A2F") + '" stroke-width="6"/>' +
      '<rect width="' + w + '" height="46" rx="8" fill="' + (color || "#D42A2F") + '"/><text x="' + (w / 2) + '" y="33" text-anchor="middle" class="svgt" font-size="26" font-weight="700" fill="#fff">' + titulo + '</text>' +
      '<text x="' + (w / 2) + '" y="' + (h * 0.5 + 40) + '" text-anchor="middle" class="svgt" font-size="' + (h > 160 ? 58 : 40) + '" font-weight="700" fill="#2A2F38">' + cuerpo + '</text></g>';
  }
  function naveFondo() {
    var s = '<rect width="1920" height="1080" fill="#CDD3DA"/><rect width="1920" height="120" fill="#B4BCC6"/>';
    for (var i = 0; i < 8; i++) s += '<rect x="' + (60 + i * 240) + '" y="150" width="180" height="120" fill="#E6EEF5" stroke="#9AA4AF" stroke-width="6"/>';
    for (i = 0; i < 6; i++) s += '<rect x="' + (i * 340 + 40) + '" y="0" width="24" height="760" fill="#A7B0BA"/>';
    return s;
  }

  var ESC = {
    aurora: function () {
      var s = '<rect width="1920" height="1080" fill="#DCE3EA"/>' +
        '<rect x="1180" y="150" width="560" height="440" fill="#BFD7EA" stroke="#8C9AA8" stroke-width="12"/>';
      for (var i = 0; i < 9; i++) s += '<rect x="1186" y="' + (160 + i * 48) + '" width="548" height="8" fill="#A9BDD0"/>';
      s += '<g transform="translate(150,170)"><rect width="440" height="120" rx="6" fill="#2F3A56"/><text x="220" y="58" text-anchor="middle" class="svgt" font-size="38" font-weight="700" fill="#fff">AUTOMOTORES AURORA</text><text x="220" y="96" text-anchor="middle" class="svgt" font-size="24" fill="#C9D3E6">Calidad de proveedores</text></g>';
      s += piso(880, "#9AA6B2") + actor("villarreal", 560, 300, 2.3, { expr: "serio", gafete: false });
      s += '<rect x="260" y="760" width="1420" height="40" fill="#8A715C"/><rect x="290" y="800" width="1360" height="280" fill="#6E5A4A"/>';
      s += '<g transform="translate(1000,560) rotate(-6) scale(1.05)">' + A.panel({ burbuja: true }) + '</g><g transform="translate(1200,575) rotate(4) scale(1.05)">' + A.panel({ burbuja: true }) + '</g><g transform="translate(1410,562) rotate(-2) scale(1.05)">' + A.panel({ burbuja: true }) + '</g>';
      s += '<g transform="translate(400,700)"><rect width="150" height="64" rx="12" fill="#2A2F38"/><rect x="20" y="-18" width="110" height="30" rx="14" fill="#3E4652"/></g>';
      return s;
    },
    gerencia: function () {
      var s = '<rect width="1920" height="1080" fill="#E7E9EC"/><rect x="980" y="140" width="820" height="480" fill="#C9D0D8" stroke="#7B8592" stroke-width="12"/>';
      s += '<g opacity=".7">' + '<rect x="1000" y="420" width="780" height="10" fill="#F3C318"/>';
      for (var i = 0; i < 7; i++) s += '<path d="M' + (1010 + i * 110) + ' 330 l88 0 l-14 70 l-88 0 z" fill="' + ([2, 3, 4, 6].indexOf(i) >= 0 ? "#D42A2F" : "#59616D") + '"/>';
      s += '</g><text x="1390" y="200" text-anchor="middle" class="svgt" font-size="30" fill="#3E4652">Línea L2 · vista desde la oficina</text>';
      s += '<g transform="translate(140,170)"><rect width="520" height="110" rx="6" fill="#3E4652"/><text x="260" y="66" text-anchor="middle" class="svgt" font-size="32" font-weight="700" fill="#fff">Interiores Sierra Madre · Planta 3</text></g>';
      s += piso(880, "#A3ACB6") + actor("salazar", 420, 300, 2.3, { expr: "preocupado", mira: 0.6 });
      s += '<g transform="translate(762,470) rotate(18)"><rect width="46" height="120" rx="10" fill="#22262D"/></g>';
      s += '<rect x="160" y="780" width="1500" height="300" fill="#5E6670"/><rect x="140" y="760" width="1540" height="34" fill="#737C87"/>';
      return s;
    },
    junta: function () {
      var s = '<rect width="1920" height="1080" fill="#E9ECEF"/>' +
        '<g transform="translate(560,110)"><rect width="800" height="330" rx="8" fill="#fff" stroke="#AEB5BE" stroke-width="8"/>' +
        '<text x="40" y="80" class="svgt mano" font-size="46" fill="#2B5FA6">8D-AUR-0457 · burbuja DP-220</text>' +
        '<path d="M40 130 q60 -20 120 0 t120 0 t120 0" stroke="#D42A2F" stroke-width="5" fill="none"/>' +
        '<text x="40" y="200" class="svgt mano" font-size="36" fill="#3E4652">¿causa?  ¿Beto?  ¿lote?  ¿adhesivo?</text>' +
        '<text x="40" y="270" class="svgt mano" font-size="36" fill="#3E4652">24 h · 15 días</text></g>' +
        '<g transform="translate(1620,140)"><circle r="70" fill="#fff" stroke="#3E4652" stroke-width="8"/><path d="M0 0 L0 -46 M0 0 L34 14" stroke="#2A2F38" stroke-width="7" stroke-linecap="round"/></g>';
      s += piso(900, "#B9C0C8");
      s += actor("salazar", 120, 330, 1.9, { expr: "serio", mira: 0.5 }) + actor("marcos", 560, 350, 1.9, { mira: 0.3 }) +
        actor("lupita", 1000, 350, 1.9, { mira: -0.3 }) + actor("ana", 1420, 350, 1.9, { mira: -0.5 });
      s += '<path d="M40 820 Q960 740 1880 820 L1920 1080 L0 1080 Z" fill="#7A5E49"/><path d="M40 820 Q960 740 1880 820" stroke="#957761" stroke-width="18" fill="none"/>';
      s += '<g transform="translate(720,800) scale(.45) rotate(-8)">' + A.panel({ burbuja: true }) + '</g>';
      for (var i = 0; i < 4; i++) s += '<rect x="' + (300 + i * 430) + '" y="840" width="120" height="90" rx="6" fill="#fff" opacity=".85" transform="rotate(' + (i % 2 ? 4 : -5) + ' ' + (360 + i * 430) + ' 880)"/>';
      return s;
    },
    estacion50: function (o) {
      o = o || {};
      var s = naveFondo() + piso(820, "#AEB5BE") + franjaAmarilla(820);
      s += termometro(1420, 300, "29 °C") + ventilador(1680, 330, 110, false, true);
      s += carrito(1150, 600, 5);
      s += '<rect x="1290" y="430" width="120" height="120" fill="#E3E7EC" stroke="#AEB5BE" stroke-width="4" stroke-dasharray="10 8"/><text x="1350" y="500" text-anchor="middle" class="svgt" font-size="22" fill="#7B8592">sin reloj</text>';
      s += actor("rosa", o.x || 520, 330, 2.2, { mira: o.mira == null ? 0.8 : o.mira, expr: o.expr || "neutral" });
      s += '<rect x="200" y="760" width="980" height="40" fill="#59616D"/><rect x="230" y="800" width="920" height="280" fill="#3E4652"/>';
      s += '<g transform="translate(700,640) scale(.75) rotate(-90 88 108)">' + A.panel({}) + '</g>';
      return s;
    },
    linea: function (o) {
      o = o || {};
      var s = naveFondo() + piso(820, "#AEB5BE") + franjaAmarilla(820);
      s += ventilador(1700, 300, 100, !!o.extractor, !o.extractor);
      if (o.piloto === 1) s += '<g transform="translate(1250,250)"><rect width="300" height="150" rx="14" fill="#2A2F38"/><circle cx="270" cy="30" r="14" fill="#FF4B4B" class="parpadea"/><text x="135" y="110" text-anchor="middle" class="svgt digit" font-size="80" fill="#FF4B4B">06:00</text></g>';
      else s += '<g transform="translate(1180,220)"><rect width="420" height="230" rx="10" fill="#fff" stroke="#2E9461" stroke-width="6"/><rect width="420" height="50" rx="8" fill="#2E9461"/><text x="210" y="35" text-anchor="middle" class="svgt" font-size="26" font-weight="700" fill="#fff">VENTANA POR TEMPERATURA</text>' +
        '<text x="30" y="100" class="svgt" font-size="30" fill="#2A2F38">23 °C → 3–6 min</text><text x="30" y="145" class="svgt" font-size="30" fill="#2A2F38">26 °C → 2.5–5 min</text><text x="30" y="190" class="svgt" font-size="30" font-weight="700" fill="#D42A2F">29 °C → 2–4 min</text></g>';
      s += actor("paty", 40, 360, 1.85, { mira: 0.4 }) + actor("lupita", 410, 370, 1.85, { mira: 0.3 }) + actor("marcos", 780, 370, 1.85, { mira: 0.5, expr: o.piloto === 1 ? "preocupado" : "neutral" });
      s += '<rect x="0" y="840" width="1180" height="240" fill="#59616D"/>';
      return s;
    },
    inspeccion: function () {
      var s = naveFondo() + piso(820, "#AEB5BE") + franjaAmarilla(820);
      s += letrero(1260, 230, 460, 170, "ESTACIÓN 70", "SIN MUESTRA LÍMITE");
      s += actor("lupita", 480, 330, 2.2, { expr: "preocupado", mira: 0.5 });
      s += '<rect x="200" y="760" width="1300" height="40" fill="#59616D"/><rect x="230" y="800" width="1240" height="280" fill="#3E4652"/>';
      s += '<g transform="translate(960,600) scale(.8)">' + A.panel({ burbuja: true }) + '</g><g transform="translate(1180,610) scale(.8)">' + A.panel({}) + '</g>';
      return s;
    },
    bodega: function () {
      var s = '<rect width="1920" height="1080" fill="#C3CAD2"/>' + piso(820, "#A3ACB6");
      for (var r = 0; r < 3; r++) {
        s += '<rect x="1060" y="' + (220 + r * 200) + '" width="760" height="16" fill="#D45A1F"/>';
        for (var i = 0; i < 4; i++) s += r < 2 ? '<g transform="translate(' + (1090 + i * 180) + ',' + (100 + r * 200) + ')"><rect width="120" height="120" rx="14" fill="#2B5FA6"/><text x="60" y="72" text-anchor="middle" class="svgt" font-size="30" font-weight="700" fill="#fff">ADH</text></g>'
          : '<g transform="translate(' + (1090 + i * 180) + ',540)"><rect width="150" height="80" rx="40" fill="#3A404A"/><text x="75" y="52" text-anchor="middle" class="svgt" font-size="22" fill="#fff">4512</text></g>';
      }
      s += '<rect x="1060" y="100" width="14" height="740" fill="#D45A1F"/><rect x="1806" y="100" width="14" height="740" fill="#D45A1F"/>';
      s += actor("ana", 420, 330, 2.2, { expr: "preocupado", mira: 0.4 });
      s += '<g transform="translate(860,620) rotate(-6)"><rect width="180" height="240" rx="10" fill="#8A715C"/><rect x="14" y="30" width="152" height="196" fill="#fff"/><text x="90" y="80" text-anchor="middle" class="svgt" font-size="22" fill="#2A2F38">Cotización</text><text x="90" y="130" text-anchor="middle" class="svgt" font-size="36" font-weight="700" fill="#D42A2F">+22%</text></g>';
      return s;
    },
    telefono: function (pid) {
      return ESC.aurora().replace('data-actor="villarreal"', 'data-actor="' + pid + '"') +
        '<g transform="translate(845,420) rotate(-14)"><rect width="46" height="120" rx="10" fill="#22262D"/></g>';
    },
    puesto: function () {
      var s = naveFondo() + piso(820, "#AEB5BE") + franjaAmarilla(820);
      s += actor("marcos", 520, 330, 2.2, { expr: "preocupado", mira: 0.5 });
      s += '<rect x="200" y="760" width="1300" height="40" fill="#59616D"/><rect x="230" y="800" width="1240" height="280" fill="#3E4652"/>';
      s += '<g transform="translate(1180,650)"><path d="M0 70 Q0 0 70 0 Q140 0 140 70 Z" fill="#F3C318"/><rect x="-14" y="64" width="168" height="16" rx="8" fill="#E2B10C"/></g>';
      return s;
    }
  };

  /* ---------- Escena, subtítulos y rótulos ---------- */
  function escena(nombre, opts, corte) {
    var g = el.svg.querySelector(".cam");
    el.svg.classList.add("corte");
    setTimeout(function () {
      g.innerHTML = ESC[nombre](opts);
      g.style.transition = "none"; g.style.transform = "none";
      el.svg.classList.remove("corte");
    }, corte === false ? 0 : 160);
    return sleep(corte === false ? 30 : 360);
  }
  function camara(x, y, z, ms) {
    var g = el.svg.querySelector(".cam");
    g.style.transition = "transform " + (ms || 4000) + "ms cubic-bezier(.4,0,.2,1)";
    g.style.transformOrigin = x + "px " + y + "px";
    g.style.transform = "scale(" + z + ")";
  }
  function sub(quien, texto) {
    if (!texto) { el.sub.classList.remove("ver"); return; }
    var P = C.personajes[quien];
    el.sub.innerHTML = (P ? '<b style="--c:' + P.look.camisa + '">' + P.nombre + "</b> " : "") + texto;
    el.sub.classList.toggle("ver", R.subs);
  }
  function rotulo(texto, clase) {
    if (!texto) { el.rot.classList.remove("ver"); return; }
    el.rot.className = "cine-rotulo " + (clase || ""); el.rot.innerHTML = texto;
    void el.rot.offsetWidth; el.rot.classList.add("ver");
  }
  function hablando(pid, on) {
    el.svg.querySelectorAll('[data-actor="' + pid + '"]').forEach(function (g) { g.classList.toggle("habla", on); });
  }

  async function di(id, t, o) {
    o = o || {};
    var L = G.lineas[id], quien = o.quien || L.quien, texto = L.texto;
    while (true) {
      R.interrumpida = false;
      if (o.burbuja) burbuja(quien, texto); else sub(quien, texto);
      hablando(quien, true);
      await V.decir(id, texto, quien);
      hablando(quien, false);
      if (!vivo(t)) throw STOP;
      if (R.interrumpida) { await hastaReanudar(t); continue; }
      break;
    }
    if (!o.burbuja) sub(null);
    await espera(o.pausa == null ? 260 : o.pausa, t);
  }

  function burbuja(quien, texto) {
    var g = el.svg.querySelector('[data-actor="' + quien + '"] .cabeza'); if (!g) return;
    var rc = g.getBoundingClientRect(), rl = el.capa.getBoundingClientRect();
    var x = (rc.left + rc.width / 2 - rl.left) / rl.width * 100, y = (rc.top - rl.top) / rl.height * 100;
    var b = document.createElement("div"); b.className = "burbuja-dialogo";
    b.style.left = Math.max(12, Math.min(88, x)) + "%"; b.style.top = Math.max(14, y - 1 + (Math.random() * 4 - 2)) + "%";
    b.innerHTML = '<b style="--c:' + C.personajes[quien].look.camisa + '">' + C.personajes[quien].nombre + "</b>" + texto;
    el.capa.appendChild(b);
    var todas = el.capa.querySelectorAll(".burbuja-dialogo");
    if (todas.length > 3) todas[0].remove();
    setTimeout(function () { b.classList.add("sale"); setTimeout(function () { b.remove(); }, 600); }, 5200);
  }

  /* Panel interactivo sobre el escenario. Devuelve una promesa que resuelve con lo que diga 'listo'. */
  function pedir(html, montar) {
    return new Promise(function (ok) {
      el.panel.innerHTML = html; el.panel.classList.add("ver");
      montar(el.panel, function (valor) { el.panel.classList.remove("ver"); setTimeout(function () { el.panel.innerHTML = ""; }, 250); ok(valor); });
      var f = el.panel.querySelector("textarea,input,button"); if (f) f.focus();
    });
  }

  /* ---------- Piezas ---------- */
  var PIEZAS = {};

  PIEZAS.V1 = async function (t) {
    await escena("aurora");
    rotulo("Lunes, 6:40 a.m. · Automotores Aurora", "fecha");
    camara(960, 520, 1.0, 10);
    await espera(1800, t); rotulo(null);
    await di("v1_01", t);
    camara(1330, 740, 1.7, 3500);
    await di("v1_02", t);
    camara(760, 480, 1.18, 3000);
    await di("v1_03", t);
    await escena("gerencia");
    await di("v1_04", t, { pausa: 600 });
    await relojFinal(t);
  };

  async function relojFinal(t) {
    var g = el.svg.querySelector(".cam");
    el.svg.classList.add("corte"); await sleep(160);
    g.style.transition = "none"; g.style.transform = "none";
    g.innerHTML = '<rect width="1920" height="1080" fill="#1F2630"/><text x="960" y="560" text-anchor="middle" class="svgt digit" font-size="250" fill="#FF4B4B" id="reloj24">24:00:00</text>' +
      '<text x="960" y="760" text-anchor="middle" class="svgt" font-size="66" fill="#fff">¿Qué necesitas saber primero?</text>';
    el.svg.classList.remove("corte");
    var seg = 24 * 3600, r = el.svg.querySelector("#reloj24");
    for (var i = 0; i < 70; i++) {
      seg -= 1; var h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60;
      r.textContent = ("0" + h).slice(-2) + ":" + ("0" + m).slice(-2) + ":" + ("0" + s).slice(-2);
      await espera(i < 6 ? 1000 : 60, t);
    }
  }

  PIEZAS.V1_post = async function (t) {
    var st = app.estado();
    var ops = [
      ["aislar", "Aislar las piezas sospechosas y revisar lo que está en almacén y en tránsito", true],
      ["insp100", "Inspeccionar al 100% las piezas que siguen saliendo", true],
      ["responder", "Responder al cliente en 24 horas con lo que SÍ sabemos", true],
      ["avisar", "Avisar a producción, calidad y mantenimiento", true],
      ["parar", "Parar la línea hasta saber la causa", null],
      ["culpable", "Buscar al culpable para sancionarlo", false]
    ];
    var r = await pedir(
      '<h3>Sus primeras decisiones</h3><label class="campo">¿Qué necesitan saber primero?<textarea id="saber" rows="3" placeholder="Escriban lo que harían en la primera hora">' + (st.saber || "") + '</textarea></label>' +
      '<p class="ayuda">Contención: marquen lo que harían ya. Una de estas no ayuda.</p><div class="checks">' +
      ops.map(function (o) { return '<label class="chk"><input type="checkbox" value="' + o[0] + '"' + ((st.contencion || []).indexOf(o[0]) >= 0 ? " checked" : "") + '> ' + o[1] + '</label>'; }).join("") +
      '</div><div class="acciones"><button class="btn prim" data-a="ok">Revisar contención</button></div>',
      function (p, listo) {
        p.querySelector('[data-a="ok"]').onclick = function () {
          var sel = [].slice.call(p.querySelectorAll("input:checked")).map(function (i) { return i.value; });
          listo({ saber: p.querySelector("#saber").value, sel: sel });
        };
      });
    st.saber = r.saber; st.contencion = r.sel; app.guardar();
    var fb = [];
    if (r.sel.indexOf("culpable") >= 0) fb.push("<b>Buscar al culpable no contiene nada:</b> no protege al cliente y cierra la boca de la gente. Esa era la que no ayuda.");
    if (r.sel.indexOf("insp100") >= 0 && r.sel.length === 1) fb.push("<b>Solo inspección al 100%:</b> contiene, pero el defecto sigue naciendo. Si se quedan ahí, el cliente vuelve a llamar.");
    if (r.sel.indexOf("aislar") < 0) fb.push("Les faltó <b>aislar y revisar almacén y tránsito</b>: es lo primero que pide el cliente.");
    if (r.sel.indexOf("responder") < 0) fb.push("Respondan al cliente en 24 horas <b>con lo que sí saben</b>, aunque no tengan la causa.");
    if (r.sel.indexOf("parar") >= 0) fb.push("Parar la línea es discutible: protege, pero cuesta. ¿Tienen datos para decidirlo?");
    if (!fb.length) fb.push("Buena contención. Recuerden: <b>contener no es resolver</b>.");
    app.registrarEv(["E01", "E05"]);
    await pedir('<h3>Lectura de su contención</h3><ul class="fb">' + fb.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ul><p class="ayuda">Recibieron E01 (queja del cliente) y E05 (croquis del defecto).</p>' +
      '<div class="acciones"><button class="btn" data-a="chat">Preguntarle al Sr. Villarreal</button><button class="btn prim" data-a="fin">Terminar</button></div>',
      function (p, listo) {
        p.querySelector('[data-a="chat"]').onclick = function () { listo("chat"); };
        p.querySelector('[data-a="fin"]').onclick = function () { listo("fin"); };
      }).then(function (v) { if (v === "chat") { cerrar(); app.abrirChat("villarreal"); } });
  };

  PIEZAS.V3 = async function (t, o) {
    var st = app.estado(), version = o && o.version;
    if (!version) {
      var preg = await pedir('<h3>Entrevista a Rosa</h3><p>Escriban, tal cual, la primera pregunta que le harían a Rosa en su estación.</p>' +
        '<textarea id="pq" rows="3" placeholder="Ej.: …"></textarea><div class="acciones">' +
        (app.facilitador() ? '<button class="btn" data-v="A">Forzar versión A</button><button class="btn" data-v="B">Forzar versión B</button>' : "") +
        '<button class="btn prim" data-a="ok">Hacer la pregunta</button></div>',
        function (p, listo) {
          p.querySelector('[data-a="ok"]').onclick = function () { var v = p.querySelector("#pq").value.trim(); if (v) listo({ texto: v }); else p.querySelector("#pq").focus(); };
          p.querySelectorAll("[data-v]").forEach(function (b) { b.onclick = function () { listo({ forzar: b.dataset.v }); }; });
        });
      if (preg.forzar) version = preg.forzar;
      else {
        var c = window.DM_MOTOR.clasificarPregunta(preg.texto);
        version = c.version; st.v3 = { pregunta: preg.texto, version: version, razon: c.razon };
        if (version === "A") st.flags.culpa = (st.flags.culpa || 0) + 1;
        app.guardar();
        sub(null); rotulo("“" + preg.texto.replace(/</g, "&lt;") + "”", "pregunta");
      }
    }
    await escena("estacion50", { mira: -0.9, expr: version === "A" ? "serio" : "neutral", x: 640 });
    camara(900, 420, 1.25, 10);
    await espera(1600, t); rotulo(null);
    camara(860, 460, 1.45, 5000);
    await di(version === "A" ? "v3_a" : "v3_b", t, { pausa: 900 });
    var fac = app.facilitador();
    await pedir('<h3>' + (version === "A" ? "Rosa se cerró" : "Rosa se abrió") + '</h3><p>' +
      (version === "A" ? "La pregunta sonó a culpa. Rosa se defendió y no contó nada nuevo. ¿Cómo la harían de nuevo, sobre el método y no sobre la persona?" :
        "Preguntaron por el método, sin culpa. Rosa dio dos hechos que se pueden verificar: el carrito espera y no hay reloj. ¿Cómo lo medirían?") +
      '</p>' + (fac && st.v3 ? '<p class="ayuda">Motor: ' + st.v3.razon + '</p>' : "") +
      '<div class="acciones">' + (fac ? '<button class="btn" data-a="otra">Ver la versión ' + (version === "A" ? "B" : "A") + '</button>' : "") +
      '<button class="btn prim" data-a="chat">Seguir entrevistando a Rosa</button></div>',
      function (p, listo) {
        var o2 = p.querySelector('[data-a="otra"]'); if (o2) o2.onclick = function () { listo("otra"); };
        p.querySelector('[data-a="chat"]').onclick = function () { listo("chat"); };
      }).then(function (v) {
        if (v === "otra") reproducir("V3", { version: version === "A" ? "B" : "A" });
        if (v === "chat") { cerrar(); app.abrirChat("rosa"); }
      });
  };

  PIEZAS.V4 = async function (t, o) {
    await escena("junta");
    if (o && o.soloEjercicio) return;
    rotulo("Lunes, 8:15 a.m. · Sala de juntas de la Planta 3", "fecha");
    camara(960, 540, 1.0, 10); await espera(1800, t); rotulo(null);
    var orden = ["v4_01", "v4_02", "v4_03", "v4_04", "v4_05", "v4_06", "v4_07", "v4_08", "v4_09", "v4_10", "v4_11", "v4_12"];
    var focos = { salazar: [330, 560], marcos: [770, 580], lupita: [1210, 580], ana: [1630, 580] };
    for (var i = 0; i < orden.length; i++) {
      var q = G.lineas[orden[i]].quien, f = focos[q];
      camara(f[0], f[1], i % 3 === 2 ? 1.0 : 1.12, 650);
      await espera(680, t);
      await di(orden[i], t, { burbuja: true, pausa: i % 4 === 1 ? 40 : 160 });
    }
    camara(960, 540, 1.0, 1200);
    await espera(1500, t);
  };

  PIEZAS.V4_post = async function () {
    var st = app.estado(), ej = st.ej1 || {};
    var filas = C.clave_ej1.map(function (k) {
      var v = ej[k.n] || {};
      return '<tr data-n="' + k.n + '"><td class="n">' + k.n + '</td><td>' + k.frase + '<small>' + C.personajes[k.quien].nombre + '</small></td>' +
        '<td><div class="seg"><button data-t="H" class="' + (v.t === "H" ? "on" : "") + '">Hecho</button><button data-t="O" class="' + (v.t === "O" ? "on" : "") + '">Opinión</button></div></td>' +
        '<td><div class="seg"><button data-s="si" class="' + (v.s === "si" ? "on" : "") + '">Sirve</button><button data-s="no" class="' + (v.s === "no" ? "on" : "") + '">No sirve</button></div></td><td class="fbk"></td></tr>';
    }).join("");
    await pedir('<h3>Ejercicio 1 · Hechos contra opiniones</h3><p class="ayuda">Un hecho se puede ver, contar o medir. Si es hecho, ¿sirve para el caso?</p>' +
      '<div class="tabla-scroll"><table class="ej1"><tbody>' + filas + '</tbody></table></div><div class="acciones"><span class="marcador" id="pts"></span><button class="btn prim" data-a="rev">Revisar</button><button class="btn" data-a="fin">Terminar</button></div>',
      function (p, listo) {
        p.querySelectorAll("tr").forEach(function (tr) {
          var n = tr.dataset.n; ej[n] = ej[n] || {};
          tr.querySelectorAll("button").forEach(function (b) {
            b.onclick = function () {
              var grupo = b.dataset.t ? "t" : "s";
              ej[n][grupo] = b.dataset.t || b.dataset.s;
              b.parentNode.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
            };
          });
        });
        p.querySelector('[data-a="rev"]').onclick = function () {
          var ops = 0, bien = 0, h8 = false;
          C.clave_ej1.forEach(function (k) {
            var v = ej[k.n] || {}, tr = p.querySelector('tr[data-n="' + k.n + '"]'), ok = v.t === k.tipo;
            if (k.tipo === "H" && ok) ok = (v.s === "si") === !!k.sirve || !v.s;
            if (v.t === "O" && k.tipo === "O") ops++;
            if (k.n === 8 && v.t === "H" && v.s === "no") h8 = true;
            if (ok) bien++;
            tr.classList.toggle("bien", ok); tr.classList.toggle("mal", !ok && !!v.t);
            tr.querySelector(".fbk").textContent = k.porque;
          });
          if (ej[3] && ej[3].t === "H") st.flags.culpa = (st.flags.culpa || 0) + 1;
          st.ej1 = ej; app.guardar();
          p.querySelector("#pts").innerHTML = bien + " de 12 correctas · opiniones separadas: " + ops + " de " + C.clave_ej1.filter(function (k) { return k.tipo === "O"; }).length + " · " + (h8 ? "encontraron el hecho que no sirve (#8)" : "aún falta el hecho que no sirve");
        };
        p.querySelector('[data-a="fin"]').onclick = function () { st.ej1 = ej; app.guardar(); listo(); };
      });
  };

  function rejilla(total, malos, cols) {
    var pos = [], i; while (pos.length < malos) { i = Math.floor(Math.random() * total); if (pos.indexOf(i) < 0) pos.push(i); }
    var s = '<g class="rejilla" transform="translate(1250,560)"><rect x="-22" y="-22" width="614" height="314" rx="12" fill="#fff" opacity=".9"/>';
    for (i = 0; i < total; i++) s += '<circle data-i="' + i + '" cx="' + ((i % cols) * 30) + '" cy="' + (Math.floor(i / cols) * 30) + '" r="11" fill="#C9D0D8" class="pz' + (pos.indexOf(i) >= 0 ? " nok" : "") + '"/>';
    return s + '</g>';
  }
  async function llenarRejilla(t, n) {
    var pz = el.svg.querySelectorAll(".pz"), malos = 0;
    var cont = el.svg.querySelector("#contador");
    for (var i = 0; i < pz.length; i++) {
      var nok = pz[i].classList.contains("nok");
      pz[i].setAttribute("fill", nok ? "#D42A2F" : "#2E9461");
      if (nok) malos++;
      if (cont) cont.textContent = malos + " / " + (i + 1);
      if (i % 4 === 3) await espera(28, t);
    }
    return malos;
  }

  PIEZAS.V5 = async function (t) {
    var st = app.estado();
    var crit = await pedir('<h3>Antes de ver el piloto</h3><p>El criterio de éxito se escribe <b>antes</b> de arrancar. Si no lo escriben, no pueden ver el resultado.</p>' +
      '<div class="criterio">Piezas con burbuja &lt; <input id="cp" type="number" min="0" max="100" step="0.5" value="' + ((st.criterio || {}).pct || "") + '"> % en <input id="cd" type="number" min="1" max="30" value="' + ((st.criterio || {}).dias || "") + '"> días de producción</div>' +
      '<p class="ayuda">Base de la prueba A/B: 18.75% con burbuja.</p><div class="acciones"><button class="btn prim" data-a="ok">Guardar criterio y ver el piloto</button></div>',
      function (p, listo) {
        p.querySelector('[data-a="ok"]').onclick = function () {
          var pc = parseFloat(p.querySelector("#cp").value), d = parseInt(p.querySelector("#cd").value, 10);
          if (!(pc > 0) || !(d > 0)) { p.querySelector(".ayuda").innerHTML = "<b>Falta el número:</b> escriban el porcentaje y los días."; return; }
          listo({ pct: pc, dias: d });
        };
      });
    st.criterio = crit; app.guardar();
    await escena("linea", { piloto: 1 });
    el.svg.querySelector(".cam").insertAdjacentHTML("beforeend", rejilla(200, 18, 20) + '<text id="contador" x="1535" y="510" text-anchor="middle" class="svgt digit" font-size="50" fill="#2A2F38">0 / 0</text>');
    rotulo("Piloto 1 · Semana 6 · lunes a viernes · L2, todos los turnos", "fecha");
    await espera(1600, t); rotulo(null);
    await di("v5_01", t);
    await llenarRejilla(t);
    await di("v5_02", t);
    rotulo("Su criterio: &lt; " + crit.pct + "% · Resultado: 9.0% → " + (9 < crit.pct ? "con su criterio, pasaría" : "no pasa"), "dato");
    await di("v5_03", t, { pausa: 400 });
    rotulo(null);
    var dec = await pedir('<h3>El piloto 1 no cumplió</h3><p>¿Qué hacen?</p><div class="opciones">' +
      '<button class="btn" data-d="escalar">Escalar igual: ya bajó</button><button class="btn" data-d="meta">Ajustar la meta</button>' +
      '<button class="btn" data-d="marcha">Ajustar sobre la marcha</button><button class="btn" data-d="analyze">Regresar a Analyze</button></div>',
      function (p, listo) { p.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { listo(b.dataset.d); }; }); });
    st.pilotoDecision = dec; app.guardar();
    var fbD = {
      escalar: "Escalar algo que no cumplió es anunciar una mejora sin saber si lo es. Es la ruta del final C4.",
      meta: "Mover la meta después de ver el dato es acomodar el criterio al resultado. El criterio se escribió antes por algo.",
      marcha: "Cambiar varias cosas a la vez puede bajar el número, pero nadie sabrá qué funcionó. Es la ruta del final C6.",
      analyze: "Correcto: no se ajusta sobre la marcha, se regresa a Analyze a buscar la X que faltó."
    };
    await pedir('<h3>' + (dec === "analyze" ? "Bien decidido" : "Cuidado") + '</h3><p>' + fbD[dec] + '</p><p class="ayuda">De vuelta en Analyze: ¿qué dice la ficha técnica del adhesivo a 29 °C?</p><div class="acciones"><button class="btn prim" data-a="ok">Ver el piloto 2</button></div>',
      function (p, listo) { p.querySelector('[data-a="ok"]').onclick = function () { listo(); }; });
    await escena("linea", { piloto: 2, extractor: true });
    el.svg.querySelector(".cam").insertAdjacentHTML("beforeend", rejilla(200, 7, 20) + '<text id="contador" x="1535" y="510" text-anchor="middle" class="svgt digit" font-size="50" fill="#2A2F38">0 / 0</text>');
    rotulo("Piloto 2 · Semana 8 · lunes a viernes · ventana por temperatura + extractor reparado", "fecha");
    await espera(1600, t); rotulo(null);
    await di("v5_04", t);
    await llenarRejilla(t);
    await di("v5_05", t, { pausa: 600 });
    rotulo("Piloto 1: 18/200 = 9.0% · Piloto 2: 7/200 = 3.5% · criterio &lt; 6%", "dato");
    app.registrarEv(["E15", "E16"]);
    await espera(3500, t);
  };

  var FINALES = {
    C1: { esc: "telefono", pid: "villarreal", lineas: ["c1_01"] },
    C2: { esc: "puesto", lineas: ["c2_01"] },
    C3: { esc: "inspeccion", lineas: ["c3_01"] },
    C4: { esc: "junta", lineas: ["c4_01", "c4_02"] },
    C5: { esc: "bodega", lineas: ["c5_01"] },
    C6: { esc: "puesto", lineas: ["c6_01"] },
    C7: { esc: "telefono", pid: "villarreal", lineas: ["c7_01"] },
    C8: { esc: "telefono", pid: "villarreal", lineas: ["c8_01"] }
  };

  PIEZAS.V6 = async function (t, o) {
    var c = (o && o.final) || app.rutaSugerida().final, F = FINALES[c], K = C.consecuencias[c];
    await escena(F.esc, F.pid);
    rotulo((c === "C8" ? "Ocho semanas después" : "Tres semanas después") + " · " + c, "fecha");
    camara(960, 520, 1.12, 6000);
    await espera(1700, t); rotulo(null);
    for (var i = 0; i < F.lineas.length; i++) await di(F.lineas[i], t, { pausa: 300 });
    rotulo("<b>" + c + " · " + K.titulo + "</b><br>" + K.texto, "consecuencia" + (c === "C8" ? " buena" : ""));
    await espera(5200, t);
    if (c !== "C8") {
      var v = await pedir('<h3>Compárenlo con la causa raíz</h3><p>¿Qué decisión de su ruta los llevó aquí? ¿Qué habría pasado si llegaban a la causa raíz del sistema?</p><div class="acciones"><button class="btn prim" data-a="c8">Ver el final C8</button><button class="btn" data-a="fin">Terminar</button></div>',
        function (p, listo) { p.querySelector('[data-a="c8"]').onclick = function () { listo("c8"); }; p.querySelector('[data-a="fin"]').onclick = function () { listo("fin"); }; });
      if (v === "c8") { rotulo(null); return PIEZAS.V6(t, { final: "C8" }); }
    }
  };

  /* ---------- Apertura, control y grabación ---------- */
  function construir() {
    if (el.raiz) return;
    var d = document.createElement("div"); d.id = "cine"; d.className = "cine"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Video del caso");
    d.innerHTML = '<div class="cine-marco"><div class="cine-lienzo"><svg class="cine-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid meet"><g class="cam"></g></svg>' +
      '<div class="cine-capa"></div><img class="cine-logo" src="img/daimay_blanco.png" alt=""><div class="cine-rotulo"></div><div class="cine-sub" aria-live="polite"></div><div class="cine-cartela" aria-hidden="true"><span class="cc-id"></span><b class="cc-tit"></b><span class="cc-mom"></span></div><div class="cine-panel"></div></div>' +
      '<div class="cine-barra"><span class="cine-izq"><img src="img/daimay_blanco.png" alt="DAIMAY" class="barra-logo"><span class="cine-titulo"></span></span><div class="cine-ctrl">' +
      '<button class="btn chico" data-c="pausa" title="Pausa (barra espaciadora)">Pausa</button><button class="btn chico" data-c="saltar" title="Saltar a la siguiente línea">Saltar línea</button><button class="btn chico" data-c="reiniciar" title="Ver desde el principio">Reiniciar</button>' +
      '<button class="btn chico" data-c="subs" aria-pressed="true" title="Mostrar u ocultar subtítulos">Subtítulos</button><button class="btn chico solo-fac" data-c="grabar">Grabar respaldo</button><button class="btn chico" data-c="cerrar" title="Cerrar (Esc)">Cerrar</button></div></div></div>';
    document.body.appendChild(d);
    el = { raiz: d, svg: $(".cine-svg", d), sub: $(".cine-sub", d), rot: $(".cine-rotulo", d), panel: $(".cine-panel", d), capa: $(".cine-capa", d), titulo: $(".cine-titulo", d) };
    d.querySelectorAll("[data-c]").forEach(function (b) { b.onclick = function () { control(b.dataset.c, b); }; });
    document.addEventListener("keydown", function (e) {
      if (!d.classList.contains("abierto")) return;
      if (e.key === "Escape") cerrar();
      if (e.key === " " && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); control("pausa", d.querySelector('[data-c="pausa"]')); }
    });
  }
  var ultimo = null;
  function control(c, b) {
    if (c === "pausa") {
      R.pausado = !R.pausado; b.textContent = R.pausado ? "Seguir" : "Pausa"; b.classList.toggle("en-pausa", R.pausado); el.raiz.classList.toggle("pausado", R.pausado);
      if (R.pausado) { R.interrumpida = true; V.detener(); }
    } else if (c === "saltar") V.detener();
    else if (c === "reiniciar" && ultimo) reproducir(ultimo.id, ultimo.o);
    else if (c === "subs") { R.subs = !R.subs; b.setAttribute("aria-pressed", R.subs); el.sub.classList.toggle("ver", R.subs && !!el.sub.textContent); }
    else if (c === "grabar") grabar();
    else if (c === "cerrar") cerrar();
  }
  function limpiar() {
    R.token++; R.pausado = false; V.detener();
    var bp = el.raiz.querySelector('[data-c="pausa"]'); if (bp) { bp.textContent = "Pausa"; bp.classList.remove("en-pausa"); } el.raiz.classList.remove("pausado");
    sub(null); rotulo(null); el.panel.classList.remove("ver"); el.panel.innerHTML = ""; el.capa.innerHTML = "";
  }
  async function reproducir(id, o) {
    construir(); limpiar();
    ultimo = { id: id, o: o };
    var info = G.videos.filter(function (v) { return v.id === id; })[0];
    el.titulo.textContent = id + " · " + (info ? info.titulo : "");
    var ct = el.raiz.querySelector(".cine-cartela");
    if (ct) {
      ct.querySelector(".cc-id").textContent = id; ct.querySelector(".cc-tit").textContent = info ? info.titulo : "";
      ct.querySelector(".cc-mom").textContent = info ? info.momento : "";
      ct.classList.remove("ver"); void ct.offsetWidth; ct.classList.add("ver");
    }
    el.raiz.classList.add("abierto"); document.body.classList.add("con-cine");
    var t = R.token;
    try {
      await PIEZAS[id](t, o);
      if (PIEZAS[id + "_post"] && vivo(t)) await PIEZAS[id + "_post"](t, o);
      if (vivo(t) && R.grabando) detenerGrabacion();
    } catch (e) { if (e !== STOP) console.error(e); }
  }
  function cerrar() {
    if (!el.raiz) return;
    limpiar(); el.raiz.classList.remove("abierto"); document.body.classList.remove("con-cine");
    if (R.grabando) detenerGrabacion();
    if (app && app.alCerrarCine) app.alCerrarCine();
  }

  var rec = null, trozos = [];
  async function grabar() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { alert("Este navegador no permite grabar la pestaña. Usa Chrome o Edge."); return; }
    try {
      var stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true, preferCurrentTab: true });
      trozos = []; rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
      rec.ondataavailable = function (e) { if (e.data.size) trozos.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (x) { x.stop(); });
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(trozos, { type: "video/webm" }));
        a.download = (ultimo ? ultimo.id : "video") + "_respaldo.webm"; a.click();
      };
      rec.start(); R.grabando = true;
      reproducir(ultimo.id, ultimo.o);
    } catch (e) { R.grabando = false; }
  }
  function detenerGrabacion() { R.grabando = false; try { if (rec && rec.state !== "inactive") rec.stop(); } catch (e) {} }

  window.DM_CINE = { reproducir: reproducir, cerrar: cerrar, conectar: function (a) { app = a; }, finales: Object.keys(FINALES) };
})();
