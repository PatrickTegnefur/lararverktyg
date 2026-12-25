"""Gör om fria kartdata till en fil per karta i karta/kartor/ (eu.js, af.js, as.js och så vidare).

Behövs bara om kartorna ska ändras. Verktyget använder de färdiga filerna.
Vilka länder, hav, floder och berg som är med väljs i underlag.py.

1. pip install shapely
2. Ladda ned filerna i KALLOR (Natural Earth, fria att använda) till en mapp från
   https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
   Plattorna (PB2002_plates.json och PB2002_boundaries.json) kommer från https://github.com/fraxen/tectonicplates (Peter Bird 2003, licens ODC-BY)
   Landskapen kommer från https://github.com/perliedman/svenska-landskap (CC0, bygger på Lantmäteriets data)
3. python skapa-karta.py MAPPEN          alla kartor
   python skapa-karta.py MAPPEN af as    bara Afrika och Asien
   python skapa-karta.py MAPPEN projektioner    världen till kartprojektioner/
"""
import copy
import json
import math
import sys
from datetime import datetime
from functools import cache
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np
from shapely import affinity, coverage_simplify, line_merge, make_valid, segmentize, transform
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box, shape
from shapely.ops import polylabel, unary_union

import underlag as u

KALLOR = {
    "lander": "ne_50m_admin_0_countries.geojson",
    "fina_lander": "ne_10m_admin_0_countries.geojson",
    "lan": "ne_10m_admin_1_states_provinces.geojson",
    "landskap": "svenska-landskap-klippt.geo.json",
    "fina_sjoar": "ne_10m_lakes.geojson",
    "europas_sjoar": "ne_10m_lakes_europe.geojson",
    "omstridda": "ne_50m_admin_0_breakaway_disputed_areas.geojson",
    "sjoar": "ne_50m_lakes.geojson",
    "orter": "ne_10m_populated_places.geojson",
    "hav": "ne_10m_geography_marine_polys.geojson",
    "berg": "ne_10m_geography_regions_polys.geojson",
    "toppar": "ne_10m_geography_regions_elevation_points.geojson",
    "floder": "ne_10m_rivers_lake_centerlines.geojson",
    "fler_floder": "ne_10m_rivers_europe.geojson",
    "plattor": "PB2002_plates.json",
    "plattgranser": "PB2002_boundaries.json",
    "grova_floder": "ne_50m_rivers_lake_centerlines.geojson",
}
RADIE, BREDD = 6371.0, 1000


@cache
def las(mapp, namn):
    return json.loads((mapp / KALLOR[namn]).read_text(encoding="utf-8"))["features"]


def egenskap(f, namn):
    return f["properties"].get(namn) or f["properties"].get(namn.upper())


def utan_prickar(namn):
    """Å, ä och ö är trasiga i en av filerna, så namnen jämförs utan dem."""
    return "".join(t for t in namn if " " <= t < "\x7f")


def bitar(geometri, sort="Polygon"):
    return [g for g in getattr(geometri, "geoms", [geometri]) if g.geom_type == sort and not g.is_empty]


class Blad:
    """Ett kartblad: räknar om longitud och latitud till kartans enheter (bredden är alltid 1000)."""

    def __init__(self, kod):
        k = self.karta = u.KARTOR[kod]
        self.kod, self.europa = kod, kod == "eu"
        self.ytriktig_varld = k.get("projektion") == "equal earth"
        self.lon0, self.lat0 = k["mitt"]
        self.vanster, hoger, ned, self.upp = k["blad"]
        self.skala = BREDD / (hoger - self.vanster)
        self.hojd = round((self.upp - ned) * self.skala)

    def projicera(self, lon, lat):
        """Världen: Equal Earth. Övriga: Lamberts ytriktiga, centrerad på kartans mitt (som EU:s kartor)."""
        lam, phi, phi0 = math.radians(lon - self.lon0), math.radians(lat), math.radians(self.lat0)
        if self.ytriktig_varld:
            lam = (lam + math.pi) % (2 * math.pi) - math.pi if abs(lam) > math.pi + 1e-9 else lam
            t = math.asin(math.sqrt(3) / 2 * math.sin(phi))
            a, b, c, d = 1.340264, -0.081106, 0.000893, 0.003796
            x = 2 * math.sqrt(3) * lam * math.cos(t) / (3 * (9 * d * t**8 + 7 * c * t**6 + 3 * b * t**2 + a))
            y = d * t**9 + c * t**7 + b * t**3 + a * t
        else:
            k = math.sqrt(2 / (1 + math.sin(phi0) * math.sin(phi) + math.cos(phi0) * math.cos(phi) * math.cos(lam)))
            x = k * math.cos(phi) * math.sin(lam)
            y = k * (math.cos(phi0) * math.sin(phi) - math.sin(phi0) * math.cos(phi) * math.cos(lam))
        return (x * RADIE - self.vanster) * self.skala, (self.upp - y * RADIE) * self.skala

    def lagg_till_ratta(self, g):
        """Flyttar det som ligger på andra sidan datumlinjen, så att kartan hänger ihop."""
        kant = self.lon0 - 180 if self.lon0 > 0 else self.lon0 + 180
        steg = 360 if self.lon0 > 0 else -360
        fel_sida = box(-181, -91, kant, 91) if steg > 0 else box(kant, -91, 181, 91)
        if not g.intersects(fel_sida):
            return g
        return unary_union([g.difference(fel_sida), affinity.translate(g.intersection(fel_sida), steg)])

    def till_blad(self, geometri):
        """Klipper bort resten av världen, projicerar och klipper mot kartbladet."""
        v, h, n, o = self.karta["fonster"]
        g = geometri if geometri.geom_type in ("LineString", "MultiLineString") else make_valid(geometri)
        if not self.europa:
            g = self.lagg_till_ratta(g)
        g = g.intersection(box(self.lon0 + v, n, self.lon0 + h, o))
        if not self.europa:
            g = segmentize(g, 2)      # långa raka kanter ska böja sig med kartan
        g = transform(g, lambda punkter: np.array([self.projicera(lon, lat) for lon, lat in punkter]).reshape(-1, 2))
        return make_valid(g).intersection(box(-5, -5, BREDD + 5, self.hojd + 5))

    def utan_marginal(self, geometri):
        """Används för att välja var namn och nummer ska stå."""
        return geometri.intersection(box(8, 8, BREDD - 8, self.hojd - 8))

    def mitten(self, geometri):
        g = polylabel(max(bitar(self.utan_marginal(geometri)), key=lambda d: d.area), 0.5)
        return {"x": round(g.x, 1), "y": round(g.y, 1)}


