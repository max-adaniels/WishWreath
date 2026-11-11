import Link from "next/link";
import { JoinCodeForm } from "@/components/circles/join-code-form";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Join a Circle · Wishwreath" };

export default function JoinWithCodePage() {
  return (
    <div className="mx-auto max-w-[480px]">
      <h1 className="text-[32px] font-bold leading-[38px] text-pine">
        Join a Circle
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        Ask the person who runs the Circle for its 8-digit code, then type it in
        below.
      </p>
      <Card className="p-6">
        <JoinCodeForm />
      </Card>
      <p className="mt-6 text-sm">
        <Link href="/circles" className="font-semibold text-pine underline">
          Back to my Circles
        </Link>
      </p>
    </div>
  );
}
