import { createCorridorAudio, type HuntCue } from './corridorAudio';
import type { SoundPreferences } from '@/types';
import { DEFAULT_SOUND_PREFERENCES } from './storage';
import { synthesizeStoryScene, type StorySceneAudioController, type StorySceneMixOptions } from './storyAudio';
import { createMapAudio, readMapVolumes, type MapCue } from './mapAudio';
import { loadDreamVoice, playDreamEndingAudio, type DreamEndingAudioController } from './dreamEndingAudio';
import { DREAM_VOICE_LINES, type DreamTimeline, type DreamVoiceId } from '@/features/ending/dreamEndingScript';

export type CinematicDirection = 'forward' | 'reverse';

export type AudioCue =
  | 'click'
  | 'hover'
  | 'stamp'
  | 'select'
  | 'illuminate'
  | 'countdown'
  | 'step'
  | 'trap'
  | 'awaken'
  | 'low_energy'
  | 'rotate'
  | 'obstacle'
  | 'hint'
  | 'correct'
  | 'drawer'
  | 'key'
  | 'unlock'
  | 'error'
  | 'victory'
  | 'libraryBook'
  | 'libraryPlacement'
  | 'libraryChains'
  | 'libraryDoor';

export interface MissingAudioAsset {
  key: 'ambient' | 'click' | 'unlock' | 'error' | 'victory';
  expectedPath: string;
  purpose: string;
}

/**
 * Missing licensed audio files expected under frontend/public/audio/.
 * Synthesized Web Audio SFX provide lightweight feedback until .mp3 assets are added.
 */
export const MISSING_AUDIO_ASSETS: readonly MissingAudioAsset[] = [
  {
    key: 'ambient',
    expectedPath: '/audio/ambient-midnight.mp3',
    purpose: 'Looping ambient midnight school soundtrack',
  },
  {
    key: 'click',
    expectedPath: '/audio/sfx-ui-click.mp3',
    purpose: 'Subtle UI button and hotspot interaction feedback',
  },
  {
    key: 'unlock',
    expectedPath: '/audio/sfx-unlock.mp3',
    purpose: 'Drawer, key, and door unlock chime',
  },
  {
    key: 'error',
    expectedPath: '/audio/sfx-error.mp3',
    purpose: 'Penalty, alarm, or wrong-attempt cue',
  },
  {
    key: 'victory',
    expectedPath: '/audio/sfx-victory.mp3',
    purpose: 'Room clear and main gate escape fanfare',
  },
];

interface ToneStep {
  freq: number;
  durationSec: number;
  offsetSec: number;
  type: OscillatorType;
  gain: number;
}

