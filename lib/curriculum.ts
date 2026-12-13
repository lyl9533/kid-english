// 课程数据：启蒙岛 + 人教版（新起点）一年级上 ~ 二年级下。
// 单元主题与词汇按教材目录编排；句子与对话为自编内容，不照搬课本原文。

export type Word = {
  id: string;
  en: string; // 显示的英文
  zh: string;
  emoji: string;
  say?: string; // 朗读文本（与显示不同时，例如字母读音）
  big?: string; // 卡片上代替 emoji 的大字（字母、星期）
  accept?: string[]; // 语音识别时可接受的同音转写
  audio?: string; // 已有真人示范音频
};

export type Pattern = { en: string; zh: string };

export type Dialog = {
  q: string;
  qZh: string;
  show: string; // 提问时展示的图（emoji）
  answer: { text: string; emoji: string };
  wrong: { text: string; emoji: string }[];
};

export type DialogTemplate =
  | { kind: "tpl"; q: string; qZh: string; a: string; words?: string[] } // a 中 {w} 替换为单词
  | { kind: "fixed"; q: string; qZh: string; show: string; a: [string, string]; wrong: [string, string][] };

export type Unit = {
  id: string;
  title: string;
  zh: string;
  emoji: string;
  words: Word[];
  patterns: Pattern[];
  dialogs: DialogTemplate[];
  letters?: boolean; // 字母单元：启用字母泡泡
};

export type MonsterId = "fuzz" | "jelly" | "sock" | "shroom" | "cloud" | "king";

export type Island = {
  id: string;
  name: string;
  zh: string;
  book: string;
  emoji: string;
  color: string;
  bg: string;
  monster: MonsterId;
  homeArea: string; // 对应家园里点亮的区域
  units: Unit[];
};

type WordInput = [slug: string, en: string, zh: string, emoji: string, extra?: Partial<Word>];

function unit(
  id: string,
  title: string,
  zh: string,
  emoji: string,
  words: WordInput[],
  patterns: Pattern[],
  dialogs: DialogTemplate[],
  opts: Partial<Unit> = {},
): Unit {
  return {
    id,
    title,
    zh,
    emoji,
    words: words.map(([slug, en, wzh, em, extra]) => ({ id: `${id}.${slug}`, en, zh: wzh, emoji: em, ...extra })),
    patterns,
    dialogs,
    ...opts,
  };
}

const p = (en: string, zh: string): Pattern => ({ en, zh });
const tpl = (q: string, qZh: string, a: string, words?: string[]): DialogTemplate => ({ kind: "tpl", q, qZh, a, words });
const fixed = (q: string, qZh: string, show: string, a: [string, string], wrong: [string, string][]): DialogTemplate => ({
  kind: "fixed", q, qZh, show, a, wrong,
});

// 字母：读音与可接受转写
const LETTERS: Record<string, [say: string, accept: string[], word: string, emoji: string, zh: string]> = {
  A: ["ay", ["a", "ay", "hey", "eh", "apple"], "apple", "🍎", "苹果"],
  B: ["bee", ["b", "be", "bee", "ball"], "ball", "⚽", "球"],
  C: ["see", ["c", "see", "sea", "si", "cat"], "cat", "🐱", "猫"],
  D: ["dee", ["d", "dee", "de", "dog"], "dog", "🐶", "狗"],
  E: ["ee", ["e", "ee", "egg", "eat"], "egg", "🥚", "鸡蛋"],
  F: ["eff", ["f", "ef", "eff", "if", "fish"], "fish", "🐟", "鱼"],
  G: ["jee", ["g", "gee", "ji", "jee", "grapes"], "grapes", "🍇", "葡萄"],
  H: ["aitch", ["h", "age", "aitch", "each", "edge", "hat"], "hat", "🎩", "帽子"],
  I: ["eye", ["i", "eye", "aye", "hi", "ice cream", "ice"], "ice cream", "🍦", "冰淇淋"],
  J: ["jay", ["j", "jay", "jae", "juice"], "juice", "🧃", "果汁"],
  K: ["kay", ["k", "kay", "okay", "ok", "kite"], "kite", "🪁", "风筝"],
  L: ["el", ["l", "el", "elle", "ell", "lion"], "lion", "🦁", "狮子"],
  M: ["em", ["m", "em", "am", "um", "monkey"], "monkey", "🐒", "猴子"],
  N: ["en", ["n", "en", "and", "in", "nose"], "nose", "👃", "鼻子"],
  O: ["oh", ["o", "oh", "owe", "orange"], "orange", "🍊", "橙子"],
  P: ["pee", ["p", "pee", "pea", "panda"], "panda", "🐼", "熊猫"],
  Q: ["cue", ["q", "queue", "cue", "cute", "queen"], "queen", "👑", "女王"],
  R: ["are", ["r", "are", "our", "ar", "rabbit"], "rabbit", "🐰", "兔子"],
  S: ["ess", ["s", "ess", "yes", "as", "sun"], "sun", "☀️", "太阳"],
  T: ["tee", ["t", "tea", "tee", "tiger"], "tiger", "🐯", "老虎"],
  U: ["you", ["u", "you", "yoo", "umbrella"], "umbrella", "☂️", "雨伞"],
  V: ["vee", ["v", "vee", "we", "violin"], "violin", "🎻", "小提琴"],
  W: ["double you", ["w", "double you", "double u", "watermelon"], "watermelon", "🍉", "西瓜"],
  X: ["ex", ["x", "ex", "eggs", "box"], "box", "📦", "盒子"],
  Y: ["why", ["y", "why", "wife", "yo-yo", "yoyo"], "yo-yo", "🪀", "悠悠球"],
  Z: ["zee", ["z", "zee", "zed", "zebra"], "zebra", "🦓", "斑马"],
};

