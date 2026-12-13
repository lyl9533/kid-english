"use client";

import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { BigButton } from "./BigButton";
import styles from "./ui.module.css";

export function TopBar({ onBack, children }: { onBack?: () => void; children?: ReactNode }) {
  return (
    <header className={styles.top}>
      {onBack && <BigButton round tone="light" title="返回" aria-label="返回" onClick={onBack}>
        <ArrowLeft size={34} strokeWidth={3} />
      </BigButton>}
      <div className={styles.tools}>{children}</div>
    </header>
  );
}
