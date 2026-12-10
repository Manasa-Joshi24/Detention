import { CRIMSON, GOLD, GOLD_EDGE, GOLD_RIM } from "./ResultsSvgDefs";
import { describeRank, type RankState } from "./resultsPresentation";
import styles from "./FinalResults.module.css";

const HEX = "M50 2 96 27V73L50 98 4 73V27Z";

function rankLabels(state: RankState): { value: string; board: string; detail: string } {
  const board = state.scope === "global" ? "On Leaderboard" : "On Local Board";
  if (state.kind === "ranked") {
    const noun = state.scope === "global" ? "players" : "local results";
    return { value: `#${state.rank}`, board, detail: `of ${state.total} ${noun}` };
  }
  if (state.kind === "loading") return { value: "…", board: "Fetching Rank", detail: "Contacting the leaderboard" };
  return state.scope === "global"
    ? { value: "—", board: "Rank Unavailable", detail: "Global rank unavailable" }
    : { value: "—", board: "Local Result", detail: "Not on the local board" };
}

/** "YOUR RANK — #n — ON LEADERBOARD" with loading and unavailable states. */
export function VictoryRankBadge({ state }: { state: RankState }) {
  const { value, board, detail } = rankLabels(state);
  return (
    <div className={styles.rank} data-testid="results-local-rank" data-rank-state={state.kind}
      role="status" aria-live="polite" aria-atomic="true">
      <span className="sr-only">{describeRank(state)}</span>
      <span className={`${styles.rankPlate} ${styles.rankPlateLeft}`} aria-hidden="true">Your Rank</span>
      <span className={styles.rankBadge} aria-hidden="true">
        <svg viewBox="0 0 100 100" focusable="false">
          <path d={HEX} fill={GOLD_RIM} />
          <path d={HEX} fill="none" stroke={GOLD_EDGE} strokeWidth="2.5" />
          <path d="M50 10 89 31V69L50 90 11 69V31Z" fill={CRIMSON} stroke={GOLD} strokeWidth="2.2" />
        </svg>
        <span className={styles.rankValue}>{value}</span>
      </span>
      <span className={`${styles.rankPlate} ${styles.rankPlateRight}`} aria-hidden="true">
        {board}
        <small>{detail}</small>
      </span>
    </div>
  );
}
