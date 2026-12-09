"use client";

import Image from "next/image";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  DoorOpen,
  KeyRound,
  Map,
  Pause,
  Search,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
} from "react";
import {
  AvatarPortrait,
  GameHud,
  LevelCompletion,
  SettingsOverlay,
} from "@/components/game";
import { StageContainer } from "@/components/layout";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type {
  ClassroomFeedbackKind,
  ClassroomHotspotId,
  ClassroomPuzzleId,
} from "@/types";
import {
  calculateClassroomScore,
  formatElapsedTime,
  generateClassroomPuzzles,
} from "@/engine";
import { getCompletionPercentage } from "@/utils";
import styles from "./ClassroomAtmosphere.module.css";
import { ClassroomJournal } from "./ClassroomJournal";
import { ClassroomPuzzleOverlay } from "./ClassroomPuzzleOverlay";

const asset = (name: string) => `/images/classroom/assets/${name}`;
const classroomBackground = "/images/classroom-bg-v2.png";

interface HotspotConfig {
  id: ClassroomHotspotId;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  labelPosition: "above" | "below" | "left" | "right";
}

const OBJECTS: readonly HotspotConfig[] = [
  { id: "notebook", label: "Student Notebook", x: 6.2, y: 74.5, w: 18.8, h: 12.5, labelPosition: "above" },
  { id: "blackboard", label: "Blackboard", x: 36.8, y: 22.5, w: 33, h: 29, labelPosition: "above" },
  { id: "register", label: "Attendance Register", x: 49.5, y: 53.5, w: 9.3, h: 6, labelPosition: "below" },
  { id: "clock", label: "Frozen Clock", x: 68.5, y: 7, w: 9.2, h: 17, labelPosition: "below" },
  { id: "bookshelf", label: "Bookshelf", x: 69.8, y: 24.5, w: 16, h: 42, labelPosition: "below" },
  { id: "drawer", label: "Teacher’s Drawer", x: 59.5, y: 61, w: 16.5, h: 13, labelPosition: "below" },
  { id: "door", label: "Exit Door", x: 85.5, y: 19.8, w: 13.2, h: 57, labelPosition: "below" },
];

