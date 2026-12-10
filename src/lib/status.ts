import type { StatusKey } from "../types";

export interface StatusMeta {
  key: StatusKey;
  label: string;
  /** The mandated Monday-style pill colour (never altered for contrast). */
  hex: string;
  /**
   * Contrast-tested foreground ink for the pill. Near-black keeps every
   * mandated hex at or above the 4.5:1 rule locked by `status.test.ts`.
   */
  ink: string;
}

/** Click order: working -> done -> stuck -> scheduled -> working. */
export const STATUS_ORDER: readonly StatusKey[] = ["working", "done", "stuck", "scheduled"];

/** Colour of a completed task, reused for the celebration glow / progress fills. */
export const DONE_HEX = "#00c875";

export const STATUS_META: Record<StatusKey, StatusMeta> = {
  working: { key: "working", label: "Working on it", hex: "#fdab3d", ink: "#141414" },
  done: { key: "done", label: "Done", hex: DONE_HEX, ink: "#141414" },
  stuck: { key: "stuck", label: "Stuck", hex: "#e2445c", ink: "#141414" },
  scheduled: { key: "scheduled", label: "Scheduled", hex: "#579bfc", ink: "#141414" },
};

export function isStatusKey(value: unknown): value is StatusKey {
  return typeof value === "string" && (STATUS_ORDER as readonly string[]).includes(value);
}

/** Next status in the wrapping cycle (unknown keys fall back to `working`). */
export function nextStatus(key: StatusKey): StatusKey {
  const index = STATUS_ORDER.indexOf(key);
  return STATUS_ORDER[(index + 1) % STATUS_ORDER.length];
}

export function statusLabel(key: StatusKey): string {
  return STATUS_META[key].label;
}
