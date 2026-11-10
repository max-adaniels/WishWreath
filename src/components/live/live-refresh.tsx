"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";

/**
 * Keeps a Circle page up to date without reloading.
 *
 * It listens ONLY for new rows in the activity feed of this Circle, and then asks the page to
 * re-read its data. It never listens to the purchases table: the database does not filter
 * delete events by row-level security, so that could tell someone about a purchase they must
 * not know about. Feed rows are filtered, so the person a gift is for never receives them.
 */
export function LiveRefresh({ circleId }: { circleId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createBrowserSupabase();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const channel = supabase
      .channel(`circle-${circleId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activity",
          filter: `circle_id=eq.${circleId}`,
        },
        () => {
          // Several changes can arrive together; refresh once.
          clearTimeout(timer);
          timer = setTimeout(() => router.refresh(), 250);
        },
      )
      .subscribe();

    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [circleId, router]);

  return null;
}
