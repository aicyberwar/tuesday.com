import { ChevronDown, Plus } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { DONE_HEX } from "../lib/status";
import type { GroupProgress, TaskActions, TaskGroup } from "../types";
import { TaskRow } from "./TaskRow";

export interface GroupSectionProps {
  /** The *filtered* group — `tasks` is exactly what should be rendered. */
  group: TaskGroup;
  /** Progress across every task in the group, filters ignored. */
  progress: GroupProgress;
  /** Task ids currently playing their 200ms exit animation. */
  removingTaskIds: readonly string[];
  /** Task id currently glowing from a Done celebration. */
  celebratingTaskId: string | null;
  actions: TaskActions;
  onToggleGroup: (groupId: string) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onAddTask: (groupId: string, title: string) => void;
}

interface AddTaskControlProps {
  groupId: string;
  onAddTask: (groupId: string, title: string) => void;
}

function AddTaskControl({ groupId, onAddTask }: AddTaskControlProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // The user asked for a new task, so focusing the fresh field is expected.
  useEffect(() => {
    if (adding) inputRef.current?.focus();
  }, [adding]);

  const submitDraft = () => {
    const title = draft.trim();
    if (!title) return;
    onAddTask(groupId, title);
    setDraft("");
    inputRef.current?.focus();
  };

  if (!adding) {
    return (
      <button
        type="button"
        data-testid="add-task-button"
        className="ghost-button"
        onClick={() => setAdding(true)}
      >
        <Plus size={14} aria-hidden="true" />
        Add task
      </button>
    );
  }

  return (
    <form
      className="mt-2"
      onSubmit={(event) => {
        event.preventDefault();
        submitDraft();
      }}
    >
      <input
        ref={inputRef}
        data-testid="add-task-input"
        className="add-task-input"
        aria-label="New task title"
        placeholder="Task name"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            setDraft("");
            setAdding(false);
            return;
          }
          if (event.key === "Enter") {
            // Handled here so Enter creates the task with or without implicit
            // form submission.
            event.preventDefault();
            submitDraft();
          }
        }}
      />
    </form>
  );
}

/** Collapsible, colour-coded group with inline rename, add-task, and progress. */
export function GroupSection({
  group,
  progress,
  removingTaskIds,
  celebratingTaskId,
  actions,
  onToggleGroup,
  onRenameGroup,
  onAddTask,
}: GroupSectionProps) {
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(group.name);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  // The user asked to rename, so focusing the fresh field is expected.
  useEffect(() => {
    if (renaming) renameInputRef.current?.focus();
  }, [renaming]);

  const visibleCount = group.tasks.length;
  const taskWord = progress.total === 1 ? "task" : "tasks";
  const countLabel =
    visibleCount === progress.total
      ? `${progress.total} ${taskWord}`
      : `${visibleCount} of ${progress.total} ${taskWord}`;

  const commitRename = () => {
    onRenameGroup(group.id, nameDraft);
    setRenaming(false);
  };

  return (
    <section data-testid="group-section" data-group-id={group.id} className="group-section">
      <header className="group-header">
        <span
          className="group-color-bar"
          style={{ backgroundColor: group.color }}
          aria-hidden="true"
        />

        <button
          type="button"
          data-testid="group-toggle"
          className="icon-button icon-button--quiet"
          aria-expanded={!group.collapsed}
          aria-controls={listId}
          aria-label={`${group.collapsed ? "Expand" : "Collapse"} group ${group.name}`}
          onClick={() => onToggleGroup(group.id)}
        >
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`group-chevron ${group.collapsed ? "group-chevron--collapsed" : ""}`}
          />
        </button>

        {renaming ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              commitRename();
            }}
          >
            <input
              ref={renameInputRef}
              data-testid="group-name-input"
              className="group-name-input"
              aria-label={`Rename group ${group.name}`}
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setRenaming(false);
                  return;
                }
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitRename();
                }
              }}
            />
          </form>
        ) : (
          <h2 className="m-0">
            <button
              type="button"
              data-testid="group-name"
              className="group-title-button"
              title="Rename group"
              onClick={() => {
                setNameDraft(group.name);
                setRenaming(true);
              }}
            >
              {group.name}
            </button>
          </h2>
        )}

        <span className="group-count" data-testid="group-count">
          {countLabel}
        </span>
      </header>

      {group.collapsed ? null : (
        <div id={listId} className="group-body" data-testid="group-body">
          {group.tasks.length === 0 ? (
            <p className="group-empty" data-testid="group-empty">
              No tasks here yet — use “Add task” to plan the work.
            </p>
          ) : (
            group.tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                removing={removingTaskIds.includes(task.id)}
                celebrating={celebratingTaskId === task.id}
                actions={actions}
              />
            ))
          )}

          <div className="mt-2">
            <AddTaskControl groupId={group.id} onAddTask={onAddTask} />
          </div>
        </div>
      )}

      <footer className="group-footer">
        <span className="tc-column-label">Progress</span>
        <div
          className="progress-track"
          data-testid="group-progress"
          role="progressbar"
          aria-label={`${group.name} progress`}
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${progress.done} of ${progress.total} tasks done`}
        >
          <div
            className="progress-fill"
            style={{ width: `${progress.percent}%`, backgroundColor: DONE_HEX }}
          />
        </div>
        <span className="progress-label">
          {progress.done}/{progress.total} · {progress.percent}%
        </span>
      </footer>
    </section>
  );
}
