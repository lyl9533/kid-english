"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import styles from "./fx.module.css";

// Coordinates are percentages of the containing stage.
type Point = { x: number; y: number };
type Path = { from: Point; to: Point };

function Flight({ from, to, progress, index, question, reduced }: Path & {
  progress: MotionValue<number>;
  index: number;
  question: boolean;
  reduced: boolean;
}) {
  const t = useTransform(progress, p => reduced ? 1 : Math.max(0, p - index * 0.045));
  const left = useTransform(t, p => `${from.x + (to.x - from.x) * p}%`);
  // Quadratic Bézier with the control point 36% above the midpoint.
  const top = useTransform(t, p => `${from.y + (to.y - from.y) * p - 72 * (1 - p) * p}%`);
  return <motion.span className={`${styles.orb} ${question ? styles.question : ""}`}
    style={{ left, top, scale: index ? 0.54 - index * 0.06 : 1, opacity: 1 - index * 0.1 }}>
    {question && !index ? "?" : "★"}
  </motion.span>;
}

export function Projectile({ from, to, question = false, onHit }: Path & {
  question?: boolean;
  onHit: () => void;
}) {
  const progress = useMotionValue(0);
  const [hit, setHit] = useState(false);
  const reduced = useReducedMotion();
  const callback = useRef(onHit);
  useEffect(() => { callback.current = onHit; }, [onHit]);
  useEffect(() => {
    const flight = animate(progress, 1, {
      duration: 0.45, ease: "linear",
      onComplete: () => {
        setHit(true);
        callback.current();
      },
    });
    return () => flight.stop();
  }, [progress]);
  return <div className={styles.layer} aria-hidden="true">
    {hit
      ? <span className={styles.ring} style={{ left: `${to.x}%`, top: `${to.y}%` }} />
      : Array.from({ length: reduced ? 1 : 7 }, (_, i) =>
        <Flight key={i} from={from} to={to} question={question} progress={progress} index={i} reduced={!!reduced} />)}
  </div>;
}
