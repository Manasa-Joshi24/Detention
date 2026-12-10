import { expect, test, type Page } from "@playwright/test";
import { generateClassroomPuzzles } from "../../backend/src/engine/classroomPuzzles";
import { createLibraryTrials, usesLibraryTrials } from "../src/engine/libraryTrials";

const storageKey = "detention_midnight_escape_session_v1";
const cap = (value: string) => value[0].toUpperCase() + value.slice(1);

async function unlockLibrary(page: Page, label: string) {
  const isolatedApi = process.env.LIBRARY_E2E_API ?? "http://localhost:5014";
  const identity = "1b57a3a1-8266-4516-a420-a8c5d038b3c2";
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const browserToken = [Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"),
    Buffer.from(JSON.stringify({ sub: identity, exp: expires })).toString("base64url"), "test-signature"].join(".");
  const registered = await page.request.post(isolatedApi + "/api/players", {
    data: { playerName: `Trial ${label} ${Date.now().toString().slice(-5)}`, avatarId: "maya" },
  });
  expect(registered.status()).toBe(201);
  const { data: { player } } = await registered.json();
  const created = await page.request.post(isolatedApi + "/api/sessions", { data: { playerId: player.id } });
  expect(created.status()).toBe(201);
  const { data: { session, sessionToken } } = await created.json();
  expect(usesLibraryTrials(session.gameVersion)).toBe(true);
  await page.route("**/auth/v1/signup*", route => route.fulfill({ json: {
    access_token: browserToken, token_type: "bearer", refresh_token: "library-browser-fixture",
    expires_in: 3600, expires_at: expires,
    user: { id: identity, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} },
  } }));
  await page.route("**/api/sessions/**", async (route) => {
    const request = route.request();
    const { pathname, search } = new URL(request.url());
    const response = await route.fetch({
      url: isolatedApi + pathname + search,
      headers: { ...request.headers(), ...(sessionToken ? { authorization: `Bearer ${sessionToken}` } : {}) },
    });
    await route.fulfill({ response });
  });
  const headers = { Authorization: `Bearer ${sessionToken}` };
  const url = `${isolatedApi}/api/sessions/${session.sessionId}`;
  const puzzle = generateClassroomPuzzles(session.challengeSeeds.sessionSeed);
  const classroom = await page.request.post(`${url}/levels/1/complete`, { headers, data: { payload: {
    puzzleVersion: "dynamic", puzzleSeed: session.challengeSeeds.sessionSeed,
    roots: { smaller: puzzle.quadratic.smallerRoot, greater: puzzle.quadratic.greaterRoot },
    decodedMessage: puzzle.cipher.plaintext, bookValue: puzzle.cipher.numberWord, clockDigit: puzzle.clock.digit,
    registerMissingNumber: puzzle.sequence.missing, registerDigit: puzzle.sequence.digit, combination: puzzle.combination,
    wrongAnswers: 0, hintedIds: [], solvedIds: ["blackboard", "bookshelf", "clock", "register", "fragments", "lock"], fragmentsAssembled: true, drawerOpened: true, keyCollected: true, doorUnlocked: true,
  } } });
  expect(classroom.status(), await classroom.text()).toBe(200);
  const { data: result } = await classroom.json();
  const premature = await page.request.post(`${url}/levels/2/complete`, {
    headers, data: { payload: { events: [{ type: "collect" }, { type: "exit" }] } },
  });
  expect(premature.status()).toBe(400);
  await page.route("**/__library-test-fixture", route => route.fulfill({
    contentType: "text/html", body: "<!doctype html><title>Library browser fixture</title>",
  }));
  await page.goto("/__library-test-fixture");
  await page.evaluate(({ key, result, session }) => {
    const { levelScores, totalScore, unlockedLevels, completedLevels, inventory, currentLevel } = result;
    const state = {
      ...session, gameStatus: session.status, sessionSource: "server", introCompleted: true,
      levelScores, totalScore, unlockedLevels, completedLevels, inventory, currentLevel,
      classroom: {
        puzzleSeed: session.challengeSeeds.sessionSeed, completed: true, introComplete: true,
        drawerOpened: true, keyCollected: true, doorUnlocked: true,
        solvedIds: ["blackboard", "bookshelf", "clock", "register", "fragments", "lock"],
      },
    };
    localStorage.setItem(key, JSON.stringify({ state, version: 1 }));
  }, { key: storageKey, result, session });
  return { trials: createLibraryTrials(session.challengeSeeds.library), url, headers };
}