def bana(geometri):
    """SVG-bana med en decimal. Gemensamma gränser avrundas lika, så inga glipor uppstår."""
    delar = []
    for polygon in bitar(geometri):
        if polygon.area < 0.05:
            continue
        for ring in [polygon.exterior, *polygon.interiors]:
            punkter = []
            for x, y in ring.coords:
                p = f"{round(x, 1):g} {round(y, 1):g}"
                if not punkter or punkter[-1] != p:
                    punkter.append(p)
            if len(punkter) > 3:
                delar.append("M" + "L".join(punkter[:-1]) + "Z")
    return "".join(delar)


def linje(geometri):
    return "".join("M" + "L".join(f"{round(x, 1):g} {round(y, 1):g}" for x, y in g.simplify(0.25).coords)
                   for g in bitar(geometri, "LineString"))


# ---------- Hav, floder och berg ----------

KLIPP = {utan_prickar(namn): ruta for namn, ruta in u.KLIPP_FLOD.items()}

def alla_sjoar(blad, mapp):
    """Sjöarnas ytor efter namn. Sverige och Norden använder de finare källorna. Heter flera sjöar lika gäller den största."""
    sjoar = {}
    for kalla in ["fina_sjoar", "europas_sjoar"] if blad.kod in ("se", "no") else ["sjoar"]:
        for f in las(mapp, kalla):
            if f["geometry"]:
                yta, namn = shape(f["geometry"]), egenskap(f, "name")
                if blad.kod not in ("se", "no") or yta.representative_point().within(box(4, 54, 32, 72)):
                    if namn not in sjoar or yta.area > sjoar[namn].area:
                        sjoar[namn] = yta
    return sjoar


def gor_hav(blad, mapp):
    ytor = {}
    for f in las(mapp, "hav"):
        if f["geometry"] and egenskap(f, "name"):
            namn, yta = egenskap(f, "name"), blad.till_blad(shape(f["geometry"]))
            if not yta.is_empty:
                ytor[namn] = yta if blad.europa or namn not in ytor else unary_union([ytor[namn], yta])
    if blad.kod == "sa":
        drake = blad.till_blad(Polygon(u.DRAKES_SUND))
        ytor = {**{n: g.difference(drake) for n, g in ytor.items()}, "Drake Passage": drake}
    if blad.kod == "se":
        for namn, (fran, omrade) in u.SE_EGNA_HAV.items():
            omrade = blad.till_blad(segmentize(Polygon(omrade), 0.2))
            ytor[namn] = ytor[fran].intersection(omrade)
            ytor[fran] = ytor[fran].difference(omrade)
    insjoar = alla_sjoar(blad, mapp)
    hav = []
    for kod, namn, ne, grupp, inom, liten in blad.karta["hav"]:
        egna = ne.split("|")
        if grupp in (u.SJO, u.FLER_SJOAR):
            kant = yta = blad.till_blad(insjoar[ne]).simplify(0.2 if blad.karta.get("fin") else 0)
        else:
            # Havet ritas under länderna. Det får gå in en bit under kusten, men inte över i nästa hav.
            egna = [n for n in egna if n in ytor]
            kant = unary_union([ytor[n].buffer(0.05) for n in egna])
            yta = kant.buffer(1.5).difference(unary_union([g for n, g in ytor.items() if n not in egna])).simplify(0.3)
        hav.append({"id": kod, "namn": namn, "grupp": grupp, "inom": inom, "liten": liten, **blad.mitten(kant), "d": bana(yta)})
    return hav


def hor_ihop(g, langst, avstand, vaxa):
    """Behåller bitarna nära den längsta. Med vaxa räknas också bitar nära det som redan är med."""
    med, kvar = [langst], [d for d in getattr(g, "geoms", [g]) if not d.equals(langst)]
    while nya := [d for d in kvar if min(d.distance(m) for m in (med if vaxa else med[:1])) < avstand]:
        med += nya
        kvar = [d for d in kvar if not any(d is n for n in nya)]
    return line_merge(unary_union(med))


