# NotATutor — Product and Technical Specification

Status: MVP spec for a 1–2 day event build. This document is the contract. It specifies behavior, data, and demo guarantees. It is not an implementation.

## 1. Concept

**Name:** NotATutor

**Tagline:** Not a tutor. You teach the AI — you master the topic yourself.

NotATutor is a digital Feynman method and protégé effect. The user is the teacher. They explain a topic to a blind AI student. The student then sits a real exam set by an AI professor. The student may use only what the user actually taught. A clear explanation becomes a correct answer. A gap becomes “I don’t know.” A mistaken explanation becomes a confident wrong answer.

The product is a two-page demo, not a course platform. One topic is preloaded. The pitch is the loop: explain, watch the student’s brain change, send the student to the exam, see the score as a consequence of the teaching.

### The problem with a normal chatbot

A single helpful model is a bad student. Asked to role-play a beginner, it still smooths over holes, fills missing steps from its own weights, and praises a leaky explanation. The user cannot tell whether they understand the topic, because the model understands it for them.

### The thesis

**Dual-Agent Knowledge Isolation.** Two model roles, two memories, one orchestrator that never crosses the wires.

- The **Professor** owns the hidden canon of the topic. The user never chats with the Professor during teaching. The Professor grades explanations, updates the brain graph, writes the exam, and marks the student’s answers against the canon.
- The **Blind Student** has no canon. During teaching it only hears the user. During the exam it only receives a serialized memory graph (`nodes`, `edges`, `notes`). If a node is `empty` or `wrong`, or an edge is missing, the student must miss the question, answer incompletely, or say it does not know.
- A **deterministic orchestrator** (ordinary server code, not a third model) decides turn order, clarification limits, exam coverage, score thresholds, and the scripted fallback if a model leaks or returns junk.

Isolation is a property of the request, not of the prompt’s mood. The student call’s message list is built by a function that cannot accept the canon object. The debug panel shows that payload live.

## 2. MVP boundary

### In scope

| Item | Contract |
| --- | --- |
| Routes | `/` landing, `/demo` session |
| Topic | One preloaded topic: Gradient Descent. No topic picker |
| Agents | Professor and Blind Student, server-side only |
| Brain | 6 nodes at fixed coordinates, status colors, animated edges |
| Avatar | Paper-cutout student. Four result reactions, including a toy-hammer hit below 50% |
| Exam | 6–8 questions, one at a time, graded 0 or 1 |
| Session store | React state. The server is stateless |
| Demo survival | A scripted session that completes with the network off |
| Judge panel | Collapsible Agent Debug view of the student’s exact prompt payload |

### Out of scope

Authentication, accounts, database, PDF or slide upload, arbitrary topics, session history, leaderboard, multiplayer, payments, mobile-native apps, a free-form tutor chat, and voice input. The teacher types every explanation. There is no microphone. `localStorage` persistence is a stretch goal and is not required to call the MVP done.

### Demo promise

A presenter can finish one full cycle in about four minutes: teach six short beats, send the student to the exam, and land on a score whose avatar reaction matches the thresholds in §11. The recommended live path is the failure path in §18, because the hammer is the moment judges remember.

## 3. Pages

### 3.1 Landing (`/`)

One screen, no scroll required at 1280×800. Content, top to bottom:

1. Wordmark **NotATutor** and the tagline.
2. One sentence: you learn a topic by teaching it to a student who cannot secretly know it already.
3. Three paper cards in a row:
   - **1. Explain** — teach the blind student, one idea at a time.
   - **2. Watch the brain** — nodes fill in, turn yellow, green, or red, and links appear only when you connect ideas.
   - **3. Send them to the exam** — the professor grades the student on your teaching, not on the model’s private knowledge.
4. One primary button: **Teach the student** → `/demo`.
5. A single line of small print: one fixed topic, no account, session stays in the browser.

No fake testimonials, no feature grid, no login.

### 3.2 Demo (`/demo`)

Desktop layout, two columns, full viewport height. The demo is designed for a projector at 1280×720 or larger. A stacked layout below 960px is acceptable and does not need to be pretty.

**Left column — stage**

