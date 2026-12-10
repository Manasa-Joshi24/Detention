"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LockOpen } from "lucide-react";
import { useGameStore } from "@/stores";
import { audioService } from "@/services";
import { FinalEscapeCinematic } from "@/features/ending/FinalEscapeCinematic";
import { useEscapeFlow } from "@/features/ending/useEscapeFlow";
import styles from "./Experiment.module.css";

export function FinalGateScene() {
  const router = useRouter();
  const finalize = useGameStore(state => state.finalizeServerEscapeAction);
  const error = useGameStore(state => state.finalizationError);
  useEffect(() => { router.prefetch("/results"); }, [router]);

  // The server confirms the escape at the end of the gate shot, exactly as
  // before; the dream narrative and results only follow a confirmed escape.
  const { phase, flow } = useEscapeFlow("lab", {
    confirm: finalize,
    navigate: () => {
      audioService.playSfx("victory");
      router.replace("/results");
    },
  });
  const opening = phase !== "idle";

  return (
    <main className={styles.gate}>
      <FinalEscapeCinematic phase={phase}
        onGateComplete={() => void flow.gateComplete()}
        onDreamComplete={() => flow.dreamComplete()}
        onSkip={() => flow.skip()} />
      <div className={styles.gateControls} inert={opening}>
        <h1>The Main Gate</h1>
        <p>The lockdown has lifted. Dawn is breaking beyond the school.</p>
        {error && <p role="alert">{error}</p>}
        <button type="button" data-testid="unlock-main-gate" disabled={opening}
          onClick={() => void flow.start()}>
          <LockOpen size={20} /> {opening ? "Opening the gate…" : error ? "Retry final escape" : "Unlock the main gate"}
        </button>
      </div>
    </main>
  );
}
