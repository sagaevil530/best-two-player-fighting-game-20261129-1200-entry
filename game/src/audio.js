// Ember Clash — sound. One clear job: every sound and the music loop,
// synthesised live with WebAudio. No audio files, no network, nothing to load.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, filterFreq, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  punch() { this._noise(0.09, 0.7, 900, 220); this._tone(160, 0.1, 'sine', 0.8, 55); }
  kick() { this._noise(0.13, 0.8, 500, 120); this._tone(110, 0.16, 'sine', 0.9, 40); }
  whiff() { this._noise(0.08, 0.25, 1800, 500); }
  block() { this._tone(1250, 0.06, 'square', 0.22); this._tone(830, 0.08, 'square', 0.15); }
  jump() { this._noise(0.14, 0.18, 700, 2400); }
  land() { this._noise(0.06, 0.3, 300, 140); }
  dash() { this._noise(0.16, 0.3, 1200, 2600); }
  special() { this._tone(220, 0.28, 'sawtooth', 0.35, 990); this._noise(0.25, 0.3, 2000, 4000); }
  ko() { this._tone(70, 0.7, 'sine', 1.0, 28); this._noise(0.5, 0.8, 400, 60); }
  bell() { this._tone(1180, 0.5, 'sine', 0.4); this._tone(1760, 0.7, 'sine', 0.25); }
  select() { this._tone(660, 0.07, 'triangle', 0.35, 880); }
  confirm() { this._tone(520, 0.09, 'triangle', 0.4, 780); this._tone(780, 0.12, 'triangle', 0.3, 1040); }
  roundWin() { [523, 659, 784].forEach((f, i) => setTimeout(() => this._tone(f, 0.22, 'triangle', 0.35), i * 110)); }

  // A quiet pentatonic pulse that keeps the arena alive without fighting the SFX.
  startMusic() {
    this.ensure();
    if (!this.ctx || this.musicTimer) return;
    const bass = [55, 55, 65.4, 49];
    const pluck = [220, 261.6, 329.6, 392, 440, 329.6];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const step = this.musicStep++;
      if (step % 2 === 0) this._tone(bass[(step / 2) % bass.length | 0], 0.5, 'triangle', 0.16, bass[(step / 2) % bass.length | 0]);
      if (step % 4 === 1) this._tone(pluck[(step * 7) % pluck.length], 0.3, 'sine', 0.07);
      if (step % 8 === 6) this._tone(pluck[(step * 3 + 2) % pluck.length] * 2, 0.18, 'sine', 0.05);
    }, 240);
  }
}
