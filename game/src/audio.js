// audio.js — all sound is synthesized with WebAudio oscillators.
// No audio files, no network. Silently disabled until a first gesture.

export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    } catch {
      return false;
    }
    return true;
  }

  unlock() { this.ensure(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound is best-effort */ }
  }

  noise(dur, vol, lowpass) {
    if (!this.enabled || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t0);
    } catch { /* sound is best-effort */ }
  }

  punch() { this.noise(0.09, 0.5, 900); this.tone(160, 0.08, 'square', 0.25, 60); }
  kick() { this.noise(0.13, 0.55, 600); this.tone(110, 0.12, 'square', 0.3, 45); }
  block() { this.tone(320, 0.06, 'triangle', 0.25, 240); }
  special() { this.tone(300, 0.35, 'sawtooth', 0.2, 900); this.noise(0.3, 0.25, 2400); }
  hit() { this.noise(0.07, 0.4, 1400); }
  ko() { this.tone(70, 0.7, 'sine', 0.5, 30); this.noise(0.5, 0.5, 500); }
  bell() { this.tone(880, 0.5, 'sine', 0.3); this.tone(1320, 0.4, 'sine', 0.15); }
  click() { this.tone(660, 0.05, 'square', 0.15); }
}
