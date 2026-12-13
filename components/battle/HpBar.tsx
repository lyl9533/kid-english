"use client";

import { Heart } from "lucide-react";
import styles from "./HpBar.module.css";

export function HpBar({ hp }: { hp: number }) {
  const value = Math.max(0, Math.min(100, hp));
  const width = `${value}%`;
  return <div className={styles.bar} role="meter" aria-label="糊涂怪能量"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
    <Heart fill="var(--coral)" size={24} />
    <span className={styles.track}>
      <span className={styles.ghost} style={{ width }} />
      <span className={styles.fill} style={{ width, backgroundSize: `${10000 / (value || 1)}% 100%` }} />
    </span>
  </div>;
}
