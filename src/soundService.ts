const MUTE_KEY = 'biz_muted';

class SoundService {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  private context() {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, delay = 0) {
    const ctx = this.context();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  roll() {
    [220, 290, 250, 340].forEach((f, i) => this.tone(f, 0.055, 'triangle', 0.06, i * 0.045));
  }

  step(idx = 0) {
    this.tone(360 + (idx % 6) * 28, 0.045, 'sine', 0.045);
  }

  cash() {
    this.tone(587.33, 0.09, 'sine', 0.08, 0);
    this.tone(880, 0.16, 'sine', 0.08, 0.06);
  }

  pay() {
    this.tone(240, 0.09, 'triangle', 0.08, 0);
    this.tone(175, 0.14, 'triangle', 0.07, 0.06);
  }

  card() {
    this.tone(440, 0.06, 'sine', 0.05, 0);
    this.tone(554.37, 0.09, 'sine', 0.05, 0.05);
  }

  build() {
    this.tone(330, 0.06, 'square', 0.035, 0);
    this.tone(495, 0.09, 'triangle', 0.07, 0.05);
  }

  bid() {
    this.tone(660, 0.06, 'sine', 0.07);
  }

  gavel() {
    this.tone(440, 0.08, 'triangle', 0.08, 0);
    this.tone(659.25, 0.16, 'sine', 0.08, 0.08);
  }

  trade() {
    this.tone(523.25, 0.08, 'sine', 0.07, 0);
    this.tone(659.25, 0.08, 'sine', 0.07, 0.07);
    this.tone(783.99, 0.15, 'sine', 0.08, 0.14);
  }

  jail() {
    this.tone(196, 0.12, 'sawtooth', 0.045, 0);
    this.tone(146.83, 0.22, 'sawtooth', 0.045, 0.1);
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.08, i * 0.1));
  }
}

export const sound = new SoundService();
