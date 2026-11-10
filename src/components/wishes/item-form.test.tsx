import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { ItemForm, type EditableItem } from "./item-form";

vi.mock("@/lib/wishes/actions", () => ({ saveWishAction: vi.fn() }));

function setup(item?: EditableItem) {
  render(
    <ToastProvider>
      <ItemForm
        circleId="c1"
        item={item}
        defaultCategory="read"
        onSaved={() => {}}
      />
    </ToastProvider>,
  );
}

const existing: EditableItem = {
  id: "i1",
  category: "wear",
  title: "Blue scarf",
  note: "Wool, please",
  price_cents: 249900,
  item_links: [
    { url: "https://shop-a.test/x", label: "Shop A" },
    { url: "https://shop-b.test/y", label: null },
  ],
};

describe("ItemForm", () => {
  it("starts empty, in the category of the section it was opened from", () => {
    setup();
    expect(screen.getByLabelText("What would you like?")).toHaveValue("");
    expect(screen.getByLabelText("Category")).toHaveValue("read");
    expect(screen.getByLabelText("Link 1 address")).toBeInTheDocument();
    expect(screen.queryByLabelText("Link 2 address")).not.toBeInTheDocument();
  });

  it("allows up to five links and then disables 'Add another link'", async () => {
    setup();
    const add = screen.getByRole("button", { name: "Add another link" });
    for (let i = 0; i < 4; i++) await userEvent.click(add);
    expect(screen.getByLabelText("Link 5 address")).toBeInTheDocument();
    expect(add).toBeDisabled();
  });

  it("removes a link row", async () => {
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Add another link" }),
    );
    await userEvent.type(screen.getByLabelText("Link 1 address"), "a.test");
    await userEvent.click(
      screen.getByRole("button", { name: "Remove link 2" }),
    );
    expect(screen.queryByLabelText("Link 2 address")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Link 1 address")).toHaveValue("a.test");
  });

  it("fills in everything when editing an existing item", () => {
    setup(existing);
    expect(screen.getByLabelText("What would you like?")).toHaveValue(
      "Blue scarf",
    );
    expect(screen.getByLabelText("Category")).toHaveValue("wear");
    expect(screen.getByLabelText("Note (optional)")).toHaveValue(
      "Wool, please",
    );
    expect(
      screen.getByLabelText("Estimated price in rand (optional)"),
    ).toHaveValue("2499");
    expect(screen.getByLabelText("Link 1 address")).toHaveValue(
      "https://shop-a.test/x",
    );
    expect(screen.getByLabelText("Link 1 label (optional)")).toHaveValue(
      "Shop A",
    );
    expect(screen.getByLabelText("Link 2 address")).toHaveValue(
      "https://shop-b.test/y",
    );
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
  });

  it("sends the item id only when editing", () => {
    const { container } = render(
      <ToastProvider>
        <ItemForm circleId="c1" defaultCategory="want" onSaved={() => {}} />
      </ToastProvider>,
    );
    expect(container.querySelector('input[name="itemId"]')).toBeNull();
    expect(container.querySelector('input[name="circleId"]')).toHaveValue("c1");
  });
});
