"use client";

import { Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

/** The link, a Copy button, and a Share button on devices that have a share sheet. */
export function CopyLink({
  link,
  shareText,
}: {
  link: string;
  shareText: string;
}) {
  const toast = useToast();
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.show("Link copied");
    } catch {
      toast.show("Couldn't copy. Select the link and copy it by hand.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        readOnly
        value={link}
        aria-label="Invite link"
        onFocus={(e) => e.currentTarget.select()}
        className="h-12 rounded-xl border border-border bg-surface px-3 text-sm text-ink"
      />
      <div className="flex gap-3">
        <Button onClick={copy} className="flex-1">
          <Copy size={18} aria-hidden="true" />
          Copy link
        </Button>
        {canShare && (
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() =>
              navigator.share({ text: shareText, url: link }).catch(() => {})
            }
          >
            <Share2 size={18} aria-hidden="true" />
            Share
          </Button>
        )}
      </div>
    </div>
  );
}
