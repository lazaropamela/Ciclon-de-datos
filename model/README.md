# AmbientIA — Modelo Estadístico de Similitud Ambiental (Reto 05 · CoAfina 2026)

Modelo reproducible en Python para identificar **comunidades ambientalmente gemelas entre distintos países** de América Latina y el Caribe (LAC), explicar qué variables sostienen cada coincidencia y ofrecer un contexto macroambiental por subcuencas.

---

## 1. Datos libres, cobertura y licencias

Tanto el código de este repositorio como el **100% de los datos empleados** son de acceso abierto y uso libre:

| Recurso / Fuente | Qué aporta | Periodo / Época | Licencia | Atribución y Enlace Oficial |
|---|---|---|---|---|
| **BasinATLAS v1.0 (HydroATLAS)** | Variables climáticas, hidrológicas, de relieve y cobertura por subcuenca (`nivel 12`, `HYBAS_ID`). | Compilación 2019 (clima 1950–2000; hidrología 1971–2000; bosque año 2000; huella humana 1993–2009). | **CC BY 4.0** | Lehner, B., Linke, S., & Thieme, M. (2019). *HydroATLAS version 1.0*. figshare. https://doi.org/10.6084/m9.figshare.9890531.v1 (Linke et al., 2019, *Scientific Data* 6: 283, https://doi.org/10.1038/s41597-019-0300-6) |
| **SoilGrids1km** *(integrado en BasinATLAS: `S01, S03, S04`)* | Variables edáficas usadas en Capa 1 (`suelo_arcilla_subcuenca_pct`, `suelo_arena_subcuenca_pct`, `carbono_organico_suelo_subcuenca_t_ha`). | Compilación 2014 (0–5 cm). | **ODbL 1.0** | Hengl, T., et al. (2014). *SoilGrids1km — Global Soil Information Based on Automated Mapping*. PLoS ONE 9(8): e105992. https://doi.org/10.1371/journal.pone.0105992 · [Respaldo ODbL 1.0](../licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt) |
| **GeoNames (`cities500`)** | Ubicación, país, población y nombres de localidades de LAC + ancla Villa Yacanto (`3832594`). | Corte 2026. | **CC BY 4.0** | GeoNames Geographical Database. Disponible en: https://www.geonames.org/ · [Respaldo](../licencias/GeoNames_README.txt) |
| **Código fuente (`model/`)** | Scripts de modelado (`01_tipologia_subcuencas.py`, `02_motor_gemelas_gower.py`, `config_variables.py`). | 2026. | **MIT License** | Equipo AmbientIA (CoAfina 2026). Basado en librerías open source (`numpy`, `pandas`, `scipy`, `scikit-learn`, `matplotlib`, `seaborn`, `joblib`). |

* **Indicación de cambios y cumplimiento ODbL 1.0 / CC BY 4.0:** Sobre los datos originales se aplicó recorte espacial a América Latina y el Caribe, unión punto-en-polígono en nivel 12, conversión de valores centinela (`-9999`, `-999`) a `NaN`, reescalado a unidades físicas reales, derivación de 5 indicadores auditables (`amplitud_termica_anual_c`, `estacionalidad_lluvia_cv`, `meses_deficit_hidrico`, `cambio_huella_humana_93_09`, `manglar_subcuenca_pct`) y estandarización robusta para modelado no supervisado. Los resultados tabulares derivados de Capa 1 que incorporan o derivan de las 3 columnas de SoilGrids1km (p. ej. `resultados/resumen_perfiles_clusters.csv`) se comparten públicamente bajo **ODbL 1.0**, manteniendo el código fuente bajo **MIT License**. Los 5 lentes de similitud de Gower (Capa 2) usan exclusivamente columnas **CC BY 4.0**. Ver trazabilidad completa columna por columna en [`../ATRIBUCIONES_Y_LICENCIAS.md`](../ATRIBUCIONES_Y_LICENCIAS.md).
* **Universo procesado:** `32,854` comunidades válidas (`99.95%` de las `32,872` originales) agrupadas en **`16,904` subcuencas únicas** de `50` países y territorios (`51` subcuencas transfronterizas).
* **Política de nulos:** nunca se imputan ceros sobre datos faltantes.

---

## 2. Arquitectura del modelo (dos capas)

El sistema se divide en dos capas complementarias:

### Capa 1 · Tipología operativa de subcuencas (`01_tipologia_subcuencas.py`)
Agrupa las `16,904` subcuencas en **5 macro-perfiles ambientales** para dar contexto regional, reconociendo que el ambiente forma gradientes continuos y no fronteras rígidas.

