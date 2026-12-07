"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Home,
  Info,
  RotateCcw,
  Trophy,
  UserPlus,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import { AvatarPortrait, ConfirmationModal } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card } from "@/components/ui";
import { useHydrated } from "@/hooks";
import { apiClient, ApiClientError, audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { LeaderboardSnapshot, RankedLeaderboardEntry } from "@/types";
import {
  formatDurationSeconds,
  formatScoreDisplay,
  hasActiveUnfinishedSession,
} from "@/utils";

export default function LeaderboardPage() {
  const router = useRouter();
  const hydrated = useHydrated();

  const sessionId = useGameStore((state) => state.sessionId);
  const playerId = useGameStore((state) => state.playerId);
  const playerName = useGameStore((state) => state.playerName);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const sessionSource = useGameStore((state) => state.sessionSource);
  const finalResult = useGameStore((state) => state.finalResult);
  const playAgainSameProfile = useGameStore(
    (state) => state.playAgainSameProfile,
  );
  const playAgainSameProfileAsync = useGameStore(
    (state) => state.playAgainSameProfileAsync,
  );
  const abandonAndResetAsync = useGameStore(
    (state) => state.abandonAndResetAsync,
  );

  const [confirmNewGameOpen, setConfirmNewGameOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<LeaderboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiClient.getLeaderboard(50, playerId, sessionId);
      setSnapshot(data);
    } catch (err) {
      const msg =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Unable to load Global Leaderboard.";
      setLoadError(msg);
      setSnapshot(null);
    } finally {
      setLoading(false);
    }
  }, [playerId, sessionId]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    apiClient
      .getLeaderboard(50, playerId, sessionId)
      .then((data) => {
        if (!cancelled) {
          setSnapshot(data);
          setLoadError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg =
            err instanceof ApiClientError || err instanceof Error
              ? err.message
              : "Unable to load Global Leaderboard.";
          setLoadError(msg);
          setSnapshot(null);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, playerId, sessionId]);

  const hasUnfinished =
    hydrated &&
    hasActiveUnfinishedSession({
      sessionId,
      playerName,
      gameStatus,
    });

  const handlePlayAgain = async () => {
    if (replaying) return;
    audioService.playSfx("click");
    if (hasUnfinished) {
      setConfirmNewGameOpen(true);
      return;
    }
    if (playerName.trim().length >= 2) {
      if (sessionSource === "server" && playerId) {
        setReplaying(true);
        const res = await playAgainSameProfileAsync();
        setReplaying(false);
        router.push(res.ok ? "/map" : "/register");
        return;
      }
      playAgainSameProfile();
      router.push("/map");
    } else {
      router.push("/register");
    }
  };

  const topEntries = snapshot?.topEntries ?? [];
  const first = topEntries[0] ?? null;
  const second = topEntries[1] ?? null;
  const third = topEntries[2] ?? null;

  const isCurrentPlayer = (entry: RankedLeaderboardEntry) =>
    Boolean(
      (playerId && entry.playerId && entry.playerId === playerId) ||
        (finalResult &&
          entry.playerName === finalResult.playerName &&
          entry.totalScore === finalResult.totalScore &&
          entry.durationSeconds === finalResult.durationSeconds),
    );

  return (
    <StageContainer
      scrimVariant="solid"
      showFog={false}
      mainClassName="w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl gap-gutter-lg"
      header={
        <header className="w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-xl pt-gutter-lg pb-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-gold uppercase tracking-widest block">
              Oakridge High • Top Escapes
            </span>
            <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
              THE MIDNIGHT HALL OF FAME
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {finalResult && (
              <Button
                type="button"
                variant="utility"
                size="md"
                onClick={() => {
                  audioService.playSfx("click");
                  router.push("/results");
                }}
                leftIcon={<Award size={18} aria-hidden="true" />}
              >
                View My Results
              </Button>
            )}

            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                audioService.playSfx("click");
                router.push("/");
              }}
              leftIcon={<Home size={18} aria-hidden="true" />}
            >
              Return to Home
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={replaying}
              onClick={() => void handlePlayAgain()}
              leftIcon={<RotateCcw size={18} aria-hidden="true" />}
            >
              {replaying ? "Starting..." : "Play Again"}
            </Button>
          </div>
        </header>
      }
    >
      <FadeIn className="flex flex-col gap-gutter-lg">
        {/* Global Leaderboard Banner */}
        <div className="rounded-lg bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-body text-body-sm text-on-surface-variant inline-flex items-center gap-2">
            <Info size={16} className="text-gold shrink-0" aria-hidden="true" />
            <span>
              Global Leaderboard — live server-validated escapes ranked by
              highest score and fastest completion time.
            </span>
          </span>
          {playerName.trim().length >= 2 && (
            <button
              type="button"
              onClick={() => {
                audioService.playSfx("click");
                if (hasUnfinished) {
                  setConfirmNewGameOpen(true);
                } else {
                  void abandonAndResetAsync().then(() =>
                    router.push("/register"),
                  );
                }
              }}
              className="inline-flex items-center gap-1 font-label text-label-sm text-on-primary-container hover:text-gold cursor-pointer"
            >
              <UserPlus size={14} aria-hidden="true" />
              <span>Register Different Student</span>
            </button>
          )}
        </div>

        {/* Loading / Error / Empty / Rankings States */}
        {!hydrated || loading ? (
          <Card
            variant="elevated"
            padding="lg"
            className="items-center text-center py-gutter-xl border-primary/35"
          >
            <p className="font-body text-body-md text-on-surface-variant">
              Loading Global Leaderboard rankings...
            </p>
          </Card>
        ) : loadError ? (
          <Card
            variant="elevated"
            padding="lg"
            className="items-center text-center py-gutter-xl border-danger/45"
          >
            <h2 className="font-headline text-headline-md text-on-surface">
              Unable to Load Global Leaderboard
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              {loadError}
            </p>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => void fetchLeaderboard()}
            >
              Retry
            </Button>
          </Card>
        ) : topEntries.length === 0 ? (
          <Card
            variant="elevated"
            padding="lg"
            className="items-center text-center py-gutter-xl border-primary/35"
          >
            <div className="w-16 h-16 rounded-full bg-primary-container/50 border border-primary/40 flex items-center justify-center text-gold">
              <Trophy size={30} aria-hidden="true" />
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">
              No Escapes Recorded Yet
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              No one has escaped the school yet. Will you be the first?
            </p>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => void handlePlayAgain()}
            >
              Start Escape
            </Button>
          </Card>
        ) : (
          <>
            {/* Top-Three Winners Podium */}
            {topEntries.length > 0 && (
              <section
                aria-label="Top Three Podium"
                className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-end"
              >
                {/* #2 */}
                {second ? (
                  <article
                    className={`order-2 md:order-1 rounded-xl bg-surface-container/90 backdrop-blur-md p-gutter-lg flex flex-col items-center text-center gap-gutter-xs ${
                      isCurrentPlayer(second)
                        ? "border-2 border-primary shadow-[0_0_28px_rgba(168,85,247,0.3)]"
                        : "border border-outline-variant"
                    }`}
                  >
                    <Badge
                      variant={isCurrentPlayer(second) ? "primary" : "neutral"}
                      size="sm"
                    >
                      #2{isCurrentPlayer(second) ? " • YOU" : ""}
                    </Badge>
                    <AvatarPortrait avatarId={second.avatarId} size="lg" />
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      {second.playerName}
                    </h2>
                    <span className="font-mono text-mono-lg text-gold tabular-nums">
                      {formatScoreDisplay(second.totalScore, 400)}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      Time: {formatDurationSeconds(second.durationSeconds)}
                    </span>
                    <span className="font-label text-label-sm text-on-primary-container">
                      {second.achievementTitle}
                    </span>
                  </article>
                ) : (
                  <div className="hidden md:block order-2 md:order-1" />
                )}

                {/* #1 Champion */}
                {first && (
                  <article
                    className={`order-1 md:order-2 rounded-xl bg-surface-container/92 backdrop-blur-md border-2 border-gold p-gutter-xl flex flex-col items-center text-center gap-gutter-xs shadow-[0_0_36px_rgba(251,191,36,0.28)]`}
                  >
                    <Trophy
                      size={28}
                      className="text-gold"
                      aria-hidden="true"
                    />
                    <Badge variant="gold" size="sm">
                      #1 • CHAMPION
                      {isCurrentPlayer(first) ? " (YOU)" : ""}
                    </Badge>
                    <AvatarPortrait avatarId={first.avatarId} size="lg" />
                    <h2 className="font-headline text-headline-md text-on-surface">
                      {first.playerName}
                    </h2>
                    <span className="font-mono text-mono-lg text-gold tabular-nums">
                      {formatScoreDisplay(first.totalScore, 400)}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      Time: {formatDurationSeconds(first.durationSeconds)}
                    </span>
                    <span className="font-label text-label-sm text-gold">
                      {first.achievementTitle}
                    </span>
                  </article>
                )}

                {/* #3 */}
                {third ? (
                  <article
                    className={`order-3 rounded-xl bg-surface-container/90 backdrop-blur-md p-gutter-lg flex flex-col items-center text-center gap-gutter-xs ${
                      isCurrentPlayer(third)
                        ? "border-2 border-primary shadow-[0_0_28px_rgba(168,85,247,0.3)]"
                        : "border border-outline-variant"
                    }`}
                  >
                    <Badge
                      variant={isCurrentPlayer(third) ? "primary" : "neutral"}
                      size="sm"
                    >
                      #3{isCurrentPlayer(third) ? " • YOU" : ""}
                    </Badge>
                    <AvatarPortrait avatarId={third.avatarId} size="lg" />
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      {third.playerName}
                    </h2>
                    <span className="font-mono text-mono-lg text-gold tabular-nums">
                      {formatScoreDisplay(third.totalScore, 400)}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      Time: {formatDurationSeconds(third.durationSeconds)}
                    </span>
                    <span className="font-label text-label-sm text-on-primary-container">
                      {third.achievementTitle}
                    </span>
                  </article>
                ) : (
                  <div className="hidden md:block order-3" />
                )}
              </section>
            )}

            {/* Outside Top-50 Rank Callout */}
            {snapshot?.currentPlayerRank &&
              snapshot.currentPlayerRank > 50 &&
              snapshot.currentPlayerEntry && (
                <div className="rounded-lg bg-primary-container/40 border border-primary/50 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-on-surface">
                    Your Best Standing: #{snapshot.currentPlayerRank} of{" "}
                    {snapshot.totalPlayers}
                  </span>
                  <span className="font-mono text-mono-md text-gold tabular-nums">
                    {formatScoreDisplay(
                      snapshot.currentPlayerEntry.totalScore,
                      400,
                    )}{" "}
                    •{" "}
                    {formatDurationSeconds(
                      snapshot.currentPlayerEntry.durationSeconds,
                    )}
                  </span>
                </div>
              )}

            {/* Full Rankings Table */}
            <section
              aria-label="All Rankings"
              className="rounded-xl bg-surface-container/90 backdrop-blur-md border border-outline-variant overflow-hidden"
            >
              <div className="px-gutter-md sm:px-gutter-lg py-gutter-md bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-title-md text-on-surface">
                  Student Escape Rankings
                </h2>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {snapshot?.totalPlayers ?? 0} Player
                  {snapshot?.totalPlayers === 1 ? "" : "s"}
                </span>
              </div>

              <div className="divide-y divide-outline-variant">
                {topEntries.map((entry) => {
                  const mine = isCurrentPlayer(entry);
                  return (
                    <div
                      key={`${entry.rank}-${entry.playerName}-${entry.completedAt}`}
                      data-testid={`leaderboard-row-${entry.rank}`}
                      className={`px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm ${
                        mine ? "bg-primary-container/30" : ""
                      }`}
                    >
                      <div className="flex items-center gap-gutter-sm sm:gap-gutter-md min-w-0">
                        <span
                          className={`font-mono text-mono-md w-8 shrink-0 tabular-nums ${
                            entry.rank === 1
                              ? "text-gold"
                              : mine
                                ? "text-on-primary-container"
                                : "text-on-surface-variant"
                          }`}
                        >
                          #{entry.rank}
                        </span>
                        <AvatarPortrait avatarId={entry.avatarId} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-gutter-xs">
                            <span className="font-headline text-title-md text-on-surface truncate">
                              {entry.playerName}
                            </span>
                            {mine && (
                              <span className="shrink-0 px-gutter-sm py-0.5 rounded-full bg-primary text-on-primary font-label text-label-sm">
                                You
                              </span>
                            )}
                          </div>
                          <span className="font-label text-label-sm text-on-surface-variant block">
                            {entry.achievementTitle}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-gutter-md sm:gap-gutter-xl font-mono text-mono-sm tabular-nums shrink-0">
                        <span className="text-on-surface-variant">
                          {formatDurationSeconds(entry.durationSeconds)}
                        </span>
                        <span className="text-gold font-bold">
                          {formatScoreDisplay(entry.totalScore, 400)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </FadeIn>

      <ConfirmationModal
        open={confirmNewGameOpen}
        title="Start a New Adventure?"
        description={`An unfinished session for "${playerName.trim() || "Student"}" is still in progress.`}
        details="Starting a new game will reset your current room progress. Completed leaderboard scores remain saved."
        confirmLabel="Start New Game"
        cancelLabel="Keep Current Progress"
        variant="danger"
        onCancel={() => setConfirmNewGameOpen(false)}
        onConfirm={() => {
          setConfirmNewGameOpen(false);
          void abandonAndResetAsync().then(() => router.push("/register"));
        }}
      />
    </StageContainer>
  );
}
