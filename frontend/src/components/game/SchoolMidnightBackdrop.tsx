export interface MissingImageAsset {
  key: 'schoolExteriorMidnight';
  expectedPaths: readonly string[];
  purpose: string;
}

/**
 * Missing local image asset referenced by Stitch 01_welcome_desktop/mobile.
 * External Stitch CDN links are never hotlinked; a custom SVG/CSS silhouette
 * renders cleanly until a licensed local asset is placed in public/images/.
 */
export const MISSING_WELCOME_IMAGE_ASSET: MissingImageAsset = {
  key: 'schoolExteriorMidnight',
  expectedPaths: [
    '/images/school-exterior-midnight.webp',
    '/images/school-exterior-midnight.png',
  ],
  purpose:
    'Haunted Eastervale Academy exterior under a full midnight moon for the Welcome Screen backdrop',
};

const SCHOOL_EXTERIOR_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="moonDisc" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFDEAD" stop-opacity="0.96"/>
      <stop offset="68%" stop-color="#F0DBFF" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#F0DBFF" stop-opacity="0.32"/>
      <stop offset="45%" stop-color="#A855F7" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="skyWash" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#090814" stop-opacity="0.15"/>
      <stop offset="55%" stop-color="#17152E" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="buildingFill" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#17152E"/>
      <stop offset="100%" stop-color="#090814"/>
    </linearGradient>
    <linearGradient id="mistBand" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#490080" stop-opacity="0"/>
      <stop offset="60%" stop-color="#2F2EBE" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090814" stop-opacity="0.88"/>
    </linearGradient>
  </defs>

  <rect width="1440" height="900" fill="url(#skyWash)"/>

  <!-- Distant Starlight -->
  <g fill="#F0DBFF" opacity="0.55">
    <circle cx="148" cy="112" r="1.5"/>
    <circle cx="236" cy="178" r="1"/>
    <circle cx="332" cy="84" r="1.4"/>
    <circle cx="462" cy="146" r="1.1"/>
    <circle cx="964" cy="96" r="1.5"/>
    <circle cx="1090" cy="162" r="1"/>
    <circle cx="1210" cy="78" r="1.6"/>
    <circle cx="1324" cy="144" r="1.2"/>
    <circle cx="1386" cy="216" r="1"/>
    <circle cx="88" cy="238" r="1.2"/>
  </g>

  <!-- Full Moon & Halo -->
  <circle cx="720" cy="245" r="240" fill="url(#moonHalo)"/>
  <circle cx="720" cy="245" r="92" fill="url(#moonDisc)"/>
  <circle cx="696" cy="226" r="18" fill="#A5A3B5" opacity="0.14"/>
  <circle cx="744" cy="264" r="24" fill="#A5A3B5" opacity="0.11"/>

  <!-- Midnight Clouds -->
  <g fill="#211831" opacity="0.52">
    <ellipse cx="420" cy="250" rx="220" ry="26"/>
    <ellipse cx="1040" cy="220" rx="240" ry="24"/>
    <ellipse cx="760" cy="310" rx="310" ry="22" opacity="0.45"/>
  </g>

  <!-- Distant Pine Treeline -->
  <path
    d="M0 700 L0 605 L28 565 L52 605 L82 548 L112 602 L144 555 L178 608 L215 568 L246 610 L1185 610 L1220 558 L1254 606 L1288 544 L1322 604 L1358 560 L1394 604 L1422 574 L1440 598 L1440 700 Z"
    fill="#0E0C1D"
  />

  <!-- Eastervale Academy Silhouette -->
  <g fill="url(#buildingFill)" stroke="#302F3D" stroke-width="1.5">
    <!-- Left & Right Wings -->
    <rect x="210" y="510" width="290" height="215"/>
    <rect x="940" y="510" width="290" height="215"/>
    <polygon points="194,510 355,442 504,510"/>
    <polygon points="936,510 1085,442 1246,510"/>

    <!-- Side Dormers -->
    <polygon points="285,480 315,446 345,480"/>
    <polygon points="1095,480 1125,446 1155,480"/>

    <!-- Main Hall -->
    <rect x="495" y="458" width="450" height="267"/>
    <polygon points="480,458 720,382 960,458"/>

    <!-- Central Clock Tower & Spire -->
    <rect x="664" y="295" width="112" height="175"/>
    <polygon points="654,295 720,192 786,295"/>
    <line x1="720" y1="168" x2="720" y2="195" stroke="#A855F7" stroke-width="2.5"/>
  </g>

  <!-- Glowing Tower Clock Face -->
  <circle cx="720" cy="356" r="24" fill="#211831" stroke="#FBBF24" stroke-width="2.5" opacity="0.9"/>
  <line x1="720" y1="356" x2="720" y2="340" stroke="#FBBF24" stroke-width="2.2" stroke-linecap="round"/>
  <line x1="720" y1="356" x2="732" y2="356" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>

  <!-- Haunted Classroom & Wing Windows (Warm Gold + Faint Violet Glow) -->
  <g>
    <!-- Left Wing Windows -->
    <rect x="252" y="546" width="26" height="44" rx="12" fill="#FBBF24" opacity="0.28"/>
    <rect x="310" y="546" width="26" height="44" rx="12" fill="#A855F7" opacity="0.22"/>
    <rect x="368" y="546" width="26" height="44" rx="12" fill="#2C2240" opacity="0.85"/>
    <rect x="426" y="546" width="26" height="44" rx="12" fill="#FBBF24" opacity="0.45"/>

    <rect x="252" y="622" width="26" height="44" rx="4" fill="#2C2240" opacity="0.85"/>
    <rect x="310" y="622" width="26" height="44" rx="4" fill="#FBBF24" opacity="0.34"/>
    <rect x="368" y="622" width="26" height="44" rx="4" fill="#2C2240" opacity="0.85"/>
    <rect x="426" y="622" width="26" height="44" rx="4" fill="#6366F1" opacity="0.24"/>

    <!-- Center Hall Windows -->
    <rect x="536" y="504" width="28" height="54" rx="14" fill="#A855F7" opacity="0.28"/>
    <rect x="596" y="504" width="28" height="54" rx="14" fill="#FBBF24" opacity="0.58"/>
    <rect x="816" y="504" width="28" height="54" rx="14" fill="#2C2240" opacity="0.85"/>
    <rect x="876" y="504" width="28" height="54" rx="14" fill="#A855F7" opacity="0.32"/>

    <!-- Right Wing Windows -->
    <rect x="988" y="546" width="26" height="44" rx="12" fill="#2C2240" opacity="0.85"/>
    <rect x="1046" y="546" width="26" height="44" rx="12" fill="#A855F7" opacity="0.26"/>
    <rect x="1104" y="546" width="26" height="44" rx="12" fill="#FBBF24" opacity="0.48"/>
    <rect x="1162" y="546" width="26" height="44" rx="12" fill="#2C2240" opacity="0.85"/>

    <rect x="988" y="622" width="26" height="44" rx="4" fill="#6366F1" opacity="0.22"/>
    <rect x="1046" y="622" width="26" height="44" rx="4" fill="#2C2240" opacity="0.85"/>
    <rect x="1104" y="622" width="26" height="44" rx="4" fill="#2C2240" opacity="0.85"/>
    <rect x="1162" y="622" width="26" height="44" rx="4" fill="#FBBF24" opacity="0.32"/>
  </g>

  <!-- Arched Main Entrance & Lanterns -->
  <path d="M684 725 L684 620 A36 36 0 0 1 756 620 L756 725 Z" fill="#090814" stroke="#474554" stroke-width="2"/>
  <circle cx="670" cy="634" r="7" fill="#FBBF24" opacity="0.72"/>
  <circle cx="770" cy="634" r="7" fill="#FBBF24" opacity="0.72"/>

  <!-- Foreground Courtyard Iron Fence & Mist -->
  <rect x="0" y="720" width="1440" height="180" fill="url(#mistBand)"/>
  <g stroke="#302F3D" stroke-width="2" opacity="0.78">
    <line x1="0" y1="736" x2="648" y2="736"/>
    <line x1="792" y1="736" x2="1440" y2="736"/>
    <line x1="0" y1="762" x2="648" y2="762"/>
    <line x1="792" y1="762" x2="1440" y2="762"/>
  </g>
  <g fill="#17152E" stroke="#474554" stroke-width="1.5">
    <rect x="634" y="692" width="20" height="84" rx="2"/>
    <rect x="786" y="692" width="20" height="84" rx="2"/>
    <circle cx="644" cy="686" r="6" fill="#FBBF24" opacity="0.65"/>
    <circle cx="796" cy="686" r="6" fill="#FBBF24" opacity="0.65"/>
  </g>
</svg>
`.trim();

export const SCHOOL_MIDNIGHT_BACKDROP_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  SCHOOL_EXTERIOR_SVG,
)}`;
