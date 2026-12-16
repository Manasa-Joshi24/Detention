"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { Crown, Home, RotateCcw, UserPlus } from "lucide-react";
import { RouteGuard } from "@/components/game";
import { LEVEL_METADATA_LIST, MAX_TOTAL_SCORE } from "@/data";
import { LAB_EXPERIMENT_VERSION } from "@/engine/laboratoryExperiment";
import { RESULTS_BACKGROUND } from "@/features/ending/finalEscapeSequence";
import { AchievementMedal } from "@/features/results/AchievementMedal";
import { CinematicActionButton } from "@/features/results/CinematicActionButton";
import { FinalResultsHeader } from "@/features/results/FinalResultsHeader";
import { GameSummaryPanel } from "@/features/results/GameSummaryPanel";
import { LevelScorePanel, type LevelScoreRow } from "@/features/results/LevelScorePanel";
import { ResultsAtmosphere } from "@/features/results/ResultsAtmosphere";
import { ResultsSvgDefs } from "@/features/results/ResultsSvgDefs";
import { ResultsTopBar } from "@/features/results/ResultsTopBar";
import { VictoryRankBadge } from "@/features/results/VictoryRankBadge";
import { VictoryScoreShield } from "@/features/results/VictoryScoreShield";
import { countPerfectRooms, resolveRankState } from "@/features/results/resultsPresentation";
import { useResultsParallax } from "@/features/results/useResultsParallax";
import styles from "@/features/results/FinalResults.module.css";
import { useHydrated, useReturnToHome } from "@/hooks";
import { apiClient, audioService, leaderboardService } from "@/services";
import { useGameStore } from "@/stores";
import type { LeaderboardSnapshot, LevelId } from "@/types";
import { formatDurationSeconds, getAchievementForScore } from "@/utils";

/** A server leaderboard answer for one session; a null snapshot means the request failed. */
type ServerRanking = { sessionId: string; snapshot: LeaderboardSnapshot | null };

