import type { EmoteId } from './emotes';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private paused: boolean = false;
  private speechDucked: boolean = false;
  private musicVolume: number = 0.75;
  private sfxVolume: number = 0.85;
  private masterSfxGain: GainNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientActive: boolean = false;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private ambientOsc2SubGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep: number = 0;
  private activeVoices: { id: number; expiresAt: number }[] = [];
  private nextVoiceId: number = 1;
  private lastPlayMs: Record<string, number> = {};
  private static readonly MAX_ACTIVE_VOICES = 22;
  private static readonly SFX_HEADROOM = 0.78;
  private static readonly MUSIC_CHORDS: readonly { bass: number; fifth: number; arp: readonly number[] }[] = [
    // Cmaj9 -> luminous dawn calm
    { bass: 130.81, fifth: 196.0, arp: [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63] },
    // Am9 -> heartfelt adventure depth
    { bass: 110.0, fifth: 164.81, arp: [220.0, 329.63, 392.0, 493.88, 659.25, 493.88, 392.0, 329.63] },
    // Fmaj9 -> hopeful horizon lift
    { bass: 87.31, fifth: 130.81, arp: [261.63, 349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 349.23] },
    // G6sus4 -> heroic resolution
    { bass: 98.0, fifth: 146.83, arp: [293.66, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0] },
  ];

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterSfxGain = this.ctx.createGain();
        this.masterSfxGain.gain.setValueAtTime(
          this.muted ? 0 : this.sfxVolume * SoundEngine.SFX_HEADROOM,
          this.ctx.currentTime
        );
        if (typeof this.ctx.createDynamicsCompressor === 'function') {
          this.masterCompressor = this.ctx.createDynamicsCompressor();
          this.masterCompressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
          this.masterCompressor.knee.setValueAtTime(18, this.ctx.currentTime);
          this.masterCompressor.ratio.setValueAtTime(4, this.ctx.currentTime);
          this.masterCompressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
          this.masterCompressor.release.setValueAtTime(0.14, this.ctx.currentTime);
          this.masterSfxGain.connect(this.masterCompressor);
          this.masterCompressor.connect(this.ctx.destination);
        } else {
          this.masterSfxGain.connect(this.ctx.destination);
        }
        this.createNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.paused) {
      this.ctx.resume().then(() => {
        this.syncAmbienceGain();
        this.syncMusicSequencer();
      }).catch(() => {});
    }
    if (this.ambientActive) {
      this.ensureAmbienceNodes();
    }
    this.syncAmbienceGain();
    this.syncMusicSequencer();
    this.syncSfxGain();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncAmbienceGain();
    this.syncMusicSequencer();
    this.syncSfxGain();
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.75));
    this.syncAmbienceGain();
    this.syncMusicSequencer();
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.85));
    this.syncSfxGain();
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncAmbienceGain();
    this.syncMusicSequencer();
    if (!this.ctx) return;
    if (paused) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        this.syncAmbienceGain();
        this.syncMusicSequencer();
      }).catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setAmbienceActive(active: boolean): void {
    this.ambientActive = active;
    if (active) {
      this.ensureAmbienceNodes();
    }
    this.syncAmbienceGain();
    this.syncMusicSequencer();
  }

  public setSpeechDucking(ducked: boolean): void {
    if (this.speechDucked === ducked) return;
    this.speechDucked = ducked;
    this.syncAmbienceGain();
    this.syncMusicSequencer();
  }

  public destroy(): void {
    this.ambientActive = false;
    this.stopMusicSequencer();
    try {
      this.ambientOsc1?.stop();
    } catch {
      // ignore
    }
    try {
      this.ambientOsc2?.stop();
    } catch {
      // ignore
    }
    try {
      this.ambientOsc1?.disconnect();
      this.ambientOsc2?.disconnect();
      this.ambientOsc2SubGain?.disconnect();
      this.ambientFilter?.disconnect();
      this.ambientGain?.disconnect();
      this.masterSfxGain?.disconnect();
      this.masterCompressor?.disconnect();
    } catch {
      // ignore
    }
    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
    this.ambientOsc2SubGain = null;
    this.ambientFilter = null;
    this.ambientGain = null;
    this.masterSfxGain = null;
    this.masterCompressor = null;
    this.noiseBuffer = null;
    this.activeVoices = [];
    this.lastPlayMs = {};
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // ignore
      }
      this.ctx = null;
    }
  }

  private getSfxOut(): AudioNode | null {
    if (!this.ctx) return null;
    return this.masterSfxGain ?? this.ctx.destination;
  }

  private ensureAmbienceNodes(): void {
    if (!this.ctx || this.ambientOsc1 || this.ambientOsc2 || this.ambientGain) return;
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    // Warm gliding pad base (root + soft fifth)
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(SoundEngine.MUSIC_CHORDS[0].bass, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(SoundEngine.MUSIC_CHORDS[0].fifth, now);

    const osc2SubGain = this.ctx.createGain();
    osc2SubGain.gain.setValueAtTime(0.26, now);

    osc1.connect(filter);
    osc2.connect(osc2SubGain);
    osc2SubGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterCompressor ?? this.ctx.destination);

    osc1.start(now);
    osc2.start(now);

    this.ambientOsc1 = osc1;
    this.ambientOsc2 = osc2;
    this.ambientOsc2SubGain = osc2SubGain;
    this.ambientFilter = filter;
    this.ambientGain = gain;
  }

  private syncAmbienceGain(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const activeGain =
      !this.muted &&
      !this.paused &&
      !this.speechDucked &&
      this.ambientActive &&
      this.musicVolume > 0.005 &&
      this.ctx.state === 'running';
    const target = activeGain ? Math.max(0.0001, 0.085 * this.musicVolume) : 0.0001;
    const timeConstant = this.speechDucked ? 0.06 : 0.25;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(target, now, timeConstant);
  }

  private stopMusicSequencer(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private syncMusicSequencer(): void {
    if (typeof window === 'undefined') return;
    const shouldRun =
      this.ambientActive &&
      !this.paused &&
      !this.speechDucked &&
      !this.muted &&
      this.musicVolume > 0.005 &&
      Boolean(this.ctx) &&
      this.ctx?.state === 'running';

    if (!shouldRun) {
      this.stopMusicSequencer();
      return;
    }

    if (this.musicTimer !== null) return;
    this.playMusicStep();
    this.musicTimer = window.setInterval(() => {
      this.playMusicStep();
    }, 430);
  }

  private playMusicStep(): void {
    if (
      !this.ctx ||
      !this.ambientGain ||
      this.ctx.state !== 'running' ||
      this.muted ||
      this.paused ||
      this.speechDucked ||
      !this.ambientActive ||
      this.musicVolume <= 0.005
    ) {
      return;
    }

    const chordIdx = Math.floor(this.musicStep / 8) % SoundEngine.MUSIC_CHORDS.length;
    const noteIdx = this.musicStep % 8;
    const chord = SoundEngine.MUSIC_CHORDS[chordIdx];
    const now = this.ctx.currentTime;

    // Glide the warm bass/fifth pad cleanly at the start of each bar
    if (noteIdx === 0 && this.ambientOsc1 && this.ambientOsc2) {
      this.ambientOsc1.frequency.setTargetAtTime(chord.bass, now, 0.35);
      this.ambientOsc2.frequency.setTargetAtTime(chord.fifth, now, 0.35);
    }

    // Soft kalimba/harp arpeggio shimmer routed through ambientGain (zero SFX interference)
    const noteFreq = chord.arp[noteIdx];
    const osc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const noteFilter = this.ctx.createBiquadFilter();
    osc.type = noteIdx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(noteFreq, now);
    noteFilter.type = 'lowpass';
    noteFilter.frequency.setValueAtTime(noteIdx % 2 === 0 ? 1850 : 1250, now);

    const peak = noteIdx === 0 || noteIdx === 4 ? 0.36 : 0.24;
    this.rampGain(noteGain.gain, now, peak, 0.56, 0.024);

    osc.connect(noteFilter);
    noteFilter.connect(noteGain);
    noteGain.connect(this.ambientGain);
    osc.onended = () => {
      osc.onended = null;
      try {
        osc.disconnect();
        noteFilter.disconnect();
        noteGain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.58);

    // Subtle warm sparkle harmony on beat 1 & 5
    if (noteIdx === 0 || noteIdx === 4) {
      const shimmer = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(noteFreq * 2, now + 0.02);
      this.rampGain(sGain.gain, now + 0.02, 0.11, 0.42, 0.03);
      shimmer.connect(sGain);
      sGain.connect(this.ambientGain);
      shimmer.onended = () => {
        shimmer.onended = null;
        try {
          shimmer.disconnect();
          sGain.disconnect();
        } catch {
          // ignore
        }
      };
      shimmer.start(now + 0.02);
      shimmer.stop(now + 0.46);
    }

    this.musicStep = (this.musicStep + 1) % (SoundEngine.MUSIC_CHORDS.length * 8);
  }

  private syncSfxGain(): void {
    if (!this.ctx || !this.masterSfxGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted ? 0 : this.sfxVolume * SoundEngine.SFX_HEADROOM;
    this.masterSfxGain.gain.cancelScheduledValues(now);
    this.masterSfxGain.gain.setTargetAtTime(target, now, 0.04);
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private canPlay(): boolean {
    if (this.muted || this.paused || this.sfxVolume <= 0.005 || !this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
      return false;
    }
    return this.ctx.state === 'running';
  }

  private pruneExpiredVoices(nowMs: number): void {
    if (this.activeVoices.length === 0) return;
    this.activeVoices = this.activeVoices.filter((v) => v.expiresAt > nowMs);
  }

  private acquireVoice(tag: string, minGapMs: number, cost: number = 1, maxCap?: number): boolean {
    if (!this.canPlay()) return false;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.pruneExpiredVoices(nowMs);
    const cap = maxCap ?? SoundEngine.MAX_ACTIVE_VOICES;
    if (this.activeVoices.length + cost > cap) return false;
    const prev = this.lastPlayMs[tag] ?? -Infinity;
    if (nowMs - prev < minGapMs) return false;
    this.lastPlayMs[tag] = nowMs;
    return true;
  }

  private trackVoice(source: AudioScheduledSourceNode, nodes: AudioNode[], durationSec: number = 0.65): void {
    const id = this.nextVoiceId++;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.activeVoices.push({ id, expiresAt: nowMs + Math.ceil(durationSec * 1000) + 50 });
    source.onended = () => {
      source.onended = null;
      this.activeVoices = this.activeVoices.filter((v) => v.id !== id);
      for (const n of nodes) {
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      }
    };
  }

  private rampGain(
    gain: AudioParam,
    startTime: number,
    peak: number,
    totalDuration: number,
    attackSec: number = 0.007
  ): void {
    const att = Math.min(attackSec, Math.max(0.003, totalDuration * 0.25));
    gain.setValueAtTime(0.0001, startTime);
    gain.linearRampToValueAtTime(Math.max(0.0002, peak), startTime + att);
    gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(att + 0.015, totalDuration));
  }

  public playStrike(): void {
    if (!this.acquireVoice('strike', 65, 2) || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);

    this.rampGain(gain.gain, now, 0.14, 0.15, 0.006);

    osc.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.16);

    const chime = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, now);
    chime.frequency.exponentialRampToValueAtTime(520, now + 0.11);
    this.rampGain(chimeGain.gain, now, 0.045, 0.12, 0.006);
    chime.connect(chimeGain);
    chimeGain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(chime, [chime, chimeGain]);
    chime.start(now);
    chime.stop(now + 0.13);
  }

  public playHit(heavy: boolean = false): void {
    if (!this.acquireVoice('hit', 55, 1, 22) || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 170 : 230, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.17 : 0.1));

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 760 : 980, now);

    this.rampGain(gain.gain, now, heavy ? 0.17 : 0.11, heavy ? 0.18 : 0.11, 0.006);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, filter, gain]);
    osc.start(now);
    osc.stop(now + (heavy ? 0.19 : 0.12));
  }

  public playDeflect(): void {
    if (!this.acquireVoice('deflect', 70, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [660, 990, 1320];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.02;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      this.rampGain(gain.gain, start, 0.085, 0.24, 0.007);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  public playDash(): void {
    if (!this.noiseBuffer || !this.acquireVoice('dash', 75, 1) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(860, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.18);
    filter.Q.value = 1.5;

    const gain = this.ctx.createGain();
    this.rampGain(gain.gain, now, 0.15, 0.18, 0.008);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(src, [src, filter, gain]);
    src.start(now);
    src.stop(now + 0.19);
  }

  public playPulse(): void {
    if (!this.acquireVoice('pulse', 140, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.03;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.095, 0.48, 0.01);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  }

  public playOrb(combo: number): void {
    if (!this.acquireVoice('orb', 55, 1, 22) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const freq = scale[Math.min(combo, scale.length - 1)];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.12);
    this.rampGain(gain.gain, now, 0.08, 0.15, 0.006);
    osc.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playShrine(): void {
    if (!this.acquireVoice('shrine', 120, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const partials = [261.63, 392.0, 523.25, 783.99];
    partials.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      this.rampGain(gain.gain, now, 0.12 / (idx + 1), 0.82, 0.014);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(now);
      osc.stop(now + 0.84);
    });
  }

  public playPlayerHurt(): void {
    if (!this.acquireVoice('hurt', 110, 1) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);

    this.rampGain(gain.gain, now, 0.2, 0.25, 0.008);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, filter, gain]);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playBossTelegraph(): void {
    if (!this.acquireVoice('boss_telegraph', 220, 1) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.18);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);

    this.rampGain(gain.gain, now, 0.085, 0.2, 0.01);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, filter, gain]);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  // Plays ONLY when a 10th-level Big Boss fires its Big Laser attack
  public playBossLaserAlarm(variant: number = 0): void {
    if (!this.acquireVoice('boss_laser_alarm', 380, 3, 18) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const lowHz = 820 + (Math.abs(variant) % 5) * 32;
    const highHz = Math.min(1480, Math.round(lowHz * 1.56));
    const busOut = this.getSfxOut() ?? this.ctx.destination;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, now);
    filter.Q.value = 0.7;
    filter.connect(busOut);

    // Clean dual-pulse siren alert (smooth triangle + warm sine, zero harsh square/clipping)
    for (let pulse = 0; pulse < 2; pulse++) {
      const start = now + pulse * 0.19;
      const dur = 0.165;

      const siren = this.ctx.createOscillator();
      const sirenGain = this.ctx.createGain();
      siren.type = 'triangle';
      siren.frequency.setValueAtTime(lowHz, start);
      siren.frequency.linearRampToValueAtTime(highHz, start + 0.075);
      siren.frequency.linearRampToValueAtTime(lowHz * 1.06, start + dur);

      sirenGain.gain.setValueAtTime(0.0001, start);
      sirenGain.gain.linearRampToValueAtTime(0.36, start + 0.014);
      sirenGain.gain.setValueAtTime(0.32, start + dur - 0.045);
      sirenGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      siren.connect(sirenGain);
      sirenGain.connect(filter);
      const cleanup: AudioNode[] = pulse === 1 ? [siren, sirenGain, filter] : [siren, sirenGain];
      this.trackVoice(siren, cleanup);
      siren.start(start);
      siren.stop(start + dur + 0.02);

      const core = this.ctx.createOscillator();
      const coreGain = this.ctx.createGain();
      core.type = 'sine';
      core.frequency.setValueAtTime(lowHz * 0.5, start);
      core.frequency.linearRampToValueAtTime(highHz * 0.5, start + 0.075);
      core.frequency.linearRampToValueAtTime(lowHz * 0.53, start + dur);

      this.rampGain(coreGain.gain, start, 0.16, dur, 0.014);
      core.connect(coreGain);
      coreGain.connect(filter);
      this.trackVoice(core, [core, coreGain]);
      core.start(start);
      core.stop(start + dur + 0.02);
    }

    // Deep laser beam power sweep underneath the siren
    const beam = this.ctx.createOscillator();
    const beamFilter = this.ctx.createBiquadFilter();
    const beamGain = this.ctx.createGain();
    beam.type = 'triangle';
    beam.frequency.setValueAtTime(200, now);
    beam.frequency.exponentialRampToValueAtTime(68, now + 0.44);
    beamFilter.type = 'lowpass';
    beamFilter.frequency.setValueAtTime(480, now);
    this.rampGain(beamGain.gain, now, 0.25, 0.46, 0.012);
    beam.connect(beamFilter);
    beamFilter.connect(beamGain);
    beamGain.connect(busOut);
    this.trackVoice(beam, [beam, beamFilter, beamGain]);
    beam.start(now);
    beam.stop(now + 0.48);
  }

  public playThunder(): void {
    if (!this.noiseBuffer || !this.acquireVoice('thunder', 220, 1) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + 1.1);

    const gain = this.ctx.createGain();
    this.rampGain(gain.gain, now, 0.17, 1.18, 0.025);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(src, [src, filter, gain]);
    src.start(now);
    src.stop(now + 1.22);
  }

  public playPortalOpen(): void {
    if (!this.acquireVoice('portal', 160, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.1, 0.44, 0.01);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.46);
    });
  }

  public playVictory(): void {
    if (!this.acquireVoice('victory', 220, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.12, 0.68, 0.012);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  public playDiscoveryChime(): void {
    if (!this.acquireVoice('discovery', 140, 2) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.075, 0.36, 0.008);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  public playRelicPick(): void {
    if (!this.acquireVoice('relic', 110, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.095, 0.42, 0.009);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  }

  public playBloomPickup(): void {
    if (!this.acquireVoice('bloom', 95, 2) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.08, 0.28, 0.007);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playCritStrike(): void {
    if (!this.acquireVoice('crit', 80, 1) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050, now);

    this.rampGain(gain.gain, now, 0.11, 0.14, 0.006);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, filter, gain]);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playWindBoost(): void {
    if (!this.acquireVoice('wind', 140, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1180, now + 0.28);
      filter.Q.value = 2.0;

      const nGain = this.ctx.createGain();
      this.rampGain(nGain.gain, now, 0.055, 0.29, 0.012);

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(src, [src, filter, nGain]);
      src.start(now);
      src.stop(now + 0.31);
    }

    const notes = [587.33, 783.99, 987.77];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.04;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.05, 0.3, 0.008);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  }

  public playColorBloom(): void {
    if (!this.acquireVoice('color_bloom', 140, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.055, 0.52, 0.01);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.54);
    });
  }

  public playShieldBlock(): void {
    if (!this.acquireVoice('shield_block', 55, 1, 22) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.09);
    this.rampGain(gain.gain, now, 0.12, 0.15, 0.006);
    osc.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPowerUp(): void {
    if (!this.acquireVoice('powerup', 110, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.09, 0.27, 0.008);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.29);
    });
  }

  public playHealerPulse(): void {
    if (!this.acquireVoice('healer', 140, 1, 22) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.22);
    this.rampGain(gain.gain, now, 0.075, 0.25, 0.01);
    osc.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playSplitterBurst(): void {
    if (!this.acquireVoice('splitter', 65, 1, 22) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    this.rampGain(gain.gain, now, 0.1, 0.15, 0.006);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, filter, gain]);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playLaserBeam(): void {
    if (!this.acquireVoice('laser', 160, 1) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.45);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.45);

    this.rampGain(gain.gain, now, 0.16, 0.46, 0.01);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, filter, gain]);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playLevelClear(): void {
    if (!this.acquireVoice('level_clear', 180, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.1, 0.4, 0.009);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }

  public playAutoShot(): void {
    if (!this.acquireVoice('auto_shot', 58, 1, 22) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(330, now + 0.058);

    this.rampGain(gain.gain, now, 0.055, 0.065, 0.005);

    osc.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, gain], 0.09);
    osc.start(now);
    osc.stop(now + 0.072);
  }

  public playShockwave(): void {
    if (!this.acquireVoice('shockwave', 140, 1) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.36);

    this.rampGain(gain.gain, now, 0.2, 0.37, 0.008);

    osc.connect(gain);
    gain.connect(this.getSfxOut() ?? this.ctx.destination);
    this.trackVoice(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.39);
  }

  public playPhaseShift(): void {
    if (!this.acquireVoice('phase_shift', 180, 2) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [196, 261.63, 392];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(860, start);
      this.rampGain(gain.gain, start, 0.1, 0.4, 0.01);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, filter, gain]);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }

  public playEmote(emoteId: EmoteId): void {
    this.unlock();
    if (!this.acquireVoice('emote', 180, 2) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const patterns: Record<EmoteId, { freqs: number[]; type: OscillatorType; step: number; dur: number }> = {
      cry: { freqs: [523.25, 440, 349.23], type: 'sine', step: 0.075, dur: 0.22 },
      laugh: { freqs: [523.25, 659.25, 587.33, 783.99, 880], type: 'triangle', step: 0.045, dur: 0.14 },
      victory: { freqs: [659.25, 783.99, 1046.5, 1318.5], type: 'triangle', step: 0.055, dur: 0.24 },
      gg: { freqs: [523.25, 659.25, 783.99, 1046.5], type: 'triangle', step: 0.05, dur: 0.22 },
      shocked: { freqs: [440, 880, 622.25], type: 'triangle', step: 0.045, dur: 0.16 },
      angry: { freqs: [220, 196, 164.81], type: 'triangle', step: 0.06, dur: 0.19 },
      wave: { freqs: [523.25, 659.25], type: 'sine', step: 0.07, dur: 0.2 },
      cool: { freqs: [493.88, 659.25, 987.77], type: 'sine', step: 0.06, dur: 0.22 },
      heart: { freqs: [523.25, 659.25, 783.99, 659.25], type: 'sine', step: 0.065, dur: 0.24 },
      thinking: { freqs: [392, 440, 415.3], type: 'sine', step: 0.085, dur: 0.2 },
      fire: { freqs: [329.63, 440, 587.33, 880], type: 'triangle', step: 0.042, dur: 0.16 },
      mindblown: { freqs: [293.66, 587.33, 1174.66], type: 'triangle', step: 0.048, dur: 0.22 },
      tease: { freqs: [659.25, 523.25, 783.99, 659.25], type: 'triangle', step: 0.052, dur: 0.16 },
      salute: { freqs: [392, 523.25, 783.99], type: 'triangle', step: 0.06, dur: 0.22 },
      highfive: { freqs: [587.33, 880, 1174.66], type: 'triangle', step: 0.042, dur: 0.18 },
      sleepy: { freqs: [349.23, 311.13, 261.63], type: 'sine', step: 0.11, dur: 0.28 },
      scared: { freqs: [493.88, 466.16, 440, 392], type: 'sine', step: 0.048, dur: 0.14 },
      party: { freqs: [523.25, 659.25, 783.99, 1046.5, 1318.5], type: 'triangle', step: 0.045, dur: 0.2 },
      thumbsup: { freqs: [440, 554.37, 659.25], type: 'sine', step: 0.055, dur: 0.2 },
      shhh: { freqs: [659.25, 523.25], type: 'sine', step: 0.09, dur: 0.22 },
      rofl: { freqs: [587.33, 783.99, 659.25, 880, 1046.5], type: 'triangle', step: 0.042, dur: 0.14 },
      wink: { freqs: [659.25, 987.77], type: 'sine', step: 0.06, dur: 0.18 },
      smirk: { freqs: [440, 523.25, 493.88], type: 'triangle', step: 0.065, dur: 0.18 },
      starstruck: { freqs: [523.25, 783.99, 1046.5, 1318.5], type: 'sine', step: 0.048, dur: 0.22 },
      pleading: { freqs: [440, 493.88, 392], type: 'sine', step: 0.08, dur: 0.24 },
      sweat: { freqs: [493.88, 440, 523.25], type: 'sine', step: 0.06, dur: 0.16 },
      dizzy: { freqs: [523.25, 466.16, 415.3, 466.16], type: 'sine', step: 0.055, dur: 0.16 },
      nerd: { freqs: [440, 587.33, 659.25], type: 'triangle', step: 0.055, dur: 0.18 },
      king: { freqs: [523.25, 659.25, 783.99, 1046.5], type: 'triangle', step: 0.06, dur: 0.26 },
      flex: { freqs: [329.63, 440, 659.25], type: 'triangle', step: 0.055, dur: 0.2 },
      rock: { freqs: [220, 329.63, 440, 659.25], type: 'triangle', step: 0.045, dur: 0.18 },
      peace: { freqs: [523.25, 659.25, 783.99], type: 'sine', step: 0.06, dur: 0.22 },
      hundred: { freqs: [587.33, 783.99, 1174.66], type: 'triangle', step: 0.045, dur: 0.22 },
      bullseye: { freqs: [440, 880, 1318.5], type: 'sine', step: 0.04, dur: 0.18 },
      lightning: { freqs: [880, 587.33, 1174.66], type: 'triangle', step: 0.035, dur: 0.15 },
      boom: { freqs: [196, 146.83, 98], type: 'triangle', step: 0.05, dur: 0.24 },
      rocket: { freqs: [329.63, 493.88, 740, 1108.73], type: 'triangle', step: 0.045, dur: 0.2 },
      gem: { freqs: [783.99, 1046.5, 1567.98], type: 'sine', step: 0.05, dur: 0.24 },
      clown: { freqs: [523.25, 622.25, 523.25, 392], type: 'triangle', step: 0.055, dur: 0.16 },
      ghost: { freqs: [392, 466.16, 349.23], type: 'sine', step: 0.085, dur: 0.26 },
      devil: { freqs: [293.66, 349.23, 277.18], type: 'triangle', step: 0.06, dur: 0.2 },
      angel: { freqs: [587.33, 740, 880, 1174.66], type: 'sine', step: 0.06, dur: 0.26 },
      robot: { freqs: [440, 660, 440, 880], type: 'triangle', step: 0.045, dur: 0.12 },
      alien: { freqs: [659.25, 987.77, 740, 1108.73], type: 'sine', step: 0.05, dur: 0.18 },
      skull: { freqs: [261.63, 246.94, 196], type: 'triangle', step: 0.07, dur: 0.22 },
      eyes: { freqs: [523.25, 587.33], type: 'sine', step: 0.075, dur: 0.16 },
      rage: { freqs: [196, 174.61, 146.83, 130.81], type: 'triangle', step: 0.048, dur: 0.18 },
      eyeroll: { freqs: [440, 392, 349.23], type: 'sine', step: 0.075, dur: 0.18 },
      zipped: { freqs: [392, 329.63], type: 'triangle', step: 0.065, dur: 0.18 },
      medal: { freqs: [659.25, 783.99, 1046.5, 1567.98], type: 'triangle', step: 0.05, dur: 0.25 },
    };
    const p = patterns[emoteId] ?? patterns.wave;
    p.freqs.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * p.step;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq, start);
      if (emoteId === 'cry' || emoteId === 'sleepy' || emoteId === 'ghost') {
        osc.frequency.exponentialRampToValueAtTime(freq * 0.9, start + p.dur);
      }
      this.rampGain(gain.gain, start, 0.06, p.dur, 0.007);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + p.dur + 0.02);
    });
  }

  public playVictoryFanfare(): void {
    this.unlock();
    if (!this.acquireVoice('victory_fanfare', 400, 3) || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      this.rampGain(gain.gain, start, 0.085, 0.4, 0.01);
      osc.connect(gain);
      gain.connect(this.getSfxOut() ?? this.ctx.destination);
      this.trackVoice(osc, [osc, gain]);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }
}

export const soundEngine = new SoundEngine();
