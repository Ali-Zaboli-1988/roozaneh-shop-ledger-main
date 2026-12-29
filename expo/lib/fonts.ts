// Vazirmatn is loaded with the app, so Persian text looks the same on every phone.
export const FONT = {
  regular: "Vazirmatn_400Regular",
  medium: "Vazirmatn_500Medium",
  bold: "Vazirmatn_700Bold",
  black: "Vazirmatn_800ExtraBold",
} as const;

/** The font file for the weight a className asks for: Android cannot embolden a custom font cleanly. */
export function fontFor(className?: string): string {
  if (!className) return FONT.regular;
  if (/\bfont-(extrabold|black)\b/.test(className)) return FONT.black;
  if (/\bfont-(semibold|bold)\b/.test(className)) return FONT.bold;
  if (/\bfont-medium\b/.test(className)) return FONT.medium;
  return FONT.regular;
}