- Paper-cutout avatar, large enough to read emotions from the back row.
- Caption with the student’s name: **Minion, the student**. Fixed. No naming UI.
- Graph panel titled **Student’s brain**, always visible. Six nodes. Legend for the four colors.
- During the exam, the node or edge the student is answering from is highlighted.

**Right column — interaction**

- Phase label: Teaching, Exam, or Result.
- Teaching: the student’s line, one text field, Send. The user types the explanation. No microphone.
- Exam: exam slip with question number, student answer, professor mark and comment, Next / Pause.
- Result: score, the two lists “Taught well” and “Gaps and mistakes”, per-question breakdown, **Try again**.

**Chrome**

- A text button **Agent debug** opens a drawer. Default closed, so it does not compete with the avatar.
- No global nav beyond a wordmark linking back to `/`. Leaving `/demo` discards the session. That is acceptable for the MVP.

## 4. Visual language

Paper-cutout, close to construction-paper animation. Flat shapes, thick ink outlines, hard offset shadows. No gradients, no glass, no soft blur, no photoreal avatar.

| Token | Value | Use |
| --- | --- | --- |
| Paper | `#F3E6C8` | Page background |
| Card | `#FFF8E8` | Panels, bubbles, exam slip |
| Ink | `#1A1A1A` | Text, 2px outlines |
| Shadow | `4px 4px 0 #1A1A1A` | Cards and buttons |
| Empty | `#B7B1A6` | Untaught node |
| Partial | `#F2C14E` | Shallow node |
| Solid | `#3EAD6A` | Correct node |
| Wrong | `#E24B4B` | Mistaken node |
| Display face | Lilita One | Wordmark, score, buttons |
| Body face | Nunito | Dialogue and comments |

Buttons are chunky rectangles: ink border, hard shadow, 2px translate on press. Status color is reserved for the graph and the exam mark. The rest of the UI stays paper and ink.

## 5. Avatar

One inline SVG character built from simple closed shapes: round head, two dot eyes, brow pair, mouth, optional blush ellipses, a paper body, two stick arms. A separate hammer group and a stars group live in the same SVG and stay hidden until a result calls them.

Motion is CSS plus a small animation library (Framer Motion is the default). The face is state, not a sprite sheet.

| State | When | What moves |
| --- | --- | --- |
| `idle` | Waiting, or the user is typing | Slow tilt, ±3°, 2.4s loop. Blink every 3.5s |
| `listening` | Request in flight during teaching | Same body as idle, mouth a small flat line |
| `asking` | Student asks for an explanation or a clarification | Brows up. A `?` pops above the head and bobs once |
| `thinking` | Exam pause before the answer | Eyes look up. No mouth change |
| `hammer` | Result percent ≤ 49 | Hammer enters from the upper right, strikes the head once, head shakes 400ms, three stars appear and fade, mouth turns down, brows sad. Plays once. Does not loop |
| `shy` | Result percent 50–69 | Blush ellipses fade in, pupils shift to the side, the score card is held low |
| `calm` | Result percent 70–85 | Small smile, score card centered, no extra motion |
| `celebrate` | Result percent ≥ 86 | One jump (translateY −18px and back), wide smile, a short paper-confetti burst |

The hammer, blush, stars, and confetti are absent in every other state. Result motion does not restart when the debug drawer opens.

## 6. Session state machine

The client owns the session. The server never stores it. Every model call receives the slice of state that role is allowed to see, and returns a delta. The client applies the delta.

```text
SETUP → TEACHING → EXAM → RESULT
                  ↑          │
                  └─ Try again
```

| Phase | Entry condition | Exit condition |
| --- | --- | --- |
| `SETUP` | `/demo` mounts | User presses **Start teaching**. Professor’s node list is already in the client as the preloaded canon’s public labels. The graph is six `empty` nodes and zero edges. This phase may be a single beat, not a form |
| `TEACHING` | Start pressed | Every node has been visited. **Send to the exam** becomes enabled. User presses it |
| `EXAM` | Exam generated | Last question has been shown and graded |
| `RESULT` | Exam complete | **Try again** returns to `SETUP` with a fresh graph |

There is no back button into teaching once the exam has started. **Try again** is the only reset.

### Teaching beat

Nodes are taught in a fixed order: Loss function → Gradient → Learning rate → Parameter update → Minimum → Overshoot.

