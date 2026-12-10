import { expect, test, type CDPSession, type Page } from "@playwright/test";
import { generateClassroomPuzzles } from "../../backend/src/engine/classroomPuzzles";
import { createLibraryTrials, type TrialEvent } from "../../backend/src/engine/libraryTrials";
import { planHunt } from "../../backend/tests/helpers/corridorHuntPlan";
import {
  appendHuntRun, createHuntMaze, directions, huntCommands, huntDistance, huntNeighbor, huntPath, huntScore, HUNT_TICK_MS,
  stepHunt, usesCorridorHunt, type HuntDirection, type HuntMaze, type HuntMode, type HuntRun, type HuntState,
} from "../src/engine/corridorHunt";

const storageKey = "detention_midnight_escape_session_v1";
const api = process.env.CORRIDOR_E2E_API ?? "http://localhost:5015";

async function eligibleSession(page: Page, mobile: boolean) {
  const registered = await page.request.post(`${api}/api/players`, {
    data: { playerName: mobile ? "Imani Night" : "Leo Night", avatarId: mobile ? "imani" : "leo" },
  });
  expect(registered.status()).toBe(201);
  const { data: { player } } = await registered.json();
  const created = await page.request.post(`${api}/api/sessions`, { data: { playerId: player.id } });
  expect(created.status()).toBe(201);
  const { data: { session, sessionToken } } = await created.json();
  expect(usesCorridorHunt(session.gameVersion)).toBe(true);
  const headers = { authorization: `Bearer ${sessionToken}` };
  const url = `${api}/api/sessions/${session.sessionId}`;

  const identity = "1b57a3a1-8266-4516-a420-a8c5d038b3c2";
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const browserToken = [Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"),
    Buffer.from(JSON.stringify({ sub: identity, exp: expires })).toString("base64url"), "test-signature"].join(".");
  await page.route("**/auth/v1/signup*", route => route.fulfill({ json: {
    access_token: browserToken, token_type: "bearer", refresh_token: "corridor-fixture",
    expires_in: 3600, expires_at: expires,
    user: { id: identity, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} },
  } }));
  await page.route("**/api/sessions/**", async route => {
    const { pathname, search } = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({
      url: api + pathname + search, headers: { ...route.request().headers(), ...headers },
    }) });
  });

  const puzzle = generateClassroomPuzzles(session.challengeSeeds.sessionSeed);
  const classroom = await page.request.post(`${url}/levels/1/complete`, { headers, data: { payload: {
    puzzleVersion: "dynamic", puzzleSeed: session.challengeSeeds.sessionSeed,
    roots: { smaller: puzzle.quadratic.smallerRoot, greater: puzzle.quadratic.greaterRoot },
    decodedMessage: puzzle.cipher.plaintext, bookValue: puzzle.cipher.numberWord, clockDigit: puzzle.clock.digit,
    registerMissingNumber: puzzle.sequence.missing, registerDigit: puzzle.sequence.digit, combination: puzzle.combination,
    fragmentsAssembled: true, wrongAnswers: 0, hintedIds: [], drawerOpened: true, keyCollected: true, doorUnlocked: true,
    solvedIds: ["blackboard", "bookshelf", "clock", "register", "fragments", "lock"],
  } } });
  expect(classroom.status(), await classroom.text()).toBe(200);

  const trials = createLibraryTrials(session.challengeSeeds.library);
  const events: TrialEvent[] = [
    { type: "observe" }, { type: "memory", order: trials.memory },
    ...trials.riddles.flatMap<TrialEvent>(riddle => [{ type: "answer", value: riddle.answer }, { type: "next-riddle" }]),
    { type: "arrange", order: trials.arrangement.solutions[0] }, { type: "collect" }, { type: "exit" },
  ];
  const library = await page.request.post(`${url}/levels/2/complete`, { headers, data: { payload: { events } } });
  expect(library.status(), await library.text()).toBe(200);
  const { data: result } = await library.json();
  const invalid = await page.request.post(`${url}/levels/3/complete`, { headers, data: { payload: { runs: [[1, 1]], score: 100 } } });
  expect(invalid.status()).toBe(400);
  await page.route("**/__corridor-test-fixture", route => route.fulfill({
    contentType: "text/html", body: "<!doctype html><title>Corridor browser fixture</title>",
  }));
  await page.goto("/__corridor-test-fixture");
  await page.evaluate(({ storageKey, session, result }) => {
    const { levelScores, totalScore, unlockedLevels, completedLevels, inventory, currentLevel } = result;
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, state: {
      ...session, gameStatus: session.status, sessionSource: "server", introCompleted: true,
      levelScores, totalScore, unlockedLevels, completedLevels, inventory, currentLevel,
    } }));
  }, { storageKey, session, result });
  return { url, headers, maze: createHuntMaze(session.challengeSeeds.sessionSeed) };
}

