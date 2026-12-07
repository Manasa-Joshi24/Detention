"use client";

export interface LibraryBackdropProps {
  doorUnlocked: boolean;
}

export function LibraryBackdrop({ doorUnlocked }: LibraryBackdropProps) {
  return (
    <svg
      viewBox="0 0 1280 800"
      className="w-full h-full block select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="libWall" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#120F28" />
          <stop offset="68%" stopColor="#0B091A" />
          <stop offset="100%" stopColor="#090814" />
        </linearGradient>
        <radialGradient id="libSpectralMist" cx="50%" cy="38%" r="52%">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#6366F1" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#090814" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="libLanternWarm" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1280" height="800" fill="url(#libWall)" />
      <rect width="1280" height="800" fill="url(#libSpectralMist)" />

      {/* Arched Moonlit Window */}
      <path
        d="M 540 240 L 540 125 A 100 100 0 0 1 740 125 L 740 240 Z"
        fill="#1D1A3B"
        stroke="#474554"
        strokeWidth="3"
      />
      <circle cx="620" cy="120" r="24" fill="#F0DBFF" fillOpacity="0.45" />

      {/* Left Towering Bookshelves */}
      <g fill="#17152E" stroke="#302F3D" strokeWidth="2.5">
        <rect x="40" y="75" width="230" height="580" rx="6" />
        <rect x="295" y="105" width="185" height="550" rx="6" />
      </g>
      <g stroke="#474554" strokeWidth="2">
        <line x1="55" y1="185" x2="255" y2="185" />
        <line x1="55" y1="295" x2="255" y2="295" />
        <line x1="55" y1="405" x2="255" y2="405" />
        <line x1="55" y1="515" x2="255" y2="515" />
        <line x1="310" y1="210" x2="465" y2="210" />
        <line x1="310" y1="320" x2="465" y2="320" />
        <line x1="310" y1="430" x2="465" y2="430" />
        <line x1="310" y1="540" x2="465" y2="540" />
      </g>

      {/* Glowing Tomes on Left Shelves */}
      <g fillOpacity="0.7">
        <rect x="70" y="135" width="16" height="46" rx="2" fill="#A855F7" />
        <rect x="140" y="245" width="18" height="46" rx="2" fill="#FBBF24" />
        <rect x="200" y="355" width="16" height="46" rx="2" fill="#6366F1" />
        <rect x="340" y="160" width="16" height="46" rx="2" fill="#22C55E" />
        <rect x="405" y="380" width="18" height="46" rx="2" fill="#A855F7" />
      </g>

      {/* Right Towering Bookshelves */}
      <g fill="#17152E" stroke="#302F3D" strokeWidth="2.5">
        <rect x="800" y="105" width="185" height="550" rx="6" />
        <rect x="1010" y="75" width="230" height="580" rx="6" />
      </g>
      <g stroke="#474554" strokeWidth="2">
        <line x1="815" y1="210" x2="970" y2="210" />
        <line x1="815" y1="320" x2="970" y2="320" />
        <line x1="815" y1="430" x2="970" y2="430" />
        <line x1="815" y1="540" x2="970" y2="540" />
        <line x1="1025" y1="185" x2="1225" y2="185" />
        <line x1="1025" y1="295" x2="1225" y2="295" />
        <line x1="1025" y1="405" x2="1225" y2="405" />
        <line x1="1025" y1="515" x2="1225" y2="515" />
      </g>

      {/* Center Corridor Exit Door */}
      <g>
        {doorUnlocked && (
          <rect
            x="558"
            y="292"
            width="164"
            height="332"
            rx="12"
            fill="#22C55E"
            fillOpacity="0.16"
          />
        )}
        <rect
          x="568"
          y="302"
          width="144"
          height="318"
          rx="8"
          fill={doorUnlocked ? "#162A24" : "#1C1732"}
          stroke={doorUnlocked ? "#22C55E" : "#474554"}
          strokeWidth={doorUnlocked ? "3.5" : "2.5"}
        />
        <circle
          cx="688"
          cy="465"
          r="7"
          fill={doorUnlocked ? "#22C55E" : "#FBBF24"}
        />
      </g>

      {/* Warm Hanging Lantern Glows */}
      <circle cx="495" cy="195" r="76" fill="url(#libLanternWarm)" />
      <circle cx="785" cy="195" r="76" fill="url(#libLanternWarm)" />
    </svg>
  );
}
