import type { PriorityKey } from "../types";

export interface PriorityMeta {
  key: PriorityKey;
  label: string;
  /** Accent family name from DESIGN.md (Violet / Sky / Rose). */
  accent: string;
  /** Tinted chip background. */
  chip: string;
  /** Contrast-tested chip text colour. */
  ink: string;
  /** One-pixel accent border. */
  border: string;
}

/** Click order: low -> medium -> high -> low. */
export const PRIORITY_ORDER: readonly PriorityKey[] = ["low", "medium", "high"];

export const PRIORITY_META: Record<PriorityKey, PriorityMeta> = {
  low: {
    key: "low",
    label: "Low",
    accent: "Violet",
    chip: "#efe9ff",
    ink: "#5b34c9",
    border: "#c7b4f5",
  },
  medium: {
    key: "medium",
    label: "Medium",
    accent: "Sky",
    chip: "#e3f1ff",
    ink: "#0b6bb8",
    border: "#a8cdf0",
  },
  high: {
    key: "high",
    label: "High",
    accent: "Rose",
    chip: "#ffe8ec",
    ink: "#c22648",
    border: "#f2aabb",
  },
};

export function isPriorityKey(value: unknown): value is PriorityKey {
  return typeof value === "string" && (PRIORITY_ORDER as readonly string[]).includes(value);
}

/** Next priority in the wrapping cycle (unknown keys fall back to `low`). */
export function nextPriority(key: PriorityKey): PriorityKey {
  const index = PRIORITY_ORDER.indexOf(key);
  return PRIORITY_ORDER[(index + 1) % PRIORITY_ORDER.length];
}

export function priorityLabel(key: PriorityKey): string {
  return PRIORITY_META[key].label;
}
