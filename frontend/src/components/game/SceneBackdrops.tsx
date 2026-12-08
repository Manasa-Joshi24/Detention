function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const CLASSROOM_MOONLIGHT_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="roomWall" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#17152E"/>
      <stop offset="65%" stop-color="#0E0C1D"/>
      <stop offset="100%" stop-color="#090814"/>
    </linearGradient>
    <linearGradient id="moonBeam" x1="0%" y1="0%" x2="60%" y2="100%">
      <stop offset="0%" stop-color="#F0DBFF" stop-opacity="0.22"/>
      <stop offset="50%" stop-color="#6366F1" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1440" height="900" fill="url(#roomWall)"/>
  <!-- Tall Classroom Windows -->
  <g fill="#211831" stroke="#302F3D" stroke-width="3">
    <rect x="140" y="95" width="180" height="360" rx="10"/>
    <rect x="370" y="95" width="180" height="360" rx="10"/>
    <rect x="920" y="95" width="180" height="360" rx="10"/>
    <rect x="1150" y="95" width="180" height="360" rx="10"/>
  </g>
  <!-- Moonlight Shafts -->
  <polygon points="140,455 320,455 540,900 220,900" fill="url(#moonBeam)"/>
  <polygon points="920,455 1100,455 1360,900 1000,900" fill="url(#moonBeam)"/>
  <!-- Blackboard -->
  <rect x="590" y="140" width="280" height="190" rx="6" fill="#0B131E" stroke="#474554" stroke-width="4"/>
  <path d="M625 205 L780 205 M625 245 L830 245 M625 285 L735 285" stroke="#A855F7" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>
  <!-- Desks Silhouette -->
  <g fill="#17152E" stroke="#302F3D" stroke-width="2">
    <rect x="210" y="610" width="170" height="24" rx="4"/>
    <rect x="240" y="634" width="16" height="110"/>
    <rect x="334" y="634" width="16" height="110"/>
    <rect x="635" y="590" width="200" height="28" rx="4"/>
    <rect x="665" y="618" width="18" height="130"/>
    <rect x="787" y="618" width="18" height="130"/>
    <rect x="1030" y="610" width="170" height="24" rx="4"/>
    <rect x="1060" y="634" width="16" height="110"/>
    <rect x="1154" y="634" width="16" height="110"/>
  </g>
</svg>
`;

const SCHOOL_FLOORPLAN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
  <defs>
    <pattern id="blueprintGrid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#302F3D" stroke-width="1" stroke-opacity="0.55"/>
    </pattern>
  </defs>
  <rect width="1200" height="720" fill="#0E0C1D"/>
  <rect width="1200" height="720" fill="url(#blueprintGrid)"/>
  <g stroke="#474554" stroke-width="2" fill="#17152E" fill-opacity="0.55">
    <rect x="70" y="130" width="220" height="190" rx="8"/>
    <rect x="330" y="130" width="240" height="190" rx="8"/>
    <rect x="610" y="130" width="250" height="190" rx="8"/>
    <rect x="900" y="130" width="230" height="190" rx="8"/>
    <rect x="200" y="380" width="800" height="200" rx="8"/>
  </g>
</svg>
`;

export const CLASSROOM_MOONLIGHT_BACKDROP_URI = toSvgDataUri(
  CLASSROOM_MOONLIGHT_SVG,
);

export const SCHOOL_FLOORPLAN_BACKDROP_URI = toSvgDataUri(SCHOOL_FLOORPLAN_SVG);
