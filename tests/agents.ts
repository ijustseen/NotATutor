import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { route } from "../lib/agents";
import { water } from "./fixtures";
import { assemble } from "../lib/material";
import { initial } from "../lib/session";

test("planner, student isolation, independent exam, leak protection and offline switch", async () => {
  const calls: { name: string; payload: any }[] = [];
  const model = createServer(async (req, res) => {
    let body = "";
    for await (const part of req) body += part;
    const data = JSON.parse(body),
      { name, strict } = data.response_format.json_schema;
    assert(strict);
    assert.equal(req.url, "/v1/chat/completions");
    assert.equal(req.headers.authorization, "Bearer fake-token");
    const payload = JSON.parse(data.messages[1].content);
    calls.push({ name, payload });
    const outputs: Record<string, unknown> = {
      lesson_plan: {
        title: "Water",
        ideas: [
          {
            label: "Evaporation",
            ask: "Can you help me understand why a puddle of water disappears?",
            parts: [1],
          },
          {
            label: "Condensation",
            ask: "I am unsure why droplets appear on the glass. Can you explain?",
            parts: [2, 3],
          },
        ],
      },
      student_line: {
        kind: "clarify",
        detailLabel: "",
        line: "What do you mean by frozen?",
        connections: [{ from: "n0", to: "n1", quote: "fabricated link" }],
      },
      professor_questions: {
        questions: [
          {
            id: "n0",
            question: "Minion, what will happen if I warm a wet towel and why?",
          },
          {
            id: "n1",
            question: "Minion, what would happen if warm moist air cooled down?",
          },
        ],
      },
      professor_grade: { status: "wrong", feedback: "Water turns to vapor." },
      memory_check: { supported: false },
      student_answer: { answer: "The correct answer is water vapor." },
    };
    const content =
      calls.length === 1 ? "invalid" : JSON.stringify(outputs[name]);
    res.end(JSON.stringify({ choices: [{ message: { content } }] }));
  });
  model.listen(0, "127.0.0.1");
  await once(model, "listening");
  try {
    const address = model.address();
    assert(address && typeof address !== "string");
    Object.assign(process.env, {
      LLM_BASE_URL: "http://127.0.0.1:" + address.port + "/v1",
      LLM_MODEL: "mock",
      LLM_API_KEY: "fake-token",
      DEMO_MODE: "live",
    });
    const send = async (action: Parameters<typeof route>[0], body: object) => {
      const res = await route(action)(
        new Request("http://localhost", {
          method: "POST",
          body: JSON.stringify(body),
        }),
      );
      assert.equal(res.status, 200);
      return res.json();
    };
    const outline = await send("lesson", { parts: water, prior: [] });
    const s = initial(assemble([{ outline, parts: water }]));
    assert.equal(s.nodes.length, 2);
    assert.equal(s.edges.length, 0);
    const input = {
      ...s,
      userText: "Everything freezes when heated.",
      clarificationsUsed: 0,
    };
    const turn = await send("teach", input);
    assert.equal(turn.spoken, "model");
    assert.equal(turn.decision, "clarify");
    assert.equal(turn.edgesToAdd.length, 0);
    assert(!("status" in turn.nodeUpdate));
    assert.deepEqual(
      calls.map((c) => c.name),
      ["lesson_plan", "lesson_plan", "student_line"],
    );
    assert.equal(
      (await send("teach", { ...input, clarificationsUsed: 1 })).decision,
      "advance",
    );
    Object.assign(s.nodes[0], turn.nodeUpdate);
    const { questions } = await send("generate", {
      items: s.nodes.map((n) => ({
        id: n.id,
        label: n.label,
        reference: s.references[n.id],
        avoid: [n.ask],
      })),
    });
    assert.notEqual(questions[0].question, s.nodes[0].ask);
    assert(!JSON.stringify(calls.at(-1)?.payload).includes(input.userText));
    const step = await send("step", {
      topic: s.topic,
      note: input.userText,
      label: s.nodes[0].label,
      reference: s.references.n0,
      targetNodeId: "n0",
      question: questions[0].question,
    });
    assert.equal(step.assessment.status, "wrong");
    assert.equal(calls.at(-1)?.name, "professor_grade");
    assert.equal(calls.at(-1)?.payload.studentAnswer, step.studentAnswer);
    assert.equal(step.spoken, "memory-fallback");
    assert.equal(step.studentAnswer, input.userText);
    for (const c of calls.filter((c) => c.name.startsWith("student")))
      assert(
        !/reference|sunlight|rubric|feedback|relations|fabricated/.test(
          JSON.stringify(c.payload),
        ),
      );
    await send("generate", {
      items: [
        {
          id: "n0",
          label: "Evaporation",
          reference: water[0],
          avoid: [questions[0].question],
        },
        { id: "n1", label: "Condensation", reference: water[1], avoid: [] },
      ],
    }).then((result) => assert.equal(result, null));
    const count = calls.length;
    process.env.DEMO_MODE = "scripted";
    await send("teach", input);
    assert.equal(calls.length, count);
  } finally {
    model.closeAllConnections();
    model.close();
  }
});
