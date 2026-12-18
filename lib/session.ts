export type Id = string;
export type Status = "empty" | "partial" | "solid" | "wrong";
export type Concept = {
  id: Id;
  label: string;
  ask: string;
  note: string;
  status?: Status;
  feedback?: string;
};
export type Memory = Pick<Concept, "id" | "label" | "note"> & { parentId?: Id };
export type Edge = { id: string; from: Id; to: Id; label: string };
export type Question = {
  questionId: string;
  question: string;
  targetNodeId: Id;
};
export type Answer = {
  studentAnswer: string;
  points: number;
  professorComment: string;
};
export type Course = {
  demo?: boolean;
  topic: string;
  nodes: Concept[];
  references: Record<Id, string>;
};
export function initial(course?: Course) {
  const first = course?.nodes[0];
  return {
    demo: course?.demo ?? false,
    topic: course?.topic ?? "",
    phase: (first ? "TEACHING" : "SETUP") as
      "SETUP" | "TEACHING" | "EXAM" | "RESULT",
    currentNodeId: first?.id ?? "",
    clarificationsUsed: Object.fromEntries(
      (course?.nodes ?? []).map((n) => [n.id, 0]),
    ),
    visited: [] as Id[],
    nodes: course?.nodes ?? [],
    references: course?.references ?? {},
    details: {} as Record<Id, Memory>,
    edges: [] as Edge[],
    transcript: (first
      ? [{ role: "student", nodeId: first.id, text: first.ask }]
      : []) as { role: "user" | "student"; text: string; nodeId: Id }[],
    exam: [] as (Question & Partial<Answer>)[],
    finalScorePercent: null as number | null,
  };
}
export type Session = ReturnType<typeof initial>;
export function reaction(score: number) {
  return score < 50
    ? "hammer"
    : score < 70
      ? "shy"
      : score < 86
        ? "calm"
        : "celebrate";
}
export function edgeId(a: Id, b: Id) {
  return [a, b].sort().join("-");
}

// Only answers create memories. A supplementary note belongs to its original
// topic for examination but has its own identity and position on the map.
export function memories(s: Session): Memory[] {
  return s.nodes.flatMap(({ id, label, note }) =>
    note
      ? [{ id, label, note }, ...(s.details[id] ? [s.details[id]] : [])]
      : [],
  );
}
export function fullNote(s: Session, n: Concept) {
  return [n.note, s.details[n.id]?.note].filter(Boolean).join(" ");
}

export function pointsFor(status: Status) {
  return status === "solid" ? 1 : status === "partial" ? 0.5 : 0;
}
export function scoreExam(exam: Pick<Partial<Answer>, "points">[]) {
  return Math.round(
    (100 * exam.reduce((sum, item) => sum + (item.points ?? 0), 0)) /
      exam.length,
  );
}
