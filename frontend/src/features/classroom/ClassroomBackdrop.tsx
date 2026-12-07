"use client";

import type { ClassroomHotspotId } from "@/types";

export interface ClassroomBackdropProps {
  solvedIds: readonly string[];
  drawerUnlocked: boolean;
  drawerOpened: boolean;
  keyCollected: boolean;
  doorUnlocked: boolean;
  activeHotspot: ClassroomHotspotId | null;
}

export function ClassroomBackdrop({
  solvedIds,
  drawerUnlocked,
  drawerOpened,
  keyCollected,
  doorUnlocked,
  activeHotspot,
}: ClassroomBackdropProps) {
  const blackboardSolved = solvedIds.includes("blackboard");
  const notebookSolved = solvedIds.includes("notebook");
  const textbookSolved = solvedIds.includes("textbook");

  return (
    <svg
      viewBox="0 0 1280 800"
      className="w-full h-full block select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="crWall" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#17152E" />
          <stop offset="68%" stopColor="#0E0C1D" />
          <stop offset="100%" stopColor="#090814" />
        </linearGradient>
        <linearGradient id="crFloor" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#141127" />
          <stop offset="100%" stopColor="#090814" />
        </linearGradient>
        <linearGradient id="crMoonShaft" x1="0%" y1="0%" x2="55%" y2="100%">
          <stop offset="0%" stopColor="#F0DBFF" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#6366F1" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#090814" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="crLampGlow" cx="50%" cy="35%" r="50%">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#090814" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="crKeyGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Wall & Floor */}
      <rect width="1280" height="530" fill="url(#crWall)" />
      <rect y="530" width="1280" height="270" fill="url(#crFloor)" />
      <line x1="0" y1="530" x2="1280" y2="530" stroke="#302F3D" strokeWidth="2" />
      <rect width="1280" height="800" fill="url(#crLampGlow)" />

      {/* Left Moonlit Windows */}
      <g fill="#1D1B3B" stroke="#3E3A5E" strokeWidth="3">
        <rect x="64" y="72" width="165" height="310" rx="8" />
        <line x1="146" y1="72" x2="146" y2="382" stroke="#3E3A5E" strokeWidth="2" />
        <line x1="64" y1="227" x2="229" y2="227" stroke="#3E3A5E" strokeWidth="2" />
      </g>
      <circle cx="114" cy="135" r="24" fill="#F0DBFF" fillOpacity="0.7" />
      <polygon points="64,382 229,382 470,800 120,800" fill="url(#crMoonShaft)" />

      {/* Wall Clock */}
      <g>
        <circle
          cx="555"
          cy="62"
          r="30"
          fill="#211831"
          stroke="#FBBF24"
          strokeOpacity="0.7"
          strokeWidth="2.5"
        />
        <line
          x1="555"
          y1="62"
          x2="555"
          y2="42"
          stroke="#FBBF24"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1="555"
          y1="62"
          x2="569"
          y2="62"
          stroke="#F0DBFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* 1. Blackboard */}
      <g>
        <rect
          x="340"
          y="115"
          width="430"
          height="215"
          rx="8"
          fill="#0B131E"
          stroke={
            activeHotspot === "blackboard"
              ? "#A855F7"
              : blackboardSolved
                ? "#22C55E"
                : "#5E5A75"
          }
          strokeWidth={activeHotspot === "blackboard" ? "4" : "3"}
        />
        <rect
          x="332"
          y="330"
          width="446"
          height="14"
          rx="3"
          fill="#2C2240"
          stroke="#474554"
          strokeWidth="2"
        />
        <path
          d="M380 175 L540 175 M380 218 L685 218 M380 262 L595 262"
          stroke={blackboardSolved ? "#22C55E" : "#C084FC"}
          strokeOpacity="0.55"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>

      {/* 6. Classroom Exit Door (Right Wall) */}
      <g>
        {doorUnlocked && (
          <rect
            x="1010"
            y="124"
            width="206"
            height="422"
            rx="10"
            fill="#22C55E"
            fillOpacity="0.16"
          />
        )}
        <rect
          x="1015"
          y="130"
          width="195"
          height="410"
          rx="6"
          fill={doorUnlocked ? "#162A24" : "#1C1732"}
          stroke={
            activeHotspot === "door"
              ? "#FBBF24"
              : doorUnlocked
                ? "#22C55E"
                : keyCollected
                  ? "#FBBF24"
                  : "#474554"
          }
          strokeWidth={activeHotspot === "door" || keyCollected ? "3.5" : "2.5"}
        />
        {/* Door Window */}
        <rect
          x="1052"
          y="165"
          width="121"
          height="112"
          rx="4"
          fill={doorUnlocked ? "#22C55E" : "#090814"}
          fillOpacity={doorUnlocked ? "0.28" : "0.85"}
          stroke="#474554"
          strokeWidth="2"
        />
        {/* Brass Handle */}
        <circle
          cx="1040"
          cy="352"
          r="9"
          fill={doorUnlocked ? "#22C55E" : "#FBBF24"}
        />
      </g>

      {/* Student Desk 1 + 2. Student Notebook */}
      <g>
        <rect
          x="85"
          y="505"
          width="280"
          height="32"
          rx="6"
          fill="#211831"
          stroke="#474554"
          strokeWidth="2"
        />
        <rect x="115" y="537" width="18" height="165" fill="#17152E" />
        <rect x="315" y="537" width="18" height="165" fill="#17152E" />
        {/* Notebook */}
        <rect
          x="150"
          y="468"
          width="150"
          height="95"
          rx="6"
          fill="#2A2145"
          stroke={
            activeHotspot === "notebook"
              ? "#A855F7"
              : notebookSolved
                ? "#22C55E"
                : "#818CF8"
          }
          strokeWidth="3"
        />
        <line
          x1="176"
          y1="496"
          x2="275"
          y2="496"
          stroke="#F0DBFF"
          strokeOpacity="0.6"
          strokeWidth="3"
        />
        <line
          x1="176"
          y1="520"
          x2="255"
          y2="520"
          stroke="#A5A3B5"
          strokeOpacity="0.6"
          strokeWidth="3"
        />
      </g>

      {/* Student Desk 2 + 3. School Textbook */}
      <g>
        <rect
          x="450"
          y="505"
          width="285"
          height="32"
          rx="6"
          fill="#211831"
          stroke="#474554"
          strokeWidth="2"
        />
        <rect x="480" y="537" width="18" height="165" fill="#17152E" />
        <rect x="688" y="537" width="18" height="165" fill="#17152E" />
        {/* Open Textbook */}
        <path
          d="M505 470 L592 480 L679 470 L679 560 L592 570 L505 560 Z"
          fill="#2C2240"
          stroke={
            activeHotspot === "textbook"
              ? "#A855F7"
              : textbookSolved
                ? "#22C55E"
                : "#A855F7"
          }
          strokeWidth="3"
        />
        <line
          x1="592"
          y1="480"
          x2="592"
          y2="570"
          stroke="#474554"
          strokeWidth="2"
        />
        <line
          x1="524"
          y1="504"
          x2="574"
          y2="508"
          stroke="#F0DBFF"
          strokeOpacity="0.5"
          strokeWidth="2.5"
        />
        <line
          x1="612"
          y1="508"
          x2="660"
          y2="504"
          stroke="#F0DBFF"
          strokeOpacity="0.5"
          strokeWidth="2.5"
        />
      </g>

      {/* 4. Teacher's Desk & Locked Drawer */}
      <g>
        <rect
          x="820"
          y="492"
          width="360"
          height="28"
          rx="6"
          fill="#2B1F3D"
          stroke="#5A4D73"
          strokeWidth="2.5"
        />
        <rect
          x="840"
          y="520"
          width="320"
          height="205"
          rx="6"
          fill="#17152E"
          stroke="#474554"
          strokeWidth="2.5"
        />
        {/* Drawer Front (slides down/out visually when opened) */}
        <g transform={drawerOpened ? "translate(-16, 22)" : "translate(0, 0)"}>
          {drawerOpened && (
            <rect
              x="872"
              y="520"
              width="216"
              height="68"
              rx="4"
              fill="#0E0C1D"
              stroke="#FBBF24"
              strokeOpacity="0.5"
              strokeWidth="2"
            />
          )}
          <rect
            x="864"
            y="542"
            width="232"
            height="112"
            rx="6"
            fill="#241B39"
            stroke={
              activeHotspot === "drawer"
                ? "#FBBF24"
                : drawerUnlocked
                  ? "#FBBF24"
                  : "#5E5A75"
            }
            strokeWidth={drawerUnlocked ? "3" : "2"}
          />
          <rect
            x="952"
            y="590"
            width="56"
            height="12"
            rx="6"
            fill={drawerUnlocked ? "#FBBF24" : "#8A869E"}
          />
        </g>

        {/* 5. Revealed Classroom Key inside Open Drawer */}
        {drawerOpened && !keyCollected && (
          <g>
            <circle cx="972" cy="542" r="44" fill="url(#crKeyGlow)" />
            <circle
              cx="954"
              cy="542"
              r="11"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="3.5"
            />
            <line
              x1="965"
              y1="542"
              x2="998"
              y2="542"
              stroke="#FBBF24"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <line
              x1="988"
              y1="542"
              x2="988"
              y2="553"
              stroke="#FBBF24"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <line
              x1="997"
              y1="542"
              x2="997"
              y2="551"
              stroke="#FBBF24"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