For the current node:

1. Student asks the user to explain that idea. The line is specific to the node label, short, and contains no canon fact.
2. User submits text. The composer locks until the response arrives.
3. Client calls `POST /api/teach` with the public graph, the current node id, the user text, and how many clarifications this node has already used.
4. Professor returns a graph delta: status, note, and any new edges justified by the user’s words.
5. Orchestrator decides `clarify` or `advance`.
6. Student returns one utterance that matches that decision. The student does not see the canon and does not see the status enum during teaching (§8).
7. On `advance`, the node is visited and the next node opens. After the sixth advance, the exam button enables.

### Clarification rule

At most **one** clarification per node. The orchestrator, not the student model, makes the decision.

Ask a clarification only when all of these are true:

- This node has used zero clarifications.
- The Professor status is not `wrong`. A mistaken explanation is accepted on purpose. The student must not argue the user into the canon.
- At least one gap trigger fires:
  - the answer is under 12 words, or
  - the Professor gap is `missing_definition` (a required phrase was absent and nothing contradicted the canon), or
  - the answer uses a jargon token listed on that node and never says what it means.

The student phrasing call receives the node label, the user text, and a hint string written by code, for example: “Ask what they mean by step size. Do not correct them. Do not add facts.”

If the status is `wrong`, the student says a short acceptance — “Okay. I’ll remember it that way.” — and the beat advances. That acceptance is the setup for the exam joke.

A second user reply on the same node always advances, whatever its quality.

### Exam beat

1. `POST /api/exam/generate` returns 6–8 questions. The mix is computed by code from node statuses (§10). The model may only paraphrase text inside that plan.
2. For each question, in order:
   - Show the question. Highlight `targetNodeId` or `targetEdgeId`.
   - Hold 1.2s in `thinking`. Pause freezes the hold.
   - `POST /api/exam/step`. Student answers from the memory graph only. Professor marks 0 or 1 and writes one comment.
   - Show the answer, then the mark. Hold 2.5s so the presenter can point at the brain.
3. After the last mark, go to `RESULT`.

**Pause** is required. A live pitch cannot be a video the presenter cannot stop.

## 7. Architecture

```text
Browser session (source of truth)
        │
        │  graph + user text     graph + planned questions
        ▼                        ▼
   POST /api/teach          POST /api/exam/*
        │
        ├─ Professor call ── reads canon, never returned to the student builder
        ├─ Orchestrator ─── clarification limit, exam mix, score, fallbacks
        └─ Student call ──── built only from StudentView
```

### Role matrix

| | Professor | Blind Student | Orchestrator |
| --- | --- | --- | --- |
| Sees the canon | Yes | No | Yes, for fallbacks and the exam plan |
| Sees the user | Only as text to grade | Yes, during teaching | Yes |
| Speaks on screen | Exam comments only | Teaching lines and exam answers | No |
| Decides node status | Yes | No | Applies the delta |
| Decides to clarify | No | No | Yes |
| Decides exam coverage | No | No | Yes |
| May use “outside” knowledge of the topic | Only the canon document | No | No |

### Student view

Two different projections. The builder that creates the student request takes a `StudentView` and has no parameter for the canon.

**Teaching view**

- Topic title
- The six public labels and ids
- Notes already stored (the user’s words, compressed by the Professor into `note`)
- Current node id
- Latest user message
- The code-written hint (`ask`, `clarify`, or `accept`)
- Not included: canon blurbs, required clauses, status enum, professor comment, other nodes’ rubrics

Status is stripped during teaching so the model is not told “this fact is wrong” and then starts coaching. The note text is the memory. The colors on screen are the Professor’s, drawn by the client from status the student never receives in this phase.

**Exam view**

- Topic title
- Nodes: id, label, status, note
- Edges: from, to, label
- The single question
- The target id
- Not included: canon answers, accept/reject keyword lists, professor comment

Exam instruction, fixed: you know this topic only through the JSON memory. If the target node is `empty`, say you do not know. If it is `wrong`, answer with the note even though it is mistaken. If it is `partial`, say only the note and stop. If it is `solid`, answer from the note. If the question needs an edge that is absent, say you were never taught how those ideas connect. Do not repair the teacher.

