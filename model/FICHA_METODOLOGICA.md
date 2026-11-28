# Ficha Metodológica · Modelo Estadístico AmbientIA v2 (Reto 05 · CoAfina 2026)

*Documento de trazabilidad científica y operativa. Distingue explícitamente requisitos de la organización, decisiones de diseño y métricas verificadas sobre los datos reales.*

---

## 1. Requisitos de referencia (Organización y equipo)

- **Consigna oficial del Reto 05 (AmbientIA):** descubrir afinidades ambientales entre localidades de **distintos países** de América Latina y el Caribe, explicar qué sostiene cada coincidencia, en qué difieren y qué información falta, documentar fuentes/periodos/licencias/límites y **contrastar contra una referencia sencilla** (fuente: `DIA 27/retos/reto 05/Notas_AmbientIA_27nov.md` y repositorio de la retadora `agusbrod-cell/AmbientIA-CoAfina`).
- **Comunidad ancla y casos de contraste:** **Villa Yacanto de Calamuchita (AR)** como ancla de la Municipalidad retadora; caso costero oficial **Bocas del Toro (PA)** → **Tamandaré (BR, costera con manglar)** vs. **Bonito (BR, interior ~490 m)**.

---

## 2. Unidad de análisis, universo y fuentes

| Componente | Especificación | Periodo / Época | Licencia y atribución |
|---|---|---|---|
| **Unidad espacial** | Subcuenca **BasinATLAS v1.0 nivel 12** (`HYBAS_ID`, entero `int64`) | Compilación 2019 (insumos mixtos: clima 1950–2000; hidrología 1971–2000; bosque año 2000; huella humana 1993 y 2009; SoilGrids1km 2014) | **CC BY 4.0** (Linke et al., 2019) y **ODbL 1.0** en las 3 variables de SoilGrids1km usadas en Capa 1 (`suelo_arcilla`, `suelo_arena`, `carbono_organico_suelo`; Hengl et al., 2014). Ver [`../ATRIBUCIONES_Y_LICENCIAS.md`](../ATRIBUCIONES_Y_LICENCIAS.md). |
| **Localidades** | **GeoNames (`cities500` LAC + ancla Villa Yacanto `3832594`)** | Corte 2026-11-22 | **CC BY 4.0** (GeoNames; [`../licencias/GeoNames_README.txt`](../licencias/GeoNames_README.txt)). |
| **Cobertura verificada** | `32,872` filas originales → `16` excluidas por no intersectar polígono (`sin_poligono_costa_o_isla`) y `2` por nulos en variables de suelo → **`32,854` comunidades válidas (`99.95%`)** en **`16,904` subcuencas únicas** de `48` países/territorios (`51` subcuencas transfronterizas). | — | Política estricta de nulos: nunca se imputa `0`. |

---

## 3. Diseño estadístico en dos capas

### Capa 1 · Tipología operativa de subcuencas (`01_tipologia_subcuencas.py`)
- **Principio estadístico:** los datos ambientales de LAC forman un **gradiente continuo** (Silhouette de prueba `0.17–0.21`), por lo que los clústeres se definen como **tipologías operativas con niveles calibrados de confianza**, no como fronteras naturales discretas.
- **Variables (13 biofísicas seleccionadas explícitamente; `max |ρ_Spearman| = 0.809` en train):**
  - *Régimen térmico (`25%`):* temperatura media anual, amplitud térmica anual (`T_max − T_min`).
  - *Balance hídrico (`30%`):* precipitación anual, PET anual, escorrentía superficial anual, estacionalidad de lluvia (`CV` robusto sobre los 12 meses).
  - *Relieve (`20%`):* elevación media, pendiente media.
  - *Suelo y cobertura (`25%`):* arcilla, arena, carbono orgánico, erosión del suelo, cobertura boscosa 2000 (`5%` efectivo).
  - *Excluidas del entrenamiento (solo perfilado o validación):* presión humana (`cultivos`, `pasturas`, `extensión urbana`, `densidad poblacional`, `huella humana 2009`, `Δ huella 1993–2009`) y etiquetas externas (`bioma_terrestre`, `zona_climatica`).
