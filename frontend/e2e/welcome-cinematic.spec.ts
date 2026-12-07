import { expect, test } from '@playwright/test';

test.describe('Cinematic Welcome Screen', () => {
  test('renders Intro.jpeg backdrop, handles desktop & mobile viewports, and completes Start Game cinematic transition to /register with zero console errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    // Desktop 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const backdrop = page.getByTestId('cinematic-welcome-backdrop');
    await expect(backdrop).toBeVisible();

    const imgLoaded = await page.evaluate(() => {
      const img = document.querySelector(
        '[data-testid="cinematic-welcome-backdrop"] img',
      ) as HTMLImageElement | null;
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    expect(imgLoaded).toBe(true);

    // Verify all 4 HauntedButton menu controls, disabled Continue state, and hover/click states
    const startBtn = page.getByRole('button', { name: 'Start Game' });
    const continueBtn = page.getByRole('button', { name: 'Continue Game' });
    const leaderboardBtn = page.getByRole('button', { name: 'Leaderboard' });
    const howToPlayBtn = page.getByRole('button', { name: 'How to Play' });

    await expect(startBtn).toBeVisible();
    await expect(continueBtn).toBeDisabled();
    await expect(leaderboardBtn).toBeVisible();
    await expect(howToPlayBtn).toBeVisible();

    await startBtn.hover();
    await leaderboardBtn.click();
    await expect(page).toHaveURL(/\/leaderboard$/, { timeout: 5_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/$/, { timeout: 5_000 });

    await howToPlayBtn.click();
    await expect(page).toHaveURL(/\/instructions$/, { timeout: 5_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/$/, { timeout: 5_000 });

    // Mobile 390x844 horizontal overflow check
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);

    // Trigger Start Game -> Skip Animation appears -> navigates to /register
    await page.getByRole('button', { name: 'Start Game' }).click();
    await expect(page.getByTestId('skip-welcome-cinematic-btn')).toBeVisible();
    await expect(page).toHaveURL(/\/register$/, { timeout: 8_000 });

    // Clicking Back button on /register returns cleanly to / with Start Game visible
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 5_000 });
    await expect(page.getByRole('button', { name: 'Start Game' })).toBeVisible();

    // Also verify Skip Animation + browser Back button works cleanly
    await page.getByRole('button', { name: 'Start Game' }).click();
    await page.getByTestId('skip-welcome-cinematic-btn').click();
    await expect(page).toHaveURL(/\/register$/, { timeout: 5_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/$/, { timeout: 5_000 });
    await expect(page.getByRole('button', { name: 'Start Game' })).toBeVisible();

    expect(errors).toEqual([]);
  });
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`plays the five entrance frames both ways at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/');
    for (const direction of ['forward', 'reverse'] as const) {
      const button = page.getByRole('button', { name: direction === 'forward' ? 'Start Game' : 'Back', exact: true });
      await button.click();
      const overlay = page.getByTestId('cinematic-transition-overlay');
      await expect(overlay).toHaveAttribute('data-direction', direction);
      const frames = await overlay.evaluate(async node => {
        const images = Array.from(node.querySelectorAll('img'));
        await Promise.all(images.map(image => image.decode()));
        const visible: string[] = [];
        await new Promise<void>(resolve => {
          function sample() {
            if (!node.isConnected) return resolve();
            const dominant = images.filter(image => {
              const style = getComputedStyle(image.parentElement!);
              return style.visibility === 'visible' && Number(style.opacity) > .5;
            }).at(-1);
            if (dominant && visible.at(-1) !== dominant.src) visible.push(dominant.src);
            requestAnimationFrame(sample);
          }
          sample();
        });
        return visible.map(src => new URL(src).pathname);
      });
      const order = ['/images/intro-01.jpeg', ...['02', '03', '04', '05'].map(n => `/images/intro-${n}.png`)];
      expect(frames).toEqual(direction === 'forward' ? order : order.reverse());
      await expect(page).toHaveURL(direction === 'forward' ? /\/register$/ : /\/$/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await expect(page.getByRole('button', { name: 'Start Game' })).toBeEnabled();
    expect(errors).toEqual([]);
  });
}
