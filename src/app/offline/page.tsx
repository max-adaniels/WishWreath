import { WifiOff } from "lucide-react";
import { TryAgain } from "@/components/pwa/try-again";

export const metadata = { title: "Offline · Wishwreath" };

// A plain static page: the offline helper keeps a copy of it, and it holds nothing private.
export default function OfflinePage() {
  return (
    <main
      id="main"
      className="mx-auto max-w-[480px] px-4 py-16 text-center sm:px-6"
    >
      <WifiOff size={48} aria-hidden="true" className="mx-auto text-pine" />
      <h1 className="mt-6 text-[28px] font-semibold leading-[34px]">
        You&apos;re offline
      </h1>
      <p className="mt-2 text-ink-muted">
        Wishwreath needs the internet to show your Circles. Check your
        connection, then try again.
      </p>
      <div className="mt-6">
        <TryAgain />
      </div>
    </main>
  );
}
