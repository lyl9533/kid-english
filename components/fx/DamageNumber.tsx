"use client";

import styles from "./fx.module.css";

export function DamageNumber({ damage, combo = 1 }: { damage: number; combo?: number }) {
  return <span className={`${styles.damage} ${combo >= 2 ? styles.gold : ""}`}>−{damage}</span>;
}
