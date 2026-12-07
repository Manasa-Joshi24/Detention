"use client";

import type { FormEvent } from "react";
import { Compass, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui";
import { AVATAR_BY_ID, AVATAR_OPTIONS } from "@/data";
import type { AvatarId } from "@/types";
import type { NicknameValidationResult } from "@/utils";
import { NICKNAME_MAX_LENGTH } from "@/utils";
import { AvatarPortrait } from "./AvatarPortrait";
import { AvatarSelector } from "./AvatarSelector";

export interface PlayerRegistrationFormProps {
  nickname: string;
  onNicknameChange: (value: string) => void;
  validation: NicknameValidationResult;
  showValidation: boolean;
  selectedAvatarId: AvatarId;
  onSelectAvatar: (avatarId: AvatarId) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSubmitting?: boolean;
  submitError?: string | null;
}

export function PlayerRegistrationForm({
  nickname,
  onNicknameChange,
  validation,
  showValidation,
  selectedAvatarId,
  onSelectAvatar,
  onSubmit,
  isSubmitting = false,
  submitError = null,
}: PlayerRegistrationFormProps) {
  const selectedAvatar = AVATAR_BY_ID[selectedAvatarId] ?? AVATAR_BY_ID.maya;
  const hasError = showValidation && !validation.valid;
  const hasSuccess = showValidation && validation.valid;

  const inputBorderClass = hasError
    ? "border-danger focus:border-danger focus:ring-danger/40"
    : hasSuccess
      ? "border-success focus:border-success focus:ring-success/40"
      : "border-outline-variant focus:border-primary focus:ring-primary/40";

  return (
    <section
      aria-labelledby="id-card-heading"
      className="w-full max-w-3xl rounded-xl bg-surface-container/95 backdrop-blur-md border border-primary/40 shadow-[0_0_40px_rgba(168,85,247,0.2)] overflow-hidden"
    >
      {/* Vintage School ID Card Header Strip */}
      <div className="bg-surface-container-low border-b border-outline-variant px-gutter-md sm:px-gutter-xl py-gutter-sm sm:py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm sm:gap-gutter-md min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-primary-container border border-primary/50 flex items-center justify-center text-on-primary-container shrink-0">
            <GraduationCap size={22} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1
              id="id-card-heading"
              className="font-headline text-title-md sm:text-headline-sm text-on-surface truncate"
            >
              <span className="sm:hidden">Student Identity Card</span>
              <span className="hidden sm:inline">
                Oakridge High — Student Identity Card
              </span>
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant truncate">
              <span className="sm:hidden">Oakridge High • Night Pass</span>
              <span className="hidden sm:inline">
                Register your student pass to begin tonight&apos;s escape.
              </span>
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-block font-mono text-mono-sm text-gold border border-gold/40 bg-gold-container px-gutter-sm py-gutter-xs rounded-sm tabular-nums shrink-0">
          ID #0412
        </span>
      </div>

      {/* Card Body: Two-Column ID Layout on Desktop, Compact Stack on Mobile */}
      <form
        noValidate
        onSubmit={onSubmit}
        className="p-gutter-md sm:p-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-md sm:gap-gutter-xl items-start"
      >
        {/* Left Column: Selected Student Photo & Stamp */}
        <div className="md:col-span-4 flex flex-row md:flex-col items-center gap-gutter-md bg-surface-container-low rounded-lg border border-outline-variant p-gutter-sm sm:p-gutter-md">
          <div className="relative w-16 h-16 md:w-40 md:h-40 rounded-md md:rounded-lg overflow-hidden border-2 border-primary/60 shadow-[0_0_20px_rgba(168,85,247,0.25)] shrink-0">
            <AvatarPortrait avatarId={selectedAvatar.id} size="sm" />
          </div>
          <div className="flex flex-col text-left md:text-center gap-0.5 md:gap-gutter-xs min-w-0">
            <span className="font-headline text-title-md text-on-surface truncate">
              {selectedAvatar.name}
            </span>
            <span className="font-body text-body-sm text-on-primary-container">
              {selectedAvatar.trait}
            </span>
          </div>
          <div className="hidden md:flex w-full pt-gutter-sm border-t border-outline-variant items-center justify-between font-mono text-mono-sm text-on-surface-variant">
            <span>STATUS</span>
            <span className="text-gold">DETAINED</span>
          </div>
        </div>

        {/* Right Column: Nickname Input & Avatar Picker */}
        <div className="md:col-span-8 flex flex-col gap-gutter-md sm:gap-gutter-lg">
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-on-surface">
              Student Nickname
            </span>
            <input
              id="nickname-input"
              name="nickname"
              type="text"
              autoComplete="nickname"
              maxLength={NICKNAME_MAX_LENGTH + 4}
              value={nickname}
              onChange={(e) => onNicknameChange(e.target.value)}
              placeholder="Enter your student nickname (e.g. NightOwl)"
              aria-invalid={hasError ? "true" : "false"}
              aria-describedby="nickname-feedback"
              className={`w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md bg-surface-container-low text-on-surface placeholder-on-surface-variant border focus:outline-none focus:ring-2 font-body text-body-md transition-colors duration-state-change ease-state-change ${inputBorderClass}`}
            />
            <span
              id="nickname-feedback"
              role={hasError ? "alert" : undefined}
              aria-live="polite"
              className={`font-body text-body-sm ${
                hasError
                  ? "text-danger"
                  : hasSuccess
                    ? "text-success"
                    : "text-on-surface-variant"
              }`}
            >
              {hasError
                ? validation.error
                : hasSuccess
                  ? `Pass verified for "${validation.normalized}"! Ready to enter Oakridge High.`
                  : "2–30 characters; leading and extra spaces are trimmed automatically."}
            </span>
          </label>

          <AvatarSelector
            options={AVATAR_OPTIONS}
            selectedAvatarId={selectedAvatarId}
            onSelectAvatar={onSelectAvatar}
          />

          {submitError && (
            <div
              role="alert"
              className="rounded-lg bg-danger-container/50 border border-danger/50 px-gutter-md py-gutter-sm font-body text-body-sm text-on-danger-container"
            >
              {submitError}
            </div>
          )}

          <div className="pt-gutter-xs sm:pt-gutter-sm flex items-center justify-end gap-gutter-md md:border-t md:border-outline-variant">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
              leftIcon={<Compass size={20} aria-hidden="true" />}
            >
              {isSubmitting ? "Creating Student Pass..." : "Start Adventure"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
