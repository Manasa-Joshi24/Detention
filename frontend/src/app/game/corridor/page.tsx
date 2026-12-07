"use client";

import { RouteGuard } from "@/components/game";
import { CorridorScene } from "@/features/corridor";

export default function CorridorPage() {
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={3}>
      <CorridorScene />
    </RouteGuard>
  );
}
