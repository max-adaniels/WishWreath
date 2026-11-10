import { z } from "zod";
import { CATEGORY_KEYS } from "./categories";
import { MAX_LINKS, normalizeUrl } from "./links";
import { parsePriceToCents } from "./price";

export type WishInput = {
  title: string;
  category: (typeof CATEGORY_KEYS)[number];
  note: string | null;
  priceCents: number | null;
  links: { url: string; label: string | null }[];
};

export type WishParse =
  | { ok: true; data: WishInput }
  | { ok: false; fieldErrors: Record<string, string> };

const titleSchema = z
  .string()
  .trim()
  .min(1, "Enter what you'd like")
  .max(120, "Use 120 characters or fewer");
const noteSchema = z.string().trim().max(500, "Use 500 characters or fewer");
const labelSchema = z.string().trim().max(40, "Use 40 characters or fewer");

/** Reads the add/edit form. Link rows arrive as repeated linkUrl / linkLabel fields. */
export function parseWishForm(formData: FormData): WishParse {
  const errors: Record<string, string> = {};
  const text = (name: string) => {
    const v = formData.get(name);
    return typeof v === "string" ? v : "";
  };

  const title = titleSchema.safeParse(text("title"));
  if (!title.success) errors.title = title.error.issues[0].message;

  const category = z.enum(CATEGORY_KEYS).safeParse(text("category"));
  if (!category.success) errors.category = "Choose a category";

  const note = noteSchema.safeParse(text("note"));
  if (!note.success) errors.note = note.error.issues[0].message;

  const price = parsePriceToCents(text("price"));
  if (price === undefined) errors.price = "Enter an amount like 499 or 49.99";

  const urls = formData.getAll("linkUrl").map((v) => String(v));
  const labels = formData.getAll("linkLabel").map((v) => String(v));
  const links: WishInput["links"] = [];
  const linkProblems: string[] = [];
  urls.forEach((rawUrl, i) => {
    const rawLabel = labels[i] ?? "";
    if (!rawUrl.trim() && !rawLabel.trim()) return; // blank row, ignore
    const url = normalizeUrl(rawUrl);
    const label = labelSchema.safeParse(rawLabel);
    if (!url) {
      linkProblems.push(
        `Link ${i + 1} needs a web address that starts with http or https`,
      );
    } else if (!label.success) {
      linkProblems.push(`Link ${i + 1}: label must be 40 characters or fewer`);
    } else {
      links.push({ url, label: label.data || null });
    }
  });
  if (links.length > MAX_LINKS) {
    linkProblems.push(`You can add up to ${MAX_LINKS} links`);
  }
  // Report every bad link at once, so fixing one doesn't reveal the next.
  if (linkProblems.length > 0) errors.links = linkProblems.join(". ");

  if (
    Object.keys(errors).length > 0 ||
    !title.success ||
    !category.success ||
    !note.success
  ) {
    return { ok: false, fieldErrors: errors };
  }
  return {
    ok: true,
    data: {
      title: title.data,
      category: category.data,
      note: note.data || null,
      priceCents: price ?? null,
      links,
    },
  };
}
