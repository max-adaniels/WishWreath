import { BackLink } from "@/components/ui/back-link";
import { CreateCircleForm } from "@/components/circles/circle-forms";
import { Card } from "@/components/ui/card";

export const metadata = { title: "New Circle · Wishwreath" };

export default function NewCirclePage() {
  return (
    <div className="mx-auto max-w-[480px]">
      <BackLink href="/circles">My Circles</BackLink>
      <h1 className="text-[32px] font-bold leading-[38px] text-pine">
        Create a Circle
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        A Circle is a private group, like your family. You&apos;ll invite people
        with a link next.
      </p>
      <Card className="p-6">
        <CreateCircleForm />
      </Card>
    </div>
  );
}
