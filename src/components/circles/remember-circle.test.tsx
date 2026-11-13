import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LAST_CIRCLE_KEY,
  RememberCircle,
  ReopenLastCircle,
  RESTORED_KEY,
} from "./remember-circle";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  replace.mockClear();
});

describe("remembering the last Circle", () => {
  it("saves the Circle you are looking at", () => {
    render(<RememberCircle circleId="c1" />);
    expect(localStorage.getItem(LAST_CIRCLE_KEY)).toBe("c1");
  });

  it("opens the remembered Circle once when the app starts", () => {
    localStorage.setItem(LAST_CIRCLE_KEY, "c1");
    render(<ReopenLastCircle circleIds={["c0", "c1"]} />);
    expect(replace).toHaveBeenCalledWith("/circles/c1");
    expect(sessionStorage.getItem(RESTORED_KEY)).toBe("1");
  });

  it("does not bounce you back after you chose My Circles", () => {
    localStorage.setItem(LAST_CIRCLE_KEY, "c1");
    sessionStorage.setItem(RESTORED_KEY, "1");
    render(<ReopenLastCircle circleIds={["c1"]} />);
    expect(replace).not.toHaveBeenCalled();
  });

  it("ignores a Circle you have since left", () => {
    localStorage.setItem(LAST_CIRCLE_KEY, "gone");
    render(<ReopenLastCircle circleIds={["c1"]} />);
    expect(replace).not.toHaveBeenCalled();
    expect(localStorage.getItem(LAST_CIRCLE_KEY)).toBeNull();
  });
});
