import { type Course, type Concept } from "./session";
export const sample = `Loss function: Loss measures the size of prediction errors. Training tries to minimize this number.

Parameters: Weights and biases are adjustable parameters. They determine predictions and therefore affect the loss function.

Gradient: The gradient is the vector of partial derivatives of the loss function with respect to the parameters. It points toward the steepest increase in loss.

Learning rate: The learning rate is a positive step size. Small steps can make progress slow. Large steps may cause overshoot.

Parameter update: Subtract the learning rate times the gradient from the current parameters to move downhill.

Minimum: Repeated parameter updates aim to reach a minimum of the loss. A local minimum need not be the best global solution.

Overshoot: An excessive learning rate may jump past a minimum, making the loss rise or oscillate.

Convergence: Parameter updates can stop when improvement in loss becomes negligible or the gradient is close to zero. A limit on iterations also prevents endless training.`;

export type Idea = {
  label: string;
  ask: string;
  parts: number[];
};
export type Outline = { title: string; ideas: Idea[] };
export const maxChars = 80000;
const stop = new Set(
  "that this with what which when where from these their into them each more then than they about other have will there also such your does being some after over under both это как для что при или его так между может могут через этом если она они быть".split(
    " ",
  ),
);
export function terms(text: string) {
  return new Set(
    (text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).filter(
      (w) => !stop.has(w),
    ),
  );
}
// Keep headings with the following paragraph. Split dense prose at sentence boundaries.
export function passages(text: string) {
  const rows = text
    .replace(/\r/g, "")
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const parts: string[] = [];
  let heading = "";
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i].replace(/^[-*#>]+\s*/, "");
    if (
      i + 1 < rows.length &&
      row.length < 64 &&
      !/[.!?。！？]$/.test(row) &&
      !heading
    ) {
      heading = row.replace(/:$/, "") + ": ";
      continue;
    }
    let rest = heading + row;
    heading = "";
    while (rest.length > 620) {
      const piece = rest.slice(0, 600);
      const end = Math.max(
        ...[". ", "? ", "! ", "。", "！", "？", "; "].map((t) =>
          piece.lastIndexOf(t),
        ),
      );
      const cut = end > 180 ? end + 1 : Math.max(400, piece.lastIndexOf(" "));
      parts.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) {
      // Separate definitions in continuous prose even when no blank lines survive extraction.
      const definitions = rest.split(
        /(?<=[.!?])\s+(?=[\p{Lu}][^.!?:]{0,40}(?:[:：]|\s(?:is|are|means|—|это)\s))/u,
      );
      parts.push(...definitions);
    }
  }
  // Avoid making each line of a PDF its own question.
  const units: string[] = [];
  for (const part of parts) {
    const last = units.at(-1);
    if (
      last &&
      last.length < 200 &&
      !/[.!?。！？]$/.test(last) &&
      !part.includes(":") &&
      last.length + part.length < 600
    )
      units[units.length - 1] += " " + part;
    else units.push(part);
  }
  return [...new Set(units)];
}
// The sample also works without a provider. The student asks for help,
// while the examiner asks Alex to reason through a concrete situation.
const sampleQuestions = [
  [
    "When we train a model, how do we tell how far off its predictions are? What does the loss function tell us to aim for?",
    "Alex, two models have different losses on the same examples. Which would you choose and why?",
  ],
  [
    "I keep hearing about model parameters. What can we actually change inside the model, and how does that affect its predictions?",
    "Alex, if the data stays the same, what can change a model’s predictions and therefore its loss?",
  ],
  [
    "I’m trying to picture a gradient on a hill. What does it measure, and which way does its arrow point?",
    "Alex, if you move a tiny distance in the direction of the gradient, what happens to the loss and why?",
  ],
  [
    "I understand we take steps during training. How does the learning rate control them, and what if we pick a bad value?",
    "Alex, one run barely moves and another jumps past the best point. What setting could explain both behaviors?",
  ],
  [
    "Once I have the gradient and a learning rate, how do I use them to update the parameters and go downhill?",
    "Alex, a weight has a positive gradient. Describe the update rule and tell me which way the weight moves.",
  ],
  [
    "If training reaches a minimum, what have we found? I’m unsure whether that means we have the best possible result.",
    "Alex, the loss is lower here than at every nearby point. Can you conclude this is the best solution overall? Why?",
  ],
  [
    "Sometimes training jumps past the point we want. What causes overshoot, and what would I notice in the loss?",
    "Alex, the loss starts bouncing back and forth after a change in step size. What might have happened?",
  ],
  [
    "I don’t want to keep training forever. What signs of convergence should I look for, and when else might I stop?",
    "Alex, the training budget is nearly used up. What evidence would you check before deciding to end the run?",
  ],
];
const samplePairs = new Map(
  passages(sample).map((part, i) => [part, sampleQuestions[i]]),
);
export function localOutline(parts: string[], title: string): Outline {
  return {
    title,
    ideas: parts.map((p, i) => {
      const start = p.split(/[:：]|\s+(?:is|are|means|refers to|—|это)\s+/i)[0];
      const label =
        start
          .split(/\s+/)
          .slice(0, 5)
          .join(" ")
          .slice(0, 42)
          .replace(/[.,!?]+$/, "") || "Idea " + (i + 1);
      const prompts = /[а-яё]/i.test(p)
        ? [
            `Я впервые встречаю понятие «${label}». Можешь объяснить его простыми словами и привести пример?`,
            `Поможешь разобраться в теме «${label}»? Как это работает и почему это важно?`,
            `Я пока не представляю, что такое «${label}». Как мне распознать это на практике?`,
          ]
        : [
            `I’m new to “${label}”. Could you explain what it means in simple terms and give me an example?`,
            `I’m trying to understand “${label}”. How does it work, and why does it matter here?`,
            `I’m having trouble picturing “${label}”. What should I look for to recognize it in practice?`,
          ];
      return {
        label,
        parts: [i + 1],
        ask: samplePairs.get(p)?.[0] ?? prompts[i % prompts.length],
      };
    }),
  };
}
export function localExam(label: string, source: string) {
  return (
    samplePairs.get(source)?.[1] ??
    (/[а-яё]/i.test(source)
      ? `Алекс, по каким ключевым признакам можно отличить «${label}» от похожих понятий? Обоснуй ответ.`
      : `Alex, which defining features would help you distinguish “${label}” from similar ideas? Explain your reasoning.`)
  );
}
export function assemble(
  batches: { outline: Outline; parts: string[] }[],
): Course {
  const nodes: Concept[] = [],
    references: Record<string, string> = {};
  for (const { outline, parts } of batches) {
    for (const idea of outline.ideas) {
      const id = "n" + nodes.length;
      nodes.push({ id, label: idea.label, ask: idea.ask, note: "" });
      references[id] = idea.parts.map((i) => parts[i - 1]).join("\n");
    }
  }
  return { topic: batches[0].outline.title, nodes, references };
}
