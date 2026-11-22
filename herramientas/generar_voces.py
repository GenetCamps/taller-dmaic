"""Genera las voces del Estudio del Caso con ElevenLabs.

Uso (PowerShell, desde la carpeta Estudio_del_Caso):
    $env:ELEVENLABS_API_KEY = "tu_llave"
    python herramientas\\generar_voces.py            # genera lo que falte
    python herramientas\\generar_voces.py --listar   # solo cuenta caracteres, no gasta créditos
    python herramientas\\generar_voces.py --solo rosa
    python herramientas\\generar_voces.py --forzar   # vuelve a generar todo

Lee los textos de datos/guiones.js y datos/dialogos.js, usa la voz de cada
personaje de herramientas/voces.json y guarda audio/<id>.mp3. Al final escribe
audio/manifest.js para que la app sepa qué audios existen (sin internet).
"""
import argparse
import getpass
import json
import os
import sys
import time
import urllib.error
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(RAIZ, "audio")


def cargar_js(nombre):
    with open(os.path.join(RAIZ, "datos", nombre), encoding="utf-8") as f:
        s = f.read()
    s = s[s.index("=") + 1:].strip().rstrip(";")
    return json.loads(s)


def recolectar():
    """Devuelve {id: (personaje, texto)} sin duplicados."""
    textos = {}
    g = cargar_js("guiones.js")
    for i, ln in g["lineas"].items():
        textos[i] = (ln["quien"], ln["texto"])
    d = cargar_js("dialogos.js")

    def walk(o, quien):
        if isinstance(o, dict):
            if isinstance(o.get("t"), str) and "id" in o:
                textos.setdefault(o["id"], (quien, o["t"]))
            for v in o.values():
                walk(v, quien)
        elif isinstance(o, list):
            for v in o:
                walk(v, quien)

    for pid, pdat in d["personajes"].items():
        walk(pdat, pid)
    return textos


def preparar(texto, reglas):
    for a, b in reglas:
        texto = texto.replace(a, b)
    return texto.replace("“", "").replace("”", "").replace("  ", " ")


def tts(llave, cfg, voz, texto, destino):
    url = "https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=%s" % (voz["voice_id"], cfg["formato"])
    cuerpo = json.dumps({
        "text": texto,
        "model_id": cfg["modelo"],
        "voice_settings": {
            "stability": voz.get("stability", 0.5),
            "similarity_boost": voz.get("similarity_boost", 0.8),
            "style": voz.get("style", 0.2),
            "use_speaker_boost": True,
        },
    }).encode("utf-8")
    for intento in range(4):
        req = urllib.request.Request(url, data=cuerpo, method="POST", headers={
            "xi-api-key": llave, "Content-Type": "application/json", "Accept": "audio/mpeg"})
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                datos = r.read()
            with open(destino, "wb") as f:
                f.write(datos)
            return True
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:300]
            if e.code == 429 or e.code >= 500:
                espera = 5 * (intento + 1)
                print("   límite o error del servidor (%s); reintento en %ss" % (e.code, espera))
                time.sleep(espera)
                continue
            print("   ERROR %s: %s" % (e.code, msg))
            return False
        except urllib.error.URLError as e:
            print("   sin conexión: %s" % e)
            return False
    return False


"""Perfil de cada personaje para elegir su voz en la biblioteca de ElevenLabs.
   genero, edades aceptadas (la primera es la ideal) y palabras que buscamos en la descripción."""
PERFILES = [
    ("villarreal", "male", ["middle_aged", "old"], ["professional", "formal", "serious", "confident", "deep", "authoritative", "calm"]),
    ("salazar", "male", ["old", "middle_aged"], ["deep", "authoritative", "mature", "confident", "formal", "serious"]),
    ("marcos", "male", ["middle_aged", "young"], ["casual", "confident", "energetic", "conversational", "friendly"]),
    ("donchuy", "male", ["old", "middle_aged"], ["raspy", "warm", "grandfather", "casual", "husky", "gravelly", "mature"]),
    ("beto", "male", ["young"], ["young", "soft", "casual", "friendly", "conversational", "shy"]),
    ("rosa", "female", ["middle_aged", "young"], ["warm", "casual", "conversational", "natural", "mature", "calm"]),
    ("lupita", "female", ["young", "middle_aged"], ["upbeat", "energetic", "friendly", "cheerful", "conversational"]),
    ("paty", "female", ["young", "middle_aged"], ["soft", "professional", "calm", "gentle", "clear"]),
    ("ana", "female", ["middle_aged", "young"], ["professional", "confident", "clear", "crisp", "business"]),
    ("coach", "female", ["middle_aged", "young"], ["educational", "informative", "professional", "clear", "warm", "narrat"]),
]


