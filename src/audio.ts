export type Sound = 'hit' | 'crit' | 'bossHit' | 'victory' | 'defeat' | 'buy';

const TONES: Record<Sound, Array<{ freq: number; ms: number; type: OscillatorType }>> = {
  hit: [{ freq: 220, ms: 60, type: 'square' }],
  crit: [{ freq: 440, ms: 60, type: 'square' }, { freq: 660, ms: 90, type: 'square' }],
  bossHit: [{ freq: 110, ms: 120, type: 'sawtooth' }],
  victory: [{ freq: 392, ms: 90, type: 'triangle' }, { freq: 523, ms: 90, type: 'triangle' }, { freq: 659, ms: 160, type: 'triangle' }],
  defeat: [{ freq: 196, ms: 150, type: 'sawtooth' }, { freq: 130, ms: 250, type: 'sawtooth' }],
  buy: [{ freq: 600, ms: 50, type: 'sine' }, { freq: 800, ms: 70, type: 'sine' }],
};

export class AudioPlayer {
  private ctx: AudioContext | null = null;
  muted = false;

  // Browsers only allow audio after a user gesture, so the context is created on first play.
  play(sound: Sound): void {
    if (this.muted) return;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      let start = this.ctx.currentTime;
      for (const tone of TONES[sound]) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = tone.type;
        osc.frequency.value = tone.freq;
        gain.gain.setValueAtTime(0.05, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.ms / 1000);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + tone.ms / 1000);
        start += tone.ms / 1000;
      }
    } catch {
      // Audio is optional; ignore failures.
    }
  }
}
