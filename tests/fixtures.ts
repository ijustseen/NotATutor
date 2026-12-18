import { passages, sample } from "../lib/material";
export const perfect = passages(sample);
export const pitch = perfect.map((line, i) =>
  i < 3
    ? line
    : i === 3
      ? "Bigger learning rates always make the model more accurate."
      : "skip",
);
export const water = [
  "Evaporation: Liquid water turns into water vapor when heated by sunlight.",
  "Condensation: Water vapor cools and becomes liquid droplets after evaporation.",
  "Precipitation: Droplets formed by condensation fall as rain or snow.",
];
