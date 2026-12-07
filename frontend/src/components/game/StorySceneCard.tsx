"use client";

import { ArrowRight, ChevronLeft } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui";
import type { StoryScene } from "@/types";

export interface StorySceneCardProps {
  scene: StoryScene;
  totalScenes: number;
  currentIndex: number;
  onSelectScene: (index: number) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function StorySceneCard({
  scene,
  totalScenes,
  currentIndex,
  onSelectScene,
  onPrevious,
  onNext,
}: StorySceneCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === totalScenes - 1;

  return (
    <AnimatePresence mode="wait">
      <motion.article
        key={scene.id}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.25,
          ease: [0.2, 0, 0, 1],
        }}
        className="w-full rounded-xl bg-surface-container/90 backdrop-blur-md border border-primary/40 p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md shadow-[0_0_36px_rgba(9,8,20,0.85)]"
      >
        <header className="flex items-center justify-between gap-gutter-md">
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-primary-container text-on-primary-container border border-primary/40 font-label text-label-sm">
            {scene.badge}
          </span>

          <span className="hidden sm:inline font-mono text-mono-sm text-on-surface-variant">
            PROLOGUE
          </span>

          {/* Mobile inline progress dots */}
          <div className="flex sm:hidden items-center gap-1" aria-hidden="true">
            {Array.from({ length: totalScenes }, (_, idx) => (
              <button
                key={idx}
                type="button"
                tabIndex={-1}
                onClick={() => onSelectScene(idx)}
                className={`h-2 rounded-full transition-all duration-state-change ${
                  idx === currentIndex
                    ? "w-5 bg-primary"
                    : "w-2.5 bg-outline"
                }`}
              />
            ))}
          </div>
        </header>

        <div className="flex flex-col gap-gutter-xs sm:gap-gutter-sm">
          <h1 className="font-headline text-headline-sm sm:text-headline-md text-on-surface">
            {scene.title}
          </h1>
          <p className="font-body text-body-md sm:text-body-lg text-on-surface-variant max-w-prose text-pretty">
            {scene.description}
          </p>
        </div>

        <footer className="flex flex-row items-center justify-between gap-gutter-sm pt-gutter-sm sm:pt-gutter-md border-t border-outline-variant">
          <Button
            type="button"
            variant="ghost"
            size="md"
            disabled={isFirst}
            onClick={onPrevious}
            leftIcon={<ChevronLeft size={18} aria-hidden="true" />}
            className={isFirst ? "invisible pointer-events-none" : ""}
          >
            Previous
          </Button>

          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={onNext}
            rightIcon={<ArrowRight size={20} aria-hidden="true" />}
          >
            {isLast ? "Enter School" : "Continue"}
          </Button>
        </footer>
      </motion.article>
    </AnimatePresence>
  );
}
