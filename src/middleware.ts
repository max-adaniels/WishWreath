import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isGuestOnlyPath, isPublicPath } from "@/lib/auth/routes";
import { cookieOptions, supabaseEnv } from "@/lib/supabase/config";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Refreshes an expiring session and re-sets the cookie (this is what makes the 14 days "since last visit").
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;

  const redirectTo = (
    pathname: string,
    params: Record<string, string> = {},
  ) => {
    const target = request.nextUrl.clone();
    target.pathname = pathname;
    target.search = "";
    for (const [k, v] of Object.entries(params)) target.searchParams.set(k, v);
    const redirect = NextResponse.redirect(target);
    // Keep any refreshed session cookies on the redirect response too.
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    return redirect;
  };

  if (!signedIn && !isPublicPath(path)) {
    return redirectTo("/login", { next: path + request.nextUrl.search });
  }
  if (signedIn && isGuestOnlyPath(path)) {
    return redirectTo("/circles");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)",
  ],
};
