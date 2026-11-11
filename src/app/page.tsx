import { BookOpen, Gift, Home as HomeIcon, Lock, Shirt } from "lucide-react";
import { FormMessage } from "@/components/auth/form-message";
import { Snow, Wreath } from "@/components/brand/wreath";
import { ButtonLink } from "@/components/ui/button";

const categories = [
  {
    label: "Want",
    note: "Something special",
    Icon: Gift,
    tag: "var(--cranberry)",
  },
  {
    label: "Need",
    note: "Something useful",
    Icon: HomeIcon,
    tag: "var(--pine)",
  },
  {
    label: "Wear",
    note: "Clothes and shoes",
    Icon: Shirt,
    tag: "var(--gold)",
  },
  {
    label: "Read",
    note: "Books to curl up with",
    Icon: BookOpen,
    tag: "var(--denim)",
  },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const { deleted } = await searchParams;
  return (
    <main id="main">
      <section className="night relative overflow-hidden px-4 pb-24 pt-10 text-center sm:px-6">
        <Snow />
        <div className="relative mx-auto flex max-w-[480px] flex-col items-center">
          {deleted && (
            <div className="mb-6 w-full text-left">
              <FormMessage message="Your account has been deleted. Thank you for using Wishwreath." />
            </div>
          )}
          <Wreath
            size={232}
            className="drop-shadow-[0_18px_30px_rgb(0_0_0/0.45)]"
          />
          <h1 className="foil-text mt-2 text-[44px] font-extrabold leading-[48px] sm:text-6xl sm:leading-[64px]">
            Wishwreath
          </h1>
          <p className="mt-4 max-w-[34ch] text-lg text-on-night-muted">
            Private Christmas gift lists for your family. Everyone sees what has
            been bought, except the person it is for.
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
            <ButtonLink href="/signup" variant="gold" className="sm:min-w-44">
              Create account
            </ButtonLink>
            <ButtonLink href="/login" variant="ghost" className="sm:min-w-44">
              Sign in
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-12 max-w-[560px] px-4 pb-16 sm:px-6">
        <h2 className="sr-only">Four lists in one</h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4">
          {categories.map(({ label, note, Icon, tag }, i) => (
            <li
              key={label}
              style={{ "--tag": tag } as React.CSSProperties}
              className={`tag lift bg-surface p-4 pr-8 ${i % 2 ? "sm:translate-y-3" : ""}`}
            >
              <Icon
                size={28}
                strokeWidth={1.75}
                aria-hidden="true"
                style={{ color: tag }}
              />
              <p className="mt-3 font-display text-xl font-bold">{label}</p>
              <p className="mt-0.5 text-sm text-ink-muted">{note}</p>
            </li>
          ))}
        </ul>
        <p className="mt-10 flex items-start gap-2 rounded-card bg-sage px-4 py-3 text-sm text-ink">
          <Lock size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          Invite-only. Only people you let into your Circle can see your lists.
        </p>
      </section>
    </main>
  );
}
