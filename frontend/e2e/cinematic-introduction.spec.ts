import { expect, test, type Page } from '@playwright/test';

const sessionKey = 'detention_midnight_escape_session_v1';
const preferencesKey = 'detention_midnight_escape_sound_v1';

async function seedRegisteredSession(page: Page, muted = false) {
  // Exercise the real route and store without creating a player in the live backend.
  await page.addInitScript(({ sessionKey, preferencesKey, muted }) => {
    const soundPreferences = { musicEnabled: !muted, sfxEnabled: !muted, reducedMotion: false };
    if (!localStorage.getItem(sessionKey)) {
      localStorage.setItem(sessionKey, JSON.stringify({
        state: {
          sessionId: 'cinematic-intro-fixture',
          sessionSource: 'legacy_local',
          playerName: 'NightOwl',
          avatarId: 'leo',
          gameStatus: 'in_progress',
          introCompleted: false,
          currentLevel: 1,
          unlockedLevels: [1],
          completedLevels: [],
          totalScore: 0,
          soundPreferences,
        },
        version: 1,
      }));
    }
    localStorage.setItem(preferencesKey, JSON.stringify(soundPreferences));
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 });
    Object.defineProperty(navigator, 'deviceMemory', { value: 8 });
  }, { sessionKey, preferencesKey, muted });
}

async function observeAudio(page: Page) {
  await page.addInitScript(() => {
    const probe = { starts: 0, stops: 0, tones: [] as number[], clock: () => 0 };
    Object.assign(window, { storyAudioProbe: probe });
    const createOscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const oscillator = createOscillator.call(this);
      probe.clock = () => this.currentTime;
      const start = oscillator.start.bind(oscillator);
      const stop = oscillator.stop.bind(oscillator);
      const setFrequency = oscillator.frequency.setValueAtTime.bind(oscillator.frequency);
      oscillator.frequency.setValueAtTime = (frequency, time) => {
        probe.tones.push(frequency);
        return setFrequency(frequency, time);
      };
      oscillator.start = (when) => { probe.starts++; start(when); };
      oscillator.stop = (when) => { probe.stops++; stop(when); };
      return oscillator;
    };
  });
  return () => page.evaluate(() => {
    const { starts, stops, tones, clock } = (window as unknown as {
      storyAudioProbe: { starts: number; stops: number; tones: number[]; clock: () => number };
    }).storyAudioProbe;
    return { starts, stops, tones, elapsed: clock() };
  });
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`cinematic introduction at ${viewport.width}px`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize(viewport);
    await seedRegisteredSession(page);
    const audio = await observeAudio(page);
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('button', { name: 'Continue Game' }).click();
    await expect(page).toHaveURL(/\/introduction$/);

    const stage = page.getByRole('region', { name: 'Story introduction' });
    const activeArt = stage.locator('[data-active="true"] img');
    const next = page.getByRole('button', { name: 'Continue', exact: true });
    const narration = page.getByRole('button', { name: 'Reveal full narration' });
    await narration.click();
    await expect(narration).toHaveCount(0);
    await expect.poll(() => stage.locator('img').evaluateAll(images =>
      images.filter(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0).length,
    )).toBe(4);
    await expect.poll(async () => (await audio()).elapsed).toBeGreaterThan(0);
    await expect.poll(async () => (await audio()).tones.includes(563)).toBe(true);

    async function checkScene(number: number, time: string, file: string) {
      await expect(stage).not.toHaveAttribute('data-transition', /.+/);
      await expect(stage.getByRole('status')).toContainText(time);
      await expect(stage.locator('[aria-current="step"]')).toHaveAccessibleName(new RegExp(`^Scene ${number}`));
      await expect(activeArt).toHaveAttribute('src', new RegExp(file));
      await expect(stage.getByRole('heading')).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
      if (process.env.CINEMATIC_SCREENSHOTS) await page.screenshot({ timeout: 45000, path: testInfo.outputPath(`scene-${number}.png`) });
    }

    await checkScene(1, '4:00 PM', 'scene1.png');
    await next.evaluate(button => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); });
    await checkScene(2, '6:30 PM', 'scene3.png');
    await expect.poll(async () => (await audio()).tones.includes(420)).toBe(true);
    await next.click();
    await expect(stage).toHaveAttribute('data-transition', 'sleep');
    await checkScene(3, '12:00 AM', 'scene2.png');
    await expect.poll(async () => (await audio()).tones.includes(196)).toBe(true);
    const locks = (await audio()).tones.filter(tone => tone === 420).length;

    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(stage.getByRole('status')).toContainText('6:30 PM');
    await expect(next).toBeEnabled();
    expect((await audio()).tones.filter(tone => tone === 420)).toHaveLength(locks);

    await page.getByRole('button', { name: /Scene 3:/ }).click();
    await next.click();
    await expect(stage).toHaveAttribute('data-transition', 'message');
    await checkScene(4, '12:01 AM', 'scene4.png');
    await expect.poll(async () => (await audio()).tones.includes(523.25)).toBe(true);
    const previousStops = (await audio()).stops;
    await page.getByRole('button', { name: 'Enter School' }).click();
    await expect(stage).toHaveAttribute('data-transition', 'exit');
    await expect(page).toHaveURL(/\/map$/);
    expect((await audio()).stops).toBeGreaterThan(previousStops);
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).state, sessionKey))
      .toMatchObject({ sessionId: 'cinematic-intro-fixture', introCompleted: true, unlockedLevels: [1], totalScore: 0 });
    await page.reload();
    await expect(page).toHaveURL(/\/map$/);
    await page.goto('/introduction');
    await expect(page).toHaveURL(/\/map$/);
    await page.goto('/game/classroom');
    await expect(page.getByTestId('hotspot-blackboard')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('Skip Introduction saves completion with reduced motion and muted audio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedRegisteredSession(page, true);
  const audio = await observeAudio(page);
  await page.goto('/introduction');
  const stage = page.getByRole('region', { name: 'Story introduction' });
  await expect(stage).toHaveAttribute('data-simple', 'true');
  await expect(stage.getByRole('heading')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reveal full narration' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Skip Introduction' }).click();
  await expect(page).toHaveURL(/\/map$/);
  expect((await audio()).starts).toBe(0);
  await page.goto('/introduction');
  await expect(page).toHaveURL(/\/map$/);
});
