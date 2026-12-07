import { expect, test, type Page } from '@playwright/test';

const RUN_NICK = `P5_E2E_${Date.now().toString().slice(-6)}`;

async function solveClassroom(page: Page) {
  await page.goto('/game/classroom');

  await page.getByTestId('hotspot-blackboard').click();
  await page.locator('#classroom-riddle-answer').fill('clock');
  await page.getByRole('button', { name: /Submit Answer/i }).click();

  await page.getByTestId('hotspot-notebook').click();
  await page.locator('#classroom-riddle-answer').fill('piano');
  await page.getByRole('button', { name: /Submit Answer/i }).click();

  await page.getByTestId('hotspot-textbook').click();
  await page.locator('#classroom-riddle-answer').fill('towel');
  await page.getByRole('button', { name: /Submit Answer/i }).click();

  await page.getByTestId('hotspot-drawer').click();
  await page.getByTestId('hotspot-key').click();
  await page.getByTestId('hotspot-door').click();

  await expect(
    page.getByRole('heading', { name: /Classroom Escaped/i }),
  ).toBeVisible();
  const nextBtn = page.getByRole('button', { name: /Continue Adventure/i });
  await expect(nextBtn).toBeEnabled({ timeout: 15_000 });
}

async function solveLibrary(page: Page) {
  await page.goto('/game/library');
  await page.getByTestId('library-begin-btn').click();

  for (let round = 1; round <= 3; round++) {
    const length = round + 2;
    await expect(page.getByTestId('target-symbol-0')).toBeVisible({
      timeout: 10_000,
    });

    const sequence: string[] = [];
    for (let i = 0; i < length; i++) {
      const label = await page
        .getByTestId(`target-symbol-${i}`)
        .innerText();
      sequence.push(label.trim().toLowerCase());
    }

    await expect(page.getByTestId('hidden-sequence-veil')).toBeVisible({
      timeout: 12_000,
    });

    for (const symId of sequence) {
      await page.getByTestId(`symbol-btn-${symId}`).click();
    }
    await page.getByTestId('submit-sequence-btn').click();
    await expect(page.getByTestId('library-round-success')).toBeVisible();

    if (round < 3) {
      await page.getByTestId('continue-next-round-btn').click();
    } else {
      await page.getByTestId('unlock-exit-library-btn').click();
    }
  }

  await expect(
    page.getByRole('heading', { name: /Library Escaped/i }),
  ).toBeVisible();
  const nextBtn = page.getByRole('button', { name: /Continue Adventure/i });
  await expect(nextBtn).toBeEnabled({ timeout: 15_000 });
}

async function solveCorridorOptimal(page: Page) {
  await page.goto('/game/corridor');
  await page.getByTestId('corridor-begin-btn').click();

  // Matches frontend/e2e/escape-campaign.spec.ts 14-move path
  const moves = [
    'dpad-right',
    'dpad-down',
    'dpad-down',
    'dpad-left',
    'dpad-down',
    'dpad-down',
    'dpad-right',
    'dpad-right',
    'dpad-down',
    'dpad-right',
    'dpad-right',
    'dpad-right',
    'dpad-down',
    'dpad-right',
  ];

  for (const testId of moves) {
    await page.getByTestId(testId).click();
  }

  const nextBtn = page.getByRole('button', { name: /Continue Adventure/i });
  await expect(nextBtn).toBeVisible();
  await expect(nextBtn).toBeEnabled({ timeout: 15_000 });
}

async function solveLaboratory(page: Page) {
  await page.goto('/game/laboratory');
  await page.getByTestId('lab-begin-btn').click();

  await page.getByTestId('lab-mirror-M1').click();
  await page.getByTestId('lab-mirror-M2').click();
  await page.getByTestId('lab-mirror-M3').click();

  const escapeBtn = page.getByRole('button', { name: /Escape School/i });
  await expect(escapeBtn).toBeVisible();
  await expect(escapeBtn).toBeEnabled({ timeout: 15_000 });
}

test('Phase 5 Full-Stack Browser Playthrough: Auth, 4 Levels, Finalize, Reload, Play Again, and Cross-Context Global Leaderboard', async ({
  page,
  browser,
}) => {
  test.setTimeout(150_000);

  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => consoleErrors.push(err.message));
  page.on('response', (res) => {
    if (res.url().includes('localhost:5000') || res.url().includes('supabase.co')) {
      console.log(`[HTTP ${res.status()}] ${res.request().method()} ${res.url()}`);
    }
  });

  // 1. Register via UI (anonymous Supabase auth + POST /api/players + POST /api/sessions)
  await page.goto('/register');
  await page
    .getByPlaceholder('Enter your student nickname (e.g. NightOwl)')
    .fill(RUN_NICK);
  await page.getByRole('button', { name: /Start Adventure/i }).click();
  await expect(page).toHaveURL(/\/introduction$/, { timeout: 15_000 });

  await page.getByRole('button', { name: /Skip/i }).click();
  await expect(page).toHaveURL(/\/map$/);

  // 2. Complete all 4 levels with server-side validation
  await solveClassroom(page);
  await solveLibrary(page);
  await solveCorridorOptimal(page);
  await solveLaboratory(page);

  // 3. Final Escape -> Results
  await page.getByRole('button', { name: /Escape School/i }).click();
  await expect(page).toHaveURL(/\/escape$/);
  await page.getByTestId('skip-escape-btn').click();

  const continueResultsBtn = page.getByTestId('continue-to-results-btn');
  await expect(continueResultsBtn).toBeEnabled({ timeout: 15_000 });
  await continueResultsBtn.click();

  await expect(page).toHaveURL(/\/results$/);
  await expect(page.getByTestId('final-results-card')).toContainText('400 / 400');
  await expect(page.getByTestId('final-results-card')).toContainText('Midnight Legend');

  // 4. Reload /results and verify server-reconciled persistence
  await page.reload();
  await expect(page.getByTestId('final-results-card')).toContainText('400 / 400');

  // 5. Open a completely separate browser context -> verify Global Leaderboard shows RUN_NICK
  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  await secondPage.goto('/leaderboard');
  await expect(secondPage.getByText(RUN_NICK).first()).toBeVisible({
    timeout: 15_000,
  });
  await expect(secondPage.getByText('400 / 400').first()).toBeVisible();
  await secondContext.close();

  // 6. Play Again from /results creates a fresh server session
  await page.getByTestId('play-again-btn').click();
  await expect(page).toHaveURL(/\/map$/, { timeout: 15_000 });

  expect(consoleErrors).toEqual([]);
});