const SYNTH_CUE_STEPS: Record<AudioCue, readonly ToneStep[]> = {
  libraryBook: [
    { freq: 329.63, durationSec: 0.24, offsetSec: 0, type: 'sine', gain: 0.032 },
    { freq: 987.77, durationSec: 0.33, offsetSec: 0.06, type: 'triangle', gain: 0.023 },
  ],
  libraryPlacement: [
    { freq: 155, durationSec: 0.09, offsetSec: 0, type: 'triangle', gain: 0.052 },
    { freq: 740, durationSec: 0.2, offsetSec: 0.05, type: 'sine', gain: 0.03 },
  ],
  libraryChains: [
    { freq: 180, durationSec: 0.11, offsetSec: 0, type: 'square', gain: 0.022 },
    { freq: 710, durationSec: 0.22, offsetSec: 0.07, type: 'triangle', gain: 0.045 },
    { freq: 950, durationSec: 0.48, offsetSec: 0.17, type: 'sine', gain: 0.045 },
  ],
  libraryDoor: [
    { freq: 68, durationSec: 0.54, offsetSec: 0, type: 'triangle', gain: 0.055 },
    { freq: 114, durationSec: 0.7, offsetSec: 0.12, type: 'sawtooth', gain: 0.019 },
  ],
  click: [{ freq: 540, durationSec: 0.045, offsetSec: 0, type: 'sine', gain: 0.04 }],
  hover: [
    { freq: 392, durationSec: 0.06, offsetSec: 0, type: 'sine', gain: 0.018 },
    { freq: 523.25, durationSec: 0.08, offsetSec: 0.025, type: 'sine', gain: 0.014 },
  ],
  stamp: [
    { freq: 128, durationSec: 0.12, offsetSec: 0.09, type: 'triangle', gain: 0.06 },
    { freq: 91, durationSec: 0.18, offsetSec: 0.105, type: 'sine', gain: 0.072 },
  ],
  select: [
    { freq: 620, durationSec: 0.06, offsetSec: 0, type: 'triangle', gain: 0.045 },
  ],
  illuminate: [
    { freq: 493.88, durationSec: 0.09, offsetSec: 0, type: 'sine', gain: 0.04 },
  ],
  countdown: [
    { freq: 880, durationSec: 0.055, offsetSec: 0, type: 'sine', gain: 0.035 },
  ],
  step: [
    { freq: 165, durationSec: 0.04, offsetSec: 0, type: 'triangle', gain: 0.03 },
  ],
  trap: [
    { freq: 240, durationSec: 0.08, offsetSec: 0, type: 'sawtooth', gain: 0.045 },
    { freq: 145, durationSec: 0.14, offsetSec: 0.06, type: 'triangle', gain: 0.05 },
  ],
  awaken: [
    { freq: 185, durationSec: 0.12, offsetSec: 0, type: 'sawtooth', gain: 0.045 },
    { freq: 138, durationSec: 0.2, offsetSec: 0.1, type: 'sawtooth', gain: 0.045 },
    { freq: 110, durationSec: 0.24, offsetSec: 0.22, type: 'triangle', gain: 0.04 },
  ],
  low_energy: [
    { freq: 330, durationSec: 0.07, offsetSec: 0, type: 'sine', gain: 0.035 },
    { freq: 277.18, durationSec: 0.1, offsetSec: 0.07, type: 'sine', gain: 0.035 },
  ],
  rotate: [
    { freq: 480, durationSec: 0.045, offsetSec: 0, type: 'triangle', gain: 0.045 },
    { freq: 640, durationSec: 0.055, offsetSec: 0.035, type: 'sine', gain: 0.04 },
  ],
  obstacle: [
    { freq: 260, durationSec: 0.07, offsetSec: 0, type: 'triangle', gain: 0.035 },
  ],
  hint: [
    { freq: 440, durationSec: 0.09, offsetSec: 0, type: 'triangle', gain: 0.05 },
    { freq: 587.33, durationSec: 0.14, offsetSec: 0.07, type: 'sine', gain: 0.05 },
  ],
  correct: [
    { freq: 523.25, durationSec: 0.1, offsetSec: 0, type: 'triangle', gain: 0.06 },
    { freq: 659.25, durationSec: 0.16, offsetSec: 0.08, type: 'sine', gain: 0.06 },
  ],
  drawer: [
    { freq: 196, durationSec: 0.08, offsetSec: 0, type: 'triangle', gain: 0.06 },
    { freq: 293.66, durationSec: 0.12, offsetSec: 0.07, type: 'sine', gain: 0.06 },
  ],
  key: [
    { freq: 783.99, durationSec: 0.08, offsetSec: 0, type: 'sine', gain: 0.05 },
    { freq: 1046.5, durationSec: 0.18, offsetSec: 0.06, type: 'triangle', gain: 0.06 },
  ],
  unlock: [
    { freq: 392, durationSec: 0.09, offsetSec: 0, type: 'triangle', gain: 0.06 },
    { freq: 523.25, durationSec: 0.11, offsetSec: 0.08, type: 'sine', gain: 0.06 },
    { freq: 783.99, durationSec: 0.18, offsetSec: 0.16, type: 'sine', gain: 0.05 },
  ],
  error: [
    { freq: 210, durationSec: 0.1, offsetSec: 0, type: 'sawtooth', gain: 0.035 },
    { freq: 155, durationSec: 0.16, offsetSec: 0.08, type: 'triangle', gain: 0.04 },
  ],
  victory: [
    { freq: 523.25, durationSec: 0.11, offsetSec: 0, type: 'triangle', gain: 0.06 },
    { freq: 659.25, durationSec: 0.11, offsetSec: 0.09, type: 'triangle', gain: 0.06 },
    { freq: 783.99, durationSec: 0.12, offsetSec: 0.18, type: 'sine', gain: 0.06 },
    { freq: 1046.5, durationSec: 0.24, offsetSec: 0.27, type: 'sine', gain: 0.07 },
  ],
};

