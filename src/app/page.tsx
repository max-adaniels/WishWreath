import { Gift, Home as HomeIcon, Shirt, BookOpen } from "lucide-react";
import { FormMessage } from "@/components/auth/form-message";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const categories = [
  { label: "Want", Icon: Gift, color: "text-cranberry" },
  { label: "Need", Icon: HomeIcon, color: "text-pine" },
  { label: "Wear", Icon: Shirt, color: "text-gold" },
  { label: "Read", Icon: BookOpen, color: "text-denim" },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const { deleted } = await searchParams;
  return (
    <>
      <div
        aria-hidden="true"
        className="h-1 bg-[repeating-linear-gradient(90deg,var(--pine)_0_24px,var(--cranberry)_24px_48px)]"
      />
      <main id="main" className="mx-auto max-w-[480px] px-4 py-12 sm:px-6">
        {deleted && (
          <div className="mb-6">
            <FormMessage message="Your account has been deleted. Thank you for using Wishwreath." />
          </div>
        )}
        <h1 className="text-4xl font-bold leading-[42px] text-pine">
          Wishwreath
        </h1>
        <p className="mt-3 text-ink-muted">
          Private Christmas gift lists for your family. Everyone sees what has
          been bought, except the person it is for.
        </p>

        <Card className="mt-8">
          <h2 className="text-[22px] font-semibold leading-7">
            Four lists in one
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {categories.map(({ label, Icon, color }) => (
              <li
                key={label}
                className={`flex items-center gap-2 rounded-xl bg-surface-alt px-3 py-3 font-semibold ${color}`}
              >
                <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </Card>

        <div className="mt-6 flex flex-col gap-3">
          <ButtonLink href="/signup" fullWidth>
            Create account
          </ButtonLink>
          <ButtonLink href="/login" variant="secondary" fullWidth>
            Sign in
          </ButtonLink>
        </div>
      </main>
    </>
  );
}
