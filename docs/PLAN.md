# NotATutor — Build Plan

Companion to `docs/SPEC.md`. That file is the contract. This file is the order to build it in. Do not implement a section that the spec marks out of scope. If a day slips, cut in the order in §5. Do not cut isolation, the graph, the exam, or the hammer.

Assumed window: two days, one builder. A one-day collapse is in §4. Times are blocks, not estimates to negotiate with.

## 0. Working rules

1. **Scripted path first.** The state machine, graph, avatar, and exam slip run on canned deltas before any model is called. The live provider is a swap behind the same response shapes.
2. **One vertical slice at a time.** A gray graph that turns red on a fake “wrong” answer is worth more than a polished landing with no session.
3. **Small JSON only.** Each model call returns one delta. Do not ask a model to invent the exam mix, the coordinates, or the score.
4. **The student builder cannot see the canon.** Put the canon module where the student prompt function is not allowed to import it. A one-line code comment is not isolation.
5. **Rehearse the hammer path the same day the exam exists.** Do not leave the first full run for the morning of the event.

## 1. Day 1 — The loop, with a fake brain

### Block A — Shell (about 2 hours)

- Next.js App Router, Tailwind, Framer Motion.
- Routes `/` and `/demo` only.
- Landing: wordmark, tagline, three step cards, **Teach the student**.
- Demo frame: left stage, right panel, paper tokens from the spec. No avatar detail yet beyond a labeled placeholder box.

Done when both routes render and the button navigates.

### Block B — Session and graph (about 3 hours)

- Client session object from spec §12, initial state for Gradient Descent, six fixed positions, all `empty`.
- SVG brain: four fills, labels under nodes, legend.
- A temporary **dev console** (removed before the event, or hidden behind a query flag) with buttons: mark current node solid / partial / wrong, add the canonical edge for the current node. This proves color and stroke animation without a model.
- Phase enum and the teaching index. Opening lines are the six fixed strings. No network.

Done when clicking the dev buttons changes fills and draws an edge with the dash animation, and the current node advances.

### Block C — Teaching UI on canned policy (about 3 hours)

- Composer, Send, lock while “thinking” (a 400ms timeout is enough in this block).
- Canned professor: a tiny local function, not a model, that applies a **stub rubric** — keyword checks copied from the spec’s contradiction list for learning rate and minimum, and a length check. It does not need to be complete. It must support the pitch script: the planted learning-rate sentence becomes `wrong`, a one-word answer triggers `clarify`, a decent loss sentence becomes `solid`.
- Clarification cap of one, implemented in the client orchestrator exactly as the spec: never clarify a `wrong` node.
- Student lines for this block are templates: the clarify line is “Can you say that again with a bit more detail?” and the accept line is “Okay. I’ll remember it that way.”
- **Send to the exam** enables only after six visits.

Done when a human can play the recommended pitch through teaching, see red and green, get one clarification, and reach the exam button. Still no model.

### Block D — Avatar states that teaching needs (about 2 hours)

- SVG student: head, eyes, brows, mouth, body.
- `idle`, `listening`, `asking` only. Blink and tilt.
- Wire `asking` to student lines and `listening` to the locked composer.

Leave hammer, shy, calm, and celebrate for day 2. Draw the hammer group hidden so day 2 is motion, not illustration.

### End of day 1 checkpoint

You can teach the canned lesson on a projector, the brain is readable from across a room, and nothing has called an API. If this checkpoint fails, day 2 starts by finishing it. Do not start the provider integration on a broken loop.

## 2. Day 2 — Exam, reactions, live model, survival

### Block E — Exam on canned data (about 2.5 hours)

- Implement the mix function from spec §10 as plain code, with unit checks for three fixtures:
  - pitch fixture (two wrong or one wrong plus one empty, three solid) → 6–8 questions, every weak node included, strong and weak interleaved
  - all solid, all five edges → at least one reward per node, length ≤ 8
  - all empty → 6 expose questions, no reward padding that pretends the student knows something
- Exam slip UI: question, 1.2s thinking, canned graph-legal answer, mark, comment, 2.5s hold, **Pause**, **Next**.
- Highlight the target node or edge during the answer.
- Score integer and the two result lists. Avatar can be a static face until Block F. Show the percent as text immediately so grading bugs are visible.

Done when the pitch fixture runs from **Send to the exam** to a result percent in the hammer band, with Pause actually freezing the hold.

### Block F — Four result reactions (about 2 hours)

- `hammer` once: enter, strike, shake, stars, sad face. Confirm it does not loop and does not replay when the debug drawer toggles.
- `shy`, `calm`, `celebrate` per the integer bands.
- A dev-only score override (query flag or the day-1 console) forces 33, 50, 75, and 100 so all four bands are checked without re-teaching. Remove the override from the default build or keep it only on `?avatar=1`.

