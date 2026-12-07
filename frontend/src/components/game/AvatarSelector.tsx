"use client";

import type { AvatarId, AvatarOption } from "@/types";
import { AvatarPortrait } from "./AvatarPortrait";

export interface AvatarSelectorProps {
  options: readonly AvatarOption[];
  selectedAvatarId: AvatarId;
  onSelectAvatar: (avatarId: AvatarId) => void;
}

export function AvatarSelector({
  options,
  selectedAvatarId,
  onSelectAvatar,
}: AvatarSelectorProps) {
  return (
    <div className="flex flex-col gap-gutter-xs sm:gap-gutter-sm">
      <span className="font-label text-label-lg text-on-surface">
        Choose Your Character
      </span>
      <div
        role="radiogroup"
        aria-label="Character avatar selection"
        className="grid grid-cols-4 gap-gutter-sm sm:gap-gutter-md"
      >
        {options.map((avatar) => {
          const isSelected = avatar.id === selectedAvatarId;
          return (
            <button
              key={avatar.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${avatar.name} — ${avatar.trait}`}
              onClick={() => onSelectAvatar(avatar.id)}
              className={[
                "group rounded-lg p-1 sm:p-gutter-xs flex flex-col items-center gap-1 sm:gap-gutter-xs transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
                isSelected
                  ? "bg-primary-container/40 border-2 border-primary shadow-[0_0_16px_rgba(168,85,247,0.35)]"
                  : "bg-surface-container-low border border-outline-variant hover:border-primary",
              ].join(" ")}
            >
              <div className="w-full aspect-square overflow-hidden rounded-sm sm:rounded-md">
                <AvatarPortrait avatarId={avatar.id} size="sm" />
              </div>
              <span className="font-label text-label-sm text-on-surface">
                {avatar.shortName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
