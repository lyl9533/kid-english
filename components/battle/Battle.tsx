import { useState, useRef, useEffect } from "react";
import { useGame } from "@/lib/game/store";
import { buildSession } from "@/lib/game/session";
import { battleRewards, hitDamage, recommendedStage } from "@/lib/game/rules";
import { findUnit } from "@/lib/curriculum";
import { ART } from "@/lib/assets";
import type { StageNo } from "@/lib/game/save";
import { playWord, speak } from "@/lib/audio/speech";
import { sfx } from "@/lib/audio/sfx";
import { Skills, say, SpeakSkill } from "./Skills";
import { Buddy } from "../buddy/Buddy";
import { Monster } from "../monster/Monster";
import { celebrate } from "../fx/confetti";
import { WordCard } from "../ui/WordCard";
import { DamageNumber } from "../fx/DamageNumber";
import { ComboBadge } from "../fx/ComboBadge";
import { Projectile } from "../fx/Projectile";
import { useShake } from "../fx/useShake";
import { StarRow } from "../ui/StarRow";
import { HandHint } from "../ui/HandHint";

export function BattleStage({
  unitId,
  stage,
  home,
  rest,
  start,
}: {
  unitId: string;
  stage: StageNo;
  home: () => void;
  rest?: () => void;
  start: (id: string, n: StageNo) => void;
}) {
  const { save, actions } = useGame(),
    { profile, buddy } = save;
  const { unit, island } = findUnit(unitId)!;
  const [session] = useState(() => buildSession(unit, stage, save));
  const [level] = useState(buddy.level);
  const [index, move] = useState(-2),
    card = session.cards[index];
  const [practice, setPractice] = useState(false);
  const [queue, setQueue] = useState(() =>
    session.questions.map((q, i) => ({ q, i, retry: false })),
  );
  const [hint, setHint] = useState(0),
    [effect, fx] = useState(""),
    [combo, chain] = useState(0);
  const run = useRef({
    errors: 0,
    hits: 0,
    answers: [] as { wordId: string; correct: boolean }[],
    ms: 0,
  });
  const timer = useRef<number>(0);
  const boss = stage === 3,
    total = session.questions.length,
    done = total - queue.length;
  const current = queue[0],
    finale = boss && queue.length === 1,
    little = profile.difficulty === "little";
  useEffect(() => {
    if (current || !rest) return;
    const id = setTimeout(rest, 3200);
    return () => clearTimeout(id);
  }, [current, rest]);
  const { ref, shake } = useShake();
  const hit = effect === "hit";
  const left = { x: 19, y: 45 },
    right = { x: 81, y: 45 };
  const damage = hitDamage(total, done + Number(effect === "hit"), combo);
  function teach() {
    if (card.kind === "word") return playWord(card.word, "teach");
    const { en, zh } = card.pattern;
    return speak([
      { text: en, lang: "en" },
      { text: zh, lang: "zh" },
      { text: en, lang: "en" },
    ]);
  }
  useEffect(() => {
    let last = performance.now();
    function tick() {
      const now = performance.now();
      if (!document.hidden && !document.querySelector("dialog[open]"))
        run.current.ms += now - last;
      last = now;
    }
    const interval = setInterval(tick, 200);
    say("Hehe! Your words are mine!");
    timer.current = window.setTimeout(() => move(-1), 1500);
    return () => {
      clearInterval(interval);
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (card) teach();
  }, [card]);
  function answer(ok: boolean) {
    if (effect) return;
    const { q, retry } = current,
      r = run.current;
    const next = queue.slice(1);
    if (!ok) {
      if (!retry) r.errors++;
      chain(0);
      sfx.wrong();
      fx("miss");
      if (!hint) {
        say("没关系，再听一次", "zh");
        timer.current = window.setTimeout(() => {
          setHint(1);
          fx("");
        }, 1200);
        return;
      }
      setHint(2);
      say(
        q.kind === "talk"
          ? q.dialog.answer.text
          : q.kind === "bubble"
            ? q.target
            : q.word.en,
      );
      next.splice(Math.max(0, next.length - Number(boss)), 0, {
        ...current,
        retry: true,
      });
    } else {
      if (!retry && !hint) r.hits++;
      fx("hit");
      chain(combo + 1);
      sfx.combo(combo + 1);
      if (q.kind === "speak") actions.recordSpeak(q.word.id);
      if (finale) celebrate("win");
    }
    if (!retry && "word" in q)
      r.answers.push({ wordId: q.word.id, correct: ok && !hint });
    timer.current = window.setTimeout(() => {
      fx("");
      setHint(next[0]?.retry ? 2 : 0);
      setQueue(next);
      if (!next.length) {
        actions.finishBattle({
          unitId,
          stage,
          answers: r.answers,
          errors: r.errors,
          activeSec: r.ms / 1000,
          score: { questions: total, hits: r.hits },
        });
        celebrate("win");
        sfx.win();
      }
    }, 1250);
  }
  const reward = battleRewards(run.current.errors, stage),
    next = recommendedStage(save);
  return (
    <section
      className="world"
      style={{
        backgroundImage:
          "url(" +
          ART.bg[island.id as keyof typeof ART.bg] +
          "),linear-gradient(white," +
          island.color +
          ")",
      }}
    >
      <div className="stage arena" ref={ref}>
        {effect && (
          <aside aria-hidden="true">
            <Projectile
              question={!hit}
              from={hit ? left : right}
              to={hit ? right : left}
              onHit={() => {
                if (hit) {
                  sfx.hit();
                  shake();
                }
              }}
            />
            {hit && <DamageNumber damage={damage.display} combo={combo} />}
            {hit && combo > 1 && <ComboBadge combo={combo} />}
          </aside>
        )}
        <div>
          <Buddy
            equipped={buddy.equipped}
            name={profile.buddyName}
            state={
              !current
                ? "cheer"
                : effect === "hit"
                  ? "attack"
                  : effect
                    ? "hit"
                    : finale
                      ? "charged"
                      : "idle"
            }
          />
        </div>
        <b>
          {index === -2
            ? "💬 " + unit.emoji
            : effect === "hit"
              ? (current.q.kind === "talk" ? "🛡️ ↩️ " : "🌠 ") +
                "−" +
                damage.display
              : effect
                ? "🛡️"
                : finale
                  ? "🌈 大招准备！"
                  : unit.zh}
          <br />
          {combo > 1
            ? "COMBO ×" + combo
            : "●".repeat(done) + "○".repeat(total - done)}
        </b>
        <div
          style={
            boss
              ? {
                  transform: "scale(1.3)",
                  filter: "hue-rotate(" + island.id.length * 28 + "deg)",
                }
              : {}
          }
        >
          <Monster
            id={boss ? "king" : island.monster}
            hp={damage.hp}
            state={
              !current || damage.hp === 0
                ? "defeat"
                : index === -2
                  ? "enter"
                  : effect === "hit"
                    ? "hurt"
                    : effect
                      ? "counter"
                      : "idle"
            }
          />
        </div>
      </div>
      <div className="panel" inert={!!effect}>
        {index < 0 ? (
          <button
            disabled={index === -2}
            onClick={() => {
              sfx.chest();
              celebrate("chest");
              move(0);
            }}
          >
            🎁 打开单词宝箱{!save.stages["hello:1"] && <HandHint />}
          </button>
        ) : card ? (
          <div key={index}>
            <h2>
              {card.kind === "word" ? (
                <WordCard word={card.word} />
              ) : (
                <>
                  {card.pattern.en} · {card.pattern.zh}
                </>
              )}
            </h2>
            <button aria-label="再听一次" onClick={teach}>
              🔊 再听
            </button>
            {card.kind === "word" &&
              (practice ? (
                <SpeakSkill
                  little={little}
                  q={{ kind: "speak", word: card.word }}
                  answer={() => {
                    actions.recordSpeak(card.word.id);
                    sfx.correct();
                    setPractice(false);
                  }}
                />
              ) : (
                <button onClick={() => setPractice(true)}>🎤 跟我说</button>
              ))}
            <button
              onClick={() => {
                if (card.kind === "word") actions.learnWords([card.word.id]);
                setPractice(false);
                move(index + 1);
                if (index === session.cards.length - 1) sfx.levelUp();
              }}
            >
              下一个 ➜{!save.stages["hello:1"] && index === 0 && <HandHint />}
            </button>
          </div>
        ) : current ? (
          <div key={current.i + "-" + hint} data-skill={current.q.kind}>
            <Skills
              question={current.q}
              little={little}
              hint={hint}
              answer={answer}
            />
            {unitId === "hello" &&
              stage === 1 &&
              !save.stages["hello:1"] &&
              session.questions.findIndex((q) => q.kind === current.q.kind) ===
                current.i && <HandHint />}
          </div>
        ) : (
          <div>
            <h2>
              <StarRow stars={reward.stars} /> 守护成功！
            </h2>
            <p>
              🪙 +{reward.coins}　经验 +{reward.xp}　
              {buddy.level > level && "升级啦！" + buddy.owned.at(-1)}
            </p>
            <progress
              aria-label="升级经验"
              value={buddy.xp}
              max={buddy.level * 100}
            />
            <br />
            {rest ? (
              <button onClick={rest}>休息一下</button>
            ) : (
              <>
                <button onClick={home}>回家园看看</button>
                <button onClick={() => start(next.unitId, next.stage)}>
                  下一关
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
