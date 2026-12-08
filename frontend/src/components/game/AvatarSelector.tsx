"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Check, Users } from "lucide-react";
import { audioService } from "@/services";
import type { AvatarId, AvatarOption } from "@/types";
import { AvatarPortrait } from "./AvatarPortrait";
import styles from "./Registration.module.css";

const FILTERS = [{ id: "all", label: "All" }, { id: "male", label: "Male" }, { id: "female", label: "Female" }] as const;

export interface AvatarSelectorProps {
  options: readonly AvatarOption[];
  selectedAvatarId: AvatarId;
  onSelectAvatar: (avatarId: AvatarId) => void;
}

export function AvatarSelector({ options, selectedAvatarId, onSelectAvatar }: AvatarSelectorProps) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const lastHover = useRef(-Infinity);
  const visible = filter === "all" ? options : options.filter(avatar => avatar.gender === filter);

  function tilt(event: PointerEvent<HTMLLabelElement>) {
    if (event.pointerType !== "mouse") return;
    const tile = event.currentTarget;
    const bounds = tile.getBoundingClientRect();
    tile.style.setProperty("--tilt-x", `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 12}deg`);
    tile.style.setProperty("--tilt-y", `${((event.clientX - bounds.left) / bounds.width - 0.5) * 12}deg`);
  }

  return (
    <section className={styles.roster} aria-labelledby="character-heading">
      <header className={styles.rosterHeader}>
        <h2 id="character-heading"><Users size={17} aria-hidden="true" /> Choose Your Character</h2>
        <div className={styles.filters} role="group" aria-label="Filter characters">
          {FILTERS.map(option => (
            <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => {
              if (filter === option.id) return;
              audioService.playSfx("click");
              setFilter(option.id);
            }}>{option.label}</button>
          ))}
        </div>
      </header>
      <div role="radiogroup" aria-label="Character avatar selection" className={styles.avatarGrid}>
        {visible.map((avatar, index) => {
          const selected = avatar.id === selectedAvatarId;
          return (
            <label key={avatar.id} className={styles.avatarTile}
              style={{ "--accent": avatar.accentHex, "--stagger": `${index * -.34}s` } as CSSProperties}
              onPointerEnter={event => {
                if (event.pointerType !== "mouse" || performance.now() - lastHover.current < 175) return;
                lastHover.current = performance.now();
                audioService.playRegistrationHover();
              }}
              onPointerMove={tilt}
              onPointerLeave={event => {
                event.currentTarget.style.removeProperty("--tilt-x");
                event.currentTarget.style.removeProperty("--tilt-y");
              }}>
              <input type="radio" name="character" value={avatar.id} checked={selected}
                aria-label={`${avatar.name} — ${avatar.trait}`}
                onChange={() => onSelectAvatar(avatar.id)} />
              <span className={styles.tileArt} aria-hidden="true">
                <AvatarPortrait avatarId={avatar.id} size="sm" />
                <span className={styles.tileCaption}>{avatar.shortName}</span>
                {selected && <span className={styles.tileCheck}><Check size={13} /></span>}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
