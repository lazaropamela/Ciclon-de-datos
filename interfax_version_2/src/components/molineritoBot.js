/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/COMPONENTS/MOLINERITOBOT.JS
 * Chatbot interactivo "Molinerito": integra la Guía y Fuentes de la app
 * original de Javier con respuestas contextuales fundamentadas en los datos
 * reales de `ambientia-v2.json`, soluciones verificadas y las 202 noticias.
 * ==========================================================================
 */

window.MOLINERITO_BOT = (function () {
  const { LENS_LABELS } = window.AMBIENTIA_ATLAS;
  const {
    formatNumber,
    describeTerritory,
    deriveProblems,
    explainMatchNarrative,
    matchEvidence,
    matchNews,
  } = window.AMBIENTIA_INSIGHTS;

  function buildReply(question, ctx) {
    const q = (question || '').toLowerCase();
    const { community, activeMatch, solutions, casos, news, method, activeLens, readingMode } = ctx;
    const lensLabel = LENS_LABELS[activeLens] || activeLens;

    // 1. Preguntas sobre cómo empezar / guía (estilo Javier)
    if (q.includes('empiez') || q.includes('como funciona') || q.includes('paso') || q.includes('guia')) {
      return 'Es súper fácil: 1) Pulsa VAMOS para entrar al mapa 3D. 2) Elige tu comunidad en el mapa o el selector inferior y explora sus capas de mapas (Clima, Caudal, Clústeres). 3) Pulsa ANALIZAR COINCIDENCIAS para ver tus comunidades gemelas en otros países, por qué se parecen, en qué se diferencian y qué soluciones reales existen.';
    }

    // 2. Diferencias y pregunta de intercambio (pista de Agustina)
    if (q.includes('diferenc') || q.includes('cambia') || q.includes('pregunta')) {
      if (!community || !activeMatch) {
        return 'Selecciona una comunidad y pasa a las coincidencias para explicarte las diferencias clave entre ambas subcuencas.';
      }
      const nar = explainMatchNarrative(community, activeMatch, lensLabel);
      return `${nar.diffText} Pregunta sugerida: ${nar.exchangeQuestion}`;
    }

    // 3. Similitud / por qué se parecen
    if (q.includes('parec') || q.includes('match') || q.includes('gemel') || q.includes('puntaje')) {
      if (!community || !activeMatch) {
        return 'El puntaje resume el parecido entre subcuencas (0 a 100) usando similitud de Gower ponderada según el enfoque elegido. Elige una comunidad para ver su mejor match.';
      }
      const nar = explainMatchNarrative(community, activeMatch, lensLabel);
      const extra =
        readingMode === 'investigador'
          ? ` Incertidumbre Dirichlet: ±${formatNumber(activeMatch.score_sd_dirichlet, 2)}, percentil P${formatNumber(activeMatch.percentile, 1)} y estabilidad Top-5 de ${formatNumber(activeMatch.stability_top5_pct, 1)}%.`
          : '';
      return `${nar.similarityText}${extra}`;
    }

    // 4. Noticias y soluciones reales
    if (q.includes('notic') || q.includes('solucion') || q.includes('caso') || q.includes('hacer')) {
      if (!community) {
        return 'Primero elige una comunidad y te mostraré soluciones aplicadas en Latinoamérica y noticias ambientales vinculadas.';
      }
      const ev = matchEvidence(community, solutions, casos);
      const topNews = matchNews(community, activeMatch, news)[0];
      const topSol = ev.solutions[0];
      return `Para ${community.name}, una referencia verificada es ${topSol?.localidad || 'la región'} (${topSol?.etiqueta_amenaza || ''}): ${topSol?.solucion_aplicada || ''}${
        topNews ? ` Además, en nuestra base de noticias recolectadas aparece: "${topNews.titular}" (${topNews.pais}).` : ''
      }`;
    }

    // 5. Fuentes, método y límites (integración directa de Javier)
    if (q.includes('fuente') || q.includes('dato') || q.includes('limite') || q.includes('licenc') || q.includes('metodo')) {
      return `Usamos datos abiertos verificados: ${method?.sources_license || 'BasinATLAS v1.0 + GeoNames (CC BY 4.0)'} y Natural Earth. ${method?.null_policy || 'Nunca imputamos ceros.'} Límite clave: los indicadores describen subcuencas históricas (no son pronósticos ni miden pobreza o gestión municipal local).`;
    }

    // 6. Perfil de la comunidad activa
    if (q.includes('comunidad') || q.includes('perfil') || q.includes('problem') || q.includes('riesg')) {
      if (!community) {
        return 'Todavía no elegiste comunidad. Prueba tocando Villa Yacanto, Huancayo o Bocas del Toro en el mapa 3D.';
      }
      const probs = deriveProblems(community).map((p) => p.label).join('; ');
      return `${describeTerritory(community)} Principales retos detectados: ${probs}.`;
    }

    // Respuesta amigable por defecto
    return community
      ? `¡Soy Molinerito! Estoy viendo ${community.name}${activeMatch ? ` comparada con ${activeMatch.target_name} (${formatNumber(activeMatch.score, 1)}/100)` : ''}. Pregúntame por qué se parecen, qué diferencias abren nuevas preguntas, qué soluciones o noticias encontramos, o de dónde salen los datos.`
      : '¡Hola! Soy Molinerito 🌱. Pregúntame cómo empezar, qué significan los mapas o de dónde salen los datos abiertos de AmbientIA.';
  }

  function create({ launcherEl, drawerEl, getContext }) {
    const messages = [
      {
        role: 'assistant',
        text: '¡Hola! Soy Molinerito 🌱, tu guía en AmbientIA. Te ayudo a leer los mapas, justificar cada match con datos abiertos y revisar soluciones reales y noticias.',
      },
    ];
    let isOpen = false;

    function getQuickPrompts(ctx) {
      if (!ctx.community) {
        return ['¿Cómo empiezo?', '¿De dónde salen los datos?'];
      }
      if (!ctx.activeMatch) {
        return [
          `Cuéntame sobre ${ctx.community.name}`,
          '¿Qué soluciones reales existen?',
          '¿Cuáles son los límites?',
        ];
      }
      return [
        '¿Por qué se parecen?',
        '¿Qué diferencia abre una pregunta?',
        '¿Qué soluciones y noticias hay?',
        '¿De dónde salen los datos?',
      ];
    }

    function sendQuery(text) {
      const clean = (text || '').trim();
      if (!clean) return;
      messages.push({ role: 'user', text: clean });
      messages.push({ role: 'assistant', text: buildReply(clean, getContext()) });
      renderDrawer();
    }

    function renderDrawer() {
      const ctx = getContext();
      drawerEl.classList.toggle('is-hidden', !isOpen);
      if (!isOpen) return;

      const chips = getQuickPrompts(ctx)
        .map((p) => `<button type="button" class="bot-chip" data-prompt="${p.replace(/"/g, '&quot;')}">${p}</button>`)
        .join('');

      const msgHtml = messages
        .map((m) => `<div class="bot-msg bot-msg--${m.role}">${m.text}</div>`)
        .join('');

      drawerEl.innerHTML = `
        <div class="bot-header">
          <div class="bot-header-title">
            ${window.MOLINERITO_MASCOT.getSVG({ className: 'molinerito-mini-icon', waving: false })}
            <div>
              <strong>Molinerito · Guía AmbientIA</strong>
              <span>Vista ${ctx.readingMode === 'investigador' ? 'Investigador' : 'Comunidad'} · Datos abiertos</span>
            </div>
          </div>
          <button type="button" class="bot-close-btn" id="bot-close-btn" aria-label="Cerrar Molinerito">✕</button>
        </div>

        <div class="bot-messages" id="bot-messages-list">${msgHtml}</div>
        <div class="bot-quick-chips">${chips}</div>

        <form class="bot-input-row" id="bot-form">
          <input type="text" class="bot-input" id="bot-input-field" placeholder="Pregúntale a Molinerito..." autocomplete="off" />
          <button type="submit" class="bot-send-btn">Enviar</button>
        </form>
      `;

      const listEl = drawerEl.querySelector('#bot-messages-list');
      listEl.scrollTop = listEl.scrollHeight;

      drawerEl.querySelector('#bot-close-btn').addEventListener('click', () => {
        isOpen = false;
        renderDrawer();
      });
      drawerEl.querySelectorAll('.bot-chip').forEach((chip) =>
        chip.addEventListener('click', () => sendQuery(chip.getAttribute('data-prompt')))
      );
      drawerEl.querySelector('#bot-form').addEventListener('submit', (ev) => {
        ev.preventDefault();
        sendQuery(drawerEl.querySelector('#bot-input-field').value);
      });
    }

    launcherEl.addEventListener('click', () => {
      isOpen = !isOpen;
      renderDrawer();
    });

    return {
      open: () => {
        isOpen = true;
        renderDrawer();
      },
      refresh: () => {
        if (isOpen) renderDrawer();
      },
      setLauncherVisible: (visible) => {
        launcherEl.classList.toggle('is-hidden', !visible);
      },
    };
  }

  return { create };
})();
