// Input and Level Schema Validation Utilities for Filament Clepsydra
(function () {
  function clampNumber(value, min, max, fallback = min) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
    return Math.max(min, Math.min(max, value));
  }

  function isFinitePoint(pt) {
    return (
      pt &&
      typeof pt.x === 'number' &&
      typeof pt.y === 'number' &&
      Number.isFinite(pt.x) &&
      Number.isFinite(pt.y)
    );
  }

  function validateLevel(level) {
    const errors = [];
    if (!level || typeof level !== 'object') {
      return ['Level entry must be an object'];
    }
    if (typeof level.id !== 'number') errors.push('Level missing numeric id');
    if (typeof level.name !== 'string' || !level.name.trim()) {
      errors.push(`Level ${level.id}: missing name`);
    }
    if (typeof level.timeLimit !== 'number' || level.timeLimit <= 0) {
      errors.push(`Level ${level.id}: timeLimit must be positive`);
    }
    if (typeof level.barrierCycle !== 'number' || level.barrierCycle <= 0) {
      errors.push(`Level ${level.id}: barrierCycle must be positive`);
    }
    if (!isFinitePoint(level.spawn)) {
      errors.push(`Level ${level.id}: invalid spawn point`);
    }
    if (!Array.isArray(level.platforms) || level.platforms.length === 0) {
      errors.push(`Level ${level.id}: platforms array must be non-empty`);
    }
    if (!Array.isArray(level.vessels) || level.vessels.length === 0) {
      errors.push(`Level ${level.id}: vessels array must be non-empty`);
    } else {
      const vesselIds = new Set();
      for (const v of level.vessels) {
        if (!v.id) errors.push(`Level ${level.id}: vessel missing id`);
        vesselIds.add(v.id);
        if (v.target < 0 || v.target > 100) {
          errors.push(`Level ${level.id}: vessel ${v.id} target out of 0-100 range`);
        }
      }
      for (const s of level.siphons || []) {
        if (!vesselIds.has(s.vesselId)) {
          errors.push(`Level ${level.id}: siphon ${s.id} references unknown vessel ${s.vesselId}`);
        }
      }
    }
    if (!level.exitGate || !isFinitePoint(level.exitGate)) {
      errors.push(`Level ${level.id}: invalid exitGate`);
    }
    return errors;
  }

  function validateAllLevels(levels) {
    if (!Array.isArray(levels) || levels.length === 0) {
      return { valid: false, errors: ['LEVELS array is missing or empty'] };
    }
    const allErrors = [];
    for (const lvl of levels) {
      allErrors.push(...validateLevel(lvl));
    }
    return { valid: allErrors.length === 0, errors: allErrors };
  }

  window.LabValidator = Object.freeze({
    clampNumber,
    isFinitePoint,
    validateLevel,
    validateAllLevels
  });
})();