Done when each forced score shows the right reaction and the hammer hits once.

### Block G — Live provider behind the same shapes (about 3 hours)

- Server routes `POST /api/teach`, `POST /api/exam/generate`, `POST /api/exam/step`.
- Canon module imported only by professor grading, exam paraphrase, and the fallback writer.
- Student prompt function accepts `StudentView` only. Teaching view has no status field.
- JSON schema on every call, one retry, then the canned delta for that beat, with the **backup line** chip.
- 12s timeout.
- Keyword safety net for marks, Professor call only when the net is inconclusive.
- Leak check before a student exam line is shown: empty, wrong, partial, and missing-edge rules from the spec.

Wire the client to replace the local canned professor. Keep the canned functions. They are the fallback and the scripted mode.

Done when a live run of the pitch plants a red learning-rate node, the student does not coach the user, and the exam answer on that node repeats the mistake. If the model “helpfully” corrects it, the fallback must replace the line and the drawer must show `spoken: memory-fallback`. That replacement is a success, not a bug to argue with.

### Block H — Debug drawer, scripted mode, dress rehearsal (about 2 hours)

- Drawer: last student payload, “Canon in this student request: no”, spoken flag, applied delta. Reveal-canon toggle default off.
- `DEMO_MODE=scripted` returns the pitch fixture from the routes with no provider call. Confirm with the network disabled.
- Delete leftover placeholder copy. Check both routes at 1280×720.
- Rehearse twice out loud:
  1. Hammer path from spec §18. Write down the percent you actually get.
  2. All-correct path, to confirm celebrate.
- Time the hammer path. If it exceeds five minutes, shorten the user’s lines, not the exam. Six questions is the floor.

## 3. Event-morning checklist

- `DEMO_MODE=scripted` works with wifi off. Know the command that starts that mode.
- Live mode works on the venue network once. If it does not, stay on scripted. Do not debug prompts on stage.
- Hammer path rehearsed after the last code change, not before.
- Browser zoom set so the brain and the avatar both fit. No DevTools open.
- Debug drawer closed at the start. Open it only if a judge asks how isolation works.
- One tab on `/`. The demo starts from the landing button, not from a refresh of `/demo` mid-session.

## 4. If there is only one day

Build blocks A, B, C, E, and a reduced F, in that order. Ship scripted mode as the only mode.

- Avatar: idle plus hammer. Skip shy, calm, and celebrate motion; still show the correct headline and percent for those bands. This fails the full definition of done, so use it only if the day is actually one day. If any time remains, add celebrate next, then shy, then calm.
- Skip the live provider entirely. The isolation story is told by the debug drawer showing the student payload and by the exam repeating the planted mistake. Say clearly, if asked, that scripted mode is the reliability path and the role split is what the live routes implement.
- Skip localStorage, reveal-canon, and the landing’s small print if pixels are tight. Do not skip the three steps or the exam highlight. Do not add a microphone.

## 5. Cut order when time is short

Cut from the top of this list first. Stop as soon as the definition of done is reachable.

1. `localStorage`. Voice stays out even if time remains.
2. Confetti polish and blink timing.
3. Paraphrase call on exam generation. Use template prompts verbatim. The mix function stays.
4. Professor mark call. Trust the keyword net plus the solid/empty fallbacks.
5. Reveal-canon toggle.
6. Landing page flourishes. Keep the button and the three steps.
7. Live provider, only if the scripted exam, graph, and hammer already work and the clock is gone. A reliable scripted demo beats a live demo that hangs.

Never cut:

- Status colors and edge animation.
- The rule that `wrong` is not clarified and is not corrected by the student.
- Exam coverage of weak nodes.
- Graph-legal answer replacement.
- The hammer at 49 or below.
- Pause on the exam.

## 6. Suggested repo shape

When implementation starts, keep the split the spec describes. Names are guidance, not a second spec.

```text
app/page.tsx                 landing
app/demo/page.tsx            session screen
app/api/teach/route.ts
app/api/exam/generate/route.ts
app/api/exam/step/route.ts
lib/canon.ts                 professor-only
lib/studentView.ts           projections, no canon import
lib/orchestrator.ts          clarify, mix, score, thresholds
lib/fallbacks.ts             canned pitch and per-beat backups
lib/rubric.ts                keyword net
components/Avatar.tsx
components/Brain.tsx
components/DebugDrawer.tsx
```

The client imports types and the public syllabus. It does not import `lib/canon.ts`.

## 7. What “ready” means the night before

All eleven checks in spec §19 pass on the machine that will drive the projector. The hammer path has been completed without opening the editor. The scripted command has been run once with wifi off. Anything that fails becomes the only work left. New ideas wait until after the event.