def gor_floder(blad, mapp):
    kallor = ["floder", "fler_floder", "grova_floder"]
    sokta = {utan_prickar(n) for _, _, ne, _, _ in blad.karta["floder"] for n in ne}
    delar = {}
    for kalla in kallor:
        for f in las(mapp, kalla):
            namn = utan_prickar(egenskap(f, "name") or "")
            if f["geometry"] and namn in sokta:
                flod = shape(f["geometry"])
                if namn == utan_prickar("Paraná"):
                    paraguay = unary_union([box(*ruta) for ruta in u.PARAGUAYFLODEN])
                    delar.setdefault((kalla, "Paraguay"), []).append(blad.till_blad(flod.intersection(paraguay)))
                    flod = flod.difference(paraguay)
                if ruta := KLIPP.get(namn):
                    flod = flod.intersection(box(*ruta))
                delar.setdefault((kalla, namn), []).append(blad.till_blad(flod))
    for namn, punkter in u.EGNA_FLODER.items():
        delar[("floder", utan_prickar(namn))] = [blad.till_blad(LineString(punkter))]
    floder = []
    for kod, namn, ne, grupp, mynning in blad.karta["floder"]:
        # Källorna har olika floder. Ta den som har mest av floden, så att den inte ritas dubbelt.
        g = max((line_merge(unary_union([d for n in ne for d in delar.get((k, utan_prickar(n)), []) if not d.is_empty]))
                 for k in (kallor[-1:] if namn in u.BARA_GROV else kallor)), key=lambda d: d.length)
        # Bort med bitar som råkar heta likadant någon annanstans
        langst = max(getattr(g, "geoms", [g]), key=lambda d: d.length)
        g = hor_ihop(g, langst, 40 if blad.europa else 10 if blad.ytriktig_varld else 25, vaxa=not blad.europa)
        langst = max(getattr(blad.utan_marginal(g), "geoms", [blad.utan_marginal(g)]), key=lambda d: d.length)
        mitt = langst.interpolate(0.5, normalized=True)
        floder.append({"id": kod, "namn": namn, "grupp": grupp, "info": f"Mynnar i {mynning}",
                       "x": round(mitt.x, 1), "y": round(mitt.y, 1), "d": linje(g)})
        print(f"  {namn}: {round(g.length)} enheter i {len(getattr(g, 'geoms', [g]))} delar")
    return floder


def gor_berg(blad, mapp):
    omraden = {}
    for f in las(mapp, "berg"):
        omraden.setdefault(egenskap(f, "name"), []).append(shape(f["geometry"]))
    for kod, _, ne, _ in blad.karta["berg"]:
        if isinstance(ne, list):        # inlagt för hand
            omraden[kod] = [Polygon(ne).buffer(0.25).buffer(-0.1)]
    omrade = {kod: kod if isinstance(ne, list) else ne for kod, _, ne, _ in blad.karta["berg"]}
    toppar = {egenskap(f, "name"): f["geometry"]["coordinates"] for f in las(mapp, "toppar")
              if egenskap(f, "name") and not blad.till_blad(shape(f["geometry"])).is_empty}
    lage = {ne: blad.projicera(*(ne if isinstance(ne, tuple) else toppar[ne][:2])) for _, _, ne, _ in blad.karta["toppar"]}
    berg = []
    ytor = {kod: blad.till_blad(unary_union(omraden[ne][-1:] if blad.europa else omraden[ne])) for kod, ne in omrade.items()}
    for kod, namn, ne, grupp in blad.karta["berg"]:
        yta = ytor[kod]
        # Små områden ligger ovanpå stora, så det stora områdets mitt väljs där inget täcker det
        ovanpa = [] if blad.europa else [y.buffer(3) for y in ytor.values() if y.area < yta.area]
        fri = yta
        for avstand in [26, 16, 10, 0]:       # så att bergsområdets nummer inte hamnar på en topp
            fri = blad.utan_marginal(yta).difference(unary_union([*ovanpa, *(Point(p).buffer(avstand) for p in lage.values())]))
            if bitar(fri) and max(d.area for d in bitar(fri)) > 20:
                break
        berg.append({"id": kod, "namn": namn, "grupp": grupp, **blad.mitten(fri), "d": bana(yta.simplify(0.3)), "yta": yta.area})
        if grupp == u.OKEN:
            berg[-1]["oken"] = True
    berg.sort(key=lambda b: -b.pop("yta"))      # små områden ritas ovanpå stora
    for kod, namn, ne, info in blad.karta["toppar"]:
        x, y = lage[ne]
        berg.append({"id": kod, "namn": namn, "grupp": "Berg och vulkaner", "info": info, "topp": True,
                     "x": round(x, 1), "y": round(y, 1)})
    return berg


# ---------- Länder ----------

@cache
def varldens_lander(mapp, kalla="lander", isar=()):
    former = {}
    for f in las(mapp, kalla):
        kod = f["properties"]["ADM0_A3"]
        former.setdefault(kod if kod in isar else u.HOR_TILL.get(kod, kod), []).append(make_valid(shape(f["geometry"])))
    former = {kod: unary_union(delar) for kod, delar in former.items()}

    # Natural Earth ritar Krim som ryskt. Enligt folkrätten, FN och Sverige hör Krim till Ukraina.
    # På samma sätt ritas Golanhöjderna som israeliska, men hör enligt FN till Syrien.
    for omrade, fran, till in [("Crimea", "RUS", "UKR"), ("Golan Heights", "ISR", "SYR")]:
        yta = unary_union([make_valid(shape(f["geometry"])) for f in las(mapp, "omstridda")
                           if f["properties"]["NAME"] == omrade])
        former[fran] = former[fran].difference(yta)
        former[till] = unary_union([former[till], yta.buffer(0.001)])
    # Västsahara står på FN:s lista över områden som inte är självstyrande, men ritas till stor del som marockanskt.
    vastsahara = former["MAR"].intersection(box(-18, 20, -8, 27.667))
    former["MAR"] = former["MAR"].difference(vastsahara)
    former["SAH"] = unary_union([former["SAH"], vastsahara.buffer(0.001)])
    return former


