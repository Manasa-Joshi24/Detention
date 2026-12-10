/**
 * Procedural wrought-iron gate leaf matched to the final-escape master plate:
 * arched double top rail with spear finials, ring scrollwork, a middle band,
 * a lower C-scroll band, hinge knuckles and half of the centre medallion.
 * Drawn for the LEFT leaf (hinge at x=0, meeting stile at x=200); the right
 * leaf mirrors it with `mirrored`.
 */

const W = 200;
const H = 360;
const topArch = (x: number) => 96 - 74 * (x / W) ** 1.6;
const innerArch = (x: number) => 126 - 66 * (x / W) ** 1.6;
const archPath = (fn: (x: number) => number, from: number, to: number) =>
  Array.from({ length: 21 }, (_, i) => {
    const x = from + ((to - from) * i) / 20;
    return `${i ? "L" : "M"}${x.toFixed(1)},${fn(x).toFixed(1)}`;
  }).join(" ");

const BARS = [22, 38, 54, 70, 86, 102, 118, 134, 150, 166, 180];
const TOP = archPath(topArch, 0, W);
const INNER = archPath(innerArch, 8, 192);
const RINGS = [30, 62, 94, 126, 158].map(x => ({ x, y: (topArch(x) + innerArch(x)) / 2 }));
const MID_RINGS = BARS.slice(0, -1).map((b, i) => (b + BARS[i + 1]) / 2).filter(x => x < 148);
const LOW_SCROLLS = BARS.slice(0, -1).map((b, i) => (b + BARS[i + 1]) / 2);
const MEDALLION = { x: 200, y: 206 };

export type GateTone = "metal" | "rim" | "shadow";

const TONES: Record<GateTone, { stroke: string; fill: string; scale: number; dx: number; dy: number }> = {
  metal: { stroke: "#1a151d", fill: "#151117", scale: 1, dx: 0, dy: 0 },
  rim: { stroke: "#ffcf8f", fill: "none", scale: 0.32, dx: 1.4, dy: -0.8 },
  shadow: { stroke: "#000", fill: "#000", scale: 1.15, dx: 0, dy: 0 },
};

export function IronGateLeaf({ tone = "metal", mirrored = false, className }: {
  tone?: GateTone; mirrored?: boolean; className?: string;
}) {
  const t = TONES[tone];
  const sw = (w: number) => w * t.scale;
  const solid = t.fill === "none" ? "none" : t.fill;
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g transform={`${mirrored ? `translate(${W},0) scale(-1,1) ` : ""}translate(${t.dx},${t.dy})`}
        stroke={t.stroke} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Vertical bars with spear finials */}
        {BARS.map(x => (
          <g key={x}>
            <line x1={x} y1={topArch(x) - 13} x2={x} y2={352} strokeWidth={sw(4.2)} />
            <path d={`M${x},${topArch(x) - 26} L${x - 4.2},${topArch(x) - 13} L${x},${topArch(x) - 9} L${x + 4.2},${topArch(x) - 13} Z`}
              fill={solid === "none" ? "none" : t.stroke} strokeWidth={sw(1.2)} />
          </g>
        ))}
        {/* Stiles */}
        <path d={`M5,${topArch(0) - 10} V360`} strokeWidth={sw(10)} />
        <path d="M194,20 V360" strokeWidth={sw(11)} />
        <path d="M194,-2 L188,14 L194,22 L200,14 Z" fill={solid === "none" ? "none" : t.stroke} strokeWidth={sw(1.4)} />
        <path d="M5,72 L1,84 L5,90 L9,84 Z" fill={solid === "none" ? "none" : t.stroke} strokeWidth={sw(1.4)} />
        {/* Arched rails and ring scrollwork */}
        <path d={TOP} strokeWidth={sw(8)} />
        <path d={INNER} strokeWidth={sw(5)} />
        {RINGS.map(r => <circle key={r.x} cx={r.x} cy={r.y} r={9.5} strokeWidth={sw(3.2)} />)}
        {RINGS.map(r => <path key={`c${r.x}`} d={`M${r.x - 15},${r.y + 2} q7,-12 15,-2 q8,10 15,-2`} strokeWidth={sw(2.2)} />)}
        {/* Middle band */}
        <path d="M8,214 H194" strokeWidth={sw(6)} />
        <path d="M8,240 H194" strokeWidth={sw(5)} />
        {MID_RINGS.map(x => <circle key={x} cx={x} cy={227} r={6.2} strokeWidth={sw(2.6)} />)}
        {/* Lower C-scroll band */}
        <path d="M8,298 H194" strokeWidth={sw(5)} />
        <path d="M8,336 H194" strokeWidth={sw(5)} />
        {LOW_SCROLLS.map(x => (
          <path key={x} d={`M${x - 5},309 c-6,6 0,16 6,9 c6,-7 -2,-14 -6,-6 M${x + 5},325 c6,-6 0,-16 -6,-9 c-6,7 2,14 6,6`} strokeWidth={sw(2.3)} />
        ))}
        <path d="M8,352 H194" strokeWidth={sw(11)} />
        {/* Hinge knuckles */}
        <rect x={0} y={106} width={15} height={18} rx={2} fill={solid === "none" ? "none" : t.stroke} strokeWidth={sw(1.5)} />
        <rect x={0} y={316} width={15} height={18} rx={2} fill={solid === "none" ? "none" : t.stroke} strokeWidth={sw(1.5)} />
        {/* Half of the centre medallion */}
        <circle cx={MEDALLION.x} cy={MEDALLION.y} r={46} strokeWidth={sw(6)} />
        <circle cx={MEDALLION.x} cy={MEDALLION.y} r={33} strokeWidth={sw(3)} />
        <circle cx={MEDALLION.x} cy={MEDALLION.y} r={15} fill={solid === "none" ? "none" : t.stroke} strokeWidth={sw(3)} />
        {[135, 180, 225].map(a => {
          const r = (a * Math.PI) / 180;
          return <circle key={a} cx={MEDALLION.x + Math.cos(r) * 58} cy={MEDALLION.y + Math.sin(r) * 58} r={10} strokeWidth={sw(3.4)} />;
        })}
        {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
          const r = (a * Math.PI) / 180;
          return <line key={`s${a}`} x1={MEDALLION.x + Math.cos(r) * 15} y1={MEDALLION.y + Math.sin(r) * 15}
            x2={MEDALLION.x + Math.cos(r) * 33} y2={MEDALLION.y + Math.sin(r) * 33} strokeWidth={sw(2.4)} />;
        })}
      </g>
    </svg>
  );
}
