"use client";

import { Volume2, VolumeX } from "lucide-react";
import { BigButton } from "./BigButton";

export function SpeakerButton({ label = "再听一遍", muted, onClick }: {
  label?: string;
  muted?: boolean;
  onClick: () => void;
}) {
  const Icon = muted ? VolumeX : Volume2;
  return <BigButton round tone="light" aria-label={label} title={label} onClick={onClick}>
    <Icon size={32} strokeWidth={2.6} />
  </BigButton>;
}
