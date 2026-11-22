/* Voz: usa los MP3 de ElevenLabs (audio/<id>.mp3) si existen; si no, la voz del sistema
   con tono distinto por personaje; si tampoco hay, solo subtítulos con tiempo calculado. */
(function () {
  var C = window.DM_CASO;
  var disponibles = {};
  ((window.DM_AUDIO && window.DM_AUDIO.ids) || []).forEach(function (i) { disponibles[i] = true; });
  var ajustes = { mudo: false, volumen: 1, voces: true };
  var actual = null, cancelado = 0, vocesSis = [];

  function cargarVoces() { try { vocesSis = (window.speechSynthesis && speechSynthesis.getVoices()) || []; } catch (e) { vocesSis = []; } }
  cargarVoces();
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = cargarVoces;

  function vozSistema(pid) {
    var es = vocesSis.filter(function (v) { return /^es/i.test(v.lang); });
    if (!es.length) return null;
    var mx = es.filter(function (v) { return /MX|419|US/i.test(v.lang); });
    var lista = mx.length ? mx : es;
    var g = (C.personajes[pid] || {}).genero;
    var fem = /(sabina|paulina|helena|laura|elvira|dalia|monica|lucia|paloma|camila|female|mujer|google español de estados)/i;
    var mas = /(raul|jorge|pablo|alvaro|diego|juan|carlos|gerardo|male|hombre)/i;
    var pref = lista.filter(function (v) { return g === "f" ? fem.test(v.name) : mas.test(v.name); });
    var pool = pref.length ? pref : lista;
    // Distribuye personajes entre las voces disponibles para que no suenen todos igual.
    var idx = Object.keys(C.personajes).indexOf(pid);
    return pool[Math.max(0, idx) % pool.length];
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
          u.pitch = vz.pitch || 1; u.rate = vz.rate || 1; u.volume = ajustes.volumen;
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
    tieneAudio: function (id) { return !!disponibles[id]; }, totalAudios: function () { return Object.keys(disponibles).length; } };
})();
