import type { UserRole } from "@forge/core/auth/types";

/** The design system's raw values. Components read them through `useTheme`. */

export type ColorScheme = "light" | "dark";

export type Colors = {
  background: string;
  surface: string;
  raised: string;
  line: string;
  /** The chosen part of a segmented control, above `raised`. */
  segment: string;
  text: string;
  muted: string;
  faint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  scrim: string;
  /** Bottom sheets, a step away from the page so grouped rows still show. */
  sheet: string;
  /** Tint of floating glass where the system doesn't draw its own. */
  glass: string;
  glassEdge: string;
  /** The chosen item on glass. */
  lens: string;
};

type BaseColors = Omit<Colors, "accent" | "accentSoft" | "onAccent">;
type AccentColors = Pick<Colors, "accent" | "accentSoft" | "onAccent">;

const base: Record<ColorScheme, BaseColors> = {
  dark: {
    background: "#141413",
    surface: "#1f1e1d",
    raised: "#2b2a28",
    line: "#33312f",
    segment: "#45433f",
    text: "#f7f5f0",
    muted: "#aeaba3",
    faint: "#8f8c84",
    success: "#7ddcaa",
    successSoft: "#7ddcaa1f",
    warning: "#f2b87c",
    warningSoft: "#f2b87c1f",
    danger: "#ff9d90",
    dangerSoft: "#ff9d901f",
    scrim: "#00000099",
    sheet: "#1a1918",
    glass: "#35343194",
    glassEdge: "#ffffff24",
    lens: "#ffffff1f",
  },
  light: {
    background: "#f7f5f1",
    surface: "#ffffff",
    raised: "#ebe8e2",
    line: "#e6e2db",
    segment: "#ffffff",
    text: "#1c1b19",
    muted: "#5b5851",
    faint: "#6f6b63",
    success: "#17714a",
    successSoft: "#17714a1a",
    warning: "#9a5412",
    warningSoft: "#9a54121a",
    danger: "#b3261e",
    dangerSoft: "#b3261e14",
    scrim: "#1c1b1959",
    sheet: "#f7f5f1",
    glass: "#ffffff9e",
    glassEdge: "#ffffffd9",
    lens: "#1c1b1914",
  },
};

/** Coach is red and athlete is green, as on the web. Signed-out screens stay neutral. */
const accents: Record<ColorScheme, Record<UserRole | "neutral", AccentColors>> = {
  dark: {
    coach: { accent: "#ff8674", accentSoft: "#ff867424", onAccent: "#200806" },
    athlete: { accent: "#6fd99a", accentSoft: "#6fd99a24", onAccent: "#06170d" },
    neutral: { accent: "#f7f5f0", accentSoft: "#f7f5f01f", onAccent: "#141413" },
  },
  light: {
    coach: { accent: "#c93a26", accentSoft: "#c93a2614", onAccent: "#ffffff" },
    athlete: { accent: "#1b7a48", accentSoft: "#1b7a4814", onAccent: "#ffffff" },
    neutral: { accent: "#1c1b19", accentSoft: "#1c1b1914", onAccent: "#ffffff" },
  },
};

export function colorsFor(scheme: ColorScheme, role: UserRole | "neutral"): Colors {
  return { ...base[scheme], ...accents[scheme][role] };
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 26, full: 999 } as const;

/** Soft tints that tell people apart in a list. */
export const PERSON_TINTS: Record<ColorScheme, readonly { background: string; text: string }[]> = {
  dark: [
    { background: "#3d2c26", text: "#eeb7a0" },
    { background: "#26352d", text: "#a5d3b7" },
    { background: "#29303f", text: "#aebfe6" },
    { background: "#393022", text: "#e2c48b" },
    { background: "#362a3a", text: "#d3b0de" },
  ],
  light: [
    { background: "#f3ddd3", text: "#7d3d25" },
    { background: "#d8e8dd", text: "#24573a" },
    { background: "#dbe2f3", text: "#33477c" },
    { background: "#f0e4c9", text: "#6a4c12" },
    { background: "#ebdcef", text: "#653b73" },
  ],
};

/** Room above the content for the floating buttons. */
export const TOP_BAR_HEIGHT = 56;

/** Smallest comfortable touch target. */
export const TOUCH_SIZE = 44;

/** Keeps line lengths readable on tablets and the web. */
export const CONTENT_WIDTH = 640;

export const fonts = {
  regular: "Geist_400Regular",
  medium: "Geist_500Medium",
  semibold: "Geist_600SemiBold",
  /** Titles. Geometric, like the Forge wordmark. */
  heading: "Sora_600SemiBold",
  display: "Sora_700Bold",
} as const;

export const typeScale = {
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, letterSpacing: -1 },
  title: { fontFamily: fonts.display, fontSize: 21, lineHeight: 28, letterSpacing: -0.5 },
  heading: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 24, letterSpacing: -0.3 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
} as const;

/** Inputs show focus with their border, so the browser's own ring is turned off. */
export const NO_FOCUS_RING = { outlineStyle: "solid", outlineWidth: 0 } as const;
