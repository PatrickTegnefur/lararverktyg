"""Skapar startbilder.js: de små kartbilderna och jordgloben på startvyn.

Utgår från kartorna i kartor/ och kartprojektioner/varlden.js, så kör skapa-karta.py först:
    python3 skapa-startbilder.py
Kräver shapely (pip install shapely).
"""
import json
import re
from pathlib import Path

from shapely.geometry import LineString, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, unary_union

HAR = Path(__file__).parent
BREDD, HOJD = 320, 170          # bildens mått på kortet
# kod: (vilka ytor som ritas, hur stor del av bildens höjd eller bredd kartan får fylla)
BILDER = {"se": ("landskap", .92), "no": ("lander", .92), "eu": ("lander", 1.22), "va": ("lander", .92), "af": ("lander", .92),
          "as": ("lander", .94), "na": ("lander", .94), "us": ("delstater", .9), "sa": ("lander", .92), "oc": ("lander", .9)}
# Öar som ligger långt bort och annars skulle göra kartan pytteliten: klipp till den här rutan
KLIPP = {"oc": (0, 60, 1000, 773)}


def las_karta(kod):
    text = (HAR / "kartor" / f"{kod}.js").read_text(encoding="utf-8")
    return json.loads(text[text.index("{"):text.rindex("}") + 1])


def yta(d):
    """SVG-banan (bara M, L och Z) som en yta."""
    delar = []
    for bit in re.findall(r"M([^MZ]+)", d):
        tal = [float(t) for t in re.findall(r"-?\d+\.?\d*", bit)]
        punkter = list(zip(tal[::2], tal[1::2]))
        if len(punkter) > 3:
            delar.append(Polygon(punkter).buffer(0))
    hel = Polygon()
    for p in delar:
        hel = hel.symmetric_difference(p)       # ett hål i en yta är en bana inuti en annan
    return hel


def bana(linjer, slut=""):
    ut = ""
    for linje in linjer:
        p = [f"{x:.1f} {y:.1f}".replace(".0", "") for x, y in linje]
        ut += "M" + "L".join(p[:-1] if slut else p) + slut
    return ut


def polygoner(g):
    return [p for p in getattr(g, "geoms", [g]) if isinstance(p, Polygon) and not p.is_empty]


def bild(kod):
    falt, fyll = BILDER[kod]
    ytor = [yta(l["d"]) for l in las_karta(kod)[falt] if l.get("d")]
    if kod in KLIPP:
        ytor = [y.intersection(box(*KLIPP[kod])) for y in ytor]
    land = unary_union([y.buffer(.3) for y in ytor])
    x0, y0, x1, y1 = land.bounds
    k = fyll * min(BREDD / (x1 - x0), HOJD / (y1 - y0))
    dx, dy = (BREDD - k * (x1 - x0)) / 2 - k * x0, (HOJD - k * (y1 - y0)) / 2 - k * y0
    if kod == "eu":         # Ryssland slutar vid kartans kant, så den kanten får ligga vid bildens
        dx = BREDD + 3 - k * x1
    flytta = lambda punkter: [(k * x + dx, k * y + dy) for x, y in punkter]
    form = [p for p in polygoner(land) if p.area * k * k > 1.5]
    kust = [flytta(p.simplify(.35 / k).exterior.coords) for p in form]
    # Gränserna mellan länderna: kanterna som inte ligger vid kusten
    inre = unary_union([y.boundary for y in ytor]).intersection(land.buffer(-1.2))
    if inre.geom_type == "MultiLineString":
        inre = linemerge(inre)
    granser = [flytta(l.simplify(.4 / k).coords) for l in getattr(inre, "geoms", [inre]) if isinstance(l, LineString) and l.length * k > 4]
    return {"kust": bana(kust, "Z"), "granser": bana(granser)}


def glob():
    """Världens landytor som longitud och latitud, grovt förenklade och motsols, som startvy.js räknar med."""
    text = (HAR.parent / "kartprojektioner" / "varlden.js").read_text(encoding="utf-8")
    ytor = json.loads(text[text.index("{"):text.rindex("}") + 1])["ytor"]
    land = unary_union([Polygon(list(zip(y[::2], y[1::2]))).buffer(.05) for y in ytor])
    ut = []
    for p in polygoner(land):
        if p.area > 4:
            ut.append([round(t) if abs(t - round(t)) < .05 else round(t, 1) for xy in orient(p.simplify(.7)).exterior.coords[:-1] for t in xy])
    return ut


innehall = {"kartor": {kod: bild(kod) for kod in BILDER}, "glob": glob()}
ut = HAR / "startbilder.js"
ut.write_text("/* Skapad av skapa-startbilder.py. Kartdata: Natural Earth (fri att använda). */\nconst STARTBILDER = "
              + json.dumps(innehall, separators=(",", ":")) + ";\n", encoding="utf-8")
print({k: len(json.dumps(b)) for k, b in innehall["kartor"].items()}, "glob", len(json.dumps(innehall["glob"])), ut.stat().st_size)
