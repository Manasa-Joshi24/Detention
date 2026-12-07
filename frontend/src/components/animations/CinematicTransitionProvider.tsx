"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SkipForward } from "lucide-react";
import { Button } from "@/components/ui";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { audioService, type CinematicDirection } from "@/services";
import { useGameStore } from "@/stores";
import {
  CinematicTransitionOverlay,
  CINEMATIC_IMAGE_SOURCES,
  type CinematicTransitionHandle,
} from "./CinematicTransitionOverlay";



interface ActivePlayback {
  id: number;
  direction: CinematicDirection;
}

export interface PlayCinematicTransitionOptions {
  direction: CinematicDirection;
  onNavigate: () => void;
}

export interface CinematicTransitionContextValue {
  isPlaying: boolean;
  direction: CinematicDirection | null;
  playTransition: (
    options: PlayCinematicTransitionOptions,
  ) => Promise<boolean>;
  skipTransition: () => void;
  cancelTransition: () => void;
}

const CinematicTransitionContext =
  createContext<CinematicTransitionContextValue | null>(null);

export interface CinematicTransitionProviderProps {
  children: ReactNode;
}

// Only the route observer needs runtime URL data on dynamic room routes.
function RouteObserver({ onPath }: { onPath: (path: string) => void }) {
  const path = usePathname();
  useEffect(() => { onPath(path); }, [path, onPath]);
  return null;
}

/**
 * Owns the fullscreen entrance/exit overlay so it stays mounted across
 * Next.js route changes (the provider lives in the root layout).
 */
export function CinematicTransitionProvider({
  children,
}: CinematicTransitionProviderProps) {
  const router = useRouter();
  const [pathname, setPathname] = useState<string | null>(null);
  const osReducedMotion = useReducedMotion();
  const userReducedMotion = useGameStore(
    (state) => state.soundPreferences.reducedMotion,
  );
  const reducedMotion = Boolean(osReducedMotion || userReducedMotion);

  const [active, setActive] = useState<ActivePlayback | null>(null);
  const [pending, setPending] = useState<CinematicDirection | null>(null);
  const activeRef = useRef(false);
  const navigatingRef = useRef(false);
  const finished = useRef(false);
  const committed = useRef(false);
  const playbackIdRef = useRef(0);
  const navigateRef = useRef<(() => void) | null>(null);
  const overlayRef = useRef<CinematicTransitionHandle>(null);
  const watchdog = useRef<number | undefined>(undefined);
  const preload = useRef<Promise<boolean> | null>(null);
  const images = useRef<HTMLImageElement[]>([]);
  const lastPathnameRef = useRef(pathname);

  const ensureImagesDecoded = useCallback(() => {
    if (!preload.current) {
      images.current = CINEMATIC_IMAGE_SOURCES.map(src => {
        const image = new Image();
        image.src = src;
        return image;
      });
      preload.current = Promise.all(images.current.map(image => image.decode()))
        .then(() => true, () => false);
    }
    return preload.current;
  }, []);

  useEffect(() => {
    if (pathname === "/" || pathname === "/register") {
      void ensureImagesDecoded();
      router.prefetch(pathname === "/" ? "/register" : "/");
    }
  }, [pathname, router, ensureImagesDecoded]);

  const resetTransition = useCallback(() => {
    window.clearTimeout(watchdog.current);
    playbackIdRef.current++;
    navigateRef.current = null;
    activeRef.current = false;
    navigatingRef.current = false;
    finished.current = false;
    committed.current = false;
    setPending(null);
    setActive(null);
    audioService.stopCinematicTransitionSequence();
  }, []);

  const playTransition = useCallback(
    async ({ direction, onNavigate }: PlayCinematicTransitionOptions) => {
      if (activeRef.current) return false;
      activeRef.current = true;
      const id = ++playbackIdRef.current;
      setPending(direction);
      navigateRef.current = onNavigate;
      const decoded = await ensureImagesDecoded();
      if (id !== playbackIdRef.current) return false;
      if (!decoded) {
        resetTransition();
        onNavigate();
        return false;
      }
      setActive({ id, direction });
      if (!reducedMotion) audioService.playCinematicTransitionSequence(direction);
      return true;
    }, [ensureImagesDecoded, reducedMotion, resetTransition],
  );

  const navigate = useCallback(() => {
    const action = navigateRef.current;
    if (!action) return;
    navigateRef.current = null;
    navigatingRef.current = true;
    watchdog.current = window.setTimeout(resetTransition, 10000);
    try { action(); } catch (error) { resetTransition(); throw error; }
  }, [resetTransition]);

  const handleOverlayComplete = useCallback(() => {
    finished.current = true;
    navigate();
    if (committed.current) resetTransition();
  }, [navigate, resetTransition]);

  const skipTransition = useCallback(() => {
    overlayRef.current?.skip();
  }, []);

  // Browser back/forward or bfcache restore must never leave a stuck overlay.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resetTransition();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [resetTransition]);

  useEffect(() => {
    const previousPath = lastPathnameRef.current;
    lastPathnameRef.current = pathname;
    // The observer reports the initial URL after hydration. A quick Start
    // click can already be decoding its frames at that point.
    if (previousPath === null || previousPath === pathname) return;
    if (!activeRef.current) return;
    committed.current = true;
    if (!navigatingRef.current || finished.current) {
      resetTransition();
    }
  }, [pathname, resetTransition]);

  useEffect(() => {
    return () => {
      playbackIdRef.current++;
      window.clearTimeout(watchdog.current);
      audioService.stopCinematicTransitionSequence();
    };
  }, []);

  const value = useMemo<CinematicTransitionContextValue>(
    () => ({
      isPlaying: pending !== null,
      direction: pending,
      playTransition,
      skipTransition,
      cancelTransition: resetTransition,
    }),
    [pending, playTransition, skipTransition, resetTransition],
  );

  return (
    <CinematicTransitionContext.Provider value={value}>
      <Suspense fallback={null}><RouteObserver onPath={setPathname} /></Suspense>
      <div className="contents" inert={pending !== null}>{children}</div>
      {active && (
        <CinematicTransitionOverlay
          key={active.id}
          ref={overlayRef}
          direction={active.direction}
          reducedMotion={reducedMotion}
          destinationReady={pathname === "/"}
          onNavigate={navigate}
          onComplete={handleOverlayComplete}
        />
      )}
      {active?.direction === "forward" && pathname === "/" && (
        <div className="fixed bottom-6 right-6 z-[201]">
          <Button type="button" variant="utility" size="md" data-testid="skip-welcome-cinematic-btn"
            onClick={skipTransition} rightIcon={<SkipForward size={16} aria-hidden="true" />}>
            Skip Animation
          </Button>
        </div>
      )}
    </CinematicTransitionContext.Provider>
  );
}

export function useCinematicTransition(): CinematicTransitionContextValue {
  const context = useContext(CinematicTransitionContext);
  if (!context) {
    throw new Error(
      "useCinematicTransition must be used within a CinematicTransitionProvider",
    );
  }
  return context;
}
