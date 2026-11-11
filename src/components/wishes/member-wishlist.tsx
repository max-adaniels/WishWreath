import { Check, ExternalLink } from "lucide-react";
import { BoughtButton } from "@/components/purchases/bought-button";
import { formatDate } from "@/lib/format";
import { buyerLabel, canUndo, type Purchase } from "@/lib/purchases/status";
import { groupByCategory, type WishItem } from "@/lib/wishes/queries";
import { hostOf } from "@/lib/wishes/links";
import { formatRand } from "@/lib/wishes/price";

const AVATAR_COLOURS = [
  "bg-cranberry text-white dark:text-[#2b0f0d]",
  "bg-pine text-on-pine",
  "bg-denim text-white dark:text-[#0d1b30]",
  "bg-gold text-white dark:text-[#2a1c04]",
];

export function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}

export function avatarClass(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[h % AVATAR_COLOURS.length];
}

type Props = {
  circleId: string;
  viewerId: string;
  member: { id: string; name: string };
  items: WishItem[];
  /** Bought marks, keyed by item. The database never returns the viewer's own items' marks. */
  bought: Map<string, Purchase>;
  currentMembers: ReadonlySet<string>;
  /** Show the person's name, count and progress above the list (off on their own page). */
  showHeader?: boolean;
};

/** One person's list as a single card, grouped by category, with who bought what and the buttons. */
export function MemberWishlist({
  circleId,
  viewerId,
  member,
  items,
  bought,
  currentMembers,
  showHeader = true,
}: Props) {
  const boughtCount = items.filter((i) => bought.has(i.id)).length;
  const headingId = `member-${member.id}-heading`;

  return (
    <section
      id={`member-${member.id}`}
      aria-labelledby={showHeader ? headingId : undefined}
      className="scroll-mt-20 overflow-hidden rounded-card bg-surface shadow-card ring-1 ring-border/70"
    >
      {showHeader && (
        <header className="flex items-center gap-3 border-b border-border px-4 py-3">
          <span
            aria-hidden="true"
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${avatarClass(member.id)}`}
          >
            {initialsOf(member.name)}
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id={headingId}
              className="truncate font-display text-xl font-bold leading-6"
            >
              {member.name}&apos;s list
            </h2>
            <p className="text-sm text-ink-muted">
              {items.length === 0
                ? "Nothing added yet"
                : `${items.length === 1 ? "1 wish" : `${items.length} wishes`} · ${boughtCount} bought`}
            </p>
          </div>
          {items.length > 0 && (
            <div
              aria-hidden="true"
              className="hidden h-2 w-24 overflow-hidden rounded-full bg-surface-alt sm:block"
            >
              <div
                className="h-full bg-success"
                style={{ width: `${(boughtCount / items.length) * 100}%` }}
              />
            </div>
          )}
        </header>
      )}

      {items.length === 0 ? (
        <p className="px-4 py-4 text-ink-muted">
          {member.name} hasn&apos;t added anything yet.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {groupByCategory(items)
            .filter((g) => g.items.length > 0)
            .map(({ category, items: inSection }) => {
              const { Icon } = category;
              return (
                <div key={category.key} className="px-4 py-3">
                  <h3
                    className={`flex items-center gap-2 text-sm font-bold ${category.color}`}
                  >
                    <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                    {category.label}
                  </h3>
                  <ul className="mt-1">
                    {inSection.map((item) => {
                      const p = bought.get(item.id);
                      return (
                        <li
                          key={item.id}
                          className={`-mx-2 mt-1 rounded-xl px-2 py-2 ${p ? "bg-sage" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold">{item.title}</p>
                            {item.price_cents !== null && (
                              <p className="shrink-0 text-sm text-ink-muted">
                                {formatRand(item.price_cents)}
                              </p>
                            )}
                          </div>
                          {item.note && (
                            <p className="text-sm text-ink-muted">
                              {item.note}
                            </p>
                          )}
                          {item.item_links.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-2">
                              {item.item_links.map((link) => (
                                <li key={link.id}>
                                  <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-11 items-center gap-1 rounded-full bg-surface-alt px-3 text-sm font-semibold text-pine"
                                  >
                                    {link.label
                                      ? `${link.label} · ${hostOf(link.url)}`
                                      : hostOf(link.url)}
                                    <ExternalLink
                                      size={14}
                                      aria-hidden="true"
                                    />
                                    <span className="sr-only">
                                      (opens in a new tab)
                                    </span>
                                  </a>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                            {p ? (
                              <p className="flex items-center gap-1 font-semibold">
                                <Check
                                  size={16}
                                  aria-hidden="true"
                                  className="text-success"
                                />
                                Bought by{" "}
                                {buyerLabel(p, viewerId, currentMembers)} ·{" "}
                                {formatDate(p.purchased_at)}
                              </p>
                            ) : (
                              <p className="text-ink-muted">Available</p>
                            )}
                            {!p ? (
                              <BoughtButton
                                mode="buy"
                                circleId={circleId}
                                itemId={item.id}
                                itemTitle={item.title}
                              />
                            ) : canUndo(p, viewerId) ? (
                              <BoughtButton
                                mode="undo"
                                circleId={circleId}
                                itemId={item.id}
                                itemTitle={item.title}
                              />
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
        </div>
      )}
    </section>
  );
}
