import { render } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { Sheet } from "./sheet";

// jsdom does not implement <dialog> methods; emulate them, including the close event.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

describe("Sheet", () => {
  it("does not call onClose when the parent closes it", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Sheet open title="Edit" onClose={onClose}>
        body
      </Sheet>,
    );
    rerender(
      <Sheet open={false} title="Edit" onClose={onClose}>
        body
      </Sheet>,
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("calls onClose when the user closes it (Esc or backdrop)", () => {
    const onClose = vi.fn();
    const { container } = render(
      <Sheet open title="Edit" onClose={onClose}>
        body
      </Sheet>,
    );
    container.querySelector("dialog")!.dispatchEvent(new Event("close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
