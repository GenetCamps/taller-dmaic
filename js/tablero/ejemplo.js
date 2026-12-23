/* Sala y seguimiento de ejemplo para conocer el tablero sin tener mesas conectadas.
   Todo es inventado (nombres, plantas y avances) y vive solo en este navegador: una sesión local llamada «ejemplo-sala»
   y un seguimiento marcado como ejemplo. Caso Yellow, que es ficticio. */
(function () {
  "use strict";
  var D = window.DM_TAB, SY = window.DM_SYNC, RG = window.DM_REG, TB = window.DM_TB, AL = window.DM_ALMACEN, MIN = 60000, DIA = 86400000;
  var SALA = [
    ["Mesa 1", [["Karla", "Planta 1"], ["Luis", "Planta 1"], ["Mariana", "Planta 2"], ["Jorge", "Planta 3"]]],
    ["Mesa 2", [["Sofía", "Planta 4"], ["Iván", "Planta 5"], ["Paola", "Planta 4"], ["Hugo", "Planta 6"]]],
    ["Mesa 3", [["Daniela", "Planta 7"], ["Raúl", "Planta 8"], ["Fernanda", "Planta 7"], ["Óscar", "Planta 2"]]]
  ];
  var CATALOGO = { E01: "Queja del cliente", E02: "Pareto de scrap por centro", E03: "Pareto de defectos en L2", E04: "Pareto de burbuja por parte", E05: "Croquis del defecto", E06: "Ficha técnica del adhesivo", E07: "Bitácora de temperatura", E08: "Hoja de verificación", E09: "ODS-L2-014, instrucción de operación", E10: "Orden de trabajo OT 4471" };
  var REV = {
    llamada: ["Aislaron el material sospechoso", "Respondieron al cliente en 24 horas", "No buscaron culpable"],
    junta: ["Separaron hechos de opiniones", "Cada tarjeta quedó en su columna", "El problema está escrito como hecho, sin causa"],
    gemba: ["8 de 11 puntos de la planta observados", "Los 7 hallazgos están en la bitácora", "Cronometraron el carrito en los dos turnos", "3 entrevistas sin buscar culpable"]
  };

  function registro(nombre, gente, ahora, plan) {
    var personas = gente.map(function (g, i) { return { id: "p" + (i + 1), nombre: g[0], planta: g[1] }; }), sellos = {}, bit = [], n = 0;
    function ev(min, tipo, sello, d) { bit.push({ n: ++n, t: ahora - min * MIN, tipo: tipo, sello: sello, d: d }); }
    RG.SELLOS.forEach(function (id) {
      var p = plan.sellos[id] || { estado: id === plan.etapa ? "curso" : "pendiente" }, per = personas[p.quien == null ? 0 : p.quien], malas = p.malas || [];
      var s = sellos[id] = { estado: p.estado, explica: p.quien == null ? "" : per.id, explicaNombre: p.quien == null ? "" : per.nombre, intento: p.estado === "pendiente" || p.estado === "curso" ? 0 : 1, pedido: p.pidio ? ahora - p.pidio * MIN : 0, resp: null,
        rev: (REV[id] || []).map(function (t, i) { return { txt: t, ok: malas.indexOf(i) < 0 }; }), hist: [], mov: ahora - (p.pidio || 0) * MIN };
      if (p.pidio) { s.hist.push({ t: s.pedido, accion: "pidio", explica: per.nombre, n: 1 }); ev(p.pidio, "sello", id, { id: id, accion: "pidio", explica: per.nombre }); }
      if (p.estado === "sellado" || p.estado === "devuelto") {
        var acc = p.estado === "sellado" ? "sellar" : "devolver";
        s.resp = { accion: acc, nota: p.nota || "", por: "Facilitador", t: ahora - p.resp * MIN, n: 1, explica: per.id };
        s.hist.push({ t: s.resp.t, accion: acc, por: "Facilitador", nota: p.nota || "", n: 1 }); ev(p.resp, "sello", id, { id: id, accion: acc, por: "Facilitador", nota: p.nota || "", explica: per.nombre });
      }
    });
    plan.bitacora.forEach(function (b) { ev(b[0], b[1], b[2], b[3]); });
    bit.sort(function (a, b) { return a.t - b.t; }).forEach(function (e, i) { e.n = i + 1; });
    return { esquema: 1, caso: "yellow", mesa: { nombre: nombre, personas: personas }, etapa: plan.etapa, sellos: sellos,
      textos: RG.SELLOS.map(function (id) { return { id: id, nombre: RG.NOMBRES[id], corto: RG.CORTOS[id], de: RG.DE[id], entrega: RG.BASE[id].entrega, corrobora: RG.BASE[id].corrobora }; }),
      bitacora: bit, recortadas: 0, avance: {}, evidencias: plan.evidencias, catalogo: CATALOGO, alertas: plan.alertas || [], ahora: plan.ahora, puntos: plan.puntos || null, actualizado: ahora - plan.hace * MIN };
  }
  function planes() {
    return [
      { etapa: "dm", hace: 1, ahora: "Arma el Pareto en cascada", evidencias: ["E01", "E02", "E03", "E05", "E06", "E07", "E09", "E10"], puntos: { total: 34, max: 100, evidencia: 8, final: "" },
        sellos: { llamada: { estado: "sellado", quien: 0, pidio: 74, resp: 71 }, junta: { estado: "sellado", quien: 1, pidio: 49, resp: 46 }, gemba: { estado: "sellado", quien: 2, pidio: 9, resp: 6 } },
        bitacora: [[82, "decision", "llamada", { txt: "Contención: aislar el lote en bodega y revisar al 100% antes de embarcar" }], [80, "nota", "llamada", { txt: "Primero necesitamos saber qué cambió y desde cuándo" }], [70, "etapa", "junta", { a: "junta" }],
          [58, "decision", "junta", { txt: "El lote 4512 quedó como opinión: nadie lo ha comparado" }], [44, "etapa", "gemba", { a: "gemba" }], [40, "medicion", "gemba", { instrumento: "Cronómetro", objetivo: "Carrito entre estación 30 y 50, 2.º turno", valor: 8.4, unidad: "min", quien: "Mariana" }],
          [37, "medicion", "gemba", { instrumento: "Cronómetro", objetivo: "Carrito entre estación 30 y 50, 1.er turno", valor: 1.2, unidad: "min", quien: "Jorge" }], [33, "hallazgo", "gemba", { txt: "El termómetro de la estación 50 marca 29 °C" }], [30, "evidencia", "gemba", { codigo: "E07", titulo: CATALOGO.E07 }],
          [27, "entrevista", "gemba", { con: "Lupita", pregunta: "¿Desde cuándo está apagado el extractor?" }], [24, "hallazgo", "gemba", { txt: "El extractor tiene la OT 4471 abierta" }], [21, "evidencia", "gemba", { codigo: "E10", titulo: CATALOGO.E10 }],
          [17, "hallazgo", "gemba", { txt: "La ODS pide reposar de 5 a 8 minutos y no habla de temperatura" }], [5, "etapa", "dm", { a: "dm" }]] },
      { etapa: "gemba", hace: 2, ahora: "Espera tu sello de Gemba", evidencias: ["E01", "E05", "E06", "E07", "E09"], puntos: { total: 22, max: 100, evidencia: 5, final: "" },
        sellos: { llamada: { estado: "sellado", quien: 0, pidio: 76, resp: 72 }, junta: { estado: "sellado", quien: 1, pidio: 47, resp: 43 }, gemba: { estado: "pidio", quien: 2, pidio: 3, malas: [2] } },
        bitacora: [[81, "decision", "llamada", { txt: "Contención: detener el embarque y avisar al cliente hoy" }], [68, "etapa", "junta", { a: "junta" }], [55, "decision", "junta", { txt: "Lo de Beto es opinión. El defecto ya estaba antes de que llegara" }], [41, "etapa", "gemba", { a: "gemba" }],
          [36, "hallazgo", "gemba", { txt: "La pared del reposo no tiene reloj ni temporizador" }], [31, "medicion", "gemba", { instrumento: "Cronómetro", objetivo: "Carrito entre estación 30 y 50, 2.º turno", valor: 7.6, unidad: "min", quien: "Paola" }], [28, "evidencia", "gemba", { codigo: "E06", titulo: CATALOGO.E06 }],
          [22, "entrevista", "gemba", { con: "Marcos", pregunta: "¿Cuánto esperan los carritos antes de laminar?" }], [16, "medicion", "gemba", { instrumento: "Termómetro", objetivo: "Estación 50", valor: 28.9, unidad: "°C", quien: "Hugo" }], [12, "hallazgo", "gemba", { txt: "El tambo del adhesivo nuevo está junto a la ficha del anterior" }],
          [8, "entrevista", "gemba", { con: "Ana", pregunta: "¿Qué cambió en las últimas cinco semanas?" }]] },
      { etapa: "junta", hace: 4, ahora: "Corrige la junta", evidencias: ["E01", "E05"], puntos: { total: 9, max: 100, evidencia: 2, final: "" }, alertas: [{ n: "alto", t: "Una pregunta de culpa en la junta" }],
        sellos: { llamada: { estado: "sellado", quien: 0, pidio: 73, resp: 70 }, junta: { estado: "devuelto", quien: 1, pidio: 18, resp: 14, malas: [2], nota: "Escribieron el problema con la causa dentro. Reescríbanlo como hecho y con número." } },
        bitacora: [[80, "decision", "llamada", { txt: "Contención: aislar el material y responder al cliente" }], [66, "etapa", "junta", { a: "junta" }], [52, "decision", "junta", { txt: "Problema: la burbuja sale porque Beto lamina mal" }], [30, "nota", "junta", { txt: "Falta separar lo que vimos de lo que nos contaron" }]] }
    ];
  }

  /* ---------- Sala de ejemplo ---------- */
  function sala() {
    var ahora = Date.now(), S = { s: "ejemplo-sala", c: "dmaic-yb", o: "daimay", m: "local", r: "", t: "" }, dir = "v1/" + S.o + "/" + S.c + "/" + S.s, LOC = SY._probar.LOC, P = planes();
    SY.detenerAdmin(); D.cerrarHoja();
    return Promise.all(SALA.map(function (m, i) {
      var reg = registro(m[0], m[1], ahora, P[i]);
      return LOC.escribir(dir + "/equipos/" + SY.slug(m[0]) + ".json", { esquema: 1, equipo: m[0], etapa: reg.etapa, actualizado: reg.actualizado, estado: {}, caso: "yellow", registro: reg, ejemplo: true });
    })).then(function () { return LOC.escribir(dir + "/sesion.json", { esquema: 1, organizacion: S.o, curso: S.c, sesion: S.s, creada: ahora, entregas: {}, respuestas: {}, ejemplo: true }); })
      .then(function () {
        return AL.escribir("sala/" + S.o + "/" + S.c + "/" + S.s + "/facilitador", { esquema: 1, caso: "yellow", etapa: "gemba", etapas: { llamada: { inicio: ahora - 106 * MIN, fin: ahora - 84 * MIN }, junta: { inicio: ahora - 84 * MIN, fin: ahora - 53 * MIN }, gemba: { inicio: ahora - 53 * MIN } },
          pruebas: { clave: "", personas: {} }, fotos: {}, actualizado: ahora, ejemplo: true });
      }).then(function () { SY.configurar(S, "admin"); return D.conectar(); })
      .then(function () { return AL.leer("1x1/_lista"); }).then(function (l) { if (!l || !(l.personas || []).length) return seguimiento(true); })
      .then(function () { D.aviso("Sala de ejemplo. Los nombres y los avances son inventados."); });
  }

  /* ---------- Seguimiento de ejemplo: 12 personas en el día 18 ---------- */
  function foto(titulo, tono) {
    var c = document.createElement("canvas"), x = c.getContext("2d"), cs = getComputedStyle(document.documentElement), v = function (n) { return cs.getPropertyValue(n).trim() || "gray"; };
    c.width = 640; c.height = 420; x.fillStyle = v("--concreto"); x.fillRect(0, 0, 640, 420); x.fillStyle = v("--concreto-o"); x.fillRect(0, 300, 640, 120);
    x.fillStyle = v("--pizarra"); x.fillRect(70, 150, 230, 150); x.fillStyle = v("--pizarra-c"); x.fillRect(340, 190, 220, 110); x.fillStyle = v(tono || "--rojo"); x.fillRect(110, 110, 70, 40); x.fillRect(400, 215, 100, 26);
    x.fillStyle = v("--papel"); x.fillRect(96, 176, 178, 54); x.strokeStyle = v("--tinta"); x.lineWidth = 6; x.strokeRect(70, 150, 230, 150);
    x.fillStyle = v("--tinta"); x.font = "600 26px Bahnschrift, 'Segoe UI', sans-serif"; x.fillText(titulo, 28, 46); x.font = "400 18px 'Segoe UI', sans-serif"; x.fillText("Foto de ejemplo", 28, 74);
    var d = c.toDataURL("image/jpeg", 0.6); return { img: d, kb: Math.round(d.length * 0.75 / 1024), t: Date.now() };
  }
  function seguimiento(callado) {
    var ahora = Date.now(), inicio = TB.hoyISO(new Date(ahora - 17 * DIA)), personas = [], tareas = [], k = 0;
    var TXT = {
      problema: { que: "Paros por cambio de rollo en la laminadora", donde: "Estación 50 de la línea 2", cuanto: "42 minutos por turno" },
      hechos: { hechos: "El rollo nuevo se trae desde la bodega, a 60 metros.\nNo hay rollo preparado junto a la máquina.\nEl cambio lo hace una sola persona.", quien: "Con la operadora del 2.º turno" },
      causa: { causa: "No hay un punto de reabasto junto a la estación ni señal para pedir el rollo antes de que se acabe.", prueba: "Cronometramos 10 cambios: 7 minutos de 11 son de caminar por el rollo." },
      resultado: { antes: "42", despues: "16", unidad: "min por turno", control: "Carro con dos rollos junto a la estación y tarjeta que avisa cuando queda uno." }
    };
    /* Por persona: cuántas entregas aprobadas, en qué estado va la siguiente y hace cuántos días la mandó. */
    var GUION = [[4, "", 2], [2, "enviada", 1], [2, "", 9], [3, "", 3], [2, "devuelta", 4], [3, "enviada", 0], [1, "", 11], [4, "", 5], [2, "enviada", 2], [3, "", 6], [2, "", 8], [3, "devuelta", 1]];
    SALA.forEach(function (m) { m[1].forEach(function (g) {
      var p = { id: "ej" + ("0" + (k + 1)).slice(-2), nombre: g[0], planta: g[1], mesa: m[0], caso: "yellow" }, a = TB.avanceNuevo(p, inicio), G = GUION[k], resp = { tipo: "dm-1x1-resp", esquema: 1, persona: p.id, entregas: {}, actualizado: ahora, ejemplo: true };
      TB.ENTREGAS.forEach(function (x, i) {
        var e = a.entregas[x.id], env = ahora - (G[2] + (G[0] - i) * 3) * DIA;
        if (i < G[0]) { e.datos = TXT[x.id]; e.estado = "enviada"; e.v = 1; e.enviada = env; if (x.id === "hechos" || x.id === "resultado") e.fotos = [foto(x.n, i % 2 ? "--rojo" : "--amarillo")]; resp.entregas[x.id] = { accion: "aprobar", nota: "", por: "Facilitador", t: env + DIA / 3, v: 1 }; }
        else if (i === G[0] && G[1]) { e.datos = TXT[x.id]; e.estado = "enviada"; e.v = 1; e.enviada = ahora - G[2] * DIA - 3 * 3600000; e.fotos = [foto(x.n, "--rojo")]; if (x.fotos > 1 && k % 2) e.fotos.push(foto("Otra vista", "--amarillo"));
          if (G[1] === "devuelta") resp.entregas[x.id] = { accion: "pedir", nota: "La foto no deja ver el dato. Toma una de cerca, con la medida a la vista.", por: "Facilitador", t: ahora - G[2] * DIA, v: 1 }; }
      });
      a.ejemplo = true; a.actualizado = ahora; personas.push(p); k++;
      tareas.push(AL.escribir("1x1/" + p.id + "/avance", a), AL.escribir("1x1/" + p.id + "/respuesta", resp));
    }); });
    tareas.push(AL.escribir("1x1/_lista", { esquema: 1, inicio: inicio, personas: personas, actualizado: ahora, ejemplo: true }));
    return Promise.all(tareas).then(function () { if (D.seg) return D.seg.cargar(); }).then(function () { if (!callado) D.aviso("Seguimiento de ejemplo. Los nombres y los avances son inventados."); });
  }
  /* Quita solo lo que este archivo creó y marcó como ejemplo. */
  function quitarSeguimiento() {
    return AL.listar("1x1/").then(function (ks) {
      return Promise.all(ks.map(function (k) { return AL.leer(k).then(function (v) { if (v && v.ejemplo) return AL.borrar(k); }); }));
    }).then(function () { D.cerrarHoja(); if (D.seg) return D.seg.cargar(); });
  }

  D.accion("ejemplo", function () { sala(); });
  D.accion("ejemplo-1x1", function () { seguimiento(); });
  D.accion("quitar-ejemplo-1x1", function () { quitarSeguimiento(); });
  D.ejemplo = { sala: sala, seguimiento: seguimiento, quitarSeguimiento: quitarSeguimiento };
})();
