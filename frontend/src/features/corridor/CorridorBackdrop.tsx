"use client";

export interface CorridorBackdropProps {
  monsterAwakened: boolean;
  doorUnlocked: boolean;
}

export function CorridorBackdrop({
  monsterAwakened,
  doorUnlocked,
}: CorridorBackdropProps) {
  return (
    <svg
      viewBox="0 0 1280 800"
      className="w-full h-full block select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="corWall" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#120F26" />
          <stop offset="65%" stopColor="#0B0919" />
          <stop offset="100%" stopColor="#090814" />
        </linearGradient>
        <radialGradient id="corAura" cx="50%" cy="45%" r="55%">
          <stop
            offset="0%"
            stopColor={monsterAwakened ? "#EF4444" : "#6366F1"}
            stopOpacity={monsterAwakened ? "0.24" : "0.18"}
          />
          <stop offset="100%" stopColor="#090814" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1280" height="800" fill="url(#corWall)" />
      <rect width="1280" height="800" fill="url(#corAura)" />

      {/* Perspective Corridor Walls & Lockers */}
      <path
        d="M 0 40 L 380 210 L 380 570 L 0 760 Z"
        fill="#17152E"
        stroke="#302F3D"
        strokeWidth="2.5"
      />
      <path
        d="M 1280 40 L 900 210 L 900 570 L 1280 760 Z"
        fill="#17152E"
        stroke="#302F3D"
        strokeWidth="2.5"
      />

      {/* Locker Vertical Slats */}
      <g stroke="#3E3A5E" strokeWidth="2" opacity="0.65">
        <line x1="90" y1="80" x2="90" y2="710" />
        <line x1="180" y1="120" x2="180" y2="665" />
        <line x1="275" y1="162" x2="275" y2="620" />
        <line x1="1190" y1="80" x2="1190" y2="710" />
        <line x1="1100" y1="120" x2="1100" y2="665" />
        <line x1="1005" y1="162" x2="1005" y2="620" />
      </g>

      {/* Distant Laboratory Exit Door */}
      <rect
        x="530"
        y="250"
        width="220"
        height="320"
        rx="8"
        fill={doorUnlocked ? "#162A24" : "#1C1732"}
        stroke={doorUnlocked ? "#22C55E" : "#474554"}
        strokeWidth="3"
      />
      <circle
        cx="718"
        cy="420"
        r="7"
        fill={doorUnlocked ? "#22C55E" : "#FBBF24"}
      />
    </svg>
  );
}
