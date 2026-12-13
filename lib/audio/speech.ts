import { asset } from "../assets.ts";
import type { Word } from "../curriculum.ts";
import { resumeAudio, setSfxEnabled } from "./sfx.ts";

type Line = { text: string; lang: "en" | "zh" };
type Caption = (text: string) => void;
let caption: Caption | undefined;
let enabled = true;
let rate = 0.85;
let current: AbortController | undefined;
let unlocked = false;

export function configureAudio(sound: boolean, speechRate: number, onCaption?: Caption) {
  enabled = sound;
  rate = speechRate;
  caption = onCaption;
  setSfxEnabled(sound);
  if (!sound) stopSpeech();
}

function synthesis() {
  if (typeof window !== "undefined" && window.SpeechSynthesisUtterance) return window.speechSynthesis;
}

export function unlockAudio() {
  if (!enabled) return;
  resumeAudio();
  if (unlocked) return;
  try {
    synthesis()?.speak(new SpeechSynthesisUtterance(""));
    unlocked = true;
  } catch { /* Try again on the next gesture. */ }
}

export function stopSpeech() {
  current?.abort();
  current = undefined;
  try { synthesis()?.cancel(); } catch { /* Speech is disabled. */ }
}

function voicesReady(synth: SpeechSynthesis, signal: AbortSignal) {
  if (synth.getVoices().length) return Promise.resolve();
  return new Promise<void>(resolve => {
    const timer = setTimeout(finish, 1500);
    function finish() {
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", finish);
      signal.removeEventListener("abort", finish);
      resolve();
    }
    synth.addEventListener("voiceschanged", finish);
    signal.addEventListener("abort", finish);
  });
}

const priorities = {
  en: ["Aria", "Jenny", "Ava", "Ana", "Samantha", "Google US English", "Zira"],
  zh: ["Xiaoxiao", "Xiaoyi", "Yunxi", "Tingting", "Huihui", "Google 普通话"],
};

function chooseVoice(voices: SpeechSynthesisVoice[], lang: Line["lang"]) {
  const candidates = voices.filter(v => v.lang.toLowerCase().split(/[-_]/)[0] === lang);
  for (const name of priorities[lang]) {
    const voice = candidates.find(v => v.name.toLowerCase().includes(name.toLowerCase()));
    if (voice) return voice;
  }
  return candidates.find(v => v.lang.replace("_", "-").toLowerCase() === (lang === "en" ? "en-us" : "zh-cn"))
    ?? (lang === "en" ? candidates[0] : undefined);
}

// Browsers do not reliably fire end/error after cancel(). Settle the caller ourselves.
function playback(signal: AbortSignal, start: (finish: (ok: boolean) => void) => void, stop: () => void) {
  return new Promise<boolean>(resolve => {
    function finish(ok: boolean) {
      signal.removeEventListener("abort", abort);
      resolve(ok);
    }
    function abort() {
      finish(false);
      stop();
    }
    signal.addEventListener("abort", abort);
    try { start(finish); } catch { finish(false); }
  });
}

async function read(line: Line, signal: AbortSignal) {
  const synth = synthesis();
  if (!synth) return false;
  await voicesReady(synth, signal);
  if (signal.aborted) return false;
  const voices = synth.getVoices();
  const first = chooseVoice(voices, line.lang);
  const local = chooseVoice(voices.filter(v => v.localService), line.lang);
  if (!first && line.lang === "zh") return false;
  for (const voice of [first, local]) {
    if (signal.aborted) return false;
    const ok = await playback(signal, finish => {
      const utterance = new SpeechSynthesisUtterance(line.text);
      utterance.lang = line.lang === "en" ? "en-US" : "zh-CN";
      utterance.voice = voice ?? null;
      utterance.rate = line.lang === "en" ? rate : 1;
      utterance.pitch = 1.1;
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);
      synth.speak(utterance);
    }, () => {});
    if (ok || !local) return ok;
  }
  return false;
}

async function playClip(path: string, signal: AbortSignal) {
  try {
    const audio = new Audio(asset(path));
    return await playback(signal, finish => {
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      void audio.play().catch(() => finish(false));
    }, () => audio.pause());
  } catch {
    return false;
  }
}

export async function speak(items: readonly Line[], opts: { audio?: string } = {}) {
  if (!enabled) return;
  stopSpeech();
  const job = new AbortController();
  current = job;
  try {
    for (const [i, line] of items.entries()) {
      if (job.signal.aborted) return;
      if (i === 0 && opts.audio && await playClip(opts.audio, job.signal)) continue;
      if (job.signal.aborted) return;
      const ok = await read(line, job.signal).catch(() => false);
      if (!ok && !job.signal.aborted) caption?.(line.text);
    }
  } finally {
    if (current === job) current = undefined;
  }
}

export function playWord(word: Word, mode: "teach" | "quiz" = "quiz") {
  return speak([{ text: word.say ?? word.en, lang: "en" }], {
    audio: mode === "teach" ? word.audio : undefined,
  });
}
