import { useEffect, useRef, useState } from "react";
import { STATUS_META } from "../lib/status";
import type { StatusKey } from "../types";

/** Duration of the click feedback pulse (inside the 150–250ms motion band). */
export const STATUS_PULSE_MS = 250;

export interface StatusPillProps {
  status: StatusKey;
  onCycle: () => void;
  /** Renders the green celebration glow while a task just landed on Done. */
  celebrating?: boolean;
}

/**
 * The one and only status affordance: a Monday-style coloured pill that cycles
 * `working → done → stuck → scheduled` on click. Every view renders this atom
 * so keyboard behaviour and the `data-*` contract stay identical everywhere.
 */
export function StatusPill({ status, onCycle, celebrating = false }: StatusPillProps) {
  const [pulse, setPulse] = useState(false);
  const pulseTimer = useRef<number | null>(null);
  const meta = STATUS_META[status];

  useEffect(
    () => () => {
      if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
    },
    []
  );

  const handleClick = () => {
    setPulse(true);
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
    pulseTimer.current = window.setTimeout(() => setPulse(false), STATUS_PULSE_MS);
    onCycle();
  };

  const classes = [
    "status-pill",
    pulse ? "status-pill--pulse" : "",
    celebrating ? "status-pill--celebrating" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      data-testid="status-pill"
      data-status={status}
      data-pulse={pulse ? "true" : undefined}
      data-celebrating={celebrating ? "true" : undefined}
      className={classes}
      style={{ backgroundColor: meta.hex, color: meta.ink }}
      aria-label={`Status: ${meta.label}. Activate to change.`}
      onClick={handleClick}
    >
      <span className="status-pill__dot" aria-hidden="true" />
      {meta.label}
    </button>
  );
}
