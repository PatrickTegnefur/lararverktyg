"""Gör om fria kartdata till karta/europa.js (länder) och karta/natur.js (hav, floder och berg).

Behövs bara om kartan ska ändras. Verktyget använder de färdiga filerna.

1. pip install shapely
2. Ladda ned filerna i KALLOR (Natural Earth, fria att använda) till en mapp från
   https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
3. python skapa-karta.py MAPPEN
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from shapely import line_merge, make_valid, transform
from shapely.geometry import Point, box, shape
from shapely.ops import polylabel, unary_union

KALLOR = {
    "lander": "ne_50m_admin_0_countries.geojson",
    "omstridda": "ne_50m_admin_0_breakaway_disputed_areas.geojson",
    "sjoar": "ne_50m_lakes.geojson",
    "orter": "ne_10m_populated_places.geojson",
    "hav": "ne_10m_geography_marine_polys.geojson",
    "berg": "ne_10m_geography_regions_polys.geojson",
    "toppar": "ne_10m_geography_regions_elevation_points.geojson",
    "floder": "ne_10m_rivers_lake_centerlines.geojson",
    "fler_floder": "ne_10m_rivers_europe.geojson",
    "grova_floder": "ne_50m_rivers_lake_centerlines.geojson",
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

# (kod i länken, svenskt namn, namn i Natural Earth, grupp, ingår i, liten)
# Flera namn med | emellan slås ihop till ett hav.
# "Ingår i": ett klick på Egeiska havet godkänns också när frågan är Medelhavet.
HAV = [
    ("AT", "Atlanten", "North Atlantic Ocean|Inner Seas|Bristol Channel", "Hav", None, False),
    ("ME", "Medelhavet", "Mediterranean Sea|Balearic Sea|Alboran Sea|Sea of Crete|Ligurian Sea|Gulf of Gabès", "Hav", None, False),
    ("OS", "Östersjön", "Baltic Sea", "Hav", None, False),
    ("NS", "Nordsjön", "North Sea", "Hav", "AT", False),
    ("NH", "Norska havet", "Norwegian Sea", "Hav", "AT", False),
    ("BH", "Barents hav", "Barents Sea", "Hav", None, False),
    ("SV", "Svarta havet", "Black Sea", "Hav", None, False),
    ("AD", "Adriatiska havet", "Adriatic Sea", "Hav", "ME", False),
    ("EG", "Egeiska havet", "Aegean Sea", "Hav", "ME", False),
    ("JO", "Joniska havet", "Ionian Sea", "Hav", "ME", False),
    ("TY", "Tyrrenska havet", "Tyrrhenian Sea", "Hav", "ME", False),
    ("IR", "Irländska sjön", "Irish Sea", "Hav", "AT", False),
    ("VI", "Vita havet", "White Sea", "Hav", None, False),
    ("AZ", "Azovska sjön", "Sea of Azov", "Hav", None, False),
    ("MA", "Marmarasjön", "Sea of Marmara", "Hav", None, True),
    ("BI", "Biscayabukten", "Bay of Biscay", "Bukter, vikar och sund", "AT", False),
    ("BV", "Bottniska viken", "Gulf of Bothnia", "Bukter, vikar och sund", "OS", False),
    ("FV", "Finska viken", "Gulf of Finland", "Bukter, vikar och sund", "OS", False),
    ("RB", "Rigabukten", "Gulf of Riga", "Bukter, vikar och sund", "OS", False),
    ("LB", "Lionbukten", "Golfe du Lion", "Bukter, vikar och sund", "ME", False),
    ("EK", "Engelska kanalen", "English Channel", "Bukter, vikar och sund", "AT", False),
    ("SK", "Skagerrak", "Skagerrak", "Bukter, vikar och sund", None, False),
    ("KA", "Kattegatt", "Kattegat", "Bukter, vikar och sund", None, False),
    ("OR", "Öresund", "Øresund", "Bukter, vikar och sund", None, True),
    ("BO", "Bosporen", "Bosporus", "Bukter, vikar och sund", None, True),
    ("GI", "Gibraltar sund", "Strait of Gibraltar", "Bukter, vikar och sund", None, True),
]
# (kod, svenskt namn, namn i Natural Earth, grupp, mynnar i)
FLODER = [
    ("DO", "Donau", ["Donau", "Danube", "Bratul Sulina"], "Stora floder", "Svarta havet"),
    ("RH", "Rhen", ["Rhein", "Rhin", "Rhine", "Waal"], "Stora floder", "Nordsjön"),
    ("VO", "Volga", ["Volga"], "Stora floder", "Kaspiska havet"),
    ("DP", "Dnepr", ["Dnipro", "Dnepre"], "Stora floder", "Svarta havet"),
    ("DN", "Don", ["Don"], "Stora floder", "Azovska sjön"),
    ("EL", "Elbe", ["Elbe"], "Stora floder", "Nordsjön"),
    ("OD", "Oder", ["Oder"], "Stora floder", "Östersjön"),
    ("WI", "Wisła", ["Vistula"], "Stora floder", "Östersjön"),
    ("SE", "Seine", ["Seine"], "Stora floder", "Engelska kanalen"),
    ("LO", "Loire", ["Loire"], "Stora floder", "Biscayabukten"),
    ("RO", "Rhône", ["Rhône"], "Stora floder", "Medelhavet"),
    ("PO", "Po", ["Po"], "Stora floder", "Adriatiska havet"),
    ("EB", "Ebro", ["Ebro"], "Stora floder", "Medelhavet"),
    ("TA", "Tajo", ["Tajo", "Tejo"], "Stora floder", "Atlanten"),
    ("TH", "Themsen", ["Thames"], "Stora floder", "Nordsjön"),
    ("GL", "Glomma", ["Glomma"], "Floder i Norden", "Oslofjorden"),
    ("GO", "Göta älv", ["Göta älv"], "Floder i Norden", "Kattegatt"),
    ("DA", "Dalälven", ["Dalälven"], "Floder i Norden", "Bottniska viken"),
    ("TO", "Torne älv", ["Torne", "Tornelven"], "Floder i Norden", "Bottniska viken"),
    ("KE", "Kemi älv", ["Kemijoki"], "Floder i Norden", "Bottniska viken"),
    ("GA", "Garonne", ["Garonne"], "Fler floder", "Biscayabukten"),
    ("DU", "Duero", ["Duero"], "Fler floder", "Atlanten"),
    ("TI", "Tisza", ["Tisa", "Tisza"], "Fler floder", "Donau"),
    ("SA", "Sava", ["Sava"], "Fler floder", "Donau"),
    ("DR", "Drava", ["Drau", "Drava"], "Fler floder", "Donau"),
    ("DS", "Dnestr", ["Dniester"], "Fler floder", "Svarta havet"),
    ("DG", "Daugava", ["Daugava"], "Fler floder", "Rigabukten"),
]
# (kod, svenskt namn, namn i Natural Earth, grupp)
BERG = [
    ("AL", "Alperna", "ALPS", "Bergskedjor"),
    ("PY", "Pyrenéerna", "PYRENEES", "Bergskedjor"),
    ("KP", "Karpaterna", "CARPATHIAN MOUNTAINS", "Bergskedjor"),
    ("AP", "Apenninerna", "APPENNINI", "Bergskedjor"),
    ("SK", "Skanderna", "KJØLEN MOUNTAINS", "Bergskedjor"),
    ("DI", "Dinariska alperna", "Dinaric Alps", "Bergskedjor"),
    ("BB", "Balkanbergen", "Balkan Mts.", "Bergskedjor"),
    ("PI", "Pindos", "Pindus Mts.", "Bergskedjor"),
    ("KB", "Kantabriska bergen", "Cord. Cantábrica", "Bergskedjor"),
    ("SN", "Sierra Nevada", "S. Nevada", "Bergskedjor"),
    ("TB", "Taurusbergen", "Taurus Mts.", "Bergskedjor"),
    ("JU", "Jurabergen", "Jura", "Mindre bergsområden"),
    ("VG", "Vogeserna", "Vosges", "Mindre bergsområden"),
    ("AR", "Ardennerna", "Ardennes", "Mindre bergsområden"),
    ("CM", "Centralmassivet", "Massif Central", "Mindre bergsområden"),
    ("HA", "Harz", "Harz", "Mindre bergsområden"),
    ("ER", "Erzgebirge", "Erzgebirge", "Mindre bergsområden"),
    ("SU", "Sudeterna", "Sudetes Mts.", "Mindre bergsområden"),
]
# (kod, namn, namn i Natural Earth, vad det är)
TOPPAR = [
    ("MB", "Mont Blanc", "Mont Blanc", "Berg i Alperna, på gränsen mellan Frankrike och Italien"),
    ("MH", "Matterhorn", "Matterhorn", "Berg i Alperna, på gränsen mellan Schweiz och Italien"),
    ("ET", "Etna", "Monte Etna", "Vulkan på Sicilien i Italien"),
    ("VE", "Vesuvius", "Vesuvio", "Vulkan vid Neapel i Italien"),
    ("OL", "Olympos", "Mount Olympus", "Berg i Grekland"),
    ("KN", "Kebnekaise", "Kebnekaise", "Sveriges högsta berg"),
    ("GH", "Galdhøpiggen", "Galdhpiggen", "Norges högsta berg"),
    ("BN", "Ben Nevis", "Ben Nevis", "Berg i Skottland, högst i Storbritannien"),
]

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


def utan_prickar(namn):
    """Å, ä och ö är trasiga i en av filerna, så namnen jämförs utan dem."""
    return "".join(t for t in namn if " " <= t < "\x7f")


def linje(geometri):
    delar = []
    for g in getattr(geometri, "geoms", [geometri]):
        if g.geom_type == "LineString":
            punkter = [f"{round(x, 1):g} {round(y, 1):g}" for x, y in g.simplify(0.25).coords]
            delar.append("M" + "L".join(punkter))
    return "".join(delar)


def pa_blad(geometri):
    """Som till_blad, men utan marginal. Används för att välja var numret ska stå."""
    return geometri.intersection(box(8, 8, BREDD - 8, HOJD - 8))


def gor_natur(mapp):
    def egenskap(f, namn):
        return f["properties"].get(namn) or f["properties"].get(namn.upper())

    ytor = {}
    for f in las(mapp, "hav"):
        if f["geometry"] and egenskap(f, "name"):
            ytor[egenskap(f, "name")] = till_blad(shape(f["geometry"]))
    hav = []
    for kod, namn, ne, grupp, inom, liten in HAV:
        # Havet ritas under länderna. Det får gå in en bit under kusten, men inte över i nästa hav.
        egna = ne.split("|")
        kant = unary_union([ytor[n].buffer(0.05) for n in egna])
        yta = kant.buffer(1.5).difference(unary_union([g for n, g in ytor.items() if n not in egna])).simplify(0.3)
        mitt = polylabel(max(getattr(pa_blad(kant), "geoms", [pa_blad(kant)]), key=lambda g: g.area), 0.5)
        hav.append({"id": kod, "namn": namn, "grupp": grupp, "inom": inom, "liten": liten,
                    "x": round(mitt.x, 1), "y": round(mitt.y, 1), "d": bana(yta)})

    delar = {}
    for kalla in ["floder", "fler_floder", "grova_floder"]:
        for f in las(mapp, kalla):
            if f["geometry"] and egenskap(f, "name"):
                delar.setdefault((kalla, utan_prickar(egenskap(f, "name"))), []).append(till_blad(shape(f["geometry"])))
    floder = []
    for kod, namn, ne, grupp, mynning in FLODER:
        # Källorna har olika floder. Ta den som har mest av floden, så att den inte ritas dubbelt.
        g = max((line_merge(unary_union([d for n in ne for d in delar.get((k, utan_prickar(n)), []) if not d.is_empty]))
                 for k in ["floder", "fler_floder", "grova_floder"]), key=lambda d: d.length)
        # Bort med bitar som råkar heta likadant någon annanstans
        langst = max(getattr(g, "geoms", [g]), key=lambda d: d.length)
        g = unary_union([d for d in getattr(g, "geoms", [g]) if d.distance(langst) < 40])
        langst = max(getattr(pa_blad(g), "geoms", [pa_blad(g)]), key=lambda d: d.length)
        mitt = langst.interpolate(0.5, normalized=True)
        floder.append({"id": kod, "namn": namn, "grupp": grupp, "info": f"Mynnar i {mynning}",
                       "x": round(mitt.x, 1), "y": round(mitt.y, 1), "d": linje(g)})
        print(f"  {namn}: {round(g.length)} enheter i {len(getattr(g, 'geoms', [g]))} delar")

    omraden = {egenskap(f, "name"): f["geometry"] for f in las(mapp, "berg")}
    toppar = {egenskap(f, "name"): f["geometry"]["coordinates"] for f in las(mapp, "toppar")
              if egenskap(f, "name") and not till_blad(shape(f["geometry"])).is_empty}
    nara_topp = unary_union([Point(projicera(*toppar[ne][:2])).buffer(26) for _, _, ne, _ in TOPPAR])
    berg = []
    for kod, namn, ne, grupp in BERG:
        yta = till_blad(shape(omraden[ne]))
        fri = pa_blad(yta).difference(nara_topp)     # så att bergsområdets nummer inte hamnar på en topp
        mitt = polylabel(max(getattr(fri, "geoms", [fri]), key=lambda g: g.area), 0.5)
        berg.append({"id": kod, "namn": namn, "grupp": grupp, "x": round(mitt.x, 1), "y": round(mitt.y, 1),
                     "d": bana(yta.simplify(0.3)), "yta": yta.area})
    berg.sort(key=lambda b: -b.pop("yta"))      # små områden ritas ovanpå stora
    for kod, namn, ne, info in TOPPAR:
        x, y = projicera(*toppar[ne][:2])
        berg.append({"id": kod, "namn": namn, "grupp": "Berg och vulkaner", "info": info, "topp": True,
                     "x": round(x, 1), "y": round(y, 1)})
    return {"hav": hav, "floder": floder, "berg": berg}


def las(mapp, namn):
    return json.loads((mapp / KALLOR[namn]).read_text(encoding="utf-8"))["features"]


def skriv(filnamn, variabel, data):
    ut = Path(__file__).with_name(filnamn)
    ut.write_text("/* Skapad av skapa-karta.py. Kartdata: Natural Earth (fri att använda). */\n"
                  + f"const {variabel} = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
                  encoding="utf-8")
    print(f"{filnamn}: {ut.stat().st_size // 1024} kB")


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
    skriv("europa.js", "EUROPA", karta)
    skriv("natur.js", "NATUR", gor_natur(mapp))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
