"use client";

import { useState, type ReactNode } from "react";
import {
  Accessibility,
  HelpCircle,
  Home,
  Map,
  Music,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { Button, Modal } from "@/components/ui";

export interface SettingsOverlayProps {
  open: boolean;
  audioVolumeControls?: ReactNode;
  onClose: () => void;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  reducedMotion: boolean;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleReducedMotion: () => void;
  onReturnHome: () => void;
  onReturnToMap?: () => void;
  onOpenHowToPlay?: () => void;
  onRestartGame: () => void;
}

export function SettingsOverlay({
  open,
  audioVolumeControls,
  onClose,
  musicEnabled,
  sfxEnabled,
  reducedMotion,
  onToggleMusic,
  onToggleSfx,
  onToggleReducedMotion,
  onReturnHome,
  onReturnToMap,
  onOpenHowToPlay,
  onRestartGame,
}: SettingsOverlayProps) {
  const [confirmRestart, setConfirmRestart] = useState(false);

  const handleClose = () => {
    setConfirmRestart(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Settings"
      description="Game Paused • Manage audio, motion, and session controls."
      closeLabel="Resume game"
      maxWidthClass="max-w-lg"
    >
      <div className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between rounded-lg bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-sm">
          <span className="font-mono text-mono-sm text-gold uppercase">
            Game Paused
          </span>
          <SlidersHorizontal
            size={18}
            className="text-on-primary-container"
            aria-hidden="true"
          />
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          onClick={handleClose}
          leftIcon={<Play size={20} className="fill-current" aria-hidden="true" />}
        >
          Resume Game
        </Button>

        {/* Audio & Accessibility Toggles */}
        <section
          aria-label="Audio and accessibility settings"
          className="flex flex-col gap-gutter-sm"
        >
          <button
            type="button"
            aria-pressed={musicEnabled}
            onClick={onToggleMusic}
            className="w-full min-h-[52px] px-gutter-md rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary flex items-center justify-between transition-colors duration-state-change cursor-pointer"
          >
            <span className="flex items-center gap-gutter-sm font-label text-label-lg text-on-surface">
              <Music
                size={20}
                className="text-on-primary-container"
                aria-hidden="true"
              />
              <span>Background Music</span>
            </span>
            <span
              className={`px-gutter-sm py-0.5 rounded-full font-mono text-mono-sm ${
                musicEnabled
                  ? "bg-success-container text-on-success-container"
                  : "bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {musicEnabled ? "ON" : "OFF"}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={sfxEnabled}
            onClick={onToggleSfx}
            className="w-full min-h-[52px] px-gutter-md rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary flex items-center justify-between transition-colors duration-state-change cursor-pointer"
          >
            <span className="flex items-center gap-gutter-sm font-label text-label-lg text-on-surface">
              <Volume2
                size={20}
                className="text-on-primary-container"
                aria-hidden="true"
              />
              <span>Sound Effects</span>
            </span>
            <span
              className={`px-gutter-sm py-0.5 rounded-full font-mono text-mono-sm ${
                sfxEnabled
                  ? "bg-success-container text-on-success-container"
                  : "bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {sfxEnabled ? "ON" : "OFF"}
            </span>
          </button>

          {audioVolumeControls}

          <button
            type="button"
            aria-pressed={reducedMotion}
            onClick={onToggleReducedMotion}
            className="w-full min-h-[52px] px-gutter-md rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary flex items-center justify-between transition-colors duration-state-change cursor-pointer"
          >
            <span className="flex items-center gap-gutter-sm font-label text-label-lg text-on-surface">
              <Accessibility
                size={20}
                className="text-gold"
                aria-hidden="true"
              />
              <span>Reduce Motion</span>
            </span>
            <span
              className={`px-gutter-sm py-0.5 rounded-full font-mono text-mono-sm ${
                reducedMotion
                  ? "bg-success-container text-on-success-container"
                  : "bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {reducedMotion ? "ON" : "OFF"}
            </span>
          </button>
        </section>

        {/* Navigation & Restart */}
        <section className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          {onOpenHowToPlay && (
            <Button
              type="button"
              variant="utility"
              size="md"
              fullWidth
              onClick={() => {
                handleClose();
                onOpenHowToPlay();
              }}
              leftIcon={<HelpCircle size={18} aria-hidden="true" />}
            >
              View Instructions
            </Button>
          )}

          {onReturnToMap && (
            <Button
              type="button"
              variant="utility"
              size="md"
              fullWidth
              onClick={() => {
                handleClose();
                onReturnToMap();
              }}
              leftIcon={<Map size={18} aria-hidden="true" />}
            >
              Return to School Map
            </Button>
          )}

          <Button
            type="button"
            variant="utility"
            size="md"
            fullWidth
            onClick={() => {
              handleClose();
              onReturnHome();
            }}
            leftIcon={<Home size={18} aria-hidden="true" />}
          >
            Return to Home
          </Button>

          <Button
            type="button"
            variant="danger"
            size="md"
            fullWidth
            onClick={() => setConfirmRestart(true)}
            leftIcon={<RotateCcw size={18} aria-hidden="true" />}
          >
            Restart Game
          </Button>

          {confirmRestart && (
            <div className="rounded-lg bg-surface-container-low border border-danger/60 p-gutter-md flex flex-col gap-gutter-sm">
              <p className="font-body text-body-sm text-on-surface">
                Restart from the beginning? All current room progress will be
                cleared.
              </p>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <Button
                  type="button"
                  variant="utility"
                  size="sm"
                  onClick={() => setConfirmRestart(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setConfirmRestart(false);
                    onClose();
                    onRestartGame();
                  }}
                >
                  Confirm Restart
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}
