import type { DreamStage, DreamTimeline } from '@/features/ending/dreamEndingScript';

/**
 * Emotional score for the anime dream ending, synthesized with Web Audio (the
 * project has no licensed music files). It follows the story beat by beat:
 *
 * - Dream dissolve: an airy shimmer and a soft major-seventh string swell.
 * - Awakening: a low uneasy drone, a faint dissonant string and a heartbeat
 *   that starts racing and slows as he catches his breath.
 * - Realization: a gentle piano and strings progression (IV–V–iii–vi, the
 *   warm, bittersweet progression typical of anime endings), resolving to the
 *   home chord on "It's finally over."
 * - Final suspense: the music thins out before the bell, then a quiet,
 *   unresolved minor colour under the black screen and "…or was it?".
 *
 * All instruments go through one score bus (ducked under the dialogue) and a
 * shared synthetic room reverb, into the music channel (so the music toggle
 * and volume slider apply).
 */

export interface ScoreContext {
  context: AudioContext;
  timeline: DreamTimeline;
  /** Music channel (respects the music toggle and volume). */
  music: AudioNode;
  /** Absolute AudioContext time for a timeline position in ms. */
  t: (ms: number) => number;
  /** Register a source so stop() can end it. */
  track: <T extends AudioScheduledSourceNode>(source: T) => T;
  noise: AudioBuffer;
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** A simple synthetic hall: decaying stereo noise impulse. */
function createReverb(context: AudioContext, seconds = 3.2) {
  const length = Math.floor(context.sampleRate * seconds);
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
  }
  const convolver = context.createConvolver();
  convolver.buffer = impulse;
  return convolver;
}

