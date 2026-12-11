"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Bolt, CircleDot, LockKeyhole, Minus, Plus, Power, Radiation } from "lucide-react";
import {
  beamColors, essences, inspectCircuit, measuredPotionLayers, potionCapacity, recipeClues, rotatePorts, traceOptics,
  type Circuit, type Optics, type PotionLayer, type Recipe,
} from "@/engine/laboratoryExperiment";
import { audioService } from "@/services";
import styles from "./Experiment.module.css";

export const labArt = "/images/laboratory/assets";
const sprite = (name: string) => `${labArt}/sprites/${name}.png`;
const positions = [[50, 0], [100, 50], [50, 100], [0, 50]];
const beamPaint = { red: "#ff526f", blue: "#59ccff", green: "#6bffaf" };
const potionPaint = ["#b754f1", "#40baff", "#ffc355", "#55de78"];

export function CircuitBoard({ board, angles, testing, rotate }: {
  board: Circuit; angles: number[]; testing: boolean; rotate: (index: number) => void;
}) {
  const circuit = inspectCircuit(board, angles);
  const [turned, setTurned] = useState(-1);
  return (
    <div className={styles.machine} aria-label="6 by 6 electrical circuit">
      <div className={styles.machinePlate}><Power size={18} /> High voltage · closed-loop relay</div>
      <div className={styles.circuitGrid}>
        {board.tiles.map((tile, index) => {
          const mask = rotatePorts(tile.ports, angles[index]);
          const energized = testing && circuit.live.has(index);
          const wire = (
            <svg key={angles[index]} className={turned === index ? styles.clickTurn : undefined}
              viewBox="0 0 100 100" aria-hidden="true">
              {positions.map(([x, y], direction) => mask & (1 << direction) ? (
                <g key={direction} className={energized && circuit.connected.some(([cell, dir]) => cell === index && dir === direction)
                  ? styles.liveWire : undefined}>
                  <path className={styles.wireUnder} d={`M 50 50 L ${x} ${y}`} />
                  <path className={styles.wireCore} d={`M 50 50 L ${x} ${y}`} />
                  <path className={styles.wirePulse} d={`M 50 50 L ${x} ${y}`} />
                </g>
              ) : null)}
              {mask > 0 && <circle cx="50" cy="50" r="9" fill={energized ? "#e3fcff" : "#c4894b"} stroke="#2c1816" strokeWidth="4" />}
            </svg>
          );
          const hub = tile.kind === 'source' ? <Bolt /> : tile.kind === 'reactor' ? <Radiation />
            : tile.kind === 'switch' ? <Power /> : tile.kind === 'blocked' ? <LockKeyhole /> : null;
          const name = `R${Math.floor(index / 6) + 1} C${index % 6 + 1}`;
          const ports = ['north', 'east', 'south', 'west'].filter((_, direction) => mask & (1 << direction)).join(', ');
          const label = `${tile.kind} ${name}${ports ? `, ports ${ports}` : ''}`;
          const content = <>{wire}{hub && <span className={styles.circuitIcon}>{hub}</span>}
            {testing && circuit.gaps.has(index) && <span className={styles.spark} />}
          </>;
          return tile.fixed
            ? <div key={index} className={styles.tile} role="img" aria-label={label} title={label}>{content}</div>
            : <button key={index} type="button" className={styles.tile} aria-label={`Rotate ${label}`}
                data-testid={`circuit-tile-${index}`} onClick={() => { setTurned(index); rotate(index); }}>{content}</button>;
        })}
      </div>
      <p className={styles.readout}><Bolt size={16} /> Source <Power size={16} /> Relay <Radiation size={16} /> Reactor</p>
    </div>
  );
}

