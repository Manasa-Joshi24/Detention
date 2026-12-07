"use client";

import { RouteGuard } from "@/components/game";
import { LabScene } from "@/features/laboratory";

export default function ScienceLaboratoryPage() {
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={4}>
      <LabScene />
    </RouteGuard>
  );
}
