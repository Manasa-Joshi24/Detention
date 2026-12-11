/**
 * Pure (React/DOM-free) script and timeline for the anime dream ending that
 * plays after the escape is confirmed:
 *
 *   transition → awakening → realization → suspense (bell, black, captions) → scoreboard
 *
 * Only three plates are used (01 dream transition, 02 wake-up, 03 calm bedroom).
 * The schedule is driven by the dialogue: each line starts after the previous
 * beat plus a natural pause, and every later beat moves with the real length of
 * the recorded line when a recording exists, so voice and animation never drift.
 */

export type DreamScene = "transition" | "awakening" | "realization" | "suspense";
export type DreamVoiceId = "awakening" | "realization" | "relief";

export interface DreamVoiceLine {
  id: DreamVoiceId;
  scene: DreamScene;
  text: string;
  /** Delivery direction for the voice actor (and the breathing animation). */
  emotion: string;
  /**
   * Prerecorded line spoken by the boy (same young male voice for every line).
   * `null` means no recording: the subtitle, synthesized breathing and the
   * scripted length are used instead.
   */
  src: string | null;
  expectedPath: string;
  /** Length of the recording as delivered (used if it cannot be decoded at run time). */
  fallbackMs: number;
  /**
   * Subtitle phrases and when each is spoken, in ms from the start of the
   * recording (measured from the recording's speech onsets and a word-level
   * recognition pass). If the recording is replaced with one of another length,
   * the offsets scale with it.
   */
  phrases: readonly { text: string; at: number }[];
}

export const DREAM_VOICE_LINES: readonly DreamVoiceLine[] = [
  {
    id: "awakening",
    scene: "awakening",
    text: "Hah… hah… Where am I? What just happened?",
    emotion: "Frightened and confused; panting, voice catching between breaths.",
    src: "/audio/dream-ending/boy-01-awakening.mp3",
    expectedPath: "/audio/dream-ending/boy-01-awakening.mp3",
    fallbackMs: 3130,
    phrases: [
      { text: "Hah… hah…", at: 140 },
      { text: "Where am I?", at: 930 },
      { text: "What just happened?", at: 1980 },
    ],
  },
  {
    id: "realization",
    scene: "realization",
    text: "That school… those rooms… It was all just a dream?",
    emotion: "Confused, slowing down, gradually relieved; a small disbelieving laugh is fine.",
    src: "/audio/dream-ending/boy-02-realization.mp3",
    expectedPath: "/audio/dream-ending/boy-02-realization.mp3",
    fallbackMs: 4133,
    phrases: [
      { text: "That school…", at: 80 },
      { text: "those rooms…", at: 880 },
      { text: "It was all just a dream?", at: 2380 },
    ],
  },
  {
    id: "relief",
    scene: "realization",
    text: "Thank goodness… It's finally over.",
    emotion: "Relieved, quiet and warm, after a long exhale.",
    src: "/audio/dream-ending/boy-03-relief.mp3",
    expectedPath: "/audio/dream-ending/boy-03-relief.mp3",
    fallbackMs: 2686,
    phrases: [
      { text: "Thank goodness…", at: 60 },
      { text: "It's finally over.", at: 1360 },
    ],
  },
];

/** Breathing state of the boy, used for both the motion masks and the synthesized breath. */
export type DreamBreath = "still" | "panic" | "settling" | "calm" | "relieved";

export type DreamCue =
  | { kind: "gasp" }
  | { kind: "pant" }
  | { kind: "sigh" }
  | { kind: "bell" }
  | { kind: "ambienceIn" }
  | { kind: "ambienceOut"; durationMs: number }
  | { kind: "voice"; id: DreamVoiceId };

export interface DreamBeat {
  at: number;
  /** Visual state the stage switches to at `at`. */
  stage?: DreamStage;
  breath?: DreamBreath;
  /** Subtitle from `at`: the first `shown` phrases of a line (null clears it). */
  subtitle?: { line: DreamVoiceId; shown: number } | null;
  cue?: DreamCue;
}

export type DreamStage =
  | "transition"
  | "awakening"
  | "realization"
  | "suspense"
  | "black"
  | "caption"
  | "question"
  | "handoff";

export interface DreamTimeline {
  scenes: Record<DreamScene, readonly [number, number]>;
  lines: Record<DreamVoiceId, readonly [number, number]>;
  beats: readonly DreamBeat[];
  /** The scoreboard hand-off happens here (navigation by the escape flow). */
  total: number;
}

