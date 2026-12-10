import { RouteGuard } from "@/components/game";
import { DreamEpilogue } from "@/features/ending/DreamEpilogue";

export default function DreamPage() {
  return (
    <RouteGuard requireRegistration requireIntro requireFinalCompleted>
      <DreamEpilogue />
    </RouteGuard>
  );
}
