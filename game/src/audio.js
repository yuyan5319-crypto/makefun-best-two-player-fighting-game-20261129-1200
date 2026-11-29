// audio.js — all sound is synthesized with WebAudio oscillators, so the
// game ships no audio files and makes no network request. Sounds are
// created lazily on the first user gesture (browsers block audio before it).

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** A short shaped tone: frequency slide, waveform, volume and length. */
  blip(freqFrom, freqTo, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  /** Filtered noise burst for impacts and whooshes. */
  noise(duration, volume, cutoff) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  }

  swing() { this.noise(0.09, 0.10, 2600); }
  hit() { this.blip(190, 60, 0.12, 'square', 0.22); this.noise(0.10, 0.20, 1400); }
  heavyHit() { this.blip(120, 38, 0.2, 'square', 0.30); this.noise(0.16, 0.26, 900); }
  block() { this.blip(720, 520, 0.06, 'triangle', 0.16); }
  jump() { this.blip(280, 520, 0.12, 'sine', 0.10); }
  fireball() { this.blip(420, 140, 0.22, 'sawtooth', 0.14); this.noise(0.18, 0.10, 1800); }
  ko() { this.blip(90, 28, 0.55, 'square', 0.34); this.noise(0.5, 0.30, 600); }
  roundStart() { this.blip(520, 780, 0.14, 'triangle', 0.18); }
  click() { this.blip(660, 660, 0.05, 'sine', 0.12); }
}
