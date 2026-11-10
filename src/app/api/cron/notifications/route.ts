import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { processOutbox } from "@/lib/notifications/process";
import { siteUrl } from "@/lib/notifications/site-url";

export const dynamic = "force-dynamic";

function authorised(header: string | null, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Runs once a day (see vercel.json). Vercel sends the CRON_SECRET as a bearer token. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (!authorised(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  const result = await processOutbox("digest", siteUrl());
  return NextResponse.json(result);
}
