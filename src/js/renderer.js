// Canvas Renderer for G1072: Filament Clepsydra
class LabRenderer {
  constructor(canvas) {
    const cfg = window.GAME_CONFIG || {};
    this.width = cfg.CANVAS ? cfg.CANVAS.WIDTH : 1200;
    this.height = cfg.CANVAS ? cfg.CANVAS.HEIGHT : 680;
    this.phaseColors = cfg.PHASE_COLORS || {
      RED: '#ff2a55',
      AMBER: '#ff9100',
      CYAN: '#00e5ff'
    };
    if (!canvas || typeof canvas.getContext !== 'function') {
      throw new Error('HTML5 Canvas element is unavailable.');
    }
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('2D rendering context could not be initialized.');
    }
    this.bgTubes = [
      { x: 130, y: 90, w: 66, h: 420, phase: 0.2 },
      { x: 405, y: 60, w: 80, h: 470, phase: 1.4 },
      { x: 740, y: 75, w: 72, h: 440, phase: 2.5 },
      { x: 1030, y: 85, w: 76, h: 430, phase: 3.9 }
    ];
    this.motes = Array.from({ length: 38 }, (_, i) => ({
      x: (i * 197) % this.width,
      y: (i * 113) % this.height,
      r: 1.1 + (i % 3) * 0.7,
      vy: -8 - (i % 5) * 4,
      hue: i % 2 === 0 ? '#ffbe3b' : '#00e5ff',
      alpha: 0.2 + (i % 4) * 0.1
    }));
  }

  getPhaseColor(phaseName) {
    return this.phaseColors[phaseName] || this.phaseColors.CYAN;
  }

  drawCenteredLabel(ctx, text, cx, y, color, sizePx = 10) {
    ctx.font = `700 ${sizePx}px "Share Tech Mono", Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(text, cx, y);
  }

  renderMenuBackdrop(time) {
    const ctx = this.ctx;
    this.drawBackground(ctx, time);
    // Draw a decorative silhouette clepsydra on the backdrop
    ctx.save();
    ctx.globalAlpha = 0.35;
    this.drawVessel(ctx, {
      id: 'BG',
      label: 'CLEPSYDRA',
      x: 565,
      y: 165,
      w: 70,
      h: 260,
      level: 50 + Math.sin(time * 0.9) * 20,
      target: 65,
      tolerance: 10,
      matched: false,
      filling: true,
      draining: false
    }, time);
    ctx.restore();
  }

  renderGame(state) {
    const ctx = this.ctx;
    const t = state.elapsed;

    this.drawBackground(ctx, t);

    if (state.level.hazardFloorY) {
      this.drawHazardFloor(ctx, state.level.hazardFloorY, t);
    }

    // Draw conduit pipes connecting siphons to vessels
    this.drawConduits(ctx, state, t);

    // Draw glass vessels in midground
    for (const v of state.vessels) {
      this.drawVessel(ctx, v, t);
    }

    // Draw platforms
    for (const p of state.level.platforms) {
      this.drawPlatform(ctx, p);
    }

    // Draw gates & exit door
    for (const g of state.gates) {
      this.drawGate(ctx, g, t);
    }
    this.drawExitGate(ctx, state.exitGate, t);

    // Draw color barriers
    for (const b of state.level.barriers) {
      this.drawBarrier(ctx, b, state.currentPhase, t);
    }

    // Draw clickable siphon valves
    for (const s of state.siphons) {
      this.drawSiphon(ctx, s, state.hoveredSiphonId === s.id, state.nearSiphonId === s.id, t);
    }

    // Draw anodes & drones
    for (const a of state.anodes) {
      this.drawAnode(ctx, a, t);
    }
    for (const d of state.drones) {
      this.drawDrone(ctx, d, t);
    }

    // Draw droplets & particles
    this.drawParticles(ctx, state.particles);

    // Draw player
    this.drawPlayer(ctx, state.player, t);
  }

  drawBackground(ctx, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, 680);
    grad.addColorStop(0, '#040814');
    grad.addColorStop(0.55, '#09132b');
    grad.addColorStop(1, '#050916');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 680);

    // Subtle scientific grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= 1200; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 680);
    }
    for (let y = 0; y <= 680; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(1200, y);
    }
    ctx.stroke();

    // Background vacuum tubes with glowing tungsten filaments
    for (const tube of this.bgTubes) {
      const pulse = 0.55 + 0.25 * Math.sin(t * 1.8 + tube.phase);
      ctx.save();
      // Outer glass body
      ctx.fillStyle = 'rgba(12, 26, 58, 0.28)';
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tube.x, tube.y, tube.w, tube.h, tube.w / 2);
      ctx.fill();
      ctx.stroke();

      // Metal endcap base
      ctx.fillStyle = 'rgba(28, 42, 74, 0.65)';
      ctx.fillRect(tube.x - 4, tube.y + tube.h - 24, tube.w + 8, 28);

      // Tungsten filament coil inside
      const cx = tube.x + tube.w / 2;
      const topY = tube.y + 46;
      const botY = tube.y + tube.h - 36;
      ctx.strokeStyle = `rgba(255, 190, 59, ${0.28 * pulse})`;
      ctx.shadowColor = '#ffbe3b';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 10, botY);
      for (let y = botY; y >= topY; y -= 18) {
        const dir = ((botY - y) / 18) % 2 === 0 ? 1 : -1;
        ctx.lineTo(cx + dir * 12, y - 9);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Floating ambient particles
    for (const m of this.motes) {
      const y = ((m.y + t * m.vy) % 680 + 680) % 680;
      ctx.fillStyle = m.hue;
      ctx.globalAlpha = m.alpha;
      ctx.beginPath();
      ctx.arc(m.x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawHazardFloor(ctx, y, t) {
    ctx.save();
    const g = ctx.createLinearGradient(0, y, 0, 680);
    g.addColorStop(0, 'rgba(255, 42, 85, 0.8)');
    g.addColorStop(0.5, 'rgba(255, 90, 20, 0.45)');
    g.addColorStop(1, 'rgba(40, 6, 16, 0.95)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 1200, 680 - y);

    // Plasma surface wave
    ctx.strokeStyle = '#ff9100';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ff2a55';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    for (let x = 0; x <= 1200; x += 20) {
      const wy = y + Math.sin(x * 0.04 + t * 5) * 3;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawConduits(ctx, state, t) {
    ctx.save();
    for (const s of state.siphons) {
      const v = state.vessels.find((item) => item.id === s.vesselId);
      if (!v) continue;

      const sx = s.x + s.w / 2;
      const sy = s.y + 8;
      const vx = v.x + v.w / 2;
      const vy = s.mode === 'fill' ? v.y - 10 : v.y + v.h + 10;
      const midY = s.mode === 'fill' ? Math.min(sy, vy) - 18 : Math.max(sy, vy) + 14;

      ctx.strokeStyle = s.active
        ? s.mode === 'fill'
          ? 'rgba(0, 229, 255, 0.65)'
          : 'rgba(255, 145, 0, 0.65)'
        : 'rgba(110, 145, 195, 0.2)';
      ctx.lineWidth = s.active ? 3.5 : 2;
      ctx.setLineDash(s.active ? [8, 6] : []);
      ctx.lineDashOffset = s.active ? -t * 45 : 0;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, midY);
      ctx.lineTo(vx, midY);
      ctx.lineTo(vx, vy);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawVessel(ctx, v, t) {
    ctx.save();
    const { x, y, w, h, level, target, tolerance, matched, filling, draining } = v;

    // Drip nozzle above vessel
    ctx.fillStyle = '#314975';
    ctx.fillRect(x + w / 2 - 7, y - 16, 14, 16);
    if (filling) {
      ctx.fillStyle = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 10;
      for (let i = 0; i < 3; i++) {
        const prog = ((t * 1.9 + i * 0.33) % 1);
        const waterTop = y + h - (h * level) / 100;
        const dy = y + prog * Math.max(12, waterTop - y);
        ctx.beginPath();
        ctx.ellipse(x + w / 2, dy, 3, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    // Drain stream below vessel
    if (draining && level > 0.5) {
      ctx.strokeStyle = 'rgba(255, 145, 0, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h + 10);
      ctx.lineTo(x + w / 2, y + h + 28 + Math.sin(t * 24) * 3);
      ctx.stroke();
    }

    // Vessel interior backdrop
    ctx.fillStyle = 'rgba(7, 15, 34, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();

    // Target zone band
    const bandTop = y + h - (h * Math.min(100, target + tolerance)) / 100;
    const bandBot = y + h - (h * Math.max(0, target - tolerance)) / 100;
    ctx.fillStyle = matched ? 'rgba(45, 255, 155, 0.22)' : 'rgba(255, 190, 59, 0.16)';
    ctx.fillRect(x + 2, bandTop, w - 4, bandBot - bandTop);

    // Clip to glass interior for water
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 6);
    ctx.clip();

    const fillH = (h * Math.max(0, Math.min(100, level))) / 100;
    const surfaceY = y + h - fillH;

    if (fillH > 1) {
      const waterGrad = ctx.createLinearGradient(0, surfaceY, 0, y + h);
      if (matched) {
        waterGrad.addColorStop(0, 'rgba(45, 255, 155, 0.82)');
        waterGrad.addColorStop(1, 'rgba(0, 175, 190, 0.92)');
      } else {
        waterGrad.addColorStop(0, 'rgba(0, 229, 255, 0.78)');
        waterGrad.addColorStop(1, 'rgba(0, 102, 204, 0.9)');
      }
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, surfaceY);
      for (let px = 0; px <= w; px += 6) {
        const wave = Math.sin(px * 0.15 + t * 4.5) * (filling || draining ? 2.6 : 1.2);
        ctx.lineTo(x + px, surfaceY + wave);
      }
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();

      // Tungsten heater coil glow at bottom of vessel
      ctx.strokeStyle = 'rgba(255, 190, 59, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + h - 8);
      for (let bx = x + 10; bx <= x + w - 10; bx += 8) {
        ctx.lineTo(bx + 4, y + h - 14);
        ctx.lineTo(bx + 8, y + h - 8);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Target line marker
    const targetY = y + h - (h * target) / 100;
    ctx.strokeStyle = matched ? '#2dff9b' : '#ffbe3b';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x - 4, targetY);
    ctx.lineTo(x + w + 4, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Graduated tick marks
    ctx.strokeStyle = 'rgba(200, 225, 255, 0.35)';
    ctx.lineWidth = 1;
    for (let pct = 20; pct <= 80; pct += 20) {
      const ty = y + h - (h * pct) / 100;
      ctx.beginPath();
      ctx.moveTo(x + 3, ty);
      ctx.lineTo(x + 12, ty);
      ctx.stroke();
    }

    // Outer glass frame & specular gleam
    ctx.strokeStyle = matched ? '#2dff9b' : 'rgba(0, 229, 255, 0.72)';
    ctx.lineWidth = matched ? 2.6 : 2;
    if (matched) {
      ctx.shadowColor = '#2dff9b';
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Glass specular reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x + 6, y + 8, 6, h - 16);

    // Metallic top & bottom caps
    ctx.fillStyle = '#25385c';
    ctx.fillRect(x - 4, y - 4, w + 8, 8);
    ctx.fillRect(x - 4, y + h - 2, w + 8, 10);

    // Labels above & below
    ctx.font = '700 12px "Share Tech Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = matched ? '#2dff9b' : '#ffbe3b';
    ctx.fillText(`${v.label}: ${Math.round(level)}%`, x + w / 2, y - 22);
    ctx.font = '11px "Share Tech Mono", Consolas, monospace';
    ctx.fillStyle = '#a8c2ea';
    ctx.fillText(`TARGET ${target}%`, x + w / 2, y + h + 22);

    ctx.restore();
  }

  drawPlatform(ctx, p) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    grad.addColorStop(0, '#182b52');
    grad.addColorStop(1, '#091228');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 4);
    ctx.fill();

    // Glowing top deck strip
    ctx.fillStyle = 'rgba(0, 229, 255, 0.75)';
    ctx.fillRect(p.x + 2, p.y, p.w - 4, 3);

    // Subtle tungsten under-trim
    ctx.strokeStyle = 'rgba(255, 190, 59, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);

    // Rivets
    ctx.fillStyle = 'rgba(147, 167, 204, 0.45)';
    for (let rx = p.x + 14; rx < p.x + p.w - 10; rx += 38) {
      ctx.beginPath();
      ctx.arc(rx, p.y + Math.min(10, p.h / 2 + 1), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSiphon(ctx, s, isHovered, isNear, t) {
    ctx.save();
    const isFill = s.mode === 'fill';
    const accent = isFill ? '#00e5ff' : '#ff9100';

    // Console housing
    ctx.fillStyle = s.active ? (isFill ? 'rgba(0, 62, 92, 0.92)' : 'rgba(82, 42, 6, 0.92)') : 'rgba(13, 25, 52, 0.94)';
    ctx.strokeStyle = isHovered || isNear ? '#ffbe3b' : accent;
    ctx.lineWidth = isHovered || isNear ? 2.5 : 1.6;
    if (s.active || isHovered) {
      ctx.shadowColor = isHovered ? '#ffbe3b' : accent;
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.roundRect(s.x, s.y, s.w, s.h, 7);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Valve wheel / icon
    const cx = s.x + s.w / 2;
    const cy = s.y + 15;
    ctx.save();
    ctx.translate(cx, cy);
    if (s.active) {
      ctx.rotate(t * (isFill ? 3.5 : -3.5));
    }
    ctx.strokeStyle = s.active ? '#ffffff' : accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 8);
    ctx.stroke();
    ctx.restore();

    // Status text inside switch
    this.drawCenteredLabel(ctx, s.active ? 'ON' : 'OFF', cx, s.y + s.h - 6, s.active ? '#2dff9b' : '#b7cbe8', 9);

    // Label & interaction prompt above
    this.drawCenteredLabel(ctx, s.label, cx, s.y - 6, accent, 10);

    if (isNear || isHovered) {
      ctx.fillStyle = 'rgba(5, 12, 28, 0.9)';
      ctx.strokeStyle = '#ffbe3b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - 38, s.y - 34, 76, 17, 5);
      ctx.fill();
      ctx.stroke();
      this.drawCenteredLabel(ctx, isNear ? 'E / CLICK' : 'CLICK', cx, s.y - 22, '#ffbe3b', 10);
    }

    ctx.restore();
  }

  drawGate(ctx, g, t) {
    ctx.save();
    const open = g.open;
    const slideOffset = open ? g.h - 14 : 0;

    // Frame
    ctx.strokeStyle = open ? '#2dff9b' : '#ffbe3b';
    ctx.lineWidth = 2;
    ctx.strokeRect(g.x, g.y, g.w, g.h);

    // Sliding metallic blast door
    const doorH = Math.max(14, g.h - slideOffset);
    const grad = ctx.createLinearGradient(g.x, g.y, g.x + g.w, g.y);
    grad.addColorStop(0, '#2a3d66');
    grad.addColorStop(0.5, '#466199');
    grad.addColorStop(1, '#233459');
    ctx.fillStyle = grad;
    ctx.fillRect(g.x + 2, g.y + 2, g.w - 4, doorH - 4);

    // Lock stripe
    ctx.fillStyle = open ? '#2dff9b' : '#ff2a55';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.fillRect(g.x + g.w / 2 - 2, g.y + 6, 4, Math.max(6, doorH - 12));
    ctx.shadowBlur = 0;

    // Label
    this.drawCenteredLabel(ctx, open ? `${g.label} OPEN` : `${g.label}`, g.x + g.w / 2, g.y - 7, open ? '#2dff9b' : '#ffbe3b', 10);
    ctx.restore();
  }

  drawExitGate(ctx, gate, t) {
    ctx.save();
    const { x, y, w, h, open } = gate;

    // Outer airlock arch
    ctx.fillStyle = '#111d38';
    ctx.strokeStyle = open ? '#2dff9b' : '#ff9100';
    ctx.lineWidth = 3;
    if (open) {
      ctx.shadowColor = '#2dff9b';
      ctx.shadowBlur = 18;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [14, 14, 4, 4]);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (open) {
      // Glowing portal interior
      const portalGrad = ctx.createRadialGradient(
        x + w / 2,
        y + h / 2,
        4,
        x + w / 2,
        y + h / 2,
        h * 0.65
      );
      portalGrad.addColorStop(0, '#eafff5');
      portalGrad.addColorStop(0.45, '#2dff9b');
      portalGrad.addColorStop(1, 'rgba(0, 229, 255, 0.25)');
      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 6, w - 12, h - 10, [10, 10, 2, 2]);
      ctx.fill();

      // Rotating inner energy ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 13 + Math.sin(t * 5) * 2, t * 2, t * 2 + Math.PI * 1.4);
      ctx.stroke();
    } else {
      // Closed blast shutters
      ctx.fillStyle = '#1d2d4f';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 10);
      ctx.strokeStyle = 'rgba(255, 42, 85, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 18);
      ctx.lineTo(x + w - 12, y + h - 18);
      ctx.moveTo(x + w - 12, y + 18);
      ctx.lineTo(x + 12, y + h - 18);
      ctx.stroke();
    }

    this.drawCenteredLabel(ctx, open ? 'EXIT OPEN' : 'EXIT LOCKED', x + w / 2, y - 9, open ? '#2dff9b' : '#ff9100', 11);
    ctx.restore();
  }

  drawBarrier(ctx, b, currentPhase, t) {
    ctx.save();
    const isOpen = b.color === currentPhase;
    const hex = this.getPhaseColor(b.color);

    // Top & bottom emitter caps
    ctx.fillStyle = '#1d2b4c';
    ctx.strokeStyle = hex;
    ctx.lineWidth = 1.5;
    ctx.fillRect(b.x - 3, b.y - 6, b.w + 6, 8);
    ctx.strokeRect(b.x - 3, b.y - 6, b.w + 6, 8);
    ctx.fillRect(b.x - 3, b.y + b.h - 2, b.w + 6, 8);
    ctx.strokeRect(b.x - 3, b.y + b.h - 2, b.w + 6, 8);

    if (isOpen) {
      // Passable dashed phase outline
      ctx.strokeStyle = hex;
      ctx.globalAlpha = 0.38;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8);
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.9;
      this.drawCenteredLabel(ctx, 'OPEN', b.x + b.w / 2, b.y - 12, hex, 10);
    } else {
      // Active solid energy beam
      ctx.fillStyle = hex;
      ctx.globalAlpha = 0.34 + 0.12 * Math.sin(t * 14);
      ctx.shadowColor = hex;
      ctx.shadowBlur = 16;
      ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);

      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const cx = b.x + b.w / 2;
      ctx.moveTo(cx, b.y + 4);
      for (let py = b.y + 16; py < b.y + b.h - 4; py += 14) {
        ctx.lineTo(cx + Math.sin(py * 0.4 + t * 22) * 5, py);
      }
      ctx.lineTo(cx, b.y + b.h - 4);
      ctx.stroke();

      ctx.shadowBlur = 0;
      this.drawCenteredLabel(ctx, b.color, cx, b.y - 12, hex, 10);
    }
    ctx.restore();
  }

  drawAnode(ctx, a, t) {
    ctx.save();
    const { x, y, state } = a;

    // Heat danger aura when hot or warning
    if (state === 'hot') {
      const r = 34 + Math.sin(t * 18) * 4;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, 'rgba(255, 255, 220, 0.9)');
      g.addColorStop(0.4, 'rgba(255, 42, 85, 0.72)');
      g.addColorStop(1, 'rgba(255, 42, 85, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (state === 'warn') {
      const r = 24 + Math.sin(t * 14) * 3;
      ctx.fillStyle = 'rgba(255, 145, 0, 0.28)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Metallic base
    ctx.fillStyle = '#253352';
    ctx.fillRect(x - 14, y + 18, 28, 10);

    // Glass dome
    ctx.fillStyle =
      state === 'hot'
        ? 'rgba(255, 60, 90, 0.55)'
        : state === 'warn'
        ? 'rgba(255, 165, 30, 0.4)'
        : 'rgba(120, 175, 235, 0.2)';
    ctx.strokeStyle = state === 'hot' ? '#ff2a55' : state === 'warn' ? '#ff9100' : '#78a5d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 4, 14, Math.PI, 0);
    ctx.lineTo(x + 14, y + 18);
    ctx.lineTo(x - 14, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner tungsten filament
    ctx.strokeStyle = state === 'hot' ? '#ffffff' : state === 'warn' ? '#ffbe3b' : '#8a6b32';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 16);
    ctx.lineTo(x - 4, y + 2);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x + 4, y + 2);
    ctx.lineTo(x + 6, y + 16);
    ctx.stroke();

    // Warning label
    if (state === 'warn' || state === 'hot') {
      ctx.font = '700 10px "Share Tech Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = state === 'hot' ? '#ff5c7c' : '#ffbe3b';
      ctx.fillText(state === 'hot' ? 'OVERHEAT!' : 'HEATING', x, y - 20);
    }
    ctx.restore();
  }

  drawDrone(ctx, d, t) {
    ctx.save();
    // Patrol track line
    ctx.strokeStyle = 'rgba(255, 42, 85, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(d.minX, d.y);
    ctx.lineTo(d.maxX, d.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Outer plasma glow
    ctx.fillStyle = 'rgba(255, 42, 85, 0.28)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r + 7 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
    ctx.fill();

    // Core sphere
    ctx.fillStyle = '#182444';
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spinning cathode prongs
    ctx.translate(d.x, d.y);
    ctx.rotate(t * 6);
    ctx.strokeStyle = '#ffbe3b';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(d.r + 3, 0);
      ctx.stroke();
    }

    // Center eye
    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, particles) {
    ctx.save();
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPlayer(ctx, p, t) {
    if (p.invuln > 0 && Math.floor(t * 18) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.4;
      this.drawPlayerBody(ctx, p, t);
      ctx.restore();
      return;
    }
    this.drawPlayerBody(ctx, p, t);
  }

  drawPlayerBody(ctx, p, t) {
    ctx.save();
    const cx = p.x + p.w / 2;
    const bottom = p.y + p.h;
    ctx.translate(cx, bottom);
    ctx.scale(p.facing, 1);

    const moving = Math.abs(p.vx) > 20 && p.onGround;
    const stride = moving ? Math.sin(t * 16) * 6 : 0;
    const bob = moving ? Math.abs(Math.cos(t * 16)) * 2 : Math.sin(t * 3) * 0.8;

    // Legs
    ctx.strokeStyle = '#7ba7e0';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (!p.onGround) {
      // Jumping pose
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-8, -3);
      ctx.moveTo(4, -14);
      ctx.lineTo(8, -6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-4 + stride, -2);
      ctx.moveTo(4, -14);
      ctx.lineTo(4 - stride, -2);
      ctx.stroke();
    }

    // Tungsten backpack canister
    ctx.fillStyle = '#253961';
    ctx.strokeStyle = '#ffbe3b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-13, -32 - bob, 7, 16, 3);
    ctx.fill();
    ctx.stroke();

    // Glowing tungsten core in pack
    ctx.fillStyle = '#ffbe3b';
    ctx.shadowColor = '#ffbe3b';
    ctx.shadowBlur = 8;
    ctx.fillRect(-11, -28 - bob, 3, 8);
    ctx.shadowBlur = 0;

    // Torso suit
    ctx.fillStyle = '#1b2c4e';
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-8, -33 - bob, 16, 20, 5);
    ctx.fill();
    ctx.stroke();

    // Head / Vacuum Helmet
    ctx.fillStyle = '#233863';
    ctx.strokeStyle = '#7fd8ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-8, -45 - bob, 16, 13, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing Cyan-Gold Visor
    ctx.fillStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(0, -42 - bob, 8, 6, 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Antenna tip
    ctx.strokeStyle = '#ffbe3b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2, -45 - bob);
    ctx.lineTo(-2, -50 - bob);
    ctx.stroke();
    ctx.fillStyle = '#ffbe3b';
    ctx.beginPath();
    ctx.arc(-2, -51 - bob, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

window.LabRenderer = LabRenderer;
