"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DoorOpen } from "lucide-react";
import { GameHud, RouteGuard } from "@/components/game";
import { Button } from "@/components/ui";
import { useDoorTransition } from "@/components/animations/DoorTransitionProvider";
import { gateCourt } from "@/data/doorTransitions";
import { useGameStore } from "@/stores";
import { LAB_EXPERIMENT_VERSION } from "@/engine/laboratoryExperiment";
import { FinalGateScene } from "@/features/laboratory/FinalGateScene";

function EscapeGate() {
  const router = useRouter();
  const { playDoorTransition } = useDoorTransition();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const error = useGameStore(s => s.finalizationError);
  const [message,setMessage] = useState("");
  async function leave() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    const result = await useGameStore.getState().finalizeServerEscapeAction();
    if (result.ok && playDoorTransition(5, 6, () => router.replace("/results"))) return;
    pending.current = false;
    setBusy(false);
    setMessage("The escape could not be confirmed. Try again.");
  }
  return <main className="relative flex min-h-dvh flex-col justify-between bg-cover bg-center"
    style={{backgroundImage:`url("${gateCourt}")`}}>
    <GameHud subtitle="Main Exit Gate" showReturnToMapInSettings showReturnToMapButton />
    <div className="flex flex-col items-center gap-3 bg-gradient-to-t from-surface/90 to-transparent px-4 pb-8 pt-12">
      {(message || error) && <p role="alert">{error || message}</p>}
      <Button type="button" disabled={busy} data-testid="continue-to-results-btn" onClick={()=>void leave()} leftIcon={<DoorOpen size={19}/>}>
        {busy ? "Confirming escape…" : "Open the Main Gate"}
      </Button>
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
