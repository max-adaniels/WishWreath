import { Card } from "@/components/ui/card";

export const metadata = { title: "My Circles · Wishwreath" };

export default function CirclesPage() {
  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">My Circles</h1>
      <Card className="mt-6">
        <p className="font-semibold">You&apos;re not in a Circle yet.</p>
        <p className="mt-1 text-ink-muted">
          Creating a Circle and joining one from an invite link arrive in the
          next build phase.
        </p>
      </Card>
    </>
  );
}
