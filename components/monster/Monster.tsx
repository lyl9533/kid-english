"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { ART } from "@/lib/assets";
import type { MonsterId } from "@/lib/curriculum";
import { HpBar } from "../battle/HpBar";
import { Sparkles } from "../fx/Sparkles";
import styles from "../actors.module.css";

const poses = {
  enter: { x: ["130%", "55%", "-4%", "0%"], y: [0, -50, 0, 0], opacity: [0, 1, 1, 1], transition: { duration: .68 } },
  idle: { scaleX: [1, 1.055, 1], scaleY: [1, .93, 1], transition: { duration: 1.9, repeat: Infinity } },
  hurt: { filter: ["brightness(1)", "brightness(2)", "brightness(1)"], x: [0, 22, 5, 13, 0], rotate: [0, 8, -4, 0], transition: { duration: .44 } },
  taunt: { rotate: [0, -11, 11, -11, 11, 0], transition: { duration: .95 } },
  counter: { x: [0, -32, 0], transition: { duration: .45 } },
  defeat: { rotate: [0, 540], scale: [1, 0], transition: { duration: .58 } },
} satisfies Variants;

export type MonsterState = keyof typeof poses;

export function Monster({ id, state = "idle", hp = 100, replay = 0 }: {
  id: MonsterId;
  state?: MonsterState;
  hp?: number;
  replay?: number;
}) {
  const reduced = useReducedMotion();
  return <div className={styles.actor} data-state={state}>
    <HpBar hp={hp} />
    <motion.div key={state + replay} className={styles.sprite} variants={poses}
      animate={reduced ? { opacity: state === "defeat" ? [1, 0] : [.65, 1] } : state}>
      <img src={ART.monsters[id]} alt={id === "king" ? "糊涂怪大王" : "糊涂怪"} />
      {state === "taunt" && <span className={styles.tongue} aria-hidden="true">👅</span>}
    </motion.div>
    {state === "defeat" && <div key={replay} className={styles.poof}><Sparkles count={30} /></div>}
  </div>;
}
