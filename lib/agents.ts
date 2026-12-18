import { z } from "zod";
import {
  grade,
  examInput,
  professorQuestions,
  outline,
  lessonInput,
} from "./canon";
import { respond, speak } from "./student";
import { edgeId, initial } from "./session";
import { turn, memorize } from "./scripted";
import { recall } from "./studentView";
const id = z.string().regex(/^n\d{1,4}$/);
const lesson = z.object({
  topic: z.string().min(1).max(100),
  nodes: z
    .array(
      z.object({
        id: z.string().regex(/^[nf]\d{1,4}$/),
        label: z.string().min(1).max(64),
        note: z.string().max(240),
      }),
    )
    .min(1)
    .max(1000)
    .refine((nodes) => new Set(nodes.map((n) => n.id)).size === nodes.length),
  currentNodeId: id,
  userText: z.string().trim().min(1).max(240),
  previousQuestion: z.string().max(200).optional(),
  clarificationsUsed: z.union([z.literal(0), z.literal(1)]),
});
const step = z.object({
  topic: z.string().max(100),
  targetNodeId: id,
  question: z.string().max(240),
  note: z.string().min(1).max(481),
  label: z.string().max(64),
  reference: z.string().max(6210),
});
const invalid = () =>
  Response.json({ error: "Invalid request" }, { status: 400 });
async function teachTurn(data: z.infer<typeof lesson>) {
  const {
    currentNodeId: id,
    userText,
    clarificationsUsed,
    previousQuestion,
  } = data;
  const s = initial();
  s.topic = data.topic;
  s.nodes = data.nodes
    .filter((n) => n.id === id || n.note)
    .map((n) => ({ ...n, ask: "" }));
  if (!s.nodes.some((n) => n.id === id)) return invalid();
  s.currentNodeId = id;
  s.clarificationsUsed[id] = clarificationsUsed;
  if (previousQuestion)
    s.transcript.push({ role: "student", nodeId: id, text: previousQuestion });
  const { view, clarify, line, delta: base } = turn(s, userText);
  const reply = await respond(view);
  const delta = reply?.detailLabel
    ? memorize(s, userText, reply.detailLabel)
    : base;
  const added = delta.nodeUpdate;
  if (added && reply) {
    const known = new Set(s.nodes.filter((n) => n.note).map((n) => n.id));
    for (const { from, to, quote } of reply.connections.slice(0, 2)) {
      const other = from === id ? to : to === id ? from : null;
      if (
        !other ||
        other === id ||
        !known.has(other) ||
        quote.trim().length < 5 ||
        !userText.includes(quote)
      )
        continue;
      const key = edgeId(added.id, other);
      if (!delta.edgesToAdd.some((e) => e.id === key))
        delta.edgesToAdd.push({
          id: key,
          from: other,
          to: added.id,
          label: quote,
        });
    }
  }
  return Response.json({
    ...delta,
    decision: (reply ? reply.kind === "clarify" : clarify)
      ? "clarify"
      : "advance",
    studentLine: reply?.line ?? line,
    view,
    spoken: reply ? "model" : "memory-fallback",
    graded: "pending",
  });
}
export function route(action: "lesson" | "teach" | "generate" | "step") {
  return async (req: Request) => {
    try {
      const data = await req.json();
      if (action === "lesson")
        return Response.json(await outline(lessonInput.parse(data)));
      if (action === "teach") return await teachTurn(lesson.parse(data));
      if (action === "generate")
        return Response.json(await professorQuestions(examInput.parse(data)));
      // Only the professor receives the reference, after the student's answer.
      const { reference, ...view } = step.parse(data);
      const reply = await speak(view);
      const studentAnswer = reply?.answer.trim() ?? recall(view);
      const assessment = await grade(view.question, reference, studentAnswer);
      return Response.json({
        view,
        studentAnswer,
        assessment,
        spoken: reply ? "model" : "memory-fallback",
      });
    } catch (err) {
      if (err instanceof z.ZodError || err instanceof SyntaxError)
        return invalid();
      return Response.json({ error: "Agent unavailable" }, { status: 503 });
    }
  };
}
