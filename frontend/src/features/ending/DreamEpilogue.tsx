"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home, Moon, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { AvatarPortrait } from "@/components/game";
import { Button } from "@/components/ui";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import styles from "./DreamEpilogue.module.css";

const motes = Array.from({ length: 18 }, (_, index) => ({
  left: `${7 + ((index * 37) % 88)}%`,
  top: `${13 + ((index * 23) % 74)}%`,
  delay: `${-(index % 7) * 0.8}s`,
  duration: `${7 + (index % 5)}s`,
}));

export function DreamEpilogue() {
  const router = useRouter();
  const playerName = useGameStore((state) => state.playerName);
  const avatarId = useGameStore((state) => state.avatarId);
  const reduceSetting = useGameStore((state) => state.soundPreferences.reducedMotion);
  const reduced = Boolean(useReducedMotion() || reduceSetting);

  return (
    <main className={styles.scene} data-reduced={reduced} aria-labelledby="dream-title">
      <Image
        src="/images/victory/victory-final-complete.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className={styles.backdrop}
      />
      <div aria-hidden="true" className={styles.veil} />
      <div aria-hidden="true" className={styles.haze} />
      <div aria-hidden="true" className={styles.motes}>
        {motes.map((mote, index) => (
          <i key={index} style={{
            left: mote.left,
            top: mote.top,
            animationDelay: mote.delay,
            animationDuration: mote.duration,
          }} />
        ))}
      </div>

      <motion.article
        className={styles.card}
        initial={reduced ? false : { opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduced ? 0 : 0.7, ease: [0.2, 0.75, 0.2, 1] }}
      >
        <div className={styles.icon} aria-hidden="true"><Moon size={24} /></div>
        <p className={styles.eyebrow}><Sparkles size={14} /> Epilogue · The Morning After</p>
        <h1 id="dream-title">Was it only a dream?</h1>
        <div className={styles.player}>
          <AvatarPortrait avatarId={avatarId} size="sm" className={styles.portrait} />
          <span>{playerName || "The Student"}</span>
        </div>
        <div className={styles.story}>
          <p>Beyond the open gates, dawn spills over the road. With every step, Eastervale Academy fades into violet mist—until one final bell rings behind you.</p>
          <p>You open your eyes beneath the classroom clock. The room is quiet. A brass key rests warm in your palm, and the unfinished equation waits on the board.</p>
          <p className={styles.lastLine}>Whatever happened tonight, the school remembers.</p>
        </div>
        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={() => {
            audioService.playSfx("click");
            router.push("/results");
          }} leftIcon={<ArrowLeft size={17} aria-hidden="true" />}>
            Return to Results
          </Button>
          <Button type="button" variant="gold" onClick={() => {
            audioService.playSfx("click");
            router.push("/");
          }} leftIcon={<Home size={17} aria-hidden="true" />}>
            Return Home
          </Button>
        </div>
      </motion.article>
    </main>
  );
}