* **Pipeline:** `PowerTransformer (Yeo-Johnson)` $\rightarrow$ Ponderación por bloques temáticos $\rightarrow$ `PCA` (90% de varianza) $\rightarrow$ `K-Means`.
* **Variables de entrenamiento (13 biofísicas, `max |ρ Spearman| = 0.809`):**
  * **Régimen térmico (`25%`):** temperatura media anual y amplitud térmica anual ($T_{\max} - T_{\min}$).
  * **Balance hídrico (`30%`):** precipitación anual, evapotranspiración potencial (PET), escorrentía superficial y estacionalidad de lluvia (CV mensual).
  * **Relieve (`20%`):** elevación media y pendiente media.
  * **Suelo y cobertura (`25%`):** arcilla, arena, carbono orgánico, erosión del suelo y cobertura boscosa 2000 (`5%` efectivo).
  * *Excluidas del entrenamiento:* variables de presión humana (cultivos, pasturas, huella urbana) y etiquetas externas (`bioma_terrestre`, `zona_climatica`), usadas solo para perfilar y validar.
* **Hiperparámetros principales:**
  * `SEED = 42` | `k = 5` (evaluado frente a `k = 3, 4, 5`) | `n_init = 25`.
  * `PCA`: retiene **7 componentes** (`91.2%` de varianza acumulada).
  * **Validación espacial:** `10` particiones con bloques geográficos de `5° × 5°` (`GroupShuffleSplit`, `20%` test), ajustando transformaciones y PCA solo en `train`.
  * **Calibración de confianza:** umbrales empíricos sobre el margen geométrico (`frontera ≤ 0.193`, `intermedia` entre `0.193` y `0.485`, `típica > 0.485`), garantizando `0` márgenes negativos.

#### Perfiles obtenidos (`k = 5`)
| Clúster | Tipología operativa | Subcuencas | Comunidades | Estabilidad espacial | Rasgos medianos |
|---:|---|---:|---:|---:|---|
| **0** | Llanuras tropicales cálidas húmedas | 4,525 (`26.8%`) | 7,529 | `92.7%` | `26.0 °C`, `101 m`, `1,543 mm`, pend. `1.7°` |
| **1** | Subtropical / templado húmedo (lluvia uniforme) | 2,281 (`13.5%`) | 3,136 | `81.1%` | `19.2 °C`, `ΔT 9.1 °C`, `1,407 mm` (`CV 0.25`), `247 m` |
| **2** | Árido / semiárido estacional | 3,096 (`18.3%`) | 5,562 | `83.0%` | `19.1 °C`, `ΔT 10.4 °C`, `509 mm`, aridez `0.31` |
| **3** | Sierras y laderas cálido-templadas subhúmedas | 4,617 (`27.3%`) | 10,907 | `82.1%` | `22.1 °C`, `811 m`, pend. `9.1°`, `1,270 mm` |
| **4** | Alta montaña fría | 2,385 (`14.1%`) | 5,720 | `89.4%` | `13.0 °C`, `2,664 m`, pend. `15.8°`, `903 mm` |

---

### Capa 2 · Motor de comunidades gemelas (`02_motor_gemelas_gower.py`)
Encuentra las comunidades más parecidas en **otros países** con desglose explicable variable por variable.

* **Método:** distancia de **Gower robusta ponderada** ($S \in [0, 100]$).
  1. Aplica `log1p` a variables fuertemente asimétricas (lluvia, caudal, erosión, elevación, densidad poblacional, entre otras).
  2. Escala cada variable a $[0, 1]$ mediante percentiles **`P1–P99`** calculados sobre las `16,904` subcuencas únicas.
  3. Filtra estrictamente candidatas de **otro país** y **otra subcuenca** (tomando 1 localidad representativa por subcuenca).
  4. Ante nulos, excluye la variable del par y re-pondera las restantes (exigiendo cobertura mínima $\ge 70\%$ del peso).
* **5 lentes temáticos configurables:**
  * `balanceado` (13 vars): clima, relieve, hidrología, bosque y presión humana.
  * `climatico` (6 vars): temperatura, amplitud térmica, lluvia, estacionalidad, aridez y PET.
  * `hidrologico` (8 vars): caudal, escorrentía, lluvia, agua en suelo, relieve, erosión y bosque.
  * `presion_humana` (7 vars): extensión urbana, huella humana 2009, cambio de huella 93–09, densidad, cultivos, pasturas y bosque.
  * `costero_manglar` (8 vars): condición costera, manglar, elevación, clima y presión urbana.