async function savedHunt(page: Page): Promise<HuntState> {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)!).state.corridorHunt.snapshot, storageKey);
}

const up = { up: "w", left: "a", down: "s", right: "d" };
function controller(page: Page, touch?: CDPSession) {
  let selected: HuntMode = "walk";
  return async ([ticks, code]: HuntRun) => {
    const action = huntCommands[code];
    if (action === "idle") {
      await page.clock.runFor(ticks * HUNT_TICK_MS);
    } else if (action === "interact" || action === "hint" || action === "light") {
      const name = { interact: "Interact", hint: "Hint (−5)", light: "Light" }[action];
      if (touch || action === "hint") await page.getByRole("button", { name, exact: true }).click();
      else await page.keyboard.press(action === "light" ? "f" : "e");
      await page.clock.runFor(HUNT_TICK_MS);
    } else {
      const [mode, direction] = action.split("-") as [HuntMode, HuntDirection];
      if (touch) {
        if (selected !== mode) {
          if (mode === "walk") await page.getByRole("button", { name: selected === "run" ? "Run" : "Sneak", exact: true }).click();
          else await page.getByRole("button", { name: mode === "run" ? "Run" : "Sneak", exact: true }).click();
          selected = mode;
        }
        const bounds = await page.getByRole("button", { name: `Move ${direction}` }).boundingBox();
        if (!bounds) throw new Error("Touch direction is unavailable");
        await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: bounds.x + 22, y: bounds.y + 22 }] });
      } else {
        if (mode === "run") await page.keyboard.down("Shift");
        if (mode === "sneak") await page.keyboard.down("Control");
        await page.keyboard.down(up[direction]);
      }
      await page.clock.runFor(ticks * HUNT_TICK_MS);
      if (touch) await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      else {
        await page.keyboard.up(up[direction]);
        if (mode === "run") await page.keyboard.up("Shift");
        if (mode === "sneak") await page.keyboard.up("Control");
      }
    }
  };
}

function chasePath(maze: HuntMaze, initial: HuntState) {
  const commands: HuntRun[] = [];
  let state = initial;
  for (let i = 0; i < 350 && !state.captureAt; i++) {
    const next = huntPath(maze, state.phase, state.player, state.monster)[1];
    const direction = directions.find(dir => huntNeighbor(state.player, dir) === next);
    const action = direction && state.tick + 1 >= state.moveAt ? `run-${direction}` as const : "idle";
    const code = huntCommands.indexOf(action);
    const previous = commands.at(-1);
    if (previous?.[1] === code) previous[0]++;
    else commands.push([1, code]);
    state = stepHunt(maze, state, action);
  }
  return { commands, state };
}

function findSafeLocker(maze: HuntMaze, initial: HuntState) {
  for (const locker of maze.lockers) {
    let state = initial;
    let runs: HuntRun[] = [];
    for (let index = 0; index < 65 && !state.captureAt; index++) {
      if (state.player === locker) {
        const hidden = stepHunt(maze, state, "interact");
        if (hidden.hidden && !hidden.witnessed) return appendHuntRun(runs, "interact");
        break;
      }
      const next = huntPath(maze, state.phase, state.player, locker)[1];
      const direction = directions.find(dir => huntNeighbor(state.player, dir) === next);
      const command = direction && state.tick + 1 >= state.moveAt ? `run-${direction}` as const : "idle";
      state = stepHunt(maze, state, command);
      runs = appendHuntRun(runs, command);
    }
  }
  throw new Error("No safe locker reached from the opening checkpoint");
}

