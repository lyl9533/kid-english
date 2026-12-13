"use client";

import type { Word } from "@/lib/curriculum";
import styles from "./ui.module.css";

export function WordCard({ word, pictureOnly = false }: { word: Word; pictureOnly?: boolean }) {
  return <span className={styles.card}>
    <span className={styles.picture}>
      {word.big ?? word.emoji}{word.big && <small>{word.emoji}</small>}
    </span>
    {!pictureOnly && <span>
      {word.big !== word.en && <strong lang="en">{word.en}</strong>}
      {word.zh}
    </span>}
  </span>;
}
