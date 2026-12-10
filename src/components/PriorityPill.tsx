import { PRIORITY_META } from "../lib/priority";
import type { PriorityKey } from "../types";

export interface PriorityPillProps {
  priority: PriorityKey;
  onCycle: () => void;
}

/** Tinted chip that cycles `low → medium → high` on click. */
export function PriorityPill({ priority, onCycle }: PriorityPillProps) {
  const meta = PRIORITY_META[priority];

  return (
    <button
      type="button"
      data-testid="priority-pill"
      data-priority={priority}
      className="priority-pill"
      style={{
        backgroundColor: meta.chip,
        color: meta.ink,
        borderColor: meta.border,
      }}
      aria-label={`Priority: ${meta.label}. Activate to change.`}
      onClick={onCycle}
    >
      {meta.label}
    </button>
  );
}
