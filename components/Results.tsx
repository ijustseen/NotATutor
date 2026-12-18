import { useState, useEffect, useRef } from "react";
import type { Session } from "../lib/session";
export type Source = { file: File | null; text: string };
const demoUrl = "https://not-a-tutor.vercel.app/demo";
const labels = {
  solid: "✓ Correct",
  partial: "½ Partial",
  wrong: "× Incorrect",
  empty: "– Skipped",
};
export default function Results({
  s,
  reset,
  source,
}: {
  s: Session;
  reset: () => void;
  source: Source;
}) {
  const qr = useRef<HTMLDialogElement>(null);
  const reader = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const link = URL.createObjectURL(
      source.file ?? new Blob([source.text], { type: "text/plain" }),
    );
    setUrl(link);
    return () => URL.revokeObjectURL(link);
  }, [source]);
  const name = source.file?.name ?? "Gradient Descent.txt";
  return (
    <>
      <div className="summary">
        <h2>Final score</h2>
        <strong className="score">{s.finalScorePercent}%</strong>
      </div>
      <div className="totals">
        {Object.entries(labels).map(([key, title]) => {
          const count = s.nodes.filter((n) => n.status === key).length;
          return (
            count > 0 && (
              <span key={key} className={key}>
                {title} · {count}
              </span>
            )
          );
        })}
      </div>
      <div className="report-actions">
        <button className="primary" onClick={reset}>
          Try again
        </button>
        <button onClick={() => reader.current?.showModal()}>
          View material
        </button>
        <button className="qr-trigger" onClick={() => qr.current?.showModal()}>
          Show QR code
        </button>
      </div>
      <dialog ref={qr} className="qr-modal" aria-labelledby="share-title">
        <h2 id="share-title">Try NotATutor</h2>
        <p>Scan to start your own lesson</p>
        <img src="/demo-qr.png" alt="QR code for the NotATutor demo" />
        <a href={demoUrl} target="_blank" rel="noopener noreferrer">
          not-a-tutor.vercel.app/demo
        </a>
        <button onClick={() => qr.current?.close()}>Close QR code</button>
      </dialog>
      <dialog ref={reader} className="reader">
        <div>
          <button onClick={() => reader.current?.close()}>← Report</button>
          <a href={url} download={name}>
            Download original
          </a>
        </div>
        <h2>{name}</h2>
        <article>{source.text}</article>
      </dialog>
      {s.exam.map((q) => {
        const n = s.nodes.find((n) => n.id === q.targetNodeId)!;
        return (
          <article key={q.questionId} className={"marked " + n.status}>
            <div>
              <b>{n.label}</b>
              <small>
                {labels[n.status!]} · {q.points}/1
              </small>
            </div>
            <h4>{q.question}</h4>
            <p>“{q.studentAnswer}”</p>
            <footer>
              <b>Professor</b> · {q.professorComment}
            </footer>
            <details>
              <summary>Compare with source</summary>
              {s.references[n.id]}
            </details>
          </article>
        );
      })}
    </>
  );
}
