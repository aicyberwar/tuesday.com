import { contrastRatio } from "./contrast";
import {
  isPriorityKey,
  nextPriority,
  PRIORITY_META,
  PRIORITY_ORDER,
  priorityLabel,
} from "./priority";

describe("PRIORITY_META", () => {
  it("uses the DESIGN.md accent families", () => {
    expect(PRIORITY_META.low.accent).toBe("Violet");
    expect(PRIORITY_META.medium.accent).toBe("Sky");
    expect(PRIORITY_META.high.accent).toBe("Rose");
  });

  it("labels the three levels", () => {
    expect(PRIORITY_META.low.label).toBe("Low");
    expect(PRIORITY_META.medium.label).toBe("Medium");
    expect(PRIORITY_META.high.label).toBe("High");
  });

  it("keeps every tinted chip pair at or above the 4.5:1 contrast rule", () => {
    for (const key of PRIORITY_ORDER) {
      const meta = PRIORITY_META[key];
      expect(contrastRatio(meta.chip, meta.ink)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("defines a one-pixel accent border per level", () => {
    for (const key of PRIORITY_ORDER) {
      expect(PRIORITY_META[key].border).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe("nextPriority", () => {
  it("cycles low -> medium -> high -> low", () => {
    expect(nextPriority("low")).toBe("medium");
    expect(nextPriority("medium")).toBe("high");
    expect(nextPriority("high")).toBe("low");
  });
});

describe("isPriorityKey", () => {
  it("accepts the three keys and rejects everything else", () => {
    expect(isPriorityKey("medium")).toBe(true);
    expect(isPriorityKey("urgent")).toBe(false);
    expect(isPriorityKey(null)).toBe(false);
  });
});

describe("priorityLabel", () => {
  it("mirrors the metadata labels", () => {
    expect(priorityLabel("high")).toBe("High");
  });
});