export function OpticsBoard({ board, angles, rotate }: { board: Optics; angles: number[]; rotate: (index: number) => void }) {
  const result = traceOptics(board, angles);
  const [turned, setTurned] = useState(-1);
  return (
    <div className={styles.machine} aria-label="7 by 7 optical security board">
      <div className={styles.machinePlate}><CircleDot size={18} /> Chromatic security interlock</div>
      <div className={styles.opticalBed}>
        <div className={styles.opticsGrid}>
          {Array.from({ length: 49 }, (_, cell) => {
            const index = board.mirrors.findIndex(mirror => mirror.cell === cell);
            const mirror = board.mirrors[index];
            const emitter = board.emitters.find(source => source.cell === cell);
            const sensor = board.sensors.find(target => target.cell === cell);
            const obstacle = board.obstacles.includes(cell);
            const coordinate = `R${Math.floor(cell / 7) + 1} C${cell % 7 + 1}`;
            const angle = angles[index];
            const image = mirror ? sprite(angle ? "mirror-backslash" : "mirror-slash")
              : obstacle ? sprite("obstacle") : sensor ? sprite("sensor-off") : null;
            const content = <>
              {image && <span key={angle} className={`${styles.opticSprite} ${mirror && turned === index ? styles.mirrorTurn : ""}`} style={{ backgroundImage: `url(${image})`, filter: sensor ? "grayscale(1)" : undefined }} />}
              {mirror?.fixed && <span className={styles.fixedMirror}><LockKeyhole size={11} /></span>}
              {emitter && <span className={styles.emitter} style={{ "--beam": beamPaint[emitter.color], rotate: `${emitter.direction * 90}deg` } as CSSProperties}>↑</span>}
              {sensor && <span className={styles.sensor} data-lit={result.active.has(sensor.color)}
                style={{ "--beam": beamPaint[sensor.color] } as CSSProperties}>{sensor.color[0].toUpperCase()}</span>}
            </>;
            const label = mirror ? `${mirror.fixed ? "Fixed reflector" : "Mirror"} ${coordinate}, ${angle ? "backslash" : "slash"}`
              : emitter ? `${emitter.color} emitter ${coordinate}` : sensor ? `${sensor.color} sensor ${coordinate}`
              : obstacle ? `Obstacle ${coordinate}` : undefined;
            return mirror && !mirror.fixed ? (
              <button key={cell} type="button" aria-label={`Rotate ${label}`} className={styles.tile}
                data-testid={`optic-mirror-${index}`} onClick={() => { setTurned(index); rotate(index); }}>{content}</button>
            ) : <div key={cell} className={styles.tile} role={label ? "img" : undefined} aria-label={label} title={label}>{content}</div>;
          })}
        </div>
        <svg viewBox="0 0 7 7" aria-hidden="true" className={styles.lasers}>
          {result.paths.map(path => {
            const points = path.points.map(point => point.join(",")).join(" ");
            return <g key={path.color} style={{ "--beam": beamPaint[path.color] } as CSSProperties}>
              <polyline className={styles.beamBloom} points={points} />
              <polyline className={styles.beamCore} points={points} />
              <polyline className={styles.beamPulse} points={points} />
            </g>;
          })}
        </svg>
      </div>
      <div className={styles.readout} aria-live="polite">
        {beamColors.map(color => <span key={color} style={{ color: beamPaint[color] }}>
          {color} {result.active.has(color) ? "linked" : "idle"}
        </span>)}
      </div>
    </div>
  );
}

