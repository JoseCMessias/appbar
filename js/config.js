/**
 * APPBAR // Direção de Arte e Parâmetros Físicos Centralizados
 * Ajuste estes valores para calibrar peso, fluidez e resposta do shader.
 */
(function (global) {
  "use strict";

  const APP_CONFIG = {
    motion: {
      // Limite de deltaTime em segundos para evitar saltos ao trocar de aba
      maxDeltaTime: 0.05,
      // Fatores lambda de amortecimento exponencial (independente de Hz)
      dampingPointer: 9.5,
      dampingVelocity: 6.5,
      dampingScroll: 8.0,
      dampingMagnetic: 11.0,
      dampingCursor: 14.0,
      // Força máxima do deslocamento magnético nos botões (px)
      magneticPullPx: 10,
      respectReducedMotion: true,
    },
    shader: {
      // Limite de Pixel Ratio para proteger GPU em telas Retina / Mobile
      maxDpr: 2,
      mobileDprCap: 1.5,
      noiseScale: 2.35,
      distortionStrength: 0.48,
      fresnelPower: 2.8,
      shaderSpeed: 0.19,
      pointerInfluence: 0.34,
      scrollInfluence: 0.16,
    },
    studio: {
      storageKey: "appbar_barbearia_state_v1",
      // Dias da semana fechados (0 = Domingo)
      closedWeekdays: [0],
      // Grade padrão de horários disponíveis
      slots: [
        "09:00",
        "09:45",
        "10:30",
        "11:15",
        "12:00",
        "13:30",
        "14:15",
        "15:00",
        "15:45",
        "16:30",
        "17:15",
        "18:00",
        "18:45",
        "19:30",
      ],
    },
  };

  global.APP_CONFIG = APP_CONFIG;
})(window);