function ResultsContent() {
  const router = useRouter();
  const hydrated = useHydrated();
  const returnToHome = useReturnToHome();
  const sceneRef = useRef<HTMLDivElement>(null);

  const finalResult = useGameStore((state) => state.finalResult);
  const sessionSource = useGameStore((state) => state.sessionSource);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const classroom = useGameStore((state) => state.classroom);
  const library = useGameStore((state) => state.library);
  const corridor = useGameStore((state) => state.corridor);
  const hunt = useGameStore((state) => state.corridorHunt.snapshot);
  const laboratory = useGameStore((state) => state.laboratory);
  const userReducedMotion = useGameStore((state) => state.soundPreferences.reducedMotion);
  const playAgainSameProfile = useGameStore((state) => state.playAgainSameProfile);
  const playAgainSameProfileAsync = useGameStore((state) => state.playAgainSameProfileAsync);
  const abandonAndResetAsync = useGameStore((state) => state.abandonAndResetAsync);

  const systemReducedMotion = useReducedMotion();
  const reduced = Boolean(userReducedMotion || systemReducedMotion);
  const [serverRanking, setServerRanking] = useState<ServerRanking | null>(null);
  const [replaying, setReplaying] = useState(false);

  useResultsParallax(sceneRef, !reduced && Boolean(finalResult));

  const localSnapshot = useMemo(() => {
    if (!hydrated || !finalResult || sessionSource === "server") return null;
    return leaderboardService.getLeaderboard(finalResult.playerId, 50);
  }, [hydrated, finalResult, sessionSource]);

  useEffect(() => {
    if (!hydrated || !finalResult || sessionSource !== "server") return;

    const controller = new AbortController();
    const { sessionId } = finalResult;
    apiClient
      .getLeaderboard(1, finalResult.playerId, sessionId, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setServerRanking({ sessionId, snapshot: res });
      })
      .catch(() => {
        if (!controller.signal.aborted) setServerRanking({ sessionId, snapshot: null });
      });

    return () => controller.abort();
  }, [hydrated, finalResult, sessionSource]);

  if (!finalResult) {
    return null;
  }

  const achievement = getAchievementForScore(finalResult.totalScore);
  const serverAnswer = serverRanking?.sessionId === finalResult.sessionId ? serverRanking : null;
  const rankState = sessionSource === "server"
    ? resolveRankState("global", serverAnswer?.snapshot ?? null, serverAnswer !== null && serverAnswer.snapshot === null)
    : resolveRankState("local", localSnapshot, false);

  // The same per-room details the previous scoreboard listed.
  const levelDetails: Record<LevelId, string | null> = {
    1: `Wrong: ${classroom.wrongAnswers} • Hints: ${classroom.hintedIds.length}`,
    2: `Wrong: ${library.incorrectAttempts} • Timeouts: ${library.timeoutCount}`,
    // Monster's Hunt runs keep their penalties in the hunt snapshot; older maze runs use the legacy fields.
    3: hunt
      ? `Traps: ${hunt.traps} • Captures: ${hunt.captures} • Hints: ${Number(hunt.hintedBefore) + Number(hunt.hintedAfter)}`
      : finalResult.gameVersion === LAB_EXPERIMENT_VERSION
        ? null
        : `Moves: ${corridor.winningMoves ?? corridor.moves} • Traps: ${corridor.trapEncounters} • Fails: ${corridor.failedAttempts}`,
    4: finalResult.gameVersion !== LAB_EXPERIMENT_VERSION
      ? `Rotations: ${laboratory.winningRotations ?? laboratory.rotationsUsed} • Fails: ${laboratory.failedAttempts}`
      : null,
  };
  const levels: LevelScoreRow[] = LEVEL_METADATA_LIST.map((meta) => ({
    id: meta.id,
    name: meta.shortName,
    score: finalResult.levelScores[meta.id],
    max: meta.maxScore,
    detail: levelDetails[meta.id],
  }));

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
    <div ref={sceneRef} className={styles.scene} data-reduced={reduced ? "true" : "false"}>
      <ResultsSvgDefs />
      <ResultsAtmosphere image={RESULTS_BACKGROUND} />
      <ResultsTopBar playerName={finalResult.playerName} avatarId={finalResult.avatarId} />

      <main className={styles.stage} data-testid="final-results-card" aria-labelledby="results-title">
        <FinalResultsHeader />

        <div className={styles.center}>
          <div className={styles.shieldSlot}>
            <VictoryScoreShield score={finalResult.totalScore} max={MAX_TOTAL_SCORE} reduced={reduced} />
          </div>
          <VictoryRankBadge state={rankState} />
        </div>

        <div className={styles.levelsSlot}>
          <LevelScorePanel levels={levels} />
        </div>

        <div className={styles.side}>
          <GameSummaryPanel
            duration={formatDurationSeconds(finalResult.durationSeconds)}
            roomsEscaped={Math.min(completedLevels.length, LEVEL_METADATA_LIST.length)}
            roomCount={LEVEL_METADATA_LIST.length}
            perfectRooms={countPerfectRooms(finalResult.levelScores)}
          />
          <AchievementMedal achievement={achievement} />
        </div>

        <nav className={styles.actions} aria-label="After the escape">
          <div className={styles.actionRow}>
            <CinematicActionButton
              data-testid="play-again-btn"
              disabled={replaying}
              onClick={() => void handlePlayAgain()}
              icon={<RotateCcw />}
            >
              {replaying ? "Starting..." : "Play Again"}
            </CinematicActionButton>
            <CinematicActionButton
              variant="primary"
              onClick={() => {
                audioService.playSfx("click");
                router.push("/leaderboard");
              }}
              icon={<Crown />}
            >
              View Leaderboard
            </CinematicActionButton>
            <CinematicActionButton aria-label="Return to Home" onClick={returnToHome} icon={<Home />}>
              Home
            </CinematicActionButton>
          </div>
          <div className={styles.actionRow}>
            <button type="button" className={styles.switchProfile} onClick={() => void handleChangeProfile()}>
              <UserPlus size={15} aria-hidden="true" />
              <span>Switch / Register New Student Profile</span>
            </button>
          </div>
        </nav>
      </main>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <RouteGuard requireRegistration requireIntro requireFinalCompleted>
      <ResultsContent />
    </RouteGuard>
  );
}
