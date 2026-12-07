"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  DoorOpen,
  SkipForward,
  Sparkles,
  Sun,
} from "lucide-react";
import { GameHud, RouteGuard } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card } from "@/components/ui";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";

interface EscapeSceneStep {
  number: number;
  badge: string;
  title: string;
  description: string;
  gateOpen: boolean;
  dawn: boolean;
}

const ESCAPE_SCENES: readonly EscapeSceneStep[] = [
  {
    number: 1,
    badge: "Scene 1 • Security Offline",
    title: "The Science Laboratory Security System Shuts Down",
    description:
      "The target sensor hums with emerald light as high-voltage relays power down across Oakridge High.",
    gateOpen: false,
    dawn: false,
  },
  {
    number: 2,
    badge: "Scene 2 • Hallway Awakening",
    title: "The Haunted School Lights Flicker",
    description:
      "Fluorescent tubes buzz to life down the empty corridors as the heavy iron bolts on the main exit slide back.",
    gateOpen: false,
    dawn: false,
  },
  {
    number: 3,
    badge: "Scene 3 • Sprint to Freedom",
    title: "You Dash Toward the Main School Entrance",
    description:
      "Clutching the Classroom Key, Library Pass, and Security Key, you race past the silent lockers toward the foyer.",
    gateOpen: false,
    dawn: false,
  },
  {
    number: 4,
    badge: "Scene 4 • The Gates Part",
    title: "The Main School Gates Slowly Open",
    description:
      "With a deep metallic groan, the midnight lockdown yields—and crisp morning air pours into the hall.",
    gateOpen: true,
    dawn: true,
  },
  {
    number: 5,
    badge: "Scene 5 • Dawn",
    title: "YOU ESCAPED!",
    description:
      "Four rooms. Four challenges. One extraordinary escape. You survived the midnight detention and stepped into the morning light.",
    gateOpen: true,
    dawn: true,
  },
];

