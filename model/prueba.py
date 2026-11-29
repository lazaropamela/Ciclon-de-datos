from pathlib import Path
import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import PowerTransformer

from config_variables import (
    BLOQUES_CAPA1,
    DATA_CSV_DEFAULT,
    FEATURES_CAPA1,
    META_VARIABLES,
    OUT_DIR_DEFAULT,
    SEED,
    VARIANZA_PCA,
    calcular_pesos_vector_capa1,
    enriquecer_variables_derivadas,
)

out = Path(OUT_DIR_DEFAULT)
out.mkdir(parents=True, exist_ok=True)
pipe_path = out / "modelo_final_pipeline.joblib"

if pipe_path.exists():
    pipe = joblib.load(pipe_path)
    pesos_vec = pipe["pesos"]
    pca = pipe["pca"]
else:
    # Ajustar el mismo espacio de transformación + PCA si aún no se generó el .joblib
    df_raw = pd.read_csv(DATA_CSV_DEFAULT, low_memory=False, encoding="utf-8-sig")
    df_enriq = enriquecer_variables_derivadas(df_raw)
    mask_valido = (df_enriq["estado_cruce_espacial"] == "ok_subcuenca") & (
        df_enriq[FEATURES_CAPA1 + ["id_subcuenca"]].notna().all(axis=1)
    )
    df_valid = df_enriq[mask_valido].copy()
    df_valid["id_subcuenca"] = df_valid["id_subcuenca"].astype("int64")
    sub = df_valid.groupby("id_subcuenca", as_index=False)[FEATURES_CAPA1].first()

    pesos_vec = calcular_pesos_vector_capa1(FEATURES_CAPA1)
    pt = PowerTransformer(method="yeo-johnson", standardize=True)
    X_sub = pt.fit_transform(sub[FEATURES_CAPA1].to_numpy(dtype=float)) * pesos_vec
    pca = PCA(n_components=VARIANZA_PCA, random_state=SEED)
    pca.fit(X_sub)

# 1. Peso teórico por variable (reparto equitativo dentro de su bloque)
peso_teorico = {}
bloque_de_var = {}
for bloque, cols in BLOQUES_CAPA1.items():
    idxs = [FEATURES_CAPA1.index(c) for c in cols if c in FEATURES_CAPA1]
    p_bloque = float(np.sum(pesos_vec[idxs] ** 2))
    for c in cols:
        peso_teorico[c] = p_bloque / len(cols)
        bloque_de_var[c] = bloque

# 2. Importancia empírica en el espacio PCA
var_exp = pca.explained_variance_ratio_
loadings_sq = pca.components_ ** 2
imp_pca_raw = var_exp @ loadings_sq
imp_pca_pct = (imp_pca_raw / imp_pca_raw.sum()) * 100.0

df_imp = pd.DataFrame(
    {
        "variable": FEATURES_CAPA1,
        "etiqueta": [META_VARIABLES[v][0] for v in FEATURES_CAPA1],
        "bloque": [bloque_de_var[v] for v in FEATURES_CAPA1],
        "peso_teorico_pct": [peso_teorico[v] * 100.0 for v in FEATURES_CAPA1],
        "aporte_pca_pct": imp_pca_pct,
    }
).sort_values("peso_teorico_pct", ascending=True)

# 3. Gráfico comparativo
fig, ax = plt.subplots(figsize=(10, 6))
y = np.arange(len(df_imp))
h = 0.38

ax.barh(y + h / 2, df_imp["peso_teorico_pct"], height=h, label="Peso teórico en modelo (%)", color="#1d4ed8")
ax.barh(y - h / 2, df_imp["aporte_pca_pct"], height=h, label="Aporte en espacio PCA (%)", color="#0d9488")

ax.set_yticks(y)
ax.set_yticklabels(df_imp["etiqueta"])
ax.set_xlabel("Participación (%)")
ax.set_title("Importancia de las 13 variables del modelo de clústeres (Capa 1)")
ax.grid(axis="x", linestyle="--", alpha=0.4)
ax.legend()
plt.tight_layout()

ruta_fig = out / "08_importancia_variables_modelo.png"
plt.savefig(ruta_fig, dpi=150)
plt.close()

print(df_imp.sort_values("aporte_pca_pct", ascending=False).to_string(index=False))
print(f"\nGráfico guardado en: {ruta_fig}")