#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AmbientIA — Extractor de Fuentes Libres (ONG y Portales Estatales)
==================================================================
Hackatón CoAfina 2026 | Reto 05 (AmbientIA)

Recopila reportes y conjuntos de datos sobre amenazas climáticas y soluciones
comunitarias en Argentina (AR), Colombia (CO), Ecuador (EC), República Dominicana (DO)
y Cuba (CU) utilizando exclusivamente APIs abiertas humanitarias y portales estatales:
  - ReliefWeb API (OCHA / ONU — acceso abierto humanitario)
  - IFRC GO API (Federación Internacional de la Cruz Roja — CC BY 4.0)
  - Portales Estatales de Datos Abiertos (CKAN: AR, EC, DO; Socrata: CO — CC BY 4.0)

Cruza las menciones territoriales con `AmbientIA_CHELSA_Estacional.csv` mediante
`geonameid` y exporta dos tablas CSV:
  1. `AmbientIA_Problemas_Soluciones_Tabla.csv`
     Columnas: localidad, problema_1, solucion_1, problema_2, solucion_2, problema_3, solucion_3
  2. `AmbientIA_Problemas_Soluciones_Completo.csv`
     Incluye además: geonameid, pais_iso2 y fuentes_licencia_libre

Uso desde terminal:
    python ambientia_scraping_fuentes_libres.py \
        --catalogo data/AmbientIA_CHELSA_Estacional.csv \
        --salida-dir data/
