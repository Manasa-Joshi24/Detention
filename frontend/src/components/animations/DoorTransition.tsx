"use client";

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import { useGameStore } from "@/stores";
import { audioService } from "@/services";
import type { AudioCue } from "@/services/audio";
import { LabBackdrop } from "@/features/laboratory/LabBackdrop";
import { layer, type DoorTransitionConfig } from "@/data/doorTransitions";
import styles from "./DoorTransition.module.css";

export type { DoorTransitionConfig };
export interface DoorTransitionProps {
  config: DoorTransitionConfig;
  onComplete: () => void;
  arriving?: boolean;
  validation?: { approved: boolean; onUnlock: () => void; error: string | null; onRetry: () => void };
}

export function LibraryDoorInRoom() {
  return <div aria-hidden="true" className={styles.libraryRoomPlane}><div className={styles.libraryRoomDoor} /></div>;
}

const cache = new Map<string, Promise<void>>();
export function preloadPassage(config: DoorTransitionConfig) {
  const sources = config.zoomOnly
    ? [config.room, config.destination]
    : [config.room, config.destination, layer(config,"frame"), ...config.leaves.map((_,i)=>layer(config,i))];
  if (config.key && !config.zoomOnly) sources.push(layer(config,"key"));
  return Promise.all(sources.filter(src => src !== "laboratory").map(src => {
    let ready = cache.get(src);
    if (!ready) {
      const image = new Image();
      image.src = src;
      ready = image.decode().catch(() => { cache.delete(src); });
      cache.set(src, ready);
    }
    return ready;
  }));
}

function progress(time: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1,(time-start)/(end-start)));
  return x*x*(3-2*x);
}
function Environment({ src }: { src: string }) {
  return src === "laboratory" ? <LabBackdrop securityUnlocked={false} />
    : <div className={styles.image} style={{backgroundImage: `url("${src}")`}} />;
}

