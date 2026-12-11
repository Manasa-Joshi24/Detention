"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, BookOpen, CheckCircle2, DoorClosed, KeyRound, Lock, ScrollText } from "lucide-react";
import { LevelCompletion } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { formatElapsedTime } from "@/engine";
import { createLibraryTrials, initialTrialProgress, libraryTrialScore, replayLibraryTrials, type TrialEvent } from "@/engine/libraryTrials";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import { getCompletionPercentage } from "@/utils";
import { forbiddenFolio, Librarian, LibraryAtmosphere, LibraryDoor, riddleFolio, TrialSprite } from "./LibraryTrialArtwork";
import { ForbiddenManuscript, GhostRiddles, WhisperingBooks } from "./LibraryTrialPanels";
import { LibraryHud } from "./LibraryHud";
import styles from "./LibraryTrials.module.css";

const INTRO = "Many have entered seeking knowledge. Few have possessed the wisdom to leave. Prove yourself worthy, and I shall reveal the way.";
const narrative = {
  memory: "Six books remember what their readers forgot. Begin with the Whispering Books, and watch the order in which they awaken.",
  riddles: "Memory has opened the first seal. Now face the Ghost’s Riddles, and show me what you can reason out.",
  arrangement: "Two seals are broken. The last lies in the Forbidden Manuscript, beneath the chains. Read it before you touch the relics.",
  key: "The chains are broken. Take the enchanted key from the Forbidden Manuscript, and let this place rest.",
  exit: "The key is yours. Bring it to the Library Exit.",
  escaped: "The passage is open.",
};

/** Progression order of the authoritative trial stages. */
const STAGE_ORDER = ["memory", "riddles", "arrangement", "key", "exit", "escaped"] as const;
type HotspotState = "completed" | "active" | "locked";
/** Visual state of a lobby hotspot, derived only from the replayed trial stage. */
function hotspotState(id: typeof hotspots[number]["id"], stage: typeof STAGE_ORDER[number]): HotspotState {
  const at = STAGE_ORDER.indexOf(stage);
  // [first stage where the hotspot is actionable, last such stage]
  const span = { books: [0, 0], riddles: [1, 1], altar: [2, 3], door: [4, 4] }[id];
  if (at > span[1]) return "completed";
  if (at >= span[0]) return "active";
  return "locked";
}

const hotspots = [
  { id: "books", stage: "memory", name: "The Whispering Books", icon: BookOpen },
  { id: "riddles", stage: "riddles", name: "The Ghost’s Riddles", icon: ScrollText },
  { id: "altar", stage: "arrangement", name: "The Forbidden Manuscript", icon: Lock },
  { id: "door", stage: "exit", name: "Library Exit", icon: DoorClosed },
] as const;
type Inspection = "room" | typeof hotspots[number]["id"];
type Feedback = { text: string; tone: "gold" | "violet" | "red" };

