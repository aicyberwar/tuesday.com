import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { hueOf, initialsOf, OwnerBadge } from "./OwnerBadge";

describe("initialsOf", () => {
  it("uses two letters for a single-word name", () => {
    expect(initialsOf("Ada")).toBe("AD");
    expect(initialsOf("Grace")).toBe("GR");
  });

  it("uses first and last initials for multi-word names", () => {
    expect(initialsOf("Ada Lovelace")).toBe("AL");
    expect(initialsOf("Grace Brewster Hopper")).toBe("GH");
  });

  it("falls back for blank names", () => {
    expect(initialsOf("   ")).toBe("?");
  });
});

describe("hueOf", () => {
  it("is deterministic and inside the hue range", () => {
    expect(hueOf("Ada")).toBe(hueOf("Ada"));
    expect(hueOf("Ada")).toBeGreaterThanOrEqual(0);
    expect(hueOf("Ada")).toBeLessThan(360);
  });
});

describe("OwnerBadge", () => {
  it("renders the initials avatar plus the owner name", () => {
    render(<OwnerBadge owner="Ada" onCycle={() => {}} />);

    const badge = screen.getByTestId("owner-badge");
    expect(badge).toHaveAttribute("data-owner", "Ada");
    expect(badge).toHaveTextContent("Ada");
    expect(badge.querySelector(".owner-badge__avatar")).toHaveAttribute("data-initials", "AD");
  });

  it("keeps the decorative initials out of the visible text layer", () => {
    render(<OwnerBadge owner="You" onCycle={() => {}} />);

    const badge = screen.getByTestId("owner-badge");
    expect(badge.textContent).toBe("You");
    expect(badge).toHaveAccessibleName("Owner: You. Activate to change.");
    // axe-core's label-content-name-mismatch rule demands that the visible text
    // is contained in the accessible name.
    expect((badge.getAttribute("aria-label") ?? "").toLowerCase()).toContain(
      (badge.textContent ?? "").toLowerCase()
    );
  });

  it("names the control for screen readers", () => {
    render(<OwnerBadge owner="Linus" onCycle={() => {}} />);
    expect(
      screen.getByRole("button", { name: "Owner: Linus. Activate to change." })
    ).toBeInTheDocument();
  });

  it("hides the avatar from assistive tech", () => {
    render(<OwnerBadge owner="Grace" onCycle={() => {}} />);

    const avatar = document.querySelector(".owner-badge__avatar");
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect(avatar?.textContent).toBe("");
  });

  it("cycles on click", () => {
    const onCycle = vi.fn();
    render(<OwnerBadge owner="You" onCycle={onCycle} />);

    fireEvent.click(screen.getByTestId("owner-badge"));
    expect(onCycle).toHaveBeenCalledTimes(1);
  });
});
