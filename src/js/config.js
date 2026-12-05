// Centralized runtime configuration and shared constants for Filament Clepsydra
window.GAME_CONFIG = Object.freeze({
  PROJECT_NAME: 'G1072: Filament Clepsydra',
  CANVAS: Object.freeze({
    WIDTH: 1200,
    HEIGHT: 680
  }),
  PHYSICS: Object.freeze({
    GRAVITY: 1450,
    MOVE_SPEED: 290,
    JUMP_VELOCITY: -580,
    MAX_FALL_SPEED: 820,
    COYOTE_TIME: 0.09,
    JUMP_BUFFER: 0.1,
    MAX_DT: 0.05,
    MIN_DT: 0.001
  }),
  GAMEPLAY: Object.freeze({
    DEFAULT_LIVES: 3,
    INVULN_DURATION: 1.45,
    SIPHON_INTERACT_RADIUS: 56,
    MAX_PARTICLES: 120
  }),
  PHASES: Object.freeze(['RED', 'AMBER', 'CYAN']),
  PHASE_COLORS: Object.freeze({
    RED: '#ff2a55',
    AMBER: '#ff9100',
    CYAN: '#00e5ff'
  }),
  STORAGE_KEYS: Object.freeze({
    PROGRESS: 'filament_clepsydra_progress_v1',
    MUTED: 'filament_clepsydra_muted_v1'
  })
});
