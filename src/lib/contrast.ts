/**
 * WCAG 2.1 relative-luminance and contrast-ratio helpers.
 *
 * These exist so the pill palettes can be *proved* accessible in unit tests
 * instead of eyeballed: `src/lib/status.test.ts` and `src/lib/priority.test.ts`
 * assert every background/ink pair clears the 4.5:1 rule from AGENTS.md.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Parses `#rgb` / `#rrggbb` (with or without the leading `#`). */
export function parseHex(hex: string): Rgb {
  const raw = hex.trim().replace(/^#/, "");
  const expanded =
    raw.length === 3
      ? raw
          .split("")
          .map((char) => char + char)
          .join("")
      : raw;

  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    throw new Error(`Invalid hex colour: ${hex}`);
  }

  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
  };
}

function channelToLinear(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of an sRGB colour, in `[0, 1]`. */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return (
    0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b)
  );
}

/** WCAG contrast ratio between two sRGB colours, always `>= 1`. */
export function contrastRatio(a: string, b: string): number {
  const luminanceA = relativeLuminance(a);
  const luminanceB = relativeLuminance(b);
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Convenience predicate for the repo-wide 4.5:1 minimum. */
export function meetsContrastMinimum(a: string, b: string, minimum = 4.5): boolean {
  return contrastRatio(a, b) >= minimum;
}
