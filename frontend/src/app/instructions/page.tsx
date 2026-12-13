"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Gamepad2, Save, Trophy } from "lucide-react";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import styles from "./Instructions.module.css";

const rooms = [
  {
    name: "The Classroom",
    subtitle: "The Teacher’s Secret",
    art: "/images/classroom-bg-v2.png",
    instructions: "Find the quadratic roots on the blackboard, decode the bookshelf cipher, work out the clock angle and complete the attendance sequence. Put the torn paper in order to guide you through the drawer lock. Open the drawer, collect the Classroom Key and unlock the door.",
  },
  {
    name: "The Library",
    subtitle: "Library of Forgotten Souls",
    art: "/images/library/assets/library-background.png",
    instructions: "Watch six symbols light up, then repeat them in order. Solve the ghost librarian’s three IQ riddles and use the manuscript clues to arrange the artefacts. Collect the Enchanted Library Key and open the exit.",
  },
  {
    name: "Forbidden Corridor",
    subtitle: "Monster’s Hunt",
    art: "/images/corridor/assets/corridor-background.png",
    instructions: "Find the Security Key in the shifting maze, then unlock the Laboratory exit. Run to gain distance at the cost of energy and noise. Sneak quietly and hide in lockers out of sight. The flashlight drains its battery and makes you easier to spot. Broken glass adds 6 noise, cursed tiles cost 5 points, and each capture costs 10 and returns you to the checkpoint.",
  },
  {
    name: "Science Lab",
    subtitle: "The Final Experiment",
    art: "/images/laboratory/assets/laboratory-background.png",
    instructions: "Rotate circuit tiles to restore power. Measure and pour potions according to the notebook. Each pour adds to the mixture, so reset it if you need to start again. Rotate mirrors to guide the laser to the sensor, then engage the security override to unlock the main gate.",
  },
] as const;

const guide = [
  {
    title: "Controls",
    icon: Gamepad2,
    instructions: <>
      Click hotspots and puzzle pieces. In the Library, <kbd>1–8</kbd> selects book slots.
      In the Corridor, move with <kbd>WASD</kbd> or <kbd>↑ ↓ ← →</kbd>. Hold <kbd>Shift</kbd> to run
      or <kbd>Ctrl</kbd> to sneak. <kbd>C</kbd> toggles sneak, <kbd>F</kbd> toggles the flashlight,
      and <kbd>E</kbd> interacts with the locker, key or exit tile you’re on. <kbd>Esc</kbd> pauses.
    </>,
  },
  {
    title: "Saving & Scoring",
    icon: Save,
    instructions: <>
      Each room starts at 100, with a minimum of 0. Wrong submissions in the Classroom, Library and Lab
      cost 5 points each. Each new hint costs 5. Progress, inventory, scores and penalties auto-save
      in this browser. Resume after a refresh to continue your run.
    </>,
  },
  {
    title: "Final Escape",
    icon: Trophy,
    instructions: <>
      Open the Main School Gate after clearing all four rooms. Your results show your total out of 400
      and your completion time. Completed online runs qualify for the global Hall of Fame.
    </>,
  },
];

function Artwork({ src, sizes }: { src: string; sizes: string }) {
  return (
    <div className={styles.art} aria-hidden="true">
      <Image src={src} alt="" fill sizes={sizes} />
    </div>
  );
}

export default function InstructionsPage() {
  const router = useRouter();
  const reducedMotion = useGameStore((state) => state.soundPreferences.reducedMotion);

  function handleBack() {
    audioService.playSfx("click");
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }

  return (
    <main className={styles.page} data-reduced-motion={reducedMotion}>
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={styles.fog} />
        <div className={styles.particles} />
        <div className={styles.candles}><i /><i /><i /><i /></div>
      </div>

      <div className={styles.stage}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Student Survival Guide</p>
          <h1>How to Play</h1>
          <div className={styles.moons} aria-hidden="true">☽ ◌ ● ◌ ☾</div>
          <button className={`${styles.frame} ${styles.back}`} type="button" onClick={handleBack}>
            <span><ArrowLeft size={18} aria-hidden="true" /> Back</span>
          </button>
        </header>

        <section className={`${styles.frame} ${styles.banner}`} aria-labelledby="midnight-escape">
          <Artwork src="/images/intro-01.jpeg" sizes="380px" />
          <div className={styles.copy}>
            <h2 id="midnight-escape">One Continuous Midnight Escape</h2>
            <p>You wake after detention, locked inside Oakridge High at midnight. Clear the Classroom,
              Library, Forbidden Corridor and Science Lab in order to open the Main School Gate.</p>
          </div>
        </section>

        <section className={styles.rooms} aria-label="Room instructions">
          {rooms.map(({ name, subtitle, art, instructions }, index) => (
            <article className={`${styles.frame} ${styles.room}`} key={name}>
              <Artwork src={art} sizes="(max-width: 860px) 210px, 16vw" />
              <div className={styles.copy}>
                <h2>{index + 1}. {name} <span>— {subtitle}</span></h2>
                <p>{instructions}</p>
              </div>
            </article>
          ))}
        </section>

        <section className={styles.guide} aria-label="Controls, scoring and results">
          {guide.map(({ title, icon: Icon, instructions }) => (
            <article className={`${styles.frame} ${styles.tip}`} key={title}>
              <div className={styles.emblem} aria-hidden="true"><Icon strokeWidth={1.4} /></div>
              <div className={styles.copy}>
                <h2>{title}</h2>
                <p>{instructions}</p>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
