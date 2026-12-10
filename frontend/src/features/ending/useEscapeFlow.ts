"use client";

import { useEffect, useState } from "react";
import {
  createEscapeFlow,
  type EscapeFlowHandlers,
  type EscapeFlowPhase,
  type EscapeFlowVariant,
} from "./finalEscapeSequence";

/**
 * React binding for the escape flow: one controller per gate scene, which
 * owns server confirmation and the single navigation to /results. Handlers
 * are refreshed every render; late results after unmount are dropped.
 */
export function useEscapeFlow(variant: EscapeFlowVariant, handlers: EscapeFlowHandlers) {
  const [phase, setPhase] = useState<EscapeFlowPhase>("idle");
  const [flow] = useState(() => createEscapeFlow(variant, setPhase));

  useEffect(() => { flow.configure(handlers); });
  useEffect(() => {
    flow.attach();
    return () => flow.detach();
  }, [flow]);

  return { phase, flow };
}