function letterWords(letters: string): WordInput[] {
  return letters.split("").map((L) => {
    const [say, accept, word, emoji, zh] = LETTERS[L];
    return [L.toLowerCase(), `${L} ${L.toLowerCase()}`, `${L} 像 ${word}（${zh}）`, emoji, { say, big: L, accept }];
  });
}

const letterDialog = (show: string, L: string, word: string, wrong: [string, string][]) =>
  fixed(`Which letter? ${word}!`, `${word} 是哪个字母开头？`, show, [`${L} is for ${word}.`, show], wrong);

const fruitAudio = (s: string) => ({ audio: `/media/voice/v2/word-${s}.mp3` });

export const ISLANDS: Island[] = [
  {
    id: "sprout",
    name: "Sprout Island",
    zh: "启蒙岛",
    book: "启蒙",
    emoji: "🌱",
    color: "#4cc26a",
    bg: "bg-sprout",
    monster: "fuzz",
    homeArea: "garden",
    units: [
      unit("hello", "Hello!", "打招呼", "👋",
        [
          ["hello", "hello", "你好", "👋"],
          ["goodbye", "goodbye", "再见", "🙋", { accept: ["good bye", "bye", "bye-bye", "bye bye"] }],
          ["morning", "good morning", "早上好", "🌞"],
          ["night", "good night", "晚安", "🌙", { accept: ["goodnight"] }],
          ["thanks", "thank you", "谢谢", "🙏", { accept: ["thanks", "thank"] }],
          ["sorry", "sorry", "对不起", "🥺"],
        ],
        [p("Hello! I'm Mimi.", "你好！我是米米。"), p("What's your name?", "你叫什么名字？"), p("My name is Mimi.", "我的名字是米米。")],
        [
          fixed("Good morning!", "早上好！怎么回答？", "🌞", ["Good morning!", "🌞"], [["Good night!", "🌙"], ["Sorry!", "🥺"]]),
          fixed("Thank you!", "谢谢你！怎么回答？", "🙏", ["You're welcome.", "😊"], [["Goodbye!", "🙋"], ["Good night!", "🌙"]]),
          fixed("Goodbye!", "再见！怎么回答？", "🙋", ["Bye-bye!", "👋"], [["Thank you!", "🙏"], ["Good morning!", "🌞"]]),
          fixed("What's your name?", "你叫什么名字？", "❓", ["My name is Mimi.", "🐱"], [["I'm fine.", "👍"], ["Good night!", "🌙"]]),
        ]),
      unit("abc1", "ABC: A–G", "字母 A–G", "🔤", letterWords("ABCDEFG"),
        [p("A, B, C, D, E, F, G.", "跟着唱字母歌！")],
        [letterDialog("🍎", "A", "apple", [["B is for apple.", "⚽"], ["C is for apple.", "🐱"]]),
         letterDialog("🐶", "D", "dog", [["G is for dog.", "🍇"], ["E is for dog.", "🥚"]]),
         letterDialog("🐟", "F", "fish", [["A is for fish.", "🍎"], ["B is for fish.", "⚽"]])],
        { letters: true }),
      unit("abc2", "ABC: H–N", "字母 H–N", "🔡", letterWords("HIJKLMN"),
        [p("H, I, J, K, L, M, N.", "跟着唱字母歌！")],
        [letterDialog("🪁", "K", "kite", [["H is for kite.", "🎩"], ["N is for kite.", "👃"]]),
         letterDialog("🦁", "L", "lion", [["M is for lion.", "🐒"], ["J is for lion.", "🧃"]])],
        { letters: true }),
      unit("abc3", "ABC: O–U", "字母 O–U", "🔠", letterWords("OPQRSTU"),
        [p("O, P, Q, R, S, T, U.", "跟着唱字母歌！")],
        [letterDialog("🐼", "P", "panda", [["T is for panda.", "🐯"], ["R is for panda.", "🐰"]]),
         letterDialog("☀️", "S", "sun", [["O is for sun.", "🍊"], ["U is for sun.", "☂️"]])],
        { letters: true }),
      unit("abc4", "ABC: V–Z", "字母 V–Z", "🅰️", letterWords("VWXYZ"),
        [p("V, W, X, Y and Z!", "字母歌唱完啦！")],
        [letterDialog("🦓", "Z", "zebra", [["V is for zebra.", "🎻"], ["W is for zebra.", "🍉"]])],
        { letters: true }),
      unit("count5", "1 to 5", "数到 5", "🖐️",
        [
          ["one", "one", "一", "1️⃣", { accept: ["1", "won"] }],
          ["two", "two", "二", "2️⃣", { accept: ["2", "to", "too"] }],
          ["three", "three", "三", "3️⃣", { accept: ["3", "tree", "free"] }],
          ["four", "four", "四", "4️⃣", { accept: ["4", "for"] }],
          ["five", "five", "五", "5️⃣", { accept: ["5"] }],
        ],
        [p("One, two, three, four, five!", "一二三四五！"), p("How many? Three!", "有几个？三个！")],
        [
          fixed("How many apples?", "有几个苹果？", "🍎🍎", ["Two!", "2️⃣"], [["Four!", "4️⃣"], ["One!", "1️⃣"]]),
          fixed("How many stars?", "有几颗星星？", "⭐⭐⭐", ["Three!", "3️⃣"], [["Five!", "5️⃣"], ["Two!", "2️⃣"]]),
          fixed("How many fish?", "有几条鱼？", "🐟🐟🐟🐟🐟", ["Five!", "5️⃣"], [["Three!", "3️⃣"], ["Four!", "4️⃣"]]),
        ]),
      unit("actions", "Let's Move!", "动起来", "🤸",
        [
          ["standup", "stand up", "起立", "🧍"],
          ["sitdown", "sit down", "坐下", "🪑"],
          ["jump", "jump", "跳", "🦘"],
          ["clap", "clap", "拍手", "👏"],
          ["run", "run", "跑", "🏃"],
          ["dance", "dance", "跳舞", "💃"],
        ],
        [p("Stand up, please.", "请起立。"), p("Clap your hands!", "拍拍手！")],
        [tpl("What can you do?", "你会做什么？", "I can {w}.", ["jump", "clap", "run", "dance"])]),
      unit("body", "My Body", "我的身体", "🙆",
        [
          ["head", "head", "头", "🙆"],
          ["hand", "hand", "手", "✋"],
          ["arm", "arm", "胳膊", "💪"],
          ["leg", "leg", "腿", "🦵"],
          ["foot", "foot", "脚", "🦶", { accept: ["feet", "put"] }],
        ],
        [p("Touch your head.", "摸摸你的头。"), p("Shake your hand.", "挥挥你的手。")],
        [tpl("What's this?", "这是什么？", "It's my {w}.")]),
    ],
  },
  {
    id: "orchard",
    name: "Apple School Island",
    zh: "苹果学校岛",
    book: "一年级上册",
    emoji: "🍎",
    color: "#ff6b6b",
    bg: "bg-orchard",
    monster: "jelly",
    homeArea: "cottage",
    units: [
      unit("school", "School", "学校", "🎒",
        [
          ["book", "book", "书", "📕"],
          ["pen", "pen", "钢笔", "🖊️"],
          ["pencil", "pencil", "铅笔", "✏️"],
          ["ruler", "ruler", "尺子", "📏"],
          ["bag", "bag", "书包", "🎒", { accept: ["back", "beg"] }],
          ["crayon", "crayon", "蜡笔", "🖍️"],
        ],
        [p("I have a pencil.", "我有一支铅笔。"), p("Show me your book.", "给我看看你的书。")],
        [tpl("What do you have?", "你有什么？", "I have a {w}.")]),
      unit("face", "Face", "脸", "😊",
        [
          ["eye", "eye", "眼睛", "👁️", { accept: ["i", "eyes", "hi"] }],
          ["ear", "ear", "耳朵", "👂", { accept: ["ears", "here", "year"] }],
          ["nose", "nose", "鼻子", "👃", { accept: ["knows", "no's"] }],
          ["mouth", "mouth", "嘴巴", "👄", { accept: ["mouse", "mouths"] }],
          ["face", "face", "脸", "🙂"],
          ["hair", "hair", "头发", "💇", { accept: ["hear", "her"] }],
        ],
        [p("Touch your nose.", "摸摸你的鼻子。"), p("This is my face.", "这是我的脸。")],
        [tpl("What's this?", "这是什么？", "It's my {w}.")]),
      unit("animals", "Animals", "动物", "🐼",
        [
          ["cat", "cat", "猫", "🐱"],
          ["dog", "dog", "狗", "🐶"],
          ["bird", "bird", "鸟", "🐦"],
          ["rabbit", "rabbit", "兔子", "🐰"],
          ["panda", "panda", "熊猫", "🐼"],
          ["monkey", "monkey", "猴子", "🐵"],
          ["duck", "duck", "鸭子", "🦆"],
        ],
        [p("What's this? It's a cat.", "这是什么？是一只猫。"), p("I like pandas.", "我喜欢熊猫。")],
        [tpl("What's this?", "这是什么？", "It's a {w}.")]),
      unit("numbers", "Numbers", "数字", "🔢",
        [
          ["one", "one", "一", "1️⃣", { accept: ["1", "won"] }],
          ["two", "two", "二", "2️⃣", { accept: ["2", "to", "too"] }],
          ["three", "three", "三", "3️⃣", { accept: ["3", "tree"] }],
          ["four", "four", "四", "4️⃣", { accept: ["4", "for"] }],
          ["five", "five", "五", "5️⃣", { accept: ["5"] }],
          ["six", "six", "六", "6️⃣", { accept: ["6", "sex", "sicks"] }],
          ["seven", "seven", "七", "7️⃣", { accept: ["7"] }],
          ["eight", "eight", "八", "8️⃣", { accept: ["8", "ate", "a"] }],
          ["nine", "nine", "九", "9️⃣", { accept: ["9", "night"] }],
          ["ten", "ten", "十", "🔟", { accept: ["10", "then", "tan"] }],
        ],
        [p("How old are you? I'm six.", "你几岁了？我六岁。"), p("How many? Ten!", "有多少？十个！")],
        [
          fixed("How old are you?", "你几岁了？", "🎂", ["I'm six.", "6️⃣"], [["It's red.", "🔴"], ["I'm a cat.", "🐱"]]),
          fixed("How many balloons?", "有几个气球？", "🎈🎈🎈🎈🎈🎈🎈", ["Seven!", "7️⃣"], [["Six!", "6️⃣"], ["Nine!", "9️⃣"]]),
          fixed("How many cakes?", "有几块蛋糕？", "🍰🍰🍰🍰🍰🍰🍰🍰", ["Eight!", "8️⃣"], [["Ten!", "🔟"], ["Five!", "5️⃣"]]),
          fixed("How many ducks?", "有几只鸭子？", "🦆🦆🦆🦆🦆🦆", ["Six!", "6️⃣"], [["Three!", "3️⃣"], ["Eight!", "8️⃣"]]),
        ]),
      unit("colours", "Colours", "颜色", "🎨",
        [
          ["red", "red", "红色", "🔴", { accept: ["read", "rad", "bread"] }],
          ["yellow", "yellow", "黄色", "🟡"],
          ["blue", "blue", "蓝色", "🔵", { accept: ["blew"] }],
          ["green", "green", "绿色", "🟢"],
          ["orange", "orange", "橙色", "🟠"],
          ["purple", "purple", "紫色", "🟣"],
          ["black", "black", "黑色", "⚫", { accept: ["back", "block"] }],
          ["white", "white", "白色", "⚪", { accept: ["wide", "why"] }],
        ],
        [p("What colour is it? It's red.", "它是什么颜色？红色。"), p("I like blue.", "我喜欢蓝色。")],
        [tpl("What colour is it?", "它是什么颜色？", "It's {w}.")]),
      unit("fruit", "Fruit", "水果", "🍓",
        [
          ["apple", "apple", "苹果", "🍎", fruitAudio("apple")],
          ["banana", "banana", "香蕉", "🍌", fruitAudio("banana")],
          ["orange", "orange", "橙子", "🍊", fruitAudio("orange")],
          ["pear", "pear", "梨", "🍐", { accept: ["pair", "pare", "bear"], ...fruitAudio("pear") }],
          ["grapes", "grapes", "葡萄", "🍇", { accept: ["grape"], ...fruitAudio("grapes") }],
          ["strawberry", "strawberry", "草莓", "🍓", { accept: ["strawberries"], ...fruitAudio("strawberry") }],
          ["peach", "peach", "桃子", "🍑", { accept: ["peaches", "pitch"] }],
          ["watermelon", "watermelon", "西瓜", "🍉"],
        ],
        [p("An apple, please.", "请给我一个苹果。"), p("I like bananas.", "我喜欢香蕉。")],
        [
          fixed("What would you like?", "你想要什么？", "🍎", ["An apple, please.", "🍎"], [["A banana, please.", "🍌"], ["A pear, please.", "🍐"]]),
          fixed("What would you like?", "你想要什么？", "🍇", ["Some grapes, please.", "🍇"], [["An orange, please.", "🍊"], ["A peach, please.", "🍑"]]),
          fixed("What would you like?", "你想要什么？", "🍓", ["A strawberry, please.", "🍓"], [["An apple, please.", "🍎"], ["A banana, please.", "🍌"]]),
          tpl("What's this?", "这是什么？", "It's a {w}.", ["banana", "pear", "peach", "watermelon"]),
        ]),
    ],
  },
  {
    id: "toyland",
    name: "Toy Land Island",
    zh: "玩具乐园岛",
    book: "一年级下册",
    emoji: "🧸",
    color: "#ff9f43",
    bg: "bg-toyland",
    monster: "sock",
    homeArea: "pond",
    units: [
      unit("classroom", "Classroom", "教室", "🏫",
        [
          ["door", "door", "门", "🚪"],
          ["window", "window", "窗户", "🪟"],
          ["chair", "chair", "椅子", "🪑"],
          ["teacher", "teacher", "老师", "🧑‍🏫"],
          ["light", "light", "灯", "💡", { accept: ["right", "lite"] }],
          ["clock", "clock", "钟", "🕒"],
        ],
        [p("Open the door, please.", "请开门。"), p("Close the window.", "关上窗户。")],
        [tpl("What's this?", "这是什么？", "It's a {w}.", ["door", "window", "chair", "clock"])]),
      unit("room", "My Room", "我的房间", "🛏️",
        [
          ["bed", "bed", "床", "🛏️", { accept: ["bad", "bet"] }],
          ["sofa", "sofa", "沙发", "🛋️"],
          ["tv", "TV", "电视", "📺", { say: "T V", accept: ["tv", "t v", "tvs"] }],
          ["box", "box", "盒子", "📦"],
          ["picture", "picture", "图画", "🖼️"],
          ["mirror", "mirror", "镜子", "🪞"],
        ],
        [p("Where is the cat? It's on the bed.", "猫在哪里？在床上。"), p("This is my room.", "这是我的房间。")],
        [tpl("Where is the cat?", "猫在哪里？", "It's on the {w}.", ["bed", "sofa", "box"])]),
      unit("toys", "Toys", "玩具", "🧸",
        [
          ["ball", "ball", "球", "⚽"],
          ["doll", "doll", "娃娃", "🪆", { accept: ["dull", "dog"] }],
          ["car", "car", "小汽车", "🚗"],
          ["kite", "kite", "风筝", "🪁"],
          ["teddy", "teddy bear", "泰迪熊", "🧸", { accept: ["teddy"] }],
          ["robot", "robot", "机器人", "🤖"],
          ["boat", "boat", "小船", "⛵"],
          ["plane", "plane", "飞机", "✈️", { accept: ["plain", "airplane"] }],
        ],
        [p("I have a ball.", "我有一个球。"), p("Do you have a kite? Yes, I do.", "你有风筝吗？是的，我有。")],
        [tpl("What do you have?", "你有什么？", "I have a {w}.")]),
      unit("food", "Food", "食物", "🍚",
        [
          ["rice", "rice", "米饭", "🍚", { accept: ["rise", "nice"] }],
          ["noodles", "noodles", "面条", "🍜", { accept: ["noodle"] }],
          ["egg", "egg", "鸡蛋", "🥚", { accept: ["eggs", "ag"] }],
          ["fish", "fish", "鱼", "🐟"],
          ["meat", "meat", "肉", "🍖", { accept: ["meet"] }],
          ["bread", "bread", "面包", "🍞"],
          ["cake", "cake", "蛋糕", "🍰"],
        ],
        [p("I like rice.", "我喜欢米饭。"), p("What do you like? I like noodles.", "你喜欢什么？我喜欢面条。")],
        [tpl("What do you like?", "你喜欢什么？", "I like {w}.")]),
      unit("drink", "Drinks", "饮料", "🥛",
        [
          ["water", "water", "水", "💧"],
          ["milk", "milk", "牛奶", "🥛"],
          ["juice", "juice", "果汁", "🧃", { accept: ["juices", "deuce"] }],
          ["tea", "tea", "茶", "🍵", { accept: ["t", "tee"] }],
          ["coffee", "coffee", "咖啡", "☕"],
        ],
        [p("I'm thirsty.", "我渴了。"), p("Some milk, please.", "请给我一些牛奶。")],
        [tpl("What would you like?", "你想喝什么？", "Some {w}, please.")]),
      unit("clothes", "Clothes", "衣服", "👕",
        [
          ["tshirt", "T-shirt", "T恤", "👕", { say: "T-shirt", accept: ["t-shirt", "t shirt", "tshirt", "shirt"] }],
          ["dress", "dress", "连衣裙", "👗"],
          ["coat", "coat", "外套", "🧥", { accept: ["coats", "goat"] }],
          ["hat", "hat", "帽子", "👒", { accept: ["hats", "head"] }],
          ["socks", "socks", "袜子", "🧦", { accept: ["sock", "sucks"] }],
          ["shoes", "shoes", "鞋子", "👟", { accept: ["shoe"] }],
          ["pants", "pants", "裤子", "👖"],
        ],
        [p("Put on your coat.", "穿上你的外套。"), p("I like this dress.", "我喜欢这条裙子。")],
        [tpl("What do you like?", "你喜欢什么？", "I like this {w}.", ["tshirt", "dress", "coat", "hat"])]),
    ],
  },
  {
    id: "village",
    name: "Happy Village Island",
    zh: "快乐小镇岛",
    book: "二年级上册",
    emoji: "🏡",
    color: "#54a0ff",
    bg: "bg-village",
    monster: "shroom",
    homeArea: "treehouse",
    units: [
      unit("family", "My Family", "我的家人", "👨‍👩‍👧",
        [
          ["father", "father", "爸爸", "👨", { accept: ["dad", "daddy", "farther"] }],
          ["mother", "mother", "妈妈", "👩", { accept: ["mom", "mum", "mommy"] }],
          ["brother", "brother", "哥哥/弟弟", "👦"],
          ["sister", "sister", "姐姐/妹妹", "👧"],
          ["grandpa", "grandpa", "爷爷/外公", "👴", { accept: ["grandfather", "grandpa's"] }],
          ["grandma", "grandma", "奶奶/外婆", "👵", { accept: ["grandmother", "grandma's"] }],
          ["baby", "baby", "宝宝", "👶"],
        ],
        [p("This is my father.", "这是我的爸爸。"), p("Who's she? She's my mother.", "她是谁？她是我妈妈。")],
        [tpl("Who's this?", "这是谁？", "This is my {w}.")]),
      unit("boysgirls", "Boys and Girls", "男孩和女孩", "🧒",
        [
          ["boy", "boy", "男孩", "👦", { accept: ["boys", "buoy"] }],
          ["girl", "girl", "女孩", "👧", { accept: ["girls", "go"] }],
          ["tall", "tall", "高的", "🦒", { accept: ["tool", "tell"] }],
          ["short", "short", "矮的", "🐁"],
          ["big", "big", "大的", "🐘", { accept: ["pig", "bag"] }],
          ["small", "small", "小的", "🐜"],
        ],
        [p("He is a boy. She is a girl.", "他是男孩。她是女孩。"), p("The giraffe is tall.", "长颈鹿很高。")],
        [
          fixed("Is the elephant big or small?", "大象是大的还是小的？", "🐘", ["It's big.", "🐘"], [["It's small.", "🐜"], ["It's short.", "🐁"]]),
          fixed("Is the giraffe tall or short?", "长颈鹿是高的还是矮的？", "🦒", ["It's tall.", "🦒"], [["It's short.", "🐁"], ["It's small.", "🐜"]]),
          fixed("Is he a boy or a girl?", "他是男孩还是女孩？", "👦", ["He is a boy.", "👦"], [["She is a girl.", "👧"], ["It's big.", "🐘"]]),
          fixed("Is she a boy or a girl?", "她是男孩还是女孩？", "👧", ["She is a girl.", "👧"], [["He is a boy.", "👦"], ["It's tall.", "🦒"]]),
        ]),
      unit("friends", "My Friends", "我的朋友", "🧑‍🤝‍🧑",
        [
          ["friend", "friend", "朋友", "🧑‍🤝‍🧑", { accept: ["friends", "fred"] }],
          ["happy", "happy", "开心的", "😄"],
          ["sad", "sad", "难过的", "😢", { accept: ["said", "sat"] }],
          ["angry", "angry", "生气的", "😠"],
          ["tired", "tired", "累的", "😴"],
          ["hungry", "hungry", "饿的", "😋", { accept: ["hungary"] }],
        ],
        [p("This is my friend.", "这是我的朋友。"), p("How are you? I'm happy.", "你好吗？我很开心。")],
        [tpl("How are you?", "你感觉怎么样？", "I'm {w}.", ["happy", "sad", "angry", "tired", "hungry"])]),
      unit("community", "In the Community", "在社区", "🏘️",
        [
          ["school", "school", "学校", "🏫"],
          ["hospital", "hospital", "医院", "🏥"],
          ["park", "park", "公园", "🏞️", { accept: ["pack", "bark"] }],
          ["shop", "shop", "商店", "🏪", { accept: ["shopping", "chop"] }],
          ["bank", "bank", "银行", "🏦"],
          ["cinema", "cinema", "电影院", "🎬"],
        ],
        [p("Where are you going?", "你要去哪里？"), p("I'm going to the park.", "我要去公园。")],
        [tpl("Where are you going?", "你要去哪里？", "I'm going to the {w}.")]),
      unit("park", "In the Park", "在公园", "🌳",
        [
          ["tree", "tree", "树", "🌳", { accept: ["three", "trees"] }],
          ["flower", "flower", "花", "🌸", { accept: ["flowers", "flour"] }],
          ["grass", "grass", "草", "🌿", { accept: ["glass"] }],
          ["slide", "slide", "滑梯", "🛝"],
          ["bike", "bike", "自行车", "🚲", { accept: ["bikes", "like"] }],
          ["butterfly", "butterfly", "蝴蝶", "🦋"],
          ["bee", "bee", "蜜蜂", "🐝", { accept: ["b", "be"] }],
        ],
        [p("I can see a butterfly.", "我能看见一只蝴蝶。"), p("Let's ride a bike.", "我们去骑自行车吧。")],
        [tpl("What can you see?", "你能看见什么？", "I can see a {w}.", ["tree", "flower", "slide", "bike", "butterfly", "bee"])]),
      unit("holidays", "Happy Holidays", "快乐节日", "🎉",
        [
          ["newyear", "New Year", "新年", "🎆", { accept: ["new year", "happy new year"] }],
          ["spring", "Spring Festival", "春节", "🧧", { accept: ["spring festival", "spring"] }],
          ["christmas", "Christmas", "圣诞节", "🎄"],
          ["birthday", "birthday", "生日", "🎂", { accept: ["happy birthday"] }],
          ["present", "present", "礼物", "🎁", { accept: ["presents", "gift"] }],
          ["mooncake", "mooncake", "月饼", "🥮", { accept: ["moon cake", "mooncakes"] }],
          ["dumplings", "dumplings", "饺子", "🥟", { accept: ["dumpling"] }],
        ],
        [p("Happy New Year!", "新年快乐！"), p("Happy birthday to you!", "祝你生日快乐！")],
        [
          fixed("Happy New Year!", "新年快乐！怎么回答？", "🎆", ["Happy New Year!", "🎆"], [["Happy birthday!", "🎂"], ["Good night!", "🌙"]]),
          fixed("Here's a present for you.", "这是送你的礼物。", "🎁", ["Thank you!", "🙏"], [["I'm sorry.", "🥺"], ["Goodbye!", "🙋"]]),
          fixed("Today is my birthday!", "今天是我的生日！", "🎂", ["Happy birthday!", "🎂"], [["Merry Christmas!", "🎄"], ["Good morning!", "🌞"]]),
          fixed("Merry Christmas!", "圣诞快乐！怎么回答？", "🎄", ["Merry Christmas!", "🎄"], [["Happy birthday!", "🎂"], ["Thank you!", "🙏"]]),
        ]),
    ],
  },
  {
    id: "sky",
    name: "Rainbow Sky Island",
    zh: "彩虹天空岛",
    book: "二年级下册",
    emoji: "🌈",
    color: "#a55eea",
    bg: "bg-sky",
    monster: "cloud",
    homeArea: "bridge",
    units: [
      unit("playtime", "Playtime", "游戏时间", "⚽",
        [
          ["football", "play football", "踢足球", "⚽", { accept: ["football", "soccer"] }],
          ["basketball", "play basketball", "打篮球", "🏀", { accept: ["basketball"] }],
          ["swim", "swim", "游泳", "🏊", { accept: ["swimming"] }],
          ["skate", "skate", "滑冰", "⛸️", { accept: ["skating", "skates"] }],
          ["sing", "sing", "唱歌", "🎤", { accept: ["singing", "sink"] }],
          ["draw", "draw", "画画", "🎨", { accept: ["drawing", "drew"] }],
        ],
        [p("Let's play football.", "我们去踢足球吧。"), p("I can swim.", "我会游泳。")],
        [tpl("What can you do?", "你会做什么？", "I can {w}.")]),
      unit("weather", "Weather", "天气", "🌦️",
        [
          ["sunny", "sunny", "晴朗的", "☀️", { accept: ["sun", "sonny"] }],
          ["rainy", "rainy", "下雨的", "🌧️", { accept: ["rain", "rainey"] }],
          ["cloudy", "cloudy", "多云的", "☁️", { accept: ["cloud"] }],
          ["windy", "windy", "刮风的", "🌬️", { accept: ["wendy", "wind"] }],
          ["snowy", "snowy", "下雪的", "❄️", { accept: ["snow"] }],
          ["hot", "hot", "热的", "🥵", { accept: ["hat", "hut"] }],
          ["cold", "cold", "冷的", "🥶", { accept: ["called", "code"] }],
        ],
        [p("What's the weather like?", "天气怎么样？"), p("It's sunny today.", "今天是晴天。")],
        [tpl("What's the weather like?", "天气怎么样？", "It's {w}.")]),
      unit("seasons", "Seasons", "季节", "🍂",
        [
          ["spring", "spring", "春天", "🌷"],
          ["summer", "summer", "夏天", "🏖️"],
          ["autumn", "autumn", "秋天", "🍁", { accept: ["fall", "autumns"] }],
          ["winter", "winter", "冬天", "☃️"],
          ["warm", "warm", "温暖的", "🌤️", { accept: ["worm"] }],
          ["cool", "cool", "凉爽的", "🍃"],
        ],
        [p("I like summer. I can swim.", "我喜欢夏天，我能游泳。"), p("Winter is cold.", "冬天很冷。")],
        [tpl("Which season do you like?", "你喜欢哪个季节？", "I like {w}.", ["spring", "summer", "autumn", "winter"])]),
      unit("time", "Time", "时间", "⏰",
        [
          ["seven", "seven o'clock", "七点", "🕖", { accept: ["seven", "7", "7 o'clock"] }],
          ["eight", "eight o'clock", "八点", "🕗", { accept: ["eight", "8", "8 o'clock"] }],
          ["twelve", "twelve o'clock", "十二点", "🕛", { accept: ["twelve", "12", "12 o'clock"] }],
          ["three", "three o'clock", "三点", "🕒", { accept: ["three", "3", "3 o'clock"] }],
          ["six", "six o'clock", "六点", "🕕", { accept: ["six", "6", "6 o'clock"] }],
          ["nine", "nine o'clock", "九点", "🕘", { accept: ["nine", "9", "9 o'clock"] }],
        ],
        [p("What time is it?", "现在几点了？"), p("It's seven o'clock.", "现在七点。")],
        [tpl("What time is it?", "现在几点了？", "It's {w}.")]),
      unit("myday", "My Day", "我的一天", "🌅",
        [
          ["getup", "get up", "起床", "⏰", { accept: ["getup", "get"] }],
          ["brush", "brush my teeth", "刷牙", "🪥", { accept: ["brush", "brush teeth"] }],
          ["breakfast", "eat breakfast", "吃早饭", "🥣", { accept: ["breakfast", "have breakfast"] }],
          ["school", "go to school", "去上学", "🏫", { accept: ["school"] }],
          ["homework", "do homework", "做作业", "📝", { accept: ["homework"] }],
          ["bed", "go to bed", "上床睡觉", "🛌", { accept: ["bed", "go to bad"] }],
        ],
        [p("I get up at seven o'clock.", "我七点起床。"), p("I go to bed at nine.", "我九点睡觉。")],
        [tpl("What do you do in the morning?", "你早上做什么？", "I {w}.", ["getup", "brush", "breakfast", "school"])]),
      unit("myweek", "My Week", "我的一周", "📅",
        [
          ["monday", "Monday", "星期一", "📅", { big: "Mon" }],
          ["tuesday", "Tuesday", "星期二", "📅", { big: "Tue" }],
          ["wednesday", "Wednesday", "星期三", "📅", { big: "Wed" }],
          ["thursday", "Thursday", "星期四", "📅", { big: "Thu" }],
          ["friday", "Friday", "星期五", "📅", { big: "Fri" }],
          ["saturday", "Saturday", "星期六", "📅", { big: "Sat" }],
          ["sunday", "Sunday", "星期日", "📅", { big: "Sun" }],
        ],
        [p("What day is it today?", "今天星期几？"), p("It's Monday.", "今天星期一。")],
        [tpl("What day is it today?", "今天星期几？", "It's {w}.")]),
    ],
  },
];

