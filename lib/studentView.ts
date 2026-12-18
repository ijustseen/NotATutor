import { fullNote, memories, type Session, type Question } from "./session";
export const isSkip = (input: string) =>
  /^(?:skip|i don.t know|no idea|не знаю|пропустить)[.!?]*$/i.test(
    input.trim(),
  );

export function teachingView(s: Session, userText: string) {
  const { id, label, note } = s.nodes.find((n) => n.id === s.currentNodeId)!;
  return {
    topic: s.topic,
    nodes: [...memories(s).filter((n) => n.id !== id), { id, label, note }],
    currentNodeId: id,
    userText,
    canAsk: !s.clarificationsUsed[id] && !isSkip(userText),
    previousQuestion: s.transcript.findLast(
      (t) => t.role === "student" && t.nodeId === id,
    )?.text,
  };
}
export function examView(s: Session, q: Question) {
  const target = s.nodes.find((n) => n.id === q.targetNodeId)!;
  return {
    topic: s.topic,
    label: target.label,
    note: fullNote(s, target),
    question: q.question,
    targetNodeId: q.targetNodeId,
  };
}
export function recall(view: ReturnType<typeof examView>) {
  return (
    view.note ||
    (/[а-яё]/i.test(view.question)
      ? "Не знаю, мне это не объясняли."
      : "I don’t know. I wasn’t taught this.")
  );
}
