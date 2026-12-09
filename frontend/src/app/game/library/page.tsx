"use client";

import { RouteGuard } from "@/components/game";
import { LibraryScene } from "@/features/library";
import { LibraryTrialsScene } from "@/features/library/LibraryTrialsScene";
import { usesLibraryTrials } from "@/engine/libraryTrials";
import { useGameStore } from "@/stores";

export default function LibraryPage() {
  const version = useGameStore((state) => state.gameVersion);
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={2}>
      {usesLibraryTrials(version) ? <LibraryTrialsScene /> : <LibraryScene />}
    </RouteGuard>
  );
}
