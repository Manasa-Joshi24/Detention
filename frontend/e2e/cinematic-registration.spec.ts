import { expect, test, type Page } from "@playwright/test";

const stateKey = "detention_midnight_escape_session_v1";
const userId = "10000000-0000-4000-8000-000000000001";
const playerId = "10000000-0000-4000-8000-000000000002";
const sessionId = "10000000-0000-4000-8000-000000000003";
const scores = { 1: 0, 2: 0, 3: 0, 4: 0 };
const player = { id: playerId, playerName: "Night Owl", avatarId: "imani", normalizedName: "night owl" };
const session = {
  sessionId, playerId, playerName: player.playerName, avatarId: player.avatarId, status: "in_progress",
  currentLevel: 1, unlockedLevels: [1], completedLevels: [], levelScores: scores, totalScore: 0, inventory: [],
  mainGateUnlocked: false, gameVersion: "1.0.0-mvp", startedAt: 1700000000000,
  challengeSeeds: { session: "0011", library: "0022" },
};

async function observeAudio(page: Page) {
  await page.addInitScript(() => {
    const frequencies: number[] = [];
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const node = create.call(this);
      const set = node.frequency.setValueAtTime.bind(node.frequency);
      node.frequency.setValueAtTime = (value, time) => {
        frequencies.push(value);
        return set(value, time);
      };
      return node;
    };
    Object.assign(window, { registrationFrequencies: frequencies });
  });
  return () => page.evaluate(() => (window as unknown as { registrationFrequencies: number[] }).registrationFrequencies);
}

async function observeLoopingAudio(page: Page) {
  await page.addInitScript(() => {
    const state = { loops: 0 };
    const create = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () {
      const node = create.call(this);
      let alive = false;
      const start = node.start.bind(node);
      node.start = (when?: number) => {
        if (node.loop && !alive) {
          alive = true;
          state.loops += 1;
        }
        return start(when);
      };
      const stop = node.stop.bind(node);
      node.stop = (when?: number) => {
        if (alive) {
          alive = false;
          state.loops -= 1;
        }
        return stop(when);
      };
      return node;
    };
    Object.assign(window, { registrationLoops: state });
  });
  return () => page.evaluate(() => (window as unknown as { registrationLoops: { loops: number } }).registrationLoops.loops);
}

async function mockRegistration(page: Page) {
  const requests: unknown[] = [];
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = [Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"),
    Buffer.from(JSON.stringify({ sub: userId, role: "authenticated", exp })).toString("base64url"), "test-signature"].join(".");
  await page.route("**/auth/v1/signup*", route => route.fulfill({ json: {
    access_token: token, token_type: "bearer", refresh_token: "mock-refresh", expires_in: 3600, expires_at: exp,
    user: { id: userId, aud: "authenticated", role: "authenticated", is_anonymous: true, app_metadata: {}, user_metadata: {} },
  } }));
  await page.route("**/api/players", route => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: {
      "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, content-type",
    } });
    requests.push(route.request().postDataJSON());
    return route.fulfill({ status: 201, json: { success: true, data: { player } } });
  });
  await page.route("**/api/sessions**", route => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: {
      "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "authorization, content-type",
    } });
    return route.fulfill({ json: { success: true, data: { session } } });
  });
  await page.route("**/api/leaderboard?*", route => route.fulfill({ json: { success: true, data: {
    topEntries: [{
      ...session, rank: 1, levelScores: { 1: 100, 2: 100, 3: 100, 4: 100 }, totalScore: 400,
      durationSeconds: 230, completedAt: 1700000230000, achievementTitle: "Midnight Legend", achievementId: "midnight_legend",
    }],
    currentPlayerEntry: null, currentPlayerRank: null,
  } } }));
  return requests;
}

