// Procedural Retro Arcade Sound Engine for Excite RAFA (Web Audio API)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.engineRunning = false;
    this.lastWarnTime = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(muted ? 0 : 0.04, this.ctx.currentTime, 0.05);
    }
  }

  startEngine() {
    this.init();
    if (!this.ctx || this.engineRunning) return;
    const now = this.ctx.currentTime;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.setValueAtTime(55, now);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(280, now);

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.setValueAtTime(this.muted ? 0 : 0.035, now);

    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();
    this.engineRunning = true;
  }

  stopEngine() {
    if (!this.engineRunning) return;
    try {
      this.engineOsc.stop();
      this.engineOsc.disconnect();
      this.engineFilter.disconnect();
      this.engineGain.disconnect();
    } catch (_) {
      // ignore if already stopped
    }
    this.engineOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineRunning = false;
  }

  updateEngine(speedRatio, isTurbo, isAirborne, sputter, lowOil) {
    if (!this.engineRunning || !this.ctx || !this.engineOsc) return;
    const now = this.ctx.currentTime;
    if (this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    let baseFreq = 48 + speedRatio * 125 + (isTurbo ? 38 : 0);
    if (isAirborne) baseFreq += 28;
    if (lowOil) baseFreq += Math.sin(now * 48) * 9; // metallic knock wobble

    const targetGain = sputter ? 0.008 : (0.03 + speedRatio * 0.035 + (isTurbo ? 0.015 : 0));
    this.engineOsc.frequency.setTargetAtTime(Math.max(35, baseFreq), now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(240 + speedRatio * 550 + (isTurbo ? 260 : 0), now, 0.05);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.03);
  }

  playTone(freq, duration, type = 'square', volume = 0.09, slideTo = null, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }

    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  playPickup(isSpecial = false) {
    if (isSpecial) {
      this.playTone(523.25, 0.09, 'square', 0.1, null, 0);
      this.playTone(659.25, 0.09, 'square', 0.1, null, 0.07);
      this.playTone(783.99, 0.09, 'square', 0.1, null, 0.14);
      this.playTone(1046.5, 0.22, 'triangle', 0.12, null, 0.21);
    } else {
      this.playTone(587.33, 0.07, 'square', 0.08, null, 0);
      this.playTone(880, 0.13, 'square', 0.08, null, 0.06);
    }
  }

  playJump() {
    this.playTone(220, 0.18, 'triangle', 0.08, 520, 0);
  }

  playPerfectLand() {
    this.playTone(440, 0.07, 'triangle', 0.07, null, 0);
    this.playTone(660, 0.11, 'triangle', 0.08, null, 0.06);
  }

  playCrash() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    // White noise burst + low thud
    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();

    this.playTone(130, 0.22, 'sawtooth', 0.12, 42, 0);
  }

  playBackfire() {
    this.playTone(160, 0.06, 'sawtooth', 0.08, 55, 0);
  }

  playWarningBeep() {
    const now = performance.now();
    if (now - this.lastWarnTime < 1100) return;
    this.lastWarnTime = now;
    this.playTone(880, 0.07, 'square', 0.045, null, 0);
    this.playTone(660, 0.07, 'square', 0.045, null, 0.09);
  }

  playBreakdown() {
    this.stopEngine();
    this.playTone(320, 0.16, 'sawtooth', 0.1, 240, 0);
    this.playTone(230, 0.18, 'sawtooth', 0.1, 150, 0.17);
    this.playTone(145, 0.4, 'sawtooth', 0.11, 55, 0.36);
  }

  playVictory() {
    this.stopEngine();
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.11, 0.22, 0.34, 0.50, 0.62];
    const durs = [0.1, 0.1, 0.1, 0.14, 0.1, 0.35];
    notes.forEach((n, i) => {
      this.playTone(n, durs[i], 'square', 0.09, null, times[i]);
    });
  }
}

window.soundEngine = new SoundEngine();
