import { EmailPrefForm } from "@/components/notifications/notification-forms";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { signOutAction, signOutEverywhereAction } from "@/lib/auth/actions";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Account · Wishwreath" };

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("email_pref")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };
  const pref = (profile?.email_pref ?? "daily") as "instant" | "daily" | "off";

  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">Account</h1>
      <Card className="mt-6 flex flex-col gap-4">
        <div>
          <p className="text-sm text-ink-muted">Signed in as</p>
          <p className="font-semibold">{user?.email}</p>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="secondary" fullWidth>
            Sign out
          </Button>
        </form>
      </Card>

      <Card className="mt-6 flex flex-col gap-3">
        <h2 className="text-[22px] font-semibold leading-7">Notifications</h2>
        <p className="text-ink-muted">
          When someone marks a gift as bought, we can email you so you
          don&apos;t buy it twice. You&apos;re never emailed about gifts for
          you.
        </p>
        <EmailPrefForm current={pref} />
      </Card>

      <Card className="mt-6 flex flex-col gap-3">
        <h2 className="text-[22px] font-semibold leading-7">
          Sign out everywhere
        </h2>
        <p className="text-ink-muted">
          Use this if you lost a phone or signed in on a shared computer. Every
          device will need to sign in again.
        </p>
        <form action={signOutEverywhereAction}>
          <Button type="submit" variant="secondary" fullWidth>
            Sign out of all devices
          </Button>
        </form>
      </Card>
    </>
  );
}
