"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, DoorOpen, KeyRound, LockKeyhole, NotebookText, ScrollText, Search, Sparkles, Timer } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { GameHud, LevelCompletion } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { ClassroomFeedbackKind, ClassroomHotspotId, ClassroomPuzzleId } from "@/types";
import { generateClassroomPuzzles } from "@/engine";
import { calculateClassroomScore, formatElapsedTime } from "@/engine";
import { getCompletionPercentage } from "@/utils";
import styles from "./ClassroomAtmosphere.module.css";

const asset = (name: string) => `/images/classroom/assets/${name}`;
const OBJECTS: { id: ClassroomHotspotId; label: string; x: number; y: number; w: number; h: number }[] = [
  { id: "blackboard", label: "Blackboard", x: 38, y: 22, w: 33, h: 31 },
  { id: "bookshelf", label: "Bookshelf", x: 71, y: 25, w: 16, h: 34 },
  { id: "clock", label: "Frozen clock", x: 69, y: 4, w: 10, h: 20 },
  { id: "notebook", label: "Notebook", x: 8, y: 75, w: 19, h: 19 },
  { id: "register", label: "Register", x: 49, y: 53, w: 16, h: 12 },
  { id: "drawer", label: "Teacher’s Drawer", x: 63, y: 64, w: 17, h: 20 },
  { id: "door", label: "Exit Door", x: 88, y: 26, w: 11, h: 54 },
];

function feedbackColor(kind: ClassroomFeedbackKind) {
  return kind === "success" ? "text-emerald-200" : kind === "error" ? "text-red-200" : kind === "warning" ? "text-amber-200" : "text-violet-100";
}

function SurfaceInput({ id, label, value, onChange, placeholder, chalk = false }: { id: string; label: string; value: string; onChange: (value: string) => void; placeholder?: string; chalk?: boolean }) {
  return <label htmlFor={id} className={`flex min-w-0 flex-col gap-1 text-sm ${chalk ? "text-[#e8f1e9]" : "text-[#47321f]"}`}><span className="sr-only">{label}</span><input id={id} value={value} onChange={(event) => onChange(event.target.value)} autoComplete="off" placeholder={placeholder ?? label} className={`min-h-11 w-full outline-none focus:ring-2 ${chalk ? "rounded-none border-0 border-b-2 border-dashed border-[#d7ebd8]/75 bg-transparent px-2 text-center font-serif text-2xl text-white placeholder:text-white/50 focus:ring-violet-300/40" : "rounded-md border border-[#806342]/65 bg-[#f6e7c5]/90 px-3 font-mono text-base text-[#302116] shadow-inner focus:ring-violet-500"}`} /></label>;
}

