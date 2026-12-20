import { expect, test, type Page } from "@playwright/test";

const storageKey = "detention_midnight_escape_session_v1";
const volumeKey = "detention_midnight_escape_map_volume";

async function loadMap(page: Page, finished = false) {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.addInitScript(({ storageKey, finished }) => {
    if (localStorage.getItem(storageKey)) return;
    localStorage.setItem(storageKey, JSON.stringify({
      version: 1,
      state: {
        sessionId: "map-fixture", sessionSource: "legacy_local", playerName: "NightOwl", avatarId: "aria",
        gameStatus: "in_progress", introCompleted: true, currentLevel: finished ? 4 : 1,
        unlockedLevels: finished ? [1, 2, 3, 4] : [1],
        completedLevels: finished ? [1, 2, 3, 4] : [],
        levelScores: finished ? { 1: 95, 2: 80, 3: 85, 4: 75 } : { 1: 0, 2: 0, 3: 0, 4: 0 },
        mainGateUnlocked: finished,
        soundPreferences: { musicEnabled: true, sfxEnabled: true, reducedMotion: false },
      },
    }));
  }, { storageKey, finished });
  await page.goto("/map", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Eastervale Academy" })).toBeVisible();
  return errors;
}

async function watchAudio(page: Page) {
  await page.addInitScript(() => {
    const cues: number[] = [];
    const loops = new Set<AudioBufferSourceNode>();
    let readClock = () => 0;
    const oscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      readClock = () => this.currentTime;
      const node = oscillator.call(this);
      const set = node.frequency.setValueAtTime.bind(node.frequency);
      node.frequency.setValueAtTime = (value, time) => { cues.push(value); return set(value, time); };
      return node;
    };
    const source = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () {
      const node = source.call(this);
      const start = node.start.bind(node);
      const stop = node.stop.bind(node);
      node.stop = when => { loops.delete(node); stop(when); };
      node.start = (when, offset, duration) => {
        if (node.loop) loops.add(node);
        start(when, offset, duration);
      };
      return node;
    };
    Object.assign(window, { mapAudioProbe: () => ({ cues, looping: loops.size, elapsed: readClock() }) });
  });
  return () => page.evaluate(() => (
    window as unknown as { mapAudioProbe: () => { cues: number[]; looping: number; elapsed: number } }
  ).mapAudioProbe());
}

