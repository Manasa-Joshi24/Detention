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

const SHEET = { width: 1983, height: 793, columns: 5, rows: 2 };

export function AvatarPortrait({ avatarId, size = "md", className = "" }: AvatarPortraitProps) {
  const avatar = AVATAR_BY_ID[avatarId] ?? AVATAR_BY_ID.maya;
  const width = SHEET.width / SHEET.columns;
  const height = SHEET.height / SHEET.rows;
  const column = avatar.portraitIndex % SHEET.columns;
  const row = Math.floor(avatar.portraitIndex / SHEET.columns);
  // Trim the grid dividers from the illustrated texture atlas.
  const viewBox = `${column * width + 2} ${row * height + 2} ${width - 4} ${height - 4}`;

  return (
    <svg viewBox={viewBox} preserveAspectRatio="xMidYMid slice" role="img"
      aria-label={`${avatar.name} portrait`}
      className={`${SIZE_CLASSES[size]} block overflow-hidden select-none ${className}`.trim()}
      style={{ backgroundColor: "#251635" }}>
      <image href="/images/registration/student-portraits.webp" width={SHEET.width} height={SHEET.height} />
    </svg>
  );
}