export function playDreamScore({ context, timeline, music, t, track, noise }: ScoreContext) {
  const stageAt = (stage: DreamStage) => timeline.beats.find(beat => beat.stage === stage)?.at ?? timeline.total;
  const bellAt = timeline.beats.find(beat => beat.cue?.kind === 'bell')?.at ?? stageAt('black');
  const { transition, awakening, realization } = timeline.scenes;
  const { lines } = timeline;

  // Bus → (dry + reverb) → music channel.
  // Level chosen so that at the default music volume the score sits ~6–9 dB
  // under the voice while he speaks, and clearly present between lines.
  const LEVEL = 1.8;
  const bus = context.createGain();
  bus.gain.value = LEVEL;
  const dry = context.createGain();
  dry.gain.value = 0.8;
  const reverb = createReverb(context);
  const wet = context.createGain();
  wet.gain.value = 0.55;
  bus.connect(dry).connect(music);
  bus.connect(reverb).connect(wet).connect(music);

  // Duck the score under each spoken line so the voice stays in front.
  for (const [startMs, endMs] of Object.values(lines)) {
    bus.gain.setTargetAtTime(LEVEL * 0.45, t(startMs - 150), 0.08);
    bus.gain.setTargetAtTime(LEVEL, t(endMs + 200), 0.35);
  }

  /** Piano-like note: a few partials with a hammer attack and natural decay. */
  function piano(atMs: number, midi: number, velocity: number, lengthS = 3.2) {
    const onset = t(atMs);
    const lowpass = context.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(2800 + velocity * 2500, onset);
    lowpass.frequency.exponentialRampToValueAtTime(900, onset + lengthS);
    const out = context.createGain();
    out.gain.setValueAtTime(0.0001, onset);
    out.gain.exponentialRampToValueAtTime(velocity, onset + 0.006);
    out.gain.exponentialRampToValueAtTime(velocity * 0.35, onset + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0001, onset + lengthS);
    lowpass.connect(out).connect(bus);
    [[1, 1], [2.002, 0.42], [3.005, 0.18], [4.01, 0.08]].forEach(([ratio, level]) => {
      const osc = track(context.createOscillator());
      osc.type = 'sine';
      osc.frequency.value = hz(midi) * ratio;
      const g = context.createGain();
      g.gain.value = level;
      osc.connect(g).connect(lowpass);
      osc.start(onset);
      osc.stop(onset + lengthS + 0.05);
    });
  }

  /** Warm string pad: detuned saws through a soft low-pass, slow swell in and out. */
  function strings(atMs: number, endMs: number, midis: number[], level: number, attackS = 1.2, releaseS = 1.6, brightness = 1300) {
    const onset = t(atMs);
    const end = t(endMs);
    const lowpass = context.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = brightness;
    lowpass.Q.value = 0.4;
    const out = context.createGain();
    out.gain.setValueAtTime(0.0001, onset);
    out.gain.linearRampToValueAtTime(level, onset + attackS);
    out.gain.setValueAtTime(level, Math.max(onset + attackS, end));
    out.gain.linearRampToValueAtTime(0.0001, Math.max(onset + attackS, end) + releaseS);
    lowpass.connect(out).connect(bus);
    for (const midi of midis) {
      for (const cents of [-7, 6]) {
        const osc = track(context.createOscillator());
        osc.type = 'sawtooth';
        osc.frequency.value = hz(midi);
        osc.detune.value = cents;
        const g = context.createGain();
        g.gain.value = 1 / (midis.length * 2);
        osc.connect(g).connect(lowpass);
        osc.start(onset);
        osc.stop(Math.max(onset + attackS, end) + releaseS + 0.1);
      }
    }
  }

  /** Low sine drone with a slow tremble. */
  function drone(atMs: number, endMs: number, midis: number[], level: number) {
    const onset = t(atMs);
    const end = t(endMs);
    const out = context.createGain();
    out.gain.setValueAtTime(0.0001, onset);
    out.gain.linearRampToValueAtTime(level, onset + 1.4);
    out.gain.setValueAtTime(level, end);
    out.gain.linearRampToValueAtTime(0.0001, end + 1.8);
    out.connect(bus);
    const lfo = track(context.createOscillator());
    lfo.frequency.value = 0.35;
    const depth = context.createGain();
    depth.gain.value = level * 0.3;
    lfo.connect(depth).connect(out.gain);
    lfo.start(onset);
    lfo.stop(end + 2);
    for (const midi of midis) {
      const osc = track(context.createOscillator());
      osc.type = 'sine';
      osc.frequency.value = hz(midi);
      osc.connect(out);
      osc.start(onset);
      osc.stop(end + 2);
    }
  }

  /** Two soft low thumps (lub-dub). */
  function heartbeat(atMs: number, level: number) {
    [0, 0.26].forEach((offset, index) => {
      const onset = t(atMs) + offset;
      const osc = track(context.createOscillator());
      osc.frequency.setValueAtTime(68, onset);
      osc.frequency.exponentialRampToValueAtTime(38, onset + 0.16);
      const g = context.createGain();
      const peak = index === 0 ? level : level * 0.7;
      g.gain.setValueAtTime(0.0001, onset);
      g.gain.exponentialRampToValueAtTime(peak, onset + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, onset + 0.2);
      osc.connect(g).connect(bus);
      osc.start(onset);
      osc.stop(onset + 0.25);
    });
  }

  /** Reverse-cymbal style swell that lands exactly on `endMs`. */
  function swell(endMs: number, lengthS: number, level: number) {
    const end = t(endMs);
    const onset = end - lengthS;
    const source = track(context.createBufferSource());
    source.buffer = noise;
    source.loop = true;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.7;
    band.frequency.setValueAtTime(600, onset);
    band.frequency.exponentialRampToValueAtTime(5200, end);
    const g = context.createGain();
    g.gain.setValueAtTime(0.0001, onset);
    g.gain.exponentialRampToValueAtTime(level, end - 0.02);
    g.gain.linearRampToValueAtTime(0.0001, end + 0.06);
    source.connect(band).connect(g).connect(bus);
    source.start(onset, Math.random());
    source.stop(end + 0.1);
  }

  // ---------------------------------------------------------------- 1. dream dissolve
  [84, 88, 91, 95, 98].forEach((midi, index) => piano(transition[0] + 150 + index * 170, midi, 0.11, 2.6));
  strings(transition[0], transition[1] + 300, [65, 69, 72, 76], 0.11, 0.6, 1.2, 2200); // Fmaj7, airy

  // ---------------------------------------------------------------- 2. awakening: unease and heartbeat
  drone(awakening[0], realization[0] - 400, [33, 40], 0.11); // A1 + E2
  strings(awakening[0] + 300, realization[0] - 200, [69, 70], 0.018, 1.5, 1.2, 900); // A4 against B♭4
  for (let beat = awakening[0] + 150; beat < realization[0] - 300;) {
    const calming = beat > lines.awakening[1];
    heartbeat(beat, calming ? 0.16 : 0.22);
    beat += calming ? 1250 : 780; // racing while he speaks, slowing after
  }
  swell(realization[0], 1.1, 0.05); // breath of air into the calm cut

  // ---------------------------------------------------------------- 3. realization: warm progression
  // F – G – Em – Am under "That school… those rooms… It was all just a dream?",
  // F – G under "Thank goodness…", resolving to C on "It's finally over."
  const chords: { root: number; tones: number[]; melody: number[] }[] = [
    { root: 41, tones: [53, 57, 60, 64], melody: [72, 69] }, // Fmaj7
    { root: 43, tones: [55, 59, 62, 64], melody: [71, 74] }, // G6
    { root: 40, tones: [52, 55, 59, 62], melody: [76, 74] }, // Em7
    { root: 45, tones: [57, 60, 64, 67], melody: [72, 76] }, // Am7
  ];
  const progressionStart = realization[0] + 250;
  const chordLength = Math.min(2700, Math.max(1800, (lines.relief[0] - progressionStart) / 4));
  const playChord = (atMs: number, lengthMs: number, chord: typeof chords[number], velocity: number, withMelody = true) => {
    piano(atMs, chord.root, velocity * 0.9, 3.6);
    const step = lengthMs / 4;
    chord.tones.forEach((midi, index) => piano(atMs + step * index, midi, velocity * (index === 0 ? 0.75 : 0.6), 2.8));
    if (withMelody) chord.melody.forEach((midi, index) => piano(atMs + index * lengthMs / 2, midi, velocity, 3.4));
    strings(atMs, atMs + lengthMs - 200, chord.tones, 0.045, 0.7, 0.9);
  };
  chords.forEach((chord, index) => playChord(progressionStart + index * chordLength, chordLength, chord, 0.2));
  // Relief: the same warmth, a little fuller, then home.
  const reliefSecondPhrase = lines.relief[0] + (lines.relief[1] - lines.relief[0]) * 0.5;
  playChord(lines.relief[0] - 150, reliefSecondPhrase - lines.relief[0], chords[0], 0.24);
  playChord(reliefSecondPhrase - 150, lines.relief[1] - reliefSecondPhrase, chords[1], 0.24);
  const home = lines.relief[1] + 100;
  piano(home, 36, 0.22, 4.5);
  [48, 55, 60, 64, 67, 74].forEach((midi, index) => piano(home + index * 140, midi, 0.17, 4.2)); // C(add9) roll
  strings(home, bellAt - 300, [48, 55, 60, 64, 67], 0.06, 0.9, 1.6); // fades out before the bell

  // ---------------------------------------------------------------- 4. final suspense
  const black = stageAt('black');
  const question = stageAt('question');
  const handoff = stageAt('handoff');
  // Quiet, unresolved minor colour under the black screen.
  drone(black, handoff, [33], 0.07);
  strings(black + 200, handoff, [57, 64, 71, 72], 0.03, 2.2, 0.8, 1000); // A–E–B–C: minor with a raw add9
  piano(stageAt('caption') + 150, 81, 0.07, 3.5); // a lone high note under "It was all a dream…"
  swell(question, 1.4, 0.06);
  piano(question, 76, 0.12, 3.8); // E5 …
  piano(question + 380, 77, 0.1, 3.8); // … rubbing against F5: "or was it?"
  piano(question, 33, 0.14, 4); // low A
  // Everything clears with the hand-off to the scoreboard.
  bus.gain.setTargetAtTime(0.0001, t(handoff), 0.25);

}
