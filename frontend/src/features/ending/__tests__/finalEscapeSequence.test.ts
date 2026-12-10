import { describe, expect, it, vi } from 'vitest';
import {
  DREAM_REVEAL_DURATION_MS,
  DREAM_REVEAL_REDUCED_DURATION_MS,
  DREAM_REVEAL_TIMELINE,
  FINAL_ESCAPE_ASSETS,
  FINAL_ESCAPE_DURATION_MS,
  FINAL_ESCAPE_REDUCED_DURATION_MS,
  FINAL_ESCAPE_TIMELINE,
  GATE_OPEN_ANGLE,
  RESULTS_BACKGROUND,
  cameraDolly,
  createEscapeFlow,
  dreamShotAt,
  gateLeafAngle,
  getDreamRevealDuration,
  getFinalEscapeDuration,
  preloadFinalEscapeAssets,
  shotAt,
  type EscapeConfirmation,
  type EscapeFlowPhase,
  type EscapeFlowVariant,
} from '../finalEscapeSequence';
import * as sequence from '../finalEscapeSequence';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

function setup(variant: EscapeFlowVariant, results: (EscapeConfirmation | Error | Promise<EscapeConfirmation>)[]) {
  const phases: EscapeFlowPhase[] = [];
  const flow = createEscapeFlow(variant, phase => phases.push(phase));
  const confirm = vi.fn(async () => {
    const next = results.shift() ?? { ok: true };
    if (next instanceof Error) throw next;
    return next;
  });
  const navigate = vi.fn();
  const onFailed = vi.fn();
  flow.configure({ confirm, navigate, onFailed });
  return { flow, phases, confirm, navigate, onFailed };
}

describe('final escape timeline', () => {
  it('keeps the 5s gate shot (lab finalization boundary) and a short reduced version', () => {
    expect(getFinalEscapeDuration(false)).toBe(FINAL_ESCAPE_DURATION_MS);
    expect(FINAL_ESCAPE_DURATION_MS).toBe(5000);
    expect(getFinalEscapeDuration(true)).toBe(FINAL_ESCAPE_REDUCED_DURATION_MS);
    expect(FINAL_ESCAPE_REDUCED_DURATION_MS).toBeLessThan(1000);
  });

  it('runs gate + dream in about 8.5 seconds', () => {
    expect(FINAL_ESCAPE_DURATION_MS + DREAM_REVEAL_DURATION_MS).toBe(8500);
    expect(getDreamRevealDuration(true)).toBe(DREAM_REVEAL_REDUCED_DURATION_MS);
    expect(DREAM_REVEAL_REDUCED_DURATION_MS).toBeLessThan(DREAM_REVEAL_DURATION_MS);
  });

  it('has contiguous gate shots ending in an exposure hold, with no look-back', () => {
    const shots = Object.values(FINAL_ESCAPE_TIMELINE);
    expect(shots[0][0]).toBe(0);
    for (let i = 1; i < shots.length; i += 1) expect(shots[i][0]).toBe(shots[i - 1][1]);
    expect(shots.at(-1)![1]).toBe(FINAL_ESCAPE_DURATION_MS);
    expect(Object.keys(FINAL_ESCAPE_TIMELINE)).toEqual(['approach', 'unlock', 'open', 'passThrough', 'exposure']);
    expect(shotAt(1000)).toBe('unlock');
    expect(shotAt(4000)).toBe('exposure');
    expect(shotAt(5000)).toBe('done');
    expect('cameraYaw' in sequence).toBe(false);
  });

  it('has contiguous dream shots: dissolve, wake up, calm reveal, results', () => {
    const shots = Object.values(DREAM_REVEAL_TIMELINE);
    expect(shots[0][0]).toBe(0);
    for (let i = 1; i < shots.length; i += 1) expect(shots[i][0]).toBe(shots[i - 1][1]);
    expect(shots.at(-1)![1]).toBe(DREAM_REVEAL_DURATION_MS);
    expect(dreamShotAt(100)).toBe('dissolve');
    expect(dreamShotAt(900)).toBe('wakeUp');
    expect(dreamShotAt(2000)).toBe('calmReveal');
    expect(dreamShotAt(3200)).toBe('toResults');
  });

  it('never references school, homepage or old victory art', () => {
    const paths = Object.values(FINAL_ESCAPE_ASSETS).join(' ');
    expect(paths).not.toMatch(/intro-0|victory|school|welcome/);
    expect(RESULTS_BACKGROUND).toBe('/images/final-escape/dream-ending/results-background.webp');
  });

  it('moves the camera forward continuously without jumps', () => {
    let previous = cameraDolly(0);
    for (let t = 0.02; t <= 5; t += 0.02) {
      const next = cameraDolly(t);
      expect(next).toBeGreaterThanOrEqual(previous - 1e-9);
      expect(next - previous).toBeLessThan(0.03);
      previous = next;
    }
    expect(cameraDolly(5)).toBeLessThan(1);
  });

  it('keeps the gate shut until unlock, then swings it open', () => {
    expect(gateLeafAngle(1.1)).toBe(0);
    expect(gateLeafAngle(2.3)).toBeGreaterThan(85);
    expect(gateLeafAngle(5)).toBeCloseTo(GATE_OPEN_ANGLE, 0);
  });
});

