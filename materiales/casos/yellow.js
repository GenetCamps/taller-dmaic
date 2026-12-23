/* Caja Yellow: La burbuja del DP-220.
   Aquí vive solo lo que es de la caja de papel y no está en el sitio: qué personajes se actúan, cómo son las
   piezas de cartón, las fórmulas de la hoja personal. Los textos del caso (evidencias, personajes, finales y
   lo que dispara cada final) se leen de ../datos/*.js y ../js/evaluacion.js al abrir la página, para que la
   caja nunca se desfase de la pantalla. */
window.DM_CAJA.registrar("yellow", {
  nivel: "Yellow",
  letra: "y",
  titulo: "La burbuja del DP-220",
  corto: "DP-220",
  antes: "El taller anterior imprimía cerca de 470 páginas carta y 33 A3.",   // contra qué se compara esta caja, en la portada
  fuentes: ["../datos/caso.js", "../datos/dialogos.js", "../js/evaluacion.js"],
  opcionales: ["../datos/guia_facilitador.js"],   // horario y tarjetas de cada etapa para la hoja del facilitador

  /* Tarjetas para actuar: quién, qué cuenta a cualquiera («abre») y qué solo dice con confianza («calla»).
     Cada entrada es el id de un item de DM_DIALOGOS.personajes[id].items. Con «item/linea» se elige la frase. */
  actuar: [
    { id: "rosa", saludo: "rosa_hola2", abre: ["r_ods", "r_temp", "r_beto"], calla: ["r_carrito/rosa_carr2", "r_capac", "r_extr"], prueba: "r_carrito" },
    { id: "donchuy", abre: ["c_temp", "c_adh", "c_ref"], calla: ["c_ot", "c_apagan"], prueba: "c_ot" },
    { id: "paty", abre: ["p_ods", "p_ficha", "p_reloj"], calla: ["p_copia", "p_cc"], prueba: "p_copia" },
    { id: "lupita", abre: ["l_insp", "l_burb", "l_turno"], calla: ["l_muestra", "l_crono"], prueba: "l_muestra" }
  ],

  /* Piezas de cartón para comparar el criterio de dos personas. d es el diámetro de la burbuja en mm;
     x, y la ubican en el dibujo. La muestra límite decide: más grande que el límite es NOK. */
  piezas: {
    nombre: "DP-220",
    dibujo: "panel",
    defecto: "burbuja en el vinil",
    corto: "Burbuja",
    unidad: "mm",
    limite: 2.5,
    referencias: [1.5, 2.5, 4],
    lista: [
      { id: "A", d: 3.0, x: 43, y: 41 },
      { id: "B", d: 0 },
      { id: "C", d: 7.0, x: 40, y: 44 },
      { id: "D", d: 2.0, x: 47, y: 38 },
      { id: "E", d: 4.5, x: 34, y: 45 },
      { id: "F", d: 1.2, x: 45, y: 46 }
    ]
  },

  /* Fichas para barajar: el reparto de la prueba exacta de Fisher en chico. */
  fichas: { total: 20, marcadas: 8, grupo: 10, marcada: "manchadas", limpia: "buenas" },

  finalBueno: ["C8"],

  /* Qué sale de la caja en cada etapa (ids de los sellos). Las tarjetas de evidencia no van aquí:
     las dice la guía del facilitador, etapa por etapa. */
  sale: {
    llamada: ["Hoja personal, para la prueba inicial"],
    junta: ["Tablero, del lado del 1x1"],
    gemba: ["Tarjetas para actuar, antes de entrevistar en la pantalla"],
    dm: ["Las 6 piezas DP-220", "La muestra límite, hasta el segundo intento"],
    analyze: ["Tablero, del lado del Ishikawa", "Las 20 fichas"],
    ic: [],
    cierre: ["Sobre sellado y el final que se ganó la mesa", "Hoja personal, para la prueba final"]
  },

  /* Qué entrega la mesa en cada sello, en pocas palabras (los ids son los del contrato). */
  sellos: {
    llamada: "Contener sin culpar",
    junta: "Hechos y opiniones",
    gemba: "Ir, ver y preguntar",
    dm: "Foco, meta y medición",
    analyze: "Causa con evidencia",
    ic: "Piloto con criterio",
    cierre: "A3 y compromiso"
  },

  prueba: { preguntas: 10, opciones: ["a", "b", "c", "d"], meta: 8 },

  /* Fórmulas de la hoja personal. Salen del cuaderno (p. 33), sin los números del caso para no adelantar resultados. */
  formulas: [
    { fase: "D", titulo: "Pareto", lineas: ["% de la razón = USD de la razón ÷ USD total × 100", "% acumulado = suma de los % hasta esa razón"], nota: "El 80% marca el foco." },
    { fase: "D", titulo: "Pérdida al año", lineas: ["USD del periodo × (250 ÷ días hábiles del periodo)"], nota: "250 días hábiles por año." },
    { fase: "M", titulo: "Promedio", lineas: ["x̄ = suma de los datos ÷ n"], nota: "Con su unidad, su n y su periodo." },
    { fase: "M", titulo: "Kappa", lineas: ["Po = coincidencias ÷ total", "Pe = pA × pB + (1 − pA) × (1 − pB)", "κ = (Po − Pe) ÷ (1 − Pe)"], nota: "κ de 0.75 o más: el dato sirve." },
    { fase: "A", titulo: "Proporción y reducción", lineas: ["% = defectos ÷ piezas × 100", "Reducción = (antes − después) ÷ antes"], nota: "" },
    { fase: "A", titulo: "Valor p (Fisher)", lineas: ["p = probabilidad de ver una diferencia así solo por suerte"], nota: "p menor a 0.05: la diferencia se confirma." },
    { fase: "I", titulo: "Pugh ponderado", lineas: ["Total % = (costo + tiempo + 3 × efectividad + facilidad) ÷ 30"], nota: "La efectividad vale triple." },
    { fase: "C", titulo: "Beneficio y B/C", lineas: ["Beneficio al año = (base − después) × 50 semanas", "B/C = beneficio ÷ costo"], nota: "Se valida con Finanzas." },
    { fase: "C", titulo: "Reducción del kaizen", lineas: ["% = 1 − (promedio después ÷ base)"], nota: "Mínimo 8 semanas de control." }
  ],

  /* Convierte los datos del sitio al modelo de la caja (ver LEEME.md). */
  armar: function (cfg) {
    var C = window.DM_CASO, D = window.DM_DIALOGOS, EV = window.DM_EVAL;
    if (!C || !C.evidencias) throw new Error("No se pudo leer datos/caso.js");
    var m = { aviso: C.meta && C.meta.aviso, evidencias: [], actuar: [], finales: [] };

    Object.keys(C.evidencias).forEach(function (k) {
      var e = C.evidencias[k];
      m.evidencias.push({ codigo: k, titulo: e.titulo, origen: e.origen, texto: e.texto });
    });

    function sinNombre(hecho) {            // «Rosa: el carrito espera…» queda como «El carrito espera…»
      var t = String(hecho).replace(/^[^:]{1,14}:\s+/, "");
      return t.charAt(0).toUpperCase() + t.slice(1);
    }
    (cfg.actuar || []).forEach(function (a) {
      var pj = C.personajes[a.id], dg = D && D.personajes && D.personajes[a.id];
      if (!pj || !dg) return;
      function item(ref) { var id = ref.split("/")[0]; return (dg.items || []).filter(function (x) { return x.id === id; })[0]; }
      function linea(ref) {
        var it = item(ref), lid = ref.split("/")[1]; if (!it) return null;
        var l = (it.t || []).filter(function (x) { return x.id === lid; })[0] || (it.t || [])[0];
        return { texto: l ? l.t : sinNombre(it.hecho), ev: it.ev || null };
      }
      var sal = (dg.saludo || []).filter(function (x) { return x.id === a.saludo; })[0] || (dg.saludo || [])[0];
      var pr = item(a.prueba || "");
      m.actuar.push({
        id: a.id, nombre: pj.nombre, rol: pj.rol, genero: pj.genero,
        saludo: sal && sal.t,
        abre: a.abre.map(function (r) { var it = item(r); return it ? { texto: sinNombre(it.hecho), ev: it.ev || null } : null; }).filter(Boolean),
        calla: a.calla.map(linea).filter(Boolean),
        seAbre: ((dg.reaccion || {}).tranquiliza || [])[0] && dg.reaccion.tranquiliza[0].t,
        seCierra: (dg.cerrado || [])[0] && dg.cerrado[0].t,
        prueba: pr && pr.fuente && pr.fuente.t
      });
    });

    /* Qué dispara cada final: se le pregunta a las mismas reglas que usa el tablero (DM_EVAL.ruta). */
    var sondas = [
      { flags: { culpa: 1 } }, { flags: { vinil: 1 } }, { contencion: ["insp100"] },
      { causa: { decisiones: { medicion: "sinmsa" } } }, { pilotoDecision: "marcha" }, { pilotoDecision: "escalar" },
      { causa: { decisiones: { control: "semana" } } }, { causa: { decisiones: { control: "spc", correctiva: "ods" } } }
    ];
    var dispara = {}, orden = [];
    if (EV && EV.ruta) {
      sondas.forEach(function (s) {
        try { var r = EV.ruta(s).razones[0]; if (r && !dispara[r[0]]) { dispara[r[0]] = r[1]; orden.push(r[0]); } } catch (e) { /* sin regla */ }
      });
    }
    Object.keys(C.consecuencias || {}).forEach(function (k) {
      var f = C.consecuencias[k];
      m.finales.push({ codigo: k, titulo: f.titulo, texto: f.texto, bueno: (cfg.finalBueno || []).indexOf(k) >= 0, dispara: dispara[k] || "" });
    });
    m.ordenFinales = orden;

    /* Horario y tarjetas nuevas de cada etapa, tal como los dice la guía del facilitador (si está cargada). */
    var G = window.DM_GUIA && window.DM_GUIA.yellow, vistas = {};
    m.ruta = ((G && G.etapas) || []).map(function (e) {
      var nuevas = [];
      (e.evidencia || []).join(" ").replace(/E[0-9][0-9]/g, function (c) { if (!vistas[c]) { vistas[c] = 1; nuevas.push(c); } return c; });
      return { id: e.sello || e.id, nombre: e.nombre, inicio: e.inicio, fin: e.fin, tarjetas: nuevas.sort() };
    });
    return m;
  }
});
