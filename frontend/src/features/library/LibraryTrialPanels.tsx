"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CornerDownRight, Feather, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { audioService } from "@/services";
import type { ArtefactId, BookId, LibraryTrialState, TrialEvent, TrialProgress, Trials } from "@/engine/libraryTrials";
import { floatDelay, Manuscript, titleCase, TrialSprite } from "./LibraryTrialArtwork";
import styles from "./LibraryTrials.module.css";

type DispatchTrial = (event: TrialEvent) => TrialProgress | null;
type UpdateDraft = (draft: Partial<LibraryTrialState>) => void;

function focusRiddle(node: HTMLHeadingElement | null) {
  node?.focus({ preventScroll: true });
}

export function WhisperingBooks({ trials, state, step, observed, reduced, update, submit }: {
  trials: Trials; state: LibraryTrialState; step: number; observed: boolean; reduced: boolean;
  update: UpdateDraft; submit: DispatchTrial;
}) {
  const watching = state.revealAt !== null;
  const order = observed && !watching ? trials.shuffledBooks : trials.bookOrder;
  function select(book: BookId) {
    if (state.memoryInput.length < 6 && !state.memoryInput.includes(book) && observed && !watching) {
      update({ memoryInput: [...state.memoryInput, book] });
      audioService.playSfx("libraryBook");
    }
  }
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || !/^[1-8]$/.test(event.key)) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, [contenteditable], [role=dialog]")) return;
      document.querySelector<HTMLButtonElement>(`[data-library-book="${order[Number(event.key) - 1]}"]`)?.click();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [order]);

  return (
    <section className={styles.bookTrial}>
      <p className={styles.instruction} aria-live="polite">
        {watching ? (step >= 0 ? `${titleCase(trials.memory[step])} · ${step + 1} of 6` : "The books are listening…")
          : observed ? "Choose the six symbols in the order they lit up." : "Six books will light up, one at a time. Remember their order before the shelves shift."}
      </p>
      <div className={styles.books}>
        {order.map((id, index) => (
          <motion.button key={id} layout={!reduced} type="button" data-library-book={id}
            data-lit={watching && trials.memory[step] === id}
            aria-label={titleCase(id)} aria-keyshortcuts={String(index + 1)}
            aria-pressed={state.memoryInput.includes(id)}
            disabled={!observed || watching || state.memoryInput.length >= 6 || state.memoryInput.includes(id)}
            style={floatDelay(index)} className={styles.book} onClick={() => select(id)}>
            <TrialSprite kind="book" id={id} />
            <span>{titleCase(id)}</span>
          </motion.button>
        ))}
      </div>
      {observed && !watching ? (
        <div className={styles.answerRibbon}>
          <ol className={styles.sequence} aria-label="Selected memory sequence">
            {Array.from({ length: 6 }, (_, index) => (
              <li key={index}>{state.memoryInput[index] ? titleCase(state.memoryInput[index]) : index + 1}</li>
            ))}
          </ol>
          <div className={styles.controls}>
            <button type="button" disabled={!state.memoryInput.length}
              onClick={() => update({ memoryInput: state.memoryInput.slice(0, -1) })}><Undo2 size={16} /> Undo</button>
            <button type="button" disabled={!state.memoryInput.length}
              onClick={() => update({ memoryInput: [] })}><RotateCcw size={16} /> Reset</button>
            <button type="button" data-prominent="" disabled={state.memoryInput.length !== 6}
              onClick={() => submit({ type: "memory", order: state.memoryInput })}>Submit sequence</button>
          </div>
        </div>
      ) : !watching && (
        <div className={styles.controls}>
          <button type="button" data-prominent="" onClick={() => {
            audioService.playSfx("libraryBook");
            update({ revealAt: Date.now() + 450 });
          }}><Sparkles size={17} /> Watch the books</button>
        </div>
      )}
    </section>
  );
}

function HintInscription({ submit }: { submit: DispatchTrial }) {
  return (
    <button type="button" className={styles.hintInk} onClick={() => submit({ type: "hint" })}>
      <Feather size={17} aria-hidden="true" /> Reveal hint (−5)
    </button>
  );
}

