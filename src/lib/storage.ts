import { createDemoData } from "../data/demo";
import type { BoardData, TaskGroup, TaskItem } from "../types";
import { isPriorityKey } from "./priority";
import { isStatusKey } from "./status";

/** Versioned key: bump the suffix *and* `BOARD_VERSION` on a breaking shape change. */
export const STORAGE_KEY = "tuesday-com:board:v1";
export const BOARD_VERSION = 1;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Never throws: private-mode browsers and SSR hosts simply get `null`. */
function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function isTaskItem(value: unknown): value is TaskItem {
  if (!value || typeof value !== "object") return false;
  const task = value as Partial<TaskItem>;

  const dueDateOk =
    task.dueDate === null || (typeof task.dueDate === "string" && ISO_DATE.test(task.dueDate));

  return (
    typeof task.id === "string" &&
    task.id.length > 0 &&
    typeof task.title === "string" &&
    isStatusKey(task.status) &&
    isPriorityKey(task.priority) &&
    typeof task.owner === "string" &&
    dueDateOk
  );
}

export function isTaskGroup(value: unknown): value is TaskGroup {
  if (!value || typeof value !== "object") return false;
  const group = value as Partial<TaskGroup>;

  return (
    typeof group.id === "string" &&
    group.id.length > 0 &&
    typeof group.name === "string" &&
    typeof group.color === "string" &&
    typeof group.collapsed === "boolean" &&
    Array.isArray(group.tasks) &&
    group.tasks.every(isTaskItem)
  );
}

export function isBoardData(value: unknown): value is BoardData {
  if (!value || typeof value !== "object") return false;
  const board = value as Partial<BoardData>;

  return (
    board.version === BOARD_VERSION &&
    Array.isArray(board.groups) &&
    board.groups.every(isTaskGroup)
  );
}

/**
 * Reads the persisted board, falling back to fresh demo data for a missing,
 * corrupt, unparseable, or version-mismatched payload.
 */
export function loadBoard(): BoardData {
  const storage = getStorage();
  if (!storage) return createDemoData();

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDemoData();

    const parsed: unknown = JSON.parse(raw);
    if (!isBoardData(parsed)) return createDemoData();

    return parsed;
  } catch {
    return createDemoData();
  }
}

/** Persists the board; swallows quota/JSON errors so a render never throws. */
export function saveBoard(data: BoardData): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Quota exceeded or storage disabled — persistence is best effort.
  }
}

/** Replaces persisted state with a fresh demo board and returns it. */
export function resetBoard(): BoardData {
  const fresh = createDemoData();
  saveBoard(fresh);
  return fresh;
}
