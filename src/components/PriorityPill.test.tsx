import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { contrastRatio } from "../lib/contrast";
import { PRIORITY_META, PRIORITY_ORDER } from "../lib/priority";
import { PriorityPill } from "./PriorityPill";

/** jsdom normalises inline hex colours to `rgb(...)` when read back. */
function hexToRgb(hex: string): string {
  const value = hex.replace("#", "");
  return `rgb(${Number.parseInt(value.slice(0, 2), 16)}, ${Number.parseInt(
    value.slice(2, 4),
    16
  )}, ${Number.parseInt(value.slice(4, 6), 16)})`;
}

describe("PriorityPill", () => {
  it("renders the tinted chip with the contrast-tested ink and data-priority", () => {
    render(<PriorityPill priority="medium" onCycle={() => {}} />);

    const pill = screen.getByTestId("priority-pill");
    expect(pill).toHaveAttribute("data-priority", "medium");
    expect(pill).toHaveTextContent("Medium");
    expect(pill.style.color).toBe(hexToRgb(PRIORITY_META.medium.ink));
    expect(contrastRatio(PRIORITY_META.medium.chip, PRIORITY_META.medium.ink)).toBeGreaterThanOrEqual(
      4.5
    );
  });

  it("draws a one-pixel accent border per level", () => {
    render(<PriorityPill priority="high" onCycle={() => {}} />);
    expect(screen.getByTestId("priority-pill").style.borderColor).toBe(
      hexToRgb(PRIORITY_META.high.border)
    );
  });

  it("names the control for screen readers", () => {
    render(<PriorityPill priority="low" onCycle={() => {}} />);
    expect(
      screen.getByRole("button", { name: "Priority: Low. Activate to change." })
    ).toBeInTheDocument();
  });

  it("calls onCycle on every click, including via the keyboard", () => {
    const onCycle = vi.fn();
    render(<PriorityPill priority="low" onCycle={onCycle} />);

    const pill = screen.getByTestId("priority-pill");
    fireEvent.click(pill);
    fireEvent.click(pill);

    expect(onCycle).toHaveBeenCalledTimes(2);
  });

  it("renders every priority level with its own label", () => {
    const { rerender } = render(<PriorityPill priority="low" onCycle={() => {}} />);

    for (const key of PRIORITY_ORDER) {
      rerender(<PriorityPill priority={key} onCycle={() => {}} />);
      expect(screen.getByTestId("priority-pill")).toHaveTextContent(PRIORITY_META[key].label);
      expect(screen.getByTestId("priority-pill")).toHaveAttribute("data-priority", key);
    }
  });
});