function EscapeSequenceContent() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const userReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );
  const finalizeServerEscapeAction = useGameStore(
    (state) => state.finalizeServerEscapeAction,
  );
  const finalizationSyncStatus = useGameStore(
    (state) => state.finalizationSyncStatus,
  );
  const finalizationError = useGameStore((state) => state.finalizationError);

  const [sceneIndex, setSceneIndex] = useState(0);
  const disableMotion = Boolean(prefersReduced || userReducedMotion);
  const activeScene = ESCAPE_SCENES[sceneIndex];
  const isFinalScene = sceneIndex === ESCAPE_SCENES.length - 1;

  // Auto-advance scenes smoothly (3.2s per scene unless skipped or final scene reached)
  useEffect(() => {
    if (isFinalScene) {
      void finalizeServerEscapeAction();
      audioService.playSfx("victory");
      return;
    }

    const timer = window.setTimeout(() => {
      setSceneIndex((prev) => Math.min(ESCAPE_SCENES.length - 1, prev + 1));
    }, disableMotion ? 2200 : 3200);

    return () => window.clearTimeout(timer);
  }, [isFinalScene, disableMotion, finalizeServerEscapeAction]);

  const handleSkipOrFinish = useCallback(async () => {
    audioService.playSfx("victory");
    const res = await finalizeServerEscapeAction();
    if (res.ok) {
      router.push("/results");
    }
  }, [finalizeServerEscapeAction, router]);

  const handleSkipToFinal = useCallback(() => {
    audioService.playSfx("unlock");
    void finalizeServerEscapeAction();
    setSceneIndex(ESCAPE_SCENES.length - 1);
  }, [finalizeServerEscapeAction]);

  return (
    <StageContainer
      scrimVariant="subtle"
      showFog={false}
      header={
        <GameHud
          subtitle="Main School Gate • Final Escape"
          showReturnToMapInSettings
          showReturnToMapButton
        />
      }
      mainClassName="relative flex-1 items-center justify-center px-gutter-md sm:px-gutter-xl py-gutter-xl overflow-hidden"
    >
      {/* Dynamic Midnight -> Dawn Sky Transition */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 transition-all duration-1000 pointer-events-none ${
          activeScene.dawn
            ? "bg-gradient-to-b from-[#3B2606]/70 via-[#1E1438]/75 to-surface"
            : "bg-gradient-to-b from-surface via-surface-container-low/80 to-surface"
        }`}
      />

      {/* Subtle Dawn Spark Particles */}
      {activeScene.dawn && !disableMotion && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <span className="spark absolute top-20 left-1/4 w-2 h-2 rounded-full bg-gold" />
          <span className="spark absolute top-32 right-1/4 w-2.5 h-2.5 rounded-full bg-primary" />
          <span className="spark absolute bottom-24 left-1/3 w-2 h-2 rounded-full bg-gold" />
        </div>
      )}

      <Card
        variant="elevated"
        padding="lg"
        className={`relative z-10 w-full max-w-2xl transition-colors duration-700 ${
          activeScene.dawn
            ? "border-gold/60 shadow-[0_0_56px_rgba(251,191,36,0.24)]"
            : "border-primary/45 shadow-[0_0_40px_rgba(168,85,247,0.22)]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <Badge
            variant={activeScene.dawn ? "gold" : "primary"}
            size="sm"
            icon={
              activeScene.dawn ? (
                <Sun size={14} aria-hidden="true" />
              ) : (
                <Sparkles size={14} aria-hidden="true" />
              )
            }
          >
            {activeScene.badge}
          </Badge>

          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {activeScene.number} / {ESCAPE_SCENES.length}
          </span>
        </div>

        {/* Animated School Gate Visual */}
        <div className="relative h-44 sm:h-52 rounded-xl bg-surface-container-low border border-outline-variant overflow-hidden flex items-center justify-center">
          <div
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-700 ${
              activeScene.dawn ? "opacity-100" : "opacity-25"
            }`}
            style={{
              background:
                "radial-gradient(circle at 50% 45%, rgba(251,191,36,0.38), rgba(9,8,20,0) 70%)",
            }}
          />

          {/* Left & Right Gate Leaves */}
          <motion.div
            animate={
              disableMotion
                ? undefined
                : { x: activeScene.gateOpen ? -76 : 0 }
            }
            style={
              disableMotion && activeScene.gateOpen
                ? { transform: "translateX(-76px)" }
                : undefined
            }
            transition={{ duration: 0.9, ease: "easeInOut" }}
            className="w-20 h-36 rounded-l-md bg-surface-container border-2 border-outline flex items-center justify-center z-10"
          >
            <div className="w-1 h-28 bg-outline-variant rounded-full" />
          </motion.div>

          <div className="absolute z-0 flex flex-col items-center justify-center text-gold">
            <DoorOpen size={42} aria-hidden="true" />
          </div>

          <motion.div
            animate={
              disableMotion
                ? undefined
                : { x: activeScene.gateOpen ? 76 : 0 }
            }
            style={
              disableMotion && activeScene.gateOpen
                ? { transform: "translateX(76px)" }
                : undefined
            }
            transition={{ duration: 0.9, ease: "easeInOut" }}
            className="w-20 h-36 rounded-r-md bg-surface-container border-2 border-outline flex items-center justify-center z-10"
          >
            <div className="w-1 h-28 bg-outline-variant rounded-full" />
          </motion.div>
        </div>

        {/* Scene Narrative */}
        <div className="flex flex-col items-center text-center gap-gutter-sm">
          <h1
            className={`font-display ${
              isFinalScene
                ? "text-display-lg-mobile sm:text-display-lg text-gold"
                : "text-display-md-mobile sm:text-display-md text-on-surface"
            }`}
          >
            {activeScene.title}
          </h1>
          <p className="font-body text-body-md sm:text-body-lg text-on-surface-variant max-w-xl">
            {activeScene.description}
          </p>
        </div>

        {/* Progress Dots */}
        <div
          aria-label="Escape scene progress"
          className="flex items-center justify-center gap-2"
        >
          {ESCAPE_SCENES.map((s, idx) => (
            <button
              key={s.number}
              type="button"
              onClick={() => setSceneIndex(idx)}
              aria-label={`Jump to scene ${s.number}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                idx === sceneIndex
                  ? "w-8 bg-gold"
                  : idx < sceneIndex
                    ? "w-2.5 bg-primary"
                    : "w-2.5 bg-surface-container-high"
              }`}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <footer className="pt-gutter-sm border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          {!isFinalScene ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                data-testid="skip-escape-btn"
                onClick={handleSkipToFinal}
                leftIcon={<SkipForward size={18} aria-hidden="true" />}
              >
                Skip Animation
              </Button>

              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() =>
                  setSceneIndex((prev) =>
                    Math.min(ESCAPE_SCENES.length - 1, prev + 1),
                  )
                }
                rightIcon={<ArrowRight size={18} aria-hidden="true" />}
              >
                Next Scene
              </Button>
            </>
          ) : (
            <div className="w-full flex flex-col gap-gutter-sm">
              {finalizationSyncStatus === "error" && (
                <div
                  role="alert"
                  className="rounded-lg bg-danger-container/50 border border-danger/50 px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-sm text-on-danger-container">
                    {finalizationError ??
                      "Failed to save your final escape on the server."}
                  </span>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => void finalizeServerEscapeAction()}
                  >
                    Retry Finalization
                  </Button>
                </div>
              )}

              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                disabled={
                  finalizationSyncStatus === "submitting" ||
                  finalizationSyncStatus === "error"
                }
                data-testid="continue-to-results-btn"
                onClick={() => void handleSkipOrFinish()}
                rightIcon={<ArrowRight size={18} aria-hidden="true" />}
              >
                {finalizationSyncStatus === "submitting"
                  ? "Finalizing Escape..."
                  : "Continue to Results"}
              </Button>
            </div>
          )}
        </footer>
      </Card>
    </StageContainer>
  );
}

export default function FinalEscapePage() {
  return (
    <RouteGuard requireRegistration requireIntro requireAllLevelsCompleted>
      <EscapeSequenceContent />
    </RouteGuard>
  );
}
