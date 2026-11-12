import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Privacy Notice · Wishwreath" };

const h2 = "mt-8 text-[22px] font-semibold leading-7";
const list = "mt-2 list-disc space-y-1 pl-6";

export default function PrivacyPage() {
  return (
    <article className="leading-7">
      <h1 className="text-[32px] font-bold leading-[38px] text-pine">
        Privacy Notice
      </h1>
      <p className="mt-1 text-ink-muted">Last updated: {LEGAL.lastUpdated}</p>
      <p className="mt-4">
        Wishwreath is a private app for one family&apos;s Christmas gift lists.
        It is run by {LEGAL.ownerName} (&ldquo;I&rdquo;, &ldquo;me&rdquo;) in
        South Africa. Contact: {LEGAL.contactEmail}.
      </p>

      <h2 className={h2}>What I collect</h2>
      <ul className={list}>
        <li>Your name (display name) and email address.</li>
        <li>
          Your password, stored only as a secure hash by our login provider. I
          can never see it.
        </li>
        <li>Your wish list items, notes, prices and links.</li>
        <li>Which gifts you mark as bought.</li>
        <li>
          Basic sign-in records (time and IP address) kept by the login provider
          for security.
        </li>
      </ul>

      <h2 className={h2}>Why</h2>
      <p className="mt-2">
        To let you and your family share gift lists and avoid buying the same
        thing. Nothing else.
      </p>

      <h2 className={h2}>Who can see it</h2>
      <ul className={list}>
        <li>
          Other members of a Circle you belong to can see your name and your
          wish list.
        </li>
        <li>
          The person a gift is for <strong>cannot</strong> see that it was
          bought. Everyone else in the Circle can.
        </li>
        <li>Nobody outside your Circles can see anything.</li>
      </ul>

      <h2 className={h2}>Who processes it for me</h2>
      <p className="mt-2">
        Supabase (database and login), Vercel (hosting), and Google (Gmail,
        which sends the emails). Data is stored in {LEGAL.dataRegion}. These
        providers may process it only to run the service.
      </p>

      <h2 className={h2}>What I do not do</h2>
      <p className="mt-2">
        No advertising, no selling or sharing of data, no tracking cookies. Only
        essential cookies that keep you signed in.
      </p>

      <h2 className={h2}>How long I keep it</h2>
      <p className="mt-2">
        While your account exists. Delete your account in the app and your
        profile, memberships, wishes and links are deleted. Gifts you marked as
        bought for others stay, shown as &ldquo;a former member&rdquo;. Sign-in
        records are kept by the provider for a short period.
      </p>

      <h2 className={h2}>Your rights (POPIA)</h2>
      <p className="mt-2">
        You can ask to see, correct, export or delete your data. Most of this is
        in the app under Account. For anything else, email {LEGAL.contactEmail}.
        If you are unhappy, you may complain to the Information Regulator (South
        Africa).
      </p>

      <h2 className={h2}>Security</h2>
      <p className="mt-2">
        Verified emails, rate-limited logins, encrypted connections, and
        database rules that stop people reading data they should not. If a
        breach affecting you ever happens, I will tell you promptly.
      </p>

      <h2 className={h2}>Children</h2>
      <p className="mt-2">
        Accounts are for people aged 16 and over. A parent can add a
        child&apos;s wishes on their own list.
      </p>

      <h2 className={h2}>Changes</h2>
      <p className="mt-2">
        If this notice changes in a way that matters, I will tell Circle
        members.
      </p>

      <p className="mt-10">
        <Link href="/terms" className="font-semibold text-pine underline">
          Terms of Use
        </Link>
      </p>
    </article>
  );
}
