import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const requestedNext = request.nextUrl.searchParams.get("next");
  let destination = new URL("/dashboard", request.url);

  if (requestedNext) {
    try {
      const candidate = new URL(requestedNext, request.url);
      if (candidate.origin === request.nextUrl.origin) destination = candidate;
    } catch {
      // Keep the safe dashboard destination for malformed redirect values.
    }
  }

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(destination);
    } catch {
      // Redirect to the normal authentication error page below.
    }
  }

  return NextResponse.redirect(new URL("/login?error=authentication", request.url));
}
