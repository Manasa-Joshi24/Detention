"use client";

import { RouteGuard } from "@/components/game";
import { ClassroomScene } from "@/features/classroom";

export default function ClassroomPage() {
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={1}>
      <ClassroomScene />
    </RouteGuard>
  );
}
