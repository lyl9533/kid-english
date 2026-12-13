type Result = { ok: true; alts: string[] } | { ok: false; error: string };

interface Recognition {
  lang: string;
  maxAlternatives: number;
  interimResults: boolean;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function recognitionApi() {
  if (typeof window === "undefined") return;
  const browser = window as Window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function canListen() {
  return Boolean(recognitionApi());
}

let consent = false;
let cancel: (() => void) | undefined;

export function setSpeechConsent(allowed: boolean) {
  consent = allowed;
  if (!allowed) cancel?.();
}

export function listenOnce({ lang = "en-US", timeoutMs = 5000 } = {}): Promise<Result> {
  if (!consent) return Promise.resolve({ ok: false, error: "not-allowed" });
  const Api = recognitionApi();
  if (!Api) return Promise.resolve({ ok: false, error: "unsupported" });
  cancel?.();
  return new Promise(resolve => {
    let done = false;
    let timer: ReturnType<typeof setTimeout>;
    function finish(result: Result) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancel = undefined;
      resolve(result);
    }
    try {
      const recognition = new Api();
      recognition.lang = lang;
      recognition.maxAlternatives = 5;
      recognition.interimResults = false;
      recognition.onresult = ({ results }) => {
        const alts = Array.from(results[0] ?? [], alt => alt.transcript);
        finish(alts.length ? { ok: true, alts } : { ok: false, error: "no-speech" });
      };
      recognition.onerror = ({ error }) => finish({ ok: false, error });
      recognition.onend = () => finish({ ok: false, error: "no-speech" });
      function abort(error: string) {
        finish({ ok: false, error });
        try { recognition.abort(); } catch { /* Already stopped. */ }
      }
      cancel = () => abort("aborted");
      timer = setTimeout(() => abort("timeout"), timeoutMs);
      recognition.start();
    } catch {
      finish({ ok: false, error: "not-allowed" });
    }
  });
}
