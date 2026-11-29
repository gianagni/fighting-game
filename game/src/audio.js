// Synthesised sound for Ember Clash. Every effect is built with WebAudio
// oscillators and filtered noise, so the game ships no audio files at all.
// The context only starts after a real user gesture, and M mutes everything.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicOn = true;
    this.beat = 0;
    this.nextBeatAt = 0;
    // A slow pentatonic bass line over a rooftop dusk. Two bars, eight steps.
    this.bassLine = [55, 0, 55, 65.41, 0, 49, 55, 73.42, 55, 0, 55, 65.41, 82.41, 0, 73.42, 65.41];
  }

  // Call from any key or click handler. Safe to call repeatedly.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.nextBeatAt = this.ctx.currentTime + 0.1;
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    return this.musicOn;
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'jab':
        this.noise(0.07, 0.25, 1800);
        this.tone(180, 0.08, 'sine', 0.3, 70);
        break;
      case 'heavy':
        this.noise(0.12, 0.4, 900);
        this.tone(120, 0.14, 'sine', 0.45, 45);
        break;
      case 'kick':
        this.noise(0.14, 0.35, 1200);
        this.tone(95, 0.16, 'sine', 0.4, 40);
        break;
      case 'special':
        this.tone(220, 0.35, 'sawtooth', 0.16, 880);
        this.noise(0.3, 0.3, 2400);
        break;
      case 'block':
        this.tone(620, 0.07, 'square', 0.12, 520);
        this.noise(0.05, 0.15, 3200);
        break;
      case 'whiff':
        this.noise(0.09, 0.1, 2600);
        break;
      case 'jump':
        this.tone(300, 0.12, 'sine', 0.12, 520);
        break;
      case 'land':
        this.noise(0.06, 0.14, 500);
        break;
      case 'ko':
        this.noise(0.5, 0.5, 500);
        this.tone(70, 0.5, 'sine', 0.5, 30);
        break;
      case 'bell':
        this.tone(880, 0.5, 'sine', 0.25);
        this.tone(1318, 0.4, 'sine', 0.15);
        break;
      case 'round':
        this.tone(523, 0.18, 'triangle', 0.22);
        this.tone(784, 0.3, 'triangle', 0.22);
        break;
      default:
        break;
    }
  }

  // One quiet bass step per call while a match is running. The game calls
  // this every frame; the bank schedules only when a beat is due.
  musicTick(inMatch) {
    if (!this.ctx || this.muted || !this.musicOn || !inMatch) return;
    const now = this.ctx.currentTime;
    if (now < this.nextBeatAt) return;
    const freq = this.bassLine[this.beat % this.bassLine.length];
    if (freq > 0) this.tone(freq, 0.22, 'triangle', 0.09);
    if (this.beat % 4 === 2) this.noise(0.03, 0.04, 6000);
    this.beat += 1;
    this.nextBeatAt = now + 0.24;
  }
}