class AudioService {
  private preferences: SoundPreferences = { ...DEFAULT_SOUND_PREFERENCES };
  private musicActive = false;
  private corridorAudio?: ReturnType<typeof createCorridorAudio>;
  private corridorPaused = false;
  private mapAudio?: ReturnType<typeof createMapAudio>;
  private mapHandoff?: number;
  private mapRequested = false;
  private libraryRequested = false;
  private libraryMaster: GainNode | null = null;
  private libraryVoices: OscillatorNode[] = [];
  private librarySpeaking = false;
  private libraryDialoguePaused = false;
  private libraryDialogue?: { sync: () => void; stop: () => void; finish: () => Promise<void> };
  private playedLibraryDialogue = new Set<string>();
  private lastMapHover = -Infinity;
  private audioCtx: AudioContext | null = null;
  private classroomAmbientRequested = false;
  private classroomAmbientNodes: OscillatorNode[] = [];
  private classroomAmbientGain: GainNode | null = null;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    try {
      if (!this.audioCtx) {
        const AudioCtx =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) {
          return null;
        }
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => undefined);
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  syncPreferences(preferences: SoundPreferences): void {
    this.preferences = { ...preferences };
    if (this.mapRequested && !this.mapAudio) this.ensureMapAudio();
    this.updateMapAudioMix();
    this.mixLibraryMusic();
    this.libraryDialogue?.sync();
    this.corridorAudio?.mix(this.preferences, this.corridorPaused);
    if (!this.preferences.musicEnabled) {
      this.pauseMusic();
      this.stopClassroomAmbientNodes();
    } else if (this.classroomAmbientRequested) {
      this.startClassroomAmbientNodes();
    }
  }

  getPreferences(): SoundPreferences {
    return { ...this.preferences };
  }

  playMusic(): void {
    if (typeof window === 'undefined' || !this.preferences.musicEnabled) {
      return;
    }
    // /audio/ambient-midnight.mp3 is not yet present in public/audio/.
    this.musicActive = true;
  }

  pauseMusic(): void {
    this.musicActive = false;
  }

  startCorridorAudio(): void {
    this.stopMapAudio();
    const context = this.getAudioContext();
    if (context && !this.corridorAudio) this.corridorAudio = createCorridorAudio(context, this.preferences);
  }

  pauseCorridorAudio(paused: boolean): void {
    this.corridorPaused = paused;
    this.corridorAudio?.mix(this.preferences, paused);
  }

  playCorridorCue(cue: HuntCue, pan = 0): void {
    this.corridorAudio?.cue(cue, pan);
  }

  updateCorridorDanger(danger: number): void {
    this.corridorAudio?.danger(danger);
  }

  stopCorridorAudio(): void {
    this.corridorAudio?.stop();
    this.corridorAudio = undefined;
    this.corridorPaused = false;
  }

  startLibraryAmbience(): void {
    this.libraryRequested = true;
    this.stopMapAudio();
    this.mixLibraryMusic();
  }

  stopLibraryAmbience(): void {
    this.libraryRequested = false;
    this.mixLibraryMusic();
  }

  pauseLibraryDialogue(paused: boolean): void {
    this.libraryDialoguePaused = paused;
    this.libraryDialogue?.sync();
  }

  finishLibraryDialogue(): Promise<void> {
    return this.libraryDialogue?.finish() ?? Promise.resolve();
  }

