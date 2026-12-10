"use client";

import { useEffect, useState } from "react";
import { LaurelBranch } from "./LaurelBranch";
import {
  SHIELD_OUTLINE, SHIELD_VIEWBOX, countUpValue, insetPolygon, polygonClipPath, polygonPath,
} from "./resultsPresentation";
import { BANNER, CRIMSON, GOLD, GOLD_EDGE, GOLD_RIM, SHIELD_CORE } from "./ResultsSvgDefs";
import styles from "./VictoryScoreShield.module.css";

const { width: W, height: H } = SHIELD_VIEWBOX;
const OUTER = polygonPath(SHIELD_OUTLINE);
const CHANNEL = polygonPath(insetPolygon(SHIELD_OUTLINE, 8));
const INNER_RIM = polygonPath(insetPolygon(SHIELD_OUTLINE, 11));
const CORE_POINTS = insetPolygon(SHIELD_OUTLINE, 15);
const CORE = polygonPath(CORE_POINTS);
const ENGRAVING = polygonPath(insetPolygon(SHIELD_OUTLINE, 27));
const CLIP = polygonClipPath(SHIELD_OUTLINE, W, H);

/** Score count-up timing (ms after the scoreboard mounts). */
export const SCORE_COUNT_DELAY_MS = 800;
export const SCORE_COUNT_DURATION_MS = 800;

function AnimatedScore({ value, reduced }: { value: number; reduced: boolean }) {
  const [shown, setShown] = useState(() => (reduced ? value : 0));
  useEffect(() => {
    let frame = 0;
    let start = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const elapsed = reduced ? SCORE_COUNT_DURATION_MS : now - start - SCORE_COUNT_DELAY_MS;
      setShown(countUpValue(value, elapsed, SCORE_COUNT_DURATION_MS));
      if (elapsed < SCORE_COUNT_DURATION_MS) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [value, reduced]);
  return <span className={styles.number}>{shown}</span>;
}

function Banner() {
  return (
    <g>
      <path className={styles.cloth} fill={BANNER}
        d="M40 60 214 96V398l-10 30-12-22-9 40-14-34-12 26-11-38-13 30-10-24-14 44-12-36-11 20-9-30-14 36-13-40-10 18-5-24Z" />
      <path d="M70 70v330M112 78v330M156 86v320" stroke="#1a0205" strokeOpacity=".5" strokeWidth="5" />
      <path d="M90 74v330M134 82v320" stroke="#e0505a" strokeOpacity=".14" strokeWidth="3" />
      <path d="M40 60 214 96v12L40 74Z" fill={GOLD} opacity=".85" />
      <g transform="translate(78 196)" opacity=".42" fill="none" stroke={GOLD} strokeWidth="3">
        <path d="M0-30 26-18V8Q26 26 0 38-26 26-26 8V-18Z" />
        <path d="M-10 14V-6H-4V-12H4V-6H10V14Z" />
      </g>
      <line x1="24" y1="56" x2="232" y2="98" stroke={GOLD_RIM} strokeWidth="9" strokeLinecap="round" />
      <circle cx="22" cy="55" r="9" fill={GOLD} />
      <path d="M14 55 2 50l4 5-4 5Z" fill={GOLD} />
    </g>
  );
}

export function VictoryScoreShield({ score, max, reduced }: { score: number; max: number; reduced: boolean }) {
  return (
    <section className={styles.shieldArea} aria-labelledby="results-score-label">
      <div className={styles.float}>
        <div className={styles.tilt}>
          <div className={styles.glow} aria-hidden="true" />
          <svg className={styles.banners} viewBox="0 0 600 470" aria-hidden="true" focusable="false">
            <Banner />
            <g transform="translate(600 0) scale(-1 1)"><Banner /></g>
          </svg>
          <svg className={styles.body} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
            <defs>
              <clipPath id="results-shield-core-clip"><path d={CORE} /></clipPath>
            </defs>
            <path d={OUTER} fill={GOLD_RIM} />
            <path d={OUTER} fill="none" stroke={GOLD_EDGE} strokeWidth="3" />
            <path d={CHANNEL} fill="#150e09" />
            <path d={INNER_RIM} fill={GOLD} />
            <path d={CORE} fill={SHIELD_CORE} />
            <g clipPath="url(#results-shield-core-clip)">
              <rect width={W} height={H} filter="url(#results-grain)" opacity=".1" />
              <ellipse cx="200" cy="40" rx="190" ry="120" fill="#ffd98a" opacity=".07" />
            </g>
            <path d={ENGRAVING} fill="none" stroke="#e9bd6a" strokeOpacity=".28" strokeWidth="1.2" />
            <path d="M200 16 214 36 200 56 186 36Z" fill={CRIMSON} stroke={GOLD} strokeWidth="3" />
            <path d="M200 386 210 400 200 414 190 400Z" fill={GOLD} />
            {[[30, 92], [370, 92], [30, 238], [370, 238]].map(([cx, cy]) => (
              <g key={`${cx}-${cy}`}>
                <circle cx={cx} cy={cy} r="5.5" fill={GOLD} stroke="#5d3809" strokeWidth="1" />
                <circle cx={cx - 1.5} cy={cy - 1.5} r="1.6" fill="#fff6d6" opacity=".8" />
              </g>
            ))}
          </svg>
          <div className={styles.sheenClip} style={{ clipPath: CLIP }} aria-hidden="true">
            <span className={styles.sheen} />
          </div>
          <div className={styles.face}>
            <LaurelBranch className={styles.laurelLeft} />
            <LaurelBranch className={styles.laurelRight} mirrored />
            <p className={styles.label} id="results-score-label">Total Score</p>
            <p className={styles.value} data-testid="results-total-score" aria-hidden="true">
              <AnimatedScore value={score} reduced={reduced} />
              <span className={styles.divider} />
              <span className={styles.max}> / {max}</span>
            </p>
            <p className="sr-only">{score} out of {max}</p>
          </div>
        </div>
      </div>
      <div className={styles.floorShadow} aria-hidden="true" />
    </section>
  );
}
