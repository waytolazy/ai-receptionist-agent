import { NextRequest } from "next/server";

// Shared secret check for the public webhook routes
// (/api/call-summary and /api/book-appointment).
//
// Setup:
//   1. Set WEBHOOK_SECRET env var (random 32+ char string) locally and in Vercel.
//   2. In Vapi, on the assistant's Server URL AND on the book_appointment
//      tool's Server URL, add a custom header:
//        X-Webhook-Secret: <the same secret>
//      (Vapi's built-in "Server URL Secret" field sends `x-vapi-secret`
//      instead — we accept either header.)
//
// Behavior:
//   - WEBHOOK_SECRET set   → requests without the correct header are rejected.
//   - WEBHOOK_SECRET unset → dev mode: allowed, with a console warning.
//     In production you should ALWAYS have it set.

export function checkWebhookSecret(req: NextRequest): boolean {
  const expected = process.env.WEBHOOK_SECRET;

  if (!expected) {
    // eslint-disable-next-line no-console
    console.warn(
      "[webhook-auth] WEBHOOK_SECRET not set — webhook is UNPROTECTED. " +
        "Set it before going live."
    );
    return true;
  }

  const got =
    req.headers.get("x-webhook-secret") ?? req.headers.get("x-vapi-secret");
  if (got === expected) return true;

  // Vapi's newer tool UI only offers an "Authorization" field — accept the
  // secret there too, with or without a "Bearer " prefix.
  const auth = req.headers.get("authorization");
  if (auth) {
    const token = auth.replace(/^Bearer\s+/i, "").trim();
    if (token === expected) return true;
  }

  return false;
}
