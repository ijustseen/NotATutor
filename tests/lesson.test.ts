import test from "node:test";
import assert from "node:assert/strict";
import { demoReplies } from "../lib/demo";
import {
  initial,
  scoreExam,
  reaction,
  memories,
  fullNote,
} from "../lib/session";
import { teach, answer } from "../lib/scripted";
import { makeCourse, questions } from "../lib/client";
import { layout } from "../lib/layout";
import { pitch, perfect, water } from "./fixtures";

const build = async (lines: string[]) =>
  initial(
    (await makeCourse(lines.join("\n\n"), "Test", false, () => {})).course,
  );
async function run(lines: string[]) {
  let s = await build(perfect);
  for (const line of lines) {
    const turn = teach(s, line);
    assert(!("status" in turn.view.nodes[0]));
    s =
      turn.next.visited.length === s.visited.length
        ? teach(turn.next, line).next
        : turn.next;
  }
  assert(s.nodes.every((n) => !("status" in n)));
  const exam = await questions(s, false);
  assert(s.nodes.every((n) => !n.status));
  const marks = exam.questions.map((q) => answer(s, q).mark);
  return {
    s,
    marks,
    percent: scoreExam(marks),
  };
}
test("variable teaching and examination lengths with full coverage", async () => {
  for (const size of [1, 3, 8, 23]) {
    const rows = Array.from(
      { length: size },
      (_, i) => "Subject " + i + ": lesson on principle number " + i + ".",
    );
    const s = await build(rows);
    assert.equal(s.nodes.length, size);
    assert.equal((await questions(s, false)).questions.length, size);
    assert.equal(new Set(s.nodes.map((n) => n.id)).size, size);
  }
});
test("only taught ideas exist on the map, including links mentioned before the second idea is taught", async () => {
  let s = await build([
    ...water,
    "Violin: An instrument with four strings played using a bow.",
  ]);
  assert.deepEqual(memories(s), []);
  assert.deepEqual(s.edges, []);
  const first = teach(
    s,
    "When liquid water becomes vapor it can later undergo condensation.",
  );
  assert.equal(first.view.nodes.length, 1);
  s = first.next;
  assert.equal(memories(s).length, 1);
  assert.deepEqual(s.edges, []);
  s = teach(s, "Cool air causes droplets to form on glass.").next;
  assert.equal(s.edges.length, 1);
  assert.equal(s.edges[0].id, "n0-n1");
  s = teach(s, "skip").next;
  s = teach(s, "A bow and strings produce a musical sound.").next;
  assert.equal(s.edges.length, 1);
  const ids = memories(s).map((n) => n.id);
  assert.deepEqual(ids, ["n0", "n1", "n3"]);
  const a = layout(ids, s.edges, 1),
    b = layout(ids, s.edges, 2);
  assert.equal(a.map.size, ids.length);
  assert.notDeepEqual(a.map, b.map);
  assert(
    [...a.map.values()].every(
      (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
    ),
  );
});
test("follow-ups preserve both answers, never the material", async () => {
  const turn = teach(await build(water), "a gas");
  assert.equal(turn.next.visited.length, 0);
  assert.match(turn.next.transcript.at(-1)!.text, /a gas/);
  const next = teach(turn.next, "in the air").next;
  assert.deepEqual(next.visited, ["n0"]);
  assert.equal(fullNote(next, next.nodes[0]), "a gas in the air");
  assert.deepEqual(
    memories(next).map((n) => n.id),
    ["n0", "f0"],
  );
  assert.equal(next.edges[0].id, "f0-n0");
  assert.equal(memories(teach(turn.next, "skip").next).length, 1);
  assert.equal(memories(teach(turn.next, "A gas.").next).length, 1);
  const exam = await questions(next, false);
  assert.equal(exam.questions.length, 3);
  assert.equal(
    answer(next, exam.questions[0]).mark.studentAnswer,
    "a gas in the air",
  );
  assert(!("status" in turn.delta.nodeUpdate!));
  assert(!JSON.stringify(turn.view).includes("sunlight"));
  assert.equal(teach(turn.next, "skip").next.nodes[0].note, "a gas");
});
test("wrong explanations are retained, skipped topics earn no points", async () => {
  const { marks, percent } = await run(pitch);
  assert(marks[3].studentAnswer.startsWith(pitch[3]));
  assert(marks[3].points === 0);
  assert.equal(percent, 38);
  assert.equal((await run(perfect.map(() => "skip"))).percent, 0);
});
test("all correct", async () =>
  assert.equal((await run(perfect)).percent, 100));
test("thresholds", () =>
  assert.deepEqual([49, 50, 69, 70, 85, 86].map(reaction), [
    "hammer",
    "shy",
    "shy",
    "calm",
    "calm",
    "celebrate",
  ]));

test("lesson requests and oral exam prompts are independent", async () => {
  for (const rows of [perfect, water]) {
    const s = await build(rows);
    const exam = await questions(s, false);
    for (const n of s.nodes) {
      assert(!("exam" in n));
      assert(n.ask.length > 48);
      assert(!exam.questions.some((q) => q.question === n.ask));
    }
  }
});

test("sample quick replies include a correct idea and a misconception in both turns", async () => {
  for (const follow of [false, true]) {
    const pairs = perfect.map((ref) =>
      demoReplies(ref, ref.split(":")[0], follow)!,
    );
    const a = await run(pairs.map((pair) => pair[0])),
      b = await run(pairs.map((pair) => pair[1]));
    for (let i = 0; i < perfect.length; i++)
      assert.deepEqual(
        [a.marks[i].points, b.marks[i].points].sort(),
        [0, 1],
        perfect[i],
      );
  }
});
test("short core explanations count and partial credit survives rounding", async () => {
  const result = await run([
    "Loss measures prediction errors.",
    ...perfect.slice(1),
  ]);
  assert.equal(result.percent, 100);
  assert.equal(scoreExam([{ points: 0.5 }]), 50);
});
import { localGrade } from "../lib/localGrade";
test("offline handles paraphrase, direction and negation", () => {
  const check = (text: string) => localGrade("Evaporation", text, water[0]);
  assert.equal(check("При нагревании жидкость превращается в пар."), "solid");
  assert.equal(
    check("Water vapor turns into liquid water when heated."),
    "wrong",
  );
  assert.equal(check("Liquid water does not become vapor."), "wrong");
  assert.equal(
    localGrade(
      "Speed",
      "Speed falls when heated.",
      "Speed increases when heated.",
    ),
    "wrong",
  );
});
