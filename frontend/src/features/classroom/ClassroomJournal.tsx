"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  KeyRound,
  NotebookText,
  ScrollText,
  Sparkles,
} from "lucide-react";
import type { ClassroomState } from "@/types";
import styles from "./ClassroomAtmosphere.module.css";

const asset = (name: string) => `/images/classroom/assets/${name}`;

export interface ClassroomJournalProps {
  classroom: ClassroomState;
  solvedCount: number;
  instructions: readonly string[];
  hasKeyInInventory: boolean;
  nextObjectiveText: string;
  /** Opens the fragment reconstruction overlay (or a read-only review once joined). */
  onOpenFragments: () => void;
  /** Briefly highlight the freshly recorded lock order. */
  lockOrderHighlight?: boolean;
  /** Increments when the key lands in the satchel; drives the arrival highlight. */
  keySlotPulse?: number;
  keyInventoryRef: RefObject<HTMLDivElement | null>;
}

export function ClassroomJournal({
  classroom,
  solvedCount,
  instructions,
  hasKeyInInventory,
  nextObjectiveText,
  onOpenFragments,
  lockOrderHighlight = false,
  keySlotPulse = 0,
  keyInventoryRef,
}: ClassroomJournalProps) {
  const [expanded, setExpanded] = useState(true);
  const highlightLockClue = classroom.activeHotspot === "drawer" && !classroom.doorUnlocked;
  const isExpanded = expanded || highlightLockClue || lockOrderHighlight;
  const inventoryRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!highlightLockClue && !lockOrderHighlight) return;
    const frame = window.requestAnimationFrame(() => {
      inventoryRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [highlightLockClue, lockOrderHighlight]);

  return (
    <aside
      aria-label="Investigation Journal"
      data-open={isExpanded}
      data-lock-clue-active={highlightLockClue}
      className={styles.journal}
    >
      <div className={styles.journalHeader}>
        <div className={styles.journalTitleRow}>
          <span className={styles.journalSeal} aria-hidden="true">
            <NotebookText size={15} />
          </span>
          <h2><span>Investigation</span><span>Journal</span></h2>
          <button
            type="button"
            onClick={() => setExpanded((prev) => highlightLockClue || !prev)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? "Collapse journal" : "Expand journal"}
            className={styles.journalToggle}
          >
            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>
        <div className={styles.journalSummary}>
          <p className={styles.journalEyebrow}>Next clue</p>
          <div className={styles.journalClueRow}>
            <CircleDot size={14} aria-hidden="true" className={styles.journalClueIcon} />
            <p className={styles.journalNextClue} aria-live="polite">{nextObjectiveText}</p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className={isExpanded ? styles.journalBodyOpen : styles.journalBodyClosed}>
        {/* Evidence Recorded */}
        <section className="border-t border-[#b8894f]/25 pt-2">
          <p className="mb-1 text-xs font-semibold text-amber-100">
            Evidence Recorded ({solvedCount}/6)
          </p>
          <div className="space-y-1 text-xs">
            {classroom.evidence.smallerRoot !== null && (
              <div className="flex items-center justify-between rounded bg-black/25 px-2 py-1 text-emerald-100">
                <span>Blackboard Roots</span>
                <span className="font-mono font-bold text-amber-200">
                  {classroom.evidence.smallerRoot} &amp;{" "}
                  {classroom.evidence.greaterRoot}
                </span>
              </div>
            )}
            {classroom.evidence.decodedMessage && (
              <div className="flex items-center justify-between rounded bg-black/25 px-2 py-1 text-emerald-100">
                <span>Book Cipher</span>
                <span className="font-mono font-bold text-amber-200">
                  {classroom.evidence.decodedMessage} ({classroom.evidence.bookValue})
                </span>
              </div>
            )}
            {classroom.evidence.clockDigit !== null && (
              <div className="flex items-center justify-between rounded bg-black/25 px-2 py-1 text-emerald-100">
                <span>Frozen Clock Digit</span>
                <span className="font-mono font-bold text-amber-200">
                  {classroom.evidence.clockDigit}
                </span>
              </div>
            )}
            {classroom.evidence.registerDigit !== null && (
              <div className="flex items-center justify-between rounded bg-black/25 px-2 py-1 text-emerald-100">
                <span>Attendance Digit</span>
                <span className="font-mono font-bold text-amber-200">
                  {classroom.evidence.registerDigit}
                </span>
              </div>
            )}
            {classroom.solvedIds.length === 0 && (
              <p className="text-[11px] text-[#b8adca]">
                No evidence recorded yet. Start with the Student Notebook.
              </p>
            )}
          </div>
        </section>

        {/* Inventory / Satchel */}
        <section
          ref={inventoryRef}
          className={`border-t border-[#b8894f]/25 pt-2 ${highlightLockClue ? styles.journalInventoryHighlight : ""}`}
        >
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-100">
            <ScrollText size={14} className="text-[#fbbf24]" />
            <span>Inventory / Satchel</span>
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            <motion.div
              ref={keyInventoryRef}
              key={`key-slot-${keySlotPulse}`}
              data-testid="inventory-key-slot"
              data-arrived={keySlotPulse > 0}
              animate={keySlotPulse > 0
                ? { scale: [1, 1.18, 1], y: [0, -4, 0], boxShadow: ["0 0 0 rgba(251,191,36,0)", "0 0 22px rgba(251,191,36,0.85)", "0 0 8px rgba(251,191,36,0.35)"] }
                : { scale: 1, y: 0 }}
              transition={{ duration: .7, ease: [0.2, .75, .2, 1] }}
              className={`flex h-12 flex-col items-center justify-center rounded-lg border text-center text-[10px] ${
                hasKeyInInventory || classroom.keyCollected
                  ? "border-amber-300/65 bg-amber-500/15 text-amber-200"
                  : "border-white/10 bg-black/25 text-white/30"
              }`}
              title="Classroom Key"
            >
              <KeyRound size={15} />
              <span className="mt-0.5 truncate px-0.5">Key</span>
            </motion.div>
            <div
              className={`flex h-12 flex-col items-center justify-center rounded-lg border text-center text-[10px] ${
                classroom.fragmentsCollected.includes("book")
                  ? "border-[#c8a16a]/65 bg-[#5b3d29]/45 text-[#f5dca8]"
                  : "border-white/10 bg-black/25 text-white/30"
              }`}
              title="Paper Fragment I"
            >
              <ScrollText size={15} />
              <span className="mt-0.5">Frag I</span>
            </div>
            <div
              className={`flex h-12 flex-col items-center justify-center rounded-lg border text-center text-[10px] ${
                classroom.fragmentsCollected.includes("register")
                  ? "border-[#c8a16a]/65 bg-[#5b3d29]/45 text-[#f5dca8]"
                  : "border-white/10 bg-black/25 text-white/30"
              }`}
              title="Paper Fragment II"
            >
              <ScrollText size={15} />
              <span className="mt-0.5">Frag II</span>
            </div>
            <div
              className={`flex h-12 flex-col items-center justify-center rounded-lg border text-center text-[10px] ${
                classroom.fragmentsAssembled
                  ? "border-violet-300/60 bg-violet-700/30 text-violet-100"
                  : "border-white/10 bg-black/25 text-white/30"
              }`}
              title="Assembled Lock Order"
            >
              <Sparkles size={15} />
              <span className="mt-0.5">Order</span>
            </div>
          </div>

          {highlightLockClue && (
            <div className={styles.journalLockGuide} role="status" aria-live="polite">
              <Sparkles size={13} aria-hidden="true" />
              <span>
                {classroom.keyCollected
                  ? "Key secured. Return to the classroom and follow the Exit Door lead."
                  : classroom.drawerUnlocked
                    ? "Collect the golden key from the open drawer."
                    : classroom.fragmentsAssembled
                      ? "Use this lock order on the four wheels."
                      : classroom.fragmentsCollected.length === 2
                        ? "Reconstruct the torn message to reveal the lock order."
                        : "Collect both paper fragments to reveal the lock order."}
              </span>
            </div>
          )}

          {classroom.fragmentsCollected.length === 1 && !classroom.fragmentsAssembled && (
            <p
              data-testid="journal-fragments-progress"
              className="mt-2 flex min-h-9 items-center justify-between rounded-lg border border-[#c8a16a]/35 bg-black/25 px-3 text-xs text-[#f5dca8]"
            >
              <span>Paper Fragments</span>
              <span className="font-mono tabular-nums">1/2</span>
            </p>
          )}

          {classroom.fragmentsCollected.length === 2 && !classroom.fragmentsAssembled && (
            <button
              type="button"
              data-testid="journal-reconstruct"
              onClick={onOpenFragments}
              className={`mt-2 flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-amber-300/80 bg-gradient-to-b from-[#7a4f1a]/80 to-[#4a2e0f]/80 px-3 text-xs font-semibold text-amber-50 shadow-[0_0_18px_rgba(251,191,36,0.35)] hover:from-[#8a5a1c] ${styles.journalReconstructPulse}`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles size={14} aria-hidden="true" className="text-amber-300" />
                Reconstruct Torn Message
              </span>
              <span className="font-mono tabular-nums text-amber-200">2/2</span>
            </button>
          )}

          {classroom.fragmentsAssembled && (
            <button
              type="button"
              data-testid="journal-review-message"
              onClick={onOpenFragments}
              className="mt-2 flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-emerald-400/45 bg-emerald-950/40 px-3 text-xs font-semibold text-emerald-100 hover:bg-emerald-900/50"
              aria-label="Message Reconstructed. View the reconstructed message again"
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} aria-hidden="true" className="text-emerald-400" />
                Message Reconstructed
              </span>
              <span className="text-[10px] uppercase tracking-wider text-emerald-200/80">View</span>
            </button>
          )}

          {classroom.fragmentsAssembled && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-2 rounded-lg border border-[#c19b64]/45 bg-[#49331f]/35 p-2 font-serif text-[11px] leading-snug text-[#f5e4bd] ${highlightLockClue || lockOrderHighlight ? styles.journalLockOrderActive : ""}`}
            >
              <div className="mb-1 flex items-center gap-1.5">
                <Image
                  src={asset("paper-fragment-left.png")}
                  alt=""
                  width={18}
                  height={24}
                  className="h-4 w-auto object-contain"
                />
                <Image
                  src={asset("paper-fragment-right.png")}
                  alt=""
                  width={18}
                  height={24}
                  className="-ml-1 h-4 w-auto object-contain"
                />
                <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-amber-200">
                  Lock Order Restored
                </span>
              </div>
              <ol className="space-y-0.5" role="list">
                {instructions.map((line) => <li key={line}>{line}</li>)}
              </ol>
            </motion.div>
          )}
        </section>

      </div>
    </aside>
  );
}
