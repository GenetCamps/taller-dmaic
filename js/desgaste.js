/* Simulador de desgaste del herramental · caso «La visera que suena» (termoformado, cliente Aurora).
   Modelo sencillo tipo Archard: V = K · F · s / H. La dureza H baja con la temperatura del plato (acero D2).
   Al perder altura la nervadura se enfría; cuando cae bajo el mínimo del proceso hay sub-fusión y suben los defectos.
   Responde: ¿cuándo toca mantenimiento?
   Los parámetros viven en desgaste.json (repositorio privado o carpeta «privado/»). Lo que el canon no define
   (K, F, s, área, ciclos, límite, relación desgaste-temperatura, curva de defecto) se marca «supuesto del curso». */
(function () {
  var SY = window.DM_SYNC, app = null, el = null, CFG = null, msg = "";
  var D = {}, V = {}, tab = "sim", dia = 0, anim = null, mant = false;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s) { return el.querySelector(s); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function f3(v) { return (Math.round(v * 1000) / 1000).toFixed(3); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }

  function leer(nombre) {
    return SY.leerCaso("casos/termoformado-p1/" + nombre).then(function (t) {
      if (t) return t;
      return fetch("privado/" + nombre, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
    });
  }
  function cargar() {
    if (CFG) return Promise.resolve(true);
    return leer("desgaste.json").then(function (t) {
      if (!t) { msg = "Los datos del caso no están disponibles. Abre el enlace de la sesión que te mandó el facilitador (los datos reales viven en un repositorio privado)."; return false; }
      try { CFG = JSON.parse(t); } catch (e) { msg = "El archivo del simulador está dañado."; return false; }
      return true;
    });
  }
  function guardar() { if (app) { app.estado().des = D; app.guardar(); } }

  /* ---------- Modelo ---------- */
  function dureza(T) { var c = CFG.dureza, t = Math.max(0, Math.min(1, (T - c.t_baja_C) / (c.t_alta_C - c.t_baja_C))); return c.hv_baja + (c.hv_alta - c.hv_baja) * t; }   // HV
  function porCiclo() { var H = dureza(V.T) * 9.807, K = V.K * CFG.param.K.factor; return K * V.F * V.s / H / CFG.area_mm2; }                         // mm de altura por ciclo
  function desgasteDia() { return porCiclo() * V.ciclos; }                                                                                          // mm por día
  function tNerv(w) { return V.T + CFG.nervadura_sobre_consigna_C - CFG.grados_por_mm * w; }
  function defecto(t) { var def = Math.max(0, CFG.minimo_C - t); return CFG.defecto_base_pct + (CFG.defecto_max_pct - CFG.defecto_base_pct) / (1 + Math.exp(-(def - CFG.defecto_mid_C) / CFG.defecto_escala_C)); }
  function resultado() {
    var dd = desgasteDia(), diaLimite = dd > 0 ? V.limite / dd : Infinity;
    var wMin = (V.T + CFG.nervadura_sobre_consigna_C - CFG.minimo_C) / CFG.grados_por_mm, diaMin = wMin <= 0 ? 0 : (dd > 0 ? wMin / dd : Infinity);
    var crit = Math.min(diaLimite, diaMin), rec = isFinite(crit) ? Math.floor(crit * CFG.margen_seguridad) : null;
    return { dd: dd, diaLimite: diaLimite, diaMin: diaMin, crit: crit, rec: rec, causa: diaMin <= diaLimite ? "temperatura" : "límite", hv: dureza(V.T), ventana: isFinite(crit) && V.tpm > crit ? V.tpm - crit : 0 };
  }
  function wearAt(d, r) { var ciclo = mant && r.rec ? Math.max(1, r.rec) : null; var x = ciclo ? d % ciclo : d; return r.dd * x; }

  /* ---------- Gráfica ---------- */
  function svgSim(r) {
    var W = 720, H = 440, ml = 58, mr = 52, mt = 22, h1 = 150, gap = 70, h2 = 150, N = CFG.dias_max;
    var X = function (d) { return ml + (W - ml - mr) * d / N; };
    var maxW = Math.max(V.limite * 2.2, 0.05);
    var Y1 = function (w) { return mt + h1 * (1 - Math.min(w, maxW * 1.04) / maxW); };
    var t0 = V.T + CFG.nervadura_sobre_consigna_C, tLo = Math.min(CFG.minimo_C - 70, tNerv(wearAt(N, r)) - 5), tHi = Math.max(t0 + 8, CFG.minimo_C + 25);
    var Y2 = function (t) { return mt + h1 + gap + h2 * (1 - (t - tLo) / (tHi - tLo)); }, Y3 = function (p) { return mt + h1 + gap + h2 * (1 - p / 60); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="des-svg" role="img" aria-label="Desgaste, temperatura y defecto contra días de operación">';
    s += '<text x="' + ml + '" y="14" class="des-tit">Altura perdida de la nervadura (mm)</text><text x="' + ml + '" y="' + (mt + h1 + gap - 8) + '" class="des-tit">Temperatura de la nervadura (°C) y defectos (%)</text>';
    [0, .5, 1].forEach(function (q) { var w = maxW * q; s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y1(w) + '" y2="' + Y1(w) + '" stroke="#E4E8EC"/><text x="' + (ml - 6) + '" y="' + (Y1(w) + 4) + '" text-anchor="end" font-size="11" fill="#6B727C">' + f2(w) + "</text>"; });
    for (var i = 0; i <= 6; i++) { var d = N * i / 6; s += '<line x1="' + X(d) + '" x2="' + X(d) + '" y1="' + mt + '" y2="' + (mt + h1) + '" stroke="#F0F2F4"/><text x="' + X(d) + '" y="' + (mt + h1 + gap + h2 + 18) + '" text-anchor="middle" font-size="11" fill="#6B727C">' + Math.round(d) + " d</text>"; }
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y1(V.limite) + '" y2="' + Y1(V.limite) + '" stroke="#D42A2F" stroke-width="2" stroke-dasharray="7 5"/><text x="' + (W - mr - 4) + '" y="' + (Y1(V.limite) - 6) + '" text-anchor="end" class="des-etq" fill="#D42A2F">límite ' + f2(V.limite) + " mm</text>";
    var pts = [], pd = [], pp = [];
    for (var q = 0; q <= N; q += 2) { var w = wearAt(q, r); pts.push(X(q) + "," + Y1(w)); var t = tNerv(w); pd.push(X(q) + "," + Y2(t)); pp.push(X(q) + "," + Y3(defecto(t))); }
    s += '<polyline class="des-lin" fill="none" stroke="#1F2630" stroke-width="3.5" points="' + pts.join(" ") + '"/>';
    if (r.rec && r.rec < N) s += '<line x1="' + X(r.rec) + '" x2="' + X(r.rec) + '" y1="' + mt + '" y2="' + (mt + h1 + gap + h2) + '" stroke="#2E9461" stroke-width="3"/><text x="' + (X(r.rec) + 6) + '" y="' + (mt + 12) + '" class="des-etq" fill="#2E9461">mantenimiento sugerido: día ' + r.rec + "</text>";
    if (isFinite(r.crit) && r.crit < N) s += '<line x1="' + X(r.crit) + '" x2="' + X(r.crit) + '" y1="' + mt + '" y2="' + (mt + h1 + gap + h2) + '" stroke="#D42A2F" stroke-width="2"/><text x="' + (X(r.crit) + 6) + '" y="' + (mt + 28) + '" class="des-etq" fill="#D42A2F">punto crítico: día ' + Math.floor(r.crit) + "</text>";
    if (V.tpm < N) s += '<line x1="' + X(V.tpm) + '" x2="' + X(V.tpm) + '" y1="' + (mt + h1 + gap) + '" y2="' + (mt + h1 + gap + h2) + '" stroke="#174F80" stroke-width="2" stroke-dasharray="3 4"/><text x="' + (X(V.tpm) - 5) + '" y="' + (mt + h1 + gap + 14) + '" text-anchor="end" class="des-etq" fill="#174F80">TPM actual: día ' + V.tpm + "</text>";
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y2(CFG.minimo_C) + '" y2="' + Y2(CFG.minimo_C) + '" stroke="#D42A2F" stroke-width="2" stroke-dasharray="7 5"/><text x="' + (W - mr - 4) + '" text-anchor="end" y="' + (Y2(CFG.minimo_C) - 5) + '" class="des-etq" fill="#D42A2F">mínimo del proceso ' + CFG.minimo_C + " °C</text>";
    [tLo, CFG.minimo_C, t0].forEach(function (t) { s += '<text x="' + (ml - 6) + '" y="' + (Y2(t) + 4) + '" text-anchor="end" font-size="11" fill="#6B727C">' + Math.round(t) + "</text>"; });
    s += '<polyline class="des-lin" fill="none" stroke="#174F80" stroke-width="3.5" points="' + pd.join(" ") + '"/><polyline class="des-lin" fill="none" stroke="#D42A2F" stroke-width="2.5" stroke-dasharray="2 4" points="' + pp.join(" ") + '"/>';
    s += '<g class="des-cursor"><line x1="' + X(dia) + '" x2="' + X(dia) + '" y1="' + mt + '" y2="' + (mt + h1 + gap + h2) + '" stroke="#F3C318" stroke-width="3"/><circle cx="' + X(dia) + '" cy="' + Y1(wearAt(dia, r)) + '" r="7" fill="#F3C318" stroke="#1F2630" stroke-width="2"/><circle cx="' + X(dia) + '" cy="' + Y2(tNerv(wearAt(dia, r))) + '" r="7" fill="#F3C318" stroke="#1F2630" stroke-width="2"/></g>';
    s += '<text x="' + (W - mr + 4) + '" y="' + Y3(0) + '" font-size="10" fill="#D42A2F">0%</text><text x="' + (W - mr + 4) + '" y="' + Y3(50) + '" font-size="10" fill="#D42A2F">50%</text>';
    return s + "</svg>";
  }
  function lecturas(r) {
    var w = wearAt(dia, r), t = tNerv(w), p = defecto(t), mal = t < CFG.minimo_C;
    return '<div class="des-lec"><div><span>Día</span><b>' + dia + '</b></div><div><span>Altura perdida</span><b>' + f2(w) + ' mm</b></div><div class="' + (mal ? "mal" : "ok") + '"><span>Nervadura</span><b>' + f1(t) + ' °C</b></div><div class="' + (p > 10 ? "mal" : "ok") + '"><span>Defectos</span><b>' + f1(p) + "%</b></div></div>";
  }
  function veredicto(r) {
    var h = '<div class="des-veredicto' + (r.rec !== null && V.tpm > r.crit ? " alerta" : "") + '">';
    if (r.rec === null) return h + "<b>Con estos valores casi no hay desgaste en el año.</b></div>";
    h += '<div class="des-big"><span>Toca mantenimiento antes del día</span><b>' + r.rec + '</b><small>con un margen de seguridad del ' + Math.round((1 - CFG.margen_seguridad) * 100) + "% sobre el punto crítico (día " + Math.floor(r.crit) + ", por " + (r.causa === "temperatura" ? "pérdida de temperatura bajo el mínimo" : "límite de desgaste") + ")</small></div>";
    h += "<ul><li>Desgaste: <b>" + f3(r.dd) + " mm/día</b> · dureza del plato a " + V.T + " °C: <b>" + Math.round(r.hv) + " HV</b></li>";
    h += r.ventana > 0 ? '<li class="mal">El TPM actual (día ' + V.tpm + ") llega <b>" + Math.ceil(r.ventana) + " días tarde</b>: se produce con defecto en ese tramo.</li>" : '<li class="ok">El TPM actual (día ' + V.tpm + ") llega a tiempo, pero revisa que realmente mida desgaste.</li>";
    return h + "</ul></div>";
  }

  /* ---------- Interfaz ---------- */
  function controles() {
    return Object.keys(CFG.param).map(function (k) {
      var p = CFG.param[k];
      return '<label class="des-ctl"><span>' + esc(p.nom) + (p.supuesto ? ' <em class="des-sup" title="Valor supuesto del curso">supuesto</em>' : ' <em class="des-real">real</em>') + '</span><input type="range" data-k="' + k + '" min="' + p.min + '" max="' + p.max + '" step="' + p.paso + '" value="' + V[k] + '"><output>' + V[k] + " " + p.u + '</output><small>' + esc(p.ayuda) + "</small></label>";
    }).join("");
  }
  function pintarSim() {
    var r = resultado(); $(".des-grafica").innerHTML = svgSim(r); $(".des-lecturas").innerHTML = lecturas(r); $(".des-ver").innerHTML = veredicto(r);
    var sl = $("#des-dia"); if (sl) sl.value = dia;
    var pr = $("#des-prop"); if (pr && D.propuesta) { var ok = D.propuesta <= r.crit && r.rec && D.propuesta >= 0.4 * r.rec; D.ok = !!ok; $("#des-fb").innerHTML = ok ? '<span class="ok">✓ Tu intervalo (día ' + D.propuesta + ") llega antes del punto crítico sin exagerar.</span>" : '<span class="mal">✗ ' + (D.propuesta > r.crit ? "Llega después del punto crítico: habría defectos." : "Es demasiado frecuente: se para la máquina sin necesidad.") + "</span>"; }
  }
  function vSim() {
    var r = resultado();
    return '<div class="des-ctx">' + CFG.ctx_html + '<p class="ayuda des-sup-nota">' + esc("Supuesto del curso: K, F, s, el área, los ciclos, el límite, la relación desgaste-temperatura y la curva de defecto. Reales: la fórmula de Archard, la dureza del acero D2 (746 y 570 HV) y el mínimo de proceso.") + '</p></div><div class="des-malla"><div class="des-panel">' + controles() +
      '</div><div class="des-der"><div class="des-ver"></div><div class="des-grafica"></div><div class="des-lecturas"></div><div class="des-reproductor"><button class="btn prim" id="des-play">▶ Reproducir los días</button><input type="range" id="des-dia" min="0" max="' + CFG.dias_max + '" value="' + dia + '" aria-label="Día de operación"><label class="chk"><input type="checkbox" id="des-mant"' + (mant ? " checked" : "") + "> Aplicar el mantenimiento sugerido</label></div>" +
      '<div class="des-prop"><label>Tu respuesta: ¿cada cuántos días harías mantenimiento? <input type="number" id="des-prop" min="1" max="360" value="' + (D.propuesta || "") + '"></label><span id="des-fb"></span></div></div></div>';
  }
  function vPre() {
    var h = "<h3>Preguntas de comprensión</h3>", ok = 0, tot = 0;
    CFG.preguntas.forEach(function (q) {
      var r = (D.resp || {})[q.id]; tot++; if (r === q.c) ok++;
      h += '<div class="doe-q"><p><b>' + esc(q.t) + "</b></p>" + q.o.map(function (o, i) { return '<label class="opcion corta ' + (r !== undefined ? (i === q.c ? "bien" : (i === r ? "mal" : "")) : "") + '"><input type="radio" name="' + q.id + '" value="' + i + '"' + (r === i ? " checked" : "") + (r !== undefined ? " disabled" : "") + "> " + esc(o) + "</label>"; }).join("") + (r !== undefined ? '<p class="doe-exp ' + (r === q.c ? "ok" : "mal") + '">' + (r === q.c ? "✓ " : "✗ ") + esc(q.e) + "</p>" : "") + "</div>";
    });
    return h + '<p class="doe-resumen">' + ok + " de " + tot + " correctas</p>";
  }
  function render() {
    $(".des-tabs").innerHTML = [["sim", "Simulador"], ["q", "Preguntas"]].map(function (t) { return '<button data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + "</button>"; }).join("");
    el.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { parar(); tab = b.dataset.tab; render(); }; });
    var c = $(".des-cuerpo");
    if (tab === "sim") { c.innerHTML = vSim(); pintarSim(); enlazarSim(); } else { c.innerHTML = vPre(); enlazarQ(); }
  }
  function parar() { if (anim) { cancelAnimationFrame(anim); anim = null; var b = el.querySelector("#des-play"); if (b) b.textContent = "▶ Reproducir los días"; } }
  function registrar() { if (!D.hecho) { D.hecho = true; } var r = resultado(); D.vals = V; D.rec = r.rec; D.crit = isFinite(r.crit) ? Math.floor(r.crit) : null; guardar(); }
  function enlazarSim() {
    var c = $(".des-cuerpo");
    c.querySelectorAll("input[data-k]").forEach(function (i) { i.oninput = function () { V[i.dataset.k] = +i.value; i.parentNode.querySelector("output").textContent = i.value + " " + CFG.param[i.dataset.k].u; pintarSim(); registrar(); }; });
    c.querySelector("#des-dia").oninput = function (e) { parar(); dia = +e.target.value; var r = resultado(); $(".des-grafica").innerHTML = svgSim(r); $(".des-lecturas").innerHTML = lecturas(r); registrar(); };
    c.querySelector("#des-mant").onchange = function (e) { mant = e.target.checked; pintarSim(); };
    c.querySelector("#des-prop").oninput = function (e) { D.propuesta = +e.target.value || null; pintarSim(); registrar(); };
    c.querySelector("#des-play").onclick = function () {
      if (anim) { parar(); return; }
      this.textContent = "❚❚ Pausa"; var t0 = null, d0 = dia >= CFG.dias_max ? 0 : dia;
      (function paso(t) { if (t0 === null) t0 = t; dia = Math.min(CFG.dias_max, Math.round(d0 + (t - t0) / 18)); var r = resultado(); $(".des-grafica").innerHTML = svgSim(r); $(".des-lecturas").innerHTML = lecturas(r); $("#des-dia").value = dia; if (dia < CFG.dias_max) anim = requestAnimationFrame(paso); else { anim = null; $("#des-play").textContent = "▶ Reproducir los días"; } })(performance.now());
      registrar();
    };
  }
  function enlazarQ() {
    $(".des-cuerpo").querySelectorAll(".doe-q input").forEach(function (i) { i.onchange = function () { D.resp = D.resp || {}; D.aciertos = D.aciertos || {}; D.resp[i.name] = +i.value; var q = CFG.preguntas.filter(function (z) { return z.id === i.name; })[0]; D.aciertos[i.name] = !!q && +i.value === q.c; guardar(); render(); }; });
  }
  function construir() {
    if (el) return;
    el = document.createElement("div"); el.id = "desgaste"; el.className = "des-root"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Simulador de desgaste");
    el.innerHTML = '<header class="his-barra"><img src="img/daimay_blanco.png" alt="DAIMAY" class="barra-logo"><b>Simulador de desgaste</b><span class="his-tag">Modelo de Archard</span><div class="v-acc"><button class="btn chico" data-x="1">Cerrar</button></div></header><nav class="des-tabs" aria-label="Pasos"></nav><div class="des-cuerpo"></div>';
    document.body.appendChild(el);
    el.querySelector("[data-x]").onclick = cerrar;
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("abierto")) cerrar(); });
  }
  function abrir() {
    construir(); el.classList.add("abierto"); document.body.classList.add("con-his");
    $(".des-cuerpo").innerHTML = '<p class="v-vacio">Cargando el caso…</p>';
    cargar().then(function (ok) {
      if (!ok) { $(".des-cuerpo").innerHTML = '<div class="doe-aviso"><h3>No se pudo abrir el simulador</h3><p>' + esc(msg) + "</p></div>"; return; }
      D = (app && app.estado().des) || {}; V = {}; Object.keys(CFG.param).forEach(function (k) { V[k] = (D.vals && D.vals[k] !== undefined) ? D.vals[k] : CFG.param[k].val; });
      dia = 0; tab = "sim"; render();
    });
  }
  function cerrar() { parar(); if (el) { el.classList.remove("abierto"); document.body.classList.remove("con-his"); } }

  window.DM_DES = { abrir: abrir, cerrar: cerrar, conectar: function (a) { app = a; }, _t: { resultado: function () { return resultado(); }, setV: function (k, v) { V[k] = v; } } };
})();
