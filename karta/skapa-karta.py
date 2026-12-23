"""Gör om fria kartdata till karta/europa.js.

Behövs bara om kartan ska ändras. Verktyget använder den färdiga europa.js.

1. pip install shapely
2. Ladda ned de fyra filerna i KALLOR (Natural Earth, fria att använda) till en mapp från
   https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
3. python skapa-karta.py MAPPEN
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from shapely import make_valid, transform
from shapely.geometry import box, shape
from shapely.ops import unary_union

KALLOR = {
    "lander": "ne_50m_admin_0_countries.geojson",
    "omstridda": "ne_50m_admin_0_breakaway_disputed_areas.geojson",
    "sjoar": "ne_50m_lakes.geojson",
    "orter": "ne_10m_populated_places.geojson",
}

# Kod i Natural Earth: (kod i länken, land, huvudstad, grupp)
LANDER = {
    "SWE": ("SE", "Sverige", "Stockholm", "Norden"),
    "NOR": ("NO", "Norge", "Oslo", "Norden"),
    "DNK": ("DK", "Danmark", "Köpenhamn", "Norden"),
    "FIN": ("FI", "Finland", "Helsingfors", "Norden"),
    "ISL": ("IS", "Island", "Reykjavik", "Norden"),
    "EST": ("EE", "Estland", "Tallinn", "Östra Europa"),
    "LVA": ("LV", "Lettland", "Riga", "Östra Europa"),
    "LTU": ("LT", "Litauen", "Vilnius", "Östra Europa"),
    "BLR": ("BY", "Belarus", "Minsk", "Östra Europa"),
    "UKR": ("UA", "Ukraina", "Kyjiv", "Östra Europa"),
    "MDA": ("MD", "Moldavien", "Chișinău", "Östra Europa"),
    "RUS": ("RU", "Ryssland", "Moskva", "Östra Europa"),
    "GBR": ("GB", "Storbritannien", "London", "Västra och mellersta Europa"),
    "IRL": ("IE", "Irland", "Dublin", "Västra och mellersta Europa"),
    "FRA": ("FR", "Frankrike", "Paris", "Västra och mellersta Europa"),
    "BEL": ("BE", "Belgien", "Bryssel", "Västra och mellersta Europa"),
    "NLD": ("NL", "Nederländerna", "Amsterdam", "Västra och mellersta Europa"),
    "LUX": ("LU", "Luxemburg", "Luxemburg", "Västra och mellersta Europa"),
    "DEU": ("DE", "Tyskland", "Berlin", "Västra och mellersta Europa"),
    "CHE": ("CH", "Schweiz", "Bern", "Västra och mellersta Europa"),
    "AUT": ("AT", "Österrike", "Wien", "Västra och mellersta Europa"),
    "POL": ("PL", "Polen", "Warszawa", "Västra och mellersta Europa"),
    "CZE": ("CZ", "Tjeckien", "Prag", "Västra och mellersta Europa"),
    "SVK": ("SK", "Slovakien", "Bratislava", "Västra och mellersta Europa"),
    "HUN": ("HU", "Ungern", "Budapest", "Västra och mellersta Europa"),
    "PRT": ("PT", "Portugal", "Lissabon", "Södra Europa"),
    "ESP": ("ES", "Spanien", "Madrid", "Södra Europa"),
    "ITA": ("IT", "Italien", "Rom", "Södra Europa"),
    "GRC": ("GR", "Grekland", "Aten", "Södra Europa"),
    "CYP": ("CY", "Cypern", "Nicosia", "Södra Europa"),
    "TUR": ("TR", "Turkiet", "Ankara", "Södra Europa"),
    "SVN": ("SI", "Slovenien", "Ljubljana", "Balkan"),
    "HRV": ("HR", "Kroatien", "Zagreb", "Balkan"),
    "BIH": ("BA", "Bosnien och Hercegovina", "Sarajevo", "Balkan"),
    "SRB": ("RS", "Serbien", "Belgrad", "Balkan"),
    "MNE": ("ME", "Montenegro", "Podgorica", "Balkan"),
    "KOS": ("XK", "Kosovo", "Pristina", "Balkan"),
    "ALB": ("AL", "Albanien", "Tirana", "Balkan"),
    "MKD": ("MK", "Nordmakedonien", "Skopje", "Balkan"),
    "BGR": ("BG", "Bulgarien", "Sofia", "Balkan"),
    "ROU": ("RO", "Rumänien", "Bukarest", "Balkan"),
    "AND": ("AD", "Andorra", "Andorra la Vella", "Småstater"),
    "LIE": ("LI", "Liechtenstein", "Vaduz", "Småstater"),
    "MLT": ("MT", "Malta", "Valletta", "Småstater"),
    "MCO": ("MC", "Monaco", "Monaco", "Småstater"),
    "SMR": ("SM", "San Marino", "San Marino", "Småstater"),
    "VAT": ("VA", "Vatikanstaten", None, "Småstater"),
}
# Områden som ritas ihop med ett annat land
HOR_TILL = {"ALD": "FIN", "FRO": "DNK", "CYN": "CYP"}

# Projektion: Lamberts ytriktiga, centrerad på Europa (samma som EU:s kartor)
LAT0, LON0, RADIE = math.radians(52), math.radians(10), 6371.0
# Kartbladets kanter i km från mitten, och bredden i kartenheter
VANSTER, HOGER, NED, UPP = -2550, 2650, -2050, 2250
BREDD = 1000
SKALA = BREDD / (HOGER - VANSTER)
HOJD = round((UPP - NED) * SKALA)


def projicera(lon, lat):
    lam, phi = math.radians(lon) - LON0, math.radians(lat)
    k = math.sqrt(2 / (1 + math.sin(LAT0) * math.sin(phi) + math.cos(LAT0) * math.cos(phi) * math.cos(lam)))
    x = RADIE * k * math.cos(phi) * math.sin(lam)
    y = RADIE * k * (math.cos(LAT0) * math.sin(phi) - math.sin(LAT0) * math.cos(phi) * math.cos(lam))
    return (x - VANSTER) * SKALA, (UPP - y) * SKALA


def till_blad(geometri):
    """Klipper bort resten av världen, projicerar och klipper mot kartbladet."""
    g = make_valid(geometri).intersection(box(-50, 20, 90, 84))
    g = transform(g, lambda punkter: np.array([projicera(lon, lat) for lon, lat in punkter]))
    return make_valid(g).intersection(box(-5, -5, BREDD + 5, HOJD + 5))


def bana(geometri):
    """SVG-bana med en decimal. Gemensamma gränser avrundas lika, så inga glipor uppstår."""
    delar = []
    for polygon in getattr(geometri, "geoms", [geometri]):
        if polygon.geom_type != "Polygon" or polygon.area < 0.05:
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


def las(mapp, namn):
    return json.loads((mapp / KALLOR[namn]).read_text(encoding="utf-8"))["features"]


def main(mapp):
    former = {}
    for f in las(mapp, "lander"):
        kod = f["properties"]["ADM0_A3"]
        former.setdefault(HOR_TILL.get(kod, kod), []).append(make_valid(shape(f["geometry"])))
    former = {kod: unary_union(delar) for kod, delar in former.items()}

    # Natural Earth ritar Krim som ryskt. Enligt folkrätten, FN och Sverige hör Krim till Ukraina.
    # På samma sätt ritas Golanhöjderna som israeliska, men hör enligt FN till Syrien.
    for omrade, fran, till in [("Crimea", "RUS", "UKR"), ("Golan Heights", "ISR", "SYR")]:
        yta = unary_union([make_valid(shape(f["geometry"])) for f in las(mapp, "omstridda")
                           if f["properties"]["NAME"] == omrade])
        former[fran] = former[fran].difference(yta)
        former[till] = unary_union([former[till], yta.buffer(0.001)])

    stader = {f["properties"]["ADM0_A3"]: f["geometry"]["coordinates"] for f in las(mapp, "orter")
              if f["properties"]["FEATURECLA"] == "Admin-0 capital"}
    etikett = {f["properties"]["ADM0_A3"]: (f["properties"]["LABEL_X"], f["properties"]["LABEL_Y"])
               for f in las(mapp, "lander")}

    lander = []
    for kod, (kort, namn, stad, grupp) in LANDER.items():
        x, y = projicera(*etikett[kod])
        sx, sy = projicera(*stader[kod][:2])
        lander.append({"id": kort, "namn": namn, "stad": stad, "grupp": grupp,
                       "x": round(x, 1), "y": round(y, 1), "sx": round(sx, 1), "sy": round(sy, 1),
                       "d": bana(till_blad(former[kod]))})
    ovriga = "".join(bana(till_blad(g)) for kod, g in former.items() if kod not in LANDER)
    sjoar = "".join(bana(till_blad(shape(f["geometry"]))) for f in las(mapp, "sjoar")
                    if f["properties"]["scalerank"] <= 3)

    karta = {"bredd": BREDD, "hojd": HOJD, "lander": lander, "ovriga": ovriga, "sjoar": sjoar}
    ut = Path(__file__).with_name("europa.js")
    ut.write_text("/* Skapad av skapa-karta.py. Kartdata: Natural Earth (fri att använda). */\nconst EUROPA = "
                  + json.dumps(karta, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{ut.name}: {len(lander)} länder, {ut.stat().st_size // 1024} kB, {BREDD} x {HOJD}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