export const ALL_UNITS = ISLANDS.flatMap((i) => i.units.map((u) => ({ island: i, unit: u })));
export const WORD_INDEX = new Map(ISLANDS.flatMap((i) => i.units.flatMap((u) => u.words.map((w) => [w.id, w] as const))));

export function findUnit(unitId: string) {
  return ALL_UNITS.find((x) => x.unit.id === unitId);
}

/** 把对话模板展开成具体题目 */
export function buildDialogs(u: Unit): Dialog[] {
  const out: Dialog[] = [];
  for (const d of u.dialogs) {
    if (d.kind === "fixed") {
      out.push({
        q: d.q, qZh: d.qZh, show: d.show,
        answer: { text: d.a[0], emoji: d.a[1] },
        wrong: d.wrong.map(([text, emoji]) => ({ text, emoji })),
      });
      continue;
    }
    const pool = d.words ? u.words.filter((w) => d.words!.some((s) => w.id.endsWith("." + s))) : u.words;
    for (const w of pool) {
      const fill = (x: typeof w) => d.a.replace("{w}", x.en);
      const others = pool.filter((x) => x !== w);
      out.push({
        q: d.q, qZh: d.qZh, show: w.big ?? w.emoji,
        answer: { text: fill(w), emoji: w.big ?? w.emoji },
        wrong: others.slice(0, 6).map((x) => ({ text: fill(x), emoji: x.big ?? x.emoji })),
      });
    }
  }
  return out;
}
