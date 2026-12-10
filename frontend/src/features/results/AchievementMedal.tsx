import { Clover, Compass, Crown, Ghost, KeyRound, ShieldCheck, type LucideIcon } from "lucide-react";
import type { AchievementBand } from "@/types";
import { CRIMSON, GOLD, GOLD_EDGE, GOLD_RIM } from "./ResultsSvgDefs";
import styles from "./ResultsPanels.module.css";

/** One emblem per existing achievement band. */
const BAND_ICONS: Record<string, LucideIcon> = {
  "midnight-legend": Crown,
  "master-escape-artist": KeyRound,
  "ghost-hunter": Ghost,
  "fearless-survivor": ShieldCheck,
  "brave-explorer": Compass,
  "lucky-survivor": Clover,
};

const HEX = "M60 4 112 34V98L60 128 8 98V34Z";
const HEX_INNER = "M60 15 102 39V93L60 117 18 93V39Z";

/** The single achievement the run actually earned, shown as a featured medal. */
export function AchievementMedal({ achievement }: { achievement: AchievementBand }) {
  const Icon = BAND_ICONS[achievement.id] ?? Crown;
  return (
    <section className={`${styles.panel} ${styles.achievement}`} aria-labelledby="results-achievement-heading">
      <h2 className={styles.plaque} id="results-achievement-heading"><span>Achievement</span></h2>
      <div className={styles.medalRow}>
        <div className={styles.medal} aria-hidden="true">
          <svg viewBox="0 0 120 132" focusable="false">
            <path d={HEX} fill={GOLD_RIM} />
            <path d={HEX} fill="none" stroke={GOLD_EDGE} strokeWidth="2.5" />
            <path d="M60 11 106 37V95L60 121 14 95V37Z" fill="#1b0f08" />
            <path d={HEX_INNER} fill={CRIMSON} stroke={GOLD} strokeWidth="2.5" />
            <path d="M60 15 102 39 60 52 18 39Z" fill="#ffffff" opacity=".07" />
          </svg>
          <Icon className={styles.medalIcon} strokeWidth={1.8} />
        </div>
        <div className={styles.medalText}>
          <p className={styles.medalLabel}>Unlocked</p>
          <p className={styles.medalTitle} data-testid="results-achievement">{achievement.title}</p>
          <p className={styles.medalDesc}>{achievement.description}</p>
        </div>
      </div>
    </section>
  );
}
