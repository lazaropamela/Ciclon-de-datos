"""
CAPA 2 · Motor de comunidades gemelas explicable de AmbientIA (Reto 05 · CoAfina 2026 · v2)

Complementa la Capa 1 (tipologia macro de subcuencas) resolviendo directamente la pregunta
central del Reto 5: dadas 32,854 comunidades de LAC (16,904 subcuencas), encontrar las
comunidades mas parecidas EN OTRO PAIS con desglose explicable variable por variable,
percentil internacional, estabilidad por perturbacion de pesos (Dirichlet) y contraste
contra una linea base sencilla (diferencia de latitud absoluta).

Requiere haber ejecutado previamente 01_tipologia_subcuencas.py.

Uso:
  python 02_motor_gemelas_gower.py
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import tempfile

os.environ.setdefault("MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "mpl_ambientia_v2"))

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from config_variables import (
    DATA_CSV_DEFAULT,
    LENTES_AMBIENTIA,
    MESES,
    META_VARIABLES,
    OUT_DIR_DEFAULT,
    enriquecer_variables_derivadas,
    transformar_robusto_para_gower,
)

SEED_DIRICHLET = 202605
N_DIRICHLET = 500
CONC_DIRICHLET = 15.0  # concentracion moderada para perturbar pesos sin destruir la lente

# Casos de referencia con geoname_id exacto (evita homonimos como Bonito/Cusco)
CASOS_REFERENCIA: list[tuple[int, str]] = [
    (3832594, "Ancla oficial del reto (Sierras de Córdoba)"),
    (3872073, "Par de control serrano-templado (Chile)"),
    (3905951, "Par de control montano-subhúmedo (Bolivia)"),
    (3980621, "Par de control interfaz urbano-forestal (México)"),
    (3941584, "Ruta Argentina-Perú · valle altoandino (Cusco)"),
    (3939459, "Referencia altoandina (Huancayo)"),
    (3713959, "Caso costero oficial · origen insular (Bocas del Toro)"),
    (3386931, "Caso costero oficial · candidata manglar (Tamandaré)"),
    (3405172, "Caso costero oficial · contraste interior (Bonito)"),
    (3452640, "Caso costero adicional (Porto Seguro)"),
    (3467577, "Caso costero manglar alto (Canavieiras)"),
    (8859865, "Caso de estrés árido (Pueblo Benito García)"),
    (3387663, "Caso de estrés semiárido Caatinga (Sertânia)"),
    (3834843, "Caso de estrés Chaco seco (Taco Pozo)"),
]


def haversine_km(lat1: float, lon1: float, lat2: np.ndarray, lon2: np.ndarray) -> np.ndarray:
    """Distancia geodesica en km."""
    r = 6371.0
    p1, p2 = np.radians(lat1), np.radians(lat2)
    dp = np.radians(lat2 - lat1)
    dl = np.radians(lon2 - lon1)
    a = np.sin(dp / 2.0) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2.0) ** 2
    return r * 2.0 * np.arctan2(np.sqrt(a), np.sqrt(np.maximum(1.0 - a, 0.0)))


def similitud_gower_uno_contra_todos(
    x_origin: np.ndarray,
    X_cand: np.ndarray,
    weights: np.ndarray,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Calcula similitud de Gower ponderada (0-100) entre x_origin (p,) y X_cand (n, p),
    excluyendo NaNs por par con re-ponderacion transparente sobre variables validas V_AB.
    Devuelve: (sim_pct, cov_n, cov_weight_pct, sim_por_variable_matrix).
    """
    valid_o = ~np.isnan(x_origin)  # (p,)
    valid_c = ~np.isnan(X_cand)    # (n, p)
    valid = valid_c & valid_o[None, :]  # (n, p)

    w = weights.astype(np.float64)
    w_norm = w / w.sum()

    diffs = np.abs(X_cand - x_origin[None, :])
    sim_var = np.where(valid, 1.0 - diffs, np.nan)

    w_eff = np.where(valid, w_norm[None, :], 0.0)
    w_sum = w_eff.sum(axis=1)
    num = np.nansum(np.where(valid, w_norm[None, :] * (1.0 - diffs), 0.0), axis=1)

    sim_pct = np.where(w_sum > 0, 100.0 * (num / w_sum), np.nan)
    cov_n = valid.sum(axis=1)
    cov_w_pct = 100.0 * w_sum
    return sim_pct, cov_n, cov_w_pct, sim_var


def distribucion_internacional_referencia(
    X_sub: np.ndarray,
    paises_sub: np.ndarray,
    weights: np.ndarray,
    n_pares: int = 50_000,
    seed: int = SEED_DIRICHLET,
) -> np.ndarray:
    """Estima la distribucion nula de similitudes entre pares de distintos paises en LAC."""
    rng = np.random.default_rng(seed)
    n = len(X_sub)
    i1 = rng.integers(0, n, size=int(n_pares * 1.4))
    i2 = rng.integers(0, n, size=int(n_pares * 1.4))
    mask = paises_sub[i1] != paises_sub[i2]
    i1, i2 = i1[mask][:n_pares], i2[mask][:n_pares]

    valid = (~np.isnan(X_sub[i1])) & (~np.isnan(X_sub[i2]))
    w_norm = weights / weights.sum()
    diffs = np.abs(X_sub[i1] - X_sub[i2])
    w_eff = np.where(valid, w_norm[None, :], 0.0)
    w_sum = w_eff.sum(axis=1)
    num = np.sum(np.where(valid, w_norm[None, :] * (1.0 - diffs), 0.0), axis=1)
    sims = np.where(w_sum > 0, 100.0 * (num / w_sum), np.nan)
    sims = sims[~np.isnan(sims)]
    return np.sort(sims)


