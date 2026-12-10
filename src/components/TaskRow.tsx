import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { TaskActions, TaskItem } from "../types";
import { DateCell } from "./DateCell";
import { OwnerBadge } from "./OwnerBadge";
import { PriorityPill } from "./PriorityPill";
import { StatusPill } from "./StatusPill";

/** Row entrance / exit animation window (150–250ms band). */
export const ROW_ANIMATION_MS = 200;

export interface TaskRowProps {
  task: TaskItem;
  /** True while the 200ms exit animation plays, before the hard delete. */
  removing: boolean;
  /** True while this task's Done celebration glow is active. */
  celebrating: boolean;
  actions: TaskActions;
}

/** One interactive board-table row: editable title + every shared atom. */
export function TaskRow({ task, removing, celebrating, actions }: TaskRowProps) {
  const [entering, setEntering] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), ROW_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // The user opened the editor, so moving focus into it is expected.
  useEffect(() => {
    if (editing) titleInputRef.current?.focus();
  }, [editing]);

  const startEditing = () => {
    setDraft(task.title);
    setEditing(true);
  };

  const commitTitle = () => {
    actions.onUpdateTitle(task.id, draft);
    setEditing(false);
  };

  const classes = [
    "task-row",
    "task-grid",
    entering ? "task-row--entering" : "",
    removing ? "task-row--removing" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      data-testid="task-row"
      data-task-id={task.id}
      data-removing={removing ? "true" : undefined}
      className={classes}
    >
      <div className="task-cell task-cell--title min-w-0">
        {editing ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              commitTitle();
            }}
          >
            <input
              ref={titleInputRef}
              data-testid="task-title-input"
              className="task-title-input"
              aria-label={`Edit title for ${task.title}`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setEditing(false);
                  return;
                }
                if (event.key === "Enter") {
                  // Handled here so the commit is identical with or without
                  // implicit form submission.
                  event.preventDefault();
                  commitTitle();
                }
              }}
            />
          </form>
        ) : (
          <button
            type="button"
            data-testid="task-title"
            className="task-title"
            title="Edit task title"
            onClick={startEditing}
          >
            {task.title}
          </button>
        )}
      </div>

      <div className="task-cell task-cell--status">
        <StatusPill
          status={task.status}
          celebrating={celebrating}
          onCycle={() => actions.onCycleStatus(task.id)}
        />
      </div>

      <div className="task-cell task-cell--priority">
        <PriorityPill
          priority={task.priority}
          onCycle={() => actions.onCyclePriority(task.id)}
        />
      </div>

      <div className="task-cell task-cell--owner">
        <OwnerBadge owner={task.owner} onCycle={() => actions.onCycleOwner(task.id)} />
      </div>

      <div className="task-cell task-cell--date">
        <DateCell
          value={task.dueDate}
          label={`Due date for ${task.title}`}
          onChange={(value) => actions.onSetDueDate(task.id, value)}
        />
      </div>

      <div className="task-cell task-cell--actions flex justify-end">
        <button
          type="button"
          data-testid="delete-task"
          className="icon-button"
          aria-label={`Delete task ${task.title}`}
          onClick={() => actions.onDeleteTask(task.id)}
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
