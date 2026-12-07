"use client";

export interface LabBackdropProps {
  securityUnlocked: boolean;
}

export function LabBackdrop({ securityUnlocked }: LabBackdropProps) {
  return (
    <svg
      viewBox="0 0 1280 800"
      className="w-full h-full block select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="labWall" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#100F25" />
          <stop offset="65%" stopColor="#0A0919" />
          <stop offset="100%" stopColor="#090814" />
        </linearGradient>
        <radialGradient id="labGlow" cx="50%" cy="42%" r="52%">
          <stop
            offset="0%"
            stopColor={securityUnlocked ? "#22C55E" : "#A855F7"}
            stopOpacity="0.2"
          />
          <stop offset="100%" stopColor="#090814" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1280" height="800" fill="url(#labWall)" />
      <rect width="1280" height="800" fill="url(#labGlow)" />

      {/* Lab Benches & Glassware Silhouettes */}
      <rect
        x="60"
        y="520"
        width="1160"
        height="22"
        rx="4"
        fill="#1B1836"
        stroke="#302F3D"
        strokeWidth="2"
      />
      <rect x="110" y="542" width="1060" height="220" fill="#121024" />

      {/* Glowing Beakers Left & Right */}
      <g stroke="#474554" strokeWidth="2.5">
        <path d="M 140 440 L 130 518 L 195 518 L 185 440 Z" fill="#211831" />
        <path d="M 142 478 L 135 514 L 190 514 L 183 478 Z" fill="#A855F7" fillOpacity="0.45" />
        <path d="M 1090 425 L 1075 518 L 1145 518 L 1130 425 Z" fill="#211831" />
        <path
          d="M 1086 472 L 1078 514 L 1142 514 L 1134 472 Z"
          fill={securityUnlocked ? "#22C55E" : "#6366F1"}
          fillOpacity="0.45"
        />
      </g>

      {/* Main Security Console Frame */}
      <rect
        x="430"
        y="120"
        width="420"
        height="340"
        rx="12"
        fill="#17152E"
        stroke={securityUnlocked ? "#22C55E" : "#474554"}
        strokeWidth="3"
      />
    </svg>
  );
}