export function ChemistryBench({ recipe, quantities, layers, measure, reset, reaction, reduced }: {
  recipe: Recipe; quantities: number[]; layers?: PotionLayer[];
  measure: (index: number, value: number) => boolean; reset: () => boolean; reduced: boolean;
  reaction: 'idle' | 'mixing' | 'wrong' | 'solved';
}) {
  const [selected, setSelected] = useState(0);
  const [pour, setPour] = useState<{ index: number; id: number } | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const bottles = useRef<(HTMLSpanElement | null)[]>([]);
  const cylinder = useRef<HTMLDivElement>(null);
  const pourAnimation = useRef<Animation | null>(null);
  const capacity = useMemo(() => potionCapacity(recipe), [recipe]);
  const quantity = quantities[selected];
  const mixture = quantities.reduce((sum, amount) => sum + amount, 0);
  const measuredLayers = measuredPotionLayers(quantities, layers);
  const fill = Math.min(mixture / recipe.total, 1);
  const limit = Math.max(quantity, Math.min(capacity, recipe.total - mixture + quantity));
  const locked = reaction === "mixing" || reaction === "solved";
  const mixturePaint = quantities.reduce((stops, amount, i) => {
    if (amount) stops.push(`${potionPaint[i]} ${(quantities.slice(0, i + 1).reduce((sum, n) => sum + n, 0) / mixture) * 100}%`);
    return stops;
  }, [potionPaint[quantities.findIndex(Boolean)] ?? "#ab62ff"]);

  function choose(index: number) {
    if (locked) return;
    setSelected(index);
    setDraft(null);
    audioService.playSfx("select");
  }

  function animatePour(index: number) {
    if (reduced) return;
    pourAnimation.current?.cancel();
    const bottle = bottles.current[index];
    const glass = cylinder.current;
    if (!bottle || !glass) return;
    const from = bottle.getBoundingClientRect();
    const to = glass.getBoundingClientRect();
    // Bring the neck just above the cylinder opening before releasing the stream.
    const x = to.left + to.width * .49 + from.height * .47 - (from.left + from.width / 2);
    const y = to.top - from.height * .3 - (from.top + from.height / 2);
    const tipped = `translate(${x}px, ${y}px) rotate(-108deg)`;
    pourAnimation.current = bottle.animate([
      { transform: "none", offset: 0 },
      { transform: tipped, offset: .3 },
      { transform: tipped, offset: .72 },
      { transform: "none", offset: 1 },
    ], { duration: 740, easing: "ease-in-out" });
    setPour(previous => ({ index, id: (previous?.id ?? 0) + 1 }));
  }

  function adjust(value: number) {
    const amount = Math.min(limit, Math.max(0, value));
    if (locked || !Number.isInteger(amount) || amount === quantity || !measure(selected, amount)) return;
    if (amount > quantity) animatePour(selected);
    else {
      pourAnimation.current?.cancel();
      setPour(null);
    }
    audioService.playSfx("libraryPlacement");
  }

  function resetMeasures() {
    if (!reset()) return;
    pourAnimation.current?.cancel();
    setPour(null);
    setDraft(null);
    audioService.playSfx("select");
  }

  return (
    <div className={styles.bench} data-reaction={reaction}>
      <div className={styles.notebook} aria-label="Open laboratory notebook">
        <section><h3>Reactor formula</h3>{recipeClues(recipe).slice(0, 2).map(clue => <p key={clue}>{clue}</p>)}</section>
        <section><h3>Balance notes</h3>{recipeClues(recipe).slice(2).map(clue => <p key={clue}>{clue}</p>)}</section>
      </div>
      <div className={styles.bottles} aria-label="Essence bottles">
        {essences.map((essence, index) => {
          const remaining = Math.max(0, capacity - quantities[index]);
          const art = sprite(`potion-${["violet", "blue", "gold", "green"][index]}`);
          return <button type="button" key={essence} aria-pressed={selected === index} draggable={!locked} disabled={locked}
            onDragStart={event => event.dataTransfer.setData("text/plain", String(index))}
            onClick={() => choose(index)} className={styles.bottle}>
            <span className={styles.bottleArt} ref={node => { bottles.current[index] = node; }}
              data-pouring={pour?.index === index} data-remaining={remaining}
              style={{ "--potion": potionPaint[index], "--bottle-level": `${53 + 35 * (1 - remaining / capacity)}%` } as CSSProperties}>
              <Image src={art} width={100} height={144} unoptimized loading="eager" alt="" draggable={false} />
              <Image className={styles.bottleEmpty} src={art} width={100} height={144} unoptimized loading="eager" alt="" draggable={false} />
            </span>
            <strong>{essence}</strong><span>{remaining} mL remaining</span>
          </button>;
        })}
      </div>
      <div className={styles.glassware}
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault();
          const value = event.dataTransfer.getData("text/plain");
          if (/^[0-3]$/.test(value)) choose(Number(value));
        }}>
        <div ref={cylinder} className={styles.cylinder} style={{ "--fill": `${fill * 100}%` } as CSSProperties}>
          <Image src={sprite("empty-cylinder")} width={94} height={216} unoptimized loading="eager" alt="Measuring cylinder" />
          <div className={styles.liquid} aria-hidden="true">
            {measuredLayers.map(({ index, amount }, order) => (
              <span key={order} data-essence={essences[index]} data-amount={amount}
                style={{ flexGrow: amount, "--liquid": potionPaint[index] } as CSSProperties} />
            ))}
          </div>
          {pour && !reduced && <span key={pour.id} className={styles.pour} aria-hidden="true"
            style={{ "--liquid": potionPaint[pour.index] } as CSSProperties} />}
          <div className={styles.scale} aria-hidden="true">
            {[1, .75, .5, .25, 0].map(level => <span key={level} style={{ bottom: `${level * 100}%` }}>{Math.round(recipe.total * level)}</span>)}
          </div>
        </div>
        <div className={styles.measure}>
          <label htmlFor="lab-quantity">{essences[selected]} essence</label>
          <div>
            <button type="button" disabled={locked || quantity === 0} onClick={() => { setDraft(null); adjust(quantity - 1); }} aria-label="Remove one millilitre"><Minus size={17} /></button>
            <input id="lab-quantity" type="number" inputMode="numeric" min={0} max={limit} step={1} disabled={locked}
              value={draft ?? quantity} aria-label={`${essences[selected]} quantity in millilitres`}
              onChange={event => {
                const value = event.target.value;
                setDraft(value === "" ? "" : null);
                if (/^\d+$/.test(value)) adjust(Number(value));
              }} onBlur={() => setDraft(null)} />
            <button type="button" disabled={locked || quantity >= limit} onClick={() => { setDraft(null); adjust(quantity + 1); }} aria-label="Add one millilitre"><Plus size={17} /></button>
          </div>
          <span aria-live="polite">{mixture} / {recipe.total} mL measured</span>
          <button type="button" className={styles.resetMeasure} onClick={resetMeasures} disabled={locked || mixture === 0}>Reset mixture</button>
        </div>
        <div className={styles.beaker} style={{ "--mix": `linear-gradient(0deg, ${mixturePaint.join(",")}, #efe6ff)`,
          "--mix-fill": `${Math.min(mixture / recipe.total, 1) * 60}%` } as CSSProperties}>
          <Image src={sprite("empty-beaker")} width={126} height={130} unoptimized loading="eager" alt="Mixing vessel" />
          {reaction === "mixing" && quantities.map((amount, index) => amount > 0 && (
            <span key={index} className={styles.transfer} aria-hidden="true"
              style={{ "--liquid": potionPaint[index], "--stream": `${30 + index * 12}%`, "--delay": `${index * 0.11}s` } as CSSProperties} />
          ))}
          <span className={styles.mixture} aria-hidden="true" />
          <span className={styles.vapor} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
