import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoData } from "../data/demo";
import type { BoardData } from "../types";
import {
  BOARD_VERSION,
  isBoardData,
  loadBoard,
  resetBoard,
  STORAGE_KEY,
  saveBoard,
} from "./storage";

function readRaw(): unknown {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw === null ? null : JSON.parse(raw);
}

describe("storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("round-trips a saved board exactly", () => {
    const board = createDemoData();
    saveBoard(board);

    expect(loadBoard()).toEqual(board);
    expect(readRaw()).toEqual(board);
  });

  it("persists under the versioned key", () => {
    expect(STORAGE_KEY).toBe("tuesday-com:board:v1");
    saveBoard(createDemoData());
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("falls back to demo data when nothing is stored", () => {
    expect(loadBoard()).toEqual(createDemoData());
  });

  it("falls back to demo data for unparseable JSON", () => {
    window.localStorage.setItem(STORAGE_KEY, "{ not json");
    expect(loadBoard()).toEqual(createDemoData());
  });

  it("falls back to demo data for a version mismatch", () => {
    const stale = { ...createDemoData(), version: 2 };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stale));
    expect(loadBoard()).toEqual(createDemoData());
  });

  it("falls back to demo data when groups are missing", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: BOARD_VERSION }));
    expect(loadBoard()).toEqual(createDemoData());
  });

  it("falls back to demo data for an invalid status key", () => {
    const board = createDemoData();
    const corrupted = JSON.parse(JSON.stringify(board)) as BoardData;
    (corrupted.groups[0].tasks[0] as unknown as { status: string }).status = "napping";
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(corrupted));

    expect(loadBoard()).toEqual(createDemoData());
  });

  it("falls back to demo data for an invalid priority key", () => {
    const corrupted = JSON.parse(JSON.stringify(createDemoData())) as BoardData;
    (corrupted.groups[0].tasks[0] as unknown as { priority: string }).priority = "urgent";
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(corrupted));

    expect(loadBoard()).toEqual(createDemoData());
  });

  it("falls back to demo data for a malformed due date", () => {
    const corrupted = JSON.parse(JSON.stringify(createDemoData())) as BoardData;
    (corrupted.groups[0].tasks[0] as unknown as { dueDate: string }).dueDate = "15/06/2030";
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(corrupted));

    expect(loadBoard()).toEqual(createDemoData());
  });

  it("never throws when the payload is not an object", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify("nope"));
    expect(() => loadBoard()).not.toThrow();
    expect(loadBoard()).toEqual(createDemoData());
  });

  it("swallows persistence failures instead of breaking a render", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(() => saveBoard(createDemoData())).not.toThrow();
  });

  it("returns demo data when reading throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(loadBoard()).toEqual(createDemoData());
  });

  it("resetBoard returns fresh demo data and persists it", () => {
    saveBoard({ version: 1, groups: [] });
    const fresh = resetBoard();

    expect(fresh).toEqual(createDemoData());
    expect(readRaw()).toEqual(fresh);
  });
});

describe("isBoardData", () => {
  it("accepts a valid board", () => {
    expect(isBoardData(createDemoData())).toBe(true);
  });

  it("rejects null, arrays, and shape drift", () => {
    expect(isBoardData(null)).toBe(false);
    expect(isBoardData([])).toBe(false);
    expect(isBoardData({ version: 1, groups: [{ id: "g" }] })).toBe(false);
  });
});
