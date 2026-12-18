import {
  edgeId,
  pointsFor,
  memories,
  type Memory,
  type Session,
  type Status,
  type Id,
  type Question,
  type Edge,
  type Concept,
} from "./session";
import { examView, recall, teachingView, isSkip } from "./studentView";
import { terms, localExam } from "./material";

import { sampleAssessment } from "./demo";
export function assess(n: Concept, reference: string) {
  const source = terms(reference),
    answer = terms(n.note),
    title = terms(n.label);
  const hits = [...source].filter((w) => answer.has(w) && !title.has(w)).length;
  const negated = (s: string) => /(?:^|\s)(?:not|never|нет|не)\s/i.test(s);
  const status: Status = !n.note
    ? "empty"
    : n.note.trim() === reference.trim()
      ? "solid"
      : (sampleAssessment(reference, n.note) ??
        (!hits
          ? "wrong"
          : hits >= 2 && negated(reference) === negated(n.note)
            ? "solid"
            : "partial"));
  return {
    ...n,
    status,
    feedback:
      status === "solid"
        ? "Alex recalled the main idea."
        : status === "empty"
          ? "This idea was skipped."
          : "Compare with the material — " + reference.slice(0, 160),
  };
}
export type Delta = {
  nodeUpdate: Memory | null;
  edgesToAdd: Edge[];
};
export function memorize(
  s: Session,
  input: string,
  detailLabel?: string,
): Delta {
  const id = s.currentNodeId;
  const previous = s.nodes.find((n) => n.id === id)!;
  const note = input.trim();
  const norm = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  if (isSkip(input) || !norm(note) || norm(note) === norm(previous.note))
    return { nodeUpdate: null, edgesToAdd: [] };
  const phrase = detailLabel?.trim();
  const start = note
    .split(/[.,!?;:]/)[0]
    .split(/\s+/)
    .slice(0, 4)
    .join(" ");
  const snippet = (
    phrase &&
    note.toLowerCase().includes(phrase.toLowerCase()) &&
    phrase.length <= 40
      ? phrase
      : start
  )
    .slice(0, 40)
    .replace(/[, ]+(?:and|or|into|in|for|to|the|of|и|на|для|что|или|в|с)$/i, "")
    .replace(/[.?!,]+$/, "");
  const nodeUpdate: Memory = previous.note
    ? { id: "f" + id.slice(1), parentId: id, label: snippet || "Detail", note }
    : { id, label: previous.label, note };
  const edgesToAdd: Edge[] = [];
  const mentions = (text: string, label: string) =>
    norm(label).length >= 3 &&
    (" " + norm(text) + " ").includes(" " + norm(label) + " ");
  for (const n of memories(s)) {
    const direct = mentions(note, n.label) || nodeUpdate.parentId === n.id;
    if (!direct && !mentions(n.note, nodeUpdate.label)) continue;
    edgesToAdd.push({
      id: edgeId(nodeUpdate.id, n.id),
      from: n.id,
      to: nodeUpdate.id,
      label: direct ? note : n.note,
    });
  }
  return { nodeUpdate, edgesToAdd };
}
export function turn(s: Session, input: string) {
  const view = teachingView(s, input);
  const clarify = view.canAsk && input.trim().split(/\s+/).length < 7;
  const phrase = input
    .trim()
    .slice(0, 60)
    .replace(/[.?!]+$/, "");
  const ru = /[а-яё]/i.test(input);
  const line = clarify
    ? ru
      ? "Когда ты говоришь «" +
        phrase +
        "», что именно ты имеешь в виду? Можешь привести пример?"
      : "When you say “" +
        phrase +
        "”, what would that look like in a simple example?"
    : ru
      ? "Хорошо, запомню."
      : "Okay. I’ll remember it that way.";
  return { view, delta: memorize(s, input), clarify, line };
}
export function teach(s: Session, input: string) {
  const { delta, clarify, line } = turn(s, input);
  return applyTurn(s, input, delta, clarify, line);
}
export function applyTurn(
  s: Session,
  input: string,
  delta: Delta,
  clarify: boolean,
  line: string,
) {
  const { nodeUpdate: added, edgesToAdd } = delta,
    id = s.currentNodeId;
  const next: Session = {
    ...s,
    transcript: [
      ...s.transcript,
      { role: "user", nodeId: id, text: input },
      { role: "student", nodeId: id, text: line },
    ],
  };
  if (added) {
    if (added.parentId) next.details = { ...s.details, [id]: added };
    else
      next.nodes = s.nodes.map((n) =>
        n.id === id ? { ...n, note: added.note } : n,
      );
    const known = new Set(memories(next).map((n) => n.id));
    const edges = new Map(s.edges.map((e) => [e.id, e]));
    for (const e of edgesToAdd) {
      if (
        e.from !== e.to &&
        known.has(e.from) &&
        known.has(e.to) &&
        edgeId(e.from, e.to) === e.id &&
        !edges.has(e.id)
      )
        edges.set(e.id, e);
    }
    next.edges = [...edges.values()];
  }
  if (added && clarify && !s.clarificationsUsed[id])
    next.clarificationsUsed = { ...s.clarificationsUsed, [id]: 1 };
  else {
    next.visited = [...s.visited, id];
    const upcoming = s.nodes[next.visited.length];
    if (upcoming) {
      next.currentNodeId = upcoming.id;
      next.transcript.push({
        role: "student",
        text: upcoming.ask,
        nodeId: upcoming.id,
      });
    }
  }
  return { next, view: teachingView(s, input), delta };
}
export function plan(s: Session): Question[] {
  return s.nodes.map((n) => ({
    questionId: "q-" + n.id,
    question: localExam(n.label, s.references[n.id]),
    targetNodeId: n.id,
  }));
}
export function answer(s: Session, q: Question) {
  const view = examView(s, q),
    studentAnswer = recall(view);
  const node = s.nodes.find((n) => n.id === q.targetNodeId)!;
  const { status, feedback } = assess(
    { ...node, note: view.note },
    s.references[node.id],
  );
  return {
    view,
    status,
    mark: {
      studentAnswer,
      points: pointsFor(status),
      professorComment: feedback,
    },
  };
}
