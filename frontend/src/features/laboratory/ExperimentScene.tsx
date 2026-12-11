"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import {
  ArrowLeft, ArrowRight, Bolt, Check, Clock, FlaskConical, Lightbulb, LockKeyhole, Pause,
  Power, ScanLine, Volume2, VolumeX,
} from "lucide-react";
import { LabPassageOverlay } from "./LabPassage";
import { LevelCompletion } from "@/components/game/LevelCompletion";
import { SettingsOverlay } from "@/components/game/SettingsOverlay";
import {
  experimentFor, inspectCircuit, labHints, labScore, labStages, replayLabExperiment, traceOptics,
  type ExperimentAction, type LabStage,
} from "@/engine/laboratoryExperiment";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import { formatDurationSeconds, getCompletionPercentage } from "@/utils";
import { ChemistryBench, CircuitBoard, OpticsBoard, labArt } from "./ExperimentBoards";
import styles from "./Experiment.module.css";

const stations = {
  circuit: {
    title: "Electrical Control", task: "Restore the circuit", icon: Bolt, submit: "Throw power-test switch",
    instructions: "Rotate the brass tiles to form one closed loop. Route power through the relay and reactor, then return to the other source terminal.",
    failure: "The loop is open or skips the relay. Follow both leads back to the source.",
    success: "Power restored. The chemistry station is online.",
  },
  chemistry: {
    title: "Chemistry Workbench", task: "Stabilise the reactor", icon: FlaskConical, submit: "Activate mixer",
    instructions: "Read the formula, select a bottle and measure each essence in whole millilitres. The mixer tests all four quantities together.",
    failure: "The mixture released purple vapour. Check all the notebook's constraints.",
    success: "Solution transferred. The stable reactor has powered the optical interlock.",
  },
  optics: {
    title: "Laser Security", task: "Override the interlock", icon: ScanLine, submit: "Engage security override",
    instructions: "Turn the mirrors until all three sensors show linked. The bolted reflector stays fixed.",
    failure: "Override refused. All three matching sensors must receive a beam at once.",
    success: "All sensors linked. The security locks are disengaging.",
  },
} as const;

const particles = Array.from({ length: 22 }, (_, i) => ({
  left: `${8 + (i * 43) % 85}%`, top: `${17 + (i * 19) % 69}%`,
  animationDelay: `${-(i % 11) * .67}s`, animationDuration: `${5 + (i % 6)}s`,
}));

function LaboratoryArtwork() {
  return (
    <div className={styles.scenery} aria-hidden="true">
      <div className={styles.roomArt} />
      <div className={styles.opticsGlass} />
      <div className={styles.reactorColor} />
      <div className={styles.reactorAura} />
      <div className={styles.reactorRing} />
      <svg className={styles.powerFlow} viewBox="0 0 100 56.28" preserveAspectRatio="none">
        <path d="M 12 22 L 26 21 L 32 15 L 37 15 L 42 16 L 49 13" />
        <path d="M 72 34 L 64 32 L 60 27 L 58 18 L 53 15 L 49 13" />
        <path d="M 49 13 L 61 10 L 67 10 L 68 8 L 77 8 L 85 11 L 92 19" />
        <path className={styles.arc} d="M 38 15 L 41 16 L 43 14.6 L 46 16 L 49 13 L 52 14.8 L 56 15 L 58 14 L 61 16" />
      </svg>
      <span className={styles.coil} /><span className={styles.coilRight} />
      <span className={styles.instrument} /><span className={styles.flaskGlow} />
      <div className={styles.doorGlow} />
      {particles.map((position, i) => <i key={i} className={styles.particle} style={position} />)}
    </div>
  );
}

