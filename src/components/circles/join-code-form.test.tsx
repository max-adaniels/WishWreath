import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { JoinCodeForm } from "./join-code-form";

vi.mock("@/lib/circles/actions", () => ({ joinByCodeAction: vi.fn() }));

const box = () => screen.getByLabelText("Circle code");

describe("JoinCodeForm", () => {
  it("groups the digits as 1234 5678 while typing", async () => {
    render(<JoinCodeForm />);
    await userEvent.type(box(), "12345678");
    expect(box()).toHaveValue("1234 5678");
  });

  it("ignores letters and stops at eight digits", async () => {
    render(<JoinCodeForm />);
    await userEvent.type(box(), "12ab34cd5678999");
    expect(box()).toHaveValue("1234 5678");
  });

  it("accepts a pasted code with dashes or spaces", async () => {
    render(<JoinCodeForm />);
    await userEvent.click(box());
    await userEvent.paste(" 1234-5678 ");
    expect(box()).toHaveValue("1234 5678");
  });

  it("opens the number keypad on phones", () => {
    render(<JoinCodeForm />);
    expect(box()).toHaveAttribute("inputmode", "numeric");
  });

  it("has a clear join button and a hint about what to enter", () => {
    render(<JoinCodeForm />);
    expect(
      screen.getByRole("button", { name: "Join Circle" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The 8 digits the Circle owner gave you."),
    ).toBeInTheDocument();
  });
});
