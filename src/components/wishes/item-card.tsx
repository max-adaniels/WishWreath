import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { hostOf } from "@/lib/wishes/links";
import { formatRand } from "@/lib/wishes/price";
import type { WishItem } from "@/lib/wishes/queries";

/** One wish: title, note, price and link chips. `actions` is where the page puts its buttons. */
export function ItemCard({
  item,
  actions,
  status,
  bought = false,
}: {
  item: WishItem;
  actions?: ReactNode;
  /** Only passed on other people's lists, e.g. "Bought by Sam · 2 Dec". */
  status?: ReactNode;
  bought?: boolean;
}) {
  return (
    <li
      className={`tag p-4 ${bought ? "bg-sage" : "bg-surface"}`}
      style={
        {
          "--tag": bought ? "var(--success)" : "var(--cranberry)",
        } as React.CSSProperties
      }
    >
      <div className="flex items-start justify-between gap-3 pr-5">
        <p className="font-semibold">{item.title}</p>
        {item.price_cents !== null && (
          <p className="shrink-0 text-sm text-ink-muted">
            {formatRand(item.price_cents)}
          </p>
        )}
      </div>
      {item.note && <p className="mt-1 text-sm text-ink-muted">{item.note}</p>}

      {item.item_links.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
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
                <ExternalLink size={14} aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {status && <div className="mt-3 text-sm">{status}</div>}
      {actions && <div className="mt-3 flex gap-2">{actions}</div>}
    </li>
  );
}
