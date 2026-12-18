import { pointsFor } from "./session";
import { isSkip, teachingView } from "./studentView";
import type { Question, Session, Status } from "./session";
import { applyTurn, type Delta, teach, answer, plan, assess } from "./scripted";
import { assemble, passages, localOutline, type Outline } from "./material";

type Trace = { spoken: string; graded: string };
async function post<T>(
  path: string,
  data: unknown,
  timeout = 15500,
): Promise<T | null> {
  try {
    const response = await fetch("/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(timeout),
    });
    if (response.ok) return await response.json();
  } catch {
    /* The same lesson can continue locally when the provider is unavailable. */
  }
  return null;
}
export async function makeCourse(
  text: string,
  title: string,
  live: boolean,
  progress: (value: string) => void,
) {
  const rows = passages(text);
  if (!rows.length) throw new Error("No lesson text found.");
  if (rows.length > 350)
    throw new Error(
      "Please split these notes into smaller files (up to 350 passages each).",
    );
  const batches: { parts: string[]; outline: Outline }[] = [];
  let backup = false;
  for (let i = 0; i < rows.length; i += 10) {
    const parts = rows.slice(i, i + 10);
    progress(
      "Planning the lesson · " +
        (i / 10 + 1) +
        " / " +
        Math.ceil(rows.length / 10),
    );
    const prior = batches
      .flatMap((b) => b.outline.ideas.map((n) => n.label))
      .slice(-40);
    const result = live
      ? await post<Outline>("lesson", { parts, prior }, 38000)
      : null;
    if (!result) backup = true;
    batches.push({
      parts,
      outline: result ?? localOutline(parts, title.slice(0, 100)),
    });
  }
  return { course: assemble(batches), backup };
}
export async function lesson(s: Session, input: string, live: boolean) {
  if (isSkip(input))
    return { ...teach(s, input), trace: { spoken: "skip", graded: "pending" } };
  if (live) {
    const result = await post<
      Delta & Trace & { decision: string; studentLine: string }
    >("teach", {
      ...teachingView(s, input),
      clarificationsUsed: s.clarificationsUsed[s.currentNodeId],
    });
    if (result) {
      const { nodeUpdate, edgesToAdd, decision, studentLine, spoken, graded } =
        result;
      return {
        ...applyTurn(
          s,
          input,
          { nodeUpdate, edgesToAdd },
          decision === "clarify",
          studentLine,
        ),
        trace: { spoken, graded },
      };
    }
  }
  return {
    ...teach(s, input),
    trace: { spoken: "memory-fallback", graded: "pending" },
  };
}
export async function questions(s: Session, live: boolean) {
  const questions = plan(s);
  let backup = false;
  if (live) {
    for (let i = 0; i < s.nodes.length; i += 10) {
      const items = s.nodes.slice(i, i + 10).map(({ id, label }) => ({
        id,
        label,
        reference: s.references[id],
        avoid: s.transcript
          .filter(
            (t) =>
              t.role === "student" && t.nodeId === id && /[?？]/.test(t.text),
          )
          .map((t) => t.text)
          .slice(0, 2),
      }));
      const result = await post<{
        questions: { id: string; question: string }[];
      }>("exam/generate", { items }, 28000);
      for (const q of questions.slice(i, i + 10)) {
        const item = result?.questions.find((n) => n.id === q.targetNodeId);
        if (item) q.question = item.question;
        else backup = true;
      }
    }
  }
  return { questions, backup };
}
export async function examAnswer(s: Session, q: Question, live: boolean) {
  const local = answer(s, q);
  if (!local.view.note)
    return { ...local, trace: { spoken: "unknown", graded: "empty" } };
  const result = live
    ? await post<{
        studentAnswer: string;
        spoken: string;
        assessment: { status: Status; feedback: string } | null;
      }>(
        "exam/step",
        { ...local.view, reference: s.references[q.targetNodeId] },
        39000,
      )
    : null;
  const studentAnswer = result?.studentAnswer ?? local.mark.studentAnswer;
  const assessment =
    result?.assessment ??
    assess(
      { ...s.nodes.find((n) => n.id === q.targetNodeId)!, note: studentAnswer },
      s.references[q.targetNodeId],
    );
  const status = assessment.status;
  return {
    view: local.view,
    status,
    mark: {
      studentAnswer,
      points: pointsFor(status),
      professorComment: assessment.feedback,
    },
    trace: {
      spoken: result?.spoken ?? "memory-fallback",
      graded: result?.assessment ? "professor" : "fallback",
    },
  };
}
