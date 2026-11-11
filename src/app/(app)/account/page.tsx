import {
  DeleteAccountForm,
  EmailForm,
  NameForm,
  PasswordForm,
} from "@/components/account/account-forms";
import { TwoFactorSection } from "@/components/mfa/two-factor-forms";
import { EmailPrefForm } from "@/components/notifications/notification-forms";
import { Button, buttonClasses } from "@/components/ui/button";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { signOutAction, signOutEverywhereAction } from "@/lib/auth/actions";
import { SESSION_ENDED } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const metadata = { title: "Account · Wishwreath" };

function Section({
  title,
  children,
  intro,
  danger = false,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <Card
      className={`flex flex-col gap-4 ${danger ? "border border-error" : ""}`}
    >
      <h2
        className={`text-[22px] font-semibold leading-7 ${danger ? "text-error" : ""}`}
      >
        {title}
      </h2>
      {intro && <p className="text-ink-muted">{intro}</p>}
      {children}
    </Card>
  );
}

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(SESSION_ENDED);

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, email_pref")
    .eq("id", user.id)
    .maybeSingle();
  const pref = (profile?.email_pref ?? "daily") as "instant" | "daily" | "off";
  const name = profile?.display_name ?? "";
  const factorId =
    user.factors?.find(
      (f) => f.factor_type === "totp" && f.status === "verified",
    )?.id ?? null;

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6">
      <div>
        <BackLink href="/circles">My Circles</BackLink>
        <h1 className="text-[32px] font-bold leading-[38px] text-pine">
          Account
        </h1>
        <p className="mt-1 text-ink-muted">
          Signed in as{" "}
          <span className="font-semibold text-ink">{user.email}</span>
        </p>
      </div>

      <Section title="Your name">
        <NameForm name={name} />
      </Section>

      <Section
        title="Notifications"
        intro="When someone marks a gift as bought, we can email you so you don't buy it twice. You're never emailed about gifts for you."
      >
        <EmailPrefForm current={pref} />
      </Section>

      <Section title="Email address">
        <EmailForm email={user.email ?? ""} />
      </Section>

      <Section
        title="Two-factor sign-in"
        intro="An extra lock: after your password, you also type a 6-digit code from an app on your phone. Optional, and a good idea."
      >
        <TwoFactorSection factorId={factorId} />
      </Section>

      <Section
        title="Password"
        intro="Changing it signs you out of your other devices."
      >
        <PasswordForm />
      </Section>

      <Section
        title="Your data"
        intro="Download a copy of your account, the wishes you added, and the gifts you marked as bought."
      >
        <a
          href="/account/export"
          download
          className={buttonClasses("secondary", true)}
        >
          Download my data
        </a>
      </Section>

      <Section title="Sign out">
        <form action={signOutAction}>
          <Button type="submit" variant="secondary" fullWidth>
            Sign out
          </Button>
        </form>
        <p className="text-sm text-ink-muted">
          Lost a phone or used a shared computer? Sign out of every device at
          once.
        </p>
        <form action={signOutEverywhereAction}>
          <Button type="submit" variant="secondary" fullWidth>
            Sign out of all devices
          </Button>
        </form>
      </Section>

      <Section
        danger
        title="Delete my account"
        intro="This permanently deletes your account, your wishes and your place in every Circle. Gifts you marked as bought stay marked, without your name. If you own a Circle, hand it to someone else or delete it first."
      >
        <DeleteAccountForm />
      </Section>
    </div>
  );
}
