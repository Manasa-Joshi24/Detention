"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useCinematicTransition } from "@/components/animations";
import { audioService } from "@/services";

/**
 * Shared cinematic exit used by every "Return to Home" control.
 * Plays the reverse first-person camera sequence, then runs the existing
 * home navigation once the 4s timeline reaches the exterior frame.
 */
export function useReturnToHome(): () => void {
  const router = useRouter();
  const { playTransition } = useCinematicTransition();

  return useCallback(() => {
    audioService.playSfx("click");
    void playTransition({
      direction: "reverse",
      onNavigate: () => router.push("/"),
    });
  }, [playTransition, router]);
}
