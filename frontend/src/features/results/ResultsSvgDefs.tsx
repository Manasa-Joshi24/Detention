/**
 * Shared metal and fabric paints for every scoreboard SVG, defined once.
 * Gradients use objectBoundingBox units, so each shape gets its own sheen.
 */
export const GOLD = "url(#results-gold)";
export const GOLD_RIM = "url(#results-gold-rim)";
export const GOLD_EDGE = "url(#results-gold-edge)";
export const CRIMSON = "url(#results-crimson)";
export const SHIELD_CORE = "url(#results-shield-core)";
export const BANNER = "url(#results-banner)";

export function ResultsSvgDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      <defs>
        <linearGradient id="results-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4c8" />
          <stop offset=".24" stopColor="#f6cf70" />
          <stop offset=".5" stopColor="#d4962f" />
          <stop offset=".6" stopColor="#8d5714" />
          <stop offset=".8" stopColor="#e6b04e" />
          <stop offset="1" stopColor="#fbe1a0" />
        </linearGradient>
        <linearGradient id="results-gold-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0bd" />
          <stop offset=".22" stopColor="#e7ae49" />
          <stop offset=".46" stopColor="#7d4a10" />
          <stop offset=".62" stopColor="#f3c868" />
          <stop offset=".82" stopColor="#a56b1d" />
          <stop offset="1" stopColor="#f6d488" />
        </linearGradient>
        <linearGradient id="results-gold-edge" x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#fffbe8" stopOpacity=".95" />
          <stop offset=".35" stopColor="#fff1c4" stopOpacity=".18" />
          <stop offset="1" stopColor="#fff1c4" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="results-crimson" cx=".5" cy=".3" r=".75">
          <stop offset="0" stopColor="#b7262e" />
          <stop offset=".5" stopColor="#6e0f17" />
          <stop offset="1" stopColor="#2a0509" />
        </radialGradient>
        <radialGradient id="results-shield-core" cx=".5" cy=".38" r=".7">
          <stop offset="0" stopColor="#35281b" />
          <stop offset=".55" stopColor="#17110e" />
          <stop offset="1" stopColor="#090708" />
        </radialGradient>
        <linearGradient id="results-banner" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b060c" />
          <stop offset=".18" stopColor="#8c1820" />
          <stop offset=".34" stopColor="#520a11" />
          <stop offset=".55" stopColor="#9b1f27" />
          <stop offset=".74" stopColor="#5a0b12" />
          <stop offset="1" stopColor="#2c0408" />
        </linearGradient>
        <filter id="results-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 .86  0 0 0 0 .62  0 0 0 .55 0" />
        </filter>
      </defs>
    </svg>
  );
}
