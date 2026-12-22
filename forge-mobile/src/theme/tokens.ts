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
};

type BaseColors = Omit<Colors, "accent" | "accentSoft" | "onAccent">;
type AccentColors = Pick<Colors, "accent" | "accentSoft" | "onAccent">;

const base: Record<ColorScheme, BaseColors> = {
  dark: {
    background: "#09090b",
    surface: "#131315",
    raised: "#1f1f23",
    line: "#27272a",
    segment: "#38383e",
    text: "#fafafa",
    muted: "#a1a1aa",
    faint: "#85858f",
    success: "#6ee7b7",
    successSoft: "#6ee7b71f",
    warning: "#fdba74",
    warningSoft: "#fdba741f",
    danger: "#fca5a5",
    dangerSoft: "#fca5a51f",
    scrim: "#000000a6",
  },
  light: {
    background: "#fafafa",
    surface: "#ffffff",
    raised: "#efeff1",
    line: "#e4e4e7",
    segment: "#ffffff",
    text: "#18181b",
    muted: "#52525b",
    faint: "#6b6b75",
    success: "#047857",
    successSoft: "#0478571a",
    warning: "#b45309",
    warningSoft: "#b453091a",
    danger: "#b91c1c",
    dangerSoft: "#b91c1c14",
    scrim: "#18181b66",
  },
};

/** Coach is red and athlete is green, as on the web. Signed-out screens stay neutral. */
const accents: Record<ColorScheme, Record<UserRole | "neutral", AccentColors>> = {
  dark: {
    coach: { accent: "#f87171", accentSoft: "#f8717124", onAccent: "#1c0707" },
    athlete: { accent: "#4ade80", accentSoft: "#4ade8024", onAccent: "#04170b" },
    neutral: { accent: "#fafafa", accentSoft: "#fafafa1f", onAccent: "#09090b" },
  },
  light: {
    coach: { accent: "#dc2626", accentSoft: "#dc262614", onAccent: "#ffffff" },
    athlete: { accent: "#15803d", accentSoft: "#15803d14", onAccent: "#ffffff" },
    neutral: { accent: "#18181b", accentSoft: "#18181b14", onAccent: "#ffffff" },
  },
};

export function colorsFor(scheme: ColorScheme, role: UserRole | "neutral"): Colors {
  return { ...base[scheme], ...accents[scheme][role] };
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 999 } as const;

/** Smallest comfortable touch target. */
export const TOUCH_SIZE = 44;

/** Keeps line lengths readable on tablets and the web. */
export const CONTENT_WIDTH = 640;

export const fonts = {
  regular: "Geist_400Regular",
  medium: "Geist_500Medium",
  semibold: "Geist_600SemiBold",
} as const;

export const typeScale = {
  display: { fontFamily: fonts.semibold, fontSize: 32, lineHeight: 38, letterSpacing: -0.8 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
} as const;

/** Inputs show focus with their border, so the browser's own ring is turned off. */
export const NO_FOCUS_RING = { outlineStyle: "solid", outlineWidth: 0 } as const;
