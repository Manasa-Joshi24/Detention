import type { SoundPreferences } from '@/types';
import type { DreamCue, DreamTimeline, DreamVoiceId } from '@/features/ending/dreamEndingScript';

/**
 * Sound for the anime dream ending, scheduled on one AudioContext clock so the
 * voice, breaths and bell stay locked to the visual beats.
 *
 * - Ambience (music channel): a soft morning room tone with distant birdsong.
 * - Breaths (effects channel): short filtered-noise gasps, pants and a sigh.
 *   They are non-verbal body sounds, not a substitute for the boy's voice.
 * - Bell (effects channel): the story's familiar school bell, heard far away.
 * - Voice (effects channel): prerecorded dialogue buffers when supplied.
 */

export interface DreamMixLevels {
  /** 0–100, from the in-game volume sliders. */
  music: number;
  effects: number;
}

export interface DreamEndingAudioController {
  stop: () => void;
}

const voiceBuffers = new Map<string, Promise<AudioBuffer | null>>();

/** Fetch and decode a recorded line once; resolves null when it is missing or invalid. */
export function loadDreamVoice(context: BaseAudioContext, src: string): Promise<AudioBuffer | null> {
  let pending = voiceBuffers.get(src);
  if (!pending) {
    pending = fetch(src)
      .then(response => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
      .then(data => context.decodeAudioData(data))
      .catch(() => {
        voiceBuffers.delete(src); // allow a retry on the next ending
        return null;
      });
    voiceBuffers.set(src, pending);
  }
  return pending;
}

export function playDreamEndingAudio(
  context: AudioContext,
  timeline: DreamTimeline,
  voices: Partial<Record<DreamVoiceId, AudioBuffer>>,
  { musicEnabled, sfxEnabled }: SoundPreferences,
  levels: DreamMixLevels,
): DreamEndingAudioController {
  const start = context.currentTime + 0.03;
  const master = context.createGain();
  master.gain.value = 1;
  master.connect(context.destination);
  const music = context.createGain();
  music.gain.value = musicEnabled ? (levels.music / 100) : 0;
  music.connect(master);
  const effects = context.createGain();
  effects.gain.value = sfxEnabled ? (levels.effects / 100) : 0;
  effects.connect(master);

  const sources: AudioScheduledSourceNode[] = [];
  const track = <T extends AudioScheduledSourceNode>(source: T) => {
    sources.push(source);
    source.onended = () => source.disconnect();
    return source;
  };

  const noise = (() => {
    const seconds = 2;
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  })();

  const t = (ms: number) => start + ms / 1000;

  /** Ambience bed: warm room tone, soft air and an occasional bird. */
  const ambience = context.createGain();
  ambience.gain.value = 0.0001;
  ambience.connect(music);
  if (musicEnabled) {
    const air = track(context.createBufferSource());
    air.buffer = noise;
    air.loop = true;
    const airFilter = context.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 900;
    const airGain = context.createGain();
    airGain.gain.value = 0.05;
    air.connect(airFilter).connect(airGain).connect(ambience);
    air.start(start);
    [196, 293.66].forEach((frequency, index) => {
      const pad = track(context.createOscillator());
      pad.type = 'sine';
      pad.frequency.value = frequency;
      const padGain = context.createGain();
      padGain.gain.value = 0.012 / (1 + index);
      pad.connect(padGain).connect(ambience);
      pad.start(start);
    });
    // Distant birdsong in the morning scenes only.
    const birdTimes = [3.4, 5.9, 9.8, 11.2, 14.6, 16.9];
    birdTimes.forEach((at, index) => {
      const atMs = at * 1000;
      if (atMs >= timeline.scenes.suspense[0]) return;
      for (let chirp = 0; chirp < 2 + (index % 2); chirp += 1) {
        const osc = track(context.createOscillator());
        const gain = context.createGain();
        const onset = t(atMs) + chirp * 0.13;
        const base = 2600 + (index % 3) * 420;
        osc.frequency.setValueAtTime(base, onset);
        osc.frequency.exponentialRampToValueAtTime(base * 1.45, onset + 0.08);
        gain.gain.setValueAtTime(0.0001, onset);
        gain.gain.exponentialRampToValueAtTime(0.006, onset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.1);
        osc.connect(gain).connect(ambience);
        osc.start(onset);
        osc.stop(onset + 0.12);
      }
    });
  }

  /** Breath: band-passed noise with a breath-shaped envelope. */
  function breath(atMs: number, durationMs: number, from: number, to: number, volume: number, attackShare = 0.35) {
    const source = track(context.createBufferSource());
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    const gain = context.createGain();
    const onset = t(atMs);
    const end = onset + durationMs / 1000;
    filter.frequency.setValueAtTime(from, onset);
    filter.frequency.exponentialRampToValueAtTime(to, end);
    gain.gain.setValueAtTime(0.0001, onset);
    gain.gain.exponentialRampToValueAtTime(volume, onset + (durationMs / 1000) * attackShare);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(filter).connect(gain).connect(effects);
    source.start(onset, Math.random());
    source.stop(end + 0.02);
  }

  /** The story's school bell (563 Hz partials), far away: filtered, quiet, with a late echo. */
  function bell(atMs: number) {
    const lowpass = context.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1500;
    const bus = context.createGain();
    bus.gain.value = 0.55;
    const echo = context.createDelay(1);
    echo.delayTime.value = 0.32;
    const echoGain = context.createGain();
    echoGain.gain.value = 0.28;
    lowpass.connect(bus).connect(effects);
    bus.connect(echo).connect(echoGain).connect(effects);
    [1, 2.01, 2.76, 4.09].forEach((partial, index) => {
      const osc = track(context.createOscillator());
      const gain = context.createGain();
      const onset = t(atMs);
      const length = 3.6 / (1 + index * 0.52);
      const volume = 0.05 / (1 + index * 1.8);
      osc.frequency.value = 563 * partial;
      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.exponentialRampToValueAtTime(volume, onset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + length);
      osc.connect(gain).connect(lowpass);
      osc.start(onset);
      osc.stop(onset + length + 0.05);
    });
  }

  function voice(atMs: number, buffer: AudioBuffer) {
    const source = track(context.createBufferSource());
    source.buffer = buffer;
    source.connect(effects);
    source.start(t(atMs));
  }

  const hasVoice = (id: DreamVoiceId) => Boolean(voices[id]);

  for (const beat of timeline.beats) {
    const cue: DreamCue | undefined = beat.cue;
    if (!cue) continue;
    switch (cue.kind) {
      case 'ambienceIn':
        ambience.gain.setValueAtTime(0.0001, t(beat.at));
        ambience.gain.exponentialRampToValueAtTime(1, t(beat.at + 2400));
        break;
      case 'ambienceOut':
        ambience.gain.setValueAtTime(1, t(beat.at));
        ambience.gain.exponentialRampToValueAtTime(0.0001, t(beat.at + cue.durationMs));
        break;
      case 'gasp':
        // Sharp inhale as he jolts awake.
        breath(beat.at, 420, 1500, 2600, 0.22, 0.25);
        breath(beat.at + 480, 520, 1100, 700, 0.09, 0.2);
        break;
      case 'pant':
        // Fast shaky breathing leading into the first line ("Hah… hah…").
        if (!hasVoice('awakening')) {
          for (let i = 0; i < 2; i += 1) {
            breath(beat.at + i * 640, 260, 1700, 2200, 0.13, 0.3);
            breath(beat.at + i * 640 + 290, 300, 1200, 800, 0.1, 0.2);
          }
        }
        break;
      case 'sigh':
        // Long relieved exhale before "Thank goodness…".
        breath(beat.at, 380, 1300, 1900, 0.07, 0.5);
        breath(beat.at + 420, 900, 900, 380, 0.12, 0.15); // ends ~1.3 s after onset, before the next line
        break;
      case 'bell':
        bell(beat.at);
        break;
      case 'voice': {
        const buffer = voices[cue.id];
        if (buffer) voice(beat.at, buffer);
        break;
      }
    }
  }

  let stopped = false;
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.25);
      for (const source of sources) {
        try { source.stop(now + 0.3); } catch { /* already stopped */ }
      }
      window.setTimeout(() => master.disconnect(), 400);
    },
  };
}
