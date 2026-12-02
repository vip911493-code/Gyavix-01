import { GravityDir } from './types';

export type MusicTrack = 'menu' | 'gameplay' | 'boss' | 'victory' | 'silent';

export type BossAttackSfxKind =
  | 'projectile'
  | 'beam'
  | 'gravity'
  | 'mine'
  | 'slam';

const MAX_ACTIVE_VOICES = 24;

// Note frequency helper (MIDI note -> Hz)
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxMaster: GainNode | null = null;
  private musicMaster: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  private sfxEnabled = true;
  private musicEnabled = true;
  private sfxVolume = 0.85;
  private musicVolume = 0.45;

  private currentTrack: MusicTrack = 'menu';
  private musicPaused = false;
  private appHidden = false;

  // Lookahead music scheduler state
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private padOscA: OscillatorNode | null = null;
  private padOscB: OscillatorNode | null = null;
  private padGain: GainNode | null = null;

  // Anti-spam cooldown & voice limiting for mobile Android performance
  private lastCueMs = new Map<string, number>();
  private activeVoices = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;

        this.ctx = new AudioCtx();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 4;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.16;
        this.compressor.connect(this.ctx.destination);

        this.sfxMaster = this.ctx.createGain();
        this.sfxMaster.gain.value = this.getEffectiveSfxGain();
        this.sfxMaster.connect(this.compressor);

        this.musicFilter = this.ctx.createBiquadFilter();
        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.value = this.musicPaused ? 780 : 5200;
        this.musicFilter.Q.value = 0.7;

        this.musicMaster = this.ctx.createGain();
        this.musicMaster.gain.value = this.getEffectiveMusicGain();
        this.musicFilter.connect(this.musicMaster);
        this.musicMaster.connect(this.compressor);
      }

      if (this.ctx.state === 'suspended' && !this.appHidden) {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getEffectiveSfxGain(): number {
    return this.sfxEnabled && this.sfxVolume > 0.005 ? this.sfxVolume : 0;
  }

  private getEffectiveMusicGain(): number {
    if (!this.musicEnabled || this.musicVolume <= 0.005 || this.currentTrack === 'silent') {
      return 0;
    }
    const base = 0.34 * this.musicVolume;
    return this.musicPaused ? base * 0.45 : base;
  }

  private syncMusicBus() {
    if (!this.ctx || !this.musicMaster || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    this.musicMaster.gain.setTargetAtTime(this.getEffectiveMusicGain(), now, 0.14);
    this.musicFilter.frequency.setTargetAtTime(
      this.musicPaused ? 780 : this.currentTrack === 'menu' ? 2400 : 5600,
      now,
      0.16,
    );
  }

  private getSfxOut(): AudioNode | null {
    if (!this.sfxEnabled || this.sfxVolume <= 0.005 || this.appHidden) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMaster) return null;
    return this.sfxMaster;
  }

  private canTriggerCue(cueId: string, minIntervalMs: number): boolean {
    if (this.activeVoices >= MAX_ACTIVE_VOICES) return false;
    const nowMs = performance.now();
    const prev = this.lastCueMs.get(cueId) ?? 0;
    if (nowMs - prev < minIntervalMs) return false;
    this.lastCueMs.set(cueId, nowMs);
    return true;
  }

  private trackVoice(osc: OscillatorNode | AudioBufferSourceNode, durationSec: number) {
    this.activeVoices += 1;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
    osc.onended = release;
    setTimeout(release, Math.ceil((durationSec + 0.1) * 1000));
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.syncMusicBus();
    if (
      this.musicEnabled &&
      this.musicVolume > 0.005 &&
      this.currentTrack !== 'silent' &&
      !this.appHidden &&
      this.schedulerId === null
    ) {
      this.startMusicSequencer();
    }
  }

  public setAppHidden(hidden: boolean) {
    this.appHidden = hidden;
    if (!this.ctx) return;
    if (hidden) {
      this.stopMusicSequencer();
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (
        this.musicEnabled &&
        this.musicVolume > 0.005 &&
        this.currentTrack !== 'silent'
      ) {
        this.startMusicSequencer();
      }
    }
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.sfxMaster && this.ctx) {
      this.sfxMaster.gain.setTargetAtTime(
        this.getEffectiveSfxGain(),
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public setSfxVolume(volume: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.sfxMaster && this.ctx) {
      this.sfxMaster.gain.setTargetAtTime(
        this.getEffectiveSfxGain(),
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    this.syncMusicBus();
    if (enabled && this.musicVolume > 0.005 && this.currentTrack !== 'silent' && !this.appHidden) {
      if (this.ctx) this.startMusicSequencer();
    } else {
      this.stopMusicSequencer();
    }
  }

  public setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.syncMusicBus();
    if (this.musicVolume <= 0.005) {
      this.stopMusicSequencer();
    } else if (
      this.musicEnabled &&
      this.currentTrack !== 'silent' &&
      !this.appHidden &&
      this.ctx &&
      this.schedulerId === null
    ) {
      this.startMusicSequencer();
    }
  }

  public setMusicTrack(track: MusicTrack, paused = false) {
    const trackChanged = this.currentTrack !== track;
    this.currentTrack = track;
    this.musicPaused = paused;
    this.syncMusicBus();

    if (track === 'silent') {
      this.stopMusicSequencer();
      return;
    }

    if (trackChanged) {
      this.stepIndex = 0;
      if (this.ctx) {
        this.nextStepTime = this.ctx.currentTime + 0.06;
        this.updatePadPitch();
      }
    }

    if (
      this.ctx &&
      this.musicEnabled &&
      this.musicVolume > 0.005 &&
      !this.appHidden &&
      this.schedulerId === null
    ) {
      this.startMusicSequencer();
    }
  }

  private updatePadPitch() {
    if (!this.ctx || !this.padOscA || !this.padOscB || !this.padGain) return;
    const now = this.ctx.currentTime;
    const roots: Record<MusicTrack, [number, number, number]> = {
      menu: [55, 82.41, 0.22], // A1 + E2 mysterious
      gameplay: [65.41, 98.0, 0.18], // C2 + G2 cinematic
      boss: [73.42, 110.0, 0.2], // D2 + A2 intense
      victory: [87.31, 130.81, 0.2], // F2 + C3 warm triumph
      silent: [55, 82.41, 0.0],
    };
    const [f1, f2, g] = roots[this.currentTrack];
    this.padOscA.frequency.setTargetAtTime(f1, now, 0.25);
    this.padOscB.frequency.setTargetAtTime(f2, now, 0.25);
    this.padGain.gain.setTargetAtTime(g, now, 0.25);
  }

  private startMusicSequencer() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicFilter || this.schedulerId !== null) return;
    if (!this.musicEnabled || this.musicVolume <= 0.005 || this.currentTrack === 'silent') {
      return;
    }

    const now = ctx.currentTime;

    // Warm continuous sub-pad underneath the sequenced notes
    if (!this.padOscA) {
      try {
        this.padGain = ctx.createGain();
        this.padGain.gain.setValueAtTime(0.001, now);

        this.padOscA = ctx.createOscillator();
        this.padOscA.type = 'triangle';

        this.padOscB = ctx.createOscillator();
        this.padOscB.type = 'sine';

        this.padOscA.connect(this.padGain);
        this.padOscB.connect(this.padGain);
        this.padGain.connect(this.musicFilter);

        this.padOscA.start(now);
        this.padOscB.start(now);
        this.updatePadPitch();
      } catch {
        // Ignore WebAudio node creation failure
      }
    }

    this.nextStepTime = now + 0.05;
    this.schedulerId = window.setInterval(() => {
      this.scheduleMusicWindow();
    }, 110);
  }

  private stopMusicSequencer() {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.padOscA || this.padOscB || this.padGain) {
      const oscA = this.padOscA;
      const oscB = this.padOscB;
      const gain = this.padGain;
      this.padOscA = null;
      this.padOscB = null;
      this.padGain = null;
      try {
        if (this.ctx && gain) {
          const now = this.ctx.currentTime;
          gain.gain.setTargetAtTime(0.0001, now, 0.08);
        }
        setTimeout(() => {
          try {
            oscA?.stop();
            oscB?.stop();
            gain?.disconnect();
          } catch {
            // ignore
          }
        }, 260);
      } catch {
        // ignore
      }
    }
  }

  private scheduleMusicWindow() {
    if (!this.ctx || !this.musicFilter || this.appHidden) return;
    if (!this.musicEnabled || this.musicVolume <= 0.005 || this.currentTrack === 'silent') {
      return;
    }

    const lookAheadSec = 0.22;
    const stepDuration = this.getStepDuration(this.currentTrack);

    // Clamp drift if browser throttled timers
    if (this.nextStepTime < this.ctx.currentTime - 0.3) {
      this.nextStepTime = this.ctx.currentTime + 0.03;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookAheadSec) {
      this.triggerMusicStep(this.currentTrack, this.stepIndex, this.nextStepTime, stepDuration);
      this.nextStepTime += stepDuration;
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  private getStepDuration(track: MusicTrack): number {
    // 8th-note steps in seconds
    switch (track) {
      case 'menu':
        return 60 / 84 / 2; // ~0.357s
      case 'gameplay':
        return 60 / 116 / 2; // ~0.258s
      case 'boss':
        return 60 / 140 / 2; // ~0.214s
      case 'victory':
        return 60 / 104 / 2; // ~0.288s
      default:
        return 0.3;
    }
  }

  private playMusicNote(
    midi: number,
    time: number,
    dur: number,
    vol: number,
    type: OscillatorType,
    cutoffHz = 2600,
  ) {
    if (!this.ctx || !this.musicFilter || this.activeVoices >= MAX_ACTIVE_VOICES) return;
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(midiToHz(midi), time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(240, cutoffHz * 0.45), time + dur);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicFilter);

      this.trackVoice(osc, dur);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    } catch {
      // ignore audio node errors
    }
  }

  private playMusicKick(time: number, vol = 0.22) {
    if (!this.ctx || !this.musicFilter || this.activeVoices >= MAX_ACTIVE_VOICES) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      osc.connect(gain);
      gain.connect(this.musicFilter);
      this.trackVoice(osc, 0.14);
      osc.start(time);
      osc.stop(time + 0.16);
    } catch {
      // ignore
    }
  }

  private triggerMusicStep(
    track: MusicTrack,
    step: number,
    time: number,
    stepDur: number,
  ) {
    if (track === 'menu') {
      // Mysterious futuristic minor-9th arpeggio (A minor -> Fmaj7 -> G6 -> Em7)
      const arp = [
        57, 64, 69, 71, 72, 71, 64, 69,
        53, 60, 64, 69, 72, 69, 64, 60,
        55, 62, 67, 71, 74, 71, 67, 62,
        52, 59, 64, 67, 71, 67, 64, 59,
      ];
      if (step % 2 === 0) {
        this.playMusicNote(arp[step], time, stepDur * 2.4, 0.12, 'sine', 1800);
      } else if (step % 8 === 5) {
        this.playMusicNote(arp[step] + 12, time, stepDur * 1.9, 0.06, 'triangle', 2100);
      }
      if (step % 8 === 0) {
        const bass = [45, 41, 43, 40][Math.floor(step / 8) % 4];
        this.playMusicNote(bass, time, stepDur * 6.5, 0.16, 'triangle', 650);
      }
      return;
    }

    if (track === 'gameplay') {
      // Cinematic adventure synth progression (Cm -> Ab -> Bb -> Gm)
      const chordRoots = [36, 32, 34, 31];
      const bar = Math.floor(step / 8) % 4;
      const root = chordRoots[bar];

      // Driving pulse bass on 8th notes
      const bassOffset = step % 2 === 0 ? 0 : 12;
      this.playMusicNote(root + bassOffset, time, stepDur * 0.88, 0.15, 'sawtooth', 720);

      // Soft electronic kick on beats 0 & 4
      if (step % 4 === 0) {
        this.playMusicKick(time, 0.18);
      }

      // Heroic sci-fi melody
      const melody: Record<number, number> = {
        0: 60, 2: 67, 3: 65, 4: 63, 6: 62,
        8: 60, 10: 68, 12: 67, 14: 63,
        16: 62, 18: 70, 20: 69, 22: 67,
        24: 67, 26: 65, 28: 63, 30: 62,
      };
      const mNote = melody[step];
      if (mNote !== undefined) {
        this.playMusicNote(mNote, time, stepDur * 1.7, 0.11, 'triangle', 2600);
      }
      return;
    }

    if (track === 'boss') {
      // Intense boss battle (D Phrygian / minor action groove)
      const bossRoots = [38, 38, 39, 36]; // D2, D2, Eb2, C2
      const bar = Math.floor(step / 8) % 4;
      const root = bossRoots[bar];

      // Relentless octave bass
      const bassMidi = step % 2 === 0 ? root : root + 12;
      this.playMusicNote(bassMidi, time, stepDur * 0.78, 0.19, 'sawtooth', 1050);

      // Heavy 4-on-the-floor kick
      if (step % 2 === 0) {
        this.playMusicKick(time, step % 4 === 0 ? 0.25 : 0.15);
      }

      // Urgent combat lead riff
      const leadPattern = [
        62, 0, 69, 65, 62, 0, 70, 69,
        62, 0, 69, 65, 67, 65, 64, 0,
        63, 0, 70, 67, 63, 0, 72, 70,
        60, 63, 67, 72, 70, 67, 65, 64,
      ];
      const note = leadPattern[step];
      if (note > 0) {
        this.playMusicNote(note, time, stepDur * 0.92, 0.13, 'square', 2200);
      }
      return;
    }

    if (track === 'victory') {
      // Uplifting triumphant resolution (Fmaj7 -> G6 -> Am9 -> Cmaj7)
      const roots = [41, 43, 45, 48];
      const bar = Math.floor(step / 8) % 4;
      if (step % 8 === 0) {
        this.playMusicNote(roots[bar], time, stepDur * 5.8, 0.18, 'triangle', 900);
      }
      const fanfare = [
        65, 69, 72, 76, 72, 69, 72, 0,
        67, 71, 74, 79, 74, 71, 74, 0,
        69, 72, 76, 81, 76, 72, 76, 0,
        72, 76, 79, 84, 79, 76, 84, 0,
      ];
      const note = fanfare[step];
      if (note > 0) {
        this.playMusicNote(note, time, stepDur * 1.65, 0.12, 'triangle', 3200);
      }
    }
  }

  // ==================== SOUND EFFECTS ====================

  public playFootstep(running = false) {
    if (!this.canTriggerCue('footstep', running ? 135 : 185)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      // Slight pitch variation per step for natural metallic-boot feel
      const jitter = 0.92 + Math.random() * 0.16;
      const baseHz = (running ? 165 : 138) * jitter;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(running ? 760 : 540, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(running ? 0.07 : 0.048, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      this.trackVoice(osc, 0.07);
      osc.start(now);
      osc.stop(now + 0.075);
    } catch {
      // ignore
    }
  }

  public playGravityShift(dir: GravityDir) {
    if (!this.canTriggerCue('grav', 90)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const baseFreq =
        dir === 'up' ? 340 : dir === 'down' ? 172 : dir === 'left' ? 235 : 268;

      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq * 0.68, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.13);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + 0.25);

      sub.type = 'sine';
      sub.frequency.setValueAtTime(baseFreq * 0.5, now);
      sub.frequency.exponentialRampToValueAtTime(baseFreq * 0.34, now + 0.24);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1750, now + 0.11);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.25);
      filter.Q.setValueAtTime(3.0, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc.connect(filter);
      sub.connect(gain);
      filter.connect(gain);
      gain.connect(out);

      this.trackVoice(osc, 0.27);
      this.trackVoice(sub, 0.27);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.27);
      sub.stop(now + 0.27);
    } catch {
      // ignore
    }
  }

  public playJump() {
    if (!this.canTriggerCue('jump', 95)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(250, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // ignore
    }
  }

  public playLand(intensity = 0.6) {
    if (!this.canTriggerCue('land', 85)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const vol = Math.min(0.16, 0.045 + intensity * 0.09);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.095);

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {
      // ignore
    }
  }

  public playCrystal(index = 0) {
    if (!this.canTriggerCue('crystal', 55)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5];
      const root = scale[index % scale.length];

      [root, root * 1.5, root * 2.0].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.045;
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.03, start + 0.24);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(idx === 2 ? 0.07 : 0.12, start + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);

        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.32);
        osc.start(start);
        osc.stop(start + 0.32);
      });
    } catch {
      // ignore
    }
  }

  public playCheckpoint() {
    if (!this.canTriggerCue('checkpoint', 220)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.095, t + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.28);
        osc.start(t);
        osc.stop(t + 0.28);
      });
    } catch {
      // ignore
    }
  }

  public playTrapPulse() {
    if (!this.canTriggerCue('trapPulse', 600)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.11);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150, now);
      filter.Q.setValueAtTime(2.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.13);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // ignore
    }
  }

  public playHazardHit() {
    if (!this.canTriggerCue('hazardHit', 160)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.25);

      sub.type = 'square';
      sub.frequency.setValueAtTime(95, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.22);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.28);
      this.trackVoice(sub, 0.28);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.28);
      sub.stop(now + 0.28);
    } catch {
      // ignore
    }
  }

  public playLevelFail() {
    if (!this.canTriggerCue('fail', 300)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [293.66, 261.63, 220.0, 164.81].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.09;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.36);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {
      // ignore
    }
  }

  public playPortalUnlock() {
    if (!this.canTriggerCue('portalUnlock', 350)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [329.63, 440.0, 554.37, 659.25, 880.0].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.048;
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.44);
        osc.start(t);
        osc.stop(t + 0.44);
      });
    } catch {
      // ignore
    }
  }

  public playPortalWin() {
    if (!this.canTriggerCue('portalWin', 350)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const chord = [392.0, 493.88, 587.33, 739.99, 880.0, 1174.66];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.06;
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);

        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.75);
        osc.start(t);
        osc.stop(t + 0.75);
      });
    } catch {
      // ignore
    }
  }

  public playAchievementUnlock() {
    if (!this.canTriggerCue('achievement', 350)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [587.33, 739.99, 880.0, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.07;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.5);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    } catch {
      // ignore
    }
  }

  public playSwitchActivate() {
    if (!this.canTriggerCue('switch', 120)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [523.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.24);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    } catch {
      // ignore
    }
  }

  public playDoorUnlock() {
    if (!this.canTriggerCue('door', 180)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [220, 329.63, 440, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = idx === 0 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.36);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {
      // ignore
    }
  }

  public playPlatformWarn() {
    if (!this.canTriggerCue('platWarn', 180)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.11);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // ignore
    }
  }

  public playUiClick() {
    if (!this.canTriggerCue('ui', 45)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(430, now + 0.045);

      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // ignore
    }
  }

  public playCoinCollect() {
    if (!this.canTriggerCue('coin', 55)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [987.77, 1318.51].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.17);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    } catch {
      // ignore
    }
  }

  public playRewardClaim() {
    if (!this.canTriggerCue('reward', 180)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.36);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {
      // ignore
    }
  }

  public playPurchase() {
    if (!this.canTriggerCue('purchase', 150)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [440, 587.33, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.05;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.26);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    } catch {
      // ignore
    }
  }

  public playEquip() {
    if (!this.canTriggerCue('equip', 100)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [310, 540].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.035;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.095, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.13);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    } catch {
      // ignore
    }
  }

  public playBossIntro() {
    if (!this.canTriggerCue('bossIntro', 600)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(68, now);
      bass.frequency.exponentialRampToValueAtTime(40, now + 0.92);
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(0.15, now + 0.08);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
      bass.connect(bassGain);
      bassGain.connect(out);
      this.trackVoice(bass, 1.0);
      bass.start(now);
      bass.stop(now + 1.0);

      [130.81, 196.0, 261.63].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + 0.14 + idx * 0.14;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.48);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    } catch {
      // ignore
    }
  }

  public playBossWarning() {
    if (!this.canTriggerCue('bossWarn', 220)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [0, 0.13].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + offset;
        osc.type = 'square';
        osc.frequency.setValueAtTime(680, t);
        osc.frequency.exponentialRampToValueAtTime(460, t + 0.09);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.065, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.11);
        osc.start(t);
        osc.stop(t + 0.11);
      });
    } catch {
      // ignore
    }
  }

  public playBossAttack(kind: BossAttackSfxKind = 'projectile') {
    if (!this.canTriggerCue('bossAttack', 140)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (kind === 'beam') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.34);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      } else if (kind === 'slam') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.28);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      } else if (kind === 'mine') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(290, now + 0.16);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      } else if (kind === 'gravity') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(490, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.15);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      }

      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.38);
      osc.start(now);
      osc.stop(now + 0.38);
    } catch {
      // ignore
    }
  }

  public playBossHit() {
    if (!this.canTriggerCue('bossHit', 110)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.24);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.27);
      osc.start(now);
      osc.stop(now + 0.27);
    } catch {
      // ignore
    }
  }

  public playBossDefeat() {
    if (!this.canTriggerCue('bossDefeat', 500)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sawtooth';
      boom.frequency.setValueAtTime(160, now);
      boom.frequency.exponentialRampToValueAtTime(36, now + 0.68);
      boomGain.gain.setValueAtTime(0.18, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      boom.connect(boomGain);
      boomGain.connect(out);
      this.trackVoice(boom, 0.74);
      boom.start(now);
      boom.stop(now + 0.74);

      [392.0, 493.88, 587.33, 783.99, 987.77].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + 0.12 + idx * 0.08;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.56);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.58);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    } catch {
      // ignore
    }
  }

  public playPowerBlast() {
    if (!this.canTriggerCue('powerBlast', 150)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.28);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {
      // ignore
    }
  }

  public playPowerShield() {
    if (!this.canTriggerCue('powerShield', 160)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      [330, 495, 660].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.04;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain);
        gain.connect(out);
        this.trackVoice(osc, 0.34);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    } catch {
      // ignore
    }
  }

  public playPowerFreeze() {
    if (!this.canTriggerCue('powerFreeze', 180)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.35);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {
      // ignore
    }
  }

  public playPowerDash() {
    if (!this.canTriggerCue('powerDash', 140)) return;
    const out = this.getSfxOut();
    const ctx = this.ctx;
    if (!ctx || !out) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.14);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc, 0.17);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SoundEngine();