  playLibraryDialogue(sessionId: string, clip: string): (() => void) | undefined {
    this.libraryDialogue?.stop();
    const playbackKey = `detention_librarian:${sessionId}:${clip}`;
    if (this.playedLibraryDialogue.has(playbackKey)) return;
    try {
      if (sessionStorage.getItem(playbackKey)) return;
    } catch {
      // In-memory playback tracking still works when browser storage is blocked.
    }

    const voice = new Audio(`/audio/library/${clip}.mp3`);
    let pending = false;
    let stopped = false;
    let finishWaiting: (() => void) | undefined;
    const canPlay = () => this.preferences.sfxEnabled && !this.libraryDialoguePaused;
    const restore = () => this.setLibrarySpeaking(false);
    const sync = () => {
      if (stopped) return;
      if (!canPlay()) {
        voice.pause();
        restore();
        if (!this.preferences.sfxEnabled) finishWaiting?.();
      } else if (voice.paused && !pending) {
        pending = true;
        void voice.play().catch(() => {
          // A trusted interaction can retry playback when autoplay is blocked.
          if (canPlay()) finishWaiting?.();
        }).finally(() => { pending = false; });
      }
    };
    const onPlaying = () => {
      if (!canPlay()) {
        sync();
        return;
      }
      this.setLibrarySpeaking(true);
      this.playedLibraryDialogue.add(playbackKey);
      try { sessionStorage.setItem(playbackKey, '1'); } catch { /* use the in-memory mark */ }
    };
    const stop = () => {
      if (stopped) return;
      stopped = true;
      window.removeEventListener('pointerdown', sync);
      window.removeEventListener('keydown', sync);
      voice.onplaying = voice.onpause = voice.onwaiting = voice.onended = voice.onerror = null;
      voice.pause();
      voice.removeAttribute('src');
      voice.load();
      this.libraryDialogue = undefined;
      restore();
      finishWaiting?.();
    };
    const finish = () => {
      if (!this.preferences.sfxEnabled || stopped) return Promise.resolve();
      return new Promise<void>((resolve) => {
        finishWaiting = resolve;
        sync();
      });
    };
    this.libraryDialogue = { sync, stop, finish };
    voice.onplaying = onPlaying;
    voice.onpause = voice.onwaiting = restore;
    voice.onended = voice.onerror = stop;
    window.addEventListener('pointerdown', sync);
    window.addEventListener('keydown', sync);
    sync();
    return stop;
  }

  private setLibrarySpeaking(speaking: boolean): void {
    if (this.librarySpeaking === speaking) return;
    this.librarySpeaking = speaking;
    const master = this.libraryMaster;
    if (!master) return;
    const now = master.context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(speaking ? 0.008 : 0.027, now, 0.12);
  }

  private mixLibraryMusic(): void {
    if (!this.libraryRequested || !this.preferences.musicEnabled) {
      for (const voice of this.libraryVoices) {
        voice.stop();
        voice.disconnect();
      }
      this.libraryVoices = [];
      this.libraryMaster?.disconnect();
      this.libraryMaster = null;
      return;
    }
    if (this.libraryMaster) return;
    const context = this.getAudioContext();
    if (!context) return;

    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.exponentialRampToValueAtTime(this.librarySpeaking ? 0.008 : 0.027, context.currentTime + 1.4);
    master.connect(context.destination);
    this.libraryMaster = master;

    const breath = context.createOscillator();
    const depth = context.createGain();
    breath.frequency.value = 0.17;
    depth.gain.value = 0.008;
    breath.connect(depth).connect(master.gain);
    breath.start();
    this.libraryVoices = [breath, ...[73.42, 110, 146.83, 174.61].map((frequency, index) => {
      const voice = context.createOscillator();
      const balance = context.createGain();
      voice.type = index === 1 ? 'triangle' : 'sine';
      voice.frequency.value = frequency;
      balance.gain.value = 0.46 / (index + 1);
      voice.connect(balance).connect(master);
      voice.start();
      return voice;
    })];
  }

