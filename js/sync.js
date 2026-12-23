/* Sincronización de equipos en vivo.
   - El equipo guarda su avance en un archivo propio dentro del repositorio privado de datos (API de contenidos de GitHub).
   - El facilitador lee los archivos de todos los equipos cada pocos segundos.
   - La llave NO está en el código: viaja en el enlace de sesión, en la parte después de «#» (no se envía a ningún servidor),
     se guarda solo en esta pestaña (sessionStorage) y se borra de la barra de direcciones.
   - Modo «local»: mismo funcionamiento pero guardando en este navegador (varias pestañas), para probar sin internet.
   Ruta de datos: v1/<org>/<curso>/<sesion>/equipos/<mesa>.json y v1/<org>/<curso>/<sesion>/sesion.json
   - Registro (js/registro.js): el archivo de cada mesa lleva además la clave «registro» (personas, bitácora y sellos) y sesion.json
     lleva «respuestas» (sellar o devolver con nota), que la mesa recoge por el mismo camino que las entregas de evidencia. */
(function () {
  var CLAVE_SES = "dm_sesion_v1";
  var S = null;                     // sesión activa {r, o, c, s, t, m}
  var rol = "equipo";               // "equipo" | "admin"
  var app = null, listeners = [];
  var est = { red: "sin sesión", ultimoEnvio: 0, error: "", pendiente: false };
  var shaPropio = null, ultimoHash = "", timer = null, enviando = false, reintentos = 0;
  var pollTimer = null, cacheAdmin = {}, etagLista = null, etagSesion = null, shaSesion = null, vueltaAdmin = null;

  function notificar() { listeners.forEach(function (f) { try { f(estadoPublico()); } catch (e) {} }); }
  function alCambiarEstado(f) { listeners.push(f); }
  function estadoPublico() { return { activa: !!S, modo: S ? S.m : null, sesion: S ? S.s : null, curso: S ? S.c : null, org: S ? S.o : null, rol: rol, red: est.red, ultimoEnvio: est.ultimoEnvio, error: est.error, pendiente: est.pendiente }; }

  /* ---------- Utilidades ---------- */
  function slug(t) { return String(t || "equipo").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "equipo"; }
  function b64u(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function deB64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return JSON.parse(decodeURIComponent(escape(atob(s)))); }
  function aB64(texto) { var b = new TextEncoder().encode(texto), s = ""; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
  function deB64(b64) { var bin = atob(String(b64).replace(/\s/g, "")), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return new TextDecoder().decode(b); }
  function hash(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return h + ":" + t.length; }
  function dir() { return "v1/" + S.o + "/" + S.c + "/" + S.s; }

  /* ---------- Respaldo GitHub ---------- */
  function ghFetch(ruta, o) {
    o = o || {};
    var h = { "Authorization": "Bearer " + S.t, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (o.etag) h["If-None-Match"] = o.etag;
    if (o.body) h["Content-Type"] = "application/json";
    return fetch("https://api.github.com/repos/" + S.r + "/contents/" + ruta, { method: o.method || "GET", headers: h, body: o.body ? JSON.stringify(o.body) : undefined, cache: "no-store" });
  }
  var GH = {
    leer: function (ruta, etag) {
      return ghFetch(ruta.replace(/\/$/, ""), { etag: etag }).then(function (r) {
        if (r.status === 304) return { cambio: false };
        if (r.status === 404) return { existe: false, cambio: true };
        if (!r.ok) throw errHttp(r);
        var et = r.headers.get("ETag");
        return r.json().then(function (j) {
          if (Array.isArray(j)) return { existe: true, cambio: true, lista: j.map(function (x) { return { nombre: x.name, sha: x.sha }; }), etag: et };
          return { existe: true, cambio: true, obj: JSON.parse(deB64(j.content)), sha: j.sha, etag: et };
        });
      });
    },
    escribir: function (ruta, obj, sha) {
      var cuerpo = { message: "avance " + ruta.split("/").slice(-1)[0], content: aB64(JSON.stringify(obj)) };
      if (sha) cuerpo.sha = sha;
      return ghFetch(ruta, { method: "PUT", body: cuerpo }).then(function (r) {
        if (r.status === 409 || r.status === 422) { var e = new Error("conflicto"); e.conflicto = true; throw e; }
        if (!r.ok) throw errHttp(r);
        return r.json().then(function (j) { return { sha: j.content.sha }; });
      });
    }
  };
  function errHttp(r) {
    var e = new Error("HTTP " + r.status); e.status = r.status;
    e.amable = r.status === 401 ? "La llave del enlace ya no sirve (venció o es incorrecta)." : r.status === 403 ? "GitHub limitó las peticiones. Se reintenta solo." : r.status === 404 ? "No se encontró el repositorio de datos o la llave no tiene acceso." : "Error de GitHub (" + r.status + ").";
    return e;
  }

  /* ---------- Respaldo local (mismo navegador, varias pestañas) ---------- */
  var LOC = {
    leer: function (ruta, etag) {
      return new Promise(function (ok) {
        var pref = "dm_loc:" + ruta;
        if (/\/$/.test(ruta) || !localStorage.getItem(pref)) {
          var base = "dm_loc:" + ruta.replace(/\/$/, "") + "/", lista = [];
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k.indexOf(base) === 0 && k.slice(base.length).indexOf("/") < 0) { var v = JSON.parse(localStorage.getItem(k)); lista.push({ nombre: k.slice(base.length), sha: v.sha }); }
          }
          if (lista.length) { var et = lista.map(function (x) { return x.nombre + x.sha; }).join("|"); return ok(et === etag ? { cambio: false } : { existe: true, cambio: true, lista: lista, etag: et }); }
          return ok({ existe: false, cambio: true });
        }
        var d = JSON.parse(localStorage.getItem(pref));
        ok(d.sha === etag ? { cambio: false } : { existe: true, cambio: true, obj: d.obj, sha: d.sha, etag: d.sha });
      });
    },
    escribir: function (ruta, obj, sha) {
      return new Promise(function (ok) {
        var s = String(Date.now()) + Math.random().toString(36).slice(2, 6);
        localStorage.setItem("dm_loc:" + ruta, JSON.stringify({ obj: obj, sha: s })); ok({ sha: s });
      });
    }
  };
  function B() { return S.m === "local" ? LOC : GH; }

  /* ---------- Sesión: enlace, guardado y cierre ---------- */
  function enlace(cfg, pagina) {
    var p = { r: cfg.r || "GenetCamps/taller-dmaic-datos", o: cfg.o || "daimay", c: cfg.c || "dmaic-yb", s: cfg.s, m: cfg.m || "gh" };
    if (cfg.t) p.t = cfg.t;
    return (pagina ? new URL(pagina, location.href).href.split("#")[0] : location.origin + location.pathname) + "#s=" + b64u(p);
  }
  function configurar(cfg, r) {
    S = { r: cfg.r, o: cfg.o, c: cfg.c, s: cfg.s, t: cfg.t || ((cfg.m || "gh") === "gh" ? suelta() : ""), m: cfg.m || "gh" };
    rol = r || "equipo";
    try { sessionStorage.setItem(CLAVE_SES, JSON.stringify({ S: S, rol: rol })); } catch (e) {}
    est.red = "conectando"; est.error = ""; notificar();
  }
  function iniciarDesdeEnlace() {
    var h = location.hash || "";
    if (h.indexOf("#s=") === 0) {
      try { var p = deB64u(h.slice(3)); configurar(p, "equipo"); } catch (e) { est.error = "El enlace de sesión está dañado."; }
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    } else {
      try { var g = JSON.parse(sessionStorage.getItem(CLAVE_SES)); if (g && g.S) { S = g.S; rol = g.rol; est.red = "conectando"; } } catch (e) {}
    }
    return !!S;
  }
  function desconectar() {
    clearTimeout(timer); clearInterval(pollTimer); pollTimer = null; S = null; rol = "equipo"; shaPropio = null; ultimoHash = "";
    try { sessionStorage.removeItem(CLAVE_SES); sessionStorage.removeItem("dm_llave_v1"); } catch (e) {}
    est = { red: "sin sesión", ultimoEnvio: 0, error: "", pendiente: false }; notificar();
  }

  /* ---------- Lado del equipo ---------- */
  function recortar(s) {
    var c = JSON.parse(JSON.stringify(s)); c.chats = c.chats || {};
    Object.keys(c.chats).forEach(function (p) { c.chats[p] = c.chats[p].slice(-24).map(function (m) { return { de: m.de, t: m.t }; }); });
    return c;
  }
  function armarArchivo() {
    var nombre = app.nombre();
    var arch = { esquema: 1, equipo: nombre, actualizado: Date.now(), etapa: app.etapa(), estado: recortar(app.estado()) };
    if (window.DM_REG) { try { arch.registro = DM_REG.paraSync(); arch.caso = arch.registro.caso; } catch (e) {} }
    return arch;
  }
  /* Las páginas de la academia no mandan nada hasta que la mesa diga quién es (app.listo): si no, todas escribirían en «mesa-1». */
  var esperaMesa = false;
  function cambio() {
    if (!S || rol !== "equipo" || !app) return;
    if (esperaMesa) { if (!app.listo()) return; esperaMesa = false; conectarEquipo(); return; }
    est.pendiente = true; notificar();
    clearTimeout(timer);
    var espera = Math.max(3000, 15000 - (Date.now() - est.ultimoEnvio));
    timer = setTimeout(enviar, espera);
  }
  function enviar() {
    if (!S || rol !== "equipo" || !app || enviando || esperaMesa) return;
    var arch = armarArchivo(), h = hash(JSON.stringify(arch.estado) + arch.etapa + (arch.registro ? JSON.stringify(arch.registro) : ""));
    if (h === ultimoHash && !est.error) { est.pendiente = false; notificar(); return; }
    enviando = true;
    var ruta = dir() + "/equipos/" + slug(arch.equipo) + ".json";
    B().escribir(ruta, arch, shaPropio).catch(function (e) {
      if (e.conflicto) return B().leer(ruta).then(function (r) { shaPropio = r.sha || null; return B().escribir(ruta, arch, shaPropio); });
      throw e;
    }).then(function (r) {
      shaPropio = r.sha; ultimoHash = h; est.ultimoEnvio = Date.now(); est.pendiente = false; est.red = "en vivo"; est.error = ""; reintentos = 0;
    }).catch(function (e) {
      reintentos++; est.red = "sin conexión"; est.error = e.amable || "No se pudo guardar. Se reintenta solo."; est.pendiente = true;
      clearTimeout(timer); timer = setTimeout(enviar, Math.min(60000, 8000 * reintentos));
    }).then(function () { enviando = false; notificar(); });
  }
  function conectarEquipo() {
    // Recupera el avance si este equipo ya había guardado antes (otra laptop, recarga, etc.)
    if (app.listo && !app.listo()) { esperaMesa = true; est.red = "en vivo"; est.error = ""; notificar(); return; }
    var ruta = dir() + "/equipos/" + slug(app.nombre()) + ".json";
    return B().leer(ruta).then(function (r) {
      est.red = "en vivo"; est.error = "";
      if (r.existe && r.obj) {
        shaPropio = r.sha;
        var s = app.estado();
        var vacio = s.expediente.length <= 2 && !s.ej1 && !s.criterio && !s.contencion && !(s.gemba && s.gemba.notas.length);
        if (vacio && r.obj.estado) { app.adoptar(r.obj.estado, r.obj.caso || "yellow"); ultimoHash = hash(JSON.stringify(r.obj.estado) + r.obj.etapa); }
        if (window.DM_REG && r.obj.registro) { try { DM_REG.adoptar(r.obj.registro); } catch (e) {} }
      }
      notificar(); cambio();
      clearInterval(pollTimer); pollTimer = setInterval(revisarEntregas, 12000); revisarEntregas();
    }).catch(function (e) { est.red = "sin conexión"; est.error = e.amable || "No se pudo conectar a la sesión."; notificar(); clearTimeout(timer); timer = setTimeout(conectarEquipo, 10000); });
  }
  /* El facilitador puede entregar evidencias desde su tablero: sesion.json → entregas por equipo */
  function revisarEntregas() {
    if (!S || rol !== "equipo" || !app) return;
    B().leer(dir() + "/sesion.json", etagSesion).then(function (r) {
      if (!r.cambio) return; etagSesion = r.etag || null;
      if (!r.existe || !r.obj) return;
      var e = r.obj.entregas || {}, mias = (e["*"] || []).concat(e[slug(app.nombre())] || []);
      var nuevas = mias.filter(function (x) { return app.estado().expediente.indexOf(x) < 0; });
      if (nuevas.length) app.registrarEv(nuevas);
      if (window.DM_REG && r.obj.respuestas) { try { DM_REG.recibir(r.obj.respuestas[slug(app.nombre())]); } catch (x) {} }
      if (window.DM_REG && DM_REG.recibirFac && r.obj.carpeta) { try { var y = r.obj.carpeta, a = y["*"] || {}, b = y[slug(app.nombre())] || {}; DM_REG.recibirFac({ pistas: (a.pistas || []).concat(b.pistas || []), ejemplos: Object.assign({}, a.ejemplos, b.ejemplos) }); } catch (x) {} }
    }).catch(function () {});
  }

  /* ---------- Lado del facilitador ---------- */
  function iniciarAdmin(cb) {
    if (!S) return false; rol = "admin"; est.red = "conectando"; notificar();
    function vuelta() {
      B().leer(dir() + "/equipos/", etagLista).then(function (r) {
        est.red = "en vivo"; est.error = "";
        if (!r.cambio) { cb(cacheAdmin, null); return; }
        etagLista = r.etag || null;
        var lista = r.existe ? r.lista : [], pend = [];
        lista.forEach(function (x) { var c = cacheAdmin[x.nombre]; if (!c || c.sha !== x.sha) pend.push(x); });
        return Promise.all(pend.map(function (x) {
          return B().leer(dir() + "/equipos/" + x.nombre).then(function (f) { if (f.existe) cacheAdmin[x.nombre] = { sha: x.sha, datos: f.obj }; }).catch(function () {});
        })).then(function () { Object.keys(cacheAdmin).forEach(function (k) { if (!lista.some(function (x) { return x.nombre === k; })) delete cacheAdmin[k]; }); cb(cacheAdmin, null); });
      }).catch(function (e) { est.red = "sin conexión"; est.error = e.amable || "No se pudo leer la sesión."; cb(cacheAdmin, est.error); }).then(notificar);
    }
    clearInterval(pollTimer); pollTimer = setInterval(vuelta, 8000); vueltaAdmin = vuelta; vuelta();
    return true;
  }
  function detenerAdmin() { clearInterval(pollTimer); pollTimer = null; rol = "equipo"; cacheAdmin = {}; etagLista = null; vueltaAdmin = null; }
  function refrescar() { if (rol === "admin" && vueltaAdmin) vueltaAdmin(); else revisarEntregas(); }
  /* Archivos de la sesión (sesion.json, facilitador.json): leer, y leer-cambiar-escribir con un reintento si hubo choque. */
  function leerArchivo(nombre) { return B().leer(dir() + "/" + nombre).then(function (r) { return r.existe && r.obj ? r.obj : null; }); }
  function editarArchivo(nombre, cambiar) {
    var ruta = dir() + "/" + nombre;
    function paso() { return B().leer(ruta).then(function (r) { var o = cambiar(r.existe && r.obj ? r.obj : null) || {}; return B().escribir(ruta, o, r.sha).then(function () { return o; }); }); }
    return paso().catch(function (e) { if (e.conflicto) return paso(); throw e; });
  }
  function entregar(para, evs) {
    // para: "*" (todos) o nombre del archivo del equipo sin .json
    var ruta = dir() + "/sesion.json";
    function aplicar(obj, sha) {
      obj = obj || { esquema: 1, organizacion: S.o, curso: S.c, sesion: S.s, creada: Date.now(), entregas: {} };
      obj.entregas = obj.entregas || {}; var l = obj.entregas[para] || [];
      evs.forEach(function (e) { if (l.indexOf(e) < 0) l.push(e); }); obj.entregas[para] = l;
      return B().escribir(ruta, obj, sha);
    }
    return B().leer(ruta).then(function (r) { return aplicar(r.existe ? r.obj : null, r.sha); }).catch(function (e) {
      if (e.conflicto) return B().leer(ruta).then(function (r) { return aplicar(r.obj, r.sha); }); throw e;
    });
  }

  /* Archivos del caso (datos internos): se leen del repositorio privado solo con la llave de la sesión. */
  function pedirCaso(ruta, t, r) { return fetch("https://api.github.com/repos/" + (r || REPO) + "/contents/" + ruta, { headers: { "Authorization": "Bearer " + t, "Accept": "application/vnd.github.raw+json", "X-GitHub-Api-Version": "2022-11-28" }, cache: "no-store" }); }
  function leerCaso(ruta) {
    var g = S && S.m !== "local" && S.t, t = g ? S.t : suelta();
    if (!t) return Promise.resolve(null);
    return pedirCaso(ruta, t, g ? S.r : "").then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
  }
  /* Un archivo de privado/ ya leído como JSON: con llave, del repositorio privado; en esta computadora, de la carpeta. En internet sin llave no hay nada que pedir. */
  var enLinea = /(^|\.)github\.io$/.test(location.hostname);
  function puedePrivado() { return !enLinea || !!((S && S.m !== "local" && S.t) || suelta()); }
  function leerPrivado(nombre) {
    if (!puedePrivado()) return Promise.resolve(null);
    return leerCaso("privado/" + nombre).then(function (t) { return t || leerCaso("casos/termoformado-p1/" + nombre); /* ahí viven las preguntas del pictograma y del desgaste */ }).then(function (t) { return t || enLinea ? t : fetch("privado/" + nombre, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : null; }); })
      .then(function (t) { return t ? JSON.parse(t) : null; }).catch(function () { return null; });
  }
  /* La llave sin sesión: para que el facilitador vea Green y Black antes del taller. Vive en esta ventana y se borra al cerrarla. */
  var REPO = "GenetCamps/taller-dmaic-datos", CLAVE_LL = "dm_llave_v1";
  function suelta() { try { return sessionStorage.getItem(CLAVE_LL) || ""; } catch (e) { return ""; } }
  function probarLlave(t) {
    return pedirCaso("privado", t).then(function (r) { if (r.ok) { try { sessionStorage.setItem(CLAVE_LL, t); } catch (e) {} return "ok"; } return r.status === 401 ? "llave" : "permiso"; }).catch(function () { return "red"; });
  }

  /* ---------- Arranque ---------- */
  function conectarApp(a) {
    app = a;
    if (S && rol === "equipo") conectarEquipo();
    notificar();
  }

  window.DM_SYNC = { hayLlave: function () { return !!suelta(); }, probarLlave: probarLlave, iniciarDesdeEnlace: iniciarDesdeEnlace, configurar: configurar, desconectar: desconectar, enlace: enlace, conectarApp: conectarApp,
    cambio: cambio, enviarYa: enviar, iniciarAdmin: iniciarAdmin, detenerAdmin: detenerAdmin, entregar: entregar, estado: estadoPublico,
    alCambiarEstado: alCambiarEstado, leerCaso: leerCaso, leerPrivado: leerPrivado, puedePrivado: puedePrivado, slug: slug, sesion: function () { return S; },
    revisar: revisarEntregas, refrescar: refrescar, leerArchivo: leerArchivo, editarArchivo: editarArchivo, _probar: { GH: GH, LOC: LOC, aB64: aB64, deB64: deB64, deB64u: deB64u, b64u: b64u } };
})();