for (const mobile of [false, true]) {
  test(`plays all three Library trials on ${mobile ? "mobile" : "desktop"} against Express`, async ({ browser }, testInfo) => {
    const reduced = mobile && process.env.LIBRARY_E2E_MOBILE_MOTION !== "enabled";
    const context = await browser.newContext({
      baseURL: process.env.LIBRARY_E2E_WEB ?? "http://localhost:3000",
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? "reduce" : "no-preference",
    });
    const page = await context.newPage();
    const { trials, url, headers } = await unlockLibrary(page, mobile ? "Mobile" : "Desktop");
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.addInitScript(() => {
      const seen = { tones: 0, rustles: 0, running: false };
      const oscillators = AudioContext.prototype.createOscillator;
      const buffers = AudioContext.prototype.createBufferSource;
      const resume = AudioContext.prototype.resume;
      AudioContext.prototype.createOscillator = function () {
        seen.running ||= this.state === "running";
        seen.tones += 1;
        return oscillators.call(this);
      };
      AudioContext.prototype.createBufferSource = function () {
        seen.rustles += 1;
        return buffers.call(this);
      };
      AudioContext.prototype.resume = async function () {
        await resume.call(this);
        seen.running ||= this.state === "running";
      };
      Object.assign(window, { libraryAudio: seen });
    });

    const screenshot = async (name: string) => {
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.locator("main img:visible").evaluateAll(async (images) => {
        await Promise.all(images.map((image) => (image as HTMLImageElement).decode()));
      });
      await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true, animations: "disabled" });
    };
    const books = () => page.getByRole("button", { name: "The Whispering Books", exact: true });
    const ghost = () => page.getByRole("button", { name: "The Ghost’s Riddles", exact: true });
    const altar = () => page.getByRole("button", { name: "The Forbidden Manuscript", exact: true });
    const exit = () => page.getByRole("button", { name: "Library Exit", exact: true });

    if (mobile) {
      await page.goto("/game/classroom");
      await page.getByRole("button", { name: "Continue Adventure" }).click();
    } else {
      await page.goto("/map");
      await page.getByRole("button", { name: /^Library \(/ }).press("Enter");
      await page.getByRole("button", { name: "Enter Room", exact: true }).press("Enter");
    }
    await expect(page).toHaveURL(/\/game\/library$/);
    await expect(page.getByRole("heading", { name: "Library of Forgotten Souls" })).toBeVisible();
    await expect(page.getByTestId("library-door-scene")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Library controls" })).toBeVisible();
    await page.getByRole("button", { name: "Pause game" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await page.getByRole("button", { name: "Resume Game", exact: true }).last().click();
    await page.getByRole("button", { name: "Accept the three trials" }).click();
    await expect(ghost()).toBeDisabled();
    await expect(altar()).toBeDisabled();
    await expect(exit()).toBeDisabled();
    await screenshot("library-room");
    await books().click();

    const labels = () => page.locator("[data-library-book]").evaluateAll(nodes =>
      nodes.map(node => (node as HTMLElement).dataset.libraryBook));
    await expect.poll(labels).toEqual(trials.bookOrder);
    await page.evaluate(() => {
      const revealed: string[] = [];
      const observer = new MutationObserver(() => {
        const book = document.querySelector<HTMLElement>('[data-library-book][data-lit="true"]')?.dataset.libraryBook;
        if (book && revealed.at(-1) !== book) revealed.push(book);
        if (revealed.length === 6) observer.disconnect();
      });
      observer.observe(document.querySelector("main")!, { subtree: true, attributes: true, attributeFilter: ["data-lit"] });
      Object.assign(window, { libraryRevealed: revealed });
    });
    await page.getByRole("button", { name: "Watch the books" }).click();
    await expect(page.getByRole("button", { name: "Submit sequence" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { libraryRevealed: string[] }).libraryRevealed)).toEqual(trials.memory);
    await expect.poll(labels).toEqual(trials.shuffledBooks);
    await screenshot("whispering-books");

    for (const book of [...trials.memory].reverse()) await page.getByRole("button", { name: cap(book), exact: true }).click();
    await page.getByRole("button", { name: "Submit sequence" }).click();
    await expect(page.getByText("The seal holds. Incorrect submission (−5 points).")).toBeVisible();
    const first = trials.memory[0];
    await page.getByRole("button", { name: cap(first), exact: true }).click();
    await page.reload();
    await books().click();
    await expect(page.getByRole("list", { name: "Selected memory sequence" }).locator("li").first()).toHaveText(cap(first));
    for (const book of trials.memory.slice(1)) await page.getByRole("button", { name: cap(book), exact: true }).click();
    await page.getByRole("button", { name: "Submit sequence" }).click();
    await page.getByRole("button", { name: "Return to the librarian" }).click();
    await ghost().click();
    await expect(page.locator('[data-shot="riddles"]')).toHaveCSS("opacity", "1");
    await screenshot("riddle-manuscript");

    for (const [index, riddle] of trials.riddles.entries()) {
      await expect(page.getByRole("heading", { name: riddle.question, exact: true })).toBeVisible();
      if (index === 0) {
        await page.getByRole("button", { name: "Reveal hint (−5)", exact: true }).click();
        await expect(page.getByText(riddle.hint, { exact: true })).toBeVisible();
      }
      if (riddle.choices) await page.getByRole("radio", { name: riddle.answer, exact: true }).check();
      else {
        const input = page.getByLabel("Your answer");
        await expect(input).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
        await expect(input).toHaveCSS("border-bottom-width", "1px");
        await input.fill(riddle.answer.toUpperCase());
      }
      await page.getByRole("button", { name: "Submit answer" }).click();
      await expect(page.getByText(riddle.explanation, { exact: true })).toBeVisible();
      await page.getByRole("button", { name: index === 2 ? "Seal the manuscript" : "Turn the page" }).click();
      if (!reduced) await expect(page.getByTestId("library-turning-page")).toBeAttached();
    }

    await altar().click();
    await expect(page.locator('[data-shot="altar"]')).toHaveCSS("opacity", "1");
    await screenshot("forbidden-manuscript");
    for (const [index, item] of trials.arrangement.solutions[0].entries()) {
      const artefact = page.getByRole("button", { name: cap(item), exact: true });
      const slot = page.getByRole("button", { name: `Slot ${index + 1}, empty` });
      if (mobile) {
        await artefact.tap();
        await slot.tap();
      } else if (index === 1) {
        await artefact.focus();
        await page.keyboard.press("Space");
        await slot.focus();
        await page.keyboard.press("Enter");
      } else {
        await artefact.dragTo(slot);
      }
      await expect(page.getByRole("button", { name: `Slot ${index + 1}, ${cap(item)}` })).toBeVisible();
    }
    await page.getByRole("button", { name: "Submit arrangement" }).click();
    await page.getByRole("button", { name: "Collect enchanted Library key" }).click();
    await exit().click();
    const door = page.getByTestId("library-door-scene");
    await expect(door).toBeVisible();
    expect(await door.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() });
    await expect(door.locator("img")).toHaveCount(6);
    await screenshot("sealed-door");
    const confirmation = page.waitForResponse(response =>
      response.request().method() === "POST" && response.url().endsWith("/levels/2/complete"));
    await page.getByRole("button", { name: "Unlock the Library exit" }).click();
    if (!reduced) {
      await expect(page.getByTestId("library-hud")).toHaveAttribute("inert", "");
      await expect(page.locator('[data-through="true"]')).toBeVisible();
      await expect(page).toHaveURL(/\/game\/library$/);
      await screenshot("door-transition");
    }
    const response = await confirmation;
    expect(response.status(), await response.text()).toBe(200);
    const { data: recorded } = await response.json();
    expect(recorded.levelResult.score).toBe(90);
    expect(recorded.unlockedLevels).toEqual([1, 2, 3]);
    expect(recorded.inventory).toContain("library_pass");
    await expect(page.getByRole("heading", { name: "Library Escaped!" })).toBeVisible();
    await expect(page.getByTestId("completion-points-earned")).toHaveText("90");
    await expect(page.getByRole("button", { name: "Continue Adventure" })).toBeEnabled();
    await screenshot("escape-results");
    await page.getByRole("button", { name: "Continue Adventure" }).click();
    await expect(page).toHaveURL(/\/game\/corridor$/);
    const audio = await page.evaluate(() => (window as unknown as {
      libraryAudio: { tones: number; rustles: number; running: boolean };
    }).libraryAudio);
    expect(audio.running).toBe(true);
    expect(audio.tones).toBeGreaterThan(10);
    expect(audio.rustles).toBeGreaterThan(0);
    const duplicate = await page.request.post(`${url}/levels/2/complete`, {
      headers, data: { payload: response.request().postDataJSON().payload },
    });
    expect(duplicate.status()).toBe(200);
    const { data: repeated } = await duplicate.json();
    expect(repeated.levelResult).toEqual(recorded.levelResult);
    expect(repeated.completedLevels).toEqual([1, 2]);
    const saved = await page.request.get(url, { headers });
    expect(saved.status()).toBe(200);
    const { data: { session } } = await saved.json();
    expect(Object.keys(session.levelResults).sort()).toEqual(["1", "2"]);
    expect(errors).toEqual([]);
    await context.close();
  });
}

