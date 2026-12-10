import { Trash2 } from "lucide-react";
import { useMemo } from "react";
import { formatDateLabel, todayIso } from "../data/demo";
import type { ScheduleBucket, ScheduleEntry, TaskActions, TaskGroup } from "../types";
import { DateCell } from "./DateCell";
import { OwnerBadge } from "./OwnerBadge";
import { PriorityPill } from "./PriorityPill";
import { StatusPill } from "./StatusPill";

export interface ScheduleViewProps {
  /** Filtered groups — entries are pooled and re-bucketed by due date. */
  groups: readonly TaskGroup[];
  celebratingTaskId: string | null;
  actions: TaskActions;
}

/**
 * Groups every task by its due date: ascending ISO dates first, then a single
 * trailing "No date" bucket. Dates strictly before `today` are flagged overdue.
 */
export function buildScheduleBuckets(
  groups: readonly TaskGroup[],
  today: string = todayIso()
): ScheduleBucket[] {
  const dated = new Map<string, ScheduleEntry[]>();
  const undated: ScheduleEntry[] = [];

  for (const group of groups) {
    for (const task of group.tasks) {
      const entry: ScheduleEntry = { task, groupId: group.id, groupName: group.name };
      if (task.dueDate === null) {
        undated.push(entry);
        continue;
      }
      const bucket = dated.get(task.dueDate);
      if (bucket) bucket.push(entry);
      else dated.set(task.dueDate, [entry]);
    }
  }

  const buckets: ScheduleBucket[] = [...dated.keys()]
    .sort()
    .map((date) => ({ date, entries: dated.get(date) ?? [], overdue: date < today }));

  if (undated.length > 0) buckets.push({ date: null, entries: undated, overdue: false });

  return buckets;
}

/** Timeline view: one bucket per due date, plotted top-to-bottom. */
export function ScheduleView({ groups, celebratingTaskId, actions }: ScheduleViewProps) {
  const buckets = useMemo(() => buildScheduleBuckets(groups), [groups]);

  return (
    <div data-testid="schedule-view" className="view-panel scroll-x">
      <div className="schedule-track">
        <div className="schedule-grid schedule-grid--header" aria-hidden="true">
          <span className="tc-column-label">Date</span>
          <span className="tc-column-label">Task</span>
          <span className="tc-column-label">Status</span>
          <span className="tc-column-label">Priority</span>
          <span className="tc-column-label">Owner</span>
          <span className="tc-column-label">Due date</span>
          <span className="tc-column-label text-right">Actions</span>
        </div>

        {buckets.map((bucket) => {
          const label = bucket.date === null ? "No date" : formatDateLabel(bucket.date);
          const taskWord = bucket.entries.length === 1 ? "task" : "tasks";

          return (
            <section
              key={bucket.date ?? "no-date"}
              data-testid="schedule-bucket"
              data-date={bucket.date ?? "none"}
              className="schedule-bucket"
              aria-label={label}
            >
              <header className="schedule-bucket__header">
                <h2 className="m-0 text-sm font-bold text-white">{label}</h2>
                <span className="group-count">
                  {bucket.entries.length} {taskWord}
                </span>
                {bucket.overdue ? (
                  <span className="overdue-badge" data-testid="overdue-badge">
                    Overdue
                  </span>
                ) : null}
              </header>

              <div className="flex flex-col gap-2">
                {bucket.entries.map((entry) => (
                  <div
                    key={entry.task.id}
                    data-testid="schedule-item"
                    data-task-id={entry.task.id}
                    className={`schedule-item schedule-grid ${
                      bucket.overdue ? "schedule-item--overdue" : ""
                    }`}
                  >
                    <span className="schedule-cell schedule-cell--date schedule-date-pill">
                      {label}
                    </span>

                    <div className="schedule-cell schedule-cell--title min-w-0">
                      <p className="m-0 text-sm font-semibold text-slate-100">
                        {entry.task.title}
                      </p>
                      <span className="kanban-card__group">{entry.groupName}</span>
                    </div>

                    <div className="schedule-cell schedule-cell--status">
                      <StatusPill
                        status={entry.task.status}
                        celebrating={celebratingTaskId === entry.task.id}
                        onCycle={() => actions.onCycleStatus(entry.task.id)}
                      />
                    </div>

                    <div className="schedule-cell schedule-cell--priority">
                      <PriorityPill
                        priority={entry.task.priority}
                        onCycle={() => actions.onCyclePriority(entry.task.id)}
                      />
                    </div>

                    <div className="schedule-cell schedule-cell--owner">
                      <OwnerBadge
                        owner={entry.task.owner}
                        onCycle={() => actions.onCycleOwner(entry.task.id)}
                      />
                    </div>

                    <div className="schedule-cell schedule-cell--due">
                      <DateCell
                        value={entry.task.dueDate}
                        label={`Due date for ${entry.task.title}`}
                        onChange={(value) => actions.onSetDueDate(entry.task.id, value)}
                      />
                    </div>

                    <div className="schedule-cell schedule-cell--actions flex justify-end">
                      <button
                        type="button"
                        data-testid="delete-task"
                        className="icon-button"
                        aria-label={`Delete task ${entry.task.title}`}
                        onClick={() => actions.onDeleteTask(entry.task.id)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