for (const mobile of [false, true]) {
  test(`plays through the Corridor on ${mobile ? "mobile" : "desktop"}`, async ({ browser }, testInfo) => {
    test.setTimeout(280_000);
    const context = await browser.newContext({
      baseURL: process.env.CORRIDOR_E2E_WEB ?? "http://localhost:3015",
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: mobile, isMobile: mobile,
    });
    const page = await context.newPage();
    const { url, headers, maze } = await eligibleSession(page, mobile);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.addInitScript(() => {
      const count = { oscillators: 0, sounds: 0 };
      const oscillator = AudioContext.prototype.createOscillator;
      const sample = AudioContext.prototype.createBufferSource;
      AudioContext.prototype.createOscillator = function () { count.oscillators++; return oscillator.call(this); };
      AudioContext.prototype.createBufferSource = function () { count.sounds++; return sample.call(this); };
      Object.assign(window, { corridorAudio: count });
    });
    if (mobile) {
      await page.goto("/game/library");
      await page.getByRole("button", { name: "Continue Adventure" }).press("Enter");
    } else {
      await page.goto("/map");
      await page.getByRole("button", { name: /Corridor \(Active\)/ }).press("Enter");
      await page.getByRole("button", { name: "Enter Room", exact: true }).press("Enter");
    }
    await expect(page).toHaveURL(/\/game\/corridor$/);
    await expect(page.getByText(/It cannot see everything/)).toBeVisible();
    await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("entrance.png"), animations: "disabled" });
    const now = new Date();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(new Date(now.getTime() + 5000));
    await page.getByRole("button", { name: "Enter the hunt" }).click();
    const board = page.getByTestId("hunt-board");
    await expect(board).toBeVisible();
    await expect(board).toHaveAccessibleDescription(/^Row \d+, column \d+\. Open passages/);
    expect(await board.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() });
    await expect(page.getByRole("img", { name: mobile ? /Imani/ : /Leo/ }).first()).toBeVisible();
    const map = page.getByRole("figure", { name: "Discovered passages" });
    const startingPassages = await map.locator("rect").count();
    expect(startingPassages).toBeGreaterThan(0);
    expect(startingPassages).toBeLessThan(maze.floor.length);
    await expect(map.locator("[data-player-marker]")).toBeVisible();
    await expect(board).toHaveAttribute("data-flashlight", "false");
    const checkLayout = async () => {
      const { width, height } = page.viewportSize()!;
      const world = (await page.getByTestId("hunt-world").boundingBox())!;
      for (const element of [page.getByTestId("hunt-world"), map,
        page.getByRole("button", { name: "Move down" }), page.getByRole("button", { name: "Interact" })]) {
        const bounds = (await element.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.y).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(height + 1);
        if (element !== map) continue;
        expect(bounds.x >= world.x + world.width || bounds.y + bounds.height <= world.y).toBe(true);
      }
    };
    await checkLayout();
    if (mobile) {
      for (const viewport of [{ width: 360, height: 640 }, { width: 667, height: 375 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await checkLayout();
      }
    }
    await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("ambient-light.png"), animations: "disabled" });

    const touch = mobile ? await context.newCDPSession(page) : undefined;
    let apply = controller(page, touch);
    await apply([1, huntCommands.indexOf("light")]);
    await expect(board).toHaveAttribute("data-flashlight", "true");
    await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("flashlight.png"), animations: "disabled" });
    await apply([1, huntCommands.indexOf("hint")]);
    const hinted = await savedHunt(page);
    expect(hinted.hintedBefore).toBe(true);
    const next = huntPath(maze, hinted.phase, hinted.player, maze.key)[1];
    const direction = directions.find(dir => huntNeighbor(hinted.player, dir) === next);
    await expect(page.getByTestId("hunt-hint")).toContainText(`Go ${direction}`);
    const tick = (await savedHunt(page)).tick;
    await page.getByRole("button", { name: "Pause game" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await page.clock.runFor(1000);
    expect((await savedHunt(page)).tick).toBe(tick);
    await page.getByRole("button", { name: "Resume Game", exact: true }).last().press("Enter");
    await page.clock.runFor(220);
    await page.reload();
    await expect(board).toBeVisible();
    expect((await savedHunt(page)).hintedBefore).toBe(true);
    expect(huntScore(await savedHunt(page))).toBe(95);
    apply = controller(page, touch);

    if (mobile) {
      for (const run of findSafeLocker(maze, await savedHunt(page))) await apply(run);
      await expect(board).toHaveAttribute("data-hidden", "true");
      await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("locker.png"), animations: "allow" });
      await apply([1, huntCommands.indexOf("interact")]);
      await expect(board).toHaveAttribute("data-hidden", "false");
    } else {
      const pursuit = chasePath(maze, await savedHunt(page));
      expect(pursuit.state.captures).toBeGreaterThan(0);
      for (const run of pursuit.commands) await apply(run);
      await expect(page.getByText("The hunter caught you", { exact: true })).toBeVisible();
      await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("capture.png"), animations: "disabled" });
      await apply([7, 0]);
      const checkpoint = await savedHunt(page);
      expect(checkpoint.player).toBe(maze.start);
      expect(checkpoint.guardUntil).toBeGreaterThan(checkpoint.tick);
    }

    if ((await savedHunt(page)).flashlight) await apply([1, huntCommands.indexOf("light")]);
    const start = await savedHunt(page);
    const plan = planHunt(maze, start);
    for (const run of plan.runs) {
      if (huntCommands[run[1]] === "interact") {
        const before = await savedHunt(page);
        if (!before.key && before.player === maze.key) {
          await expect(board).toHaveAttribute("data-flashlight", "false");
          await expect(board.locator('[data-prop="key"]')).toBeVisible();
          await expect(board).toHaveAccessibleDescription(/Security Key visible/);
          expect(await map.locator("rect").count()).toBeGreaterThan(startingPassages);
          await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("security-key.png"), animations: "disabled" });
        }
      }
      await apply(run);
    }
    const final = await savedHunt(page);
    expect(final.escaped).toBe(true);
    expect(final.key).toBe(true);
    expect(huntScore(final)).toBe(huntScore(plan.state));

    const escape = page.getByTestId("hunt-escape");
    await expect(escape).toBeVisible();
    expect(await escape.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() });
    await expect(page).toHaveURL(/\/game\/corridor$/);
    const waiting = page.waitForResponse(res => res.request().method() === "POST" && res.url().endsWith("/levels/3/complete"), { timeout: 20_000 });
    await page.clock.resume();
    await page.waitForTimeout(1640);
    await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("laboratory-escape.png"), animations: "allow" });
    const response = await waiting;
    expect(response.status(), await response.text()).toBe(200);
    const { data: recorded } = await response.json();
    expect(recorded.levelResult.score).toBe(huntScore(plan.state));
    expect(recorded.inventory).toContain("security_key");
    expect(recorded.unlockedLevels).toEqual([1, 2, 3, 4]);
    await expect(page.getByRole("heading", { name: "Corridor Escaped!" })).toBeVisible();
    await expect(page.getByTestId("completion-points-earned")).toHaveText(String(huntScore(plan.state)));
    await expect(page.getByRole("button", { name: "Continue Adventure" })).toBeEnabled();
    await page.screenshot({ timeout: 30_000, path: testInfo.outputPath("corridor-results.png"), animations: "allow" });
    await page.getByRole("button", { name: "Continue Adventure" }).click();
    await expect(page).toHaveURL(/\/game\/laboratory$/);
    const replay = await page.request.post(`${url}/levels/3/complete`, { headers, data: {
      payload: response.request().postDataJSON().payload,
    } });
    const { data: duplicate } = await replay.json();
    expect(duplicate.levelResult).toEqual(recorded.levelResult);
    const stored = await page.request.get(url, { headers });
    const { data: { session } } = await stored.json();
    expect(Object.keys(session.levelResults)).toEqual(["1", "2", "3"]);
    const audio = await page.evaluate(() => (window as unknown as { corridorAudio: { oscillators: number; sounds: number } }).corridorAudio);
    expect(audio.oscillators).toBeGreaterThan(3);
    expect(audio.sounds).toBeGreaterThan(0);
    expect(errors).toEqual([]);
    expect(huntDistance(final.player, maze.exit)).toBe(0);
    await context.close();
  });
}
