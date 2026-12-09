import type { SoundPreferences } from "@/types";

export type HuntCue = "walk" | "run" | "sneak" | "monster" | "growl" | "whisper" | "glass"
  | "locker" | "shift" | "key" | "capture" | "unlock" | "slam";

const cues: Record<HuntCue, [frequency: number, duration: number, volume: number, noise: boolean]> = {
  walk: [115, .17, .14, true], run: [140, .15, .22, true], sneak: [185, .12, .045, true],
  monster: [59, .36, .19, true], growl: [57, .78, .18, true], whisper: [990, 1.08, .09, true],
  glass: [2400, .37, .31, true], locker: [700, .24, .21, true], shift: [105, .68, .26, true],
  key: [783, .32, .16, false], capture: [52, .8, .21, true], unlock: [415, .55, .16, false],
  slam: [81, .69, .28, true],
};

export function createCorridorAudio(context: AudioContext, preferences: SoundPreferences) {
  const music = context.createGain();
  const effects = context.createGain();
  const chase = context.createGain();
  const pulse = context.createGain();
  music.gain.value = 0;
  effects.gain.value = 0;
  music.connect(context.destination);
  effects.connect(context.destination);
  chase.connect(music);
  pulse.connect(effects);
  chase.gain.value = 0;
  pulse.gain.value = 0;
  const drone = context.createOscillator();
  const tension = context.createOscillator();
  const heart = context.createOscillator();
  drone.frequency.value = 49;
  tension.frequency.value = 73.42;
  tension.type = "triangle";
  heart.frequency.value = 58;
  const beat = context.createOscillator();
  beat.frequency.value = 1.25;
  const beatShape = context.createWaveShaper();
  const beatDepth = context.createGain();
  beatDepth.gain.value = .012;
  beatShape.curve = Float32Array.from({ length: 64 }, (_, i) => Math.max(0, i / 63 * 2 - 1) ** 10);
  beat.connect(beatShape).connect(beatDepth).connect(pulse.gain);
  drone.connect(music);
  tension.connect(chase);
  heart.connect(pulse);
  const sustained = [drone, tension, heart, beat];
  sustained.forEach(source => source.start());
  const activeCues = new Set<AudioScheduledSourceNode>();
  const noise = context.createBuffer(1, Math.ceil(context.sampleRate * 1.1), context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  let paused = false;
  let current = preferences;

  function mix(next: SoundPreferences, isPaused: boolean) {
    current = next;
    paused = isPaused;
    const now = context.currentTime;
    music.gain.setTargetAtTime(!paused && current.musicEnabled ? .023 : 0, now, .075);
    effects.gain.setTargetAtTime(!paused && current.sfxEnabled ? 1 : 0, now, .045);
  }
  mix(preferences, false);

  return {
    mix,
    danger(value: number) {
      const now = context.currentTime;
      chase.gain.setTargetAtTime(value * .78, now, .18);
      beat.frequency.setTargetAtTime(1 + value * 2.6, now, .12);
      beatDepth.gain.setTargetAtTime(value * .15, now, .18);
    },
    cue(kind: HuntCue, pan = 0) {
      if (paused || !current.sfxEnabled) return;
      const [frequency, duration, volume, rustle] = cues[kind];
      const now = context.currentTime;
      const envelope = context.createGain();
      const placement = context.createStereoPanner();
      placement.pan.value = Math.max(-1, Math.min(1, pan));
      envelope.gain.setValueAtTime(.0001, now);
      envelope.gain.exponentialRampToValueAtTime(volume, now + .025);
      envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
      envelope.connect(placement).connect(effects);
      let source: AudioScheduledSourceNode;
      let filter: BiquadFilterNode | null = null;
      if (rustle) {
        const sample = context.createBufferSource();
        sample.buffer = noise;
        filter = context.createBiquadFilter();
        filter.type = kind === "glass" ? "highpass" : "bandpass";
        filter.frequency.setValueAtTime(frequency, now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * .52), now + duration);
        filter.Q.value = kind === "growl" ? 2.5 : .65;
        sample.connect(filter).connect(envelope);
        source = sample;
      } else {
        const tone = context.createOscillator();
        tone.type = "triangle";
        tone.frequency.setValueAtTime(frequency, now);
        tone.frequency.setValueAtTime(frequency * 1.5, now + duration / 2);
        tone.connect(envelope);
        source = tone;
      }
      activeCues.add(source);
      source.onended = () => {
        activeCues.delete(source);
        source.disconnect();
        filter?.disconnect();
        envelope.disconnect();
        placement.disconnect();
      };
      source.start(now);
      source.stop(now + duration);
    },
    stop() {
      sustained.forEach(source => { source.stop(); source.disconnect(); });
      activeCues.forEach(source => source.stop());
      music.disconnect();
      effects.disconnect();
      chase.disconnect();
      pulse.disconnect();
      beatShape.disconnect();
      beatDepth.disconnect();
    },
  };
}
