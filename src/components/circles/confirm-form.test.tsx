import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { ConfirmForm } from "./confirm-form";

// jsdom has no <dialog> support; emulate showModal/close, including the close event.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

function setup(action: (fd: FormData) => unknown) {
  render(
    <ToastProvider>
      <ConfirmForm
        triggerLabel="Remove"
        title="Remove Bob?"
        description="They lose access."
        confirmLabel="Remove member"
        action={action as never}
        fields={{ circleId: "c1", userId: "u1" }}
      />
    </ToastProvider>,
  );
}

describe("ConfirmForm", () => {
  it("does nothing until the person confirms", async () => {
    const action = vi.fn(async () => ({ message: "Member removed" }));
    setup(action);
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(action).not.toHaveBeenCalled();
  });

  it("sends the hidden ids, then closes and shows the success message", async () => {
    const action = vi.fn(async (fd: FormData) => {
      expect(fd.get("circleId")).toBe("c1");
      expect(fd.get("userId")).toBe("u1");
      return { message: "Member removed" };
    });
    setup(action);
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Remove member" }),
    );

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Member removed"),
    );
  });

  it("keeps the dialog open and shows the problem when the action fails", async () => {
    const action = vi.fn(async () => ({
      error: "Couldn't remove that member.",
    }));
    setup(action);
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Remove member" }),
    );

    expect(
      await screen.findByText("Couldn't remove that member."),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
