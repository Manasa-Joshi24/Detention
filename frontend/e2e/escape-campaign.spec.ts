import { expect, test, type Page } from '@playwright/test';

function attachRuntimeErrorListeners(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

async function registerAndReachMap(page: Page, nickname: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start Game' }).click();
  await expect(page).toHaveURL(/\/register$/);

  const input = page.getByPlaceholder(
    'Enter your student nickname (e.g. NightOwl)',
  );
  await input.fill(nickname);
  await page.getByRole('button', { name: /Start Adventure/i }).click();
  await expect(page).toHaveURL(/\/introduction$/);

  // Introduction page has Skip Introduction
  await page.getByRole('button', { name: /Skip/i }).click();
  await expect(page).toHaveURL(/\/map$/);
}

async function solveClassroom(page: Page, options?: { imperfect?: boolean }) {
  await page.goto('/game/classroom');

  // Inspect & solve Blackboard
  await page.getByTestId('hotspot-blackboard').click();
  if (options?.imperfect) {
    // Submit 1 wrong answer (-5) and reveal 1 hint (-5)
    await page.locator('#classroom-riddle-answer').fill('wrong');
    await page.getByRole('button', { name: /Submit Answer/i }).click();
    await page.getByRole('button', { name: /Hint \(-5 pts\)/i }).click();
  }
  await page.locator('#classroom-riddle-answer').fill('clock');
  await page.getByRole('button', { name: /Submit Answer/i }).click();

  // Inspect & solve Notebook
  await page.getByTestId('hotspot-notebook').click();
  await page.locator('#classroom-riddle-answer').fill('piano');
  await page.getByRole('button', { name: /Submit Answer/i }).click();

  // Inspect & solve Textbook
  await page.getByTestId('hotspot-textbook').click();
  await page.locator('#classroom-riddle-answer').fill('towel');
  await page.getByRole('button', { name: /Submit Answer/i }).click();

  // Clicking Teacher's Drawer when 3/3 riddles solved opens it immediately -> Collect Key -> Click Exit Door
  await page.getByTestId('hotspot-drawer').click();
  await page.getByTestId('hotspot-key').click();
  await page.getByTestId('hotspot-door').click();

  await expect(
    page.getByRole('heading', { name: /Classroom Escaped/i }),
  ).toBeVisible();
}

async function solveLibrary(page: Page, options?: { failRound1Once?: boolean }) {
  await page.goto('/game/library');
  await page.getByTestId('library-begin-btn').click();

  for (let round = 1; round <= 3; round++) {
    const length = round + 2; // 3, 4, 5

    // Wait for REVEAL phase where target-symbol-0..length-1 are rendered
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

    // Wait for INPUT phase (hidden-sequence-veil appears and submit-sequence-btn enabled)
    await expect(page.getByTestId('hidden-sequence-veil')).toBeVisible({
      timeout: 12_000,
    });

    if (round === 1 && options?.failRound1Once) {
      // Deliberately submit wrong sequence (-10) then retry
      const wrongSym = sequence[0] === 'star' ? 'moon' : 'star';
      for (let i = 0; i < length; i++) {
        await page.getByTestId(`symbol-btn-${wrongSym}`).click();
      }
      await page.getByTestId('submit-sequence-btn').click();
      await expect(page.getByTestId('library-round-failed')).toBeVisible();
      await page.getByTestId('retry-round-btn').click();

      // Re-read new sequence after retry
      await expect(page.getByTestId('target-symbol-0')).toBeVisible({
        timeout: 10_000,
      });
      sequence.length = 0;
      for (let i = 0; i < length; i++) {
        const label = await page
          .getByTestId(`target-symbol-${i}`)
          .innerText();
        sequence.push(label.trim().toLowerCase());
      }
      await expect(page.getByTestId('hidden-sequence-veil')).toBeVisible({
        timeout: 12_000,
      });
    }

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
}

async function solveCorridorOptimal(page: Page) {
  await page.goto('/game/corridor');
  await page.getByTestId('corridor-begin-btn').click();

  // Optimal 14-move path: [0,0] -> Key [4,1] -> Exit [6,6]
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
    'dpad-down',
    'dpad-right',
    'dpad-right',
  ];

  for (const testId of moves) {
    await page.getByTestId(testId).click();
  }

  await expect(
    page.getByRole('button', { name: /Return to School Map/i }),
  ).toBeVisible();
}

async function solveLaboratory(page: Page, options?: { extraRotations?: boolean }) {
  await page.goto('/game/laboratory');
  await page.getByTestId('lab-begin-btn').click();

  if (options?.extraRotations) {
    // Rotate M1 twice extra (still same final orientation after 3 total flips: 1 + 2 = 3 flips -> / -> \ -> /)
    await page.getByTestId('lab-mirror-M1').click();
    await page.getByTestId('lab-mirror-M1').click();
  }

  await page.getByTestId('lab-mirror-M1').click();
  await page.getByTestId('lab-mirror-M2').click();
  await page.getByTestId('lab-mirror-M3').click();

  await expect(
    page.getByRole('button', { name: /Return to School Map/i }),
  ).toBeVisible();
}

test.describe('DETENTION: THE MIDNIGHT ESCAPE — Full E2E Suite', () => {
  test('Scenario A & B & D & E & F: Perfect 400/400 run, persistence, Play Again, imperfect run, and multi-player Leaderboard', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorListeners(page);

    // --- PLAYER 1: PERFECT RUN (400 / 400) ---
    await registerAndReachMap(page, 'E2E_Legend');

    await solveClassroom(page);
    // Verify persistence across reload on /map
    await page.goto('/map');
    await page.reload();
    await expect(page.getByText('100 / 400', { exact: true })).toBeVisible();

    await solveLibrary(page);
    await solveCorridorOptimal(page);
    await solveLaboratory(page);

    // Final Escape -> Results
    await page.goto('/escape');
    await page.getByRole('button', { name: /Skip Animation/i }).click();
    await page.getByTestId('continue-to-results-btn').click();
    await expect(page).toHaveURL(/\/results$/);

    await expect(page.getByText('400 / 400').first()).toBeVisible();
    await expect(page.getByText(/Midnight Legend/i).first()).toBeVisible();

    // Check Leaderboard has E2E_Legend at #1
    await page.getByRole('button', { name: /View Leaderboard/i }).click();
    await expect(page).toHaveURL(/\/leaderboard$/);
    await expect(page.getByText('E2E_Legend').first()).toBeVisible();

    // Return to /results and Play Again
    await page.goto('/results');
    await page.getByRole('button', { name: /Play Again/i }).click();
    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByText('000 / 400', { exact: true })).toBeVisible();

    // --- PLAYER 2: IMPERFECT RUN (Classroom -10, Library -10, Lab -10 => 370 / 400) ---
    await page.goto('/register');
    const nameInput = page.getByPlaceholder(
      'Enter your student nickname (e.g. NightOwl)',
    );
    await nameInput.fill('E2E_Runner');
    await page.getByRole('button', { name: /Start Adventure/i }).click();
    await page.getByRole('button', { name: /Replace & Start Fresh/i }).click();
    await expect(page).toHaveURL(/\/introduction$/);
    await page.getByRole('button', { name: /Skip/i }).click();
    await expect(page).toHaveURL(/\/map$/);

    await solveClassroom(page, { imperfect: true }); // 90
    await solveLibrary(page, { failRound1Once: true }); // 90
    await solveCorridorOptimal(page); // 100
    await solveLaboratory(page, { extraRotations: true }); // 5 rotations => 90

    await page.goto('/escape');
    await page.getByRole('button', { name: /Skip Animation/i }).click();
    await page.getByTestId('continue-to-results-btn').click();
    await expect(page).toHaveURL(/\/results$/);
    await expect(page.getByText('370 / 400').first()).toBeVisible();
    await expect(page.getByText(/Master Escape Artist/i).first()).toBeVisible();

    await page.getByRole('button', { name: /View Leaderboard/i }).click();
    await expect(page).toHaveURL(/\/leaderboard$/);
    await expect(page.getByText('E2E_Legend').first()).toBeVisible();
    await expect(page.getByText('E2E_Runner').first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Scenario G & Responsive Audit: Route guards and 5 viewports have zero horizontal overflow or console errors', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorListeners(page);

    // Route guards on fresh context
    await page.goto('/results');
    await expect(page).toHaveURL(/\/($|register)/);

    await page.goto('/escape');
    await expect(page).toHaveURL(/\/($|register)/);

    await page.goto('/game/laboratory');
    await expect(page).toHaveURL(/\/($|register)/);

    const viewports = [
      { width: 1440, height: 900 },
      { width: 1366, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ];

    const routesToCheck = ['/', '/register', '/instructions', '/leaderboard'];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of routesToCheck) {
        await page.goto(route);
        const overflow = await page.evaluate(() => {
          return (
            document.documentElement.scrollWidth > window.innerWidth
          );
        });
        expect(
          overflow,
          `Horizontal overflow detected on ${route} at ${vp.width}x${vp.height}`,
        ).toBe(false);
      }
    }

    expect(errors).toEqual([]);
  });
});
