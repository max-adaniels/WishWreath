import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import type { Purchase } from "@/lib/purchases/status";
import type { WishItem } from "@/lib/wishes/queries";
import { MemberWishlist } from "./member-wishlist";

vi.mock("@/lib/purchases/actions", () => ({
  markBoughtAction: vi.fn(),
  unmarkBoughtAction: vi.fn(),
}));

const item = (id: string, title: string, category: WishItem["category"]) =>
  ({
    id,
    title,
    category,
    note: null,
    price_cents: null,
    created_at: "2026-11-01T00:00:00Z",
    item_links: [],
  }) as WishItem;

const items = [
  item("1", "Hiking boots", "want"),
  item("2", "A good novel", "read"),
  item("3", "Wool scarf", "wear"),
];
const bought = (itemId: string, buyerId: string, name: string): Purchase => ({
  item_id: itemId,
  buyer_id: buyerId,
  buyer_name: name,
  purchased_at: "2026-11-05T10:00:00Z",
});

function show(map: Map<string, Purchase>, viewer = "me") {
  render(
    <ToastProvider>
      <MemberWishlist
        circleId="c1"
        viewerId={viewer}
        member={{ id: "bob", name: "Bob" }}
        items={items}
        bought={map}
        currentMembers={new Set(["me", "bob", "cara"])}
      />
    </ToastProvider>,
  );
}

describe("a person's list on the Circle page", () => {
  it("shows their name, the count and only the categories they used", () => {
    show(new Map([["1", bought("1", "cara", "Cara")]]));
    expect(
      screen.getByRole("heading", { name: "Bob's list" }),
    ).toBeInTheDocument();
    expect(screen.getByText("3 wishes · 1 bought")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Want" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Wear" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Read" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Need" })).toBeNull();
  });

  it("offers 'I bought this' on available items and says who bought the rest", () => {
    show(new Map([["1", bought("1", "cara", "Cara")]]));
    expect(
      screen.getAllByRole("button", { name: /Mark .* as bought/ }),
    ).toHaveLength(2);
    expect(screen.getByText(/Bought by Cara/)).toBeInTheDocument();
    // Someone else bought it, so there is no undo for this viewer.
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });

  it("lets you undo only your own purchase", () => {
    show(new Map([["2", bought("2", "me", "Me")]]));
    const row = screen.getByText(/Bought by you/).closest("li") as HTMLElement;
    expect(
      within(row).getByRole("button", { name: /Undo/ }),
    ).toBeInTheDocument();
  });

  it("lets you collapse a person's list and each section, open by default", () => {
    show(new Map());
    const list = screen
      .getByRole("heading", { name: "Bob's list" })
      .closest("details") as HTMLDetailsElement;
    const want = screen
      .getByRole("heading", { name: "Want" })
      .closest("details") as HTMLDetailsElement;
    expect(list).not.toBeNull();
    expect(want).not.toBeNull();
    expect(list).not.toBe(want);
    expect(list.open).toBe(true);
    expect(want.open).toBe(true);
    // The section's summary is the toggle, so it works from the keyboard too.
    expect(want.querySelector("summary")).toContainElement(
      screen.getByRole("heading", { name: "Want" }),
    );
  });

  it("shows a friendly line for an empty list", () => {
    render(
      <ToastProvider>
        <MemberWishlist
          circleId="c1"
          viewerId="me"
          member={{ id: "bob", name: "Bob" }}
          items={[]}
          bought={new Map()}
          currentMembers={new Set()}
        />
      </ToastProvider>,
    );
    expect(screen.getByText("Nothing added yet")).toBeInTheDocument();
    expect(
      screen.getByText("Bob hasn't added anything yet."),
    ).toBeInTheDocument();
  });
});
