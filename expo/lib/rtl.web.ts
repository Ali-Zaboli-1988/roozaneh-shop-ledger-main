/** The whole app is Persian: rows, back arrows and tabs run right to left. */
export function applyRTL() {
  document.documentElement.dir = "rtl";
  document.documentElement.lang = "fa";
}
