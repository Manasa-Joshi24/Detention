import type { AvatarId } from "@/types";
import { AVATAR_BY_ID } from "@/data";

export interface AvatarPortraitProps {
  avatarId: AvatarId;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarPortraitProps["size"]>, string> = {
  sm: "w-full h-full",
  md: "w-16 h-16",
  lg: "w-40 h-40",
};

interface AvatarVisualPalette {
  bgStart: string;
  bgEnd: string;
  hair: string;
  jacket: string;
  accent: string;
  skin: string;
  prop: "glasses" | "flashlight" | "headphones" | "lantern";
}

const AVATAR_PALETTES: Record<AvatarId, AvatarVisualPalette> = {
  leo: {
    bgStart: "#2F2EBE",
    bgEnd: "#17152E",
    hair: "#1E1B4B",
    jacket: "#312E81",
    accent: "#6366F1",
    skin: "#E2B89B",
    prop: "glasses",
  },
  maya: {
    bgStart: "#490080",
    bgEnd: "#17152E",
    hair: "#111827",
    jacket: "#581C87",
    accent: "#A855F7",
    skin: "#F1C9A8",
    prop: "flashlight",
  },
  zane: {
    bgStart: "#432C00",
    bgEnd: "#17152E",
    hair: "#292524",
    jacket: "#78350F",
    accent: "#FBBF24",
    skin: "#C68B59",
    prop: "headphones",
  },
  aria: {
    bgStart: "#0B3B1E",
    bgEnd: "#17152E",
    hair: "#0F172A",
    jacket: "#14532D",
    accent: "#22C55E",
    skin: "#F5D0B5",
    prop: "lantern",
  },
};

export function AvatarPortrait({
  avatarId,
  size = "md",
  className = "",
}: AvatarPortraitProps) {
  const avatar = AVATAR_BY_ID[avatarId] ?? AVATAR_BY_ID.maya;
  const palette = AVATAR_PALETTES[avatar.id];
  const gradientId = `avatar-bg-${avatar.id}`;

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${avatar.name} portrait`}
      className={`${SIZE_CLASSES[size]} block select-none ${className}`.trim()}
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.bgStart} />
          <stop offset="100%" stopColor={palette.bgEnd} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#${gradientId})`} />
      <circle
        cx="94"
        cy="24"
        r="16"
        fill={palette.accent}
        fillOpacity="0.22"
      />
      {/* Shoulders & Jacket */}
      <path
        d="M22 120 C24 90, 42 82, 60 82 C78 82, 96 90, 98 120 Z"
        fill={palette.jacket}
      />
      <path d="M52 82 L60 98 L68 82 Z" fill={palette.accent} opacity="0.85" />
      {/* Neck & Head */}
      <rect x="53" y="68" width="14" height="18" rx="6" fill={palette.skin} />
      <circle cx="60" cy="52" r="21" fill={palette.skin} />
      {/* Hair Silhouette */}
      <path
        d="M38 50 C38 30, 82 30, 82 50 C76 41, 66 38, 60 39 C50 39, 43 43, 38 50 Z"
        fill={palette.hair}
      />
      {avatar.id === "maya" || avatar.id === "aria" ? (
        <path
          d="M38 49 C35 66, 40 76, 45 78 L46 60 Z M82 49 C85 66, 80 76, 75 78 L74 60 Z"
          fill={palette.hair}
        />
      ) : null}
      {/* Eyes */}
      <circle cx="52" cy="54" r="2.3" fill="#090814" />
      <circle cx="68" cy="54" r="2.3" fill="#090814" />
      {/* Character Prop */}
      {palette.prop === "glasses" && (
        <g fill="none" stroke="#F0DBFF" strokeWidth="1.8">
          <rect x="45" y="49" width="13" height="9" rx="2.5" />
          <rect x="62" y="49" width="13" height="9" rx="2.5" />
          <line x1="58" y1="53" x2="62" y2="53" />
        </g>
      )}
      {palette.prop === "flashlight" && (
        <g>
          <polygon points="86,88 112,72 112,102" fill="#FBBF24" opacity="0.25" />
          <rect x="78" y="86" width="12" height="6" rx="2" fill="#FBBF24" />
        </g>
      )}
      {palette.prop === "headphones" && (
        <g fill="none" stroke="#FBBF24" strokeWidth="3">
          <path d="M38 52 A22 22 0 0 1 82 52" />
          <rect x="35" y="48" width="6" height="12" rx="3" fill="#FBBF24" />
          <rect x="79" y="48" width="6" height="12" rx="3" fill="#FBBF24" />
        </g>
      )}
      {palette.prop === "lantern" && (
        <circle cx="90" cy="92" r="7" fill="#22C55E" opacity="0.7" />
      )}
    </svg>
  );
}