@cache
def huvudstader(mapp):
    """Läget för varje huvudstad. Länder med flera huvudstäder har sin utpekade i STAD_NAMN."""
    lage = {}
    for f in las(mapp, "orter"):
        p, kod = f["properties"], f["properties"]["ADM0_A3"].replace("SSD", "SDS")
        vald = u.STAD_NAMN.get(kod)
        if (vald in (p["NAME"], p["NAME_SV"])) if vald else p["FEATURECLA"] == "Admin-0 capital" or p["NAME_SV"] in ("Mariehamn", "Torshamn"):
            lage[kod] = f["geometry"]["coordinates"][:2]
    return {**lage, **u.STAD_LAGE}


def forenkla(former):
    """Tar bort punkter som inte syns. Grannländer förenklas tillsammans, så att gränserna fortfarande passar."""
    koder = [k for k, g in former.items() if bitar(g)]
    nya = coverage_simplify([MultiPolygon(bitar(former[k])) for k in koder], 0.5)
    return {**former, **dict(zip(koder, nya))}


def sara_pa_stader(lander, minst):
    """Kinshasa och Brazzaville ligger mitt emot varandra. Prickar som är för nära flyttas isär så att båda går att träffa."""
    for _ in range(50):
        for i, a in enumerate(lander):
            for b in lander[:i]:
                dx, dy = a["sx"] - b["sx"], a["sy"] - b["sy"]
                d = math.hypot(dx, dy)
                if d < minst and a["stad"] and b["stad"]:
                    dx, dy, flytt = (dx / d, dy / d, (minst - d) / 2 + 0.05) if d else (1, 0, minst / 2)
                    for land, hall in [(a, 1), (b, -1)]:
                        land["sx"] = round(land["sx"] + hall * dx * flytt, 1)
                        land["sy"] = round(land["sy"] + hall * dy * flytt, 1)


def gor_lander(blad, mapp):
    k = blad.karta
    former = {}
    for kod, g in varldens_lander(mapp, isar=k.get("isar", ())).items():
        former.setdefault(k.get("hor_till", {}).get(kod, kod), []).append(blad.till_blad(g))
    former = {kod: d[0] if len(d) == 1 else unary_union(d) for kod, d in former.items()}
    if not blad.europa:
        former = forenkla(former)
    etikett = {f["properties"]["ADM0_A3"]: (f["properties"]["LABEL_X"], f["properties"]["LABEL_Y"]) for f in las(mapp, "lander")}
    etikett.update({**u.LAND_LAGE, **k.get("land_lage", {})})

    lander = []
    for grupp, koder in k["grupper"].items():
        for kod in koder.split():
            kort, namn, stad = u.LANDER[kod]
            x, y = blad.projicera(*etikett[kod])
            sx, sy = blad.projicera(*huvudstader(mapp)[kod]) if kod in huvudstader(mapp) else (x, y)
            ytor = [d.area for d in bitar(former[kod])]
            land = {"id": kort, "namn": namn, "stad": stad, "grupp": grupp, "x": round(x, 1), "y": round(y, 1),
                    "sx": round(sx, 1), "sy": round(sy, 1), "d": bana(former[kod])}
            if grupp == "Småstater" if blad.europa else max(ytor, default=0) < 45:
                land["liten"] = True
            # Namnet ska stå i landet, även när mitten hamnar i havet eller utanför kartbladet
            elif not blad.europa and not blad.utan_marginal(former[kod]).buffer(1).contains(Point(x, y)):
                land.update(blad.mitten(former[kod]))
            for falt, tabell in [("aven", u.LAND_AVEN), ("stadAven", u.STAD_AVEN), ("om", u.OM_LANDET)]:
                if kod in tabell:
                    land[falt] = tabell[kod]
            for a, b in [("x", "y"), ("sx", "sy")]:
                assert 0 < land[a] < BREDD and 0 < land[b] < blad.hojd, f"{namn} hamnar utanför kartan"
            lander.append(land)
    if not blad.europa:
        # Mitten på ett land får inte ligga under en grannes markör
        markorer = unary_union([Point(q["x"], q["y"]).buffer(6 if blad.ytriktig_varld else 14) for q in lander if q.get("liten")])
        for kod, land in zip(u.alla(k["grupper"]).split(), lander):
            fri = former[kod].difference(markorer)
            if not land.get("liten") and markorer.contains(Point(land["x"], land["y"])) and bitar(blad.utan_marginal(fri)):
                land.update(blad.mitten(fri))
        sara_pa_stader(lander, 3 if blad.ytriktig_varld else 9)
    med = set(u.alla(k["grupper"]).split())
    ovriga = "".join(bana(g) for kod, g in former.items() if kod not in med)
    storst = 3 if blad.europa else 0 if blad.ytriktig_varld else 1
    sjoar = "".join(bana(blad.till_blad(shape(f["geometry"]))) for f in las(mapp, "sjoar") if f["properties"]["scalerank"] <= storst)
    return {"lander": lander, "ovriga": ovriga, "sjoar": sjoar}