def api_get(llave, ruta):
    req = urllib.request.Request("https://api.elevenlabs.io" + ruta, headers={"xi-api-key": llave, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


def api_post(llave, ruta, cuerpo):
    req = urllib.request.Request("https://api.elevenlabs.io" + ruta, data=json.dumps(cuerpo).encode("utf-8"), method="POST",
                                 headers={"xi-api-key": llave, "Content-Type": "application/json", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


def es_mexicana(v):
    txt = " ".join(str(v.get(k) or "") for k in ("accent", "locale", "description", "name", "labels")).lower()
    return "mex" in txt or "es-mx" in txt


def es_latina(v):
    txt = " ".join(str(v.get(k) or "") for k in ("accent", "locale", "description")).lower()
    return any(x in txt for x in ("latin", "latam", "419", "colomb", "argent", "chile", "peru", "venez"))


def elegir_voces(llave, cfg):
    """Busca voces en español en la biblioteca compartida, prefiere acento mexicano y asigna una por personaje."""
    import math
    print("Buscando voces en español en la biblioteca de ElevenLabs…")
    pool, vistos = [], set()
    for genero in ("male", "female"):
        for consulta in ("&accent=mexican", "&search=mexican", "&search=mexicano", ""):
            for pagina in range(3):
                ruta = "/v1/shared-voices?page_size=100&language=es&gender=%s&page=%d%s" % (genero, pagina, consulta)
                try:
                    d = api_get(llave, ruta)
                except urllib.error.HTTPError as e:
                    if e.code in (401, 403):
                        sys.exit("ElevenLabs rechazó la llave (%s). Revísala." % e.code)
                    break
                for v in d.get("voices", []):
                    if v["voice_id"] not in vistos:
                        vistos.add(v["voice_id"]); v["_g"] = genero; pool.append(v)
                if not d.get("has_more"):
                    break
    mx = [v for v in pool if es_mexicana(v)]
    print("Voces en español encontradas: %d (con acento mexicano: %d)" % (len(pool), len(mx)))
    if not pool:
        sys.exit("No encontré voces en español. Revisa que tu plan permita usar la Voice Library.")

    def puntaje(v, perfil):
        _, genero, edades, palabras = perfil
        if (v.get("gender") or v["_g"]) != genero:
            return -1
        s = 0.0
        s += 6 if es_mexicana(v) else (2.5 if es_latina(v) else 0)
        edad = v.get("age") or ""
        if edad == edades[0]: s += 3
        elif edad in edades: s += 1.5
        texto = " ".join(str(v.get(k) or "") for k in ("descriptive", "use_case", "description", "name")).lower()
        s += sum(1.2 for p in palabras if p in texto)
        if "conversational" in texto or "characters" in texto or "narrative" in texto: s += 0.5
        s += min(2.0, math.log10(1 + (v.get("cloned_by_count") or 0)) / 2)
        return s

    usados, eleccion = set(), {}
    for perfil in PERFILES:
        cands = sorted((v for v in pool if v["voice_id"] not in usados), key=lambda v: -puntaje(v, perfil))
        if not cands or puntaje(cands[0], perfil) < 0:
            print("  %-11s sin candidata; se queda la voz actual" % perfil[0]); continue
        v = cands[0]; usados.add(v["voice_id"]); eleccion[perfil[0]] = v

    lineas = []
    for pid, v in eleccion.items():
        nuevo = v["voice_id"]
        try:
            r = api_post(llave, "/v1/voices/add/%s/%s" % (v["public_owner_id"], v["voice_id"]), {"new_name": "DMAIC " + pid})
            nuevo = r.get("voice_id", nuevo)
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:200]
            if "already" not in msg.lower():
                print("  aviso: no pude agregar la voz de %s a tu cuenta (%s); intento usarla directo." % (pid, e.code))
        cfg["voces"][pid]["voice_id"] = nuevo
        info = "%-11s %-28s %s · %s · %s" % (pid, (v.get("name") or "")[:28], v.get("accent") or v.get("locale") or "?", v.get("age") or "?", v.get("descriptive") or "")
        print("  " + info); lineas.append(info + "\n             muestra: " + str(v.get("preview_url") or ""))
    cfg["elegidas"] = True
    with open(os.path.join(RAIZ, "herramientas", "voces.json"), "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    with open(os.path.join(RAIZ, "herramientas", "voces_elegidas.txt"), "w", encoding="utf-8") as f:
        f.write("Voces elegidas automáticamente (perfil de cada personaje + acento mexicano)\n\n" + "\n".join(lineas) + "\n")
    print("Guardé la elección en herramientas/voces.json y voces_elegidas.txt (con enlaces para escuchar cada muestra).")
    return cfg


def escribir_manifest():
    ids = sorted(f[:-4] for f in os.listdir(AUDIO) if f.endswith(".mp3"))
    with open(os.path.join(AUDIO, "manifest.js"), "w", encoding="utf-8") as f:
        f.write("window.DM_AUDIO = " + json.dumps({"ids": ids}, ensure_ascii=False) + ";\n")
    print("manifest.js: %d audios disponibles" % len(ids))


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--listar", action="store_true", help="solo contar caracteres")
    ap.add_argument("--solo", help="generar solo un personaje (ej. rosa)")
    ap.add_argument("--forzar", action="store_true", help="regenerar aunque exista")
    ap.add_argument("--elegir-voces", action="store_true", help="volver a elegir las voces de la biblioteca")
    a = ap.parse_args()

    with open(os.path.join(RAIZ, "herramientas", "voces.json"), encoding="utf-8") as f:
        cfg = json.load(f)
    textos = recolectar()
    if a.solo:
        textos = {k: v for k, v in textos.items() if v[0] == a.solo}

    os.makedirs(AUDIO, exist_ok=True)
    pendientes = {k: v for k, v in textos.items()
                  if a.forzar or not os.path.exists(os.path.join(AUDIO, k + ".mp3"))}
    total = sum(len(preparar(t, cfg["pronunciacion"])) for _, t in pendientes.values())
    print("Textos: %d · pendientes: %d · caracteres a generar: %d" % (len(textos), len(pendientes), total))
    if a.listar:
        por = {}
        for q, t in pendientes.values():
            por[q] = por.get(q, 0) + len(t)
        for q, n in sorted(por.items()):
            print("  %-11s %6d caracteres" % (q, n))
        return

    llave = os.environ.get("ELEVENLABS_API_KEY") or getpass.getpass("Llave de ElevenLabs (no se muestra): ")
    if not llave:
        sys.exit("Falta la llave de ElevenLabs.")
    if a.elegir_voces or not cfg.get("elegidas"):
        cfg = elegir_voces(llave, cfg)
        if a.elegir_voces and not a.forzar:
            print("Para regenerar los audios con las voces nuevas, corre: python herramientas\\generar_voces.py --forzar")
            return

    ok = fallas = 0
    for i, (k, (quien, texto)) in enumerate(sorted(pendientes.items()), 1):
        voz = cfg["voces"].get(quien)
        if not voz:
            print("[%d/%d] %s: sin voz para '%s', se omite" % (i, len(pendientes), k, quien))
            continue
        print("[%d/%d] %s (%s)" % (i, len(pendientes), k, quien))
        if tts(llave, cfg, voz, preparar(texto, cfg["pronunciacion"]), os.path.join(AUDIO, k + ".mp3")):
            ok += 1
        else:
            fallas += 1
        time.sleep(0.3)
    print("Listo: %d generados, %d con error." % (ok, fallas))
    escribir_manifest()


if __name__ == "__main__":
    main()
