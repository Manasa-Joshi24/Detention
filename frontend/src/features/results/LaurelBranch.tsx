import { laurelLeaves } from "./resultsPresentation";
import { GOLD, GOLD_RIM } from "./ResultsSvgDefs";

const LEAVES = laurelLeaves(7);
const LEAF = "M0 0C5-6.5 13-6.5 18 0C13 6.5 5 6.5 0 0Z";

/** A gilded laurel branch; `mirrored` turns the left branch into the right. */
export function LaurelBranch({ mirrored = false, className }: { mirrored?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 120" aria-hidden="true" focusable="false"
      style={mirrored ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M44 116Q2 80 24 6" fill="none" stroke={GOLD_RIM} strokeWidth="2.4" strokeLinecap="round" />
      {LEAVES.map((leaf, i) => (
        <path key={i} d={LEAF} fill={GOLD} stroke="#6d430f" strokeWidth=".6"
          transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle}) scale(${leaf.scale})`} />
      ))}
      <path d={LEAF} fill={GOLD} transform="translate(24 6) rotate(-80) scale(.7)" />
    </svg>
  );
}
