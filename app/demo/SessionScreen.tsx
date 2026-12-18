"use client";
import Link from "next/link";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  initial,
  memories,
  reaction,
  scoreExam,
  type Session,
  type Course,
} from "../../lib/session";
import { lesson, questions, examAnswer } from "../../lib/client";
import { demoReplies } from "../../lib/demo";
import { restore, persist, draftKey } from "../../lib/progress";
import Results, { type Source } from "../../components/Results";
import Voice from "../../components/Voice";
import Student from "../../components/Student";
import MaterialGate from "../../components/MaterialGate";
import { AnimatePresence } from "framer-motion";
import Brain from "../../components/Brain";

const headlines = {
  hammer: "Minion did not pass",
  shy: "Minion scraped by",
  calm: "Minion passed",
  celebrate: "Minion nailed it",
};
export default function SessionScreen({ live }: { live: boolean }) {
  const [trace, setTrace] = useState({ spoken: "—", graded: "—" });
  const [backup, warn] = useState(false);
  const [reveal, setReveal] = useState(false);

  function record(value: typeof trace) {
    setTrace(value);
    if (value.spoken === "memory-fallback" || value.graded === "fallback")
      warn(true);
  }
  const [s, set] = useState(() => initial()),
    [draft, write] = useState(""),
    [busy, lock] = useState(false);
  const [paused, pause] = useState(false),
    [index, select] = useState(0),
    [debug, toggle] = useState(false);
  const [view, show] = useState<unknown>(null),
    [delta, remember] = useState<unknown>(null);
  const remaining = useRef(1200);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (
      s.transcript.length > 1 &&
      window.matchMedia("(min-width: 981px)").matches
    )
      inputRef.current?.focus({ preventScroll: true });
  }, [s.transcript.length]);
  const exam = s.phase === "EXAM",
    q = exam ? s.exam[index] : undefined;
  const count = s.visited.length,
    done = count === s.nodes.length,
    clarifying = s.clarificationsUsed[s.currentNodeId] && !done;
  const replies =
    s.demo && s.phase === "TEACHING" && !done
      ? demoReplies(
          s.references[s.currentNodeId],
          s.nodes[count].label,
          !!clarifying,
        )
      : undefined;
  const notes = useMemo(() => memories(s), [s.nodes, s.details]);
  const [picked, pick] = useState<string>();
  const current = notes.find((n) => n.id === picked) ?? notes.at(-1);
  const skipped =
    s.transcript.findLast((t) => t.role === "user")?.text === "skip";
  const mode =
    s.finalScorePercent !== null
      ? reaction(s.finalScorePercent)
      : busy
        ? "listening"
        : exam && !q?.studentAnswer
          ? "thinking"
          : s.phase === "TEACHING" && !draft && !done
            ? "asking"
            : "idle";
  const [source, save] = useState<Source>();
  const [recording, listen] = useState(false);
  const [ready, loaded] = useState(false),
    [storageError, failed] = useState(false);

  useEffect(() => {
    let active = true;
    restore()
      .then((data) => {
        if (!active || !data) return;
        set(data.s);
        save(data.source);
        select(data.index);
        warn(data.backup);
        pause(data.s.phase === "EXAM");
        const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? "null");
        if (
          draft?.turn === data.s.transcript.length &&
          draft.topic === data.s.topic
        )
          write(draft.text);
      })
      .catch(() => failed(true))
      .finally(() => {
        if (active) loaded(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || !source) return;
    persist({ source, s, index, backup }).catch(() => failed(true));
  }, [ready, source, s, index, backup]);
  useEffect(() => {
    if (!ready) return;
    try {
      if (draft)
        sessionStorage.setItem(
          draftKey,
          JSON.stringify({
            turn: s.transcript.length,
            topic: s.topic,
            text: draft,
          }),
        );
      else sessionStorage.removeItem(draftKey);
    } catch {
      failed(true);
    }
  }, [ready, draft, s.transcript.length, s.topic]);
  function start(course: Course, backup: boolean, material: Source) {
    save(material);
    set(initial(course));
    warn(backup);
  }
  const revision = useRef(0);
  const target = q?.targetNodeId ?? s.currentNodeId;
  async function send(input = draft.trim()) {
    const version = revision.current;
    lock(true);
    const res = await lesson(s, input, live);
    if (version !== revision.current) return;
    pick(undefined);
    set(res.next);
    show(res.view);
    remember(res.delta);
    record(res.trace);
    write("");
    lock(false);
  }
  async function beginExam() {
    const version = revision.current;
    lock(true);
    const res = await questions(s, live);
    if (version !== revision.current) return;
    if (res.backup) warn(true);
    pick(undefined);
    set({ ...s, phase: "EXAM", exam: res.questions });
    lock(false);
  }
  async function advance() {
    if (!q || busy) return;
    if (!q.studentAnswer) {
      const version = revision.current;
      lock(true);
      const { view, mark, trace, status } = await examAnswer(s, q, live);
      if (version !== revision.current) return;
      record(trace);
      lock(false);
      show(view);
      set({
        ...s,
        nodes: s.nodes.map((n) =>
          n.id === q.targetNodeId ? { ...n, status } : n,
        ),
        exam: s.exam.map((item, i) =>
          index === i ? { ...item, ...mark } : item,
        ),
      });
      remaining.current = Math.min(
        14000,
        Math.max(
          4000,
          (mark.studentAnswer.length + mark.professorComment.length) * 40,
        ),
      );
    } else if (index + 1 < s.exam.length) {
      remaining.current = 1200;
      select(index + 1);
    } else {
      set({
        ...s,
        phase: "RESULT",
        finalScorePercent: scoreExam(s.exam),
      });
    }
  }
  useEffect(() => {
    if (!q || paused || busy) return;
    const started = performance.now(),
      duration = remaining.current;
    const timer = setTimeout(advance, duration);
    return () => {
      clearTimeout(timer);
      if (remaining.current === duration)
        remaining.current = Math.max(
          0,
          duration - (performance.now() - started),
        );
    };
  }, [q, paused, busy]);
  function reset() {
    revision.current++;
    lock(false);
    listen(false);
    persist().catch(() => failed(true));
    save(undefined);
    set(initial());
    pick(undefined);
    write("");
    warn(false);
    setTrace({ spoken: "—", graded: "—" });
    setReveal(false);
    select(0);
    pause(false);
    remaining.current = 1200;
    show(null);
    remember(null);
    toggle(false);
  }
  if (!ready) return null;
  const setup = s.phase === "SETUP";
  const title = exam
    ? "Professor → Minion"
    : s.phase === "RESULT"
      ? "Report card"
      : done
        ? "Lesson complete"
        : clarifying
          ? "Follow-up"
          : "Minion asks";
  return (
    <>
      <AnimatePresence>
        {setup && <MaterialGate key="material" live={live} start={start} />}
      </AnimatePresence>
      {!setup && (
        <main className={"demo phase-" + s.phase}>
          <header className="flex items-center justify-between">
            <Link href="/">NotATutor</Link>
            <div className="tools">
              <Link
                className="home-link"
                href="/"
                title="End lesson and go home"
              >
                ← Home
              </Link>
              <span className="connection">
                {live
                  ? backup
                    ? "Local fallback"
                    : "Live AI"
                  : "Offline demo"}
              </span>
              <button
                className="debug"
                onClick={() => {
                  toggle(!debug);
                  setReveal(false);
                }}
              >
                Agent debug
              </button>
            </div>
          </header>
          {storageError && (
            <p role="alert">
              Browser storage unavailable. Changes may not survive a reload.
            </p>
          )}
          <div className={replies ? "classroom with-replies" : "classroom"}>
            <Brain
              key={"session-" + revision.current}
              s={s}
              q={q}
              notes={notes}
              focus={current?.id}
              pick={pick}
            />
            <div className="dialogue" key={"student-" + s.phase}>
              <Student mode={mode} score={s.finalScorePercent} />
              <div
                className="speech"
                key={q?.questionId ?? current?.id ?? "intro"}
                aria-live="polite"
              >
                {exam ? (
                  <>
                    <small>Minion · Answering the professor</small>
                    <h2>{q?.studentAnswer ?? "Let me think…"}</h2>
                  </>
                ) : s.phase === "RESULT" && !picked ? (
                  <>
                    <small>Exam over</small>
                    <h2>{headlines[reaction(s.finalScorePercent!)]}</h2>
                  </>
                ) : skipped && !picked && !done ? (
                  <>
                    <small>Minion · Skipped</small>
                    <h2>Let’s move on. My notes haven’t changed.</h2>
                  </>
                ) : current ? (
                  <>
                    <small>
                      {current.parentId
                        ? "From your follow-up"
                        : "What I remember"}{" "}
                      · {current.label}
                    </small>
                    <h2 className="recall">“{current.note}”</h2>
                  </>
                ) : (
                  <>
                    <small>Minion · Your student</small>
                    <h2>
                      {done
                        ? "I’ll have to say I don’t know."
                        : "You teach me. Later, the professor will test me on what I remember."}
                    </h2>
                  </>
                )}
              </div>
            </div>
            <section className="card panel" key={s.phase}>
              <div className="panel-title">
                <span className="tag">{title}</span>
                <b title={s.topic}>{s.topic}</b>
                {q && (
                  <small>
                    Question {index + 1} of {s.exam.length}
                  </small>
                )}
                {s.phase === "TEACHING" && !done && (
                  <small>
                    Idea {count + 1} of {s.nodes.length}
                  </small>
                )}
              </div>
              <div className="content" key={q?.questionId}>
                {s.phase === "TEACHING" && (
                  <>
                    <progress
                      className="lesson-progress"
                      aria-label="Lesson progress"
                      value={count}
                      max={s.nodes.length}
                    />
                    {done ? (
                      <div className="ready">
                        <h2>Ready for Minion’s exam?</h2>
                        <p>
                          The professor will ask Minion new questions. Minion
                          can only use your explanations. A correct idea earns 1
                          point, a partial answer earns ½.
                        </p>
                        <button
                          disabled={busy}
                          className="primary"
                          onClick={beginExam}
                        >
                          {busy ? "Preparing the exam…" : "Send to the exam"}
                        </button>
                      </div>
                    ) : (
                      <>
                        <h2
                          className="idea"
                          lang={
                            /[а-яё]/i.test(s.transcript.at(-1)?.text ?? "")
                              ? "ru"
                              : undefined
                          }
                          aria-live="polite"
                          key={s.transcript.length}
                        >
                          {s.transcript.at(-1)?.text}
                        </h2>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!busy && !recording && draft.trim())
                              void send();
                          }}
                        >
                          <div className="dictate">
                            <textarea
                              readOnly={recording}
                              rows={2}
                              key={s.transcript.length}
                              ref={inputRef}
                              disabled={busy}
                              placeholder={
                                clarifying
                                  ? "Answer Minion’s question…"
                                  : "Explain it to Minion in your own words…"
                              }
                              aria-label="Your explanation"
                              value={draft}
                              maxLength={240}
                              onKeyDown={(e) => {
                                if (
                                  e.key === "Enter" &&
                                  (e.metaKey || e.ctrlKey)
                                )
                                  e.currentTarget.form?.requestSubmit();
                              }}
                              onChange={(e) => write(e.target.value)}
                            />
                            <Voice
                              key={"session-" + revision.current}
                              draft={draft}
                              write={write}
                              disabled={busy}
                              active={recording}
                              setActive={listen}
                            />
                          </div>
                          <div className="actions">
                            <button
                              type="button"
                              className="skip"
                              disabled={busy || recording}
                              onClick={() => send("skip")}
                            >
                              {clarifying ? "Skip follow-up" : "Skip this idea"}
                            </button>
                            <small>{draft.length}/240</small>
                            <button
                              className="primary"
                              disabled={recording || busy || !draft.trim()}
                            >
                              {busy ? "Listening…" : "Send"}{" "}
                              <span aria-hidden>➜</span>
                            </button>
                          </div>
                        </form>
                      </>
                    )}
                  </>
                )}
                {q && (
                  <div
                    className="exam-slip"
                    key={q.questionId}
                    aria-live="polite"
                  >
                    <h2>{q.question}</h2>
                    {q.studentAnswer ? (
                      <div className="row">
                        <b
                          className={
                            q.points === 1
                              ? "pass"
                              : q.points === 0.5
                                ? "half"
                                : "fail"
                          }
                        >
                          {q.points} / 1
                        </b>
                        <p>
                          <b>Professor</b> · {q.professorComment}
                        </p>
                      </div>
                    ) : (
                      <p>Minion is thinking…</p>
                    )}
                  </div>
                )}
                {s.phase === "RESULT" && (
                  <Results source={source!} s={s} reset={reset} />
                )}
              </div>
              {q && (
                <div className="exam-nav">
                  <button onClick={() => pause(!paused)}>
                    {paused ? "Resume" : "Pause"}
                  </button>
                  <button disabled={busy} className="primary" onClick={advance}>
                    Next
                  </button>
                </div>
              )}
            </section>
            {replies && (
              <section className="quick" aria-label="Demo quick replies">
                <div>
                  <b>Demo replies</b>
                  <small>
                    {draft.trim()
                      ? "Clear your draft to use a reply"
                      : "Tap to send · One has a mistake"}
                  </small>
                </div>
                {replies.map((reply, i) => (
                  <button
                    type="button"
                    key={reply}
                    disabled={recording || busy || !!draft.trim()}
                    onClick={() => send(reply)}
                  >
                    <span aria-hidden>{i ? "B" : "A"}</span>
                    {reply}
                  </button>
                ))}
              </section>
            )}
          </div>
          {debug && (
            <aside className="card">
              <button className="float-right" onClick={() => toggle(false)}>
                Close
              </button>
              <h3>Agent debug</h3>
              <p>
                {s.phase} · {q?.targetNodeId ?? s.currentNodeId} ·
                Clarifications{" "}
                {s.clarificationsUsed[q?.targetNodeId ?? s.currentNodeId]}
              </p>
              <p>
                {live ? "Live AI" : "Offline simulation"} · spoken:{" "}
                {trace.spoken} · graded: {trace.graded}
              </p>
              <p>Source shared with Minion: no</p>
              <h4>Student view</h4>
              <pre>{JSON.stringify(view, null, 2)}</pre>
              <h4>Last memory update</h4>
              <pre>{JSON.stringify(delta, null, 2)}</pre>
              {s.phase !== "TEACHING" && (
                <button onClick={() => setReveal(!reveal)}>
                  {reveal ? "Hide source" : "Reveal source"}
                </button>
              )}
              {reveal && <pre>{s.references[target]}</pre>}
            </aside>
          )}
        </main>
      )}
    </>
  );
}
