// Core Game Engine for G1072: Filament Clepsydra
(() => {
  const CFG = window.GAME_CONFIG || {};
  const LOGICAL_W = CFG.CANVAS ? CFG.CANVAS.WIDTH : 1200;
  const LOGICAL_H = CFG.CANVAS ? CFG.CANVAS.HEIGHT : 680;
  const PHYS = CFG.PHYSICS || {};
  const GRAVITY = PHYS.GRAVITY ?? 1450;
  const MOVE_SPEED = PHYS.MOVE_SPEED ?? 290;
  const JUMP_VELOCITY = PHYS.JUMP_VELOCITY ?? -580;
  const MAX_FALL_SPEED = PHYS.MAX_FALL_SPEED ?? 820;
  const COYOTE_TIME = PHYS.COYOTE_TIME ?? 0.09;
  const JUMP_BUFFER_TIME = PHYS.JUMP_BUFFER ?? 0.1;
  const GAMEPLAY = CFG.GAMEPLAY || {};
  const DEFAULT_LIVES = GAMEPLAY.DEFAULT_LIVES ?? 3;
  const INVULN_DURATION = GAMEPLAY.INVULN_DURATION ?? 1.45;
  const SIPHON_RADIUS = GAMEPLAY.SIPHON_INTERACT_RADIUS ?? 56;
  const MAX_PARTICLES = GAMEPLAY.MAX_PARTICLES ?? 120;
  const PHASES = CFG.PHASES ? [...CFG.PHASES] : ['RED', 'AMBER', 'CYAN'];
  const PROGRESS_STORAGE_KEY = CFG.STORAGE_KEYS ? CFG.STORAGE_KEYS.PROGRESS : 'filament_clepsydra_progress_v1';

  const canvas = document.getElementById('game-canvas');
  const errorBannerEl = document.getElementById('error-banner');

  function showError(message) {
    if (errorBannerEl) {
      errorBannerEl.textContent = message;
      errorBannerEl.classList.remove('hidden');
    }
    console.error('[Filament Clepsydra]', message);
  }

  let renderer = null;
  try {
    renderer = new window.LabRenderer(canvas);
  } catch (err) {
    showError(`Graphics initialization failed: ${err.message}`);
    return;
  }

  // Screens
  const screens = {
    menu: document.getElementById('screen-menu'),
    howto: document.getElementById('screen-howto'),
    levels: document.getElementById('screen-levels'),
    pause: document.getElementById('screen-pause'),
    win: document.getElementById('screen-win'),
    gameover: document.getElementById('screen-gameover'),
    congrats: document.getElementById('screen-congrats')
  };

  const hudEl = document.getElementById('hud');
  const controlsBarEl = document.getElementById('controls-bar');
  const hudLevelEl = document.getElementById('hud-level');
  const hudLivesEl = document.getElementById('hud-lives');
  const hudTimerEl = document.getElementById('hud-timer');
  const hudBarrierDotEl = document.getElementById('hud-barrier-dot');
  const hudBarrierColorEl = document.getElementById('hud-barrier-color');
  const hudBarrierBarEl = document.getElementById('hud-barrier-bar');
  const hudVesselsEl = document.getElementById('hud-vessels');
  const hudProgressEl = document.getElementById('hud-progress');
  const hudObjectiveHintEl = document.getElementById('hud-objective-hint');
  const levelCardsEl = document.getElementById('level-cards');
  const winSummaryEl = document.getElementById('win-summary');
  const gameoverReasonEl = document.getElementById('gameover-reason');
  const congratsStatsEl = document.getElementById('congrats-stats');
  const btnMute = document.getElementById('btn-mute');

  let appMode = 'menu'; // menu | howto | levels | playing | paused | win | gameover | congrats
  let currentLevelIndex = 0;
  let completedLevels = new Set();
  let bestTimes = {};
  let runStats = {};
  let keys = new Set();
  let gameState = null;
  let lastFrameTime = performance.now();
  let menuClock = 0;
  let dripSoundTimer = 0;
  let hudLifeCells = [];
  let hudVesselRefs = [];
  const solidBuffer = [];
 
  function loadProgress() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.completed)) {
        completedLevels = new Set(parsed.completed);
      }
      if (parsed.bestTimes && typeof parsed.bestTimes === 'object') {
        bestTimes = parsed.bestTimes;
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function saveProgress() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify({
          completed: Array.from(completedLevels),
          bestTimes
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  loadProgress();

  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    const inGameplay = name === null || name === 'pause' || name === 'win' || name === 'gameover';
    hudEl.classList.toggle('hidden', !inGameplay);
    controlsBarEl.classList.toggle('hidden', !inGameplay);
  }

  function formatTime(sec) {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderLevelCards() {
    levelCardsEl.innerHTML = '';
    window.LEVELS.forEach((lvl, idx) => {
      const done = completedLevels.has(lvl.id);
      const best = bestTimes[lvl.id];
      const bestLabel = Number.isFinite(best) ? ` &nbsp;|&nbsp; Best: ${formatTime(best)} left` : '';
      const card = document.createElement('div');
      card.className = 'level-card';
      card.innerHTML = `
        <div>
          <div class="level-card-head">
            <span class="diff-pill ${lvl.diffClass}">${lvl.difficulty}</span>
            <span class="hud-label">${done ? '✓ CLEARED' : `CHAMBER 0${lvl.id}`}</span>
          </div>
          <h3>${lvl.name}</h3>
          <p>${lvl.description}</p>
        </div>
        <div>
          <div class="level-meta">
            Vessels: ${lvl.vessels.length} &nbsp;|&nbsp; Time: ${formatTime(lvl.timeLimit)} &nbsp;|&nbsp; Cycle: ${lvl.barrierCycle}s${bestLabel}
          </div>
          <button class="btn btn-primary" style="width:100%" type="button">Launch Level ${lvl.id}</button>
        </div>
      `;
      card.querySelector('button').addEventListener('click', () => {
        window.labAudio.init();
        startLevel(idx);
      });
      levelCardsEl.appendChild(card);
    });
  }

  function startLevel(index) {
    const safeIdx = window.LabValidator
      ? window.LabValidator.clampNumber(Math.floor(index), 0, window.LEVELS.length - 1, 0)
      : Math.max(0, Math.min(window.LEVELS.length - 1, index));
    currentLevelIndex = safeIdx;
    const lvl = window.LEVELS[safeIdx];
    if (window.LabValidator) {
      const levelErrors = window.LabValidator.validateLevel(lvl);
      if (levelErrors.length > 0) {
        console.error('Invalid level configuration:', levelErrors);
        return;
      }
    }
    keys.clear();

    const vessels = lvl.vessels.map((v) => ({
      ...v,
      level: v.initial,
      matched: Math.abs(v.initial - v.target) <= v.tolerance,
      filling: false,
      draining: false
    }));

    const siphons = lvl.siphons.map((s) => ({
      ...s,
      active: false
    }));

    const gates = lvl.gates.map((g) => ({
      ...g,
      open: false
    }));

    const drones = lvl.drones.map((d) => ({
      ...d,
      dir: 1
    }));

    const anodes = lvl.anodes.map((a) => ({
      ...a,
      state: 'cool'
    }));

    const vesselMap = {};
    const vesselSiphons = {};
    for (const v of vessels) {
      vesselMap[v.id] = v;
      vesselSiphons[v.id] = { fill: null, drain: null };
    }
    for (const sp of siphons) {
      if (vesselSiphons[sp.vesselId]) {
        vesselSiphons[sp.vesselId][sp.mode] = sp;
      }
    }

    gameState = {
      level: lvl,
      elapsed: 0,
      timeLeft: lvl.timeLimit,
      lives: DEFAULT_LIVES,
      maxLives: DEFAULT_LIVES,
      phaseIndex: 2, // Start on CYAN so player sees Phase Bar immediately
      phaseTimer: 0,
      currentPhase: PHASES[2],
      vessels,
      vesselMap,
      vesselSiphons,
      siphons,
      gates,
      exitGate: { ...lvl.exitGate, open: false },
      drones,
      anodes,
      particles: [],
      hoveredSiphonId: null,
      nearSiphonId: null,
      player: {
        x: lvl.spawn.x,
        y: lvl.spawn.y,
        w: 28,
        h: 44,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: false,
        coyoteTimer: 0,
        jumpBuffer: 0,
        invuln: 0,
        safeX: lvl.spawn.x,
        safeY: lvl.spawn.y
      }
    };

    buildHudVessels();
    updateHud();
    appMode = 'playing';
    showScreen(null);
  }

  function buildHudVessels() {
    hudLivesEl.innerHTML = '';
    hudLifeCells = [];
    for (let i = 0; i < gameState.maxLives; i++) {
      const cell = document.createElement('div');
      cell.className = 'life-cell';
      hudLivesEl.appendChild(cell);
      hudLifeCells.push(cell);
    }

    hudVesselsEl.innerHTML = '';
    hudVesselRefs = [];
    for (const v of gameState.vessels) {
      const chip = document.createElement('div');
      chip.className = 'vessel-chip';
      chip.id = `hud-vessel-${v.id}`;
      const bandLeft = Math.max(0, v.target - v.tolerance);
      const bandWidth = Math.min(100, v.target + v.tolerance) - bandLeft;
      chip.innerHTML = `
        <div class="vessel-chip-top">
          <span class="vessel-chip-name">${v.label}</span>
          <span class="vessel-chip-pct" id="hud-vpct-${v.id}">0%</span>
        </div>
        <div class="vessel-meter">
          <div class="vessel-meter-target" style="left:${bandLeft}%;width:${bandWidth}%"></div>
          <div class="vessel-meter-fill" id="hud-vfill-${v.id}" style="width:0%"></div>
        </div>
        <div class="vessel-chip-target">TARGET: ${v.target}% (±${v.tolerance}%)</div>
      `;
      hudVesselsEl.appendChild(chip);
      hudVesselRefs.push({
        vessel: v,
        chip,
        pctEl: chip.querySelector(`#hud-vpct-${v.id}`) || document.getElementById(`hud-vpct-${v.id}`),
        fillEl: chip.querySelector(`#hud-vfill-${v.id}`) || document.getElementById(`hud-vfill-${v.id}`)
      });
    }
  }

  function updateHud() {
    if (!gameState) return;
    const s = gameState;

    hudLevelEl.textContent = `LVL ${s.level.id} · ${s.level.difficulty}`;

    // Lives (class toggle only, no per-frame DOM reconstruction)
    for (let i = 0; i < hudLifeCells.length; i++) {
      hudLifeCells[i].classList.toggle('lost', i >= s.lives);
    }

    // Timer
    hudTimerEl.textContent = formatTime(s.timeLeft);
    hudTimerEl.classList.toggle('urgent', s.timeLeft <= 20);

    // Barrier Phase
    const phaseHex = renderer.getPhaseColor(s.currentPhase);
    hudBarrierColorEl.textContent = s.currentPhase;
    hudBarrierColorEl.style.color = phaseHex;
    hudBarrierDotEl.style.background = phaseHex;
    hudBarrierDotEl.style.boxShadow = `0 0 10px ${phaseHex}`;
    const pctRemaining = Math.max(0, 1 - s.phaseTimer / s.level.barrierCycle) * 100;
    hudBarrierBarEl.style.width = `${pctRemaining}%`;
    hudBarrierBarEl.style.background = phaseHex;

    // Vessels
    let matchedCount = 0;
    for (const ref of hudVesselRefs) {
      const v = ref.vessel;
      if (v.matched) matchedCount++;
      ref.chip.classList.toggle('matched', v.matched);
      if (ref.pctEl) ref.pctEl.textContent = `${Math.round(v.level)}%`;
      if (ref.fillEl) ref.fillEl.style.width = `${Math.max(0, Math.min(100, v.level))}%`;
    }

    // Progress
    const total = s.vessels.length;
    const exitReady = s.exitGate.open;
    hudProgressEl.textContent = `${matchedCount}/${total} · ${exitReady ? 'EXIT OPEN' : 'LOCKED'}`;
    hudProgressEl.style.color = exitReady ? '#2dff9b' : '#ffbe3b';
    hudObjectiveHintEl.textContent = exitReady
      ? 'Exit Gate Unlocked — Reach the glowing exit!'
      : 'Match all water vessel levels to unlock Exit Gate';
  }

  function toggleSiphon(siphon) {
    if (!gameState || appMode !== 'playing' || !siphon) return;
    siphon.active = !siphon.active;
    if (siphon.active) {
      // Turn off opposite mode on the same vessel for intuitive control
      for (const other of gameState.siphons) {
        if (other.id !== siphon.id && other.vesselId === siphon.vesselId) {
          other.active = false;
        }
      }
    }
    window.labAudio.playValve(siphon.active);
    spawnBurst(
      siphon.x + siphon.w / 2,
      siphon.y + siphon.h / 2,
      siphon.mode === 'fill' ? '#00e5ff' : '#ff9100',
      8
    );
  }

  function spawnBurst(x, y, color, count = 10) {
    if (!gameState) return;
    const pts = gameState.particles;
    for (let i = 0; i < count; i++) {
      if (pts.length >= MAX_PARTICLES) pts.shift();
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 110;
      pts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 2 + Math.random() * 2.2,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function getSolidColliders(s) {
    solidBuffer.length = 0;
    for (const plat of s.level.platforms) solidBuffer.push(plat);
    for (const g of s.gates) {
      if (!g.open) solidBuffer.push(g);
    }
    for (const b of s.level.barriers) {
      if (b.color !== s.currentPhase) solidBuffer.push(b);
    }
    return solidBuffer;
  }

  function damagePlayer(reasonFallback, respawnToSafe = false) {
    const s = gameState;
    const p = s.player;
    if (p.invuln > 0 && !respawnToSafe) return;

    s.lives = Math.max(0, s.lives - 1);
    p.invuln = INVULN_DURATION;
    window.labAudio.playHurt();
    spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ff2a55', 14);

    if (s.lives <= 0) {
      triggerGameOver(reasonFallback);
      return;
    }

    if (respawnToSafe) {
      p.x = p.safeX;
      p.y = p.safeY;
      p.vx = 0;
      p.vy = 0;
    } else {
      p.vy = -260;
      p.vx = -p.facing * 170;
    }
  }

  function triggerWin() {
    appMode = 'win';
    keys.clear();
    const lvl = gameState.level;
    const timeSaved = Math.ceil(gameState.timeLeft);
    completedLevels.add(lvl.id);
    if (!Number.isFinite(bestTimes[lvl.id]) || timeSaved > bestTimes[lvl.id]) {
      bestTimes[lvl.id] = timeSaved;
    }
    saveProgress();
    runStats[lvl.id] = {
      timeLeft: timeSaved,
      lives: gameState.lives
    };
    window.labAudio.playWin();

    if (currentLevelIndex >= window.LEVELS.length - 1) {
      appMode = 'congrats';
      const totalSaved = Object.values(runStats).reduce((acc, r) => acc + r.timeLeft, 0);
      congratsStatsEl.innerHTML = `
        <div class="stat-pill">CHAMBERS CLEARED: ${completedLevels.size} / 3</div>
        <div class="stat-pill">FINAL INTEGRITY: ${gameState.lives} / 3</div>
        <div class="stat-pill">COMBINED TIME BONUS: ${totalSaved}s</div>
      `;
      showScreen('congrats');
    } else {
      winSummaryEl.textContent = `${lvl.name} stabilized with ${formatTime(gameState.timeLeft)} remaining and ${gameState.lives}/${gameState.maxLives} integrity cells.`;
      showScreen('win');
    }
  }

  function triggerGameOver(reason) {
    appMode = 'gameover';
    keys.clear();
    window.labAudio.playGameOver();
    gameoverReasonEl.textContent = reason;
    showScreen('gameover');
  }

  function updateSimulation(dt) {
    const s = gameState;
    const p = s.player;
    s.elapsed += dt;

    // Timer
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      updateHud();
      triggerGameOver('Clepsydra stabilization timer expired.');
      return;
    }

    // Barrier phase cycle
    s.phaseTimer += dt;
    if (s.phaseTimer >= s.level.barrierCycle) {
      s.phaseTimer -= s.level.barrierCycle;
      s.phaseIndex = (s.phaseIndex + 1) % PHASES.length;
      s.currentPhase = PHASES[s.phaseIndex];
      window.labAudio.playPhaseSwitch();
    }

    // Water vessel physics
    let anyFilling = false;
    const vesselMap = s.vesselMap;
    for (const v of s.vessels) {
      const pair = s.vesselSiphons[v.id] || {};
      const fillSiphon = pair.fill && pair.fill.active ? pair.fill : null;
      const drainSiphon = pair.drain && pair.drain.active ? pair.drain : null;
      v.filling = Boolean(fillSiphon);
      v.draining = Boolean(drainSiphon);

      if (v.filling) anyFilling = true;

      let delta = 0;
      if (v.filling) delta += v.fillRate;
      if (v.draining) delta -= v.drainRate;
      if (v.leakRate && v.level > 0) delta -= v.leakRate;

      v.level = Math.max(0, Math.min(100, v.level + delta * dt));
      if (v.level >= 100 && fillSiphon) fillSiphon.active = false;
      if (v.level <= 0 && drainSiphon) drainSiphon.active = false;

      v.matched = Math.abs(v.level - v.target) <= v.tolerance;
    }

    if (anyFilling) {
      dripSoundTimer += dt;
      if (dripSoundTimer >= 0.45) {
        dripSoundTimer = 0;
        window.labAudio.playDrip();
      }
    } else {
      dripSoundTimer = 0.25;
    }

    // Gates & Exit Door
    for (const g of s.gates) {
      const wasOpen = g.open;
      g.open = g.requiresVessels.every((id) => vesselMap[id]?.matched);
      if (!wasOpen && g.open) {
        window.labAudio.playGateUnlock();
        spawnBurst(g.x + g.w / 2, g.y + g.h / 2, '#2dff9b', 16);
      }
    }
    const exitWasOpen = s.exitGate.open;
    s.exitGate.open = s.exitGate.requiresVessels.every((id) => vesselMap[id]?.matched);
    if (!exitWasOpen && s.exitGate.open) {
      window.labAudio.playGateUnlock();
      spawnBurst(s.exitGate.x + s.exitGate.w / 2, s.exitGate.y + s.exitGate.h / 2, '#2dff9b', 22);
    }

    // Player horizontal input
    const moveLeft = keys.has('ArrowLeft') || keys.has('KeyA');
    const moveRight = keys.has('ArrowRight') || keys.has('KeyD');
    if (moveLeft && !moveRight) {
      p.vx = -MOVE_SPEED;
      p.facing = -1;
    } else if (moveRight && !moveLeft) {
      p.vx = MOVE_SPEED;
      p.facing = 1;
    } else {
      p.vx *= Math.pow(0.0005, dt);
      if (Math.abs(p.vx) < 8) p.vx = 0;
    }

    // Jump buffering & Coyote time
    if (p.onGround) p.coyoteTimer = COYOTE_TIME;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VELOCITY;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBuffer = 0;
      window.labAudio.playJump();
      spawnBurst(p.x + p.w / 2, p.y + p.h, '#00e5ff', 6);
    }

    // Gravity
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

    // Push player safely out if a barrier just locked on top of them
    for (const b of s.level.barriers) {
      if (b.color !== s.currentPhase && rectsOverlap(p, b)) {
        const playerCenter = p.x + p.w / 2;
        const barrierCenter = b.x + b.w / 2;
        p.x = playerCenter < barrierCenter ? b.x - p.w - 1 : b.x + b.w + 1;
      }
    }

    const solids = getSolidColliders(s);

    // Move X & resolve collisions
    p.x += p.vx * dt;
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    } else if (p.x + p.w > LOGICAL_W) {
      p.x = LOGICAL_W - p.w;
      p.vx = 0;
    }

    for (const solid of solids) {
      if (rectsOverlap(p, solid)) {
        if (p.vx > 0) {
          p.x = solid.x - p.w;
        } else if (p.vx < 0) {
          p.x = solid.x + solid.w;
        }
        p.vx = 0;
      }
    }

    // Move Y & resolve collisions
    const wasOnGround = p.onGround;
    p.onGround = false;
    p.y += p.vy * dt;
    if (p.y < 0) {
      p.y = 0;
      p.vy = 0;
    }

    for (const solid of solids) {
      if (rectsOverlap(p, solid)) {
        if (p.vy > 0) {
          p.y = solid.y - p.h;
          p.vy = 0;
          p.onGround = true;
          // Save safe respawn anchor if standing on a static platform away from edge
          if (solid.w >= 80 && !solid.color && !solid.requiresVessels) {
            p.safeX = Math.max(solid.x + 8, Math.min(solid.x + solid.w - p.w - 8, p.x));
            p.safeY = solid.y - p.h - 2;
          }
          if (!wasOnGround) {
            spawnBurst(p.x + p.w / 2, p.y + p.h, '#ffbe3b', 4);
          }
        } else if (p.vy < 0) {
          p.y = solid.y + solid.h;
          p.vy = 0;
        }
      }
    }

    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    // Check nearby siphon for [E] prompt
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    let nearest = null;
    let nearestDist = SIPHON_RADIUS;
    for (const sp of s.siphons) {
      const scx = sp.x + sp.w / 2;
      const scy = sp.y + sp.h / 2;
      const dist = Math.hypot(pcx - scx, pcy - scy);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = sp;
      }
    }
    s.nearSiphonId = nearest ? nearest.id : null;

    // Update Moving Drones & check collision
    for (const d of s.drones) {
      d.x += d.dir * d.speed * dt;
      if (d.x >= d.maxX) {
        d.x = d.maxX;
        d.dir = -1;
      } else if (d.x <= d.minX) {
        d.x = d.minX;
        d.dir = 1;
      }
      const closestX = Math.max(p.x, Math.min(d.x, p.x + p.w));
      const closestY = Math.max(p.y, Math.min(d.y, p.y + p.h));
      if (Math.hypot(d.x - closestX, d.y - closestY) < d.r + 1) {
        damagePlayer('Struck by a patrolling cathode arc drone.');
        if (appMode !== 'playing') return;
      }
    }

    // Update Overheating Glass Anodes & check collision
    for (const a of s.anodes) {
      const { cool, warn, hot } = a.cycle;
      const total = cool + warn + hot;
      const phaseT = (s.elapsed + a.offset) % total;
      if (phaseT < cool) a.state = 'cool';
      else if (phaseT < cool + warn) a.state = 'warn';
      else a.state = 'hot';

      if (a.state === 'hot') {
        const hitBox = { x: a.x - 18, y: a.y - 16, w: 36, h: 42 };
        if (rectsOverlap(p, hitBox)) {
          damagePlayer('Burned by an overheating glass anode.');
          if (appMode !== 'playing') return;
        }
      }
    }

    // Check plasma hazard floor
    if (s.level.hazardFloorY && p.y + p.h >= s.level.hazardFloorY) {
      damagePlayer('Fell into the energized plasma trench.', true);
      if (appMode !== 'playing') return;
    }

    // Update particles
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    // Check Exit Gate win
    if (s.exitGate.open && rectsOverlap(p, s.exitGate)) {
      triggerWin();
      return;
    }

    updateHud();
  }

  // Convert mouse event to logical 1200x680 canvas coordinates (accounting for object-fit: contain)
  function getCanvasLogicalPos(evt) {
    if (!evt || typeof evt.clientX !== 'number' || typeof evt.clientY !== 'number') {
      return { x: -1, y: -1 };
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return { x: -1, y: -1 };
    }
    const targetRatio = LOGICAL_W / LOGICAL_H;
    const rectRatio = rect.width / rect.height;

    let drawW = rect.width;
    let drawH = rect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (rectRatio > targetRatio) {
      drawW = rect.height * targetRatio;
      offsetX = (rect.width - drawW) / 2;
    } else if (rectRatio < targetRatio) {
      drawH = rect.width / targetRatio;
      offsetY = (rect.height - drawH) / 2;
    }

    return {
      x: ((evt.clientX - rect.left - offsetX) / drawW) * LOGICAL_W,
      y: ((evt.clientY - rect.top - offsetY) / drawH) * LOGICAL_H
    };
  }

  function findSiphonAt(lx, ly) {
    if (!gameState || !Number.isFinite(lx) || !Number.isFinite(ly)) return null;
    if (lx < 0 || lx > LOGICAL_W || ly < 0 || ly > LOGICAL_H) return null;
    for (const s of gameState.siphons) {
      if (lx >= s.x - 6 && lx <= s.x + s.w + 6 && ly >= s.y - 12 && ly <= s.y + s.h + 6) {
        return s;
      }
    }
    return null;
  }

  // Mouse interactions on canvas
  canvas.addEventListener('mousemove', (evt) => {
    if (appMode !== 'playing' || !gameState) {
      canvas.style.cursor = 'default';
      return;
    }
    const { x, y } = getCanvasLogicalPos(evt);
    const hit = findSiphonAt(x, y);
    gameState.hoveredSiphonId = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (evt) => {
    if (appMode !== 'playing' || !gameState) return;
    window.labAudio.init();
    const { x, y } = getCanvasLogicalPos(evt);
    const hit = findSiphonAt(x, y);
    if (hit) {
      toggleSiphon(hit);
    }
  });

  // Keyboard controls
  window.addEventListener('keydown', (evt) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(evt.code)) {
      if (appMode === 'playing') evt.preventDefault();
    }

    if (evt.code === 'Escape') {
      if (appMode === 'playing') {
        appMode = 'paused';
        keys.clear();
        showScreen('pause');
      } else if (appMode === 'paused') {
        appMode = 'playing';
        showScreen(null);
      } else if (appMode === 'howto' || appMode === 'levels') {
        appMode = 'menu';
        showScreen('menu');
      }
      return;
    }

    if (appMode !== 'playing' || !gameState) return;
    window.labAudio.init();

    keys.add(evt.code);

    if (evt.code === 'Space' || evt.code === 'ArrowUp' || evt.code === 'KeyW') {
      gameState.player.jumpBuffer = 0.1;
    }

    if (evt.code === 'KeyE' && !evt.repeat) {
      if (gameState.nearSiphonId) {
        const s = gameState.siphons.find((item) => item.id === gameState.nearSiphonId);
        toggleSiphon(s);
      }
    }
  });

  window.addEventListener('keyup', (evt) => {
    keys.delete(evt.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
  });

  // UI Button Bindings
  document.getElementById('btn-play').addEventListener('click', () => {
    window.labAudio.init();
    startLevel(0);
  });

  document.getElementById('btn-howto').addEventListener('click', () => {
    appMode = 'howto';
    showScreen('howto');
  });

  document.getElementById('btn-howto-back').addEventListener('click', () => {
    appMode = 'menu';
    showScreen('menu');
  });

  document.getElementById('btn-levels').addEventListener('click', () => {
    renderLevelCards();
    appMode = 'levels';
    showScreen('levels');
  });

  document.getElementById('btn-levels-back').addEventListener('click', () => {
    appMode = 'menu';
    showScreen('menu');
  });

  document.getElementById('btn-pause').addEventListener('click', () => {
    if (appMode === 'playing') {
      appMode = 'paused';
      keys.clear();
      showScreen('pause');
    }
  });

  document.getElementById('btn-resume').addEventListener('click', () => {
    if (appMode === 'paused') {
      appMode = 'playing';
      showScreen(null);
    }
  });

  document.getElementById('btn-pause-restart').addEventListener('click', () => {
    startLevel(currentLevelIndex);
  });

  document.getElementById('btn-pause-levels').addEventListener('click', () => {
    renderLevelCards();
    appMode = 'levels';
    showScreen('levels');
  });

  document.getElementById('btn-pause-menu').addEventListener('click', () => {
    appMode = 'menu';
    showScreen('menu');
  });

  document.getElementById('btn-next-level').addEventListener('click', () => {
    if (currentLevelIndex + 1 < window.LEVELS.length) {
      startLevel(currentLevelIndex + 1);
    }
  });

  document.getElementById('btn-win-restart').addEventListener('click', () => {
    startLevel(currentLevelIndex);
  });

  document.getElementById('btn-win-menu').addEventListener('click', () => {
    appMode = 'menu';
    showScreen('menu');
  });

  document.getElementById('btn-retry').addEventListener('click', () => {
    startLevel(currentLevelIndex);
  });

  document.getElementById('btn-go-menu').addEventListener('click', () => {
    appMode = 'menu';
    showScreen('menu');
  });

  document.getElementById('btn-play-again').addEventListener('click', () => {
    runStats = {};
    startLevel(0);
  });

  document.getElementById('btn-congrats-levels').addEventListener('click', () => {
    renderLevelCards();
    appMode = 'levels';
    showScreen('levels');
  });

  document.getElementById('btn-congrats-menu').addEventListener('click', () => {
    appMode = 'menu';
    showScreen('menu');
  });

  btnMute.addEventListener('click', () => {
    const muted = window.labAudio.toggleMute();
    btnMute.textContent = muted ? '🔇' : '🔊';
  });

  // Main Animation Loop
  function frame(now) {
    try {
      const rawDt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const dt = Math.min(PHYS.MAX_DT ?? 0.05, Math.max(PHYS.MIN_DT ?? 0.001, rawDt));

      if (appMode === 'playing' && gameState) {
        updateSimulation(dt);
        if (gameState) renderer.renderGame(gameState);
      } else if (gameState && ['paused', 'win', 'gameover'].includes(appMode)) {
        renderer.renderGame(gameState);
      } else {
        menuClock += dt;
        renderer.renderMenuBackdrop(menuClock);
      }
    } catch (err) {
      appMode = 'paused';
      showError(`Simulation error: ${err.message}`);
      return;
    }

    requestAnimationFrame(frame);
  }

  if (window.LabValidator) {
    const validation = window.LabValidator.validateAllLevels(window.LEVELS);
    if (!validation.valid) {
      showError(`Level validation issue: ${validation.errors[0]}`);
    }
  }

  renderLevelCards();
  showScreen('menu');
  requestAnimationFrame(frame);
})();
