"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

export interface FadeInProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  yOffset?: number;
  scaleFrom?: number;
}

export function FadeIn({
  children,
  delay = 0,
  duration = 0.25,
  yOffset = 10,
  scaleFrom = 1,
  className = "",
  ...rest
}: FadeInProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: 1 }}
        className={className}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: yOffset,
        scale: scaleFrom,
      }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      transition={{
        duration,
        delay,
        ease: [0.2, 0, 0, 1],
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
