import { CalendarDays, Columns3, RotateCcw, Search, Table } from "lucide-react";
import { STATUS_META, STATUS_ORDER } from "../lib/status";
import type { StatusFilter, TaskGroup, ViewMode } from "../types";

export interface WorkspaceHeaderProps {
  /** Unfiltered groups, used to build the group filter options. */
  groups: readonly TaskGroup[];
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  groupFilter: string;
  onGroupFilterChange: (value: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (value: ViewMode) => void;
  onResetDemo: () => void;
  totalTaskCount: number;
  visibleTaskCount: number;
}

const VIEWS: ReadonlyArray<{ mode: ViewMode; label: string; testId: string }> = [
  { mode: "table", label: "Table", testId: "view-table" },
  { mode: "kanban", label: "Kanban", testId: "view-kanban" },
  { mode: "schedule", label: "Schedule", testId: "view-schedule" },
];

/** App title, search, status/group filters, view switcher, and demo reset. */
export function WorkspaceHeader({
  groups,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  groupFilter,
  onGroupFilterChange,
  viewMode,
  onViewModeChange,
  onResetDemo,
  totalTaskCount,
  visibleTaskCount,
}: WorkspaceHeaderProps) {
  return (
    <header
      data-testid="workspace-header"
      className="tc-panel tc-panel--header mx-auto mb-5 w-full max-w-[1500px] px-4 py-4 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="m-0 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-white">
            <span className="inline-block h-6 w-2 rounded-full bg-[#00c875]" aria-hidden="true" />
            Tuesday.com
          </h1>
          <p className="m-0 mt-1 text-sm text-slate-400">
            {visibleTaskCount} of {totalTaskCount} tasks visible
          </p>
        </div>

        <button type="button" data-testid="reset-demo" className="solid-button" onClick={onResetDemo}>
          <RotateCcw size={14} aria-hidden="true" />
          Reset Demo Data
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[190px] flex-1">
          <label className="tc-column-label block" htmlFor="board-search">
            Search
          </label>
          <span className="relative mt-1 block">
            <Search
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-slate-500"
            />
            <input
              id="board-search"
              data-testid="search-input"
              type="search"
              className="field field--search w-full"
              placeholder="Search tasks or owners"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </span>
        </div>

        <div>
          <label className="tc-column-label block" htmlFor="status-filter">
            Status
          </label>
          <select
            id="status-filter"
            data-testid="status-filter"
            className="field mt-1"
            value={statusFilter}
            onChange={(event) => onStatusFilterChange(event.target.value as StatusFilter)}
          >
            <option value="all">All statuses</option>
            {STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {STATUS_META[status].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="tc-column-label block" htmlFor="group-filter">
            Group
          </label>
          <select
            id="group-filter"
            data-testid="group-filter"
            className="field mt-1"
            value={groupFilter}
            onChange={(event) => onGroupFilterChange(event.target.value)}
          >
            <option value="all">All groups</option>
            {groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </div>

        <div role="toolbar" aria-label="Board view" className="flex flex-wrap gap-2">
          {VIEWS.map((view) => (
            <button
              key={view.mode}
              type="button"
              data-testid={view.testId}
              className="view-tab"
              aria-pressed={viewMode === view.mode}
              onClick={() => onViewModeChange(view.mode)}
            >
              {view.mode === "table" ? <Table size={14} aria-hidden="true" /> : null}
              {view.mode === "kanban" ? <Columns3 size={14} aria-hidden="true" /> : null}
              {view.mode === "schedule" ? <CalendarDays size={14} aria-hidden="true" /> : null}
              {view.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
