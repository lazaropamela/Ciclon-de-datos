# Atribuciones, licencias y trazabilidad de AmbientIA

**Proyecto:** AmbientIA · Comunidades en Diálogo (**Reto 05 · CoAfina 2026**)  
**Repositorio:** `lazaropamela/Ciclon-de-datos`  
**Alcance de este documento:** Licencias y atribuciones del código, el explorador, Molinerito, las ilustraciones, los informes y los datos de AmbientIA. El registro de GeoNames y BasinATLAS v1.0 detalla también las columnas utilizadas, sus transformaciones y las obligaciones de CC BY 4.0 y ODbL 1.0.

---

## 1. Principio rector: separación estricta entre código y datos

En este repositorio **no se aplica una licencia única a todos los archivos**:

| Componente | Licencia aplicable | Alcance exacto | Respaldo en el repositorio |
|---|---|---|---|
| **Código propio del equipo** | **MIT** | Código del modelo, el explorador, el mapa, Molinerito, las Pages Functions y los generadores. Los titulares figuran en el aviso del repositorio. | [`LICENSE`](LICENSE) |
| **Ilustraciones de AmbientIA** | **CC0 1.0 Universal** | Siete ilustraciones de fichas y aportes, el paisaje `hero.png` y las dos imágenes de Molinerito. La dedicación cubre los derechos que tenga el equipo sobre esos diez archivos. | [Lista de imágenes](interfaz%20y%20dashbord%20mas%20bot/LICENCIAS.md#ilustraciones-de-ambientia) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es) |
| **Google Gemma 4 26B A4B IT** | **Apache 2.0 para los pesos del modelo** | Workers AI ejecuta el modelo que interpreta preguntas y genera respuestas generales en Molinerito. | [Licencia de Gemma](https://gemma.ai/resources/apache-2/) · [Modelo en Workers AI](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) |
| **Cloudflare Pages y Workers AI** | **Condiciones del servicio** | Alojamiento del explorador y ejecución remota de Gemma. | [Condiciones de Cloudflare](https://www.cloudflare.com/terms/) |
| **OpenAI Codex** | **Términos de OpenAI** para el servicio y **Apache 2.0** para Codex CLI | Asistencia al desarrollo de AmbientIA. | [Términos del servicio](https://openai.com/policies/terms-of-use/) · [Licencia de Codex CLI](https://github.com/openai/codex/blob/main/LICENSE) |
| **Informes del Banco Mundial y la FAO** | **Según el informe** | Las fichas enlazan a sus fuentes. El inventario registra CC BY 3.0 IGO, CC BY 4.0 y CC BY-NC-SA 3.0 IGO según corresponda, además de los avisos que restringen el uso comercial. | [Inventario por informe](interfaz%20y%20dashbord%20mas%20bot/LICENCIAS.md#informes-citados-en-las-fichas-de-soluciones) · [Atribuciones de los casos](noticia_final/LICENCIAS_Y_ATRIBUCIONES.md) |
| **Natural Earth** | **Dominio público** | Fronteras y relieve sombreado del explorador. También es la fuente del mapa base de `web/`. | [Condiciones de uso](https://www.naturalearthdata.com/about/terms-of-use/) |
| **GeoNames (`cities500` + registro `3832594`)** | **CC BY 4.0** | Nombres, códigos ISO-2, coordenadas WGS84, población referencial y zona horaria de localidades de LAC. | [`data/licencias/GeoNames_README.txt`](data/licencias/GeoNames_README.txt) · [`data/licencias/CC_BY_4.0_REFERENCIA.txt`](data/licencias/CC_BY_4.0_REFERENCIA.txt) |
| **BasinATLAS v1.0 (`17` cols base + `271` cols ambientales)** | **CC BY 4.0** | Atributos hidrológicos, fisiográficos, climáticos, de cobertura/uso de suelo, agua en suelo, litología, karst, erosión y presiones antrópicas (excepto `A05`). | [`data/licencias/HydroATLAS_metadata.json`](data/licencias/HydroATLAS_metadata.json) · [`data/basinatlas/glosario_basinatlas_v10.csv`](data/basinatlas/glosario_basinatlas_v10.csv) |
| **Subcapas ODbL dentro de BasinATLAS v1.0 (`10` columnas: SoilGrids1km `S01–S04` y GRIP v4 `A05`)** | **ODbL 1.0** | Textura y carbono orgánico del suelo (`8` cols) y densidad vial (`2` cols), distribuidas originalmente dentro del `.gdb` oficial de BasinATLAS v1.0. | [`data/licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt`](data/licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt) |
| **Bases de datos derivadas publicadas con columnas ODbL 1.0** | **ODbL 1.0** *(conservando atribuciones CC BY 4.0)* | [`data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip`](data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip), resultados tabulares de Capa 1 ([`model/resultados/resumen_perfiles_clusters.csv`](model/resultados/resumen_perfiles_clusters.csv), [`model/resultados/resultado_final_variables_modelo.csv`](model/resultados/resultado_final_variables_modelo.csv) y [`model/resultados/resultado_final_variables_completo.csv`](model/resultados/resultado_final_variables_completo.csv)) y los JSON del explorador ([catálogo](interfaz%20y%20dashbord%20mas%20bot/data/catalogo-ciclon.json) y [método](interfaz%20y%20dashbord%20mas%20bot/data/metodo-ciclon.json)). | [`data/licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt`](data/licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt) |

> **Aclaración clave sobre ODbL 1.0 y el código:** El uso de variables bajo **ODbL 1.0** en bases derivadas **no obliga** a licenciar el código fuente bajo ODbL. El código permanece bajo **MIT License** y las bases derivadas que contienen o derivan de columnas ODbL 1.0 se publican abiertamente bajo **ODbL 1.0**.

---

## 2. Fuentes activas del núcleo y citas obligatorias

### 2.1 GeoNames Geographical Database (`CC BY 4.0`)
- **Conjunto usado:** `cities500.zip` recortado a 50 países y territorios de América Latina y el Caribe (`32,871` localidades del kit oficial, fecha de corte `2026-11-22`) + incorporación trazada de la comunidad ancla **Villa Yacanto de Calamuchita, Argentina** (`geonameid = 3832594`, población < 500 hab. en `cities500`), totalizando **`32,872` registros**.
- **Acceso oficial:** `https://download.geonames.org/export/dump/cities500.zip` · `https://www.geonames.org/export/`
- **Licencia:** Creative Commons Attribution 4.0 International (`https://creativecommons.org/licenses/by/4.0/`).
- **Respaldo local:** [`data/licencias/GeoNames_README.txt`](data/licencias/GeoNames_README.txt).
- **Cita:** *GeoNames Geographical Database* (`https://www.geonames.org/`), bajo licencia CC BY 4.0.

### 2.2 BasinATLAS v1.0 — HydroATLAS (`CC BY 4.0` en compendio y `288` columnas; `ODbL 1.0` en `10` columnas)
- **Relación HydroATLAS ↔ BasinATLAS:** **BasinATLAS v1.0** no se publica como depósito independiente; forma parte del paquete oficial **HydroATLAS v1.0** en Figshare (junto con RiverATLAS v1.0). Por ello, su respaldo oficial de licencia y metadatos es [`data/licencias/HydroATLAS_metadata.json`](data/licencias/HydroATLAS_metadata.json), donde figuran `BasinATLAS_Data_v10.gdb.zip`, `BasinATLAS_Data_v10_shp.zip` y `BasinATLAS_Catalog_v10.pdf` bajo `CC BY 4.0`.
- **Conjunto usado:** `BasinATLAS_v10.gdb`, capa **`BasinATLAS_v10_lev12`** (subcuencas nivel 12 de máxima granularidad en `EPSG:4326`) y diccionario de códigos [`data/basinatlas/leyendas/HydroATLAS_v10_Legends.xlsx`](data/basinatlas/leyendas/HydroATLAS_v10_Legends.xlsx).
- **Versión y fechas:** versión `1.0` (publicada en Figshare el `2019-12-07`; metadatos actualizados el `2023-05-30`). Las variables poseen épocas primarias heterogéneas (`1950–2000` clima, `1971–2000` hidrología, `2000` bosque/cultivos, `1993` y `2009` huella humana, `2010/2015` población y urbanización, `2014` compilación SoilGrids1km, `1997–2018` GRIP v4).
- **Acceso oficial:** `https://doi.org/10.6084/m9.figshare.9890531.v1` · `https://www.hydrosheds.org/hydroatlas`
- **Respaldo local:** [`data/licencias/HydroATLAS_metadata.json`](data/licencias/HydroATLAS_metadata.json).
- **Citas obligatorias del compendio:**
  - Lehner, B., Linke, S., & Thieme, M. (2019). *HydroATLAS version 1.0*. figshare. Dataset. `https://doi.org/10.6084/m9.figshare.9890531.v1`
  - Linke, S., Lehner, B., Ouellet Dallaire, C., Ariwi, J., Grill, G., Anand, M., Beames, P., Burchard-Levine, V., Maxwell, S., Moidu, H., Tan, F., & Thieme, M. (2019). *Global hydro-environmental sub-basin and river reach characteristics at high spatial resolution*. Scientific Data, 6, 283. `https://doi.org/10.1038/s41597-019-0300-6`

---

## 3. Cumplimiento explícito de `ODbL 1.0` (SoilGrids1km y GRIP v4)

Separar columnas o citar las fuentes **no reemplaza** las obligaciones de **ODbL 1.0** cuando se publica una base de datos derivada que incluye o depende de datos bajo esa licencia. Por ello, este repositorio identifica con exactitud las **10 columnas ODbL 1.0** provenientes de `BasinATLAS_v10.gdb` (confirmadas en `BasinATLAS_Catalog_v10.pdf`, hojas `ID-S01` a `ID-S04` e `ID-A05`) y cumple las tres obligaciones centrales de ODbL 1.0 (**Atribución**, **Compartir Igual / Share-Alike** y **Acceso Abierto / Keep Open**).

### 3.1 Inventario completo de las 10 columnas `ODbL 1.0`

| # | Columna en CSV maestro (ES) | Columna `.gdb` | ID | Fuente primaria | Período / Resolución | Uso en `model/` y `web/` |
|---:|---|---|---|---|---|---|
| 1 | `suelo_arcilla_subcuenca_pct` | `cly_pc_sav` | `S01` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | **Usada en Capa 1** (`01_tipologia_subcuencas.py`, bloque `suelo_cobertura`), `resumen_perfiles_clusters.csv`, `resultado_final_variables_modelo.csv` y `resultado_final_variables_completo.csv` |
| 2 | `suelo_arena_subcuenca_pct` | `snd_pc_sav` | `S03` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | **Usada en Capa 1** (`01_tipologia_subcuencas.py`, bloque `suelo_cobertura`), `resumen_perfiles_clusters.csv`, `resultado_final_variables_modelo.csv` y `resultado_final_variables_completo.csv` |
| 3 | `carbono_organico_suelo_subcuenca_t_ha` | `soc_th_sav` | `S04` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | **Usada en Capa 1** (`01_tipologia_subcuencas.py`, bloque `suelo_cobertura`), `resumen_perfiles_clusters.csv`, `resultado_final_variables_modelo.csv` y `resultado_final_variables_completo.csv` |
| 4 | `suelo_arcilla_aguas_arriba_pct` | `cly_pc_uav` | `S01` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | Presente en el `.zip` maestro y en `resultado_final_variables_completo.csv` (no usada en entrenamiento ni en `web/`) |
| 5 | `suelo_limo_subcuenca_pct` | `slt_pc_sav` | `S02` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | Presente en el `.zip` maestro y en `resultado_final_variables_completo.csv` (no usada en entrenamiento ni en `web/`) |
| 6 | `suelo_limo_aguas_arriba_pct` | `slt_pc_uav` | `S02` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | Presente en el `.zip` maestro y en `resultado_final_variables_completo.csv` (no usada en entrenamiento ni en `web/`) |
| 7 | `suelo_arena_aguas_arriba_pct` | `snd_pc_uav` | `S03` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | Presente en el `.zip` maestro y en `resultado_final_variables_completo.csv` (no usada en entrenamiento ni en `web/`) |
| 8 | `carbono_organico_suelo_aguas_arriba_t_ha` | `soc_th_uav` | `S04` | **SoilGrids1km** (0–5 cm) | 2014 · 30 arc-seg (~1 km) | Presente en el `.zip` maestro y en `resultado_final_variables_completo.csv` (no usada en entrenamiento ni en `web/`) |
| 9 | `densidad_vial_subcuenca_m_km2` | `rdd_mk_sav` | `A05` | **GRIP v4** (todas las vías) | 1997–2018 · 5 arc-min (~10 km) | Presente en el `.zip` maestro y en `resultado_final_variables_completo.csv` (no usada en entrenamiento ni en `web/`) |
| 10 | `densidad_vial_aguas_arriba_m_km2` | `rdd_mk_uav` | `A05` | **GRIP v4** (todas las vías) | 1997–2018 · 5 arc-min (~10 km) | Presente en el `.zip` maestro y en `resultado_final_variables_completo.csv` (no usada en entrenamiento ni en `web/`) |

**Citas obligatorias de estas dos fuentes `ODbL 1.0`:**
- **SoilGrids1km (`S01–S04`):** Hengl, T., de Jesus, J.M., MacMillan, R.A., Batjes, N.H., Heuvelink, G.B., Ribeiro, E., Samuel-Rosa, A., Kempen, B., Leenaars, J., Walsh, M., & Gonzalez, M.R. (2014). *SoilGrids1km — Global Soil Information Based on Automated Mapping*. PLoS ONE, 9(8), e105992. `https://doi.org/10.1371/journal.pone.0105992` · Sitio oficial: `http://isric.org/explore/soilgrids` · Licencia: **ODbL v1.0** (`https://opendatacommons.org/licenses/odbl/1-0/`).
- **GRIP v4 (`A05`):** Meijer, J.R., Huijbregts, M.A.J., Schotten, K.C.G.J., & Schipper, A.M. (2018). *Global patterns of current and future road infrastructure*. Environmental Research Letters, 13, 064006. `https://doi.org/10.1088/1748-9326/aabd42` · Sitio oficial: `https://www.globio.info/download-grip-dataset` · Licencia: **ODbL v1.0** (`https://opendatacommons.org/licenses/odbl/1-0/`).

### 3.2 Condiciones de distribución de cada base derivada publicada

1. **Dataset maestro [`data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip`](data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip)** (`32,872 × 315`, contiene las 10 columnas ODbL 1.0):
   - **Licencia de distribución de la base derivada:** **ODbL 1.0** (`https://opendatacommons.org/licenses/odbl/1-0/`), conservando las atribuciones **CC BY 4.0** de GeoNames y de las 288 columnas CC BY 4.0 de BasinATLAS v1.0.
   - **Acceso abierto garantizado:** disponible para descarga directa, gratuita y sin restricciones técnicas (DRM) en este repositorio público en formato CSV estándar comprimido en ZIP, junto con su glosario 1:1 ([`data/basinatlas/glosario_basinatlas_v10.csv`](data/basinatlas/glosario_basinatlas_v10.csv)).
2. **Resultados tabulares de Capa 1 publicados en `model/resultados/`:**
   - [`model/resultados/resumen_perfiles_clusters.csv`](model/resultados/resumen_perfiles_clusters.csv) *(estadísticos mediana, IQR y P25–P75 por clúster, incluyendo las 3 columnas SoilGrids1km)*.
   - [`model/resultados/resultado_final_variables_modelo.csv`](model/resultados/resultado_final_variables_modelo.csv) *(`32,854 × 26`, generado con [`model/generar_tabla.py`](model/generar_tabla.py): identificadores, las 13 variables de Capa 1 —incluyendo las 3 de SoilGrids1km— y asignación de clúster/margen)*.
   - [`model/resultados/resultado_final_variables_completo.csv`](model/resultados/resultado_final_variables_completo.csv) *(`32,872 × 326`, generado con [`model/generar_tabla.py`](model/generar_tabla.py): todas las 315 columnas del dataset maestro —incluyendo las 10 columnas ODbL 1.0 de SoilGrids1km y GRIP v4—, las 5 variables derivadas y las 6 columnas de clúster)*.
   - *(Y las tablas intermedias regenerables `comunidades_tipologia_v2.csv` y `subcuencas_tipologia_v2.csv` vía `python model/01_tipologia_subcuencas.py --k-final 5`.)*
   - **Licencia de distribución:** **ODbL 1.0** (`https://opendatacommons.org/licenses/odbl/1-0/`), con descarga directa y abierta en este repositorio, conservando atribución íntegra a SoilGrids1km (`Hengl et al., 2014`), GRIP v4 (`Meijer et al., 2018`, en la tabla completa), BasinATLAS v1.0 (`Linke et al., 2019`, `CC BY 4.0`) y GeoNames (`CC BY 4.0`).
3. **Motor de similitud Capa 2 y JSON web ([`web/data/ambientia-v2.json`](web/data/ambientia-v2.json), `model/resultados/gemelas_casos_referencia.csv`, `model/resultados/gemelas_mejor_por_pais.csv`):**
   - Los **5 lentes de similitud de Gower** (`balanceado`, `climatico`, `hidrologico`, `presion_humana`, `costero_manglar`) y los **21 indicadores** mostrados en pantalla (`indicators_raw` y `climate_monthly`) utilizan **0 columnas ODbL 1.0** (100 % `CC BY 4.0`).
   - Como cada registro incluye además la etiqueta de tipología de subcuenca (`typology_v2`, originada en Capa 1), estos derivados se publican igualmente en abierto en este repositorio conservando atribución explícita a BasinATLAS v1.0 (`CC BY 4.0`), SoilGrids1km (`ODbL 1.0`) y GeoNames (`CC BY 4.0`).

---

## 4. Registro auditable de columnas usadas en `model/` y transformaciones aplicadas

### 4.1 Transformaciones globales de extracción (`GeoNames` + `BasinATLAS v1.0` → CSV maestro)

Todas las transformaciones de limpieza y estandarización ya fueron aplicadas al generar `data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip` (no se repiten en `model/`):

1. **Selección de universo GeoNames:** filtrado a 50 países/territorios de América Latina y el Caribe (`32,871` localidades) sin alterar las coordenadas originales WGS84 (`EPSG:4326`), más la fila ancla **Villa Yacanto (`geonameid = 3832594`)** identificada explícitamente en `fuente_localidad = 'geonames_3832594_ancla_reto'`.
2. **Cruce espacial punto-en-polígono:** `geopandas.sjoin(..., predicate="intersects")` contra `BasinATLAS_v10_lev12` recortado dinámicamente a LAC (`167,176` polígonos). En bordes compartidos se desempata por menor `SUB_AREA`. Los `16` puntos costeros/insulares fuera de la máscara de HydroSHEDS quedan marcados como `estado_cruce_espacial = 'sin_poligono_costa_o_isla'` con atributos en `NaN`.
3. **Tratamiento de valores faltantes (sin imputar ceros):** todos los centinelas `-9999` (global) y `-999` (`tmp_dc_*`) fueron convertidos a `NaN`.
4. **Aplicación de los 10 factores oficiales de escala (`BasinATLAS_Catalog_v10.pdf`):** `÷10` en `lka_pc_*`, `dor_pc_pva`, `slp_dg_*`, `tmp_dc_*` y `hft_ix_*`; `÷100` en `ari_ix_*`, `cmi_ix_*` y `nli_ix_*`; `÷1000` en `hdi_ix_sav`; `×1000` en `pop_ct_*`.
5. **Tipado y renombrado 1:1:** identificadores enteros conservados como `Int64` nullable (sin sufijo `.0`), 50 códigos de país traducidos a español y 298 columnas mapeadas 1:1 en [`data/basinatlas/glosario_basinatlas_v10.csv`](data/basinatlas/glosario_basinatlas_v10.csv) con decodificación de etiquetas desde [`data/basinatlas/leyendas/HydroATLAS_v10_Legends.xlsx`](data/basinatlas/leyendas/HydroATLAS_v10_Legends.xlsx).

### 4.2 Transformaciones estadísticas del modelo (`model/config_variables.py`, `01_tipologia_subcuencas.py`, `02_motor_gemelas_gower.py`)

- **Depuración de registros válidos:** de `32,872` filas se excluyen `16` sin polígono y `2` con nulos en variables de suelo en Capa 1 → **`32,854` comunidades válidas (`99.95 %`)** en **`16,904` subcuencas únicas** (`48` países/territorios). Nunca se imputan ceros sobre `NaN`.
- **Cinco variables derivadas auditables (`enriquecer_variables_derivadas`):**
  1. `amplitud_termica_anual_c = temp_max_mensual_subcuenca_c - temp_min_mensual_subcuenca_c`
  2. `estacionalidad_lluvia_cv = std(lluvia_enero..diciembre) / (mean(lluvia_enero..diciembre) + 1.0)`
  3. `meses_deficit_hidrico = conteo de meses (1..12) donde lluvia_mes < evapot_potencial_mes` (si falta algún mes → `NaN`)
  4. `cambio_huella_humana_93_09 = huella_humana_2009_subcuenca - huella_humana_1993_subcuenca`
  5. `manglar_subcuenca_pct = max(cob_08_bosque_inundable_salino_manglar_subcuenca_pct, humedal_06_humedal_costero_manglar_subcuenca_pct)` (si ambas son `NaN` → `NaN`)
- **Preprocesamiento Capa 1 (`01_tipologia_subcuencas.py`):** `PowerTransformer(method="yeo-johnson", standardize=True)` → ponderación proporcional de bloques (`regimen_termico 25 %`, `balance_hidrico 30 %`, `relieve 20 %`, `suelo_cobertura 25 %`) → `PCA` (90 % varianza → 7 componentes, 91.2 %) → `KMeans(k=5, random_state=42)`, ajustado solo en `train` en cada partición espacial `5° × 5°`.
- **Preprocesamiento Capa 2 (`02_motor_gemelas_gower.py`):** `log1p(max(x + shift, 0))` en variables asimétricas (`LOG1P_VARS`) → escalado robusto `[0, 1]` con percentiles `P1–P99` calculados sobre las `16,904` subcuencas únicas → similitud de **Gower ponderada** par-a-par con exclusión de `NaN` y re-ponderación explícita (cobertura mínima `≥ 70 %` del peso), excluyendo mismo país y misma subcuenca.

### 4.3 Tabla completa de columnas leídas por `model/` y `web/`

| Columna en CSV (ES) | Columna `.gdb` / Origen | ID | Fuente primaria y período | Licencia | Uso exacto | Transformaciones (extracción + modelado) |
|---|---|---|---|---|---|---|
| `id_localidad`, `comunidad`, `pais`, `codigo_pais`, `latitud`, `longitud`, `poblacion_geonames` | GeoNames `cities500` + `3832594` | `GEO` | GeoNames (corte 2026) | **CC BY 4.0** | Identificación, regla `pais_A ≠ pais_B`, desempate por población y mapa web | Coordenadas intactas (`EPSG:4326`); país ISO-2 traducido a español |
| `id_subcuenca` | `HYBAS_ID` | `BASE` | HydroBASINS v1.0 (2013) | **CC BY 4.0** | Llave de subcuenca única (`16,904`) y exclusión de misma subcuenca | `Int64` nullable (sin `.0`) |
| `es_subcuenca_costera` | `COAST` | `BASE` | HydroBASINS v1.0 (2013) | **CC BY 4.0** | Lente `costero_manglar` (`25 %`) y perfil web | Binaria `0/1` sin reescalado |
| `zona_climatica` / `bioma_terrestre` | `clz_cl_smj` / `tbi_cl_smj` | `C01` / `L14` | GEnS (`1950–2000`, Metzger et al., 2013) / TEOW (`2017`, Dinerstein et al., 2017) | **CC BY 4.0** | Validación externa NMI de Capa 1 y ficha web (no entrenan) | Decodificación de leyendas oficiales a texto en español |
| `caudal_natural_anual_m3s` | `dis_m3_pyr` | `H01` | WaterGAP v2.2 (`1971–2000`, Döll et al., 2003) | **CC BY 4.0** | Lentes `balanceado` (`6 %`), `hidrologico` (`18 %`) y perfilado | `log1p` + `P1–P99` en Capa 2 |
| `escorrentia_superficial_anual_mm` | `run_mm_syr` | `H02` | WaterGAP v2.2 (`1971–2000`, Döll et al., 2003) | **CC BY 4.0** | Capa 1 (`balance_hidrico`); lentes `balanceado` (`6 %`), `hidrologico` (`18 %`) | Yeo-Johnson/PCA (C1); `log1p` + `P1–P99` (C2) |
| `elevacion_media_subcuenca_m` | `ele_mt_sav` | `P01` | EarthEnv-DEM90 (`2000–2010`, Robinson et al., 2014) | **CC BY 4.0** | Capa 1 (`relieve`); lentes `balanceado` (`10 %`), `hidrologico` (`12 %`), `costero_manglar` (`13 %`) | Yeo-Johnson/PCA (C1); `log1p` + `P1–P99` (C2) |
| `pendiente_media_subcuenca_grados` | `slp_dg_sav` | `P02` | EarthEnv-DEM90 (`2000–2010`, Robinson et al., 2014) | **CC BY 4.0** | Capa 1 (`relieve`); lentes `balanceado` (`6 %`), `hidrologico` (`10 %`) | Extracción `÷10`, `-9999→NaN`; Yeo-Johnson/PCA (C1); `log1p` + `P1–P99` (C2) |
| `temp_media_anual_subcuenca_c` | `tmp_dc_syr` | `C03` | WorldClim v1.4 (`1950–2000`, Hijmans et al., 2005) | **CC BY 4.0** | Capa 1 (`regimen_termico`); lentes `balanceado` (`12 %`), `climatico` (`24 %`), `costero_manglar` (`12 %`) | Extracción `÷10`, `-999→NaN`; Yeo-Johnson/PCA (C1); `P1–P99` (C2) |
| `temp_min_mensual_subcuenca_c`, `temp_max_mensual_subcuenca_c` | `tmp_dc_smn`, `tmp_dc_smx` | `C03` | WorldClim v1.4 (`1950–2000`, Hijmans et al., 2005) | **CC BY 4.0** | Derivan `amplitud_termica_anual_c` (usada en C1 y lentes `balanceado`/`climatico`) | Extracción `÷10`, `-999→NaN`; resta `T_max − T_min` |
| `temp_enero_c`..`temp_diciembre_c` (`12` cols) | `tmp_dc_s01`..`s12` | `C03` | WorldClim v1.4 (`1950–2000`, Hijmans et al., 2005) | **CC BY 4.0** | Serie mensual `climate_monthly.tmp_c` en `web/data/ambientia-v2.json` | Extracción `÷10`, `-999→NaN`; redondeo 1 decimal |
| `lluvia_anual_subcuenca_mm` | `pre_mm_syr` | `C04` | WorldClim v1.4 (`1950–2000`, Hijmans et al., 2005) | **CC BY 4.0** | Capa 1 (`balance_hidrico`); lentes `balanceado` (`12 %`), `climatico` (`22 %`), `hidrologico` (`14 %`), `costero_manglar` (`10 %`) | Yeo-Johnson/PCA (C1); `log1p` + `P1–P99` (C2) |
| `lluvia_enero_mm`..`lluvia_diciembre_mm` (`12` cols) | `pre_mm_s01`..`s12` | `C04` | WorldClim v1.4 (`1950–2000`, Hijmans et al., 2005) | **CC BY 4.0** | Derivan `estacionalidad_lluvia_cv` (C1 y 3 lentes), `meses_deficit_hidrico` y serie web `pre_mm` | `CV = std / (mean + 1.0)`; comparación mensual `P < PET` |
| `evapot_potencial_anual_subcuenca_mm` + `12` mensuales | `pet_mm_syr`, `pet_mm_s01`..`s12` | `C05` | Global-PET (`1950–2000`, Zomer et al., 2008) | **CC BY 4.0** | Capa 1 (`balance_hidrico`), lente `climatico` (`10 %`), `meses_deficit_hidrico` y serie web `pet_mm` | Yeo-Johnson/PCA (C1); `P1–P99` (C2) |
| `evapot_real_anual_subcuenca_mm` | `aet_mm_syr` | `C06` | Global Soil-Water Balance (`1950–2000`, Trabucco & Zomer, 2010) | **CC BY 4.0** | Perfilado de contexto (`VARS_CONTEXTO_ADICIONAL`) | Sin transformación adicional |
| `indice_aridez_subcuenca` | `ari_ix_sav` | `C07` | Global Aridity Index (`1950–2000`, Zomer et al., 2008) | **CC BY 4.0** | Lentes `balanceado` (`8 %`), `climatico` (`12 %`) y perfilado | Extracción `÷100`; `P1–P99` (C2) |
| `cob_08_bosque_inundable_salino_manglar_subcuenca_pct` | `glc_pc_s08` | `L02` | GLC2000 (`2000`, Bartholomé & Belward, 2005) | **CC BY 4.0** | Deriva `manglar_subcuenca_pct` (lente `costero_manglar`, `22 %`) | `max(glc_pc_s08, wet_pc_s06)` + `log1p` + `P1–P99` (C2) |
| `humedal_06_humedal_costero_manglar_subcuenca_pct` | `wet_pc_s06` | `L06` | GLWD (hasta `2004`, Lehner & Döll, 2004) | **CC BY 4.0** | Deriva `manglar_subcuenca_pct` (lente `costero_manglar`, `22 %`) | `max(glc_pc_s08, wet_pc_s06)` + `log1p` + `P1–P99` (C2) |
| `bosque_2000_subcuenca_pct` | `for_pc_sse` | `L07` | GLC2000 (`2000`, Bartholomé & Belward, 2005) | **CC BY 4.0** | Capa 1 (`suelo_cobertura`); lentes `balanceado` (`8 %`), `hidrologico` (`8 %`), `presion_humana` (`10 %`) | Yeo-Johnson/PCA (C1); `P1–P99` (C2) |
| `cultivos_subcuenca_pct` | `crp_pc_sse` | `L08` | EarthStat (circa `2000`, Ramankutty et al., 2008) | **CC BY 4.0** | Lente `presion_humana` (`10 %`) y perfilado | `P1–P99` (C2) |
| `pasturas_subcuenca_pct` | `pst_pc_sse` | `L09` | EarthStat (circa `2000`, Ramankutty et al., 2008) | **CC BY 4.0** | Lente `presion_humana` (`8 %`) y perfilado | `P1–P99` (C2) |
| **`suelo_arcilla_subcuenca_pct`** | **`cly_pc_sav`** | **`S01`** | **SoilGrids1km (`2014`, Hengl et al., 2014)** | **`ODbL 1.0`** | **Capa 1 (`suelo_cobertura`) y `resumen_perfiles_clusters.csv`** *(0 % en Capa 2)* | `-9999→NaN`; Yeo-Johnson/PCA (C1) |
| **`suelo_arena_subcuenca_pct`** | **`snd_pc_sav`** | **`S03`** | **SoilGrids1km (`2014`, Hengl et al., 2014)** | **`ODbL 1.0`** | **Capa 1 (`suelo_cobertura`) y `resumen_perfiles_clusters.csv`** *(0 % en Capa 2)* | `-9999→NaN`; Yeo-Johnson/PCA (C1) |
| **`carbono_organico_suelo_subcuenca_t_ha`** | **`soc_th_sav`** | **`S04`** | **SoilGrids1km (`2014`, Hengl et al., 2014)** | **`ODbL 1.0`** | **Capa 1 (`suelo_cobertura`) y `resumen_perfiles_clusters.csv`** *(0 % en Capa 2)* | `-9999→NaN`; Yeo-Johnson/PCA (C1) |
| `agua_en_suelo_anual_subcuenca_pct` | `swc_pc_syr` | `S05` | Global Soil-Water Balance (`1950–2000`, Trabucco & Zomer, 2010) | **CC BY 4.0** | Lente `hidrologico` (`12 %`) y perfilado | `P1–P99` (C2) |
| `erosion_suelo_subcuenca_kg_ha_anio` | `ero_kh_sav` | `S08` | GloSEM v1.2 (`2012`, Borrelli et al., 2017) | **CC BY 4.0** | Capa 1 (`suelo_cobertura`); lente `hidrologico` (`8 %`) | Yeo-Johnson/PCA (C1); `log1p` + `P1–P99` (C2) |
| `poblacion_subcuenca_hab` | `pop_ct_ssu` | `A01` | GPW v4 (`2010/2015`, CIESIN, 2016) | **CC BY 4.0** | Contexto en `02_motor_gemelas_gower.py` | Extracción `×1000` (de miles a hab.); `Int64` |
| `densidad_poblacional_subcuenca_hab_km2` | `ppd_pk_sav` | `A02` | GPW v4 (`2010/2015`, CIESIN, 2016) | **CC BY 4.0** | Lentes `balanceado` (`5 %`), `presion_humana` (`18 %`) y perfilado | `log1p` + `P1–P99` (C2) |
| `extension_urbana_subcuenca_pct` | `urb_pc_sse` | `A03` | GHS S-MOD v1.0 (`2015`, Pesaresi & Freire, 2016) | **CC BY 4.0** | Lentes `balanceado` (`6 %`), `presion_humana` (`22 %`), `costero_manglar` (`6 %`) | `log1p` + `P1–P99` (C2) |
| `huella_humana_1993_subcuenca`, `huella_humana_2009_subcuenca` | `hft_ix_s93`, `hft_ix_s09` | `A06` | Human Footprint v2 (`1993` y `2009`, Venter et al., 2016) | **CC BY 4.0** | Lentes `balanceado` (`5 %`), `presion_humana` (`20 %` + `12 %` cambio), `costero_manglar` (`6 %`) | Extracción `÷10`; derivada `hft_2009 − hft_1993`; `P1–P99` (C2) |

*(Para consultar las 298 columnas completas de BasinATLAS v1.0 con sus citas primarias individuales, consultar [`data/basinatlas/glosario_basinatlas_v10.csv`](data/basinatlas/glosario_basinatlas_v10.csv).)*

---

## 5. Huellas de integridad verificadas (`SHA-256`)

| Archivo | Tamaño (bytes) | SHA-256 |
|---|---:|---|
| [`data/licencias/GeoNames_README.txt`](data/licencias/GeoNames_README.txt) | `8,843` | `b1957379b6c1242c700c98ac9a8aa0a09f56c3c0a50ee72175527005f48ef2c5` |
| [`data/licencias/HydroATLAS_metadata.json`](data/licencias/HydroATLAS_metadata.json) | `7,212` | `87ed43e0dd02e6fba1228566878b17e1ad35d9a903f1ef4d26eb9dc2a9a45e38` |
| [`data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip`](data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip) | `13,027,663` | `19c34cdc8fa4c67f4ac220fd7e2dec49d96f8f99776701a4d49b1759bda3ad0d` |
| `ambientia_lac_comunidades_basinatlas_v10.csv` *(interno del `.zip`)* | `60,352,502` | `1aa1a0023eae69879539233686abae81a831a11decc63508e038d7ea33d2e7d7` |
| [`data/basinatlas/glosario_basinatlas_v10.csv`](data/basinatlas/glosario_basinatlas_v10.csv) | `168,104` | `cc9b4bf670ce51b043bf579c5a557311f6132fcb598d285d8766a0a7373d2846` |
| [`data/basinatlas/leyendas/HydroATLAS_v10_Legends.xlsx`](data/basinatlas/leyendas/HydroATLAS_v10_Legends.xlsx) | `83,700` | `314bcb7c1dcee3b55aaf3c843839cc9b39ebd37000753930c4610476009b848b` |
| [`model/resultados/resumen_perfiles_clusters.csv`](model/resultados/resumen_perfiles_clusters.csv) | `5,280` | `afc958ec65dade88c2c453bf29b90be95559b62e093d268d7ab27e0f7a2f5b67` |
| [`model/resultados/resultado_final_variables_modelo.csv`](model/resultados/resultado_final_variables_modelo.csv) | `8,519,572` | `7d47c39bdffea42e7d06e67b7dec532a4e865442fb53c1a2c5d4694635558294` |
| [`model/resultados/resultado_final_variables_completo.csv`](model/resultados/resultado_final_variables_completo.csv) | `67,002,826` | `a7ef832667eec531fc6b4f96e30a12c69fcc0021effa263e0311ec911dc4459a` |
| [`web/data/ambientia-v2.json`](web/data/ambientia-v2.json) | `2,952,925` | `e095c52b35bd634bcb4e87246b6f9d8f90df42492d8d22369d85a389ded0a67c` |

---

## 6. Nota sobre otros módulos y recursos del repositorio

- **Kit oficial de la retadora (`data/kit_ambientia/`):** conservado íntegro sin modificaciones; sus términos y verificación criptográfica residen en [`data/kit_ambientia/CONDICIONES_DEL_KIT.txt`](data/kit_ambientia/CONDICIONES_DEL_KIT.txt), [`data/kit_ambientia/ATRIBUCIONES_DE_LAS_COPIAS.md`](data/kit_ambientia/ATRIBUCIONES_DE_LAS_COPIAS.md) y `python data/kit_ambientia/verificar_copias.py`.
- **Módulo histórico de problemas y soluciones abiertas:** reunió 58 registros verificados a partir de APIs abiertas: **IFRC GO** (Federación Internacional de la Cruz Roja, **CC BY 4.0**), **ReliefWeb API** (OCHA/ONU, acceso abierto humanitario) y portales estatales de datos abiertos (CKAN AR/EC/DO y Socrata CO, **CC BY 4.0**), cruzados por `geonameid` (**GeoNames**, `CC BY 4.0`). [Carpeta en el historial](https://github.com/lazaropamela/Ciclon-de-datos/tree/6090f917ed69bb0ac1f04adbd9e6c2d64766290f/Noticias).
- **Evidencia ambiental (`piloto_web_scraping/`):** conserva su propia auditoría de fuentes y licencias abiertas (`CC BY 2.5 AR`, `CC BY 4.0`, `CC BY 3.0 IGO`) en [`piloto_web_scraping/README.md`](piloto_web_scraping/README.md). *Nota de transparencia:* el archivo auxiliar [`piloto_web_scraping/scraping/noticias_ambientales_coafina.json`](piloto_web_scraping/scraping/noticias_ambientales_coafina.json) funciona únicamente como índice exploratorio de titulares y enlaces RSS (Google News) para localizar referencias de prensa; no reproduce artículos completos ni forma parte del núcleo de datos abiertos auditados (`piloto_web_scraping/datos/evidencia_abierta.json` y `Noticias/`).
- **Insumos complementarios en `data/externos/`** *(no leídos por `model/` ni por `web/`)*:
  - [`data/externos/AmbientIA_CHELSA_Estacional.csv`](data/externos/AmbientIA_CHELSA_Estacional.csv) (`874,786` bytes, SHA-256 `27e08514ad80c0d80aba5fa69195b50193076989608f38110aca1637515d2dde`): derivado climático de **CHELSA v2.1** (Karger, D.N., Conrad, O., Böhner, J., Kawohl, T., Kreft, H., Soria-Auza, R.W., Zimmermann, N.E., Linder, H.P., & Kessler, M., 2017/2021; `https://chelsa-climate.org/`, **CC BY 4.0**) cruzado con **GeoNames** (`CC BY 4.0`), empleado únicamente como capa auxiliar en `piloto_web_scraping/scraping/` y `Noticias/`.
  - [`data/externos/ghsl_latam_caribe.csv`](data/externos/ghsl_latam_caribe.csv) (`2,608` bytes, SHA-256 `39a92ac1efa4ac044b1b6f9308f9abb0891f7a2c39cedf1f25c0bbc164efcc68`): derivado demográfico/urbano de **GHSL R2023A** (`GHS-POP` y `GHS-BUILT-S`, Comisión Europea JRC, **CC BY 4.0**; avisos de copyright locales en [`data/kit_ambientia/licencias/GHS_POP_copyright.txt`](data/kit_ambientia/licencias/GHS_POP_copyright.txt) y [`data/kit_ambientia/licencias/GHS_BUILT_S_copyright.txt`](data/kit_ambientia/licencias/GHS_BUILT_S_copyright.txt)).

---

## 7. Licencias de la interfaz web y de Molinerito

| Recurso | Licencia o condiciones | Alcance |
| --- | --- | --- |
| **Código de la web y de Molinerito** | **MIT** | Código propio del equipo para la interfaz, el mapa, el servidor local y la función de Cloudflare. |
| **Modelo Gemma 4** | **Apache 2.0** | Pesos del modelo que Molinerito usa para responder preguntas generales en línea. |
| **Cloudflare Pages y Workers AI** | **Condiciones de Cloudflare** | Alojamiento de la página y ejecución del modelo en línea. |
| **Mapa de Natural Earth** | **Dominio público** | Fronteras y relieve sombreado del explorador. |
| **Catálogo ambiental y diccionario de indicadores** | **ODbL 1.0** | Datos derivados que usa la web, con sus atribuciones. |
| **Ilustraciones de AmbientIA** | **CC0 1.0 Universal** | Incluye las siete ilustraciones de fichas y aportes, el paisaje `hero.png` y las dos imágenes de Molinerito, `molinerito.png` y `molinerito-reposo.png`. |
| **Informes de soluciones ambientales** | **Según cada fuente** | Cada ficha enlaza al informe original. El inventario detalla las licencias y las restricciones de uso comercial que correspondan. |

**Reutilización de las imágenes.** El equipo dedica bajo CC0 los derechos que tenga sobre esas diez imágenes. Se pueden copiar, adaptar y redistribuir, incluso con fines comerciales, en el alcance de esa dedicación. [Creative Commons CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es)

OpenAI Codex se usó como asistencia durante el desarrollo. El servicio se rige por los términos de OpenAI y el cliente Codex CLI se distribuye bajo Apache 2.0.

El aviso MIT identifica a los titulares del código del equipo. El inventario de la interfaz detalla los archivos, las fuentes y las condiciones de cada recurso. [Aviso MIT](LICENSE) · [Inventario de la interfaz](interfaz%20y%20dashbord%20mas%20bot/LICENCIAS.md)
