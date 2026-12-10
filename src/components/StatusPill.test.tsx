import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrastRatio } from "../lib/contrast";
import { STATUS_META } from "../lib/status";
import { STATUS_PULSE_MS, StatusPill } from "./StatusPill";

function hexToRgb(hex: string): string {
  const value = hex.replace("#", "");
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

describe("StatusPill", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the mandated background, contrast-tested ink, and data-status", () => {
    render(<StatusPill status="working" onCycle={() => {}} />);

    const pill = screen.getByTestId("status-pill");
    expect(pill).toHaveAttribute("data-status", "working");
    expect(pill.style.backgroundColor).toBe(hexToRgb(STATUS_META.working.hex));
    expect(pill.style.color).toBe(hexToRgb(STATUS_META.working.ink));
    expect(contrastRatio(STATUS_META.working.hex, STATUS_META.working.ink)).toBeGreaterThanOrEqual(
      4.5
    );
  });

  it("exposes the status as its accessible name so it is keyboard operable", () => {
    render(<StatusPill status="done" onCycle={() => {}} />);

    const pill = screen.getByRole("button", { name: "Status: Done. Activate to change." });
    expect(pill).toBe(screen.getByTestId("status-pill"));
    expect(pill.tagName).toBe("BUTTON");
  });

  it("renders each status with its own label and colour", () => {
    const { rerender } = render(<StatusPill status="stuck" onCycle={() => {}} />);

    expect(screen.getByTestId("status-pill")).toHaveTextContent("Stuck");
    expect(screen.getByTestId("status-pill").style.backgroundColor).toBe(
      hexToRgb(STATUS_META.stuck.hex)
    );

    rerender(<StatusPill status="scheduled" onCycle={() => {}} />);
    expect(screen.getByTestId("status-pill")).toHaveTextContent("Scheduled");
    expect(screen.getByTestId("status-pill")).toHaveAttribute("data-status", "scheduled");
  });

  it("fires onCycle and pulses for 250ms on click", () => {
    const onCycle = vi.fn();
    render(<StatusPill status="working" onCycle={onCycle} />);

    const pill = screen.getByTestId("status-pill");
    expect(pill).not.toHaveAttribute("data-pulse");

    fireEvent.click(pill);

    expect(onCycle).toHaveBeenCalledTimes(1);
    expect(pill).toHaveAttribute("data-pulse", "true");
    expect(pill.className).toContain("status-pill--pulse");

    act(() => {
      vi.advanceTimersByTime(STATUS_PULSE_MS);
    });

    expect(screen.getByTestId("status-pill")).not.toHaveAttribute("data-pulse");
    expect(screen.getByTestId("status-pill").className).not.toContain("status-pill--pulse");
  });

  it("keeps the pulse inside the 150-250ms motion band", () => {
    expect(STATUS_PULSE_MS).toBeGreaterThanOrEqual(150);
    expect(STATUS_PULSE_MS).toBeLessThanOrEqual(250);
  });

  it("shows the celebration glow only while celebrating", () => {
    const { rerender } = render(<StatusPill status="done" onCycle={() => {}} />);
    expect(screen.getByTestId("status-pill")).not.toHaveAttribute("data-celebrating");

    rerender(<StatusPill status="done" onCycle={() => {}} celebrating />);

    const pill = screen.getByTestId("status-pill");
    expect(pill).toHaveAttribute("data-celebrating", "true");
    expect(pill.className).toContain("status-pill--celebrating");
  });
});
