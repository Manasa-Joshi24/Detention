"use client";

import { Suspense, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { GameHud, RouteGuard } from "@/components/game";
import { StageContainer } from "@/components/layout";
import { Badge, Button, Card } from "@/components/ui";
import { LEVEL_METADATA_BY_SLUG } from "@/data";
import type { LevelMetadata } from "@/types";

function isValidRoomSlug(slug: string): slug is LevelMetadata["slug"] {
  return (
    slug === "classroom" ||
    slug === "library" ||
    slug === "corridor" ||
    slug === "laboratory"
  );
}

function DynamicRoomContent() {
  const params = useParams<{ room: string }>();
  const router = useRouter();
  const roomSlug = typeof params?.room === "string" ? params.room : "";
  const valid = isValidRoomSlug(roomSlug);
  const level = valid ? LEVEL_METADATA_BY_SLUG[roomSlug] : null;

  useEffect(() => {
    if (!valid) {
      router.replace("/map");
    }
  }, [valid, router]);

  if (!level) {
    return (
      <div className="min-h-dvh w-full bg-surface text-on-surface flex items-center justify-center p-gutter-lg font-mono text-mono-sm text-on-surface-variant">
        Returning to Oakridge High School Map...
      </div>
    );
  }

  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={level.id}>
      <StageContainer
        scrimVariant="solid"
        showFog={false}
        header={
          <GameHud
            subtitle={`Room ${level.id} • ${level.name}`}
            showReturnToMapInSettings
          />
        }
        mainClassName="items-center justify-center px-gutter-md sm:px-gutter-xl py-gutter-xl"
      >
        <Card
          variant="elevated"
          padding="lg"
          className="w-full max-w-2xl border-primary/40"
        >
          <Badge
            variant="gold"
            size="sm"
            icon={<Clock size={14} aria-hidden="true" />}
            className="w-fit"
          >
            Upcoming Gameplay Milestone
          </Badge>
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
            Level {level.id}: {level.name}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {level.description}
          </p>
          <div className="pt-gutter-sm border-t border-outline-variant">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => router.push("/map")}
              leftIcon={<ArrowLeft size={18} aria-hidden="true" />}
            >
              Return to Map
            </Button>
          </div>
        </Card>
      </StageContainer>
    </RouteGuard>
  );
}

export default function DynamicRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh w-full bg-surface text-on-surface flex items-center justify-center p-gutter-lg font-mono text-mono-sm text-on-surface-variant">
          Checking room access...
        </div>
      }
    >
      <DynamicRoomContent />
    </Suspense>
  );
}
