"""Build the AmbientIA catalogue and basin profiles from the team CSV."""

import argparse
import csv
import hashlib
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FILENAME = "resultado_final_variables_modelo.csv"
SOURCE_ROOT = "https://github.com/lazaropamela/Ciclon-de-datos"
SOURCE_REF = "88964db1ee6a5fc1b221a15622e040612c578655"
VARIABLES = [
    ("temp_media_anual_subcuenca_c", "Temperatura media anual", "°C", False),
    ("amplitud_termica_anual_c", "Amplitud térmica anual", "°C", False),
    ("lluvia_anual_subcuenca_mm", "Precipitación anual", "mm/año", True),
    ("evapot_potencial_anual_subcuenca_mm", "Evapotranspiración potencial", "mm/año", False),
    ("escorrentia_superficial_anual_mm", "Escorrentía superficial", "mm/año", True),
    ("estacionalidad_lluvia_cv", "Estacionalidad de la lluvia", "razón", False),
    ("elevacion_media_subcuenca_m", "Elevación media", "m s.n.m.", True),
    ("pendiente_media_subcuenca_grados", "Pendiente media", "°", True),
    ("suelo_arcilla_subcuenca_pct", "Arcilla en el suelo", "%", False),
    ("suelo_arena_subcuenca_pct", "Arena en el suelo", "%", False),
    ("carbono_organico_suelo_subcuenca_t_ha", "Carbono orgánico del suelo", "t/ha", True),
    ("erosion_suelo_subcuenca_kg_ha_anio", "Erosión del suelo", "kg/ha/año", True),
    ("bosque_2000_subcuenca_pct", "Cobertura boscosa (2000)", "%", False),
]
LENSES = {
    "balanceado": {"label": "Balanceado", "columns": list(range(13))},
    "climatico": {"label": "Clima", "columns": [0, 1, 2, 3, 5]},
    "hidrologico": {"label": "Agua", "columns": [2, 3, 4, 5, 6, 7, 11, 12]},
}


def numeric(value):
    if not value.strip() or value.strip().lower() in {"na", "nan"}:
        return None
    result = float(value)
    if not math.isfinite(result):
        raise ValueError(f"Valor ambiental inválido: {value}")
    return result


def percentile(ordered, fraction):
    position = fraction * (len(ordered) - 1)
    low = int(position)
    high = min(low + 1, len(ordered) - 1)
    return ordered[low] + (ordered[high] - ordered[low]) * (position - low)


def transform(value, logarithmic):
    return math.copysign(math.log1p(abs(value)), value) if logarithmic else value


def write_json(filename, data):
    destination = ROOT / "data" / filename
    temporary = destination.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    temporary.replace(destination)


def generate(csv_path, source_ref):
    basins = []
    basin_indices = {}
    communities = []
    countries = {}
    clusters = {}
    seen_ids = set()
    with csv_path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        for row in reader:
            identifier = int(row["id_localidad"])
            name, code, country = (row[key].strip() for key in ("comunidad", "codigo_pais", "pais"))
            latitude, longitude = float(row["latitud"]), float(row["longitud"])
            basin = int(row["id_subcuenca"])
            cluster = int(row["cluster"])
            cluster_name = row["nombre_cluster"].strip()
            if identifier in seen_ids or len(code) != 2 or not (code.isascii() and code.isalpha() and code.isupper()) \
                    or not name or not country or not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
                raise ValueError(f"Identidad o coordenadas inválidas en la fila {reader.line_num}")
            seen_ids.add(identifier)
            if countries.setdefault(code, country) != country or clusters.setdefault(cluster, cluster_name) != cluster_name:
                raise ValueError(f"Etiqueta inconsistente en la fila {reader.line_num}")
            values = [numeric(row[key]) for key, *_ in VARIABLES]
            if basin not in basin_indices:
                basin_indices[basin] = len(basins)
                basins.append([basin, *values])
            basin_index = basin_indices[basin]
            if values != basins[basin_index][1:]:
                raise ValueError(f"Indicadores distintos para la subcuenca {basin}")
            communities.append([identifier, name, code, latitude, longitude, basin_index, cluster])
    if not communities:
        raise ValueError("El CSV no contiene localidades.")

    variables = []
    for column, (key, label, unit, logarithmic) in enumerate(VARIABLES, start=1):
        ordered = sorted(transform(row[column], logarithmic) for row in basins if row[column] is not None)
        if not ordered:
            raise ValueError(f"Faltan todos los datos de {key}.")
        low, high = percentile(ordered, 0.01), percentile(ordered, 0.99)
        if high == low:
            low, high = ordered[0], ordered[-1]
        variables.append({"key": key, "label": label, "unit": unit, "logarithmic": logarithmic, "low": low, "high": high})

    revision = hashlib.sha256(csv_path.read_bytes()).hexdigest()
    attribution = {
        "filename": FILENAME,
        "url": f"{SOURCE_ROOT}/blob/{source_ref}/model/resultados/{FILENAME}",
        "license": "ODbL 1.0",
        "license_url": "https://opendatacommons.org/licenses/odbl/1-0/",
        "credits": "Equipo Ciclón de Datos, GeoNames (CC BY 4.0), BasinATLAS v1.0 (Linke et al., CC BY 4.0), SoilGrids1km (Hengl et al., ODbL 1.0).",
    }
    write_json("catalogo-ciclon.json", {"revision": revision, "source": attribution, "communities": communities, "basins": basins})
    write_json("metodo-ciclon.json", {
        "revision": revision,
        "source": attribution,
        "total": len(communities),
        "basins": len(basins),
        "countries": countries,
        "clusters": clusters,
        "variables": variables,
        "lenses": LENSES,
    })
    print(f"{len(communities)} localidades, {len(countries)} países y territorios, {len(basins)} subcuencas.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    project_csv = ROOT.parent / "model" / "resultados" / FILENAME
    parser.add_argument("csv", nargs="?", type=Path,
                        default=project_csv if project_csv.is_file() else ROOT.parent / "datos-modelo-ciclon" / FILENAME)
    parser.add_argument("--source-ref", default=SOURCE_REF, help="Git commit of the CSV in the team repository.")
    args = parser.parse_args()
    generate(args.csv, args.source_ref)
