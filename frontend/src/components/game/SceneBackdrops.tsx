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

const STORY_SCENE_1_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="lateSun" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#452800"/>
      <stop offset="45%" stop-color="#211831"/>
      <stop offset="100%" stop-color="#090814"/>
    </linearGradient>
    <radialGradient id="amberGlow" cx="72%" cy="32%" r="48%">
      <stop offset="0%" stop-color="#FBBF24" stop-opacity="0.45"/>
      <stop offset="50%" stop-color="#F59E0B" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1440" height="900" fill="url(#lateSun)"/>
  <rect width="1440" height="900" fill="url(#amberGlow)"/>
  <!-- School Hallway Lockers & Perspective -->
  <path d="M0 160 L480 280 L480 680 L0 840 Z" fill="#17152E" stroke="#302F3D" stroke-width="2"/>
  <path d="M1440 160 L960 280 L960 680 L1440 840 Z" fill="#17152E" stroke="#302F3D" stroke-width="2"/>
  <rect x="480" y="280" width="480" height="400" fill="#211831" stroke="#474554" stroke-width="2"/>
  <!-- Golden Exit Doors -->
  <rect x="640" y="390" width="160" height="290" fill="#432C00" stroke="#FBBF24" stroke-opacity="0.6" stroke-width="2"/>
  <circle cx="720" cy="210" r="34" fill="#211831" stroke="#FBBF24" stroke-width="3"/>
  <line x1="720" y1="210" x2="720" y2="188" stroke="#FBBF24" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="720" y1="210" x2="736" y2="222" stroke="#FBBF24" stroke-width="2.5" stroke-linecap="round"/>
</svg>
`;

const STORY_SCENE_2_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="duskRoom" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#17152E"/>
      <stop offset="55%" stop-color="#211831"/>
      <stop offset="100%" stop-color="#090814"/>
    </linearGradient>
    <radialGradient id="duskWindow" cx="25%" cy="30%" r="45%">
      <stop offset="0%" stop-color="#6366F1" stop-opacity="0.34"/>
      <stop offset="60%" stop-color="#490080" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1440" height="900" fill="url(#duskRoom)"/>
  <rect width="1440" height="900" fill="url(#duskWindow)"/>
  <rect x="170" y="110" width="290" height="370" rx="12" fill="#2F2EBE" fill-opacity="0.22" stroke="#474554" stroke-width="3"/>
  <!-- Open Notebook on Desk -->
  <rect x="440" y="590" width="560" height="220" rx="10" fill="#17152E" stroke="#474554" stroke-width="3"/>
  <path d="M580 560 L720 572 L860 560 L860 650 L720 662 L580 650 Z" fill="#2C2240" stroke="#A855F7" stroke-opacity="0.45" stroke-width="2"/>
  <line x1="720" y1="572" x2="720" y2="662" stroke="#474554" stroke-width="2"/>
</svg>
`;

const STORY_SCENE_3_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="midnightMoon" cx="50%" cy="22%" r="45%">
      <stop offset="0%" stop-color="#F0DBFF" stop-opacity="0.34"/>
      <stop offset="45%" stop-color="#A855F7" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="1440" height="900" fill="#090814"/>
  <rect width="1440" height="900" fill="url(#midnightMoon)"/>
  <!-- Locked Classroom Door & Midnight Clock -->
  <rect x="615" y="290" width="210" height="390" rx="8" fill="#17152E" stroke="#474554" stroke-width="3"/>
  <circle cx="720" cy="185" r="44" fill="#211831" stroke="#FBBF24" stroke-width="3"/>
  <line x1="720" y1="185" x2="720" y2="154" stroke="#FBBF24" stroke-width="3" stroke-linecap="round"/>
  <line x1="720" y1="185" x2="720" y2="160" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>
  <!-- Iron Padlock Glow -->
  <rect x="694" y="455" width="52" height="58" rx="8" fill="#450A0A" stroke="#EF4444" stroke-width="2.5"/>
  <path d="M704 455 V438 A16 16 0 0 1 736 438 V455" fill="none" stroke="#EF4444" stroke-width="3"/>
</svg>
`;

const STORY_SCENE_4_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="parchmentAura" cx="50%" cy="46%" r="48%">
      <stop offset="0%" stop-color="#A855F7" stop-opacity="0.45"/>
      <stop offset="45%" stop-color="#6366F1" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="1440" height="900" fill="#090814"/>
  <rect width="1440" height="900" fill="url(#parchmentAura)"/>
  <!-- Glowing Parchment Note & Four Arcane Seals -->
  <rect x="460" y="210" width="520" height="380" rx="18" fill="#211831" stroke="#A855F7" stroke-width="2.5"/>
  <circle cx="560" cy="340" r="36" fill="#490080" stroke="#A855F7" stroke-width="2"/>
  <circle cx="668" cy="340" r="36" fill="#2F2EBE" stroke="#6366F1" stroke-width="2"/>
  <circle cx="776" cy="340" r="36" fill="#432C00" stroke="#FBBF24" stroke-width="2"/>
  <circle cx="884" cy="340" r="36" fill="#0B3B1E" stroke="#22C55E" stroke-width="2"/>
  <line x1="540" y1="435" x2="900" y2="435" stroke="#F0DBFF" stroke-opacity="0.45" stroke-width="4" stroke-linecap="round"/>
  <line x1="580" y1="475" x2="860" y2="475" stroke="#A5A3B5" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"/>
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

export const STORY_BACKDROP_URIS = {
  scene1: toSvgDataUri(STORY_SCENE_1_SVG),
  scene2: toSvgDataUri(STORY_SCENE_2_SVG),
  scene3: toSvgDataUri(STORY_SCENE_3_SVG),
  scene4: toSvgDataUri(STORY_SCENE_4_SVG),
} as const;

export const SCHOOL_FLOORPLAN_BACKDROP_URI = toSvgDataUri(SCHOOL_FLOORPLAN_SVG);
