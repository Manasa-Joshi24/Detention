import type { CSSProperties } from "react";
import styles from "./FinalResults.module.css";

/** Fixed ember layout (no randomness, so server and client markup agree). */
const EMBERS = [
  [6, 78, 2, 14, 0], [13, 58, 1.5, 17, 4], [21, 88, 2.5, 12, 7], [29, 70, 1.5, 19, 2],
  [37, 92, 2, 15, 9], [46, 66, 1.5, 18, 5], [54, 86, 2, 13, 1], [62, 74, 1.5, 16, 8],
  [70, 90, 2.5, 14, 3], [77, 62, 1.5, 18, 10], [84, 84, 2, 15, 6], [92, 70, 1.5, 17, 11],
  [66, 30, 1.5, 20, 12], [74, 22, 2, 16, 13],
] as const;

export function ResultsAtmosphere({ image }: { image: string }) {
  return (
    <div className={styles.atmosphere} aria-hidden="true">
      <div className={styles.backdrop} style={{ backgroundImage: `url("${image}")` }} />
      <div className={styles.rays} />
      <div className={`${styles.fog} ${styles.fogBack}`} />
      <div className={styles.embers}>
        {EMBERS.map(([x, y, size, duration, delay], i) => (
          <span key={i} style={{
            "--x": `${x}%`, "--y": `${y}%`, "--s": `${size}px`,
            "--d": `${duration}s`, "--delay": `-${delay}s`,
          } as CSSProperties} />
        ))}
      </div>
      <div className={`${styles.fog} ${styles.fogFront}`} />
      <div className={styles.vignette} />
    </div>
  );
}
