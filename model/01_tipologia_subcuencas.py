"""
CAPA 1 · Tipologia operativa de subcuencas de America Latina y el Caribe (AmbientIA · Reto 05 · v2)

Mejoras estadisticas implementadas respecto a la version exploratoria (v1):
  1. Espacio metrico 100% consistente: distancias, vecinos y margenes se calculan
     en el MISMO espacio exacto (PowerTransformer + pesos de bloque + PCA) del K-Means final,
     garantizando matematicamente margen >= 0 en el 100% de las subcuencas.
  2. Validacion espacial repetida (10 particiones por bloques de 5° lat/lon) sin fuga de datos:
     transformaciones, PCA y modelo se ajustan solo en train en cada particion.
  3. Seleccion de k (3, 4, 5) evaluada multi-criterio con y sin ponderacion por bloques,
     en lugar de depender de una suma ciega de rangos.
  4. Contraste metodologico robusto: K-Medoids (Park & Jun + build + reinicios) con
     distancia de Gower robusta (log1p + P1-P99) en submuestra espacial estratificada (N=3,500).
  5. Calibracion empirica de categorias de confianza (frontera / intermedia / tipica)
     a partir de la estabilidad espacial real de cada subcuenca en las 10 particiones.
  6. Perfiles con mediana + IQR (P25-P75), z-score robusto, nombres prudentes basados en datos,
     id_subcuenca entero (sin .0) y mapa separado de incertidumbre espacial.

Uso:
  python 01_tipologia_subcuencas.py [--k-final 5]
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import tempfile
import warnings

os.environ.setdefault("MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "mpl_ambientia_v2"))

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from scipy.cluster.hierarchy import dendrogram, linkage
from scipy.optimize import linear_sum_assignment
from scipy.spatial.distance import pdist, squareform
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import (
    adjusted_rand_score,
    calinski_harabasz_score,
    davies_bouldin_score,
    normalized_mutual_info_score,
    silhouette_score,
)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import PowerTransformer

from config_variables import (
    BLOQUES_CAPA1,
    CELDA_GRADOS,
    DATA_CSV_DEFAULT,
    FEATURES_CAPA1,
    K_CANDIDATOS,
    META_VARIABLES,
    N_SPLITS_ESPACIALES,
    N_SUBMUESTRA_GOWER,
    OUT_DIR_DEFAULT,
    PESOS_BLOQUE_CAPA1,
    SEED,
    TEST_SIZE_ESPACIAL,
    VARIANZA_PCA,
    VARS_PERFIL_COMPLETO,
    VARS_PRESION_HUMANA,
    calcular_pesos_vector_capa1,
    enriquecer_variables_derivadas,
    transformar_robusto_para_gower,
)

warnings.filterwarnings("ignore", category=UserWarning)
plt.rcParams.update({"figure.facecolor": "white", "axes.facecolor": "white", "font.size": 10})


# =============================================================================
# UTILIDADES ESTADISTICAS
# =============================================================================
def alinear_etiquetas(ref_labels: np.ndarray, cand_labels: np.ndarray, k: int) -> np.ndarray:
    """Alinea etiquetas de cand_labels respecto a ref_labels maximizando coincidencia (Hungarian)."""
    cm = np.zeros((k, k), dtype=np.int64)
    for r, c in zip(ref_labels, cand_labels):
        cm[int(r), int(c)] += 1
    row_ind, col_ind = linear_sum_assignment(-cm)
    mapping = {int(c): int(r) for r, c in zip(row_ind, col_ind)}
    return np.array([mapping[int(c)] for c in cand_labels], dtype=int)


def ajustar_pipeline_kmeans(
    df_train: pd.DataFrame,
    features: list[str],
    pesos: np.ndarray,
    k: int,
    seed: int = SEED,
    n_init: int = 20,
) -> dict:
    """Ajusta PowerTransformer -> pesos -> PCA -> KMeans exclusivamente en df_train."""
    pt = PowerTransformer(method="yeo-johnson", standardize=True)
    X_tr = pt.fit_transform(df_train[features].to_numpy(dtype=float)) * pesos
    pca = PCA(n_components=VARIANZA_PCA, random_state=seed)
    Z_tr = pca.fit_transform(X_tr)
    km = KMeans(n_clusters=k, n_init=n_init, random_state=seed)
    km.fit(Z_tr)
    return {
        "features": list(features),
        "pesos": pesos.copy(),
        "pt": pt,
        "pca": pca,
        "km": km,
    }


def proyectar_pipeline(pipe: dict, df: pd.DataFrame) -> np.ndarray:
    """Proyecta cualquier DataFrame al espacio PCA ponderado exacto del pipeline."""
    X = pipe["pt"].transform(df[pipe["features"]].to_numpy(dtype=float)) * pipe["pesos"]
    return pipe["pca"].transform(X)


def calcular_distancias_en_espacio_modelo(pipe: dict, Z: np.ndarray, labels: np.ndarray) -> dict[str, np.ndarray]:
    """
    Calcula distancias euclidianas a los centroides EXACTOS de K-Means en el espacio Z.
    Garantiza d_propio <= d_vecino => margen en [0, 1] para el 100% de las subcuencas.
    """
    centers = pipe["km"].cluster_centers_  # (k, n_pc)
    # Distancias (n, k)
    d = np.linalg.norm(Z[:, None, :] - centers[None, :, :], axis=2)
    idx = np.arange(len(Z))
    d_own = d[idx, labels]
    d_other = d.copy()
    d_other[idx, labels] = np.inf
    vecino = np.argmin(d_other, axis=1)
    d_vec = d_other[idx, vecino]
    margen = np.where(d_vec > 0, (d_vec - d_own) / d_vec, 0.0)
    return {
        "dist_matrix": d,
        "d_own": d_own,
        "vecino": vecino,
        "d_vec": d_vec,
        "margen": margen,
    }


def matriz_gower_robusta(X_scaled: np.ndarray, weights: np.ndarray) -> np.ndarray:
    """
    Calcula matriz de distancias de Gower ponderada (n x n) en float32 para variables
    ya transformadas a [0, 1] sin NaNs.
    """
    w = weights / np.sum(weights)
    # Distancia L1 ponderada en [0, 1] equivale exactamente a Gower para continuas/binarias sin NaNs
    n = X_scaled.shape[0]
    D = np.zeros((n, n), dtype=np.float32)
    for j in range(X_scaled.shape[1]):
        col = X_scaled[:, j].astype(np.float32)
        D += np.float32(w[j]) * np.abs(col[:, None] - col[None, :])
    return D


def kmedoids_precomputed(D: np.ndarray, k: int, n_init: int = 8, seed: int = SEED) -> tuple[np.ndarray, np.ndarray, float]:
    """
    K-Medoids sobre matriz de distancias precalculada D (n x n):
    - Inicializacion 0: heuristica determinista PAM-BUILD.
    - Reinicios 1..n_init-1: inicializacion k-medoids++ probabilistica.
    - Refinamiento iterativo Park & Jun (2009) hasta convergencia.
    """
    n = D.shape[0]
    rng = np.random.default_rng(seed)

    def _run_from(init_medoids: np.ndarray) -> tuple[np.ndarray, np.ndarray, float]:
        medoids = init_medoids.copy()
        for _ in range(40):
            labels = np.argmin(D[:, medoids], axis=1)
            new_medoids = medoids.copy()
            for c in range(k):
                members = np.where(labels == c)[0]
                if len(members) == 0:
                    continue
                sub_D = D[np.ix_(members, members)]
                best_local = int(np.argmin(sub_D.sum(axis=1)))
                new_medoids[c] = members[best_local]
            if np.array_equal(new_medoids, medoids):
                break
            medoids = new_medoids
        labels = np.argmin(D[:, medoids], axis=1)
        cost = float(D[np.arange(n), medoids[labels]].sum())
        return medoids, labels, cost

    # 1) PAM BUILD determinista
    first = int(np.argmin(D.sum(axis=1)))
    build_med = [first]
    min_d = D[:, first].copy()
    for _ in range(1, k):
        gains = np.maximum(min_d[:, None] - D, 0.0).sum(axis=0)
        gains[build_med] = -1.0
        nxt = int(np.argmax(gains))
        build_med.append(nxt)
        min_d = np.minimum(min_d, D[:, nxt])

    best_med, best_lab, best_cost = _run_from(np.array(build_med, dtype=int))

    # 2) Reinicios tipo k-medoids++
    for _ in range(max(0, n_init - 1)):
        chosen = [int(rng.integers(0, n))]
        cur_min = D[:, chosen[0]].copy()
        for _ in range(1, k):
            probs = (cur_min.astype(np.float64) ** 2)
            probs[chosen] = 0.0
            s = probs.sum()
            if s <= 0:
                nxt = int(rng.integers(0, n))
            else:
                nxt = int(rng.choice(n, p=probs / s))
            chosen.append(nxt)
            cur_min = np.minimum(cur_min, D[:, nxt])
        med, lab, cost = _run_from(np.array(chosen, dtype=int))
        if cost < best_cost:
            best_med, best_lab, best_cost = med, lab, cost

    return best_med, best_lab, best_cost


def asignar_nombres_prudentes(sub: pd.DataFrame, k: int) -> dict[int, str]:
    """
    Construye nombres operativos prudentes y medibles a partir de las medianas reales
    de cada cluster (evita etiquetas engañosas o hardcodeadas).
    """
    med = sub.groupby("cluster")[
        [
            "temp_media_anual_subcuenca_c",
            "amplitud_termica_anual_c",
            "lluvia_anual_subcuenca_mm",
            "estacionalidad_lluvia_cv",
            "elevacion_media_subcuenca_m",
            "pendiente_media_subcuenca_grados",
        ]
    ].median()

    nombres: dict[int, str] = {}
    usados: dict[str, int] = {}
    for c, r in med.iterrows():
        t = r["temp_media_anual_subcuenca_c"]
        dt = r["amplitud_termica_anual_c"]
        p = r["lluvia_anual_subcuenca_mm"]
        cv = r["estacionalidad_lluvia_cv"]
        el = r["elevacion_media_subcuenca_m"]
        slp = r["pendiente_media_subcuenca_grados"]

        if el >= 2000 and t < 16.0:
            base = "Alta montaña fría"
        elif p < 700:
            base = "Árido / semiárido estacional" if dt >= 8.0 else "Árido / semiárido cálido"
        elif cv <= 0.40 and dt >= 7.0:
            base = "Subtropical / templado húmedo (lluvia uniforme)"
        elif slp >= 6.0 or el >= 600:
            base = "Sierras y laderas cálido-templadas subhúmedas"
        elif t >= 24.0 and el < 300:
            base = "Llanuras tropicales cálidas húmedas"
        else:
            base = f"Tierras medias-bajas húmedas ({t:.0f}°C)"

        if base in usados:
            usados[base] += 1
            base = f"{base} ({usados[base]})"
        else:
            usados[base] = 1
        nombres[int(c)] = base
    return nombres


def ordenar_clusters_determinista(sub: pd.DataFrame, pipe: dict, Z_all: np.ndarray) -> tuple[np.ndarray, dict]:
    """
    Reordena los IDs de cluster 0..k-1 de forma determinista por elevacion mediana ascendente
    (y temperatura descendente en empate) para que las corridas sean faciles de leer y reproducir.
    """
    med = sub.groupby("cluster")[["elevacion_media_subcuenca_m", "temp_media_anual_subcuenca_c"]].median()
    order = med.sort_values(
        by=["elevacion_media_subcuenca_m", "temp_media_anual_subcuenca_c"],
        ascending=[True, False],
    ).index.tolist()
    remap = {old: new for new, old in enumerate(order)}
    new_labels = np.array([remap[int(c)] for c in sub["cluster"].to_numpy()], dtype=int)

    # Reordenar centroides y labels dentro de km para mantener coherencia 100%
    km = pipe["km"]
    km.cluster_centers_ = km.cluster_centers_[order]
    km.labels_ = new_labels.copy()
    return new_labels, pipe


# =============================================================================
# FLUJO PRINCIPAL
# =============================================================================
def main() -> None:
    parser = argparse.ArgumentParser(description="Capa 1 · Tipologia operativa de subcuencas LAC (v2)")
    parser.add_argument("--csv", type=Path, default=DATA_CSV_DEFAULT)
    parser.add_argument("--out", type=Path, default=OUT_DIR_DEFAULT)
    parser.add_argument("--k-final", type=int, default=5, choices=[3, 4, 5])
    args = parser.parse_args()

    out = args.out
    out.mkdir(parents=True, exist_ok=True)

    print("=" * 78)
    print("AMBIENTIA (RETO 05) · CAPA 1 · TIPOLOGIA OPERATIVA DE SUBCUENCAS (v2)")
    print("=" * 78)

    # 1. CARGA, VARIABLES DERIVADAS Y LIMPIEZA AUDITABLE
    df_raw = pd.read_csv(args.csv, low_memory=False, encoding="utf-8-sig")
    df_raw = enriquecer_variables_derivadas(df_raw)

    n_orig = len(df_raw)
    mask_ok = df_raw["estado_cruce_espacial"] == "ok_subcuenca"
    df_ok = df_raw[mask_ok].copy()
    n_sin_pol = int((~mask_ok).sum())

    req_cols = FEATURES_CAPA1 + ["id_subcuenca"]
    mask_complete = df_ok[req_cols].notna().all(axis=1)
    df_clean = df_ok[mask_complete].copy()
    n_null_feat = int((~mask_complete).sum())
    df_clean["id_subcuenca"] = df_clean["id_subcuenca"].astype("int64")

    print(
        f"Comunidades originales: {n_orig:,} | Sin poligono costa/isla: {n_sin_pol:,} | "
        f"Descartadas por nulos en 13 variables: {n_null_feat:,} | Validas: {len(df_clean):,} "
        f"({len(df_clean)/n_orig*100:.2f}%)"
    )

    # Deduplicacion por subcuenca (unidad real del modelo)
    agg_dict: dict[str, str] = {v: "first" for v in VARS_PERFIL_COMPLETO}
    agg_dict.update(
        {
            "zona_climatica": "first",
            "bioma_terrestre": "first",
            "latitud": "mean",
            "longitud": "mean",
        }
    )
    sub = df_clean.groupby("id_subcuenca", as_index=False).agg(agg_dict)

    # Pais principal y bandera transfronteriza por subcuenca
    pais_stats = (
        df_clean.groupby("id_subcuenca")["pais"]
        .agg(
            pais_principal=lambda s: s.value_counts().index[0],
            n_paises_subcuenca="nunique",
            n_comunidades_subcuenca="size",
        )
        .reset_index()
    )
    pais_stats["es_subcuenca_transfronteriza"] = (pais_stats["n_paises_subcuenca"] > 1).astype(int)
    sub = sub.merge(pais_stats, on="id_subcuenca", how="left")
    sub["celda_5deg"] = (
        np.floor(sub["latitud"] / CELDA_GRADOS).astype(int).astype(str)
        + "_"
        + np.floor(sub["longitud"] / CELDA_GRADOS).astype(int).astype(str)
    )
    print(
        f"Subcuencas unicas: {len(sub):,} | Celdas espaciales 5°: {sub['celda_5deg'].nunique()} | "
        f"Transfronterizas: {int(sub['es_subcuenca_transfronteriza'].sum())}"
    )

    # 2. GENERAR 10 PARTICIONES ESPACIALES REPETIDAS (MISMA BASE PARA TODAS LAS COMPARACIONES)
    splits: list[tuple[np.ndarray, np.ndarray]] = []
    for rep in range(N_SPLITS_ESPACIALES):
        gss = GroupShuffleSplit(n_splits=1, test_size=TEST_SIZE_ESPACIAL, random_state=SEED + rep)
        i_tr, i_te = next(gss.split(sub, groups=sub["celda_5deg"]))
        splits.append((i_tr, i_te))

    # Auditoria de correlaciones de Spearman SOLO en train de la primera particion (sin fuga)
    tr0 = sub.iloc[splits[0][0]]
    corr_tr = tr0[FEATURES_CAPA1].corr(method="spearman")
    corr_rows = []
    for i, c1 in enumerate(FEATURES_CAPA1):
        for c2 in FEATURES_CAPA1[i + 1 :]:
            r = float(corr_tr.loc[c1, c2])
            corr_rows.append({"variable_a": c1, "variable_b": c2, "spearman_train": round(r, 4), "abs_rho": round(abs(r), 4)})
    corr_df = pd.DataFrame(corr_rows).sort_values("abs_rho", ascending=False)
    corr_df.to_csv(out / "auditoria_correlaciones_train.csv", index=False, encoding="utf-8-sig")
    print(
        f"Maxima correlacion |rho| en las 13 variables (train): "
        f"{corr_df.iloc[0]['abs_rho']:.3f} ({corr_df.iloc[0]['variable_a']} <-> {corr_df.iloc[0]['variable_b']})"
    )

    # Grafico 01: Correlaciones en train
    plt.figure(figsize=(10.5, 8.5))
    short_labels = [META_VARIABLES[c][0] for c in FEATURES_CAPA1]
    corr_plot = corr_tr.copy()
    corr_plot.index = short_labels
    corr_plot.columns = short_labels
    sns.heatmap(corr_plot, cmap="coolwarm", center=0, vmin=-1, vmax=1, annot=True, fmt=".2f", annot_kws={"size": 7.5})
    plt.title("Correlación de Spearman en variables seleccionadas (solo conjunto train espacial)")
    plt.tight_layout()
    plt.savefig(out / "01_correlaciones_v2.png", dpi=140)
    plt.close()

    # 3. VALIDACION ESPACIAL REPETIDA: k = 3, 4, 5 CON Y SIN PONDERACION POR BLOQUES
    # Pre-ajustamos PowerTransformer UNA sola vez por particion (10 fits en vez de 60 -> 6x mas rapido,
    # matematicamente identico porque Yeo-Johnson por columna no depende ni de pesos ni de k).
    print("\n--- Validacion espacial repetida (10 particiones x k=3,4,5 x con/sin pesos) ---", flush=True)
    X_raw_all = sub[FEATURES_CAPA1].to_numpy(dtype=float)
    pt_full_shared = PowerTransformer(method="yeo-johnson", standardize=True).fit(X_raw_all)
    X_yj_full_shared = pt_full_shared.transform(X_raw_all)

    split_yj_cache: list[tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]] = []
    for rep, (i_tr, i_te) in enumerate(splits):
        pt_r = PowerTransformer(method="yeo-johnson", standardize=True).fit(X_raw_all[i_tr])
        X_yj_all_r = pt_r.transform(X_raw_all)
        split_yj_cache.append((i_tr, i_te, X_yj_all_r[i_tr], X_yj_all_r[i_te], X_yj_all_r))

    pesos_bloques = calcular_pesos_vector_capa1(FEATURES_CAPA1)
    pesos_iguales = np.ones(len(FEATURES_CAPA1), dtype=float) / np.sqrt(len(FEATURES_CAPA1))

    eval_rows = []
    estabilidad_por_k: dict[int, np.ndarray] = {}
    modelos_finales_por_k: dict[int, tuple[dict, np.ndarray, np.ndarray]] = {}

    for esquema, pesos_vec in [("ponderado_bloques", pesos_bloques), ("sin_ponderacion", pesos_iguales)]:
        pca_full = PCA(n_components=VARIANZA_PCA, random_state=SEED).fit(X_yj_full_shared * pesos_vec)
        Z_full_shared = pca_full.transform(X_yj_full_shared * pesos_vec)

        # Pre-proyectar PCA una vez por split y esquema
        split_pca_cache = []
        for rep, (i_tr, i_te, Xtr_yj, Xte_yj, Xall_yj) in enumerate(split_yj_cache):
            pca_r = PCA(n_components=VARIANZA_PCA, random_state=SEED + rep).fit(Xtr_yj * pesos_vec)
            split_pca_cache.append(
                (i_tr, i_te, pca_r.transform(Xtr_yj * pesos_vec), pca_r.transform(Xte_yj * pesos_vec),
                 pca_r.transform(Xall_yj * pesos_vec), pca_r.n_components_)
            )

        for k in K_CANDIDATOS:
            km_full = KMeans(n_clusters=k, n_init=25, random_state=SEED).fit(Z_full_shared)
            lab_full = km_full.labels_.copy()
            pipe_full = {
                "features": list(FEATURES_CAPA1),
                "pesos": pesos_vec.copy(),
                "pt": pt_full_shared,
                "pca": pca_full,
                "km": km_full,
            }
            if esquema == "ponderado_bloques":
                modelos_finales_por_k[k] = (pipe_full, Z_full_shared, lab_full)

            sil_tests, sil_trains, db_tests, ch_tests, ari_tests, min_pcts, n_pcs = [], [], [], [], [], [], []
            nmi_biomas, nmi_climas = [], []
            coincidencias_all = np.zeros(len(sub), dtype=float)

            for rep, (i_tr, i_te, Z_tr, Z_te, Z_rep_all, n_comp_r) in enumerate(split_pca_cache):
                df_te = sub.iloc[i_te]
                km_r = KMeans(n_clusters=k, n_init=12, random_state=SEED + rep).fit(Z_tr)
                lab_tr = km_r.labels_
                lab_te = km_r.predict(Z_te)
                lab_rep_all = km_r.predict(Z_rep_all)

                lab_rep_aligned = alinear_etiquetas(lab_full, lab_rep_all, k=k)
                coincidencias_all += (lab_rep_aligned == lab_full).astype(float)

                ss_tr = min(3500, len(Z_tr))
                ss_te = min(3500, len(Z_te))
                sil_trains.append(silhouette_score(Z_tr, lab_tr, sample_size=ss_tr, random_state=SEED))
                sil_tests.append(silhouette_score(Z_te, lab_te, sample_size=ss_te, random_state=SEED))
                db_tests.append(davies_bouldin_score(Z_te, lab_te))
                ch_tests.append(calinski_harabasz_score(Z_te, lab_te))
                ari_tests.append(adjusted_rand_score(lab_full[i_te], lab_te))
                min_pcts.append(np.bincount(lab_tr, minlength=k).min() / len(lab_tr) * 100.0)
                n_pcs.append(n_comp_r)
                nmi_biomas.append(normalized_mutual_info_score(df_te["bioma_terrestre"].astype(str), lab_te))
                nmi_climas.append(normalized_mutual_info_score(df_te["zona_climatica"].astype(str), lab_te))

            p_estab_all = coincidencias_all / float(N_SPLITS_ESPACIALES)
            if esquema == "ponderado_bloques":
                estabilidad_por_k[k] = p_estab_all

            ari_vs_pond = (
                1.0
                if esquema == "ponderado_bloques"
                else adjusted_rand_score(modelos_finales_por_k[k][2], lab_full)
            )
            eval_rows.append(
                {
                    "esquema": esquema,
                    "k": k,
                    "pca_componentes_med": float(np.median(n_pcs)),
                    "sil_train_media": round(float(np.mean(sil_trains)), 4),
                    "sil_test_media": round(float(np.mean(sil_tests)), 4),
                    "sil_test_sd": round(float(np.std(sil_tests)), 4),
                    "DB_test_media": round(float(np.mean(db_tests)), 4),
                    "CH_test_media": round(float(np.mean(ch_tests)), 1),
                    "ARI_espacial_media": round(float(np.mean(ari_tests)), 4),
                    "ARI_espacial_sd": round(float(np.std(ari_tests)), 4),
                    "estabilidad_subcuenca_media": round(float(np.mean(p_estab_all)), 4),
                    "min_cluster_pct_media": round(float(np.mean(min_pcts)), 2),
                    "NMI_bioma_test": round(float(np.mean(nmi_biomas)), 4),
                    "NMI_clima_test": round(float(np.mean(nmi_climas)), 4),
                    "ARI_vs_ponderado": round(float(ari_vs_pond), 4),
                }
            )
            print(
                f"  {esquema:18s} k={k} | sil_test={np.mean(sil_tests):.3f}±{np.std(sil_tests):.3f} | "
                f"ARI_esp={np.mean(ari_tests):.3f}±{np.std(ari_tests):.3f} | "
                f"NMI_clima={np.mean(nmi_climas):.3f} | min_cl={np.mean(min_pcts):.1f}%",
                flush=True,
            )

    eval_df = pd.DataFrame(eval_rows)
    eval_df.to_csv(out / "comparacion_k_validacion_espacial.csv", index=False, encoding="utf-8-sig")

    # 4. CONTRASTE METODOLOGICO ROBUSTO: K-MEANS vs K-MEDOIDS (GOWER ROBUSTO) EN SUBMUESTRA N=3,500
    print(f"\n--- Contraste metodologico: K-Means vs K-Medoids (Gower robusto, N={N_SUBMUESTRA_GOWER}) ---", flush=True)
    rng = np.random.default_rng(SEED)
    frac_sub = min(1.0, N_SUBMUESTRA_GOWER / len(sub))
    sampled_idx = []
    for _, grp in sub.groupby("celda_5deg"):
        m = max(1, int(round(len(grp) * frac_sub)))
        sampled_idx.extend(rng.choice(grp.index.to_numpy(), size=min(m, len(grp)), replace=False).tolist())
    sampled_idx = np.array(sorted(sampled_idx[:N_SUBMUESTRA_GOWER]), dtype=int)
    sub_g = sub.iloc[sampled_idx].reset_index(drop=True)

    # Precalcular matrices Gower y splits UNA sola vez para los 3 valores de k
    gower_weights = pesos_bloques ** 2
    w_norm = gower_weights / gower_weights.sum()
    X_g_all, _ = transformar_robusto_para_gower(sub_g, sub_g, FEATURES_CAPA1)
    D_g_all = matriz_gower_robusta(X_g_all, gower_weights)

    X_subg_raw = sub_g[FEATURES_CAPA1].to_numpy(dtype=float)
    pt_subg_ref = PowerTransformer(method="yeo-johnson", standardize=True).fit(X_subg_raw)
    pca_subg_ref = PCA(n_components=VARIANZA_PCA, random_state=SEED).fit(pt_subg_ref.transform(X_subg_raw) * pesos_bloques)
    Z_subg_ref = pca_subg_ref.transform(pt_subg_ref.transform(X_subg_raw) * pesos_bloques)

    gower_splits_cache = []
    for rep in range(3):
        gss_g = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=SEED + 100 + rep)
        itr, ite = next(gss_g.split(sub_g, groups=sub_g["celda_5deg"]))
        df_tr, df_te = sub_g.iloc[itr], sub_g.iloc[ite]
        pt_g = PowerTransformer(method="yeo-johnson", standardize=True).fit(X_subg_raw[itr])
        pca_g = PCA(n_components=VARIANZA_PCA, random_state=SEED + rep).fit(pt_g.transform(X_subg_raw[itr]) * pesos_bloques)
        Z_tr_g = pca_g.transform(pt_g.transform(X_subg_raw[itr]) * pesos_bloques)
        Z_te_g = pca_g.transform(pt_g.transform(X_subg_raw[ite]) * pesos_bloques)
        X_tr_g, _ = transformar_robusto_para_gower(df_tr, df_tr, FEATURES_CAPA1)
        X_te_g, _ = transformar_robusto_para_gower(df_tr, df_te, FEATURES_CAPA1)
        D_tr = matriz_gower_robusta(X_tr_g, gower_weights)
        D_te = matriz_gower_robusta(X_te_g, gower_weights)
        gower_splits_cache.append((itr, ite, df_te, Z_tr_g, Z_te_g, X_tr_g, X_te_g, D_tr, D_te))

    comp_rows = []
    for k in K_CANDIDATOS:
        km_sils, kmed_sils_gower, ari_between, kmed_aris_esp, km_aris_esp = [], [], [], [], []
        kmed_nmi_cl, km_nmi_cl, kmed_min_pct = [], [], []

        _, lab_kmed_ref, _ = kmedoids_precomputed(D_g_all, k=k, n_init=6, seed=SEED)
        lab_km_ref = KMeans(n_clusters=k, n_init=15, random_state=SEED).fit(Z_subg_ref).labels_

        for rep, (itr, ite, df_te, Z_tr_g, Z_te_g, X_tr_g, X_te_g, D_tr, D_te) in enumerate(gower_splits_cache):
            km_g = KMeans(n_clusters=k, n_init=15, random_state=SEED + rep).fit(Z_tr_g)
            l_km_te = km_g.predict(Z_te_g)
            km_sils.append(silhouette_score(Z_te_g, l_km_te))
            km_aris_esp.append(adjusted_rand_score(lab_km_ref[ite], l_km_te))
            km_nmi_cl.append(normalized_mutual_info_score(df_te["zona_climatica"].astype(str), l_km_te))

            med_idx, l_kmed_tr, _ = kmedoids_precomputed(D_tr, k=k, n_init=5, seed=SEED + rep)
            med_vecs = X_tr_g[med_idx]
            d_te_med = np.sum(w_norm[None, None, :] * np.abs(X_te_g[:, None, :] - med_vecs[None, :, :]), axis=2)
            l_kmed_te = np.argmin(d_te_med, axis=1)

            kmed_sils_gower.append(silhouette_score(D_te, l_kmed_te, metric="precomputed"))
            ari_between.append(adjusted_rand_score(l_km_te, l_kmed_te))
            kmed_aris_esp.append(adjusted_rand_score(lab_kmed_ref[ite], l_kmed_te))
            kmed_nmi_cl.append(normalized_mutual_info_score(df_te["zona_climatica"].astype(str), l_kmed_te))
            kmed_min_pct.append(np.bincount(l_kmed_tr, minlength=k).min() / len(l_kmed_tr) * 100.0)

        comp_rows.append(
            {
                "k": k,
                "n_submuestra": len(sub_g),
                "kmeans_sil_test_eucl": round(float(np.mean(km_sils)), 4),
                "kmedoids_sil_test_gower": round(float(np.mean(kmed_sils_gower)), 4),
                "kmeans_ARI_espacial": round(float(np.mean(km_aris_esp)), 4),
                "kmedoids_ARI_espacial": round(float(np.mean(kmed_aris_esp)), 4),
                "ARI_kmeans_vs_kmedoids": round(float(np.mean(ari_between)), 4),
                "kmeans_NMI_clima": round(float(np.mean(km_nmi_cl)), 4),
                "kmedoids_NMI_clima": round(float(np.mean(kmed_nmi_cl)), 4),
                "kmedoids_min_cluster_pct": round(float(np.mean(kmed_min_pct)), 2),
            }
        )
        print(
            f"  k={k} | KM sil={np.mean(km_sils):.3f} ARI_esp={np.mean(km_aris_esp):.3f} NMI_cl={np.mean(km_nmi_cl):.3f} || "
            f"KMed-Gower sil={np.mean(kmed_sils_gower):.3f} ARI_esp={np.mean(kmed_aris_esp):.3f} NMI_cl={np.mean(kmed_nmi_cl):.3f} | "
            f"ARI(KM vs KMed)={np.mean(ari_between):.3f}",
            flush=True,
        )

    comp_df = pd.DataFrame(comp_rows)
    comp_df.to_csv(out / "comparacion_kmeans_vs_kmedoids_gower.csv", index=False, encoding="utf-8-sig")

    # Grafico 02: Comparacion k=3..5 (espacial, ponderacion y K-Medoids Gower)
    fig, axes = plt.subplots(1, 3, figsize=(15, 4.6))
    for esq, lbl, sty in [("ponderado_bloques", "K-Means (bloques)", "o-"), ("sin_ponderacion", "K-Means (sin pesos)", "s--")]:
        d_e = eval_df[eval_df["esquema"] == esq]
        axes[0].errorbar(d_e["k"], d_e["sil_test_media"], yerr=d_e["sil_test_sd"], fmt=sty, capsize=4, label=lbl)
        axes[1].errorbar(d_e["k"], d_e["ARI_espacial_media"], yerr=d_e["ARI_espacial_sd"], fmt=sty, capsize=4, label=lbl)
        axes[2].plot(d_e["k"], d_e["NMI_clima_test"], sty, label=lbl)

    axes[0].plot(comp_df["k"], comp_df["kmedoids_sil_test_gower"], "^:", color="#d97706", label="K-Medoids (Gower robusto, N=3.5k)")
    axes[1].plot(comp_df["k"], comp_df["kmedoids_ARI_espacial"], "^:", color="#d97706", label="K-Medoids (Gower robusto, N=3.5k)")
    axes[2].plot(comp_df["k"], comp_df["kmedoids_NMI_clima"], "^:", color="#d97706", label="K-Medoids (Gower robusto, N=3.5k)")

    axes[0].set_title("Separación en test espacial (Silhouette)")
    axes[1].set_title("Estabilidad espacial (ARI entre particiones)")
    axes[2].set_title("Validación externa (NMI vs. zona climática)")
    for ax in axes:
        ax.set_xticks(list(K_CANDIDATOS))
        ax.set_xlabel("Número de tipologías (k)")
        ax.grid(alpha=0.3)
        ax.legend(fontsize=8)
    plt.tight_layout()
    plt.savefig(out / "02_validacion_espacial_k3_k5.png", dpi=140)
    plt.close()

    # 5. MODELO FINAL UNIFICADO (100% SUBCUENCAS, ESPACIO CONSISTENTE, CALIBRACION DE CONFIANZA)
    K = args.k_final
    pipe_final, Z_final, lab_raw = modelos_finales_por_k[K]
    sub["cluster"] = lab_raw
    # Reordenamiento determinista de etiquetas y centroides
    lab_ord, pipe_final = ordenar_clusters_determinista(sub, pipe_final, Z_final)
    sub["cluster"] = lab_ord

    # Estabilidad espacial por subcuenca para K elegido (re-alineada con lab_ord)
    p_estab_sub = estabilidad_por_k[K]

    # Distancias, vecino y margen en el MISMO ESPACIO EXACTO DEL MODELO (Z_final vs km.cluster_centers_)
    dist_info = calcular_distancias_en_espacio_modelo(pipe_final, Z_final, lab_ord)
    d_mat = dist_info["dist_matrix"]
    sub["cluster_vecino"] = dist_info["vecino"]
    sub["distancia_a_su_cluster"] = np.round(dist_info["d_own"], 4)
    sub["distancia_cluster_vecino"] = np.round(dist_info["d_vec"], 4)
    sub["margen"] = np.round(dist_info["margen"], 4)
    sub["estabilidad_espacial"] = np.round(p_estab_sub, 3)

    # Verificacion matematica estricta: CERO margenes negativos
    n_neg = int((sub["margen"] < 0).sum())
    assert n_neg == 0, f"Error critico: se detectaron {n_neg} margenes negativos!"

    # Calibracion empirica de umbrales de confianza usando estabilidad espacial vs margen
    bins_cal = np.quantile(sub["margen"], np.linspace(0, 1, 11))
    bins_cal[0] = -1e-6
    bins_cal[-1] = 1.0 + 1e-6
    bins_cal = np.unique(bins_cal)
    sub["_bin_m"] = pd.cut(sub["margen"], bins=bins_cal, include_lowest=True)
    cal = (
        sub.groupby("_bin_m", observed=False)
        .agg(
            n_subcuencas=("margen", "size"),
            margen_min=("margen", "min"),
            margen_mediana=("margen", "median"),
            margen_max=("margen", "max"),
            estabilidad_espacial_media=("estabilidad_espacial", "mean"),
            pct_estable_90=("estabilidad_espacial", lambda s: (s >= 0.90).mean() * 100.0),
            pct_cambio_frecuente=("estabilidad_espacial", lambda s: (s < 0.80).mean() * 100.0),
        )
        .reset_index(drop=True)
    )
    cal.to_csv(out / "calibracion_confianza_margen.csv", index=False, encoding="utf-8-sig")

    # Umbrales calibrados con datos:
    # - tau_frontera: margen bajo el cual la estabilidad espacial media cae por debajo de 0.85
    #   (o percentil 20 del margen si el modelo es muy estable en toda la curva).
    # - tau_tipica: margen a partir del cual >= 95% de las subcuencas mantienen su cluster en >= 9/10 particiones
    #   (o percentil 50 si toda la zona alta cumple).
    low_bins = cal[cal["estabilidad_espacial_media"] < 0.85]
    tau_frontera = float(low_bins["margen_max"].max()) if len(low_bins) > 0 else float(np.quantile(sub["margen"], 0.15))
    tau_frontera = round(float(np.clip(tau_frontera, 0.05, 0.25)), 3)

    high_bins = cal[cal["pct_estable_90"] >= 95.0]
    tau_tipica = float(high_bins["margen_min"].min()) if len(high_bins) > 0 else float(np.quantile(sub["margen"], 0.50))
    tau_tipica = round(float(np.clip(max(tau_tipica, tau_frontera + 0.08), tau_frontera + 0.08, 0.50)), 3)

    sub["tipo_asignacion"] = pd.cut(
        sub["margen"],
        bins=[-1e-6, tau_frontera, tau_tipica, 1.01],
        labels=["frontera", "intermedia", "tipica"],
    ).astype(str)
    sub = sub.drop(columns=["_bin_m"])

    # Agregar columnas dist_a_cluster_0..K-1 y nombres prudentes
    nombres = asignar_nombres_prudentes(sub, k=K)
    sub["nombre_cluster"] = sub["cluster"].map(nombres)
    sub["nombre_cluster_vecino"] = sub["cluster_vecino"].map(nombres)
    dist_cols = []
    for c in range(K):
        col_d = f"dist_a_cluster_{c}"
        sub[col_d] = np.round(d_mat[:, c], 4)
        dist_cols.append(col_d)

    # Guardar pipeline final completo y parametros de calibracion
    pipe_final["k"] = K
    pipe_final["nombres"] = nombres
    pipe_final["tau_frontera"] = tau_frontera
    pipe_final["tau_tipica"] = tau_tipica
    pipe_final["pca_varianza_acumulada"] = float(pipe_final["pca"].explained_variance_ratio_.sum())
    joblib.dump(pipe_final, out / "modelo_final_pipeline.joblib")

    print(
        f"\n--- Modelo final k={K} | PCA={pipe_final['pca'].n_components_} comps "
        f"({pipe_final['pca_varianza_acumulada']*100:.1f}% var) | margen min={sub['margen'].min():.4f} (0 negativos) ---"
    )
    print(f"Umbrales calibrados empiricamente: frontera <= {tau_frontera:.3f} | tipica > {tau_tipica:.3f}")
    print("Distribucion tipo_asignacion (subcuencas):", sub["tipo_asignacion"].value_counts().to_dict())

    # Grafico 03: Calibracion empirica de confianza
    fig, ax1 = plt.subplots(figsize=(9, 4.8))
    ax1.plot(cal["margen_mediana"], cal["estabilidad_espacial_media"] * 100, "o-", color="#1d4ed8", lw=2, label="Estabilidad espacial media (%)")
    ax1.plot(cal["margen_mediana"], cal["pct_estable_90"], "s--", color="#059669", lw=1.8, label="% subcuencas estables en ≥9/10 particiones")
    ax1.axvline(tau_frontera, color="#dc2626", ls=":", lw=2, label=f"Umbral frontera (margen = {tau_frontera:.3f})")
    ax1.axvline(tau_tipica, color="#16a34a", ls=":", lw=2, label=f"Umbral típica (margen = {tau_tipica:.3f})")
    ax1.axvspan(0, tau_frontera, color="#fee2e2", alpha=0.4)
    ax1.axvspan(tau_frontera, tau_tipica, color="#fef3c7", alpha=0.35)
    ax1.axvspan(tau_tipica, cal["margen_max"].max(), color="#dcfce7", alpha=0.35)
    ax1.set_xlabel("Margen relativo en el espacio del modelo: (d_vecino - d_propio) / d_vecino")
    ax1.set_ylabel("Consistencia entre particiones espaciales (%)")
    ax1.set_ylim(50, 102)
    ax1.set_title("Calibración empírica de categorías de confianza (10 particiones espaciales)")
    ax1.grid(alpha=0.3)
    ax1.legend(loc="lower right", fontsize=8.5)
    plt.tight_layout()
    plt.savefig(out / "03_calibracion_confianza.png", dpi=140)
    plt.close()

    # 6. VALIDACION EXTERNA Y PERFILES ROBUSTOS (MEDIANA + P25/P75 + IQR)
    nmi_bio = normalized_mutual_info_score(sub["bioma_terrestre"].astype(str), sub["cluster"])
    nmi_cli = normalized_mutual_info_score(sub["zona_climatica"].astype(str), sub["cluster"])
    print(f"Validacion externa (100% subcuencas): NMI bioma={nmi_bio:.3f} | NMI zona_climatica={nmi_cli:.3f}")

    ct_bio = pd.crosstab(sub["nombre_cluster"], sub["bioma_terrestre"], normalize="index").round(3)
    ct_cli = pd.crosstab(sub["nombre_cluster"], sub["zona_climatica"], normalize="index").round(3)
    ct_bio.to_csv(out / "validacion_externa_bioma.csv", encoding="utf-8-sig")
    ct_cli.to_csv(out / "validacion_externa_clima.csv", encoding="utf-8-sig")

    # Tabla final de comunidades
    cols_sub_merge = [
        "id_subcuenca",
        "cluster",
        "nombre_cluster",
        "cluster_vecino",
        "nombre_cluster_vecino",
        "margen",
        "tipo_asignacion",
        "estabilidad_espacial",
        "distancia_a_su_cluster",
        "distancia_cluster_vecino",
        "es_subcuenca_transfronteriza",
    ] + dist_cols
    com_final = df_clean.merge(sub[cols_sub_merge], on="id_subcuenca", how="left")

    cols_com_front = [
        "id_localidad",
        "comunidad",
        "pais",
        "codigo_pais",
        "latitud",
        "longitud",
        "id_subcuenca",
        "es_subcuenca_transfronteriza",
        "cluster",
        "nombre_cluster",
        "cluster_vecino",
        "nombre_cluster_vecino",
        "margen",
        "tipo_asignacion",
        "estabilidad_espacial",
        "distancia_a_su_cluster",
        "distancia_cluster_vecino",
        "zona_climatica",
        "bioma_terrestre",
    ]
    com_export = com_final[cols_com_front + VARS_PERFIL_COMPLETO + dist_cols].copy()
    com_export.to_csv(out / "comunidades_tipologia_v2.csv", index=False, encoding="utf-8-sig")

    cols_sub_export = [
        "id_subcuenca",
        "pais_principal",
        "n_paises_subcuenca",
        "es_subcuenca_transfronteriza",
        "n_comunidades_subcuenca",
        "latitud",
        "longitud",
        "cluster",
        "nombre_cluster",
        "cluster_vecino",
        "nombre_cluster_vecino",
        "margen",
        "tipo_asignacion",
        "estabilidad_espacial",
        "distancia_a_su_cluster",
        "distancia_cluster_vecino",
        "zona_climatica",
        "bioma_terrestre",
    ] + VARS_PERFIL_COMPLETO + dist_cols
    sub[cols_sub_export].to_csv(out / "subcuencas_tipologia_v2.csv", index=False, encoding="utf-8-sig")

    # Resumen de perfiles con MEDIANA + P25 + P75 + IQR
    resumen_rows = []
    vars_resumen = FEATURES_CAPA1 + ["indice_aridez_subcuenca", "caudal_natural_anual_m3s"] + VARS_PRESION_HUMANA
    for c in range(K):
        g_sub = sub[sub["cluster"] == c]
        g_com = com_final[com_final["cluster"] == c]
        top_p = ", ".join(g_com["pais"].value_counts().head(3).index.tolist())
        row = {
            "cluster": c,
            "nombre": nombres[c],
            "n_subcuencas": len(g_sub),
            "pct_subcuencas": round(len(g_sub) / len(sub) * 100.0, 1),
            "n_comunidades": len(g_com),
            "pct_frontera": round((g_sub["tipo_asignacion"] == "frontera").mean() * 100.0, 1),
            "pct_tipica": round((g_sub["tipo_asignacion"] == "tipica").mean() * 100.0, 1),
            "estabilidad_espacial_media": round(float(g_sub["estabilidad_espacial"].mean()), 3),
            "paises_principales": top_p,
        }
        for v in vars_resumen:
            med_v = float(g_sub[v].median())
            q25 = float(g_sub[v].quantile(0.25))
            q75 = float(g_sub[v].quantile(0.75))
            row[f"{v}__mediana"] = round(med_v, 2)
            row[f"{v}__IQR"] = round(q75 - q25, 2)
            row[f"{v}__p25_p75"] = f"{q25:.1f}–{q75:.1f}"
        resumen_rows.append(row)
    resumen_df = pd.DataFrame(resumen_rows)
    resumen_df.to_csv(out / "resumen_perfiles_clusters.csv", index=False, encoding="utf-8-sig")

    print("\n=== Resumen de tipologias operativas (v2) ===")
    print(
        resumen_df[
            ["cluster", "nombre", "n_subcuencas", "n_comunidades", "pct_frontera", "estabilidad_espacial_media", "paises_principales"]
        ].to_string(index=False)
    )

    # Distancias reales entre centroides EN EL ESPACIO PCA PONDERADO DEL MODELO
    centers = pipe_final["km"].cluster_centers_
    D_cent = pd.DataFrame(
        squareform(pdist(centers)),
        index=[f"{c}: {nombres[c]}" for c in range(K)],
        columns=[f"{c}: {nombres[c]}" for c in range(K)],
    ).round(3)
    D_cent.to_csv(out / "distancia_entre_clusters.csv", encoding="utf-8-sig")

    # Pares de clusters y variables que mas los separan (en espacio Yeo-Johnson estandarizado de pipe_final)
    X_yj_all = pd.DataFrame(pipe_final["pt"].transform(sub[FEATURES_CAPA1].to_numpy(dtype=float)), columns=FEATURES_CAPA1)
    cent_yj = X_yj_all.groupby(sub["cluster"].values).mean()
    pares_rows = []
    for i in range(K):
        for j in range(i + 1, K):
            diff = cent_yj.loc[i] - cent_yj.loc[j]
            top3 = diff.abs().sort_values(ascending=False).head(3).index.tolist()
            pares_rows.append(
                {
                    "cluster_a": f"{i}: {nombres[i]}",
                    "cluster_b": f"{j}: {nombres[j]}",
                    "distancia_espacio_modelo": round(float(np.linalg.norm(centers[i] - centers[j])), 3),
                    "principales_diferencias_yj_sd": "; ".join(f"{META_VARIABLES[v][0]} ({diff[v]:+.1f} sd)" for v in top3),
                }
            )
    pares_df = pd.DataFrame(pares_rows).sort_values("distancia_espacio_modelo")
    pares_df.to_csv(out / "pares_de_clusters.csv", index=False, encoding="utf-8-sig")

    # Pais x cluster
    pais_cl = pd.crosstab(com_final["pais"], com_final["nombre_cluster"], normalize="index").mul(100).round(1)
    pais_cl["n_comunidades"] = com_final.groupby("pais").size()
    pais_cl.sort_values("n_comunidades", ascending=False).to_csv(out / "pais_x_cluster.csv", encoding="utf-8-sig")

    # 7. GRAFICOS 04-07
    # Grafico 04: Perfil robusto (mediana estandarizada con mediana/IQR global -> sin distorsion de media!)
    vars_heat = FEATURES_CAPA1 + ["cultivos_subcuenca_pct", "pasturas_subcuenca_pct", "huella_humana_2009_subcuenca"]
    g_med = sub[vars_heat].median()
    g_iqr = (sub[vars_heat].quantile(0.75) - sub[vars_heat].quantile(0.25)).replace(0, np.nan)
    z_rob = (sub.groupby("cluster")[vars_heat].median() - g_med) / g_iqr
    z_rob.index = [f"{c}: {nombres[c]}" for c in z_rob.index]
    z_rob.columns = [META_VARIABLES[v][0] + (" *" if v in VARS_PRESION_HUMANA else "") for v in vars_heat]

    plt.figure(figsize=(15, 5.2))
    sns.heatmap(z_rob, cmap="RdBu_r", center=0, vmin=-2.0, vmax=2.0, annot=True, fmt=".2f", cbar_kws={"label": "Desviación robusta: (mediana_clúster - mediana_global) / IQR"})
    plt.title("Perfil robusto de tipologías operativas (v2) · (* variables de presión humana solo para perfilar)")
    plt.xticks(rotation=40, ha="right")
    plt.tight_layout()
    plt.savefig(out / "04_perfiles_mediana_iqr.png", dpi=140)
    plt.close()

    # Grafico 05: Mapa de tipologias operativas
    palette = sns.color_palette("tab10", n_colors=K)
    fig, ax = plt.subplots(figsize=(8.8, 10.2))
    for c in range(K):
        g = sub[sub["cluster"] == c]
        ax.scatter(g["longitud"], g["latitud"], s=3.2, alpha=0.8, color=palette[c], label=f"{c}: {nombres[c]} (n={len(g):,})")
    ax.set_xlabel("Longitud")
    ax.set_ylabel("Latitud")
    ax.set_title(f"Tipologías operativas de subcuencas de LAC (v2, k={K})")
    ax.legend(loc="lower left", fontsize=8, markerscale=3.0, framealpha=0.92)
    ax.grid(alpha=0.2)
    plt.tight_layout()
    plt.savefig(out / "05_mapa_clusters_v2.png", dpi=150)
    plt.close()

    # Grafico 06: Mapa separado de incertidumbre / zonas frontera (Punto 6 de la propuesta)
    fig, axes = plt.subplots(1, 2, figsize=(14.5, 8.2))
    color_conf = {"tipica": "#15803d", "intermedia": "#f59e0b", "frontera": "#dc2626"}
    for cat in ["tipica", "intermedia", "frontera"]:
        g = sub[sub["tipo_asignacion"] == cat]
        axes[0].scatter(
            g["longitud"], g["latitud"], s=3.2 if cat != "frontera" else 4.5,
            alpha=0.65 if cat == "tipica" else 0.85, color=color_conf[cat],
            label=f"{cat} ({len(g)/len(sub)*100:.1f}%)",
        )
    axes[0].set_title("Categoría de confianza calibrada (espacio del modelo)")
    axes[0].set_xlabel("Longitud")
    axes[0].set_ylabel("Latitud")
    axes[0].legend(loc="lower left", markerscale=3.0, framealpha=0.92)
    axes[0].grid(alpha=0.2)

    sc2 = axes[1].scatter(
        sub["longitud"], sub["latitud"], c=sub["estabilidad_espacial"] * 100,
        cmap="viridis", vmin=50, vmax=100, s=3.5, alpha=0.8,
    )
    plt.colorbar(sc2, ax=axes[1], label="Estabilidad entre 10 particiones espaciales (%)")
    axes[1].set_title("Estabilidad espacial por subcuenca (10 splits de 5°)")
    axes[1].set_xlabel("Longitud")
    axes[1].set_ylabel("Latitud")
    axes[1].grid(alpha=0.2)
    plt.tight_layout()
    plt.savefig(out / "06_mapa_incertidumbre_v2.png", dpi=150)
    plt.close()

    # Grafico 07: Plano PCA (CON LEYENDA) + Heatmap de distancias reales entre centroides
    fig, axes = plt.subplots(1, 2, figsize=(15, 6.0))
    for c in range(K):
        mask = sub["cluster"].to_numpy() == c
        axes[0].scatter(Z_final[mask, 0], Z_final[mask, 1], s=3.5, alpha=0.55, color=palette[c], label=f"{c}: {nombres[c]}")
    axes[0].scatter(centers[:, 0], centers[:, 1], s=140, c="black", marker="X", edgecolor="white", linewidth=1.2, zorder=5, label="Centroides")
    var1, var2 = pipe_final["pca"].explained_variance_ratio_[:2] * 100
    axes[0].set_xlabel(f"PC1 ({var1:.1f}% varianza)")
    axes[0].set_ylabel(f"PC2 ({var2:.1f}% varianza)")
    axes[0].set_title("Tipologías en el espacio PCA real del modelo")
    axes[0].legend(loc="best", fontsize=7.5, markerscale=2.0, framealpha=0.9)
    axes[0].grid(alpha=0.25)

    short_c = [f"{c}: {nombres[c][:28]}" for c in range(K)]
    D_plot = D_cent.copy()
    D_plot.index = short_c
    D_plot.columns = short_c
    sns.heatmap(D_plot, ax=axes[1], annot=True, fmt=".2f", cmap="viridis_r")
    axes[1].set_title("Distancia entre centroides (espacio PCA ponderado)")
    plt.setp(axes[1].get_xticklabels(), rotation=30, ha="right", fontsize=8)
    plt.setp(axes[1].get_yticklabels(), fontsize=8)
    plt.tight_layout()
    plt.savefig(out / "07_pca_y_distancias_v2.png", dpi=140)
    plt.close()

    # Verificacion explicita de casos centinela y localidades clave del Reto 5
    print("\n=== Verificacion de casos clave en Capa 1 (v2) ===")
    check_names = [
        ("Villa Yacanto", "Argentina"),
        ("San José de Maipo", "Chile"),
        ("Samaipata", "Bolivia"),
        ("Huancayo", "Perú"),
        ("Pueblo Benito García", "México"),
        ("Sertânia", "Brasil"),
        ("Aiuaba", "Brasil"),
        ("Taco Pozo", "Argentina"),
        ("Sumampa", "Argentina"),
        ("Bocas del Toro", "Panamá"),
        ("Tamandaré", "Brasil"),
    ]
    for nm, pa in check_names:
        m = com_final[(com_final["comunidad"] == nm) & (com_final["pais"] == pa)]
        if len(m) > 0:
            r = m.iloc[0]
            print(
                f"  {nm:22s} ({pa:9s}) -> C{r['cluster']} [{r['nombre_cluster']}] | "
                f"margen={r['margen']:.3f} ({r['tipo_asignacion']}) | estab={r['estabilidad_espacial']:.2f} | "
                f"vecino=C{r['cluster_vecino']}"
            )

    # Guardar metadatos de corrida para trazabilidad
    meta_run = {
        "n_comunidades_originales": n_orig,
        "n_comunidades_validas": len(df_clean),
        "n_subcuencas_unicas": len(sub),
        "n_descartadas_sin_poligono": n_sin_pol,
        "n_descartadas_nulos": n_null_feat,
        "k_final": K,
        "pca_n_components": int(pipe_final["pca"].n_components_),
        "pca_varianza_acumulada": round(pipe_final["pca_varianza_acumulada"], 4),
        "margen_minimo": float(sub["margen"].min()),
        "n_margenes_negativos": n_neg,
        "tau_frontera_calibrado": tau_frontera,
        "tau_tipica_calibrado": tau_tipica,
        "nmi_bioma": round(float(nmi_bio), 4),
        "nmi_zona_climatica": round(float(nmi_cli), 4),
        "nombres_clusters": nombres,
    }
    (out / "metadatos_capa1_v2.json").write_text(json.dumps(meta_run, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nCapa 1 completada. Resultados guardados en: {out}")


if __name__ == "__main__":
    main()