- **Preprocesamiento sin fuga:** `PowerTransformer(yeo-johnson, standardize=True)` → pesos de bloque → `PCA(90% varianza → 7 componentes, 91.2% acum.)` → `KMeans`. Todo se ajusta exclusivamente en `train` dentro de cada una de las **10 particiones espaciales de bloques de 5° × 5°** (`GroupShuffleSplit`, 20% test espacial).
- **Elección transparente de `k` (`3, 4, 5`) y sensibilidad a ponderación (verificado en 10 particiones espaciales):**
  - `k = 3` ponderado: `sil_test = 0.207 ± 0.039`, `ARI_esp = 0.810 ± 0.059`, `NMI_clima = 0.359` (mejor opción minimalista/estable).
  - `k = 4` ponderado: `sil_test = 0.168 ± 0.036`, `ARI_esp = 0.576 ± 0.164` (caída marcada de estabilidad; descartada).
  - `k = 5` ponderado (**elegida por defecto**): `sil_test = 0.170 ± 0.034`, `ARI_esp = 0.695 ± 0.143`, **`NMI_clima = 0.387`** (máxima coherencia climática y 5 perfiles distinguibles: llanura tropical, subtropical de lluvia uniforme, árido/semiárido, sierras/laderas subhúmedas y alta montaña fría; tamaño mínimo `13.0%`).
  - Sin ponderación por bloques, el desempeño cae en todos los `k` (ej. en `k = 5`: `sil_test 0.144`, `ARI_esp 0.617`, `NMI_clima 0.321`).
- **Contraste metodológico robusto (`N = 3,500`, submuestra espacial estratificada, 3 splits):**
  - **K-Means (Yeo-Johnson + PCA)** supera a **K-Medoids con distancia de Gower robusta (`log1p` + `P1–P99`)** en separación test, estabilidad espacial (`ARI 0.823` vs. `0.613` en `k=3`; `0.489` vs. `0.393` en `k=5`) y `NMI` climático. La concordancia moderada entre algoritmos (`ARI = 0.36–0.47`) ratifica el carácter continuo del gradiente ambiental.
- **Medición consistente de confianza (calibrada con datos):**
  - En el modelo final (reentrenado sobre 100% de las `16,904` subcuencas), todas las distancias (`d_propio`, `d_vecino`, `dist_a_cluster_0..4`) y el `margen = (d_vecino − d_propio) / d_vecino` se calculan en el **espacio PCA ponderado exacto** (`0` márgenes negativos; mínimo `0.0000`).
  - Cruce empírico margen vs. estabilidad espacial en 10 particiones (monótono de `55.5%` a `97.6%`):
    - **Frontera (`margen ≤ 0.193`, `30.0%` de subcuencas):** estabilidad espacial media `< 85%`; asignación sensible a la partición.
    - **Intermedia (`0.193 < margen ≤ 0.485`, `50.0%`):** estabilidad media `86%–95%`.
    - **Típica (`margen > 0.485`, `20.1%`):** `≥ 96%` de las subcuencas mantienen su clúster en `≥ 9/10` particiones espaciales (`0%` de cambio frecuente).

