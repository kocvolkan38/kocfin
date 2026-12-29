/**
 * Procedural WebAudio SFX & Optional 8-Bit Ambient Office Radio (Phase 5 — inspired by pixel-agents)
 * Muted by default until the user toggles Sound or Office Radio in the Header.
 */

class KocFinSoundEngine {
  private ctx: AudioContext | null = null;
  public sfxEnabled = false;
  public radioEnabled = false;
  private radioTimer: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'square', volume = 0.04, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (enabled) {
      this.playTone(523.25, 0.08, 'square', 0.035, 0);
      this.playTone(659.25, 0.1, 'square', 0.035, 0.07);
    }
  }

  public playSfx(kind: 'news' | 'dialog' | 'arcade' | 'decision') {
    if (!this.sfxEnabled) return;
    if (kind === 'news') {
      this.playTone(880, 0.08, 'triangle', 0.05, 0);
      this.playTone(1174.66, 0.12, 'triangle', 0.05, 0.09);
    } else if (kind === 'decision') {
      this.playTone(523.25, 0.09, 'square', 0.04, 0);
      this.playTone(659.25, 0.09, 'square', 0.04, 0.08);
      this.playTone(783.99, 0.15, 'square', 0.04, 0.16);
    } else if (kind === 'arcade') {
      this.playTone(440, 0.06, 'square', 0.04, 0);
      this.playTone(660, 0.06, 'square', 0.04, 0.06);
      this.playTone(880, 0.1, 'square', 0.04, 0.12);
    } else {
      this.playTone(587.33, 0.07, 'sine', 0.04, 0);
    }
  }

  public setRadioEnabled(enabled: boolean) {
    this.radioEnabled = enabled;
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    if (!enabled) return;

    this.ensureContext();
    // Chill pentatonic 8-bit lo-fi trading floor loop (C major / A minor)
    const melody = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 329.63, 220.0, 261.63, 329.63, 392.0, 349.23, 329.63, 293.66, 261.63];
    const bass = [130.81, 130.81, 130.81, 130.81, 110.0, 110.0, 110.0, 110.0, 87.31, 87.31, 87.31, 87.31, 98.0, 98.0, 98.0, 98.0];

    this.radioTimer = window.setInterval(() => {
      if (!this.radioEnabled) return;
      const idx = this.step % melody.length;
      this.playTone(melody[idx], 0.28, 'triangle', 0.022, 0);
      if (idx % 2 === 0) {
        this.playTone(bass[idx], 0.45, 'sine', 0.02, 0);
      }
      this.step++;
    }, 360);
  }
}

export const soundEngine = new KocFinSoundEngine();
