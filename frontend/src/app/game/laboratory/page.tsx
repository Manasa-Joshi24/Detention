"use client";

import { RouteGuard } from "@/components/game";
import { LabScene } from "@/features/laboratory";
import { ExperimentScene } from "@/features/laboratory/ExperimentScene";
import { LAB_EXPERIMENT_VERSION } from "@/engine/laboratoryExperiment";
import { useGameStore } from "@/stores";

export default function ScienceLaboratoryPage() {
  const version = useGameStore(state => state.gameVersion);
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={4}>
      {version === LAB_EXPERIMENT_VERSION ? <ExperimentScene /> : <LabScene />}
    </RouteGuard>
  );
}
