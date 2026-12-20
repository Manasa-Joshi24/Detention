import { expect, test } from '@playwright/test';

test('final classroom viewport and fullscreen screenshot review', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/register');
  await page.getByPlaceholder('Enter your student nickname (e.g. NightOwl)').fill('FinalVisual');
  await page.getByRole('button', { name: /Start Adventure/i }).click();
  await expect(page).toHaveURL(/\/introduction$/);
  await page.getByRole('button', { name: /Skip/i }).click();
  await expect(page).toHaveURL(/\/map$/);
  for (const size of [
    { width: 1280, height: 720 }, { width: 1366, height: 768 },
    { width: 1536, height: 864 }, { width: 1920, height: 1080 },
    { width: 1918, height: 989 },
  ]) {
    await page.setViewportSize(size);
    await page.goto('/game/classroom');
    await expect(page.getByRole('region', { name: 'Haunted classroom investigation' })).toBeVisible();
    await page.locator('img[alt^="Haunted Eastervale Academy"]').evaluate((img) => (img as HTMLImageElement).decode());
    const dimensions = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(dimensions[0]).toBeLessThanOrEqual(size.width);
    expect(dimensions[1]).toBeLessThanOrEqual(size.height + 2);
    if (size.width === 1920) {
      await page.evaluate(() => {
        const button = document.createElement('button');
        button.id = 'fullscreen-check';
        button.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;z-index:99999';
        button.onclick = () => { void document.documentElement.requestFullscreen(); };
        document.body.append(button);
      });
      await page.locator('#fullscreen-check').click();
      await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
    }
    await page.screenshot({ path: `test-results/layout-check/final-${size.width}x${size.height}.png` });
    if (size.width === 1920) await page.evaluate(() => document.exitFullscreen());
  }
});
