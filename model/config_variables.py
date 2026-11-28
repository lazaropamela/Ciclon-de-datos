"""
Configuracion central y diccionario estadistico auditable para AmbientIA (Reto 05 · CoAfina 2026).

Diseno en dos capas:
  - Capa 1 (Tipologia operativa de subcuencas): 13 variables biofisicas con seleccion explicita
    (baja colinealidad, sin fuga de datos, bloques tematicos equilibrados para que ninguna variable
    aislada domine el espacio metrico).
  - Capa 2 (Motor de comunidades gemelas - Gower robusto): 4 lentes operativos alineados con
    AmbientIA (Balanceado, Climatico, Hidrologico y Presion Humana e Interfaz), con transformacion
    log1p + escalado por percentiles P1-P99 y manejo explicito de nulos sin imputar ceros.
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd

BASE_V2_DIR = Path(__file__).resolve().parent
_CANDIDATOS_CSV = [
    BASE_V2_DIR.parent / "data" / "basinatlas" / "ambientia_lac_comunidades_basinatlas_v10.zip",
    BASE_V2_DIR.parent / "data" / "basinatlas" / "ambientia_lac_comunidades_basinatlas_v10.csv",
    BASE_V2_DIR.parent / "ambientia_lac_comunidades_basinatlas_v10.csv",
    BASE_V2_DIR / "ambientia_lac_comunidades_basinatlas_v10.csv",
]
DATA_CSV_DEFAULT = next((p for p in _CANDIDATOS_CSV if p.exists()), _CANDIDATOS_CSV[0])
OUT_DIR_DEFAULT = BASE_V2_DIR / "resultados"

SEED = 42
CELDA_GRADOS = 5.0
N_SPLITS_ESPACIALES = 10
TEST_SIZE_ESPACIAL = 0.20
VARIANZA_PCA = 0.90
K_CANDIDATOS = (3, 4, 5)
N_SUBMUESTRA_GOWER = 3500

MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]

# =============================================================================
# CAPA 1 · BLOQUES BIOFISICOS PARA TIPOLOGIA OPERATIVA DE SUBCUENCAS
# =============================================================================
# Criterio experto + auditoria de colinealidad (|rho_Spearman| <= 0.85):
# - Se conservan temp_media_anual y lluvia_anual por su alta interpretabilidad.
# - Se incorporan amplitud_termica_anual_c y estacionalidad_lluvia_cv desde las
#   series mensuales ya disponibles en el CSV (distingue Andes tropicales isotermicos
#   de sierras templadas/australes estacionales como Villa Yacanto o Patagonia).
# - Se excluyen variables redundantes con |rho| > 0.90 (indice_aridez, agua_en_suelo,
#   evapot_real, indice_humedad, temp_min, temp_max), aunque se conservan en perfiles.
# - bosque_2000 se integra en el bloque suelo_cobertura (5 variables -> 5% de peso)
#   para corregir el sobrepeso del 20% que en v1 desplazaba zonas aridas a clusters humedos.

BLOQUES_CAPA1: dict[str, list[str]] = {
    "regimen_termico": [
        "temp_media_anual_subcuenca_c",
        "amplitud_termica_anual_c",
    ],
    "balance_hidrico": [
        "lluvia_anual_subcuenca_mm",
        "evapot_potencial_anual_subcuenca_mm",
        "escorrentia_superficial_anual_mm",
        "estacionalidad_lluvia_cv",
    ],
    "relieve": [
        "elevacion_media_subcuenca_m",
        "pendiente_media_subcuenca_grados",
    ],
    "suelo_cobertura": [
        "suelo_arcilla_subcuenca_pct",
        "suelo_arena_subcuenca_pct",
        "carbono_organico_suelo_subcuenca_t_ha",
        "erosion_suelo_subcuenca_kg_ha_anio",
        "bosque_2000_subcuenca_pct",
    ],
}

# Pesos explicitos por bloque (suman 1.0 -> varianza proporcional controlada)
PESOS_BLOQUE_CAPA1: dict[str, float] = {
    "regimen_termico": 0.25,
    "balance_hidrico": 0.30,
    "relieve": 0.20,
    "suelo_cobertura": 0.25,
}

FEATURES_CAPA1: list[str] = [v for vs in BLOQUES_CAPA1.values() for v in vs]

# Variables muy asimetricas que requieren log1p antes de Gower (evita que outliers aplasten [0,1])
LOG1P_VARS: set[str] = {
    "lluvia_anual_subcuenca_mm",
    "escorrentia_superficial_anual_mm",
    "caudal_natural_anual_m3s",
    "erosion_suelo_subcuenca_kg_ha_anio",
    "carbono_organico_suelo_subcuenca_t_ha",
    "elevacion_media_subcuenca_m",
    "pendiente_media_subcuenca_grados",
    "densidad_poblacional_subcuenca_hab_km2",
    "extension_urbana_subcuenca_pct",
    "poblacion_subcuenca_hab",
    "manglar_subcuenca_pct",
}

# Variables que NO entran al clustering biofisico, usadas solo para perfilar o validar
VARS_PRESION_HUMANA: list[str] = [
    "cultivos_subcuenca_pct",
    "pasturas_subcuenca_pct",
    "extension_urbana_subcuenca_pct",
    "densidad_poblacional_subcuenca_hab_km2",
    "huella_humana_2009_subcuenca",
    "cambio_huella_humana_93_09",
]

VARS_CONTEXTO_ADICIONAL: list[str] = [
    "temp_min_mensual_subcuenca_c",
    "temp_max_mensual_subcuenca_c",
    "evapot_real_anual_subcuenca_mm",
    "indice_aridez_subcuenca",
    "agua_en_suelo_anual_subcuenca_pct",
    "meses_deficit_hidrico",
    "caudal_natural_anual_m3s",
    "es_subcuenca_costera",
    "manglar_subcuenca_pct",
]

VARS_PERFIL_COMPLETO: list[str] = list(
    dict.fromkeys(FEATURES_CAPA1 + VARS_CONTEXTO_ADICIONAL + VARS_PRESION_HUMANA)
)

# Etiquetas legibles y unidades para tablas, graficos y narrativa explicable
META_VARIABLES: dict[str, tuple[str, str]] = {
    "temp_media_anual_subcuenca_c": ("Temperatura media anual", "°C"),
    "amplitud_termica_anual_c": ("Amplitud térmica anual", "°C"),
    "temp_min_mensual_subcuenca_c": ("Temperatura mín. mensual", "°C"),
    "temp_max_mensual_subcuenca_c": ("Temperatura máx. mensual", "°C"),
    "lluvia_anual_subcuenca_mm": ("Precipitación anual", "mm/año"),
    "evapot_potencial_anual_subcuenca_mm": ("Evapotranspiración potencial (PET)", "mm/año"),
    "evapot_real_anual_subcuenca_mm": ("Evapotranspiración real (AET)", "mm/año"),
    "indice_aridez_subcuenca": ("Índice de aridez (P/PET)", "razón"),
    "escorrentia_superficial_anual_mm": ("Escorrentía superficial anual", "mm/año"),
    "agua_en_suelo_anual_subcuenca_pct": ("Agua en suelo anual", "%"),
    "estacionalidad_lluvia_cv": ("Estacionalidad de lluvia (CV)", "adim."),
    "meses_deficit_hidrico": ("Meses con déficit hídrico (P<PET)", "meses"),
    "caudal_natural_anual_m3s": ("Caudal natural anual", "m³/s"),
    "elevacion_media_subcuenca_m": ("Elevación media", "m s.n.m."),
    "pendiente_media_subcuenca_grados": ("Pendiente media", "°"),
    "suelo_arcilla_subcuenca_pct": ("Arcilla en suelo", "%"),
    "suelo_arena_subcuenca_pct": ("Arena en suelo", "%"),
    "carbono_organico_suelo_subcuenca_t_ha": ("Carbono orgánico del suelo", "t/ha"),
    "erosion_suelo_subcuenca_kg_ha_anio": ("Erosión del suelo", "kg/ha/año"),
    "bosque_2000_subcuenca_pct": ("Cobertura boscosa (año 2000)", "%"),
    "cultivos_subcuenca_pct": ("Superficie de cultivos", "%"),
    "pasturas_subcuenca_pct": ("Superficie de pasturas", "%"),
    "extension_urbana_subcuenca_pct": ("Extensión urbana (BasinATLAS)", "%"),
    "densidad_poblacional_subcuenca_hab_km2": ("Densidad poblacional", "hab/km²"),
    "huella_humana_2009_subcuenca": ("Huella humana (2009)", "índice 0-50"),
    "cambio_huella_humana_93_09": ("Cambio huella humana (1993-2009)", "Δ índice"),
    "es_subcuenca_costera": ("Condición costera", "0/1"),
    "manglar_subcuenca_pct": ("Cobertura de manglar", "%"),
}

# =============================================================================
# CAPA 2 · LENTES DE SIMILITUD DE AMBIENTIA (GOWER ROBUSTO PAR-A-PAR)
# =============================================================================
LENTES_AMBIENTIA: dict[str, dict[str, float]] = {
    "balanceado": {
        "temp_media_anual_subcuenca_c": 0.12,
        "amplitud_termica_anual_c": 0.08,
        "lluvia_anual_subcuenca_mm": 0.12,
        "estacionalidad_lluvia_cv": 0.08,
        "indice_aridez_subcuenca": 0.08,
        "elevacion_media_subcuenca_m": 0.10,
        "pendiente_media_subcuenca_grados": 0.06,
        "caudal_natural_anual_m3s": 0.06,
        "escorrentia_superficial_anual_mm": 0.06,
        "bosque_2000_subcuenca_pct": 0.08,
        "extension_urbana_subcuenca_pct": 0.06,
        "densidad_poblacional_subcuenca_hab_km2": 0.05,
        "huella_humana_2009_subcuenca": 0.05,
    },
    "climatico": {
        "temp_media_anual_subcuenca_c": 0.24,
        "amplitud_termica_anual_c": 0.18,
        "lluvia_anual_subcuenca_mm": 0.22,
        "estacionalidad_lluvia_cv": 0.14,
        "evapot_potencial_anual_subcuenca_mm": 0.10,
        "indice_aridez_subcuenca": 0.12,
    },
    "hidrologico": {
        "caudal_natural_anual_m3s": 0.18,
        "escorrentia_superficial_anual_mm": 0.18,
        "lluvia_anual_subcuenca_mm": 0.14,
        "agua_en_suelo_anual_subcuenca_pct": 0.12,
        "elevacion_media_subcuenca_m": 0.12,
        "pendiente_media_subcuenca_grados": 0.10,
        "erosion_suelo_subcuenca_kg_ha_anio": 0.08,
        "bosque_2000_subcuenca_pct": 0.08,
    },
    "presion_humana": {
        "extension_urbana_subcuenca_pct": 0.22,
        "densidad_poblacional_subcuenca_hab_km2": 0.18,
        "huella_humana_2009_subcuenca": 0.20,
        "cambio_huella_humana_93_09": 0.12,
        "cultivos_subcuenca_pct": 0.10,
        "pasturas_subcuenca_pct": 0.08,
        "bosque_2000_subcuenca_pct": 0.10,
    },
    "costero_manglar": {
        "es_subcuenca_costera": 0.25,
        "manglar_subcuenca_pct": 0.22,
        "elevacion_media_subcuenca_m": 0.13,
        "temp_media_anual_subcuenca_c": 0.12,
        "lluvia_anual_subcuenca_mm": 0.10,
        "estacionalidad_lluvia_cv": 0.06,
        "extension_urbana_subcuenca_pct": 0.06,
        "huella_humana_2009_subcuenca": 0.06,
    },
}


def calcular_pesos_vector_capa1(features: list[str] = FEATURES_CAPA1) -> np.ndarray:
    """
    Devuelve el vector de factores multiplicativos w_j tal que la varianza aportada
    por cada bloque b (sum_{j in b} w_j^2) coincide exactamente con PESOS_BLOQUE_CAPA1[b].
    """
    w = np.ones(len(features), dtype=float)
    for bloque, cols in BLOQUES_CAPA1.items():
        activas = [c for c in cols if c in features]
        if not activas:
            continue
        peso_bloque = PESOS_BLOQUE_CAPA1[bloque]
        factor = np.sqrt(peso_bloque / len(activas))
        for c in activas:
            w[features.index(c)] = factor
    return w


def enriquecer_variables_derivadas(df: pd.DataFrame) -> pd.DataFrame:
    """Agrega variables derivadas auditables sin fragmentar el DataFrame."""
    pre_cols = [f"lluvia_{m}_mm" for m in MESES]
    pet_cols = [f"evapot_potencial_{m}_mm" for m in MESES]

    pre_mat = df[pre_cols].to_numpy(dtype=float)
    pet_mat = df[pet_cols].to_numpy(dtype=float)

    valid_pre = np.isfinite(pre_mat).any(axis=1)
    pre_mean = np.full(len(df), np.nan, dtype=float)
    pre_std = np.full(len(df), np.nan, dtype=float)
    pre_mean[valid_pre] = np.nanmean(pre_mat[valid_pre], axis=1)
    pre_std[valid_pre] = np.nanstd(pre_mat[valid_pre], axis=1)
    # CV robusto (evita division por cero en desiertos hiperaridos con 0 mm anuales)
    estac_cv = np.where(valid_pre, pre_std / (pre_mean + 1.0), np.nan)

    meses_def = np.sum(pre_mat < pet_mat, axis=1).astype(float)
    invalid_def = np.isnan(pre_mat).any(axis=1) | np.isnan(pet_mat).any(axis=1)
    meses_def[invalid_def] = np.nan

    # Cobertura de manglar combinada (max entre GLC2000 salino y humedal costero manglar)
    m1 = df["cob_08_bosque_inundable_salino_manglar_subcuenca_pct"].to_numpy(dtype=float)
    m2 = df["humedal_06_humedal_costero_manglar_subcuenca_pct"].to_numpy(dtype=float)
    manglar = np.where(np.isnan(m1) & np.isnan(m2), np.nan, np.fmax(np.nan_to_num(m1, nan=0.0), np.nan_to_num(m2, nan=0.0)))

    derivadas = pd.DataFrame(
        {
            "amplitud_termica_anual_c": df["temp_max_mensual_subcuenca_c"] - df["temp_min_mensual_subcuenca_c"],
            "estacionalidad_lluvia_cv": estac_cv,
            "meses_deficit_hidrico": meses_def,
            "cambio_huella_humana_93_09": df["huella_humana_2009_subcuenca"] - df["huella_humana_1993_subcuenca"],
            "manglar_subcuenca_pct": manglar,
        },
        index=df.index,
    )
    return pd.concat([df, derivadas], axis=1)


def transformar_robusto_para_gower(
    df_ref: pd.DataFrame,
    df_target: pd.DataFrame,
    cols: list[str],
    q_low: float = 0.01,
    q_high: float = 0.99,
) -> tuple[np.ndarray, dict[str, dict[str, float]]]:
    """
    Transformacion robusta para distancia de Gower:
    1) log1p(max(x, 0)) en variables fuertemente asimetricas (LOG1P_VARS), con shift si hay min < 0.
    2) Escalado [0, 1] usando percentiles P1-P99 ajustados EXCLUSIVAMENTE en df_ref y recortado a [0, 1].
       Conserva NaN intactos para re-ponderacion transparente en Gower.
    """
    n_rows = len(df_target)
    out = np.full((n_rows, len(cols)), np.nan, dtype=np.float64)
    params: dict[str, dict[str, float]] = {}

    for j, col in enumerate(cols):
        v_ref = df_ref[col].to_numpy(dtype=np.float64)
        v_tgt = df_target[col].to_numpy(dtype=np.float64)

        shift = 0.0
        use_log = col in LOG1P_VARS
        if use_log:
            valid_ref = v_ref[~np.isnan(v_ref)]
            min_val = float(np.min(valid_ref)) if len(valid_ref) else 0.0
            shift = -min_val if min_val < 0.0 else 0.0
            t_ref = np.where(np.isnan(v_ref), np.nan, np.log1p(np.maximum(v_ref + shift, 0.0)))
            t_tgt = np.where(np.isnan(v_tgt), np.nan, np.log1p(np.maximum(v_tgt + shift, 0.0)))
        else:
            t_ref = v_ref
            t_tgt = v_tgt

        valid_t = t_ref[~np.isnan(t_ref)]
        if len(valid_t) == 0:
            lo, hi = 0.0, 1.0
        elif set(np.unique(valid_t)).issubset({0.0, 1.0}):
            lo, hi = 0.0, 1.0
        else:
            lo = float(np.quantile(valid_t, q_low))
            hi = float(np.quantile(valid_t, q_high))
            if hi <= lo:
                lo = float(np.min(valid_t))
                hi = float(np.max(valid_t))
            if hi <= lo:
                hi = lo + 1.0

        scaled = (t_tgt - lo) / (hi - lo)
        scaled = np.where(np.isnan(scaled), np.nan, np.clip(scaled, 0.0, 1.0))
        out[:, j] = scaled
        params[col] = {"log1p": float(use_log), "shift": shift, "p_low": lo, "p_high": hi}

    return out, params
