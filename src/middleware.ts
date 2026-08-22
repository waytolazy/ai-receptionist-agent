import { NextRequest, NextResponse } from "next/server";

// Basic-auth gate for the whole admin app.
//
// Protects every page and API route EXCEPT the two public webhooks
// (/api/call-summary and /api/book-appointment) — those are called by
// Vapi/Retell and are protected by WEBHOOK_SECRET instead
// (see src/lib/webhook-auth.ts).
//
// Setup: set two env vars (locally in .env.local, and in Vercel →
// Project → Settings → Environment Variables):
//
//   BASIC_AUTH_USER=admin
//   BASIC_AUTH_PASSWORD=<pick a long random password>
//
// If BASIC_AUTH_PASSWORD is not set, the middleware fails CLOSED in
// production (everything 401s) so a forgotten env var can never expose
// the admin again. In local dev it logs a warning and lets you through.

const PUBLIC_WEBHOOK_PATHS = ["/api/call-summary", "/api/book-appointment"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Webhooks have their own secret check — let them through here.
  if (PUBLIC_WEBHOOK_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const user = process.env.BASIC_AUTH_USER ?? "admin";
  const password = process.env.BASIC_AUTH_PASSWORD;

  if (!password) {
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.warn(
        "[middleware] BASIC_AUTH_PASSWORD not set — admin is UNPROTECTED (dev only)"
      );
      return NextResponse.next();
    }
    // Fail closed in production.
    return new NextResponse("Admin locked: BASIC_AUTH_PASSWORD is not configured.", {
      status: 401,
    });
  }

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const idx = decoded.indexOf(":");
      const gotUser = decoded.slice(0, idx);
      const gotPass = decoded.slice(idx + 1);
      if (gotUser === user && gotPass === password) {
        return NextResponse.next();
      }
    } catch {
      // fall through to 401
    }
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="AI Receptionist Admin"' },
  });
}

export const config = {
  // Run on everything except Next.js internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