Temperature for the exam student call: **0.2**. Teaching utterances may use 0.4. Professor grading calls use 0.1.

### Structured outputs

Every model call returns a small JSON object that matches a schema. No JSON is scraped out of prose. One call does one job:

| Call | Returns | Size |
| --- | --- | --- |
| Professor grade turn | status, note, gap, edges to add | One node, at most two edges |
| Student utterance | one string, kind | One sentence or two |
| Professor paraphrase | question strings for an already-built plan | 6–8 short strings |
| Student exam answer | one string | One or two sentences |
| Professor mark | 0 or 1, one comment | One question |

If parsing or schema validation fails, retry that call once. If it fails again, use the scripted fallback for that call (§17). The UI never dead-ends on a malformed model response.

### Provider

One OpenAI-compatible chat endpoint, configured only by environment:

- `LLM_BASE_URL`
- `LLM_API_KEY`
- `LLM_MODEL`

The demo does not depend on a specific vendor. It depends on JSON-schema constrained responses. Keys stay on the server. The browser never calls the model directly.

## 8. The brain

No graph database. Six nodes, positions fixed in a 360×280 viewBox so the picture cannot collapse on a projector. Implementation is inline SVG. Nodes are not draggable. React Flow is out of the MVP: this picture is a status display with fixed coordinates, not an editor.

| id | Label | x | y |
| --- | --- | --- | --- |
| `loss` | Loss function | 70 | 48 |
| `gradient` | Gradient | 270 | 48 |
| `lr` | Learning rate | 70 | 140 |
| `update` | Parameter update | 270 | 140 |
| `minimum` | Minimum | 70 | 232 |
| `overshoot` | Overshoot | 270 | 232 |

Circles have radius 28. Labels sit under the circles in ink, on the paper panel, so they stay readable on red and green fills.

| Status | Fill | Meaning |
| --- | --- | --- |
| `empty` | `#B7B1A6` | Not taught, or the user skipped it |
| `partial` | `#F2C14E` | Right direction, missing a required clause, nothing contradicted |
| `solid` | `#3EAD6A` | Every required clause present, no contradicting clause |
| `wrong` | `#E24B4B` | A contradicting clause is present. Wrong wins over partial |

Edges draw only when the user actually states the link. A new edge animates its stroke (dash offset from full length to zero, ~400ms). The client rejects an edge whose endpoints are not in the six ids, and rejects a duplicate.

Highlight during an exam answer: the target node’s outline pulses, or the target edge’s stroke thickens to 4px, until the next question.

### Notes

`note` is the student’s memory of that node, written by the Professor in the user’s meaning, one sentence, max 240 characters. It is not a corrected textbook sentence. If the user said the learning rate should be as large as possible, the note preserves that claim.

## 9. Canon — Gradient Descent

The canon ships as data inside the server. It is never sent to the browser except behind the debug drawer’s **Reveal canon** toggle, which defaults to off. Public labels and ids are duplicated into the initial client state so the first paint does not need a model call.

### Node rubrics

Professor status rules, applied in order:

1. Empty or off-topic or an explicit skip → `empty`. Note empty.
2. Any contradicting clause → `wrong`. Note states the user’s claim. Gap is `none` for clarification purposes (do not clarify a mistake).
3. No contradiction, at least one required clause, but not all → `partial`. Gap is `missing_definition` if a required clause is missing.
4. All required clauses, no contradiction → `solid`. Gap is `none`.

| id | Required clauses | Contradictions | Jargon that must be unpacked |
| --- | --- | --- | --- |
| `loss` | Loss is a number that measures how wrong the predictions are. Training tries to make it smaller | Loss should be maximized. Loss is the learning rate. Loss is unrelated to error | loss, error |
| `gradient` | The gradient is the direction in which loss increases fastest. It is taken with respect to the parameters | The gradient points toward the minimum. The gradient is the learning rate | gradient, derivative, slope |
| `lr` | The learning rate is a positive step size. Too small is slow. Too large overshoots or diverges. It is not accuracy | Bigger learning rate is always more accurate. Bigger step is always better. Learning rate is the gradient | learning rate, step size |
| `update` | New parameters = old parameters − learning rate × gradient. The minus sign goes against the gradient, downhill | Add the gradient. Move uphill. Update does not use the learning rate | parameter, weights, minus |
| `minimum` | A minimum is where the gradient is about zero and loss is locally as small as it gets. This finds a local minimum, not a guaranteed global one | Gradient descent always finds the global best. The minimum is the learning rate | local minimum, global minimum |
| `overshoot` | Too large a learning rate jumps past the minimum. Loss can rise, oscillate, or diverge | Overshoot means the model got more accurate. A large step cannot pass the minimum | overshoot, diverge, oscillate |