### Capa 2 · Motor de comunidades gemelas (`02_motor_gemelas_gower.py`)
- **Métrica:** similitud de **Gower robusta ponderada** ($S \in [0,100]$) con transformación `log1p` en variables fuertemente asimétricas y escalado `[0,1]` por percentiles `P1–P99` ajustados sobre las `16,904` subcuencas únicas (evitando que outliers compriman la escala y que la alta densidad de localidades de un país sesgue los límites).
- **Reglas de integridad:** exclusión estricta del mismo país (`pais_A ≠ pais_B`) y misma subcuenca; 1 localidad representativa por subcuenca candidata (evita duplicados de la misma cuenca en el Top-K); re-ponderación explícita ante nulos con umbral mínimo de cobertura (`≥ 70%` del peso).
- **Cuádruple cifra de transparencia:** puntaje $S(A,B)$, **percentil internacional** (contra `50,000` pares internacionales aleatorios de LAC), **incertidumbre por perturbación de pesos Dirichlet** (`B = 500`, semilla `202605`, reportando `SD` de similitud y estabilidad Top-5/Top-20) y **cobertura de variables (`n/N`)**.
- **Neutralización del sesgo geográfico de GeoNames:** además del Top-10 global, se genera la vista **mejor gemela por país distinto** (`gemelas_mejor_por_pais.csv`), evitando que México (`30.1%` de las subcuencas) y Brasil (`30.3%`) oculten excelentes pares en Chile, Bolivia, Perú, Ecuador o Colombia.

---

## 4. Pruebas de contraste verificadas

| Prueba | Línea base (`|lat_A| − |lat_B|`) | AmbientIA v2 (Gower robusto) | Conclusión verificada |
|---|---|---|---|
| **Caso costero oficial:** Bocas del Toro (PA) → Tamandaré (BR, manglar) vs. Bonito (BR, interior 490 m) | `Δ|lat| = 0.58°` vs. `0.87°` (casi indistinguibles: `0.29°`) | Balanceado: **`80.2%` vs. `68.0%`** (`+12.2 pts`) · Costero-manglar: **`85.3%` vs. `48.6%`** (`+36.7 pts`) | Distingue claramente la localidad costera con manglar del contraste interior. |
| **Ancla Villa Yacanto (AR):** error mediano Top-10 internacional | `ΔT = 4.1 °C`, `ΔP = 462 mm`, `ΔElev = 1,326 m` | `ΔT = 3.5 °C`, `ΔP = 133 mm`, `ΔElev = 595 m` | Reduce error de lluvia en **`-71%`** y de elevación en **`-55%`**. |
| **Evaluación global LAC (200 localidades):** error mediano Top-5 internacional | `ΔT = 3.95 °C`, `ΔP = 698 mm`, `ΔElev = 726 m`, `ΔAridez = 0.44` | `ΔT = 1.00 °C`, `ΔP = 134 mm`, `ΔElev = 142 m`, `ΔAridez = 0.10` | Reduce error físico en **`-75%` temperatura**, **`-81%` lluvia** y **`-80%` elevación**. |

---

## 5. Límites y supuestos obligatorios en pantalla

1. **Escala territorial:** una localidad puntual de GeoNames no equivale a toda su subcuenca BasinATLAS nivel 12; pueden existir microclimas o contrastes urbano-rurales internos.
2. **Climatología histórica, no pronóstico:** las variables describen normales históricas de largo plazo; no modelan anomalías interanuales (para El Niño / La Niña deben enlazarse boletines oficiales como NOAA y ENFEN).
3. **Desfase temporal de coberturas:** `bosque_2000` corresponde al año 2000 y la huella humana a 1993–2009; zonas con deforestación o expansión urbana reciente requieren verificación con capas recientes (p. ej. GHSL / ESA WorldCover local).
4. **Brecha social e institucional:** el modelo no mide pobreza, acceso a agua potable, gobernanza municipal ni vulnerabilidad social; los resultados son insumos para abrir diálogo técnico entre territorios, no prescripciones automáticas.
5. **Sesgo de cobertura GeoNames:** México (`51.4%` de comunidades; `30.1%` de subcuencas) y Brasil (`30.3%` de subcuencas) concentran el `60.4%` del universo de subcuencas; por eso se recomienda consultar siempre la vista **mejor gemela por país** junto al ranking global.
6. **Dependencia de lente:** la lente `costero_manglar` solo debe interpretarse para localidades costeras o con presencia de manglar; en localidades interiores genera coincidencias triviales en ceros (`Interior = Interior`, `Manglar = 0%`).
