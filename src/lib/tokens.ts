/**
 * Single source of truth for the cold-experimental palette.
 * Mirrored as CSS custom properties in src/app/globals.css.
 */
export const tokens = {
  void: "#0A1013",
  graphite: "#182125",
  frost: "#E6ECEB",
  alloy: "#A9B9BC",
  glacier: "#91BEB4",
  interference: "#89849F",
} as const;

export type TokenName = keyof typeof tokens;
export const tokenList = Object.entries(tokens) as [TokenName, string][];
