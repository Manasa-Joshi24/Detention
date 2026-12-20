"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Compass, MoonStar, Volume2, VolumeX } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { ConfirmationModal, PlayerRegistrationForm } from "@/components/game";
import styles from "@/components/game/Registration.module.css";
import { AVATAR_BY_ID } from "@/data";
import { useHydrated, useReturnToHome } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { AvatarId } from "@/types";
import { getResumeRoute, hasRegisteredSession, validateNickname } from "@/utils";

function RegistrationAtmosphere() {
  return (
    <div className={styles.atmosphere} aria-hidden="true">
      <Image src="/images/map/oakridge-hall.png" alt="" fill sizes="100vw" fetchPriority="high" loading="eager" />
      <div className={styles.moonlight} />
      <div className={styles.fog} />
      <div className={styles.candles} />
      <div className={styles.papers}>{[0, 1, 2, 3].map(index => (
        <i key={index} style={{ "--paper": index } as CSSProperties} />
      ))}</div>
      <div className={styles.motes}>{Array.from({ length: 14 }, (_, index) => (
        <i key={index} style={{ left: `${(index * 29 + 11) % 100}%`, top: `${(index * 41 + 9) % 100}%`,
          animationDelay: `-${index * 0.71}s` }} />
      ))}</div>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const returnToHome = useReturnToHome();
  const systemReduced = useReducedMotion();
  const sessionId = useGameStore(state => state.sessionId);
  const storedName = useGameStore(state => state.playerName);
  const gameStatus = useGameStore(state => state.gameStatus);
  const introCompleted = useGameStore(state => state.introCompleted);
  const totalScore = useGameStore(state => state.totalScore);
  const preferences = useGameStore(state => state.soundPreferences);
  const toggleMusic = useGameStore(state => state.toggleMusic);
  const register = useGameStore(state => state.registerPlayerAndSession);

  const [nickname, setNickname] = useState("");
  const [selectedAvatarId, setSelectedAvatarId] = useState<AvatarId>("maya");
  const [showValidation, setShowValidation] = useState(false);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [approved, setApproved] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [avatarNotice, setAvatarNotice] = useState<string | null>(null);
  const busy = useRef(false);
  const mounted = useRef(false);
  const handoff = useRef(0);

  const validation = validateNickname(nickname);
  const reduced = hydrated && Boolean(systemReduced || preferences.reducedMotion);
  const musicEnabled = !hydrated || preferences.musicEnabled;
  const hasActiveSession = hydrated && hasRegisteredSession({ sessionId, playerName: storedName, gameStatus });
  const resumeHref = getResumeRoute({ sessionId, playerName: storedName, gameStatus, introCompleted });

  useEffect(() => {
    mounted.current = true;
    router.prefetch("/introduction");
    return () => {
      mounted.current = false;
      window.clearTimeout(handoff.current);
    };
  }, [router]);

  useEffect(() => {
    if (!hydrated) return;
    let stop: (() => void) | undefined;
    const frame = requestAnimationFrame(() => { stop = audioService.playRegistrationAmbience(); });
    return () => {
      cancelAnimationFrame(frame);
      stop?.();
    };
  }, [hydrated, preferences.musicEnabled, preferences.sfxEnabled]);

  async function completeRegistration() {
    if (busy.current || !hydrated || !validation.valid) return;
    busy.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setAvatarNotice(null);
    try {
      const response = await register(validation.normalized, selectedAvatarId);
      if (!mounted.current) return;
      if (!response.ok) throw new Error(response.error || "Unable to register your student pass. Please try again.");
      if (response.avatarFallback) {
        const requested = AVATAR_BY_ID[response.avatarFallback.requested].shortName;
        const applied = AVATAR_BY_ID[response.avatarFallback.applied].shortName;
        setAvatarNotice(`The ${requested} avatar is not available in this game yet, so ${applied} was assigned for this session.`);
      }
      setApproved(true);
      audioService.playSfx("stamp");
      handoff.current = window.setTimeout(() => router.push("/introduction"), reduced ? 180 : 880);
    } catch (error) {
      if (!mounted.current) return;
      busy.current = false;
      setIsSubmitting(false);
      setSubmitError(error instanceof Error ? error.message : "Unable to register your student pass. Please try again.");
      audioService.playSfx("error");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !hydrated) return;
    setShowValidation(true);
    if (!validation.valid) {
      audioService.playSfx("error");
      return;
    }
    audioService.playSfx("click");
    if (hasActiveSession) setConfirmReplaceOpen(true);
    else void completeRegistration();
  }

  return (
    <div className={styles.stage} data-reduced={reduced} data-approved={approved}
      onPointerDownCapture={() => audioService.resumeStoryAudio()} onKeyDownCapture={() => audioService.resumeStoryAudio()}>
      <RegistrationAtmosphere />
      <header className={styles.hud}>
        <button className={styles.utility} type="button" disabled={isSubmitting} onClick={returnToHome}>
          <ArrowLeft size={17} aria-hidden="true" /> Back
        </button>
        <div className={styles.wordmark} aria-label="Detention: The Midnight Escape">
          <strong className="font-display">Detention</strong><span>The Midnight Escape</span>
        </div>
        <div className={styles.hudTools}>
          <span className={styles.nightPass}><MoonStar size={15} aria-hidden="true" /> Night Pass <span>· 12:00 AM</span></span>
          <button type="button" className={styles.utility} disabled={!hydrated || isSubmitting}
            onClick={() => { audioService.playSfx("click"); toggleMusic(); }}
            aria-label="Toggle background music" aria-pressed={musicEnabled}>
            {musicEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.heading}>
          <h1 className="font-display">Eastervale Academy</h1>
          <p>Student Identity Card</p>
          <span>Register your student pass to begin tonight’s escape.</span>
        </div>
        {hasActiveSession && !approved && (
          <div className={styles.resume} role="status">
            <div><strong>Active session found for {storedName}</strong><small>Score {totalScore}/400</small></div>
            <button className={styles.utility} type="button" disabled={isSubmitting} onClick={() => router.push(resumeHref)}>
              <Compass size={15} aria-hidden="true" /> Resume Current Game
            </button>
          </div>
        )}
        <PlayerRegistrationForm nickname={nickname} onNicknameChange={value => {
          setNickname(value);
          if (!showValidation && value.length) setShowValidation(true);
        }} validation={validation} showValidation={showValidation} selectedAvatarId={selectedAvatarId}
          onSelectAvatar={id => {
            audioService.playSfx("select");
            audioService.playSfx("stamp");
            setSelectedAvatarId(id);
          }}
          onSubmit={handleSubmit} isSubmitting={isSubmitting || !hydrated} submitError={submitError}
          submitNotice={avatarNotice} approved={approved} reduced={reduced} />
        {approved && <p role="status" className="sr-only">Student pass approved. Opening the introduction.</p>}
      </main>
      {approved && <div className={styles.handoff} aria-hidden="true" />}
      <ConfirmationModal open={confirmReplaceOpen} title="Replace Unfinished Adventure?"
        description={`An active game for "${storedName}" is already saved in this browser.`}
        details="Starting a new student pass will clear your current room unlocks, inventory, and score."
        confirmLabel="Replace & Start Fresh" cancelLabel="Keep Existing Game" variant="danger"
        onCancel={() => setConfirmReplaceOpen(false)}
        onConfirm={() => {
          setConfirmReplaceOpen(false);
          void completeRegistration();
        }} />
    </div>
  );
}
