# 🌱 AmbientIA · Comunidades en Diálogo
### *Proyecto Hackatón CoAfina 2026 — Equipo Ciclón de Datos*

¡Bienvenido al repositorio de **AmbientIA**! Nuestra plataforma web conecta **32,854 comunidades de 50 países y territorios** de América Latina y el Caribe para descubrir **comunidades gemelas** según su clima, agua, relieve y suelo, y compartir **soluciones ambientales documentadas**.

---

## 🚀 Aplicación en Vivo

Nuestra solución está desplegada en la web y funciona tanto en **computadora como en celular**.

➡️ **[Accede a AmbientIA aquí](https://ambientia-coafina.pages.dev/)**

## Ejecutar en local

Instala [Node.js LTS](https://nodejs.org/en/download). Desde la raíz del repositorio, ejecuta:

~~~sh
cd ambientia-app-web-chatbot
node server.js
~~~

Abre [AmbientIA en local](http://127.0.0.1:4183/). En Windows también puedes iniciar con `iniciar.cmd` dentro de esa carpeta. Molinerito responde en local con el catálogo incluido. La interpretación de preguntas abiertas y las respuestas generales con Gemma se ejecutan en Cloudflare. [Instrucciones completas](ambientia-app-web-chatbot/README.md#ejecutar-en-local)

Para volver a ejecutar el modelo y regenerar los datos de la aplicación final, sigue la [guía de reproducción](model/README.md#reproducir-el-modelo-paso-a-paso).

---

## 🎥 Video Explicativo

[Presiona este Link para ver nuestro video ](https://www.youtube.com/watch?v=FvDaEvhyhL0) 
Mira nuestra presentación en menos de 5 minutos donde explicamos el problema, la historia de la comunidad, el modelo y el funcionamiento de la plataforma.

---

## 💡 ¿Qué hace AmbientIA?

* 🗺️ **Encuentra comunidades gemelas:** compara 13 variables biofísicas clave sobre 16,904 subcuencas con un puntaje transparente de similitud (enfoques *Balanceado*, *Clima* y *Agua*).
* 📚 **Conecta con soluciones reales:** vincula los 5 clústeres de paisajes con **21 casos documentados** del Banco Mundial y la FAO (`noticia_final/`), además de permitir que las comunidades propongan sus propias experiencias.
* 🎙️ **Asistente accesible con voz (*Molinerito*):** responde preguntas por texto y puede usar voz o dictado según el navegador. Las fichas y las respuestas sobre casos enlazan al informe.

---

## 🧠 Modelo Híbrido (Machine Learning + Estadística)

1. **Filtrado estadístico:** selección de 13 variables biofísicas sin redundancia (correlación de Spearman).
2. **Machine Learning no supervisado:** `PCA` (7 componentes, 91.2% de varianza) + `K-Means` (`k = 5` clústeres de paisajes, validados espacialmente).
3. **Similitud explicable:** distancia de **Gower ponderada** con remuestreo **Dirichlet** para estimar el margen de incertidumbre de cada coincidencia.

---

## 🛠️ Tecnologías e IA Utilizadas

* **Datos abiertos:** BasinATLAS / HydroATLAS (`CC BY 4.0`), GeoNames (`CC BY 4.0`), SoilGrids1km (`ODbL 1.0`), Natural Earth (Dominio público) e informes del Banco Mundial y la FAO (`noticia_final/`).
* **Modelo y ciencia de datos:** Python, `pandas`, `numpy`, `scipy`, `scikit-learn`.
* **Interfaz web y despliegue:** HTML, CSS, JavaScript vanilla, Node.js y **Cloudflare Pages**.
* **Inteligencia Artificial:**
  * **Google Gemma 4** (`Apache 2.0`) en **Cloudflare Workers AI** + Web Speech API para el asistente **Molinerito**.
  * Desarrollo del código, automatización y documentación potenciados con asistencia de IA (**OpenAI Codex**, **Gemini** y **Claude**), bajo revisión y validación del equipo.

---

## 📁 Carpetas principales

* `ambientia-app-web-chatbot/` — Web final, mapa interactivo y asistente Molinerito.
* `model/` — Scripts reproducibles del modelo híbrido en Python y resultados.
* `noticia_final/` — 9 PDFs oficiales, 21 casos con clúster asignado y licencias verificadas.
* `data/` — Bases geoespaciales abiertas y respaldos de licencias.
* `piloto_web_scraping/` — Piloto técnico de extracción y *web scraping* para escalabilidad futura.

---

## ⚖️ Licencias

El registro maestro reúne las licencias del código, Molinerito, las ilustraciones, los datos y los informes. El código del equipo está bajo **MIT** y las diez ilustraciones de la web se ofrecen bajo **CC0 1.0 Universal**. [Registro maestro de licencias](ATRIBUCIONES_Y_LICENCIAS.md) · [Licencias de la interfaz](ATRIBUCIONES_Y_LICENCIAS.md#7-licencias-de-la-interfaz-web-y-de-molinerito) · [Aviso MIT](LICENSE)
