export interface DateCellProps {
  /** ISO `YYYY-MM-DD` or `null` when unscheduled. */
  value: string | null;
  onChange: (value: string | null) => void;
  /** Accessible name for the native control, e.g. `Due date for <title>`. */
  label: string;
}

/**
 * Native date input (no date library) that sets or clears a task's due date.
 * `color-scheme: dark` is applied in `index.css` so the calendar affordance and
 * the picker popup stay legible on the dark workspace canvas.
 */
export function DateCell({ value, onChange, label }: DateCellProps) {
  return (
    <div className="date-cell">
      <input
        type="date"
        data-testid="date-input"
        className="date-input"
        value={value ?? ""}
        aria-label={label}
        onChange={(event) => onChange(event.target.value === "" ? null : event.target.value)}
      />
      {value === null ? (
        <span className="date-empty" data-testid="date-empty">
          No date
        </span>
      ) : null}
    </div>
  );
}
