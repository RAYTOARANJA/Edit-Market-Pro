import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "editmarketpronew@gmail.com").trim().toLowerCase();

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith("/admin");
  const isCustomerRoute = pathname.startsWith("/dashboard") || pathname.startsWith("/orders") || pathname.startsWith("/downloads");

  if (!url || !key) {
    if (isAdminRoute || isCustomerRoute) return NextResponse.redirect(new URL("/?account=setup-required", request.url));
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user }, error: authError } = await supabase.auth.getUser();

  const redirectWithCookies = (destination: URL) => {
    const redirect = NextResponse.redirect(destination);
    response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
    return redirect;
  };

  if (isAdminRoute) {
    if (authError || !user) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname + request.nextUrl.search);
      return redirectWithCookies(login);
    }

    const emailIsAdmin = user.email?.trim().toLowerCase() === ADMIN_EMAIL && Boolean(user.email_confirmed_at);
    const { data: profile, error: profileError } = await supabase
      .from("profiles").select("role").eq("id", user.id).maybeSingle();

    if (!emailIsAdmin || profileError || profile?.role !== "admin") {
      return redirectWithCookies(new URL("/?account=forbidden", request.url));
    }
  }

  if (isCustomerRoute && (authError || !user)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + request.nextUrl.search);
    return redirectWithCookies(login);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*", "/orders/:path*", "/downloads/:path*"],
};