* **Incertidumbre y referencia:**
  * **Percentil internacional:** posición del match frente a `50,000` pares aleatorios de distintos países de LAC.
  * **Estabilidad Dirichlet:** `500` simulaciones (`conc = 15.0`, semilla `202605`) perturbando los pesos para reportar la desviación estándar (`SD`) del puntaje y la estabilidad en el ranking.

---

## 3. Qué comunidades se parecen entre sí (resultados verificados)

### Ancla principal: Villa Yacanto de Calamuchita (Argentina)
Vista de **mejor comunidad gemela por país distinto** en el lente `balanceado` (evita que países con más registros en GeoNames oculten pares relevantes en otros países):

| # | País | Comunidad gemela | Similitud Gower (± SD) | Percentil LAC | Estabilidad Top-5 países |
|---:|---|---|---:|---:|---:|
| 1 | México | **La Ascención** | `92.0% ± 2.7%` | `99.8%` | `99.8%` |
| 2 | Bolivia | **Azurduy** | `90.5% ± 2.5%` | `99.3%` | `99.6%` |
| 3 | Perú | **Catán** | `88.6% ± 4.2%` | `98.2%` | `94.8%` |
| 4 | Chile | **Coya** | `88.1% ± 3.3%` | `97.7%` | `68.8%` |
| 5 | Brasil | **Monte Formoso** | `86.5% ± 4.0%` | `95.5%` | `68.4%` |

*En el lente `climatico`, las coincidencias más cercanas a Villa Yacanto son **Creel** y **Madera** en México (`94.6–94.9%`), y **Requínoa** y **Machalí** en Chile (`94.4–94.5%`).*

### Caso costero de control: Bocas del Toro (Panamá)
El modelo distingue correctamente una localidad costera con manglar frente a una localidad interior a latitud similar:
* **Tamandaré (Brasil, costera con manglar):** `80.2%` (lente balanceado) y **`85.3%`** (lente costero-manglar).
* **Bonito (Brasil, interior a 490 m):** `68.0%` (lente balanceado) y **`48.6%`** (lente costero-manglar).

### Validación frente a una línea base sencilla
En una evaluación sobre `200` localidades aleatorias de LAC, el motor Gower reduce el error físico mediano del Top-5 internacional frente a emparejar solo por latitud (`|lat_A| - |lat_B|`) en **`-75%` en temperatura**, **`-81%` en precipitación** y **`-80%` en elevación**.

---

## 4. Estructura y ejecución

```text
model/
├── config_variables.py          # Variables, bloques, pesos, transformaciones y lentes
├── 01_tipologia_subcuencas.py   # Capa 1: Validación espacial, K-Means, calibración y mapas
├── 02_motor_gemelas_gower.py    # Capa 2: Motor Gower, Dirichlet, baseline y JSON frontend
├── requirements.txt             # Dependencias de Python
├── FICHA_METODOLOGICA.md        # Ficha técnica completa y auditoría de colinealidad
└── resultados/                  # Gráficos PNG y tablas resumen (CSVs pesados y .joblib en .gitignore)
```

*(La licencia MIT del código fuente se encuentra en [`../LICENSE`](../LICENSE).)*

### Reproducir el modelo paso a paso

La reproducción empieza con el [ZIP de BasinATLAS incluido en el repositorio](../data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip). El ZIP contiene la tabla de localidades y subcuencas con las variables ya preparadas para el modelo.

Desde la raíz del repositorio, ejecuta estos comandos con Python instalado.

```sh
cd model
python -m pip install -r requirements.txt
python 01_tipologia_subcuencas.py --k-final 5
python 02_motor_gemelas_gower.py
```

Los resultados se guardan en `model/resultados/`. El archivo `ambientia_v2_frontend.json` alimenta el explorador anterior, disponible en `web/`.

### Regenerar y abrir la aplicación final

Después de ejecutar el modelo, continúa desde `model/`. El primer comando exporta el CSV que utilizan los generadores de la aplicación final.

```sh
python generar_tabla.py --k-final 5
cd ../ambientia-app-web-chatbot
python generar-datos.py ../model/resultados/resultado_final_variables_modelo.csv
python generar-soluciones.py ../noticia_final
node server.js
```

Abre la dirección que indique la terminal. Por defecto es `http://127.0.0.1:4183/`.

En la prueba, estos pasos regeneraron el catálogo de **32.854 localidades**, los indicadores de **16.904 subcuencas** y las **21 fichas de soluciones**. El catálogo web abarca **50 países y territorios**. El conjunto de candidatos de la Capa 2 abarca **48**, al seleccionar una localidad representativa por subcuenca.
