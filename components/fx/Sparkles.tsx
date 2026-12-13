"use client";

import { useState, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import styles from "./fx.module.css";

export function Sparkles({ count = 18 }: { count?: number }) {
  const reduced = useReducedMotion();
  const [stars] = useState(() => Array.from({ length: Math.min(30, count) }, () => {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 48 + Math.random() * 52;
    return {
      "--dx": `${Math.cos(angle) * distance}%`,
      "--dy": `${Math.sin(angle) * distance}%`,
      fontSize: 16 + Math.random() * 22,
      animationDelay: `${Math.random() * 120}ms`,
    } as CSSProperties;
  }));
  return <span className={styles.layer} aria-hidden="true">
    {stars.slice(0, reduced ? Math.ceil(stars.length / 2) : stars.length).map((style, i) =>
      <span key={i} className={styles.spark} style={style}>★</span>)}
  </span>;
}
