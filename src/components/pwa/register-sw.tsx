"use client";

import { useEffect } from "react";

/** Registers the offline helper (production only, so it never gets in the way of development). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Not fatal: the app works the same without it.
    });
  }, []);
  return null;
}
