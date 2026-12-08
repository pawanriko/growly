// Growly themes — same four themes as the web app.
// Light (Daylight): fresh greens + bluish-green + warm golden on soft beige.
// Dark (Moonlight): deep blue night + a little golden glow + greens.
// Dawn and Mist are the two extra soft themes from Profile.

export type ThemeChoice = "light" | "dark" | "dawn" | "mist";

export const themes: { id: ThemeChoice; label: string }[] = [
  { id: "light", label: "Daylight" },
  { id: "dark", label: "Moonlight" },
  { id: "dawn", label: "Dawn" },
  { id: "mist", label: "Mist" },
];

export type Palette = {
  bg: string;
  surface: string;
  surfaceMuted: string;
  card: string;
  text: string;
  textMuted: string;
  green: string;
  deepGreen: string;
  bluishGreen: string;
  golden: string;
  goldenSoft: string;
  border: string;
  headerBg: string;
  // iOS 26 Liquid Glass tokens (pure styles, no blur dependency):
  // translucent fill, light rim, bright top edge, glossy sheen overlay.
  glassBg: string;
  glassBorder: string;
  glassTop: string;
  glassSheen: string;
  nightWash: string;
  track: string;
  danger: string;
  shadow: string;
};

export const palettes: Record<ThemeChoice, Palette> = {
  light: {
    bg: "#F6F1E3",
    surface: "#FFFDF6",
    surfaceMuted: "#EFE7D3",
    card: "#FFFFFF",
    text: "#22301F",
    textMuted: "#6B7A63",
    green: "#2E7D4F",
    deepGreen: "#1E5B38",
    bluishGreen: "#3FA08A",
    golden: "#E9B44C",
    goldenSoft: "#F5D99A",
    border: "#E2D9BE",
    headerBg: "rgba(255, 253, 246, 0.82)",
    glassBg: "rgba(255, 255, 255, 0.45)",
    glassBorder: "rgba(255, 255, 255, 0.60)",
    glassTop: "rgba(255, 255, 255, 0.90)",
    glassSheen: "rgba(255, 255, 255, 0.30)",
    nightWash: "rgba(0,0,0,0)",
    track: "#E7DFC8",
    danger: "#B4452F",
    shadow: "rgba(34, 48, 31, 0.18)",
  },
  dark: {
    bg: "#0D1B2E",
    surface: "#12263F",
    surfaceMuted: "#1B3A5C",
    card: "#14273F",
    text: "#EAF2E3",
    textMuted: "#9DB4A6",
    green: "#7FB069",
    deepGreen: "#14532D",
    bluishGreen: "#5CB8A6",
    golden: "#E9B44C",
    goldenSoft: "#6B5A2E",
    border: "#24405F",
    headerBg: "rgba(18, 38, 63, 0.82)",
    glassBg: "rgba(255, 255, 255, 0.10)",
    glassBorder: "rgba(255, 255, 255, 0.22)",
    glassTop: "rgba(255, 255, 255, 0.45)",
    glassSheen: "rgba(255, 255, 255, 0.14)",
    nightWash: "rgba(13, 27, 46, 0.38)",
    track: "#1E3A56",
    danger: "#E07856",
    shadow: "rgba(0, 0, 0, 0.45)",
  },
  dawn: {
    bg: "#FBEFE3",
    surface: "#FFF9F1",
    surfaceMuted: "#F5DFCB",
    card: "#FFFFFF",
    text: "#3A2A20",
    textMuted: "#8A6F5C",
    green: "#5B8A5A",
    deepGreen: "#3E6B3F",
    bluishGreen: "#7FA98F",
    golden: "#E8A85C",
    goldenSoft: "#F7D9AE",
    border: "#EBD8C3",
    headerBg: "rgba(255, 249, 241, 0.85)",
    glassBg: "rgba(255, 255, 255, 0.45)",
    glassBorder: "rgba(255, 255, 255, 0.60)",
    glassTop: "rgba(255, 255, 255, 0.90)",
    glassSheen: "rgba(255, 255, 255, 0.30)",
    nightWash: "rgba(0,0,0,0)",
    track: "#F0DFCB",
    danger: "#B4452F",
    shadow: "rgba(58, 42, 32, 0.16)",
  },
  mist: {
    bg: "#EAF0EC",
    surface: "#F7FAF8",
    surfaceMuted: "#DCE7DE",
    card: "#FFFFFF",
    text: "#24332E",
    textMuted: "#64766C",
    green: "#3E7D5B",
    deepGreen: "#2A5C42",
    bluishGreen: "#5FA8A0",
    golden: "#D9A441",
    goldenSoft: "#EED9A0",
    border: "#D3DED8",
    headerBg: "rgba(247, 250, 248, 0.85)",
    glassBg: "rgba(255, 255, 255, 0.50)",
    glassBorder: "rgba(255, 255, 255, 0.65)",
    glassTop: "rgba(255, 255, 255, 0.90)",
    glassSheen: "rgba(255, 255, 255, 0.32)",
    nightWash: "rgba(0,0,0,0)",
    track: "#DDE7DF",
    danger: "#B4452F",
    shadow: "rgba(36, 51, 46, 0.15)",
  },
};

/** Sun icon in day mode, moon icon in night mode (web parity). */
export function isNightTheme(theme: ThemeChoice): boolean {
  return theme === "dark";
}

export function nextTheme(current: ThemeChoice): ThemeChoice {
  const i = themes.findIndex((t) => t.id === current);
  return themes[(i + 1) % themes.length].id;
}