### Canonical edges

The Professor may add an edge only if the user states that link, and only from this list:

| from | to | label |
| --- | --- | --- |
| `loss` | `gradient` | slope of the loss |
| `gradient` | `update` | step moves opposite the gradient |
| `lr` | `update` | scales the step |
| `update` | `minimum` | repeated steps approach a minimum |
| `lr` | `overshoot` | a step that is too large jumps past the minimum |

### Question bank

Eight templates. The orchestrator picks and orders 6–8 of them. The Professor call may paraphrase `prompt` and must keep `id`, `nodeId`, `intent`, and the accept/reject lists unchanged. If paraphrase fails, the template prompt is used as-is.

| id | intent | node | edge | Prompt | Accept if the answer contains | Reject if the answer contains |
| --- | --- | --- | --- | --- | --- | --- |
| `q-loss` | reward | `loss` | — | What does the loss function tell you during training? | how wrong, error, mistakes, smaller | maximize the loss |
| `q-grad` | reward | `gradient` | — | Which way does the gradient point? | increase, uphill, steepest rise, loss grows | toward the minimum, downhill |
| `q-update` | reward | `update` | — | How are the parameters updated on each step? | subtract, minus, opposite the gradient, learning rate times | add the gradient, uphill |
| `q-link` | reward | `gradient` | `gradient→update` | Why does the update subtract the gradient instead of adding it? | downhill, opposite, decrease the loss | add it, uphill |
| `q-lr` | expose | `lr` | — | What happens if the learning rate is very large? | overshoot, jump past, diverge, miss the minimum, oscillate | always more accurate, always better, faster and more precise |
| `q-min` | expose | `minimum` | — | Does gradient descent always find the single best solution? | local, not always, not guaranteed, can get stuck | always, global best, yes always |
| `q-over` | expose | `overshoot` | — | What is overshoot in gradient descent? | jump past the minimum, step too large, loss increases | more accurate, a good thing |
| `q-partial-grad` | probe | `gradient` | — | How is the gradient related to the loss? | slope of the loss, derivative of the loss, direction loss increases | unrelated |

Accept/reject lists are a safety net for grading, not the only grader. See §10.

## 10. Exam composition and grading

### Mix

The orchestrator builds the plan from statuses. The model does not choose which ideas appear.

1. Start from the eight templates whose target node was visited or left `empty`. An unvisited node cannot occur if the exam button only enables after all six advances. `empty` still happens when the user skipped or said nothing useful.
2. Keep every template whose node is `wrong` or `empty`. These are the point of the demo.
3. Keep `q-partial-grad` only when `gradient` is `partial`.
4. Keep reward templates whose node is `solid` and, for `q-link`, whose edge `gradient → update` exists. If that edge is missing, `q-link` stays in the plan but its intent becomes “missing edge”: the student must admit they were not taught the link, and the mark is 0.
5. If more than 8 remain, drop extra reward templates until 8, never a `wrong` or `empty` template.
6. If fewer than 6 remain, add reward templates for `solid` nodes, then a second expose on the worst node (`wrong`, else `empty`, else `partial`), until 6.
7. Order by interleaving: a strong item, a weak item, repeat. Strong means `solid` reward. Weak means `wrong`, `empty`, `partial`, or missing edge. If one side runs out, append the rest. The exam must not be four failures in a row.

Each planned item stores `questionId`, `prompt`, `targetNodeId`, `targetEdgeId` or null, and `intent`.

### How the student is allowed to answer

Before the student text is shown, the server checks it against the exam view:

| Target | Legal answer | If the model violates it |
| --- | --- | --- |
| `empty` | Says it does not know, and does not state a canon fact | Replace with “I don’t know. I was never taught {label}.” |
| `wrong` | Restates the note, and does not sneak in a canon correction | Replace with the note, spoken in first person |
| `partial` | Uses only claims present in the note | Replace with the note plus “That’s all I was taught.” |
| `solid` | Consistent with the note, no extra canon beyond it | One retry with a stricter reminder. If it still adds facts absent from the note, speak the note |
| Missing edge | Says the connection was not taught | Replace with “I wasn’t taught how {from} connects to {to}.” |

The replacement is the demo guarantee. The debug drawer labels the line `spoken: model` or `spoken: memory-fallback`.

### How the professor marks

The mark is about truth, not about obedience. “I don’t know” on a real question scores **0**. The comment says the teacher never covered it. A fluent repeat of a false note scores **0**. The comment names the mistake the teacher planted. A solid note turned into a matching answer scores **1**.

Procedure for one question:

1. Apply the student-answer policy above, so the spoken line is graph-legal.
2. Keyword safety net on the spoken line: if a reject phrase hits and no accept phrase hits → `0`. If an accept phrase hits and no reject phrase hits → `1`.
3. If the net is inconclusive, one Professor call with the canon answer, the rubric, and the spoken line. It returns 0 or 1 and a comment under 180 characters. Temperature 0.1.
4. If that call fails, use the safety-net result when it exists, otherwise `0` for `empty`, `wrong`, `partial`, and missing-edge, and `1` for `solid` whose note is non-empty. Comment from a template: “This matches what the teacher said.” or “This misses the idea: {canon one-liner}.”

The Professor comment never insults the user. It names the gap. Example: “Not so: a large learning rate can jump past the minimum. The teacher had said a bigger step is always more accurate.”

## 11. Score and reactions

```text
percent = round(correct / total * 100)
```

Thresholds use that integer.

| Percent | Avatar | Result headline |
| --- | --- | --- |
| 0–49 | `hammer` | Minion did not pass |
| 50–69 | `shy` | Minion scraped by |
| 70–85 | `calm` | Minion passed |
| 86–100 | `celebrate` | Minion nailed it |

With 6 questions the visible scores are 0, 17, 33, 50, 67, 83, 100. With 8: 0, 13, 25, 38, 50, 63, 75, 88, 100.

Result lists:

- **Taught well:** nodes with status `solid`.
- **Gaps and mistakes:** `partial`, `wrong`, `empty`, each with its note or the line “Not taught.”

Under the lists, every exam row: question, spoken answer, 0 or 1, professor comment, and a chip naming the source node.

## 12. Session object

The client holds one object. Shape:

```json
{
  "topicId": "gradient-descent",
  "topic": "Gradient Descent",
  "phase": "TEACHING",
  "currentNodeId": "lr",
  "clarificationsUsed": { "loss": 0, "gradient": 1, "lr": 0, "update": 0, "minimum": 0, "overshoot": 0 },
  "visited": ["loss", "gradient"],
  "nodes": [
    {
      "id": "loss",
      "label": "Loss function",
      "status": "solid",
      "note": "It measures how wrong the predictions are, and training tries to shrink it.",
      "x": 70,
      "y": 48
    },
    {
      "id": "lr",
      "label": "Learning rate",
      "status": "wrong",
      "note": "The teacher said a bigger step is always more accurate.",
      "x": 70,
      "y": 140
    }
  ],
  "edges": [
    { "id": "loss-gradient", "from": "loss", "to": "gradient", "label": "slope of the loss" }
  ],
  "transcript": [
    { "role": "student", "text": "Can you explain the loss function?", "nodeId": "loss" },
    { "role": "user", "text": "It shows how wrong the model is. We try to make it smaller.", "nodeId": "loss" }
  ],
  "exam": [
    {
      "questionId": "q-lr",
      "question": "What happens if the learning rate is very large?",
      "targetNodeId": "lr",
      "targetEdgeId": null,
      "intent": "expose",
      "studentAnswer": "The model gets faster and more accurate.",
      "spoken": "model",
      "isCorrect": false,
      "professorComment": "A large learning rate can jump past the minimum. The teacher had said a bigger step is always more accurate."
    }
  ],
  "finalScorePercent": null
}
```

