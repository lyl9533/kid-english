"use client";

import styles from "./fx.module.css";

export function ComboBadge({ combo }: { combo: number }) {
  return <span className={styles.combo}>COMBO ×{combo}</span>;
}