export function LibraryTrialsScene() {
  const router = useRouter();
  const state = useGameStore((game) => game.libraryTrials);
  const seed = useGameStore((game) => game.challengeSeeds?.library);
  const completedLevels = useGameStore((game) => game.completedLevels);
  const unlockedLevels = useGameStore((game) => game.unlockedLevels);
  const score = useGameStore((game) => game.levelScores[2]);
  const totalScore = useGameStore((game) => game.totalScore);
  const sync = useGameStore((game) => game.levelSyncStatus[2]);
  const syncError = useGameStore((game) => game.levelSyncErrors[2]);
  const reduceSetting = useGameStore((game) => game.soundPreferences.reducedMotion);
  const update = useGameStore((game) => game.updateLibraryTrialDraft);
  const record = useGameStore((game) => game.recordLibraryTrial);
  const syncLevel = useGameStore((game) => game.syncLevelCompletionAction);
  const reduced = Boolean(useReducedMotion() || reduceSetting);

  const trials = useMemo(() => seed ? createLibraryTrials(seed) : null, [seed]);
  const events = state.events;
  const progress = useMemo(() => (trials && replayLibraryTrials(trials, events)) ?? initialTrialProgress, [trials, events]);
  const completed = completedLevels.includes(2);
  const escaped = state.escapedAt !== null;
  const partial = libraryTrialScore(progress);
  const [inspection, setInspection] = useState<Inspection>("room");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [introAt] = useState(() => Date.now());
  const submitted = useRef(false);
  const [handoff, setHandoff] = useState(() => state.escapedAt !== null && !completed);
  const [journal, setJournal] = useState(false);
  const [illumination, setIllumination] = useState<{ at: number; step: number } | null>(null);
  const foyer = state.startedAt === null && !completed;
  const exiting = handoff;
  const inDoor = inspection === "door" || (handoff && sync === "error");
  const hideHud = exiting || (state.escapedAt !== null && inDoor);
  const step = illumination && illumination.at === state.revealAt ? illumination.step : -1;
  // Last stage the lobby has displayed: lets the lobby play a one-off
  // completed → next-unlocked transition when the player returns.
  // Starts once the seeded trials exist, so a refresh never replays a transition.
  const [shownStage, setShownStage] = useState<typeof progress.stage | null>(trials ? progress.stage : null);
  if (trials && shownStage === null) setShownStage(progress.stage);
  // True once the lobby has finished appearing, so the transition plays on screen.
  const [roomSettled, setRoomSettled] = useState(true);

  useEffect(() => {
    if (completed || state.escapedAt !== null) return;
    const timer = window.setInterval(() => setNow(Date.now()), foyer ? 45 : 1000);
    return () => window.clearInterval(timer);
  }, [completed, foyer, state.escapedAt]);

  useEffect(() => {
    const at = state.revealAt;
    if (at === null) return;
    const timer = window.setTimeout(() => {
      if (step < 5) {
        setIllumination({ at, step: step + 1 });
        audioService.playSfx("illuminate");
        return;
      }
      if (!progress.observed) record({ type: "observe" });
      else update({ revealAt: null });
      audioService.playSfx("libraryBook");
    }, step < 0 ? Math.max(0, at - Date.now()) : 1000);
    return () => window.clearTimeout(timer);
  }, [progress.observed, record, state.revealAt, step, update]);

  useEffect(() => {
    if (completed || exiting || state.escapedAt !== null) return;
    audioService.startLibraryAmbience();
    return () => audioService.stopLibraryAmbience();
  }, [completed, exiting, state.escapedAt]);

  useEffect(() => {
    if (!foyer) {
      // Warm the cache without <link rel=preload>: these folios appear only in later
      // trials, so a preload link would trigger Chrome's "preloaded but not used" warning.
      for (const src of [riddleFolio, forbiddenFolio]) {
        const image = new window.Image();
        image.src = src;
        void image.decode().catch(() => undefined);
      }
    }
  }, [foyer]);

  useEffect(() => {
    if (!foyer) return;
    const whisper = window.setTimeout(() => audioService.playLibraryRustle("whisper"), 780);
    return () => window.clearTimeout(whisper);
  }, [foyer]);

  useEffect(() => {
    if (state.escapedAt !== null && !completed && sync === "idle") void syncLevel(2);
  }, [completed, state.escapedAt, sync, syncLevel]);

  // Let the existing key-turn and doorway shot finish before revealing the score card.
  useEffect(() => {
    if (!handoff || !escaped) return;
    const elapsed = state.escapedAt === null ? 0 : Date.now() - state.escapedAt;
    const remaining = reduced ? 0 : Math.max(0, 1400 - elapsed);
    const timer = window.setTimeout(() => setHandoff(false), remaining);
    return () => window.clearTimeout(timer);
  }, [escaped, handoff, reduced, state.escapedAt]);

  useEffect(() => {
    if (inspection !== "room" || !roomSettled || shownStage === null || shownStage === progress.stage) return;
    const timer = window.setTimeout(() => setShownStage(progress.stage), reduced ? 0 : 1600);
    return () => window.clearTimeout(timer);
  }, [inspection, progress.stage, reduced, roomSettled, shownStage]);

  const focusHeading = useCallback((node: HTMLHeadingElement | null) => {
    node?.focus({ preventScroll: true });
  }, []);

  const open = useCallback((target: Inspection) => {
    setFeedback(null);
    setRoomSettled(false);
    setInspection(target);
    audioService.playSfx(target === "door" ? "libraryDoor" : "libraryBook");
    if (target === "riddles" || target === "altar") audioService.playLibraryRustle("page");
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    function onEscape(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== "Escape" || hideHud || state.revealAt !== null || inspection === "room") return;
      if (!(event.target as HTMLElement | null)?.closest("[role=dialog]")) open("room");
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [hideHud, inspection, open, state.revealAt]);

  function turnKey() {
    if (submitted.current || progress.stage !== "exit") return;
    submitted.current = true;
    if (record({ type: "exit" })) setHandoff(true);
    else submitted.current = false;
  }

  function submit(event: TrialEvent) {
    const next = record(event);
    if (!next) return null;
    if (next.wrong > progress.wrong) {
      setFeedback({ text: "The seal holds. Incorrect submission (−5 points).", tone: "red" });
      audioService.playSfx("error");
    } else if (event.type === "hint") {
      setFeedback({ text: "The manuscript reveals a hint (−5 points).", tone: "violet" });
      audioService.playSfx("hint");
    } else if (event.type === "memory" || event.type === "answer" || event.type === "arrange") {
      setFeedback({ text: event.type === "memory" ? "The books answer as one. The first seal is broken."
        : event.type === "arrange" ? "The chains have broken. Take your key." : "The ghost accepts your answer.", tone: "gold" });
      audioService.playSfx(event.type === "arrange" ? "libraryChains" : "correct");
    } else if (event.type === "next-riddle") {
      setFeedback(null);
      if (next.stage === "arrangement") open("room");
    } else if (event.type === "collect") {
      open("room");
      audioService.playSfx("key");
    }
    return next;
  }

  const cleared = progress.stage === "memory" ? 0 : progress.stage === "riddles" ? 1 : progress.stage === "arrangement" ? 2 : 3;
  const elapsed = formatElapsedTime(state.startedAt, state.escapedAt ?? now);
  const hud = <LibraryHud score={completed ? score : partial} elapsed={elapsed} cleared={completed ? 3 : cleared}
    hasKey={!completed && (progress.stage === "exit" || progress.stage === "escaped")} hidden={hideHud} />;

  if ((completed || escaped) && !handoff) return (
    <LevelCompletion completedLevel={2} roomTitle="Library Escaped!" roomBadge="Room 2 of 4 Cleared"
      subtitle="You broke the three seals, claimed the enchanted Library key, and opened the passage."
      pointsEarned={completed ? score : partial} wrongAnswersCount={progress.wrong} wrongAnswerDeduction={progress.wrong * 5}
      hintsUsedCount={progress.hints.length} hintDeduction={progress.hints.length * 5}
      primaryPenaltyLabel="Incorrect Submissions" summaryStatLabel="Trials Cleared" summaryStatValue="3 / 3"
      completionTimeFormatted={elapsed} totalScore={completed ? totalScore : totalScore + partial}
      progressPercent={getCompletionPercentage(completed ? completedLevels : [...completedLevels, 2])}
      nextRoomUnlockedLabel="The Forbidden Corridor is unlocked."
      rewardBadgeText="Library Pass added to your inventory." isReviewMode={completed} syncStatus={sync}
      syncError={syncError} onRetrySync={() => void syncLevel(2)}
      onContinueAdventure={() => { if (unlockedLevels.includes(3)) router.push("/game/corridor"); }}
      onReturnToMap={() => router.push("/map")} />
  );

  return (
    <StageContainer hideScrim showFog={false} className={styles.stage} mainClassName={styles.main}>
      <div className={styles.library} data-reduced={reduced} data-foyer={foyer} data-inspection={inspection}>
        <LibraryAtmosphere point={inspection} reduced={reduced} />
        {hud}
        {inDoor ? (
          <LibraryDoor activeFrame={0}
            opening={hideHud} reduced={reduced}
            status={hideHud ? (
              <div className={styles.doorCaption} aria-live="polite">
                {completed ? <p>Library escaped · {score} / 100</p> : state.escapedAt !== null ? (
                  <>
                    <p>{sync === "error" ? syncError : "Confirming your escape…"}</p>
                    {sync === "error" && <button type="button" onClick={() => void syncLevel(2)}>Retry confirmation</button>}
                  </>
                ) : <span className="sr-only">The enchanted key is breaking the seals.</span>}
              </div>
            ) : (
              <div className={styles.doorHeading}>
                <button type="button" onClick={() => open("room")}><ArrowLeft size={17} /> Library</button>
                <h1 ref={focusHeading} tabIndex={-1}>Library Exit</h1>
              </div>
            )}>
            {!hideHud && (
              <button type="button" className={styles.keyhole} onClick={turnKey} aria-label="Unlock the Library exit">
                <KeyRound aria-hidden="true" />
                <span>Turn the key</span>
              </button>
            )}
          </LibraryDoor>
        ) : (
          <div className={styles.content}>
            {!trials ? (
              <section className={styles.sync}><h1>Library of Forgotten Souls</h1><p>Your session’s Library seed is unavailable.</p></section>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                {inspection === "room" ? (
                  <motion.section key="room" className={styles.room}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: reduced ? 1 : 0 }}
                    transition={{ duration: reduced ? 0 : 0.25 }}
                    onAnimationComplete={() => setRoomSettled(true)}>
                    <header className={styles.roomHeading}>
                      <h1 ref={focusHeading} tabIndex={-1}>Library of Forgotten Souls</h1>
                      <button type="button" className={styles.journalButton} aria-expanded={journal} onClick={() => setJournal(!journal)}>
                        <BookOpen size={17} /> Journal
                      </button>
                    </header>
                    <div className={styles.roomBooks} aria-hidden="true">
                      {(["moon", "star", "diamond"] as const).map((id) => (
                        <TrialSprite key={id} kind="book" id={id} />
                      ))}
                    </div>
                    {progress.stage !== "exit" && <Librarian mood={progress.stage === "key" ? "gold" : "violet"} className={styles.roomGhost} />}
                    {journal && (
                      <aside className={styles.journal} aria-label="Library journal">
                        <h2>Library journal</h2>
                        <ol>
                          {hotspots.slice(0, 3).map((item, index) => (
                            <li key={item.id}>{item.name} · {cleared > index ? "Cleared" : cleared === index ? "Available" : "Sealed"}</li>
                          ))}
                        </ol>
                        <p>Incorrect submissions: {progress.wrong} · Hints: {progress.hints.length}</p>
                        <p>Enchanted Library key: {progress.stage === "exit" ? "Collected" : progress.stage === "key" ? "Revealed" : "Sealed"}</p>
                      </aside>
                    )}
                    {!foyer && hotspots.map(({ id, stage, name, icon: Icon }) => {
                      const available = progress.stage === stage || (progress.stage === "key" && id === "altar");
                      const visual = hotspotState(id, progress.stage);
                      const before = hotspotState(id, shownStage ?? progress.stage);
                      const transition = visual === before ? undefined
                        : visual === "completed" ? "completed" : visual === "active" ? "unlocked" : undefined;
                      return <button key={id} type="button" className={styles.hotspot} data-point={id}
                        data-available={available} data-state={visual} data-transition={transition}
                        disabled={!available} onClick={() => id === "door" ? turnKey() : open(id)}>
                        {visual === "completed" ? <CheckCircle2 size={18} className={styles.hotspotCheck} aria-hidden="true" />
                          : available ? <Icon size={18} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
                        <span>{name}</span>
                      </button>;
                    })}
                    <div className={styles.dialogue}>
                      <strong>The Librarian</strong>
                      {foyer ? (
                        <p><span className="sr-only">{INTRO}</span><span aria-hidden="true">
                          {reduced ? INTRO : INTRO.slice(0, Math.max(0, Math.floor((now - introAt - 260) / 25)))}
                        </span></p>
                      ) : <p>{narrative[progress.stage]}</p>}
                      {foyer && <div className={styles.controls}>
                        <button type="button" data-prominent="" onClick={() => {
                          update({ startedAt: Date.now() });
                          audioService.startLibraryAmbience();
                          audioService.playLibraryRustle("whisper");
                        }}>Accept the three trials</button>
                      </div>}
                    </div>
                  </motion.section>
                ) : (
                  <motion.section key={inspection} className={styles.inspection} data-shot={inspection}
                    initial={reduced ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.94 }}
                    transition={{ duration: reduced ? 0 : 0.35 }}>
                    <header className={styles.inspectionHeading}>
                      <button type="button" disabled={exiting || state.revealAt !== null} onClick={() => open("room")}>
                        <ArrowLeft size={17} /> Library
                      </button>
                      <h1 ref={focusHeading} tabIndex={-1}>{hotspots.find((item) => item.id === inspection)?.name}</h1>
                      <span className={styles.trialCount}>{`Trial ${inspection === "books" ? 1 : inspection === "riddles" ? 2 : 3} of 3`}</span>
                    </header>
                    {(inspection === "books" || progress.stage === "key") && <p aria-live="polite" className={styles.feedback} data-tone={feedback?.tone}>{feedback?.text}</p>}
                    {inspection === "books" && (progress.stage === "memory" ? <>
                      <WhisperingBooks trials={trials} state={state} step={step} observed={progress.observed}
                        reduced={reduced} update={update} submit={submit} />
                      {progress.observed && state.revealAt === null && state.memoryInput.length === 0 && (
                        <div className={styles.controls}><button type="button" onClick={() => {
                          setFeedback(null);
                          update({ revealAt: Date.now() + 450, memoryInput: [] });
                        }}>Watch again</button></div>
                      )}
                    </> : (
                      <div className={styles.bookSuccess}>
                        <svg viewBox="0 0 720 120" preserveAspectRatio="none" aria-hidden="true"><path d="M45 68 Q98 0 150 68 T255 68 T360 68 T465 68 T570 68 T675 68" /></svg>
                        {trials.memory.map((id) => <TrialSprite key={id} kind="book" id={id} />)}
                        <div className={styles.controls}><button type="button" data-prominent="" onClick={() => open("room")}>Return to the librarian</button></div>
                      </div>
                    ))}
                    {inspection === "riddles" && progress.stage === "riddles" && (
                      <>
                        <Librarian className={styles.riddleGhost} mood={feedback?.tone ?? "violet"} />
                        <GhostRiddles key={progress.riddle} trials={trials} progress={progress} value={state.riddleInput}
                          reduced={reduced} feedback={feedback?.text} update={update} submit={submit} />
                      </>
                    )}
                    {inspection === "altar" && (progress.stage === "arrangement" || progress.stage === "key") && (
                      <>
                        <Image src={forbiddenFolio} alt="" width={1068} height={388} unoptimized className={styles.folio} />
                        <ForbiddenManuscript trials={trials} slots={state.slots} progress={progress} feedback={feedback?.text} update={update} submit={submit} />
                        {progress.stage === "key" && <Librarian className={styles.farewell} mood="departed" />}
                      </>
                    )}
                  </motion.section>
                )}
              </AnimatePresence>
            )}
          </div>
        )}
      </div>
    </StageContainer>
  );
}
