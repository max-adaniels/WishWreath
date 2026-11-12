import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Terms of Use · Wishwreath" };

export default function TermsPage() {
  return (
    <article className="leading-7">
      <h1 className="text-[32px] font-bold leading-[38px] text-pine">
        Terms of Use
      </h1>
      <p className="mt-1 text-ink-muted">Last updated: {LEGAL.lastUpdated}</p>

      <ol className="mt-6 list-decimal space-y-4 pl-6">
        <li>
          <strong>Who it is for.</strong> Wishwreath is a private, invite-only
          app for {LEGAL.ownerName}&apos;s family and friends. Use it only if
          you were invited and are 16 or older.
        </li>
        <li>
          <strong>Your account.</strong> Keep your password to yourself. You are
          responsible for what happens under your account. Tell me if you think
          someone else has used it.
        </li>
        <li>
          <strong>Your content.</strong> You own what you write. You allow the
          app to store it and show it to the members of your Circles so it can
          work.
        </li>
        <li>
          <strong>Be decent.</strong> No harassment, no illegal content, no
          links to harmful or unlawful sites, no trying to read other
          people&apos;s data or break the app.
        </li>
        <li>
          <strong>Keeping surprises.</strong> Purchase marks are hidden from the
          person the gift is for. Please do not share screenshots of
          someone&apos;s purchase marks with them.
        </li>
        <li>
          <strong>Circles and invites.</strong> Circle owners control who joins
          and can remove members. Invite links expire and can be revoked; do not
          post them publicly.
        </li>
        <li>
          <strong>No promises.</strong> This is a hobby project provided as is,
          free of charge. It may have bugs or go offline. I do not guarantee
          that data will never be lost, and I am not responsible for purchases
          you make from links in wish lists or for what other sites do.
        </li>
        <li>
          <strong>Ending.</strong> You can delete your account at any time. I
          may remove accounts or Circles that break these terms.
        </li>
        <li>
          <strong>Law.</strong> These terms are governed by the laws of South
          Africa.
        </li>
        <li>
          <strong>Contact.</strong> {LEGAL.contactEmail}
        </li>
      </ol>

      <p className="mt-10">
        <Link href="/privacy" className="font-semibold text-pine underline">
          Privacy Notice
        </Link>
      </p>
    </article>
  );
}
