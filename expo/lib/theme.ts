import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// فروش‌یار: a shop's invoice booklet that stamps and sends itself. Stamp-ink indigo on paper-neutral ground,
// Vazirmatn type, statuses drawn as tilted stamps.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f5f5f7",
    foreground: "#14152b",
    card: "#ffffff",
    cardForeground: "#14152b",
    primary: "#2e36a8",
    primaryForeground: "#ffffff",
    secondary: "#e9e9ee",
    secondaryForeground: "#14152b",
    muted: "#e9e9ee",
    mutedForeground: "#5e6072",
    destructive: "#c8102e",
    destructiveForeground: "#ffffff",
    border: "#e2e2e9",
    input: "#ebebf1",
  },
  dark: {
    background: "#0d0e1a",
    foreground: "#f2f3fa",
    card: "#191b2c",
    cardForeground: "#f2f3fa",
    primary: "#98a0ff",
    primaryForeground: "#0d0e33",
    secondary: "#262840",
    secondaryForeground: "#f2f3fa",
    muted: "#262840",
    mutedForeground: "#a0a3b8",
    destructive: "#ff6b6b",
    destructiveForeground: "#1a0000",
    border: "#2e3048",
    input: "#262840",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
