"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { corridorArt, corridorLayer } from "./HuntBoard";
import styles from "./HuntScene.module.css";

export function HuntExit({ reduced, status }: { reduced: boolean; status: ReactNode }) {
  return (
    <section className={styles.escape} data-testid="hunt-escape" data-reduced={reduced} aria-label="Laboratory escape">
      <div className={styles.doorPicture} aria-hidden="true">
        <Image src={`${corridorArt}/laboratory-door.png`} fill unoptimized alt="" />
        <div className={styles.passage} />
        <Image className={styles.doorLeaf} src={corridorLayer("laboratory-leaf")} width={504} height={626} unoptimized alt="" />
        <Image className={styles.escapeKey} src={corridorLayer("key")} width={180} height={110} unoptimized alt="" />
        <div className={styles.seals} />
      </div>
      <div className={styles.pursuerShadow} aria-hidden="true" />
      <div className={styles.escapeFog} aria-hidden="true" />
      <div className={styles.escapeGlow} aria-hidden="true" />
      {Array.from({ length: 19 }, (_, index) => <i key={index} className={styles.embers} aria-hidden="true"
        style={{ left: `${24 + index * 19 % 52}%`, top: `${26 + index * 13 % 53}%`, animationDelay: `${1.35 + index * .045}s` }} />)}
      <div className={styles.escapeStatus} role="status">{status}</div>
    </section>
  );
}
