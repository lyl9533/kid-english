"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { useEffect } from "react";
import { useGame } from "@/lib/game/store";
import { ART } from "@/lib/assets";
import { Sparkles } from "../fx/Sparkles";
import { celebrate } from "../fx/confetti";
import styles from "../actors.module.css";

const poses = {
  idle: {
    scale: [1, 1.03, 1],
    y: [0, -5, 0],
    transition: { duration: 3, repeat: Infinity },
  },
  happy: { y: [0, -36, 0, -26, 0], transition: { duration: 0.85 } },
  attack: { x: [0, 20, -3, 0], transition: { duration: 0.45 } },
  hit: { x: [0, -9, 7, -5, 3, 0], transition: { duration: 0.44 } },
  cheer: { rotate: [0, 360], transition: { duration: 0.8 } },
  sleepy: {
    rotate: 10,
    filter: "saturate(0.7)",
    transition: { duration: 0.6 },
  },
  charged: {
    scale: [1, 1.05, 1],
    transition: { duration: 1.25, repeat: Infinity },
  },
} satisfies Variants;

export type BuddyState = keyof typeof poses;

export function Buddy({
  state = "idle",
  photoUrl,
  equipped,
  name = "Mimi",
}: {
  state?: BuddyState;
  photoUrl?: string;
  equipped?: string | null;
  name?: string;
}) {
  const game = useGame();
  photoUrl ??= game.photoUrl;
  const reduced = useReducedMotion();
  const picture =
    state === "happy" || state === "cheer" ? ART.mimi.cheer : ART.mimi.idle;
  useEffect(() => {
    if (state !== "cheer") return;
    const id = requestAnimationFrame(() => celebrate("win"));
    return () => cancelAnimationFrame(id);
  }, [state]);

  return (
    <div className={styles.actor} data-state={state}>
      {state === "charged" && <span className={styles.halo} />}
      <motion.div
        key={state}
        className={styles.sprite}
        variants={poses}
        animate={reduced && state !== "sleepy" ? { opacity: [0.8, 1] } : state}
      >
        <img
          fetchPriority={photoUrl === "" ? "high" : "auto"}
          className={photoUrl ? styles.sticker : undefined}
          src={photoUrl || picture}
          alt={name}
        />
        {equipped && <span className={styles.outfit}>{equipped}</span>}
      </motion.div>
      {state === "happy" && photoUrl !== "" && <Sparkles />}
      {state === "hit" && <span className={styles.shield} />}
      {state === "sleepy" && <span className={styles.sleep}>Zzz</span>}
      <span className={styles.name}>{name}</span>
    </div>
  );
}
