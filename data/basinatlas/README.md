# AmbientIA · Extracción y Estandarización de Datos Hidroambientales (BasinATLAS v1.0 · LAC)

[![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Data License: CC BY 4.0](https://img.shields.io/badge/Datos%20(271%20cols)-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)
[![Data License: ODbL 1.0](https://img.shields.io/badge/Suelos%20y%20V%C3%ADas%20(10%20cols)-ODbL%201.0-blue.svg)](https://opendatacommons.org/licenses/odbl/1-0/)
[![Cobertura](https://img.shields.io/badge/Cobertura-LAC%20%C2%B7%2050%20pa%C3%ADses%2Fterritorios-2E8B57)](#4-justificación-de-escalabilidad-y-cobertura-futura)
[![Estado](https://img.shields.io/badge/CoAfina%202026-Reto%2005%20%C2%B7%20Listo%20para%20modelado-success)](#)

## 1. Resumen Ejecutivo

**AmbientIA** (Reto 05 · CoAfina 2026, propuesto por la Dirección de Ambiente de la Municipalidad de Villa Yacanto de Calamuchita, Córdoba, Argentina) busca identificar afinidades ambientales explicables entre comunidades de distintos países de América Latina y el Caribe (LAC).

El conjunto global **BasinATLAS v1.0** se distribuye originalmente como una File Geodatabase (`.gdb`, >2,5 GB comprimida) indexada únicamente por polígonos de subcuenca (`HYBAS_ID`), sin nombres de comunidades, con valores enteros escalados (`×10`, `×100`, `×1000`), códigos categóricos numéricos y centinelas `-9999`. Este módulo resuelve esa brecha mediante un pipeline reproducible en Python que:

1. Cruza espacialmente las **32.871 localidades** del kit oficial de GeoNames (`cities500` para LAC) más la comunidad ancla **Villa Yacanto (Argentina)** contra las subcuencas más finas de **BasinATLAS v1.0 (`nivel 12`)**.
2. Convierte todas las **56 variables hidroambientales (281 atributos)** a unidades físicas reales, transforma valores centinela a `NaN`, traduce países y etiquetas al español y renombra las columnas a formato `snake_case` compatible con Python y SQL.
3. Entrega un **único archivo tabular listo para modelado no supervisado** (`32.872 filas × 315 columnas`, `57,56 MB` en `.csv` o `12,42 MB` en `.zip`) acompañado de su diccionario 1:1 (`glosario_basinatlas_v10.csv`).

---

## 2. Arquitectura y Flujo de Extracción (Python)

### Flujo Técnico

```text
[Insumos fuente]
  ├── GeoNames cities500 LAC (32.871 pts) + Ancla Villa Yacanto (GeoNames 3832594)
  ├── BasinATLAS_v10.gdb (capa BasinATLAS_v10_lev12 · 1.034.083 polígonos globales)
  └── HydroATLAS_v10_Legends.xlsx (11 hojas de códigos categóricos)
          │
          ▼ 1. Recorte espacial (BBOX dinámico de LAC en EPSG:4326 -> 167.176 polígonos)
          ▼ 2. Cruce espacial punto-en-polígono (geopandas.sjoin, predicate="intersects")
               └─ Desempate en bordes: subcuenca de menor SUB_AREA; sin polígono -> bandera explícita
          ▼ 3. Limpieza y estandarización
               ├─ Centinelas -9999 (global) y -999 (temperatura) -> NaN (nunca 0)
               ├─ Aplicación de los 10 factores de escala oficiales (BasinATLAS_Catalog_v10.pdf)
               ├─ IDs y códigos enteros -> Int64 nullable (sin sufijo .0)
               └─ Traducción de 50 países ISO-2, 4 taxonomías y 315 encabezados a snake_case
          ▼ 4. Exportación auditable
               ├── ambientia_lac_comunidades_basinatlas_v10.csv (32.872 x 315)
               └── glosario_basinatlas_v10.csv (298 columnas mapeadas 1:1)
```

### Estructura de Carpetas Recomendada

```text
DATA/
└── basinAtlas_v10/
    ├── README.md                                       # Esta documentación
    ├── ambientia_lac_comunidades_basinatlas_v10.csv    # Dataset limpio único (57,56 MB; en Git usar .zip de 12,42 MB)
    ├── glosario_basinatlas_v10.csv                     # Diccionario maestro 1:1 (298 filas · 164,2 KB)
    ├── leyendas/
    │   └── HydroATLAS_v10_Legends.xlsx                 # Leyendas oficiales de códigos categóricos (11 hojas)
    ├── scripts/
    │   └── extraer_basinatlas_lac.py                   # [VERIFICAR: unificar construir_csv_unico_lac.py + renombrado con rutas relativas]
    └── raw/                                            # En .gitignore (no subir a GitHub)
        ├── BasinATLAS_v10.gdb/                         # Descarga Figshare (2,51 GB comprimido)
        └── BasinATLAS_Catalog_v10.pdf                  # Catálogo oficial de fichas (57,5 MB)
```

### Instalación y Uso Rápido (Quickstart)

#### Dependencias (`requirements.txt`)
```text
pandas>=2.2
numpy>=1.26
geopandas>=1.0
pyogrio>=0.10
shapely>=2.0
```

#### Instalación en entorno aislado
```bash
# Opción 1: pip estándar
python -m venv .venv
source .venv/bin/activate        # En Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Opción 2: uv (recomendado en Windows para evitar compilación de GDAL)
uv venv --python 3.12
uv pip install pandas numpy geopandas pyogrio shapely
```

#### Consumo inmediato del dataset generado (Python y SQL)
```python
import sqlite3
import pandas as pd

# 1. Cargar datos y glosario (pandas también lee directamente el .zip sin descomprimir)
df = pd.read_csv("ambientia_lac_comunidades_basinatlas_v10.csv", low_memory=False)
glos = pd.read_csv("glosario_basinatlas_v10.csv")

# 2. Filtrar comunidades con cruce espacial válido (32.856 de 32.872)
df_ok = df[df["estado_cruce_espacial"] == "ok_subcuenca"].copy()

# 3. Separar variables ambientales continuas vs. categóricas desde el glosario
cols_continuas = glos.loc[
    (glos["id_variable"] != "BASE") & (glos["rol_modelo"] == "continua"),
    "columna_legible_es",
].tolist()
cols_categoricas = glos.loc[
    (glos["id_variable"] != "BASE") & (glos["rol_modelo"] == "categorica"),
    "columna_legible_es",
].tolist()

# 4. Consulta SQL directa sobre el mismo CSV (ejemplo: candidatas fuera de Argentina)
con = sqlite3.connect(":memory:")
df_ok.to_sql("comunidades", con, index=False)
candidatas = pd.read_sql_query(
    """
    SELECT id_localidad, comunidad, pais, elevacion_media_subcuenca_m,
           temp_media_anual_subcuenca_c, lluvia_anual_subcuenca_mm, bioma_terrestre
    FROM comunidades
    WHERE codigo_pais != 'AR'
      AND temp_media_anual_subcuenca_c BETWEEN 10.0 AND 15.5
      AND lluvia_anual_subcuenca_mm BETWEEN 500 AND 850
    LIMIT 10;
    """,
    con,
)
print(candidatas)
```

#### Parametrización para re-ejecutar o escalar sin tocar la lógica central
> `[VERIFICAR: consolidar estos parámetros vía argparse/archivo YAML en scripts/extraer_basinatlas_lac.py antes de cerrar el repositorio final.]`

```python
CONFIG = {
    "BASIN_GDB": "raw/BasinATLAS_v10.gdb",
    "LAYER": "BasinATLAS_v10_lev12",          # Cambiar a lev08, lev09, lev10 o lev11 según escala deseada
    "LOCALIDADES_CSV": "raw/localidades_latam_caribe_geonames.csv",
    "PAISES_ISO2": None,                      # None = los 50 países/territorios de LAC; o lista ["AR", "PE", "MX"]
    "BBOX_MARGIN_DEG": 0.5,                   # Margen de recorte dinámico alrededor de las coordenadas
    "COMUNIDADES_ANCLA": [                    # Localidades < 500 hab. añadidas manualmente con trazabilidad
        {"geonameid": 3832594, "nombre": "Villa Yacanto", "pais_iso2": "AR", "latitud": -32.09561, "longitud": -64.75261}
    ],
}
```

---

## 3. Diccionario de Datos (Documentación de Variables)

El dataset contiene **315 columnas totales**:
- **21 columnas** de identificación, localización, auditoría de cruce y etiquetas legibles en español.
- **13 columnas** estructurales/topológicas de subcuenca (HydroBASINS).
- **281 columnas ambientales** correspondientes a las **56 variables oficiales de BasinATLAS v1.0**.

> Para consultar las **298 filas completas** (incluidos los 12 meses individuales `enero`–`diciembre` y cada una de las 22 clases `GLC2000`, 15 `PNV` y 9 `GLWD`), abrir `glosario_basinatlas_v10.csv`. Los ejemplos provienen de **Villa Yacanto (`AR`)** y **Huancayo (`PE`)** extraídos directamente del CSV.

### 3.1 Identificación, Localización, Auditoría y Topología de Subcuenca

| Variable | Tipo de Dato | Unidad / Formato | Descripción Ambiental | Ejemplo | Calidad / Notas |
|---|---|---|---|---|---|
| `id_localidad` | `int64` | ID GeoNames (`geonameid`) | Identificador único del asentamiento poblado. | `3832594` (Villa Yacanto) · `3939459` (Huancayo) | Llave primaria. Fuente: GeoNames (`CC BY 4.0`). |
| `comunidad` | `string` | Texto UTF-8 | Nombre del asentamiento o localidad. | `Villa Yacanto` · `Huancayo` | Verificar homónimos junto con `pais` y `latitud`/`longitud`. |
| `pais` / `codigo_pais` | `string` | Texto ES / `ISO 3166-1 alpha-2` | País o territorio de América Latina y el Caribe (50 valores). | `Argentina` (`AR`) · `Perú` (`PE`) | Traducido desde `pais_iso2`. Obligatorio filtrar `codigo_pais_A != codigo_pais_B`. |
| `latitud` / `longitud` | `float64` | Grados decimales (`EPSG:4326`) | Coordenada puntual del centro de localidad en WGS84. | `-32.09561, -64.75261` | Sin modificar respecto a GeoNames. Puede diferir ~0,9 km de padrones locales. |
| `poblacion_geonames` | `Int64` | Habitantes | Población de referencia registrada en GeoNames. | `456250` (Huancayo) · `NaN` (Villa Yacanto) | **No es censo de fecha uniforme**; usar solo como referencia de tamaño. |
| `zona_horaria` | `string` | Identificador IANA | Zona horaria local del asentamiento. | `America/Lima` | Útil para cruzar series horarias externas (ERA5/CHIRPS). |
| `fecha_actualizacion_geonames` | `string` | Fecha `ISO 8601` (`YYYY-MM-DD`) | Última modificación del registro en GeoNames. | `2026-06-21` | Metadato de frescura del registro de localidad. |
| `fuente_localidad` | `string` | Etiqueta controlada | Origen del punto dentro del CSV maestro. | `geonames_cities500` · `geonames_3832594_ancla_reto` | Distingue las 32.871 del kit de la comunidad ancla incorporada manualmente. |
| `nivel_subcuenca_basinatlas` | `int64` | Entero (`1–12`) | Nivel jerárquico Pfafstetter de BasinATLAS utilizado. | `12` | Fijo en `12` (máxima granularidad disponible en HydroATLAS). |
| `estado_cruce_espacial` | `string` | Etiqueta controlada | Resultado del cruce espacial punto-polígono. | `ok_subcuenca` | `32.856` válidas (`99,95 %`); `16` (`sin_poligono_costa_o_isla`) con atributos en `NaN`. |
| `comunidades_en_misma_subcuenca` | `Int64` | Conteo | Cantidad de localidades de LAC que caen dentro del mismo `id_subcuenca`. | `1` (Villa Yacanto) · `5` (Huancayo) | `21.174` localidades comparten subcuenca con ≥1 vecina (heredan mismos valores). |
| `zona_climatica`, `bioma_terrestre`, `ecorregion_terrestre`, `cobertura_suelo_dominante_2000`, `tipo_roca_litologia`, `pais_segun_cuenca` | `string` | Texto legible (ES/EN) | Etiquetas decodificadas desde `HydroATLAS_v10_Legends.xlsx` para facilitar lectura y consultas SQL. | `Frío y mésico` · `Pastizales y matorrales de montaña (páramo/puna)` | Conservan sus columnas de código numérico originales (`codigo_*`). |
| `id_subcuenca` | `Int64` | ID HydroBASINS (`HYBAS_ID`) | Identificador único del polígono de subcuenca nivel 12. | `6120876230` · `6120535580` | `16.906` subcuencas únicas cubiertas en LAC. Primer dígito: `6`=SA, `7`=NA/CA/Caribe. |
| `area_subcuenca_km2` / `area_cuenca_aguas_arriba_km2` | `float64` | `km²` (`SUB_AREA` / `UP_AREA`) | Superficie de la subcuenca local y del área drenada total aguas arriba. | `217.8` km² | Clave para controlar sesgo de escala espacial al comparar localidades. |
| `es_subcuenca_costera` / `tipo_cuenca_endorreica` | `Int64` | Binario `0/1` / Código `0,1,2` (`COAST`, `ENDO`) | Indica si la subcuenca agrupa ríos costeros menores o si posee drenaje interno (endorreico). | `0` | **Alerta:** si `es_subcuenca_costera = 1`, el caudal (`caudal_natural_*`) puede ser ambiguo. |
| `id_subcuenca_aguas_abajo`, `id_sumidero_terminal`, `id_cuenca_principal`, `distancia_al_sumidero_km`, `distancia_desembocadura_km`, `codigo_pfafstetter`, `orden_fluvial`, `orden_recorrido_cuenca` | `Int64` / `float64` | IDs / `km` / Códigos | Conectividad hidrológica y topología de red de HydroBASINS (`NEXT_DOWN`, `DIST_MAIN`, `PFAF_ID`, etc.). | `distancia_desembocadura_km` en `km` | Metadatos de red; excluir los IDs del vector de características del clustering. |

### 3.2 Las 56 Variables Hidroambientales (281 Atributos de BasinATLAS v1.0)

> **Convención de sufijos en el CSV:** `_subcuenca` = agregado dentro de la subcuenca local (`s` en HydroATLAS); `_aguas_arriba` = agregado en toda la cuenca drenante aguas arriba (`u`); `_enero`..`_diciembre` = promedios mensuales (`s01`..`s12`). **Todas las escalas oficiales ya están convertidas.**

#### A. Hidrología (`H01–H10` · 20 columnas)

| Variable | Tipo de Dato | Unidad / Formato | Descripción Ambiental | Ejemplo | Calidad / Notas |
|---|---|---|---|---|---|
| `caudal_natural_anual_m3s` *(+ `_min_mensual_`, `_max_mensual_`)* | `float64` | `m³/s` (`dis_m3_p*`) | Caudal naturalizado en el punto de salida de la subcuenca (WaterGAP v2.2). | `0.172` (VY) · `5.508` (HY) | Periodo `1971–2000`. Cola larga: aplicar `log1p` antes de clustering. `CC BY 4.0`. |
| `escorrentia_superficial_anual_mm` | `float64` | `mm/año` (`run_mm_syr`) | Lámina promedio anual de escorrentía superficial en la subcuenca. | `31.0` (VY) · `798.0` (HY) | WaterGAP v2.2 (`1971–2000`). `CC BY 4.0`. |
| `inundacion_max_subcuenca_pct` *(+ `_min_`, `_max_historico_`, `_aguas_arriba_`)* | `float64` | `%` (`inu_pc_*`, 6 cols) | Fracción de área inundable mínima, máxima estacional y máxima histórica (GIEMS-D15). | `0.0` (VY / HY) | Periodo satelital `1993–2004`. `CC BY 4.0`. |
| `superficie_lagos_subcuenca_pct` *(+ `_aguas_arriba_`)* | `float64` | `%` (`lka_pc_*`, 2 cols) | Porcentaje del área cubierta por lagos (limnicidad, HydroLAKES). | `0.0` (VY) · `0.4` (HY) | **Ya dividido ÷10** desde valor crudo (`×10`). `CC BY 4.0`. |
| `volumen_lagos_aguas_arriba_millones_m3` | `float64` | Millones de `m³` (`lkv_mc_usu`) | Volumen acumulado de lagos en la cuenca aguas arriba (HydroLAKES). | `0.0` | Compilación `2016`. `CC BY 4.0`. |
| `volumen_embalses_aguas_arriba_millones_m3` | `float64` | Millones de `m³` (`rev_mc_usu`) | Capacidad acumulada de embalses/represas aguas arriba (GRanD v1.1). | `0.0` | Hasta `2011`; excluye represas sin capacidad registrada. `CC BY 4.0`. |
| `grado_regulacion_represas_pct` | `float64` | `%` (`dor_pc_pva`) | Razón entre volumen de embalses y volumen anual de caudal en la salida. | `0.0` (VY / HY) | **Ya dividido ÷10**. Puede superar `100 %` en cuencas muy reguladas. `CC BY 4.0`. |
| `area_rios_subcuenca_ha` *(+ `_aguas_arriba_`)* | `float64` | `ha` (`ria_ha_*`, 2 cols) | Superficie estimada de espejo fluvial de cauces. | `ha` | HydroSHEDS & WaterGAP (`1971–2000`). `CC BY 4.0`. |
| `volumen_rios_subcuenca_miles_m3` *(+ `_aguas_arriba_`)* | `float64` | Miles de `m³` (`riv_tc_*`, 2 cols) | Volumen instantáneo estimado de agua en cauces fluviales. | Miles de `m³` | HydroSHEDS & WaterGAP (`1971–2000`). `CC BY 4.0`. |
| `profundidad_napa_freatica_cm` | `float64` | `cm` (`gwt_cm_sav`) | Profundidad promedio modelada del nivel freático subterráneo. | `551.0` (VY) · `603.0` (HY) | Fan et al. (`1927–2009`, equilibrio). `CC BY 4.0`. |

#### B. Fisiografía (`P01–P03` · 7 columnas)

| Variable | Tipo de Dato | Unidad / Formato | Descripción Ambiental | Ejemplo | Calidad / Notas |
|---|---|---|---|---|---|
| `elevacion_media_subcuenca_m` *(+ `_aguas_arriba_`, `_min_`, `_max_`)* | `float64` | `m s. n. m.` (`ele_mt_*`, 4 cols) | Altitud media, mínima y máxima del relieve de la subcuenca (EarthEnv-DEM90). | `1513.0` (VY) · `4261.0` (HY) | `2000–2010` (~90 m). Refleja toda la subcuenca (en Huancayo incluye altas cumbres). `CC BY 4.0`. |
| `pendiente_media_subcuenca_grados` *(+ `_aguas_arriba_`)* | `float64` | Grados `°` (`slp_dg_*`, 2 cols) | Pendiente promedio del terreno en la subcuenca y aguas arriba. | `9.5` (VY) · `15.3` (HY) | **Ya dividido ÷10**. Centinela `-9999` → `NaN`. `CC BY 4.0`. |
| `gradiente_cauce_dm_km` | `float64` | `dm/km` (`sgr_dk_sav`) | Pendiente longitudinal promedio de los cauces fluviales. | `409.0` (VY) · `605.0` (HY) | Centinela `-9999` → `NaN`. EarthEnv-DEM90. `CC BY 4.0`. |

#### C. Clima (`C01–C09` · 91 columnas)

| Variable | Tipo de Dato | Unidad / Formato | Descripción Ambiental | Ejemplo | Calidad / Notas |
|---|---|---|---|---|---|
| `codigo_zona_climatica` / `codigo_estrato_climatico` | `Int64` | Código nominal (`1–18` / `1–125`) (`clz_cl_smj`, `cls_cl_smj`) | Zona y estrato bioclimático dominante (GEnS). | `11` (VY) · `7` (HY) | **Categórica** (no usar como continua). Leyendas: `clz_cl`, `cls_cl`. `CC BY 4.0`. |
| `temp_media_anual_subcuenca_c` *(+ `_aguas_arriba_`, `_min_mensual_`, `_max_mensual_`, `temp_enero_c`..`temp_diciembre_c`)* | `float64` | `°C` (`tmp_dc_*`, 16 cols) | Temperatura media del aire anual, extrema y ciclo mensual de 12 meses (WorldClim v1.4). | `12.7` (VY) · `5.7` (HY) | **Ya dividido ÷10**. Climatología histórica `1950–2000` (no serie actual). `CC BY 4.0`. |
| `lluvia_anual_subcuenca_mm` *(+ `_aguas_arriba_`, `lluvia_enero_mm`..`lluvia_diciembre_mm`)* | `float64` | `mm` (`pre_mm_*`, 14 cols) | Precipitación acumulada anual y mensual promedio (WorldClim v1.4). | `661.0` (VY) · `880.0` (HY) | Climatología histórica `1950–2000`. Permite calcular estacionalidad (PCI). `CC BY 4.0`. |
| `evapot_potencial_anual_subcuenca_mm` *(+ `_aguas_arriba_`, 12 mensuales)* | `float64` | `mm` (`pet_mm_*`, 14 cols) | Demanda atmosférica potencial de evaporación y transpiración (Global-PET). | `1287.0` (VY) · `1076.0` (HY) | Periodo `1950–2000`. Alta colinealidad con aridez/humedad. `CC BY 4.0`. |
| `evapot_real_anual_subcuenca_mm` *(+ `_aguas_arriba_`, 12 mensuales)* | `float64` | `mm` (`aet_mm_*`, 14 cols) | Evapotranspiración real efectiva limitada por agua disponible. | `561.0` (VY) · `717.0` (HY) | Global Soil-Water Balance (`1950–2000`). `CC BY 4.0`. |
| `indice_aridez_subcuenca` *(+ `_aguas_arriba_`)* | `float64` | Adimensional (`ari_ix_*`, 2 cols) | Relación precipitación / evapotranspiración potencial (valores menores = más árido). | `0.52` (VY) · `0.84` (HY) | **Ya dividido ÷100**. `1950–2000`. `CC BY 4.0`. |
| `indice_humedad_anual_subcuenca` *(+ `_aguas_arriba_`, 12 mensuales)* | `float64` | Adimensional `-1` a `+1` (`cmi_ix_*`, 14 cols) | Balance climático humedad-sequedad anual y mensual. | `-0.48` (VY) · `-0.16` (HY) | **Ya dividido ÷100**. `-1.0` es valor físico válido (hiperárido), no nulo. `CC BY 4.0`. |
| `nieve_anual_subcuenca_pct` *(+ `_aguas_arriba_`, `_max_mensual_`, 12 mensuales)* | `float64` | `%` (`snw_pc_*`, 15 cols) | Porcentaje de cobertura nival anual y mensual (MODIS/Aqua). | `0.0` (VY) · `1.0` (HY) | Periodo `2002-07` a `2015-04`. Relevante en Andes altos y Patagonia. `CC BY 4.0`. |

#### D. Cobertura y Uso del Suelo (`L01–L17` · 117 columnas)

| Variable | Tipo de Dato | Unidad / Formato | Descripción Ambiental | Ejemplo | Calidad / Notas |
|---|---|---|---|---|---|
| `codigo_cobertura_suelo_2000` (`L01`) y `cob_01_...`..`cob_22_...` (`L02`) | `Int64` / `float64` | Código `1–23` / `%` (`glc_cl_smj`, 44 cols `glc_pc_*`) | Clase dominante y porcentaje de cada una de las 22 coberturas de GLC2000 (subcuenca y aguas arriba). | `14` (VY) · `13` (HY) | **Histórico año `2000`**; no usar como cobertura actual. Leyenda: `glc_cl`. `CC BY 4.0`. |
| `codigo_vegetacion_potencial` (`L03`) y `vegpot_01_...`..`vegpot_15_...` (`L04`) | `Int64` / `float64` | Código `1–15, 99` / `%` (`pnv_cl_smj`, 30 cols `pnv_pc_*`) | Vegetación natural potencial sin intervención humana (EarthStat). | `%` por clase | Referencia teórica potencial (`1992/1999`). Leyenda: `pnv_cl`. `CC BY 4.0`. |
| `codigo_clase_humedal` (`L05`), `humedales_total_incl_lagos_*`, `humedales_sin_lagos_rios_*`, `humedal_01_...`..`humedal_09_...` (`L06`) | `Int64` / `float64` | Código `1–12` / `%` (`wet_cl_smj`, 22 cols `wet_pc_*`) | Humedales GLWD: clase dominante, agrupaciones `g1` (incl. lagos/ríos) y `g2` (solo humedales), y 9 clases específicas. | `0.0` (VY / HY) | Compilación hasta `2004`. Leyenda: `wet_cl`. `CC BY 4.0`. |
| `bosque_2000_subcuenca_pct` *(+ `_aguas_arriba_`)* (`L07`) | `float64` | `%` (`for_pc_*`, 2 cols) | Cobertura forestal total (clases 1–8 de GLC2000). | `14.0` (VY) · `13.0` (HY) | **Referencia año `2000`**. Complementar con WorldCover 2021 / GFC para estado actual. `CC BY 4.0`. |
| `cultivos_subcuenca_pct` *(+ `_aguas_arriba_`)* (`L08`) | `float64` | `%` (`crp_pc_*`, 2 cols) | Fracción agrícola cultivada (EarthStat). | `10.0` (VY) · `5.0` (HY) | Referencia circa `2000` (~10 km). `CC BY 4.0`. |
| `pasturas_subcuenca_pct` *(+ `_aguas_arriba_`)* (`L09`) | `float64` | `%` (`pst_pc_*`, 2 cols) | Fracción destinada a pasturas/ganadería (EarthStat). | `33.0` (VY) · `46.0` (HY) | Referencia circa `2000` (~10 km). `CC BY 4.0`. |
| `area_con_riego_subcuenca_pct` *(+ `_aguas_arriba_`)* (`L10`) | `float64` | `%` (`ire_pc_*`, 2 cols) | Superficie equipada para irrigación (HID v1.0). | `0.0` (VY) · `1.0` (HY) | Referencia `2005` (~10 km). `CC BY 4.0`. |
| `glaciares_subcuenca_pct` (`L11`) / `permafrost_subcuenca_pct` (`L12`) *(+ `_aguas_arriba_`)* | `float64` | `%` (`gla_pc_*`, `prm_pc_*`, 4 cols) | Presencia de glaciares (GLIMS) y permafrost (PZI). | `0.0` | `gla` `1950–2015`; `prm` `1961–1990`. Concentrados en alta cordillera. `CC BY 4.0`. |
| `areas_protegidas_subcuenca_pct` *(+ `_aguas_arriba_`)* (`L13`) | `float64` | `%` (`pac_pc_*`, 2 cols) | Cobertura de áreas naturales protegidas designadas (WDPA). | `0.0` (VY) · `14.0` (HY) | Corte `2014-10`. Categorías IUCN I–VI y designaciones nacionales. `CC BY 4.0`. |
| `codigo_bioma_terrestre` (`L14`), `codigo_ecorregion_terrestre` (`L15`), `codigo_habitat_agua_dulce` (`L16`), `codigo_ecorregion_agua_dulce` (`L17`) | `Int64` | Códigos nominales (`tbi_cl`, `tec_cl`, `fmh_cl`, `fec_cl`) | Regionalización ecológica terrestre (TEOW) y dulceacuícola (FEOW). | `10` (Páramo/Puna en HY) | **Categóricas**. Leyendas en `HydroATLAS_v10_Legends.xlsx`. `CC BY 4.0`. |

#### E. Suelos y Geología (`S01–S08` · 27 columnas)

| Variable | Tipo de Dato | Unidad / Formato | Descripción Ambiental | Ejemplo | Calidad / Notas |
|---|---|---|---|---|---|
| `suelo_arcilla_subcuenca_pct` (`S01`), `suelo_limo_subcuenca_pct` (`S02`), `suelo_arena_subcuenca_pct` (`S03`) *(+ `_aguas_arriba_`)* | `float64` | `%` (`cly_pc_*`, `slt_pc_*`, `snd_pc_*`, 6 cols) | Textura edáfica promedio en fracción de arcilla, limo y arena (SoilGrids1km). | VY: `25 / 23 / 52 %` · HY: `17 / 24 / 59 %` | **Licencia `ODbL 1.0`**. `-9999` → `NaN` (`18` nulos en LAC). Suma ≈ `100 %` (colinealidad composicional). |
| `carbono_organico_suelo_subcuenca_t_ha` *(+ `_aguas_arriba_`)* (`S04`) | `float64` | `t/ha` (`soc_th_*`, 2 cols) | Contenido de carbono orgánico almacenado en el suelo (SoilGrids1km). | `31.0` (VY) · `37.0` (HY) | **Licencia `ODbL 1.0`**. `-9999` → `NaN`. Compilación `2014`. |
| `agua_en_suelo_anual_subcuenca_pct` *(+ `_aguas_arriba_`, 12 mensuales)* (`S05`) | `float64` | `%` (`swc_pc_*`, 14 cols) | Humedad relativa media del suelo anual y mensual (Global Soil-Water Balance). | `44.0` (VY) · `69.0` (HY) | Periodo `1950–2000`. `CC BY 4.0`. |
| `codigo_litologia` (`S06`) | `Int64` | Código `1–16` (`lit_cl_smj`) | Tipo litológico dominante del sustrato geológico (GLiM). | `8` (Metamórficas en VY) | **Categórica** (`15 = Sin dato`). Leyenda: `lit_cl`. `CC BY 4.0`. |
| `area_karstica_subcuenca_pct` *(+ `_aguas_arriba_`)* (`S07`) | `float64` | `%` (`kar_pc_*`, 2 cols) | Afloramiento de rocas carbonatadas/kársticas (acuíferos vulnerables). | `0.0` | Rock Outcrops v3.0 (`2006`). `CC BY 4.0`. |
| `erosion_suelo_subcuenca_kg_ha_anio` *(+ `_aguas_arriba_`)* (`S08`) | `float64` | `kg/(ha·año)` (`ero_kh_*`, 2 cols) | Tasa estimada de erosión hídrica del suelo (GloSEM v1.2). | `4857.0` (VY) · `9503.0` (HY) | Referencia `2012` (250 m). En HydroATLAS, NoData en desiertos/lagos se fijó en 0. `CC BY 4.0`. |

#### F. Influencias Antrópicas (`A01–A09` · 19 columnas)

| Variable | Tipo de Dato | Unidad / Formato | Descripción Ambiental | Ejemplo | Calidad / Notas |
|---|---|---|---|---|---|
| `poblacion_subcuenca_hab` *(+ `_aguas_arriba_`)* (`A01`) | `Int64` | Habitantes (`pop_ct_*`, 2 cols) | Población total estimada dentro de la subcuenca (GPW v4). | `2621` (VY) · `144879` (HY) | **Ya multiplicado ×1000** (el original venía en miles). Ref. `2010/2015`. `CC BY 4.0`. |
| `densidad_poblacional_subcuenca_hab_km2` *(+ `_aguas_arriba_`)* (`A02`) | `float64` | `hab./km²` (`ppd_pk_*`, 2 cols) | Densidad demográfica media de la subcuenca (GPW v4). | `12.01` (VY) · `665.70` (HY) | Ref. `2010/2015`. Asimetría alta: considerar `log1p`. `CC BY 4.0`. |
| `extension_urbana_subcuenca_pct` *(+ `_aguas_arriba_`)* (`A03`) | `float64` | `%` (`urb_pc_*`, 2 cols) | Fracción de área clasificada como urbana (GHS-SMOD v1.0). | `0.0` (VY) · `9.0` (HY) | Referencia `2015` (1 km). Puede subestimar pueblos muy pequeños dispersos. `CC BY 4.0`. |
| `luces_nocturnas_subcuenca` *(+ `_aguas_arriba_`)* (`A04`) | `float64` | Índice `0–63` (`nli_ix_*`, 2 cols) | Intensidad media de luminosidad nocturna satelital (proxy de actividad humana). | `0.41` (VY) · `9.91` (HY) | **Ya dividido ÷100**. Referencia `2008`. `CC BY 4.0`. |
| `densidad_vial_subcuenca_m_km2` *(+ `_aguas_arriba_`)* (`A05`) | `float64` | `m/km²` (`rdd_mk_*`, 2 cols) | Longitud de red vial por kilómetro cuadrado (GRIP v4). | `188.0` (VY) · `460.0` (HY) | **Licencia `ODbL 1.0`**. Compilación `1997–2018` (~10 km). |
| `huella_humana_1993_subcuenca`, `huella_humana_2009_subcuenca` *(+ `_aguas_arriba_`)* (`A06`) | `float64` | Índice `0–50` (`hft_ix_*`, 4 cols) | Índice compuesto de presión humana acumulada en `1993` y `2009` (8 presiones). | `4.6` (VY) · `13.6` (HY) en 2009 | **Ya dividido ÷10**. Permite medir cambio de presión antrópica `1993→2009`. `CC BY 4.0`. |
| `codigo_pais_gadm` (`A07`) | `Int64` | Código `1–253` (`gad_id_smj`) | País administrativo dominante de la subcuenca (GADM v2.0). | `11` (Argentina) | **Categórica**; puede diferir de `codigo_pais` en cuencas fronterizas. `CC BY 4.0`. |
| `pib_per_capita_usd`, `pib_total_subcuenca_usd`, `pib_total_aguas_arriba_usd` (`A08`) | `float64` | `USD PPP (2011)` (`gdp_ud_*`, 3 cols) | Producto Interno Bruto per cápita y total en paridad de poder adquisitivo. | `21576` (VY) · `8229` (HY) per cáp. | Referencia `2015` (resolución gruesa ~10 km). `CC BY 4.0`. |
| `indice_desarrollo_humano` (`A09`) | `float64` | Índice `0–1` (`hdi_ix_sav`) | Índice de Desarrollo Humano subnacional/nacional interpolado. | `0.845` (VY) · `0.740` (HY) | **Ya dividido ÷1000**. Referencia `2015`. No mide vulnerabilidad barrial local. `CC BY 4.0`. |

---

### 3.3 Metadatos Espaciales, Temporales y Control de Calidad

| Parámetro | Especificación Verificada |
|---|---|
| **Sistema de Coordenadas (CRS)** | `EPSG:4326` (`GCS_WGS_1984`, latitud/longitud en grados decimales). |
| **Unidad espacial de análisis** | Polígonos de subcuenca `BasinATLAS_v10_lev12` (red base HydroSHEDS a 15 arc-seg ≈ 500 m en el ecuador). **No equivale al límite municipal.** |
| **Resoluciones nativas de insumos** | Heterogéneas entre `3 arc-seg` (~90 m, EarthEnv-DEM90), `250 m` (GloSEM), `15 arc-seg` (~500 m), `30 arc-seg` (~1 km, WorldClim/SoilGrids/GPW) y `5 arc-min` (~10 km, EarthStat/GRIP/GDP/HDI). |
| **Resolución temporal** | Compendio estático multi-época (`1950–2000` clima, `1971–2000` hidrología, `2000` cobertura GLC2000, `2008–2015` capas antrópicas). No contiene series diarias ni pronósticos. |
| **Zona horaria y formato de fechas** | Fechas de metadatos en `ISO 8601` (`YYYY-MM-DD`). Cada localidad conserva su zona horaria `IANA` (`zona_horaria`). |
| **Regla de valores nulos y atípicos** | `0` valores `-9999` remanentes (verificado). Todo `-9999` (y `-999` en temperatura) fue convertido a `NaN`. **Regla estricta:** nunca imputar `NaN` como `0`; filtrar `estado_cruce_espacial == 'ok_subcuenca'` antes de entrenar. |
| **Integridad (SHA-256)** | `ambientia_lac_comunidades_basinatlas_v10.csv`: `1aa1a0023eae6987...` (`57,56 MB`) · `glosario_basinatlas_v10.csv`: `cc9b4bf670ce51b0...` (`164,2 KB`). |

### 3.4 Fuentes, Licencias, Fechas y Transformaciones Documentadas

- **Fecha de extracción y generación del entregable:** `2026-11-27` (corte GeoNames: `2026-11-22`).
- **Fuentes y citas obligatorias:**
  - **HydroATLAS / BasinATLAS v1.0** (`https://doi.org/10.6084/m9.figshare.9890531`): Linke, S., Lehner, B., Ouellet Dallaire, C., et al. (2019). *Global hydro-environmental sub-basin and river reach characteristics at high spatial resolution*. Scientific Data 6: 283. `https://doi.org/10.1038/s41597-019-0300-6`. *(Citar también la fuente primaria de cada variable usada, registrada en `glosario_basinatlas_v10.csv` → columna `cita_primaria`.)*
  - **GeoNames (`cities500` + registro `3832594`):** `https://download.geonames.org/export/dump/cities500.zip` — **CC BY 4.0**.
- **Licencias por columna y cumplimiento de derivados (`ATRIBUCIONES_Y_LICENCIAS.md`):**
  - **271 columnas ambientales + 17 base:** **CC BY 4.0** (respaldo oficial en [`../../licencias/HydroATLAS_metadata.json`](../../licencias/HydroATLAS_metadata.json) y [`../../licencias/GeoNames_README.txt`](../../licencias/GeoNames_README.txt)).
  - **10 columnas ambientales bajo `ODbL 1.0`:** `suelo_arcilla_*`, `suelo_limo_*`, `suelo_arena_*`, `carbono_organico_suelo_*` (SoilGrids1km, Hengl et al., 2014) y `densidad_vial_*` (GRIP v4, Meijer et al., 2018). Debido a que `ambientia_lac_comunidades_basinatlas_v10.zip` conserva estas 10 columnas, esta base de datos derivada se distribuye abiertamente bajo **`ODbL 1.0`** (acceso directo en el repositorio, atribución completa y registro de transformaciones en [`../../ATRIBUCIONES_Y_LICENCIAS.md`](../../ATRIBUCIONES_Y_LICENCIAS.md) y [`../../licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt`](../../licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt)). El código fuente del repositorio permanece separado bajo **MIT License**.
- **Resumen de transformaciones ya aplicadas (NO repetir al cargar el CSV):**
  1. Reemplazo de `-9999` (global) y `-999` (`tmp_dc_*`) por `NaN`.
  2. Escalado oficial aplicado: `÷10` (`lka_pc_*`, `dor_pc_pva`, `slp_dg_*`, `tmp_dc_*`, `hft_ix_*`), `÷100` (`ari_ix_*`, `cmi_ix_*`, `nli_ix_*`), `÷1000` (`hdi_ix_sav`) y `×1000` (`pop_ct_*`).
  3. Conversión de nombres de columna a español (`snake_case`) con trazabilidad 1:1 en `glosario_basinatlas_v10.csv` y traducción de los 50 códigos `ISO-2` al español.

---

## 4. Justificación de Escalabilidad y Cobertura Futura

### 4.1 Frecuencia de Actualización y Latencia
- **BasinATLAS v1.0:** dataset estático publicado en **diciembre de 2019** (metadatos actualizados en Figshare el `2023-05-30`). Presenta una latencia estructural de **10 a 25 años** en clima (`1950–2000`) y cobertura forestal (`2000`), por lo que constituye una **línea base fisiográfica e hidroambiental estable**, no un monitor en tiempo real. `[VERIFICAR: fecha prevista o disponibilidad de HydroATLAS v2.0 en https://www.hydrosheds.org/hydroatlas]`.
- **GeoNames (`cities500`):** actualización continua/diaria en `download.geonames.org` (latencia < 24 h para cambios en topónimos/coordenadas).

### 4.2 Cobertura Geográfica Actual vs. Potencial
- **Cobertura actual:** **50 países y territorios de América Latina y el Caribe** (`32.872` comunidades, `16.906` subcuencas nivel 12; principales volúmenes: México `16.878`, Brasil `5.899`, Perú `2.296`, Argentina `1.206`, Colombia `1.180`).
- **Cobertura potencial de la misma fuente:**
  - **Vertical (más localidades dentro de LAC):** sustituir `cities500` por los extractos completos por país de GeoNames (`AR.zip`, `PE.zip`, etc.) o padrones censales nacionales (INDEC/Georef, INEI, IBGE) permite incorporar localidades de **< 500 habitantes** sin cambiar el archivo de BasinATLAS.
  - **Horizontal (escala global):** `BasinATLAS_v10.gdb` cubre el **100 % de la superficie terrestre global** (`1.034.083` subcuencas nivel 12), permitiendo replicar el análisis en África, Asia, Europa o Norteamérica *(nota: por encima de `60° N` la precisión topográfica disminuye al no existir datos SRTM)*.

### 4.3 Esfuerzo Técnico para Escalar
- **Esfuerzo bajo (cambios mínimos en configuración):**
  - Agregar nuevas comunidades o países solo requiere anexar filas `(id, comunidad, pais, latitud, longitud)` al CSV de entrada; el `bbox` se recalcula automáticamente.
  - Cambiar la escala territorial (subcuencas más grandes para análisis regionales) consiste en modificar un único parámetro: `LAYER = "BasinATLAS_v10_lev08"` o `lev10`.
- **Escalado sin descargas de gigabytes (nube):** las capas `WWF/HydroATLAS/v1/Basins/level08`–`level12` existen precargadas en **Google Earth Engine**, lo que permite replicar el cruce espacial de decenas de miles de puntos y automatizar actualizaciones mediante **GitHub Actions** o notebooks en la nube.

### 4.4 Riesgos, Limitaciones y Mitigación

| Riesgo / Limitación | Impacto Técnico | Mitigación Implementada / Recomendada |
|---|---|---|
| **Obsolescencia de clima (1950–2000) y bosque (2000)** | No captura sequías recientes, calentamiento actual ni deforestación posterior a 2000. | Declarar época exacta en cada ficha y cruzar por `id_localidad` con capas recientes ya en `data/externos/` (`AmbientIA_CHELSA_Estacional.csv`, `ghsl_latam_caribe.csv`) y ESA WorldCover 2021 / Global Forest Change v1.13. |
| **Subcuenca ≠ comunidad (`21.174` localidades comparten `id_subcuenca`)** | Dos pueblos en la misma subcuenca reciben los mismos 281 valores de BasinATLAS. | Exponer `comunidades_en_misma_subcuenca` y `area_subcuenca_km2`; diferenciar el entorno inmediato usando rásteres en buffer fijo de 2–5 km (GHSL / WorldCover). |
| **Puntos costeros o islas muy pequeñas (`16` registros sin polígono)** | Quedan fuera de la máscara terrestre de 500 m de HydroSHEDS (ej. Isla de Pascua). | Mantener bandera explícita `estado_cruce_espacial = 'sin_poligono_costa_o_isla'` y excluirlos del ranking principal en lugar de asignar una cuenca arbitraria. |
| **Colinealidad severa y asimetría en 281 columnas** | Distorsiona distancias euclídeas / K-Means si se ingresan todas las columnas sin curaduría. | Filtrar subconjunto por bloque temático, elegir entre `_subcuenca` vs. `_aguas_arriba`, aplicar `log1p` a colas largas y validar Spearman ($\lvert\rho\rvert > 0.85$) o PCA. |
| **Licencia mixta (`CC BY 4.0` + 10 cols `ODbL 1.0`) y riesgo de doble escalado** | Errores de cumplimiento legal o valores divididos dos veces (`1.27 °C` en vez de `12.7 °C`). | Documentación columna por columna en `glosario_basinatlas_v10.csv` y pruebas automáticas de rango físico. |
| **Punto único de descarga (Figshare)** | El portal HydroSHEDS redirige al mismo repositorio Figshare (no es espejo independiente). | Conservar copia verificada con SHA-256 y usar Google Earth Engine como ruta alternativa. |

---

## 5. Próximos Pasos (Roadmap)

- [ ] **Unificar el script de extracción (`scripts/extraer_basinatlas_lac.py`):** fusionar el cruce espacial y el renombrado al español con argumentos CLI (`--layer`, `--input`, `--output`) y rutas 100 % relativas.
- [ ] **Agregar suite de pruebas de calidad (`tests/test_dataset.py`):** verificar automáticamente cero `-9999`, rangos físicos plausibles (`-10 °C` a `40 °C`, porcentajes `0–100 %`, IDH `0–1`), ausencia de duplicados en `id_localidad` y consistencia 1:1 con `glosario_basinatlas_v10.csv`.
- [ ] **Integrar las fuentes complementarias modernas:** unir por `id_localidad` con `ghsl_latam_caribe.csv` (expansión urbana y población 2000–2020), `AmbientIA_CHELSA_Estacional.csv`, ESA WorldCover 2021 y Global Forest Change v1.13.
- [ ] **Exportar artefactos optimizados para analítica:** generar versión `.parquet` (~10 MB) y base `.sqlite` / DuckDB indexada por `codigo_pais` e `id_subcuenca`.
- [x] **Confirmar política de licencias para `ODbL 1.0`:** definido y documentado en [`../../ATRIBUCIONES_Y_LICENCIAS.md`](../../ATRIBUCIONES_Y_LICENCIAS.md) y [`../../licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt`](../../licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt): Capa 1 utiliza 3 columnas de SoilGrids1km (`suelo_arcilla_subcuenca_pct`, `suelo_arena_subcuenca_pct`, `carbono_organico_suelo_subcuenca_t_ha`), el `.zip` maestro conserva las 10 columnas ODbL 1.0 y las bases derivadas se comparten abiertamente bajo `ODbL 1.0` manteniendo el código bajo `MIT`.
- [ ] **Automatizar validación en CI (GitHub Actions):** correr verificación de esquema, checksums SHA-256 y diccionario en cada Pull Request.
