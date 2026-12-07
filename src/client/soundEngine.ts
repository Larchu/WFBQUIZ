import type { SoundEffectKind } from '../shared/types';

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private riffTimer: number | null = null;
  private stealTickTimer: number | null = null;

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return true;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopRiff();
      this.stopStealTicks();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state === 'suspended') return null;
    return this.ctx;
  }

  public play(kind: SoundEffectKind, meta?: Record<string, unknown>): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    switch (kind) {
      case 'BUZZER':
        this.playBuzzer(ctx);
        break;
      case 'CORRECT':
        this.playCorrect(ctx);
        break;
      case 'WRONG':
        this.playWrong(ctx);
        break;
      case 'STEAL_TICK':
        this.playStealTick(ctx, Number(meta?.urgency ?? 0));
        break;
      case 'STEAL_ALARM':
        this.playStealAlarm(ctx);
        break;
      case 'LOCK_IN':
        this.playLockIn(ctx);
        break;
      case 'FANFARE':
        this.playFanfare(ctx);
        break;
      case 'DRUMROLL':
        this.playDrumroll(ctx);
        break;
      case 'AIRHORN':
        this.playAirhorn(ctx);
        break;
      case 'APPLAUSE':
        this.playApplause(ctx);
        break;
      case 'RIFF':
        this.startRiff(Number(meta?.preset ?? 0));
        break;
      default:
        break;
    }
  }

  private playBuzzer(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const freqs = [220, 330, 440];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16 / (idx + 1), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    });
  }

  private playCorrect(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  private playWrong(ctx: AudioContext): void {
    const now = ctx.currentTime;
    [195, 146].forEach((freq, i) => {
      const t = now + i * 0.16;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.88, t + 0.25);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  private playStealAlarm(ctx: AudioContext): void {
    const now = ctx.currentTime;
    [587.33, 440].forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  private playStealTick(ctx: AudioContext, urgency: number): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 140 + urgency * 180;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public startStealTicks(getRemainingMs: () => number): void {
    this.stopStealTicks();
    let count = 0;
    const pulse = () => {
      const rem = getRemainingMs();
      if (rem <= 0) {
        this.stopStealTicks();
        return;
      }
      const urgency = Math.max(0, Math.min(1, 1 - rem / 5000));
      this.play('STEAL_TICK', { urgency });
      count += 1;
      const interval = rem < 1800 ? 220 : rem < 3200 ? 340 : 480;
      if (count < 40) {
        this.stealTickTimer = window.setTimeout(pulse, interval);
      }
    };
    pulse();
  }

  public stopStealTicks(): void {
    if (this.stealTickTimer !== null) {
      window.clearTimeout(this.stealTickTimer);
      this.stealTickTimer = null;
    }
  }

  private playLockIn(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playFanfare(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const chord = [
      { f: 392, t: 0, d: 0.16 },
      { f: 523.25, t: 0.14, d: 0.16 },
      { f: 659.25, t: 0.28, d: 0.16 },
      { f: 783.99, t: 0.42, d: 0.7 },
      { f: 1046.5, t: 0.42, d: 0.7 },
    ];
    for (const n of chord) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(0.16, now + n.t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    }
  }

  private playDrumroll(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.7;

    for (let i = 0; i < 18; i++) {
      const t = now + i * 0.075;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100 + i * 40, t);
      const gain = ctx.createGain();
      const vol = 0.05 + (i / 18) * 0.14;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(t);
    }
  }

  private playAirhorn(ctx: AudioContext): void {
    const now = ctx.currentTime;
    [392, 493.88, 587.33].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.96, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.05);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.setValueAtTime(0.11, now + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  private playApplause(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      const grain = Math.sin(i * 0.045) > 0.2 ? 1 : 0.35;
      data[i] = (Math.random() * 2 - 1) * env * grain;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(0.9, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
  }

  /**
   * Plays a looping procedural groove/riff as an instant backup whenever a YouTube track
   * is restricted from IFrame embedding (error 101/150).
   */
  public startRiff(preset = 0): void {
    this.stopRiff();
    const patterns: number[][] = [
      [293.66, 349.23, 392.0, 293.66, 349.23, 415.3, 392.0, 0], // classic rock vibe
      [329.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63], // latin groove
      [261.63, 0, 329.63, 392.0, 440.0, 0, 392.0, 329.63], // sunset reggae
      [220.0, 277.18, 329.63, 369.99, 440.0, 369.99, 329.63, 277.18], // arena piano
      [293.66, 329.63, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66], // rumba pulse
      [246.94, 293.66, 369.99, 293.66, 220.0, 277.18, 329.63, 277.18], // mellow two-chord
    ];
    const seq = patterns[Math.abs(preset) % patterns.length];
    let step = 0;

    const triggerNote = () => {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const freq = seq[step % seq.length];
      step += 1;
      if (freq > 0) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    };

    triggerNote();
    this.riffTimer = window.setInterval(triggerNote, 260);
  }

  public stopRiff(): void {
    if (this.riffTimer !== null) {
      window.clearInterval(this.riffTimer);
      this.riffTimer = null;
    }
  }
}

export const soundEngine = new ProceduralSoundEngine();
