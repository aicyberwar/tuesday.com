import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { groupProgress } from "../lib/filters";
import type { GroupProgress, TaskActions, TaskGroup } from "../types";
import { GroupSection } from "./GroupSection";

export interface BoardTableViewProps {
  /** Filtered groups — one `GroupSection` per entry. */
  groups: readonly TaskGroup[];
  /** Unfiltered groups, so progress bars always report the whole group. */
  rawGroups: readonly TaskGroup[];
  removingTaskIds: readonly string[];
  celebratingTaskId: string | null;
  actions: TaskActions;
  onToggleGroup: (groupId: string) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onAddTask: (groupId: string, title: string) => void;
  onAddGroup: (name: string) => void;
}

const EMPTY_PROGRESS: GroupProgress = { done: 0, total: 0, percent: 0 };

/** Monday-style table: one collapsible colour-coded group per section. */
export function BoardTableView({
  groups,
  rawGroups,
  removingTaskIds,
  celebratingTaskId,
  actions,
  onToggleGroup,
  onRenameGroup,
  onAddTask,
  onAddGroup,
}: BoardTableViewProps) {
  const [naming, setNaming] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // The user asked for a new group, so focusing the fresh field is expected.
  useEffect(() => {
    if (naming) inputRef.current?.focus();
  }, [naming]);

  const submitGroup = () => {
    const name = draft.trim();
    if (!name) return;
    onAddGroup(name);
    setDraft("");
    setNaming(false);
  };

  return (
    <div data-testid="board-table" className="view-panel">
      <div className="scroll-x">
        <div className="table-shell">
          <div className="task-grid task-grid--header" aria-hidden="true">
            <span className="tc-column-label">Task</span>
            <span className="tc-column-label">Status</span>
            <span className="tc-column-label">Priority</span>
            <span className="tc-column-label">Owner</span>
            <span className="tc-column-label">Due date</span>
            <span className="tc-column-label text-right">Actions</span>
          </div>

          {groups.map((group) => {
            const raw = rawGroups.find((candidate) => candidate.id === group.id);
            return (
              <GroupSection
                key={group.id}
                group={group}
                progress={raw ? groupProgress(raw) : EMPTY_PROGRESS}
                removingTaskIds={removingTaskIds}
                celebratingTaskId={celebratingTaskId}
                actions={actions}
                onToggleGroup={onToggleGroup}
                onRenameGroup={onRenameGroup}
                onAddTask={onAddTask}
              />
            );
          })}

          <div className="mt-4">
            {naming ? (
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitGroup();
                }}
              >
                <input
                  ref={inputRef}
                  data-testid="add-group-input"
                  className="add-task-input max-w-[240px]"
                  aria-label="New group name"
                  placeholder="Group name"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setDraft("");
                      setNaming(false);
                      return;
                    }
                    if (event.key === "Enter") {
                      event.preventDefault();
                      submitGroup();
                    }
                  }}
                />
                <button type="submit" className="solid-button">
                  Create group
                </button>
              </form>
            ) : (
              <button
                type="button"
                data-testid="add-group"
                className="ghost-button"
                onClick={() => setNaming(true)}
              >
                <Plus size={14} aria-hidden="true" />
                New group
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
