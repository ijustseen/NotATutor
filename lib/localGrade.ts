import { sampleAssessment } from "./demo";
import type { Status } from "./session";

// Small offline vocabulary. Preserve word order for causal and state changes.
const concepts = [
  /^(increase|grow|ris(e|ing)|higher|uphill|возраст|раст|увелич|рост|вверх)/,
  /^(decreas|reduc|lower|declin|fall|downhill|пада|убыв|уменьш|сниж|вниз)/,
  /^(heat|warm|нагрев|тепл)/,
  /^(cool|chill|охлажд|остыв)/,
  /^(vapou?r|steam|gas$|пар$|пара$|газ)/,
  /^(liquid|жидк)/,
  /^(water|вод[аыуой])/,
  /^(evaporat|испар)/,
  /^(condens|конденс)/,
  /^(predict|forecast|прогноз|предсказ)/,
  /^(mistake|error|inaccura|ошиб|погреш)/,
  /^(loss|потер)/,
  /^(gradient|градиент)/,
  /^(speed|velocity|скорост)/,
  /^(accelerat|ускор)/,
  /^(force|сил[аы])/,
  /^(cause|trigger|вызыва|привод)/,
  /^(prevent|inhibit|предотвращ)/,
  /^(turn|become|transform|convert|превращ|переход)/,
];
function units(text: string) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).flatMap((word) => {
    const id = concepts.findIndex((r) => r.test(word));
    if (id >= 0) return [String(id)];
    if (
      word.length < 4 ||
      /^(that|this|from|when|with|into|what|these|which|about|their|это|когда|если|котор.*)$/.test(
        word,
      )
    )
      return [];
    return [word.replace(/(ing|ed|es|s|ами|ого|ение|ения|ов|ый|ая|ые)$/, "")];
  });
}
function relation(text: string, ignore: Set<string>) {
  const values = units(text);
  const terms = [...new Set(values.filter((x) => !ignore.has(x)))];
  const negative = /(^|\s)(not|never|cannot|не|нет)(\s|$)|n['’]t\b/i.test(text);
  return { terms, negative, values };
}
export function localGrade(
  label: string,
  note: string,
  reference: string,
): Status {
  if (!note.trim()) return "empty";
  if (note.trim() === reference.trim()) return "solid";
  const ignore = new Set(units(label));
  const reply = relation(note, ignore);
  const clauses = reference.split(/[.!?;\n]+/).map((x) => relation(x, ignore));
  const matches = clauses
    .map((c) => ({
      ...c,
      shared: c.terms.filter((t) => reply.terms.includes(t)),
    }))
    .sort((a, b) => b.shared.length - a.shared.length);
  const best = matches[0];
  const known = sampleAssessment(reference, note);
  if (known === "wrong") return known;
  if (
    best.shared.length &&
    best.negative !== reply.negative &&
    !/not (necessarily|always)|need not/i.test(note)
  )
    return "wrong";
  if (known) return known;
  for (const [a, b] of [
    ["0", "1"],
    ["2", "3"],
    ["16", "17"],
  ]) {
    const polarity = (v: string[]) =>
      Number(v.includes(a)) - Number(v.includes(b));
    if (polarity(best.values) * polarity(reply.values) < 0) return "wrong";
  }
  const direction = (v: string[]) =>
    v.includes("4") && v.includes("5")
      ? Math.sign(v.indexOf("4") - v.indexOf("5"))
      : 0;
  if (direction(best.values) * direction(reply.values) < 0) return "wrong";
  if (!best.shared.length) return "wrong";
  const precision = best.shared.length / reply.terms.length;
  const coverage = best.shared.length / best.terms.length;
  return coverage >= 0.6 || (precision >= 0.65 && best.shared.length >= 2)
    ? "solid"
    : "partial";
}
