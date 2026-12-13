"use client";

import { Star } from "lucide-react";
import styles from "./ui.module.css";

export function CoinCounter({ coins }: { coins: number }) {
  return <span className={styles.coins} role="img" aria-label={`金币 ${coins} 枚`}>
    <Star size={36} fill="#fff5b2" />{coins}
  </span>;
}
