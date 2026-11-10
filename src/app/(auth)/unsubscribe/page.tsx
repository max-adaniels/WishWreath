import Link from "next/link";
import { UnsubscribeForm } from "@/components/notifications/notification-forms";
import { verifyUnsubscribe } from "@/lib/notifications/unsubscribe-token";

export const metadata = {
  title: "Stop emails · Wishwreath",
  robots: { index: false, follow: false },
};

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const secret = process.env.EMAIL_LINK_SECRET;
  const valid = Boolean(token && secret && verifyUnsubscribe(token, secret));

  if (!valid || !token) {
    return (
      <>
        <h1 className="text-[28px] font-semibold leading-[34px]">
          This link isn&apos;t valid
        </h1>
        <p className="mt-2 mb-6 text-ink-muted">
          You can change your email settings any time on your account page.
        </p>
        <Link href="/account" className="font-semibold text-pine underline">
          Go to my account
        </Link>
      </>
    );
  }

  // A button, not an automatic action: email scanners open links, and must not unsubscribe people.
  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">
        Stop “bought” emails?
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        You won&apos;t be emailed when someone marks a gift as bought.
        You&apos;ll still see it in the app, and you can turn emails back on in
        your account.
      </p>
      <UnsubscribeForm token={token} />
    </>
  );
}
