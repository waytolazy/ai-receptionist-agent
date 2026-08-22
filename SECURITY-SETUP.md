# Security setup — what changed and how to turn it on

Date: August 22, 2026

## What was added

| File | What it does |
|---|---|
| `src/middleware.ts` (new) | Password-protects the entire admin (all pages + admin APIs). Browser will prompt for username/password. The two Vapi webhooks are excluded — they use the secret below instead. |
| `src/lib/webhook-auth.ts` (new) | Shared secret check for the webhooks. |
| `src/app/api/call-summary/route.ts` (edited) | Now rejects calls without the correct secret header (401). |
| `src/app/api/book-appointment/route.ts` (edited) | Same secret check. |

Nothing else in the app was touched.

## Env vars to set (3 total)

Pick values now — a password for you, and a long random secret for the webhooks
(you can generate one at https://www.random.org/strings/ or just mash 32+ random
characters — letters and numbers, no spaces).

```
BASIC_AUTH_USER=admin
BASIC_AUTH_PASSWORD=<your admin password>
WEBHOOK_SECRET=<random 32+ character string>
```

Set them in BOTH places:

1. **Locally** — add the three lines to `.env.local` in the project folder
   (create the file if it doesn't exist).
2. **Vercel** — vercel.com → your project → Settings → Environment Variables →
   add all three → then **redeploy** (Deployments → ⋯ on the latest → Redeploy).
   Env changes do NOT apply until you redeploy.

## Vapi side (do when you set up the assistant)

The webhooks now require the secret in a header. In Vapi:

- On the assistant's **Server URL** settings, set the **Server URL Secret**
  field to your `WEBHOOK_SECRET` value (Vapi sends it as `x-vapi-secret` —
  the code accepts that), OR add a custom header `X-Webhook-Secret: <secret>`.
- Do the same on the **book_appointment tool's** Server URL.

Until you do this, Vapi's calls to your webhooks will get 401s — so set the
secret in Vapi at the same time you set it in Vercel.

## Safety behavior (so nothing surprises you)

- **Admin password missing in production** → the site locks itself (everything
  returns 401) rather than being open. A forgotten env var can never expose
  the admin again.
- **WEBHOOK_SECRET missing** → webhooks still work but log a loud warning.
  This keeps local dev painless; just make sure it's set in Vercel.

## How to verify after deploying

1. Open `https://ai-receptionist-red.vercel.app/dashboard` in a private/incognito
   window → you should get a password prompt. Wrong password → blocked.
2. Run this from any terminal (or ask Claude to) — it should print `401`:

   ```bash
   curl -s -o /dev/null -w "%{http_code}" -X POST \
     https://ai-receptionist-red.vercel.app/api/call-summary \
     -H "Content-Type: application/json" -d '{}'
   ```

3. Same command but with the header
   `-H "X-Webhook-Secret: <your secret>"` → should NOT be 401 anymore.
