import { useMemo } from "react";
import { BoardTableView } from "./components/BoardTableView";
import { KanbanView } from "./components/KanbanView";
import { ScheduleView } from "./components/ScheduleView";
import { WorkspaceHeader } from "./components/WorkspaceHeader";
import { useBoard } from "./state/useBoard";
import type { TaskActions } from "./types";

export default function App() {
  const board = useBoard();

  const {
    cycleStatus,
    cyclePriority,
    cycleOwner,
    setDueDate,
    updateTaskTitle,
    deleteTask,
  } = board;

  const actions = useMemo<TaskActions>(
    () => ({
      onCycleStatus: cycleStatus,
      onCyclePriority: cyclePriority,
      onCycleOwner: cycleOwner,
      onSetDueDate: setDueDate,
      onUpdateTitle: updateTaskTitle,
      onDeleteTask: deleteTask,
    }),
    [cycleStatus, cyclePriority, cycleOwner, setDueDate, updateTaskTitle, deleteTask]
  );

  return (
    <div className="app-canvas">
      <div className="px-4 pt-5 sm:px-6 lg:px-8">
        <WorkspaceHeader
          groups={board.board.groups}
          search={board.filters.search}
          onSearchChange={board.setSearch}
          statusFilter={board.filters.statusFilter}
          onStatusFilterChange={board.setStatusFilter}
          groupFilter={board.filters.groupFilter}
          onGroupFilterChange={board.setGroupFilter}
          viewMode={board.viewMode}
          onViewModeChange={board.setViewMode}
          onResetDemo={board.resetDemo}
          totalTaskCount={board.totalTaskCount}
          visibleTaskCount={board.visibleTaskCount}
        />
      </div>

      <main className="mx-auto w-full max-w-[1500px] px-4 pb-16 sm:px-6 lg:px-8">
        {board.visibleTaskCount === 0 ? (
          <p
            data-testid="empty-state"
            role="status"
            className="tc-panel mb-4 px-4 py-3 text-sm text-slate-300"
          >
            No tasks match your search or filters. Try a different search term, status, or group.
          </p>
        ) : null}

        {board.viewMode === "table" ? (
          <BoardTableView
            groups={board.groups}
            rawGroups={board.board.groups}
            removingTaskIds={board.removingTaskIds}
            celebratingTaskId={board.celebratingTaskId}
            actions={actions}
            onToggleGroup={board.toggleGroup}
            onRenameGroup={board.renameGroup}
            onAddTask={board.addTask}
            onAddGroup={board.addGroup}
          />
        ) : null}

        {board.viewMode === "kanban" ? (
          <KanbanView
            groups={board.groups}
            celebratingTaskId={board.celebratingTaskId}
            actions={actions}
          />
        ) : null}

        {board.viewMode === "schedule" ? (
          <ScheduleView
            groups={board.groups}
            celebratingTaskId={board.celebratingTaskId}
            actions={actions}
          />
        ) : null}
      </main>
    </div>
  );
}
