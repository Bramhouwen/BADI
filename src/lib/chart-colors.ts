/**
 * Chart colours in the lifestyle palette. A single series is umber. Clay,
 * slate blue and olive tell activities apart; checked for colour vision
 * deficiency on white, and every chart with them also has a legend or labels.
 */
export const CHART = {
  main: "#443a35",
  soft: "#c5b49d",
  /** Light to dark, for the calendar. */
  steps: ["#efe9df", "#ddd0ba", "#c5b49d", "#a08d76", "#74645a", "#443a35"],
  clay: "#b3623f",
  slate: "#4a7c96",
  olive: "#8a8f3f",
  grid: "rgba(68,58,53,0.12)",
  track: "#efe9df",
} as const;