export function DynamicClassroomScene() {
  const router = useRouter();
  const osReducedMotion = useReducedMotion();

  const classroom = useGameStore((state) => state.classroom);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const syncStatus = useGameStore((state) => state.levelSyncStatus[1]);
  const syncError = useGameStore((state) => state.levelSyncErrors[1]);
  const retrySync = useGameStore((state) => state.syncLevelCompletionAction);
  const scores = useGameStore((state) => state.levelScores);
  const totalScore = useGameStore((state) => state.totalScore);
  const inventory = useGameStore((state) => state.inventory);
  const userReducedMotion = useGameStore((state) => state.soundPreferences.reducedMotion);

  const inspect = useGameStore((state) => state.inspectClassroomClueAction);
  const setHotspot = useGameStore((state) => state.setClassroomHotspot);
  const submitAnswer = useGameStore((state) => state.submitClassroomAnswerAction);
  const revealHint = useGameStore((state) => state.revealClassroomHintAction);
  const selectBook = useGameStore((state) => state.selectClassroomBookAction);
  const setDecoderShift = useGameStore((state) => state.setClassroomDecoderShiftAction);
  const assemble = useGameStore((state) => state.assembleClassroomFragmentsAction);
  const rotateLock = useGameStore((state) => state.rotateClassroomLockDigitAction);
  const submitLock = useGameStore((state) => state.submitClassroomLockAction);
  const openDrawer = useGameStore((state) => state.openTeacherDrawerAction);
  const collectKey = useGameStore((state) => state.collectClassroomKeyAction);
  const escape = useGameStore((state) => state.unlockClassroomDoorAction);

  const [nowMs, setNowMs] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ message: string; kind: ClassroomFeedbackKind } | null>(null);
  const [hover, setHover] = useState<ClassroomHotspotId | null>(null);
  const [escapedReview, setEscapedReview] = useState(false);
  const [notebookOpened, setNotebookOpened] = useState(false);
  const [bookPulling, setBookPulling] = useState<number | null>(null);
  const [bookOpening, setBookOpening] = useState(false);
  const [doorAnimating, setDoorAnimating] = useState(false);
  const [doorOpening, setDoorOpening] = useState(false);
  const [doorCameraThrough, setDoorCameraThrough] = useState(false);
  const [keyFlying, setKeyFlying] = useState(false);
  const [keyFlight, setKeyFlight] = useState({ x: 0, y: 0 });
  const [fragmentPromptDismissed, setFragmentPromptDismissed] = useState(false);

  const autoReturnTimerRef = useRef<number | null>(null);
  const bookPullTimerRef = useRef<number | null>(null);
  const keySpriteRef = useRef<HTMLDivElement | null>(null);
  const keyInventoryRef = useRef<HTMLDivElement | null>(null);
  const keyCollectionCompletedRef = useRef(false);
  const doorCompletionStartedRef = useRef(false);
  const disableMotion = Boolean(osReducedMotion || userReducedMotion);

  const rawParallaxX = useMotionValue(0);
  const rawParallaxY = useMotionValue(0);
  const parallaxX = useSpring(rawParallaxX, { stiffness: 55, damping: 20 });
  const parallaxY = useSpring(rawParallaxY, { stiffness: 55, damping: 20 });

  const clearAutoReturn = useCallback(() => {
    if (autoReturnTimerRef.current !== null) {
      window.clearTimeout(autoReturnTimerRef.current);
      autoReturnTimerRef.current = null;
    }
  }, []);

  const scheduleAutoReturn = useCallback(
    (delayMs = 900) => {
      clearAutoReturn();
      autoReturnTimerRef.current = window.setTimeout(() => {
        setHotspot(null);
        setFeedback(null);
        autoReturnTimerRef.current = null;
      }, delayMs);
    },
    [clearAutoReturn, setHotspot],
  );

  useEffect(() => {
    return () => clearAutoReturn();
  }, [clearAutoReturn]);

  useEffect(() => {
    return () => {
      if (bookPullTimerRef.current !== null) window.clearTimeout(bookPullTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (classroom.completed) {
      audioService.stopClassroomAmbience();
      return;
    }
    audioService.startClassroomAmbience();
    return () => audioService.stopClassroomAmbience();
  }, [classroom.completed]);

  useEffect(() => {
    if (!classroom.startedAt || classroom.completed) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [classroom.startedAt, classroom.completed]);

  useEffect(() => {
    if (classroom.activeHotspot !== "notebook") return;
    const openBook = window.setTimeout(() => setNotebookOpened(true), 220);
    return () => window.clearTimeout(openBook);
  }, [classroom.activeHotspot]);

  const puzzle = generateClassroomPuzzles(classroom.puzzleSeed);
  const decodedPreview = Array.from(puzzle.cipher.ciphertext)
    .map((letter) =>
      String.fromCharCode(
        ((letter.charCodeAt(0) - 65 - classroom.decoderShift + 52) % 26) + 65,
      ),
    )
    .join("");
  const roomScore = calculateClassroomScore(classroom.wrongAnswers, classroom.hintedIds.length);
  const elapsed = formatElapsedTime(classroom.startedAt, classroom.completedAt ?? nowMs);
  const solved = (id: ClassroomPuzzleId) => classroom.solvedIds.includes(id);

  const act = (result: { message: string; feedbackKind: ClassroomFeedbackKind; ok: boolean }) => {
    setFeedback({ message: result.message, kind: result.feedbackKind });
    audioService.playSfx(result.ok ? "correct" : "error");
  };

  const inspectObject = (id: ClassroomHotspotId) => {
    clearAutoReturn();
    const result = inspect(id);
    setFeedback({ message: result.message, kind: result.feedbackKind });
    audioService.playSfx("click");
  };

  const answer = (id: string) => answers[id] ?? "";

  const submit = (
    event: FormEvent,
    id: Extract<ClassroomPuzzleId, "blackboard" | "bookshelf" | "clock" | "register">,
    value = answer(id),
  ) => {
    event.preventDefault();
    const result = submitAnswer(id, value);
    setFeedback({ message: result.message, kind: result.feedbackKind });
    if (result.ok && !result.alreadySolved && result.feedbackKind === "success") {
      audioService.playSfx("correct");
      setAnswers((current) =>
        id === "blackboard"
          ? { ...current, "root-one": "", "root-two": "" }
          : { ...current, [id]: "" },
      );
      scheduleAutoReturn(900);
    } else if (result.ok) {
      setFeedback({ message: result.message, kind: "info" });
    } else {
      audioService.playSfx("error");
    }
  };

  const complete = () => {
    audioService.playSfx("victory");
    const result = escape();
    setFeedback({ message: result.message, kind: result.feedbackKind });
  };

  const collectKeyWithAnimation = () => {
    if (keyFlying) return;
    keyCollectionCompletedRef.current = false;
    const source = keySpriteRef.current?.getBoundingClientRect();
    const target = keyInventoryRef.current?.getBoundingClientRect();
    setKeyFlight(source && target
      ? {
          x: target.left + target.width / 2 - (source.left + source.width / 2),
          y: target.top + target.height / 2 - (source.top + source.height / 2),
        }
      : { x: -280, y: -180 });
    setKeyFlying(true);
    audioService.playSfx("key");
  };

  const closeup = classroom.activeHotspot;
  const onObjectClick = (id: ClassroomHotspotId) => {
    if (id === "drawer" && classroom.drawerUnlocked) {
      inspectObject(id);
      if (!classroom.drawerOpened) {
        window.setTimeout(() => act(openDrawer()), 420);
      }
      return;
    }
    if (id === "notebook") setNotebookOpened(false);
    inspectObject(id);
  };

  const handleScenePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (disableMotion || closeup || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    rawParallaxX.set(-nx * 14);
    rawParallaxY.set(-ny * 9);
  };

  const handleScenePointerLeave = () => {
    rawParallaxX.set(0);
    rawParallaxY.set(0);
  };

  if (classroom.completed && !escapedReview) {
    return (
      <StageContainer
        scrimVariant="solid"
        showFog={false}
        header={
          <GameHud
            subtitle="Room 1 • The Classroom Cleared"
            showReturnToMapInSettings
            showReturnToMapButton
            gameplayTelemetry={{
              roomNumber: 1,
              roomName: "The Classroom",
              roomScoreEstimate: scores[1],
              roomMaxScore: 100,
              objectiveLabel: "Evidence",
              objectiveValue: "Complete",
              elapsedTimeText: elapsed,
              isRoomCompleted: true,
            }}
          />
        }
        mainClassName="px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl justify-center"
      >
        <LevelCompletion
          roomTitle="CLASSROOM ESCAPED!"
          roomBadge="Room 1 of 4 Cleared"
          subtitle="The lock yields, the classroom door opens, and the Library is now within reach."
          pointsEarned={scores[1]}
          wrongAnswersCount={classroom.wrongAnswers}
          wrongAnswerDeduction={classroom.wrongAnswers * 5}
          hintsUsedCount={classroom.hintedIds.length}
          hintDeduction={classroom.hintedIds.length * 5}
          completionTimeFormatted={elapsed}
          totalScore={totalScore}
          progressPercent={getCompletionPercentage(completedLevels)}
          nextRoomUnlockedLabel="Level 2: The Library is now open on the school map."
          rewardBadgeText="Classroom Key stored in your persistent inventory."
          isReviewMode={completedLevels.includes(1)}
          syncStatus={syncStatus}
          syncError={syncError}
          onRetrySync={() => void retrySync(1)}
          onContinueAdventure={() => router.push("/game/library")}
          onReturnToMap={() => router.push("/map")}
          onInspectReadOnly={() => setEscapedReview(true)}
        />
      </StageContainer>
    );
  }

  const solvedCount = [
    "blackboard",
    "bookshelf",
    "clock",
    "register",
    "fragments",
    "lock",
  ].filter((id) => solved(id as ClassroomPuzzleId)).length;

  const notebookDone = classroom.discoveredIds.includes("notebook") || solved("notebook");
  const nextRecommended: ClassroomHotspotId = !notebookDone
    ? "notebook"
    : !solved("blackboard")
      ? "blackboard"
      : !solved("register")
        ? "register"
        : !solved("clock")
          ? "clock"
          : !solved("bookshelf")
            ? "bookshelf"
            : !classroom.keyCollected
              ? "drawer"
              : "door";

  const nextObjectiveText = !notebookDone
    ? "Inspect the Student Notebook."
    : !solved("blackboard")
      ? "Find both roots on the Blackboard."
      : !solved("register")
        ? "Find the missing attendance number."
        : !solved("clock")
          ? "Read the Frozen Clock."
          : !solved("bookshelf")
            ? "Choose the volume matching the clue."
            : !classroom.fragmentsAssembled
              ? "Join the two paper fragments."
              : !classroom.drawerUnlocked
                ? "Set the four wheels to the lock code."
                : !classroom.keyCollected
                  ? "Collect the key from the Teacher’s Drawer."
                  : "Unlock the Classroom Exit.";

  const isHotspotCompleted = (id: ClassroomHotspotId): boolean => {
    switch (id) {
      case "notebook":
        return notebookDone;
      case "blackboard":
        return solved("blackboard");
      case "register":
        return solved("register");
      case "clock":
        return solved("clock");
      case "bookshelf":
        return solved("bookshelf");
      case "drawer":
        return classroom.keyCollected;
      case "door":
        return classroom.doorUnlocked;
      default:
        return false;
    }
  };

  return (
    <StageContainer
      hideScrim
      showFog={false}
      className={styles.stage}
      mainClassName={styles.main}
    >
        <section
          aria-label="Haunted classroom investigation"
          onPointerMove={handleScenePointerMove}
          onPointerLeave={handleScenePointerLeave}
          className={styles.scene}
        >
          {/* Decorative environment fills the viewport behind the contained artwork. */}
          <div aria-hidden="true" className={styles.ambientBackdrop} />
          <div aria-hidden="true" className={styles.roomLighting} />

          {/* Artwork and hit regions share the background image's 1672×941 coordinate plane. */}
          <motion.div
            className={styles.sceneWorld}
            style={disableMotion || closeup ? undefined : { x: parallaxX, y: parallaxY }}
          >
            <Image
              src={classroomBackground}
              alt="Haunted Oakridge High classroom with interactive hotspots"
              fill
              priority
              sizes="100vw"
              className={styles.sceneArtwork}
            />

            {!closeup && (
              <div aria-hidden="true" className={styles.boardEquation}>
                {puzzle.quadratic.equation}
              </div>
            )}

            {!closeup && OBJECTS.map((item) => {
              const done = isHotspotCompleted(item.id);
              const isNext = nextRecommended === item.id;
              const labelText = item.label;

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`hotspot-${item.id}`}
                  data-hovered={hover === item.id}
                  data-recommended={isNext}
                  data-completed={done}
                  aria-label={`Inspect ${labelText}`}
                  title={labelText}
                  onMouseEnter={() => setHover(item.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(item.id)}
                  onBlur={() => setHover(null)}
                  onClick={() => onObjectClick(item.id)}
                  className={styles.hotspot}
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    width: `${item.w}%`,
                    height: `${item.h}%`,
                  }}
                >
                  <span aria-hidden="true" className={styles.hotspotAura} />
                  <span
                    aria-hidden="true"
                    className={styles.hotspotLabel}
                    data-position={item.labelPosition}
                  >
                    <Search size={14} strokeWidth={2.1} />
                    <span>{labelText}</span>
                  </span>
                  {done && (
                    <span aria-label="Completed" className={styles.completionMarker}>
                      <CheckCircle2 size={15} />
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>

          {/* Independent atmospheric and foreground layers preserve depth without moving the camera. */}
          <div className={styles.curtain} />
          <div className={`${styles.curtain} ${styles.curtainRight}`} />
          <div className={styles.mist} />
          <div className={styles.dust} />
          {!closeup && (
            <>
              <ClassroomHud score={roomScore} elapsed={elapsed} solvedCount={solvedCount} />
            </>
          )}

          {/* Fullscreen Puzzle Overlays */}
          <AnimatePresence mode="wait">
            {closeup === "notebook" && (
              <ClassroomPuzzleOverlay
                key="notebook"
                title="A message in the student notebook"
                solved={notebookDone}
                feedback={feedback}
                onClose={() => {
                  clearAutoReturn();
                  setHotspot(null);
                  setFeedback(null);
                }}
              >
                <motion.div
                  initial={{ rotateY: -22, scale: 0.88 }}
                  animate={{ rotateY: 0, scale: 1 }}
                  transition={{ duration: 0.55, ease: [0.2, 0.75, 0.2, 1] }}
                  className="relative flex items-center justify-center"
                  style={{
                    aspectRatio: "4 / 3",
                    height: "min(68dvh, 72vw, 560px)",
                    maxWidth: "min(92vw, 820px)",
                  }}
                >
                  <Image
                    src={asset(notebookOpened ? "notebook-open.png" : "notebook-closed.png")}
                    alt="Student notebook"
                    fill
                    sizes="(max-width: 768px) 92vw, 820px"
                    className="pointer-events-none select-none object-contain drop-shadow-[0_18px_38px_rgba(0,0,0,0.7)]"
                  />
                  {notebookOpened && (
                    <div className="absolute inset-x-[13%] inset-y-[15%] z-10 grid grid-cols-2 gap-[10%] text-center font-serif text-[#392414]">
                      {/* Left Page */}
                      <div className="flex flex-col items-center justify-center px-2">
                        <BookOpen size={20} className="mb-2 text-[#77532e]" />
                        <p className="text-sm font-semibold leading-snug sm:text-lg">
                          “The greater root reveals the book.”
                        </p>
                        <p className="mt-2 text-xs text-[#654b30] sm:text-sm">
                          Look to the board for the two roots.
                        </p>
                      </div>

                      {/* Right Page */}
                      <div className="flex flex-col items-center justify-center px-2">
                        <p className="text-sm font-semibold leading-snug sm:text-lg">
                          “The smaller root reveals its language.”
                        </p>
                        <p className="mt-2 text-xs text-[#654b30] sm:text-sm">
                          Every answer leads to the next.
                        </p>
                        <button
                          type="button"
                          onClick={() => inspectObject("blackboard")}
                          className="mt-3 min-h-10 rounded-full border border-[#8a6336] bg-[#26172f] px-4 text-xs font-semibold text-[#ffe6b6] shadow hover:bg-[#372047] sm:text-sm"
                        >
                          Examine the equation
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </ClassroomPuzzleOverlay>
            )}

            {closeup === "blackboard" && (
              <ClassroomPuzzleOverlay
                key="blackboard"
                title="Blackboard · Solve for Both Roots"
                solved={solved("blackboard")}
                feedback={feedback}
                onClose={() => {
                  clearAutoReturn();
                  setHotspot(null);
                  setFeedback(null);
                }}
              >
                <div
                  className="relative flex items-center justify-center"
                  style={{
                    aspectRatio: "4 / 3",
                    height: "min(68dvh, 72vw, 560px)",
                    maxWidth: "min(92vw, 820px)",
                  }}
                >
                  <Image
                    src={asset("blackboard.png")}
                    alt="Classroom blackboard"
                    fill
                    sizes="(max-width: 768px) 92vw, 820px"
                    className="pointer-events-none select-none object-contain drop-shadow-[0_18px_38px_rgba(0,0,0,0.7)]"
                  />
                  <div className="absolute inset-x-[12%] top-[21%] bottom-[14%] z-10 flex flex-col items-center justify-center text-center text-[#f1f4ee] [text-shadow:0_0_8px_rgba(205,239,216,0.55)]">
                    <motion.p
                      initial={{ clipPath: "inset(0 100% 0 0)" }}
                      animate={{ clipPath: "inset(0 0 0 0)" }}
                      transition={{ duration: 0.9, ease: "easeOut" }}
                      className="font-mono text-lg font-semibold tracking-wide sm:text-3xl"
                    >
                      {puzzle.quadratic.equation}
                    </motion.p>
                    <p className="mt-1 font-serif text-xs text-[#d3e1d8] sm:text-base">
                      Find both roots
                    </p>

                    <form
                      onSubmit={(e) =>
                        submit(e, "blackboard", `${answer("root-one")}, ${answer("root-two")}`)
                      }
                      className="mt-3 flex w-full max-w-md flex-col items-center gap-2.5"
                    >
                      <div className="flex w-full items-center justify-center gap-3">
                        <label htmlFor="classroom-root-one" className="flex items-center gap-1.5 font-serif text-base sm:text-lg">
                          <span>x₁ =</span>
                          <input
                            id="classroom-root-one"
                            value={answer("root-one")}
                            onChange={(e) =>
                              setAnswers((a) => ({ ...a, "root-one": e.target.value }))
                            }
                            placeholder="?"
                            autoComplete="off"
                          className="h-10 w-16 rounded-md border-0 border-b-2 border-dashed border-[#eaf7e8]/80 bg-transparent text-center font-mono text-lg text-white [text-shadow:0_0_8px_rgba(220,255,222,0.75)] outline-none focus:bg-white/5 focus:ring-2 focus:ring-violet-300"
                          />
                        </label>
                        <label htmlFor="classroom-root-two" className="flex items-center gap-1.5 font-serif text-base sm:text-lg">
                          <span>x₂ =</span>
                          <input
                            id="classroom-root-two"
                            value={answer("root-two")}
                            onChange={(e) =>
                              setAnswers((a) => ({ ...a, "root-two": e.target.value }))
                            }
                            placeholder="?"
                            autoComplete="off"
                            className="h-10 w-16 rounded-md border border-[#d7ebd8]/60 bg-[#0d1913]/85 text-center font-mono text-lg text-white outline-none focus:ring-2 focus:ring-violet-300"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => act(revealHint("blackboard"))}
                          className="h-10 shrink-0 rounded-md border border-[#d7ebd8]/45 px-2.5 text-xs text-[#f5f2df] hover:bg-white/10"
                        >
                          Hint −5
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={solved("blackboard")}
                        className="min-h-10 rounded-full border border-violet-300/70 bg-violet-900/80 px-6 text-xs font-semibold text-white shadow hover:bg-violet-800 disabled:opacity-55 sm:text-sm"
                      >
                        {solved("blackboard") ? "Roots Recorded ✓" : "Submit Answer"}
                      </button>
                    </form>
                  </div>
                </div>
              </ClassroomPuzzleOverlay>
            )}

            {closeup === "register" && (
              <ClassroomPuzzleOverlay
                key="register"
                title="Attendance · A Missing Name"
                solved={solved("register")}
                feedback={feedback}
                onClose={() => {
                  clearAutoReturn();
                  setHotspot(null);
                  setFeedback(null);
                }}
              >
                <div
                  className="relative flex items-center justify-center"
                  style={{
                    aspectRatio: "4 / 3",
                    height: "min(68dvh, 72vw, 560px)",
                    maxWidth: "min(92vw, 820px)",
                  }}
                >
                  <Image
                    src={asset("attendance-register.png")}
                    alt="Attendance register"
                    fill
                    sizes="(max-width: 768px) 92vw, 820px"
                    className="pointer-events-none select-none object-contain drop-shadow-[0_18px_38px_rgba(0,0,0,0.7)]"
                  />
                  {/* Both content columns sit inside their parchment writing frames. */}
                  <div className="absolute left-[13%] right-[53%] top-[23%] bottom-[17%] z-10 flex flex-col items-center justify-center px-1 text-center text-[#352212] sm:px-2">
                    <p className="font-serif text-xs leading-snug sm:text-sm">
                      Complete the sequence. The <strong>tens digit</strong> of
                      the missing number is the clue.
                    </p>
                    <p className="mt-3 font-mono text-sm font-bold leading-relaxed tracking-wide sm:text-lg">
                      {puzzle.sequence.sequence.join(", ")},{" "}
                      <span className="text-violet-800 underline decoration-dotted underline-offset-4">?</span>
                    </p>
                  </div>
                  <div className="absolute left-[54%] right-[13%] top-[23%] bottom-[17%] z-10 flex flex-col items-center justify-center px-1 text-center text-[#352212] sm:px-2">
                    <p className="font-serif text-xs font-semibold leading-snug sm:text-sm">Record the number that completes the roll.</p>
                    <form onSubmit={(e) => submit(e, "register")} className="mt-3 flex w-full flex-col items-center gap-2">
                      <input
                        id="answer-register"
                        aria-label="Missing attendance number"
                        value={answer("register")}
                        onChange={(e) => setAnswers((a) => ({ ...a, register: e.target.value }))}
                        placeholder="Missing number"
                        autoComplete="off"
                        className="h-10 w-full min-w-0 rounded border-b-2 border-[#76502e]/75 bg-[#f6e7c5]/65 px-2 text-center font-mono text-sm font-semibold text-[#302116] outline-none focus:bg-[#fff1d4] focus:ring-2 focus:ring-violet-500 sm:text-base"
                      />
                      <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => act(revealHint("register"))}
                          className="min-h-8 rounded border border-[#806342]/65 px-2 text-[11px] font-semibold text-[#47321f] hover:bg-amber-100/70"
                        >Hint −5</button>
                        <button
                          type="submit"
                          disabled={solved("register")}
                          className="min-h-9 rounded-full bg-violet-900 px-3 text-[11px] font-semibold text-[#fff0d1] shadow hover:bg-violet-800 disabled:opacity-55 sm:px-4 sm:text-xs"
                        >{solved("register") ? "Recorded ✓" : "Submit Answer"}</button>
                      </div>
                    </form>
                  </div>
                </div>
              </ClassroomPuzzleOverlay>
            )}

            {closeup === "clock" && (
              <ClassroomPuzzleOverlay
                key="clock"
                title="The Frozen Clock"
                solved={solved("clock")}
                feedback={feedback}
                onClose={() => {
                  clearAutoReturn();
                  setHotspot(null);
                  setFeedback(null);
                }}
              >
                <div className="flex w-full max-w-2xl flex-col items-center justify-center gap-3">
                  <div
                    className="relative shrink-0"
                    style={{
                      width: "min(38dvh, 66vw, 290px)",
                      height: "min(38dvh, 66vw, 290px)",
                    }}
                  >
                    <Image
                      src={asset("clock-face.png")}
                      alt="Frozen clock face"
                      fill
                      sizes="290px"
                      className="pointer-events-none select-none object-contain drop-shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
                    />
                    <ClockHands
                      hour={puzzle.clock.hour}
                      minute={puzzle.clock.minute}
                    />
                  </div>

                  <div className="w-full max-w-lg rounded-xl border border-[#9c7042] bg-gradient-to-br from-[#e8d4ab] via-[#f4e5c7] to-[#d7bd8f] px-4 py-3 text-center text-[#49331f] shadow-xl">
                    <p className="font-serif text-sm sm:text-base">
                      Find the smaller angle between the hands. Divide it by 15
                      to reveal the digit.
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-[#6e4c2a]">
                      Time shown: {puzzle.clock.hour}:
                      {String(puzzle.clock.minute).padStart(2, "0")}
                    </p>
                    <form
                      onSubmit={(e) => submit(e, "clock")}
                      className="mt-2.5 flex flex-wrap items-center justify-center gap-2"
                    >
                      <input
                        id="answer-clock"
                        aria-label="Clock digit"
                        value={answer("clock")}
                        onChange={(e) =>
                          setAnswers((a) => ({ ...a, clock: e.target.value }))
                        }
                        placeholder="Digit (0-9)"
                        autoComplete="off"
                        className="h-10 w-32 rounded-md border border-[#806342]/70 bg-[#fff8e7] px-3 text-center font-mono text-base text-[#302116] outline-none focus:ring-2 focus:ring-violet-500"
                      />
                      <button
                        type="submit"
                        disabled={solved("clock")}
                        className="h-10 rounded-full bg-violet-900 px-5 text-xs font-semibold text-[#fff0d1] hover:bg-violet-800 disabled:opacity-55 sm:text-sm"
                      >
                        {solved("clock") ? "Digit Recorded ✓" : "Submit Answer"}
                      </button>
                      <button
                        type="button"
                        onClick={() => act(revealHint("clock"))}
                        className="h-10 rounded-md border border-[#806342]/60 px-3 text-xs font-semibold text-[#47321f] hover:bg-amber-100/60"
                      >
                        Hint −5
                      </button>
                    </form>
                  </div>
                </div>
              </ClassroomPuzzleOverlay>
            )}

            {closeup === "bookshelf" && (
              <ClassroomPuzzleOverlay
                key="bookshelf"
                title={
                  classroom.selectedBook
                    ? `Volume ${classroom.selectedBook} · ${
                        classroom.selectedBook === puzzle.quadratic.greaterRoot
                          ? "Cipher Hidden Inside"
                          : "An Ordinary Volume"
                      }`
                    : "Choose a Volume from the Shelf"
                }
                solved={solved("bookshelf")}
                feedback={feedback}
                onClose={() => {
                  clearAutoReturn();
                  if (bookPullTimerRef.current !== null) {
                    window.clearTimeout(bookPullTimerRef.current);
                    bookPullTimerRef.current = null;
                  }
                  setBookPulling(null);
                  setBookOpening(false);
                  setHotspot(null);
                  setFeedback(null);
                }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {classroom.selectedBook === null ? (
                    <motion.div
                      key="bookshelf-row"
                      className="relative flex items-center justify-center"
                      style={{
                        aspectRatio: "4 / 3",
                        height: "min(68dvh, 72vw, 560px)",
                        maxWidth: "min(92vw, 820px)",
                      }}
                      initial={{ opacity: 0, scale: .96, y: 14 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: .94, y: -10 }}
                      transition={{ duration: disableMotion ? 0 : .22 }}
                    >
                      <Image
                        src={asset("bookshelf.png")}
                        alt="Classroom bookshelf"
                        fill
                        sizes="(max-width: 768px) 92vw, 820px"
                        className="pointer-events-none select-none object-contain drop-shadow-[0_18px_38px_rgba(0,0,0,0.7)]"
                      />
                      {/* Coordinates match the printed spine row in the 1448×1086, 4:3 shelf artwork. */}
                      <div className="absolute left-[20.2%] top-[39.8%] z-10 grid h-[27.6%] w-[59.2%] grid-cols-8 items-end">
                        {Array.from({ length: 8 }, (_, idx) => idx + 1).map(
                          (book) => (
                            <motion.button
                              key={book}
                              type="button"
                              onClick={() => {
                                if (bookPullTimerRef.current !== null) window.clearTimeout(bookPullTimerRef.current);
                                setBookPulling(book);
                                audioService.playSfx("click");
                              }}
                              aria-label={`Open book ${book}`}
                              disabled={bookPulling !== null}
                              animate={bookPulling === book ? { y: -38, z: 36, scale: 1.12, rotateY: -12 } : { y: 0, z: 0, scale: 1, rotateY: 0 }}
                              whileHover={!disableMotion && bookPulling === null ? { y: -6, z: 12, scale: 1.04 } : undefined}
                              whileTap={{ scale: .97 }}
                              transition={{ duration: disableMotion ? 0 : bookPulling === book ? .36 : .22, ease: [.2, .75, .2, 1] }}
                              onAnimationComplete={() => {
                                if (bookPulling !== book || bookPullTimerRef.current !== null) return;
                                bookPullTimerRef.current = window.setTimeout(() => {
                                  const result = selectBook(book);
                                  setFeedback({ message: result.message, kind: result.feedbackKind });
                                  setBookOpening(true);
                                  setBookPulling(null);
                                  bookPullTimerRef.current = null;
                                }, 80);
                              }}
                              className="relative flex h-full min-w-0 items-end justify-center overflow-visible bg-transparent font-mono text-sm font-bold text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100"
                            >
                              <Image
                                src={asset(`book-spine-${book}.png`)}
                                alt=""
                                fill
                                sizes="90px"
                                className="pointer-events-none object-contain object-bottom drop-shadow-[0_7px_6px_rgba(0,0,0,0.7)]"
                              />
                              <span className="relative z-10 mb-[36%] rounded-sm bg-[#160e20]/65 px-1 text-[10px] leading-4 text-amber-100 shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-xs">
                                {book}
                              </span>
                            </motion.button>
                          ),
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`volume-${classroom.selectedBook}`}
                      className={bookOpening ? styles.bookClosed : styles.bookSpread}
                      style={{ transformPerspective: 1400 }}
                      initial={bookOpening ? undefined : { opacity: 0, y: 22, scale: .88, rotateY: -17 }}
                      animate={bookOpening
                        ? { opacity: [0, 1, 0], y: [16, 0, -8], scale: [.72, 1.08, .9], rotateY: [-32, 0, 30] }
                        : { opacity: 1, y: 0, scale: 1, rotateY: 0 }}
                      exit={{ opacity: 0, y: -10, scale: .96, rotateY: 10 }}
                      onAnimationComplete={() => {
                        if (bookOpening) setBookOpening(false);
                      }}
                      transition={{ duration: disableMotion ? 0 : bookOpening ? .48 : .52, ease: [.2, .75, .2, 1] }}
                    >
                      <Image
                        src={asset(bookOpening ? "book-closed.png" : "book-open.png")}
                        alt={bookOpening ? "Closed antique book pulled from the shelf" : "Open antique book with two parchment pages"}
                        fill
                        sizes="(max-width: 768px) 94vw, 980px"
                        className="pointer-events-none select-none object-contain drop-shadow-[0_20px_42px_rgba(0,0,0,0.65)]"
                      />
                      {!bookOpening && classroom.selectedBook === puzzle.quadratic.greaterRoot ? (
                        <>
                          <section className={styles.bookLeftPage} aria-label="Cipher clue">
                            <p className={styles.bookPageEyebrow}>Cipher · Volume {classroom.selectedBook}</p>
                            <h3>What word is hidden?</h3>
                            <p className={styles.bookCipherText}>{puzzle.cipher.ciphertext}</p>
                            <p className={styles.bookPageInstruction}>Use the arrows until Shift matches the smaller root ({puzzle.quadratic.smallerRoot}). Read the preview and enter that number word.</p>
                            <p className={styles.bookPreview}>Decoded preview <strong>{decodedPreview}</strong></p>
                          </section>
                          <section className={styles.bookRightPage} aria-label="Cipher decoder">
                            <DecoderWheel
                              shift={classroom.decoderShift}
                              onRotate={(dir) => {
                                setDecoderShift(classroom.decoderShift + dir);
                                audioService.playSfx("rotate");
                              }}
                            />
                            <form
                              onSubmit={(e) => submit(e, "bookshelf")}
                              className={styles.bookAnswerForm}
                            >
                              <input
                                id="answer-bookshelf"
                                aria-label="Decoded number word"
                                value={answer("bookshelf")}
                                onChange={(e) =>
                                  setAnswers((a) => ({
                                    ...a,
                                    bookshelf: e.target.value,
                                  }))
                                }
                                placeholder="Number word"
                                autoComplete="off"
                                className={styles.bookAnswerInput}
                              />
                              <button
                                type="submit"
                                disabled={solved("bookshelf")}
                                className={styles.bookActionButton}
                              >
                                {solved("bookshelf") ? "Decoded ✓" : "Record Word"}
                              </button>
                              <button
                                type="button"
                                onClick={() => act(revealHint("bookshelf"))}
                                className={styles.bookHintButton}
                              >
                                Hint −5
                              </button>
                            </form>
                          </section>
                        </>
                      ) : !bookOpening ? (
                        <>
                          <section className={styles.bookLeftPage} aria-label="Volume contents">
                            <p className={styles.bookPageEyebrow}>Volume {classroom.selectedBook}</p>
                            <h3>An ordinary volume</h3>
                            <p className={styles.bookPageInstruction}>The cipher is hidden in a book matching the greater root.</p>
                          </section>
                          <section className={styles.bookWrongPage} aria-label="Return to shelf">
                            <Sparkles size={22} aria-hidden="true" />
                            <p>This volume holds no cipher.</p>
                            <button
                              type="button"
                              onClick={() => act(selectBook(0))}
                              className={styles.bookActionButton}
                            >
                              Return to Shelf
                            </button>
                          </section>
                        </>
                      ) : null}
                    </motion.div>
                  )}
                </AnimatePresence>
              </ClassroomPuzzleOverlay>
            )}

            {closeup === "drawer" && (
              <ClassroomPuzzleOverlay
                key="drawer"
                title={
                  classroom.drawerUnlocked
                    ? "The Teacher’s Drawer"
                    : "An Antique Four-Wheel Lock"
                }
                solved={classroom.keyCollected}
                feedback={feedback}
                onClose={() => {
                  clearAutoReturn();
                  setKeyFlying(false);
                  keyCollectionCompletedRef.current = false;
                  setHotspot(null);
                  setFeedback(null);
                }}
              >
                {!classroom.drawerUnlocked ? (
                  <div className="flex max-h-full w-full flex-col items-center justify-center gap-2 text-center">
                    <p className="max-w-xl font-serif text-xs text-[#f5dca7] sm:text-sm">
                      {classroom.fragmentsAssembled
                        ? "Follow the highlighted Lock Order in your journal, then set each wheel to match."
                        : "Find both torn fragments and join them in your journal to reveal the Lock Order."}
                    </p>

                    <div className="relative aspect-square w-[min(88vw,54dvh,520px)] shrink-0" data-testid="antique-lock">
                      <Image
                        src={asset("combination-lock.png")}
                        alt="Antique purple and gold four-wheel combination lock"
                        fill
                        sizes="520px"
                        className="pointer-events-none select-none object-contain drop-shadow-[0_14px_30px_rgba(0,0,0,0.7)]"
                      />
                      {classroom.lockDigits.map((digit, index) => (
                        <div
                          key={index}
                          className="absolute z-10 flex h-[29%] w-[15.5%] flex-col items-center justify-between"
                          style={{ left: `${18.2 + index * 15.4}%`, top: "35.7%" }}
                        >
                          <button
                            type="button"
                            aria-label={`Increase wheel ${index + 1}`}
                            onClick={() => {
                              rotateLock(index, digit + 1);
                              audioService.playSfx("rotate");
                            }}
                            className="grid h-6 w-7 place-items-center rounded-full bg-[#24182a]/65 text-sm font-bold text-amber-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] transition hover:bg-[#583c5e]/85"
                          >
                            <span aria-hidden="true">⌃</span>
                          </button>
                          <output
                            aria-label={`Wheel ${index + 1} value`}
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                                event.preventDefault();
                                rotateLock(index, digit + (event.key === "ArrowUp" ? 1 : -1));
                                audioService.playSfx("rotate");
                              }
                            }}
                            className="grid h-[52%] w-full place-items-center rounded-md border border-[#e7bc72]/70 bg-[linear-gradient(100deg,rgba(45,26,31,.68),rgba(126,79,44,.18),rgba(48,28,34,.68))] font-mono text-2xl font-black tabular-nums text-[#fff0c1] shadow-[inset_0_1px_8px_rgba(0,0,0,.6),0_1px_5px_rgba(0,0,0,.65)] [text-shadow:0_2px_4px_#24140e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200 sm:text-3xl"
                          >
                            <motion.span
                              key={`${index}-${digit}`}
                              initial={{ opacity: 0.4, rotateX: 74, y: -7 }}
                              animate={{ opacity: 1, rotateX: 0, y: 0 }}
                              transition={{ duration: 0.2, ease: "easeOut" }}
                              style={{ transformPerspective: 180, transformStyle: "preserve-3d" }}
                            >{digit}</motion.span>
                          </output>
                          <button
                            type="button"
                            aria-label={`Decrease wheel ${index + 1}`}
                            onClick={() => {
                              rotateLock(index, digit - 1);
                              audioService.playSfx("rotate");
                            }}
                            className="grid h-6 w-7 place-items-center rounded-full bg-[#24182a]/65 text-sm font-bold text-amber-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] transition hover:bg-[#583c5e]/85"
                          >
                            <span aria-hidden="true">⌄</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!classroom.fragmentsAssembled}
                        onClick={() => {
                          const res = submitLock();
                          act(res);
                          if (res.ok) {
                            window.setTimeout(() => act(openDrawer()), 420);
                          }
                        }}
                        className="min-h-10 rounded-full border border-amber-300/75 bg-violet-900 px-7 text-sm font-semibold text-[#ffe8bd] shadow-[0_0_16px_rgba(168,85,247,0.24)] hover:bg-violet-800 disabled:opacity-40"
                      >
                        Unlock
                      </button>
                      <button
                        type="button"
                        onClick={() => act(revealHint("lock"))}
                        className="min-h-11 rounded-full border border-[#d0a95d]/55 px-4 text-xs font-semibold text-[#f5dca7] hover:bg-white/10"
                      >
                        Hint −5
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex w-full max-w-lg flex-col items-center gap-3">
                    <div
                      className="relative flex aspect-square w-[min(84vw,54dvh,520px)] items-center justify-center"
                      style={{
                        maxHeight: "min(54dvh, 520px)",
                      }}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={classroom.drawerOpened ? "drawer-open" : "drawer-closed"}
                          initial={{ opacity: .4, y: classroom.drawerOpened ? 16 : 0, z: -24, scale: .96, rotateX: classroom.drawerOpened ? -5 : 0 }}
                          animate={{ opacity: 1, y: 0, z: 0, scale: 1, rotateX: 0 }}
                          exit={{ opacity: 0, y: -8, scale: .98 }}
                          transition={{ duration: .42, ease: [0.2, 0.75, 0.2, 1] }}
                          className="absolute inset-0"
                          style={{ transformPerspective: 900, transformStyle: "preserve-3d" }}
                        >
                          <Image
                            src={asset(classroom.drawerOpened ? "drawer-open.png" : "drawer-closed.png")}
                            alt="Teacher's drawer"
                            fill
                            sizes="520px"
                            className="pointer-events-none select-none object-contain drop-shadow-[0_18px_38px_rgba(0,0,0,0.75)]"
                          />
                        </motion.div>
                      </AnimatePresence>
                      {classroom.drawerOpened && !classroom.keyCollected && (
                        <motion.div
                          ref={keySpriteRef}
                          initial={{ y: 16, opacity: 0.4, scale: 0.9 }}
                          animate={
                            keyFlying
                              ? {
                                  x: keyFlight.x,
                                  y: keyFlight.y,
                                  opacity: 0,
                                  scale: 0.22,
                                  rotate: 540,
                                }
                              : { y: 0, x: 0, opacity: 1, scale: 1 }
                          }
                          transition={{
                            duration: disableMotion ? 0 : 0.66,
                            ease: [0.22, 0.78, 0.22, 1],
                          }}
                          onAnimationComplete={() => {
                            if (!keyFlying || keyCollectionCompletedRef.current) return;
                            keyCollectionCompletedRef.current = true;
                            const result = collectKey();
                            act(result);
                            if (result.ok) {
                              // Keep the drawer scene mounted long enough to show pickup feedback;
                              // the engine marks the transient active hotspot as "key" on collection.
                              setHotspot("drawer");
                            }
                            setKeyFlying(false);
                            if (result.ok) scheduleAutoReturn(760);
                          }}
                          className="absolute left-[41%] top-[17%] z-10 h-[40%] w-[18%]"
                          style={{ transformOrigin: "center" }}
                        >
                          <Image
                            src={asset("classroom-key.png")}
                            alt="Golden classroom key"
                            fill
                            sizes="90px"
                            className="object-contain drop-shadow-[0_0_24px_rgba(251,191,36,0.85)]"
                          />
                        </motion.div>
                      )}
                    </div>

                    {!classroom.drawerOpened && (
                      <button
                        type="button"
                        onClick={() => act(openDrawer())}
                        className="min-h-11 rounded-full bg-amber-300 px-6 text-sm font-semibold text-[#23140a] shadow-lg hover:bg-amber-200"
                      >
                        Pull the Drawer Open
                      </button>
                    )}

                    {classroom.drawerOpened && !classroom.keyCollected && (
                      <button
                        type="button"
                        data-testid="hotspot-key"
                        disabled={keyFlying}
                        onClick={collectKeyWithAnimation}
                        className="min-h-11 rounded-full border border-amber-200 bg-[#26172f]/95 px-6 text-sm font-semibold text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.6)] hover:bg-violet-900 disabled:opacity-60"
                      >
                        <KeyRound className="mr-2 inline" size={16} />
                        Collect Classroom Key
                      </button>
                    )}

                    {classroom.keyCollected && (
                      <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/60 bg-emerald-950/75 px-4 py-1.5 text-sm font-semibold text-emerald-100">
                        <CheckCircle2 size={16} className="text-emerald-400" />
                        Classroom Key Collected!
                      </p>
                    )}
                  </div>
                )}
              </ClassroomPuzzleOverlay>
            )}

            {closeup === "door" && (
              <ClassroomPuzzleOverlay
                key="door"
                title="The Classroom Exit"
                solved={classroom.doorUnlocked}
                feedback={feedback}
                onClose={() => {
                  clearAutoReturn();
                  setDoorAnimating(false);
                  setDoorOpening(false);
                  setDoorCameraThrough(false);
                  doorCompletionStartedRef.current = false;
                  setHotspot(null);
                  setFeedback(null);
                }}
              >
                <div className="flex w-full max-w-md flex-col items-center gap-3">
                  <motion.div
                    className="relative flex items-center justify-center"
                    initial={false}
                    animate={doorCameraThrough
                      ? { scale: 1.62, y: 18, opacity: 0.45 }
                      : { scale: 1, y: 0, opacity: 1 }}
                    transition={{
                      duration: disableMotion ? 0 : 0.72,
                      ease: [0.2, 0.75, 0.2, 1],
                    }}
                    onAnimationComplete={() => {
                      if (!doorCameraThrough || doorCompletionStartedRef.current) return;
                      doorCompletionStartedRef.current = true;
                      complete();
                    }}
                    style={{
                      aspectRatio: "2 / 3",
                      height: "min(50dvh, 72vw, 410px)",
                      transformPerspective: 1000,
                      perspective: 1000,
                      transformStyle: "preserve-3d",
                    }}
                  >
                    <Image
                      src={asset("exit-door-frame.png")}
                      alt="Classroom exit door frame"
                      fill
                      sizes="360px"
                      className="pointer-events-none select-none object-contain"
                    />
                    <motion.div
                      animate={{ opacity: doorOpening ? 1 : 0.03 }}
                      transition={{ duration: disableMotion ? 0 : 0.65 }}
                      className="absolute left-[22%] top-[12%] z-0 h-[75%] w-[56%] bg-[radial-gradient(ellipse_at_center,rgba(255,218,126,0.96),rgba(255,177,69,0.32)_45%,transparent_76%)] blur-lg"
                    />
                    <motion.div
                      aria-hidden="true"
                      animate={{ opacity: doorOpening ? (doorCameraThrough ? 0.72 : 0.42) : 0 }}
                      transition={{ duration: disableMotion ? 0 : 0.5, ease: "easeOut" }}
                      className="pointer-events-none absolute left-[24%] top-[14%] z-10 h-[70%] w-[52%] bg-[radial-gradient(ellipse_at_center,rgba(255,239,174,0.85),rgba(255,187,74,0.28)_42%,transparent_76%)] mix-blend-screen"
                    />
                    <motion.div
                      initial={false}
                      animate={
                        doorOpening
                          ? { x: "78%", rotateY: -58, opacity: 0.95 }
                          : { x: "0%", rotateY: 0, opacity: 1 }
                      }
                      transition={{ duration: disableMotion ? 0 : 0.92, ease: [0.4, 0, 0.2, 1] }}
                      onAnimationComplete={() => {
                        if (doorOpening && !doorCameraThrough) setDoorCameraThrough(true);
                      }}
                      style={{
                        transformOrigin: "left center",
                        transformStyle: "preserve-3d",
                      }}
                      className="absolute left-[21%] top-[11%] z-20 h-[77%] w-[57%]"
                    >
                      <Image
                        src={asset("exit-door-panel.png")}
                        alt="Classroom exit door"
                        fill
                        sizes="300px"
                        className="pointer-events-none object-fill drop-shadow-[0_12px_18px_rgba(0,0,0,0.65)]"
                      />
                    </motion.div>
                    {classroom.keyCollected && (
                      <motion.div
                        initial={{ opacity: 0, x: 38, y: -22, rotate: -22 }}
                        animate={doorAnimating ? { opacity: 1, x: 0, y: 0, rotate: 76 } : { opacity: 0, x: 38, y: -22, rotate: -22 }}
                        transition={{ duration: disableMotion ? 0 : 0.38, ease: [0.2, 0.75, 0.2, 1] }}
                        onAnimationComplete={() => {
                          if (!doorAnimating || doorOpening) return;
                          audioService.playSfx("unlock");
                          setDoorOpening(true);
                        }}
                        className="absolute left-[24%] top-[52%] z-30 h-[23%] w-[18%]"
                        aria-hidden="true"
                      >
                        <Image src={asset("classroom-key.png")} alt="" fill sizes="80px" className="pointer-events-none object-contain drop-shadow-[0_0_12px_rgba(255,204,102,0.9)]" />
                      </motion.div>
                    )}
                  </motion.div>

                  <div className="flex flex-col items-center gap-2 text-center">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                        classroom.keyCollected
                          ? "border-amber-300/70 bg-amber-500/15 text-amber-100"
                          : "border-white/20 bg-black/40 text-white/60"
                      }`}
                    >
                      <KeyRound size={13} />
                      {classroom.keyCollected
                        ? "Classroom Key Ready ✓"
                        : "Requires Classroom Key from Teacher's Drawer"}
                    </span>

                    <button
                      type="button"
                      data-testid="hotspot-door"
                      disabled={!classroom.keyCollected || doorAnimating}
                      onClick={() => {
                        if (!classroom.keyCollected) {
                          setFeedback({
                            message:
                              "The door needs the golden key from the teacher’s drawer.",
                            kind: "warning",
                          });
                          return;
                        }
                        if (!doorAnimating) {
                          doorCompletionStartedRef.current = false;
                          setDoorCameraThrough(false);
                          setDoorAnimating(true);
                          audioService.playSfx("key");
                        }
                      }}
                      className="min-h-11 rounded-full border border-amber-200 bg-violet-900 px-7 text-sm font-semibold text-amber-100 shadow-lg hover:bg-violet-800 disabled:opacity-45"
                    >
                      <DoorOpen className="mr-2 inline" size={17} />
                      {doorCameraThrough
                        ? "Escaping..."
                        : doorOpening
                          ? "Door Opening..."
                          : doorAnimating
                            ? "Unlocking..."
                            : "Unlock & Exit"}
                    </button>
                  </div>
                </div>
              </ClassroomPuzzleOverlay>
            )}
          </AnimatePresence>
          {solvedCount >= 4 &&
            classroom.fragmentsCollected.length === 2 &&
            !classroom.fragmentsAssembled &&
            !classroom.activeHotspot &&
            !fragmentPromptDismissed && (
              <motion.aside
                role="status"
                aria-live="polite"
                className={styles.fragmentPrompt}
                initial={{ opacity: 0, y: 18, scale: .97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: .98 }}
                transition={{ duration: disableMotion ? 0 : .28, ease: "easeOut" }}
              >
                <div className={styles.fragmentPromptSeal} aria-hidden="true">
                  <Sparkles size={17} />
                </div>
                <div className={styles.fragmentPromptCopy}>
                  <p className={styles.fragmentPromptEyebrow}>A new lead</p>
                  <h2>Two fragments found</h2>
                  <p>Join the torn pieces to reveal the lock order.</p>
                </div>
                <div className={styles.fragmentPromptActions}>
                  <button
                    type="button"
                    className={styles.fragmentPromptJoin}
                    onClick={() => {
                      setFragmentPromptDismissed(true);
                      act(assemble());
                    }}
                  >
                    Join fragments
                  </button>
                  <button
                    type="button"
                    className={styles.fragmentPromptLater}
                    onClick={() => setFragmentPromptDismissed(true)}
                  >
                    Later
                  </button>
                </div>
              </motion.aside>
            )}
          <ClassroomJournal
            classroom={classroom}
            solvedCount={solvedCount}
            hasKeyInInventory={inventory.includes("classroom_key")}
            instructions={puzzle.instructions}
            nextObjectiveText={nextObjectiveText}
            onAssembleFragments={() => act(assemble())}
            keyInventoryRef={keyInventoryRef}
          />
        </section>
    </StageContainer>
  );
}

function ClassroomHud({ score, elapsed, solvedCount }: {
  score: number;
  elapsed: string;
  solvedCount: number;
}) {
  const router = useRouter();
  const playerName = useGameStore((state) => state.playerName);
  const avatarId = useGameStore((state) => state.avatarId);
  const preferences = useGameStore((state) => state.soundPreferences);
  const toggleMusic = useGameStore((state) => state.toggleMusic);
  const toggleSfx = useGameStore((state) => state.toggleSfx);
  const toggleMotion = useGameStore((state) => state.toggleReducedMotion);
  const resetProgress = useGameStore((state) => state.resetProgress);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const showMap = () => {
    audioService.playSfx("click");
    router.push("/map");
  };

  return (
    <>
      <header className={styles.classroomHud} aria-label="Classroom game status">
        <div className={styles.hudIdentity}>
          <span><AvatarPortrait avatarId={avatarId} size="sm" /></span>
          <span>{playerName || "Student"} · Level 1</span>
        </div>

        <div className={styles.hudTelemetry}>
          <span aria-label={`Room score ${score} out of 100`}>
            <Sparkles aria-hidden="true" /> {score}<small>/100</small>
          </span>
          <span aria-label={`Elapsed time ${elapsed}`}><Clock aria-hidden="true" /> {elapsed}</span>
          <span className={styles.hudProgress} role="progressbar" aria-label="Classroom clues" aria-valuemin={0} aria-valuemax={6} aria-valuenow={solvedCount}>
            {Array.from({ length: 6 }, (_, index) => <i key={index} data-done={index < solvedCount} />)}
          </span>
        </div>

        <nav className={styles.hudControls} aria-label="Classroom controls">
          <button
            type="button"
            aria-label={preferences.musicEnabled ? "Mute music" : "Unmute music"}
            title={preferences.musicEnabled ? "Mute music" : "Unmute music"}
            onClick={() => { audioService.playSfx("click"); toggleMusic(); }}
          >{preferences.musicEnabled ? <Volume2 /> : <VolumeX />}</button>
          <button type="button" aria-label="Game settings" title="Game settings" onClick={() => setSettingsOpen(true)}><Settings /></button>
          <button type="button" aria-label="Pause game" title="Pause game" onClick={() => setSettingsOpen(true)}><Pause /></button>
          <button type="button" aria-label="Return to map" title="Return to map" onClick={showMap}><Map /></button>
        </nav>
      </header>

      <SettingsOverlay
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        musicEnabled={preferences.musicEnabled}
        sfxEnabled={preferences.sfxEnabled}
        reducedMotion={preferences.reducedMotion}
        onToggleMusic={toggleMusic}
        onToggleSfx={toggleSfx}
        onToggleReducedMotion={toggleMotion}
        onOpenHowToPlay={() => { setSettingsOpen(false); router.push("/instructions"); }}
        onReturnToMap={showMap}
        onReturnHome={() => router.push("/")}
        onRestartGame={() => { resetProgress(); router.push("/"); }}
      />
    </>
  );
}

function DecoderWheel({
  shift,
  onRotate,
}: {
  shift: number;
  onRotate: (direction: number) => void;
}) {
  const alphabet = Array.from({ length: 26 }, (_, index) =>
    String.fromCharCode(65 + index),
  );
  const ring = (labelTop: string, inner = false) =>
    alphabet.map((letter, index) => {
      const angle = (index * 360) / alphabet.length;
      return (
        <div
          key={`${inner ? "inner" : "outer"}-${letter}`}
          className="absolute inset-0"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span
            className={`absolute left-1/2 grid h-[7%] min-h-[6px] w-[7%] min-w-[6px] -translate-x-1/2 place-items-center rounded-full font-mono text-[6px] font-extrabold leading-none sm:text-[8px] ${
              inner ? "text-[#653b7b]" : "text-[#49331e]"
            }`}
            style={{ top: labelTop, transform: `translateX(-50%) rotate(${-angle}deg)` }}
          >
            {letter}
          </span>
        </div>
      );
    });

  return (
    <div
      className="my-1 flex flex-col items-center justify-center gap-2"
      role="group"
      aria-label="Two-ring alphabet decoder wheel"
    >
      <div className="relative h-[clamp(96px,16vw,184px)] w-[clamp(96px,16vw,184px)] rounded-full border-[3px] border-[#9a6f3b] bg-[#e4cfaa] shadow-[0_0_22px_rgba(168,85,247,0.3)]">
        <div className="pointer-events-none absolute inset-2 rounded-full border border-[#947047]/70" />
        <div className="absolute inset-0">{ring("3.5%")}</div>
        <div
          className="absolute inset-0 rounded-full transition-transform duration-300"
          style={{ transform: `rotate(${-shift * (360 / 26)}deg)` }}
          aria-label={`Inner alphabet ring rotated ${shift} positions`}
        >
          {ring("19%", true)}
        </div>
        <div className="pointer-events-none absolute left-1/2 top-1/2 grid h-[31%] w-[31%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#a2794b] bg-[#f4e6c9] text-center text-[6px] font-semibold uppercase leading-tight tracking-wide text-[#57402d] sm:text-[8px]">
          Caesar
          <br />
          decoder
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Rotate inner alphabet ring backward"
          onClick={() => onRotate(-1)}
          className="h-8 w-8 shrink-0 rounded-full border border-[#87623c] bg-[#f2e0bd] text-sm font-bold text-[#47321f] hover:bg-[#fff0d0]"
        >
          ◀
        </button>
        <span className="min-w-12 text-center font-mono text-[10px] font-semibold text-[#49331f]">
          Shift {shift}
        </span>
        <button
          type="button"
          aria-label="Rotate inner alphabet ring forward"
          onClick={() => onRotate(1)}
          className="h-8 w-8 shrink-0 rounded-full border border-[#87623c] bg-[#f2e0bd] text-sm font-bold text-[#47321f] hover:bg-[#fff0d0]"
        >
          ▶
        </button>
      </div>
    </div>
  );
}

function ClockHands({ hour, minute }: { hour: number; minute: number }) {
  const hourAngle = 30 * (hour % 12) + 0.5 * minute;
  const minuteAngle = 6 * minute;
  return (
    <svg
      viewBox="0 0 100 100"
      aria-label={`Frozen hands at ${hour}:${String(minute).padStart(2, "0")}`}
      className="pointer-events-none absolute left-1/2 top-1/2 z-[1] h-[54%] w-[54%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_0_5px_rgba(40,23,12,0.7)]"
    >
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="28"
        stroke="#38291e"
        strokeWidth="4"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 50 50)`}
      />
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="16"
        stroke="#1f1b18"
        strokeWidth="2.2"
        strokeLinecap="round"
        transform={`rotate(${minuteAngle} 50 50)`}
      />
      <circle cx="50" cy="50" r="3" fill="#a5773c" />
    </svg>
  );
}
