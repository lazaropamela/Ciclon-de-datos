> **Nota importante (Módulo Piloto — No conectado a producción)**
>
> Esta carpeta corresponde al **piloto técnico de recolección y web scraping** desarrollado por el equipo para validar la **escalabilidad futura** de AmbientIA.
>
> - **No es la fuente de datos activa de la aplicación web.** Los **21 casos comunitarios** que muestra actualmente la plataforma provienen de [`../noticia_final/`](../noticia_final/), construidos íntegramente a partir de informes oficiales del Banco Mundial y la FAO con licencias abiertas verificadas (`CC BY 4.0`, `CC BY 3.0 IGO` y `CC BY-NC-SA 3.0 IGO`).
> - **Qué demuestra este piloto:**
>   1. Extracción automatizada y reproducible desde APIs y portales públicos abiertos (`extraer_fuentes.py`, con verificación de integridad SHA-256).
>   2. Un prototipo de **web scraping** (`scraping/scraping_soluciones.ipynb`) orientado a descubrir nuevas noticias y experiencias climáticas vinculadas a localidades (`GeoNames ID`) para ampliar el catálogo de soluciones en futuras etapas, sujeto siempre a revisión humana y validación de licencias.