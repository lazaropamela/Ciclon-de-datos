/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/COMPONENTS/MOLINERITOMASCOT.JS
 * Mascota animada "Molinerito": guardián ambiental con molino eólico giratorio,
 * ojos parpadeantes, cuerpo flotante y saludo interactivo en la paleta TheTrail.
 * ==========================================================================
 */

window.MOLINERITO_MASCOT = (function () {
  function getSVG({ className = '', waving = false } = {}) {
    return `
      <svg class="${className}" viewBox="0 0 120 136" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g class="molinerito-float">
          <!-- Mástil del molinito -->
          <line x1="60" y1="30" x2="60" y2="48" stroke="#141615" stroke-width="3.2" stroke-linecap="round" />

          <!-- Aspas del molinito girando continuamente -->
          <g class="molinerito-pinwheel">
            <path d="M60 28 C58 14, 46 8, 42 16 C40 22, 50 28, 60 28 Z" fill="#d5f346" stroke="#141615" stroke-width="2" />
            <path d="M60 28 C74 26, 80 14, 72 10 C66 8, 60 18, 60 28 Z" fill="#3f6830" stroke="#141615" stroke-width="2" />
            <path d="M60 28 C62 42, 74 48, 78 40 C80 34, 70 28, 60 28 Z" fill="#1640f2" stroke="#141615" stroke-width="2" />
            <path d="M60 28 C46 30, 40 42, 48 46 C54 48, 60 38, 60 28 Z" fill="#ffffff" stroke="#141615" stroke-width="2" />
            <circle cx="60" cy="28" r="4.5" fill="#141615" />
          </g>

          <!-- Brazo izquierdo -->
          <path d="M29 79 C19 83, 16 93, 23 97" stroke="#141615" stroke-width="4.5" stroke-linecap="round" />

          <!-- Brazo derecho (saluda en pantalla de bienvenida) -->
          <g class="${waving ? 'molinerito-arm-wave' : ''}">
            <path d="M91 77 C103 70, 108 58, 102 52" stroke="#141615" stroke-width="4.5" stroke-linecap="round" />
            <circle cx="102" cy="51" r="4.5" fill="#d5f346" stroke="#141615" stroke-width="2" />
          </g>

          <!-- Cuerpo redondeado estilo guía amigable -->
          <rect x="27" y="47" width="66" height="62" rx="28" fill="#ffffff" stroke="#141615" stroke-width="3" />
          <!-- Banda superior natural -->
          <path d="M32 62 C32 52, 45 48, 60 48 C75 48, 88 52, 88 62" fill="#e7e9e8" />

          <!-- Visor del rostro (obsidiana TheTrail) -->
          <rect x="37" y="59" width="46" height="27" rx="13" fill="#141615" />

          <!-- Ojos brillantes con parpadeo -->
          <g class="molinerito-eyes">
            <circle cx="51" cy="72" r="4.2" fill="#d5f346" />
            <circle cx="69" cy="72" r="4.2" fill="#d5f346" />
            <circle cx="52.4" cy="70.6" r="1.4" fill="#ffffff" />
            <circle cx="70.4" cy="70.6" r="1.4" fill="#ffffff" />
          </g>

          <!-- Sonrisa sutil -->
          <path d="M55 79 Q60 83 65 79" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />

          <!-- Insignia hoja-agua en el pecho -->
          <circle cx="60" cy="96" r="8" fill="#1640f2" />
          <path d="M60 91 C63 93, 64 96, 60 100 C56 96, 57 93, 60 91 Z" fill="#d5f346" />

          <!-- Sombra suave en el aire -->
          <ellipse cx="60" cy="123" rx="22" ry="5" fill="rgba(20, 22, 21, 0.16)" />
        </g>
      </svg>
    `;
  }

  return { getSVG };
})();
