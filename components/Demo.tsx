"use client";

import { useState, type ReactNode } from "react";
import {
  AudioLines, BookOpen, Cat, Ghost, RefreshCw, Sparkles as Magic, Star,
  type LucideIcon,
} from "lucide-react";
import { ART } from "@/lib/assets";
import { WORD_INDEX, type MonsterId } from "@/lib/curriculum";
import { useGame } from "@/lib/game/store";
import { playWord, speak, stopSpeech } from "@/lib/audio/speech";
import { sfx } from "@/lib/audio/sfx";
import { Buddy, type BuddyState } from "./buddy/Buddy";
import { Monster, type MonsterState } from "./monster/Monster";
import { Projectile } from "./fx/Projectile";
import { ComboBadge } from "./fx/ComboBadge";
import { DamageNumber } from "./fx/DamageNumber";
import { Sparkles } from "./fx/Sparkles";
import { celebrate } from "./fx/confetti";
import { useShake } from "./fx/useShake";
import { BigButton } from "./ui/BigButton";
import { TopBar } from "./ui/TopBar";
import { SpeakerButton } from "./ui/SpeakerButton";
import { CoinCounter } from "./ui/CoinCounter";
import { StarRow } from "./ui/StarRow";
import { WordCard } from "./ui/WordCard";
import { HandHint } from "./ui/HandHint";
import styles from "./Demo.module.css";

const tabs = [
  ["伙伴", Cat], ["怪兽", Ghost], ["特效", Magic], ["音效", AudioLines], ["朗读", BookOpen],
] as const satisfies ReadonlyArray<readonly [string, LucideIcon]>;

const buddies: [BuddyState, string, string][] = [
  ["idle", "呼吸", "🍃"], ["happy", "开心", "🌟"], ["attack", "攻击", "💫"], ["hit", "护盾", "🛡️"],
  ["cheer", "欢呼", "🎉"], ["sleepy", "瞌睡", "💤"], ["charged", "蓄力", "☀️"],
];
const monsters: [MonsterState, string, string][] = [
  ["enter", "登场", "🐾"], ["idle", "呼吸", "🍃"], ["hurt", "受击", "💥"],
  ["taunt", "鬼脸", "😜"], ["counter", "反击", "❔"], ["defeat", "变星星", "🌟"],
];
const sounds: [keyof typeof sfx, string][] = [
  ["tap", "轻点"], ["correct", "答对"], ["wrong", "再试试"], ["hit", "命中"],
  ["combo", "连击"], ["coin", "金币"], ["chest", "宝箱"], ["pop", "泡泡"],
  ["levelUp", "升级"], ["win", "胜利"], ["whoosh", "飞过"],
];
const ids = Object.keys(ART.monsters) as MonsterId[];
const apple = WORD_INDEX.get("fruit.apple")!;
const buddyPos = { x: 24, y: 61 };
const monsterPos = { x: 76, y: 61 };
const initial = { buddy: "idle" as BuddyState, monster: "idle" as MonsterState, effect: "", shot: false, key: 0 };

