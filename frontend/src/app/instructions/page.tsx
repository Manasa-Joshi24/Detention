"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { ArrowLeft, Compass, Flag, Gamepad2, MapPin, Save, Trophy } from "lucide-react";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";
import styles from "./Instructions.module.css";

const mapWidth = 1200;
const mapHeight = 370;
const locations = [
  {
    name: "Start", subtitle: "Detention", x: 77, y: 209,
    instructions: "You wake after detention, locked inside Eastervale Academy at midnight. Clear the Classroom, Library, Forbidden Corridor and Science Lab in order to open the Main School Gate.",
  },
  {
    name: "Classroom", subtitle: "The Teacher’s Secret", x: 242, y: 146, art: "island-classroom",
    instructions: "Find the quadratic roots on the blackboard, decode the bookshelf cipher, work out the clock angle and complete the attendance sequence. Put the torn paper in order to guide you through the drawer lock. Open the drawer, collect the Classroom Key and unlock the door.",
  },
  {
    name: "Library", subtitle: "Library of Forgotten Souls", x: 418, y: 295, art: "island-library",
    instructions: "Watch six symbols light up, then repeat them in order. Solve the ghost librarian’s three IQ riddles and use the manuscript clues to arrange the artefacts. Collect the Enchanted Library Key and open the exit.",
  },
  {
    name: "Forbidden Corridor", subtitle: "Monster’s Hunt", x: 609, y: 153, art: "island-corridor",
    instructions: "Find the Security Key in the shifting maze, then unlock the Laboratory exit. Run to gain distance at the cost of energy and noise. Sneak quietly and hide in lockers out of sight. The flashlight drains its battery and makes you easier to spot. Broken glass adds 6 noise, cursed tiles cost 5 points, and each capture costs 10 and returns you to the checkpoint.",
  },
  {
    name: "Science Lab", subtitle: "The Final Experiment", x: 799, y: 295, art: "island-laboratory",
    instructions: "Rotate circuit tiles to restore power. Measure and pour potions according to the notebook. Each pour adds to the mixture, so reset it if you need to start again. Rotate mirrors to guide the laser to the sensor, then engage the security override to unlock the main gate.",
  },
  {
    name: "Final Gate", subtitle: "Main School Gate", x: 1045, y: 157, art: "island-gate",
    instructions: "Open the Main School Gate after clearing all four rooms. Your results show your total out of 400 and your completion time. Completed online runs qualify for the global Hall of Fame.",
  },
];

const route = [
  "M 77 209 C 112 220 134 208 153 191 S 201 151 242 146",
  "M 242 146 C 328 157 270 217 286 244 S 332 297 418 295",
  "M 418 295 C 472 294 487 263 498 224 S 527 154 609 153",
  "M 609 153 C 688 161 668 190 687 224 S 729 296 799 295",
  "M 799 295 C 866 297 896 271 915 231 S 966 163 1045 157",
];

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
    title: "Scoring",
    icon: Trophy,
    instructions: <>
      Your total is out of 400. Each room starts at 100, with a minimum of 0. Wrong submissions
      in the Classroom, Library and Lab cost 5 points each. Each new hint costs 5.
    </>,
  },
  {
    title: "Saved Progress",
    icon: Save,
    instructions: <>
      Progress, inventory, scores and penalties auto-save in this browser. Resume after a refresh
      to continue your run.
    </>,
  },
];

export default function InstructionsPage() {
  const router = useRouter();
  const reducedMotion = useGameStore((state) => state.soundPreferences.reducedMotion);
  const [selected, setSelected] = useState(0);
  const location = locations[selected];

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
      </div>

      <div className={styles.stage}>
        <header className={styles.header}>
          <p className={styles.wordmark}>Detention <em>The Midnight Escape</em></p>
          <h1>How to Play</h1>
          <p className={styles.eyebrow}>Student Survival Guide</p>
          <button className={styles.back} type="button" onClick={handleBack}>
            <ArrowLeft size={18} aria-hidden="true" /> Back
          </button>
        </header>

        <section className={styles.map} aria-labelledby="escape-route">
          <div className={styles.paper} aria-hidden="true" />
          <div className={styles.mapHeading}>
            <h2 id="escape-route">The Midnight Escape Route</h2>
            <p>Select a location to read its instructions.</p>
          </div>

          <div className={styles.scene}>
            <svg className={styles.route} viewBox={`0 0 ${mapWidth} ${mapHeight}`} aria-hidden="true">
              <defs>
                <marker id="escape-arrow" viewBox="0 0 14 14" refX="8" refY="7" markerWidth="14"
                  markerHeight="14" markerUnits="userSpaceOnUse" orient="auto">
                  <path d="M 2 2 L 11 7 L 2 12 L 4.7 7 Z" fill="#ffedfc" stroke="#e9a2ff" />
                </marker>
              </defs>
              {route.map((path, i) => (
                <g key={path} style={{ "--delay": `${i * -0.55}s` } as CSSProperties}>
                  <path className={styles.routeGlow} d={path} />
                  <path className={styles.routeLine} d={path} markerMid="url(#escape-arrow)" />
                  <path className={styles.routeSpark} d={path} pathLength="100" />
                </g>
              ))}
            </svg>
            <ol className={styles.stops} aria-label="Escape route">
              {locations.map(({ name, x, y, art }, index) => (
                <li key={name} className={styles.stop} style={{
                  "--x": `${100 * x / mapWidth}%`, "--y": `${100 * y / mapHeight}%`,
                  "--delay": `${index * -0.72}s`,
                } as CSSProperties}>
                  <button type="button" className={styles.location} aria-pressed={index === selected}
                    aria-controls="location-instructions" onClick={() => {
                      audioService.playSfx("click");
                      setSelected(index);
                    }}>
                    <span className={styles.landmark} aria-hidden="true">
                      {art ? <Image src={`/images/map/${art}.webp`} alt="" width={192} height={192} />
                        : <MapPin className={styles.startPin} />}
                    </span>
                    <span className={styles.locationLabel}>
                      {index > 0 && index < locations.length - 1
                        ? <span className={styles.seal} aria-hidden="true">{index}</span>
                        : index === locations.length - 1 && <Flag size={16} aria-hidden="true" />}
                      {name}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className={styles.compass} aria-hidden="true"><span>N</span><Compass strokeWidth={1} /></div>
          </div>

          <div id="location-instructions" className={styles.instructions} aria-live="polite" aria-atomic="true">
            <h3>{location.name} <span>{location.subtitle}</span></h3>
            <p>{location.instructions}</p>
          </div>
        </section>

        <section className={styles.guide} aria-label="Controls, scoring and saved progress">
          {guide.map(({ title, icon: Icon, instructions }) => (
            <article className={styles.guideScroll} key={title}>
              <h2><Icon size={22} aria-hidden="true" /> {title}</h2>
              <p>{instructions}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
