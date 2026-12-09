import { STORY_ROOM_REVEAL_TIMES } from '@/data/storyCinematics';
import type { SoundPreferences } from '@/types';

export interface StorySceneMixOptions {
  includeEffects?: boolean;
  includeAir?: boolean;
  initialMusicLevel?: number;
}

export type StorySceneAudioController = (() => void) & {
  setMusicLevel: (level: number, fadeSeconds?: number) => void;
};

export function synthesizeStoryScene(
  context: AudioContext,
  scene: number,
  chronological: boolean,
  { musicEnabled, sfxEnabled }: SoundPreferences,
  { includeEffects = true, includeAir = true, initialMusicLevel = 1 }: StorySceneMixOptions = {},
): StorySceneAudioController {
  const start = context.currentTime + 0.025;
  const output = context.createGain();
  output.gain.setValueAtTime(musicEnabled ? Math.max(0, Math.min(1, initialMusicLevel)) : 1, start);
  output.connect(context.destination);
  const sources: AudioScheduledSourceNode[] = [];
  let noise: AudioBuffer | undefined;

  function holdOutputGain(at: number) {
    const gain = output.gain as AudioParam & { cancelAndHoldAtTime?: (time: number) => AudioParam };
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(at);
    else {
      gain.cancelScheduledValues(at);
      gain.setValueAtTime(gain.value, at);
    }
  }

  function tone(
    at: number, frequency: number, duration: number, volume: number,
    type: OscillatorType = 'sine', endFrequency = frequency, attack = 0.012,
  ) {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start + at);
    if (endFrequency !== frequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + at + duration);
    voice(oscillator, at, duration, volume, attack);
  }

  function voice(source: AudioScheduledSourceNode, at: number, duration: number, volume: number, attack: number, filter?: BiquadFilterNode) {
    const gain = context.createGain();
    const onset = start + at;
    gain.gain.setValueAtTime(0.0001, onset);
    gain.gain.exponentialRampToValueAtTime(volume, onset + attack);
    if (duration !== Infinity) {
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + duration);

    }
    source.connect(filter ?? gain);
    filter?.connect(gain);
    gain.connect(output);
    source.onended = () => {
      source.disconnect();
      filter?.disconnect();
      gain.disconnect();
    };
    sources.push(source);
    source.start(onset);
    if (duration !== Infinity) source.stop(onset + duration + 0.02);
  }

  function air(at: number, duration: number, frequency: number, volume: number, attack: number, q = 0.8) {
    if (!noise) {
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    voice(source, at, duration, volume, attack, filter);
  }

  function bell(at: number, note: number, length: number, volume: number) {
    [1, 2.01, 2.76, 4.09].forEach((partial, index) => {
      tone(at, note * partial, length / (1 + index * 0.52), volume / (1 + index * 1.8));
    });
  }

  if (musicEnabled) {
    // A quiet, dissonant room tone that changes harmony after dusk.
    const root = [73.42, 65.41, 55, 65.41][scene];
    [root, root * 1.5, root * (scene < 2 ? 2 : 2.12)].forEach((frequency, index) => {
      tone(0, frequency, Infinity, 0.016 / (1 + index * 0.7), 'sine', frequency, 1.2);
    });
    // The continuous air bed is part of the ambience layer (not one-shot SFX),
    // so the music toggle genuinely silences the room.
    if (includeAir && scene === 2) air(0, Infinity, 425, 0.15, 1.5, 1);
    if (includeAir && scene === 3) air(0, Infinity, 750, 0.068, 1.1, 3.5);
  }

  if (includeEffects && sfxEnabled) {
    switch (scene) {
      case 0:
        if (chronological) bell(0.18, 563, 2.4, 0.045);
        break;
      case 1:
        if (chronological) {
          for (let i = 0; i < 8; i++) {
            const tick = 0.23 + i * 0.62;
            air(tick, 0.055, i % 2 ? 2100 : 1350, 0.058, 0.004, 2);
            tone(tick, 330, 0.045, 0.009, 'triangle', 220);
          }
          [1.03, 1.59, 2.17, 2.83].forEach((at, i) => {
            tone(at, 112, 0.18, 0.048 - i * 0.006, 'sine', 40);
            air(at, 0.18, 230, 0.12 - i * 0.018, 0.018);
          });
          air(3.29, 0.14, 1400, 0.12, 0.006, 2);
          air(3.45, 0.3, 750, 0.18, 0.005, 1.6);
          bell(3.45, 420, 0.43, 0.032);
        }
        break;
      case 2:
        if (chronological) {
          [0.02, 0.86, 1.7].forEach(at => bell(at, 196, 2.6, 0.05));
          [0.3, 0.48, 1.08, 1.26, 1.77, 1.95].forEach(at =>
            tone(at, 86, 0.18, 0.048, 'sine', 35, 0.025),
          );
        }
        break;
      case 3:
        STORY_ROOM_REVEAL_TIMES.forEach((at, index) => {
          bell(at, [329.63, 392, 440, 523.25][index], 1.4, 0.034);
        });
        break;
    }
  }

  let stopped = false;
  const stop = (() => {
    if (stopped) return;
    stopped = true;
    const now = context.currentTime;
    if (context.state !== 'running') {
      output.disconnect();
      sources.forEach(source => {
        try { source.stop(); } catch { /* Already stopped. */ }
      });
      return;
    }
    holdOutputGain(now);
    output.gain.linearRampToValueAtTime(0, now + 0.12);
    sources.forEach(source => {
      try { source.stop(now + 0.14); } catch { /* Already stopped. */ }
    });
    const tail = context.createConstantSource();
    tail.onended = () => output.disconnect();
    tail.start(now);
    tail.stop(now + 0.15);
  }) as StorySceneAudioController;

  stop.setMusicLevel = (level, fadeSeconds = 0.4) => {
    if (stopped || !musicEnabled) return;
    const now = context.currentTime;
    const target = Math.max(0, Math.min(1, level));
    holdOutputGain(now);
    output.gain.linearRampToValueAtTime(target, now + Math.max(0, fadeSeconds));
  };

  return stop;
}
