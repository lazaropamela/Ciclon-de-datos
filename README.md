# AmbientIA · Comunidades en Diálogo (Reto 05 · CoAfina 2026)

Plataforma de ciencia abierta para descubrir y explicar **afinidades ambientales entre comunidades de distintos países de América Latina y el Caribe (LAC)**, combinando un modelo estadístico reproducible de dos capas sobre **32,854 comunidades y 16,904 subcuencas** (`BasinATLAS v1.0`) con una interfaz web interactiva y un inventario auditable de soluciones ambientales.

---

## Inicio rápido

### 1. Abrir el explorador interactivo

La versión de entrega está en **[interfaz y dashbord mas bot](interfaz%20y%20dashbord%20mas%20bot/README.md)**. Incluye la búsqueda por localidad, el relieve del mapa, las coincidencias del clúster y las fichas de soluciones.

Con Node.js, abre `iniciar.cmd` en esa carpeta o ejecuta:

```bash
cd "interfaz y dashbord mas bot"
node server.js
```

Abre [AmbientIA en local](http://127.0.0.1:4183/). Para el despliegue, consulta la [configuración de Cloudflare Pages](interfaz%20y%20dashbord%20mas%20bot/README.md#preparar-cloudflare-pages) y el [inventario de licencias](interfaz%20y%20dashbord%20mas%20bot/LICENCIAS.md).

### 2. Reproducir el modelo estadístico (`model/`)
Requiere **Python 3.10+**. Lee directamente el dataset comprimido en `data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip` (no hace falta descomprimirlo manualmente):

```bash
cd model
pip install -r requirements.txt

# Capa 1: tipología operativa de subcuencas (validación espacial, K-Means, calibración y mapas)
python 01_tipologia_subcuencas.py --k-final 5

# Capa 2: motor explicable de comunidades gemelas (Gower ponderado, Dirichlet B=500 y JSON frontend)
python 02_motor_gemelas_gower.py
```

Los scripts regeneran en `model/resultados/` las tablas completas (`comunidades_tipologia_v2.csv`, `subcuencas_tipologia_v2.csv`, `modelo_final_pipeline.joblib` y `ambientia_v2_frontend.json`, excluidos de Git en `.gitignore` por peso). Los 8 gráficos de validación y tablas resumen ya están incluidos en `model/resultados/`, y la exportación del prototipo anterior permanece en `web/data/ambientia-v2.json`.

### 3. Verificar integridad del kit de datos y re-extraer evidencia abierta
```bash
# Verificar huellas SHA-256 del kit oficial de la retadora
python data/kit_ambientia/verificar_copias.py

# Repetir extracción de fuentes públicas abiertas (GCBA, Banco Mundial, Open UNDP)
cd evidence
python extraer_fuentes.py --salida datos/evidencia_actual.json
```

---

## Estructura del repositorio

```text
ambientia-coafina-2026/
├── README.md                              # Guía principal de entrega (este archivo)
├── LICENSE                                # Licencia MIT (solo código propio)
├── ATRIBUCIONES_Y_LICENCIAS.md            # Trazabilidad completa GeoNames + BasinATLAS v1.0 (CC BY 4.0 / ODbL 1.0)
├── licencias/                             # Respaldos oficiales de licencias GeoNames + BasinATLAS + ODbL 1.0
├── .gitignore                             # Exclusión de cachés, CSVs pesados y artefactos regenerables
├── web/                                   # Interfaz web oficial (Node.js + HTML/CSS/JS vanilla)
│   ├── index.html, app.js, map.js         # Explorador interactivo, selector y cartografía LAC
│   ├── server.js, iniciar.cmd             # Servidor local (puerto 4182) y lanzador Windows
│   ├── assets/                            # Mapa base Natural Earth e ilustración de cabecera
│   └── data/ambientia-v2.json             # Resultados precalculados del modelo v2 (14 orígenes, 5 lentes)
├── model/                                 # Modelo estadístico reproducible v2 (Python)
│   ├── config_variables.py                # Variables, bloques, pesos, transformaciones y lentes
│   ├── 01_tipologia_subcuencas.py         # Capa 1: tipología de 16,904 subcuencas (k=5, SEED=42)
│   ├── 02_motor_gemelas_gower.py          # Capa 2: Gower robusto, Dirichlet, baseline latitudinal
│   ├── requirements.txt                   # Dependencias Python
│   ├── README.md, FICHA_METODOLOGICA.md   # Metodología detallada, validación y límites
│   └── resultados/                        # 8 gráficos PNG + tablas resumen y validación
├── evidence/                              # Evidencia ambiental verificable y scraping de soluciones
│   ├── README.md                          # Inventario de 10 intervenciones en 5 países
│   ├── extraer_fuentes.py                 # Extractor reproducible con verificación SHA-256
│   ├── Hallazgos_ambientales.html / .pdf  # Informe interactivo y exportable
│   ├── lugares_coafina.html               # Tabla de 3,352 localidades con GeoNames ID
│   ├── datos/                             # casos.json, evidencia_abierta.json, lugares CSV
│   ├── scraping/                          # Notebook Colab + JSONs de noticias y soluciones
│   └── investigacion_piloto/              # Auditoría documental de fuentes, fechas y permisos
├── data/                                  # Insumos abiertos con metadatos y licencias intactas
│   ├── basinatlas/                        # Dataset LAC comprimido (.zip), glosario 1:1 y leyendas
│   ├── kit_ambientia/                     # Kit oficial de la retadora + licencias + verificar_copias.py
│   └── externos/                          # Capas modernas complementarias (CHELSA v2.1 y GHSL)
└── docs/                                  # Documentación de respaldo del Reto 05
    ├── investigacion_ambientia.md         # Investigación profunda del Reto 05
    ├── notas_reto05_apertura.md           # Alcance, criterios de la retadora y caso costero
    └── prototipo_ui/                      # Prototipo conceptual modular en 4 pantallas (referencia visual)
```

---

## Resultados verificados del modelo (`model/`)

- **Cobertura real:** `32,854` comunidades válidas (`99.95%` de las `32,872` procesadas) en `16,904` subcuencas de `48` países y territorios de LAC, sin imputar ceros sobre valores faltantes.
- **Capa 1 (Tipología de subcuencas, `k = 5`):** `PCA` con 7 componentes (`91.2%` de varianza), validación espacial en 10 particiones con bloques de `5° × 5°` (estabilidad espacial `81.1%–92.7%` por clúster) y calibración empírica de confianza (*típica*, *intermedia*, *frontera*).
- **Capa 2 (Motor de comunidades gemelas, Gower ponderado):**
  - **Ancla Villa Yacanto de Calamuchita (Argentina) · lente balanceado (mejor gemela por país):** La Ascención (México, `92.0% ± 2.7%`), Azurduy (Bolivia, `90.5% ± 2.5%`), Catán (Perú, `88.6% ± 4.2%`), Coya (Chile, `88.1% ± 3.3%`) y Monte Formoso (Brasil, `86.5% ± 4.0%`).
  - **Control costero Bocas del Toro (Panamá) · lente costero-manglar:** distingue correctamente **Tamandaré** (Brasil, costera con manglar, `85.3%`) frente a **Bonito** (Brasil, interior a 490 m en latitud similar, `48.6%`).
  - **Contraste frente a línea base latitudinal (`200` localidades aleatorias):** reduce el error físico mediano del Top-5 internacional en **`-75%` en temperatura**, **`-81%` en precipitación** y **`-80%` en elevación**.

---

## Fuentes de datos, licencias y atribución

El código propio de este repositorio se distribuye bajo **[MIT License](LICENSE)**. Los conjuntos de datos de terceros **conservan sus licencias originales** y sus respaldos oficiales se encuentran en [`licencias/`](licencias/) y en el registro maestro **[`ATRIBUCIONES_Y_LICENCIAS.md`](ATRIBUCIONES_Y_LICENCIAS.md)**. El modelo (`model/`) y la aplicación web (`web/`) operan exclusivamente con **GeoNames + BasinATLAS v1.0**.

> **Cumplimiento de ODbL 1.0:** Las bases derivadas publicadas que contienen o derivan de columnas `ODbL 1.0` ([`data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip`](data/basinatlas/ambientia_lac_comunidades_basinatlas_v10.zip), [`model/resultados/resumen_perfiles_clusters.csv`](model/resultados/resumen_perfiles_clusters.csv), [`model/resultados/resultado_final_variables_modelo.csv`](model/resultados/resultado_final_variables_modelo.csv) y [`model/resultados/resultado_final_variables_completo.csv`](model/resultados/resultado_final_variables_completo.csv)) se comparten públicamente bajo **ODbL 1.0** con acceso directo, atribución completa y registro exacto de columnas y transformaciones en [`ATRIBUCIONES_Y_LICENCIAS.md`](ATRIBUCIONES_Y_LICENCIAS.md). Esto **no** afecta la licencia **MIT** del código fuente.

| Recurso | Contenido y época | Licencia | Ubicación / Referencia |
|---|---|---|---|
| **BasinATLAS v1.0 (parte de HydroATLAS v1.0)** | 56 variables / 281 atributos por subcuenca nivel 12 (`271` cols ambientales + `17` base bajo CC BY 4.0; clima 1950–2000; hidrología 1971–2000; bosque 2000; huella 1993–2009). | **CC BY 4.0** | [licencias/HydroATLAS_metadata.json](licencias/HydroATLAS_metadata.json) *(respaldo Figshare que incluye BasinATLAS v1.0)* · [data/basinatlas/README.md](data/basinatlas/README.md) · Linke et al. (2019) |
| **SoilGrids1km** *(en BasinATLAS, `S01–S04`)* | Textura y carbono orgánico del suelo (`8` cols en el `.zip` y en `resultado_final_variables_completo.csv`; `3` usadas en Capa 1 y en `resultado_final_variables_modelo.csv`: `suelo_arcilla_subcuenca_pct`, `suelo_arena_subcuenca_pct`, `carbono_organico_suelo_subcuenca_t_ha`; compilación 2014). | **ODbL 1.0** | [licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt](licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt) · [ATRIBUCIONES_Y_LICENCIAS.md](ATRIBUCIONES_Y_LICENCIAS.md) · Hengl et al. (2014) |
| **GRIP v4** *(en BasinATLAS, `A05`)* | Densidad vial (`2` cols en el `.zip` y en `resultado_final_variables_completo.csv`: `densidad_vial_subcuenca_m_km2`, `densidad_vial_aguas_arriba_m_km2`; no usadas en `model/` ni `web/`; 1997–2018). | **ODbL 1.0** | [licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt](licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt) · Meijer et al. (2018) |
| **GeoNames (`cities500`)** | 32,871 localidades de LAC + ancla Villa Yacanto `3832594` (corte 2026-11-22). | **CC BY 4.0** | [licencias/GeoNames_README.txt](licencias/GeoNames_README.txt) · [licencias/CC_BY_4.0_REFERENCIA.txt](licencias/CC_BY_4.0_REFERENCIA.txt) |
| **Natural Earth** | Cartografía base continental adaptada al mapa de la app (`1:110m`). | **Dominio público** | [web/assets/maps/natural-earth-lac.json](web/assets/maps/natural-earth-lac.json) |
| **Kit de la retadora (AmbientIA)** | Muestras Climate TRACE, GeoBoundaries, metadatos y manifiesto SHA-256 (conservado intacto). | Mixta (ver kit) | [data/kit_ambientia/CONDICIONES_DEL_KIT.txt](data/kit_ambientia/CONDICIONES_DEL_KIT.txt) · [ATRIBUCIONES](data/kit_ambientia/ATRIBUCIONES_DE_LAS_COPIAS.md) |
| **Evidencia pública abierta y `Noticias/`** | GCBA (`CC BY 2.5 AR`), Banco Mundial (`CC BY 4.0`), Open UNDP (`CC BY 3.0 IGO`), IFRC GO (`CC BY 4.0`), ReliefWeb (OCHA) y portales estatales abiertos. | Abierta (ver ficha) | [evidence/README.md](evidence/README.md) · [Noticias/](Noticias/) · [ATRIBUCIONES_Y_LICENCIAS.md](ATRIBUCIONES_Y_LICENCIAS.md) |
| **Insumos auxiliares (`data/externos/`)** | **CHELSA v2.1** (`AmbientIA_CHELSA_Estacional.csv`, Karger et al., usado en `evidence/scraping/`) y **GHSL R2023A** (`ghsl_latam_caribe.csv`, EC JRC); no leídos por `model/` ni `web/`. | **CC BY 4.0** | [data/externos/](data/externos/) · [data/kit_ambientia/licencias/](data/kit_ambientia/licencias/) · [ATRIBUCIONES_Y_LICENCIAS.md](ATRIBUCIONES_Y_LICENCIAS.md) |

---

## Documentación por módulo

- **Licencias, atribución y trazabilidad de columnas (`GeoNames` + `BasinATLAS v1.0`):** [ATRIBUCIONES_Y_LICENCIAS.md](ATRIBUCIONES_Y_LICENCIAS.md) · [licencias/README.md](licencias/README.md)
- **Explorador de entrega:** [README de la interfaz](interfaz%20y%20dashbord%20mas%20bot/README.md) · [Licencias de la entrega](interfaz%20y%20dashbord%20mas%20bot/LICENCIAS.md)
- **Interfaz anterior:** [web/README.md](web/README.md)
- **Modelo estadístico y ficha metodológica:** [model/README.md](model/README.md) · [model/FICHA_METODOLOGICA.md](model/FICHA_METODOLOGICA.md)
- **Extracción y diccionario BasinATLAS:** [data/basinatlas/README.md](data/basinatlas/README.md)
- **Evidencia ambiental y scraping:** [evidence/README.md](evidence/README.md)
- **Contexto del Reto 05 y prototipo visual:** [docs/notas_reto05_apertura.md](docs/notas_reto05_apertura.md) · [docs/investigacion_ambientia.md](docs/investigacion_ambientia.md) · [docs/prototipo_ui/README.md](docs/prototipo_ui/README.md)