/** Pauses and holds that shape the pacing (milliseconds). */
export const DREAM_PACING = {
  transition: 2200,
  /** From the wake-up cut to the gasp (~1 s long) and the first line, which starts after it. */
  gaspAfterCut: 120,
  firstLineAfterCut: 1250,
  awakeningHold: 1300,
  /** From the cut to the calm bedroom to the second line. */
  secondLineAfterCut: 1300,
  /** Natural pause before "Thank goodness…"; the ~1.3 s sigh ends before he speaks. */
  sighAfterLine: 500,
  reliefAfterLine: 2050,
  realizationHold: 1000,
  /** Final suspense: ambience fades, the bell rings, then black and captions. */
  ambienceFade: 2600,
  bellAfterCut: 600,
  blackAfterBell: 1100,
  blackFade: 1500,
  captionAfterBlack: 200,
  /** Caption fade plus the ~2 second pause before "…or was it?". */
  questionAfterCaption: 2600,
  /** "…or was it?" stays readable, then crossfades straight into the scoreboard (no extra black hold). */
  questionHold: 1500,
  handoff: 700,
} as const;

const clampDuration = (ms: number | undefined, fallback: number) =>
  typeof ms === "number" && Number.isFinite(ms) && ms > 300 && ms < 20000 ? Math.round(ms) : fallback;

/**
 * Build the full ending schedule. `voiceDurations` holds the measured length of
 * each recorded line; missing entries use the scripted length.
 */
export function buildDreamTimeline(voiceDurations: Partial<Record<DreamVoiceId, number>> = {}): DreamTimeline {
  const p = DREAM_PACING;
  const length = (id: DreamVoiceId) =>
    clampDuration(voiceDurations[id], DREAM_VOICE_LINES.find(line => line.id === id)!.fallbackMs);
  const lineOf = (id: DreamVoiceId) => DREAM_VOICE_LINES.find(line => line.id === id)!;
  /** One beat per phrase, scaled to the actual length of the recording. */
  const phraseBeats = (id: DreamVoiceId, [start, end]: readonly [number, number]): DreamBeat[] => {
    const line = lineOf(id);
    const scale = (end - start) / line.fallbackMs;
    return line.phrases.map((phrase, index) => ({
      at: start + Math.round(index === 0 ? 0 : phrase.at * scale),
      subtitle: { line: id, shown: index + 1 },
    }));
  };

  const awakeningStart = p.transition;
  const line1: [number, number] = [awakeningStart + p.firstLineAfterCut, 0];
  line1[1] = line1[0] + length("awakening");
  const realizationStart = line1[1] + p.awakeningHold;
  const line2: [number, number] = [realizationStart + p.secondLineAfterCut, 0];
  line2[1] = line2[0] + length("realization");
  const line3: [number, number] = [line2[1] + p.reliefAfterLine, 0];
  line3[1] = line3[0] + length("relief");
  const suspenseStart = line3[1] + p.realizationHold;
  const bell = suspenseStart + p.bellAfterCut;
  const black = bell + p.blackAfterBell;
  const caption = black + p.blackFade + p.captionAfterBlack;
  const question = caption + p.questionAfterCaption;
  const handoff = question + p.questionHold;
  const total = handoff + p.handoff;

  const beats: DreamBeat[] = [
    { at: 0, stage: "transition", breath: "still", cue: { kind: "ambienceIn" } },
    { at: awakeningStart, stage: "awakening", breath: "panic" },
    { at: awakeningStart + p.gaspAfterCut, cue: { kind: "gasp" } },
    { at: line1[0] - 380, cue: { kind: "pant" } },
    { at: line1[0], cue: { kind: "voice", id: "awakening" } },
    ...phraseBeats("awakening", line1),
    { at: line1[1], subtitle: null, breath: "settling" },
    { at: realizationStart, stage: "realization", breath: "settling" },
    { at: line2[0], cue: { kind: "voice", id: "realization" } },
    ...phraseBeats("realization", line2),
    { at: line2[1], subtitle: null },
    { at: line2[1] + p.sighAfterLine, breath: "relieved", cue: { kind: "sigh" } },
    { at: line3[0], breath: "calm", cue: { kind: "voice", id: "relief" } },
    ...phraseBeats("relief", line3),
    { at: line3[1], subtitle: null },
    { at: suspenseStart, stage: "suspense", cue: { kind: "ambienceOut", durationMs: p.ambienceFade } },
    { at: bell, cue: { kind: "bell" } },
    { at: black, stage: "black" },
    { at: caption, stage: "caption" },
    { at: question, stage: "question" },
    { at: handoff, stage: "handoff" },
  ];
  beats.sort((a, b) => a.at - b.at);

  return {
    scenes: {
      transition: [0, awakeningStart],
      awakening: [awakeningStart, realizationStart],
      realization: [realizationStart, suspenseStart],
      suspense: [suspenseStart, total],
    },
    lines: { awakening: line1, realization: line2, relief: line3 },
    beats,
    total,
  };
}

/** Scripted (no recordings) schedule: about 28 seconds. */
export const DREAM_ENDING_TIMELINE = buildDreamTimeline();

/** Stage shown at `ms` into the ending. */
export function dreamStageAt(timeline: DreamTimeline, ms: number): DreamStage | "done" {
  if (ms >= timeline.total) return "done";
  let stage: DreamStage = "transition";
  for (const beat of timeline.beats) {
    if (beat.at > ms) break;
    if (beat.stage) stage = beat.stage;
  }
  return stage;
}
