"use client";

import { Button } from "@/components/ui/button";

/** Reloads the page. The offline page is shown at the address you tried, so this retries it. */
export function TryAgain() {
  return <Button onClick={() => window.location.reload()}>Try again</Button>;
}
