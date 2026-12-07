import type { SoundPreferences } from '@/types';
import { DEFAULT_SOUND_PREFERENCES } from './storage';

export type AudioCue =
  | 'click'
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
  | 'victory';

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
  click: [{ freq: 540, durationSec: 0.045, offsetSec: 0, type: 'sine', gain: 0.04 }],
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
  private audioCtx: AudioContext | null = null;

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
        void this.audioCtx.resume();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  syncPreferences(preferences: SoundPreferences): void {
    this.preferences = { ...preferences };
    if (!this.preferences.musicEnabled) {
      this.pauseMusic();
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
        gainNode.connect(ctx.destination);

        osc.start(startAt);
        osc.stop(endAt + 0.01);
      }
    } catch {
      // Audio playback must never break UI interactions.
    }
  }

  isMusicActive(): boolean {
    return this.musicActive && this.preferences.musicEnabled;
  }

  getMissingAudioAssets(): readonly MissingAudioAsset[] {
    return MISSING_AUDIO_ASSETS;
  }
}

export const audioService = new AudioService();
