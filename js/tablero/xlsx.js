/* Libro de Excel (.xlsx) sin librerías. Expone window.DM_XLSX.
   Un .xlsx es un ZIP con XML en UTF-8, así que Excel lo abre sin avisos y con los acentos bien.
   Aquí se escribe lo mínimo: hojas con encabezado fijo y filtro, textos, números y fechas con hora.

   DM_XLSX.libro([{ nombre: "Sellos", columnas: [{ t: "Mesa", w: 14 }, { t: "Hora", w: 18 }], filas: [["Mesa 1", new Date()]] }]) → Blob
   Cada celda puede ser texto, número, Date, true/false o null. */
(function () {
  "use strict";
  var TIPO = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  var enc = new TextEncoder(), TABLA = null;

  function crc32(b) {
    if (!TABLA) { TABLA = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TABLA[n] = c >>> 0; } }
    var r = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) r = TABLA[(r ^ b[i]) & 255] ^ (r >>> 8);
    return (r ^ 0xFFFFFFFF) >>> 0;
  }
  /* ZIP sin compresión (método 0): basta para archivos de este tamaño y no necesita nada más. */
  function zip(archivos) {
    var partes = [], central = [], pos = 0, d = new Date();
    var fch = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), hr = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    archivos.forEach(function (a) {
      var nom = enc.encode(a.nombre), dat = typeof a.datos === "string" ? enc.encode(a.datos) : a.datos, c = crc32(dat);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, hr, true); h.setUint16(12, fch, true);
      h.setUint32(14, c, true); h.setUint32(18, dat.length, true); h.setUint32(22, dat.length, true); h.setUint16(26, nom.length, true); h.setUint16(28, 0, true);
      partes.push(new Uint8Array(h.buffer), nom, dat);
      var k = new DataView(new ArrayBuffer(46));
      k.setUint32(0, 0x02014b50, true); k.setUint16(4, 20, true); k.setUint16(6, 20, true); k.setUint16(8, 0x0800, true); k.setUint16(10, 0, true); k.setUint16(12, hr, true); k.setUint16(14, fch, true);
      k.setUint32(16, c, true); k.setUint32(20, dat.length, true); k.setUint32(24, dat.length, true); k.setUint16(28, nom.length, true); k.setUint32(42, pos, true);
      central.push(new Uint8Array(k.buffer), nom);
      pos += 30 + nom.length + dat.length;
    });
    var tam = central.reduce(function (s, x) { return s + x.length; }, 0), f = new DataView(new ArrayBuffer(22));
    f.setUint32(0, 0x06054b50, true); f.setUint16(8, archivos.length, true); f.setUint16(10, archivos.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
    return new Blob(partes.concat(central, [new Uint8Array(f.buffer)]), { type: TIPO });
  }

  function x(s) { return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function col(i) { var s = ""; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function serie(d) { return (d.getTime() - d.getTimezoneOffset() * 60000) / 86400000 + 25569; }
  function celda(v, ref, estilo) {
    if (v == null || v === "") return "";
    if (v instanceof Date) return isNaN(v) ? "" : '<c r="' + ref + '" s="2"><v>' + serie(v).toFixed(9) + "</v></c>";
    if (typeof v === "number" && isFinite(v)) return '<c r="' + ref + '"' + (estilo ? ' s="' + estilo + '"' : "") + "><v>" + v + "</v></c>";
    if (typeof v === "boolean") v = v ? "Sí" : "No";
    var t = String(v); if (t.length > 32000) t = t.slice(0, 32000);
    return '<c r="' + ref + '" t="inlineStr" s="' + (estilo || 3) + '"><is><t xml:space="preserve">' + x(t) + "</t></is></c>";
  }
  function hoja(h) {
    var cols = h.columnas || [], filas = h.filas || [], n = Math.max(cols.length, 1);
    var s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>' +
      "<cols>" + cols.map(function (c, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.w || 16) + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>";
    s += '<row r="1" ht="22" customHeight="1">' + cols.map(function (c, i) { return celda(c.t, col(i) + "1", 1); }).join("") + "</row>";
    filas.forEach(function (f, r) { s += '<row r="' + (r + 2) + '">' + f.map(function (v, i) { return celda(v, col(i) + (r + 2)); }).join("") + "</row>"; });
    s += "</sheetData>" + (cols.length ? '<autoFilter ref="A1:' + col(n - 1) + (filas.length + 1) + '"/>' : "") + '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape"/></worksheet>';
    return s;
  }
  function nombreHoja(t, usados) {
    var n = String(t || "Hoja").replace(/[\[\]:*?\/\\]/g, " ").trim().slice(0, 31) || "Hoja", b = n, k = 2;
    while (usados[n.toLowerCase()]) n = b.slice(0, 28) + " " + (k++);
    usados[n.toLowerCase()] = 1; return n;
  }
  var ESTILOS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd\\ hh:mm"/></numFmts>' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F2630"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function libro(hojas) {
    var usados = {}, nombres = hojas.map(function (h) { return nombreHoja(h.nombre, usados); }), C = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var arch = [
      { nombre: "[Content_Types].xml", datos: C + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        hojas.map(function (h, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + "</Types>" },
      { nombre: "_rels/.rels", datos: C + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nombre: "xl/workbook.xml", datos: C + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' +
        nombres.map(function (n, i) { return '<sheet name="' + x(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets></workbook>" },
      { nombre: "xl/_rels/workbook.xml.rels", datos: C + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        hojas.map(function (h, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
        '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nombre: "xl/styles.xml", datos: ESTILOS }
    ];
    hojas.forEach(function (h, i) { arch.push({ nombre: "xl/worksheets/sheet" + (i + 1) + ".xml", datos: hoja(h) }); });
    return zip(arch);
  }
  window.DM_XLSX = { libro: libro, zip: zip, crc32: crc32, TIPO: TIPO };
})();
