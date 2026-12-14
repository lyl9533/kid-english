import { useState, useEffect } from "react";
import { ART } from "@/lib/assets";
import { ISLANDS, findUnit, WORD_INDEX } from "@/lib/curriculum";
import { CoinCounter } from "./ui/CoinCounter";
import { useGame } from "@/lib/game/store";
import { recommendedStage, isUnlocked } from "@/lib/game/rules";
import {
  localDate,
  dayStats,
  dailyReady,
  weekProgress,
  addDays,
} from "@/lib/game/daily";
import { Buddy } from "./buddy/Buddy";
import { Monster } from "./monster/Monster";
import { say } from "./battle/Skills";
import { celebrate } from "./fx/confetti";
import type { Screen, Navigate } from "./GameApp";
import type { StageNo } from "@/lib/game/save";

const areas = [
  [10, 42, 26, 27],
  [38, 20, 22, 36],
  [22, 68, 24, 15],
  [57, 7, 25, 45],
  [80, 41, 20, 23],
];
const points = [
  [16, 80],
  [34, 63],
  [50, 47],
  [68, 38],
  [84, 20],
];
function zone(x: number, y: number, w: number, h: number) {
  return { left: x + "%", top: y + "%", width: w + "%", height: h + "%" };
}
function Area({ i }: { i: number }) {
  const { save, actions } = useGame(),
    island = ISLANDS[i],
    key = island.homeArea;
  const progress =
    island.units.filter((u) => save.stages[u.id + ":3"]?.stars).length /
    island.units.length;
  const old = save.seenAreas[key] || 0,
    active = progress > old;
  useEffect(() => {
    if (!active) return;
    celebrate("chest");
    say("Hooray! The " + key + " is back!");
    const t = setTimeout(() => actions.markAreaSeen(key, progress), 1500);
    return () => clearTimeout(t);
  }, [active, key, actions, progress]);
  const [x, y, w, h] = areas[i];
  return (
    <div
      className={active ? "area restore" : "area"}
      style={{
        ...zone(x, y, w, h),
        backdropFilter:
          "grayscale(" +
          (1 - progress) +
          ") brightness(" +
          (0.73 + 0.27 * progress) +
          ")",
        opacity: 1 - progress,
      }}
    ></div>
  );
}
export function Adventure({ screen, go }: { screen: Screen; go: Navigate }) {
  const { save, actions, stickerId, photoUrl } = useGame(),
    { buddy, profile } = save;
  const today = localDate(),
    stats = dayStats(save, today),
    week = weekProgress(save, today),
    next = recommendedStage(save);
  const [sleep, wake] = useState(
    !!save.streak.lastDay && save.streak.lastDay <= addDays(today, -2),
  );
  const [jump, setJump] = useState(0);
  const [pick, choose] = useState<{ unitId: string; stage: StageNo }>();
  const chosen = pick && findUnit(pick.unitId)!;
  const current = findUnit(next.unitId)!.island;
  useEffect(() => {
    if (screen.name === "island")
      document.querySelector(".current")?.scrollIntoView({ block: "center" });
    if (screen.name === "home" && !sleep && !stats.battles)
      say("糊涂怪来偷单词啦！快保护家园！", "zh");
  }, [screen.name]);
  if (screen.name === "map")
    return (
      <section
        className="world"
        style={{
          backgroundImage: "url(" + ART.map + ")",
          backgroundSize: "100% 100%",
        }}
      >
        <div className="atlas">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <polyline
              points={points.join(" ")}
              stroke="white"
              strokeWidth=".6"
              strokeDasharray="1 1"
              fill="none"
            />
            <circle r="1" fill="#ffda32">
              <animateMotion
                dur="4s"
                repeatCount="indefinite"
                path={
                  "M 6 91 L" +
                  points.slice(0, ISLANDS.indexOf(current) + 1).join(" L")
                }
              />
            </circle>
          </svg>
          {ISLANDS.map((is, i) => {
            const open = isUnlocked(save, is.units[0].id, 1);
            const stars = is.units.reduce(
              (a, u) =>
                a +
                [1, 2, 3].reduce(
                  (s, n) => s + (save.stages[u.id + ":" + n]?.stars || 0),
                  0,
                ),
              0,
            );
            return (
              <button
                key={is.id}
                aria-disabled={!open}
                onPointerDown={(e) => {
                  if (
                    !open &&
                    !matchMedia("(prefers-reduced-motion: reduce)").matches
                  )
                    e.currentTarget.animate(
                      [{ translate: "-5px" }, { translate: "5px" }],
                      { duration: 100, iterations: 3 },
                    );
                }}
                style={{ left: points[i][0] + "%", top: points[i][1] + "%" }}
                onClick={() =>
                  open
                    ? go({ name: "island", islandId: is.id })
                    : say("先打败前面的糊涂怪吧", "zh")
                }
              >
                {is === current && (
                  <img
                    className="marker"
                    src={photoUrl || ART.mimi.idle}
                    alt="推荐"
                  />
                )}
                {open ? is.emoji : "☁️🔒"} {is.zh}
                <br />
                {open && is.book + " ⭐" + stars}
              </button>
            );
          })}
        </div>
      </section>
    );
  if (screen.name === "island") {
    const is = ISLANDS.find((i) => i.id === screen.islandId)!;
    return (
      <section
        className="world"
        style={{
          backgroundImage:
            "linear-gradient(#35206055,#35206077),url(" +
            ART.bg[is.id as keyof typeof ART.bg] +
            "),linear-gradient(white," +
            is.color +
            ")",
        }}
      >
        {is.units.map((u, i) => (
          <div
            key={u.id}
            className="trail"
            style={{ transform: "translateX(" + (i % 2 ? 4 : -4) + "vw)" }}
          >
            <svg
              className="road"
              viewBox="0 0 300 110"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M50 53 C90 -55 195 165 250 53"
                stroke="#c18b55"
                strokeWidth="16"
                fill="none"
              />
              <path
                d="M50 53 C90 -55 195 165 250 53"
                stroke="#ffedab"
                strokeWidth="4"
                strokeDasharray="6"
                fill="none"
              />
            </svg>
            <h2>
              {u.emoji} {u.zh} · {u.title}
            </h2>
            {([1, 2, 3] as const).map((n) => {
              const open = isUnlocked(save, u.id, n),
                now = next.unitId === u.id && next.stage === n;
              return (
                <button
                  key={n}
                  aria-label={u.zh + " · " + n}
                  disabled={!open}
                  className={now ? "current shine" : ""}
                  onClick={() => choose({ unitId: u.id, stage: n })}
                >
                  {now && (
                    <img
                      className="marker"
                      src={photoUrl || ART.mimi.idle}
                      alt="推荐"
                    />
                  )}
                  {open ? ["📖", "💬", "👑"][n - 1] : "🔒"}
                  <br />
                  {"⭐".repeat(save.stages[u.id + ":" + n]?.stars || 0)}
                </button>
              );
            })}
          </div>
        ))}
        {chosen && pick && (
          <dialog
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            className="panel worldDialog"
            onCancel={() => choose(undefined)}
          >
            <h2>
              {chosen.unit.zh} · {pick.stage}
            </h2>
            <div style={{ width: 110, margin: "auto" }}>
              <Monster id={pick.stage === 3 ? "king" : is.monster} />
            </div>
            <p>{chosen.unit.words.map((w) => w.big || w.emoji).join(" ")}</p>
            <button onClick={() => choose(undefined)}>返回</button>
            <button onClick={() => go({ name: "battle", ...pick })}>
              开始
            </button>
          </dialog>
        )}
      </section>
    );
  }
  return (
    <section
      className={
        "world garden " + (sleep ? "fog" : stats.battles ? "safe" : "mist")
      }
      onClickCapture={(e) => {
        if (sleep) {
          e.stopPropagation();
          wake(false);
          say("我好想你呀！", "zh");
        }
      }}
    >
      <div
        className="scene"
        style={{ backgroundImage: "url(" + ART.home + ")" }}
      >
        {ISLANDS.map((is, i) => (
          <Area key={is.id} i={i} />
        ))}
      </div>
      <div className="panel statusBar">
        <img
          width="40"
          height="40"
          src={photoUrl || ART.mimi.idle}
          alt={profile.buddyName}
        />{" "}
        Lv.{buddy.level}{" "}
        <progress
          aria-label="升级经验"
          value={buddy.xp}
          max={buddy.level * 100}
        />{" "}
        <CoinCounter coins={save.coins} /> 🔥 {save.streak.current}
      </div>
      <p className="speechCloud">
        {sleep
          ? "💤 轻轻叫醒伙伴"
          : stats.battles
            ? "☀️ 今天的家园被守护啦！"
            : "糊涂怪来偷单词啦！快保护家园！"}
      </p>
      <div className="stage">
        <div
          role="button"
          tabIndex={0}
          aria-label="伙伴"
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.click();
          }}
          onClick={() => {
            setJump(jump + 1 + Math.floor(Math.random() * 3));
            if (!sleep)
              say(["I love you!", "Let's learn!", "You're my hero!"][jump % 3]);
          }}
        >
          <Buddy
            key={jump}
            name={profile.buddyName}
            equipped={buddy.equipped}
            state={
              sleep
                ? "sleepy"
                : jump % 3 === 1
                  ? "cheer"
                  : jump % 3 === 2
                    ? "happy"
                    : stats.battles
                      ? "happy"
                      : "idle"
            }
          />
        </div>
        {!sleep && !stats.battles && (
          <div>
            <Monster id={current.monster} state="taunt" />
          </div>
        )}
      </div>
      <div className="panel">
        <button
          className="shine"
          onClick={() => go({ name: "battle", ...next })}
        >
          ⚔️ 出发保护家园
        </button>
        <button onClick={() => go({ name: "map" })}>看地图</button>
        <button onClick={() => go({ name: "album" })}>单词图鉴</button>
        <br />
        {[
          "闯关 " + stats.battles + "/1",
          "新词 " + stats.newWords + "/3",
          "跟读 " + stats.speaks + "/3",
        ].map((t) => (
          <button key={t} onClick={() => say(t, "zh")}>
            {t}
          </button>
        ))}
        <button
          className={dailyReady(stats) ? "shine" : ""}
          disabled={!dailyReady(stats)}
          onClick={() => {
            actions.claimDaily();
            celebrate("chest");
          }}
        >
          🎁 {stats.claimed ? "已领取" : "每日宝箱"}
        </button>
        <button
          disabled={!week.ready}
          onClick={() => {
            actions.openWeekChest();
            celebrate("chest");
          }}
        >
          🗓️ 周宝箱 {week.opened ? "已领取" : week.days + "/5"}
        </button>
        {!!buddy.owned.length && (
          <details>
            <summary>伙伴衣橱</summary>
            {[null, ...buddy.owned].map((item) => (
              <button
                key={item ?? "default"}
                aria-pressed={item === buddy.equipped}
                onClick={() => actions.equip(item)}
              >
                {item || "卸下"}
              </button>
            ))}
          </details>
        )}
        {stickerId && <p>获得贴纸 {WORD_INDEX.get(stickerId)?.emoji}</p>}
      </div>
    </section>
  );
}
