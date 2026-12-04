import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "editmarketpronew@gmail.com").toLowerCase();

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith("/admin");
  const isCustomerRoute = pathname.startsWith("/dashboard") || pathname.startsWith("/orders") || pathname.startsWith("/downloads");

  if (!url || !key) {
    if (isAdminRoute || isCustomerRoute) {
      return NextResponse.redirect(new URL("/?account=setup-required", request.url));
    }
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

  const { data: { user } } = await supabase.auth.getUser();

  if (isAdminRoute) {
    if (!user) return NextResponse.redirect(new URL("/login?next=/admin", request.url));
    if (!user.email || user.email.toLowerCase() !== ADMIN_EMAIL) {
      return NextResponse.redirect(new URL("/?account=forbidden", request.url));
    }
  }

  if (isCustomerRoute && !user) {
    return NextResponse.redirect(new URL("/login?next=" + encodeURIComponent(pathname), request.url));
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*", "/orders/:path*", "/downloads/:path*"],
};
