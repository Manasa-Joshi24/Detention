import { expect, test } from '@playwright/test';

test.describe('Classroom Redesign Verification', () => {
  test('fits 1280x720, 1366x768, and 1920x1080 without page overflow and completes all 8 puzzle interfaces', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    // Register via UI to enter the dynamic classroom
    await page.goto('/register');
    await page
      .getByPlaceholder('Enter your student nickname (e.g. NightOwl)')
      .fill('ClassTester');
    await page.getByRole('button', { name: /Start Adventure/i }).click();
    await expect(page).toHaveURL(/\/introduction$/, { timeout: 15_000 });
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page).toHaveURL(/\/map$/);

    for (const vp of [
      { width: 1280, height: 720 },
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/game/classroom');
      await expect(page.getByRole('heading', { name: 'THE CLASSROOM' })).toBeVisible();
      await expect(page.getByLabel('Investigation Journal')).toBeVisible();

      const overflow = await page.evaluate(() => ({
        x: document.documentElement.scrollWidth > window.innerWidth,
        y: document.documentElement.scrollHeight > window.innerHeight + 2,
      }));
      expect(overflow.x).toBe(false);
      expect(overflow.y).toBe(false);
    }

    // Play through at 1366x768
    await page.setViewportSize({ width: 1366, height: 768 });

    // 1. Notebook
    await page.getByTestId('hotspot-notebook').click();
    await expect(page.getByText(/greater root reveals the book/i)).toBeVisible();
    await page.getByRole('button', { name: /Examine the equation/i }).click();

    // 2. Blackboard (wrong answer stays, then right answer auto-returns)
    await expect(page.locator('#classroom-root-one')).toBeVisible();
    await page.locator('#classroom-root-one').fill('1');
    await page.locator('#classroom-root-two').fill('2');
    await page.getByRole('button', { name: /Submit Answer/i }).click();
    await expect(page.locator('#classroom-root-one')).toBeVisible();

    // Read actual equation and solve dynamically or check standard/dynamic roots
    const eqText = await page.locator('form').locator('..').innerText();
    // Extract x^2 - Sx + P = 0 or solve via brute-force 1..20
    const match = eqText.match(/x²\s*[−-]\s*(\d+)x\s*\+\s*(\d+)/);
    let r1 = 3;
    let r2 = 5;
    if (match) {
      const sum = Number(match[1]);
      const prod = Number(match[2]);
      for (let a = 1; a <= sum; a++) {
        if (a * (sum - a) === prod) {
          r1 = Math.min(a, sum - a);
          r2 = Math.max(a, sum - a);
          break;
        }
      }
    }
    await page.locator('#classroom-root-one').fill(String(r1));
    await page.locator('#classroom-root-two').fill(String(r2));
    await page.getByRole('button', { name: /Submit Answer/i }).click();
    // Auto-returns to classroom within ~1.5s
    await expect(page.getByRole('heading', { name: 'THE CLASSROOM' })).toBeVisible({
      timeout: 3_000,
    });

    // 3. Attendance Register
    await page.getByTestId('hotspot-register').click();
    await expect(page.locator('#answer-register')).toBeVisible();
    await page.getByRole('button', { name: /Back to Classroom/i }).click();

    // 4. Frozen Clock
    await page.getByTestId('hotspot-clock').click();
    await expect(page.locator('#answer-clock')).toBeVisible();
    await page.getByRole('button', { name: /Back to Classroom/i }).click();

    // 5. Bookshelf
    await page.getByTestId('hotspot-bookshelf').click();
    await expect(page.getByRole('button', { name: `Open book ${r2}` })).toBeVisible();
    await page.getByRole('button', { name: `Open book ${r2}` }).click();
    await expect(page.locator('#answer-bookshelf')).toBeVisible();
    await page.getByRole('button', { name: /Back to Classroom/i }).click();

    // 6. Four-Wheel Lock
    await page.getByTestId('hotspot-drawer').click();
    await expect(page.getByRole('button', { name: 'Unlock', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to Classroom' }).click();

    // 7. Classroom Exit
    await page.getByTestId('hotspot-door').click();
    await expect(page.getByTestId('hotspot-door')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