def gor_sverige(blad, mapp):
    """Landskap, län och Sveriges yttre gräns. Grannländerna ritas grå runt om."""
    def platser(former, uppgifter):
        former = forenkla(former)
        return former, [{**uppgifter[namn], **blad.mitten(g), "d": bana(g)} for namn, g in former.items()]

    egna, info = {}, {}
    for f in las(mapp, "landskap"):
        p = f["properties"]
        egna[p["landskap"]] = blad.till_blad(shape(f["geometry"]))
        info[p["landskap"]] = {"id": u.LANDSKAP[p["landskap"]], "namn": p["landskap"], "grupp": p["landsdel"], "info": f"Landskap i {p['landsdel']}"}
    former, landskap = platser(egna, info)
    sverige = unary_union([g.buffer(0.02) for g in former.values()])

    egna, info = {}, {}
    for f in las(mapp, "lan"):
        if f["properties"]["adm0_a3"] == "SWE":
            kod, stad, grupp = u.LAN[f["properties"]["iso_3166_2"][3:]]
            namn = f["properties"]["name_sv"]
            egna[namn] = blad.till_blad(shape(f["geometry"]))
            info[namn] = {"id": kod, "namn": namn, "grupp": grupp, "info": f"Residensstad: {stad}", "aven": [namn[:-4], namn[:-4].rstrip("s")]}
    _, lan = platser(egna, info)

    runtom = {kod: blad.till_blad(g) for kod, g in varldens_lander(mapp, "fina_lander").items()
              if kod in ("NOR", "FIN", "DNK", "EST", "LVA", "LTU", "RUS", "POL", "DEU", "BLR")}
    # Källorna har inte exakt samma gräns, så Norge och Finland får gå in en bit under Sverige
    svensk = blad.till_blad(varldens_lander(mapp, "fina_lander")["SWE"])
    for kod in ("NOR", "FIN"):
        runtom[kod] = unary_union([runtom[kod], svensk.intersection(runtom[kod].buffer(6))])
    ovriga = "".join(bana(g) for g in forenkla(runtom).values())
    ytor = [blad.till_blad(s).simplify(0.2) for s in alla_sjoar(blad, mapp).values()]
    return {"lander": [{"id": "SE", "namn": "Sverige", "stad": "Stockholm", "grupp": "Norden", **blad.mitten(sverige), "sx": 0, "sy": 0, "d": bana(sverige)}],
            "ovriga": ovriga, "sjoar": "".join(bana(y) for y in ytor if y.area > 12), "landskap": landskap, "lan": lan}


def gor_orter(blad, mapp):
    kanda = {}
    for f in las(mapp, "orter"):
        p = f["properties"]
        if p["ADM0_A3"] in ("SWE", "NOR", "DNK", "FIN", "ISL"):
            kanda[p["NAME_SV"].replace("Reykjavík", "Reykjavik")] = f["geometry"]["coordinates"][:2]
    omraden = {f["properties"]["landskap"]: shape(f["geometry"]) for f in las(mapp, "landskap")}
    orter = []
    for grupp, lista in blad.karta["orter"]:
        for kod, namn, *lage in lista:
            lon, lat = lage[0] if lage else kanda[namn]
            x, y = blad.projicera(lon, lat)
            var = min(omraden, key=lambda o: omraden[o].distance(Point(lon, lat))) if blad.kod == "se" else grupp
            # stad, sx och sy gör att prickar som ligger tätt kan flyttas isär
            orter.append({"id": kod, "namn": namn, "grupp": grupp, "info": f"Stad i {var}", "stad": namn, "sx": round(x, 1), "sy": round(y, 1)})
    sara_pa_stader(orter, 9)
    return [{"id": o["id"], "namn": o["namn"], "grupp": o["grupp"], "info": o["info"], "x": o["sx"], "y": o["sy"]} for o in orter]


