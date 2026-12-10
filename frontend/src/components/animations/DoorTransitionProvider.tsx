"use client";

import { Suspense, createContext, useContext, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DoorTransition, preloadPassage } from "./DoorTransition";
import { getDoorTransitionConfig, type DoorTransitionConfig } from "@/data/doorTransitions";
import { useGameStore } from "@/stores";
import type { LevelId } from "@/types";

export interface DoorTransitionContextValue {
  isTransitioning: boolean;
  playDoorTransition: (from: number, to: number, navigate: () => void) => boolean;
}
const Context = createContext<DoorTransitionContextValue | null>(null);
export function useDoorTransition() {
  const value=useContext(Context);
  if (!value) throw new Error("Missing DoorTransitionProvider");
  return value;
}
function authorized(from:number) {
  const s=useGameStore.getState();
  if(from===5) return s.gameStatus==="completed" && Boolean(s.finalResult);
  if(!s.completedLevels.includes(from as LevelId)) return false;
  return from===4 ? s.mainGateUnlocked : s.unlockedLevels.includes((from+1) as LevelId);
}
interface Passage { config:DoorTransitionConfig; origin:string; from:number; session:string|null; navigate:()=>void; crossed:boolean }
function DoorPathObserver({ onPath }: { onPath: (path: string) => void }) {
  const path = usePathname();
  useEffect(() => { onPath(path); }, [path, onPath]);
  return null;
}

export interface DoorTransitionProviderProps {children:ReactNode}
export function DoorTransitionProvider({children}:DoorTransitionProviderProps) {
  const [path, setPath] = useState<string | null>(null);
  const router=useRouter();
  const current=useRef<Passage|null>(null);
  const [passage,setPassage]=useState<Passage|null>(null);
  const clear=useCallback(()=>{current.current=null;setPassage(null);},[]);
  const playDoorTransition=useCallback((from:number,to:number,navigate:()=>void)=>{
    const config=getDoorTransitionConfig(from,to);
    if(!path || current.current || !config || !authorized(from)) return false;
    const s=useGameStore.getState();
    // The original Library memory challenge awards a pass. Only the trials award a key.
    const usePass=from===2 && s.libraryTrials.escapedAt===null;
    const next={config:usePass?{...config,key:undefined}:config,from,session:s.sessionId,origin:path,navigate,crossed:false};
    current.current=next; setPassage(next);
    router.prefetch(config.route);
    return true;
  },[path,router]);
  const cross=useCallback(()=>{
    const p=current.current;
    if(!p || p.crossed) return;
    if(!authorized(p.from) || p.session!==useGameStore.getState().sessionId){clear();return;}
    p.crossed=true;
    p.navigate();
  },[clear]);
  useEffect(()=>{
    if(!path || !passage || path===passage.origin) return;
    const timer=setTimeout(clear,path===passage.config.route?460:0);
    return ()=>clearTimeout(timer);
  },[path,passage,clear]);
  useEffect(()=>{
    if (!path) return;
    const from=["","/game/classroom","/game/library","/game/corridor","/game/laboratory","/escape"].indexOf(path);
    const c=getDoorTransitionConfig(from,from+1);
    if(!c)return;
    const timer=setTimeout(()=>void preloadPassage(c),650);
    return ()=>clearTimeout(timer);
  },[path]);
  return <Context.Provider value={{isTransitioning:!!passage,playDoorTransition}}>
    <Suspense fallback={null}><DoorPathObserver onPath={setPath} /></Suspense>
    <div style={{display:"contents"}} inert={!!passage}>{children}</div>
    {passage && <DoorTransition config={passage.config} onComplete={cross} arriving={path!==passage.origin}/>}
  </Context.Provider>;
}
