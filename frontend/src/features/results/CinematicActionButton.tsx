import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./FinalResults.module.css";

export interface CinematicActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
  icon: ReactNode;
}

/** Bevelled gold-edged plaque button; the primary one has a crimson core. */
export function CinematicActionButton({
  variant = "secondary", icon, children, className = "", type = "button", ...rest
}: CinematicActionButtonProps) {
  return (
    <button type={type} className={`${styles.action} ${styles[variant]} ${className}`.trim()} {...rest}>
      <span className={styles.actionSheen} aria-hidden="true" />
      <span className={styles.actionIcon} aria-hidden="true">{icon}</span>
      <span className={styles.actionLabel}>{children}</span>
    </button>
  );
}
