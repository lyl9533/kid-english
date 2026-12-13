import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { asset } from "../lib/assets.ts";
import { WORD_INDEX } from "../lib/curriculum.ts";
import { configureAudio, playWord, speak, stopSpeech } from "../lib/audio/speech.ts";
import { canListen, listenOnce, setSpeechConsent } from "../lib/audio/listen.ts";

const apple = WORD_INDEX.get("fruit.apple");

function browser() {
  const lines = [], clips = [];
  const voices = [
    { lang: "en-US", name: "Zira", localService: true },
    { lang: "en-US", name: "Aria", localService: false },
    { lang: "zh-CN", name: "Huihui", localService: true },
  ];
  const synth = Object.assign(new EventTarget(), {
    getVoices: () => voices,
    cancel() {},
    speak(u) { lines.push(u); u.onend(); },
  });
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.Audio = class {
    constructor(url) { clips.push(url); }
    async play() { this.onended(); }
  };
  globalThis.window = { SpeechSynthesisUtterance, speechSynthesis: synth };
  return { clips, lines, synth, voices };
}

afterEach(() => {
  stopSpeech();
  configureAudio(true, .85);
  setSpeechConsent(false);
  delete globalThis.window;
  delete globalThis.Audio;
  delete globalThis.SpeechSynthesisUtterance;
});

test("quiz defaults to just the pronunciation, only teach requests the basePath clip", async () => {
  const { clips, lines } = browser();
  await playWord(apple);
  await playWord(apple, "quiz");
  await playWord({ en: "B", say: "bee" }, "teach");
  assert.deepEqual(clips, []);
  await playWord(apple, "teach");
  assert.deepEqual(clips, [asset(apple.audio)]);
  assert.deepEqual(lines.map(u => u.text), ["apple", "apple", "bee"]);
  Audio.prototype.play = async () => { throw new Error("offline"); };
  await playWord(apple, "teach");
  assert.equal(lines.at(-1).text, "apple");
  assert.equal(lines.length, 4);
});

test("wait for voices, prefer named voices, retry locally once, keep bilingual order and rates", async () => {
  const { synth, lines, voices } = browser();
  const pending = voices.splice(0);
  synth.speak = u => {
    lines.push([u.text, u.voice.name, u.rate, u.pitch]);
    if (u.lang === "en-US") u.onerror();
    else u.onend();
  };
  const captions = [];
  configureAudio(true, .75, text => captions.push(text));
  const job = speak([{ lang: "en", text: "Hi" }, { lang: "zh", text: "你好" }]);
  assert.equal(lines.length, 0);
  voices.push(...pending);
  synth.dispatchEvent(new Event("voiceschanged"));
  await job;
  assert.deepEqual(lines, [
    ["Hi", "Aria", .75, 1.1], ["Hi", "Zira", .75, 1.1], ["你好", "Huihui", 1, 1.1],
  ]);
  assert.deepEqual(captions, ["Hi"]);
});

test("a new request stops the previous queue and stopSpeech settles an unfinished clip", async () => {
  const { synth, lines } = browser();
  synth.speak = u => { lines.push(u.text); if (u.text === "apple") u.onend(); };
  const job = speak([{ text: "old", lang: "en" }, { text: "skip", lang: "en" }]);
  await Promise.resolve();
  await playWord(apple);
  await job;
  assert.deepEqual(lines, ["old", "apple"]);
  let paused = false;
  Audio.prototype.play = async () => {};
  Audio.prototype.pause = () => { paused = true; };
  const clip = playWord(apple, "teach");
  stopSpeech();
  await clip;
  assert.ok(paused);
  assert.deepEqual(lines, ["old", "apple"]);
});

test("missing speech or Mandarin voice gives captions, mute skips speech and clips", async () => {
  const captions = [];
  configureAudio(true, .85, text => captions.push(text));
  await playWord(apple);
  const { clips, lines, voices } = browser();
  voices.pop();
  await speak([{ text: "你好", lang: "zh" }]);
  configureAudio(false, .85);
  await playWord(apple, "teach");
  await playWord(apple);
  assert.deepEqual(captions, ["apple", "你好"]);
  assert.deepEqual([clips, lines], [[], []]);
});

test("recognition requires consent, returns alternatives, aborts on timeout and consent withdrawal", async () => {
  let session;
  let aborts = 0;
  assert.equal(canListen(), false);
  globalThis.window = { webkitSpeechRecognition: class {
    start() { session = this; }
    abort() { aborts++; this.onerror({ error: "aborted" }); }
  } };
  assert.equal(canListen(), true);
  assert.deepEqual(await listenOnce(), { ok: false, error: "not-allowed" });
  assert.equal(session, undefined);
  setSpeechConsent(true);
  const heard = listenOnce();
  assert.deepEqual([session.lang, session.maxAlternatives, session.interimResults], ["en-US", 5, false]);
  session.onresult({ results: [[{ transcript: "pear" }, { transcript: "pair" }]] });
  assert.deepEqual(await heard, { ok: true, alts: ["pear", "pair"] });
  assert.deepEqual(await listenOnce({ timeoutMs: 1 }), { ok: false, error: "timeout" });
  const listening = listenOnce();
  setSpeechConsent(false);
  assert.deepEqual(await listening, { ok: false, error: "aborted" });
  assert.equal(aborts, 2);
});
