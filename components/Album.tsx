import { useState } from "react";
import { ISLANDS, WORD_INDEX } from "@/lib/curriculum";
import { ART } from "@/lib/assets";
import { playWord } from "@/lib/audio/speech";
import { isMastered } from "@/lib/game/srs";
import { useGame } from "@/lib/game/store";
import { Hold, ParentGate } from "./Family";
import { Buddy } from "./buddy/Buddy";
import s from "./Album.module.css";

export function Album() {
  const { save } = useGame();
  const [island, choose] = useState(
    () => ISLANDS.find((i) => i.id === save.profile.startIsland) ?? ISLANDS[0],
  );
  const [shown, flip] = useState("");
  return (
    <section className={"world " + s.book}>
      <h1>单词图鉴</h1>
      <p>
        已收集 {Object.keys(save.words).length} / {WORD_INDEX.size}
      </p>
      <nav aria-label="选择岛屿">
        {ISLANDS.map((i) => (
          <button
            key={i.id}
            aria-pressed={i === island}
            onClick={() => {
              choose(i);
              flip("");
            }}
          >
            {i.emoji} {i.zh}
          </button>
        ))}
      </nav>
      {island.units.map((u) => (
        <article key={u.id}>
          <h2>
            {u.emoji} {u.zh} · {u.title}
          </h2>
          <div className={s.cards}>
            {u.words.map((w) => {
              const progress = save.words[w.id],
                visible = shown === w.id,
                mastered = progress && isMastered(progress);
              return (
                <button
                  key={w.id}
                  className={mastered ? s.gold : undefined}
                  disabled={!progress}
                  aria-label={
                    progress
                      ? w.en +
                        (visible ? " " + w.zh : "") +
                        (mastered ? " 已掌握" : "")
                      : "未收集"
                  }
                  aria-pressed={visible}
                  onClick={() => {
                    flip(visible ? "" : w.id);
                    playWord(w, "teach");
                  }}
                >
                  <span key={String(visible)}>
                    <b>{w.big || w.emoji}</b>
                    {!progress ? "?" : visible ? w.zh : w.en}
                  </span>
                </button>
              );
            })}
          </div>
        </article>
      ))}
    </section>
  );
}
export function RestTime({
  home,
  again,
}: {
  home: () => void;
  again: () => void;
}) {
  const [show, gate] = useState(false);
  const { save } = useGame();
  return (
    <section
      className={"world " + s.rest}
      style={{
        backgroundImage:
          "linear-gradient(#392879a6,#32287dcc),url(" + ART.home + ")",
      }}
    >
      <div className={s.sleep}>
        <Buddy name={save.profile.buddyName} state="sleepy" />
      </div>
      <div className="panel">
        <h1>今天学得真棒！</h1>
        <p>眼睛要休息一下哦。</p>
        <button onClick={home}>回家园</button>
        {show ? (
          <ParentGate pass={again} />
        ) : (
          <Hold open={() => gate(true)}>再玩一局 · 家长长按 2 秒</Hold>
        )}
      </div>
    </section>
  );
}
