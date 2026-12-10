/**
 * The made-up family recorded in the demo video. Passwords are test values for the local
 * stack only (it is reset before every take); none of these accounts exist anywhere else.
 */
export type MemberKey = "mum" | "dad" | "mia" | "gran";

export type DemoUser = {
  key: MemberKey;
  email: string;
  password: string;
  displayName: string;
};

export type DemoWish = {
  key: string;
  owner: MemberKey;
  category: "want" | "need" | "wear" | "read";
  title: string;
  note?: string;
  priceCents?: number;
  links: { url: string; label?: string }[];
};

export type DemoPurchase = { wish: string; buyer: MemberKey };

const PASSWORD = "Demo-Wreath-2026!";
const user = (key: MemberKey, displayName: string): DemoUser => ({
  key,
  email: `${key}@demo.wishwreath.test`,
  password: PASSWORD,
  displayName,
});

/** The wish of Mum's that Dad marks as bought on camera. It starts unbought. */
export const DEMO_TARGET_WISH = "mum-pan";

export const DEMO_FAMILY: {
  users: DemoUser[];
  circleName: "Christmas 2026";
  wishes: DemoWish[];
  purchases: DemoPurchase[];
} = {
  users: [
    user("mum", "Mum"),
    user("dad", "Dad"),
    user("mia", "Mia"),
    user("gran", "Gran"),
  ],
  circleName: "Christmas 2026",
  wishes: [
    {
      key: "mum-pan",
      owner: "mum",
      category: "want",
      title: "Cast-iron casserole pot",
      note: "The 24 cm one, in any shade of green.",
      priceCents: 189900,
      links: [{ url: "https://www.takealot.com/", label: "Takealot" }],
    },
    {
      key: "mum-book",
      owner: "mum",
      category: "read",
      title: "A good crime novel",
      note: "Something set in Cape Town.",
      priceCents: 32000,
      links: [{ url: "https://www.exclusivebooks.co.za/" }],
    },
    {
      key: "dad-gloves",
      owner: "dad",
      category: "need",
      title: "Braai gloves",
      note: "Heat-proof, long cuffs.",
      priceCents: 29900,
      links: [{ url: "https://www.takealot.com/" }],
    },
    {
      key: "dad-socks",
      owner: "dad",
      category: "wear",
      title: "Hiking socks",
      note: "Size 9–11.",
      priceCents: 24900,
      links: [],
    },
    {
      key: "mia-headphones",
      owner: "mia",
      category: "want",
      title: "Wireless headphones",
      priceCents: 149900,
      links: [{ url: "https://www.takealot.com/", label: "Takealot" }],
    },
    {
      key: "mia-hoodie",
      owner: "mia",
      category: "wear",
      title: "Oversized hoodie",
      note: "Size M, anything but pink.",
      priceCents: 45000,
      links: [],
    },
    {
      key: "gran-puzzle",
      owner: "gran",
      category: "want",
      title: "1000-piece jigsaw puzzle",
      note: "Landscapes or birds.",
      priceCents: 27500,
      links: [],
    },
    {
      key: "gran-glasses",
      owner: "gran",
      category: "need",
      title: "Reading-glasses case",
      priceCents: 15000,
      links: [],
    },
  ],
  purchases: [
    { wish: "gran-puzzle", buyer: "mia" },
    { wish: "dad-gloves", buyer: "mum" },
  ],
};
