"use client";
import victoryStyles from "@/components/game/Victory.module.css";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Clock,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  UserPlus,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import {
  AvatarPortrait,
  GameHud,
  RouteGuard,
} from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card, ProgressIndicator } from "@/components/ui";
import { LAB_EXPERIMENT_VERSION } from "@/engine/laboratoryExperiment";
import { useHydrated, useReturnToHome } from "@/hooks";
import { apiClient, audioService, leaderboardService } from "@/services";
import { useGameStore } from "@/stores";
import type { LeaderboardSnapshot } from "@/types";
import {
  formatDurationSeconds,
  formatScoreDisplay,
  getAchievementForScore,
} from "@/utils";

function ResultsContent() {
  const router = useRouter();
  const hydrated = useHydrated();
  const returnToHome = useReturnToHome();

  const finalResult = useGameStore((state) => state.finalResult);
  const sessionSource = useGameStore((state) => state.sessionSource);
  const classroom = useGameStore((state) => state.classroom);
  const library = useGameStore((state) => state.library);
  const corridor = useGameStore((state) => state.corridor);
  const laboratory = useGameStore((state) => state.laboratory);
  const userReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );
  const playAgainSameProfile = useGameStore(
    (state) => state.playAgainSameProfile,
  );
  const playAgainSameProfileAsync = useGameStore(
    (state) => state.playAgainSameProfileAsync,
  );
  const abandonAndResetAsync = useGameStore(
    (state) => state.abandonAndResetAsync,
  );

  const [animatedScore, setAnimatedScore] = useState<number>(0);
  const [serverSnapshot, setServerSnapshot] =
    useState<LeaderboardSnapshot | null>(null);
  const [replaying, setReplaying] = useState(false);

  const localSnapshot = useMemo(() => {
    if (!hydrated || !finalResult || sessionSource === "server") return null;
    return leaderboardService.getLeaderboard(finalResult.playerId, 50);
  }, [hydrated, finalResult, sessionSource]);

  const snapshot = sessionSource === "server" ? serverSnapshot : localSnapshot;

  const targetScore = finalResult?.totalScore ?? 0;

  useEffect(() => {
    if (!hydrated || !finalResult) return;
    if (userReducedMotion) {
      const id = window.setTimeout(() => setAnimatedScore(targetScore), 0);
      return () => window.clearTimeout(id);
    }

    const start = performance.now();
    const duration = 700;
    let frameId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setAnimatedScore(Math.round(targetScore * progress));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [hydrated, finalResult, targetScore, userReducedMotion]);

  useEffect(() => {
    if (!hydrated || !finalResult || sessionSource !== "server") return;

    let cancelled = false;
    apiClient
      .getLeaderboard(50, finalResult.playerId, finalResult.sessionId)
      .then((res) => {
        if (!cancelled) {
          setServerSnapshot(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerSnapshot(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, finalResult, sessionSource]);

  if (!finalResult) {
    return null;
  }

  const achievement = getAchievementForScore(finalResult.totalScore);
  const matchedEntry = snapshot?.topEntries.find(
    (e) =>
      (e.playerId && e.playerId === finalResult.playerId) ||
      (e.playerName === finalResult.playerName &&
        e.totalScore === finalResult.totalScore &&
        e.durationSeconds === finalResult.durationSeconds),
  );
  const resolvedRank = snapshot?.currentPlayerRank ?? matchedEntry?.rank ?? null;
  const rankDisplay =
    resolvedRank !== null && snapshot
      ? `Rank #${resolvedRank} of ${snapshot.totalPlayers}`
      : sessionSource === "server"
        ? "Global Ranking Recorded"
        : "Ranked Locally";

  const handlePlayAgain = async () => {
    if (replaying) return;
    audioService.playSfx("click");
    if (sessionSource === "server") {
      setReplaying(true);
      const res = await playAgainSameProfileAsync();
      setReplaying(false);
      if (res.ok) {
        router.push("/map");
      } else {
        router.push("/register");
      }
      return;
    }
    playAgainSameProfile();
    router.push("/map");
  };

  const handleChangeProfile = async () => {
    audioService.playSfx("click");
    await abandonAndResetAsync();
    router.push("/register");
  };

  return (
    <StageContainer className={victoryStyles.finalScene}
      backgroundImage="/images/victory/victory-final-complete.png" scrimVariant="subtle"
      showFog={false}
      header={
        <GameHud
          subtitle="Oakridge High • Escape Complete"
          showReturnToMapInSettings
          showReturnToMapButton
        />
      }
      mainClassName="items-center justify-center px-gutter-md sm:px-gutter-xl py-gutter-xl"
    >
      <div className={victoryStyles.finalSummary}>
        <FadeIn>
          <Card
            variant="elevated"
            padding="lg"
            data-testid="final-results-card"
            className="bg-surface-container/60 backdrop-blur-md border-gold/55 shadow-[0_0_56px_rgba(251,191,36,0.22)]"
          >
            {/* Header */}
            <header className="flex flex-col items-center text-center gap-gutter-sm">
              <Badge
                variant="gold"
                size="md"
                icon={<Award size={16} aria-hidden="true" />}
              >
                Achievement: {achievement.title}
              </Badge>

              <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-gold drop-shadow-[0_4px_20px_rgba(9,8,20,0.9)]">
                YOU ESCAPED!
              </h1>

              <p className="font-body text-body-md text-on-surface-variant max-w-xl">
                {achievement.description}
              </p>

              <div className="flex items-center gap-gutter-sm pt-1">
                <AvatarPortrait avatarId={finalResult.avatarId} size="md" />
                <span className="font-headline text-headline-sm text-on-surface">
                  {finalResult.playerName}
                </span>
              </div>
            </header>

            {/* Primary Metrics */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <div className="rounded-lg bg-surface-container-low border border-gold/45 p-gutter-md flex flex-col items-center text-center gap-1">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Final Score
                </span>
                <span
                  data-testid="results-total-score"
                  className="font-mono text-mono-lg text-gold tabular-nums"
                >
                  {formatScoreDisplay(animatedScore, 400)}
                </span>
              </div>

              <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col items-center text-center gap-1">
                <span className="font-label text-label-sm text-on-surface-variant uppercase flex items-center gap-1">
                  <Clock size={14} aria-hidden="true" /> Completion Time
                </span>
                <span
                  data-testid="results-duration"
                  className="font-mono text-mono-lg text-on-surface tabular-nums"
                >
                  {formatDurationSeconds(finalResult.durationSeconds)}
                </span>
              </div>

              <div className="rounded-lg bg-surface-container-low border border-primary/45 p-gutter-md flex flex-col items-center text-center gap-1">
                <span className="font-label text-label-sm text-on-surface-variant uppercase flex items-center gap-1">
                  <Trophy size={14} className="text-gold" aria-hidden="true" />{" "}
                  Local Ranking
                </span>
                <span
                  data-testid="results-local-rank"
                  className="font-mono text-mono-md text-on-primary-container tabular-nums"
                >
                  {rankDisplay}
                </span>
              </div>
            </section>

            {/* 100% Progress */}
            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md">
              <ProgressIndicator
                variant="bar"
                value={100}
                max={100}
                label="ROOMS ESCAPED: 4 / 4"
                showPercentage
              />
            </div>

            {/* Room-by-Room Breakdown */}
            <section className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                Room-by-Room Breakdown
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
                <div className="rounded-md bg-surface-container p-gutter-sm border border-outline-variant flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    1. Classroom
                  </span>
                  <span className="font-mono text-mono-md text-gold tabular-nums">
                    {finalResult.levelScores[1]} / 100
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Wrong: {classroom.wrongAnswers} • Hints:{" "}
                    {classroom.hintedIds.length}
                  </span>
                </div>

                <div className="rounded-md bg-surface-container p-gutter-sm border border-outline-variant flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    2. Library
                  </span>
                  <span className="font-mono text-mono-md text-gold tabular-nums">
                    {finalResult.levelScores[2]} / 100
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Wrong: {library.incorrectAttempts} • Timeouts:{" "}
                    {library.timeoutCount}
                  </span>
                </div>

                <div className="rounded-md bg-surface-container p-gutter-sm border border-outline-variant flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    3. Corridor
                  </span>
                  <span className="font-mono text-mono-md text-gold tabular-nums">
                    {finalResult.levelScores[3]} / 100
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Moves: {corridor.winningMoves ?? corridor.moves} • Traps:{" "}
                    {corridor.trapEncounters} • Fails: {corridor.failedAttempts}
                  </span>
                </div>

                <div className="rounded-md bg-surface-container p-gutter-sm border border-outline-variant flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    4. Science Lab
                  </span>
                  <span className="font-mono text-mono-md text-gold tabular-nums">
                    {finalResult.levelScores[4]} / 100
                  </span>
                  {finalResult.gameVersion !== LAB_EXPERIMENT_VERSION && (
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Rotations: {laboratory.winningRotations ?? laboratory.rotationsUsed}{" "}
                      • Fails: {laboratory.failedAttempts}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Footer Actions */}
            <footer className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    audioService.playSfx("click");
                    router.push("/leaderboard");
                  }}
                  leftIcon={<Trophy size={18} aria-hidden="true" />}
                >
                  View Leaderboard
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  disabled={replaying}
                  data-testid="play-again-btn"
                  onClick={() => void handlePlayAgain()}
                  leftIcon={<RotateCcw size={18} aria-hidden="true" />}
                >
                  {replaying ? "Starting..." : "Play Again"}
                </Button>

                <Button
                  type="button"
                  variant="utility"
                  size="lg"
                  onClick={returnToHome}
                  leftIcon={<Home size={18} aria-hidden="true" />}
                >
                  Return to Home
                </Button>
              </div>

              <button
                type="button"
                onClick={() => void handleChangeProfile()}
                className="self-center inline-flex items-center gap-1.5 min-h-[40px] px-gutter-md rounded-md font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                <UserPlus size={15} aria-hidden="true" />
                <span>Switch / Register New Student Profile</span>
              </button>

              <Button
                type="button"
                variant="gold"
                size="md"
                className="self-center"
                onClick={() => {
                  audioService.playSfx("click");
                  router.push("/dream");
                }}
                leftIcon={<Sparkles size={17} aria-hidden="true" />}
              >
                Enter the Dream
              </Button>
            </footer>
          </Card>
        </FadeIn>
      </div>
    </StageContainer>
  );
}

export default function ResultsPage() {
  return (
    <RouteGuard requireRegistration requireIntro requireFinalCompleted>
      <ResultsContent />
    </RouteGuard>
  );
}