def gor_usa(blad, mapp):
    """Delstater, deras huvudstäder och större städer. Alaska och Hawaii ritas i egna rutor."""
    former = {f["properties"]["postal"]: shape(f["geometry"]) for f in las(mapp, "lan") if f["properties"]["adm0_a3"] == "USA"}
    former["HI"] = former["HI"].intersection(box(-161, 18, -154, 23))        # de stora öarna
    rutor, ramar = {}, []
    for kod, (mitt, kanter) in blad.karta["rutor"].items():
        eget = copy.copy(blad)
        eget.lon0, eget.lat0 = mitt
        v, h = [(x - blad.vanster) * blad.skala for x in kanter[:2]]
        n, o = [(blad.upp - y) * blad.skala for y in kanter[2:]]
        g = transform(eget.lagg_till_ratta(former[kod]), lambda p: np.array([eget.projicera(*q) for q in p]))
        x0, y0, x1, y1 = g.bounds
        storlek = min((h - v - 16) / (x1 - x0), (n - o - 16) / (y1 - y0))

        def flytta(lon, lat, eget=eget, s=storlek, fran=((x0 + x1) / 2, (y0 + y1) / 2), till=((v + h) / 2, (n + o) / 2)):
            x, y = eget.projicera(lon, lat)
            return (x - fran[0]) * s + till[0], (y - fran[1]) * s + till[1]
        rutor[kod] = flytta
        former[kod] = make_valid(transform(eget.lagg_till_ratta(former[kod]), lambda p: np.array([flytta(*q) for q in p])))
        ramar.append(box(v, o, h, n))
    former = {kod: g if kod in rutor else blad.till_blad(g) for kod, g in former.items()}

    # Grannländerna förenklas tillsammans med delstaterna, så att gränserna passar. De ritas inte bakom rutorna.
    grannar = {kod: blad.till_blad(g) for kod, g in varldens_lander(mapp, "fina_lander").items() if kod in ("CAN", "MEX", "CUB", "BHS")}
    enkla = forenkla({**former, **grannar})
    ovriga = "".join(bana(enkla[kod].difference(unary_union(ramar))) for kod in [*grannar, "DC"])

    kanda = {(f["properties"]["ADM1NAME"], f["properties"]["NAME"]): f["geometry"]["coordinates"][:2]
             for f in las(mapp, "orter") if f["properties"]["ADM0_A3"] == "USA"}
    engelska = {f["properties"]["postal"]: f["properties"]["name"] for f in las(mapp, "lan") if f["properties"]["adm0_a3"] == "USA"}

    def prick(kod, ort, stat, grupp, namn, info):
        x, y = rutor.get(stat, blad.projicera)(*kanda[engelska[stat], ort])
        return {"id": kod, "namn": namn, "grupp": grupp, "info": info, "stad": namn, "sx": round(x, 1), "sy": round(y, 1)}

    delstater, huvudstader, orter, namn = [], [], [], {"DC": "District of Columbia"}
    for grupp, stater in u.DELSTATER.items():
        for kod, (stat, ort, *svenska) in stater.items():
            namn[kod], stad = stat, (svenska or [ort])[0]
            plats = {"id": kod, "namn": stat, "grupp": grupp, "info": f"Huvudstad: {stad}", **blad.mitten(enkla[kod]), "d": bana(enkla[kod])}
            if enkla[kod].area < 260:
                plats["liten"] = True
            delstater.append(plats)
            huvudstader.append(prick(kod, ort, kod, grupp, stad, f"Huvudstad i {stat}"))
    for grupp, lista in u.US_ORTER.items():
        for kod, ort, stat, *svenska in lista:
            info = "USA:s huvudstad" if stat == "DC" else f"Stad i delstaten {namn[stat]}"
            orter.append(prick(kod, ort, stat, grupp, (svenska or [ort])[0], info))
    for lista in (huvudstader, orter):
        sara_pa_stader(lista, 9)
        for p in lista:
            p["x"], p["y"] = p.pop("sx"), p.pop("sy")
            del p["stad"]
    sjoar = [blad.till_blad(shape(f["geometry"])).simplify(0.2) for f in las(mapp, "fina_sjoar") if f["geometry"]]
    return {"lander": [], "ovriga": ovriga, "sjoar": "".join(bana(s) for s in sjoar if s.area > 25),
            "ramar": [dict(zip("xywh", [round(a, 1) for a in (r.bounds[0], r.bounds[1], r.bounds[2] - r.bounds[0], r.bounds[3] - r.bounds[1])])) for r in ramar],
            "delstater": delstater, "statshuvudstader": huvudstader, "orter": orter}


def gor_varldsdelar(blad, mapp):
    former = varldens_lander(mapp)
    ursprung = {"EU": u.NORDEN_OCH_EUROPA, "AS": u.ASIEN, "AF": u.AFRIKA, "NA": u.NORDAMERIKA, "SA": u.SYDAMERIKA, "OC": u.OCEANIEN}
    koder = {k: set(u.alla(g, ["RUS", "TUR"] if k == "EU" else ["RUS"]).split()) for k, g in ursprung.items()}
    koder["AF"].add("SAH")
    koder["NA"] |= {"PRI"}
    koder["OC"] |= {"NCL"}
    koder["AN"] = {"ATA"}
    ryssland = former["RUS"]
    vaster = Polygon([(19, 82), *u.URAL, (45, 40), (19, 40)])
    delar = {k: [former[land] for land in v] for k, v in koder.items()}
    delar["EU"].append(ryssland.intersection(vaster))
    delar["AS"].append(ryssland.difference(vaster))
    frankrike = former["FRA"]        # Franska Guyana ligger i Sydamerika
    delar["EU"] = [g if g is not frankrike else frankrike.difference(box(-70, -10, -40, 20)) for g in delar["EU"]]
    delar["SA"].append(frankrike.intersection(box(-56, 0, -50, 8)))
    ytor = forenkla({k: blad.till_blad(unary_union(v)) for k, v in delar.items()})
    return [{"id": kod, "namn": namn, "grupp": "Världsdelar", "info": info, **blad.mitten(ytor[kod]), "d": bana(ytor[kod])}
            for kod, namn, info in u.VARLDSDELAR]


