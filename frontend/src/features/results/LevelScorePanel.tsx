import Image from "next/image";
import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import type { LevelId } from "@/types";
import styles from "./ResultsPanels.module.css";

/** The live room backdrops, cropped to each room's most recognisable corner. */
const LEVEL_ART: Record<LevelId, { src: string; position: string }> = {
  1: { src: "/images/classroom-bg-v2.png", position: "42% 40%" },
  2: { src: "/images/library/assets/library-background.png", position: "40% 35%" },
  3: { src: "/images/corridor/assets/corridor-background.png", position: "55% 40%" },
  4: { src: "/images/laboratory/assets/laboratory-background.png", position: "50% 35%" },
};

export interface LevelScoreRow {
  id: LevelId;
  name: string;
  score: number;
  max: number;
  /** The room's existing performance detail line, or null when it has none. */
  detail: string | null;
}

export function LevelScorePanel({ levels }: { levels: readonly LevelScoreRow[] }) {
  return (
    <section className={styles.levels} aria-labelledby="results-levels-heading">
      <h2 className={styles.plaque} id="results-levels-heading"><span>Level Completion</span></h2>
      <ol className={styles.levelList}>
        {levels.map((level, i) => (
          <li key={level.id} className={styles.levelCard} style={{ "--i": i } as CSSProperties}>
            <span className={styles.cardFrame} aria-hidden="true" />
            <span className={styles.photo} aria-hidden="true">
              <Image src={LEVEL_ART[level.id].src} alt="" fill sizes="128px"
                style={{ objectFit: "cover", objectPosition: LEVEL_ART[level.id].position }} />
            </span>
            <span className={styles.levelText}>
              <span className={styles.levelNo}>Level {level.id}</span>
              <span className={styles.levelName}>{level.name}</span>
              {level.detail && <span className={styles.levelDetail}>{level.detail}</span>}
            </span>
            <span className={styles.levelScore}>
              <span className={styles.levelEarned}>{level.score}</span>
              <span className={styles.levelMax}> / {level.max}</span>
            </span>
            <span className={styles.levelCheck}>
              <Check size={16} strokeWidth={3.2} aria-hidden="true" />
              <span className="sr-only">Completed</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
