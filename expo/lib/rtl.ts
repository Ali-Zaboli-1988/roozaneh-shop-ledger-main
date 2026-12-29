import { I18nManager } from "react-native";

/** The whole app is Persian: rows, back arrows and tabs run right to left. */
export function applyRTL() {
  I18nManager.allowRTL(true);
  if (!I18nManager.isRTL) I18nManager.forceRTL(true);
}
