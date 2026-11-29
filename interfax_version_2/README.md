# AmbientIA · `interfax_version_2` (Reto 05 · CoAfina 2026)

Aplicación web guiada paso a paso para todo público (comunidades, áreas ambientales, gobiernos locales e investigadores) construida sobre el prototipo visual original y conectada al **modelo estadístico real v2**, **evidencia abierta** y nuestro guía animado **Molinerito**.

## Flujo guiado en 4 pasos (alineado al reto)
1. **Bienvenida en el bosque con Molinerito:** botón `▶ VAMOS` que inicia el recorrido paso a paso.
2. **Elegir tu comunidad y explorar mapas:** mapa satelital Relieve 3D (Natural Earth LAC) + selector de 6 capas cartográficas (`Clima C02`, `Caudal H01`, `Escorrentía H02`, `Mapa de Clústeres v2`, `Mapa de Incertidumbre v2` y `Catálogo 56 vars`).
3. **Perfil territorial (Comunidad vs Investigador):** relato claro + problemas ambientales detectados + climograma mensual (12 meses) y métricas HYBAS/tipología en modo Investigador.
4. **Explicar el Match con evidencia abierta:**
   - Mapa interactivo de arcos de conexión hacia las comunidades gemelas.
   - **Por qué se parecen** y **qué las diferencia + pregunta clave para el intercambio**.
   - Desglose de las 13 variables del modelo Gower + incertidumbre Dirichlet + PDF / JSON.
   - **Soluciones transferibles** (`soluciones-casos.json`), **10 casos auditados** (`casos-verificados.json`), **202 noticias ambientales reales** (`noticias-ambientales.json`) y **9 gráficos científicos de validación** (`assets/model/`).

## Cómo ejecutar
- **Windows:** doble clic en `iniciar.cmd`
- **Terminal:** `node server.js` → abrir `http://127.0.0.1:4190/`