test("map shows real room progress, protects locks, and reveals the next room from gameplay", async ({ page }, testInfo) => {
  const audio = await watchAudio(page);
  const errors = await loadMap(page);
  await expect(page.getByText("NightOwl")).toBeVisible();
  await expect(page.getByRole("img", { name: "Aria Chen portrait" })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Escape progress" })).toHaveAttribute("aria-valuenow", "0");
  await expect(page.getByRole("button", { name: "Classroom (Active)", exact: true })).toHaveAttribute("aria-pressed", "true");
  const paths = page.locator('[data-testid="escape-path"] svg > g[data-path]');
  await expect(paths).toHaveCount(4);
  expect(await paths.evaluateAll(items => items.map(item => item.getAttribute("data-path"))))
    .toEqual(["1-2", "2-3", "3-4", "4-gate"]);
  await expect(paths.first()).toHaveAttribute("data-state", "locked");
  await expect(page.locator("[data-portal] svg circle[r='74']")).toHaveCount(5);
  await expect(page.locator('[data-portal][data-state="locked"] svg rect')).toHaveCount(78);
  const streams = await paths.evaluateAll(items => items.map(item => {
    const [glow, energy, , core] = item.querySelectorAll("path");
    return {
      widths: [glow, energy, core].map(path => getComputedStyle(path).strokeWidth),
      particles: item.querySelectorAll("animateMotion").length,
    };
  }));
  expect(streams).toEqual(Array.from({ length: 4 }, () => ({ widths: ["26px", "10px", "2.8px"], particles: 6 })));

  await expect(paths.first().locator("[data-path-starter]")).toBeVisible();
  const classroom = page.getByRole("button", { name: "Classroom (Active)", exact: true });
  expect(await classroom.evaluate(button => getComputedStyle(button.firstElementChild!).animationName)).toContain("portalFloat");
  await expect(page.locator('[data-portal="gate"] [data-cleared="false"]')).toHaveCount(4);
  await expect(page.locator('img[src*="oakridge-hall"]')).toBeVisible();
  await expect.poll(() => page.locator('img[src*="oakridge-hall"]').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

  if (process.env.MAP_SCREENSHOTS) {
    await page.mouse.move(0, 0);
    await page.screenshot({ path: testInfo.outputPath("map-desktop.png"), timeout: 45000 });
  }
  await page.getByRole("button", { name: "Main Exit Gate (Sealed)", exact: true }).click();
  await expect(page.getByText(/4 rooms cleared/)).toBeVisible();
  await expect(page).toHaveURL(/\/map$/);

  const library = page.getByRole("button", { name: "Library (Locked)", exact: true });
  await library.click();
  await expect(page.getByText(/Complete Room 1: Classroom first/)).toBeVisible();
  await expect(page).toHaveURL(/\/map$/);
  await expect.poll(async () => (await audio()).looping).toBe(1);
  await expect.poll(async () => (await audio()).elapsed).toBeGreaterThan(0);
  await expect.poll(async () => (await audio()).cues.includes(185)).toBe(true);
  await page.mouse.move(2, 3);
  await library.hover();
  await expect.poll(async () => (await audio()).cues.includes(392)).toBe(true);

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const music = page.getByRole("dialog").getByRole("button", { name: /^Background Music/ });
  const effects = page.getByRole("dialog").getByRole("button", { name: /^Sound Effects/ });
  await music.click();
  await effects.click();
  await expect(music).toHaveAttribute("aria-pressed", "false");
  await expect(effects).toHaveAttribute("aria-pressed", "false");
  const baseline = (await audio()).cues.length;
  const volumeSlider = page.getByRole("slider", { name: /Music volume/ });
  await volumeSlider.focus();
  await volumeSlider.press("Home");
  await volumeSlider.press("ArrowRight");
  await expect(volumeSlider).toHaveValue("1");
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).music, volumeKey)).toBe(1);
  await page.getByRole("button", { name: "Resume Game", exact: true }).click();
  await library.click();
  expect((await audio()).cues).toHaveLength(baseline);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await effects.click();
  await page.getByRole("button", { name: "Resume Game", exact: true }).click();


  await page.getByRole("button", { name: "Classroom (Active)", exact: true }).click();
  const enter = page.getByRole("button", { name: "Enter Room", exact: true });
  await enter.evaluate(button => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); });
  await expect(page.getByTestId("map-portal-entry")).toBeVisible();
  await expect.poll(async () => (await audio()).cues.includes(128)).toBe(true);
  await expect(page).toHaveURL(/\/game\/classroom$/);
  for (const [hotspot, answer] of [["blackboard", "clock"], ["notebook", "piano"], ["textbook", "towel"]]) {
    await page.getByTestId(`hotspot-${hotspot}`).click();
    await page.locator("#classroom-riddle-answer").fill(answer);
    await page.getByRole("button", { name: "Submit Answer" }).click();
  }
  await page.getByTestId("hotspot-drawer").click();
  await page.getByTestId("hotspot-key").click();
  await page.getByTestId("hotspot-door").click();
  await page.getByRole("button", { name: "Return to School Map", exact: true }).click();
  await expect(page).toHaveURL(/\/map$/);
  await expect(page.locator('[data-portal="2"]')).toHaveAttribute("data-unlock", "true");
  await expect(page.locator('[data-portal="gate"] [data-cleared="true"]')).toHaveCount(1);
  await expect(page.getByRole("progressbar", { name: "Escape progress" })).toHaveAttribute("aria-valuenow", "25");
  await expect(page.getByLabel("Total confirmed score 100 out of 400")).toBeVisible();
  await expect(paths.first()).toHaveAttribute("data-state", "active");
  await expect(page.getByRole("heading", { name: "Level 2: The Library" })).toBeVisible();
  const clearedClassroom = page.getByRole("button", { name: /Classroom \(Completed\)/ });
  await expect(clearedClassroom).toBeEnabled();
  await clearedClassroom.press("Enter");
  await expect(page.getByRole("heading", { name: "Level 1: The Classroom" })).toBeVisible();
  await expect(page.getByText("Reward collected")).toBeVisible();
  await expect(page.getByRole("button", { name: "View Room" })).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "Library (Active)", exact: true })).toBeVisible();
  await expect(page.locator('[data-portal="2"]')).not.toHaveAttribute("data-unlock", "true");
  await expect(page.getByLabel("Total confirmed score 100 out of 400")).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe("mobile school map", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });

  test("shows a winding path and opens the final gate only from cleared state", async ({ page }, testInfo) => {
    const errors = await loadMap(page, true);
    const portals = page.locator("[data-portal]");
    await expect(portals).toHaveCount(5);
    await expect(page.locator("[data-path] animateMotion")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const boxes = await portals.evaluateAll(items => items.map(item => {
      const { top, bottom } = item.getBoundingClientRect();
      return { top, bottom };
    }));
    expect(boxes.every((box, index) => !index || boxes[index - 1].bottom < box.top)).toBe(true);
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    await expect(page.getByLabel("Total confirmed score 335 out of 400")).toBeVisible();
    await expect(page.locator('[data-path="1-2"]')).toHaveAttribute("data-state", "completed");
    await expect(page.locator('[data-path="4-gate"]')).toHaveAttribute("data-state", "active");
    const aligned = await page.getByTestId("escape-path").evaluate(network => {
      const bounds = network.getBoundingClientRect();
      const rooms = [...network.querySelectorAll("[data-portal]")].map(room => room.getBoundingClientRect());
      const tracks = [...network.querySelectorAll<SVGPathElement>("[data-path] path:first-child")];
      const within = (point: DOMPoint, box: DOMRect) =>
        point.x + bounds.left >= box.left && point.x + bounds.left <= box.right &&
        point.y + bounds.top >= box.top && point.y + bounds.top <= box.bottom;
      return tracks.length === 4 && tracks.every((track, i) =>
        within(track.getPointAtLength(0), rooms[i]) && within(track.getPointAtLength(track.getTotalLength()), rooms[i + 1]));
    });
    expect(aligned).toBe(true);
    const gate = page.getByRole("button", { name: "Main Exit Gate (Unlocked)", exact: true });
    await expect(gate).toBeVisible();
    await expect(page.locator('[data-portal="gate"] [data-cleared="false"]')).toHaveCount(0);
    if (process.env.MAP_SCREENSHOTS) await page.screenshot({ path: testInfo.outputPath("map-mobile.png"), fullPage: true, timeout: 45000 });
    await gate.tap();
    await expect(page).toHaveURL(/\/escape$/);
    expect(errors).toEqual([]);
  });
});
