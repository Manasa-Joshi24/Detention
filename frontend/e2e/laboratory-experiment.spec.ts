import { expect, test, type Page } from "@playwright/test";
import { generateClassroomPuzzles } from "../../backend/src/engine/classroomPuzzles";
import { createLibraryTrials, type TrialEvent } from "../../backend/src/engine/libraryTrials";
import { createHuntMaze } from "../../backend/src/engine/corridorHunt";
import { planHunt } from "../../backend/tests/helpers/corridorHuntPlan";
import {
  createLabExperiment, LAB_EXPERIMENT_VERSION, solveCircuit, solveOptics, solveRecipe,
} from "../src/engine/laboratoryExperiment";

const api = process.env.LAB_E2E_API ?? "http://localhost:5017";
const web = process.env.LAB_E2E_WEB ?? "http://localhost:3016";
const storageKey = "detention_midnight_escape_session_v1";

async function prepareSession(page: Page, name: string) {
  const health = await page.request.get(`${api}/api/health`);
  expect((await health.json()).data.database.provider).toBe("memory");
  const registered = await page.request.post(`${api}/api/players`, { data: { playerName: name, avatarId: "imani" } });
  expect(registered.status()).toBe(201);
  const { data: { player } } = await registered.json();
  const created = await page.request.post(`${api}/api/sessions`, { data: { playerId: player.id } });
  expect(created.status()).toBe(201);
  const { data: { session, sessionToken } } = await created.json();
  expect(session.gameVersion).toBe(LAB_EXPERIMENT_VERSION);
  const headers = { authorization: `Bearer ${sessionToken}` };
  const url = `${api}/api/sessions/${session.sessionId}`;
  const identity = "1b57a3a1-8266-4516-a420-a8c5d038b3c2";
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const browserToken = [Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"),
    Buffer.from(JSON.stringify({ sub: identity, exp: expires })).toString("base64url"), "test-signature"].join(".");
  await page.route("**/auth/v1/signup*", route => route.fulfill({ json: {
    access_token: browserToken, token_type: "bearer", refresh_token: "laboratory-fixture",
    expires_in: 3600, expires_at: expires,
    user: { id: identity, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} },
  } }));
  await page.route(/\/api\/(sessions|leaderboard)\b/, async route => {
    const { pathname, search } = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({
      url: api + pathname + search, headers: { ...route.request().headers(), ...headers },
    }) });
  });

  async function complete(level: number, payload: object) {
    const response = await page.request.post(`${url}/levels/${level}/complete`, { headers, data: { payload } });
    expect(response.status(), await response.text()).toBe(200);
    return (await response.json()).data;
  }

  const seed = session.challengeSeeds.sessionSeed;
  const puzzle = generateClassroomPuzzles(seed);
  await complete(1, {
    puzzleVersion: "dynamic", puzzleSeed: seed,
    roots: { smaller: puzzle.quadratic.smallerRoot, greater: puzzle.quadratic.greaterRoot },
    decodedMessage: puzzle.cipher.plaintext, bookValue: puzzle.cipher.numberWord, clockDigit: puzzle.clock.digit,
    registerMissingNumber: puzzle.sequence.missing, registerDigit: puzzle.sequence.digit, combination: puzzle.combination,
    fragmentsAssembled: true, wrongAnswers: 0, hintedIds: [], drawerOpened: true, keyCollected: true, doorUnlocked: true,
    solvedIds: ["blackboard", "bookshelf", "clock", "register", "fragments", "lock"],
  });
  const trials = createLibraryTrials(session.challengeSeeds.library);
  const library: TrialEvent[] = [
    { type: "observe" }, { type: "memory", order: trials.memory },
    ...trials.riddles.flatMap<TrialEvent>(riddle => [{ type: "answer", value: riddle.answer }, { type: "next-riddle" }]),
    { type: "arrange", order: trials.arrangement.solutions[0] }, { type: "collect" }, { type: "exit" },
  ];
  await complete(2, { events: library });
  const hunt = planHunt(createHuntMaze(seed));
  const result = await complete(3, { runs: hunt.runs });
  await page.route("**/__lab-fixture", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Laboratory test</title>" }));
  await page.goto("/__lab-fixture");
  await page.evaluate(({ storageKey, session, result }) => {
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, state: {
      ...session, ...result, gameStatus: session.status, sessionSource: "server", introCompleted: true,
      soundPreferences: { musicEnabled: false, sfxEnabled: false, reducedMotion: false },
    } }));
  }, { storageKey, session, result });
  return { session, url, headers, seed, previousScore: result.totalScore };
}

