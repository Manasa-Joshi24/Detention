"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import {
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
  onAssembleFragments: () => void;
  keyInventoryRef: RefObject<HTMLDivElement | null>;
}

export function ClassroomJournal({
  classroom,
  solvedCount,
  instructions,
  hasKeyInInventory,
  nextObjectiveText,
  onAssembleFragments,
  keyInventoryRef,
}: ClassroomJournalProps) {
  const [expanded, setExpanded] = useState(true);
  const highlightLockClue = classroom.activeHotspot === "drawer" && !classroom.doorUnlocked;
  const isExpanded = expanded || highlightLockClue;
  const inventoryRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!highlightLockClue) return;
    const frame = window.requestAnimationFrame(() => {
      inventoryRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [highlightLockClue]);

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
              animate={hasKeyInInventory || classroom.keyCollected
                ? { scale: [1, 1.1, 1], y: [0, -3, 0] }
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
                        ? "Join both fragments here to reveal the lock order."
                        : "Collect both paper fragments to reveal the lock order."}
              </span>
            </div>
          )}

          {classroom.fragmentsCollected.length === 2 &&
            !classroom.fragmentsAssembled && (
              <button
                type="button"
                onClick={onAssembleFragments}
                className="mt-2 min-h-10 w-full rounded-lg border border-violet-300/65 bg-violet-900/50 px-3 text-xs font-semibold text-violet-100 hover:bg-violet-800/70"
              >
                Join Torn Fragments
              </button>
            )}

          {classroom.fragmentsAssembled && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-2 rounded-lg border border-[#c19b64]/45 bg-[#49331f]/35 p-2 font-serif text-[11px] leading-snug text-[#f5e4bd] ${highlightLockClue ? styles.journalLockOrderActive : ""}`}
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
