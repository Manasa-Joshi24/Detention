"use client";

import { RouteGuard } from "@/components/game";
import { LibraryScene } from "@/features/library";

export default function LibraryPage() {
  return (
    <RouteGuard requireRegistration requireIntro requiredLevel={2}>
      <LibraryScene />
    </RouteGuard>
  );
}
