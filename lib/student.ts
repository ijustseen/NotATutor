import { z } from "zod";

import { generate } from "./provider";
import { examView, teachingView, recall } from "./studentView";

export function respond(view: ReturnType<typeof teachingView>) {
  return generate(
    "student_line",
    "You are Minion, a curious beginner learning from the teacher. Do not grade, repair, give facts or suggest an answer. When canAsk is true, decide if an example, an unclear term or an unexplained relationship would help you remember. If so return kind clarify with one natural question that quotes the teacher’s wording and explains what you still do not understand. For a clear explanation or when canAsk is false, return kind accept with a simple acknowledgment starting with Got it or Okay. Never repeat the lesson as a fact. Ask questions in the language used by the teacher. For a follow-up answer when canAsk is false, put a short exact meaningful phrase from userText (1–4 words) in detailLabel for a new memory. Otherwise return an empty detailLabel. Separately, collect up to two connections the teacher explicitly stated between currentNodeId and earlier memories. Include an exact quote from userText supporting each connection. Do not infer links from shared words. Use an empty array if none.",
    view,
    z.strictObject({
      kind: z.enum(["clarify", "accept"]),
      line: z.string(),
      detailLabel: z.string(),
      connections: z.array(
        z.strictObject({
          from: z.string(),
          to: z.string(),
          quote: z.string(),
        }),
      ),
    }),
    0.4,
    ({ kind, line }) =>
      line.length < 160 &&
      !/\b(correct|incorrect|wrong answer|actually|instead|should be)\b/i.test(
        line,
      ) &&
      (kind === "clarify"
        ? view.canAsk && /^[^?]+\?$/.test(line.trim())
        : /^(got it|okay)\b[^?]{0,80}$/i.test(line)),
  );
}
export async function speak(view: ReturnType<typeof examView>) {
  const reply = await generate(
    "student_answer",
    "Answer the professor as Minion in the question language. Explain in your own words, briefly applying what your note says to the question. Use only this note, even when mistaken. Preserve uncertainty and contradictions. Never add outside knowledge. If the note is insufficient, state what you remember and where your knowledge ends.",
    view,
    z.strictObject({ answer: z.string() }),
    0.3,
    (v) => !!v.answer.trim() && v.answer.length <= 480,
  );
  if (!reply || reply.answer.trim() === recall(view)) return reply;
  const check = await generate(
    "memory_check",
    "Check whether every claim of the answer follows from the note alone. Allow translations, paraphrases and direct implications. Reject new facts, corrections, reversed claims and unsupported guesses. Never assess whether the note itself is true.",
    { note: view.note, answer: reply.answer },
    z.strictObject({ supported: z.boolean() }),
    0,
  );
  return check?.supported ? reply : null;
}
