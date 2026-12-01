class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  // Soft romantic ambient music synthesizer state
  private musicCtx: AudioContext | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  public musicPlaying = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCard() {
    this.playTone(340, 0.09, 'triangle', 0.09);
    this.playTone(510, 0.08, 'sine', 0.05, 0.03);
  }

  drawCard() {
    this.playTone(240, 0.08, 'sine', 0.06);
  }

  dareChime() {
    this.playTone(440, 0.22, 'sine', 0.07, 0);
    this.playTone(554.37, 0.24, 'sine', 0.07, 0.08);
    this.playTone(659.25, 0.35, 'triangle', 0.08, 0.16);
  }

  unoCall() {
    this.playTone(523.25, 0.15, 'triangle', 0.1, 0);
    this.playTone(783.99, 0.25, 'triangle', 0.1, 0.09);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.32, 'triangle', 0.08, idx * 0.09);
    });
  }

  timerDone() {
    this.playTone(587.33, 0.18, 'sine', 0.09, 0);
    this.playTone(880, 0.32, 'triangle', 0.09, 0.14);
  }

  /* ---------------------------------------------------------------------- */
  /* Soft Romantic Lo-Fi Chord Loop (Web Audio API, zero external audio)    */
  /* ---------------------------------------------------------------------- */
  private scheduleMusicBar() {
    if (!this.musicPlaying || !this.musicCtx || !this.musicMasterGain) return;
    const ctx = this.musicCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Warm romantic progression: Fmaj7 -> Em7 -> Dm9 -> Cmaj7
    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
    ];
    const melodyNotes = [659.25, 587.33, 523.25, 493.88, 523.25, 659.25, 783.99, 587.33];

    const chord = chords[this.musicStep % chords.length];
    const barDuration = 3.1;
    const now = ctx.currentTime + 0.05;

    // Gentle low-pass filter per bar
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.connect(this.musicMasterGain);

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.65 + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + barDuration);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(now + i * 0.08);
      osc.stop(now + barDuration + 0.05);
    });

    // Soft electric-piano sparkle bell note
    const bellFreq = melodyNotes[this.musicStep % melodyNotes.length];
    const bellOsc = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(bellFreq, now + 1.15);
    bellGain.gain.setValueAtTime(0.0001, now + 1.15);
    bellGain.gain.linearRampToValueAtTime(0.022, now + 1.25);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.95);
    bellOsc.connect(bellGain);
    bellGain.connect(filter);
    bellOsc.start(now + 1.15);
    bellOsc.stop(now + 3.0);

    this.musicStep += 1;
  }

  startMusic(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.musicPlaying) return true;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.musicCtx) {
      this.musicCtx = new AudioCtx();
    }
    if (this.musicCtx.state === 'suspended') {
      this.musicCtx.resume().catch(() => {});
    }

    if (!this.musicMasterGain) {
      this.musicMasterGain = this.musicCtx.createGain();
      this.musicMasterGain.gain.setValueAtTime(0.45, this.musicCtx.currentTime);
      this.musicMasterGain.connect(this.musicCtx.destination);
    }

    this.musicPlaying = true;
    this.scheduleMusicBar();
    this.musicTimer = window.setInterval(() => {
      this.scheduleMusicBar();
    }, 3000);
    return true;
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicMasterGain && this.musicCtx) {
      try {
        this.musicMasterGain.gain.setTargetAtTime(
          0.0001,
          this.musicCtx.currentTime,
          0.18
        );
      } catch {
        // Ignore ramp error
      }
      this.musicMasterGain = null;
    }
  }

  toggleMusic(): boolean {
    if (this.musicPlaying) {
      this.stopMusic();
      return false;
    }
    return this.startMusic();
  }
}

export const soundFX = new SoundFX();
