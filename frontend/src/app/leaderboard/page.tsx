"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, ChevronRight, Clock, Crown, Gem, Home,
  RefreshCw, RotateCcw, Trophy, UserPlus,
} from "lucide-react";
import { AvatarPortrait, ConfirmationModal } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { MAX_TOTAL_SCORE } from "@/data";
import { CinematicActionButton } from "@/features/results/CinematicActionButton";
import { LaurelBranch } from "@/features/results/LaurelBranch";
import { ResultsSvgDefs } from "@/features/results/ResultsSvgDefs";
import { useHydrated, useReturnToHome } from "@/hooks";
import { apiClient, audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { LeaderboardSnapshot, RankedLeaderboardEntry } from "@/types";
import { formatDurationSeconds, hasActiveUnfinishedSession } from "@/utils";
import styles from "./Leaderboard.module.css";

const pageSize = 10;
const podiumSize = 3;

function Podium({ entries, myRank }: { entries: RankedLeaderboardEntry[]; myRank?: number | null }) {
  return (
    <section aria-label="Hall of Fame top three" className={styles.podium}>
      {entries.map((entry) => {
        const Emblem = entry.rank === 1 ? Crown : Gem;
        const mine = entry.rank === myRank;
        return (
          <article className={styles.pedestal} data-rank={entry.rank} data-current={mine} key={entry.rank}>
            <div className={styles.pennants} aria-hidden="true" />
            <Emblem className={styles.emblem} aria-hidden="true" />
            <div className={styles.crest}>
              <div className={styles.medallion}>
                <LaurelBranch className={styles.laurel} />
                <AvatarPortrait avatarId={entry.avatarId} size="lg" />
                <LaurelBranch className={styles.laurel} mirrored />
              </div>
              <span className={styles.place}>#{entry.rank}{mine && <small>You</small>}</span>
              <h2>{entry.playerName}</h2>
              <p className={styles.podiumScore}><strong>{entry.totalScore}</strong> / {MAX_TOTAL_SCORE}</p>
              <p className={styles.podiumTime}><Clock aria-hidden="true" />{formatDurationSeconds(entry.durationSeconds)}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default function LeaderboardPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const returnToHome = useReturnToHome();
  const sessionId = useGameStore((state) => state.sessionId);
  const playerId = useGameStore((state) => state.playerId);
  const playerName = useGameStore((state) => state.playerName);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const sessionSource = useGameStore((state) => state.sessionSource);
  const finalResult = useGameStore((state) => state.finalResult);
  const reducedMotion = useGameStore((state) => state.soundPreferences.reducedMotion);
  const playAgain = useGameStore((state) => state.playAgainSameProfile);
  const playAgainAsync = useGameStore((state) => state.playAgainSameProfileAsync);
  const abandon = useGameStore((state) => state.abandonAndResetAsync);

  const [confirm, setConfirm] = useState(false);
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [podium, setPodium] = useState<RankedLeaderboardEntry[]>([]);
  const podiumRefresh = useRef(0);
  const [replaying, setReplaying] = useState(false);
  const [response, setResponse] = useState<{ key: string; snapshot?: LeaderboardSnapshot; error?: string }>();
  const requestKey = JSON.stringify([playerId, sessionId, finalResult?.completedAt, offset, refresh]);
  const currentResponse = response?.key === requestKey ? response : undefined;
  const loading = !hydrated || !currentResponse;
  // While another page (or a refresh) loads, keep the last rankings on screen,
  // dimmed, instead of blanking the table; "Loading" shows only on first load.
  const shownResponse = currentResponse ?? (response?.snapshot ? response : undefined);
  const stale = loading && shownResponse !== undefined;
  const snapshot = shownResponse?.snapshot;

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    const requestRankings = (limit: number, start: number) => apiClient.getLeaderboard(
      limit, sessionSource === "server" ? playerId : null,
      sessionSource === "server" ? sessionId : null, { offset: start, signal: controller.signal },
    );
    const updatePodium = (entries: RankedLeaderboardEntry[]) => {
      if (controller.signal.aborted) return;
      podiumRefresh.current = refresh;
      setPodium(entries.slice(0, podiumSize));
    };

    requestRankings(pageSize, offset)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResponse({ key: requestKey, snapshot: data });
        if (offset === 0) updatePodium(data.topEntries);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResponse({ key: requestKey, error: error instanceof Error ? error.message : "Unable to load rankings." });
      });
    if (offset > 0 && podiumRefresh.current !== refresh) {
      void requestRankings(podiumSize, 0).then((data) => updatePodium(data.topEntries)).catch(() => {
        // The rankings page can still refresh independently if the podium request fails.
      });
    }
    return () => controller.abort();
  }, [hydrated, playerId, sessionId, sessionSource, offset, refresh, requestKey]);

  const hasUnfinished = hydrated && hasActiveUnfinishedSession({ sessionId, playerName, gameStatus });
  const handlePlayAgain = async () => {
    if (replaying) return;
    audioService.playSfx("click");
    if (hasUnfinished) {
      setConfirm(true);
    } else if (playerName.trim().length < 2) {
      router.push("/register");
    } else if (sessionSource === "server" && playerId) {
      setReplaying(true);
      const result = await playAgainAsync();
      setReplaying(false);
      router.push(result.ok ? "/map" : "/register");
    } else {
      playAgain();
      router.push("/map");
    }
  };

  const switchStudent = () => {
    audioService.playSfx("click");
    if (hasUnfinished) setConfirm(true);
    else void abandon().then(() => router.push("/register"));
  };
  const myRank = snapshot?.currentPlayerRank;
  const latest = finalResult && sessionSource === "server" ? finalResult : null;
  const myOffset = myRank ? Math.floor((myRank - 1) / pageSize) * pageSize : null;
  const entries = snapshot?.topEntries.filter((entry) => entry.rank > podiumSize) ?? [];
  const showResults = () => { audioService.playSfx("click"); router.push("/results"); };

  return (
    <StageContainer
      className={styles.hall}
      customBackdrop={
        <div className={styles.backdrop} aria-hidden="true">
          <div className={styles.artwork} />
        </div>
      }
      hideScrim
      showFog={false}
      mainClassName={styles.leaderboard}
    >
      <ResultsSvgDefs />
      <header className={styles.hallHero}>
        <p className={styles.wordmark}>Detention <span>The Midnight Escape</span></p>
        <div className={styles.title}>
          <LaurelBranch className={styles.titleLaurel} />
          <h1>THE MIDNIGHT HALL OF FAME</h1>
          <LaurelBranch className={styles.titleLaurel} mirrored />
        </div>
        <p className={styles.subtitle}>Oakridge High Escape Rankings</p>
      </header>

      {podium.length > 0 && <Podium entries={podium} myRank={myRank} />}

      <section className={styles.rankPanel} aria-labelledby="rankings-title" aria-busy={loading}>
        <div className={styles.panelHeading}>
          <div>
            <h2 id="rankings-title"><Trophy aria-hidden="true" /> Student Escape Rankings</h2>
            <p>Highest score, then fastest time</p>
          </div>
          <div className={styles.tableActions}>
            {myOffset !== null && myOffset !== offset && (
              <button type="button" className={styles.action} onClick={() => setOffset(myOffset)}>Find my rank</button>
            )}
            <button type="button" className={styles.action} onClick={() => setRefresh((value) => value + 1)} disabled={loading}>
              <RefreshCw /> Refresh
            </button>
          </div>
        </div>

        {latest && (
          <div className={styles.latest} aria-label="Latest escape">
            <span><Gem aria-hidden="true" /> Latest escape <b>{latest.playerName}</b></span>
            <strong>{latest.totalScore} / {MAX_TOTAL_SCORE}</strong>
            <span>{formatDurationSeconds(latest.durationSeconds)}</span>
            {myRank && <span>Best rank #{myRank}</span>}
          </div>
        )}

        {!hydrated || !shownResponse ? <p className={styles.empty} role="status">Loading rankings...</p>
          : shownResponse.error ? <p className={styles.empty} role="alert">{shownResponse.error}</p>
          : !entries.length ? <p className={styles.empty}>
              {snapshot?.totalPlayers ? "No additional ranked students on this page." : "No escapes recorded yet."}
            </p>
          : <table className={styles.rankTable} data-stale={stale}>
              <thead><tr><th scope="col">Rank</th><th scope="col">Student</th>
                <th scope="col"><Trophy aria-hidden="true" /> Score</th>
                <th scope="col"><Clock aria-hidden="true" /> Time</th>
                <th scope="col"><Crown aria-hidden="true" /> Achievement</th></tr></thead>
              <tbody>{entries.map((entry) => {
                const mine = entry.rank === myRank;
                return <tr key={entry.rank} data-current={mine}>
                  <td><span className={styles.rankBadge}>{entry.rank}</span></td>
                  <th scope="row">
                    <div className={styles.student}>
                      <AvatarPortrait avatarId={entry.avatarId} size="sm" />
                      <span>{entry.playerName}</span>{mine && <small>You</small>}
                    </div>
                  </th>
                  <td className={styles.tableScore}>{entry.totalScore}<span> / {MAX_TOTAL_SCORE}</span></td>
                  <td className={styles.tableTime}>{formatDurationSeconds(entry.durationSeconds)}</td>
                  <td>{entry.achievementTitle}</td>
                </tr>;
              })}</tbody>
            </table>}
        <footer className={styles.rankFooter}>
          {playerName.trim().length >= 2 && <button type="button" className={styles.textAction} onClick={switchStudent}>
            <UserPlus /> Register Different Student
          </button>}
          {snapshot && (snapshot.totalPlayers > pageSize || offset > 0) && (
            <nav aria-label="Ranking pages">
              <button type="button" className={styles.action} aria-label="Previous page" disabled={offset === 0}
                onClick={() => setOffset((value) => Math.max(0, value - pageSize))}><ChevronLeft /></button>
              <span>{entries.length > 0 ? `${entries[0].rank}–${entries[entries.length - 1].rank} of ${snapshot.totalPlayers}` : `${snapshot.totalPlayers} ranked`}</span>
              <button type="button" className={styles.action} aria-label="Next page" disabled={offset + pageSize >= snapshot.totalPlayers}
                onClick={() => setOffset((value) => value + pageSize)}><ChevronRight /></button>
            </nav>
          )}
        </footer>
      </section>

      <nav aria-label="Hall of Fame actions" className={styles.hallNav} data-reduced={reducedMotion}>
        <CinematicActionButton icon={<Home />} onClick={returnToHome}>Return to Home</CinematicActionButton>
        {finalResult && (
          <CinematicActionButton icon={<Crown />} variant="primary" onClick={showResults}>View My Results</CinematicActionButton>
        )}
        <CinematicActionButton icon={<RotateCcw />} disabled={replaying} onClick={() => void handlePlayAgain()}>
          {replaying ? "Starting..." : "Play Again"}
        </CinematicActionButton>
      </nav>

      <ConfirmationModal open={confirm} title="Start a New Adventure?"
        description={`An unfinished session for "${playerName.trim() || "Student"}" is still in progress.`}
        details="Starting a new game will reset your current room progress. Completed leaderboard scores remain saved."
        confirmLabel="Start New Game" cancelLabel="Keep Current Progress" variant="danger"
        onCancel={() => setConfirm(false)}
        onConfirm={() => { setConfirm(false); void abandon().then(() => router.push("/register")); }} />
    </StageContainer>
  );
}