  playLibraryRustle(kind: 'whisper' | 'page'): void {
    if (!this.preferences.sfxEnabled) return;
    const context = this.getAudioContext();
    if (!context) return;
    const duration = kind === 'whisper' ? 1.1 : 0.34;
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const fraction = i / samples.length;
      const flutter = kind === 'whisper' ? 0.55 + 0.45 * Math.sin(fraction * 28) : 1;
      samples[i] = (Math.random() * 2 - 1) * Math.sin(fraction * Math.PI) * flutter;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = kind === 'whisper' ? 920 : 2100;
    filter.Q.value = 0.72;
    gain.gain.value = kind === 'whisper' ? 0.095 : 0.067;
    source.connect(filter).connect(gain).connect(context.destination);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start();
  }

  startClassroomAmbience(): void {
    this.classroomAmbientRequested = true;
    this.startClassroomAmbientNodes();
  }

  stopClassroomAmbience(): void {
    this.classroomAmbientRequested = false;
    this.stopClassroomAmbientNodes();
  }

  private startClassroomAmbientNodes(): void {
    if (!this.classroomAmbientRequested || !this.preferences.musicEnabled || this.classroomAmbientNodes.length) return;
    const context = this.getAudioContext();
    if (!context) return;
    try {
      const master = context.createGain();
      master.gain.setValueAtTime(0.0001, context.currentTime);
      master.gain.exponentialRampToValueAtTime(0.018, context.currentTime + 1.5);
      master.connect(context.destination);
      const first = context.createOscillator();
      const second = context.createOscillator();
      first.type = 'sine';
      second.type = 'triangle';
      first.frequency.value = 55;
      second.frequency.value = 82.41;
      const firstGain = context.createGain();
      const secondGain = context.createGain();
      firstGain.gain.value = 0.72;
      secondGain.gain.value = 0.28;
      first.connect(firstGain); second.connect(secondGain);
      firstGain.connect(master); secondGain.connect(master);
      first.start(); second.start();
      this.classroomAmbientNodes = [first, second];
      this.classroomAmbientGain = master;
    } catch {
      this.stopClassroomAmbientNodes();
    }
  }

  private stopClassroomAmbientNodes(): void {
    const context = this.audioCtx;
    if (context && this.classroomAmbientGain) {
      const stopAt = context.currentTime + 0.25;
      try {
        this.classroomAmbientGain.gain.cancelScheduledValues(context.currentTime);
        this.classroomAmbientGain.gain.setTargetAtTime(0.0001, context.currentTime, 0.06);
        this.classroomAmbientNodes.forEach((node) => { try { node.stop(stopAt); } catch { /* already stopped */ } });
      } catch { /* browser audio teardown is best effort */ }
    }
    this.classroomAmbientNodes = [];
    this.classroomAmbientGain = null;
  }

