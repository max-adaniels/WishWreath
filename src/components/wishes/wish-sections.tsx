import type { ReactNode } from "react";
import type { Category } from "@/lib/wishes/categories";
import { groupByCategory, type WishItem } from "@/lib/wishes/queries";
import { ItemCard } from "./item-card";

type Props = {
  items: WishItem[];
  /** Buttons shown on each item (edit/delete on your own list; nothing on someone else's). */
  itemActions?: (item: WishItem) => ReactNode;
  /** Bought state for each item. Only ever passed for someone else's list, never your own. */
  itemStatus?: (item: WishItem) => { bought: boolean; status: ReactNode };
  /** Shown in each section's header (the "Add" button on your own list). */
  sectionAction?: (category: Category) => ReactNode;
  /** Text for an empty section. */
  emptyText: (category: Category) => string;
};

/** The four category sections, always in Want, Need, Wear, Read order. */
export function WishSections({
  items,
  itemActions,
  itemStatus,
  sectionAction,
  emptyText,
}: Props) {
  return (
    <div className="flex flex-col gap-6">
      {groupByCategory(items).map(({ category, items: inSection }) => {
        const { Icon } = category;
        const headingId = `cat-${category.key}`;
        return (
          <section key={category.key} aria-labelledby={headingId}>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-alt px-3 py-2">
              <h2
                id={headingId}
                className={`flex items-center gap-2 text-lg font-semibold ${category.color}`}
              >
                <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
                {category.label}
                <span className="rounded-full bg-surface px-2 text-sm font-semibold text-ink-muted">
                  {inSection.length}
                </span>
              </h2>
              {sectionAction?.(category)}
            </div>
            {inSection.length === 0 ? (
              <p className="mt-3 px-1 text-ink-muted">{emptyText(category)}</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {inSection.map((item) => {
                  const state = itemStatus?.(item);
                  return (
                    <ItemCard
                      key={item.id}
                      item={item}
                      actions={itemActions?.(item)}
                      status={state?.status}
                      bought={state?.bought}
                    />
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
