import { contrastRatio } from "./contrast";
import { DONE_HEX, isStatusKey, nextStatus, STATUS_META, STATUS_ORDER, statusLabel } from "./status";

describe("STATUS_META", () => {
  it("uses the four mandated Monday-style hexes verbatim", () => {
    expect(STATUS_META.working.hex).toBe("#fdab3d");
    expect(STATUS_META.done.hex).toBe("#00c875");
    expect(STATUS_META.stuck.hex).toBe("#e2445c");
    expect(STATUS_META.scheduled.hex).toBe("#579bfc");
  });

  it("uses the mandated labels", () => {
    expect(STATUS_META.working.label).toBe("Working on it");
    expect(STATUS_META.done.label).toBe("Done");
    expect(STATUS_META.stuck.label).toBe("Stuck");
    expect(STATUS_META.scheduled.label).toBe("Scheduled");
  });

  it("exposes DONE_HEX as the celebration colour", () => {
    expect(DONE_HEX).toBe("#00c875");
  });

  it("keeps every pill pair at or above the 4.5:1 contrast rule", () => {
    for (const key of STATUS_ORDER) {
      const meta = STATUS_META[key];
      expect({ key, ratio: contrastRatio(meta.hex, meta.ink) }).toEqual({
        key,
        ratio: expect.any(Number),
      });
      expect(contrastRatio(meta.hex, meta.ink)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("covers exactly the four statuses", () => {
    expect(Object.keys(STATUS_META).sort()).toEqual(["done", "scheduled", "stuck", "working"]);
    expect(STATUS_ORDER).toHaveLength(4);
  });
});

describe("nextStatus", () => {
  it("cycles working -> done -> stuck -> scheduled -> working", () => {
    expect(nextStatus("working")).toBe("done");
    expect(nextStatus("done")).toBe("stuck");
    expect(nextStatus("stuck")).toBe("scheduled");
    expect(nextStatus("scheduled")).toBe("working");
  });

  it("returns to the starting status after a full lap", () => {
    let key = STATUS_ORDER[0];
    for (let step = 0; step < STATUS_ORDER.length; step += 1) {
      key = nextStatus(key);
    }
    expect(key).toBe(STATUS_ORDER[0]);
  });
});

describe("isStatusKey", () => {
  it("accepts the four keys and rejects everything else", () => {
    expect(isStatusKey("working")).toBe(true);
    expect(isStatusKey("scheduled")).toBe(true);
    expect(isStatusKey("done-ish")).toBe(false);
    expect(isStatusKey(undefined)).toBe(false);
    expect(isStatusKey(3)).toBe(false);
  });
});

describe("statusLabel", () => {
  it("mirrors the metadata labels", () => {
    expect(statusLabel("scheduled")).toBe("Scheduled");
  });
});
