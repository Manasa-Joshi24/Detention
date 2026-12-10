"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DoorOpen } from "lucide-react";
import { GameHud, RouteGuard } from "@/components/game";
import { Button } from "@/components/ui";
import { useGameStore } from "@/stores";
import { LAB_EXPERIMENT_VERSION } from "@/engine/laboratoryExperiment";
import { FinalGateScene } from "@/features/laboratory/FinalGateScene";
import { FinalEscapeCinematic } from "@/features/ending/FinalEscapeCinematic";
import { useEscapeFlow } from "@/features/ending/useEscapeFlow";

function EscapeGate() {
  const router = useRouter();
  const error = useGameStore(s => s.finalizationError);
  const [message,setMessage] = useState("");
  useEffect(() => { router.prefetch("/results"); }, [router]);
  // This variant confirms with the server first; the cinematic only plays for a confirmed escape.
  const { phase, flow } = useEscapeFlow("legacy", {
    confirm: () => useGameStore.getState().finalizeServerEscapeAction(),
    navigate: () => router.replace("/results"),
    onFailed: () => setMessage("The escape could not be confirmed. Try again."),
  });
  const busy = phase !== "idle";
  const playing = busy && phase !== "confirming";
  return <main className="relative flex min-h-dvh flex-col justify-between">
    <FinalEscapeCinematic phase={phase}
      onGateComplete={() => void flow.gateComplete()}
      onDreamComplete={() => flow.dreamComplete()}
      onSkip={() => flow.skip()} />
    <div className="relative z-10 flex min-h-dvh flex-col justify-between" inert={playing}>
      <GameHud subtitle="Main Exit Gate" showReturnToMapInSettings showReturnToMapButton />
      <div className="flex flex-col items-center gap-3 bg-gradient-to-t from-surface/90 to-transparent px-4 pb-8 pt-12">
        {(message || error) && <p role="alert">{error || message}</p>}
        <Button type="button" disabled={busy} data-testid="continue-to-results-btn"
          onClick={() => { setMessage(""); void flow.start(); }} leftIcon={<DoorOpen size={19}/>}>
          {busy ? "Confirming escape…" : "Open the Main Gate"}
        </Button>
      </div>
    </div>
  </main>;
}
export default function FinalEscapePage() {
  const version = useGameStore(state => state.gameVersion);
  return (
    <RouteGuard requireRegistration requireIntro requireAllLevelsCompleted>
      {version === LAB_EXPERIMENT_VERSION ? <FinalGateScene /> : <EscapeGate />}
    </RouteGuard>
  );
}
