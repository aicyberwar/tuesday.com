import { useMemo } from "react";
import { STATUS_META, STATUS_ORDER } from "../lib/status";
import type { TaskActions, TaskGroup, TaskItem } from "../types";
import { DateCell } from "./DateCell";
import { OwnerBadge } from "./OwnerBadge";
import { PriorityPill } from "./PriorityPill";
import { StatusPill } from "./StatusPill";

export interface KanbanViewProps {
  /** Filtered groups — cards are pooled across all of them. */
  groups: readonly TaskGroup[];
  celebratingTaskId: string | null;
  actions: TaskActions;
}

interface CardModel {
  task: TaskItem;
  groupName: string;
}

/** Four status columns; cycling a card's status pill moves it between them. */
export function KanbanView({ groups, celebratingTaskId, actions }: KanbanViewProps) {
  const columns = useMemo(() => {
    const pooled: CardModel[] = groups.flatMap((group) =>
      group.tasks.map((task) => ({ task, groupName: group.name }))
    );

    return STATUS_ORDER.map((status) => ({
      status,
      meta: STATUS_META[status],
      cards: pooled.filter((card) => card.task.status === status),
    }));
  }, [groups]);

  return (
    <div data-testid="kanban-view" className="view-panel scroll-x">
      <div className="kanban-track">
        {columns.map(({ status, meta, cards }) => (
          <section
            key={status}
            data-testid="kanban-column"
            data-status={status}
            className="kanban-column"
            aria-label={meta.label}
          >
            <header className="kanban-column__header" style={{ borderLeftColor: meta.hex }}>
              <h2 className="m-0 text-sm font-bold text-white">{meta.label}</h2>
              <span className="group-count" data-testid="kanban-column-count">
                {cards.length}
              </span>
            </header>

            {cards.length === 0 ? (
              <p className="group-empty" data-testid="kanban-column-empty">
                Nothing here yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {cards.map(({ task, groupName }) => (
                  <article
                    key={task.id}
                    data-testid="kanban-card"
                    data-task-id={task.id}
                    className="kanban-card"
                  >
                    <span className="kanban-card__group">{groupName}</span>
                    <h3 className="kanban-card__title">{task.title}</h3>
                    <div className="kanban-card__meta">
                      <StatusPill
                        status={task.status}
                        celebrating={celebratingTaskId === task.id}
                        onCycle={() => actions.onCycleStatus(task.id)}
                      />
                      <PriorityPill
                        priority={task.priority}
                        onCycle={() => actions.onCyclePriority(task.id)}
                      />
                      <OwnerBadge
                        owner={task.owner}
                        onCycle={() => actions.onCycleOwner(task.id)}
                      />
                      <DateCell
                        value={task.dueDate}
                        label={`Due date for ${task.title}`}
                        onChange={(value) => actions.onSetDueDate(task.id, value)}
                      />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
