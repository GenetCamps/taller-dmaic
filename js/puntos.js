/* Puntos de Green y Black (los de Yellow están en js/evaluacion.js). Función pura: sale del registro de la mesa y de su laboratorio.
   La usan la planta, el registro y el tablero del facilitador, así que las tres partes ven el mismo número.
   Son 100 puntos y premian lo demostrado: juntar datos antes de decidir, decidir con ellos, medir, preguntarle a Beto y leer los análisis.
   En el laboratorio cuenta la primera respuesta (lab[caso].prim, lo anota js/laboratorio.js). */
(function () {
  "use strict";
  /* Preguntas que tiene cada herramienta. Si cambian en privado/, se cambian aquí. */
  var LAB = {
    green: [["tf", "Datos de la planta", 10], ["pic", "Pictograma", 3], ["des", "Desgaste del plato", 3], ["doe", "Análisis del experimento", 5]],
    black: [["doe", "Diseñar un experimento", 8], ["ak", "Los siete pasos", 20]]
  };
  function nObj(o) { return Object.keys(o || {}).length; }
  function suma(o) { return Object.keys(o || {}).reduce(function (a, k) { var v = o[k]; return a + (Array.isArray(v) ? v.length : +v || 0); }, 0); }
  function empiezan(av, p) { return Object.keys(av).filter(function (k) { return k.indexOf(p) === 0; }); }
  function parte(id, nombre, vale, van, de, nota) { var f = de ? Math.min(1, van / de) : 0; return { id: id, nombre: nombre, vale: vale, van: van, de: de, puntos: Math.round(vale * f), nota: nota || "" }; }
  function primeras(lab, caso, k) { var p = (((lab || {})[caso] || {}).prim || {})[k] || {}, l = Object.keys(p); return { dadas: l.length, bien: l.filter(function (x) { return p[x]; }).length }; }
  function laboratorio(lab, caso, vale) {
    var bien = 0, de = 0; LAB[caso].forEach(function (x) { de += x[2]; bien += Math.min(x[2], primeras(lab, caso, x[0]).bien); });
    return parte("lab", "Laboratorio, a la primera", vale, bien, de, "respuestas");
  }
  function hechas(l) { return l.filter(function (x) { return x[1]; }).length; }

  function green(reg, lab) {
    var av = reg.avance || {}, n = function (k) { return av["green." + k]; }, t = n("total") || { escenas: 13, datos: 130, entregas: 13 };
    var decs = empiezan(av, "green.dec:"), reales = decs.filter(function (k) { return av[k] === "como el equipo real"; }).length;
    var betos = empiezan(av, "green.beto:").filter(function (k) { return av[k] === "pregunta"; }).length;
    var med = (reg.bitacora || []).filter(function (b) { return b.tipo === "medicion"; }).length;
    var haz = [["Vieron el ciclo completo de la máquina", (n("ciclos") || 0) >= 1], ["Abrieron la vista por dentro", !!n("rayosx")], ["Visitaron 3 máquinas o más", nObj(n("vistas")) >= 3], ["Predijeron la temperatura antes de medir", !!n("prediccion_termica")],
      ["Registraron 6 mediciones o más", med >= 6], ["Hicieron el estudio de medición", !!n("msa")], ["Predijeron el pictograma antes de verlo", !!n("prediccion_picto")], ["Midieron el plato en metrología", !!n("cmm")],
      ["Ordenaron las corridas del experimento", !!n("doe_orden")], ["Corrieron 8 corridas o más", (n("doe_corridas") || 0) >= 8], ["Compararon el óptimo contra lo observado", !!n("doe_optimo")], ["Abrieron el plan de control", !!n("control")]];
    return [parte("dec", "Decisiones como el equipo real", 26, reales, t.escenas, "decisiones"), parte("datos", "Datos juntados en la planta", 20, suma(n("juntados")), t.datos, "datos"), parte("beto", "A Beto le preguntaron en vez de resolverle", 13, betos, t.escenas, "pláticas"),
      parte("entregas", "Entregables escritos o en papel", 13, suma(n("entregadas")), t.entregas, "entregables"), Object.assign(parte("haz", "Trabajo en la planta", 12, hechas(haz), haz.length, "actividades"), { lista: haz }), laboratorio(lab, "green", 16)];
  }
  function black(reg, lab) {
    var s = (reg.avance || {}).black || {}, x = s.exp || {}, v = s.vistos || {}, f = s.finanzas || {}, her = s.herramientas || [], d = s.decisiones || {}, t = s.total || { escenas: 12, datos: 114 };
    var reales = Object.keys(d).filter(function (k) { return d[k].ok; }).length, betos = Object.keys(s.beto || {}).filter(function (k) { return s.beto[k] === "pregunta"; }).length;
    var haz = [["Abrieron la matriz de pérdidas", her.indexOf("perdidas") >= 0], ["Vieron el ciclo de la espumadora A", !!v.maquina], ["Visitaron las 5 estaciones", nObj(s.estaciones) >= 5], ["Abrieron el molde en corte", !!v.molde], ["Hicieron el estudio de medición", (x.mse || 0) >= 15],
      ["Pagaron las 16 corridas antes de concluir", (x.pagadas || 0) >= 16], ["Encontraron un ajuste y vieron lo que cuesta", !!(v.compromiso || v.optimo)], ["Revisaron la detección y las 5 preguntas", !!f.control], ["Defendieron el beneficio separando duro y virtual", f.bc === "ambos"]];
    return [parte("dec", "Decisiones como el equipo real", 24, reales, t.escenas, "decisiones"), parte("datos", "Datos juntados en la planta", 20, suma(s.hechos), t.datos, "datos"), parte("beto", "A Beto le preguntaron en vez de resolverle", 12, betos, t.escenas, "pláticas"),
      Object.assign(parte("haz", "Trabajo en la planta", 18, hechas(haz), haz.length, "actividades"), { lista: haz }), parte("her", "Herramientas dominadas", 10, her.length, 6, "herramientas"), laboratorio(lab, "black", 16)];
  }
  function calcular(reg, lab) {
    var F = { green: green, black: black }[reg && reg.caso]; if (!F) return null;
    var p = F(reg, lab); return { total: p.reduce(function (a, x) { return a + x.puntos; }, 0), max: 100, partes: p };
  }
  window.DM_PUNTOS = { calcular: calcular, primeras: primeras, LAB: LAB };
})();
