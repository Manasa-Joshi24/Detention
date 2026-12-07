"use client";

import type { StoryScene } from "@/types";

export interface StoryProgressIndicatorProps {
  scenes: readonly StoryScene[];
  currentIndex: number;
  onSelectScene: (index: number) => void;
}

export function StoryProgressIndicator({
  scenes,
  currentIndex,
  onSelectScene,
}: StoryProgressIndicatorProps) {
  const currentScene = scenes[currentIndex] ?? scenes[0];

  return (
    <div className="flex items-center gap-gutter-sm px-gutter-sm sm:px-gutter-md py-gutter-xs sm:py-gutter-sm rounded-full bg-surface-container/85 backdrop-blur-md border border-outline-variant">
      <span className="font-mono text-mono-sm text-gold tabular-nums sm:pr-gutter-sm sm:border-r sm:border-outline-variant">
        {currentScene.timeLabel}
      </span>

      <span className="text-outline sm:hidden" aria-hidden="true">
        •
      </span>

      <div
        className="hidden sm:flex items-center gap-gutter-xs"
        role="tablist"
        aria-label="Story scenes"
      >
        {scenes.map((scene, idx) => {
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={`Scene ${idx + 1}: ${scene.title}`}
              onClick={() => onSelectScene(idx)}
              className={`h-2.5 rounded-full transition-all duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isCurrent
                  ? "w-8 bg-primary"
                  : "w-4 bg-outline hover:bg-on-surface-variant"
              }`}
            />
          );
        })}
      </div>

      <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums sm:pl-gutter-sm">
        {currentIndex + 1} / {scenes.length}
      </span>
    </div>
  );
}
