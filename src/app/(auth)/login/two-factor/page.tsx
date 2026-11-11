import { redirect } from "next/navigation";
import { TwoFactorLoginForm } from "@/components/mfa/two-factor-forms";
import { safeNext } from "@/lib/auth/redirect";
import { signOutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { needsSecondStep } from "@/lib/mfa/second-step";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Enter your code · Wishwreath" };

export default async function TwoFactorLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const target = safeNext(next);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: level } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  // Nothing to do here for people without two-factor, or who have already entered their code.
  if (!needsSecondStep(user.factors, level?.currentLevel)) redirect(target);

  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">
        Enter your code
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        Open your authenticator app and type the 6-digit code it shows for
        Wishwreath.
      </p>
      <TwoFactorLoginForm next={target} />
      <form action={signOutAction} className="mt-6">
        <Button type="submit" variant="secondary" fullWidth>
          Cancel and sign out
        </Button>
      </form>
    </>
  );
}
