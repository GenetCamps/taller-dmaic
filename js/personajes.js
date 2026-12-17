/* Personajes vectoriales, mismo estilo que el cuaderno: cabeza redonda, ojos de punto, camisa de color.
   personaje(pid, {cuerpo:'busto'|'completo', expr:'neutral'|'preocupado'|'serio', mira:-1..1}) → string SVG (<g>). */
(function () {
  var C = window.DM_CASO;

  function oscurecer(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    f = f == null ? 0.8 : f;
    return "rgb(" + Math.round(r * f) + "," + Math.round(g * f) + "," + Math.round(b * f) + ")";
  }

  function pelo(L, capa) {
    var c = L.pelo, s = "";
    switch (L.peinado) {
      case "largo":
        if (capa === "atras") s = '<path d="M50 78 Q48 30 100 28 Q152 30 150 78 L156 150 Q130 162 100 160 Q70 162 44 150 Z" fill="' + c + '"/>';
        else s = '<path d="M54 82 Q52 34 100 32 Q148 34 146 82 Q132 56 104 54 Q86 66 60 70 Z" fill="' + c + '"/>';
        break;
      case "chongo":
        if (capa === "atras") s = '<circle cx="100" cy="30" r="20" fill="' + c + '"/>';
        else s = '<path d="M55 80 Q54 36 100 34 Q146 36 145 80 Q140 58 100 56 Q62 58 55 80 Z" fill="' + c + '"/>';
        break;
      case "canoso":
        if (capa !== "atras") s = '<path d="M54 86 Q52 46 72 40 Q78 52 100 50 Q122 52 128 40 Q148 46 146 86 Q140 66 128 62 L72 62 Q60 66 54 86 Z" fill="' + c + '"/>';
        break;
      case "corto_f":
        if (capa === "atras") s = '<path d="M52 80 Q50 32 100 30 Q150 32 148 80 L150 118 Q140 124 132 116 L68 116 Q60 124 50 118 Z" fill="' + c + '"/>';
        else s = '<path d="M54 82 Q54 34 100 32 Q146 34 146 82 Q128 52 92 56 Q70 60 54 82 Z" fill="' + c + '"/>';
        break;
      default:
        if (capa !== "atras") s = '<path d="M54 82 Q52 34 100 32 Q148 34 146 82 Q140 58 120 56 Q100 50 82 56 Q62 60 54 82 Z" fill="' + c + '"/>';
    }
    return s;
  }

  function cejas(expr) {
    if (expr === "preocupado") return '<path d="M72 64 L88 60" /><path d="M128 64 L112 60" />';
    if (expr === "serio") return '<path d="M72 60 L88 64" /><path d="M128 60 L112 64" />';
    return '<path d="M72 62 Q80 58 88 62" /><path d="M112 62 Q120 58 128 62" />';
  }

  function personaje(pid, o) {
    o = o || {};
    var P = C.personajes[pid]; if (!P) return "";
    var L = P.look, ex = L.extras || [], expr = o.expr || "neutral", mira = o.mira || 0;
    var completo = o.cuerpo === "completo";
    var camisa = L.camisa, saco = ex.indexOf("saco") >= 0;
    var dx = mira * 5;
    var s = '<g class="pj" data-pj="' + pid + '">';
    // Piernas (solo cuerpo completo)
    if (completo) {
      s += '<g class="piernas"><rect x="66" y="250" width="30" height="130" rx="8" fill="#2E3440"/><rect x="104" y="250" width="30" height="130" rx="8" fill="#2E3440"/>' +
        '<rect x="58" y="372" width="42" height="16" rx="7" fill="#1E232B"/><rect x="100" y="372" width="42" height="16" rx="7" fill="#1E232B"/></g>';
    }
    // Brazos
    var manga = saco ? oscurecer(camisa, 0.95) : camisa;
    s += '<g class="brazo izq"><path d="M40 150 Q22 190 28 250 L48 252 Q50 200 62 168 Z" fill="' + manga + '"/><circle cx="38" cy="256" r="11" fill="' + L.piel + '"/></g>';
    s += '<g class="brazo der"><path d="M160 150 Q178 190 172 250 L152 252 Q150 200 138 168 Z" fill="' + manga + '"/><circle cx="162" cy="256" r="11" fill="' + L.piel + '"/></g>';
    // Torso
    if (saco) {
      s += '<path d="M36 160 Q40 128 100 124 Q160 128 164 160 L160 262 L40 262 Z" fill="' + camisa + '"/>' +
        '<path d="M84 126 L100 170 L116 126 Z" fill="#F4F6F8"/>' +
        (ex.indexOf("corbata") >= 0 ? '<path d="M96 134 L104 134 L108 176 L100 188 L92 176 Z" fill="' + (L.corbata || "#C8282E") + '"/>' : "") +
        '<path d="M84 126 L98 178 L76 150 Z" fill="' + oscurecer(camisa, 0.82) + '"/><path d="M116 126 L102 178 L124 150 Z" fill="' + oscurecer(camisa, 0.82) + '"/>';
    } else {
      s += '<path d="M36 160 Q40 128 100 124 Q160 128 164 160 L160 262 L40 262 Z" fill="' + camisa + '"/>' +
        '<path d="M86 126 Q100 142 114 126" fill="none" stroke="' + oscurecer(camisa, 0.75) + '" stroke-width="4" stroke-linecap="round"/>';
    }
    // Volumen: sombra en el costado derecho y luz en el hombro izquierdo
    s += '<path d="M128 130 Q158 136 164 160 L160 262 L136 262 Q146 200 128 130 Z" fill="#0E1217" opacity=".12"/>' +
      '<path d="M44 150 Q52 132 80 127 Q60 140 54 162 Z" fill="#fff" opacity=".13"/>';
    if (o.gafete !== false) s += '<rect x="118" y="168" width="22" height="28" rx="3" fill="#fff" opacity=".9"/><rect x="121" y="172" width="16" height="6" fill="' + oscurecer(camisa, 0.7) + '"/>';
    // Cuello y cabeza
    s += '<rect x="88" y="108" width="24" height="24" rx="8" fill="' + oscurecer(L.piel, 0.9) + '"/><path d="M88 116 Q100 126 112 116 L112 122 Q100 130 88 122 Z" fill="' + oscurecer(L.piel, 0.74) + '" opacity=".55"/>';
    s += '<g transform="translate(' + dx + ',0)"><g class="cabeza">';
    s += pelo(L, "atras");
    s += '<circle cx="54" cy="86" r="9" fill="' + oscurecer(L.piel, 0.92) + '"/><circle cx="146" cy="86" r="9" fill="' + oscurecer(L.piel, 0.92) + '"/>';
    s += '<circle cx="100" cy="80" r="46" fill="' + L.piel + '"/>';
    s += '<ellipse cx="72" cy="96" rx="8" ry="5" fill="#E0605A" opacity=".16"/><ellipse cx="128" cy="96" rx="8" ry="5" fill="#E0605A" opacity=".16"/>';
    s += pelo(L, "frente");
    s += '<g class="cejas" fill="none" stroke="' + oscurecer(L.pelo === "#B9BCC2" ? "#777777" : L.pelo, 0.9) + '" stroke-width="3.2" stroke-linecap="round">' + cejas(expr) + '</g>';
    s += '<g class="ojos" fill="#1E232B"><circle cx="82" cy="76" r="4.6"/><circle cx="118" cy="76" r="4.6"/><circle cx="83.6" cy="74.4" r="1.4" fill="#fff"/><circle cx="119.6" cy="74.4" r="1.4" fill="#fff"/></g>';
    if (ex.indexOf("lentes") >= 0) s += '<g fill="none" stroke="#2A2F38" stroke-width="2.6"><circle cx="82" cy="77" r="12"/><circle cx="118" cy="77" r="12"/><path d="M94 77 L106 77"/></g>';
    s += '<path d="M100 82 Q97 92 100 96" fill="none" stroke="' + oscurecer(L.piel, 0.75) + '" stroke-width="2.4" stroke-linecap="round"/>';
    if (ex.indexOf("bigote") >= 0) s += '<path d="M84 104 Q92 98 100 102 Q108 98 116 104 Q108 108 100 105 Q92 108 84 104 Z" fill="' + oscurecer(L.pelo, 1) + '"/>';
    var bocaC = expr === "preocupado" ? "M88 110 Q100 104 112 110" : (expr === "serio" ? "M89 108 L111 108" : "M86 106 Q100 116 114 106");
    s += '<path class="boca boca-c" d="' + bocaC + '" fill="none" stroke="#7A2E2E" stroke-width="3.2" stroke-linecap="round"/>';
    s += '<ellipse class="boca boca-a" cx="100" cy="108" rx="9" ry="6.5" fill="#6B2424"/>';
    if (expr === "preocupado") s += '<path class="sudor" d="M140 58 Q146 68 146 72 A6 6 0 0 1 134 72 Q134 68 140 58 Z" fill="#8FC8F0" stroke="#5A9CCB" stroke-width="1.2"/>';
    if (ex.indexOf("gorra") >= 0) s += '<path d="M52 66 Q54 30 100 30 Q146 30 148 66 Z" fill="#2B5FA6"/><path d="M120 62 Q158 60 168 70 L122 70 Z" fill="#214C86"/><rect x="92" y="38" width="16" height="10" rx="2" fill="#fff" opacity=".85"/>';
    if (ex.indexOf("casco") >= 0) s += '<path d="M48 70 Q50 24 100 24 Q150 24 152 70 Z" fill="#F3C318"/><rect x="42" y="64" width="116" height="10" rx="5" fill="#E2B10C"/><path d="M98 26 L102 26 L104 64 L96 64 Z" fill="#E2B10C"/>';
    s += '</g></g></g>';
    return s;
  }

  /* Pieza DP-220 (panel de puerta) vista de frente. bubble: true dibuja la burbuja junto a la manija. */
  function panel(o) {
    o = o || {};
    var s = '<g class="dp220"><path d="M10 10 L150 4 Q164 4 166 18 L176 196 Q176 210 162 210 L18 214 Q6 214 6 200 Z" fill="#3A404A"/>' +
      '<path d="M14 18 L150 12 L152 70 L16 76 Z" fill="#4A515C"/><path d="M16 96 L156 90" stroke="#2C3139" stroke-width="2" stroke-dasharray="6 5"/>' +
      '<rect x="98" y="138" width="54" height="24" rx="10" fill="#22262D"/><rect x="108" y="145" width="34" height="9" rx="4" fill="#5A626E"/>';
    if (o.burbuja) s += '<ellipse cx="94" cy="170" rx="9" ry="6" fill="#59616D" stroke="#7B8592" stroke-width="1.5"/><ellipse cx="91" cy="168" rx="3" ry="2" fill="#9AA3AE"/>';
    return s + '</g>';
  }

  window.DM_ARTE = { personaje: personaje, panel: panel, oscurecer: oscurecer };
})();
