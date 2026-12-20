"use client";

import type { CSSProperties, FormEvent } from "react";
import { ArrowRight, BadgeCheck, Feather, Shield, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { HauntedButton } from "@/components/ui";
import { AVATAR_BY_ID, AVATAR_OPTIONS } from "@/data";
import type { AvatarId } from "@/types";
import type { NicknameValidationResult } from "@/utils";
import { NICKNAME_MAX_LENGTH } from "@/utils";
import { AvatarPortrait } from "./AvatarPortrait";
import { AvatarSelector } from "./AvatarSelector";
import styles from "./Registration.module.css";

export interface PlayerRegistrationFormProps {
  nickname: string;
  onNicknameChange: (value: string) => void;
  validation: NicknameValidationResult;
  showValidation: boolean;
  selectedAvatarId: AvatarId;
  onSelectAvatar: (avatarId: AvatarId) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSubmitting?: boolean;
  approved: boolean;
  reduced: boolean;
  submitError?: string | null;
  submitNotice?: string | null;
}

export function PlayerRegistrationForm({
  nickname, onNicknameChange, validation, showValidation, selectedAvatarId, onSelectAvatar,
  onSubmit, isSubmitting = false, approved, reduced, submitError, submitNotice,
}: PlayerRegistrationFormProps) {
  const chosen = AVATAR_BY_ID[selectedAvatarId];
  const hasError = showValidation && !validation.valid;

  return (
    <form noValidate onSubmit={onSubmit} className={styles.form}>
      <div className={styles.desk}>
        <aside className={styles.passArea} aria-label="Student identity card preview">
          <motion.div className={styles.passMotion}
            animate={approved && !reduced ? { y: -28, scale: 1.12, rotate: 0 } : { y: 0, scale: 1, rotate: 0 }}
            transition={{ duration: reduced ? 0 : .65, ease: "easeOut" }}>
            <div className={styles.pass} data-approved={approved} style={{ "--pass-accent": chosen.accentHex } as CSSProperties}>
              <div aria-hidden="true" className={styles.lanyard} />
              <header className={styles.passHeader}>
                <Shield size={23} strokeWidth={1.4} aria-hidden="true" />
                <span className="font-display">Eastervale Academy</span>
              </header>
              <AnimatePresence initial={false} mode="wait">
                <motion.div key={chosen.id} className={styles.passIdentity}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -4 }}
                  transition={{ duration: reduced ? 0 : .17 }}>
                  <div className={styles.passPortrait}><AvatarPortrait avatarId={chosen.id} size="sm" /></div>
                  <strong>{chosen.name}</strong>
                  <p>{chosen.trait}</p>
                </motion.div>
              </AnimatePresence>
              <div className={styles.passNickname}><span>Nickname</span><strong>{validation.normalized || "—"}</strong></div>
              <motion.div key={approved ? "approved" : chosen.id} className={styles.stamp} data-approved={approved}
                initial={reduced ? false : { opacity: 0, scale: 1.24 }}
                animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduced ? 0 : .27, delay: reduced ? 0 : .14 }}>
                {approved && <BadgeCheck size={16} aria-hidden="true" />}
                {approved ? "Approved" : "Detained"}
              </motion.div>
            </div>
          </motion.div>
        </aside>

        <fieldset className={styles.enrollment} disabled={isSubmitting}>
          <legend className="sr-only">Student registration</legend>
          <label className={styles.inputLabel} htmlFor="nickname-input">
            <UserRound size={16} aria-hidden="true" /> Student Nickname
          </label>
          <div className={styles.inputWell} data-invalid={hasError}>
            <input id="nickname-input" name="nickname" type="text" autoComplete="nickname"
              maxLength={NICKNAME_MAX_LENGTH + 4} value={nickname}
              onChange={event => onNicknameChange(event.target.value)}
              placeholder="Enter your student nickname (e.g. NightOwl)"
              aria-invalid={hasError} aria-describedby="nickname-feedback" />
            <span aria-hidden="true">{validation.normalized.length}/{NICKNAME_MAX_LENGTH}</span>
            <Feather size={21} aria-hidden="true" />
          </div>
          <p id="nickname-feedback" className={styles.feedback} data-invalid={hasError} aria-live="polite">
            {hasError ? validation.error : `2–${NICKNAME_MAX_LENGTH} characters. Extra spaces are trimmed.`}
          </p>
          <AvatarSelector options={AVATAR_OPTIONS} selectedAvatarId={selectedAvatarId} onSelectAvatar={onSelectAvatar} />
          {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}
          {submitNotice && <p className={styles.submitNotice} role="status">{submitNotice}</p>}
        </fieldset>
      </div>

      <div className={styles.actions}>
        <HauntedButton variant="start" type="submit" disabled={isSubmitting} className={styles.start}
          icon={<ArrowRight size={21} strokeWidth={1.6} />}>
          {approved ? "Pass Approved" : isSubmitting ? "Creating Student Pass…" : "Start Adventure"}
        </HauntedButton>
      </div>
    </form>
  );
}
