// Shared display helpers — ported from the web app's shared.tsx.

import { parseDay } from "./model";

export const monthName = (m: string): string =>
  parseDay(m + "-01").toLocaleDateString("en", { month: "long" });

/** Jan–Feb Winter, Mar–May Spring, Jun–Aug Summer, Sep–Nov Autumn, Dec Winter. */
export function seasonFor(m: number): { name: string; image: number } {
  return m <= 2 || m === 12
    ? { name: "Winter", image: 0 }
    : m <= 5
      ? { name: "Spring", image: 1 }
      : m <= 8
        ? { name: "Summer", image: 2 }
        : { name: "Autumn", image: 3 };
}

/** Static requires — Metro needs literal paths, so map the index explicitly. */
export function seasonImage(image: number) {
  switch (image) {
    case 0:
      return require("../assets/season-0.webp");
    case 1:
      return require("../assets/season-1.webp");
    case 2:
      return require("../assets/season-2.webp");
    default:
      return require("../assets/season-3.webp");
  }
}

export const plural = (n: number, word: string): string =>
  `${n} ${word}${n === 1 ? "" : "s"}`;
