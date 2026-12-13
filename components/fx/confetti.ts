import confetti from "canvas-confetti";

const presets = {
  win: { particleCount: 120, spread: 100, startVelocity: 48 },
  levelUp: { particleCount: 80, spread: 360, startVelocity: 34 },
  chest: { particleCount: 48, spread: 55, startVelocity: 30 },
};

export function celebrate(preset: keyof typeof presets) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { particleCount, spread, startVelocity } = presets[preset];
  void confetti({
    particleCount: reduced ? particleCount / 2 : particleCount,
    startVelocity: reduced ? 6 : startVelocity,
    ticks: reduced ? 24 : 140,
    spread,
    origin: { y: 0.48 },
    colors: ["#ffc93c", "#7041d8", "#4cd6a1", "#62c6ff", "#ff7a7a"],
  });
}
