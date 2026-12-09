"use client";

import { RouteGuard } from "@/components/game";
import { CorridorScene } from "@/features/corridor";
import { HuntScene } from "@/features/corridor/HuntScene";
import { CORRIDOR_HUNT_VERSION } from "@/engine/corridorHunt";
import { useGameStore } from "@/stores";

export default function CorridorPage() {
  const version = useGameStore((state) => state.gameVersion);
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={3}>
      {version === CORRIDOR_HUNT_VERSION ? <HuntScene /> : <CorridorScene />}
    </RouteGuard>
  );
}
