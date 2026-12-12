/**
 * Playful procedural Web Audio sound engine for Timberline Plow.
 * Synthesizes warm engine purr, snow crunch, drift swoosh, pentatonic combo chimes,
 * snowdrift pops, garage wrench clicks, and alpine clocktower bells with zero external audio files.
 */
export class PlowAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private snowNoiseGain: GainNode | null = null;
  private snowFilter: BiquadFilterNode | null = null;

  private driftNoiseGain: GainNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private initialized = false;
  private lastBumpAt = 0;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.42;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Create shared 2-second filtered noise buffer
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * 2;
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
    }
    this.noiseBuffer = buf;

    // 1. Cozy purring engine loop
    const engGain = ctx.createGain();
    engGain.gain.value = 0.0;
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 210;
    engFilter.Q.value = 1.6;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 54;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 108;

    osc1.connect(engFilter);
    osc2.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(master);

    osc1.start();
    osc2.start();

    this.engineOsc1 = osc1;
    this.engineOsc2 = osc2;
    this.engineFilter = engFilter;
    this.engineGain = engGain;

    // 2. Crisp snow crunch / scraping loop
    const snowSrc = ctx.createBufferSource();
    snowSrc.buffer = buf;
    snowSrc.loop = true;
    const snowFilter = ctx.createBiquadFilter();
    snowFilter.type = 'bandpass';
    snowFilter.frequency.value = 1150;
    snowFilter.Q.value = 0.85;
    const snowGain = ctx.createGain();
    snowGain.gain.value = 0;
    snowSrc.connect(snowFilter);
    snowFilter.connect(snowGain);
    snowGain.connect(master);
    snowSrc.start();

    this.snowFilter = snowFilter;
    this.snowNoiseGain = snowGain;

    // 3. Airy tire drift whoosh loop
    const driftSrc = ctx.createBufferSource();
    driftSrc.buffer = buf;
    driftSrc.loop = true;
    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'highpass';
    driftFilter.frequency.value = 1650;
    const driftGain = ctx.createGain();
    driftGain.gain.value = 0;
    driftSrc.connect(driftFilter);
    driftFilter.connect(driftGain);
    driftGain.connect(master);
    driftSrc.start();

    this.driftFilter = driftFilter;
    this.driftNoiseGain = driftGain;

    this.initialized = true;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Smoothly updates continuous engine, snow-plow scraping, and drift slide channels.
   */
  public updateContinuous(
    active: boolean,
    speedNorm: number,
    isBoosting: boolean,
    snowClearingRate: number,
    driftIntensity: number,
  ): void {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!active) {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.snowNoiseGain?.gain.setTargetAtTime(0, now, 0.06);
      this.driftNoiseGain?.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const boostPitch = isBoosting ? 1.24 : 1.0;
    const baseFreq = (48 + speedNorm * 58) * boostPitch;
    this.engineOsc1?.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineOsc2?.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.06);
    this.engineFilter?.frequency.setTargetAtTime(190 + speedNorm * 340 + (isBoosting ? 160 : 0), now, 0.07);
    this.engineGain?.gain.setTargetAtTime(0.085 + speedNorm * 0.075, now, 0.08);

    const clampedSnow = Math.min(1, snowClearingRate);
    this.snowNoiseGain?.gain.setTargetAtTime(clampedSnow * 0.34, now, 0.05);
    this.snowFilter?.frequency.setTargetAtTime(860 + clampedSnow * 820 + speedNorm * 350, now, 0.06);

    const clampedDrift = Math.min(1, driftIntensity);
    this.driftNoiseGain?.gain.setTargetAtTime(clampedDrift * 0.16, now, 0.05);
    this.driftFilter?.frequency.setTargetAtTime(1450 + clampedDrift * 1150, now, 0.06);
  }

  /**
   * Cheerful wooden marimba / alpine glockenspiel note climbing pentatonic scale on combo milestones.
   */
  public playComboTick(step: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1567.98];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, step))];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.006, now + 0.04);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /**
   * Warm festive chime chord when banking a drift combo into Snow Coins.
   */
  public playComboBank(multiplier: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = multiplier >= 3.5 ? [523.25, 659.25, 783.99, 1046.5, 1174.66] : [523.25, 659.25, 783.99];
    chord.forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  /**
   * Playful bouncy pop + snow poof when smashing a deep snowdrift or golden bonus crate.
   */
  public playDriftBurst(isGolden = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Bouncy pop tone
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isGolden ? 'triangle' : 'sine';
    const startF = isGolden ? 620 : 320;
    const endF = isGolden ? 1240 : 540;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isGolden ? 0.28 : 0.2, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);

    if (isGolden) {
      // Extra sparkle bell harmonic
      const bell = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(1567.98, now + 0.05);
      bellGain.gain.setValueAtTime(0.001, now + 0.05);
      bellGain.gain.linearRampToValueAtTime(0.18, now + 0.065);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      bell.connect(bellGain);
      bellGain.connect(this.masterGain);
      bell.start(now + 0.05);
      bell.stop(now + 0.38);
    }

    // Crisp snow poof noise burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.18);
    }
  }

  /**
   * Comedic soft wooden/snowy bonk on bumping a building or lamp.
   */
  public playBump(intensity = 0.7): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBumpAt < 0.22) return;
    this.lastBumpAt = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.14);

    const vol = Math.min(0.32, 0.12 + intensity * 0.18);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /**
   * Playful turbo whoosh when engaging Shift boost.
   */
  public playBoostStart(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  /**
   * Crisp socket-wrench clicks followed by a warm garage cash bell when upgrading!
   */
  public playUpgradeBuy(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Two playful mechanical wrench ratchets
    [0, 0.065].forEach((offset) => {
      const t = now + offset;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(840, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.035);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.045);
    });

    // Bright brass garage bell ding
    [1046.5, 1318.5].forEach((freq, idx) => {
      const t = now + 0.14 + idx * 0.06;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /**
   * Festive cozy village bell fanfare when finishing a snow-clearing shift!
   */
  public playShiftComplete(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const timings = [0, 0.1, 0.2, 0.32, 0.46, 0.58];
    notes.forEach((freq, i) => {
      const t = now + timings[i];
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /**
   * Cheerful two-tone alpine brass truck horn (H key) — scales deeper & louder with Twin Alpine Airhorns!
   */
  public playHorn(airhornLevel = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const clampedLvl = Math.max(1, Math.min(10, airhornLevel));
    const pitchScale = Math.max(0.72, 1 - (clampedLvl - 1) * 0.03);
    const freqs =
      clampedLvl >= 4
        ? [233.08 * pitchScale, 311.13 * pitchScale, 392.0 * pitchScale]
        : [311.13 * pitchScale, 392.0 * pitchScale];
    const dur = Math.min(0.46, 0.24 + (clampedLvl - 1) * 0.022);
    const peakGain = Math.min(0.24, 0.13 + (clampedLvl - 1) * 0.012);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100 + airhornLevel * 120, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.02);
      gain.gain.setValueAtTime(peakGain, now + dur * 0.58);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }
  }

  /**
   * Crunchy timber crack + woody thud + snow rustle when smashing through a pine tree!
   */
  public playTreeSnap(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Sharp woody crack
    const crack = this.ctx.createOscillator();
    const crackG = this.ctx.createGain();
    crack.type = 'sawtooth';
    crack.frequency.setValueAtTime(220, now);
    crack.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    crackG.gain.setValueAtTime(0.28, now);
    crackG.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    crack.connect(crackG);
    crackG.connect(this.masterGain);
    crack.start(now);
    crack.stop(now + 0.18);

    // Filtered splinter crunch noise
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(740, now);
      filter.Q.value = 1.1;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.32, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.3);
    }
  }

  /**
   * Comedic startled villager yelp + warning village bell when you accidentally run over someone!
   */
  public playVillagerYelp(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Startled cartoon "Whoa!" upward-downward vocal chirp
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(790, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.24);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);

    // Urgent double town-square alarm clang
    [0.12, 0.26].forEach((offset) => {
      const t = now + offset;
      const bell = this.ctx!.createOscillator();
      const bg = this.ctx!.createGain();
      bell.type = 'square';
      bell.frequency.setValueAtTime(622.25, t); // Eb5 urgent clang
      bg.gain.setValueAtTime(0.11, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      bell.connect(bg);
      bg.connect(this.masterGain!);
      bell.start(t);
      bell.stop(t + 0.16);
    });
  }

  /**
   * Metallic cab thump when angry villagers surround and pound on your snowplow!
   */
  public playCabBang(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /**
   * Dramatic comical descending brass fanfare when the villagers overthrow your rig and wipe everything!
   */
  public playOverthrown(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 369.99, 349.23, 311.13];
    const starts = [0, 0.22, 0.44, 0.68];
    const durs = [0.2, 0.2, 0.2, 0.65];

    notes.forEach((freq, i) => {
      const t = now + starts[i];
      const d = durs[i];
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      if (i === notes.length - 1) {
        osc.frequency.linearRampToValueAtTime(freq * 0.88, t + d);
      }
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + d);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + d + 0.05);
    });
  }

  /**
   * Playful husky double-bark chirp when you honk near village dogs.
   */
  public playDogBark(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + 0.18;
    [0, 0.14].forEach((offset) => {
      const t = now + offset;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(640, t + 0.035);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.09);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  /**
   * Crisp celebratory boost burst when releasing a charged handbrake drift!
   */
  public playMiniTurbo(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playGateChime(gateIndex: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [587.33, 659.25, 783.99, 1046.5, 1174.66];
    const freq = notes[gateIndex % notes.length];
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playUiClick(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.045);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
