import { useEffect, useRef, useState } from "react";
type Recognition = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
};
type Engine = new () => Recognition;
export default function Voice({
  draft,
  write,
  disabled,
  active,
  setActive,
}: {
  draft: string;
  write: (text: string) => void;
  disabled: boolean;
  active: boolean;
  setActive: (v: boolean) => void;
}) {
  const ref = useRef<Recognition | null>(null);
  const [message, tell] = useState("");
  const [lang, change] = useState(() =>
    navigator.language.startsWith("ru") ? "ru-RU" : "en-US",
  );
  useEffect(
    () => () => {
      const r = ref.current;
      ref.current = null;
      r?.abort();
    },
    [],
  );
  function toggle() {
    if (ref.current) {
      ref.current.stop();
      return;
    }
    const api = window as Window & {
      SpeechRecognition?: Engine;
      webkitSpeechRecognition?: Engine;
    };
    const Engine = api.SpeechRecognition ?? api.webkitSpeechRecognition;
    if (!Engine)
      return tell("Dictation unavailable in this browser. You can still type.");
    try {
      const r = new Engine();
      ref.current = r;
      r.lang = lang;
      r.onresult = (e) => {
        if (ref.current !== r) return;
        const text = [
          draft.trim(),
          Array.from(e.results, (x) => x[0].transcript).join(" "),
        ]
          .join(" ")
          .trim();
        write(text.slice(0, 240));
        tell(text.length > 240 ? "Only the first 240 characters fit." : "");
      };
      r.onerror = (e) => {
        if (ref.current === r)
          tell(
            e.error === "not-allowed"
              ? "Allow microphone access in browser settings."
              : "Couldn’t hear you. Check the microphone and connection.",
          );
      };
      r.onend = () => {
        if (ref.current === r) {
          ref.current = null;
          setActive(false);
        }
      };
      tell("");
      setActive(true);
      r.start();
    } catch {
      ref.current = null;
      setActive(false);
      tell("Couldn’t start dictation. Please try again.");
    }
  }
  return (
    <>
      <div className="voice">
        <select
          aria-label="Dictation language"
          disabled={active || disabled}
          value={lang}
          onChange={(e) => change(e.target.value)}
        >
          <option value="ru-RU">RU</option>
          <option value="en-US">EN</option>
        </select>
        <button
          type="button"
          aria-label={active ? "Stop dictation" : "Dictate answer"}
          aria-pressed={active}
          title={
            active
              ? "Stop dictation"
              : "Dictate answer · Your browser may process audio online"
          }
          disabled={disabled || (!active && draft.length >= 240)}
          onClick={toggle}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            {active ? (
              <rect x="5" y="5" width="14" height="14" fill="currentColor" />
            ) : (
              <>
                <rect x="9" y="2" width="6" height="13" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
              </>
            )}
          </svg>
        </button>
      </div>
      <small role="status">{message || (active ? "Listening…" : "")}</small>
    </>
  );
}