export function DoorTransition({config:c, onComplete, arriving, validation}: DoorTransitionProps) {
  const root = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const [pauseLabel,setPauseLabel] = useState(false);
  const [ready,setReady] = useState(false);
  const stored = useGameStore(s=>s.soundPreferences.reducedMotion);
  const osReduced = useReducedMotion();
  const reduced = stored || osReduced;
  const done = useRef(false);
  const skip = useRef(false);
  const attempted = useRef(false);
  const [waiting, setWaiting] = useState(false);
  const finish = useEffectEvent(onComplete);
  const approved = useEffectEvent(() => validation?.approved ?? true);
  const unlock = useEffectEvent(() => validation?.onUnlock());
  const validatedExit = Boolean(validation);
  useEffect(()=>{
    let live = true;
    void preloadPassage(c).then(()=>{if(live) setReady(true);});
    return ()=>{live=false;};
  },[c]);
  useEffect(()=>{
    const el=root.current;
    if (!el || !ready || done.current) return;
    if (validatedExit) el.focus({ preventScroll: true });
    let raf=0, elapsed=0, previous=0, nextCue=0, holding=false;
    const set = (k:string,v:number|string)=>el.style.setProperty("--"+k,String(v));
    function draw(now:number) {
      if (!paused.current && !document.hidden && previous) elapsed+=Math.min(80,now-previous)/1000;
      previous=now;
      if (c.zoomOnly) {
        const end = 2;
        const t = skip.current ? end : reduced ? elapsed*end/.45 : elapsed;
        const zoom = reduced ? 0 : progress(t,0,1.24);
        set("source-scale",reduced ? 1 : 1+zoom*1.4);
        const desiredPan = (50-c.focus[0])*zoom;
        const minPan = -1.4*(100-c.focus[0])*zoom;
        const maxPan = 1.4*c.focus[0]*zoom;
        set("zoom-x",Math.min(maxPan,Math.max(minPan,desiredPan))+"%");
        set("zoom-y",(50-c.focus[1])*zoom+"%");
        if (t>=end) {
          done.current=true;
          finish();
        } else raf=requestAnimationFrame(draw);
        return;
      }
      const approach = c.key ? 1 : .68;
      const release = c.key ? 3.15 : 1.65;
      const opened = release+1.3;
      const end = opened+1.45;
      const cues: [number,AudioCue][] = [[.22,"step"],[.65,"step"]];
      if (c.key) cues.push([1.62,"key"],[2.32,"stamp"],[2.83,"rotate"]);
      cues.push([release,c.release],[release+.32,c.movement],[opened+.1,"step"],[opened+.68,"step"]);
      if(c.name==="corridor") cues.push([end-.16,"stamp"]);
      const accepted = approved();
      const threshold = reduced ? 0 : release - .02;
      if (!accepted) elapsed = Math.min(elapsed, threshold);
      const locked = !accepted && elapsed >= threshold;
      if (locked && !attempted.current) {
        attempted.current = true;
        unlock();
      }
      if (holding !== locked) {
        holding = locked;
        setWaiting(holding);
      }
      const t=skip.current ? end : reduced ? elapsed*end/.45 : elapsed;
      const entry=progress(t,0,1.35), cut=progress(t,.73,1.58);
      const inspect=progress(t,approach,1.9)*(1-progress(t,release-.05,release+.62));
      const walk=progress(t,opened-.25,end);
      set("veil",reduced ? progress(t,0,end*.4) : progress(t,0,.36));
      set("source-scale",reduced ? 1 : 1+entry*1.4);
      if (validatedExit) set("source-pan", reduced ? 0 : entry);
      set("close",cut);
      set("camera",reduced ? 1 : .98+cut*.02+inspect*1.25+walk*3.7);
      set("look-x",50+(c.lock[0]/16-50)*inspect+"%");
      set("look-y",50+(c.lock[1]/9-50)*inspect+"%");
      set("front",1-progress(t,opened+.42,end-.06));
      set("beyond-scale",reduced ? 1 : 1.12-walk*.12);
      const keyIn=progress(t,1.48,2.32), seat=progress(t,2.32,2.62), turn=progress(t,2.65,3.12);
      const withdraw = validatedExit ? progress(t,release,release+.24) : 0;
      set("key-opacity",progress(t,1.43,1.72)*(1-(validatedExit ? progress(t,release+.15,release+.35) : progress(t,release+.45,opened))));
      set("offset-x",(-1+keyIn)*110+seat*(validatedExit ? 32 : 24)-withdraw*42+"%");
      set("offset-y",(1-keyIn)*78+"%");
      set("wrist",(1-keyIn)*-23+"deg");
      set("turn",turn*67+"deg");
      set("bolt",progress(t,release-.08,release+.24));
      const swing=progress(t,release+.12,opened+.45);
      set("swing",reduced ? 0 : swing);
      set("leak",progress(t,release-.2,release+.34)*(1-walk));
      set("mist",swing*(1-walk));
      set("threat",c.name==="corridor" ? progress(t,.55,1.4)*(1-progress(t,release,opened)) : 0);
      while(nextCue<cues.length && cues[nextCue][0]<=t) {
        const cue=cues[nextCue++][1];
        if(!reduced && !skip.current) audioService.playSfx(cue);
      }
      if(accepted && t>=end) {
        done.current=true;
        finish();
      } else raf=requestAnimationFrame(draw);
    }
    raf=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(raf);
  },[c,ready,reduced,validatedExit]);
  const css = {"--light":c.light,"--focus":c.focus.join("% ")+"%","--focus-x":c.focus[0]+"%","--focus-y":c.focus[1]+"%"} as CSSProperties;
  if (c.zoomOnly) return <div ref={root} role="dialog" aria-modal="true" aria-label={`Moving toward ${c.destinationLabel ?? "the next room"}`}
    className={`${styles.stage} ${styles.zoomPassage}`} data-passage={c.name} data-arriving={arriving} style={css}>
    <div className={styles.zoomSource}>
      <div className={styles.zoomArtwork} style={{backgroundImage:`url("${c.room}")`}} />
    </div>
    {!arriving && <div className={styles.controls}>
      <button type="button" autoFocus onClick={()=>{paused.current=!paused.current;setPauseLabel(paused.current);}}>{pauseLabel?"Resume":"Pause"}</button>
      <button type="button" onClick={()=>{skip.current=true;}}>Skip animation</button>
    </div>}
  </div>;
  return <div ref={root} tabIndex={validatedExit ? -1 : undefined} role="dialog" aria-modal="true" aria-label="Moving through the doorway"
    className={validatedExit ? `${styles.stage} ${styles.libraryDoorGeometry}` : styles.stage}
    data-passage={c.name} data-validating-exit={validatedExit} data-arriving={arriving} style={css}>
    <div className={styles.film} aria-hidden="true">
      <div className={styles.source}><Environment src={c.room}/>{validatedExit && <LibraryDoorInRoom />}<i className={styles.highlight}/></div>
      <div className={styles.shot}>
        <div className={styles.beyond}><Environment src={c.destination}/></div>
        <div className={styles.surround} style={{backgroundImage:`url("${layer(c,"frame")}")`}} />
        <div className={styles.camera}>
          <div className={styles.frame} style={{backgroundImage:`url("${layer(c,"frame")}")`}} />
          {c.leaves.map(([x,y,w,h,move],i)=><div key={i} data-move={move} className={styles.leaf}
            style={{left:x/16+"%",top:y/9+"%",width:w/16+"%",height:h/9+"%",backgroundImage:`url("${layer(c,i)}")`}}>
            {i===0 && <div className={styles.mechanism} style={{left:(c.lock[0]-x)/w*100+"%",top:(c.lock[1]-y)/h*100+"%"}}>
              <i className={styles.bolt}/>
              {c.key && <div className={styles.keyAxis} style={{width:`${c.key.width/16}cqw`,rotate:c.key.angle+"deg"}}>
                <div className={styles.occlusion}>
                  <div className={styles.key} style={{backgroundImage:`url("${layer(c,"key")}")`,
                    aspectRatio:c.name==="library"?"277/150":c.name==="corridor"?"167/98":"334/160",
                    top:"50%",translate:`0 -${c.key.shaftY}%`,transformOrigin:`right ${c.key.shaftY}%`}}/>
                </div>
              </div>}
            </div>}
          </div>)}
          <div className={styles.fog}/>
        </div>
        <div className={styles.shadow}/><div className={styles.reflection}/>
      </div>
    </div>
    {validation && waiting && <div className={styles.validation}>
      <p role="status">{validation.error ?? "Confirming your escape…"}</p>
      {validation.error && <button type="button" onClick={validation.onRetry}>Retry confirmation</button>}
    </div>}
    {!validatedExit && !arriving && <div className={styles.controls}>
      <button type="button" autoFocus onClick={()=>{paused.current=!paused.current;setPauseLabel(paused.current);}}>{pauseLabel?"Resume":"Pause"}</button>
      <button type="button" onClick={()=>{skip.current=true;}}>Skip animation</button>
    </div>}
  </div>;
}

