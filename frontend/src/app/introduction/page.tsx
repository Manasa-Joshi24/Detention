import { RouteGuard } from "@/components/game";
import { CinematicIntroduction } from "@/components/game/CinematicIntroduction";

export default function IntroductionPage() {
  return (
    <RouteGuard requireRegistration redirectIfIntroCompleted>
      <CinematicIntroduction />
    </RouteGuard>
  );
}