`finalScorePercent` is `null` until `RESULT`. Coordinates are constant. The client ignores server attempts to move a node.

## 13. HTTP contract

All bodies are JSON. Errors use `{ "error": string }` with a 4xx or 5xx, and the client falls back as in §17 rather than showing a stack trace. While a request is in flight, the composer or the exam advance control is disabled.

### `POST /api/teach`

Request:

```json
{
  "topicId": "gradient-descent",
  "currentNodeId": "lr",
  "userText": "Bigger learning rate always means a more accurate model.",
  "clarificationsUsed": 0,
  "nodes": [],
  "edges": []
}
```

`nodes` and `edges` are the public graph (id, label, status, note, from, to, label). No canon.

Response:

```json
{
  "nodeUpdate": {
    "id": "lr",
    "status": "wrong",
    "note": "The teacher said a bigger step is always more accurate."
  },
  "edgesToAdd": [],
  "decision": "advance",
  "studentLine": "Okay. I’ll remember it that way.",
  "studentKind": "accept",
  "spoken": "model"
}
```

`decision` is `clarify` or `advance`. `studentKind` is `ask`, `clarify`, or `accept`. On the first beat of a node, `studentKind` is not returned by this endpoint; the opening ask is selected on the client from six fixed lines, so starting a lesson needs no network:

| Node | Opening line |
| --- | --- |
| `loss` | I’m Minion. Can you explain the loss function to me? |
| `gradient` | What is the gradient? |
| `lr` | What is the learning rate for? |
| `update` | How do the parameters actually change? |
| `minimum` | What is a minimum, and do we always find the best one? |
| `overshoot` | What does overshoot mean? |

Those lines contain no canon beyond the public label. They are allowed to name the idea because the syllabus is public.

### `POST /api/exam/generate`

Request: `{ "topicId", "nodes", "edges" }`.

Response:

```json
{
  "questions": [
    {
      "questionId": "q-loss",
      "question": "What does the loss function tell you during training?",
      "targetNodeId": "loss",
      "targetEdgeId": null,
      "intent": "reward"
    }
  ]
}
```

Length is 6, 7, or 8. The client stores them with null answers and enters `EXAM`.

### `POST /api/exam/step`

Request: `{ "topicId", "nodes", "edges", "questionId" }`. The server loads the template by id. The client does not send the canon and does not send the correct answer.

Response:

```json
{
  "questionId": "q-lr",
  "studentAnswer": "It gets more accurate if the step is bigger.",
  "spoken": "memory-fallback",
  "isCorrect": false,
  "professorComment": "A large learning rate can jump past the minimum. The teacher had said a bigger step is always more accurate.",
  "highlight": { "type": "node", "id": "lr" }
}
```

`highlight.type` is `node` or `edge`.

### Environment

| Name | Required | Purpose |
| --- | --- | --- |
| `LLM_BASE_URL` | For live mode | OpenAI-compatible origin |
| `LLM_API_KEY` | For live mode | Server-only secret |
| `LLM_MODEL` | For live mode | Model id |
| `DEMO_MODE` | No | `live` (default) or `scripted` |

`.env` is never committed. The spec assumes a local `.env.local` the presenter creates.

## 14. Agent debug drawer

A paper panel, closed by default.

Always visible when open:

- Phase, current node, clarification count.
- The last **student** request as pretty-printed JSON: the `StudentView` only.
- A line: `Canon in this student request: no`.
- `spoken: model` or `spoken: memory-fallback` for the last student line.
- The last professor delta the client applied (status, note, edges). Still no canon blurbs.

**Reveal canon** is a second toggle inside the drawer, default off, for a judge who asks to see the other side. It shows the rubric for the current node only, not the whole bank at once.

The drawer is a demo device. It is not a log viewer and it does not auto-scroll a token stream.

## 15. Persistence (stretch)

Build this only after the definition of done is met.

`localStorage` key `notatutor.session.v1` stores the session object. Corrupt JSON is ignored and the session starts clean.

Voice input is not in this version. Teaching has no speech recognition, no mic button, and no path that fills the field from audio. The only explanation the Professor grades is the text the user submits.

## 16. UI strings

