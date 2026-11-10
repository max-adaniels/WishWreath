import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/circles/circle-forms";
import { ButtonLink } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Join a Circle · Wishwreath",
  robots: { index: false, follow: false },
};

type Preview = { circle_id: string; circle_name: string; owner_name: string };

function Invalid() {
  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">
        This invite isn&apos;t valid
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        Ask the Circle owner for a new link.
      </p>
      <Link href="/" className="font-semibold text-pine underline">
        Go to Wishwreath
      </Link>
    </>
  );
}

export default async function JoinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createClient();

  // One generic answer for unknown, expired, revoked and used-up links.
  const { data } = await supabase.rpc("invite_preview", { raw_token: token });
  const preview = (data as Preview[] | null)?.[0];
  if (!preview) return <Invalid />;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = encodeURIComponent(`/join/${token}`);
    return (
      <>
        <h1 className="text-[28px] font-semibold leading-[34px]">
          Join {preview.circle_name}
        </h1>
        <p className="mt-2 mb-6 text-ink-muted">
          {preview.owner_name} invited you. Sign in or create an account to
          join.
        </p>
        <div className="flex flex-col gap-3">
          <ButtonLink href={`/signup?next=${next}`} fullWidth>
            Create an account
          </ButtonLink>
          <ButtonLink
            href={`/login?next=${next}`}
            variant="secondary"
            fullWidth
          >
            Sign in
          </ButtonLink>
        </div>
      </>
    );
  }

  // Already a member? Go straight to the Circle (members can read it; others get nothing).
  const { data: existing } = await supabase
    .from("circles")
    .select("id")
    .eq("id", preview.circle_id)
    .maybeSingle();
  if (existing) redirect(`/circles/${preview.circle_id}`);

  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">
        Join {preview.circle_name}
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        {preview.owner_name} invited you. Everyone in the Circle will see your
        name and your wish list.
      </p>
      <JoinForm token={token} circleName={preview.circle_name} />
    </>
  );
}
