import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DateCell } from "./DateCell";

describe("DateCell", () => {
  it("renders a native date input with the current value", () => {
    render(<DateCell value="2030-06-15" onChange={() => {}} label="Due date for Ship it" />);

    const input = screen.getByTestId("date-input");
    expect(input).toHaveAttribute("type", "date");
    expect(input).toHaveValue("2030-06-15");
    expect(input).toHaveAccessibleName("Due date for Ship it");
  });

  it("shows a No date affordance only when empty", () => {
    const { rerender } = render(
      <DateCell value={null} onChange={() => {}} label="Due date for Ship it" />
    );

    expect(screen.getByTestId("date-empty")).toHaveTextContent("No date");
    expect(screen.getByTestId("date-input")).toHaveValue("");

    rerender(<DateCell value="2030-06-15" onChange={() => {}} label="Due date for Ship it" />);
    expect(screen.queryByTestId("date-empty")).not.toBeInTheDocument();
  });

  it("reports a picked date as an ISO string", () => {
    const onChange = vi.fn();
    render(<DateCell value={null} onChange={onChange} label="Due date" />);

    fireEvent.change(screen.getByTestId("date-input"), { target: { value: "2030-06-15" } });

    expect(onChange).toHaveBeenCalledWith("2030-06-15");
  });

  it("reports a cleared field back as null", () => {
    const onChange = vi.fn();
    render(<DateCell value="2030-06-15" onChange={onChange} label="Due date" />);

    fireEvent.change(screen.getByTestId("date-input"), { target: { value: "" } });

    expect(onChange).toHaveBeenCalledWith(null);
  });
});
