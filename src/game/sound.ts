class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private stepIdx = 0;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) this.stopMusic();
    else this.startMusic();
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public startMusic() {
    if (this.muted || this.musicTimer !== null) return;
    this.ensureCtx();
    // Música estilo Sega Mega Drive 16-bit (bajo FM enérgico + melodía arcade)
    const lead = [
      329.6, 392.0, 440.0, 523.3, 493.9, 440.0, 392.0, 329.6,
      293.7, 349.2, 392.0, 440.0, 392.0, 349.2, 329.6, 293.7,
      329.6, 440.0, 523.3, 659.3, 587.3, 523.3, 493.9, 440.0,
      392.0, 329.6, 293.7, 261.6, 293.7, 329.6, 392.0, 440.0,
    ];
    const bass = [110, 110, 164.8, 110, 98, 98, 146.8, 98, 130.8, 130.8, 196, 130.8, 98, 110, 130.8, 146.8];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const n = lead[this.stepIdx % lead.length];
      const b = bass[this.stepIdx % bass.length];
      this.tone(n, 0.14, 'square', 0.024);
      this.tone(b, 0.16, 'sawtooth', 0.032);
      if (this.stepIdx % 4 === 0) this.tone(85, 0.06, 'triangle', 0.04, 35);
      this.stepIdx++;
    }, 175);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playCoin() {
    // Sonido agudo, brillante y potente de moneda de oro (triple destello arcade)
    this.tone(1318.5, 0.12, 'sine', 0.19, 1567.9);
    this.tone(1760, 0.16, 'triangle', 0.2, 2093, 0.06);
    this.tone(2349.3, 0.22, 'sine', 0.16, 2637, 0.12);
  }

  public playOrcDeath() {
    // Grito de muerte dramático descendente con vibrato + moneda de oro alta
    const ctx = this.ensureCtx();
    if (ctx) {
      const now = ctx.currentTime;
      // Voz principal del grito (caída rápida de tono con vibrato)
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.42);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(28, now);
      lfoGain.gain.setValueAtTime(22, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.42);
      filter.Q.setValueAtTime(2.6, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.46);
      osc.stop(now + 0.46);

      // Aliento rasposo del grito
      const bufSize = Math.floor(ctx.sampleRate * 0.34);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(1100, now);
      nFilter.frequency.exponentialRampToValueAtTime(260, now + 0.34);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    }
    this.tone(110, 0.28, 'triangle', 0.14, 42, 0.04);
    window.setTimeout(() => this.playCoin(), 220);
  }

  public playCastleHit() {
    // Explosión grave + alarma breve cuando un orco golpea el castillo aliado
    this.tone(110, 0.38, 'sawtooth', 0.2, 32);
    this.tone(75, 0.42, 'triangle', 0.22, 28, 0.02);
    this.tone(392, 0.12, 'square', 0.1, 293.7, 0.08);
    this.tone(293.7, 0.18, 'square', 0.1, 196, 0.18);
  }

  public playUnitSummon() {
    this.tone(520, 0.08, 'triangle', 0.1, 780);
    this.tone(780, 0.1, 'sine', 0.08, 1040, 0.04);
  }

  public playPause() {
    this.tone(660, 0.08, 'square', 0.07, 440);
    this.tone(440, 0.1, 'square', 0.07, 330, 0.06);
  }

  public playArrow() {
    this.tone(920, 0.12, 'triangle', 0.06, 380);
  }

  public playFire() {
    this.tone(240, 0.22, 'sawtooth', 0.07, 90);
    this.tone(420, 0.18, 'triangle', 0.05, 160, 0.03);
  }

  public playLance() {
    this.tone(480, 0.09, 'square', 0.05, 190);
  }

  public playSlotTick() {
    this.tone(720, 0.04, 'square', 0.04, 880);
  }

  public playSlotWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.18, 'triangle', 0.1, undefined, i * 0.08);
    });
  }

  public playSlotMiss() {
    this.tone(260, 0.16, 'sawtooth', 0.06, 150);
  }

  private noiseSweep(duration: number, startFreq: number, endFreq: number, type: BiquadFilterType, gainVal: number, q = 1.8) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration * 0.65);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, startFreq * 0.7), now + duration);
    filter.Q.setValueAtTime(q, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.18);
    gain.gain.setValueAtTime(gainVal * 0.85, now + duration * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.05);
  }

  public playPower(kind: 'slow' | 'firestorm' | 'ready') {
    if (kind === 'slow') {
      // Ventisca helada continua + destellos de cristal mientras pasa la oleada de nieve (2.3s)
      this.noiseSweep(2.3, 1900, 620, 'bandpass', 0.16, 2.8);
      [1760, 1480, 1318, 1175, 1046, 1318, 1568, 1975].forEach((f, i) => {
        this.tone(f, 0.34, 'sine', 0.09, f * 0.92, i * 0.24);
      });
    } else if (kind === 'firestorm') {
      // Rugido continuo de fuego y crepitar mientras cruza la oleada de llamas (2.3s)
      this.noiseSweep(2.3, 480, 1350, 'lowpass', 0.22, 1.4);
      for (let i = 0; i < 9; i++) {
        this.tone(110 + (i % 3) * 35, 0.32, 'sawtooth', 0.1, 58, i * 0.22);
      }
    } else {
      // Escudo / campo de fuerza arcano de Furia mientras retiene a los orcos (2.3s)
      this.noiseSweep(2.2, 700, 1600, 'bandpass', 0.1, 4.5);
      [220, 329.6, 440, 554.37, 659.25, 880, 659.25, 440].forEach((f, i) => {
        this.tone(f, 0.35, 'triangle', 0.11, f * 1.03, i * 0.24);
      });
    }
  }
}

export const sound = new SoundEngine();
