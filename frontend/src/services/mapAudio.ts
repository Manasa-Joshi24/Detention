import type { SoundPreferences } from "@/types";
import { readStorageJson, writeStorageJson } from "./storage";

export type MapCue = "rattle" | "portal" | "gate" | "reveal";

export interface MapVolumes { music: number; effects: number }

const volumeKey = "detention_midnight_escape_map_volume";
const defaults: MapVolumes = { music: 28, effects: 45 };

export function readMapVolumes(): MapVolumes {
  const values = readStorageJson<Partial<MapVolumes> | null>(volumeKey, defaults);
  return {
    music: typeof values?.music === "number" ? Math.min(100, Math.max(0, values.music)) : defaults.music,
    effects: typeof values?.effects === "number" ? Math.min(100, Math.max(0, values.effects)) : defaults.effects,
  };
}

export function saveMapVolumes(volumes: MapVolumes) {
  writeStorageJson(volumeKey, volumes);
}

function glide(param: AudioParam, target: number, context: AudioContext, time = .09) {
  if (context.state !== "running") {
    param.value = target;
    return;
  }
  param.setTargetAtTime(target, context.currentTime, time);
}

function filteredNoise(context: AudioContext, seconds: number) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < data.length; i++) {
    previous = .91 * previous + .09 * (Math.random() * 2 - 1);
    data[i] = previous;
  }
  return buffer;
}

function note(context: AudioContext, bus: AudioNode, at: number, duration: number, hz: number, endHz: number,
  volume: number, shape: OscillatorType = "sine") {
  const wave = context.createOscillator();
  const level = context.createGain();
  wave.type = shape;
  wave.frequency.setValueAtTime(hz, at);
  wave.frequency.exponentialRampToValueAtTime(endHz, at + duration);
  level.gain.setValueAtTime(.0001, at);
  level.gain.exponentialRampToValueAtTime(volume, at + Math.min(duration * .25, .06));
  level.gain.exponentialRampToValueAtTime(.0001, at + duration);
  wave.connect(level).connect(bus);
  wave.onended = () => { wave.disconnect(); level.disconnect(); };
  wave.start(at);
  wave.stop(at + duration + .01);
}

export function createMapAudio(context: AudioContext) {
  const master = context.createGain();
  const music = context.createGain();
  const environment = context.createGain();
  const effects = context.createGain();
  [music, environment, effects].forEach(bus => { bus.gain.value = 0; bus.connect(master); });
  master.connect(context.destination);

  const sources: AudioScheduledSourceNode[] = [];
  const wind = context.createBufferSource();
  const windFilter = context.createBiquadFilter();
  const loopSeconds = 16;
  const windBuffer = filteredNoise(context, loopSeconds);
  const samples = windBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / context.sampleRate;
    const breeze = .44 + .25 * Math.cos(Math.PI * 4 * t / loopSeconds) + .14 * Math.sin(Math.PI * 6 * t / loopSeconds);
    const wood = t - 9;
    const creak = wood > 0 && wood < 1.25
      ? Math.sin(2 * Math.PI * wood * (218 - 28 * wood)) * Math.sin(Math.PI * wood / 1.25) * .09
      : 0;
    samples[i] = breeze * samples[i] + creak;
  }
  wind.buffer = windBuffer;
  wind.loop = true;
  windFilter.type = "lowpass";
  windFilter.frequency.value = 490;
  wind.connect(windFilter).connect(environment);
  wind.start();
  sources.push(wind);

  const modifiers: AudioNode[] = [windFilter];
  [55, 82.41, 110, 130.81].forEach((hz, index) => {
    const voice = context.createOscillator();
    const swell = context.createOscillator();
    const level = context.createGain();
    const depth = context.createGain();
    voice.frequency.value = hz;
    voice.type = index === 1 ? "triangle" : "sine";
    voice.detune.value = index % 2 ? 2 : -3;
    level.gain.value = .035 / (1 + index * .45);
    swell.frequency.value = .064 + index * .017;
    depth.gain.value = level.gain.value * .55;
    swell.connect(depth).connect(level.gain);
    voice.connect(level).connect(music);
    voice.start();
    swell.start();
    sources.push(voice, swell);
    modifiers.push(level, depth);
  });

  let stopped = false;
  const noise = filteredNoise(context, 1);
  return {
    effects,
    mix(preferences: SoundPreferences, volumes: MapVolumes) {
      const bed = preferences.musicEnabled ? volumes.music / 100 : 0;
      glide(music.gain, bed, context);
      glide(environment.gain, bed * .72, context);
      glide(effects.gain, preferences.sfxEnabled ? volumes.effects / 100 : 0, context, .025);
    },
    play(cue: MapCue) {
      if (stopped) return;
      const start = context.currentTime + .01;
      if (cue === "rattle" || cue === "portal") {
        const burst = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        burst.buffer = noise;
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(cue === "portal" ? 280 : 870, start);
        filter.frequency.exponentialRampToValueAtTime(cue === "portal" ? 1360 : 360, start + .55);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(.35, start + (cue === "portal" ? .19 : .025));
        gain.gain.exponentialRampToValueAtTime(.0001, start + .68);
        burst.connect(filter).connect(gain).connect(effects);
        burst.onended = () => { burst.disconnect(); filter.disconnect(); gain.disconnect(); };
        burst.start(start);
        burst.stop(start + .7);
        if (cue === "rattle") {
          [.01, .085, .18].forEach((offset, index) =>
            note(context, effects, start + offset, .16, 185 + index * 65, 110, .13, "triangle"));
        } else {
          note(context, effects, start + .04, .64, 128, 52, .13, "triangle");
        }
      } else {
        const notes = cue === "gate" ? [65.41, 196, 261.63, 392, 523.25] : [392, 523.25, 659.25];
        notes.forEach((hz, index) =>
          note(context, effects, start + index * .105, cue === "gate" ? .85 : .44, hz, hz * .995, .12 / (1 + index * .15)));
      }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const stopAt = context.currentTime + (context.state === "running" ? .62 : 0);
      glide(master.gain, 0, context, .12);
      wind.onended = () => {
        [...sources, ...modifiers, music, environment, effects, master].forEach(node => node.disconnect());
      };
      if (stopAt === context.currentTime || context.state !== "running") master.disconnect();
      sources.forEach(source => source.stop(stopAt));
    },
  };
}
