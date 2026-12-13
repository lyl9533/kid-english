"use client";

import type { ComponentProps } from "react";
import { sfx } from "@/lib/audio/sfx";
import styles from "./ui.module.css";

type Props = ComponentProps<"button"> & {
  "aria-label": string;
  tone?: "primary" | "sun" | "light";
  round?: boolean;
};

export function BigButton({ tone = "primary", round, className = "", onClick, ...props }: Props) {
  return (
    <button type="button" {...props}
      className={`${styles.button} ${styles[tone]} ${round ? styles.round : ""} ${className}`}
      onClick={event => {
        sfx.tap();
        onClick?.(event);
      }}
    />
  );
}
