"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Flame,
  Footprints,
  Gamepad2,
  Library,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { FadeIn } from "@/components/animations";
import { StageContainer } from "@/components/layout";
import { Button, Card } from "@/components/ui";
import { audioService } from "@/services";

export default function InstructionsPage() {
  const router = useRouter();

  const handleBack = () => {
    audioService.playSfx("click");
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  };

  return (
    <StageContainer
      scrimVariant="solid"
      showFog={false}
      header={
        <header className="w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-xl pt-gutter-lg pb-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-on-primary-container uppercase tracking-widest block">
              Student Survival Guide
            </span>
            <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
              How to Play
            </h1>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={handleBack}
            leftIcon={<ArrowLeft size={18} aria-hidden="true" />}
          >
            Back
          </Button>
        </header>
      }
      mainClassName="w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-xl pb-gutter-xl gap-gutter-lg"
    >
      <FadeIn className="flex flex-col gap-gutter-lg">
        {/* Storyline Banner */}
        <Card variant="elevated" padding="lg" className="border-primary/40">
          <div className="flex items-center gap-gutter-sm">
            <Sparkles size={20} className="text-gold" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-on-surface">
              One Continuous Midnight Escape
            </h2>
          </div>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            You accidentally fell asleep after detention and woke up locked
            inside Oakridge High at midnight. Unlock all four connected rooms
            in sequence—Classroom, Library, Forbidden Corridor, and Science
            Laboratory—to open the Main School Gate. Each room awards up to 100
            points (400 total).
          </p>
        </Card>

        {/* Four Room Mechanics */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <Card variant="default" padding="lg">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <BookOpen size={20} aria-hidden="true" />
              </span>
              <h3 className="font-headline text-title-md text-on-surface">
                1. The Classroom (Riddles)
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Inspect the Blackboard, Student Notebook, and School Textbook to
              solve three riddles. Unlock the Teacher&apos;s Drawer, take the
              Classroom Key, and unlock the exit door. Wrong answers and hints
              deduct 5 points each.
            </p>
          </Card>

          <Card variant="default" padding="lg">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <Library size={20} aria-hidden="true" />
              </span>
              <h3 className="font-headline text-title-md text-on-surface">
                2. The Library (Memory Sequence)
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Watch the Library Ghost reveal glowing symbol sequences of 3, 4,
              and 5 symbols across three timed rounds, then repeat them in exact
              order before the timer runs out. Wrong sequences or timeouts
              deduct 10 points.
            </p>
          </Card>

          <Card variant="default" padding="lg">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-10 h-10 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <Footprints size={20} aria-hidden="true" />
              </span>
              <h3 className="font-headline text-title-md text-on-surface">
                3. Forbidden Corridor (Stealth Maze)
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Navigate the 7×7 grid with 24 Energy and keep Noise under 6/6.
              Collect the Security Key before heading to the exit. Floorboard
              traps drain 3 extra energy and add +3 noise; stepping next to the
              sleeping guardian adds +2 noise.
            </p>
          </Card>

          <Card variant="default" padding="lg">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-10 h-10 rounded-md bg-danger-container text-on-danger-container flex items-center justify-center shrink-0">
                <Flame size={20} aria-hidden="true" />
              </span>
              <h3 className="font-headline text-title-md text-on-surface">
                4. Science Lab (Laser Alignment)
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Rotate the three mirrors on the 5×5 grid within 8 rotations to
              reflect the red laser beam around fixed obstacles into the Target
              Sensor, deactivating the Main Gate lockdown.
            </p>
          </Card>
        </section>

        {/* Controls, Scoring, Persistence & Leaderboard */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <Card variant="low" padding="lg">
            <div className="flex items-center gap-gutter-xs text-on-primary-container">
              <Gamepad2 size={18} aria-hidden="true" />
              <h3 className="font-headline text-title-md text-on-surface">
                Controls
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Desktop: Click hotspots/mirrors, type riddle answers, use{" "}
              <span className="font-mono text-on-surface">1–6</span> in the
              Library, and <span className="font-mono text-on-surface">WASD</span>{" "}
              or <span className="font-mono text-on-surface">Arrow Keys</span> in
              the Corridor. Mobile: Tap hotspots, symbol buttons, and the
              on-screen D-Pad.
            </p>
          </Card>

          <Card variant="low" padding="lg">
            <div className="flex items-center gap-gutter-xs text-gold">
              <ShieldCheck size={18} aria-hidden="true" />
              <h3 className="font-headline text-title-md text-on-surface">
                Retries &amp; Saved Progress
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Your active session, completed rooms, and penalties auto-save in
              this browser. Retrying a failed room keeps earlier room scores
              intact while applying that room&apos;s retry penalty.
            </p>
          </Card>

          <Card variant="low" padding="lg">
            <div className="flex items-center gap-gutter-xs text-success">
              <Trophy size={18} aria-hidden="true" />
              <h3 className="font-headline text-title-md text-on-surface">
                Local Hall of Fame
              </h3>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              Complete all four rooms and finish the Final Escape to earn your
              Achievement Title and record your best run on this browser&apos;s
              local leaderboard.
            </p>
          </Card>
        </section>
      </FadeIn>
    </StageContainer>
  );
}