def estabilidad_dirichlet_pool(
    x_origin: np.ndarray,
    X_cand_pool: np.ndarray,
    weights: np.ndarray,
    target_indices_local: np.ndarray,
    n_sim: int = N_DIRICHLET,
    conc: float = CONC_DIRICHLET,
    seed: int = SEED_DIRICHLET,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Perturba los pesos con Dirichlet(conc * w_norm) en n_sim simulaciones sobre el pool
    de mejores candidatas y devuelve para target_indices_local:
      - estabilidad_top5_pct: % de simulaciones dentro del Top-5 del pool
      - estabilidad_top20_pct: % de simulaciones dentro del Top-20 del pool (mas realista con 16,904 subcuencas)
      - sd_similitud_pct: desviacion estandar del puntaje de similitud (0-100) al perturbar pesos
    """
    rng = np.random.default_rng(seed)
    w_norm = weights / weights.sum()
    alpha = np.maximum(conc * w_norm, 0.2)
    W_sim = rng.dirichlet(alpha, size=n_sim)  # (n_sim, p)

    valid = (~np.isnan(X_cand_pool)) & (~np.isnan(x_origin))[None, :]  # (m, p)
    sim_mat = np.where(valid, 1.0 - np.abs(X_cand_pool - x_origin[None, :]), 0.0)  # (m, p)
    valid_f = valid.astype(np.float64)

    num = W_sim @ sim_mat.T
    den = W_sim @ valid_f.T
    scores = np.where(den > 0, 100.0 * (num / den), -1.0)

    k5 = min(5, scores.shape[1] - 1)
    k20 = min(20, scores.shape[1] - 1)
    top5_sets = np.argpartition(-scores, kth=k5, axis=1)[:, :5]
    top20_sets = np.argpartition(-scores, kth=k20, axis=1)[:, :20]

    est5 = np.zeros(len(target_indices_local), dtype=float)
    est20 = np.zeros(len(target_indices_local), dtype=float)
    sd_sim = np.zeros(len(target_indices_local), dtype=float)
    for pos, local_id in enumerate(target_indices_local):
        est5[pos] = np.mean(np.any(top5_sets == local_id, axis=1)) * 100.0
        est20[pos] = np.mean(np.any(top20_sets == local_id, axis=1)) * 100.0
        sd_sim[pos] = float(np.std(scores[:, local_id]))
    return np.round(est5, 1), np.round(est20, 1), np.round(sd_sim, 2)


def formatear_valor(var: str, val: float) -> str:
    if pd.isna(val):
        return "Sin dato"
    _, unidad = META_VARIABLES.get(var, (var, ""))
    if var in {"lluvia_anual_subcuenca_mm", "elevacion_media_subcuenca_m", "erosion_suelo_subcuenca_kg_ha_anio", "evapot_potencial_anual_subcuenca_mm", "escorrentia_superficial_anual_mm"}:
        return f"{val:,.0f} {unidad}"
    if var == "es_subcuenca_costera":
        return "Costera" if val >= 0.5 else "Interior"
    return f"{val:.1f} {unidad}"


def main() -> None:
    parser = argparse.ArgumentParser(description="Capa 2 · Motor de comunidades gemelas Gower robusto (AmbientIA v2)")
    parser.add_argument("--csv-raw", type=Path, default=DATA_CSV_DEFAULT)
    parser.add_argument("--out", type=Path, default=OUT_DIR_DEFAULT)
    parser.add_argument("--top-k", type=int, default=10)
    args = parser.parse_args()

    out = args.out
    tip_com_path = out / "comunidades_tipologia_v2.csv"
    if not tip_com_path.exists():
        raise FileNotFoundError(f"Ejecuta primero 01_tipologia_subcuencas.py (falta {tip_com_path})")

    print("=" * 78)
    print("AMBIENTIA (RETO 05) · CAPA 2 · MOTOR DE COMUNIDADES GEMELAS (GOWER ROBUSTO)")
    print("=" * 78)

    # 1. CARGAR DATOS INTEGRADOS (CAPA 1 + VARIABLES ADICIONALES / MENSUALES DEL CSV RAW)
    tip_com = pd.read_csv(tip_com_path, low_memory=False)
    tip_com["id_subcuenca"] = tip_com["id_subcuenca"].astype("int64")

    raw = pd.read_csv(args.csv_raw, low_memory=False, encoding="utf-8-sig")
    raw = enriquecer_variables_derivadas(raw)
    extra_raw_cols = [
        "id_localidad", "poblacion_geonames", "poblacion_subcuenca_hab",
        "ecorregion_terrestre", "cobertura_suelo_dominante_2000",
    ] + [f"lluvia_{m}_mm" for m in MESES] + [f"temp_{m}_c" for m in MESES] + [f"evapot_potencial_{m}_mm" for m in MESES]
    extra_raw_cols = [c for c in extra_raw_cols if c in raw.columns]

    df = tip_com.merge(raw[extra_raw_cols].drop_duplicates("id_localidad"), on="id_localidad", how="left")
    print(f"Comunidades integradas: {len(df):,} | Subcuencas unicas: {df['id_subcuenca'].nunique():,}")

    # Seleccionar 1 comunidad representativa por subcuenca para el pool de candidatas
    # (mayor poblacion GeoNames, desempate determinista por id_localidad), evitando duplicar
    # la misma subcuenca varias veces dentro del Top-10 de gemelas.
    df["_pop_sort"] = df["poblacion_geonames"].fillna(-1.0)
    pool = (
        df.sort_values(["id_subcuenca", "_pop_sort", "id_localidad"], ascending=[True, False, True])
        .drop_duplicates(subset=["id_subcuenca"], keep="first")
        .reset_index(drop=True)
    )
    print(f"Pool de candidatas unicas por subcuenca: {len(pool):,} localidades en {pool['pais'].nunique()} paises/territorios")

    # 2. PRECALCULAR MATRICES ROBUSTAS (P1-P99 ajustados sobre las 16,904 subcuencas unicas!)
    todas_vars_lentes = list(dict.fromkeys(v for d in LENTES_AMBIENTIA.values() for v in d.keys()))
    X_pool_all, gower_params = transformar_robusto_para_gower(pool, pool, todas_vars_lentes)
    X_df_all, _ = transformar_robusto_para_gower(pool, df, todas_vars_lentes)
    var_to_idx = {v: i for i, v in enumerate(todas_vars_lentes)}

    # Distribuciones nulas internacionales por lente (para percentil internacional)
    paises_pool = pool["pais"].to_numpy()
    dist_nula: dict[str, np.ndarray] = {}
    for lente, w_dict in LENTES_AMBIENTIA.items():
        cols_l = list(w_dict.keys())
        idxs_l = [var_to_idx[c] for c in cols_l]
        w_l = np.array([w_dict[c] for c in cols_l], dtype=float)
        dist_nula[lente] = distribucion_internacional_referencia(X_pool_all[:, idxs_l], paises_pool, w_l)
        print(
            f"  Lente '{lente:15s}' | vars={len(cols_l):2d} | "
            f"S mediana internacional={np.median(dist_nula[lente]):.1f}% | P95={np.quantile(dist_nula[lente], 0.95):.1f}%"
        )

    # 3. CALCULAR TOP-K GEMELAS INTERNACIONALES Y MEJOR GEMELA POR PAIS PARA LOS CASOS DE REFERENCIA
    filas_gemelas = []
    filas_por_pais = []
    frontend_communities = {}
    frontend_matches = {}
    frontend_best_by_country = {}

    for gid, rol_caso in CASOS_REFERENCIA:
        match_o = df[df["id_localidad"] == gid]
        if match_o.empty:
            print(f"  AVISO: id_localidad={gid} no encontrado.")
            continue
        pos_df = int(match_o.index[0])
        o_row = df.iloc[pos_df]
        o_sub = int(o_row["id_subcuenca"])
        o_pais = str(o_row["pais"])
        o_key = f"{o_row['codigo_pais'].lower()}-{gid}"

        frontend_communities[o_key] = {
            "id": o_key,
            "geoname_id": int(gid),
            "hybas_id": o_sub,
            "name": str(o_row["comunidad"]),
            "country": o_pais,
            "country_code": str(o_row["codigo_pais"]),
            "role": rol_caso,
            "lat": round(float(o_row["latitud"]), 5),
            "lng": round(float(o_row["longitud"]), 5),
            "biome": str(o_row["bioma_terrestre"]),
            "climate_zone": str(o_row["zona_climatica"]),
            "typology_v2": {
                "cluster": int(o_row["cluster"]),
                "name": str(o_row["nombre_cluster"]),
                "margin": float(o_row["margen"]),
                "confidence": str(o_row["tipo_asignacion"]),
                "spatial_stability": float(o_row["estabilidad_espacial"]),
                "neighbor_cluster": int(o_row["cluster_vecino"]),
            },
            "indicators_raw": {
                v: (None if pd.isna(o_row[v]) else round(float(o_row[v]), 3))
                for v in todas_vars_lentes
            },
            "climate_monthly": {
                "pre_mm": [round(float(o_row[f"lluvia_{m}_mm"]), 1) for m in MESES],
                "tmp_c": [round(float(o_row[f"temp_{m}_c"]), 1) for m in MESES],
                "pet_mm": [round(float(o_row[f"evapot_potencial_{m}_mm"]), 1) for m in MESES],
            },
        }
        frontend_matches[o_key] = {}
        frontend_best_by_country[o_key] = {}

        valid_cand_mask = (pool["pais"].to_numpy() != o_pais) & (pool["id_subcuenca"].to_numpy() != o_sub)
        cand_idx_global = np.where(valid_cand_mask)[0]
        cand_paises = pool["pais"].to_numpy()[cand_idx_global]

        def _construir_desglose(loc_id: int, c_row: pd.Series, cols_l: list[str], w_l: np.ndarray, sim_var_mat: np.ndarray):
            sv = sim_var_mat[loc_id]
            var_items = []
            for j, col in enumerate(cols_l):
                lbl, uni = META_VARIABLES.get(col, (col, ""))
                var_items.append(
                    {
                        "variable": col,
                        "label": lbl,
                        "unit": uni,
                        "origin_val": None if pd.isna(o_row[col]) else round(float(o_row[col]), 2),
                        "target_val": None if pd.isna(c_row[col]) else round(float(c_row[col]), 2),
                        "similarity_pct": None if np.isnan(sv[j]) else round(float(sv[j] * 100.0), 1),
                        "weight": round(float(w_l[j] / w_l.sum()), 3),
                    }
                )
            valid_items = [it for it in var_items if it["similarity_pct"] is not None]
            sorted_best = sorted(valid_items, key=lambda d: -d["similarity_pct"])
            sorted_diff = sorted(valid_items, key=lambda d: d["similarity_pct"])
            razones_favor = "; ".join(
                f"{d['label']} ({formatear_valor(d['variable'], o_row[d['variable']])} vs {formatear_valor(d['variable'], c_row[d['variable']])}, {d['similarity_pct']:.0f}%)"
                for d in sorted_best[:3]
            )
            diferencias_clave = "; ".join(
                f"{d['label']} ({formatear_valor(d['variable'], o_row[d['variable']])} vs {formatear_valor(d['variable'], c_row[d['variable']])}, {d['similarity_pct']:.0f}%)"
                for d in sorted_diff[:3]
            )
            return var_items, sorted_best, sorted_diff, razones_favor, diferencias_clave

        for lente, w_dict in LENTES_AMBIENTIA.items():
            cols_l = list(w_dict.keys())
            idxs_l = [var_to_idx[c] for c in cols_l]
            w_l = np.array([w_dict[c] for c in cols_l], dtype=float)

            x_o = X_df_all[pos_df, idxs_l]
            X_c = X_pool_all[cand_idx_global][:, idxs_l]

            sim_pct, cov_n, cov_w, sim_var_mat = similitud_gower_uno_contra_todos(x_o, X_c, w_l)
            score_rank = np.where(cov_w >= 70.0, sim_pct, -1.0)
            order_local = np.argsort(-score_rank)
            top_local = order_local[: args.top_k]

            # Estabilidad Dirichlet (Top-5, Top-20 y SD de similitud) sobre Top-150
            pool150_local = order_local[: min(150, len(order_local))]
            top_in_pool150 = np.arange(len(top_local))
            est5_dir, est20_dir, sd_dir = estabilidad_dirichlet_pool(
                x_o, X_c[pool150_local], w_l, top_in_pool150, n_sim=N_DIRICHLET, seed=SEED_DIRICHLET
            )

            c_rows = pool.iloc[cand_idx_global[top_local]]
            dist_km = haversine_km(
                float(o_row["latitud"]), float(o_row["longitud"]),
                c_rows["latitud"].to_numpy(), c_rows["longitud"].to_numpy(),
            )

            lente_matches_json = []
            for rank_i, loc_id in enumerate(top_local):
                c_row = pool.iloc[int(cand_idx_global[loc_id])]
                s_val = float(sim_pct[loc_id])
                perc = float(np.searchsorted(dist_nula[lente], s_val, side="right") / len(dist_nula[lente]) * 100.0)
                e5 = float(est5_dir[rank_i])
                e20 = float(est20_dir[rank_i])
                sd_v = float(sd_dir[rank_i])
                cw_val = float(cov_w[loc_id])
                cn_val = int(cov_n[loc_id])
                # Fragil si cobertura < 70% o si no sostiene Top-20 ni siquiera con dispersion baja
                es_fragil = (cw_val < 70.0) or (e20 < 50.0 and sd_v > 2.5)

                var_items, sorted_best, sorted_diff, razones_favor, diferencias_clave = _construir_desglose(
                    loc_id, c_row, cols_l, w_l, sim_var_mat
                )

                filas_gemelas.append(
                    {
                        "origen_id": int(gid),
                        "origen_comunidad": str(o_row["comunidad"]),
                        "origen_pais": o_pais,
                        "origen_cluster_v2": int(o_row["cluster"]),
                        "origen_tipologia_v2": str(o_row["nombre_cluster"]),
                        "lente": lente,
                        "ranking": rank_i + 1,
                        "gemela_id": int(c_row["id_localidad"]),
                        "gemela_comunidad": str(c_row["comunidad"]),
                        "gemela_pais": str(c_row["pais"]),
                        "gemela_subcuenca": int(c_row["id_subcuenca"]),
                        "gemela_lat": round(float(c_row["latitud"]), 5),
                        "gemela_lon": round(float(c_row["longitud"]), 5),
                        "gemela_cluster_v2": int(c_row["cluster"]),
                        "gemela_tipologia_v2": str(c_row["nombre_cluster"]),
                        "mismo_cluster_v2": int(int(o_row["cluster"]) == int(c_row["cluster"])),
                        "distancia_geografica_km": round(float(dist_km[rank_i]), 1),
                        "similitud_gower_pct": round(s_val, 2),
                        "sd_similitud_dirichlet": sd_v,
                        "percentil_internacional": round(perc, 1),
                        "estabilidad_top5_dirichlet_pct": e5,
                        "estabilidad_top20_dirichlet_pct": e20,
                        "cobertura_vars": f"{cn_val}/{len(cols_l)}",
                        "cobertura_peso_pct": round(cw_val, 1),
                        "es_match_fragil": int(es_fragil),
                        "principales_coincidencias": razones_favor,
                        "principales_diferencias": diferencias_clave,
                    }
                )

                if rank_i < 5:
                    lente_matches_json.append(
                        {
                            "rank": rank_i + 1,
                            "target_geoname_id": int(c_row["id_localidad"]),
                            "target_hybas_id": int(c_row["id_subcuenca"]),
                            "target_name": str(c_row["comunidad"]),
                            "target_country": str(c_row["pais"]),
                            "target_country_code": str(c_row["codigo_pais"]),
                            "lat": round(float(c_row["latitud"]), 5),
                            "lng": round(float(c_row["longitud"]), 5),
                            "distance_km": round(float(dist_km[rank_i]), 1),
                            "same_typology_v2": bool(int(o_row["cluster"]) == int(c_row["cluster"])),
                            "target_typology_v2": str(c_row["nombre_cluster"]),
                            "score": round(s_val, 1),
                            "score_sd_dirichlet": sd_v,
                            "percentile": round(perc, 1),
                            "stability_top5_pct": e5,
                            "stability_top20_pct": e20,
                            "coverage_n": cn_val,
                            "coverage_total": len(cols_l),
                            "is_fragile": bool(es_fragil),
                            "top_similarities": sorted_best[:3],
                            "top_differences": sorted_diff[:3],
                            "breakdown": var_items,
                        }
                    )
            frontend_matches[o_key][lente] = lente_matches_json

            # Mejor gemela por cada pais distinto (Top-10 paises: neutraliza sesgo de cobertura de GeoNames)
            seen_paises: set[str] = set()
            best_by_country_local: list[int] = []
            for loc_id in order_local:
                if score_rank[loc_id] < 0:
                    break
                p_name = str(cand_paises[loc_id])
                if p_name not in seen_paises:
                    seen_paises.add(p_name)
                    best_by_country_local.append(int(loc_id))
                    if len(best_by_country_local) >= 10:
                        break

            # Estabilidad Dirichlet de los mejores por pais (SD de similitud y % Top-5 entre paises)
            bc_arr = np.array(best_by_country_local, dtype=int)
            bc_est5, _, bc_sd = estabilidad_dirichlet_pool(
                x_o, X_c[bc_arr], w_l, np.arange(len(bc_arr)), n_sim=N_DIRICHLET, seed=SEED_DIRICHLET
            )
            bc_rows = pool.iloc[cand_idx_global[bc_arr]]
            bc_km = haversine_km(
                float(o_row["latitud"]), float(o_row["longitud"]),
                bc_rows["latitud"].to_numpy(), bc_rows["longitud"].to_numpy(),
            )
            bc_json = []
            for r_i, loc_id in enumerate(best_by_country_local):
                c_row = pool.iloc[int(cand_idx_global[loc_id])]
                s_val = float(sim_pct[loc_id])
                perc = float(np.searchsorted(dist_nula[lente], s_val, side="right") / len(dist_nula[lente]) * 100.0)
                var_items, sorted_best, sorted_diff, razones_favor, diferencias_clave = _construir_desglose(
                    loc_id, c_row, cols_l, w_l, sim_var_mat
                )
                filas_por_pais.append(
                    {
                        "origen_id": int(gid),
                        "origen_comunidad": str(o_row["comunidad"]),
                        "origen_pais": o_pais,
                        "lente": lente,
                        "ranking_pais": r_i + 1,
                        "gemela_pais": str(c_row["pais"]),
                        "gemela_id": int(c_row["id_localidad"]),
                        "gemela_comunidad": str(c_row["comunidad"]),
                        "gemela_subcuenca": int(c_row["id_subcuenca"]),
                        "gemela_tipologia_v2": str(c_row["nombre_cluster"]),
                        "mismo_cluster_v2": int(int(o_row["cluster"]) == int(c_row["cluster"])),
                        "distancia_geografica_km": round(float(bc_km[r_i]), 1),
                        "similitud_gower_pct": round(s_val, 2),
                        "sd_similitud_dirichlet": float(bc_sd[r_i]),
                        "percentil_internacional": round(perc, 1),
                        "estabilidad_top5_paises_pct": float(bc_est5[r_i]),
                        "cobertura_vars": f"{int(cov_n[loc_id])}/{len(cols_l)}",
                        "principales_coincidencias": razones_favor,
                        "principales_diferencias": diferencias_clave,
                    }
                )
                if r_i < 6:
                    bc_json.append(
                        {
                            "country_rank": r_i + 1,
                            "target_country": str(c_row["pais"]),
                            "target_country_code": str(c_row["codigo_pais"]),
                            "target_geoname_id": int(c_row["id_localidad"]),
                            "target_name": str(c_row["comunidad"]),
                            "lat": round(float(c_row["latitud"]), 5),
                            "lng": round(float(c_row["longitud"]), 5),
                            "distance_km": round(float(bc_km[r_i]), 1),
                            "target_typology_v2": str(c_row["nombre_cluster"]),
                            "score": round(s_val, 1),
                            "score_sd_dirichlet": float(bc_sd[r_i]),
                            "percentile": round(perc, 1),
                            "stability_top5_countries_pct": float(bc_est5[r_i]),
                            "top_similarities": sorted_best[:3],
                            "top_differences": sorted_diff[:3],
                        }
                    )
            frontend_best_by_country[o_key][lente] = bc_json

    gemelas_df = pd.DataFrame(filas_gemelas)
    gemelas_df.to_csv(out / "gemelas_casos_referencia.csv", index=False, encoding="utf-8-sig")
    por_pais_df = pd.DataFrame(filas_por_pais)
    por_pais_df.to_csv(out / "gemelas_mejor_por_pais.csv", index=False, encoding="utf-8-sig")

    # 4. CONTRASTE FORMAL CONTRA LINEA BASE SENCILLA (DIFERENCIA DE LATITUD ABSOLUTA)
    # Requisito explicito en Notas_AmbientIA_27nov.md
    print("\n--- Contraste formal: AmbientIA (Gower robusto) vs Linea base por |lat_A| - |lat_B| ---")
    contraste_rows = []

    # 4A) Prueba oficial costera: Bocas del Toro (PA) -> Tamandare (BR, manglar) vs Bonito (BR, interior 490m)
    bocas = df[df["id_localidad"] == 3713959].iloc[0]
    tamandare = df[df["id_localidad"] == 3386931].iloc[0]
    bonito = df[df["id_localidad"] == 3405172].iloc[0]
    p_bocas = int(df[df["id_localidad"] == 3713959].index[0])
    p_tam = int(df[df["id_localidad"] == 3386931].index[0])
    p_bon = int(df[df["id_localidad"] == 3405172].index[0])

    dlat_tam = abs(abs(float(bocas["latitud"])) - abs(float(tamandare["latitud"])))
    dlat_bon = abs(abs(float(bocas["latitud"])) - abs(float(bonito["latitud"])))
    print(f"  Caso costero oficial (Bocas del Toro, lat={bocas['latitud']:.2f}):")
    print(f"    Linea base |lat|: Tamandare Δ|lat|={dlat_tam:.2f}° vs Bonito Δ|lat|={dlat_bon:.2f}° (diferencia minima: {dlat_bon - dlat_tam:.2f}°)")

    for lente in ["balanceado", "costero_manglar"]:
        cols_l = list(LENTES_AMBIENTIA[lente].keys())
        idxs_l = [var_to_idx[c] for c in cols_l]
        w_l = np.array([LENTES_AMBIENTIA[lente][c] for c in cols_l], dtype=float)
        sims_2, _, _, _ = similitud_gower_uno_contra_todos(
            X_df_all[p_bocas, idxs_l],
            X_df_all[[p_tam, p_bon]][:, idxs_l],
            w_l,
        )
        print(f"    AmbientIA ({lente:15s}): Tamandare (costera manglar) = {sims_2[0]:.1f}% vs Bonito (interior 490m) = {sims_2[1]:.1f}% (brecha = +{sims_2[0]-sims_2[1]:.1f} pts)")
        contraste_rows.append(
            {
                "prueba": f"Costero oficial: Bocas del Toro -> Tamandaré vs Bonito ({lente})",
                "metodo": f"AmbientIA Gower ({lente})",
                "score_control_o_error_temp_c": round(float(sims_2[0]), 2),
                "score_contraste_o_error_lluvia_mm": round(float(sims_2[1]), 2),
                "brecha_o_error_elev_m": round(float(sims_2[0] - sims_2[1]), 2),
                "interpretacion": f"Tamandaré supera a Bonito por {sims_2[0]-sims_2[1]:+.1f} pts de similitud",
            }
        )

    # 4B) Prueba de error fisico mediano en Top-10 internacional: Villa Yacanto + muestra global de 200 comunidades
    def evaluar_top_metodo(origin_pos_df: int, cand_indices_pool: np.ndarray, lente: str = "balanceado", k: int = 10):
        o = df.iloc[origin_pos_df]
        cols_l = list(LENTES_AMBIENTIA[lente].keys())
        idxs_l = [var_to_idx[c] for c in cols_l]
        w_l = np.array([LENTES_AMBIENTIA[lente][c] for c in cols_l], dtype=float)

        # AmbientIA Gower
        sims, _, cov_w, _ = similitud_gower_uno_contra_todos(X_df_all[origin_pos_df, idxs_l], X_pool_all[cand_indices_pool][:, idxs_l], w_l)
        top_amb = cand_indices_pool[np.argsort(-np.where(cov_w >= 70.0, sims, -1.0))[:k]]

        # Baseline latitud absoluta: ||lat_A| - |lat_B||
        dlat = np.abs(np.abs(pool.iloc[cand_indices_pool]["latitud"].to_numpy()) - abs(float(o["latitud"])))
        top_lat = cand_indices_pool[np.argsort(dlat)[:k]]

        def _err(idxs):
            sub_c = pool.iloc[idxs]
            return {
                "err_temp_c": float(np.median(np.abs(sub_c["temp_media_anual_subcuenca_c"] - o["temp_media_anual_subcuenca_c"]))),
                "err_lluvia_mm": float(np.median(np.abs(sub_c["lluvia_anual_subcuenca_mm"] - o["lluvia_anual_subcuenca_mm"]))),
                "err_elev_m": float(np.median(np.abs(sub_c["elevacion_media_subcuenca_m"] - o["elevacion_media_subcuenca_m"]))),
                "err_aridez": float(np.median(np.abs(sub_c["indice_aridez_subcuenca"] - o["indice_aridez_subcuenca"]))),
                "err_huella": float(np.median(np.abs(sub_c["huella_humana_2009_subcuenca"] - o["huella_humana_2009_subcuenca"]))),
            }

        return _err(top_amb), _err(top_lat)

    # Villa Yacanto Top-10 vs Baseline latitudinal
    vy_pos = int(df[df["id_localidad"] == 3832594].index[0])
    vy_row = df.iloc[vy_pos]
    vy_cands = np.where((pool["pais"].to_numpy() != vy_row["pais"]) & (pool["id_subcuenca"].to_numpy() != int(vy_row["id_subcuenca"])))[0]
    err_vy_amb, err_vy_lat = evaluar_top_metodo(vy_pos, vy_cands, lente="balanceado", k=10)
    for met, e in [("AmbientIA Gower (balanceado)", err_vy_amb), ("Baseline latitud absoluta |lat|", err_vy_lat)]:
        contraste_rows.append(
            {
                "prueba": "Villa Yacanto (AR) · Error mediano Top-10 internacional",
                "metodo": met,
                "score_control_o_error_temp_c": round(e["err_temp_c"], 2),
                "score_contraste_o_error_lluvia_mm": round(e["err_lluvia_mm"], 1),
                "brecha_o_error_elev_m": round(e["err_elev_m"], 1),
                "interpretacion": f"ΔT={e['err_temp_c']:.1f}°C | ΔP={e['err_lluvia_mm']:.0f}mm | ΔElev={e['err_elev_m']:.0f}m | ΔAridez={e['err_aridez']:.2f}",
            }
        )
    print(f"  Villa Yacanto Top-10 | AmbientIA: ΔT={err_vy_amb['err_temp_c']:.1f}°C, ΔP={err_vy_amb['err_lluvia_mm']:.0f}mm, ΔElev={err_vy_amb['err_elev_m']:.0f}m")
    print(f"  Villa Yacanto Top-10 | Latitud:   ΔT={err_vy_lat['err_temp_c']:.1f}°C, ΔP={err_vy_lat['err_lluvia_mm']:.0f}mm, ΔElev={err_vy_lat['err_elev_m']:.0f}m")

    # Evaluacion global sobre 200 comunidades aleatorias estratificadas en LAC
    rng_ev = np.random.default_rng(SEED_DIRICHLET)
    sample_200 = rng_ev.choice(len(df), size=200, replace=False)
    amb_list, lat_list = [], []
    for pos in sample_200:
        row_s = df.iloc[int(pos)]
        cands_s = np.where((pool["pais"].to_numpy() != row_s["pais"]) & (pool["id_subcuenca"].to_numpy() != int(row_s["id_subcuenca"])))[0]
        ea, el = evaluar_top_metodo(int(pos), cands_s, lente="balanceado", k=5)
        amb_list.append(ea)
        lat_list.append(el)

    amb_g = pd.DataFrame(amb_list).median()
    lat_g = pd.DataFrame(lat_list).median()
    for met, e in [("AmbientIA Gower (balanceado)", amb_g), ("Baseline latitud absoluta |lat|", lat_g)]:
        contraste_rows.append(
            {
                "prueba": "Evaluación global LAC (200 localidades) · Error mediano Top-5",
                "metodo": met,
                "score_control_o_error_temp_c": round(float(e["err_temp_c"]), 2),
                "score_contraste_o_error_lluvia_mm": round(float(e["err_lluvia_mm"]), 1),
                "brecha_o_error_elev_m": round(float(e["err_elev_m"]), 1),
                "interpretacion": f"ΔT={e['err_temp_c']:.1f}°C | ΔP={e['err_lluvia_mm']:.0f}mm | ΔElev={e['err_elev_m']:.0f}m | ΔAridez={e['err_aridez']:.2f}",
            }
        )
    print(f"  Global 200 LAC Top-5 | AmbientIA: ΔT={amb_g['err_temp_c']:.2f}°C, ΔP={amb_g['err_lluvia_mm']:.0f}mm, ΔElev={amb_g['err_elev_m']:.0f}m")
    print(f"  Global 200 LAC Top-5 | Latitud:   ΔT={lat_g['err_temp_c']:.2f}°C, ΔP={lat_g['err_lluvia_mm']:.0f}mm, ΔElev={lat_g['err_elev_m']:.0f}m")

    contraste_df = pd.DataFrame(contraste_rows)
    contraste_df.to_csv(out / "contraste_baseline_latitud.csv", index=False, encoding="utf-8-sig")

    # 5. GRAFICO 08: MEJOR GEMELA POR PAIS DE VILLA YACANTO + CONTRASTE VS LINEA BASE LATITUDINAL
    vy_bc = por_pais_df[(por_pais_df["origen_id"] == 3832594) & (por_pais_df["lente"] == "balanceado")].head(8).copy()
    fig, axes = plt.subplots(1, 2, figsize=(15.5, 5.8))

    y_lbls = [f"{r['gemela_comunidad']} ({r['gemela_pais']})" for _, r in vy_bc.iterrows()][::-1]
    scores_vy = vy_bc["similitud_gower_pct"].to_numpy()[::-1]
    sd_vy = vy_bc["sd_similitud_dirichlet"].to_numpy()[::-1]
    estab_vy = vy_bc["estabilidad_top5_paises_pct"].to_numpy()[::-1]
    colors_vy = ["#1d4ed8" if e >= 60 else "#0f766e" if e >= 30 else "#64748b" for e in estab_vy]
    bars = axes[0].barh(y_lbls, scores_vy, xerr=sd_vy, capsize=3, color=colors_vy, alpha=0.88, error_kw={"ecolor": "#1e293b", "lw": 1.1})
    for bar, s, sd, e in zip(bars, scores_vy, sd_vy, estab_vy):
        axes[0].text(s + sd + 0.5, bar.get_y() + bar.get_height() / 2, f"{s:.1f}±{sd:.1f}% (Top5: {e:.0f}%)", va="center", fontsize=8.0)
    axes[0].set_xlim(65, 107)
    axes[0].set_xlabel("Similitud Gower robusta ± SD Dirichlet (%) · Top-1 por país")
    axes[0].set_title("Mejor comunidad gemela por país para Villa Yacanto (AR)\n(Lente balanceado · diversidad internacional sin sesgo de muestreo)")
    axes[0].grid(axis="x", alpha=0.3)

    # Panel derecho: Reduccion de error fisico vs Baseline latitud (200 comunidades LAC)
    metricas_lbl = ["Error Temp.\n(°C)", "Error Lluvia\n(x100 mm)", "Error Elev.\n(x100 m)", "Error Aridez\n(x0.1)", "Error Huella\n(índice)"]
    vals_amb = [amb_g["err_temp_c"], amb_g["err_lluvia_mm"] / 100.0, amb_g["err_elev_m"] / 100.0, amb_g["err_aridez"] * 10.0, amb_g["err_huella"]]
    vals_lat = [lat_g["err_temp_c"], lat_g["err_lluvia_mm"] / 100.0, lat_g["err_elev_m"] / 100.0, lat_g["err_aridez"] * 10.0, lat_g["err_huella"]]
    x = np.arange(len(metricas_lbl))
    w_bar = 0.36
    axes[1].bar(x - w_bar / 2, vals_amb, width=w_bar, color="#0f766e", label="AmbientIA (Gower robusto)")
    axes[1].bar(x + w_bar / 2, vals_lat, width=w_bar, color="#94a3b8", label="Línea base (|lat_A| - |lat_B|)")
    for xi, va, vl in zip(x, vals_amb, vals_lat):
        axes[1].text(xi - w_bar / 2, va + 0.12, f"{va:.1f}", ha="center", fontsize=8, color="#0f766e", fontweight="bold")
        axes[1].text(xi + w_bar / 2, vl + 0.12, f"{vl:.1f}", ha="center", fontsize=8, color="#475569")
    axes[1].set_xticks(x)
    axes[1].set_xticklabels(metricas_lbl, fontsize=8.5)
    axes[1].set_ylabel("Error absoluto mediano en Top-5 internacional (menor es mejor)")
    axes[1].set_title("Contraste frente a línea base latitudinal\n(200 localidades de LAC · reducción de error ambiental)")
    axes[1].legend(fontsize=8.5)
    axes[1].grid(axis="y", alpha=0.3)

    plt.tight_layout()
    plt.savefig(out / "08_gemelas_villa_yacanto_y_contraste.png", dpi=140)
    plt.close()

    # 6. EXPORTAR CONTRATO JSON COMPACTO PARA FRONTEND (ambientia-demo)
    frontend_payload = {
        "schema_version": "ambientia-v2.0",
        "method": {
            "similarity": "Gower robusto ponderado (log1p + percentiles P1-P99 sobre 16,904 subcuencas LAC)",
            "null_policy": "Exclusión por par con re-ponderación transparente; nunca imputar 0",
            "country_rule": "Exclusión estricta del mismo país (country_A != country_B) y de la misma subcuenca",
            "uncertainty": f"Estabilidad y SD vía {N_DIRICHLET} simulaciones Dirichlet (semilla {SEED_DIRICHLET})",
            "assumptions": [
                "Una comunidad no es una cuenca: las variables describen la subcuenca BasinATLAS nivel 12.",
                "Promedios climatológicos históricos (1950-2000 / 1970-2000); no constituyen pronósticos ni alertas ENSO.",
                "La cobertura boscosa (bosque_2000) y huella humana (1993-2009) reflejan sus épocas de publicación.",
                "No incluye vulnerabilidad social, pobreza ni capacidad institucional local.",
            ],
            "sources_license": "BasinATLAS v1.0 (Linke et al., 2019, CC BY 4.0) + GeoNames (CC BY 4.0)",
        },
        "lenses": LENTES_AMBIENTIA,
        "communities": frontend_communities,
        "matches_top5_global": frontend_matches,
        "matches_best_by_country": frontend_best_by_country,
    }
    (out / "ambientia_v2_frontend.json").write_text(
        json.dumps(frontend_payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("\n=== Mejor comunidad gemela por país para Villa Yacanto (AR) · Lente Balanceado ===")
    print(
        vy_bc[
            ["ranking_pais", "gemela_pais", "gemela_comunidad", "similitud_gower_pct", "sd_similitud_dirichlet", "percentil_internacional", "estabilidad_top5_paises_pct", "gemela_tipologia_v2"]
        ].to_string(index=False)
    )
    print(f"\nCapa 2 completada. Resultados y contrato JSON guardados en: {out}")


if __name__ == "__main__":
    main()
