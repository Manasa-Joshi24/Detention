import { LaurelBranch } from "./LaurelBranch";
import styles from "./FinalResults.module.css";

/** Wordmark, embossed "YOU ESCAPED!" title with laurels, and the subtitle. */
export function FinalResultsHeader() {
  return (
    <header className={styles.header}>
      <p className={styles.brand} aria-label="Detention: The Midnight Escape">
        <span className={styles.brandWord} aria-hidden="true">
          DETENTION
          <svg className={styles.scratch} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
            <path d="M30 2 9 38M36 5 16 37M24 4 6 31" />
          </svg>
        </span>
        <span className={styles.brandTag} aria-hidden="true">The Midnight Escape</span>
      </p>
      <div className={styles.titleRow}>
        <LaurelBranch className={styles.titleLaurel} />
        <h1 className={styles.title} id="results-title">
          <span className={styles.titleText}>YOU ESCAPED!</span>
          <span className={styles.titleSheen} aria-hidden="true">YOU ESCAPED!</span>
        </h1>
        <LaurelBranch className={styles.titleLaurel} mirrored />
      </div>
      <p className={styles.subtitle} data-testid="results-subtitle">
        The nightmare is over… or was it?
      </p>
    </header>
  );
}
