"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck, ChevronLeft, ChevronRight, Clock, Crown, Gem, Home,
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
import type { LeaderboardPeriod, LeaderboardSnapshot, RankedLeaderboardEntry } from "@/types";
import {
  formatDurationSeconds, formatFinishedAt, formatFinishedAtFull, hasActiveUnfinishedSession,
} from "@/utils";
import styles from "./Leaderboard.module.css";

const apiPageSize = 50;
const scrollPageSize = 10;
const podiumSize = 3;
const dayMs = 24 * 60 * 60 * 1000;
const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
const istDay = (now: number) => Math.floor((now + istOffsetMs) / dayMs);
const periods = [
  { id: "daily", label: "Daily Rankings", icon: Clock },
  { id: "all-time", label: "All-Time Legends", icon: Crown },
] as const;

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
  const [period, setPeriod] = useState<LeaderboardPeriod>("daily");
  const [day, setDay] = useState<number | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [replaying, setReplaying] = useState(false);
  const tableScroll = useRef<HTMLDivElement>(null);
  const [scrollEdges, setScrollEdges] = useState<{ scope: string; atStart: boolean; atEnd: boolean }>();
  const [response, setResponse] = useState<{
    scope: string; key: string; snapshot?: LeaderboardSnapshot; error?: string;
  }>();
  const scope = JSON.stringify([period, period === "daily" ? day : null, playerId, sessionId, sessionSource]);
  const requestKey = JSON.stringify([scope, finalResult?.completedAt, refresh]);
  const currentResponse = response?.key === requestKey ? response : undefined;
  const loading = !hydrated || !currentResponse;
  const shownResponse = currentResponse ?? (response?.scope === scope && response.snapshot ? response : undefined);
  const stale = loading && shownResponse !== undefined;
  const snapshot = shownResponse?.snapshot;
  const entries = snapshot?.topEntries ?? [];
  const podium = entries.slice(0, podiumSize);
  const edges = scrollEdges?.scope === scope ? scrollEdges : undefined;

  useEffect(() => {
    const syncDay = () => {
      const currentDay = istDay(Date.now());
      if (currentDay === day) return;
      setDay(currentDay);
    };
    const delay = day === null ? 0 : (day + 1) * dayMs - istOffsetMs - Date.now();
    const timer = window.setTimeout(syncDay, Math.max(0, delay));
    document.addEventListener("visibilitychange", syncDay);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", syncDay);
    };
  }, [day]);

  useEffect(() => {
    if (!hydrated || day === null) return;
    const controller = new AbortController();
    const requestRankings = (start: number) => apiClient.getLeaderboard(
      apiPageSize, sessionSource === "server" ? playerId : null,
      sessionSource === "server" ? sessionId : null, { offset: start, period, signal: controller.signal },
    );
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const data = await requestRankings(0);
        const allEntries = [...data.topEntries];
        for (let start = apiPageSize; start < data.totalPlayers && !controller.signal.aborted; start += apiPageSize) {
          const page = await requestRankings(start);
          allEntries.push(...page.topEntries);
        }
        if (controller.signal.aborted) return;
        if (period === "daily" && istDay(Date.now()) !== day) return;
        setResponse({ scope, key: requestKey, snapshot: { ...data, topEntries: allEntries } });
      } catch (error) {
        if (controller.signal.aborted) return;
        setResponse({ scope, key: requestKey, error: error instanceof Error ? error.message : "Unable to load rankings." });
      } finally {
        pending = false;
      }
    };
    void load();
    const poll = () => { if (!document.hidden) void load(); };
    const interval = window.setInterval(poll, 30_000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [hydrated, playerId, sessionId, sessionSource, period, day, scope, requestKey]);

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
  const finishedMode = period === "daily" ? "time" : "date";
  const myRank = snapshot?.currentPlayerRank;
  const best = snapshot?.currentPlayerEntry;
  const selectPeriod = (next: LeaderboardPeriod) => {
    if (next === period) return;
    audioService.playSfx("click");
    setScrollEdges(undefined);
    setPeriod(next);
  };
  const scrollTable = (direction: number) => {
    const pane = tableScroll.current;
    if (!pane) return;
    const headerHeight = pane.querySelector("thead")?.offsetHeight ?? 0;
    pane.scrollBy({ top: direction * (pane.clientHeight - headerHeight), behavior: reducedMotion ? "instant" : "smooth" });
  };
  const findMyRank = () => {
    tableScroll.current?.querySelector('[data-current="true"]')?.scrollIntoView({ block: "nearest" });
  };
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
        <p className={styles.subtitle}>Eastervale Academy Escape Rankings</p>
      </header>

      <div className={styles.periodTabs} role="tablist" aria-label="Ranking period">
        {periods.map(({ id, label, icon: Icon }, index) => (
          <button key={id} type="button" role="tab" id={`rankings-tab-${id}`}
            aria-selected={period === id} aria-controls={`rankings-panel-${id}`}
            tabIndex={period === id ? 0 : -1} className={styles.action} onClick={() => selectPeriod(id)}
            onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next = periods[event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index].id;
              selectPeriod(next);
              document.getElementById(`rankings-tab-${next}`)?.focus();
            }}>
            <Icon aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {periods.filter(({ id }) => id !== period).map(({ id }) => (
        <div key={id} role="tabpanel" id={`rankings-panel-${id}`} aria-labelledby={`rankings-tab-${id}`} hidden />
      ))}
      <div role="tabpanel" id={`rankings-panel-${period}`} aria-labelledby={`rankings-tab-${period}`}
        className={styles.periodPanel} tabIndex={0}>
      {podium.length > 0 && <Podium entries={podium} myRank={myRank} />}
      <section className={styles.rankPanel} aria-labelledby="rankings-title" aria-busy={loading}>
        <div className={styles.panelHeading}>
          <div>
            <h2 id="rankings-title"><Trophy aria-hidden="true" /> Student Escape Rankings</h2>
            <p>{period === "daily" ? "Today (IST) · " : ""}Highest score, then fastest time</p>
          </div>
          <div className={styles.tableActions}>
            {best && entries.length > scrollPageSize && (
              <button type="button" className={styles.action} onClick={findMyRank}>Find my rank</button>
            )}
            <button type="button" className={styles.action} onClick={() => setRefresh((value) => value + 1)} disabled={loading}>
              <RefreshCw /> Refresh
            </button>
          </div>
        </div>

        {best && (
          <div className={styles.latest} aria-label="Your best escape" aria-live="polite">
            <span><Gem aria-hidden="true" /> Your best escape <b>{best.playerName}</b></span>
            <strong>{best.totalScore} / {MAX_TOTAL_SCORE}</strong>
            <span>{formatDurationSeconds(best.durationSeconds)}</span>
            <span>Rank #{best.rank}</span>
          </div>
        )}

        {!hydrated || !shownResponse ? <p className={styles.empty} role="status">Loading rankings...</p>
          : shownResponse.error ? <p className={styles.empty} role="alert">{shownResponse.error}</p>
          : !snapshot?.totalPlayers ? <div className={`${styles.empty} ${styles.emptyHall}`} role="status">
              <Trophy aria-hidden="true" />
              <strong>{period === "daily" ? "No escapes recorded today." : "No escapes recorded yet."}</strong>
              <span>Be the first to claim a place in the Midnight Hall of Fame.</span>
            </div>
          : <div key={scope} ref={tableScroll} className={styles.tableScroll} tabIndex={0}
              role="region" aria-label="Ranking rows" onScroll={(event) => {
                const { scrollTop, clientHeight, scrollHeight } = event.currentTarget;
                const atStart = scrollTop < 1;
                const atEnd = scrollTop + clientHeight >= scrollHeight - 1;
                setScrollEdges((previous) => previous?.scope === scope && previous.atStart === atStart && previous.atEnd === atEnd
                  ? previous : { scope, atStart, atEnd });
              }}>
            <table className={styles.rankTable} data-stale={stale}>
              <thead><tr><th scope="col">Rank</th><th scope="col">Student</th>
                <th scope="col"><Trophy aria-hidden="true" /> Score</th>
                <th scope="col"><Clock aria-hidden="true" /> Run time</th>
                <th scope="col" className={styles.finishedCol}><CalendarCheck aria-hidden="true" /> Finished</th>
                <th scope="col" className={styles.achievementCol}><Crown aria-hidden="true" /> Achievement</th></tr></thead>
              <tbody>{entries.map((entry) => {
                const mine = Boolean(playerId && playerId === entry.playerId);
                const finished = formatFinishedAt(entry.completedAt, finishedMode);
                const finishedFull = formatFinishedAtFull(entry.completedAt);
                const finishedIso = entry.completedAt > 0 ? new Date(entry.completedAt).toISOString() : undefined;
                return <tr key={entry.rank} data-current={mine}>
                  <td><span className={styles.rankBadge}>{entry.rank}</span></td>
                  <th scope="row">
                    <div className={styles.student}>
                      <AvatarPortrait avatarId={entry.avatarId} size="sm" />
                      <span className={styles.studentName}>
                        <span>{entry.playerName}</span>
                        <time className={styles.finishedInline} dateTime={finishedIso} title={finishedFull}>
                          <span className={styles.srOnly}>Finished </span>{finished}
                        </time>
                      </span>{mine && <small>YOU</small>}
                    </div>
                  </th>
                  <td className={styles.tableScore}>{entry.totalScore}<span> / {MAX_TOTAL_SCORE}</span></td>
                  <td className={styles.tableTime}>{formatDurationSeconds(entry.durationSeconds)}</td>
                  <td className={styles.tableFinished}>
                    <time dateTime={finishedIso} title={finishedFull}>{finished}</time>
                  </td>
                  <td className={styles.achievementCol}>{entry.achievementTitle}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>}
        <footer className={styles.rankFooter}>
          {playerName.trim().length >= 2 && <button type="button" className={styles.textAction} onClick={switchStudent}>
            <UserPlus /> Register Different Student
          </button>}
          {entries.length > scrollPageSize && (
            <nav aria-label="Ranking pages">
              <button type="button" className={styles.action} aria-label="Previous page" disabled={edges?.atStart ?? true}
                onClick={() => scrollTable(-1)}><ChevronLeft /></button>
              <span>{entries.length} ranked</span>
              <button type="button" className={styles.action} aria-label="Next page" disabled={edges?.atEnd ?? false}
                onClick={() => scrollTable(1)}><ChevronRight /></button>
            </nav>
          )}
        </footer>
      </section>
      </div>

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
