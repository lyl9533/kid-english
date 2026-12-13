"use client";

import { Star } from "lucide-react";
import styles from "./ui.module.css";

export function StarRow({ stars }: { stars: number }) {
  return <span className={styles.stars} role="img" aria-label={`获得 ${stars} 颗星，共 3 颗`}>
    {[1, 2, 3].map(n => <Star key={n} size={36} fill={n <= stars ? "var(--sun)" : "#e3def5"} />)}
  </span>;
}
