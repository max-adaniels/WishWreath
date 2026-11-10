import { BookOpen, Gift, Home, Shirt, type LucideIcon } from "lucide-react";

export type CategoryKey = "want" | "need" | "wear" | "read";

export type Category = {
  key: CategoryKey;
  label: string;
  Icon: LucideIcon;
  /** Tailwind text colour class from the design tokens. */
  color: string;
  /** Shown in an empty section. */
  prompt: string;
};

/** Always shown in this order: Want, Need, Wear, Read. */
export const CATEGORIES: readonly Category[] = [
  {
    key: "want",
    label: "Want",
    Icon: Gift,
    color: "text-cranberry",
    prompt: "Add something you'd love",
  },
  {
    key: "need",
    label: "Need",
    Icon: Home,
    color: "text-pine",
    prompt: "Add something you need",
  },
  {
    key: "wear",
    label: "Wear",
    Icon: Shirt,
    color: "text-gold",
    prompt: "Add something to wear",
  },
  {
    key: "read",
    label: "Read",
    Icon: BookOpen,
    color: "text-denim",
    prompt: "Add something to read",
  },
] as const;

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key) as [
  CategoryKey,
  ...CategoryKey[],
];