describe('preloadFinalEscapeAssets', () => {
  it('reports every asset as ready when they decode', async () => {
    const load = vi.fn(() => Promise.resolve());
    const status = await preloadFinalEscapeAssets(load);
    expect(Object.values(status).every(s => s === 'ready')).toBe(true);
    expect(load).toHaveBeenCalledTimes(Object.keys(FINAL_ESCAPE_ASSETS).length);
  });

  it('marks a missing asset for its neutral fallback without failing', async () => {
    const load = (src: string) => src === FINAL_ESCAPE_ASSETS.wakeUp ? Promise.reject(new Error('404')) : Promise.resolve();
    const status = await preloadFinalEscapeAssets(load);
    expect(status.wakeUp).toBe('missing');
    expect(status.plate).toBe('ready');
  });

  it('never waits forever on a stalled asset', async () => {
    vi.useFakeTimers();
    const pending = preloadFinalEscapeAssets(() => new Promise<void>(() => {}), 500);
    await vi.advanceTimersByTimeAsync(500);
    expect(Object.values(await pending).every(s => s === 'slow')).toBe(true);
    vi.useRealTimers();
  });
});

describe('escape flow — lab (confirm after the gate shot)', () => {
  it('plays gate, confirms at the gate boundary, then dreams, then navigates once', async () => {
    const { flow, phases, confirm, navigate } = setup('lab', [{ ok: true }]);
    await flow.start();
    expect(flow.phase).toBe('gate');
    expect(confirm).not.toHaveBeenCalled(); // finalization stays at the 5s boundary
    await flow.gateComplete();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(flow.phase).toBe('dream');
    flow.dreamComplete();
    flow.dreamComplete();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['gate', 'holding', 'dream', 'finished']);
  });

  it('never shows the dream before the server confirms (slow server holds)', async () => {
    const slow = deferred<EscapeConfirmation>();
    const { flow, navigate } = setup('lab', [slow.promise]);
    await flow.start();
    const pending = flow.gateComplete();
    expect(flow.phase).toBe('holding');
    flow.dreamComplete(); // stale timer from a previous render must not navigate
    expect(navigate).not.toHaveBeenCalled();
    slow.resolve({ ok: true });
    await pending;
    expect(flow.phase).toBe('dream');
  });

  it('returns to the closed gate on failure and allows a retry', async () => {
    const { flow, phases, confirm, navigate, onFailed } = setup('lab', [{ ok: false, error: 'Server unavailable' }, { ok: true }]);
    await flow.start();
    await flow.gateComplete();
    expect(flow.phase).toBe('idle');
    expect(onFailed).toHaveBeenCalledWith('Server unavailable');
    expect(phases).not.toContain('dream');
    expect(navigate).not.toHaveBeenCalled();
    await flow.start();
    await flow.gateComplete();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(flow.phase).toBe('dream');
  });

  it('treats a thrown confirmation as a failure', async () => {
    const { flow, onFailed } = setup('lab', [new Error('offline')]);
    await flow.start();
    await flow.gateComplete();
    expect(onFailed).toHaveBeenCalledWith('offline');
    expect(flow.phase).toBe('idle');
  });

  it('ignores duplicate starts and duplicate gate completions', async () => {
    const slow = deferred<EscapeConfirmation>();
    const { flow, confirm } = setup('lab', [slow.promise]);
    await flow.start();
    await flow.start();
    const first = flow.gateComplete();
    void flow.gateComplete();
    flow.skip();
    slow.resolve({ ok: true });
    await first;
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('skip finalizes exactly once and goes straight to results on success', async () => {
    const { flow, confirm, navigate, phases } = setup('lab', [{ ok: true }]);
    await flow.start();
    flow.skip();
    await flush();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(phases).not.toContain('dream');
  });

  it('skip never reaches results when confirmation fails', async () => {
    const { flow, navigate } = setup('lab', [{ ok: false }]);
    await flow.start();
    flow.skip();
    await flush();
    expect(navigate).not.toHaveBeenCalled();
    expect(flow.phase).toBe('idle');
  });

  it('drops a late confirmation after unmount (route cleanup)', async () => {
    const slow = deferred<EscapeConfirmation>();
    const { flow, navigate, onFailed } = setup('lab', [slow.promise]);
    await flow.start();
    const pending = flow.gateComplete();
    flow.detach();
    slow.resolve({ ok: true });
    await pending;
    flow.dreamComplete();
    expect(navigate).not.toHaveBeenCalled();
    expect(onFailed).not.toHaveBeenCalled();
  });
});

describe('escape flow — route kept alive after the ending', () => {
  it('comes back at the closed gate instead of the finished frame', async () => {
    const { flow, navigate } = setup('lab', [{ ok: true }]);
    await flow.start();
    await flow.gateComplete();
    flow.dreamComplete();
    flow.detach();
    flow.attach();
    expect(flow.phase).toBe('idle');
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});

describe('escape flow — legacy (confirm before the gate shot)', () => {
  it('confirms first, then plays gate and dream, then navigates once', async () => {
    const { flow, phases, confirm, navigate } = setup('legacy', [{ ok: true }]);
    await flow.start();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(flow.phase).toBe('gate');
    await flow.gateComplete();
    expect(flow.phase).toBe('dream');
    flow.dreamComplete();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['confirming', 'gate', 'dream', 'finished']);
  });

  it('does not play anything when confirmation fails, and can retry', async () => {
    const { flow, phases, onFailed } = setup('legacy', [{ ok: false }, { ok: true }]);
    await flow.start();
    expect(flow.phase).toBe('idle');
    expect(onFailed).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['confirming', 'idle']);
    await flow.start();
    expect(flow.phase).toBe('gate');
  });

  it('skipping during the gate goes to results without re-confirming', async () => {
    const { flow, confirm, navigate } = setup('legacy', [{ ok: true }]);
    await flow.start();
    flow.skip();
    await flush();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('skipping during the dream navigates once', async () => {
    const { flow, navigate } = setup('legacy', [{ ok: true }]);
    await flow.start();
    await flow.gateComplete();
    flow.skip();
    flow.skip();
    flow.dreamComplete();
    expect(navigate).toHaveBeenCalledTimes(1);
  });
});
