import { ChevronRight, Users } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "My Circles · Wishwreath" };

type CircleRow = {
  id: string;
  name: string;
  circle_members: { count: number }[];
};

export default async function CirclesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("circles")
    .select("id, name, circle_members(count)")
    .order("created_at", { ascending: false });
  const circles = (data ?? []) as CircleRow[];

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[28px] font-semibold leading-[34px]">My Circles</h1>
        {circles.length > 0 && (
          <ButtonLink href="/circles/new" variant="secondary">
            Create Circle
          </ButtonLink>
        )}
      </div>

      {circles.length === 0 ? (
        <Card className="mt-6">
          <p className="font-semibold">You&apos;re not in a Circle yet.</p>
          <p className="mt-1 text-ink-muted">
            Create one for your family, or open an invite link someone sent you.
          </p>
          <div className="mt-4">
            <ButtonLink href="/circles/new" fullWidth>
              Create a Circle
            </ButtonLink>
          </div>
        </Card>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {circles.map((c) => {
            const count = c.circle_members?.[0]?.count ?? 0;
            return (
              <li key={c.id}>
                <Link
                  href={`/circles/${c.id}`}
                  className="flex min-h-16 items-center justify-between gap-3 rounded-card bg-surface p-4 shadow-card dark:border dark:border-border"
                >
                  <span>
                    <span className="block font-semibold">{c.name}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
                      <Users size={16} aria-hidden="true" />
                      {count === 1 ? "1 member" : `${count} members`}
                    </span>
                  </span>
                  <ChevronRight
                    size={20}
                    aria-hidden="true"
                    className="text-ink-muted"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