for (const mobile of [false, true]) {
  test(`plays the three Laboratory experiments and escapes on ${mobile ? "mobile" : "desktop"}`, async ({ browser }, info) => {
    test.setTimeout(210_000);
    const context = await browser.newContext({
      baseURL: web, viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: mobile, isMobile: mobile,
    });
    const page = await context.newPage();
    const name = mobile ? "Lab Mobile" : "Lab Desktop";
    const { url, headers, seed, session, previousScore } = await prepareSession(page, name);
    const lab = createLabExperiment(seed);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    const noOverflow = () => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const photo = async (filename: string) => {
      await page.evaluate(async () => {
        await document.fonts.ready;
        const scene = new Image();
        scene.src = "/images/laboratory/assets/laboratory-background.png";
        await Promise.allSettled([scene.decode(), ...Array.from(document.images, image => image.decode())]);
      });
      if (["circuit", "chemistry", "optics"].includes(filename)) await page.waitForTimeout(550);
      await page.screenshot({ path: info.outputPath(`${filename}.png`) });
    };
    const press = (selector: ReturnType<Page["getByRole"]>) => mobile ? selector.tap() : selector.click();
    const open = (station: string) => press(page.getByRole("button", { name: new RegExp(`${station}.*Inspect station`, "i") }));
    const angleSave = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).state.labExperiment, storageKey);
    const submit = (stage: string) => press(page.getByTestId(`lab-submit-${stage}`));

    await page.goto("/game/laboratory");
    await expect(page.getByRole("heading", { name: "The Laboratory" })).toBeVisible();
    await noOverflow();
    await photo("hub");
    await open("Electrical Control");
    await expect(page.getByRole("heading", { name: "Restore the circuit" })).toBeVisible();
    await noOverflow();
    await photo("circuit");
    await submit("circuit");
    await expect(page.getByRole("status").filter({ hasText: "−5 points" })).toBeVisible();
    await press(page.getByRole("button", { name: "Reveal hint · −5 points" }));
    await expect(page.getByText(/source has two terminals/i)).toBeVisible();
    const circuit = solveCircuit(lab.circuit)!;
    const first = circuit.findIndex((angle, i) => angle !== lab.circuit.angles[i]);
    if (mobile) await page.getByTestId(`circuit-tile-${first}`).tap();
    else await page.getByTestId(`circuit-tile-${first}`).press("Enter");
    const saved = await angleSave();
    await page.reload();
    await open("Electrical Control");
    await expect(page.getByText(/source has two terminals/i)).toBeVisible();
    expect(await angleSave()).toEqual(saved);
    for (let i = 0; i < circuit.length; i++) {
      const turns = (circuit[i] - saved.circuit[i] + 4) % 4;
      for (let j = 0; j < turns; j++) await press(page.getByTestId(`circuit-tile-${i}`));
    }
    await submit("circuit");
    await open("Chemistry Workbench");
    await expect(page.getByRole("heading", { name: "Stabilise the reactor" })).toBeVisible();
    await noOverflow();
    await photo("chemistry");
    await submit("chemistry");
    await expect(page.getByRole("status").filter({ hasText: "purple vapour" })).toBeVisible();
    const quantities = solveRecipe(lab.chemistry)[0];
    for (const [i, essence] of ["Violet", "Blue", "Golden", "Green"].entries()) {
      await press(page.getByRole("button", { name: new RegExp(`^${essence}`) }));
      await page.getByRole("spinbutton", { name: `${essence} quantity in millilitres` }).fill(String(quantities[i]));
    }
    await submit("chemistry");
    await open("Laser Security");
    await expect(page.getByRole("heading", { name: "Override the interlock" })).toBeVisible();
    await noOverflow();
    await photo("optics");
    await submit("optics");
    await expect(page.getByRole("status").filter({ hasText: "Override refused" })).toBeVisible();
    const mirrors = solveOptics(lab.optics).angles!;
    for (const [i, angle] of mirrors.entries()) {
      if (angle !== lab.optics.angles[i]) await press(page.getByTestId(`optic-mirror-${i}`));
    }
    await expect(page.getByText("red linked", { exact: true })).toBeVisible();
    await expect(page.getByText("blue linked", { exact: true })).toBeVisible();
    await expect(page.getByText("green linked", { exact: true })).toBeVisible();
    await photo("optics-linked");
    await submit("optics");
    await expect(page.getByTestId("laboratory-exit")).toBeEnabled();
    await photo("reactor");
    await press(page.getByTestId("laboratory-exit"));
    await expect(page.getByRole("dialog", { name: "Leaving the laboratory" })).toBeVisible();
    await page.waitForTimeout(2300);
    await photo("laboratory-exit");
    await press(page.getByRole("button", { name: "Continue Adventure" }));
    await expect(page).toHaveURL(/\/escape$/);
    await noOverflow();
    await photo("closed-gate");
    const leaderboardUrl = `${api}/api/leaderboard?playerId=${session.playerId}&sessionId=${session.sessionId}`;
    const beforeEscape = await page.request.get(leaderboardUrl);
    expect((await beforeEscape.json()).data.currentPlayerEntry).toBeNull();
    await press(page.getByTestId("unlock-main-gate"));
    await expect(page.getByRole("dialog", { name: "Opening the school gate" })).toBeVisible();
    await page.waitForTimeout(3300);
    await photo("opening-gate");
    await expect(page).toHaveURL(/\/results$/);
    await expect(page.getByRole("heading", { name: "YOU ESCAPED!" })).toBeVisible();
    await expect(page.getByTestId("results-total-score")).toContainText(String(previousScore + 80));
    await expect(page.getByTestId("results-local-rank")).toContainText(/#?\d/);
    await noOverflow();
    await photo("results");
    const persisted = await page.request.get(url, { headers });
    expect((await persisted.json()).data.session).toMatchObject({
      status: "completed", totalScore: previousScore + 80, levelScores: { 4: 80 },
    });
    const duplicate = await page.request.post(`${url}/finalize`, { headers, data: {} });
    expect((await duplicate.json()).data.alreadyFinalized).toBe(true);
    const leaders = await page.request.get(leaderboardUrl);
    const { data } = await leaders.json();
    expect(data.currentPlayerEntry.totalScore).toBe(previousScore + 80);
    await expect(page.getByRole("button", { name: "Play Again" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Return to Home" })).toBeVisible();
    await press(page.getByRole("button", { name: "View Leaderboard" }));
    await expect(page.getByRole("heading", { name: "THE MIDNIGHT HALL OF FAME" })).toBeVisible();
    const playerRow = page.getByRole("row").filter({ hasText: name });
    await expect(playerRow).toHaveAttribute("data-current", "true");
    await expect(playerRow).toContainText(String(previousScore + 80));
    expect(errors).toEqual([]);
    await context.close();
  });
}

test("keeps the original Laboratory accessible on a saved pre-experiment session", async ({ page }) => {
  await page.addInitScript(key => {
    localStorage.setItem(key, JSON.stringify({ version: 1, state: {
      sessionId: "legacy-laboratory-save", sessionSource: "legacy_local",
      playerName: "Returning Owl", gameVersion: "1.4.0-corridor",
      gameStatus: "in_progress", introCompleted: true, currentLevel: 4,
      completedLevels: [1, 2, 3], unlockedLevels: [1, 2, 3, 4],
    } }));
  }, storageKey);
  await page.goto(new URL("/game/laboratory", web).href);
  await expect(page.getByRole("heading", { name: "Laser Security System" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Electrical Control/ })).toHaveCount(0);
});