export default function Demo({ onBack, sound, toggleSound }: {
  onBack: () => void;
  sound: boolean;
  toggleSound: () => void;
}) {
  const { save } = useGame();
  const [tab, setTab] = useState<string>("伙伴");
  const [actor, setActor] = useState(0);
  const [outfit, setOutfit] = useState(save.buddy.equipped);
  const [scene, setScene] = useState(initial);
  const [hp, setHp] = useState(100);
  const [combo, setCombo] = useState(1);
  const { ref, shake } = useShake();
  const id = ids[actor];
  const { buddy, monster, effect, shot, key } = scene;

  function play(change: Partial<typeof initial> = {}) {
    setScene({ ...initial, ...change, key: key + 1 });
    if (change.monster !== "hurt" && change.buddy !== "attack") setHp(100);
  }

  function hurt() {
    sfx.hit();
    setHp(value => value <= 20 ? 80 : value - 20);
    if (id === "king") shake();
  }

  function impact() {
    if (monster === "counter") {
      setScene({ ...scene, buddy: "hit" });
      sfx.pop();
    } else {
      setScene({ ...scene, monster: "hurt", effect: "damage" });
      hurt();
    }
  }

  function cast() {
    play({ buddy: "attack", shot: true });
    sfx.whoosh();
  }

  function control(label: string, action: () => void, icon?: ReactNode, active = false) {
    return <BigButton key={label} tone={active ? "sun" : "light"} aria-label={label} onClick={action}>
      {icon && <span aria-hidden="true">{icon}</span>}{label}
    </BigButton>;
  }

  function controls() {
    switch (tab) {
      case "伙伴":
        return <>
          {buddies.map(([state, label, icon]) => control(label, () => {
            if (state === "attack") cast();
            else play({ buddy: state });
          }, icon, buddy === state))}
          {control("换装", () => setOutfit(outfit ? null : "🎀"), "🎀", !!outfit)}
        </>;
      case "怪兽":
        return <>
          {monsters.map(([state, label, icon]) => control(label, () => {
            play({ monster: state, shot: state === "counter" });
            if (state === "hurt") hurt();
            if (state === "defeat") setHp(0);
            if (state === "counter") sfx.whoosh();
          }, icon, monster === state))}
          {control("换怪兽", () => { setActor((actor + 1) % ids.length); play({ monster: "enter" }); }, <RefreshCw />)}
          {control("大王", () => { setActor(ids.indexOf("king")); play({ monster: "enter" }); }, "👑", id === "king")}
        </>;
      case "特效":
        return <>
          {control("魔法弹", cast, "💫")}
          {control("飘字", () => play({ effect: "damage" }), "💥")}
          {control("连击", () => play({ effect: "combo" }), "🔥")}
          {control("星星", () => play({ effect: "stars" }), "✨")}
          {control("胜利", () => celebrate("win"), "🎊")}
          {control("升级", () => celebrate("levelUp"), "🏆")}
          {control("宝箱", () => celebrate("chest"), "🎁")}
          {control("震屏", shake, "〰️")}
        </>;
      case "音效":
        return sounds.map(([name, label]) => control(label, () => {
          if (name === "combo") {
            const next = combo >= 8 ? 2 : combo + 1;
            sfx.combo(next);
            setCombo(next);
            play({ effect: "soundCombo" });
          } else if (name !== "tap") sfx[name]();
        }, <AudioLines />));
      case "朗读":
        return <>
          <div className={styles.sample}>
            <WordCard word={apple} />
            <div className={styles.repeat}>
              <SpeakerButton onClick={() => playWord(apple)} />
              <HandHint />
            </div>
          </div>
          <div className={styles.reading}>
            {control("教学示范", () => playWord(apple, "teach"))}
            {control("测验读词", () => playWord(apple, "quiz"))}
            {control("英文", () => speak([{ text: "Great job!", lang: "en" }]))}
            {control("中文", () => speak([{ text: "一起守护家园吧！", lang: "zh" }]))}
            {control("中英连读", () => speak([{ text: "你好！", lang: "zh" }, { text: "Hello!", lang: "en" }]))}
            {control("停止", stopSpeech)}
          </div>
        </>;
    }
  }

  return <div className={styles.demo}>
    <TopBar onBack={onBack}>
      <CoinCounter coins={save.coins} />
      <SpeakerButton label={sound ? "静音" : "开启声音"} muted={!sound} onClick={toggleSound} />
    </TopBar>
    <div className={styles.stage} ref={ref} style={{ backgroundImage: `url("${ART.bg.sprout}")` }}>
      <h1><Star />魔法练习场<Star /></h1>
      <div className={styles.field}>
        <div className={styles.buddy}>
          <Buddy key={key} state={buddy} name={save.profile.buddyName} equipped={outfit} />
        </div>
        <div className={styles.monster}>
          <Monster id={id} state={monster} hp={hp} replay={key} />
        </div>
        {shot && <Projectile key={key} question={monster === "counter"}
          from={monster === "counter" ? monsterPos : buddyPos}
          to={monster === "counter" ? buddyPos : monsterPos} onHit={impact} />}
        <div className={styles.effects} key={`${key}-${effect}`}>
          {effect === "stars" && <div className={styles.stars}><StarRow stars={3} /><Sparkles count={30} /></div>}
          {effect === "damage" && <div className={styles.damage}><DamageNumber damage={20} /></div>}
          {effect === "combo" && <><ComboBadge combo={3} /><div className={styles.damage}><DamageNumber damage={30} combo={3} /></div></>}
          {effect === "soundCombo" && <ComboBadge combo={combo} />}
        </div>
      </div>
    </div>
    <section className={styles.deck} aria-label="演示控制台">
      <nav aria-label="演示类别">
        {tabs.map(([label, Icon]) =>
          <BigButton key={label} tone={tab === label ? "primary" : "light"} aria-label={label} aria-pressed={tab === label}
            onClick={() => { stopSpeech(); setTab(label); play(); }}><Icon />{label}</BigButton>)}
      </nav>
      <div className={tab === "朗读" ? styles.voice : styles.controls}>{controls()}</div>
    </section>
  </div>;
}
