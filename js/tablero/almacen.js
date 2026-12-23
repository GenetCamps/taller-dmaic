/* Almacén intercambiable para el seguimiento en planta y los datos del facilitador. Expone window.DM_ALMACEN.

   Dónde se guardará en definitiva (OneDrive o SharePoint de la empresa) todavía no se decide. Por eso todo pasa por un
   adaptador con cuatro operaciones que devuelven promesas:

     leer(clave)             → objeto o null
     escribir(clave, objeto) → nada
     listar(prefijo)         → [claves]
     borrar(clave)           → nada

   Hoy funcionan dos:
     «local»   guarda en este navegador (IndexedDB; si no hay, localStorage).
     «archivo» guarda igual que «local» y además mueve los datos en archivos .json: la persona exporta su avance,
               el facilitador lo importa, y la respuesta regresa de la misma forma.
   Un adaptador nuevo se agrega con DM_ALMACEN.registrar("sharepoint", { nombre, leer, escribir, listar, borrar }).
   Ningún adaptador de este archivo llama a servicios externos.

   Claves que se usan:
     1x1/<persona>/avance      lo escribe la persona (mi1x1.html)
     1x1/<persona>/respuesta   lo escribe el facilitador (tablero.html)
     sala/<org>/<curso>/<sesion>/facilitador   datos del facilitador en la sala (cronómetro, pruebas, fotos) */
(function () {
  "use strict";
  var ELEGIDO = "dm_almacen_v1", BD = "dm_academia", TABLA = "kv", PREF = "dm_alm:";
  var bd = null, adaptadores = {}, oyentes = [];

  /* ---------- Local: IndexedDB con respaldo en localStorage ---------- */
  function abrir() {
    if (bd) return bd;
    bd = new Promise(function (ok) {
      if (!window.indexedDB) return ok(null);
      var p; try { p = indexedDB.open(BD, 1); } catch (e) { return ok(null); }
      p.onupgradeneeded = function () { p.result.createObjectStore(TABLA); };
      p.onsuccess = function () { ok(p.result); };
      p.onerror = function () { ok(null); }; p.onblocked = function () { ok(null); };
    });
    return bd;
  }
  function tx(modo, fn) {
    return abrir().then(function (db) {
      if (!db) return fn(null);
      return new Promise(function (ok, mal) {
        var t = db.transaction(TABLA, modo), r = fn(t.objectStore(TABLA));
        t.oncomplete = function () { ok(r && "result" in r ? r.result : undefined); }; t.onerror = function () { mal(t.error); }; t.onabort = function () { mal(t.error); };
      });
    });
  }
  var local = {
    id: "local", nombre: "Este navegador", ayuda: "Los datos se quedan en esta computadora.", transporta: false,
    leer: function (k) { return tx("readonly", function (s) { if (!s) { try { return JSON.parse(localStorage.getItem(PREF + k)); } catch (e) { return null; } } return s.get(k); }).then(function (v) { return v == null ? null : v; }); },
    escribir: function (k, v) { return tx("readwrite", function (s) { if (!s) { localStorage.setItem(PREF + k, JSON.stringify(v)); return; } s.put(v, k); }).then(function () { avisar(k); }); },
    borrar: function (k) { return tx("readwrite", function (s) { if (!s) { localStorage.removeItem(PREF + k); return; } s.delete(k); }).then(function () { avisar(k); }); },
    listar: function (pre) {
      pre = pre || "";
      return tx("readonly", function (s) {
        if (!s) { var l = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(PREF + pre) === 0) l.push(k.slice(PREF.length)); } return l; }
        return s.getAllKeys(IDBKeyRange.bound(pre, pre + "\uffff"));
      }).then(function (l) { return (l || []).map(String).sort(); });
    }
  };
  /* ---------- Archivo: local más exportar e importar ---------- */
  var archivo = Object.assign({}, local, { id: "archivo", nombre: "Archivos", ayuda: "Cada persona exporta un archivo con su avance y el facilitador lo importa.", transporta: true });

  /* Paquete de datos que viaja en un archivo. */
  function empacar(claves, extra) {
    return Promise.all(claves.map(function (k) { return local.leer(k).then(function (v) { return [k, v]; }); })).then(function (pares) {
      var items = {}; pares.forEach(function (p) { if (p[1] != null) items[p[0]] = p[1]; });
      return Object.assign({ tipo: "dm-academia", esquema: 1, creado: Date.now(), items: items }, extra || {});
    });
  }
  function exportar(claves, nombre, extra) {
    return empacar(claves, extra).then(function (p) { window.DM_TB.descargar(nombre, JSON.stringify(p), "application/json"); return p; });
  }
  /* Importa un paquete. filtro(clave) decide qué entra. Gana el dato más reciente (campo «actualizado»). Devuelve las claves que entraron. */
  function importar(origen, filtro) {
    var txt = typeof origen === "string" ? Promise.resolve(origen) : window.DM_TB.leerTexto(origen);
    return txt.then(function (t) {
      var p; try { p = JSON.parse(t); } catch (e) { throw new Error("El archivo no es un paquete del taller."); }
      if (!p || p.tipo !== "dm-academia" || !p.items) throw new Error("El archivo no es un paquete del taller.");
      var claves = Object.keys(p.items).filter(function (k) { return !filtro || filtro(k, p.items[k]); }), entraron = [];
      return claves.reduce(function (cad, k) {
        return cad.then(function () { return local.leer(k); }).then(function (act) {
          var n = p.items[k];
          if (act && (act.actualizado || 0) > (n.actualizado || 0)) return;
          entraron.push(k); return local.escribir(k, n);
        });
      }, Promise.resolve()).then(function () { return entraron; });
    });
  }

  function avisar(k) { oyentes.slice().forEach(function (f) { try { f(k); } catch (e) {} }); try { localStorage.setItem("dm_almacen_toque", k + "|" + Date.now()); } catch (e) {} }
  window.addEventListener("storage", function (e) { if (e.key === "dm_almacen_toque" && e.newValue) { var k = e.newValue.split("|")[0]; oyentes.slice().forEach(function (f) { try { f(k, true); } catch (x) {} }); } });

  function registrar(id, def) { adaptadores[id] = Object.assign({ id: id, nombre: id, transporta: false }, def); return API; }
  function elegido() { var id = "archivo"; try { id = localStorage.getItem(ELEGIDO) || "archivo"; } catch (e) {} return adaptadores[id] ? id : "archivo"; }
  function actual() { return adaptadores[elegido()]; }
  function usar(id) { if (!adaptadores[id]) return false; try { localStorage.setItem(ELEGIDO, id); } catch (e) {} avisar(""); return true; }

  var API = {
    registrar: registrar, usar: usar, actual: actual, lista: function () { return Object.keys(adaptadores).map(function (k) { return adaptadores[k]; }); },
    leer: function (k) { return actual().leer(k); }, escribir: function (k, v) { return actual().escribir(k, v); }, listar: function (p) { return actual().listar(p); }, borrar: function (k) { return actual().borrar(k); },
    exportar: exportar, importar: importar, empacar: empacar, alCambiar: function (f) { oyentes.push(f); }
  };
  registrar("local", local); registrar("archivo", archivo);
  window.DM_ALMACEN = API;
})();
