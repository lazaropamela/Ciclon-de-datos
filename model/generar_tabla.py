"""
Exporta las dos tablas finales de comunidades clasificadas por el modelo Capa 1:
  1. resultado_final_variables_modelo.csv   -> Identificadores + 13 variables del modelo + cluster
  2. resultado_final_variables_completo.csv -> Todas las filas y todas las columnas originales + cluster

Uso:
  python 03_exportar_tablas_finales.py
"""

from __future__ import annotations

import argparse
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.preprocessing import PowerTransformer

from config_variables import (
    DATA_CSV_DEFAULT,
    FEATURES_CAPA1,
    OUT_DIR_DEFAULT,
    SEED,
    VARIANZA_PCA,
    calcular_pesos_vector_capa1,
    enriquecer_variables_derivadas,
)


def asignar_nombres_prudentes(sub: pd.DataFrame) -> dict[int, str]:
    """Genera los mismos nombres operativos de clúster que 01_tipologia_subcuencas.py."""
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


def main() -> None:
    parser = argparse.ArgumentParser(description="Exporta CSVs finales de comunidades con clúster")
    parser.add_argument("--csv", type=Path, default=DATA_CSV_DEFAULT)
    parser.add_argument("--out", type=Path, default=OUT_DIR_DEFAULT)
    parser.add_argument("--k-final", type=int, default=5, choices=[3, 4, 5])
    args = parser.parse_args()

    out = args.out
    out.mkdir(parents=True, exist_ok=True)

    # 1. Cargar dataset maestro completo y calcular variables derivadas
    df_raw = pd.read_csv(args.csv, low_memory=False, encoding="utf-8-sig")
    cols_originales = df_raw.columns.tolist()
    df_enriq = enriquecer_variables_derivadas(df_raw)

    # 2. Filtrar subcuencas válidas para ajuste/predicción del modelo
    mask_ok = df_enriq["estado_cruce_espacial"] == "ok_subcuenca"
    mask_complete = df_enriq[FEATURES_CAPA1 + ["id_subcuenca"]].notna().all(axis=1)
    mask_valido = mask_ok & mask_complete

    df_valid = df_enriq[mask_valido].copy()
    df_valid["id_subcuenca"] = df_valid["id_subcuenca"].astype("int64")

    # Agrupar por subcuenca única (unidad espacial exacta del entrenamiento)
    sub = df_valid.groupby("id_subcuenca", as_index=False)[FEATURES_CAPA1].first()

    # 3. Cargar pipeline guardado si existe; si no, ajustarlo exactamente igual que Capa 1
    pipe_path = out / "modelo_final_pipeline.joblib"
    if pipe_path.exists():
        pipe = joblib.load(pipe_path)
        X_sub = pipe["pt"].transform(sub[pipe["features"]].to_numpy(dtype=float)) * pipe["pesos"]
        Z_sub = pipe["pca"].transform(X_sub)
        labels = pipe["km"].predict(Z_sub)
        centers = pipe["km"].cluster_centers_
        nombres = pipe["nombres"]
        tau_frontera = pipe["tau_frontera"]
        tau_tipica = pipe["tau_tipica"]
    else:
        pesos = calcular_pesos_vector_capa1(FEATURES_CAPA1)
        pt = PowerTransformer(method="yeo-johnson", standardize=True)
        X_sub = pt.fit_transform(sub[FEATURES_CAPA1].to_numpy(dtype=float)) * pesos
        pca = PCA(n_components=VARIANZA_PCA, random_state=SEED)
        Z_sub = pca.fit_transform(X_sub)
        km = KMeans(n_clusters=args.k_final, n_init=25, random_state=SEED).fit(Z_sub)

        # Orden determinista por elevación mediana ascendente
        sub["_tmp_cl"] = km.labels_
        med = sub.groupby("_tmp_cl")[["elevacion_media_subcuenca_m", "temp_media_anual_subcuenca_c"]].median()
        order = med.sort_values(
            by=["elevacion_media_subcuenca_m", "temp_media_anual_subcuenca_c"],
            ascending=[True, False],
        ).index.tolist()
        remap = {old: new for new, old in enumerate(order)}
        labels = np.array([remap[int(c)] for c in km.labels_], dtype=int)
        centers = km.cluster_centers_[order]
        sub["cluster"] = labels
        sub = sub.drop(columns=["_tmp_cl"])
        nombres = asignar_nombres_prudentes(sub)
        tau_frontera, tau_tipica = 0.193, 0.485

    # 4. Calcular distancias al centroide propio, vecino y margen de confianza
    d_mat = np.linalg.norm(Z_sub[:, None, :] - centers[None, :, :], axis=2)
    idx = np.arange(len(Z_sub))
    d_own = d_mat[idx, labels]
    d_other = d_mat.copy()
    d_other[idx, labels] = np.inf
    vecino = np.argmin(d_other, axis=1)
    d_vec = d_other[idx, vecino]
    margen = np.where(d_vec > 0, (d_vec - d_own) / d_vec, 0.0)

    sub["cluster"] = labels.astype("int64")
    sub["nombre_cluster"] = sub["cluster"].map(nombres)
    sub["cluster_vecino"] = vecino.astype("int64")
    sub["nombre_cluster_vecino"] = sub["cluster_vecino"].map(nombres)
    sub["margen"] = np.round(margen, 4)
    sub["tipo_asignacion"] = pd.cut(
        sub["margen"],
        bins=[-1e-6, tau_frontera, tau_tipica, 1.01],
        labels=["frontera", "intermedia", "tipica"],
    ).astype(str)

    cols_cluster = [
        "cluster",
        "nombre_cluster",
        "cluster_vecino",
        "nombre_cluster_vecino",
        "margen",
        "tipo_asignacion",
    ]

    # 5. TABLA 1: Solo comunidades válidas + variables del modelo + clasificación
    tabla_modelo = df_valid.merge(sub[["id_subcuenca"] + cols_cluster], on="id_subcuenca", how="left")
    cols_id = ["id_localidad", "comunidad", "pais", "codigo_pais", "latitud", "longitud", "id_subcuenca"]
    resultado_modelo = tabla_modelo[cols_id + FEATURES_CAPA1 + cols_cluster].copy()

    ruta_modelo = out / "resultado_final_variables_modelo.csv"
    resultado_modelo.to_csv(ruta_modelo, index=False, encoding="utf-8-sig")

    # 6. TABLA 2: Todas las filas (32,872) y todas las columnas originales + cluster
    df_completo = df_enriq.copy()
    df_completo["id_subcuenca_int"] = df_completo["id_subcuenca"].astype("Int64")
    sub_merge = sub[["id_subcuenca"] + cols_cluster].rename(columns={"id_subcuenca": "id_subcuenca_int"})
    df_completo = df_completo.merge(sub_merge, on="id_subcuenca_int", how="left")

    # Si alguna comunidad tenía id_subcuenca válido pero nulo en alguna variable, dejar cluster en NaN
    df_completo.loc[~mask_valido, cols_cluster] = np.nan
    df_completo["cluster"] = df_completo["cluster"].astype("Int64")
    df_completo["cluster_vecino"] = df_completo["cluster_vecino"].astype("Int64")

    cols_derivadas = [c for c in df_enriq.columns if c not in cols_originales]
    resultado_completo = df_completo[cols_originales + cols_derivadas + cols_cluster].copy()

    ruta_completo = out / "resultado_final_variables_completo.csv"
    resultado_completo.to_csv(ruta_completo, index=False, encoding="utf-8-sig")

    print(f"1) Exportado ({len(resultado_modelo):,} filas x {resultado_modelo.shape[1]} cols): {ruta_modelo}")
    print(f"2) Exportado ({len(resultado_completo):,} filas x {resultado_completo.shape[1]} cols): {ruta_completo}")


if __name__ == "__main__":
    main()