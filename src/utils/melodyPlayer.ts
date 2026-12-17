// Web Audio API Happy Birthday melody synthesizer for built-in presets

interface NoteEvent {
  freq: number;
  beats: number;
  harmonyFreq?: number;
}

// Traditional "Happy Birthday to You" in F major with gentle harmony
const HAPPY_BIRTHDAY_NOTES: NoteEvent[] = [
  { freq: 261.63, beats: 0.75, harmonyFreq: 174.61 }, // C4
  { freq: 261.63, beats: 0.25 }, // C4
  { freq: 293.66, beats: 1.0, harmonyFreq: 174.61 }, // D4
  { freq: 261.63, beats: 1.0, harmonyFreq: 174.61 }, // C4
  { freq: 349.23, beats: 1.0, harmonyFreq: 220.0 }, // F4
  { freq: 329.63, beats: 2.0, harmonyFreq: 196.0 }, // E4

  { freq: 261.63, beats: 0.75, harmonyFreq: 196.0 }, // C4
  { freq: 261.63, beats: 0.25 }, // C4
  { freq: 293.66, beats: 1.0, harmonyFreq: 196.0 }, // D4
  { freq: 261.63, beats: 1.0, harmonyFreq: 196.0 }, // C4
  { freq: 392.0, beats: 1.0, harmonyFreq: 246.94 }, // G4
  { freq: 349.23, beats: 2.0, harmonyFreq: 220.0 }, // F4

  { freq: 261.63, beats: 0.75, harmonyFreq: 174.61 }, // C4
  { freq: 261.63, beats: 0.25 }, // C4
  { freq: 523.25, beats: 1.0, harmonyFreq: 349.23 }, // C5
  { freq: 440.0, beats: 1.0, harmonyFreq: 261.63 }, // A4
  { freq: 349.23, beats: 1.0, harmonyFreq: 220.0 }, // F4
  { freq: 329.63, beats: 1.0, harmonyFreq: 196.0 }, // E4
  { freq: 293.66, beats: 1.5, harmonyFreq: 174.61 }, // D4

  { freq: 466.16, beats: 0.75, harmonyFreq: 293.66 }, // Bb4
  { freq: 466.16, beats: 0.25 }, // Bb4
  { freq: 440.0, beats: 1.0, harmonyFreq: 261.63 }, // A4
  { freq: 349.23, beats: 1.0, harmonyFreq: 220.0 }, // F4
  { freq: 392.0, beats: 1.0, harmonyFreq: 246.94 }, // G4
  { freq: 349.23, beats: 2.25, harmonyFreq: 174.61 }, // F4
];

export class BirthdayMelodyPlayer {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private timerIds: number[] = [];
  private loopTimer: number | null = null;
  private activeOscillators: OscillatorNode[] = [];

  public get playing(): boolean {
    return this.isPlaying;
  }

  public start(presetId: string, onEndLoopCycle?: () => void): void {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.isPlaying = true;
    this.scheduleCycle(presetId, onEndLoopCycle);
  }

  private scheduleCycle(presetId: string, onEndLoopCycle?: () => void): void {
    if (!this.ctx || !this.isPlaying) return;

    const tempoBpm =
      presetId === 'acoustic-celebration'
        ? 112
        : presetId === 'classic-piano'
          ? 96
          : presetId === 'music-box'
            ? 88
            : 80;

    const secPerBeat = 60 / tempoBpm;
    const baseTime = this.ctx.currentTime + 0.05;
    let cursor = 0;

    for (const note of HAPPY_BIRTHDAY_NOTES) {
      const duration = note.beats * secPerBeat;
      this.playTone(note.freq, baseTime + cursor, duration, presetId, 0.16);
      if (note.harmonyFreq) {
        this.playTone(note.harmonyFreq, baseTime + cursor, duration * 1.15, presetId, 0.075);
      }
      cursor += duration;
    }

    const cycleMs = Math.round((cursor + 0.8) * 1000);
    this.loopTimer = window.setTimeout(() => {
      if (this.isPlaying) {
        onEndLoopCycle?.();
        this.scheduleCycle(presetId, onEndLoopCycle);
      }
    }, cycleMs);
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    presetId: string,
    peakGain: number
  ): void {
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (presetId === 'music-box') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 2, startTime);
    } else if (presetId === 'warm-chimes') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
    } else if (presetId === 'acoustic-celebration') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
    }

    const attack = presetId === 'music-box' ? 0.01 : 0.03;
    const release = Math.max(0.18, duration * 0.9);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + release);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + release + 0.05);
    this.activeOscillators.push(osc);
    osc.onended = () => {
      this.activeOscillators = this.activeOscillators.filter((item) => item !== osc);
    };
  }

  public stop(): void {
    this.isPlaying = false;
    for (const id of this.timerIds) {
      window.clearTimeout(id);
    }
    this.timerIds = [];
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
      } catch {
        // Ignore already stopped oscillators
      }
    }
    this.activeOscillators = [];
  }

  public dispose(): void {
    this.stop();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
