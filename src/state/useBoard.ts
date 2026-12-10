import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createGroup, createTask, groupColorForIndex } from "../data/demo";
import {
  ALL_FILTER,
  applyFilters,
  countAllTasks,
  countVisibleTasks,
  type FilterState,
} from "../lib/filters";
import { nextStatus } from "../lib/status";
import { loadBoard, saveBoard } from "../lib/storage";
import type { BoardData, StatusFilter, TaskGroup, ViewMode } from "../types";
import { boardReducer, findTask } from "./boardReducer";

/** Status pills pulse for 250ms after a click. */
export const PULSE_MS = 250;
/** Row fade/translate-out window before the hard delete lands. */
export const DELETE_EXIT_MS = 200;
/** Celebration glow after a task becomes Done. */
export const CELEBRATION_MS = 600;

export interface UseBoardResult {
  /** Raw, unfiltered board (the source of truth for mutations). */
  board: BoardData;
  /** Groups after search/status/group filters, each keeping its group shell. */
  groups: TaskGroup[];
  totalTaskCount: number;
  visibleTaskCount: number;
  filters: FilterState;
  setSearch: (value: string) => void;
  setStatusFilter: (value: StatusFilter) => void;
  setGroupFilter: (value: string) => void;
  resetFilters: () => void;
  viewMode: ViewMode;
  setViewMode: (value: ViewMode) => void;
  celebratingTaskId: string | null;
  removingTaskIds: string[];
  addTask: (groupId: string, title: string) => void;
  updateTaskTitle: (taskId: string, title: string) => void;
  deleteTask: (taskId: string) => void;
  cycleStatus: (taskId: string) => void;
  cyclePriority: (taskId: string) => void;
  cycleOwner: (taskId: string) => void;
  setDueDate: (taskId: string, dueDate: string | null) => void;
  addGroup: (name: string) => void;
  renameGroup: (groupId: string, name: string) => void;
  setGroupColor: (groupId: string, color: string) => void;
  toggleGroup: (groupId: string) => void;
  resetDemo: () => void;
}

/**
 * Single store for the whole workspace: reducible board state, ephemeral view
 * state, `localStorage` persistence, and the short-lived animation timers that
 * the interactive atoms read.
 */
export function useBoard(): UseBoardResult {
  const [board, dispatch] = useReducer(boardReducer, undefined, loadBoard);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(ALL_FILTER);
  const [groupFilter, setGroupFilter] = useState<string>(ALL_FILTER);
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  const [celebratingTaskId, setCelebratingTaskId] = useState<string | null>(null);
  const [removingTaskIds, setRemovingTaskIds] = useState<string[]>([]);

  const timersRef = useRef<number[]>([]);

  const track = useCallback((timer: number) => {
    timersRef.current.push(timer);
    return timer;
  }, []);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) window.clearTimeout(timer);
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Persist after every board mutation (and once on boot, which is harmless
  // and repairs a corrupt payload with the demo board).
  useEffect(() => {
    saveBoard(board);
  }, [board]);

  const filters = useMemo<FilterState>(
    () => ({ search, statusFilter, groupFilter }),
    [search, statusFilter, groupFilter]
  );

  const groups = useMemo(() => applyFilters(board.groups, filters), [board.groups, filters]);
  const visibleTaskCount = useMemo(() => countVisibleTasks(groups), [groups]);
  const totalTaskCount = useMemo(() => countAllTasks(board.groups), [board.groups]);

  const resetFilters = useCallback(() => {
    setSearch("");
    setStatusFilter(ALL_FILTER);
    setGroupFilter(ALL_FILTER);
  }, []);

  const addTask = useCallback((groupId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    dispatch({ type: "add-task", groupId, task: createTask({ title: trimmed }) });
  }, []);

  const updateTaskTitle = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    dispatch({ type: "update-task", taskId, patch: { title: trimmed } });
  }, []);

  const cycleStatus = useCallback(
    (taskId: string) => {
      const task = findTask(board, taskId);
      if (!task) return;

      const next = nextStatus(task.status);
      dispatch({ type: "cycle-status", taskId });

      if (next === "done") {
        setCelebratingTaskId(taskId);
        track(
          window.setTimeout(() => {
            setCelebratingTaskId((current) => (current === taskId ? null : current));
          }, CELEBRATION_MS)
        );
      }
    },
    [board, track]
  );

  const cyclePriority = useCallback((taskId: string) => {
    dispatch({ type: "cycle-priority", taskId });
  }, []);

  const cycleOwner = useCallback((taskId: string) => {
    dispatch({ type: "cycle-owner", taskId });
  }, []);

  const setDueDate = useCallback((taskId: string, dueDate: string | null) => {
    dispatch({ type: "set-due-date", taskId, dueDate });
  }, []);

  const deleteTask = useCallback(
    (taskId: string) => {
      setRemovingTaskIds((ids) => (ids.includes(taskId) ? ids : [...ids, taskId]));
      track(
        window.setTimeout(() => {
          dispatch({ type: "delete-task", taskId });
          setRemovingTaskIds((ids) => ids.filter((id) => id !== taskId));
        }, DELETE_EXIT_MS)
      );
    },
    [track]
  );

  const addGroup = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const color = groupColorForIndex(board.groups.length);
      dispatch({ type: "add-group", group: createGroup(trimmed, color) });
    },
    [board.groups.length]
  );

  const renameGroup = useCallback((groupId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    dispatch({ type: "rename-group", groupId, name: trimmed });
  }, []);

  const setGroupColor = useCallback((groupId: string, color: string) => {
    dispatch({ type: "set-group-color", groupId, color });
  }, []);

  const toggleGroup = useCallback((groupId: string) => {
    dispatch({ type: "toggle-group", groupId });
  }, []);

  const resetDemo = useCallback(() => {
    // The board is replaced wholesale, so any in-flight delete-exit or
    // celebration timers must not fire against the restored demo tasks.
    clearTimers();
    setCelebratingTaskId(null);
    setRemovingTaskIds([]);
    dispatch({ type: "reset-demo" });
  }, [clearTimers]);

  return {
    board,
    groups,
    totalTaskCount,
    visibleTaskCount,
    filters,
    setSearch,
    setStatusFilter,
    setGroupFilter,
    resetFilters,
    viewMode,
    setViewMode,
    celebratingTaskId,
    removingTaskIds,
    addTask,
    updateTaskTitle,
    deleteTask,
    cycleStatus,
    cyclePriority,
    cycleOwner,
    setDueDate,
    addGroup,
    renameGroup,
    setGroupColor,
    toggleGroup,
    resetDemo,
  };
}
