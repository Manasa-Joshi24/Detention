import { describe, expect, it } from 'vitest';
import {
  DREAM_ENDING_TIMELINE,
  DREAM_VOICE_LINES,
  buildDreamTimeline,
  dreamStageAt,
} from '../dreamEndingScript';

describe('anime dream ending script', () => {
  it('has the three lines of the boy, in order, with no narrator', () => {
    expect(DREAM_VOICE_LINES.map(line => line.text)).toEqual([
      'Hah… hah… Where am I? What just happened?',
      'That school… those rooms… It was all just a dream?',
      'Thank goodness… It\'s finally over.',
    ]);
    expect(DREAM_VOICE_LINES.map(line => line.scene)).toEqual(['awakening', 'realization', 'realization']);
  });

  it('runs about 28 seconds with the scripted line lengths', () => {
    expect(DREAM_ENDING_TIMELINE.total).toBeGreaterThan(26000);
    expect(DREAM_ENDING_TIMELINE.total).toBeLessThan(30000);
  });

  it('has contiguous scenes: transition, awakening, realization, suspense', () => {
    const scenes = Object.values(DREAM_ENDING_TIMELINE.scenes);
    expect(scenes[0][0]).toBe(0);
    for (let i = 1; i < scenes.length; i += 1) expect(scenes[i][0]).toBe(scenes[i - 1][1]);
    expect(scenes.at(-1)![1]).toBe(DREAM_ENDING_TIMELINE.total);
  });

  it('keeps every line inside its scene, with pauses between lines', () => {
    const { lines, scenes } = DREAM_ENDING_TIMELINE;
    expect(lines.awakening[0]).toBeGreaterThan(scenes.awakening[0]);
    expect(lines.awakening[1]).toBeLessThan(scenes.awakening[1]);
    expect(lines.realization[0]).toBeGreaterThan(scenes.realization[0]);
    expect(lines.relief[0] - lines.realization[1]).toBeGreaterThanOrEqual(1000);
    expect(lines.relief[1]).toBeLessThan(scenes.realization[1]);
  });

  it('rings the bell, then black, then the caption, a ~2s pause, then the question', () => {
    const at = (stage: string) => DREAM_ENDING_TIMELINE.beats.find(beat => beat.stage === stage)!.at;
    const bell = DREAM_ENDING_TIMELINE.beats.find(beat => beat.cue?.kind === 'bell')!.at;
    expect(bell).toBeGreaterThan(at('suspense'));
    expect(at('black')).toBeGreaterThan(bell);
    expect(at('caption')).toBeGreaterThan(at('black'));
    expect(at('question') - at('caption')).toBeGreaterThanOrEqual(2000);
    expect(at('handoff')).toBeGreaterThan(at('question'));
  });

  it('stretches to the real length of recorded lines so voice and picture stay in sync', () => {
    const long = buildDreamTimeline({ awakening: 6000, realization: 5000, relief: 4000 });
    expect(long.lines.awakening[1] - long.lines.awakening[0]).toBe(6000);
    expect(long.lines.realization[1] - long.lines.realization[0]).toBe(5000);
    expect(long.lines.relief[1] - long.lines.relief[0]).toBe(4000);
    const [a, r, t] = DREAM_VOICE_LINES.map(line => line.fallbackMs);
    expect(long.total - DREAM_ENDING_TIMELINE.total).toBe(6000 - a + 5000 - r + 4000 - t);
    // Subtitles clear exactly when each recorded line ends.
    const clears = long.beats.filter(beat => beat.subtitle === null).map(beat => beat.at);
    expect(clears).toEqual([long.lines.awakening[1], long.lines.realization[1], long.lines.relief[1]]);
  });

  it('uses the delivered recordings and reveals each subtitle phrase as it is spoken', () => {
    for (const line of DREAM_VOICE_LINES) {
      expect(line.src).toBe(line.expectedPath);
      expect(line.phrases.map(p => p.text).join(' ')).toBe(line.text);
      const [start, end] = DREAM_ENDING_TIMELINE.lines[line.id];
      const reveals = DREAM_ENDING_TIMELINE.beats.filter(b => b.subtitle && b.subtitle.line === line.id);
      expect(reveals.map(b => b.at - start)).toEqual(line.phrases.map((p, i) => (i === 0 ? 0 : p.at)));
      expect(reveals.every(b => b.at < end)).toBe(true);
    }
    // Phrase offsets follow a recording of a different length proportionally.
    const slow = buildDreamTimeline({ relief: 2686 * 2 });
    const reveal = slow.beats.filter(b => b.subtitle?.line === 'relief').map(b => b.at - slow.lines.relief[0]);
    expect(reveal).toEqual([0, 2720]);
  });

  it('never plays the synthetic gasp or sigh over dialogue', () => {
    const at = (kind: string) => DREAM_ENDING_TIMELINE.beats.find(b => b.cue?.kind === kind)!.at;
    expect(at('gasp') + 1000).toBeLessThan(DREAM_ENDING_TIMELINE.lines.awakening[0]);
    expect(at('sigh')).toBeGreaterThanOrEqual(DREAM_ENDING_TIMELINE.lines.realization[1]);
    expect(at('sigh') + 1320).toBeLessThan(DREAM_ENDING_TIMELINE.lines.relief[0]);
  });

  it('ignores invalid measured durations', () => {
    expect(buildDreamTimeline({ awakening: Number.NaN, relief: 0 }).total).toBe(DREAM_ENDING_TIMELINE.total);
  });

  it('reports the stage at any moment', () => {
    expect(dreamStageAt(DREAM_ENDING_TIMELINE, 0)).toBe('transition');
    expect(dreamStageAt(DREAM_ENDING_TIMELINE, DREAM_ENDING_TIMELINE.lines.awakening[0])).toBe('awakening');
    expect(dreamStageAt(DREAM_ENDING_TIMELINE, DREAM_ENDING_TIMELINE.lines.relief[0])).toBe('realization');
    expect(dreamStageAt(DREAM_ENDING_TIMELINE, DREAM_ENDING_TIMELINE.total)).toBe('done');
  });
});