export function ExperimentScene() {
  const router = useRouter();

  const save = useGameStore(state => state.labExperiment);
  const enter = useGameStore(state => state.enterLabExperiment);
  const dispatch = useGameStore(state => state.dispatchLabExperiment);
  const synced = useGameStore(state => state.completedLevels.includes(4));
  const completedLevels = useGameStore(state => state.completedLevels);
  const savedScore = useGameStore(state => state.levelScores[4]);
  const totalScore = useGameStore(state => state.totalScore);
  const syncStatus = useGameStore(state => state.levelSyncStatus[4]);
  const syncError = useGameStore(state => state.levelSyncErrors[4]);
  const sync = useGameStore(state => state.syncLevelCompletionAction);
  const sound = useGameStore(state => state.soundPreferences);
  const toggleMusic = useGameStore(state => state.toggleMusic);
  const toggleSfx = useGameStore(state => state.toggleSfx);
  const toggleMotion = useGameStore(state => state.toggleReducedMotion);
  const reset = useGameStore(state => state.abandonAndResetAsync);
  const reduced = Boolean(useReducedMotion() || sound.reducedMotion);
  const [station, setStation] = useState<LabStage | null>(null);
  const [settings, setSettings] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [reaction, setReaction] = useState<'idle' | 'mixing' | 'wrong' | 'solved'>('idle');
  const [tested, setTested] = useState(false);
  const [message, setMessage] = useState("");
  const [exiting, setExiting] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const close = useRef<HTMLButtonElement>(null);
  const pauseButton = useRef<HTMLButtonElement>(null);
  const hotspots = useRef<Partial<Record<LabStage, HTMLButtonElement | null>>>({});
  const heading = useRef<HTMLHeadingElement>(null);

  const puzzle = save ? experimentFor(save.seed) : null;
  const progress = puzzle && save ? replayLabExperiment(puzzle, save.events) : null;
  const stage = synced ? 3 : progress?.stage ?? 0;
  const active = labStages[stage];
  const finished = stage === 3;
  const score = synced ? savedScore : progress ? labScore(progress) : 100;
  const elapsed = save ? Math.max(0, Math.floor(((save.completedAt ?? now) - save.startedAt) / 1000)) : 0;
  const mistakes = progress?.mistakes ?? 0;
  const hintsUsed = progress?.hints.reduce((total, count) => total + count, 0) ?? 0;
  const leave = useCallback(() => {
    setExiting(false);
    setShowCompletion(true);
  }, []);

  useEffect(() => {
    enter();
    preload(`${labArt}/blank-notebook.png`, { as: "image" });
    for (const asset of ["potion-violet", "potion-blue", "potion-gold", "potion-green", "empty-cylinder", "empty-beaker"]) {
      preload(`${labArt}/sprites/${asset}.png`, { as: "image" });
    }
    preload(`${labArt}/final-gate-closed.png`, { as: "image" });
  }, [enter]);
  useEffect(() => {
    if (!finished || synced || syncStatus !== "idle") return;
    void sync(4);
  }, [finished, synced, syncStatus, sync]);
  useEffect(() => {
    if (finished) return;
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, [finished]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (station) close.current?.focus({ preventScroll: true });
    else if (finished) heading.current?.focus({ preventScroll: true });
  }, [station, finished]);

  if (showCompletion) return (
    <LevelCompletion completedLevel={4} roomTitle="Science Lab Escaped!"
      roomBadge="Room 4 of 4 Cleared" subtitle="You disabled the security system and opened the way to the Main Gate."
      pointsEarned={score} primaryPenaltyLabel="Incorrect Submissions" wrongAnswersCount={mistakes}
      wrongAnswerDeduction={mistakes * 5} hintsUsedCount={hintsUsed} hintDeduction={hintsUsed * 5}
      completionTimeFormatted={formatDurationSeconds(elapsed)} totalScore={synced ? totalScore : totalScore + score}
      progressPercent={getCompletionPercentage(synced ? completedLevels : [...completedLevels, 4])}
      nextRoomUnlockedLabel="The Main Gate is open. Continue to make your final escape."
      rewardBadgeText="Laboratory security disabled." isReviewMode={synced} syncStatus={syncStatus}
      syncError={syncError} onRetrySync={() => void sync(4)}
      onContinueAdventure={() => router.push("/escape")} onReturnToMap={() => router.push("/map")} />
  );

  function openStation(next: LabStage) {
    if (next !== active) return;
    audioService.playSfx(next === "optics" ? "illuminate" : "click");
    setStation(next);
    setTested(false);
    setReaction("idle");
    setMessage("");
  }

  function dismissStation() {
    if (reaction === "mixing" || reaction === "solved") return;
    setStation(null);
    window.requestAnimationFrame(() => { if (station) hotspots.current[station]?.focus(); });
  }

  function edit(action: ExperimentAction) {
    if (!puzzle || !save || reaction === "mixing" || reaction === "solved") return false;
    const before = action.type === "rotate-mirror" ? traceOptics(puzzle.optics, save.optics).active.size : 0;
    if (!dispatch(action)) return false;
    if (action.type === "rotate-circuit") {
      audioService.playSfx("rotate");
      setTested(false);
    } else if (action.type === "rotate-mirror") {
      const latest = useGameStore.getState().labExperiment;
      const lit = latest && traceOptics(puzzle.optics, latest.optics).active.size > before;
      audioService.playSfx(lit ? "illuminate" : "rotate");
    }
    setReaction("idle");
    setMessage("");
    return true;
  }

  function test() {
    if (!station || station !== active || reaction === "mixing") return;
    const submit = () => {
      const solved = dispatch({ type: "test" });
      setReaction(solved ? "solved" : "wrong");
      setTested(true);
      const short = station === "circuit" && puzzle && save && inspectCircuit(puzzle.circuit, save.circuit).short;
      setMessage(solved ? stations[station].success : short
        ? "Short circuit detected. Isolate the bypass or branching wires. −5 points."
        : `${stations[station].failure} −5 points.`);
      audioService.playSfx(solved ? (station === "optics" ? "unlock" : "correct") : "error");
      if (solved) {
        timer.current = window.setTimeout(() => {
          setReaction("idle");
          setStation(null);
          window.requestAnimationFrame(() => {
            const next = labStages[stage + 1];
            if (next) hotspots.current[next]?.focus();
            else heading.current?.focus({ preventScroll: true });
          });
        }, reduced ? 200 : 1050);
      }
    };
    if (station === "chemistry" && !reduced) {
      setReaction("mixing");
      setMessage("Transferring the measured essences…");
      audioService.playSfx("select");
      timer.current = window.setTimeout(submit, 780);
    } else {
      audioService.playSfx("click");
      submit();
    }
  }

  const hintCount = progress?.hints[station ? labStages.indexOf(station) : stage] ?? 0;
  const stationDetails = station ? stations[station] : null;

  return (
    <main className={styles.lab} data-view={station ?? (finished ? "finale" : "hub")}
      data-stage={stage} data-reduced={reduced} data-paused={settings} data-exiting={exiting}
      onKeyDown={event => { if (event.key === "Escape" && station && !settings) dismissStation(); }}>
      <LaboratoryArtwork />
      <div aria-hidden="true" className={styles.fog} />
      <div className={styles.vignette} />
      <header className={styles.hud} inert={settings || exiting}>
        <div className={styles.hudTitle}><span>Oakridge High · Room 4</span><strong>The Final Experiment</strong></div>
        <div className={styles.telemetry}>
          <span className={styles.score} aria-live="polite">{score} <small>/ 100</small></span>
          <span className={styles.time} aria-label="Elapsed time"><Clock size={15} />
            {`${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`}
          </span>
          <button type="button" aria-label={sound.musicEnabled || sound.sfxEnabled ? "Mute audio" : "Unmute audio"}
            onClick={() => {
              const enabled = sound.musicEnabled || sound.sfxEnabled;
              if (sound.musicEnabled === enabled) toggleMusic();
              if (sound.sfxEnabled === enabled) toggleSfx();
            }}>{sound.musicEnabled || sound.sfxEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
          <button type="button" ref={pauseButton} aria-label="Pause laboratory" disabled={reaction === "mixing" || reaction === "solved"}
            onClick={() => setSettings(true)}><Pause size={18} /></button>
        </div>
      </header>

      {!station && (
        <section className={styles.hub} aria-label="Laboratory stations" inert={settings || exiting}>
          <div className={styles.hotspots}>
            {labStages.map((item, i) => {
              const Icon = stations[item].icon;
              return <button key={item} type="button" ref={node => { hotspots.current[item] = node; }}
                className={styles.hotspot} data-station={item} data-status={i < stage ? "done" : i === stage ? "active" : "locked"}
                disabled={i !== stage || !save} onClick={() => openStation(item)}>
                <span className={styles.hotspotIcon}>{i < stage ? <Check size={20} /> : i === stage ? <Icon size={20} /> : <LockKeyhole size={17} />}</span>
                <span><strong>{stations[item].title}</strong><small>{i < stage ? "Complete" : i === stage ? "Inspect station" : "Offline"}</small></span>
              </button>;
            })}
          </div>
          <div className={styles.objective}>
            <div className={styles.reactorStatus} role="status">
              <span />{stage === 0 ? "Reactor unstable" : stage === 1 ? "Power restored" : stage === 2 ? "Reactor stabilised" : "Security offline"}
            </div>
            <h1 ref={heading} tabIndex={-1}>{finished ? "THE WAY OUT IS OPEN" : "The Laboratory"}</h1>
            <p>{finished ? "SECURITY SYSTEM DISABLED. THE WAY OUT IS OPEN."
              : stage === 0 ? "The reactor is keeping the school locked. Restore its power to reach the security system."
              : stage === 1 ? "The reactor is online. Prepare a stabilising solution at the workbench."
              : "The reactor is stable. Link all three optical sensors to release the exit."}</p>
            {finished && <div className={styles.exitControls}>
              {syncStatus === "error" && <p role="alert">{syncError}</p>}
              {syncStatus === "error" && <button type="button" onClick={() => void sync(4)}>Retry security confirmation</button>}
              <button type="button" data-testid="laboratory-exit" disabled={exiting} onClick={() => {
                  setExiting(true);
                }}>{exiting ? "Opening laboratory exit…" : "Open laboratory exit"} <ArrowRight size={19} /></button>
            </div>}
          </div>
        </section>
      )}

      {station && stationDetails && puzzle && save && (
        <section className={styles.station} aria-label={stationDetails.title} inert={settings}>
          <div className={styles.stationInner} data-station={station}>
            <div className={styles.stationHead}>
              <button className={styles.back} ref={close} type="button" onClick={dismissStation}
                disabled={reaction === "mixing" || reaction === "solved"}><ArrowLeft size={18} /> Laboratory</button>
              <span><stationDetails.icon size={20} /> {stationDetails.title}</span>
            </div>
            <div className={styles.stationBody}>
              {station === "circuit" && <CircuitBoard board={puzzle.circuit} angles={save.circuit} testing={tested}
                rotate={index => edit({ type: "rotate-circuit", index })} />}
              {station === "chemistry" && <ChemistryBench recipe={puzzle.chemistry} quantities={save.quantities}
                layers={save.potionLayers} reaction={reaction} reduced={reduced}
                measure={(index, quantity) => edit({ type: "measure", index, quantity })}
                reset={() => edit({ type: "reset-mixture" })} />}
              {station === "optics" && <OpticsBoard board={puzzle.optics} angles={save.optics}
                rotate={index => edit({ type: "rotate-mirror", index })} />}
              <aside className={styles.console}>
                <h1>{stationDetails.task}</h1>
                <p>{stationDetails.instructions}</p>
                <button type="button" className={styles.switch} data-testid={`lab-submit-${station}`}
                  disabled={active !== station || reaction === "mixing" || reaction === "solved"} onClick={test}>
                  <Power size={22} /> {stationDetails.submit}
                </button>
                <p role="status" className={styles.feedback} data-reaction={reaction}>{message || "Station awaiting input."}</p>
                <button className={styles.hint} type="button" onClick={() => {
                  if (dispatch({ type: "hint" })) audioService.playSfx("hint");
                }} disabled={hintCount >= labHints[station].length || reaction === "mixing" || station !== active}>
                  <Lightbulb size={17} /> {hintCount >= labHints[station].length ? "All hints revealed" : "Reveal hint · −5 points"}
                </button>
                {hintCount > 0 && <ol className={styles.hintText} aria-live="polite">
                  {labHints[station].slice(0, hintCount).map(hint => <li key={hint}>{hint}</li>)}
                </ol>}
              </aside>
            </div>
          </div>
        </section>
      )}

      {exiting && <LabPassageOverlay kind="laboratory-exit" reduced={reduced} onFinish={leave} />}

      <SettingsOverlay open={settings} onClose={() => { setSettings(false); window.requestAnimationFrame(() => pauseButton.current?.focus()); }}
        musicEnabled={sound.musicEnabled} sfxEnabled={sound.sfxEnabled} reducedMotion={sound.reducedMotion}
        onToggleMusic={toggleMusic} onToggleSfx={toggleSfx} onToggleReducedMotion={toggleMotion}
        onReturnHome={() => router.push("/")} onReturnToMap={() => router.push("/map")}
        onRestartGame={() => { void reset().then(() => router.push("/")); }} />
    </main>
  );
}
