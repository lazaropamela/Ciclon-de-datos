"""Preparar el catálogo web con los casos de la carpeta noticia_final."""

import argparse
import csv
import json
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
CASE_COMMIT = "94f22400f6c5a6a45f58181827bb41f36b390888"
# Copias oficiales de los mismos informes en el repositorio público de documentos.
PUBLIC_REPORT_URLS = {
    "BM_Adaptacion_Urbana_Casos_Estudio_Nicaragua.pdf": "https://documents1.worldbank.org/curated/en/473491468289804397/pdf/639080BRI0Pro000Box0361531B0PUBLIC0.pdf",
    "BM_Adapting_to_Adversity_Climate_Risks_LAC_2026.pdf": "https://documents1.worldbank.org/curated/en/099062626161597993/pdf/P506095-4299ea3d-d7ac-4469-b6b6-34ccf6b0793a.pdf",
    "BM_Catalogue_Nature_Based_Solutions_Urban_Resilience.pdf": "https://documents1.worldbank.org/curated/en/502101636360985715/pdf/A-Catalogue-of-Nature-based-Solutions-for-Urban-Resilience.pdf",
    "BM_Hoja_de_Ruta_Accion_Climatica_LAC_2021_2025.pdf": "https://documents1.worldbank.org/curated/en/099720409072239232/pdf/P175739-3b207cc1-29b1-49cf-a7e0-099d63f371b7.pdf",
    "BM_Manglares_Proteccion_Costera_Huracanes_Caribe.pdf": "https://documents1.worldbank.org/curated/en/174441638210732041/pdf/Mangroves-as-Coastal-Protection-for-Local-Economic-Activities-from-Hurricanes-in-the-Caribbean.pdf",
    "BM_Manglares_Proteccion_Marejadas_Clima_Cambiante.pdf": "https://documents1.worldbank.org/curated/en/703121468000269119/pdf/WPS7596.pdf",
    "BM_Soluciones_Basadas_Naturaleza_Resiliencia_Caribe.pdf": "https://documents1.worldbank.org/curated/en/779381635295766132/pdf/360-Resilience-A-Guide-to-Prepare-the-Caribbean-for-a-New-Generation-of-Shocks-Nature-Based-Solutions-for-Improving-Resilience-in-the-Caribbean.pdf",
}
TITLES = {
    "NF-01": "Drenaje y protección vecinal frente a inundaciones",
    "NF-02": "Recuperación de laderas y movilidad por cable",
    "NF-03": "Drenaje sostenible con presupuesto participativo",
    "NF-04": "Planificación urbana con mapas de riesgo",
    "NF-05": "Seguridad de tenencia y obras de prevención vecinal",
    "NF-06": "Alertas y patrullas comunitarias contra la deforestación",
    "NF-07": "Cisternas familiares para cosechar agua de lluvia",
    "NF-08": "Seguros climáticos para agricultores y arrecifes",
    "NF-09": "Apoyo productivo a hogares rurales ante choques climáticos",
    "NF-10": "Humedales, jardines de lluvia y espacios verdes",
    "NF-11": "Corredores verdes, espacios barriales y chinampas",
    "NF-12": "Huertos comunitarios con agua tratada",
    "NF-13": "Jardín de lluvia y bosque de bolsillo",
    "NF-14": "Reúso de agua y sistemas silvopastoriles",
    "NF-15": "Manglares para proteger comunidades costeras",
    "NF-16": "Defensas costeras con manglares y diques",
    "NF-17": "Viveros comunitarios de manglar en Isla de Chira",
    "NF-18": "Alertas comunitarias para crecidas y huracanes",
    "NF-19": "Gestión del agua y cultivos tolerantes a la sequía",
    "NF-20": "Reservorios y cultivos tolerantes en el Corredor Seco",
    "NF-21": "Alerta temprana de sequía en el altiplano de Puno",
}

# Ubicaciones concretas contrastadas con GeoNames y el catálogo de AmbientIA.
# Las filas restantes describen regiones o varios ámbitos, incluso si el CSV
# nombra localidades representativas. Esas referencias no identifican un sitio de aplicación.
LOCALITY_IDS = {
    "NF-01": ["ni-3619194"],
    "NF-02": ["co-3674962"],
    "NF-03": ["br-3452925"],
    "NF-04": ["hn-3610613"],
    "NF-10": ["co-3688689"],
    "NF-11": ["mx-3530597", "mx-3532497", "mx-3514450"],
    "NF-12": ["pe-3936456"],
    "NF-13": ["br-3448439"],
}


def read_csv(directory, filename):
    with (directory / filename).open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def https_url(value):
    url = urlsplit(value.strip())
    if url.scheme not in {"http", "https"} or not url.hostname or url.username:
        raise ValueError(f"Enlace inválido: {value}")
    return url._replace(scheme="https").geturl()


def main(source_dir):
    catalogue = json.loads((ROOT / "data/catalogo-ciclon.json").read_text(encoding="utf-8"))
    cluster_by_locality = {
        f"{country.lower()}-{geo_id}": cluster
        for geo_id, _, country, _, _, _, cluster in catalogue["communities"]
    }
    sources = {
        row["archivo_pdf"]: {
            "title": row["titulo"],
            "author": row["autores"],
            "publisher": row["institucion"],
            "year": row["anio"],
            "url": https_url(PUBLIC_REPORT_URLS.get(row["archivo_pdf"], row["url_repositorio"])),
            "licenseUrl": https_url(row["url_licencia"]),
        }
        for row in read_csv(source_dir, "catalogo_fuentes_y_casos.csv")
    }
    cases = []
    for row in read_csv(source_dir, "casos_comunitarios_extraidos.csv"):
        case_id = row["id_caso"]
        clusters = sorted({int(value) for value in row["cluster"].split(";")})
        locality_ids = LOCALITY_IDS.get(case_id, [])
        if any(cluster_by_locality.get(locality_id) not in clusters for locality_id in locality_ids):
            raise ValueError(f"Revisar la vinculación de {case_id} con el catálogo vigente")
        source = row["archivo_pdf"]
        if source not in sources:
            raise ValueError(f"Falta el informe de {case_id}")
        cases.append({
            "id": case_id,
            "title": TITLES[case_id],
            "scope": row["comunidad_o_region"],
            "country": row["pais"],
            "problem": row["amenaza_climatica"],
            "action": row["herramienta_o_solucion"],
            "outcome": row["resultado_o_mecanismo"],
            "source": source,
            "page": row["pagina_pdf"],
            "license": row["licencia"],
            "localityIds": locality_ids,
            "clusters": clusters,
        })

    if len(cases) != len(TITLES) or {case["id"] for case in cases} != TITLES.keys():
        raise ValueError("Falta revisar la lista de casos del CSV")
    payload = {"catalogueRevision": catalogue["revision"], "caseCommit": CASE_COMMIT, "sources": sources, "cases": cases}
    destination = ROOT / "assets/soluciones-ambientales.json"
    destination.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(cases)} casos preparados con {len(sources)} fuentes.")


if __name__ == "__main__":
    project_sources = ROOT.parent / "noticia_final"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "source_dir", nargs="?", type=Path,
        default=project_sources if project_sources.is_dir() else ROOT / "data-private",
        help="Carpeta con los dos CSV de noticia_final.",
    )
    main(parser.parse_args().source_dir)