export function DynamicClassroomScene() {
  const router = useRouter();
  const classroom = useGameStore((state) => state.classroom);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const syncStatus = useGameStore((state) => state.levelSyncStatus[1]);
  const syncError = useGameStore((state) => state.levelSyncErrors[1]);
  const retrySync = useGameStore((state) => state.syncLevelCompletionAction);
  const scores = useGameStore((state) => state.levelScores);
  const totalScore = useGameStore((state) => state.totalScore);
  const inventory = useGameStore((state) => state.inventory);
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
  const [doorAnimating, setDoorAnimating] = useState(false);
  const [keyFlying, setKeyFlying] = useState(false);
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
    const openBook = window.setTimeout(() => setNotebookOpened(true), 420);
    return () => window.clearTimeout(openBook);
  }, [classroom.activeHotspot]);

  const puzzle = generateClassroomPuzzles(classroom.puzzleSeed);
  const roomScore = calculateClassroomScore(classroom.wrongAnswers, classroom.hintedIds.length);
  const elapsed = formatElapsedTime(classroom.startedAt, classroom.completedAt ?? nowMs);
  const solved = (id: ClassroomPuzzleId) => classroom.solvedIds.includes(id);
  const act = (result: { message: string; feedbackKind: ClassroomFeedbackKind; ok: boolean }) => {
    setFeedback({ message: result.message, kind: result.feedbackKind });
    audioService.playSfx(result.ok ? "correct" : "error");
  };
  const inspectObject = (id: ClassroomHotspotId) => {
    const result = inspect(id);
    setFeedback({ message: result.message, kind: result.feedbackKind });
    audioService.playSfx("click");
  };
  const answer = (id: string) => answers[id] ?? "";
  const submit = (event: FormEvent, id: Extract<ClassroomPuzzleId, "blackboard" | "bookshelf" | "clock" | "register">, value = answer(id)) => {
    event.preventDefault();
    const result = submitAnswer(id, value);
    setFeedback({ message: result.message, kind: result.feedbackKind });
    if (result.ok) { audioService.playSfx("correct"); setAnswers((current) => id === "blackboard" ? ({ ...current, "root-one": "", "root-two": "" }) : ({ ...current, [id]: "" })); }
    else audioService.playSfx("error");
  };
  const complete = () => {
    audioService.playSfx("victory");
    const result = escape();
    setFeedback({ message: result.message, kind: result.feedbackKind });
  };
  const collectKeyWithAnimation = () => {
    if (keyFlying) return;
    setKeyFlying(true);
    window.setTimeout(() => { act(collectKey()); setKeyFlying(false); }, 560);
  };

  const closeup = classroom.activeHotspot;
  const onObjectClick = (id: ClassroomHotspotId) => {
    if (id === "drawer" && classroom.drawerUnlocked) {
      inspectObject(id);
      if (!classroom.drawerOpened) window.setTimeout(() => act(openDrawer()), 550);
      return;
    }
    if (id === "notebook") setNotebookOpened(false);
    inspectObject(id);
  };

  if (classroom.completed && !escapedReview) {
    return <StageContainer scrimVariant="solid" showFog={false} header={<GameHud subtitle="Room 1 • The Classroom Cleared" showReturnToMapInSettings showReturnToMapButton gameplayTelemetry={{ roomNumber: 1, roomName: "The Classroom", roomScoreEstimate: scores[1], roomMaxScore: 100, objectiveLabel: "Evidence", objectiveValue: "Complete", elapsedTimeText: elapsed, isRoomCompleted: true }} />} mainClassName="px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl justify-center"><LevelCompletion roomTitle="CLASSROOM ESCAPED!" roomBadge="Room 1 of 4 Cleared" subtitle="The lock yields, the classroom door opens, and the Library is now within reach." pointsEarned={scores[1]} wrongAnswersCount={classroom.wrongAnswers} wrongAnswerDeduction={classroom.wrongAnswers * 5} hintsUsedCount={classroom.hintedIds.length} hintDeduction={classroom.hintedIds.length * 5} completionTimeFormatted={elapsed} totalScore={totalScore} progressPercent={getCompletionPercentage(completedLevels)} nextRoomUnlockedLabel="Level 2: The Library is now open on the school map." rewardBadgeText="Classroom Key stored in your persistent inventory." isReviewMode={completedLevels.includes(1)} syncStatus={syncStatus} syncError={syncError} onRetrySync={() => void retrySync(1)} onContinueAdventure={() => router.push("/game/library")} onReturnToMap={() => router.push("/map")} onInspectReadOnly={() => setEscapedReview(true)} /></StageContainer>;
  }

  const solvedCount = ["blackboard", "bookshelf", "clock", "register", "fragments", "lock"].filter((id) => solved(id as ClassroomPuzzleId)).length;

  const focus = OBJECTS.find((item) => item.id === closeup);
  const focusX = focus ? focus.x + focus.w / 2 : 50;
  const focusY = focus ? focus.y + focus.h / 2 : 50;

  return <StageContainer scrimVariant="subtle" showFog={false} header={<GameHud subtitle="Level 1 • The Teacher’s Secret" showReturnToMapInSettings showReturnToMapButton gameplayTelemetry={{ roomNumber: 1, roomName: "The Classroom", roomScoreEstimate: roomScore, roomMaxScore: 100, objectiveLabel: "Evidence", objectiveValue: `${solvedCount} / 6`, elapsedTimeText: elapsed, isRoomCompleted: false }} />} mainClassName="w-full max-w-[1800px] mx-auto px-2 sm:px-4 pb-3 pt-2">
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section aria-label="Haunted classroom investigation" className={`relative overflow-hidden rounded-xl border border-[#b8894f]/70 bg-[#080817] shadow-[0_16px_55px_rgba(0,0,0,.6)] xl:h-[min(78dvh,60vw)] xl:min-h-[480px] ${closeup ? "max-xl:aspect-auto max-xl:h-[min(76dvh,740px)] max-xl:min-h-[430px]" : "aspect-[1330/735] max-xl:h-auto"} ${styles.scene}`}>
        <motion.div className="absolute inset-0 z-0" animate={closeup ? { scale: 1.7, x: `${(50 - focusX) * 0.7}%`, y: `${(50 - focusY) * 0.7}%` } : { scale: 1, x: "0%", y: "0%" }} transition={{ duration: .8, ease: [0.2, 0.7, 0.15, 1] }} style={{ transformOrigin: `${focusX}% ${focusY}%` }}>
        <Image src={asset("classroom-overview.png")} alt="Classroom overview with the student notebook, attendance register and investigation labels" fill priority sizes="(max-width: 1280px) 100vw, 78vw" className={closeup ? "object-cover" : "object-fill"} />
        </motion.div>
        <div className={styles.curtain} /><div className={`${styles.curtain} ${styles.curtainRight}`} /><div className={styles.mist} /><div className={styles.dust} />
        <div className="absolute left-3 top-3 z-10 rounded-full border border-[#e3c27b]/60 bg-[#0b0919]/90 px-3 py-1 font-mono text-xs text-[#f7e0ad]">ROOM 204 · {roomScore} / 100 · {elapsed}</div>
        {!closeup && <div className="absolute left-3 top-[20%] z-10 max-w-[min(72%,360px)] rounded-xl border border-[#d4b16d]/80 bg-[#100b1ddd] px-4 py-3 text-[#f8e5c2] shadow-[0_0_26px_rgba(168,85,247,.36)] sm:left-5"><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#ddb979]">Your first lead</p><p className="mt-1 font-serif text-sm sm:text-base">Inspect the student notebook on the front desk first.</p></div>}
        {!closeup && OBJECTS.map((item) => <button key={item.id} type="button" data-testid={`hotspot-${item.id}`} aria-label={`Inspect ${item.label}`} onMouseEnter={() => setHover(item.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(item.id)} onBlur={() => setHover(null)} onClick={() => onObjectClick(item.id)} className={`group absolute z-[4] border-0 bg-transparent transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100 ${hover === item.id ? styles.objectGlow : ""}`} style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.w}%`, height: `${item.h}%` }}><span className="sr-only">Inspect {item.label}</span><span role="tooltip" className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 translate-y-3 rounded-md border border-violet-200/60 bg-[#100b1d]/95 px-2 py-1 text-[11px] text-white group-hover:block">Inspect {item.label}</span></button>)}
        {classroom.drawerUnlocked && !classroom.drawerOpened && <div className="pointer-events-none absolute left-[63%] top-[63%] z-[2] h-[9%] w-[13%] animate-pulse rounded-lg bg-amber-300/15 shadow-[0_0_38px_18px_rgba(251,191,36,.28)]" />}
        {!closeup && <div className="absolute inset-x-0 bottom-0 z-[3] flex items-center justify-center bg-gradient-to-t from-[#080817]/95 to-transparent px-3 pb-3 pt-10 text-center font-serif text-sm text-[#f0dcae]">Click any glowing frame to inspect. The clues form one connected lock.</div>}

        <AnimatePresence mode="wait">
          {closeup && <motion.div key={closeup} initial={{ opacity: 0, scale: .98, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0, transition: { delay: .28, duration: .38, ease: [0.2, 0.7, 0.15, 1] } }} exit={{ opacity: 0, scale: 1.015, y: -8 }} transition={{ duration: .25 }} className="absolute inset-0 z-20 overflow-auto bg-gradient-to-br from-[#100b1e]/75 via-[#090814]/75 to-[#120b20]/85 p-3 backdrop-blur-[2px] sm:p-6">
            <button type="button" onClick={() => { setHotspot(null); setFeedback(null); }} className="absolute left-3 top-3 z-30 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#d4b16d]/60 bg-[#100c1d]/90 px-4 text-sm font-semibold text-[#f6dfb2] hover:border-violet-300"><ArrowLeft size={16} />Back to Classroom</button>
            <div className="mx-auto flex min-h-full max-w-5xl flex-col items-center justify-center pt-12">
              {closeup === "notebook" && <motion.div initial={{ rotateY: -28, scale: .82 }} animate={{ rotateY: 0, scale: 1 }} transition={{ duration: .65, ease: [0.2, .75, .2, 1] }} className="w-full"><ObjectFrame title="A message in the student notebook" image={notebookOpened ? "notebook-open.png" : "notebook-closed.png"} wide contentInset={notebookOpened ? "book" : "none"}>{notebookOpened ? <div className="grid h-full grid-cols-2 gap-5 text-center font-serif text-lg leading-relaxed text-[#392414] sm:text-2xl"><div className="flex flex-col justify-center px-2"><BookOpen className="mx-auto mb-3 text-[#77532e]"/><p>“The greater root reveals the book.”</p><p className="mt-3 text-sm text-[#654b30] sm:text-base">Look to the board for the two roots.</p></div><div className="flex flex-col justify-center px-2"><p>“The smaller root reveals its language.”</p><p className="mt-3 text-sm text-[#654b30] sm:text-base">The equation is the first clue. Every answer leads to the next.</p><button onClick={() => { setHotspot("blackboard"); inspectObject("blackboard"); }} className="mt-4 min-h-11 rounded-full border border-[#8a6336] bg-[#26172f] px-4 text-sm font-semibold text-[#ffe6b6]">Examine the equation</button></div></div> : <div className="absolute inset-0" aria-hidden="true"/>}</ObjectFrame></motion.div>}

              {closeup === "blackboard" && <ObjectFrame title="Blackboard · solve for both roots" image="blackboard.png" contentInset="slate"><div className="flex h-full flex-col items-center justify-center text-center text-[#f1f4ee] [text-shadow:0_0_8px_rgba(205,239,216,.6)]"><motion.p initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0 0 0)" }} transition={{ duration: 1.15, ease: "easeOut" }} className="font-mono text-xl font-semibold tracking-wide sm:text-3xl">{puzzle.quadratic.equation}</motion.p><p className="mt-2 font-serif text-sm text-[#d3e1d8] sm:text-base">Find both roots</p><form onSubmit={(event) => submit(event, "blackboard", `${answer("root-one")}, ${answer("root-two")}`)} className="mt-3 flex w-full max-w-xl flex-col items-center gap-3 sm:flex-row"><div className="grid w-full grid-cols-2 gap-3"><SurfaceInput id="classroom-root-one" label="First root" value={answer("root-one")} onChange={(value) => setAnswers((a) => ({ ...a, "root-one": value }))} placeholder="x₁" chalk/><SurfaceInput id="classroom-root-two" label="Second root" value={answer("root-two")} onChange={(value) => setAnswers((a) => ({ ...a, "root-two": value }))} placeholder="x₂" chalk/></div><button type="submit" disabled={solved("blackboard")} className="min-h-11 shrink-0 rounded-md border border-[#d7ebd8]/55 bg-[#16281e]/85 px-4 text-sm font-semibold text-white hover:bg-[#25432d] disabled:opacity-60">Record roots</button><button type="button" onClick={() => act(revealHint("blackboard"))} className="min-h-11 shrink-0 rounded-md border border-[#d7ebd8]/45 px-3 text-xs text-[#f5f2df] hover:bg-white/10">Hint −5</button></form><p className="mt-2 max-w-xl text-xs text-[#d5ded7]">The notebook says the greater root reveals a book; the smaller root reveals its language.</p></div></ObjectFrame>}

              {closeup === "bookshelf" && <ObjectFrame title={classroom.selectedBook ? `Volume ${classroom.selectedBook} · ${classroom.selectedBook === puzzle.quadratic.greaterRoot ? "A cipher is hidden here" : "An odd message"}` : "Choose a volume from the shelf"} image={classroom.selectedBook === null ? "bookshelf.png" : "notebook-open.png"} wide contentInset={classroom.selectedBook === null ? "shelf" : "book"}>
                {classroom.selectedBook === null ? <div className="absolute left-[22%] top-[40%] z-10 grid h-[31%] w-[67%] grid-cols-8 gap-[1%]">{Array.from({ length: 8 }, (_, index) => index + 1).map((book) => <motion.button key={book} onClick={() => { const result = selectBook(book); setFeedback({ message: result.message, kind: result.feedbackKind }); audioService.playSfx("click"); }} aria-label={`Open book ${book}`} className="relative grid h-full place-items-center rounded-sm bg-transparent font-mono text-sm font-bold text-amber-100 opacity-90 transition hover:-translate-y-2 hover:scale-105 hover:drop-shadow-[0_0_14px_rgba(168,85,247,.85)] focus-visible:ring-2 focus-visible:ring-amber-100 sm:text-lg" whileTap={{ scale: .9, y: -14 }}><Image src={asset(`book-spine-${book}.png`)} alt="" fill sizes="(max-width: 768px) 10vw, 100px" className="pointer-events-none object-fill"/><span className="relative rounded-full bg-[#160e20]/80 px-1.5 py-0.5 drop-shadow">{book}</span></motion.button>)}</div> : classroom.selectedBook === puzzle.quadratic.greaterRoot ? <div className="flex h-full flex-col items-center justify-center overflow-auto text-center text-[#49331f]"><p className="font-serif text-lg">The cipher reads <strong className="font-mono tracking-[.25em]">{puzzle.cipher.ciphertext}</strong>. Rotate backward by the smaller root.</p><DecoderWheel shift={classroom.decoderShift} onRotate={(direction) => { setDecoderShift(classroom.decoderShift + direction); audioService.playSfx("rotate"); }} /><p className="text-xs text-[#654b30]">Decoded: {Array.from(puzzle.cipher.ciphertext).map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 - classroom.decoderShift + 52) % 26) + 65)).join("")}. Enter that number word below.</p><PuzzleForm id="bookshelf" value={answer("bookshelf")} onChange={(v) => setAnswers((a) => ({ ...a, bookshelf: v }))} onSubmit={(e) => submit(e, "bookshelf")} solved={solved("bookshelf")} feedback={feedback} onHint={() => act(revealHint("bookshelf"))} /><button onClick={() => act(selectBook(0))} className="min-h-11 rounded-full bg-[#26172f] px-5 text-[#ffe6b6]">Slide volume back to shelf</button></div> : <div className="flex h-full flex-col items-center justify-center text-center text-[#49331f]"><p className="font-serif text-lg">“Not this one. Listen to the spine that matches the greater root.”</p><button onClick={() => act(selectBook(0))} className="mt-4 min-h-11 rounded-full bg-[#26172f] px-5 text-[#ffe6b6]">Return to the shelf</button></div>}
              </ObjectFrame>}

              {closeup === "clock" && <><ObjectFrame title="The frozen clock" image="clock-face.png" shape="square" contentInset="none"><ClockHands hour={puzzle.clock.hour} minute={puzzle.clock.minute} /></ObjectFrame><Parchment><p className="font-serif">Find the smaller angle between the hands. Divide it by 15 to reveal the digit.</p><p className="mt-2 font-mono text-sm">{puzzle.clock.hour}:{String(puzzle.clock.minute).padStart(2, "0")} · show your calculation, then enter the digit</p><PuzzleForm id="clock" value={answer("clock")} onChange={(v) => setAnswers((a) => ({ ...a, clock: v }))} onSubmit={(e) => submit(e, "clock")} solved={solved("clock")} feedback={feedback} onHint={() => act(revealHint("clock"))} /></Parchment></>}

              {closeup === "register" && <ObjectFrame title="Attendance · a missing name" image="attendance-register.png" wide contentInset="register"><div className="flex h-full flex-col items-center justify-center text-center text-[#49331f]"><p className="font-serif text-sm sm:text-lg">Complete the sequence. The tens digit of the missing number is what you seek.</p><p className="mt-3 font-mono text-lg tracking-wide sm:text-2xl">{puzzle.sequence.sequence.join(", ")}, <span className="text-violet-800">?</span></p><PuzzleForm id="register" value={answer("register")} onChange={(v) => setAnswers((a) => ({ ...a, register: v }))} onSubmit={(e) => submit(e, "register")} solved={solved("register")} feedback={feedback} onHint={() => act(revealHint("register"))} /></div></ObjectFrame>}

              {closeup === "drawer" && <ObjectFrame title={classroom.drawerUnlocked ? "The teacher’s drawer" : "An antique four-wheel lock"} image={classroom.drawerOpened ? "drawer-open.png" : classroom.drawerUnlocked ? "drawer-closed.png" : "combination-lock.png"} shape={classroom.drawerUnlocked ? "wide" : "square"} contentInset={classroom.drawerUnlocked ? "none" : "lock"}>{!classroom.drawerUnlocked && <div className="flex h-full flex-col items-center justify-end pb-[9%]"><Parchment><p className="max-w-lg text-center font-serif text-base text-[#49331f]">{classroom.fragmentsAssembled ? "Read the restored instructions, then turn the four wheels." : "The lock resists guesses. Find both torn instructions and fit them together first."}</p></Parchment><div className="mt-2 grid w-full max-w-md grid-cols-4 gap-1 sm:gap-3">{classroom.lockDigits.map((digit, index) => <div key={index} className="flex flex-col items-center gap-0 rounded-full border border-[#d0a95d]/60 bg-[#150e1f]/85 p-1"><button type="button" aria-label={`Increase wheel ${index + 1}`} onClick={() => { rotateLock(index, digit + 1); audioService.playSfx("rotate"); }} className="min-h-9 w-full rounded-full text-lg text-amber-200 hover:bg-amber-100/10">▲</button><output aria-label={`Wheel ${index + 1} value`} className="grid h-11 w-11 place-items-center rounded-full border border-[#c89850] bg-[#33243a] font-mono text-2xl font-bold text-[#ffe7b5]">{digit}</output><button type="button" aria-label={`Decrease wheel ${index + 1}`} onClick={() => { rotateLock(index, digit - 1); audioService.playSfx("rotate"); }} className="min-h-9 w-full rounded-full text-lg text-amber-200 hover:bg-amber-100/10">▼</button></div>)}</div>{!classroom.drawerUnlocked && <button type="button" disabled={!classroom.fragmentsAssembled} onClick={() => act(submitLock())} className="mt-2 min-h-11 rounded-full border border-amber-300/70 bg-[#392343] px-7 font-semibold text-[#ffe8bd] enabled:hover:bg-violet-700 disabled:opacity-40">Test the combination</button>}</div>}{classroom.drawerUnlocked && <div className="absolute inset-x-[12%] bottom-[12%] flex flex-col items-center gap-2">{!classroom.drawerOpened && <button onClick={() => act(openDrawer())} className="min-h-11 rounded-full bg-amber-300 px-5 font-semibold text-[#23140a]">Pull the drawer open</button>}{classroom.drawerOpened && !classroom.keyCollected && <><motion.div initial={{ y: 20, opacity: .3 }} animate={{ y: keyFlying ? "-150%" : 0, x: keyFlying ? "130%" : 0, opacity: keyFlying ? 0 : 1, scale: keyFlying ? .3 : 1 }} transition={{ duration: .55 }}><Image src={asset("classroom-key.png")} alt="Golden classroom key inside the open drawer" width={220} height={440} className="h-28 w-auto object-contain drop-shadow-[0_0_25px_rgba(251,191,36,.7)]"/></motion.div><button data-testid="hotspot-key" disabled={keyFlying} onClick={collectKeyWithAnimation} className="min-h-11 rounded-full border border-amber-200 bg-[#26172f]/95 px-5 font-semibold text-amber-100 shadow-[0_0_25px_rgba(251,191,36,.65)] disabled:opacity-60"><KeyRound className="mr-2 inline" size={18}/>Collect the golden classroom key</button></>}{classroom.keyCollected && <p className="font-serif text-amber-100">The key joins your satchel.</p>}</div>}</ObjectFrame>}

              {closeup === "door" && <ObjectFrame title="The classroom exit" image="exit-door-frame.png" shape="door" contentInset="none"><motion.div animate={{ opacity: doorAnimating ? 1 : .04 }} transition={{ duration: .65 }} className="absolute left-[22%] top-[12%] h-[75%] w-[56%] bg-[radial-gradient(ellipse_at_center,rgba(255,218,126,.96),rgba(255,177,69,.32)_45%,transparent_76%)] blur-lg"/><motion.div initial={false} animate={doorAnimating ? { x: "78%", rotateY: -58, opacity: .95 } : { x: "0%", rotateY: 0, opacity: 1 }} transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }} style={{ transformOrigin: "left center", transformStyle: "preserve-3d" }} className="absolute left-[21%] top-[11%] h-[77%] w-[57%]"><Image src={asset("exit-door-panel.png")} alt="Classroom door panel" fill sizes="(max-width: 768px) 60vw, 520px" className="pointer-events-none object-fill drop-shadow-[0_12px_18px_rgba(0,0,0,.6)]"/></motion.div><AnimatePresence>{classroom.keyCollected && <motion.div initial={{ opacity: 0, x: 180, y: 30, rotate: -35 }} animate={doorAnimating ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1.08 } : { opacity: 1, x: 0, y: 0, rotate: -12 }} transition={{ duration: doorAnimating ? 1 : .45 }} className="absolute left-[34%] top-[49%] z-10"><Image src={asset("classroom-key.png")} alt="Classroom key at the door lock" width={140} height={260} className="h-24 w-auto drop-shadow-[0_0_20px_rgba(251,191,36,.85)]"/></motion.div>}</AnimatePresence><div className="absolute inset-x-0 bottom-[8%] z-10 flex flex-col items-center gap-3"><Parchment><p className="text-center font-serif text-[#49331f]">{classroom.keyCollected ? "The key is warm in your hand. It turns in the lock." : "The handle is cold. The door needs the key from the teacher’s drawer."}</p></Parchment><button data-testid="hotspot-door" onClick={() => { if (!classroom.keyCollected) { setFeedback({ message: "The door needs the golden key from the teacher’s drawer.", kind: "warning" }); return; } if (!doorAnimating) { setDoorAnimating(true); window.setTimeout(complete, 1350); } }} disabled={!classroom.keyCollected || doorAnimating} className="min-h-12 rounded-full border border-amber-200 bg-[#26172f]/95 px-7 font-semibold text-amber-100 enabled:hover:bg-violet-700 disabled:opacity-50"><DoorOpen className="mr-2 inline" size={18}/>{doorAnimating ? "The lock turns…" : "Unlock and escape"}</button></div></ObjectFrame>}

              {feedback && <p aria-live="polite" className={`mt-3 max-w-2xl text-center text-sm ${feedbackColor(feedback.kind)}`}>{feedback.message}</p>}
            </div>
          </motion.div>}
        </AnimatePresence>
      </section>

      {!closeup && <nav aria-label="Inspect classroom objects" className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:hidden">{OBJECTS.map((item) => <button key={item.id} data-testid={`mobile-hotspot-${item.id}`} type="button" onClick={() => onObjectClick(item.id)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#d4b16d]/60 bg-[#100b1d]/95 px-2 text-xs font-semibold text-[#f6dfb2] shadow-[0_0_15px_rgba(168,85,247,.14)]"><Search size={15} className="shrink-0 text-[#f0c76d]"/>{item.label}</button>)}</nav>}

      <aside className="flex max-h-[calc(100vh-170px)] min-h-[250px] flex-col gap-3 overflow-auto rounded-xl border border-[#946d47]/60 bg-gradient-to-b from-[#1b1429]/95 to-[#0e0b1b]/95 p-4 text-[#eee1c7] shadow-xl">
        <header className="border-b border-[#b38858]/35 pb-3"><h2 className="flex items-center gap-2 font-serif text-xl text-[#f7d89a]"><NotebookText size={19}/>Investigation Journal</h2><p className="mt-1 text-xs text-[#b8adca]">Clues stay with you when the room goes dark.</p></header>
        <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs"><div className="rounded-lg bg-black/25 p-2"><span className="block text-lg text-amber-200">{roomScore}</span>ROOM</div><div className="rounded-lg bg-black/25 p-2"><span className="block text-lg text-violet-200">{totalScore}</span>TOTAL</div><div className="rounded-lg bg-black/25 p-2"><span className="block text-lg text-emerald-200">{solvedCount}/6</span>CLUES</div></div>
        <div className="space-y-2 text-sm"><p className="font-semibold text-amber-100">Evidence recorded</p>{classroom.evidence.smallerRoot !== null && <p>Roots: {classroom.evidence.smallerRoot} &amp; {classroom.evidence.greaterRoot}</p>}{classroom.evidence.decodedMessage && <p>Book word: {classroom.evidence.decodedMessage} · BOOK {classroom.evidence.bookValue}</p>}{classroom.evidence.clockDigit !== null && <p>Frozen clock digit: {classroom.evidence.clockDigit}</p>}{classroom.evidence.registerDigit !== null && <p>Attendance digit: {classroom.evidence.registerDigit}</p>}{classroom.solvedIds.length === 0 && <p className="text-[#b8adca]">No evidence yet. The notebook gives the first direction.</p>}</div>
        <div className="border-t border-[#b38858]/35 pt-3"><p className="mb-2 flex items-center gap-2 font-semibold text-amber-100"><ScrollText size={16}/>Satchel</p><div className="flex flex-wrap gap-2 text-xs">{classroom.fragmentsCollected.map((fragment) => <span key={fragment} className="rounded-full border border-[#c8a16a]/55 bg-[#5b3d29]/35 px-2.5 py-1 text-[#f5dca8]">{fragment === "book" ? "Paper fragment · I" : "Paper fragment · II"}</span>)}{classroom.fragmentsAssembled && <span className="rounded-full border border-violet-300/50 bg-violet-700/30 px-2.5 py-1">Instructions restored</span>}{inventory.includes("classroom_key") && <span className="rounded-full border border-amber-300/60 bg-amber-600/25 px-2.5 py-1">Golden classroom key</span>}</div>{classroom.fragmentsCollected.length > 0 && <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (classroom.fragmentsCollected.length === 2) act(assemble()); }} className="relative mx-auto mt-3 h-24 max-w-[250px] overflow-hidden" aria-label="Collected torn-paper clues">{classroom.fragmentsAssembled ? <motion.div initial={{ scale: .75, opacity: .5 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 170, damping: 18 }} className="flex h-full items-center justify-center"><Image src={asset("paper-fragment-left.png")} alt="The left side of the joined instruction parchment" width={140} height={220} className="h-24 w-1/2 object-contain drop-shadow-[0_0_12px_rgba(251,191,36,.55)]"/><Image src={asset("paper-fragment-right.png")} alt="The right side of the joined instruction parchment" width={140} height={220} className="-ml-2 h-24 w-1/2 object-contain drop-shadow-[0_0_12px_rgba(251,191,36,.55)]"/></motion.div> : <div className="relative h-full">{classroom.fragmentsCollected.includes("book") && <motion.div draggable initial={{ x: -35, rotate: -7 }} animate={{ x: -12, rotate: -4 }} onDragStartCapture={(event) => event.dataTransfer.setData("text/plain", "book-fragment")} className="absolute left-0 top-0 h-24 w-[58%] overflow-hidden"><Image src={asset("paper-fragment-left.png")} alt="First torn-paper fragment" width={150} height={230} className="h-24 w-full object-contain"/><p className="pointer-events-none absolute inset-[22%] grid place-items-center text-center font-serif text-[9px] leading-tight text-[#412d1b]">{puzzle.instructions[0]}</p></motion.div>}{classroom.fragmentsCollected.includes("register") && <motion.div draggable initial={{ x: 35, rotate: 7 }} animate={{ x: 12, rotate: 4 }} onDragStartCapture={(event) => event.dataTransfer.setData("text/plain", "register-fragment")} className="absolute right-0 top-0 h-24 w-[58%] overflow-hidden"><Image src={asset("paper-fragment-right.png")} alt="Second torn-paper fragment" width={150} height={230} className="h-24 w-full object-contain"/><p className="pointer-events-none absolute inset-[22%] grid place-items-center text-center font-serif text-[9px] leading-tight text-[#412d1b]">{puzzle.instructions[1]}</p></motion.div>}</div>}</div>}</div>
        {classroom.fragmentsCollected.length === 2 && !classroom.fragmentsAssembled && <button type="button" onClick={() => act(assemble())} className="min-h-12 rounded-lg border border-violet-300/60 bg-violet-900/45 px-3 text-sm font-semibold text-violet-100 hover:bg-violet-800/60">Join the torn fragments</button>}
        {classroom.fragmentsAssembled && <div className="rounded-lg border border-[#c19b64]/40 bg-[#49331f]/30 p-3 font-serif text-sm leading-relaxed text-[#f5e4bd]">{puzzle.instructions.map((line) => <p key={line}>{line}</p>)}</div>}
        <div className="mt-auto border-t border-[#b38858]/35 pt-3 text-xs text-[#b8adca]"><p className="flex items-center gap-2"><Sparkles size={14} className="text-violet-300"/>{classroom.hintedIds.length} hint{classroom.hintedIds.length === 1 ? "" : "s"} used · −{classroom.hintedIds.length * 5} points</p><p className="mt-1 flex items-center gap-2"><LockKeyhole size={14}/>{classroom.wrongAnswers} wrong submissions · −{classroom.wrongAnswers * 5} points</p><p className="mt-1 flex items-center gap-2"><Timer size={14}/>{elapsed} elapsed · no countdown</p></div>
      </aside>
    </div>
  </StageContainer>;
}

function ObjectFrame({ title, image, wide = false, shape = "wide", contentInset = "standard", children }: { title: string; image: string; wide?: boolean; shape?: "wide" | "square" | "door"; contentInset?: "standard" | "none" | "slate" | "book" | "shelf" | "register" | "lock"; children: ReactNode }) {
  const ratio = shape === "square" ? "1 / 1" : shape === "door" ? "2 / 3" : "4 / 3";
  const artHeight = shape === "square" ? "min(68dvh, 92vw, 700px)" : shape === "door" ? "min(76dvh, 118vw, 760px)" : "min(78dvh, 70vw, 740px)";
  const insets = {
    standard: "inset-[9%]",
    none: "inset-0",
    slate: "left-[10%] right-[10%] top-[20%] bottom-[12%]",
    book: "left-[9%] right-[9%] top-[13%] bottom-[12%]",
    shelf: "inset-0",
    register: "left-[12%] right-[12%] top-[30%] bottom-[18%]",
    lock: "inset-[6%]",
  }[contentInset];
  return <div className={`relative flex w-full flex-col items-center justify-center ${wide ? "max-w-[min(96vw,1180px)]" : "max-w-[min(92vw,1080px)]"}`}><h2 className="z-10 mb-2 text-center font-serif text-xl text-[#f5dca7] drop-shadow-[0_2px_8px_rgba(0,0,0,.9)] sm:text-2xl">{title}</h2><div className="relative flex shrink-0 items-center justify-center" style={{ aspectRatio: ratio, height: artHeight, width: "auto", maxWidth: "min(94vw, 1180px)" }}><motion.div key={image} initial={{ opacity: .65, scale: .94, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: .45, ease: [0.2, .7, .15, 1] }} className="absolute inset-0"><Image src={asset(image)} alt="" fill sizes="(max-width: 768px) 94vw, 1180px" className="pointer-events-none select-none object-contain drop-shadow-[0_15px_35px_rgba(0,0,0,.55)]"/></motion.div><div className={`absolute z-[1] flex flex-col items-center overflow-auto ${insets}`}>{children}</div></div></div>;
}

function Parchment({ children }: { children: ReactNode }) {
  return <div className="relative w-full max-w-2xl rounded-[1.2rem] border border-[#9c7042] bg-[radial-gradient(ellipse_at_top_left,rgba(255,245,215,.96),transparent_58%),linear-gradient(135deg,#e8d4ab,#f4e5c7_45%,#d7bd8f)] px-4 py-3 text-center text-[#49331f] shadow-[0_8px_26px_rgba(0,0,0,.45),inset_0_0_24px_rgba(107,72,35,.15)] before:pointer-events-none before:absolute before:inset-1 before:rounded-[.9rem] before:border before:border-[#a98251]/45 sm:px-6">{children}</div>;
}

function DecoderWheel({ shift, onRotate }: { shift: number; onRotate: (direction: number) => void }) {
  const alphabet = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));
  const ring = (radius: number, inner = false) => alphabet.map((letter, index) => {
    const angle = (index * 360) / alphabet.length;
    return <span key={`${inner ? "inner" : "outer"}-${letter}`} className={`absolute left-1/2 top-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-mono text-[10px] font-bold ${inner ? "text-[#f9e7c5]" : "text-[#452f1e]"}`} style={{ transform: `translate(-50%,-50%) rotate(${angle}deg) translateY(-${radius}px) rotate(-${angle}deg)` }}>{letter}</span>;
  });
  return <div className="my-3 flex flex-wrap items-center justify-center gap-3" aria-label="Two-ring alphabet decoder wheel">
    <div className="relative h-[232px] w-[232px] rounded-full border-[3px] border-[#9a6f3b] bg-[#e4cfaa] shadow-[0_0_24px_rgba(168,85,247,.3)]">
      <div className="pointer-events-none absolute inset-2 rounded-full border border-[#947047]/70" />
      <div className="absolute inset-0">{ring(100)}</div>
      <div className="absolute inset-0 rounded-full transition-transform duration-300" style={{ transform: `rotate(${-shift * (360 / 26)}deg)` }} aria-label={`Inner alphabet ring rotated ${shift} positions`}>{ring(63, true)}</div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#a2794b] bg-[#f4e6c9] text-center text-[9px] font-semibold uppercase tracking-wide text-[#57402d]">Caesar<br/>decoder</div>
    </div>
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Rotate inner alphabet ring backward" onClick={() => onRotate(-1)} className="min-h-11 min-w-11 rounded-full border border-[#87623c] bg-[#f2e0bd] text-lg font-bold text-[#47321f] hover:bg-[#fff0d0]">◀</button>
      <span className="min-w-20 text-center font-mono text-sm text-[#49331f]">Shift {shift}</span>
      <button type="button" aria-label="Rotate inner alphabet ring forward" onClick={() => onRotate(1)} className="min-h-11 min-w-11 rounded-full border border-[#87623c] bg-[#f2e0bd] text-lg font-bold text-[#47321f] hover:bg-[#fff0d0]">▶</button>
    </div>
  </div>;
}

function PuzzleForm({ id, value, onChange, onSubmit, solved: isSolved, feedback, onHint, variant = "parchment" }: { id: string; value: string; onChange: (value: string) => void; onSubmit: (event: FormEvent) => void; solved: boolean; feedback: { message: string; kind: ClassroomFeedbackKind } | null; onHint: () => void; variant?: "parchment" | "chalk" }) {
  const chalk = variant === "chalk";
  return <form onSubmit={onSubmit} className={`mt-3 flex w-full max-w-xl flex-col gap-2 sm:flex-row sm:items-end ${chalk ? "" : "rounded-lg border border-[#9c7042]/65 bg-[#e7d2a9]/75 p-3 shadow-inner"}`}><div className="min-w-0 flex-1"><label htmlFor={`answer-${id}`} className={`mb-1 block text-xs ${chalk ? "text-[#e8f1e9]" : "text-[#47321f]"}`}>{id === "blackboard" ? "Root 1, Root 2" : "Write your answer"}</label><SurfaceInput id={`answer-${id}`} label="Your answer" value={value} onChange={onChange} placeholder={chalk ? "x₁, x₂" : undefined} chalk={chalk}/></div><button type="submit" disabled={isSolved} className={`min-h-11 rounded-md px-4 text-sm font-semibold ${chalk ? "border border-[#d7ebd8]/55 bg-[#16281e]/85 text-white hover:bg-[#25432d]" : "bg-violet-900 px-4 text-[#fff0d1] hover:bg-violet-800"} disabled:opacity-60`}>{isSolved ? "Clue Recorded" : "Record answer"}</button><button type="button" onClick={onHint} className={`min-h-11 rounded-md px-3 text-xs ${chalk ? "border border-[#d7ebd8]/45 text-[#f5f2df] hover:bg-white/10" : "border border-[#806342]/60 text-[#47321f] hover:bg-amber-100/60"}`}>Hint −5</button>{feedback && <span aria-live="polite" className={`sr-only ${feedbackColor(feedback.kind)}`}>{feedback.message}</span>}</form>;
}

function ClockHands({ hour, minute }: { hour: number; minute: number }) {
  const hourAngle = 30 * (hour % 12) + 0.5 * minute;
  const minuteAngle = 6 * minute;
  return <svg viewBox="0 0 100 100" aria-label={`Frozen hands at ${hour}:${String(minute).padStart(2, "0")}`} className="pointer-events-none absolute left-1/2 top-1/2 z-[1] h-[54%] w-[54%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_0_5px_rgba(40,23,12,.7)]"><line x1="50" y1="50" x2="50" y2="28" stroke="#38291e" strokeWidth="4" strokeLinecap="round" transform={`rotate(${hourAngle} 50 50)`}/><line x1="50" y1="50" x2="50" y2="16" stroke="#1f1b18" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${minuteAngle} 50 50)`}/><circle cx="50" cy="50" r="3" fill="#a5773c"/></svg>;
}
