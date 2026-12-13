"use client";

import styles from "./ui.module.css";

export function HandHint() {
  return <span className={styles.hint} aria-hidden="true">👆</span>;
}
