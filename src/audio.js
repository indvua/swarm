// Procedural Web Audio API sound engine with masterGain instant mute

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.unlocked = false;
    this.fan = null;
    this.fanTargetAgents = 0;
  }

  unlock() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.fanTargetAgents > 0 && !this.muted) {
      this.updateFanHum(this.fanTargetAgents);
    }
    return this.ctx;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      return this.unlock();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, type = 'square', duration = 0.05, vol = 0.06, slideTo = null, delay = 0) {
    const c = this.ensureCtx();
    if (!c || !this.masterGain || this.muted) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), t0);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // Ignore scheduling errors if audio context is interrupted
    }
  }

  playNoiseBurst(duration = 0.06, vol = 0.05, filterFreq = 900) {
    const c = this.ensureCtx();
    if (!c || !this.masterGain || this.muted) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * duration));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = c.createBufferSource();
      src.buffer = buf;

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.4;

      const gain = c.createGain();
      const t0 = c.currentTime;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(t0);
      src.stop(t0 + duration + 0.015);
    } catch {
      // Ignore audio interruption
    }
  }

  updateFanHum(agentCount) {
    this.fanTargetAgents = agentCount;
    if (this.muted || agentCount <= 0) {
      if (this.fan && this.ctx) {
        try {
          const now = this.ctx.currentTime;
          this.fan.gain.gain.cancelScheduledValues(now);
          this.fan.whineGain.gain.cancelScheduledValues(now);
          this.fan.gain.gain.setTargetAtTime(0, now, 0.05);
          this.fan.whineGain.gain.setTargetAtTime(0, now, 0.05);
        } catch {}
      }
      return;
    }
    const c = this.ensureCtx();
    if (!c || !this.masterGain) return;

    if (!this.fan) {
      try {
        const bufferSize = c.sampleRate * 2;
        const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = c.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 160;
        filter.Q.value = 2.8;

        const gain = c.createGain();
        gain.gain.value = 0;

        const whineOsc = c.createOscillator();
        whineOsc.type = 'sawtooth';
        whineOsc.frequency.value = 90;

        const whineFilter = c.createBiquadFilter();
        whineFilter.type = 'lowpass';
        whineFilter.frequency.value = 320;

        const whineGain = c.createGain();
        whineGain.gain.value = 0;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        whineOsc.connect(whineFilter);
        whineFilter.connect(whineGain);
        whineGain.connect(this.masterGain);

        noise.start();
        whineOsc.start();
        this.fan = { noise, filter, gain, whineOsc, whineFilter, whineGain };
      } catch {
        return;
      }
    }

    const ratio = Math.min(1, Math.log2(Math.max(1, agentCount)) / 7);
    const hotBoost = agentCount > 32 ? Math.min(1.5, (agentCount - 32) / 96) : 0;
    try {
      this.fan.filter.frequency.setTargetAtTime(160 + ratio * 520 + hotBoost * 360, c.currentTime, 0.25);
      this.fan.gain.gain.setTargetAtTime(0.012 + ratio * 0.045 + hotBoost * 0.025, c.currentTime, 0.25);
      this.fan.whineOsc.frequency.setTargetAtTime(85 + ratio * 95 + hotBoost * 90, c.currentTime, 0.3);
      this.fan.whineGain.gain.setTargetAtTime(hotBoost * 0.012, c.currentTime, 0.3);
    } catch {}
  }

  click() {
    this.playTone(620, 'square', 0.03, 0.045, 290);
  }

  snapOpen() {
    this.playTone(440, 'triangle', 0.045, 0.05, 660);
  }

  blip() {
    this.playTone(760 + Math.random() * 440, 'square', 0.024, 0.028);
  }

  morseBeep(isDash = false) {
    this.playTone(880, 'sine', isDash ? 0.14 : 0.055, 0.035);
  }

  error() {
    this.playTone(230, 'sawtooth', 0.16, 0.075, 190, 0);
    this.playTone(160, 'sawtooth', 0.22, 0.075, 130, 0.11);
  }

  winChord() {
    // Crisp Win98 promotion chord
    this.playTone(392.0, 'triangle', 0.22, 0.06, null, 0);
    this.playTone(493.88, 'triangle', 0.24, 0.06, null, 0.05);
    this.playTone(587.33, 'triangle', 0.28, 0.065, null, 0.1);
    this.playTone(783.99, 'triangle', 0.38, 0.07, null, 0.15);
  }

  bsodBoom() {
    this.playNoiseBurst(0.32, 0.11, 450);
    this.playTone(140, 'sawtooth', 0.35, 0.09, 55, 0);
    this.playTone(880, 'square', 0.14, 0.05, 220, 0.08);
  }

  outOfMemory() {
    this.playTone(260, 'sawtooth', 0.14, 0.08, 220, 0);
    this.playTone(195, 'sawtooth', 0.18, 0.085, 140, 0.12);
    this.playTone(110, 'sawtooth', 0.42, 0.095, 52, 0.26);
    this.playNoiseBurst(0.18, 0.06, 700);
  }

  tiboPager() {
    this.playTone(1046, 'square', 0.08, 0.055, null, 0);
    this.playTone(1318, 'square', 0.08, 0.055, null, 0.1);
    this.playTone(1046, 'square', 0.08, 0.055, null, 0.24);
    this.playTone(1568, 'square', 0.14, 0.06, null, 0.34);
  }

  chime() {
    this.playTone(523.25, 'triangle', 0.12, 0.07, null, 0);
    this.playTone(659.25, 'triangle', 0.12, 0.07, null, 0.08);
    this.playTone(783.99, 'triangle', 0.16, 0.08, null, 0.16);
    this.playTone(1046.5, 'triangle', 0.3, 0.085, null, 0.25);
  }

  thud(pitchOffset = 0) {
    const base = Math.max(75, 160 + pitchOffset);
    this.playTone(base, 'triangle', 0.12, 0.095, base * 0.45);
    this.playNoiseBurst(0.05, 0.04, 420);
  }

  shredSlam(stepIndex = 0) {
    const freq = Math.min(900, 190 + stepIndex * 34);
    this.playTone(freq, 'sawtooth', 0.1, 0.07, freq * 0.55);
    this.playNoiseBurst(0.045, 0.035, 1200);
  }

  crash() {
    this.playNoiseBurst(0.28, 0.09, 600);
    this.playTone(180, 'sawtooth', 0.32, 0.09, 48);
  }

  gravityFlip() {
    this.playTone(300, 'square', 0.14, 0.05, 760);
  }

  receiptPrint() {
    for (let i = 0; i < 6; i++) {
      this.playNoiseBurst(0.035, 0.025, 1800 + i * 160);
      this.playTone(420 + i * 60, 'triangle', 0.04, 0.03, null, i * 0.07);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        // Hard immediate mute/unmute on master bus so scheduled chimes & fan cut instantly
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, now);
      } catch {}
    }
    if (this.muted && this.fan && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.fan.gain.gain.cancelScheduledValues(now);
        this.fan.whineGain.gain.cancelScheduledValues(now);
        this.fan.gain.gain.setValueAtTime(0, now);
        this.fan.whineGain.gain.setValueAtTime(0, now);
      } catch {}
    } else if (!this.muted) {
      this.unlock();
      this.updateFanHum(this.fanTargetAgents);
    }
  }

  isMuted() {
    return this.muted;
  }
}

export const SoundFX = new SoundEngine();