def gor_risker(blad, mapp):
    """Världskartans plattor, vulkaner, jordbävningar och områden med torka, översvämning och storm."""
    delar = {}
    for f in las(mapp, "plattor"):
        delar.setdefault(f["properties"]["Code"], []).append(make_valid(shape(f["geometry"])))
    ytor = {}
    for kod, _, koder, _, _ in u.PLATTOR:
        ihop = blad.lagg_till_ratta(unary_union([g for k in koder.split() for g in delar[k]]))
        ytor[kod] = blad.till_blad(ihop.buffer(0.05).buffer(-0.05))       # tätar skarven vid datumlinjen
    ytor = forenkla(ytor)
    plattor = [{"id": kod, "namn": namn, "grupp": grupp, "info": info, **blad.mitten(ytor[kod]), "d": bana(ytor[kod])}
               for kod, namn, _, grupp, info in u.PLATTOR]
    # Varje gräns ritas en gång, och kartans ytterkant räknas inte som en gräns
    ritat, granser = unary_union(list(ytor.values())).buffer(0.5).buffer(-0.5).boundary.buffer(1.5), []
    for g in ytor.values():
        granser.append(g.boundary.difference(ritat))
        ritat = ritat.union(g.boundary.buffer(0.6))
    granser = line_merge(unary_union(granser))

    def punkt(lon, lat):
        x, y = blad.projicera(lon, lat)
        return {"x": round(x, 1), "y": round(y, 1)}

    former = varldens_lander(mapp)
    land = unary_union(list(former.values()))
    sarbara = []
    for kod, namn, var, grupp, info in u.SARBARA:
        p = {"id": kod, "namn": namn, "grupp": grupp, "info": info}
        if isinstance(var, tuple):
            p |= {**punkt(*var), "topp": True}
        else:
            g = former[var] if isinstance(var, str) else Polygon(var).buffer(0.8).buffer(-0.4)
            yta = blad.till_blad(g if isinstance(var, str) or kod == "KB" else g.intersection(land)).simplify(0.2)
            p |= {**blad.mitten(yta), "d": bana(yta), "liten": yta.area < 60}
        sarbara.append(p)
    return {"plattor": plattor, "plattgranser": linje(granser), "sarbara": sarbara,
            **{typ: [{"id": kod, "namn": namn, "grupp": grupp, "info": info, **punkt(lon, lat)} for kod, namn, lon, lat, grupp, info in lista]
               for typ, lista in {"vulkaner": u.VULKANER, "jordbavningar": u.JORDBAVNINGAR}.items()}}


def gor_plattgranser(blad, mapp):
    """Kända plattgränser som linjer, i tre sorter efter hur plattorna rör sig."""
    delar = {}
    for f in las(mapp, "plattgranser"):
        delar.setdefault(f["properties"]["Name"], []).append(shape(f["geometry"]))
    granser = []
    for kod, namn, koder, ruta, grupp, info in u.PLATTGRANSER:
        g = blad.till_blad(unary_union([d for k in koder.split() for d in delar[k]]).intersection(box(*ruta)))
        g = line_merge(unary_union([d for d in getattr(g, "geoms", [g]) if d.geom_type == "LineString"]))
        mitt = max(getattr(g, "geoms", [g]), key=lambda d: d.length).interpolate(0.5, normalized=True)
        granser.append({"id": kod, "namn": namn, "grupp": grupp, "info": info, "x": round(mitt.x, 1), "y": round(mitt.y, 1), "d": linje(g)})
    return granser


def gor_gradnat(blad):
    """Gradnätets kända linjer, punkter med koordinater, och städer med klockslag när klockan är 12 i Sverige."""
    def punkt(lon, lat):
        x, y = blad.projicera(lon, lat)
        return {"x": round(x, 1), "y": round(y, 1)}

    v, h = blad.lon0 - 180, blad.lon0 + 180
    bredd = lambda lat: LineString([blad.projicera(v + 0.001 + i * (h - v - 0.002) / 60, lat) for i in range(61)])
    langd = lambda lon: LineString([blad.projicera(lon, lat) for lat in range(-90, 91, 3)])

    linjer = [{"id": kod, "namn": namn, "grupp": "Gradnätets linjer", "info": info, **(punkt(-30, lat) if lon is None else punkt(lon, 12)),
               "d": linje(bredd(lat) if lon is None else langd(lon))} for kod, namn, lat, lon, info in u.GRADLINJER]

    grad = lambda tal, plus, minus: f"{abs(tal)}°" + (f" {plus if tal > 0 else minus}" if tal else "")
    koordinater = [{"id": kod, "namn": f"{grad(lat, 'N', 'S')}, {grad(lon, 'Ö', 'V')}", "grupp": "Norra halvklotet" if lat > 0 else "Södra halvklotet" if lat else "På ekvatorn",
                    "info": info, **punkt(lon, lat)} for kod, lat, lon, info in u.KOORDINATER]

    tider = []
    for kod, stad, zon, lon, lat in u.TIDSSTADER:
        nu = datetime(2027, 1, 15, 12, tzinfo=ZoneInfo("Europe/Stockholm"))
        dar = nu.astimezone(ZoneInfo(zon))
        skillnad = (dar.utcoffset() - nu.utcoffset()).total_seconds() / 3600
        timmar = f"{abs(skillnad):g}".replace(".", ",") + (" timme" if abs(skillnad) == 1 else " timmar")
        assert dar.date() == nu.date(), stad
        tider.append({"id": kod, "namn": dar.strftime("%H.%M"), "grupp": "Före Sverige" if skillnad > 0 else "Efter Sverige",
                      "info": f"{stad} ligger {timmar} {'före' if skillnad > 0 else 'efter'} Sverige", **punkt(lon, lat)})
    assert len({t["namn"] for t in tider}) == len(tider)

    lat_steg, lon_steg = (60, 30, 0, -30, -60), range(-150, 181, 30)
    return {"gradlinjer": linjer, "koordinater": koordinater, "tider": tider,
            "gradnat": {"d": "".join(linje(bredd(lat)) for lat in lat_steg) + "".join(linje(langd(lon)) for lon in lon_steg),
                        "text": [{"t": grad(lat, "N", "S"), **(p := punkt(v + 8, lat)), "x": round(p["x"] - (40 if abs(lat) == 60 else 0), 1)} for lat in lat_steg]
                                + [{"t": grad(lon, "Ö", "V"), **punkt(lon, -78), "glest": lon % 60 != 0} for lon in lon_steg]},
            "tidsnat": "".join(linje(langd(lon)) for lon in np.arange(-157.5, 181, 15))}