"""

from __future__ import annotations

import argparse
import os
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import pandas as pd
import requests


# ---------------------------------------------------------------------------
# 1. Configuración de países y fuentes 100 % abiertas (sin copyright comercial)
# ---------------------------------------------------------------------------
PAISES_CONFIG: Dict[str, Dict[str, Optional[str]]] = {
    "AR": {
        "iso3": "ARG",
        "nombre": "Argentina",
        "ckan": "https://datos.gob.ar/api/3/action/package_search",
        "socrata": None,
    },
    "CO": {
        "iso3": "COL",
        "nombre": "Colombia",
        "ckan": None,
        "socrata": "https://www.datos.gov.co/api/catalog/v1",
    },
    "EC": {
        "iso3": "ECU",
        "nombre": "Ecuador",
        "ckan": "https://www.datosabiertos.gob.ec/api/3/action/package_search",
        "socrata": None,
    },
    "DO": {
        "iso3": "DOM",
        "nombre": "República Dominicana",
        "ckan": "https://datos.gob.do/api/3/action/package_search",
        "socrata": None,
    },
    "CU": {
        "iso3": "CUB",
        "nombre": "Cuba",
        "ckan": None,
        "socrata": None,
    },
}

# Taxonomía estandarizada de problemas y medidas respaldadas por ONG/Estados
PATRONES_PROBLEMA: Dict[str, List[str]] = {
    "Inundaciones y crecidas fluviales": [
        "inundacion",
        "crecida",
        "desborde",
        "flood",
        "avenida torrencial",
        "lluvias intensas",
        "sudestada",
    ],
    "Deslizamientos y movimientos en masa": [
        "deslizamiento",
        "aluvion",
        "huayco",
        "landslide",
        "derrumbe",
        "remocion en masa",
    ],
    "Sequías y déficit hídrico": [
        "sequia",
        "drought",
        "deficit hidrico",
        "escasez de agua",
        "racionamiento",
    ],
    "Incendios forestales y de interfaz": [
        "incendio forestal",
        "wildfire",
        "foco igneo",
        "quema",
        "incendios",
    ],
    "Tormentas tropicales, huracanes y vientos": [
        "huracan",
        "ciclon",
        "tormenta tropical",
        "cyclone",
        "marejada",
        "vendaval",
    ],
}

SOLUCIONES_ESTANDAR_ONG_ESTADO: Dict[str, str] = {
    "Inundaciones y crecidas fluviales": (
        "Sistemas comunitarios de alerta temprana hidrológica (SAT), limpieza "
        "de cauces y drenaje urbano sostenible (IFRC/UNDRR)."
    ),
    "Deslizamientos y movimientos en masa": (
        "Monitoreo pluviométrico participativo, estabilización de taludes con "
        "bioingeniería y control de quebradas (UNGRD/SNGR)."
    ),
    "Sequías y déficit hídrico": (
        "Siembra y cosecha de agua, reservorios comunitarios, boletines "
        "agroclimáticos y protección de cabeceras de cuenca (FAO/Estado)."
    ),
    "Incendios forestales y de interfaz": (
        "Brigadas vecinales de respuesta rápida, cortafuegos preventivos y "
        "planes de manejo de reservas hídricas (SINAGIR)."
    ),
    "Tormentas tropicales, huracanes y vientos": (
        "Evacuación preventiva comunitaria, restauración de manglares/dunas "
        "costeras y comités locales PMR (Plan Tarea Vida/COE/IFRC)."
    ),
}

# Base piloto verificada (exclusivamente documentación estatal y de ONG abiertas)
CASOS_PILOTO_ESTATALES_ONG: List[Dict[str, object]] = [
    {
        "geonameid": 3832734,
        "pais_iso2": "AR",
        "localidad": "Villa General Belgrano / Calamuchita",
        "problema_1": "Incendios forestales de interfaz en invierno seco (JJA)",
        "solucion_1": "Brigadas vecinales de alerta temprana y cortafuegos comunitarios (SINAGIR / Manejo del Fuego Córdoba)",
        "problema_2": "Déficit hídrico estacional en cuencas serranas",
        "solucion_2": "Plan de Manejo de Reserva Hídrica Achala-Calamuchita y cosecha de agua de lluvia",
        "problema_3": "Erosión post-incendio y crecidas súbitas de arroyos serranos",
        "solucion_3": "Reforestación con especies nativas y monitoreo comunitario de cabeceras de cuenca",
        "fuentes_licencia_libre": "SINAGIR Argentina / CONICET / Datos Argentina (CC BY 4.0)",
    },
    {
        "geonameid": 3427761,
        "pais_iso2": "AR",
        "localidad": "Tigre",
        "problema_1": "Inundaciones por sudestadas y crecidas del estuario",
        "solucion_1": "Sistema municipal de alerta temprana hidrológica y zonificación de cota segura",
        "problema_2": "Aniegos urbanos por lluvias convectivas intensas",
        "solucion_2": "Reservorios urbanos amortiguadores y mantenimiento de drenajes pluviales",
        "problema_3": "Vulnerabilidad habitacional en islas del Delta",
        "solucion_3": "Arquitectura palafítica adaptada y protocolos vecinales de evacuación (Cruz Roja / Defensa Civil)",
        "fuentes_licencia_libre": "Datos Argentina (CC BY 4.0) / UNDRR / IFRC GO",
    },
    {
        "geonameid": 3675443,
        "pais_iso2": "CO",
        "localidad": "Manizales",
        "problema_1": "Deslizamientos en laderas urbanas por lluvias bimodales (MAM-SON)",
        "solucion_1": "Programa comunitario Guardianas de la Ladera y obras de bioingeniería en taludes",
        "problema_2": "Saturación rápida de suelos volcánicos",
        "solucion_2": "Red telemétrica de pluviómetros en tiempo real (SIMAC) integrada a alertas tempranas",
        "problema_3": "Ocupación informal en zonas de alta pendiente",
        "solucion_3": "Reasentamiento preventivo y seguro colectivo municipal ante desastres",
        "fuentes_licencia_libre": "UNGRD Colombia / Datos Abiertos CO (CC BY 4.0) / UNDRR",
    },
    {
        "geonameid": 3674962,
        "pais_iso2": "CO",
        "localidad": "Medellín",
        "problema_1": "Avenidas torrenciales en quebradas de montaña",
        "solucion_1": "Sistema de Alerta Temprana (SIATA) con sensores comunitarios de nivel y sirenas",
        "problema_2": "Islas de calor urbano y escorrentía superficial extrema",
        "solucion_2": "Red de Corredores Verdes urbanos para infiltración y regulación térmica",
        "problema_3": "Deslizamientos en bordes periurbanos de ladera",
        "solucion_3": "Monitoreo geotécnico participativo y comités barriales de gestión del riesgo",
        "fuentes_licencia_libre": "UNGRD Colombia / PNUMA / Datos Abiertos CO (CC BY 4.0)",
    },
    {
        "geonameid": 3688689,
        "pais_iso2": "CO",
        "localidad": "Bogotá",
        "problema_1": "Desabastecimiento y racionamiento en embalses durante sequías (El Niño)",
        "solucion_1": "Siembra y cosecha de agua mediante zanjas de infiltración y restauración de páramos",
        "problema_2": "Incendios en cerros orientales durante temporadas secas",
        "solucion_2": "Vigilancia comunitaria preventiva y planes de restauración ecológica estatal",
        "problema_3": "Encharcamientos en la sabana por pérdida de humedales",
        "solucion_3": "Recuperación legal e hidráulica de humedales urbanos como vasos reguladores",
        "fuentes_licencia_libre": "UNGRD Colombia / Datos Abiertos CO (CC BY 4.0) / FAO",
    },
    {
        "geonameid": 3655673,
        "pais_iso2": "EC",
        "localidad": "Ibarra",
        "problema_1": "Sequías agrícolas y veranillos prolongados en valles interandinos",
        "solucion_1": "Boletines agroclimáticos locales por WhatsApp integrando pronóstico estatal y saberes locales",
        "problema_2": "Quemas de cobertura vegetal e incendios en laderas secas",
        "solucion_2": "Reforestación comunitaria con alisos y conformación de brigadas rurales",
        "problema_3": "Pérdida de agrobiodiversidad ante estrés térmico",
        "solucion_3": "Bancos comunitarios de semillas criollas tolerantes al déficit hídrico",
        "fuentes_licencia_libre": "SNGR Ecuador / Datos Abiertos EC (CC BY 4.0) / FAO",
    },
    {
        "geonameid": 3657509,
        "pais_iso2": "EC",
        "localidad": "Guayaquil",
        "problema_1": "Inundaciones estacionales (DEF-MAM) agravadas por mareas altas",
        "solucion_1": "Restauración y protección de manglares estuarinos como barrera hidráulica natural",
        "problema_2": "Colapso del drenaje pluvial en tormentas intensas",
        "solucion_2": "Sistemas urbanos de drenaje sostenible y limpieza preventiva de canales",
        "problema_3": "Estrés térmico urbano en zonas densas",
        "solucion_3": "Arborización nativa de corredores urbanos y alerta sanitaria por olas de calor",
        "fuentes_licencia_libre": "SNGR Ecuador / IFRC GO (CC BY 4.0) / PNUMA",
    },
    {
        "geonameid": 3652462,
        "pais_iso2": "EC",
        "localidad": "Quito",
        "problema_1": "Aluviones y flujos de lodo en quebradas de laderas volcánicas",
        "solucion_1": "Estructuras de retención de sedimentos en quebradas altas y monitoreo pluviométrico participativo",
        "problema_2": "Expansión urbana sobre fajas de protección de quebradas",
        "solucion_2": "Control territorial estatal y recuperación comunitaria de bordes de quebrada",
        "problema_3": "Incendios forestales en temporada seca (JJA)",
        "solucion_3": "Vigilancia comunitaria y protocolos coordinados con la SNGR y Bomberos",
        "fuentes_licencia_libre": "SNGR Ecuador / UNDRR / ReliefWeb (OCHA)",
    },
    {
        "geonameid": 3567834,
        "pais_iso2": "CU",
        "localidad": "Baracoa",
        "problema_1": "Impacto directo de huracanes y marejadas ciclónicas (SON)",
        "solucion_1": "Plan de Estado Tarea Vida: reubicación planificada de primera línea costera y Defensa Civil preventiva",
        "problema_2": "Erosión costera e intrusión salina en acuíferos",
        "solucion_2": "Rehabilitación de dunas costeras y franjas de manglares protectores",
        "problema_3": "Incomunicación y pérdida de cultivos tras ciclones",
        "solucion_3": "Sistemas de alerta temprana comunitarios y diversificación agrícola resiliente",
        "fuentes_licencia_libre": "CITMA Cuba (Plan Tarea Vida) / ReliefWeb (OCHA) / IFRC GO",
    },
    {
        "geonameid": 3492985,
        "pais_iso2": "DO",
        "localidad": "Santa Cruz de Barahona",
        "problema_1": "Crecidas súbitas en cuenca Yaque del Sur por tormentas tropicales",
        "solucion_1": "Comités comunitarios de Prevención Mitigación y Respuesta (PMR) y alertas tempranas basadas en impacto",
        "problema_2": "Alternancia extrema entre sequía agrícola y lluvias torrenciales",
        "solucion_2": "Restauración de bosques ribereños y reservorios comunitarios de agua",
        "problema_3": "Vientos fuertes y daños en infraestructura liviana costera",
        "solucion_3": "Protocolos de acción anticipatoria del COE y Cruz Roja Dominicana antes del impacto",
        "fuentes_licencia_libre": "COE República Dominicana / Datos Abiertos DO / IFRC GO (CC BY 4.0)",
    },
]

HEADERS_HTTP = {
    "User-Agent": "AmbientIA-CoAfina2026/1.0 (+https://github.com/ambientia-coafina)"
}


# ---------------------------------------------------------------------------
# 2. Utilidades de texto y clasificación
# ---------------------------------------------------------------------------
def normalizar(txt: str) -> str:
    """Convierte a minúsculas y elimina tildes para coincidencia robusta."""
    t = str(txt).lower()
    for origen, destino in (
        ("á", "a"),
        ("é", "e"),
        ("í", "i"),
        ("ó", "o"),
        ("ú", "u"),
        ("ñ", "n"),
    ):
        t = t.replace(origen, destino)
    return t


def detectar_problemas(texto: str) -> List[str]:
    """Identifica las amenazas climáticas estandarizadas mencionadas en un texto."""
    t = normalizar(texto)
    return [
        problema
        for problema, keywords in PATRONES_PROBLEMA.items()
        if any(kw in t for kw in keywords)
    ]


# ---------------------------------------------------------------------------
# 3. Extractores de APIs abiertas (ONG internacionales + Estados)
# ---------------------------------------------------------------------------
def consultar_reliefweb(iso3: str, limite: int = 30) -> List[Dict[str, str]]:
    """Consulta reportes abiertos de ReliefWeb (OCHA/ONU, UNDRR, Cruz Roja, ONG)."""
    url = "https://api.reliefweb.int/v1/reports?appname=ambientia-coafina2026"
    payload = {
        "limit": limite,
        "filter": {
            "operator": "AND",
            "conditions": [
                {"field": "country.iso3", "value": iso3},
                {
                    "field": "theme.name",
                    "value": [
                        "Disaster Management",
                        "Climate Change and Environment",
                        "Water Sanitation Hygiene",
                    ],
                },
            ],
        },
        "fields": {
            "include": ["title", "body", "source.shortname", "date.created", "url_alias"]
        },
    }
    try:
        resp = requests.post(url, json=payload, headers=HEADERS_HTTP, timeout=15)
        resp.raise_for_status()
        items = resp.json().get("data", [])
        registros = []
        for item in items:
            fields = item.get("fields", {})
            fuentes = ", ".join(
                s.get("shortname", "") for s in fields.get("source", []) if s.get("shortname")
            )
            registros.append(
                {
                    "fuente": f"ReliefWeb ({fuentes or 'OCHA/ONG'})",
                    "licencia": "Acceso Abierto Humanitario (OCHA/ONU)",
                    "texto": f"{fields.get('title', '')} {fields.get('body', '')[:1500]}",
                    "url": fields.get("url_alias", ""),
                }
            )
        return registros
    except requests.RequestException as exc:
        print(f"[AVISO] ReliefWeb ({iso3}) no disponible: {exc}")
        return []


def consultar_ifrc(nombre_pais: str, limite: int = 20) -> List[Dict[str, str]]:
    """Consulta emergencias y planes comunitarios en IFRC GO (Cruz Roja — CC BY 4.0)."""
    url = "https://goadmin.ifrc.org/api/v2/event/"
    try:
        resp = requests.get(
            url,
            params={"search": nombre_pais, "limit": limite},
            headers=HEADERS_HTTP,
            timeout=15,
        )
        resp.raise_for_status()
        items = resp.json().get("results", [])
        return [
            {
                "fuente": "IFRC GO (Cruz Roja)",
                "licencia": "CC BY 4.0",
                "texto": f"{it.get('name', '')} {it.get('summary', '')}",
                "url": f"https://go.ifrc.org/emergencies/{it.get('id', '')}",
            }
            for it in items
        ]
    except requests.RequestException as exc:
        print(f"[AVISO] IFRC GO ({nombre_pais}) no disponible: {exc}")
        return []


def consultar_ckan_estatal(
    url_ckan: Optional[str], consulta: str = "riesgo desastres clima inundacion sequia"
) -> List[Dict[str, str]]:
    """Consulta catálogos estatales de datos abiertos basados en CKAN (CC BY 4.0)."""
    if not url_ckan:
        return []
    try:
        resp = requests.get(
            url_ckan,
            params={"q": consulta, "rows": 20},
            headers=HEADERS_HTTP,
            timeout=15,
        )
        resp.raise_for_status()
        resultados = resp.json().get("result", {}).get("results", [])
        dominio = url_ckan.split("/")[2]
        return [
            {
                "fuente": f"Portal Estatal ({dominio})",
                "licencia": "Datos Abiertos Estatales (CC BY 4.0)",
                "texto": f"{ds.get('title', '')} {ds.get('notes', '')}",
                "url": ds.get("url") or url_ckan,
            }
            for ds in resultados
        ]
    except requests.RequestException as exc:
        print(f"[AVISO] Portal CKAN ({url_ckan}) no disponible: {exc}")
        return []


def consultar_socrata_colombia(
    url_socrata: Optional[str], consulta: str = "emergencias desastres UNGRD clima"
) -> List[Dict[str, str]]:
    """Consulta el catálogo oficial de Datos Abiertos Colombia (datos.gov.co)."""
    if not url_socrata:
        return []
    try:
        resp = requests.get(
            url_socrata,
            params={"q": consulta, "limit": 20},
            headers=HEADERS_HTTP,
            timeout=15,
        )
        resp.raise_for_status()
        resultados = resp.json().get("results", [])
        registros = []
        for item in resultados:
            res = item.get("resource", {})
            registros.append(
                {
                    "fuente": "Datos Abiertos Colombia (datos.gov.co)",
                    "licencia": "Licencia Abierta Colombia (CC BY 4.0)",
                    "texto": f"{res.get('name', '')} {res.get('description', '')}",
                    "url": item.get("permalink", url_socrata),
                }
            )
        return registros
    except requests.RequestException as exc:
        print(f"[AVISO] Socrata Colombia no disponible: {exc}")
        return []


# ---------------------------------------------------------------------------
# 4. Pipeline principal de cruce espacial/textual y exportación a CSV
# ---------------------------------------------------------------------------
def construir_base_csv_libre(
    catalogo_csv: str,
    salida_dir: str = ".",
    poblacion_minima: int = 35000,
    incluir_pilotos: bool = True,
) -> pd.DataFrame:
    """
    Ejecuta la extracción en fuentes abiertas, vincula localidades del catálogo
    CHELSA v2.1 por geonameid y exporta los CSV finales.
    """
    ruta_salida = Path(salida_dir)
    ruta_salida.mkdir(parents=True, exist_ok=True)

    df_ciudades = pd.DataFrame()
    if os.path.exists(catalogo_csv):
        df_cat = pd.read_csv(catalogo_csv)
        df_ciudades = df_cat[df_cat["poblacion_geonames"] >= poblacion_minima].copy()
        df_ciudades["nombre_norm"] = df_ciudades["nombre"].apply(normalizar)
        print(
            f"[INFO] Catálogo cargado: {len(df_cat)} localidades "
            f"({len(df_ciudades)} indexadas con >= {poblacion_minima:,} hab.)."
        )
    else:
        print(
            f"[AVISO] No se encontró '{catalogo_csv}'. "
            "Se exportarán únicamente los casos piloto verificados."
        )

    hallazgos: Dict[Tuple[int, str, str], Dict[str, object]] = {}

    if not df_ciudades.empty:
        for iso2, cfg in PAISES_CONFIG.items():
            print(f"[INFO] Consultando APIs abiertas para {cfg['nombre']} ({iso2})...")
            documentos: List[Dict[str, str]] = []
            documentos.extend(consultar_reliefweb(str(cfg["iso3"])))
            documentos.extend(consultar_ifrc(str(cfg["nombre"])))
            documentos.extend(consultar_ckan_estatal(cfg["ckan"]))
            documentos.extend(consultar_socrata_colombia(cfg["socrata"]))

            ciudades_pais = df_ciudades[df_ciudades["pais_iso2"] == iso2]
            for doc in documentos:
                texto_norm = normalizar(doc["texto"])
                problemas = detectar_problemas(texto_norm)
                if not problemas:
                    continue

                for _, row in ciudades_pais.iterrows():
                    nom_norm = row["nombre_norm"]
                    if len(nom_norm) >= 5 and re.search(
                        rf"\b{re.escape(nom_norm)}\b", texto_norm
                    ):
                        clave = (int(row["geonameid"]), str(row["nombre"]), iso2)
                        entry = hallazgos.setdefault(
                            clave, {"pares": [], "fuentes": set()}
                        )
                        for prob in problemas:
                            par = (prob, SOLUCIONES_ESTANDAR_ONG_ESTADO[prob])
                            if par not in entry["pares"]:
                                entry["pares"].append(par)
                        entry["fuentes"].add(f"{doc['fuente']} [{doc['licencia']}]")

    filas: List[Dict[str, object]] = []
    geonameids_existentes = set()

    # 1) Incorporar casos piloto verificados (estatal + ONG) como línea base
    if incluir_pilotos:
        for caso in CASOS_PILOTO_ESTATALES_ONG:
            filas.append(caso)
            geonameids_existentes.add(int(caso["geonameid"]))

    # 2) Agregar nuevas localidades detectadas en tiempo real por el scraping libre
    for (gid, loc, iso2), data in hallazgos.items():
        if gid in geonameids_existentes:
            continue
        pares: List[Tuple[str, str]] = list(data["pares"])[:3]
        while len(pares) < 3:
            pares.append(("", ""))
        filas.append(
            {
                "geonameid": gid,
                "pais_iso2": iso2,
                "localidad": loc,
                "problema_1": pares[0][0],
                "solucion_1": pares[0][1],
                "problema_2": pares[1][0],
                "solucion_2": pares[1][1],
                "problema_3": pares[2][0],
                "solucion_3": pares[2][1],
                "fuentes_licencia_libre": " | ".join(sorted(data["fuentes"])),
            }
        )

    df_completo = pd.DataFrame(filas)

    csv_completo = ruta_salida / "AmbientIA_Problemas_Soluciones_Completo.csv"
    csv_tabla = ruta_salida / "AmbientIA_Problemas_Soluciones_Tabla.csv"

    df_completo.to_csv(csv_completo, index=False, encoding="utf-8-sig")

    columnas_tabla = [
        "localidad",
        "problema_1",
        "solucion_1",
        "problema_2",
        "solucion_2",
        "problema_3",
        "solucion_3",
    ]
    df_completo[columnas_tabla].to_csv(csv_tabla, index=False, encoding="utf-8-sig")

    print(f"[OK] Archivo completo guardado en: {csv_completo} ({len(df_completo)} localidades)")
    print(f"[OK] Archivo de tabla guardado en: {csv_tabla}")
    return df_completo


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Extractor de amenazas climáticas y soluciones comunitarias desde "
            "fuentes 100 % abiertas (ONG y portales estatales) para AmbientIA."
        )
    )
    parser.add_argument(
        "--catalogo",
        default="AmbientIA_CHELSA_Estacional.csv",
        help="Ruta al archivo maestro AmbientIA_CHELSA_Estacional.csv",
    )
    parser.add_argument(
        "--salida-dir",
        default=".",
        help="Directorio donde se guardarán los archivos CSV generados.",
    )
    parser.add_argument(
        "--poblacion-min",
        type=int,
        default=35000,
        help="Población mínima para indexación textual de localidades.",
    )
    parser.add_argument(
        "--solo-scraping",
        action="store_true",
        help="Si se activa, omite los 10 casos piloto y exporta solo hallazgos de la consulta en vivo.",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    construir_base_csv_libre(
        catalogo_csv=args.catalogo,
        salida_dir=args.salida_dir,
        poblacion_minima=args.poblacion_min,
        incluir_pilotos=not args.solo_scraping,
    )
