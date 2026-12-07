"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FastForward } from "lucide-react";
import {
  RouteGuard,
  STORY_BACKDROP_URIS,
  StoryProgressIndicator,
  StorySceneCard,
} from "@/components/game";
import { HudHeader, StageContainer } from "@/components/layout";
import { Button } from "@/components/ui";
import { STORY_SCENES } from "@/data";
import { audioService } from "@/services";
import { useGameStore } from "@/stores";

export default function IntroductionPage() {
  const router = useRouter();
  const completeIntroduction = useGameStore(
    (state) => state.completeIntroduction,
  );
  const [sceneIndex, setSceneIndex] = useState(0);

  const currentScene = STORY_SCENES[sceneIndex] ?? STORY_SCENES[0];
  const backdropUri = STORY_BACKDROP_URIS[currentScene.backdropKey];

  const handleFinishIntro = () => {
    audioService.playSfx("click");
    completeIntroduction();
    router.push("/map");
  };

  const handlePrevious = () => {
    if (sceneIndex > 0) {
      audioService.playSfx("click");
      setSceneIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const handleNext = () => {
    if (sceneIndex < STORY_SCENES.length - 1) {
      audioService.playSfx("click");
      setSceneIndex((prev) => Math.min(STORY_SCENES.length - 1, prev + 1));
    } else {
      handleFinishIntro();
    }
  };

  return (
    <RouteGuard requireRegistration redirectIfIntroCompleted>
      <StageContainer
        backgroundImage={backdropUri}
        scrimVariant="subtle"
        showFog={false}
        mainClassName="justify-end w-full max-w-4xl mx-auto px-gutter-md sm:px-gutter-xl pb-gutter-lg sm:pb-gutter-xl"
        header={
          <HudHeader
            variant="minimal"
            className="max-w-6xl"
            leftSlot={
              <StoryProgressIndicator
                scenes={STORY_SCENES}
                currentIndex={sceneIndex}
                onSelectScene={(idx) => {
                  audioService.playSfx("click");
                  setSceneIndex(idx);
                }}
              />
            }
            rightSlot={
              <Button
                type="button"
                variant="utility"
                size="md"
                onClick={handleFinishIntro}
                rightIcon={<FastForward size={18} aria-hidden="true" />}
              >
                <span className="sm:hidden">Skip</span>
                <span className="hidden sm:inline">Skip Introduction</span>
              </Button>
            }
          />
        }
      >
        <StorySceneCard
          scene={currentScene}
          totalScenes={STORY_SCENES.length}
          currentIndex={sceneIndex}
          onSelectScene={(idx) => {
            audioService.playSfx("click");
            setSceneIndex(idx);
          }}
          onPrevious={handlePrevious}
          onNext={handleNext}
        />
      </StageContainer>
    </RouteGuard>
  );
}
