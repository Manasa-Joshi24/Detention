import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import {
  Cinzel_Decorative,
  Inter,
  Space_Grotesk,
  Space_Mono,
} from "next/font/google";
import { MotionProvider } from "@/components/animations/MotionProvider";
import { CinematicTransitionProvider } from "@/components/animations/CinematicTransitionProvider";
import { DoorTransitionProvider } from "@/components/animations/DoorTransitionProvider";
import "./globals.css";

const cinzelDecorative = Cinzel_Decorative({
  weight: ["700"],
  subsets: ["latin"],
  variable: "--font-cinzel-decorative",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DETENTION — The Midnight Escape",
  description:
    "Four rooms. One escape. No turning back. A story-driven haunted-school escape adventure inside Eastervale Academy at midnight.",
};

export const viewport: Viewport = {
  themeColor: "#090814",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${cinzelDecorative.variable} ${spaceGrotesk.variable} ${inter.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-surface text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary overflow-x-hidden">
        <MotionProvider>
          <CinematicTransitionProvider>
            <DoorTransitionProvider>
              {children}
            </DoorTransitionProvider>
          </CinematicTransitionProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
