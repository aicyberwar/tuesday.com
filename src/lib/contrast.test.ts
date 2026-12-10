import { contrastRatio, meetsContrastMinimum, parseHex, relativeLuminance } from "./contrast";

describe("parseHex", () => {
  it("parses six-digit hex with and without the leading hash", () => {
    expect(parseHex("#00c875")).toEqual({ r: 0, g: 200, b: 117 });
    expect(parseHex("00c875")).toEqual({ r: 0, g: 200, b: 117 });
  });

  it("expands three-digit shorthand", () => {
    expect(parseHex("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex("#0f0")).toEqual({ r: 0, g: 255, b: 0 });
  });

  it("rejects malformed values", () => {
    expect(() => parseHex("#12345")).toThrow(/Invalid hex/);
    expect(() => parseHex("rebeccapurple")).toThrow(/Invalid hex/);
  });
});

describe("relativeLuminance", () => {
  it("is 0 for black and 1 for white", () => {
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 6);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 6);
  });

  it("orders mid tones between the extremes", () => {
    const mid = relativeLuminance("#808080");
    expect(mid).toBeGreaterThan(0.2);
    expect(mid).toBeLessThan(0.3);
  });
});

describe("contrastRatio", () => {
  it("returns 21 for black on white regardless of argument order", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
  });

  it("returns 1 for identical colours", () => {
    expect(contrastRatio("#579bfc", "#579bfc")).toBeCloseTo(1, 6);
  });

  it("matches the published ratio for the Stuck pill with near-black ink", () => {
    expect(contrastRatio("#e2445c", "#141414")).toBeGreaterThan(4.5);
  });
});

describe("meetsContrastMinimum", () => {
  it("defaults to the repo 4.5:1 threshold", () => {
    expect(meetsContrastMinimum("#ffffff", "#000000")).toBe(true);
    expect(meetsContrastMinimum("#eeeeee", "#ffffff")).toBe(false);
  });

  it("honours a custom threshold", () => {
    expect(meetsContrastMinimum("#767676", "#ffffff", 4)).toBe(true);
    expect(meetsContrastMinimum("#767676", "#ffffff", 5)).toBe(false);
  });
});
