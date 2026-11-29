# 🌎 AmbientIA · Comunidades en Diálogo
### *Reto 05 · Hackatón CoAfina 2026 — Equipo Ciclón de Datos*

> **Tu problema climático probablemente ya tiene una solución probada en algún lugar de América Latina y el Caribe. Nosotros te ayudamos a encontrarla.**

[![Demo en vivo](https://img.shields.io/badge/🌐_Explorar_Web_en_Vivo-ambientia--coafina.pages.dev-0f766e?style=for-the-badge)](https://ambientia-coafina.pages.dev/)
[![Licencia código](https://img.shields.io/badge/Código-MIT-2563eb?style=for-the-badge)](LICENSE)
[![Datos abiertos](https://img.shields.io/badge/Datos-CC_BY_4.0_%2F_ODbL_1.0-16a34a?style=for-the-badge)](ATRIBUCIONES_Y_LICENCIAS.md)

---

## 💡 ¿Qué problema resolvemos?

Miles de comunidades en América Latina y el Caribe enfrentan sequías, inundaciones, deslizamientos o pérdida de manglares. Muchas veces **otra comunidad con un clima, relieve y suelo casi idénticos ya encontró una solución que funcionó**, pero esa experiencia queda aislada en otro país o en informes técnicos difíciles de consultar.

**AmbientIA** es una plataforma web abierta y accesible (PC y celular) que **conecta comunidades gemelas** en toda la región y vincula cada tipo de paisaje con **soluciones reales y verificadas**.

---

## ✨ Qué incluye la plataforma

* 🗺️ **Mapa y buscador de 32,854 comunidades** en **48 países y territorios** de LAC (sobre **16,904 subcuencas**).
* 🧬 **Comparación transparente con 3 enfoques:** *Balanceado*, *Clima* y *Agua*, mostrando el **puntaje de similitud** y su margen de incertidumbre (ej. *Villa Yacanto, Argentina* ↔ *La Ascención, México* con **92.0% ± 2.7%** de similitud).
* 📚 **21 fichas de soluciones documentadas (`noticia_final/`):** extraídas de informes oficiales del **Banco Mundial** y la **FAO** con licencia abierta, indicando problema, medida aplicada, resultado reportado y página exacta del PDF.
* 🎙️ **Molinerito (Asistente accesible con voz):** entiende comandos por micrófono y responde en voz alta o texto, citando las fuentes e indicadores del catálogo (potenciado con **Google Gemma 4** en Cloudflare Workers AI).
* 🤝 **Aportes comunitarios:** cualquier persona puede generar un borrador para proponer la experiencia de su propia comunidad y sumar conocimiento local tras revisión del equipo.

---

## 🧠 ¿Cómo funciona el modelo? (Híbrido: ML + Estadística)

Nuestro motor combina **machine learning no supervisado** y **estadística explicable** en dos capas reproducibles (`model/`):

1. **Selección biofísica:** de cientos de atributos de *BasinATLAS v1.0*, filtramos variables redundantes por correlación de Spearman (`max |ρ| = 0.809`) hasta quedarnos con **13 variables clave** en cuatro bloques: **clima, agua, relieve y suelo/cobertura**.
2. **Capa 1 — Tipología de paisajes (`PCA + K-Means`):** reducimos la dimensionalidad con **PCA** (7 componentes, **91.2%** de la varianza) y agrupamos con **K-Means (`k = 5`)** en 5 familias de paisajes (validación espacial en 10 bloques de `5° × 5°`, con estabilidad del **81.1%–92.7%**):
   * 🌴 Llanuras tropicales cálidas húmedas
   * 🌦️ Subtropical / templado húmedo (lluvia uniforme)
   * 🌵 Árido / semiárido estacional
   * ⛰️ Sierras y laderas cálido-templadas subhúmedas
   * 🏔️ Alta montaña fría
3. **Capa 2 — Comunidades gemelas (`Gower + Dirichlet`):** calculamos la **distancia de Gower ponderada** entre comunidades de distintos países con remuestreo de **Dirichlet (`B = 500`)** para estimar incertidumbre. Frente a comparar solo por latitud, reduce el error mediano del Top-5 internacional en **`-75%` en temperatura**, **`-81%` en precipitación** y **`-80%` en elevación**.

---

## 🤖 Uso de Inteligencia Artificial y Herramientas

* **En producción (Asistente Molinerito):** **Google Gemma 4 26B A4B IT** (`Apache 2.0`) ejecutado sobre **Cloudflare Workers AI**, integrado con la API de reconocimiento y síntesis de voz del navegador para accesibilidad sin lectoescritura.
* **Potenciado con IA en desarrollo:** el código de la interfaz, la automatización de datos, la validación documental y la curaduría técnica fueron desarrollados por el equipo **Ciclón de Datos** con asistencia de herramientas de IA (**OpenAI Codex**, **Gemini** y **Claude**), manteniendo revisión humana, pruebas reproducibles y trazabilidad completa de fuentes.
* **Stack técnico:** Python (`pandas`, `numpy`, `scipy`, `scikit-learn`), JavaScript/HTML/CSS vanilla, Node.js, Cloudflare Pages y datos geoespaciales abiertos.

---

## 🚀 Inicio rápido

### 🌐 Opción 1: Usar la web desplegada
Abre directamente **[https://ambientia-coafina.pages.dev/](https://ambientia-coafina.pages.dev/)** desde computadora o celular.

### 💻 Opción 2: Ejecutar la interfaz en local (`Node.js`)
```bash
cd "interfaz y dashbord mas bot"
node server.js
```
Luego abre `http://127.0.0.1:4183/` en tu navegador (en Windows también puedes abrir `iniciar.cmd`).

### 📊 Opción 3: Reproducir el modelo estadístico (`Python 3.10+`)
```bash
cd model
pip install -r requirements.txt

# Capa 1: tipología de subcuencas (k=5)
python 01_tipologia_subcuencas.py --k-final 5

# Capa 2: motor de comunidades gemelas (Gower + Dirichlet)
python 02_motor_gemelas_gower.py
```

---

## 📁 Estructura del repositorio

```text
Ciclon-de-datos/
├── interfaz y dashbord mas bot/   # 🌐 App web final, mapa, fichas y asistente Molinerito (Cloudflare Pages)
├── model/                         # 🧠 Modelo estadístico/ML reproducible en Python + gráficos y métricas
├── noticia_final/                 # 📚 9 PDFs oficiales (Banco Mundial y FAO), 21 casos y licencias verificadas
├── data/                          # 🗺️ Insumos abiertos (BasinATLAS v1.0, GeoNames, kit oficial y licencias)
├── piloto_web_scraping/           # 🧪 Piloto de escalabilidad (extracción con SHA-256 y notebook de web scraping)
├── web/                           # 🧩 Versión anterior de la interfaz web
├── interfax_version_2/            # 🧩 Activos visuales de iteración previa
├── ATRIBUCIONES_Y_LICENCIAS.md    # ⚖️ Trazabilidad completa de fuentes y columnas (CC BY 4.0 / ODbL 1.0)
└── LICENSE                        # 📄 Licencia MIT (solo código propio)
```

---

## ⚖️ Fuentes de datos y licencias

El código propio del repositorio se publica bajo **[Licencia MIT](LICENSE)**. Todos los datos y reportes externos conservan sus licencias abiertas originales y están auditados en [`ATRIBUCIONES_Y_LICENCIAS.md`](ATRIBUCIONES_Y_LICENCIAS.md) y [`interfaz y dashbord mas bot/LICENCIAS.md`](interfaz%20y%20dashbord%20mas%20bot/LICENCIAS.md):

| Recurso | Contenido | Licencia |
|---|---|---|
| **BasinATLAS v1.0 (HydroATLAS)** | Variables hidroclimáticas, relieve y cobertura por subcuenca | **CC BY 4.0** |
| **GeoNames (`cities500`)** | 32,871 localidades de LAC + ancla Villa Yacanto | **CC BY 4.0** |
| **SoilGrids1km & GRIP v4** | Textura/carbono del suelo y red vial en el conjunto maestro | **ODbL 1.0** |
| **Natural Earth** | Cartografía continental base | **Dominio público** |
| **Informes Banco Mundial y FAO (`noticia_final/`)** | 21 soluciones comunitarias verificadas (9 PDFs oficiales) | **CC BY 4.0 / CC BY 3.0 IGO / CC BY-NC-SA 3.0 IGO** |
| **Google Gemma 4 26B A4B IT** | Modelo de lenguaje para Molinerito | **Apache 2.0** |

> [!NOTE]
> **Escalabilidad futura (`piloto_web_scraping/`):** además del catálogo actual en `noticia_final/`, el repositorio incluye un módulo piloto con extracción reproducible y un prototipo de *web scraping* para seguir incorporando experiencias climáticas de fuentes abiertas tras validación humana de licencias.