"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export const LAST_CIRCLE_KEY = "ww-last-circle";
export const RESTORED_KEY = "ww-restored";

/** Browser storage can be blocked (private windows); the app must work without it. */
function safe<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}

/** Put on a Circle page: remembers it as the one to reopen next time. */
export function RememberCircle({ circleId }: { circleId: string }) {
  useEffect(() => {
    safe(() => localStorage.setItem(LAST_CIRCLE_KEY, circleId));
  }, [circleId]);
  return null;
}

/**
 * Put on the Circles list: when the app is opened (once per browser session), jump straight to
 * the Circle you were last in. Tapping "My Circles" afterwards is respected, so it never bounces back.
 */
export function ReopenLastCircle({ circleIds }: { circleIds: string[] }) {
  const router = useRouter();
  useEffect(() => {
    if (safe(() => sessionStorage.getItem(RESTORED_KEY))) return;
    safe(() => sessionStorage.setItem(RESTORED_KEY, "1"));
    const last = safe(() => localStorage.getItem(LAST_CIRCLE_KEY));
    if (!last) return;
    if (circleIds.includes(last)) {
      router.replace(`/circles/${last}`);
    } else {
      // Left or removed from that Circle: forget it.
      safe(() => localStorage.removeItem(LAST_CIRCLE_KEY));
    }
  }, [circleIds, router]);
  return null;
}
