import { passages, sample, assemble, localOutline } from "./material";

// Match the source passage, since live planning can reorder or merge topics.
const topics = passages(sample);
const parts = [topics[0], topics[3], topics[5], topics[6]];
export const demoSize = parts.length;

export function quickDemo() {
  const outline = localOutline(parts, "Gradient Descent");
  outline.ideas[0].label = "Loss";
  return {
    course: { ...assemble([{ outline, parts }]), demo: true },
    text: parts.join("\n\n"),
  };
}
const choices = [
  [
    [
      "Loss measures prediction errors. Lower loss is better.",
      "Higher loss means predictions are getting more accurate.",
    ],
    [
      "A bigger prediction error is a sign of better accuracy.",
      "A smaller prediction error usually means lower loss.",
    ],
  ],
  [
    [
      "Parameters stay fixed throughout training and never affect predictions.",
      "We adjust weights and biases to change predictions and loss.",
    ],
    [
      "Changing a weight can change a prediction.",
      "Changing weights cannot affect the model’s predictions.",
    ],
  ],
  [
    [
      "The gradient points toward the steepest increase in loss.",
      "The gradient points toward the steepest decrease in loss.",
    ],
    [
      "Following the gradient takes us downhill.",
      "Following the gradient takes us uphill, increasing loss.",
    ],
  ],
  [
    [
      "A higher learning rate always improves accuracy.",
      "The learning rate sets step size. Big steps can overshoot and raise loss.",
    ],
    [
      "Small steps can slow training. Huge ones may overshoot.",
      "Even a huge step can never overshoot.",
    ],
  ],
  [
    [
      "Subtract the learning rate times the gradient from the parameters.",
      "Add the learning rate times the gradient to move downhill.",
    ],
    [
      "A positive gradient means we increase the weight.",
      "A positive gradient means we decrease the weight.",
    ],
  ],
  [
    [
      "A local minimum always has the lowest loss everywhere.",
      "A local minimum has the lowest loss nearby, not necessarily everywhere.",
    ],
    [
      "Another valley could have a lower loss.",
      "Every valley has exactly the same minimum loss.",
    ],
  ],
  [
    [
      "A high learning rate can jump past the minimum and raise loss.",
      "Overshoot happens because the learning rate is too small.",
    ],
    [
      "Smaller steps make overshoot more likely.",
      "A big step can cross the minimum and make loss rise.",
    ],
  ],
  [
    [
      "Convergence means loss is rising faster and faster.",
      "We can stop when loss barely changes or the gradient is near zero.",
    ],
    [
      "Tiny improvements in loss can signal convergence.",
      "A rapidly growing loss signals convergence.",
    ],
  ],
];
export function demoReplies(
  reference: string,
  label: string,
  followUp: boolean,
) {
  const indices = reference
    .split("\n")
    .map((p) => topics.indexOf(p))
    .filter((i) => i >= 0);
  const index =
    indices.find((i) =>
      label.toLowerCase().includes(topics[i].split(":")[0].toLowerCase()),
    ) ?? indices[0];
  return choices[index]?.[followUp ? 1 : 0];
}

// Recognize the sample's key ideas and common reversals in local mode.
// Never use the chosen button or its position as a grade.
const rules = [
  [
    /prediction errors?|lower loss|less error|how (?:far off|wrong)/i,
    /higher loss.*(?:accurate|better)|bigger prediction error.*better/i,
  ],
  [
    /weights?.*(?:bias|predict)|adjustable parameters/i,
    /stay fixed|cannot affect/i,
  ],
  [
    /steepest (?:increase|ascent)|uphill|partial derivatives/i,
    /steepest (?:decrease|descent)|following.*downhill/i,
  ],
  [
    /step size|steps?.*(?:overshoot|slow)|slow.*overshoot/i,
    /always (?:improve|make)|never overshoot/i,
  ],
  [
    /subtract.*gradient|positive gradient.*decrease|opposite.*gradient/i,
    /add .*gradient|positive gradient.*increase/i,
  ],
  [
    /nearby|need not|another valley|not (?:always|necessarily)/i,
    /always has|every valley.*same/i,
  ],
  [
    /jump past|cross the minimum|excessive learning rate/i,
    /too small|smaller steps.*more likely/i,
  ],
  [
    /near zero|close to zero|barely changes|tiny improvements|negligible/i,
    /rising faster|rapidly growing/i,
  ],
];
export function sampleAssessment(reference: string, note: string) {
  const rule = rules[topics.indexOf(reference)];
  if (!rule) return;
  if (rule[1].test(note)) return "wrong";
  if (
    rule[0].test(note) &&
    !/\b(?:never|cannot|doesn’t|doesn't|does not)\b/i.test(note)
  )
    return "solid";
}