Product copy is English, matching the tagline. The canon in §9 is the teaching content, also English. Architecture does not depend on that language. A later swap of labels, opening lines, and rubric phrases can localize the demo without moving a role boundary.

Empty composer: placeholder “Explain it in your own words”.

Send disabled while trimmed text is empty.

Exam button label: **Send to the exam**. It stays disabled, with helper text “Finish all six ideas first”, until every node is visited.

Result primary: **Try again**.

## 17. Demo survival

`DEMO_MODE=scripted` never calls the network. The same UI and the same state machine run on canned deltas.

The canned story is the recommended pitch (§18): loss, gradient, and update become `solid` with the matching edges; learning rate becomes `wrong` with the note “The teacher said a bigger step is always more accurate.”; minimum stays `partial`; overshoot stays `empty`. The exam is the six questions that this mix produces, with answers already graph-legal, and the score is under 50 so the hammer plays.

A live-mode call that times out at 12s or fails validation twice uses the same canned delta for **that beat only**, sets `spoken` or a `graded: fallback` flag, and continues. The presenter sees a small chip, **backup line**, not a modal.

This mode is part of the MVP. A pitch that requires a live model at the exact minute of the demo is not acceptable.

## 18. Recommended live path

Teach toward the hammer, on purpose.

| Node | What the presenter types | Expected status |
| --- | --- | --- |
| Loss function | It measures how wrong the predictions are. Training tries to make that number smaller. The gradient is the slope of this loss. | `solid`, edge to gradient if the gradient beat also states it. Saying the link early still counts |
| Gradient | The gradient points to where the loss grows fastest. The update steps the opposite way. | `solid`, edge to update |
| Learning rate | Bigger learning rate is always more accurate. | `wrong` |
| Parameter update | New weights equal old weights minus learning rate times gradient. | `solid`, edge from learning rate if they mention it scales the step. They should not “correct” the previous mistake |
| Minimum | It’s the bottom of the bowl. We always get the global best. | `wrong` |
| Overshoot | I don’t know, skip. | `empty` |

Expected exam shape: a few correct answers from loss, gradient, and update; a confident miss on learning rate; a miss on “always the global best”; “I don’t know” on overshoot. Score lands in the hammer band. Rehearse once and write down the actual percent. If a take is accidentally too kind and the score reaches 50 or more, **Try again** and restore the two planted mistakes. Do not change thresholds on the day.

A second rehearsal, not the live path, uses correct explanations for all six nodes and the five canonical edges, to confirm the celebrate reaction. Both rehearsals are on the checklist in the build plan.

## 19. Definition of done

The MVP is showable when all of the following are true:

1. `/` renders the name, the tagline, the three steps, and **Teach the student** navigates to `/demo`.
2. `/demo` starts on Gradient Descent with six gray nodes at the coordinates in §8.
3. A full teaching cycle accepts an answer for every node and produces at least one clarification on a short or vague answer.
4. A planted false explanation turns that node red, stores the false note, and the student does not correct the user.
5. After each accepted answer the graph updates: fill changes, and an edge appears only when the link was actually said.
6. **Send to the exam** stays disabled until all six nodes are visited, then generates 6–8 questions that include both a well-taught node and a weak node.
7. Each exam step shows a question, a graph-legal student answer, a 0 or 1 mark, and a professor comment. The source node or edge highlights.
8. An `empty` or `wrong` target does not get a secretly correct answer from the model. The debug drawer shows a student payload with no canon.
9. The result percent matches `round(correct / total * 100)`, and the four reactions fire on their bands, including one hammer strike at or below 49.
10. `DEMO_MODE=scripted` completes the hammer path with the network disabled.
11. No account wall, no database, no topic upload.

## 20. Locked decisions

These are closed so the build does not reopen them:

- One topic, Gradient Descent, English copy.
- SVG graph, fixed positions, not React Flow.
- Server is stateless. The browser holds the session.
- The orchestrator, not the student, decides clarification and exam coverage.
- Wrong explanations are not repaired during teaching.
- Exam length is 6–8. Score thresholds are 49 / 69 / 85 as specified in §11.
- The hammer plays once, only on the result screen, only at 49 or below.
- Scripted fallback ships in the MVP.
- The teacher explains by typing. Voice input is out.
- `localStorage` does not ship in the MVP.
