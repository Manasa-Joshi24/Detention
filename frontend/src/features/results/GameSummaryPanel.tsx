import type { ReactNode } from "react";
import { DoorOpen, Gem, Timer } from "lucide-react";
import styles from "./ResultsPanels.module.css";

export interface GameSummaryProps {
  duration: string;
  roomsEscaped: number;
  roomCount: number;
  perfectRooms: number;
}

function Stat({ icon, label, children, testId }: { icon: ReactNode; label: string; children: ReactNode; testId?: string }) {
  return (
    <div className={styles.stat}>
      <dt><span className={styles.statIcon} aria-hidden="true">{icon}</span>{label}</dt>
      <dd data-testid={testId}>{children}</dd>
    </div>
  );
}

/** Real campaign figures only: time, rooms escaped and rooms cleared without a penalty. */
export function GameSummaryPanel({ duration, roomsEscaped, roomCount, perfectRooms }: GameSummaryProps) {
  return (
    <section className={`${styles.panel} ${styles.summary}`} aria-labelledby="results-summary-heading">
      <h2 className={styles.plaque} id="results-summary-heading"><span>Game Summary</span></h2>
      <dl className={styles.stats}>
        <Stat icon={<Timer size={18} />} label="Completion Time" testId="results-duration">{duration}</Stat>
        <Stat icon={<DoorOpen size={18} />} label="Rooms Escaped">{roomsEscaped} / {roomCount}</Stat>
        <Stat icon={<Gem size={18} />} label="Perfect Rooms">{perfectRooms} / {roomCount}</Stat>
      </dl>
    </section>
  );
}
