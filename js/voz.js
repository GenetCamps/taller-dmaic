/* Voz: usa los MP3 de ElevenLabs (audio/<id>.mp3) si existen; si no, la voz del sistema
   con tono distinto por personaje; si tampoco hay, solo subtítulos con tiempo calculado. */
(function () {
  var C = window.DM_CASO;
  var disponibles = {};
  ((window.DM_AUDIO && window.DM_AUDIO.ids) || []).forEach(function (i) { disponibles[i] = true; });
  var ajustes = { mudo: false, volumen: 1, voces: true };
  var actual = null, cancelado = 0, vocesSis = [];

  function cargarVoces() { try { vocesSis = (window.speechSynthesis && speechSynthesis.getVoices()) || []; } catch (e) { vocesSis = []; } asignadas = null; if (window.DM_ALCAMBIAR_VOCES) window.DM_ALCAMBIAR_VOCES(); }
  cargarVoces();
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = cargarVoces;

  /* Elige la mejor voz del sistema: prefiere las neuronales "Natural" (Edge) en español de México,
     y reparte una voz distinta a cada personaje del mismo género. */
  var FEM = /(dalia|renata|larissa|marina|nuria|candela|beatriz|carlota|paloma|sabina|helena|laura|elvira|paulina|monica|lucia|camila|elena|ximena|abril|irene|triana|vera|estrella|teresa|google español)/i;
  var MAS = /(jorge|cecilio|gerardo|liberto|luciano|pelayo|yago|raul|pablo|alvaro|alonso|tomas|diego|juan|carlos|arnau|dario|elias|saul|teo|emilio)/i;
  var asignadas = null;
  function calidad(v) {
    var s = 0, n = v.name;
    if (/natural/i.test(n)) s += 6; else if (/online|neural|premium|enhanced/i.test(n)) s += 3;
    if (/es[-_]MX/i.test(v.lang)) s += 4; else if (/es[-_](US|419)/i.test(v.lang)) s += 2.5; else if (/es[-_](CO|AR|CL|PE|VE)/i.test(v.lang)) s += 1.5;
    if (/google/i.test(n)) s += 1;
    if (/desktop/i.test(n)) s -= 1;
    return s;
  }
  function repartir() {
    var es = vocesSis.filter(function (v) { return /^es/i.test(v.lang); }).sort(function (a, b) { return calidad(b) - calidad(a); });
    if (!es.length) return null;
    var fem = es.filter(function (v) { return FEM.test(v.name); }), mas = es.filter(function (v) { return MAS.test(v.name); });
    // Solo las de mejor calidad, para no mezclar voces naturales con robóticas.
    function mejores(l) { if (!l.length) return es; var top = calidad(l[0]); var m = l.filter(function (v) { return calidad(v) >= top - 2; }); return m.length ? m : l; }
    fem = mejores(fem); mas = mejores(mas);
    var r = {}, fi = 0, mi = 0;
    // Orden pensado para que los personajes que conviven en escena tengan voces distintas.
    ["villarreal", "salazar", "marcos", "rosa", "lupita", "paty", "ana", "donchuy", "beto", "coach"].forEach(function (pid) {
      var g = (C.personajes[pid] || {}).genero;
      r[pid] = g === "f" ? fem[fi++ % fem.length] : mas[mi++ % mas.length];
    });
    return r;
  }
  function vozSistema(pid) {
    if (!asignadas || !Object.keys(asignadas).length) asignadas = repartir() || {};
    return asignadas[pid] || null;
  }
  function describirVoces() {
    if (!asignadas) asignadas = repartir() || {};
    var v = asignadas.rosa || asignadas.villarreal;
    if (!v) return "Sin voz del sistema: solo subtítulos";
    return /natural/i.test(v.name) ? "Voces naturales del sistema (" + v.lang + ")" : "Voz del sistema básica · para mejores voces abre el sitio en Microsoft Edge";
  }

  function estimar(texto) { return Math.max(1400, texto.split(/\s+/).length * 380 + 500); }

  /* decir(id, texto, pid, {onInicio, onFin}) → Promise */
  function decir(id, texto, pid, cb) {
    cb = cb || {};
    var mio = ++cancelado;
    detener(true);
    cancelado = mio;
    return new Promise(function (ok) {
      var terminado = false;
      function fin() { if (terminado) return; terminado = true; actual = null; if (cb.onFin) cb.onFin(); ok(); }
      if (cb.onInicio) cb.onInicio();
      if (ajustes.mudo || !ajustes.voces) { actual = { tipo: "t", h: setTimeout(fin, estimar(texto)), fin: fin }; return; }
      if (id && disponibles[id]) {
        var a = new Audio("audio/" + id + ".mp3");
        a.volume = ajustes.volumen;
        a.onended = fin; a.onerror = function () { porSistema(); };
        actual = { tipo: "a", a: a, fin: fin };
        a.play().catch(function () { porSistema(); });
        return;
      }
      porSistema();
      function porSistema() {
        if (!window.speechSynthesis) { actual = { tipo: "t", h: setTimeout(fin, estimar(texto)), fin: fin }; return; }
        try {
          var u = new SpeechSynthesisUtterance(texto.replace(/“|”/g, ""));
          var v = vozSistema(pid); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "es-MX";
          var vz = (C.personajes[pid] || {}).voz || {};
          var nat = v && /natural/i.test(v.name);
          // Las voces naturales ya suenan distintas; se les mueve poco el tono para que no se oigan raras.
          u.pitch = 1 + ((vz.pitch || 1) - 1) * (nat ? 0.35 : 1); u.rate = 1 + ((vz.rate || 1) - 1) * (nat ? 0.6 : 1); u.volume = ajustes.volumen;
          var guard = setTimeout(fin, estimar(texto) * 2.2 + 2000);
          u.onend = function () { clearTimeout(guard); fin(); };
          u.onerror = function () { clearTimeout(guard); setTimeout(fin, 300); };
          actual = { tipo: "s", fin: fin, guard: guard };
          speechSynthesis.cancel(); speechSynthesis.speak(u);
        } catch (e) { actual = { tipo: "t", h: setTimeout(fin, estimar(texto)), fin: fin }; }
      }
    });
  }

  function detener(silencioso) {
    cancelado++;
    if (!actual) return;
    var x = actual; actual = null;
    if (x.tipo === "a") { try { x.a.pause(); } catch (e) {} }
    if (x.tipo === "s") { try { speechSynthesis.cancel(); } catch (e) {} clearTimeout(x.guard); }
    if (x.tipo === "t") clearTimeout(x.h);
    if (!silencioso && x.fin) x.fin(); else if (x.fin) x.fin();
  }

  /* Ruido de nave industrial generado (sin archivos). */
  var ctx = null, amb = null;
  function ambiente(on) {
    try {
      if (on && !amb) {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
        for (var i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
        var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
        var hum = ctx.createOscillator(); hum.frequency.value = 60; var hg = ctx.createGain(); hg.gain.value = 0.012;
        var g = ctx.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); hum.connect(hg); hg.connect(g); g.connect(ctx.destination);
        src.start(); hum.start(); g.gain.linearRampToValueAtTime(0.16 * ajustes.volumen, ctx.currentTime + 1.2);
        amb = { src: src, hum: hum, g: g };
      } else if (!on && amb) {
        var a = amb; amb = null;
        a.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
        setTimeout(function () { try { a.src.stop(); a.hum.stop(); } catch (e) {} }, 700);
      }
    } catch (e) { amb = null; }
  }

  window.DM_VOZ = { decir: decir, detener: detener, ajustes: ajustes, ambiente: ambiente,
    tieneAudio: function (id) { return !!disponibles[id]; }, totalAudios: function () { return Object.keys(disponibles).length; },
    describir: describirVoces, vozDe: function (pid) { var v = vozSistema(pid); return v ? v.name : null; } };
})();
