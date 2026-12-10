import { render, screen } from "@testing-library/react";
import App from "./App";

describe("App", () => {
  it("renders starter heading", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /ready to build/i })).toBeInTheDocument();
  });
});
