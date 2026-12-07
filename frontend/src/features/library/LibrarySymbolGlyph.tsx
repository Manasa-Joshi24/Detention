"use client";

import {
  Circle,
  Clover,
  Diamond,
  Moon,
  Star,
  Triangle,
} from "lucide-react";
import type { LibrarySymbolId } from "@/types";

export interface LibrarySymbolGlyphProps {
  symbolId: LibrarySymbolId;
  size?: number;
  className?: string;
}

export function LibrarySymbolGlyph({
  symbolId,
  size = 26,
  className = "",
}: LibrarySymbolGlyphProps) {
  switch (symbolId) {
    case "star":
      return (
        <Star
          size={size}
          className={className}
          fill="currentColor"
          fillOpacity={0.2}
          aria-hidden="true"
        />
      );
    case "moon":
      return (
        <Moon
          size={size}
          className={className}
          fill="currentColor"
          fillOpacity={0.2}
          aria-hidden="true"
        />
      );
    case "diamond":
      return (
        <Diamond
          size={size}
          className={className}
          fill="currentColor"
          fillOpacity={0.2}
          aria-hidden="true"
        />
      );
    case "triangle":
      return (
        <Triangle
          size={size}
          className={className}
          fill="currentColor"
          fillOpacity={0.2}
          aria-hidden="true"
        />
      );
    case "clover":
      return (
        <Clover
          size={size}
          className={className}
          fill="currentColor"
          fillOpacity={0.2}
          aria-hidden="true"
        />
      );
    case "circle":
      return (
        <Circle
          size={size}
          className={className}
          fill="currentColor"
          fillOpacity={0.2}
          aria-hidden="true"
        />
      );
  }
}
