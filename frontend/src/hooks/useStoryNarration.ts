"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const STORY_NARRATION_TRACKS = [
  "/audio/narration/story-01.mp3",
  "/audio/narration/story-02.mp3",
  "/audio/narration/story-03.mp3",
  "/audio/narration/story-04.mp3",
] as const;

export type StoryNarrationStatus = "idle" | "loading" | "playing" | "paused" | "ended" | "muted" | "blocked" | "error" | "fading";

interface UseStoryNarrationOptions {
  sceneIndex: number;
  sceneReady: boolean;
  transitioning: boolean;
  visitId: number;
  soundEnabled: boolean;
}

export function useStoryNarration({
  sceneIndex,
  sceneReady,
  transitioning,
  visitId,
  soundEnabled,
}: UseStoryNarrationOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const generationRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const fadeFrameRef = useRef<number | null>(null);
  const sceneIndexRef = useRef(sceneIndex);
  const visitIdRef = useRef(visitId);
  const soundEnabledRef = useRef(soundEnabled);
  const mutedRef = useRef(false);
  const statusRef = useRef<StoryNarrationStatus>("idle");
  const [stateVisitKey, setStateVisitKey] = useState(`${sceneIndex}:${visitId}`);
  const [status, setStatusState] = useState<StoryNarrationStatus>("idle");
  const [muted, setMuted] = useState(false);
  const [textComplete, setTextComplete] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const currentVisitKey = `${sceneIndex}:${visitId}`;
  const visitIsCurrent = stateVisitKey === currentVisitKey;

  useEffect(() => {
    sceneIndexRef.current = sceneIndex;
    visitIdRef.current = visitId;
    soundEnabledRef.current = soundEnabled;
    mutedRef.current = muted;
  }, [sceneIndex, visitId, soundEnabled, muted]);

  const updateStatus = useCallback((next: StoryNarrationStatus) => {
    statusRef.current = next;
    setStatusState(next);
  }, []);

  const clearPendingWork = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (fadeFrameRef.current !== null) {
      window.cancelAnimationFrame(fadeFrameRef.current);
      fadeFrameRef.current = null;
    }
  }, []);

  const startCurrentTrack = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    clearPendingWork();
    const generation = ++generationRef.current;
    audio.pause();
    audio.volume = 1;
    audio.muted = mutedRef.current || !soundEnabledRef.current;
    setStateVisitKey(`${sceneIndexRef.current}:${visitIdRef.current}`);
    setCurrentTime(0);
    setDuration(0);

    if (audio.muted) {
      setTextComplete(true);
      updateStatus("muted");
      return;
    }

    setTextComplete(false);
    updateStatus("loading");
    audio.src = STORY_NARRATION_TRACKS[sceneIndexRef.current];
    audio.load();

    void audio.play().then(() => {
      if (generation === generationRef.current) updateStatus("playing");
    }).catch((error: unknown) => {
      if (generation !== generationRef.current) return;
      setTextComplete(true);
      updateStatus(error instanceof DOMException && error.name === "NotAllowedError" ? "blocked" : "error");
    });
  }, [clearPendingWork, updateStatus]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audio.crossOrigin = "anonymous";
    audio.volume = 1;
    audioRef.current = audio;

    const syncTime = () => {
      setCurrentTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const handlePlay = () => updateStatus("playing");
    const handlePause = () => {
      syncTime();
      if (!audio.ended && statusRef.current !== "loading" && statusRef.current !== "fading" && statusRef.current !== "idle") {
        updateStatus("paused");
      }
    };
    const handleEnded = () => {
      generationRef.current += 1;
      syncTime();
      setTextComplete(true);
      updateStatus("ended");
    };
    const handleError = () => {
      setTextComplete(true);
      updateStatus("error");
    };

    audio.addEventListener("loadedmetadata", syncTime);
    audio.addEventListener("durationchange", syncTime);
    audio.addEventListener("timeupdate", syncTime);
    audio.addEventListener("playing", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      generationRef.current += 1;
      clearPendingWork();
      audio.pause();
      audio.removeEventListener("loadedmetadata", syncTime);
      audio.removeEventListener("durationchange", syncTime);
      audio.removeEventListener("timeupdate", syncTime);
      audio.removeEventListener("playing", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [clearPendingWork, updateStatus]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = muted || !soundEnabled;
  }, [muted, soundEnabled]);

  useEffect(() => {
    clearPendingWork();
    const generation = ++generationRef.current;

    if (!sceneReady || transitioning) return clearPendingWork;

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (generation !== generationRef.current) return;
      setStateVisitKey(`${sceneIndexRef.current}:${visitIdRef.current}`);
      setCurrentTime(0);
      setDuration(0);
      if (mutedRef.current || !soundEnabledRef.current) {
        setTextComplete(true);
        updateStatus("muted");
        return;
      }
      startCurrentTrack();
    }, 300);

    return clearPendingWork;
  }, [sceneIndex, visitId, sceneReady, transitioning, clearPendingWork, startCurrentTrack, updateStatus]);

  const stopAndReset = useCallback((fadeMs = 0) => {
    const audio = audioRef.current;
    clearPendingWork();
    const generation = ++generationRef.current;

    const reset = () => {
      if (!audio) return;
      audio.pause();
      try { audio.currentTime = 0; } catch { /* Metadata may not have loaded yet. */ }
      audio.removeAttribute("src");
      audio.load();
      audio.volume = 1;
      audio.muted = mutedRef.current || !soundEnabledRef.current;
      setStateVisitKey(`${sceneIndexRef.current}:${visitIdRef.current}`);
      setCurrentTime(0);
      setDuration(0);
      setTextComplete(true);
      updateStatus("idle");
    };

    if (!audio || fadeMs <= 0 || audio.paused) {
      reset();
      return;
    }

    const initialVolume = audio.volume;
    const start = performance.now();
    updateStatus("fading");
    const fade = (now: number) => {
      if (generation !== generationRef.current) return;
      const progress = Math.min(1, (now - start) / fadeMs);
      audio.volume = initialVolume * (1 - progress);
      if (progress >= 1) {
        fadeFrameRef.current = null;
        reset();
      } else {
        fadeFrameRef.current = window.requestAnimationFrame(fade);
      }
    };
    fadeFrameRef.current = window.requestAnimationFrame(fade);
  }, [clearPendingWork, updateStatus]);

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);

    const audio = audioRef.current;
    if (audio) audio.muted = nextMuted || !soundEnabledRef.current;
    if (nextMuted) setTextComplete(true);
    else if (["muted", "blocked", "error"].includes(statusRef.current)) startCurrentTrack();
  }, [startCurrentTrack]);

  const replay = useCallback(() => {
    startCurrentTrack();
  }, [startCurrentTrack]);

  const playNarration = useCallback(() => {
    startCurrentTrack();
  }, [startCurrentTrack]);

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const audioMuted = muted || !soundEnabled;
  const visibleStatus = visitIsCurrent ? status : "idle";
  const visibleProgress = visitIsCurrent ? progress : 0;

  return {
    status: visibleStatus,
    muted,
    audioMuted,
    textComplete: (visitIsCurrent && textComplete) || audioMuted,
    currentTime: visitIsCurrent ? currentTime : 0,
    duration: visitIsCurrent ? duration : 0,
    progress: visibleProgress,
    isPlaying: visibleStatus === "playing" || visibleStatus === "fading",
    needsPlayButton: visibleStatus === "blocked" || visibleStatus === "error" || (visibleStatus === "muted" && !audioMuted),
    toggleMute,
    replay,
    playNarration,
    stopAndReset,
  };
}
