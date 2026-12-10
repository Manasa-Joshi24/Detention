"use client";

import { useEffect, type RefObject } from "react";

/**
 * Writes the pointer position as --mx / --my (-1…1) on the scene root, at most
 * once per frame. Layers read those variables for parallax and the shield tilt.
 * Only fine pointers that can hover get it; touch and reduced motion stay still.
 */
export function useResultsParallax(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const scene = ref.current;
    if (!scene || !enabled) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      scene.style.setProperty("--mx", x.toFixed(3));
      scene.style.setProperty("--my", y.toFixed(3));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(apply);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x = Math.max(-1, Math.min(1, (event.clientX / window.innerWidth) * 2 - 1));
      y = Math.max(-1, Math.min(1, (event.clientY / window.innerHeight) * 2 - 1));
      schedule();
    };
    const onLeave = () => {
      x = 0;
      y = 0;
      schedule();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      if (frame) window.cancelAnimationFrame(frame);
      scene.style.removeProperty("--mx");
      scene.style.removeProperty("--my");
    };
  }, [ref, enabled]);
}
