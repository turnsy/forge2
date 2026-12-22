import type { UserRole } from "@forge/core/auth/types";
import { createContext, useContext, type ReactNode } from "react";
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import { colorsFor, type Colors, type ColorScheme } from "./tokens";

export type ThemeRole = UserRole | "neutral";
export type Theme = { scheme: ColorScheme; role: ThemeRole; colors: Colors };

const themes = new Map<string, Theme>();

/** Themes are shared objects, so styles can be cached against them. */
export function getTheme(scheme: ColorScheme, role: ThemeRole): Theme {
  const key = `${scheme}-${role}`;
  let theme = themes.get(key);
  if (!theme) {
    theme = { scheme, role, colors: colorsFor(scheme, role) };
    themes.set(key, theme);
  }
  return theme;
}

const ThemeContext = createContext<Theme>(getTheme("dark", "neutral"));

export function ThemeProvider({
  role = "neutral",
  scheme,
  children,
}: {
  role?: ThemeRole;
  /** Overrides the device setting, for Storybook and tests. */
  scheme?: ColorScheme;
  children: ReactNode;
}) {
  const device = useColorScheme();
  const resolved = scheme ?? (device === "light" ? "light" : "dark");
  return <ThemeContext.Provider value={getTheme(resolved, role)}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

type NamedStyles<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };

/** Themed `StyleSheet.create`: one stylesheet per theme, built on first use. */
export function makeStyles<T extends NamedStyles<T>>(
  create: (colors: Colors) => T & NamedStyles<unknown>,
): () => T {
  const cache = new WeakMap<Theme, T>();
  return function useStyles() {
    const theme = useTheme();
    let styles = cache.get(theme);
    if (!styles) {
      styles = StyleSheet.create(create(theme.colors)) as T;
      cache.set(theme, styles);
    }
    return styles;
  };
}
