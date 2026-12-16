// audio.js — synthesized sound only (no files, no network). A soft music-box
// loop under the hunt, chimes that climb with the combo, and a low buzz for
// a wrong mark. Everything is created after the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  // A find: two-note chime, pitch climbing with the combo streak.
  found(combo) {
    const base = 660 * Math.pow(2, Math.min(combo, 10) / 12);
    this.tone(base, 0.34, 'sine', 0.24);
    this.tone(base * 1.5, 0.44, 'sine', 0.2, 0.07);
    this.tone(base * 2, 0.5, 'triangle', 0.1, 0.13);
  }

  wrong() {
    this.tone(196, 0.24, 'sawtooth', 0.1, 0, 147);
    this.tone(98, 0.28, 'square', 0.05, 0.02);
  }

  hint() {
    this.tone(1180, 0.5, 'sine', 0.14, 0, 1560);
    this.tone(1560, 0.6, 'sine', 0.1, 0.16);
  }

  tick() { this.tone(1046, 0.07, 'square', 0.045); }

  sceneClear(stars) {
    const notes = [523, 659, 784, 1046, 1318];
    notes.slice(0, 3 + stars).forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.2, i * 0.11));
  }

  atlasComplete() {
    [392, 523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
      this.tone(f, 0.7, 'triangle', 0.2, i * 0.14));
  }

  click() { this.tone(880, 0.08, 'triangle', 0.1); }

  // Gentle pentatonic music-box loop, quiet enough to think over.
  startMusic() {
    this.ensure();
    if (!this.ctx || this.musicTimer) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 2, 1, 2, -1];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const idx = pattern[this.step % pattern.length];
      this.step++;
      if (idx >= 0) this.tone(scale[idx], 1.15, 'sine', 0.045);
      if (this.step % 8 === 0) this.tone(261.63, 2.2, 'triangle', 0.035);
    }, 460);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
