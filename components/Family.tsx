import { useState, useRef, useEffect, type ReactNode } from "react";
import { useGame } from "@/lib/game/store";
import { ART } from "@/lib/assets";
import { ISLANDS } from "@/lib/curriculum";
import { addDays, localDate } from "@/lib/game/daily";
import { report } from "@/lib/game/report";
import { isMastered } from "@/lib/game/srs";
import { playWord, speak } from "@/lib/audio/speech";
import { Buddy } from "./buddy/Buddy";
import { PhotoCropper } from "./PhotoCropper";
import { BigButton } from "./ui/BigButton";
import { Settings } from "lucide-react";
import type { Navigate } from "./GameApp";
import s from "./Family.module.css";

export function Hold({
  open,
  children,
}: {
  open: () => void;
  children?: ReactNode;
}) {
  const timer = useRef(0);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => cancel, []);
  function begin() {
    cancel();
    timer.current = window.setTimeout(open, 2000);
  }
  return (
    <button
      className={s.hold}
      aria-label="长按两秒请家长验证"
      title="长按两秒请家长验证"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={begin}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onPointerUp={cancel}
      onBlur={cancel}
      onKeyDown={(e) => {
        if (!e.repeat && (e.key === "Enter" || e.key === " ")) begin();
      }}
      onKeyUp={cancel}
    >
      {children || <Settings />}
    </button>
  );
}
const number = () => Math.floor(Math.random() * 40) + 10;
export function ParentGate({ pass }: { pass: () => void }) {
  const [[a, b], question] = useState(() => [number(), number()]);
  const [retry, again] = useState(false);
  return (
    <form
      className={s.form}
      onSubmit={(e) => {
        e.preventDefault();
        const field = e.currentTarget.elements.namedItem(
          "answer",
        ) as HTMLInputElement;
        if (Number(field.value) === a + b) return pass();
        question([a === 49 ? 10 : a + 1, number()]);
        field.value = "";
        again(true);
      }}
    >
      <h2>请家长帮忙</h2>
      <label>
        {a} + {b} ={" "}
        <input
          required
          name="answer"
          inputMode="numeric"
          pattern="[0-9]+"
          maxLength={3}
          autoComplete="off"
        />
      </label>
      <button>确认答案</button>
      {retry && <p role="status">换一道题，再试试吧</p>}
    </form>
  );
}
function Names() {
  const {
    save: { profile: p },
    actions: { updateProfile: set },
  } = useGame();
  return (
    <>
      <label>
        孩子昵称
        <input
          maxLength={10}
          value={p.childName}
          onChange={(e) => set({ childName: e.target.value })}
        />
      </label>
      <label>
        伙伴名字
        <input
          maxLength={10}
          value={p.buddyName}
          onChange={(e) => set({ buddyName: e.target.value })}
          onBlur={() => {
            if (!p.buddyName.trim()) set({ buddyName: "Mimi" });
          }}
        />
      </label>
    </>
  );
}
function Difficulty() {
  const {
    save: { profile: p },
    actions: { updateProfile: set },
  } = useGame();
  return (
    <label>
      学习难度
      <select
        value={p.difficulty}
        onChange={(e) =>
          set({ difficulty: e.target.value === "big" ? "big" : "little" })
        }
      >
        <option value="little">4–5 岁 · 启蒙</option>
        <option value="big">6–8 岁 · 进阶</option>
      </select>
    </label>
  );
}
function Preferences() {
  const {
    save: { profile: p },
    actions: { updateProfile: set },
  } = useGame();
  return (
    <>
      <Difficulty />
      <label>
        每日时长
        <select
          value={p.dailyMinutes}
          onChange={(e) =>
            set({ dailyMinutes: +e.target.value as 5 | 10 | 15 })
          }
        >
          {[5, 10, 15].map((m) => (
            <option key={m} value={m}>
              {m} 分钟
            </option>
          ))}
        </select>
      </label>
      <label>
        从这里开始
        <select
          value={p.startIsland}
          onChange={(e) => set({ startIsland: e.target.value })}
        >
          {ISLANDS.map((i) => (
            <option key={i.id} value={i.id}>
              {i.zh} · {i.book}
            </option>
          ))}
        </select>
      </label>
      <label>
        英文语速 {p.speechRate}
        <input
          type="range"
          min=".7"
          max="1"
          step=".05"
          value={p.speechRate}
          onChange={(e) => set({ speechRate: +e.target.value })}
        />
      </label>
      <label>
        播放声音
        <input
          type="checkbox"
          checked={p.sound}
          onChange={(e) => set({ sound: e.target.checked })}
        />
      </label>
      <label>
        解锁全部关卡
        <input
          type="checkbox"
          checked={p.unlockAll}
          onChange={(e) => set({ unlockAll: e.target.checked })}
        />
      </label>
      <p>
        默认由家长听完后确认。开启识别后，浏览器可能将声音发送给浏览器厂商处理。本站不保存录音，可随时关闭。
      </p>
      <label>
        同意使用语音识别
        <input
          type="checkbox"
          checked={p.speechConsent}
          onChange={(e) => set({ speechConsent: e.target.checked })}
        />
      </label>
    </>
  );
}
function Report() {
  const { save } = useGame(),
    today = localDate(),
    { accuracy, practice } = report(save, today);
  return (
    <>
      <h3>近 30 天打卡 · 颜色越深闯关越多</h3>
      <div className={s.days}>
        {Array.from({ length: 30 }, (_, i) => {
          const date = addDays(today, i - 29),
            n = save.days[date]?.battles || 0;
          return (
            <span
              key={date}
              title={date + " · " + n + "关"}
              style={{
                background: n
                  ? "hsl(159 66% " + Math.max(56, 91 - 8 * n) + "%)"
                  : "#ebeaf6",
              }}
            >
              {date.slice(5)}
            </span>
          );
        })}
      </div>
      {ISLANDS.map((i) => {
        const learned = i.units
          .flatMap((u) => u.words)
          .map((w) => save.words[w.id])
          .filter(Boolean);
        return (
          <p key={i.id}>
            {i.emoji} {i.zh} · 已学 {learned.length} · 掌握{" "}
            {learned.filter(isMastered).length}
          </p>
        );
      })}
      <h3>
        本周首次作答正确率 · {accuracy === null ? "暂无记录" : accuracy + "%"}
      </h3>
      <p>最需要练习的词（按错误率排序）</p>
      {practice.length
        ? practice.map(({ word, rate }) => (
            <button key={word.id} onClick={() => playWord(word, "teach")}>
              🔊 {word.en} · {Math.round(rate * 100)}%
            </button>
          ))
        : "还没有错词"}
    </>
  );
}
function Data({ go }: { go: Navigate }) {
  const { save, actions, clearData } = useGame();
  const [message, notify] = useState("");
  const [busy, lock] = useState(false);
  function download() {
    const blob = new Blob(
      [
        JSON.stringify({
          ...save,
          profile: { ...save.profile, speechConsent: false, hasPhoto: false },
        }),
      ],
      { type: "application/json" },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "qiqi-" + localDate() + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
  }
  async function erase() {
    if (
      !confirm("要删除本机学习进度、设置和伙伴照片吗？") ||
      prompt("无法撤销，请输入「清除」确认") !== "清除"
    )
      return;
    lock(true);
    try {
      await clearData();
      go({ name: "onboarding" });
    } catch {
      notify("未能完成清除，请检查浏览器存储权限后重试。");
      lock(false);
    }
  }
  return (
    <>
      <p>备份含昵称与学习记录，不含照片。请妥善保管。</p>
      <button onClick={download}>导出存档</button>
      <label>
        导入存档
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              if (file.size > 2000000) throw Error();
              const json = await file.text();
              if (!confirm("用备份替换本机进度并关闭语音授权？")) return;
              if (!actions.importSave(json)) throw Error();
              notify("导入成功，语音授权已关闭");
            } catch {
              notify("无法读取存档，原进度已保留");
            }
          }}
        />
      </label>
      <button disabled={busy} onClick={erase}>
        清除全部数据
      </button>
      <p role="status">{message}</p>
    </>
  );
}
export function Parent({ go }: { go: Navigate }) {
  const [open, unlock] = useState(false),
    [tab, choose] = useState(0);
  return (
    <section
      className={"world " + s.page}
      style={{ backgroundImage: "url(" + ART.home + ")" }}
    >
      <div className={"panel " + s.form}>
        {!open ? (
          <ParentGate pass={() => unlock(true)} />
        ) : (
          <>
            <h1>家长空间</h1>
            {["伙伴", "学习设置", "学习报告", "数据"].map((title, i) => (
              <button
                key={title}
                aria-pressed={tab === i}
                onClick={() => choose(i)}
              >
                {title}
              </button>
            ))}
            {
              [
                <div key="buddy">
                  <Names />
                  <PhotoCropper />
                </div>,
                <Preferences key="prefs" />,
                <Report key="report" />,
                <Data key="data" go={go} />,
              ][tab]
            }
            <hr />
            <button onClick={() => go({ name: "home" })}>回家园</button>
          </>
        )}
      </div>
    </section>
  );
}
const story = [
  "这是我们的家园。",
  "糊涂怪偷走了英语单词，家园变灰了！",
  "和你最爱的伙伴一起，用英语魔法守护家园！",
];
export function Onboarding({ go }: { go: Navigate }) {
  const [step, next] = useState(0),
    [open, unlock] = useState(false);
  const { actions, save } = useGame();
  function start() {
    actions.updateProfile({ onboarded: true });
    go({ name: "battle", unitId: "hello", stage: 1 });
  }
  function turn() {
    const n = step + 1;
    next(n);
    if (n === 1)
      speak([
        { text: "Hi! I'm Mimi!", lang: "en" },
        { text: "你好，我是米米！", lang: "zh" },
      ]);
    else if (n <= 4) speak([{ text: story[n - 2], lang: "zh" }]);
  }
  return (
    <section
      className={"world " + s.intro}
      style={{ backgroundImage: "url(" + ART.home + ")" }}
    >
      {step < 5 ? (
        <>
          <h1>七七趣味英语</h1>
          <p className={s.ribbon}>守护家园大冒险</p>
          <div key={step} className={s.hero}>
            <Buddy
              name="Mimi"
              photoUrl={step === 0 ? "" : undefined}
              state={step === 3 ? "sleepy" : "happy"}
            />
          </div>
          {step > 0 && (
            <p className={s.ribbon}>
              {step === 1 ? "Hi! I'm Mimi! 你好，我是米米！" : story[step - 2]}
            </p>
          )}
          <BigButton
            tone="sun"
            aria-label={step ? "下一页" : "出发冒险"}
            onClick={turn}
          >
            {step ? "下一页 ➜" : "出发冒险 ➜"}
          </BigButton>
        </>
      ) : (
        <div className={"panel " + s.form}>
          <h1>请爸爸妈妈来帮忙</h1>
          {open ? (
            <>
              <Names />
              <Difficulty />
              <PhotoCropper />
              <button className="shine" onClick={start}>
                开始第一关
              </button>
            </>
          ) : (
            <>
              <Hold open={() => next(6)}>长按 2 秒设置伙伴和年龄</Hold>
              {step === 6 && <ParentGate pass={() => unlock(true)} />}
              <p>
                <button onClick={start}>跳过设置，开始第一关</button>
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
