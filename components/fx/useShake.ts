"use client";

import { useRef } from "react";
import { useReducedMotion } from "motion/react";

export function useShake() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  function shake() {
    if (reduced) return;
    ref.current?.animate?.(
      [0, -5, 5, -4, 3, -2, 0].map(x => ({ transform: `translateX(${x}px)` })),
      { duration: 200 },
    );
  }
  return { ref, shake };
}
