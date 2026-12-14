"use client";

import {
  AnimatePresence,
  motion,
  MotionConfig,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Hold, Parent, Onboarding } from "./Family";
import { GameProvider, useGame } from "@/lib/game/store";
import type { StageNo } from "@/lib/game/save";
import { configureAudio, stopSpeech, unlockAudio } from "@/lib/audio/speech";
import { setSpeechConsent } from "@/lib/audio/listen";
import { sfx } from "@/lib/audio/sfx";
import { BigButton } from "./ui/BigButton";
import { TopBar } from "./ui/TopBar";
import styles from "./GameApp.module.css";

import { Album, RestTime } from "./Album";
import { dayStats, localDate } from "@/lib/game/daily";
import { recommendedStage } from "@/lib/game/rules";
const BattleStage = lazy(() =>
  import("./battle/Battle").then((m) => ({ default: m.BattleStage })),
);

import { Adventure } from "./Adventure";
export type Screen =
  | { name: "onboarding" }
  | { name: "home" }
  | { name: "map" }
  | { name: "island"; islandId: string }
  | { name: "battle"; unitId: string; stage: StageNo }
  | { name: "album" }
  | { name: "parent" }
  | { name: "rest"; unitId: string; stage: StageNo };

export type Navigate = (next: Screen) => void;

export function GameApp() {
  return (
    <GameProvider>
      <MotionConfig reducedMotion="user">
        <Screens />
      </MotionConfig>
    </GameProvider>
  );
}

function ScreenTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const hidden = { opacity: 0, scale: reduced ? 1 : 0.96 };
  return (
    <motion.div
      className={styles.screen}
      inert={!present}
      initial={hidden}
      animate={{ opacity: 1, scale: 1 }}
      exit={hidden}
      transition={{ duration: 0.25 }}
    >
      {children}
    </motion.div>
  );
}

function Screens() {
  const {
    save,
    save: { profile },
    storageError,
  } = useGame();
  const [stack, setStack] = useState<Screen[]>(() => [
    { name: profile.onboarded ? "home" : "onboarding" },
  ]);
  const screen = stack[stack.length - 1];
  const [caption, setCaption] = useState("");
  const exit = useRef<HTMLDialogElement>(null);
  const sound = profile.sound;

  useEffect(() => {
    configureAudio(sound, profile.speechRate, setCaption);
    window.addEventListener("click", unlockAudio, true);
    return () => {
      window.removeEventListener("click", unlockAudio, true);
      stopSpeech();
    };
  }, [sound, profile.speechRate]);

  useEffect(() => {
    setSpeechConsent(profile.speechConsent);
    return () => setSpeechConsent(false);
  }, [profile.speechConsent]);

  useEffect(() => {
    if (!caption) return;
    const timer = setTimeout(() => setCaption(""), 3600);
    return () => clearTimeout(timer);
  }, [caption]);

  function go(next: Screen) {
    stopSpeech();
    setCaption("");
    if (
      next.name === "battle" &&
      screen.name !== "rest" &&
      dayStats(save, localDate()).activeSec >= profile.dailyMinutes * 60
    )
      next = { ...next, name: "rest" };
    if (screen.name === "rest" && next.name === "battle")
      return setStack([{ name: "home" }, next]);
    // Returning to a path or home must not reopen a finished battle on Back.
    if (next.name === "onboarding") return setStack([next]);
    if (screen.name === "onboarding" && next.name === "battle")
      return setStack([{ name: "home" }, next]);
    window.scrollTo(0, 0);
    const index = stack.findIndex((item) => item.name === next.name);
    const parents =
      index >= 0
        ? stack.slice(0, index)
        : screen.name === "battle"
          ? stack.slice(0, -1)
          : stack;
    setStack(next.name === "home" ? [next] : [...parents, next]);
  }

  function back() {
    stopSpeech();
    setCaption("");

    if (stack.length > 1) setStack(stack.slice(0, -1));
  }

  return (
    <main
      className={styles.app}
      onClickCapture={(e) => {
        if (e.target instanceof Element && e.target.closest("button:enabled"))
          sfx.tap();
      }}
    >
      <AnimatePresence initial={false}>
        <ScreenTransition key={screen.name}>
          <TopBar
            onBack={
              screen.name === "battle"
                ? () => exit.current?.showModal()
                : stack.length > 1
                  ? back
                  : undefined
            }
          >
            {screen.name === "home" && (
              <Hold open={() => go({ name: "parent" })} />
            )}
          </TopBar>
          <Suspense fallback={<p role="status">正在准备冒险…</p>}>
            <ScreenShell screen={screen} go={go} />
          </Suspense>
        </ScreenTransition>
      </AnimatePresence>
      <dialog ref={exit} aria-labelledby="exit-title" className={styles.dialog}>
        <h2 id="exit-title">要离开吗？进度不保存</h2>
        <div className={styles.actions}>
          <BigButton aria-label="继续玩" onClick={() => exit.current?.close()}>
            继续玩
          </BigButton>
          <BigButton
            tone="light"
            aria-label="离开"
            onClick={() => {
              exit.current?.close();
              back();
            }}
          >
            离开
          </BigButton>
        </div>
      </dialog>
      {(caption || storageError) && (
        <div role="status" className={styles.toast}>
          {caption || "这台设备暂时无法保存进度"}
        </div>
      )}
    </main>
  );
}

function ScreenShell({ screen, go }: { screen: Screen; go: Navigate }) {
  const { save } = useGame();
  const limit =
    dayStats(save, localDate()).activeSec >= save.profile.dailyMinutes * 60;
  switch (screen.name) {
    case "onboarding":
      return <Onboarding go={go} />;
    case "parent":
      return <Parent go={go} />;
    case "battle":
      return (
        <BattleStage
          key={screen.unitId + screen.stage}
          {...screen}
          rest={
            limit
              ? () => go({ name: "rest", ...recommendedStage(save) })
              : undefined
          }
          start={(unitId, stage) => go({ name: "battle", unitId, stage })}
          home={() => go({ name: "home" })}
        />
      );
    case "album":
      return <Album />;
    case "rest":
      return (
        <RestTime
          home={() => go({ name: "home" })}
          again={() => go({ ...screen, name: "battle" })}
        />
      );
    default:
      return <Adventure screen={screen} go={go} />;
  }
}