  playSfx(cue: AudioCue): void {
    if (typeof window === 'undefined' || !this.preferences.sfxEnabled) {
      return;
    }

    const ctx = this.getAudioContext();
    if (!ctx) {
      return;
    }

    try {
      const steps = SYNTH_CUE_STEPS[cue];
      const baseTime = ctx.currentTime;

      for (const step of steps) {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        const startAt = baseTime + step.offsetSec;
        const endAt = startAt + step.durationSec;

        osc.type = step.type;
        osc.frequency.setValueAtTime(step.freq, startAt);

        gainNode.gain.setValueAtTime(0.0001, startAt);
        gainNode.gain.exponentialRampToValueAtTime(step.gain, startAt + 0.015);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, endAt);

        osc.connect(gainNode);
        gainNode.connect(this.mapAudio?.effects ?? ctx.destination);
        osc.onended = () => { osc.disconnect(); gainNode.disconnect(); };

        osc.start(startAt);
        osc.stop(endAt + 0.01);
      }
    } catch {
      // Audio playback must never break UI interactions.
    }
  }

  /**
   * Decode the boy's recorded dream-ending lines (only those with a `src`).
   * Resolves within `timeoutMs` so a slow or missing file never holds the ending.
   */
  async prepareDreamVoices(timeoutMs = 2500): Promise<Partial<Record<DreamVoiceId, AudioBuffer>>> {
    const recorded = DREAM_VOICE_LINES.filter(line => line.src);
    const context = recorded.length ? this.getAudioContext() : null;
    if (!context) return {};
    const loaded = Promise.all(recorded.map(async line => [line.id, await loadDreamVoice(context, line.src!)] as const));
    const timeout = new Promise<null>(resolve => window.setTimeout(() => resolve(null), timeoutMs));
    const result = await Promise.race([loaded, timeout]);
    if (!result) return {};
    return Object.fromEntries(result.filter(([, buffer]) => buffer)) as Partial<Record<DreamVoiceId, AudioBuffer>>;
  }

  /** Voice, breaths, ambience and bell of the dream ending, on one clock. */
  playDreamEnding(
    timeline: DreamTimeline,
    voices: Partial<Record<DreamVoiceId, AudioBuffer>>,
  ): DreamEndingAudioController | undefined {
    if (!this.preferences.musicEnabled && !this.preferences.sfxEnabled) return undefined;
    const context = this.getAudioContext();
    if (!context) return undefined;
    try {
      return playDreamEndingAudio(context, timeline, voices, this.preferences, readMapVolumes());
    } catch {
      return undefined;
    }
  }

  resumeStoryAudio(): void {
    if (this.audioCtx?.state === 'suspended') {
      void this.audioCtx.resume().catch(() => undefined);
    }
  }

  playStoryScene(
    index: number,
    chronological: boolean,
    options: StorySceneMixOptions = {},
  ): StorySceneAudioController | undefined {
    const includeEffects = options.includeEffects !== false;
    if (!this.preferences.musicEnabled && (!includeEffects || !this.preferences.sfxEnabled)) return;
    const context = this.getAudioContext();
    if (!context) return;
    return synthesizeStoryScene(context, index, chronological, this.preferences, options);
  }

  playRegistrationAmbience(): (() => void) | undefined {
    // The registration soundscape is the music layer only, so the header
    // music toggle can silence it completely (one-shot SFX stay separate).
    if (!this.preferences.musicEnabled) return undefined;
    const context = this.getAudioContext();
    if (!context) return;
    return synthesizeStoryScene(context, 2, false, this.preferences);
  }

  playRegistrationHover(): void {
    if (this.audioCtx?.state === 'running') this.playSfx('hover');
  }

  startMapAudio(): void {
    if (this.mapHandoff !== undefined) window.clearTimeout(this.mapHandoff);
    this.mapHandoff = undefined;
    this.mapRequested = true;
    this.ensureMapAudio();
  }

  private ensureMapAudio(): void {
    if (!this.preferences.musicEnabled && !this.preferences.sfxEnabled) return;
    const context = this.getAudioContext();
    if (!context || this.mapAudio) return;
    this.mapAudio = createMapAudio(context);
    this.updateMapAudioMix();
  }

  prepareMapAudio(): void {
    this.startMapAudio();
    this.mapHandoff = window.setTimeout(() => this.stopMapAudio(), 3000);
  }

  updateMapAudioMix(): void {
    this.mapAudio?.mix(this.preferences, readMapVolumes());
  }

  stopMapAudio(): void {
    if (this.mapHandoff !== undefined) window.clearTimeout(this.mapHandoff);
    this.mapHandoff = undefined;
    this.mapAudio?.stop();
    this.mapAudio = undefined;
    this.mapRequested = false;
    this.lastMapHover = -Infinity;
  }

  playMapHover(): void {
    if (typeof performance === 'undefined' || !this.audioCtx || this.audioCtx.state !== 'running') return;
    const now = performance.now();
    if (now - this.lastMapHover < 200) return;
    this.lastMapHover = now;
    this.playSfx('hover');
  }

  playMapCue(cue: MapCue): void {
    if (this.preferences.sfxEnabled) {
      this.resumeStoryAudio();
      this.mapAudio?.play(cue);
    }
  }

  private activeEntranceNodes: AudioNode[] = [];
  private activeEntranceTimers: number[] = [];

  stopWelcomeEntranceSequence(): void {
    if (typeof window === 'undefined') return;
    for (const timerId of this.activeEntranceTimers) {
      window.clearTimeout(timerId);
    }
    this.activeEntranceTimers = [];

    for (const node of this.activeEntranceNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped Web Audio nodes
      }
    }
    this.activeEntranceNodes = [];
  }

  stopCinematicTransitionSequence(): void {
    this.stopWelcomeEntranceSequence();
  }

  /**
   * Synthesizes the 3s cinematic home <-> entrance sequence.
   * Forward: wind, low drone, stone footsteps, wooden door creak, bass impact.
   * Reverse: the same palette re-ordered so the doors close and the camera retreats.
   * Purely procedural, so the animation never depends on missing audio files.
   */
  playCinematicTransitionSequence(direction: CinematicDirection): void {
    if (typeof window === 'undefined' || !this.preferences.sfxEnabled || !this.preferences.musicEnabled) {
      return;
    }

    this.stopWelcomeEntranceSequence();

    const ctx = this.getAudioContext();
    if (!ctx) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const totalSec = 3;
      const isForward = direction === 'forward';

      // 1. Eerie wind wash (filtered pink-ish noise)
      const bufferSize = Math.floor(ctx.sampleRate * totalSec);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = output[i];
      }

      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(200, now);
      windFilter.frequency.linearRampToValueAtTime(
        isForward ? 520 : 300,
        now + 1.6,
      );
      windFilter.frequency.linearRampToValueAtTime(160, now + totalSec);
      windFilter.Q.value = 1.3;

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.0001, now);
      windGain.gain.linearRampToValueAtTime(0.14, now + 0.55);
      windGain.gain.linearRampToValueAtTime(
        isForward ? 0.1 : 0.07,
        now + 1.8,
      );
      windGain.gain.linearRampToValueAtTime(0.0001, now + totalSec);

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSource.start(now);
      windSource.stop(now + totalSec + 0.05);
      this.activeEntranceNodes.push(windSource, windFilter, windGain);

      // 2. Low-frequency horror ambience / rising drone
      const drone = ctx.createOscillator();
      const droneGain = ctx.createGain();
      const droneFilter = ctx.createBiquadFilter();
      drone.type = 'triangle';
      drone.frequency.setValueAtTime(isForward ? 58.27 : 49, now);
      drone.frequency.linearRampToValueAtTime(
        isForward ? 65.41 : 55,
        now + totalSec,
      );
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 240;
      droneGain.gain.setValueAtTime(0.0001, now);
      droneGain.gain.linearRampToValueAtTime(0.06, now + 0.9);
      droneGain.gain.linearRampToValueAtTime(0.045, now + 2.45);
      droneGain.gain.linearRampToValueAtTime(0.0001, now + totalSec);
      drone.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(ctx.destination);
      drone.start(now);
      drone.stop(now + totalSec + 0.05);
      this.activeEntranceNodes.push(drone, droneFilter, droneGain);

      // 3. Footsteps on wet stone (heavier and faster while rushing inside)
      const stepOffsets = isForward
        ? [0.18, 0.62, 1.02, 1.38, 1.70, 1.98]
        : [0.22, 0.53, 0.87, 1.24, 1.65, 2.10];
      for (const offset of stepOffsets) {
        const stepOsc = ctx.createOscillator();
        const stepGain = ctx.createGain();
        const t0 = now + offset;
        stepOsc.type = 'sine';
        stepOsc.frequency.setValueAtTime(isForward ? 118 : 104, t0);
        stepOsc.frequency.exponentialRampToValueAtTime(40, t0 + 0.11);
        stepGain.gain.setValueAtTime(0.0001, t0);
        stepGain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.012);
        stepGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
        stepOsc.connect(stepGain);
        stepGain.connect(ctx.destination);
        stepOsc.start(t0);
        stepOsc.stop(t0 + 0.17);
        this.activeEntranceNodes.push(stepOsc, stepGain);
      }

      // 4. Heavy wooden door creak (opening forward / closing in reverse)
      const creakOsc = ctx.createOscillator();
      const creakFilter = ctx.createBiquadFilter();
      const creakGain = ctx.createGain();
      const cStart = now + (isForward ? 1.59 : 0.86);
      creakOsc.type = 'sawtooth';
      creakOsc.frequency.setValueAtTime(isForward ? 185 : 138, cStart);
      creakOsc.frequency.linearRampToValueAtTime(
        isForward ? 138 : 196,
        cStart + 0.24,
      );
      creakOsc.frequency.linearRampToValueAtTime(
        isForward ? 226 : 132,
        cStart + 0.52,
      );
      creakOsc.frequency.linearRampToValueAtTime(
        isForward ? 124 : 172,
        cStart + 0.72,
      );

      creakFilter.type = 'bandpass';
      creakFilter.frequency.setValueAtTime(560, cStart);
      creakFilter.frequency.linearRampToValueAtTime(760, cStart + 0.4);
      creakFilter.Q.value = 5;

      creakGain.gain.setValueAtTime(0.0001, cStart);
      creakGain.gain.linearRampToValueAtTime(0.055, cStart + 0.12);
      creakGain.gain.linearRampToValueAtTime(0.038, cStart + 0.5);
      creakGain.gain.exponentialRampToValueAtTime(0.0001, cStart + 0.74);

      creakOsc.connect(creakFilter);
      creakFilter.connect(creakGain);
      creakGain.connect(ctx.destination);
      creakOsc.start(cStart);
      creakOsc.stop(cStart + 0.78);
      this.activeEntranceNodes.push(creakOsc, creakFilter, creakGain);

      // 5. Subtle bass impact at the doorway threshold
      const impact = ctx.createOscillator();
      const impactGain = ctx.createGain();
      const impactTime = now + (isForward ? 2.25 : 0.36);
      impact.type = 'sine';
      impact.frequency.setValueAtTime(78, impactTime);
      impact.frequency.exponentialRampToValueAtTime(27, impactTime + 0.55);
      impactGain.gain.setValueAtTime(0.0001, impactTime);
      impactGain.gain.exponentialRampToValueAtTime(0.16, impactTime + 0.02);
      impactGain.gain.exponentialRampToValueAtTime(0.0001, impactTime + 0.62);
      impact.connect(impactGain);
      impactGain.connect(ctx.destination);
      impact.start(impactTime);
      impact.stop(impactTime + 0.65);
      this.activeEntranceNodes.push(impact, impactGain);

      // 6. Interior rush — hollow air pressure once through the doorway
      if (isForward) {
        const rushSource = ctx.createBufferSource();
        rushSource.buffer = noiseBuffer;
        const rushFilter = ctx.createBiquadFilter();
        rushFilter.type = 'lowpass';
        rushFilter.frequency.setValueAtTime(420, now + 2.12);
        rushFilter.frequency.linearRampToValueAtTime(180, now + 2.74);
        const rushGain = ctx.createGain();
        rushGain.gain.setValueAtTime(0.0001, now + 2.12);
        rushGain.gain.linearRampToValueAtTime(0.07, now + 2.32);
        rushGain.gain.linearRampToValueAtTime(0.0001, now + 2.90);
        rushSource.connect(rushFilter);
        rushFilter.connect(rushGain);
        rushGain.connect(ctx.destination);
        rushSource.start(now + 2.12);
        rushSource.stop(now + 2.95);
        this.activeEntranceNodes.push(rushSource, rushFilter, rushGain);
      }

      const cleanupId = window.setTimeout(() => {
        this.activeEntranceNodes = [];
        this.activeEntranceTimers = this.activeEntranceTimers.filter(
          (id) => id !== cleanupId,
        );
      }, 3200);
      this.activeEntranceTimers.push(cleanupId);
    } catch {
      // Ignore Web Audio errors if blocked by browser autoplay policy
    }
  }

  /** Backwards-compatible alias for the forward entrance sequence. */
  playWelcomeEntranceSequence(): void {
    this.playCinematicTransitionSequence('forward');
  }

  isMusicActive(): boolean {
    return this.musicActive && this.preferences.musicEnabled;
  }

  getMissingAudioAssets(): readonly MissingAudioAsset[] {
    return MISSING_AUDIO_ASSETS;
  }
}

export const audioService = new AudioService();
