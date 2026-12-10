"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LockOpen } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useGameStore } from "@/stores";
import { audioService } from "@/services";
import { LabPassageArt, LabPassageOverlay } from "./LabPassage";
import styles from "./Experiment.module.css";

export function FinalGateScene() {
  const router = useRouter();
  const finalize = useGameStore(state => state.finalizeServerEscapeAction);
  const error = useGameStore(state => state.finalizationError);
  const [opening, setOpening] = useState(false);
  const reducedByPreference = useGameStore(state => state.soundPreferences.reducedMotion);
  const reducedBySystem = useReducedMotion();
  const finishing = useRef(false);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    const response = await finalize();
    if (response.ok) {
      audioService.playSfx("victory");
      router.replace("/results");
    } else {
      finishing.current = false;
      setOpening(false);
    }
  }, [finalize, router]);

  return (
    <main className={styles.gate}>
      <LabPassageArt kind="main-gate" playing={false} />
      <div className={styles.gateControls} inert={opening}>
        <h1>The Main Gate</h1>
        <p>The lockdown has lifted. Dawn is breaking beyond the school.</p>
        {error && <p role="alert">{error}</p>}
        <button type="button" data-testid="unlock-main-gate" disabled={opening}
          onClick={() => setOpening(true)}>
          <LockOpen size={20} /> {opening ? "Opening the gate…" : error ? "Retry final escape" : "Unlock the main gate"}
        </button>
      </div>
      {opening && <LabPassageOverlay kind="main-gate"
        reduced={Boolean(reducedBySystem || reducedByPreference)} onFinish={finish} />}
    </main>
  );
}
