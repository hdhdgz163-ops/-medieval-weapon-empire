class MedievalAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sfxVolume = 0.85;
  private musicVolume = 0.4;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private forgeAmbientTimer: number | null = null;
  private forgeAmbientActive = false;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
      this.setForgeAmbient(false);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolumes(musicVolume: number, sfxVolume: number) {
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    if (this.musicVolume <= 0.01) {
      this.stopMusic();
    }
    if (this.sfxVolume <= 0.01) {
      this.stopForgeAmbientLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setForgeAmbient(active: boolean) {
    this.forgeAmbientActive = active;
    if (!active || this.muted || this.sfxVolume <= 0.01) {
      this.stopForgeAmbientLoop();
      return;
    }
    if (this.forgeAmbientTimer !== null || typeof window === 'undefined') return;
    const playCrackle = () => {
      if (!this.forgeAmbientActive || this.muted || this.sfxVolume <= 0.01) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        const snap = Math.random() < 0.03 ? (Math.random() * 2 - 1) * 1.4 : (Math.random() * 2 - 1) * 0.28;
        ch[i] = snap * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(650 + Math.random() * 900, now);
      bp.Q.setValueAtTime(1.4, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.025 * this.sfxVolume, now);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    };
    this.forgeAmbientTimer = window.setInterval(playCrackle, 420);
  }

  private stopForgeAmbientLoop() {
    if (this.forgeAmbientTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.forgeAmbientTimer);
      this.forgeAmbientTimer = null;
    }
  }

  startMusic() {
    if (this.muted || this.musicVolume <= 0.01 || typeof window === 'undefined') return;
    if (this.musicTimer !== null) return;
    // Warm D-Dorian medieval lute pattern with alternating fifths & octave shimmer
    const melody = [293.66, 349.23, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66, 329.63, 392.0, 440.0];
    const bassDrone = [146.83, 220.0, 146.83, 196.0]; // D3, A3, D3, G3
    const tickNote = () => {
      if (this.muted || this.musicVolume <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const step = this.musicStep;
      const freq = melody[step % melody.length];
      this.musicStep += 1;

      // Plucked lute voice with gentle lowpass filter
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 4.2, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.65);

      const vol = 0.036 * this.musicVolume;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);

      // Subtle harmonic overtone for medieval harp/lute sparkle
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(freq * 2, now);
      shimmerGain.gain.setValueAtTime(0.0001, now);
      shimmerGain.gain.linearRampToValueAtTime(vol * 0.28, now + 0.02);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(ctx.destination);
      shimmer.start(now);
      shimmer.stop(now + 0.5);

      // Warm fifth bass drone every 3rd step
      if (step % 3 === 0) {
        const bassFreq = bassDrone[Math.floor(step / 3) % bassDrone.length];
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'sine';
        bassOsc.frequency.setValueAtTime(bassFreq, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.024 * this.musicVolume, now + 0.12);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
        bassOsc.connect(bassGain);
        bassGain.connect(ctx.destination);
        bassOsc.start(now);
        bassOsc.stop(now + 2.15);
      }
    };
    this.musicTimer = window.setInterval(tickNote, 780);
  }

  stopMusic() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playUiClick(pitchShift = 1) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp wood-and-brass tap
    const wood = ctx.createOscillator();
    const woodGain = ctx.createGain();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(520 * pitchShift, now);
    wood.frequency.exponentialRampToValueAtTime(210 * pitchShift, now + 0.045);
    woodGain.gain.setValueAtTime(0.085 * this.sfxVolume, now);
    woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    wood.connect(woodGain);
    woodGain.connect(ctx.destination);
    wood.start(now);
    wood.stop(now + 0.06);

    const brass = ctx.createOscillator();
    const brassGain = ctx.createGain();
    brass.type = 'sine';
    brass.frequency.setValueAtTime(1240 * pitchShift, now);
    brassGain.gain.setValueAtTime(0.03 * this.sfxVolume, now);
    brassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    brass.connect(brassGain);
    brassGain.connect(ctx.destination);
    brass.start(now);
    brass.stop(now + 0.04);
  }

  playForgeStrike(heavyIron = false) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    // Crisp hammer-on-anvil noise transient
    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(heavyIron ? 1600 : 2300, now);
    bandpass.Q.setValueAtTime(1.8, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime((heavyIron ? 0.14 : 0.1) * this.sfxVolume, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // Metallic anvil ring partials
    const partials = heavyIron ? [480, 1140, 2080, 3120] : [660, 1480, 2460];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(freq * jitter * 0.96, now + (heavyIron ? 0.42 : 0.26));
      const amp = (idx === 0 ? 0.095 : idx === 1 ? 0.055 : 0.025) * this.sfxVolume;
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavyIron ? 0.44 : idx === 0 ? 0.24 : 0.32));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  playCraftComplete() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1 * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playCoinSale() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Layered metallic gold coin clinks + bright sparkle
    const freqs = [987.77, 1318.51, 1975.53];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime((idx === 2 ? 0.065 : 0.11) * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playCoinPickupRising(stepIndex = 0) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clampedStep = Math.max(0, Math.min(16, stepIndex));
    const jitter = 0.97 + Math.random() * 0.06;
    const freq = 740 * Math.pow(2, clampedStep / 12) * jitter;
    [1, 2].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);
      osc.frequency.exponentialRampToValueAtTime(freq * mult * 1.18, now + 0.085);
      gain.gain.setValueAtTime((idx === 0 ? 0.085 : 0.032) * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    });
  }

  playDoorBell() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1174.66, now);
    gain.gain.setValueAtTime(0.055 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playUpgradeFanfare() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx >= 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime((idx === 4 ? 0.06 : 0.095) * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  playIronEmpireUpgradeFanfare() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playForgeStrike(true);
    const fanfare = [293.66, 369.99, 440, 587.33, 880];
    fanfare.forEach((freq, idx) => {
      const t = now + 0.1 + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, t);
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11 * this.sfxVolume, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  playWoodenDoor(opening: boolean) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Soft wood hinge creak
    const creakOsc = ctx.createOscillator();
    const creakFilter = ctx.createBiquadFilter();
    const creakGain = ctx.createGain();
    creakOsc.type = 'sawtooth';
    creakFilter.type = 'bandpass';
    creakFilter.frequency.setValueAtTime(opening ? 380 : 320, now);
    creakFilter.Q.setValueAtTime(4.2, now);
    creakOsc.frequency.setValueAtTime(opening ? 145 : 225, now);
    creakOsc.frequency.exponentialRampToValueAtTime(opening ? 235 : 132, now + 0.32);

    creakGain.gain.setValueAtTime(0.001, now);
    creakGain.gain.linearRampToValueAtTime(0.065 * this.sfxVolume, now + 0.05);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    creakOsc.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(ctx.destination);
    creakOsc.start(now);
    creakOsc.stop(now + 0.36);

    // 2. Warm wooden latch / stop thud
    const thudTime = opening ? now + 0.04 : now + 0.28;
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'triangle';
    thudOsc.frequency.setValueAtTime(opening ? 130 : 108, thudTime);
    thudOsc.frequency.exponentialRampToValueAtTime(46, thudTime + 0.12);
    thudGain.gain.setValueAtTime(0.11 * this.sfxVolume, thudTime);
    thudGain.gain.exponentialRampToValueAtTime(0.001, thudTime + 0.14);
    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(thudTime);
    thudOsc.stop(thudTime + 0.15);
  }

  playCrowdCheerApplause() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Distant Crowd Applause (bandpass-filtered noise bed + rhythmic clap transients)
    const duration = 2.4;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / sampleRate;
      const env = Math.min(1, t / 0.25) * Math.max(0, 1 - Math.max(0, t - 1.3) / 1.1);
      const clapPulse = 0.65 + 0.35 * Math.sin(t * 36) * Math.cos(t * 23);
      data[i] = (Math.random() * 2 - 1) * env * clapPulse;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(1350, now);
    band.Q.setValueAtTime(0.85, now);
    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowpass';
    lowShelf.frequency.setValueAtTime(2800, now);
    const applauseGain = ctx.createGain();
    applauseGain.gain.setValueAtTime(0.22 * this.sfxVolume, now);

    noiseSrc.connect(band);
    band.connect(lowShelf);
    lowShelf.connect(applauseGain);
    applauseGain.connect(ctx.destination);
    noiseSrc.start(now);

    // 2. Distant Warm Crowd Cheer Formants + Celebratory Chime
    [330, 415.3, 493.88, 659.25].forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * 0.94, t);
      osc.frequency.linearRampToValueAtTime(freq, t + 0.18);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08 * this.sfxVolume, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  playGoldenRewardChime() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11 * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playOrderCompleteChime() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1 * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  playItemPickup(stepIndex = 0) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const step = Math.max(0, Math.min(14, stepIndex));
    const jitter = 0.96 + Math.random() * 0.08;
    const base = 360 * Math.pow(2, step / 12) * jitter;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.072);
    gain.gain.setValueAtTime(0.062 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playCustomerLeaveEmpty() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 261.63];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.048 * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  private lastFootstepMs = 0;

  playFootstep(isStoneFloor = false) {
    if (this.sfxVolume <= 0.01) return;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowPerf - this.lastFootstepMs < 240) return;
    this.lastFootstepMs = nowPerf;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = (isStoneFloor ? 165 : 118) * (0.94 + Math.random() * 0.12);
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.055);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isStoneFloor ? 540 : 380, now);

    gain.gain.setValueAtTime(0.022 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playRackPlace(stepIndex = 0) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const step = Math.max(0, Math.min(14, stepIndex));
    const jitter = 0.96 + Math.random() * 0.08;
    const base = 310 * Math.pow(2, step / 12) * jitter;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.068);
    gain.gain.setValueAtTime(0.056 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Ascending melodic flame-ignition chime when a Hype Torch (1, 2, or 3) ignites at the Drive-Thru gate.
   */
  playHypeTorchIgnite(torchIndex: number) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tier = Math.max(1, Math.min(3, torchIndex));
    const baseNotes =
      tier === 1
        ? [440.0, 554.37, 659.25]
        : tier === 2
          ? [523.25, 659.25, 783.99]
          : [587.33, 739.99, 880.0, 1174.66];
    baseNotes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.2);
      gain.gain.setValueAtTime(0.095 * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /**
   * Warm medieval brass horn fanfare when all 3 Hype Torches blaze gold (or Military Banner levels up).
   */
  playRoyalHornFanfare() {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [293.66, 440.0, 587.33, 880.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const dur = idx === notes.length - 1 ? 0.55 : 0.22;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, t);
      osc.frequency.setValueAtTime(freq * 0.98, t);
      osc.frequency.linearRampToValueAtTime(freq, t + 0.04);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11 * this.sfxVolume, t + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }
}

export const soundEngine = new MedievalAudioEngine();
