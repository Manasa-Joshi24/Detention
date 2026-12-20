"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LEVEL_METADATA_BY_ID } from "@/data";
import { useHydrated } from "@/hooks";
import { useGameStore } from "@/stores";
import type { LevelId } from "@/types";
import { hasRegisteredSession } from "@/utils";

export interface RouteGuardProps {
  children: ReactNode;
  requireRegistration?: boolean;
  requireIntro?: boolean;
  redirectIfIntroCompleted?: boolean;
  requiredLevel?: LevelId;
  requireAllLevelsCompleted?: boolean;
  requireFinalCompleted?: boolean;
}

export function RouteGuard({
  children,
  requireRegistration = true,
  requireIntro = false,
  redirectIfIntroCompleted = false,
  requiredLevel,
  requireAllLevelsCompleted = false,
  requireFinalCompleted = false,
}: RouteGuardProps) {
  const router = useRouter();
  const hydrated = useHydrated();

  const sessionId = useGameStore((state) => state.sessionId);
  const sessionSource = useGameStore((state) => state.sessionSource);
  const playerName = useGameStore((state) => state.playerName);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const introCompleted = useGameStore((state) => state.introCompleted);
  const unlockedLevels = useGameStore((state) => state.unlockedLevels);
  const completedLevels = useGameStore((state) => state.completedLevels);
  const finalResult = useGameStore((state) => state.finalResult);
  const reconcileServerSessionAction = useGameStore(
    (state) => state.reconcileServerSessionAction,
  );
  const reconciledSessionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated || sessionSource !== "server" || !sessionId) return;
    if (reconciledSessionRef.current === sessionId) return;
    reconciledSessionRef.current = sessionId;
    void reconcileServerSessionAction();
  }, [hydrated, sessionSource, sessionId, reconcileServerSessionAction]);

  const isRegistered = hasRegisteredSession({
    sessionId,
    playerName,
    gameStatus,
  });

  const isLevelUnlocked =
    requiredLevel === undefined || unlockedLevels.includes(requiredLevel);

  const allLevelsCompleted =
    !requireAllLevelsCompleted ||
    ([1, 2, 3, 4] as const).every((id) => completedLevels.includes(id));

  const isFinalCompleted =
    !requireFinalCompleted ||
    (gameStatus === "completed" && Boolean(finalResult));

  const shouldRedirect =
    hydrated &&
    ((requireRegistration && !isRegistered) ||
      (redirectIfIntroCompleted && isRegistered && introCompleted) ||
      (requireIntro && isRegistered && !introCompleted) ||
      (requiredLevel !== undefined && isRegistered && introCompleted && !isLevelUnlocked) ||
      (requireAllLevelsCompleted && isRegistered && introCompleted && !allLevelsCompleted) ||
      (requireFinalCompleted && isRegistered && introCompleted && !isFinalCompleted));

  useEffect(() => {
    if (!hydrated) return;

    if (requireRegistration && !isRegistered) {
      router.replace("/register");
      return;
    }

    if (redirectIfIntroCompleted && isRegistered && introCompleted) {
      router.replace("/map");
      return;
    }

    if (requireIntro && isRegistered && !introCompleted) {
      router.replace("/introduction");
      return;
    }

    if (requiredLevel !== undefined && !isLevelUnlocked) {
      const slug = LEVEL_METADATA_BY_ID[requiredLevel]?.slug ?? "classroom";
      router.replace(`/map?locked=${slug}`);
      return;
    }

    if (requireAllLevelsCompleted && !allLevelsCompleted) {
      router.replace("/map");
      return;
    }

    if (requireFinalCompleted && !isFinalCompleted) {
      router.replace(
        ([1, 2, 3, 4] as const).every((id) => completedLevels.includes(id))
          ? "/escape"
          : "/map",
      );
    }
  }, [
    hydrated,
    requireRegistration,
    isRegistered,
    redirectIfIntroCompleted,
    introCompleted,
    requireIntro,
    requiredLevel,
    isLevelUnlocked,
    requireAllLevelsCompleted,
    allLevelsCompleted,
    requireFinalCompleted,
    isFinalCompleted,
    completedLevels,
    router,
  ]);

  if (!hydrated || shouldRedirect) {
    return (
      <div className="min-h-dvh w-full bg-surface text-on-surface flex items-center justify-center p-gutter-lg">
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl bg-surface-container/85 border border-outline-variant px-gutter-xl py-gutter-lg font-mono text-mono-sm text-on-surface-variant"
        >
          Loading Eastervale Academy session...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
