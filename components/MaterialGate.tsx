import { makeCourse } from "../lib/client";
import { readMaterial } from "../lib/files";
import { demoSize, quickDemo } from "../lib/demo";
import type { Course } from "../lib/session";
import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

function Clouds({ right }: { right: boolean }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={"cloud-bank " + (right ? "east" : "west")}
      exit={{ x: right ? "105%" : "-105%" }}
      transition={{ duration: reduced ? 0 : 0.95, ease: [0.62, 0, 0.24, 1] }}
    >
      <svg aria-hidden viewBox="0 0 760 900" preserveAspectRatio="none">
        <path
          fill="#fffdf3"
          d="M0 0H620C780 20 702 182 660 182Q831 242 692 375Q785 478 657 556Q774 688 620 737Q761 825 655 900H0Z"
        />
        <path
          fill="#c6ecff"
          d="M0 0H330C380 64 259 144 202 118Q161 201 78 193Q39 271 0 256ZM0 900V521Q133 472 144 634Q253 602 262 736Q411 652 427 787Q572 697 667 900Z"
        />
        <path
          fill="#8bd3f4"
          d="M0 0H165Q191 56 113 68Q60 142 0 122ZM0 900V763Q68 659 154 781Q262 743 324 858Q420 823 482 900Z"
        />
      </svg>
    </motion.div>
  );
}
export default function MaterialGate({
  start,
  live,
}: {
  live: boolean;
  start: (
    course: Course,
    backup: boolean,
    source: import("./Results").Source,
  ) => void;
}) {
  const [file, choose] = useState<File | null>(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const busy = !!progress;
  async function prepare() {
    setError("");
    setProgress("Reading material…");
    try {
      if (!file) {
        const { course, text } = quickDemo();
        start(course, false, { file: null, text });
        return;
      }
      const text = await readMaterial(file);
      const { course, backup } = await makeCourse(
        text,
        file?.name.replace(/\.[^.]+$/, "") || "Gradient Descent",
        live,
        setProgress,
      );
      start(course, backup, { file, text });
    } catch (e) {
      setError(
        e instanceof Error && e.message.length < 140
          ? e.message
          : "Could not read this file. Try a text version.",
      );
      setProgress("");
    }
  }
  const picker = useRef<HTMLInputElement>(null);
  return (
    <motion.main className="material-gate" exit={{ pointerEvents: "none" }}>
      <Clouds right={false} />
      <Clouds right />
      <motion.section
        className="choose"
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ duration: 0.22 }}
      >
        <svg
          aria-hidden
          viewBox="0 0 180 130"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="4"
          strokeLinecap="round"
        >
          <path
            fill="#f3a133"
            d="M26 112 18 30Q17 23 25 23H63L74 35H145Q151 35 151 43L155 112Z"
          />
          <g transform="rotate(10 100 50)">
            <rect x="55" y="10" width="79" height="94" rx="6" fill="white" />
            <path d="M68 26h34M68 37h50M68 48h38" />
          </g>
          <path
            fill="#ffda49"
            d="M27 116 34 61Q34 55 42 55H160Q167 55 164 65L154 117Q153 122 146 122H33Q26 122 27 116Z"
          />
          <path
            fill="#ff8851"
            d="M98 68 104 80 118 82 107 92 109 106 96 99 83 105 86 91 76 81 91 80Z"
          />
          <path d="M9 49 1 43M154 24l9-10M161 36l13-4" />
        </svg>
        <h1>Choose your material</h1>
        <input
          hidden
          ref={picker}
          type="file"
          accept=".txt,.md,.markdown,.docx,.pdf"
          onChange={(e) => {
            choose(e.target.files?.[0] ?? null);
            setError("");
            e.target.value = "";
          }}
        />
        <button
          disabled={busy}
          className="file-pick"
          onClick={() => picker.current?.click()}
        >
          <span aria-hidden>＋</span>
          {file?.name || "Choose a file"}
        </button>
        <p>
          {!file
            ? "TXT · Markdown · DOCX · PDF"
            : live
              ? "Saved in this browser until reset. Starting sends text to the AI provider."
              : "Saved in this browser until reset."}
        </p>
        {error && <p role="alert">{error}</p>}
        {file ? (
          <button
            disabled={busy}
            className="skip"
            onClick={() => {
              choose(null);
              setError("");
            }}
          >
            Use the sample instead
          </button>
        ) : (
          <div className="or">or</div>
        )}
        <button
          className="primary"
          disabled={busy}
          onClick={prepare}
          aria-live="polite"
        >
          {progress || (file ? "Start lesson" : "Start quick demo")}{" "}
          <span aria-hidden>→</span>
        </button>
        {!file && (
          <small>
            Gradient Descent · {demoSize} ideas · {demoSize} exam questions
          </small>
        )}
      </motion.section>
    </motion.main>
  );
}
