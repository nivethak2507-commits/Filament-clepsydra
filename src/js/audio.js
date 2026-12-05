// Procedural Web Audio API synthesizer for Filament Clepsydra
class LabAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    try {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', volume = 0.1, slideTo = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Fail gracefully if audio hardware or scheduling is unavailable
    }
  }

  playJump() {
    this.playTone(220, 0.14, 'triangle', 0.09, 460);
  }

  playValve(active) {
    if (active) {
      this.playTone(520, 0.09, 'sine', 0.1, 780);
    } else {
      this.playTone(460, 0.09, 'sine', 0.08, 280);
    }
  }

  playDrip() {
    this.playTone(980, 0.045, 'sine', 0.03, 620);
  }

  playGateUnlock() {
    this.playTone(440, 0.16, 'triangle', 0.1, 660);
    setTimeout(() => this.playTone(660, 0.24, 'triangle', 0.1, 880), 90);
  }

  playHurt() {
    this.playTone(170, 0.24, 'sawtooth', 0.11, 70);
  }

  playPhaseSwitch() {
    this.playTone(340, 0.06, 'sine', 0.035, 420);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.1), idx * 105);
    });
  }

  playGameOver() {
    const notes = [330, 277.18, 220, 164.81];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, 'sawtooth', 0.08), idx * 130);
    });
  }
}

window.labAudio = new LabAudio();
