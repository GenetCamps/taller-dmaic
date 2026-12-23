/* Piezas comunes del tablero del facilitador (tablero.html) y de la página de la persona (mi1x1.html).
   Expone window.DM_TB: utilidades, fotos reducidas, descargas y la definición del seguimiento 1x1 en planta. */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function slug(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function hora(t) { try { return new Date(t).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false }); } catch (e) { return ""; } }
  function fecha(t) { try { return new Date(t).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }
  function fechaHora(t) { return t ? fecha(t) + ", " + hora(t) : ""; }
  function hace(t, ahora) {
    var s = Math.max(0, Math.round(((ahora || Date.now()) - t) / 1000));
    return s < 50 ? "hace un momento" : s < 3600 ? "hace " + Math.max(1, Math.round(s / 60)) + " min" : s < 86400 ? "hace " + Math.round(s / 3600) + " h" : "hace " + Math.round(s / 86400) + " días";
  }
  function b64u(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function deB64u(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return JSON.parse(decodeURIComponent(escape(atob(s)))); }
  function hoyISO(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function deISO(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }

  /* Marca de estado (la misma que pinta js/registro.js): sellado, pidio, devuelto, curso o pendiente. Colores solo de tokens. */
  function icono(estado) {
    var c = { sellado: "var(--ok)", pidio: "var(--alerta)", devuelto: "var(--mal)", curso: "var(--tinta)" }[estado] || "var(--pizarra-c)", s = '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">';
    if (estado === "sellado") s += '<circle cx="22" cy="22" r="20" fill="' + c + '"/><path d="M13 22.5l6.2 6.2L31.5 16" fill="none" stroke="var(--papel)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (estado === "pidio") s += '<circle cx="22" cy="22" r="19" fill="' + c + '" stroke="var(--tinta)" stroke-width="3"/><path d="M22 11.5v13" stroke="var(--tinta)" stroke-width="4.4" stroke-linecap="round"/><circle cx="22" cy="31.5" r="2.7" fill="var(--tinta)"/>';
    else if (estado === "devuelto") s += '<circle cx="22" cy="22" r="18.5" fill="var(--papel)" stroke="' + c + '" stroke-width="4"/><path d="M14.5 27.5h11a5.2 5.2 0 000-10.4h-9" fill="none" stroke="' + c + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.5 12.6l-4.6 4.5 4.6 4.5" fill="none" stroke="' + c + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (estado === "curso") s += '<circle cx="22" cy="22" r="18.5" fill="var(--papel)" stroke="' + c + '" stroke-width="4"/><circle cx="22" cy="22" r="6" fill="' + c + '"/>';
    else s += '<circle cx="22" cy="22" r="18.5" fill="var(--papel)" stroke="var(--concreto-o)" stroke-width="3.5"/>';
    return s + "</svg>";
  }

  /* Descarga un archivo generado en la página. No sale nada a internet: es un enlace a un Blob local. */
  function descargar(nombre, contenido, tipo) {
    var blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo || "application/octet-stream" });
    var a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 800);
    DM_TB.ultimaDescarga = { nombre: nombre, blob: blob, t: Date.now() };
    return blob;
  }
  function leerTexto(archivo) { return new Promise(function (ok, mal) { var r = new FileReader(); r.onload = function () { ok(String(r.result)); }; r.onerror = function () { mal(r.error); }; r.readAsText(archivo); }); }

  /* Foto reducida: lado mayor de 960 px y JPEG de peso pequeño (60 KB como tope por defecto). Devuelve { img (data URL), kb, w, h }. */
  function reducirFoto(archivo, o) {
    o = o || {}; var lado = o.lado || 960, tope = (o.kb || 60) * 1024;
    return new Promise(function (ok, mal) {
      var url = typeof archivo === "string" ? archivo : URL.createObjectURL(archivo), im = new Image();
      im.onload = function () {
        try {
          var k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
          var c = document.createElement("canvas"), q = 0.72, d = "";
          for (var i = 0; i < 7; i++) {
            c.width = w; c.height = h; c.getContext("2d").drawImage(im, 0, 0, w, h);
            d = c.toDataURL("image/jpeg", q);
            if (d.length * 0.75 <= tope) break;
            if (q > 0.46) q -= 0.1; else { w = Math.round(w * 0.82); h = Math.round(h * 0.82); }
          }
          if (typeof archivo !== "string") URL.revokeObjectURL(url);
          ok({ img: d, kb: Math.round(d.length * 0.75 / 1024), w: w, h: h });
        } catch (e) { mal(e); }
      };
      im.onerror = function () { mal(new Error("No se pudo leer la imagen")); };
      im.src = url;
    });
  }

  /* ---------- Seguimiento 1x1 en planta: las cuatro entregas ---------- */
  var ENTREGAS = [
    { id: "problema", n: "Problema", largo: "El problema elegido", dia: 5, pide: "Qué pasa, dónde y cuánto. Un problema de su estación, no del mundo.",
      campos: [{ id: "que", n: "¿Qué problema eligieron?", tipo: "area", req: true }, { id: "donde", n: "¿En qué estación o línea ocurre?", tipo: "txt", req: true }, { id: "cuanto", n: "¿Cuánto es hoy? Piezas, minutos o pesos", tipo: "txt" }], fotos: 1, fotoReq: false },
    { id: "hechos", n: "Hechos con foto", largo: "Los hechos con foto", dia: 12, pide: "Lo que vieron en el lugar, con foto. Hechos, no opiniones.",
      campos: [{ id: "hechos", n: "Hechos que observaron en el lugar. Uno por línea", tipo: "area", req: true }, { id: "quien", n: "¿Con quién hicieron el 1x1?", tipo: "txt" }], fotos: 2, fotoReq: true },
    { id: "causa", n: "Causa probada", largo: "La causa probada", dia: 21, pide: "La causa y la prueba que la sostiene. Una causa sin prueba es una opinión.",
      campos: [{ id: "causa", n: "¿Cuál es la causa?", tipo: "area", req: true }, { id: "prueba", n: "¿Cómo la probaron? Con qué dato", tipo: "area", req: true }], fotos: 2, fotoReq: false },
    { id: "resultado", n: "Resultado a 30 días", largo: "El resultado a 30 días", dia: 30, pide: "El antes y el después con el mismo indicador, y qué quedó para que no regrese.",
      campos: [{ id: "antes", n: "Antes", tipo: "txt", req: true, corto: true }, { id: "despues", n: "Después", tipo: "txt", req: true, corto: true }, { id: "unidad", n: "Unidad", tipo: "txt", corto: true }, { id: "control", n: "¿Qué quedó para que no regrese?", tipo: "area", req: true }], fotos: 2, fotoReq: false }
  ];
  var ESTADO_1X1 = { borrador: "Sin enviar", enviada: "Espera visto bueno", aprobada: "Aprobada", devuelta: "Pide más evidencia" };
  var DIAS = 30;
  function idPersona(nombre, planta) { return slug(nombre) + (planta ? "-" + slug(planta) : ""); }
  function avanceNuevo(p, inicio) {
    var e = {}; ENTREGAS.forEach(function (x) { e[x.id] = { datos: {}, fotos: [], estado: "borrador", v: 0, enviada: 0, resp: null }; });
    return { tipo: "dm-1x1", esquema: 1, persona: { id: p.id || idPersona(p.nombre, p.planta), nombre: p.nombre || "", planta: p.planta || "", mesa: p.mesa || "", caso: p.caso || "yellow" }, inicio: inicio || hoyISO(), entregas: e, actualizado: Date.now() };
  }
  function avanceNormal(a) {
    a.entregas = a.entregas || {};
    ENTREGAS.forEach(function (x) { var e = a.entregas[x.id] = a.entregas[x.id] || {}; e.datos = e.datos || {}; e.fotos = e.fotos || []; e.estado = ESTADO_1X1[e.estado] ? e.estado : "borrador"; e.v = e.v || 0; e.enviada = e.enviada || 0; e.resp = e.resp || null; });
    return a;
  }
  /* Día del seguimiento: el día de la sala es el día 1. */
  function diaDe(inicio, ahora) { var d = deISO(inicio); if (!d) return 0; var h = ahora ? new Date(ahora) : new Date(); h = new Date(h.getFullYear(), h.getMonth(), h.getDate()); return Math.floor((h - d) / 86400000) + 1; }
  /* Estado efectivo de una entrega: toma la respuesta del facilitador si corresponde a la versión enviada. */
  function estadoEntrega(e, resp) {
    var r = resp || e.resp;
    if (e.estado === "enviada" && r && r.v === e.v) return r.accion === "aprobar" ? "aprobada" : "devuelta";
    return e.estado;
  }
  /* Resumen de una persona para el tablero: estado por entrega, si espera visto bueno y cuántos días lleva sin entregar. */
  function resumen1x1(a, resps, ahora) {
    a = avanceNormal(a); resps = resps || {}; ahora = ahora || Date.now();
    var dia = diaDe(a.inicio, ahora), celdas = [], espera = null, ultima = 0, hechas = 0, atraso = null;
    ENTREGAS.forEach(function (x) {
      var e = a.entregas[x.id], est = estadoEntrega(e, resps[x.id]);
      if (e.enviada > ultima) ultima = e.enviada;
      if (est === "aprobada") hechas++;
      if (est === "enviada" && !espera) espera = x.id;
      var tarde = (est === "borrador" || est === "devuelta") && dia > x.dia;
      if (tarde && !atraso) atraso = x.id;
      celdas.push({ id: x.id, estado: est, tarde: tarde, e: e });
    });
    var base = ultima || (deISO(a.inicio) ? deISO(a.inicio).getTime() : ahora), sin = Math.max(0, Math.floor((ahora - base) / 86400000));
    var pend = celdas.filter(function (c) { return c.estado === "devuelta"; })[0];
    var txt = hechas === 4 ? "Cerrado" : espera ? "Espera tu visto bueno" : pend ? "Le pediste más evidencia" : atraso ? "Sin entrega hace " + sin + (sin === 1 ? " día" : " días") : "";
    return { dia: dia, celdas: celdas, espera: espera, hechas: hechas, atraso: atraso, sin: sin, texto: txt, clase: hechas === 4 ? "ok" : espera ? "espera" : atraso ? "mal" : pend ? "nota" : "" };
  }

  window.DM_TB = { esc: esc, slug: slug, $: $, $$: $$, hora: hora, fecha: fecha, fechaHora: fechaHora, hace: hace, b64u: b64u, deB64u: deB64u, hoyISO: hoyISO, deISO: deISO,
    icono: icono, descargar: descargar, leerTexto: leerTexto, reducirFoto: reducirFoto, ultimaDescarga: null,
    ENTREGAS: ENTREGAS, ESTADO_1X1: ESTADO_1X1, DIAS: DIAS, idPersona: idPersona, avanceNuevo: avanceNuevo, avanceNormal: avanceNormal, diaDe: diaDe, estadoEntrega: estadoEntrega, resumen1x1: resumen1x1 };
})();
