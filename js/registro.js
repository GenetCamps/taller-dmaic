/* Registro de la mesa: personas, bitácora con hora y los siete sellos.
   Script clásico que expone window.DM_REG. Sirve en páginas clásicas y en páginas con módulos, y para los tres casos
   (yellow, green, black). Regla del producto: el registro digital manda; si no está en el registro, no cuenta.

   - Guarda en este navegador (localStorage) al momento, así que funciona sin conexión.
   - Viaja en la sincronización que ya existe (js/sync.js): el archivo de la mesa lleva la clave «registro».
   - La respuesta del facilitador (sellar o devolver con nota) llega por sesion.json, el mismo canal de las entregas de evidencia.
   - Las revisiones automáticas de cada sello las declara cada caso con DM_REG.declarar(caso, {...}). Yellow viene declarado aquí
     y sale de las reglas de js/evaluacion.js.
   La documentación completa está en js/LEEME_registro.md. */
(function () {
  "use strict";
  var CLAVE = "dm_registro_v1", MAX_BIT = 400, MAX_TXT = 280, MAX_DATOS = 900, MAX_AVANCE = 20000;
  var ORDEN = ["llamada", "junta", "gemba", "dm", "analyze", "ic", "cierre"];
  var NOMBRE = { llamada: "La llamada", junta: "La junta", gemba: "Gemba", dm: "Definir y medir", analyze: "Analizar", ic: "Mejorar y controlar", cierre: "Cierre" };
  var CORTO = { llamada: "Llamada", junta: "Junta", gemba: "Gemba", dm: "Medir", analyze: "Causa", ic: "Mejora", cierre: "Cierre" };
  var DE = { llamada: "la llamada", junta: "la junta", gemba: "Gemba", dm: "definir y medir", analyze: "analizar", ic: "mejorar y controlar", cierre: "cierre" }; /* «sello de …» */
  var ALIAS = { apertura: "llamada" }; /* el sitio actual llama «apertura» a la primera etapa */
  var ESTADOS = { pendiente: "Pendiente", curso: "En curso", pidio: "Pidió sello", sellado: "Sellado", devuelto: "Devuelto con nota" };
  var TIPOS = { decision: "Decisión", hallazgo: "Hallazgo", medicion: "Medición", entrevista: "Entrevista", evidencia: "Evidencia", sello: "Sello", etapa: "Etapa", nota: "Nota" };
  /* Texto base de cada sello. Un caso puede cambiarlo al declararse. */
  var BASE = {
    llamada: { entrega: "Su contención y lo que necesitan saber primero", corrobora: "Que sepan explicar por qué", ahora: "Atiende la llamada del cliente" },
    junta: { entrega: "Los hechos separados de las opiniones", corrobora: "Cómo convertirían una opinión en hecho", ahora: "Separa hechos de opiniones" },
    gemba: { entrega: "Bitácora de la planta y entrevistas", corrobora: "Que cada hecho tenga evidencia", ahora: "Camina la planta y entrevista" },
    dm: { entrega: "Problema con datos, meta y sistema de medición", corrobora: "Que la meta tenga número, fecha y dueño", ahora: "Define el problema y revisa la medición" },
    analyze: { entrega: "Causas con evidencia y lectura de las pruebas", corrobora: "Que distingan señal de ruido con sus palabras", ahora: "Arma su tablero de causas" },
    ic: { entrega: "Contramedida, criterio del piloto y plan de reacción", corrobora: "Que el plan de reacción lo pueda usar el turno", ahora: "Decide la contramedida y el piloto" },
    cierre: { entrega: "A3 del caso, armado con lo registrado, y compromiso personal", corrobora: "Tres minutos de explicación frente al grupo", ahora: "Arma su A3" }
  };

  var cfg = { caso: "yellow", mesa: null, estado: null, etapa: null, conectar: true };
  var DECL = {}, oyentes = [], todo = leerTodo(), R = null, conectado = false, miScript = (document.currentScript || {}).src || "js/registro.js";
  var ui = { el: null, sello: null, editando: false, abridor: null }, etapaVista = null;

  /* ---------- Utilidades ---------- */
  function slug(t) { return String(t || "mesa").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "mesa"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function copia(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function hora(t) { try { return new Date(t).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false }); } catch (e) { return ""; } }
  function hace(t, ahora) {
    var s = Math.max(0, Math.round(((ahora || Date.now()) - t) / 1000));
    return s < 60 ? "hace un momento" : s < 3600 ? "hace " + Math.round(s / 60) + " min" : s < 86400 ? "hace " + Math.round(s / 3600) + " h" : "hace " + Math.round(s / 86400) + " días";
  }
  function huellaTxt(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length; }
  function selloDe(id) { id = ALIAS[id] || id; return ORDEN.indexOf(id) >= 0 ? id : ""; }
  /* Deja los datos de un evento en tamaño pequeño: textos recortados, sin funciones ni objetos enormes. */
  function limpiar(d, prof) {
    if (d == null) return null;
    if (typeof d === "string") return d.length > MAX_TXT ? d.slice(0, MAX_TXT - 1) + "…" : d;
    if (typeof d === "number") return isFinite(d) ? d : null;
    if (typeof d === "boolean") return d;
    if (typeof d !== "object" || (prof || 0) > 3) return String(d).slice(0, 80);
    if (Array.isArray(d)) return d.slice(0, 24).map(function (x) { return limpiar(x, (prof || 0) + 1); });
    var o = {}; Object.keys(d).slice(0, 24).forEach(function (k) { if (typeof d[k] !== "function" && d[k] !== undefined) o[k] = limpiar(d[k], (prof || 0) + 1); });
    return o;
  }

  /* ---------- Almacén local ---------- */
  function leerTodo() { try { var d = JSON.parse(localStorage.getItem(CLAVE)); if (d && d.mesas) { d.actual = d.actual || {}; return d; } } catch (e) {} return { esquema: 1, mesas: {}, actual: {} }; }
  function escribirTodo() {
    for (var i = 0; i < 4; i++) {
      try { localStorage.setItem(CLAVE, JSON.stringify(todo)); return true; }
      catch (e) { if (R && R.bitacora.length > 40) { var q = Math.floor(R.bitacora.length / 2); R.bitacora.splice(0, q); R.recortadas += q; } else return false; }
    }
    return false;
  }
  function nuevo(caso, nombre) {
    var r = { esquema: 1, caso: caso, mesa: { nombre: nombre, personas: [] }, etapa: "", sellos: {}, bitacora: [], sec: 0, recortadas: 0, avance: {}, evidencias: [], huella: null, creado: Date.now(), actualizado: Date.now() };
    return normal(r);
  }
  function normal(r) {
    r.mesa = r.mesa || { nombre: "Mesa", personas: [] }; r.mesa.personas = r.mesa.personas || [];
    r.sellos = r.sellos || {}; r.bitacora = r.bitacora || []; r.avance = r.avance || {}; r.evidencias = r.evidencias || []; r.sec = r.sec || r.bitacora.length; r.recortadas = r.recortadas || 0;
    ORDEN.forEach(function (id) {
      var s = r.sellos[id] = r.sellos[id] || {};
      s.estado = ESTADOS[s.estado] ? s.estado : "pendiente"; s.explica = s.explica || ""; s.explicaNombre = s.explicaNombre || ""; s.intento = s.intento || 0; s.pedido = s.pedido || 0;
      s.resp = s.resp || null; s.rev = s.rev || []; s.hist = s.hist || []; s.mov = s.mov || 0;
    });
    return r;
  }
  function nombreMesa() {
    var n = typeof cfg.mesa === "function" ? cfg.mesa() : cfg.mesa;
    return String(n || todo.actual[cfg.caso] || "Mesa 1");
  }
  function cargar() {
    var n = nombreMesa(), k = cfg.caso + "|" + slug(n);
    R = todo.mesas[k] = normal(todo.mesas[k] || nuevo(cfg.caso, n));
    R.caso = cfg.caso; R.mesa.nombre = n; todo.actual[cfg.caso] = n;
    if (ui.sello == null || !R.sellos[ui.sello]) ui.sello = R.etapa || "llamada";
    return R;
  }
  function reg() { if (!R || R.caso !== cfg.caso || R.mesa.nombre !== nombreMesa()) cargar(); return R; }
  function guardar(motivo, urgente) {
    R.actualizado = Date.now(); escribirTodo(); notificar(motivo);
    var SY = window.DM_SYNC; if (SY) { try { if (urgente && SY.enviarYa) { SY.cambio(); SY.enviarYa(); } else SY.cambio(); } catch (e) {} }
  }
  function notificar(motivo) {
    oyentes.slice().forEach(function (f) { try { f({ motivo: motivo || "", registro: R }); } catch (e) {} });
    pintarAbridores(); if (ui.el && ui.el.classList.contains("ver")) pintarPanel(false);
  }

  /* ---------- Declaración de casos (punto de extensión) ---------- */
  function declarar(caso, def) {
    var d = DECL[caso] = DECL[caso] || { sellos: {} };
    Object.keys(def || {}).forEach(function (k) {
      if (k === "sellos") Object.keys(def.sellos).forEach(function (id) { var s = selloDe(id); if (s) d.sellos[s] = Object.assign(d.sellos[s] || {}, def.sellos[id]); });
      else d[k] = def[k];
    });
    if (R && R.caso === caso) notificar("declaracion");
    return API;
  }
  function decl() { return DECL[cfg.caso] || { sellos: {} }; }
  function estadoCaso() { try { return typeof cfg.estado === "function" ? cfg.estado() : (cfg.estado || null); } catch (e) { return null; } }
  function infoSello(id) { var d = decl().sellos[id] || {}, b = BASE[id]; return { id: id, nombre: d.nombre || NOMBRE[id], corto: d.corto || CORTO[id], de: d.de || DE[id], entrega: d.entrega || b.entrega, corrobora: d.corrobora || b.corrobora }; }

  /* Revisiones automáticas de un sello: las del caso y, en el cierre, las que salen del propio registro. */
  function revisiones(id) {
    id = selloDe(id); if (!id) return [];
    var r = reg(), d = decl().sellos[id] || {}, out = [];
    if (typeof d.revisar === "function") {
      try { (d.revisar(estadoCaso() || {}, r) || []).forEach(function (x) { if (x && x.txt) out.push({ txt: String(x.txt).slice(0, 160), ok: x.ok === true ? true : x.ok === false ? false : null }); }); }
      catch (e) { out.push({ txt: "No se pudieron calcular las revisiones de este sello", ok: null }); }
      (r.auto = r.auto || {})[id] = out.slice();
    } else if (r.auto && r.auto[id]) out = r.auto[id].slice(); /* desde el portal: lo último que calculó la planta */
    if (id === "cierre") {
      var previos = ORDEN.slice(0, 6).filter(function (k) { return r.sellos[k].estado === "sellado"; }).length;
      out.push({ txt: previos + " de los 6 sellos anteriores están sellados", ok: previos === 6 });
      var gente = r.mesa.personas.length, exp = explicaron();
      if (gente) { var con = r.mesa.personas.filter(function (p) { return (exp[p.id] || []).length; }).length; out.push({ txt: con + " de " + gente + " personas explicaron al menos un sello", ok: con === gente }); }
    }
    return out;
  }
  function alertas() {
    var d = decl(), r = reg(), out = [];
    if (typeof d.alertas === "function") { try { (d.alertas(estadoCaso() || {}, r) || []).forEach(function (a) { if (a && a.t) out.push({ n: a.n === "alto" ? "alto" : "medio", t: String(a.t).slice(0, 120) }); }); } catch (e) {} }
    return out;
  }
  function ahora() {
    var d = decl(), r = reg(), id = r.etapa || "llamada", t = "";
    if (typeof d.ahora === "function") { try { t = d.ahora(estadoCaso() || {}, r) || ""; } catch (e) {} }
    if (t) r.ahora = String(t).slice(0, 90); else if (!d.nombre) t = r.ahora;
    return String(t || (decl().sellos[id] || {}).ahora || BASE[id].ahora).slice(0, 90);
  }

  /* ---------- Mesa y personas ---------- */
  function mesa() { var r = reg(); return copia(r.mesa); }
  function definirMesa(m) {
    var r = reg(); m = m || {};
    if (m.nombre && typeof cfg.mesa !== "function" && m.nombre !== r.mesa.nombre) {
      var antes = cfg.caso + "|" + slug(r.mesa.nombre), n = String(m.nombre).trim().slice(0, 30);
      if (n) { moverLab(r.mesa.nombre, n); delete todo.mesas[antes]; r.mesa.nombre = n; todo.mesas[cfg.caso + "|" + slug(n)] = r; todo.actual[cfg.caso] = n; cfg.mesa = cfg.mesa ? n : cfg.mesa; }
    }
    if (Array.isArray(m.personas)) {
      var usados = {};
      r.mesa.personas = m.personas.filter(function (p) { return p && String(p.nombre || "").trim(); }).slice(0, 6).map(function (p, i) {
        var id = p.id && !usados[p.id] ? p.id : ""; if (!id) { var k = 1; while (usados["p" + k] || m.personas.some(function (q) { return q && q.id === "p" + k; })) k++; id = "p" + k; }
        usados[id] = 1; return { id: id, nombre: String(p.nombre).trim().slice(0, 40), planta: String(p.planta || "").trim().slice(0, 40) };
      });
      agregar("nota", { txt: "Personas de la mesa: " + r.mesa.personas.map(function (p) { return p.nombre + (p.planta ? " (" + p.planta + ")" : ""); }).join(", "), clave: "personas:" + huellaTxt(JSON.stringify(r.mesa.personas)) });
    }
    guardar("mesa", true); return mesa();
  }
  function persona(id) { var r = reg(); return r.mesa.personas.filter(function (p) { return p.id === id || p.nombre === id; })[0] || null; }
  /* Quién ha explicado qué: { p1: ["gemba"], ... }. Cuenta los sellos pedidos y los sellados. */
  function explicaron() {
    var r = reg(), m = {};
    ORDEN.forEach(function (id) { var s = r.sellos[id]; if (s.explica && (s.estado === "sellado" || s.estado === "pidio")) (m[s.explica] = m[s.explica] || []).push(id); });
    return m;
  }
  /* A quién le toca explicar: la persona con menos sellos explicados. Con 7 sellos y 4 personas, todos explican al menos uno. */
  function sugerirExplica(id) {
    var r = reg(), exp = explicaron(), mejor = null, min = 99; id = selloDe(id);
    r.mesa.personas.forEach(function (p) { var n = (exp[p.id] || []).filter(function (x) { return x !== id; }).length; if (n < min) { min = n; mejor = p; } });
    return mejor ? { id: mejor.id, nombre: mejor.nombre, planta: mejor.planta, explicados: min } : null;
  }

  /* ---------- Bitácora (solo se agrega) ---------- */
  function agregar(tipo, datos, callado) {
    var r = reg(), d = limpiar(datos && typeof datos === "object" ? datos : { txt: datos == null ? "" : String(datos) }) || {};
    if (d.clave) { for (var i = r.bitacora.length - 1; i >= 0; i--) if (r.bitacora[i].d && r.bitacora[i].d.clave === d.clave) return null; }
    var txt = JSON.stringify(d); if (txt.length > MAX_DATOS) d = { txt: txt.slice(0, MAX_DATOS - 1) + "…" };
    var ev = { n: ++r.sec, t: Date.now(), tipo: String(tipo || "nota").slice(0, 24), sello: selloDe(d.sello) || r.etapa || "", d: d };
    delete d.sello; r.bitacora.push(ev);
    if (r.bitacora.length > MAX_BIT) { var q = r.bitacora.length - MAX_BIT; r.bitacora.splice(0, q); r.recortadas += q; }
    if (!callado) guardar("bitacora");
    return ev;
  }
  function evento(tipo, datos) { return copia(agregar(tipo, datos)); }
  function medicion(m) {
    m = m || {};
    return evento("medicion", { instrumento: m.instrumento || "", objetivo: m.objetivo || "", valor: m.valor, unidad: m.unidad || "", quien: m.quien || "", clave: m.clave, sello: m.sello });
  }
  function bitacora() { return copia(reg().bitacora); }
  /* Una línea legible de un evento, para pintarlo en pantalla, en el tablero y en el expediente. */
  function texto(ev) {
    var d = (ev && ev.d) || {}, q = d.quien ? " (" + d.quien + ")" : "";
    if (d.txt) return String(d.txt) + q;
    if (ev.tipo === "medicion") return [d.instrumento, d.objetivo].filter(Boolean).join(", ") + ": " + (d.valor == null ? "sin valor" : d.valor) + (d.unidad ? " " + d.unidad : "") + q;
    if (ev.tipo === "evidencia") return "Evidencia " + (d.codigo || "") + (d.titulo ? ": " + d.titulo : "") + (d.origen === "facilitador" ? ". La entregó el facilitador" : "");
    if (ev.tipo === "entrevista") return (d.con ? d.con + ": " : "") + (d.pregunta || d.que || "");
    if (ev.tipo === "etapa") return "Entraron a " + (NOMBRE[d.a] || d.a || "otra etapa");
    if (ev.tipo === "sello") {
      var n = DE[d.id] || d.id || "";
      return d.accion === "pidio" ? "Pidieron el sello de " + n + (d.explica ? ". Lo explica " + d.explica : "") :
        d.accion === "sellar" ? "Sello de " + n + " sellado por " + (d.por || "el facilitador") + (d.explica ? ". Lo explicó " + d.explica : "") :
        d.accion === "devolver" ? "Sello de " + n + " devuelto por " + (d.por || "el facilitador") + (d.nota ? ": " + d.nota : "") :
        d.accion === "retiro" ? "Retiraron la petición del sello de " + n : "Sello de " + n;
    }
    if (d.que) return d.que + (d.valor != null && d.valor !== "" ? ": " + d.valor : "") + q;
    return Object.keys(d).filter(function (k) { return k !== "clave"; }).map(function (k) { return k + ": " + (typeof d[k] === "object" ? JSON.stringify(d[k]) : d[k]); }).join(", ");
  }

  /* ---------- Avance y evidencias ---------- */
  function avance(clave, valor) {
    var r = reg();
    if (arguments.length === 0) return copia(r.avance);
    if (arguments.length === 1) return copia(r.avance[clave]);
    var v = valor === undefined ? null : copia(valor), antes = JSON.stringify(r.avance[clave]);
    if (JSON.stringify(v) === antes) return v;
    if (v === null) delete r.avance[clave]; else r.avance[clave] = v;
    if (JSON.stringify(r.avance).length > MAX_AVANCE) { if (antes === undefined) delete r.avance[clave]; else r.avance[clave] = JSON.parse(antes); return copia(r.avance[clave]); }
    guardar("avance"); return v;
  }
  /* ---------- La carpeta de formatos ----------
     Vive por nivel: { idFormato: { v: valores, t: cuándo, ok: la dan por lista } }. Solo la llena la mesa (js/carpeta.js); nada del caso escribe aquí.
     carpeta(caso)          copia de la carpeta de ese nivel
     carpeta(caso, id, x)   guarda una hoja. Regresa false si no cupo */
  var MAX_CARPETA = 160000;
  function carpeta(caso, id, x) {
    caso = caso || cfg.caso; var r = reg(), n = r.mesa.nombre, k = caso + "|" + slug(n);
    if (caso !== cfg.caso) { r = todo.mesas[k]; if (!r) { if (!id) return {}; r = todo.mesas[k] = nuevo(caso, n); r.mesa.personas = copia(reg().mesa.personas); todo.actual[caso] = todo.actual[caso] || n; } }
    var C = r.carpeta = r.carpeta || {}; if (!id) return copia(C);
    var antes = C[id]; C[id] = { v: copia((x || {}).v || {}), t: Date.now(), ok: !!(x || {}).ok };
    if (JSON.stringify(C).length > MAX_CARPETA || !escribirTodo()) { if (antes) C[id] = antes; else delete C[id]; escribirTodo(); return false; }
    r.actualizado = Date.now(); notificar("carpeta"); var SY = window.DM_SYNC; if (SY) { try { SY.cambio(); } catch (e) {} }
    return true;
  }
  function sumarCarpeta(r, o) { var C = r.carpeta = r.carpeta || {}, hubo = false; Object.keys(o || {}).forEach(function (k) { if (o[k] && o[k].v && (!C[k] || (o[k].t || 0) > (C[k].t || 0))) { C[k] = copia(o[k]); hubo = true; } }); return hubo; }
  /* Lo que el facilitador manda fuera de los sellos: pistas para la mesa y ejemplos que ya puede comparar */
  function delFac() { var f = (todo.fac || {})[slug(reg().mesa.nombre)] || {}; return { pistas: copia(f.pistas || []), ejemplos: copia(f.ejemplos || {}) }; }
  function recibirFac(o) {
    if (!o) return false; todo.fac = todo.fac || {}; var k = slug(reg().mesa.nombre), f = todo.fac[k] = todo.fac[k] || { pistas: [], ejemplos: {} }, nueva = null, hubo = false;
    (o.pistas || []).forEach(function (p) { if (!p || !p.t || !p.txt || f.pistas.some(function (q) { return q.t === p.t; })) return; p = { t: p.t, caso: p.caso || cfg.caso, txt: String(p.txt).slice(0, 300) }; f.pistas.push(p); hubo = true; if (p.caso === cfg.caso) { nueva = p; agregar("nota", { txt: "Pista del facilitador: " + p.txt, clave: "pista:" + p.t }, true); } });
    Object.keys(o.ejemplos || {}).forEach(function (e) { if (!f.ejemplos[e]) { f.ejemplos[e] = o.ejemplos[e]; hubo = true; } });
    if (!hubo) return false; f.pistas = f.pistas.slice(-30); escribirTodo();
    oyentes.slice().forEach(function (fn) { try { fn({ motivo: "fac", pista: nueva, registro: R }); } catch (e) {} }); return true;
  }
  function evidencias() { return reg().evidencias.slice(); }
  function titulos() { var d = decl().evidencias; try { d = typeof d === "function" ? d() : d; } catch (e) { d = null; } return d || (cfg.caso === "yellow" && window.DM_CASO ? window.DM_CASO.evidencias : null) || {}; }
  function registrarEv(lista, origen) {
    var r = reg(), T = titulos(), nuevas = [];
    (lista || []).forEach(function (e) { e = String(e); if (r.evidencias.indexOf(e) < 0) { r.evidencias.push(e); nuevas.push(e); agregar("evidencia", { codigo: e, titulo: (T[e] || {}).titulo || "", origen: origen || "caso", clave: "ev:" + e }, true); } });
    if (nuevas.length) { guardar("evidencia"); if (origen === "facilitador") aviso("El facilitador les entregó " + nuevas.join(", "), "ok"); }
    return nuevas;
  }

  /* ---------- Sellos ---------- */
  function sellos() {
    var r = reg();
    return ORDEN.map(function (id) {
      var s = r.sellos[id], i = infoSello(id), p = persona(s.explica);
      return { id: id, nombre: i.nombre, corto: i.corto, de: i.de, entrega: i.entrega, corrobora: i.corrobora, estado: s.estado, estadoTxt: ESTADOS[s.estado], explica: s.explica, explicaNombre: p ? p.nombre : s.explicaNombre,
        explicaPlanta: p ? p.planta : "", intento: s.intento, pedido: s.pedido, resp: copia(s.resp), revisiones: s.estado === "sellado" && s.rev.length ? copia(s.rev) : revisiones(id), historial: copia(s.hist) };
    });
  }
  function entrar(id) {
    var r = reg(); id = selloDe(id); if (!id || r.etapa === id) return false;
    r.etapa = id; if (r.sellos[id].estado === "pendiente") { r.sellos[id].estado = "curso"; r.sellos[id].mov = Date.now(); }
    agregar("etapa", { a: id, sello: id }, true); return true;
  }
  function etapa(id) { if (arguments.length && entrar(id)) { ui.sello = selloDe(id); guardar("etapa"); } return reg().etapa; }
  function pedirSello(id, o) {
    var r = reg(), s; id = selloDe(id); o = o || {};
    if (!id) return { ok: false, motivo: "sello" };
    s = r.sellos[id];
    if (s.estado === "sellado") return { ok: false, motivo: "sellado" };
    if (!r.mesa.personas.length) return { ok: false, motivo: "personas" };
    var p = persona(o.explica) || (o.explica ? null : sugerirExplica(id));
    if (!p) return { ok: false, motivo: "explica" };
    if (s.estado === "pidio" && s.explica === p.id) return { ok: true, sello: id, intento: s.intento, explica: p.id };
    if (s.estado !== "pidio") { s.intento++; s.pedido = Date.now(); }
    s.estado = "pidio"; s.explica = p.id; s.explicaNombre = p.nombre; s.mov = Date.now(); s.rev = revisiones(id);
    s.hist.push({ t: s.mov, accion: "pidio", explica: p.nombre, n: s.intento });
    agregar("sello", { id: id, accion: "pidio", explica: p.nombre, sello: id }, true);
    guardar("sello", true);
    return { ok: true, sello: id, intento: s.intento, explica: p.id };
  }
  function retirarSello(id) {
    var r = reg(), s; id = selloDe(id); s = id && r.sellos[id];
    if (!s || s.estado !== "pidio") return false;
    s.estado = "curso"; s.mov = Date.now(); s.hist.push({ t: s.mov, accion: "retiro", n: s.intento });
    agregar("sello", { id: id, accion: "retiro", sello: id }, true); guardar("sello", true); return true;
  }
  /* Respuestas del facilitador para esta mesa: { gemba: { accion: "sellar"|"devolver", nota, por, t, n, explica }, ... } */
  function recibir(resps) {
    var r = reg(), hubo = false;
    Object.keys(resps || {}).forEach(function (k) {
      var x = resps[k], par = k.split("."), id = selloDe(par.pop()), s = id && r.sellos[id], caso = par[0] || (x && x.caso);
      /* Cada nivel tiene sus propios siete sellos: el de un caso no vale para otro. */
      if (caso && caso !== r.caso) return;
      if (!s || !x || !x.t || (x.accion !== "sellar" && x.accion !== "devolver")) return;
      if ((x.n || 0) !== s.intento || (s.resp && s.resp.t >= x.t)) return;
      var p = persona(x.explica) || persona(s.explica);
      if (p) { s.explica = p.id; s.explicaNombre = p.nombre; }
      s.resp = { accion: x.accion, nota: String(x.nota || "").slice(0, 400), por: String(x.por || "Facilitador").slice(0, 40), t: x.t, n: x.n || 0 };
      s.estado = x.accion === "sellar" ? "sellado" : "devuelto"; s.mov = Date.now();
      if (x.accion === "sellar") s.rev = revisiones(id);
      s.hist.push({ t: x.t, accion: x.accion, por: s.resp.por, nota: s.resp.nota, explica: s.explicaNombre, n: s.resp.n });
      agregar("sello", { id: id, accion: x.accion, por: s.resp.por, nota: s.resp.nota, explica: s.explicaNombre, sello: id }, true);
      hubo = true; ui.sello = id;
      /* Con el registro abierto la respuesta ya se ve en el panel: el aviso solo taparía su encabezado. */
      if (!(ui.el && ui.el.classList.contains("ver"))) aviso(x.accion === "sellar" ? s.resp.por + " selló " + DE[id] : "El sello de " + DE[id] + " regresó con una nota de " + s.resp.por, x.accion === "sellar" ? "ok" : "mal", true);
    });
    if (hubo) guardar("respuesta", true);
    return hubo;
  }

  /* ---------- Lo que la mesa lleva consigo a otra laptop ----------
     El archivo de la mesa trae completo el caso que está abierto. Aquí va lo demás: el laboratorio, el avance de Green, el de Yellow
     cuando no es el caso abierto, y el registro de los otros dos niveles. */
  var K_LAB = "dm_laboratorio_v1", K_GREEN = "dm_green_planta_v1", K_YELLOW = "dm_estudio_caso_v1", CASOS = ["yellow", "green", "black"];
  function leerK(k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } }
  function ponerK(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function moverLab(de, a) { var L = leerK(K_LAB); if (L && L[de] && !L[a]) { L[a] = L[de]; delete L[de]; ponerK(K_LAB, L); } }
  function lab() { return (leerK(K_LAB) || {})[reg().mesa.nombre] || null; }
  function largo(o) { return Object.keys(o || {}).reduce(function (n, k) { return n + ((o[k] || []).length || 0); }, 0); }
  function pesoGreen(s) { return s ? Object.keys(s.dec || {}).length * 100 + largo(s.hechos) : 0; }
  function peso(caso, av) {
    av = av || {}; if (caso === "black") { var b = av.black || {}; return Object.keys(b.decisiones || {}).length * 100 + largo(b.hechos); }
    var j = av["green.juntados"] || {}; return Object.keys(av).filter(function (k) { return k.indexOf("green.dec:") === 0; }).length * 100 + Object.keys(j).reduce(function (n, k) { return n + (+j[k] || 0); }, 0);
  }
  function yVacio(s) { return !s || ((s.expediente || []).length <= 2 && !s.ej1 && !s.criterio && !s.contencion && !((s.gemba || {}).notas || []).length); }
  function yellowDe(n) { var d = leerK(K_YELLOW); return d && d.equipos ? d.equipos[n] || d.equipos[d.actual] || null : null; }
  function lleva() {
    var r = reg(), n = r.mesa.nombre, out = { lab: lab(), registros: [] }, g = leerK(K_GREEN), y = r.caso === "yellow" ? null : yellowDe(n);
    if (pesoGreen(g)) { delete g.pos; out.green = g; }
    if (!yVacio(y)) { y = copia(y); Object.keys(y.chats || {}).forEach(function (p) { y.chats[p] = y.chats[p].slice(-24).map(function (m) { return { de: m.de, t: m.t }; }); }); out.yellow = y; }
    CASOS.forEach(function (c) {
      var x = c === r.caso ? null : todo.mesas[c + "|" + slug(n)]; if (!x || !(x.etapa || Object.keys(x.avance || {}).length || Object.keys(x.carpeta || {}).length)) return;
      out.registros.push({ caso: c, mesa: x.mesa, etapa: x.etapa, sellos: x.sellos, avance: x.avance, evidencias: x.evidencias, bitacora: x.bitacora.slice(-40), auto: x.auto || null, carpeta: x.carpeta || {} });
    });
    return out;
  }
  function sincronizar(ya) { var SY = window.DM_SYNC; if (SY) { try { SY.cambio(); if (ya && SY.enviarYa) SY.enviarYa(); } catch (e) {} } notificar("laboratorio"); }

  /* ---------- Lo que viaja en la sincronización ---------- */
  function paraSync() {
    var r = reg(), T = null, s = {}, p = null, d = decl();
    ORDEN.forEach(function (id) {
      var x = r.sellos[id];
      s[id] = { estado: x.estado, explica: x.explica, explicaNombre: x.explicaNombre, intento: x.intento, pedido: x.pedido, resp: x.resp, rev: x.estado === "sellado" && x.rev.length ? x.rev : revisiones(id), hist: x.hist.slice(-12), mov: x.mov };
    });
    if (typeof d.puntos === "function") { try { p = d.puntos(estadoCaso() || {}, r) || null; } catch (e) {} }
    if (!p && window.DM_PUNTOS) { try { p = DM_PUNTOS.calcular(r, lab()); } catch (e) {} }
    try { T = titulos(); } catch (e) {}
    var cat = {}; Object.keys(T || {}).slice(0, 40).forEach(function (k) { cat[k] = String((T[k] || {}).titulo || "").slice(0, 60); });
    return { esquema: 1, caso: r.caso, mesa: r.mesa, etapa: r.etapa, sellos: s, textos: ORDEN.map(infoSello), bitacora: r.bitacora, recortadas: r.recortadas, avance: r.avance, evidencias: evidenciasTodas(),
      catalogo: cat, alertas: alertas(), ahora: ahora(), puntos: p, auto: r.auto || null, carpeta: r.carpeta || {}, lleva: lleva(), actualizado: r.actualizado };
  }
  function evidenciasTodas() { var r = reg(), s = estadoCaso(), l = r.evidencias.slice(); ((s && s.expediente) || []).forEach(function (e) { if (l.indexOf(e) < 0) l.push(e); }); return l; }
  function exportar() { return copia(paraSync()); }
  /* Al conectar a una sesión, si la mesa ya había guardado antes (otra laptop, recarga), se recupera lo que falte. */
  function adoptar(remoto) {
    if (!remoto || !remoto.sellos) return false;
    var L = remoto.lleva || {}, aqui = cfg.caso, n, volver = false, cambio, x;
    if (aqui !== "yellow" && remoto.caso === aqui) volver = peso(aqui, remoto.avance) > peso(aqui, reg().avance);
    (L.registros || []).forEach(function (o) { if (o && o.caso === aqui && aqui !== "yellow" && peso(aqui, o.avance) > peso(aqui, reg().avance)) volver = true; });
    cambio = adoptarUno(remoto); (L.registros || []).forEach(function (o) { if (o && o.sellos && adoptarUno(o)) cambio = true; });
    n = reg().mesa.nombre;
    if (L.lab) { x = leerK(K_LAB) || {}; if ((L.lab.t || 0) > ((x[n] || {}).t || 0)) { x[n] = L.lab; ponerK(K_LAB, x); cambio = true; } }
    if (L.green && pesoGreen(L.green) > pesoGreen(leerK(K_GREEN))) { ponerK(K_GREEN, L.green); cambio = true; if (aqui === "green") volver = true; }
    if (!yVacio(L.yellow) && yVacio(yellowDe(n))) {
      if (cfg.adoptar) { try { cfg.adoptar(L.yellow, "yellow"); } catch (e) {} }
      else { x = leerK(K_YELLOW); if (!x || !x.equipos) x = { equipos: {} }; x.actual = n; x.equipos[n] = L.yellow; ponerK(K_YELLOW, x); }
      cambio = true;
    }
    /* La planta abierta ya había leído su avance: que lo vuelva a leer. */
    if (volver && cfg.recuperado) { try { cfg.recuperado(); } catch (e) {} }
    return cambio;
  }
  function adoptarUno(remoto) {
    /* El archivo de la mesa trae un solo caso, el que estaba trabajando. Se recupera en ese caso, no en el que esté abierto. */
    if (remoto.caso && /^(yellow|green|black)$/.test(remoto.caso) && remoto.caso !== cfg.caso) { var antes = cfg.caso, ok; cfg.caso = remoto.caso; R = null; try { ok = adoptarUno(remoto); } finally { cfg.caso = antes; R = null; reg(); } return ok; }
    var r = reg(), cambio = false, vistos = {};
    if (!r.mesa.personas.length && remoto.mesa && (remoto.mesa.personas || []).length) { r.mesa.personas = copia(remoto.mesa.personas); cambio = true; }
    r.bitacora.forEach(function (e) { vistos[e.t + "|" + e.tipo] = 1; });
    (remoto.bitacora || []).forEach(function (e) { if (e && e.t && !vistos[e.t + "|" + e.tipo]) { r.bitacora.push(e); cambio = true; } });
    if (cambio) { r.bitacora.sort(function (a, b) { return a.t - b.t; }); r.bitacora.forEach(function (e, i) { e.n = i + 1; }); r.sec = r.bitacora.length; }
    ORDEN.forEach(function (id) { var a = r.sellos[id], b = remoto.sellos[id]; if (b && (b.mov || 0) > (a.mov || 0)) { r.sellos[id] = normal({ sellos: (function () { var o = {}; o[id] = copia(b); return o; })() }).sellos[id]; cambio = true; } });
    if (sumarCarpeta(r, remoto.carpeta)) cambio = true;
    if (!r.etapa && remoto.etapa) { r.etapa = selloDe(remoto.etapa); cambio = true; }
    (remoto.evidencias || []).forEach(function (e) { if (r.evidencias.indexOf(e) < 0 && !(estadoCaso() || {}).expediente) { r.evidencias.push(e); cambio = true; } });
    var pisa = r.caso !== "yellow" && peso(r.caso, remoto.avance) > peso(r.caso, r.avance);
    if (remoto.auto && (pisa || !r.auto)) r.auto = copia(remoto.auto);
    Object.keys(remoto.avance || {}).forEach(function (k) { if (pisa || !(k in r.avance)) { r.avance[k] = remoto.avance[k]; cambio = true; } });
    if (cambio) { escribirTodo(); notificar("adoptar"); }
    return cambio;
  }

  /* ---------- Observar el estado del caso (casos con un estado único, como el Yellow actual) ---------- */
  function observar() {
    var r = reg(), cambio = false, d = decl(), s = estadoCaso(), e = null;
    try { e = selloDe(typeof cfg.etapa === "function" ? cfg.etapa() : ""); } catch (x) {}
    /* Al recargar, la página vuelve a su primera etapa: eso no debe regresar la etapa que ya quedó en el registro. */
    if (e && (e !== etapaVista || !r.etapa)) { var primera = etapaVista === null; etapaVista = e; if (!(primera && r.etapa) && entrar(e)) { cambio = true; ui.sello = e; } }
    if (typeof d.observar === "function" && s) {
      try {
        var o = d.observar(s, r.huella, r);
        if (o && o.huella && JSON.stringify(o.huella) !== JSON.stringify(r.huella)) {
          if (r.huella) (o.eventos || []).forEach(function (x) { agregar(x.tipo, x.datos, true); });
          r.huella = copia(o.huella); cambio = true;
        }
      } catch (x) {}
    }
    if (cambio) guardar("observar"); else notificar("observar");
    return cambio;
  }

  /* ---------- Sincronización ---------- */
  /* En las páginas nuevas el registro se conecta solo a la sesión en vivo. Con conectar: false no se conecta. */
  var trayendo = false;
  function conectarSync() {
    if (conectado || cfg.conectar === false) return;
    function listo() {
      var SY = window.DM_SYNC; if (!SY || conectado) return; conectado = true;
      try { SY.iniciarDesdeEnlace(); } catch (e) {}
      SY.conectarApp({
        estado: function () { var s = estadoCaso(); if (s && s.expediente) return s; return Object.assign({ expediente: evidencias(), gemba: { notas: [], claves: [], visitadas: [] }, chats: {} }, s || {}, { avance: reg().avance }); },
        nombre: function () { return reg().mesa.nombre; }, etapa: function () { return reg().etapa || "llamada"; },
        registrarEv: function (l) { registrarEv(l, "facilitador"); },
        listo: function () { return reg().mesa.personas.length > 0; }, adoptar: function (e, caso) { if (cfg.adoptar) { try { cfg.adoptar(e, caso); } catch (x) {} } }
      });
    }
    if (window.DM_SYNC) return listo();
    var hay = /^#s=/.test(location.hash || ""); try { hay = hay || !!sessionStorage.getItem("dm_sesion_v1") || !!sessionStorage.getItem("dm_llave_v1"); } catch (e) {}
    if (!hay || trayendo) return; trayendo = true; /* una sola vez: otra copia de sync.js borraría la sesión ya abierta */
    var sc = document.createElement("script"); sc.src = miScript.replace(/registro\.js(\?.*)?$/, "sync.js?v=21"); sc.onload = listo; sc.onerror = function () { trayendo = false; }; document.head.appendChild(sc);
  }
  /* Modo local: el tablero vive en otra pestaña del mismo navegador. Al cambiar su archivo se revisa de inmediato. */
  window.addEventListener("storage", function (e) {
    if (e.key === CLAVE) { todo = leerTodo(); R = null; reg(); notificar("otra-pestana"); return; }
    if (e.key && e.key.indexOf("dm_loc:") === 0 && /sesion\.json$/.test(e.key) && window.DM_SYNC && DM_SYNC.revisar) { try { DM_SYNC.revisar(); } catch (x) {} }
  });

  function config(o) {
    o = o || {};
    if (o.caso) cfg.caso = String(o.caso).toLowerCase();
    ["mesa", "estado", "etapa", "conectar", "adoptar", "recuperado"].forEach(function (k) { if (k in o) cfg[k] = o[k]; });
    R = null; etapaVista = null; reg(); conectarSync(); observar();
    return API;
  }
  function alCambiar(f) { if (typeof f !== "function") return function () {}; oyentes.push(f); return function () { oyentes = oyentes.filter(function (x) { return x !== f; }); }; }
  function reiniciar() { var r = reg(); todo.mesas[cfg.caso + "|" + slug(r.mesa.nombre)] = nuevo(cfg.caso, r.mesa.nombre); R = null; reg(); guardar("reinicio", true); }

  /* ====================================================================================================
     Yellow: La burbuja del DP-220. Las revisiones salen de las reglas de js/evaluacion.js (DM_EVAL.puntos).
     Cada sello toma los puntos de su bloque; cuando un bloque se reparte entre sellos, se elige por el texto.
     ==================================================================================================== */
  var Y_MAPA = {
    llamada: [["Llamada"]],
    junta: [["Ej. 1"]],
    gemba: [["Ej. 2"], ["Gemba"]],
    dm: [["Adhesivo", /Pareto en cascada|ventana de tiempo abierto|estratificar/], ["Causa", /antes de comparar/]],
    analyze: [["Causa", /causa ra[ií]z con evidencia|agravantes|tiene evidencia|pistas falsas|culp[oó] a una persona/], ["Adhesivo", /ruido/]],
    ic: [["Ej. 7"], ["Causa", /ODS con ventana|8 semanas de control/], ["Adhesivo", /regresar a Analyze|buena semana/]]
  };
  var Y_COD = { aislar: "aislar el material", insp100: "inspección al 100%", responder: "responder al cliente en 24 horas", avisar: "avisar a las áreas", parar: "parar la línea", culpable: "buscar al culpable",
    ods: "corregir la ODS con ventana y control de cambios", msa: "arreglar la medición antes de comparar", sinmsa: "medir sin arreglar la medición", spc: "8 semanas de control con plan de reacción", semana: "cerrar con una buena semana",
    marcha: "ajustar sobre la marcha", escalar: "escalar igual", meta: "ajustar la meta", analyze: "regresar a Analyze" };
  function yCod(c) { return Y_COD[c] || c; }
  function yRevisar(id) {
    return function (s) {
      var EV = window.DM_EVAL, out = [], det; if (!EV) return [{ txt: "Faltan las reglas del caso (evaluacion.js)", ok: null }];
      det = EV.puntos(s).detalle;
      (Y_MAPA[id] || []).forEach(function (m) { det.forEach(function (d) { if (d.bloque === m[0] && (!m[1] || m[1].test(d.txt))) out.push({ txt: d.txt, ok: d.ok }); }); });
      var exp = s.expediente || [];
      if (id === "dm") {
        if (!det.some(function (d) { return d.bloque === "Adhesivo"; })) out.push({ txt: "Usaron el laboratorio del adhesivo", ok: false });
        out.push({ txt: "Tienen los tres Paretos (E02, E03 y E04)", ok: ["E02", "E03", "E04"].every(function (e) { return exp.indexOf(e) >= 0; }) });
        out.push({ txt: "Tienen la medición confiable (E12)", ok: exp.indexOf("E12") >= 0 });
      }
      if (id === "analyze" && !det.some(function (d) { return d.bloque === "Causa"; })) out.push({ txt: "Validaron su tablero de causa raíz", ok: false });
      if (id === "cierre") { var r = EV.ruta(s), C = (window.DM_CASO || {}).consecuencias || {}; out.push({ txt: "Su final es " + r.final + (C[r.final] ? ": " + C[r.final].titulo.toLowerCase() : ""), ok: r.final === "C8" ? true : null }); }
      return out;
    };
  }
  function yHuella(s) {
    var g = s.gemba || {}, c = s.causa || {}, ch = {}, e1 = 0;
    Object.keys(s.chats || {}).forEach(function (p) { if (p !== "coach") ch[p] = (s.chats[p] || []).filter(function (m) { return m.de === "yo"; }).length; });
    Object.keys(s.ej1 || {}).forEach(function (k) { if ((s.ej1[k] || {}).t) e1++; });
    return { ev: (s.expediente || []).slice().sort(), con: (s.contencion || []).join(","), saber: String(s.saber || "").slice(0, 200), ej1: e1, vis: (g.visitadas || []).slice(), vis2: (g.vistos || []).slice(), cla: (g.claves || []).length,
      not: (g.notas || []).length, cro: (g.cronos || []).filter(function (x) { return x.ok; }).length, ch: ch, cri: s.criterio ? s.criterio.pct + "|" + s.criterio.dias : "", pil: s.pilotoDecision || "",
      dec: c.decisiones || {}, val: c.validado ? !!c.validado.raiz : null, fin: c.final || "" };
  }
  function yObservar(s, a, r) {
    var b = yHuella(s), ev = [], C = window.DM_CASO || {}, H = window.DM_HALLAZGOS || {}, g = s.gemba || {};
    function mas(tipo, datos) { ev.push({ tipo: tipo, datos: datos }); }
    /* La planta 3D ya anota sus entrevistas y sus puntos con el HUD: aquí no se repiten. */
    var rec = ((r && r.bitacora) || []).slice(-6), ya = Date.now() - 8000;
    function yaEsta(tipo, campo, valor) { return rec.some(function (x) { return x.tipo === tipo && x.t >= ya && x.d && x.d[campo] === valor; }); }
    if (!a) return { huella: b, eventos: [] };
    b.ev.forEach(function (e) { if ((a.ev || []).indexOf(e) < 0) mas("evidencia", { codigo: e, titulo: ((C.evidencias || {})[e] || {}).titulo || "", clave: "ev:" + e }); });
    if (b.con && b.con !== a.con) mas("decision", { que: "Contención", valor: b.con.split(",").map(yCod).join(", "), sello: "llamada" });
    if (b.saber && b.saber !== a.saber) mas("decision", { que: "Lo que necesitan saber primero", valor: b.saber, sello: "llamada" });
    if (b.ej1 >= 12 && (a.ej1 || 0) < 12 && window.DM_EVAL) mas("decision", { que: "Ejercicio 1", valor: "12 frases clasificadas, " + DM_EVAL.ej1(s).bien + " bien", sello: "junta" });
    b.vis.forEach(function (v) { if ((a.vis || []).indexOf(v) < 0) { var E = (C.estaciones || []).filter(function (x) { return x.id === v; })[0]; mas("hallazgo", { que: "Visitaron la estación", valor: E ? E.num + ", " + E.nombre : v, sello: "gemba" }); } });
    var nv = b.vis2.filter(function (v) { return (a.vis2 || []).indexOf(v) < 0; });
    nv.forEach(function (v) { mas("hallazgo", { que: "Observaron en la planta", valor: (H[v] || {}).titulo || v, codigo: v, sello: "gemba" }); });
    if (!nv.length && b.cla > (a.cla || 0)) mas("hallazgo", { que: "Hechos clave de la planta", valor: b.cla + " de 13", sello: "gemba" });
    if (b.not > (a.not || 0) && !/lo vieron en la planta 3D\.$/.test((g.notas || [])[b.not - 1] || "")) mas("hallazgo", { que: "Nota del gemba", valor: (g.notas || [])[b.not - 1] || "", sello: "gemba" });
    if (b.cro > (a.cro || 0)) { var k = (g.cronos || []).filter(function (x) { return x.ok; }).slice(-1)[0]; if (k) mas("medicion", { instrumento: "Cronómetro", objetivo: "Espera del carrito, turno " + k.turno, valor: Math.round(k.seg * 10) / 10, unidad: "s", sello: "gemba" }); }
    Object.keys(b.ch).forEach(function (p) { if (b.ch[p] > ((a.ch || {})[p] || 0)) { var m = (s.chats[p] || []).filter(function (x) { return x.de === "yo"; }).slice(-1)[0]; if (!(m && yaEsta("entrevista", "pregunta", m.t))) mas("entrevista", { con: ((C.personajes || {})[p] || {}).nombre || p, pregunta: m ? m.t : "" }); } });
    if (b.cri && b.cri !== a.cri) mas("decision", { que: "Criterio del piloto", valor: "menos de " + s.criterio.pct + "% en " + s.criterio.dias + " días", sello: "ic" });
    if (b.pil && b.pil !== a.pil) mas("decision", { que: "Ante el piloto que no cumplió", valor: yCod(b.pil), sello: "ic" });
    Object.keys(b.dec).forEach(function (k) { if (b.dec[k] !== (a.dec || {})[k]) mas("decision", { que: "Decisión de " + k, valor: yCod(b.dec[k]) }); });
    if (b.val !== null && b.val !== a.val) mas("hallazgo", { que: "Validaron su tablero de causas", valor: b.val ? "causa raíz demostrada" : "todavía sin causa raíz demostrada", sello: "analyze" });
    if (b.fin && b.fin !== a.fin) mas("decision", { que: "Final de su ruta", valor: b.fin, sello: "cierre" });
    return { huella: b, eventos: ev };
  }
  declarar("yellow", {
    nombre: "La burbuja del DP-220",
    sellos: {
      llamada: { entrega: "Su contención y qué necesitan saber primero", revisar: yRevisar("llamada") },
      junta: { entrega: "Las 12 frases separadas en hechos y opiniones", revisar: yRevisar("junta") },
      gemba: { entrega: "Bitácora de la planta y entrevistas", revisar: yRevisar("gemba") },
      dm: { entrega: "Pareto de 3 niveles, meta y sistema de medición", revisar: yRevisar("dm") },
      analyze: { entrega: "Tablero de causas con evidencia y lectura de las pruebas", revisar: yRevisar("analyze") },
      ic: { entrega: "Contramedida, criterio del piloto y plan de reacción", revisar: yRevisar("ic") },
      cierre: { entrega: "A3 del caso, armado con lo registrado, y compromiso personal", revisar: yRevisar("cierre") }
    },
    alertas: function (s) { return window.DM_EVAL ? DM_EVAL.alertas(s, 0, 0) : []; },
    puntos: function (s) { if (!window.DM_EVAL) return null; var p = DM_EVAL.puntos(s), r = DM_EVAL.ruta(s); return { total: p.total, max: p.max, evidencia: p.evidencia, final: r.final }; },
    observar: yObservar
  });

  /* ====================================================================================================
     Panel de la mesa. Superficie de papel que entra por la derecha. Se abre con DM_REG.abrir() o con
     cualquier elemento que lleve data-dm-reg="abrir". Los colores salen de css/tokens.css.
     ==================================================================================================== */
  var CSS = [
    ".dmreg{position:fixed;inset:0;z-index:calc(var(--z-aviso,80) + 8);display:none;font:var(--t0,.9375rem)/1.45 var(--txt);color:var(--tinta);text-align:left}",
    ".dmreg.ver{display:block}",
    ".dmreg *{box-sizing:border-box}",
    ".dmreg-velo{position:absolute;inset:0;background:var(--vidrio);opacity:0;transition:opacity var(--medio,240ms) var(--ease)}",
    ".dmreg.dentro .dmreg-velo{opacity:1}",
    ".dmreg-hoja{position:absolute;top:0;right:0;bottom:0;width:min(520px,100vw);background:var(--papel);border-top:var(--filo,4px) solid var(--rojo);box-shadow:var(--sombra);display:flex;flex-direction:column;transform:translateX(104%);transition:transform var(--lento,480ms) var(--ease)}",
    ".dmreg.dentro .dmreg-hoja{transform:none}",
    ".dmreg-cab{display:flex;align-items:flex-end;gap:var(--e4,16px);padding:var(--e4,16px) var(--e5,24px) var(--e3,12px);border-bottom:1px solid var(--concreto-o)}",
    ".dmreg-cab h2{font:600 var(--t3,1.5rem)/1.1 var(--disp);margin:0}",
    ".dmreg-pre{display:block;font-size:var(--t-1,.8125rem);color:var(--tinta-s)}",
    ".dmreg-red{margin-left:auto;font-size:var(--t-1,.8125rem);color:var(--tinta-s);text-align:right;max-width:13em;line-height:1.25}",
    ".dmreg-x{border:0;background:none;font:400 1.9rem/1 var(--txt);padding:0 var(--e2,8px);cursor:pointer;color:var(--tinta);border-radius:var(--r-s,4px);align-self:flex-start}",
    ".dmreg-x:hover{background:var(--concreto)}",
    ".dmreg :focus-visible,.dmreg-aviso :focus-visible{outline:3px solid var(--amarillo);outline-offset:2px}",
    ".dmreg-cuerpo{flex:1;overflow:auto;padding:var(--e4,16px) var(--e5,24px) var(--e6,32px);display:flex;flex-direction:column;gap:var(--e5,24px)}",
    ".dmreg h3{font:600 var(--t1,1.0625rem)/1.2 var(--disp);margin:0 0 var(--e2,8px);display:flex;align-items:baseline;gap:var(--e2,8px)}",
    ".dmreg h3 small{font:400 var(--t-1,.8125rem) var(--txt);color:var(--tinta-s);margin-left:auto}",
    ".dmreg p{margin:0}",
    /* Personas */
    ".dmreg-gente ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:var(--e2,8px)}",
    ".dmreg-gente li{background:var(--concreto);padding:var(--e2,8px) var(--e3,12px);clip-path:var(--placa);line-height:1.25}",
    ".dmreg-gente li b{display:block;font:600 var(--t0,.9375rem) var(--disp)}",
    ".dmreg-gente li span{font-size:var(--t-1,.8125rem);color:var(--tinta-s)}",
    ".dmreg-form{display:grid;gap:var(--e2,8px)}",
    ".dmreg-fila{display:grid;grid-template-columns:1.2em 1fr 9.5em;gap:var(--e2,8px);align-items:center}",
    ".dmreg-fila i{font:600 var(--t0,.9375rem) var(--disp);font-style:normal;color:var(--tinta-s)}",
    ".dmreg input[type=text],.dmreg textarea{font:inherit;color:inherit;width:100%;border:1.5px solid var(--pizarra-c);border-radius:var(--r-s,4px);padding:.45em .6em;background:var(--papel)}",
    ".dmreg-acc{display:flex;gap:var(--e2,8px);flex-wrap:wrap;align-items:center;margin-top:var(--e3,12px)}",
    ".dmreg-btn{font:600 var(--t0,.9375rem)/1.2 var(--disp);border:1.5px solid var(--pizarra);background:var(--papel);color:var(--tinta);border-radius:var(--r,6px);padding:.6em 1em;cursor:pointer;transition:transform var(--rapido,120ms) var(--ease),background var(--rapido,120ms)}",
    ".dmreg-btn:hover{background:var(--concreto)}",
    ".dmreg-btn:active{transform:translateY(1px)}",
    ".dmreg-btn.prim{background:var(--rojo);border-color:var(--rojo);color:var(--papel)}",
    ".dmreg-btn.prim:hover{background:var(--rojo-o)}",
    ".dmreg-btn[disabled]{opacity:.45;cursor:default}",
    ".dmreg-lnk{border:0;background:none;padding:0;font:inherit;color:var(--azul);text-decoration:underline;cursor:pointer}",
    /* Tira de sellos */
    ".dmreg-tira{display:grid;grid-template-columns:repeat(7,1fr);position:relative;margin:0;padding:0;list-style:none}",
    ".dmreg-tira::before{content:'';position:absolute;left:7%;right:7%;top:19px;height:4px;background:var(--concreto-o)}",
    ".dmreg-tira button{position:relative;border:0;background:none;padding:0 0 var(--e1,4px);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:var(--e1,4px);width:100%;font:600 var(--t-1,.8125rem)/1.15 var(--disp);color:var(--tinta-s);border-radius:var(--r-s,4px)}",
    ".dmreg-tira button[aria-current=true]{color:var(--tinta)}",
    ".dmreg-tira button[aria-current=true]::after{content:'';width:60%;height:3px;background:var(--rojo);margin-top:2px}",
    ".dmreg-tira em{font:400 .72rem/1.1 var(--txt);font-style:normal;color:var(--tinta-s);min-height:1em}",
    ".dmreg-marca{display:block;width:42px;height:42px;background:var(--papel);border-radius:50%}",
    ".dmreg-marca svg{display:block;width:100%;height:100%}",
    ".dmreg-marca.pidio{animation:dmreg-late 1.6s var(--ease-io,ease-in-out) infinite}",
    "@keyframes dmreg-late{50%{transform:scale(1.1)}}",
    /* Detalle del sello */
    ".dmreg-sello{border:1.5px solid var(--concreto-o);border-left:var(--filo,4px) solid var(--pizarra);padding:var(--e4,16px);display:grid;gap:var(--e3,12px)}",
    ".dmreg-sello.sellado{border-left-color:var(--ok)}.dmreg-sello.devuelto{border-left-color:var(--mal)}.dmreg-sello.pidio{border-left-color:var(--alerta)}",
    ".dmreg-sello header{display:flex;align-items:baseline;gap:var(--e3,12px)}",
    ".dmreg-sello header h3{margin:0;font-size:var(--t2,1.25rem)}",
    ".dmreg-pastilla{margin-left:auto;font:600 var(--t-1,.8125rem) var(--disp);padding:.2em .7em;border-radius:99px;background:var(--concreto);color:var(--tinta);white-space:nowrap}",
    ".dmreg-pastilla.sellado{background:var(--ok);color:var(--papel)}.dmreg-pastilla.devuelto{background:var(--mal);color:var(--papel)}.dmreg-pastilla.pidio{background:var(--alerta);color:var(--tinta)}",
    ".dmreg-dato{display:grid;grid-template-columns:6.6em 1fr;gap:var(--e2,8px);font-size:var(--t0,.9375rem)}",
    ".dmreg-dato b{font:600 var(--t-1,.8125rem)/1.5 var(--disp);color:var(--tinta-s)}",
    ".dmreg-rev{list-style:none;margin:0;padding:0;display:grid;gap:var(--e1,4px)}",
    ".dmreg-rev li{display:grid;grid-template-columns:20px 1fr;gap:var(--e2,8px);align-items:start;line-height:1.35}",
    ".dmreg-rev svg{width:18px;height:18px;margin-top:1px}",
    ".dmreg-oculto{position:absolute;left:-999em}",
    ".dmreg-hoja:focus{outline:none}",
    ".dmreg-nota{padding:var(--e3,12px);clip-path:var(--placa);background:var(--concreto);border-left:var(--filo,4px) solid var(--mal)}",
    ".dmreg-nota.ok{border-left-color:var(--ok)}",
    ".dmreg-nota b{display:block;font:600 var(--t-1,.8125rem) var(--disp);color:var(--tinta-s);margin-bottom:2px}",
    ".dmreg-quien{border:0;margin:0;padding:0;min-width:0}",
    ".dmreg-quien legend{font:600 var(--t0,.9375rem) var(--disp);padding:0;margin-bottom:var(--e1,4px)}",
    ".dmreg-quien div{display:flex;flex-wrap:wrap;gap:var(--e2,8px)}",
    ".dmreg-quien label{position:relative;cursor:pointer}",
    ".dmreg-quien input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}",
    ".dmreg-quien span{display:block;border:1.5px solid var(--pizarra-c);border-radius:var(--r,6px);padding:.35em .8em;font:600 var(--t0,.9375rem) var(--disp);line-height:1.2}",
    ".dmreg-quien span small{display:block;font:400 .72rem var(--txt);color:var(--tinta-s)}",
    ".dmreg-quien input:checked+span{background:var(--tinta);border-color:var(--tinta);color:var(--papel)}",
    ".dmreg-quien input:checked+span small{color:var(--vidrio-txt-s)}",
    ".dmreg-quien input:focus-visible+span{outline:3px solid var(--amarillo);outline-offset:2px}",
    ".dmreg-toca{font-size:var(--t-1,.8125rem);color:var(--tinta-s);margin-top:var(--e1,4px)}",
    /* Bitácora */
    ".dmreg-bit ol{list-style:none;margin:0;padding:0;border-left:2px solid var(--concreto-o)}",
    ".dmreg-bit li{display:grid;grid-template-columns:3.2em 1fr;gap:var(--e2,8px);padding:var(--e1,4px) 0 var(--e1,4px) var(--e3,12px);position:relative;line-height:1.35}",
    ".dmreg-bit li::before{content:'';position:absolute;left:-6px;top:.75em;width:10px;height:10px;border-radius:50%;background:var(--pizarra-c);border:2px solid var(--papel)}",
    ".dmreg-bit li.sello::before{background:var(--rojo)}.dmreg-bit li.medicion::before{background:var(--info)}.dmreg-bit li.evidencia::before{background:var(--ok)}",
    ".dmreg-bit time{font:600 var(--t-1,.8125rem)/1.6 var(--disp);font-variant-numeric:tabular-nums;color:var(--tinta-s)}",
    ".dmreg-bit li b{font:600 var(--t-1,.8125rem) var(--disp);color:var(--tinta-s);margin-right:.4em}",
    ".dmreg-anota{display:grid;grid-template-columns:1fr auto;gap:var(--e2,8px);margin-bottom:var(--e3,12px)}",
    ".dmreg-vacio{color:var(--tinta-s)}",
    /* Aviso de respuesta del facilitador */
    ".dmreg-aviso{position:fixed;left:50%;top:var(--e5,24px);transform:translate(-50%,-140%);z-index:calc(var(--z-aviso,80) + 16);background:var(--vidrio-f);color:var(--vidrio-txt);font:600 var(--t1,1.0625rem)/1.3 var(--disp);padding:var(--e3,12px) var(--e5,24px) var(--e3,12px) var(--e4,16px);border-left:6px solid var(--alerta);clip-path:var(--placa);box-shadow:var(--sombra);display:flex;gap:var(--e3,12px);align-items:center;max-width:min(92vw,560px);transition:transform var(--lento,480ms) var(--rebote,ease)}",
    ".dmreg-aviso.ver{transform:translate(-50%,0)}",
    ".dmreg-aviso.ok{border-left-color:var(--ok)}.dmreg-aviso.mal{border-left-color:var(--mal)}",
    ".dmreg-aviso button{font:600 var(--t-1,.8125rem) var(--disp);border:1.5px solid var(--vidrio-borde);background:none;color:inherit;border-radius:var(--r,6px);padding:.35em .7em;cursor:pointer;white-space:nowrap}",
    /* Marca en el botón que abre el registro */
    "[data-dm-reg=abrir][data-dm-reg-estado=devuelto]{box-shadow:inset 0 -3px 0 var(--mal,var(--rojo))}",
    "[data-dm-reg=abrir][data-dm-reg-estado=pidio]{box-shadow:inset 0 -3px 0 var(--alerta,var(--amarillo))}",
    "@media (max-width:560px){.dmreg-gente ul{grid-template-columns:1fr}.dmreg-fila{grid-template-columns:1.2em 1fr}.dmreg-fila input:last-child{grid-column:2}}",
    "@media (prefers-reduced-motion:reduce){.dmreg-marca.pidio{animation:none}}",
    "@media print{.dmreg,.dmreg-aviso{display:none!important}}"
  ].join("\n");
  function estilos() {
    if (document.getElementById("dmreg-css")) return;
    var st = document.createElement("style"); st.id = "dmreg-css"; st.textContent = CSS; document.head.appendChild(st);
    /* Si la página no enlaza css/tokens.css (el sitio actual), se cargan los tokens solo para el panel, sin tocar el resto. */
    var cs = getComputedStyle(document.documentElement);
    if (!cs.getPropertyValue("--vidrio").trim() && window.fetch) {
      fetch(miScript.replace(/js\/registro\.js(\?.*)?$/, "css/tokens.css")).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
        if (!t) return; var s2 = document.createElement("style"); s2.id = "dmreg-tokens";
        s2.textContent = t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\.cifra[^\n]*$/m, "").replace(/:root/g, ".dmreg, .dmreg-aviso");
        document.head.insertBefore(s2, st);
      }).catch(function () {});
    }
  }

  /* Marca redonda de cada estado. Es la misma en la mesa y en el tablero del facilitador. */
  function icono(estado) {
    var c = { sellado: "var(--ok)", pidio: "var(--alerta)", devuelto: "var(--mal)", curso: "var(--tinta)", pendiente: "var(--pizarra-c)" }[estado] || "var(--pizarra-c)";
    var s = '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">';
    if (estado === "sellado") s += '<circle cx="22" cy="22" r="20" fill="' + c + '"/><path d="M13 22.5l6.2 6.2L31.5 16" fill="none" stroke="var(--papel)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (estado === "pidio") s += '<circle cx="22" cy="22" r="19" fill="' + c + '" stroke="var(--tinta)" stroke-width="3"/><path d="M22 11.5v13" stroke="var(--tinta)" stroke-width="4.4" stroke-linecap="round"/><circle cx="22" cy="31.5" r="2.7" fill="var(--tinta)"/>';
    else if (estado === "devuelto") s += '<circle cx="22" cy="22" r="18.5" fill="var(--papel)" stroke="' + c + '" stroke-width="4"/><path d="M14.5 27.5h11a5.2 5.2 0 000-10.4h-9" fill="none" stroke="' + c + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.5 12.6l-4.6 4.5 4.6 4.5" fill="none" stroke="' + c + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (estado === "curso") s += '<circle cx="22" cy="22" r="18.5" fill="var(--papel)" stroke="' + c + '" stroke-width="4"/><circle cx="22" cy="22" r="6" fill="' + c + '"/>';
    else s += '<circle cx="22" cy="22" r="18.5" fill="var(--papel)" stroke="var(--concreto-o)" stroke-width="3.5"/>';
    return s + "</svg>";
  }
  function palomita(ok) {
    return ok === true ? '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="var(--ok)"/><path d="M5.6 10.4l3 3 5.8-6.3" fill="none" stroke="var(--papel)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' :
      ok === false ? '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="var(--mal)"/><path d="M6.6 6.6l6.8 6.8M13.4 6.6l-6.8 6.8" stroke="var(--papel)" stroke-width="2.2" stroke-linecap="round"/></svg>' :
      '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="var(--pizarra-c)" stroke-width="2"/><circle cx="10" cy="10" r="2.6" fill="var(--pizarra-c)"/></svg>';
  }

  function construir() {
    if (ui.el) return; estilos();
    var el = ui.el = document.createElement("div"); el.className = "dmreg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Registro de la mesa");
    el.innerHTML = '<div class="dmreg-velo" data-r="x"></div><section class="dmreg-hoja" tabindex="-1"><header class="dmreg-cab"><div><span class="dmreg-pre">Registro de la mesa</span><h2></h2></div><span class="dmreg-red" aria-live="polite"></span>' +
      '<button class="dmreg-x" data-r="x" aria-label="Cerrar el registro">×</button></header><div class="dmreg-cuerpo"></div></section>';
    document.body.appendChild(el);
    el.addEventListener("click", alClic);
    el.addEventListener("submit", alEnviar);
    el.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); cerrar(); return; }
      if (e.key !== "Tab") return;
      var f = [].slice.call(el.querySelectorAll("button,input,textarea,select,[tabindex]")).filter(function (n) { return !n.disabled && n.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    if (window.DM_SYNC && DM_SYNC.alCambiarEstado) DM_SYNC.alCambiarEstado(function () { if (ui.el.classList.contains("ver")) pintarRed(); });
    el.addEventListener("focusout", function () { setTimeout(function () { if (ui.el.classList.contains("ver")) pintarPanel(false); }, 60); });
  }
  function pintarRed() {
    var st = window.DM_SYNC && DM_SYNC.estado ? DM_SYNC.estado() : null, n = ui.el.querySelector(".dmreg-red");
    n.textContent = !st || !st.activa ? "Guardado en esta laptop. Sin sesión en vivo." : st.red === "en vivo" ? (st.pendiente ? "Enviando al facilitador" : "Guardado y enviado al facilitador") : "Guardado en esta laptop. Se envía al volver la conexión.";
  }
  /* forzar = false: el cambio vino de fuera (sincronización, otra pestaña). Si están escribiendo, no se repinta para no borrarles el texto. */
  function pintarPanel(forzar) {
    var r = reg(), el = ui.el, S = sellos(), exp = explicaron(), h = "";
    var foco = document.activeElement && el.contains(document.activeElement) ? document.activeElement : null, fid = foco && foco.getAttribute("data-foco");
    if (forzar === false && foco && foco.type === "text" && (foco.value || foco.form.getAttribute("data-f") === "gente")) return;
    el.querySelector(".dmreg-cab h2").textContent = r.mesa.nombre; pintarRed();
    /* Personas */
    h += '<section class="dmreg-gente"><h3>Quiénes están en la mesa<small>' + (r.mesa.personas.length ? r.mesa.personas.length + " personas" : "") + "</small></h3>";
    if (ui.editando || !r.mesa.personas.length) {
      h += '<form class="dmreg-form" data-f="gente"><p class="dmreg-vacio">Escriban el nombre y la planta de cada quien. Con eso el registro sabe quién explicó cada sello.</p>';
      for (var i = 0; i < 4; i++) { var p = r.mesa.personas[i] || {}; h += '<div class="dmreg-fila"><i>' + (i + 1) + '</i><input type="text" name="n' + i + '" data-foco="n' + i + '" value="' + esc(p.nombre || "") + '" placeholder="Nombre" maxlength="40" aria-label="Nombre de la persona ' + (i + 1) + '" autocomplete="off"><input type="text" name="p' + i + '" data-foco="p' + i + '" value="' + esc(p.planta || "") + '" placeholder="Planta" maxlength="40" list="dmreg-plantas" aria-label="Planta de la persona ' + (i + 1) + '" autocomplete="off"></div>'; }
      h += '<datalist id="dmreg-plantas">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<option value="Planta ' + n + '">'; }).join("") + '</datalist><div class="dmreg-acc"><button class="dmreg-btn prim">Guardar las personas</button>' + (r.mesa.personas.length ? '<button type="button" class="dmreg-btn" data-r="no-editar">Cancelar</button>' : "") + "</div></form>";
    } else {
      h += "<ul>" + r.mesa.personas.map(function (p) { var n = (exp[p.id] || []).filter(function (x) { return r.sellos[x].estado === "sellado"; }).length; return "<li><b>" + esc(p.nombre) + "</b><span>" + esc(p.planta || "Sin planta") + (n ? ". Explicó " + n + (n === 1 ? " sello" : " sellos") : "") + "</span></li>"; }).join("") + '</ul><div class="dmreg-acc"><button class="dmreg-lnk" data-r="editar">Cambiar las personas</button></div>';
    }
    h += "</section>";
    /* Tira de los siete sellos */
    var listos = S.filter(function (s) { return s.estado === "sellado"; }).length;
    h += '<section><h3>Los siete sellos<small>' + listos + " de 7 sellados</small></h3><ol class=\"dmreg-tira\">" + S.map(function (s) {
      return '<li><button data-r="sello" data-id="' + s.id + '" data-foco="s-' + s.id + '" aria-current="' + (ui.sello === s.id) + '" aria-label="' + esc(s.nombre + ": " + s.estadoTxt) + '"><span class="dmreg-marca ' + s.estado + '">' + icono(s.estado) + "</span>" + esc(s.corto) + "<em>" + (s.estado === "sellado" ? esc(s.explicaNombre) : "") + "</em></button></li>";
    }).join("") + "</ol></section>";
    /* Detalle del sello elegido */
    var s = S.filter(function (x) { return x.id === ui.sello; })[0] || S[0], sug = sugerirExplica(s.id);
    h += '<section class="dmreg-sello ' + s.estado + '"><header><h3>Sello de ' + esc(s.de) + '</h3><span class="dmreg-pastilla ' + s.estado + '">' + s.estadoTxt + "</span></header>";
    if (s.estado === "devuelto" && s.resp) h += '<div class="dmreg-nota" role="status"><b>Regresó con nota de ' + esc(s.resp.por) + ", " + hora(s.resp.t) + "</b>" + esc(s.resp.nota || "Sin nota escrita. Pregunten al facilitador qué falta.") + "</div>";
    if (s.estado === "sellado" && s.resp) h += '<div class="dmreg-nota ok" role="status"><b>Sellado por ' + esc(s.resp.por) + " a las " + hora(s.resp.t) + "</b>" + (s.explicaNombre ? "Lo explicó " + esc(s.explicaNombre) + "." : "") + (s.resp.nota ? " " + esc(s.resp.nota) : "") + "</div>";
    h += '<p class="dmreg-dato"><b>Entregan</b><span>' + esc(s.entrega) + "</span></p>";
    if (s.revisiones.length) h += '<div class="dmreg-dato"><b>Se revisa solo</b><ul class="dmreg-rev">' + s.revisiones.map(function (v) { return "<li>" + palomita(v.ok) + "<span>" + esc(v.txt) + '<span class="dmreg-oculto">' + (v.ok === true ? " cumple" : v.ok === false ? " falta" : "") + "</span></span></li>"; }).join("") + "</ul></div>";
    h += '<p class="dmreg-dato"><b>Les van a preguntar</b><span>' + esc(s.corrobora) + "</span></p>";
    if (s.estado !== "sellado") {
      if (!r.mesa.personas.length) h += '<p class="dmreg-vacio">Para pedir el sello, primero escriban quiénes están en la mesa.</p>';
      else {
        var marca = s.explica && s.estado !== "curso" && s.estado !== "pendiente" ? s.explica : (ui.elige && ui.eligeSello === s.id ? ui.elige : sug ? sug.id : "");
        h += '<form data-f="pedir" data-id="' + s.id + '"><fieldset class="dmreg-quien"><legend>¿Quién lo explica?</legend><div>' + r.mesa.personas.map(function (p) {
          var n = (exp[p.id] || []).filter(function (x) { return x !== s.id; }).length;
          return '<label><input type="radio" name="explica" value="' + p.id + '" data-foco="e-' + p.id + '"' + (marca === p.id ? " checked" : "") + "><span>" + esc(p.nombre) + "<small>" + (n ? "ya explicó " + n : "aún no explica") + "</small></span></label>";
        }).join("") + "</div>" + (sug && sug.explicados === 0 ? '<p class="dmreg-toca">Le toca a ' + esc(sug.nombre) + ": todavía no explica ningún sello.</p>" : sug ? '<p class="dmreg-toca">Todos ya explicaron uno. Sigue ' + esc(sug.nombre) + ".</p>" : "") + "</fieldset>";
        h += '<div class="dmreg-acc">';
        if (s.estado === "pidio") h += '<span><b>Esperando al facilitador.</b> Lo pidieron ' + hace(s.pedido) + '.</span><button class="dmreg-btn" data-foco="pedir">Cambiar quién lo explica</button><button type="button" class="dmreg-lnk" data-r="retirar" data-id="' + s.id + '">Retirar la petición</button>';
        else h += '<button class="dmreg-btn prim" data-foco="pedir">' + (s.estado === "devuelto" ? "Volver a pedir el sello de " : "Pedir el sello de ") + esc(s.de) + "</button>";
        h += "</div></form>";
      }
    }
    h += "</section>";
    /* Bitácora */
    var B = r.bitacora.slice(-40).reverse();
    h += '<section class="dmreg-bit"><h3>Bitácora<small>' + (r.bitacora.length + r.recortadas) + ' registros</small></h3><form class="dmreg-anota" data-f="nota"><input type="text" data-foco="nota" maxlength="240" placeholder="Anoten una decisión o un hecho" aria-label="Nota para la bitácora" autocomplete="off"><button class="dmreg-btn">Anotar</button></form>' +
      (B.length ? "<ol>" + B.map(function (e) { return '<li class="' + esc(e.tipo) + '"><time datetime="' + new Date(e.t).toISOString() + '">' + hora(e.t) + "</time><span><b>" + esc(TIPOS[e.tipo] || e.tipo) + "</b>" + esc(texto(e)) + "</span></li>"; }).join("") + "</ol>" : '<p class="dmreg-vacio">Aquí queda todo lo que deciden, miden y encuentran, con su hora.</p>') + "</section>";
    el.querySelector(".dmreg-cuerpo").innerHTML = h;
    if (foco) { var n = fid && el.querySelector('[data-foco="' + fid + '"]'); (n || el.querySelector(".dmreg-hoja")).focus(); }
  }
  function alClic(e) {
    var b = e.target.closest("[data-r]"); if (!b) { var rad = e.target.closest('input[name="explica"]'); if (rad) { ui.elige = rad.value; ui.eligeSello = rad.form.getAttribute("data-id"); } return; }
    var a = b.getAttribute("data-r");
    if (a === "x") cerrar();
    else if (a === "editar") { ui.editando = true; pintarPanel(true); var i = ui.el.querySelector('[name="n0"]'); if (i) i.focus(); }
    else if (a === "no-editar") { ui.editando = false; pintarPanel(true); }
    else if (a === "sello") { ui.sello = b.getAttribute("data-id"); pintarPanel(true); }
    else if (a === "retirar") { retirarSello(b.getAttribute("data-id")); pintarPanel(true); }
  }
  function alEnviar(e) {
    var f = e.target, t = f.getAttribute("data-f"); e.preventDefault();
    if (t === "gente") {
      var l = [], prev = reg().mesa.personas;
      for (var i = 0; i < 4; i++) { var n = f.elements["n" + i].value.trim(); if (n) l.push({ id: (prev[i] || {}).id, nombre: n, planta: f.elements["p" + i].value.trim() }); }
      if (!l.length) { f.elements.n0.focus(); return; }
      ui.editando = false; definirMesa({ personas: l });
    } else if (t === "pedir") {
      var c = f.querySelector('input[name="explica"]:checked'); if (!c) { var p = f.querySelector('input[name="explica"]'); if (p) p.focus(); return; }
      ui.elige = null; pedirSello(f.getAttribute("data-id"), { explica: c.value });
    } else if (t === "nota") {
      var inp = f.querySelector("input"), v = inp.value.trim(); if (!v) { inp.focus(); return; }
      inp.value = ""; evento("nota", { txt: v });
    }
    pintarPanel(true);
  }
  function abrir(id) {
    construir(); reg(); if (selloDe(id)) ui.sello = selloDe(id);
    ui.abridor = document.activeElement; ui.el.classList.add("ver"); void ui.el.offsetWidth; ui.el.classList.add("dentro");
    pintarPanel(true); var x = ui.el.querySelector(".dmreg-x"); if (x) x.focus();
    pintarAbridores();
  }
  function cerrar() {
    if (!ui.el || !ui.el.classList.contains("ver")) return;
    ui.el.classList.remove("dentro"); var el = ui.el;
    setTimeout(function () { if (!el.classList.contains("dentro")) el.classList.remove("ver"); }, 320);
    if (ui.abridor && ui.abridor.focus) try { ui.abridor.focus(); } catch (e) {}
  }
  var avisoT = null;
  function aviso(t, clase, conBoton) {
    estilos();
    var a = document.querySelector(".dmreg-aviso"); if (!a) { a = document.createElement("div"); a.className = "dmreg-aviso"; a.setAttribute("role", "status"); document.body.appendChild(a); }
    a.className = "dmreg-aviso " + (clase || ""); a.innerHTML = "<span></span>" + (conBoton ? '<button type="button">Ver el registro</button>' : ""); a.firstChild.textContent = t;
    var b = a.querySelector("button"); if (b) b.onclick = function () { a.classList.remove("ver"); abrir(); };
    void a.offsetWidth; a.classList.add("ver"); clearTimeout(avisoT); avisoT = setTimeout(function () { a.classList.remove("ver"); }, conBoton ? 9000 : 5000);
  }
  /* Botones de la página que abren el registro: data-dm-reg="abrir". La cuenta de sellos va en data-dm-reg="cuenta". */
  function pintarAbridores() {
    var cu = document.querySelectorAll('[data-dm-reg="cuenta"]'), ab = document.querySelectorAll('[data-dm-reg="abrir"]'); if (!cu.length && !ab.length) return;
    var r = reg(), n = 0, est = ""; estilos();
    ORDEN.forEach(function (id) { var s = r.sellos[id].estado; if (s === "sellado") n++; if (s === "devuelto") est = "devuelto"; else if (s === "pidio" && !est) est = "pidio"; });
    [].forEach.call(cu, function (c) { c.textContent = n + " de 7"; });
    [].forEach.call(ab, function (b) { if (est) b.setAttribute("data-dm-reg-estado", est); else b.removeAttribute("data-dm-reg-estado"); });
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('[data-dm-reg="abrir"]'); if (b) { e.preventDefault(); abrir(b.getAttribute("data-dm-sello") || ""); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { reg(); pintarAbridores(); }); else setTimeout(function () { reg(); pintarAbridores(); }, 0);

  var API = {
    SELLOS: ORDEN.slice(), NOMBRES: NOMBRE, CORTOS: CORTO, DE: DE, ESTADOS: ESTADOS, TIPOS: TIPOS, BASE: BASE,
    config: config, declarar: declarar, alCambiar: alCambiar,
    mesa: mesa, definirMesa: definirMesa, explicaron: explicaron, sugerirExplica: sugerirExplica,
    evento: evento, medicion: medicion, bitacora: bitacora, texto: texto,
    avance: avance, evidencias: evidencias, registrarEv: registrarEv,
    sellos: sellos, etapa: etapa, pedirSello: pedirSello, retirarSello: retirarSello, revisiones: revisiones, recibir: recibir, carpeta: carpeta, delFac: delFac, recibirFac: recibirFac,
    observar: observar, sincronizar: sincronizar, laboratorio: lab, paraSync: paraSync, exportar: exportar, adoptar: adoptar, reiniciar: reiniciar,
    abrir: abrir, cerrar: cerrar, aviso: aviso, icono: icono, palomita: palomita, hora: hora, hace: hace, slug: slug
  };
  window.DM_REG = API;
})();