export function GhostRiddles({ trials, progress, value, reduced, feedback, update, submit }: {
  trials: Trials; progress: TrialProgress; value: string; reduced: boolean; feedback?: string;
  update: UpdateDraft; submit: DispatchTrial;
}) {
  const [turning, setTurning] = useState(false);
  const riddle = trials.riddles[progress.riddle];
  const hinted = progress.hints.includes(riddle.id);
  const lastPage = progress.riddle === 2;
  const compactQuestion = riddle.question.length > 175 ||
    (progress.answered && riddle.question.length + riddle.explanation.length > 255);

  function turnPage() {
    audioService.playLibraryRustle("page");
    if (reduced) submit({ type: "next-riddle" });
    else setTurning(true);
  }

  return (
    <Manuscript version={riddle.id} turning={turning} onTurned={() => submit({ type: "next-riddle" })}
      prompt={<>
        <p className={styles.inkLabel}><span>{riddle.category}</span> <span>{["I", "II", "III"][progress.riddle]}</span></p>
        <h3 id="library-question" aria-label={riddle.question} tabIndex={-1} ref={focusRiddle}
          data-long-question={compactQuestion}>
          <span className={styles.quillWriting} aria-hidden="true">
            {riddle.question.split(" ").map((word, index) => (
              <span key={index} style={{ animationDelay: `${index * 28}ms` }}>{word}{" "}</span>
            ))}
          </span>
        </h3>
        {hinted && !progress.answered && <p className={`${styles.reason} ${styles.hint}`} role="status"><Feather size={14} aria-hidden="true" /> {riddle.hint}</p>}
        {progress.answered && <p className={styles.reason} role="status">{riddle.explanation}</p>}
      </>}
      response={progress.answered ? (
        <div className={styles.solvedPage}>
          <p className={styles.inkNotice} role="status">The librarian accepts your reasoning.</p>
          <button type="button" className={styles.pageCurl} disabled={turning} onClick={turnPage}>
            <span>{lastPage ? "Seal the manuscript" : "Turn the page"}</span>
            <CornerDownRight size={28} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <form aria-labelledby="library-question" className={styles.riddleForm} onSubmit={(event) => {
          event.preventDefault();
          if (value.trim()) submit({ type: "answer", value: value.trim() });
        }}>
          {riddle.choices ? (
            <fieldset className={styles.choices}>
              <legend>Choose an answer</legend>
              {riddle.choices.map((choice) => (
                <label key={choice}>
                  <input type="radio" name="library-choice" value={choice}
                    checked={value === choice} onChange={() => update({ riddleInput: choice })} />
                  <span>{choice}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <label className={styles.shortAnswer}>Your answer
              <input value={value} maxLength={120} autoComplete="off"
                onChange={(event) => update({ riddleInput: event.target.value })} />
            </label>
          )}
          <div className={styles.inkControls}>
            <button type="submit" className={styles.waxSeal} disabled={!value.trim()}>
              <Sparkles size={17} aria-hidden="true" /> Submit answer
            </button>
            {!hinted && <HintInscription submit={submit} />}
          </div>
          {feedback && <p className={styles.inkNotice} role="status">{feedback}</p>}
        </form>
      )} />
  );
}

export function ForbiddenManuscript({ trials, slots, progress, feedback, update, submit }: {
  trials: Trials; slots: LibraryTrialState["slots"]; progress: TrialProgress;
  feedback?: string; update: UpdateDraft; submit: DispatchTrial;
}) {
  const [selected, setSelected] = useState<ArtefactId | null>(null);
  const released = progress.stage === "key";
  const hinted = progress.hints.includes("arrangement");

  function place(artefact: ArtefactId, destination: number) {
    if (released || !trials.artefacts.includes(artefact)) return;
    const next = [...slots];
    const source = next.indexOf(artefact);
    if (source !== -1) next[source] = next[destination];
    next[destination] = artefact;
    update({ slots: next });
    setSelected(null);
    audioService.playSfx("libraryPlacement");
  }

  return (
    <div className={styles.altar} data-released={released}>
      {released ? (
        <div className={styles.released}>
          <div className={styles.chains} aria-hidden="true"><span /><span /></div>
          <button type="button" className={styles.collect} onClick={() => submit({ type: "collect" })}>
            <TrialSprite kind="artefact" id="key" />
            <span>Collect enchanted Library key</span>
          </button>
        </div>
      ) : (
        <>
          <Manuscript version="clues" chained
            prompt={<>
              <p className={styles.inkLabel}>The inscription</p>
              <ol className={styles.clues}>{trials.arrangement.clues.slice(0, 2).map((clue) => <li key={clue}>{clue}</li>)}</ol>
              {feedback && <p className={styles.inkNotice} role="status">{feedback}</p>}
            </>}
            response={<>
              <ol className={styles.clues} start={3}>{trials.arrangement.clues.slice(2).map((clue) => <li key={clue}>{clue}</li>)}</ol>
              {hinted && <p className={`${styles.reason} ${styles.hint}`} role="status">{trials.arrangement.hint}</p>}
              {!hinted && <div className={styles.inkControls}><HintInscription submit={submit} /></div>}
            </>} />
          <div className={styles.placement}>
            <p className={styles.instruction}>Drag an artefact to a slot, or select an artefact and then a slot. Select an occupied slot first to move its artefact.</p>
            <div className={styles.artefacts} aria-label="Artefacts">
              {trials.artefacts.map((id, index) => (
                <button key={id} type="button" className={styles.artefact} style={floatDelay(index)}
                  aria-pressed={selected === id} aria-label={titleCase(id)} disabled={slots.includes(id)}
                  draggable={!slots.includes(id)} onClick={() => setSelected(selected === id ? null : id)}
                  onDragStart={(event) => event.dataTransfer.setData("text/plain", id)}>
                  <TrialSprite kind="artefact" id={id} /><span>{titleCase(id)}</span>
                </button>
              ))}
            </div>
            <div className={styles.slots} aria-label="Placement slots">
              {slots.map((id, index) => (
                <button key={index} type="button" className={styles.slot} aria-pressed={Boolean(id && id === selected)}
                  aria-label={`Slot ${index + 1}${id ? ', ' + titleCase(id) : ', empty'}`} draggable={Boolean(id)}
                  onDragStart={(event) => { if (id) event.dataTransfer.setData("text/plain", id); }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const dropped = trials.artefacts.find((item) => item === event.dataTransfer.getData("text/plain"));
                    if (dropped) place(dropped, index);
                  }}
                  onClick={() => {
                    if (selected && selected !== id) place(selected, index);
                    else setSelected(selected ? null : id);
                  }}>
                  {id && <TrialSprite kind="artefact" id={id} />}
                  <span>{id ? titleCase(id) : index + 1}</span>
                </button>
              ))}
            </div>
            <div className={styles.controls}>
              <button type="button" disabled={slots.every((id) => !id)} onClick={() => {
                setSelected(null);
                update({ slots: [null, null, null, null] });
              }}><RotateCcw size={16} /> Reset slots</button>
              <button type="button" data-prominent="" disabled={slots.some((id) => !id)} onClick={() => {
                submit({ type: "arrange", order: slots.filter((id) => id !== null) });
              }}>Submit arrangement</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