def gor_projektioner(mapp):
    """Världen som longitud och latitud till kartprojektioner/, som själv räknar om till olika projektioner.
    Länderna i u.JAMFOR får finare kust och sin verkliga yta i kvadratkilometer."""
    former = varldens_lander(mapp)
    afrika = unary_union([former[kod] for kod in [*u.alla(u.AFRIKA).split(), "SAH", "SOL"] if kod in former]).buffer(0.01).buffer(-0.01)

    def yta(g):
        """Ytan på en sfär: cylinderprojektionen (longitud, sin latitud) är ytriktig."""
        platt = transform(segmentize(g, 0.5), lambda p: np.column_stack([np.radians(p[:, 0]), np.sin(np.radians(p[:, 1]))]))
        return platt.area * 6371.007**2

    def ringar(g, minst, decimaler):
        return [[round(t, decimaler) for punkt in polygon.exterior.coords[:-1] for t in punkt] for polygon in bitar(g) if polygon.area > minst]

    koder = [k for k in former if bitar(former[k])]
    enkla = coverage_simplify([MultiPolygon(bitar(former[k])) for k in koder], 0.35)
    varlden = [r for g in enkla for r in ringar(g, 0.15, 1)]
    lander = {}
    for kod, namn in u.JAMFOR.items():
        g = afrika if kod == "AFR" else former[kod]
        minst = g.area / 400
        if kod == "RUS":        # Tjuktjerhalvön ligger på andra sidan datumlinjen
            g = unary_union([g.intersection(box(0, -90, 180, 90)), affinity.translate(g.intersection(box(-180, -90, 0, 90)), 360)])
        lander[kod] = {"namn": namn, "yta": round(yta(g)), "ringar": ringar(g.simplify(0.25 if g.area > 500 else 0.06), minst, 2)}
        print(f"  {namn}: {yta(g):,.0f} km2, {sum(map(len, lander[kod]['ringar'])) // 2} punkter")
    ut = Path(__file__).parent.parent / "kartprojektioner" / "varlden.js"
    ut.write_text("/* Skapad av karta/skapa-karta.py. Kartdata: Natural Earth (fri att använda). Longitud och latitud i grader. */\n"
                  + "const VARLDEN = " + json.dumps({"ytor": varlden, "lander": lander}, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"  {ut.name}: {ut.stat().st_size // 1024} kB")


def main(mapp, koder):
    if not koder or "projektioner" in koder:
        gor_projektioner(mapp)
        koder = [k for k in koder if k != "projektioner"]
        if not koder and len(sys.argv) > 2:
            return
    for kod in koder or u.KARTOR:
        blad = Blad(kod)
        k = blad.karta
        print(k["namn"])
        karta = {"namn": k["namn"], "i": k["i"], "runt": k["runt"], "bredd": BREDD, "hojd": blad.hojd,
                 **{"se": gor_sverige, "us": gor_usa}.get(kod, gor_lander)(blad, mapp),
                 "hav": gor_hav(blad, mapp), "floder": gor_floder(blad, mapp), "berg": gor_berg(blad, mapp)}
        if "orter" in k:
            karta["orter"] = gor_orter(blad, mapp)
        if "risker" in k:
            karta |= {**gor_risker(blad, mapp), "granser": gor_plattgranser(blad, mapp), **gor_gradnat(blad)}
        for typ, namn in {**k["aven"], **(u.RISKER_AVEN if "risker" in k else {})}.items():
            platser = {p["id"]: p for p in karta[typ]}
            for plats, lista in namn.items():
                platser[plats]["aven"] = lista
        for typ in ["lander", "landskap", "lan", "delstater", "statshuvudstader", "orter", "hav", "floder", "berg", "plattor", "vulkaner", "jordbavningar", "sarbara", "granser", "gradlinjer", "koordinater", "tider"]:
            plats_koder = [p["id"] for p in karta.get(typ, [])]
            assert len(plats_koder) == len(set(plats_koder)), f"samma kod två gånger bland {typ}"
        if "varldsdelar" in k:
            karta["varldsdelar"] = gor_varldsdelar(blad, mapp)
        if "forval" in k:
            karta["forval"] = [u.LANDER[land][0] for land in k["forval"].split()]
        ut = Path(__file__).with_name("kartor") / f"{kod}.js"
        ut.parent.mkdir(exist_ok=True)
        ut.write_text("/* Skapad av skapa-karta.py. Kartdata: Natural Earth (fri att använda). */\n"
                      + f"KARTOR.{kod} = " + json.dumps(karta, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
        print(f"  {ut.name}: {ut.stat().st_size // 1024} kB, {BREDD} x {blad.hojd}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2:])
