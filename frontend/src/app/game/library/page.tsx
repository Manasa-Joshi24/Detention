"use client";

import { RouteGuard } from "@/components/game";
import { LibraryScene } from "@/features/library";
import { LibraryTrialsScene } from "@/features/library/LibraryTrialsScene";
import { LIBRARY_TRIALS_VERSION } from "@/engine/libraryTrials";
import { useGameStore } from "@/stores";

export default function LibraryPage() {
  const version = useGameStore((state) => state.gameVersion);
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={2}>
      {version === LIBRARY_TRIALS_VERSION ? <LibraryTrialsScene /> : <LibraryScene />}
    </RouteGuard>
  );
}
