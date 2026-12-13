"use client";

import { AnimatePresence, motion, MotionConfig, useIsPresent, useReducedMotion } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { LockKeyhole, Map, Sparkles } from "lucide-react";
import { ART } from "@/lib/assets";
import { findUnit, ISLANDS } from "@/lib/curriculum";
import { GameProvider, useGame } from "@/lib/game/store";
import { isUnlocked, recommendedStage } from "@/lib/game/rules";
import type { StageNo } from "@/lib/game/save";
import { configureAudio, stopSpeech, unlockAudio } from "@/lib/audio/speech";
import { setSpeechConsent } from "@/lib/audio/listen";
import { Buddy } from "./buddy/Buddy";
import { BigButton } from "./ui/BigButton";
import { TopBar } from "./ui/TopBar";
import styles from "./GameApp.module.css";

const Demo = lazy(() => import("./Demo"));

type Screen =
  | { name: "onboarding" }
  | { name: "home" }
  | { name: "map" }
  | { name: "island"; islandId: string }
  | { name: "battle"; unitId: string; stage: StageNo }
  | { name: "album" }
  | { name: "parent" }
  | { name: "rest" };

type Navigate = (next: Screen) => void;

export function GameApp() {
  return <GameProvider>
    <MotionConfig reducedMotion="user"><Screens /></MotionConfig>
  </GameProvider>;
}

function ScreenTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const hidden = { opacity: 0, scale: reduced ? 1 : .96 };
  return <motion.div className={styles.screen} inert={!present}
    initial={hidden} animate={{ opacity: 1, scale: 1 }} exit={hidden}
    transition={{ duration: .25 }}>
    {children}
  </motion.div>;
}

function Screens() {
  const { save: { profile }, storageError } = useGame();
  const [stack, setStack] = useState<Screen[]>(() => [{ name: profile.onboarded ? "home" : "onboarding" }]);
  const screen = stack[stack.length - 1];
  // GameProvider mounts its children only after the local save has loaded.
  const [demo, setDemo] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("dev") === "1");
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState("");
  const exit = useRef<HTMLDialogElement>(null);
  const sound = profile.sound && !muted;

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
    // Returning to a path or home must not reopen a finished battle on Back.
    const index = stack.findIndex(item => item.name === next.name);
    const parents = index >= 0 ? stack.slice(0, index)
      : screen.name === "battle" ? stack.slice(0, -1) : stack;
    setStack(next.name === "home" ? [next] : [...parents, next]);
  }

  function back() {
    stopSpeech();
    setCaption("");
    if (demo) {
      const url = new URL(location.href);
      url.searchParams.delete("dev");
      history.replaceState(history.state, "", url);
      setMuted(false);
      setDemo(false);
    } else {
      if (stack.length > 1) setStack(stack.slice(0, -1));
    }
  }

  return <main className={styles.app}>
    <AnimatePresence initial={false}>
      <ScreenTransition key={demo ? "demo" : screen.name}>
        {demo
          ? <Suspense fallback={<p>魔法练习场</p>}>
            <Demo onBack={back} sound={sound} toggleSound={() => {
              if (profile.sound) setMuted(!muted);
              else setCaption("声音已关闭");
            }} />
          </Suspense>
          : <>
            <TopBar onBack={screen.name === "battle" ? () => exit.current?.showModal()
              : stack.length > 1 ? back : undefined} />
            <ScreenShell screen={screen} go={go} />
          </>}
      </ScreenTransition>
    </AnimatePresence>
    <dialog ref={exit} aria-labelledby="exit-title" className={styles.dialog}>
      <h2 id="exit-title">要离开吗？进度不保存</h2>
      <div className={styles.actions}>
        <BigButton aria-label="继续玩" onClick={() => exit.current?.close()}>继续玩</BigButton>
        <BigButton tone="light" aria-label="离开" onClick={() => { exit.current?.close(); back(); }}>离开</BigButton>
      </div>
    </dialog>
    {(caption || storageError) && <div role="status" className={styles.toast}>
      {caption || "这台设备暂时无法保存进度"}
    </div>}
  </main>;
}

// Navigation placeholders only. These screens never complete a lesson or change a save.
function ScreenShell({ screen, go }: { screen: Screen; go: Navigate }) {
  const { save } = useGame();
  const { buddyName } = save.profile;
  const home = () => go({ name: "home" });
  const start = (unitId: string, stage: StageNo) => go({ name: "battle", unitId, stage });
  const button = (text: string, onClick: () => void) =>
    <BigButton key={text} tone="light" aria-label={text} onClick={onClick}>{text}</BigButton>;

  function content() {
    switch (screen.name) {
      case "onboarding":
      case "home": {
        const firstVisit = screen.name === "onboarding";
        const next = firstVisit ? { unitId: "hello", stage: 1 as const } : recommendedStage(save);
        return <>
          <h1>七七趣味英语</h1>
          <p className={styles.subtitle}>守护家园大冒险</p>
          <div className={styles.mascot}>
            <Buddy name={buddyName} equipped={save.buddy.equipped} />
          </div>
          <div className={styles.actions}>
            <BigButton tone="sun" aria-label="出发冒险" onClick={() => start(next.unitId, next.stage)}>
              <Sparkles />出发冒险
            </BigButton>
            {!firstVisit && <>
              <BigButton tone="light" aria-label="看地图" onClick={() => go({ name: "map" })}><Map />看地图</BigButton>
              {button("单词图鉴", () => go({ name: "album" }))}
              {/* ParentSpace remains inaccessible until ParentGate is available. */}
              <BigButton tone="light" aria-label="家长空间暂未开放" disabled><LockKeyhole />家长空间</BigButton>
            </>}
          </div>
        </>;
      }
      case "map":
        return <><h1>世界地图</h1><div className={styles.actions}>
          {ISLANDS.map(i => <BigButton key={i.id} aria-label={i.zh} disabled={!isUnlocked(save, i.units[0].id, 1)}
            onClick={() => go({ name: "island", islandId: i.id })}>{i.zh}</BigButton>)}
        </div></>;
      case "island": {
        const island = ISLANDS.find(i => i.id === screen.islandId)!;
        return <><h1>{island.zh}</h1><div className={styles.actions}>
          {island.units.flatMap(unit => ([1, 2, 3] as const).map(stage =>
            isUnlocked(save, unit.id, stage) && button(`${unit.zh} · ${stage}`, () => start(unit.id, stage))))}
        </div></>;
      }
      case "battle": {
        const { unit, island } = findUnit(screen.unitId)!;
        return <>
          <h1>{unit.title} · {screen.stage}</h1>
          <p className={styles.subtitle}>关卡准备中</p>
          <div className={styles.actions}>
            {button("回家园", home)}
            {button("看关卡", () => go({ name: "island", islandId: island.id }))}
            {button("休息一下", () => go({ name: "rest" }))}
          </div>
        </>;
      }
      case "album":
      case "parent":
      case "rest":
        return <><h1>{{ album: "单词图鉴", parent: "家长空间", rest: "休息时间" }[screen.name]}</h1>
          {button("回家园", home)}</>;
    }
  }

  return <section className={styles.shell} style={{ backgroundImage: `url("${ART.home}")` }}>
    {content()}
  </section>;
}
