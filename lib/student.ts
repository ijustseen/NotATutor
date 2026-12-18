import { z } from "zod";

import { generate } from "./provider";
import { examView, teachingView, recall } from "./studentView";

export function respond(view: ReturnType<typeof teachingView>) {
  return generate(
    "student_line",
    "You are Alex, a curious beginner learning from the teacher. Do not grade, repair, give facts or suggest an answer. When canAsk is true, decide if an example, an unclear term or an unexplained relationship would help you remember. If so return kind clarify with one natural question that quotes the teacher’s wording and explains what you still do not understand. For a clear explanation or when canAsk is false, return kind accept with a simple acknowledgment starting with Got it or Okay. Never repeat the lesson as a fact. Ask questions in the language used by the teacher. For a follow-up answer when canAsk is false, put a short exact meaningful phrase from userText (1–4 words) in detailLabel for a new memory. Otherwise return an empty detailLabel. Separately, collect up to two connections the teacher explicitly stated between currentNodeId and earlier memories. Include an exact quote from userText supporting each connection. Do not infer links from shared words. Use an empty array if none.",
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
export function speak(view: ReturnType<typeof examView>) {
  const allowed = recall(view);
  return generate(
    "student_answer",
    "You are Alex answering the professor. Answer the question by selecting the most relevant complete sentence or consecutive sentences from note, verbatim. Keep necessary context and include relevant clarifications, even if mistaken. Never add anything or repair the teacher. If unsure, copy the full note.",
    view,
    z.strictObject({ answer: z.string() }),
    0.2,
    ({ answer }) => {
      // Only accept complete sentences, so an excerpt cannot remove a negation.
      const quote = answer.trim();
      const start = allowed.indexOf(quote);
      const end = start + quote.length;
      return (
        !!quote &&
        start >= 0 &&
        (start === 0 || /[.!?。！？]\s+$/u.test(allowed.slice(0, start))) &&
        (end === allowed.length ||
          (/[.!?。！？]$/u.test(quote) && /\s/u.test(allowed[end])))
      );
    },
  );
}
