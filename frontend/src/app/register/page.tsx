"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Compass } from "lucide-react";
import {
  ConfirmationModal,
  CLASSROOM_MOONLIGHT_BACKDROP_URI,
  PlayerRegistrationForm,
} from "@/components/game";
import { HudHeader, StageContainer } from "@/components/layout";
import { Button } from "@/components/ui";
import { useHydrated } from "@/hooks";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import type { AvatarId } from "@/types";
import {
  getResumeRoute,
  hasRegisteredSession,
  validateNickname,
} from "@/utils";

export default function RegisterPage() {
  const router = useRouter();
  const hydrated = useHydrated();

  const sessionId = useGameStore((state) => state.sessionId);
  const storedName = useGameStore((state) => state.playerName);
  const gameStatus = useGameStore((state) => state.gameStatus);
  const introCompleted = useGameStore((state) => state.introCompleted);
  const totalScore = useGameStore((state) => state.totalScore);
  const registerPlayerAndSession = useGameStore(
    (state) => state.registerPlayerAndSession,
  );

  const [nickname, setNickname] = useState("");
  const [selectedAvatarId, setSelectedAvatarId] = useState<AvatarId>("maya");
  const [showValidation, setShowValidation] = useState(false);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validation = validateNickname(nickname);
  const hasActiveSession =
    hydrated &&
    hasRegisteredSession({
      sessionId,
      playerName: storedName,
      gameStatus,
    });

  const completeRegistration = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    const res = await registerPlayerAndSession(
      validation.normalized,
      selectedAvatarId,
    );
    setIsSubmitting(false);

    if (!res.ok) {
      audioService.playSfx("error");
      setSubmitError(
        res.error ?? "Unable to register your student pass. Please try again.",
      );
      return;
    }

    router.push("/introduction");
  };

  const handleNicknameChange = (value: string) => {
    setNickname(value);
    if (!showValidation && value.length > 0) {
      setShowValidation(true);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowValidation(true);

    if (!validation.valid) {
      audioService.playSfx("error");
      return;
    }

    audioService.playSfx("click");

    if (hasActiveSession) {
      setConfirmReplaceOpen(true);
      return;
    }

    void completeRegistration();
  };

  const resumeHref = getResumeRoute({
    sessionId,
    playerName: storedName,
    gameStatus,
    introCompleted,
  });

  return (
    <StageContainer
      backgroundImage={CLASSROOM_MOONLIGHT_BACKDROP_URI}
      scrimVariant="solid"
      showFog={false}
      mainClassName="items-center justify-center px-gutter-md sm:px-gutter-xl py-gutter-md sm:py-gutter-lg"
      header={
        <HudHeader
          variant="minimal"
          className="max-w-6xl"
          leftSlot={
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                audioService.playSfx("click");
                router.push("/");
              }}
              leftIcon={<ArrowLeft size={18} aria-hidden="true" />}
            >
              Back
            </Button>
          }
          rightSlot={
            <div className="inline-flex items-center gap-gutter-xs sm:gap-gutter-sm px-gutter-sm sm:px-gutter-md py-gutter-xs sm:py-gutter-sm rounded-full bg-surface-container/85 backdrop-blur-md border border-gold/40 sm:border-outline-variant font-mono text-mono-sm text-gold tabular-nums">
              <BadgeCheck
                size={18}
                className="hidden sm:inline shrink-0"
                aria-hidden="true"
              />
              <span className="sm:hidden">ID #0412</span>
              <span className="hidden sm:inline">NIGHT PASS • 12:00 AM</span>
            </div>
          }
        />
      }
      footer={
        <footer className="hidden sm:block w-full max-w-6xl mx-auto px-gutter-xl pb-gutter-lg text-center">
          <p className="font-body text-body-sm text-on-surface-variant">
            No email or password required—your student pass is saved locally for
            this escape.
          </p>
        </footer>
      }
    >
      <div className="w-full max-w-3xl flex flex-col gap-gutter-md">
        {hasActiveSession && (
          <div
            role="status"
            className="rounded-xl bg-surface-container/90 backdrop-blur-md border border-gold/40 px-gutter-md sm:px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
          >
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-gold">
                Active Session Found: {storedName}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Score {totalScore}/400 • Starting a new registration will ask to
                replace this progress.
              </span>
            </div>
            <Button
              type="button"
              variant="utility"
              size="sm"
              onClick={() => router.push(resumeHref)}
              leftIcon={<Compass size={16} aria-hidden="true" />}
            >
              Resume Current Game
            </Button>
          </div>
        )}

        <PlayerRegistrationForm
          nickname={nickname}
          onNicknameChange={handleNicknameChange}
          validation={validation}
          showValidation={showValidation}
          selectedAvatarId={selectedAvatarId}
          onSelectAvatar={(avatarId) => {
            audioService.playSfx("click");
            setSelectedAvatarId(avatarId);
          }}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          submitError={submitError}
        />
      </div>

      <ConfirmationModal
        open={confirmReplaceOpen}
        title="Replace Unfinished Adventure?"
        description={`An active game for "${storedName}" is already saved in this browser.`}
        details="Starting a new student pass will clear your current room unlocks, inventory, and score."
        confirmLabel="Replace & Start Fresh"
        cancelLabel="Keep Existing Game"
        variant="danger"
        onCancel={() => setConfirmReplaceOpen(false)}
        onConfirm={() => {
          setConfirmReplaceOpen(false);
          void completeRegistration();
        }}
      />
    </StageContainer>
  );
}
