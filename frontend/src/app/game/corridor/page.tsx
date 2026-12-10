"use client";

import { RouteGuard } from "@/components/game";
import { CorridorScene } from "@/features/corridor";
import { HuntScene } from "@/features/corridor/HuntScene";
import { usesCorridorHunt } from "@/engine/corridorHunt";
import { useGameStore } from "@/stores";

export default function CorridorPage() {
  const version = useGameStore((state) => state.gameVersion);
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={3}>
      {usesCorridorHunt(version) ? <HuntScene /> : <CorridorScene />}
    </RouteGuard>
  );
}