test("registers a new avatar and carries it into the introduction and leaderboard", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const audio = await observeAudio(page);
  const requests = await mockRegistration(page);
  await page.goto("/register", { waitUntil: "domcontentloaded" });
  const nickname = page.getByRole("textbox", { name: "Student Nickname" });
  const preview = page.getByRole("complementary", { name: "Student identity card preview" });

  await expect(page.getByRole("radio")).toHaveCount(10);
  await page.getByRole("button", { name: "Male", exact: true }).click();
  await expect(page.getByRole("radio")).toHaveCount(5);
  await expect(page.getByRole("radio", { name: /Leo Vance/ })).toBeVisible();
  await page.getByRole("button", { name: "Female", exact: true }).click();
  await expect(page.getByRole("radio")).toHaveCount(5);
  const imani = page.getByRole("radio", { name: /Imani Okafor/ });
  await imani.hover();
  await expect.poll(async () => (await audio()).includes(392)).toBe(true);
  await imani.check();
  await expect.poll(async () => (await audio()).includes(128)).toBe(true);
  expect(await audio()).toContain(55);
  await expect(preview.getByRole("img", { name: "Imani Okafor portrait" })).toBeVisible();
  await expect(preview).toContainText("Keeps a Clear Head");
  await expect(preview).toContainText("Detained");

  await nickname.fill("abcdefghijklmnopqrstu");
  await expect(nickname).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Start Adventure", exact: true }).click();
  expect(requests).toHaveLength(0);
  await nickname.fill("  Night  Owl  ");
  await expect(preview).toContainText("Night Owl");
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByRole("radio")).toHaveCount(10);
  await expect(page.getByRole("radio", { name: /Imani Okafor/ })).toBeChecked();

  if (process.env.REGISTRATION_SCREENSHOTS) {
    await page.locator('img[src*="oakridge-hall"]').evaluate(image => (image as HTMLImageElement).decode());
    await page.screenshot({ path: testInfo.outputPath("registration-desktop.png"), timeout: 45000 });
  }
  await page.getByRole("button", { name: "Start Adventure", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Student pass approved" })).toBeVisible();
  await expect(page).toHaveURL(/\/introduction$/);
  expect(requests).toEqual([{ playerName: "Night Owl", avatarId: "imani" }]);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).state.avatarId, stateKey)).toBe("imani");
  await page.goto("/leaderboard", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("img", { name: "Imani Okafor portrait" }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("music toggle fully silences and restores the registration ambience", async ({ page }) => {
  const loops = await observeLoopingAudio(page);
  await page.goto("/register", { waitUntil: "domcontentloaded" });
  const toggle = page.getByRole("button", { name: "Toggle background music" });

  await expect.poll(loops).toBe(1);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect.poll(loops).toBe(0);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect.poll(loops).toBe(1);
});

test.describe("mobile registration", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });

  test("supports reduced motion and resumes a legacy profile", async ({ page }, testInfo) => {
    const audio = await observeAudio(page);
    await page.addInitScript(key => localStorage.setItem(key, JSON.stringify({
      version: 1, state: {
        sessionId: "legacy-registration-fixture", sessionSource: "legacy_local", playerName: "Old Owl",
        avatarId: "leo", gameStatus: "in_progress", introCompleted: true, unlockedLevels: [1],
        completedLevels: [], soundPreferences: { musicEnabled: false, sfxEnabled: false, reducedMotion: true },
      },
    })), stateKey);
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Active session found for Old Owl")).toBeVisible();
    await expect(page.getByRole("button", { name: "Toggle background music" })).toHaveAttribute("aria-pressed", "false");
    const reducedStage = page.locator('[data-reduced="true"]');
    await expect(reducedStage).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await page.getByRole("button", { name: "Female", exact: true }).tap();
    await page.getByRole("radio", { name: /Freya Doyle/ }).tap();
    await expect(page.getByRole("complementary").getByRole("img", { name: "Freya Doyle portrait" })).toBeVisible();
    if (process.env.REGISTRATION_SCREENSHOTS) {
      await page.locator('img[src*="oakridge-hall"]').evaluate(image => (image as HTMLImageElement).decode());
      await page.screenshot({ path: testInfo.outputPath("registration-mobile.png"), fullPage: true, timeout: 45000 });
    }
    expect(await audio()).toEqual([]);
    await page.getByRole("button", { name: "Resume Current Game" }).tap();
    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByRole("img", { name: "Leo Vance portrait" })).toBeVisible();
  });
});
